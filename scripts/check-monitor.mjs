import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'
import {browserMonitor,measurePage} from '../browser-monitor.js'

const url='https://shop.example/'
const config=[{owner:'a',until:new Date(Date.now()+60000).toISOString(),pages:[url]}]
const runner=browserMonitor(null,()=>config)
assert.ok(runner.permits('a',[url],Date.now()))
assert.equal(runner.permits('b',[url],Date.now()),false)
assert.equal(runner.permits('a',[url+'another'],Date.now()),false)
assert.equal(runner.permits('a',[url],Date.now()+65000),false)
const browser=await chromium.launch()
try{
  const seen=[]
  const {metrics}=await measurePage(browser,url,['/app.js'],async where=>{
    seen.push(where)
    return where===url?{type:'text/html',status:200,body:'<title>Local fixture</title><main><h1>Demo</h1><script src="/app.js"></script><img src="/unapproved"></main>'}:
      {type:'application/javascript',status:200,body:"localStorage.setItem('test','PRIVATE');fetch('/unapproved',{method:'POST'}).catch(()=>{})"}
  })
  assert.deepEqual(seen,[url,url+'app.js'])
  assert.equal(metrics.requests,2)
  assert.equal(metrics.storageKeys,1)
  assert.doesNotMatch(JSON.stringify(metrics),/PRIVATE|shop.example/)
  console.log('Isolated browser measurements and authorized scope passed.',metrics)
}finally{await browser.close()}
const worker=browserMonitor(null,()=>config,async()=>({status:200,type:'text/html',body:'<title>Test</title><main><h1>Store</h1></main>'}))
const [report]=await worker.measure([url],'a')
assert.equal(report.score,60)
assert.equal(report.metrics.requests,1)
assert.equal(report.html,undefined)
console.log('Rendered HTML checks and aggregate measurement passed.')
