import assert from 'node:assert/strict'
import test from 'node:test'
import {snapshot,changes,totals,appendRun,periods} from './history.js'
import {saveLocalVersion,decisionChanges} from './review-history.js'

const a = {url:'https://store.example/',source:'Public HTML',passed:1,total:2,
  checks:[['Title',true],['Label',false]],size:120,options:[{label:'private navigation'}]}
const b = {...a,url:a.url+'cart'}
const compare = (before,after)=>changes(snapshot(after),snapshot(before))
test('check changes follow URLs and names across reordering even when scores tie',()=>{
  const next={...a,checks:[['Label',true],['Title',false]]}
  const result=compare([a,b],[b,next])
  assert.equal(result.delta,0)
  assert.equal(result.regressions,1)
  assert.equal(result.fixed,1)
  assert.deepEqual(result.diffs.map(d=>d.url),[a.url,a.url])
})
test('changing pages, source or applicability suppresses misleading score deltas',()=>{
  for(const after of [[b],[{...a,source:'Saved HTML'}],[{...a,checks:[['Label',null]]}]]){
    const result=compare([a],after)
    assert.equal(result.delta,null)
    assert.equal(result.fixed,0)
    assert.equal(result.regressions,0)
    assert.ok(result.diffs.length)
  }
})
test('missing pages do not become fixes, regressions or zero scores',()=>{
  const failed={url:a.url,failed:true}
  assert.equal(totals([failed]).score,null)
  assert.equal(compare([a],[failed]).diffs[0].kind,'Unreadable')
  assert.equal(compare([failed],[a]).diffs[0].kind,'Readable again')
  assert.equal(totals([{...a,passed:0}]).score,0)
})
test('website history drops navigation data and limits prior reports',()=>{
  let site={repeat:'Daily'}
  for (let at=1;at<=42;at++) site=appendRun(site,snapshot([a],'Scheduled',at))
  assert.equal(site.runs.length,30)
  assert.equal(site.runs.at(-1).at,13)
  assert.equal(site.next,42+periods.Daily)
  assert.doesNotMatch(JSON.stringify(site),/private navigation/)
  assert.equal(appendRun(site,snapshot([{...a,source:'Saved HTML'}])).repeat,'')
})
test('measured performance changes appear separately from the check score',()=>{
  const result=compare([{...a,metrics:{requests:4,bytes:500,lcp:1300}}],[{...a,metrics:{requests:2,bytes:740,lcp:null}}])
  assert.equal(result.delta,0)
  assert.deepEqual(result.diffs.map(d=>d.detail),['-2 requests','+240 bytes transferred','Paint measurement coverage changed'])
})
test('note edits keep a nonrecursive guest history and duplicate saves leave it unchanged',()=>{
  let review={records:{}}
  for(let i=0;i<15;i++) review=saveLocalVersion(review,{...review,records:{mfa:{status:'supported',note:String(i)}}})
  assert.equal(review.history.length,10)
  assert.equal(review.history[0].records.mfa.note,'13')
  assert.equal(review.history[0].history,undefined)
  assert.equal(saveLocalVersion(review,review),review)
  assert.equal(decisionChanges(review,review.history[0]).length,1)
})

test('a failed read cannot hide a regression on recovery or bridge a removed page',()=>{
  const run=snapshot([{...a,checks:[['Title',false],['Label',false]]}])
  const failed=snapshot([{url:a.url,failed:true}])
  const previous=snapshot([a])
  assert.equal(changes(run,failed,[previous]).regressions,1)
  assert.equal(changes(run,failed,[snapshot([b]),previous]).regressions,0)
})
