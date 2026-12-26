import {useEffect,useRef,useState} from 'react'
import {hostedAccounts} from './cloud-target'
import {request} from './Account'
import {cleanPages,siteKey} from './site-report'

const enabled=location.protocol!=='file:' && (hostedAccounts || Boolean(document.querySelector('meta[name=hp-account-server]')))
export function useAccountSites() {
  const [account,setAccount]=useState(null)
  const [sites,setSites]=useState({})
  const [error,warn]=useState('')
  const [busy,setBusy]=useState(false)
  const sequence=useRef(0)
  async function refresh(){
    if(!enabled) return
    const n=++sequence.current
    try{
      const {user}=await request('/api/session')
      if(n!==sequence.current) return
      setAccount(user)
      if(!user){setSites({});return}
      const data=await request('/api/sites',undefined,user)
      if(n!==sequence.current)return
      setSites(Object.fromEntries(data.sites.map(s=>['account:'+s.id,s])))
      warn('')
    } catch {
      if(n===sequence.current){setSites({});warn('Could not load account reports. Browser history is still available.')}
    }
  }
  useEffect(()=>{
    if(!enabled) return
    const reset=()=>{setSites({});setAccount(null);refresh()}
    refresh()
    window.addEventListener('hp-cloud-session',reset)
    window.addEventListener('focus',refresh)
    return ()=>{sequence.current++;window.removeEventListener('hp-cloud-session',reset);window.removeEventListener('focus',refresh)}
  },[])
  async function change(path,body,done) {
    if(!account || busy) return
    const n=++sequence.current
    setBusy(true)
    try {
      const result=await request('/api/sites'+path,body,account)
      if(n!==sequence.current)return
      warn('')
      if(result.id) setSites(old=>({...old,['account:'+result.id]:result}))
      else await refresh()
      done(result.id?'account:'+result.id:'')
    }catch(e){warn(e.message)}
    finally{setBusy(false)}
  }
  function copy(pages,done) {
    const prior=Object.values(sites).find(s=>siteKey(s.runs[0].pages)===siteKey(pages))
    if(!confirm('Save these URLs and check results to '+account.email+'? Files and page contents stay local.'+(prior?.repeat?' This stops its server schedule.':'')))return
    change('',{authorized:true,pages:cleanPages(pages),version:prior?.version||0},done)
  }
  function remove(site,done){
    if(confirm('Delete these account reports on all devices and stop any scheduled checks?'))
      change('/'+site.id+'/remove',{version:site.version},done)
  }
  function schedule(site,repeat) {
    if(repeat && !confirm('I am authorized to schedule these exact pages, including when my browser is closed.'))return
    change('/'+site.id+'/schedule',{repeat,version:site.version,authorized:true},()=>{})
  }
  return {account,sites,busy,error,copy,remove,schedule,refresh,enabled}
}
