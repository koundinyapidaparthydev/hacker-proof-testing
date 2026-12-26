import test from 'node:test'
import assert from 'node:assert/strict'
import {pageAddress, suggestions, loadMetrics} from './page-quality.js'

const site='https://shop.example/'
test('website trial keeps clean HTTPS paths and excludes credentials, fragments, local and unrelated addresses',()=>{
  assert.equal(pageAddress('SHOP.example/catalog'),site+'catalog')
  assert.equal(pageAddress('../checkout',site+'cart/pay'),site+'checkout')
  for(const input of ['http://shop.example','https://name@shop.example','https://shop.example:3000','https://localhost',
    'http://127.0.0.1','https://127.0.0.1','https://[::1]','//other.example','/test','https://host.internal','https://shop.example#frag','shop.example?ref=1','file:///foo','javascript:bad()']) {
    assert.throws(()=>pageAddress(input),input)
  }
  assert.throws(()=>pageAddress('https://other.example/',site))
})
test('rank visitor tasks ahead of browsing, exclude duplicates or offsite links',()=>{
  const links=['/help','/shop','/cart','/checkout','/cart','/','/shop?track','/delete','https://other.example/about','/manual.pdf']
  assert.deepEqual(suggestions(site,links.map(href=>({href,label:href}))).map(item=>item.url),['checkout','cart','shop','help'].map(p=>site+p))
})
test('only aggregate performance values for the exact page survive import',()=>{
  const lhr={lighthouseVersion:'12.0',finalDisplayedUrl:site,audits:{
    'resource-summary':{details:{items:[{resourceType:'total',requestCount:20,transferSize:80000}]}},
    'network-requests':{details:{items:[{url:'secret'}]}},
    'largest-contentful-paint':{numericValue:1260.125}}}
  assert.deepEqual(loadMetrics(lhr,site),{requests:20,bytes:80000,lcp:1260})
  assert.throws(()=>loadMetrics(lhr,site+'cart'))
  assert.throws(()=>loadMetrics({...lhr,runtimeError:{}},site))
  assert.throws(()=>loadMetrics({...lhr,audits:{}},site))
})
