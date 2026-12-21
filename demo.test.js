import test from 'node:test'
import assert from 'node:assert/strict'
import {guidanceSignal,chooseLevel,suggestion} from './guidance.js'
import {timeline,priorities} from './trends.js'
import {cleanPages} from './site-report.js'
import {qualityChecks} from './page-quality.js'
const base={url:'https://store.example/',checks:qualityChecks([true,true,true,true,true,null,null]),source:'Public HTML',size:245,images:0,fields:0,scripts:0,styles:0}
test('guidance learns in both directions and manual choices take priority',()=>{
  let g=chooseLevel({adapt:true},'expert')
  for(let i=0;i<3;i++)g=guidanceSignal(g,'back')
  assert.equal(suggestion(g).level,'guided')
  g=chooseLevel(g,'guided')
  for(let i=0;i<3;i++)g=guidanceSignal(g,'save')
  assert.equal(suggestion(g).level,'standard')
  assert.equal(suggestion({...g,dismissed:true}),null)
  assert.equal(suggestion({...g,adapt:false}),null)
})
test('cloud copies rebuild scores and omit page content, file names and request details',()=>{
  const page=cleanPages([{...base,score:0,options:['PRIVATE'],name:'PRIVATE',html:'PRIVATE',
    metrics:{requests:1,bytes:2,lcp:null,headers:'PRIVATE'}}])[0]
  assert.equal(page.score,100)
  assert.doesNotMatch(JSON.stringify(page),/PRIVATE/)
  assert.throws(()=>cleanPages([base,{...base,url:'https://outside.example/'}]))
  assert.throws(()=>cleanPages([base,base]))
  assert.throws(()=>cleanPages([{...base,checks:[['Fake',true]]}]))
})
test('newly failing checks precede older issues even if the score rose',()=>{
  const run=(at,values)=>({at,pages:cleanPages([{...base,checks:qualityChecks([...values,null,null])}])})
  const a=run(1,[true,false,false,false,true]),b=run(2,[false,false,true,true,true])
  assert.equal(timeline([b,a])[0].regressions,1)
  assert.equal(priorities(b,a)[0].title,'Page title')
  assert.equal(priorities(b,a)[0].regressed,true)
})
