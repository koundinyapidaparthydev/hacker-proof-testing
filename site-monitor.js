import {randomUUID} from 'node:crypto'
import {appendRun,canRepeat,periods,snapshot} from './history.js'
import {cleanPages,siteKey} from './site-report.js'
import {fail,transaction} from './workspace.js'

export function installSiteMonitor({app,db,auth,monitor,now=Date.now}) {
  db.exec(`CREATE TABLE IF NOT EXISTS site_reports (
    id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    url TEXT NOT NULL, runs TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1,
    repeat TEXT NOT NULL DEFAULT '', next INTEGER, lease INTEGER, retries INTEGER NOT NULL DEFAULT 0,
    UNIQUE(owner,url)
  ) STRICT;`)
  const one=db.prepare('SELECT * FROM site_reports WHERE owner=? AND id=?')
  const lookup=(req)=>{
    const row=one.get(req.user.id,req.params.id)
    if (!row) fail(404,'Report unavailable.')
    if (row.version!==req.body?.version) fail(409,'History changed. Refresh before making changes.')
    return row
  }
  function approved(row,pages) {
    return Boolean(monitor && canRepeat({pages}) && monitor.permits(row.owner,pages.map(p=>p.url),now()))
  }
  function decode(row) {
    const runs=JSON.parse(row.runs)
    return {id:row.id,demo:row.url.startsWith('sample:'),version:row.version,runs,repeat:row.repeat,next:row.next,
      canSchedule:approved(row,runs[0].pages),retrying:row.retries>0}
  }
  app.get('/api/sites',auth,(req,res)=>{
    const rows=db.prepare('SELECT * FROM site_reports WHERE owner=? ORDER BY rowid DESC').all(req.user.id)
    res.json({sites:rows.map(decode)})
  })
  app.post('/api/sites',auth,(req,res)=>{
    if (req.body?.authorized!==true) fail(400,'Confirm permission to save this report.')
    let pages
    try { pages=cleanPages(req.body.pages) } catch { fail(400,'Invalid page results.') }
    const owner=req.user.id,url=siteKey(pages)
    const result=transaction(db,()=>{
      const row=db.prepare('SELECT * FROM site_reports WHERE owner=? AND url=?').get(owner,url)
      if ((row?.version??0)!==req.body.version) fail(409,'History changed. Refresh before saving.')
      const id=row?.id || randomUUID()
      const runs=appendRun(row?decode(row):null,snapshot(pages,'Account copy',now()),url.startsWith('sample:')).runs
      if (row) {
        db.prepare("UPDATE site_reports SET runs=?,version=version+1,repeat='',next=NULL,lease=NULL,retries=0 WHERE id=?")
          .run(JSON.stringify(runs),id)
      } else {
        if (db.prepare('SELECT count(*) AS n FROM site_reports WHERE owner=?').get(owner).n>=20)
          fail(409,'Remove a saved site before adding another.')
        db.prepare('INSERT INTO site_reports(id,owner,url,runs) VALUES(?,?,?,?)').run(id,owner,url,JSON.stringify(runs))
      }
      return decode(one.get(owner,id))
    })
    res.json(result)
  })
  app.post('/api/sites/:id/remove',auth,(req,res)=>{
    transaction(db,()=>db.prepare('DELETE FROM site_reports WHERE id=?').run(lookup(req).id))
    res.json({ok:true})
  })
  app.post('/api/sites/:id/schedule',auth,(req,res)=>{
    res.json(transaction(db,()=>{
      const row=lookup(req)
      const repeat=req.body.repeat
      if (repeat!=='' && (!Object.hasOwn(periods,repeat) || req.body.authorized!==true || !decode(row).canSchedule))
        fail(403,'These pages need current owner approval for monitoring.')
      db.prepare('UPDATE site_reports SET repeat=?,next=?,version=version+1,lease=NULL,retries=0 WHERE id=?')
        .run(repeat,repeat ? now()+periods[repeat] : null,row.id)
      return decode(one.get(row.owner,row.id))
    }))
  })

  // One lease per site. Recheck version, authorization and lease on completion
  // so that pausing, deleting or replacing a baseline wins over work in flight.
  async function collect() {
    if (!monitor) return
    const due=db.prepare('SELECT * FROM site_reports WHERE next<=? AND (lease IS NULL OR lease<=?) ORDER BY next LIMIT 10')
      .all(now(),now())
    for (const row of due) {
      const active=()=>db.prepare('SELECT 1 FROM accounts WHERE id=? AND disabled=0').get(row.owner)
      const site=decode(row)
      const pages=site.runs[0].pages
      const pause=()=>db.prepare("UPDATE site_reports SET repeat='',next=NULL,lease=NULL,retries=0,version=version+1 WHERE id=? AND version=?")
        .run(row.id,row.version)
      if (!active() || !site.canSchedule) { pause(); continue }
      const lease=now()+180000
      if (!db.prepare('UPDATE site_reports SET lease=? WHERE id=? AND version=? AND (lease IS NULL OR lease<=?)')
        .run(lease,row.id,row.version,now()).changes) continue
      let results
      try {
        results=cleanPages(await monitor.measure(pages.map(p=>p.url),row.owner),true)
        if (results.length!==pages.length || results.some((p,i)=>p.url!==pages[i].url)) throw Error()
      } catch { results=cleanPages(pages.map(p=>({url:p.url,failed:true}))) }
      if (!active() || !approved(row,pages)) { pause(); continue }
      if (results.some(p=>p.failed) && row.retries<2) {
        db.prepare('UPDATE site_reports SET retries=retries+1,next=?,lease=NULL WHERE id=? AND version=? AND lease=?')
          .run(now()+60000*(row.retries+1),row.id,row.version,lease)
        continue
      }
      const next=appendRun(site,snapshot(results,'Scheduled on server',now()))
      db.prepare('UPDATE site_reports SET runs=?,next=?,version=version+1,lease=NULL,retries=0 WHERE id=? AND version=? AND lease=?')
        .run(JSON.stringify(next.runs),next.next,row.id,row.version,lease)
    }
  }
  return {collect}
}
