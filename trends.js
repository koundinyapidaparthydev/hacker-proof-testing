import {changes,totals} from './history.js'

export function timeline(runs) {
  return runs.map((run,index)=>{
    const {score,rated}=totals(run.pages)
    const comparison=runs[index+1] && changes(run,runs[index+1],runs.slice(index+2))
    const failed=run.pages.length-rated.length
    return {at:run.at,index,score,failed,comparable:comparison?.delta!=null,
      regressions:comparison?.regressions||0,fixed:comparison?.fixed||0}
  })
}

export function priorities(run,prior,older=[]) {
  const order=['Form labels','Mobile viewport','Image alternatives','Main heading','Main content landmark','Page title','Search description']
  const regressions=prior?changes(run,prior,older).diffs.filter(d=>d.kind==='Regression'):[]
  return run.pages.flatMap(page=>{
    if (page.failed) return [{title:'Restore coverage',url:page.url,tip:'Check the final public URL or supply a fresh HTML export.',rank:0}]
    return page.checks.flatMap(([title,pass,tip])=>{
      if(pass!==false)return []
      const regressed=regressions.some(d=>d.url===page.url && d.detail.startsWith(title+' ·'))
      return [{url:page.url,title,tip,regressed,rank:(regressed?1:10)+order.indexOf(title)}]
    })
  }).sort((a,b)=>a.rank-b.rank)
}
