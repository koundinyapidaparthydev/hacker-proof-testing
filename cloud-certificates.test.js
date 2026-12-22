import assert from 'node:assert/strict'
import test from 'node:test'
import {controls} from './review.js'
import {inspect,publication} from './scripts/review-cloud.mjs'
import {verifyCertificate} from './cloud-certificates.js'

const at=Date.parse('2026-03-31T00:00:00Z')
const data={company:'Sample Company',type:'website',url:'https://shop.example/cart?private=1',
  history:[{note:'history'}],grade:'A',records:Object.fromEntries(controls.map(({id})=>
    [id,{status:'supported',note:'private',other:'secret'}]))}
const inspectData=(input=data,email='owner@example.com')=>inspect(JSON.stringify(input),'operator@gmail.com',email,at)
const signed={caseId:'CASE-100',signOff:true,authority:'mandate',source:'original'}
test('operator reviews current notes only, rejects self-approval and recomputes grades',()=>{
  assert.throws(()=>inspectData(data,'O.perator+alias@googlemail.com'),/Independent/)
  assert.throws(()=>inspectData({...data,company:'bad\nname'}))
  const review=inspectData()
  assert.doesNotMatch(JSON.stringify(review),/history|"secret"|cart/)
  review.records.mfa.status='action'
  assert.throws(()=>publication(review,at,signed),/eligible/)
  assert.throws(()=>publication(inspectData(),at,{...signed,signOff:false}))
  assert.throws(()=>publication(inspectData(),at,{...signed,caseId:undefined}))
  assert.throws(()=>publication(inspectData(),at,{...signed,source:'invented'}))
})
test('public record includes only the approved scope and dates',()=>{
  const result=publication(inspectData(),at,signed)
  assert.deepEqual(result,{company:data.company,scope:'https://shop.example',type:'website',grade:'A',
    issued:at,expires:Date.parse('2026-09-30T00:00:00Z'),revoked:false})
})
test('public lookup uses the server clock, fails closed, and honors revocation',async t=>{
  const id=crypto.randomUUID()
  const f={issued:{integerValue:String(at)},expires:{integerValue:String(at+5)},revoked:{booleanValue:false},
    company:{stringValue:'Example'},type:{stringValue:'website'},grade:{stringValue:'A'},qr:{stringValue:'data:'}}
  let time=at
  t.mock.method(globalThis,'fetch',async()=>Response.json([{found:{fields:f},readTime:new Date(time).toISOString()}]))
  assert.equal((await verifyCertificate(id)).status,'valid')
  time+=5
  assert.equal((await verifyCertificate(id)).status,'expired')
  time=at
  f.revoked.booleanValue=true
  assert.equal((await verifyCertificate(id)).status,'revoked')
  delete f.revoked
  await assert.rejects(verifyCertificate(id))
  await assert.rejects(verifyCertificate('../private'))
})
