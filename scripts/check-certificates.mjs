import assert from 'node:assert/strict'
import {operator} from './review-cloud.mjs'
import {controls} from '../review.js'
import {verifyCertificate} from '../cloud-certificates.js'

export async function exerciseCertificates({p,a,b,newPage,admin,store,click,edit,noOverflow}){
  assert.match(a.email,/^hp-demo-[a-f0-9-]+@example\.com$/)
  const url=store.replace(/members\/$/,'')
  const request=(path,token=admin,method='GET',fields)=>fetch(url+path,{
    method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:fields?JSON.stringify({fields}):undefined})
  const reviews='members/'+a.localId+'/reviews'
  const docs=async()=> (await (await request(reviews)).json()).documents
  const [initial]=await docs()
  const path=initial.name.split('/documents/')[1]
  assert.ok(path.startsWith(reviews+'/'))
  const payload=JSON.parse(initial.fields.payload.stringValue)
  assert.equal(payload.company,'Cloud verification')
  payload.company='HackerProof QA fixture'
  payload.records=Object.fromEntries(controls.map(({id})=>[id,{status:'supported',note:'QA reference'}]))
  const seeded=await request(path+'?updateMask.fieldPaths=payload',admin,'PATCH',{payload:{stringValue:JSON.stringify(payload)}})
  assert.ok(seeded.ok)
  await p.reload()
  const service=operator()
  const temp=new Set()
  const dialog=p.getByRole('dialog')
  const submit=async()=>{
    await click(p,'Request certificate review')
    await click(dialog,'Share and request')
    await p.getByText(/Awaiting manual review/).waitFor()
    const ticket=(await docs())[0].fields.ticket.stringValue
    temp.add('reviewQueue/'+ticket)
    return ticket
  }
  const checkPrivate=async(id,cert)=>{
    for(const key of ['reviewQueue','reviewQueue/'+id,'certificates','certificateChecks/'+cert]){
      assert.equal((await request(key,a.idToken)).status,403)
    }
  }
  const approve=async ticket=>{
    const {revision,review}=await service.decide('show',ticket)
    assert.equal(review.grade,'A')
    assert.doesNotMatch(JSON.stringify(review),/First reference|Updated reference/)
    const approval={authority:'mandate',source:'original',caseId:'QA-FIXTURE',signOff:true}
    await assert.rejects(service.decide('issue',ticket,'wrong',approval),/changed/)
    const {certificateId:id,url:link}=await service.decide('issue',ticket,revision,approval)
    temp.add('certificates/'+id)
    temp.add('certificateChecks/'+id)
    const check=await (await request('certificateChecks/'+id)).json()
    assert.equal(check.fields.owner.stringValue,a.localId)
    temp.add('issuedEvidence/'+check.fields.evidence.stringValue)
    assert.equal((await verifyCertificate(id)).status,'valid')
    await p.reload()
    await p.getByText('Valid certificate · A').waitFor()
    return {id,link}
  }
  try{
    const first=await submit()
    const shown=await service.decide('show',first)
    await click(p,'Withdraw review request')
    await click(dialog,'Withdraw')
    await dialog.waitFor({state:'hidden'})
    await assert.rejects(service.decide('show',first),/404/)
    const second=await submit()
    assert.notEqual(first,second)
    await assert.rejects(service.decide('return',second,shown.revision,{reason:'incomplete'}),/changed/)
    const next=await service.decide('show',second)
    await service.decide('return',second,next.revision,{reason:'incomplete'})
    await p.reload()
    await p.getByText(/Reviewer requested changes/).waitFor()
    console.log('Private submission, withdrawal, stale decision refusal and return passed.')
    const ticket=await submit()
    const {id,link}=await approve(ticket)
    await checkPrivate(ticket,id)
    const cert='certificates/'+id
    const publicData=await (await request(cert)).json()
    assert.doesNotMatch(JSON.stringify(publicData),/QA reference|QA-FIXTURE|reviewId|owner|reviewer|records/)
    const patch=async(key,token,fields)=>assert.equal((await request(key,token,'PATCH',fields)).status,403)
    await patch('certificates/'+crypto.randomUUID(),a.idToken,publicData.fields)
    await patch(cert,b.idToken,{...publicData.fields,revoked:{booleanValue:true}})
    await patch(cert,a.idToken,{...publicData.fields,grade:{stringValue:'B'}})
    assert.equal((await request(path,a.idToken,'DELETE')).status,403)
    const anon=await newPage(390)
    await anon.goto(link)
    await anon.locator('.cert-status').getByText('Valid',{exact:true}).or(anon.locator('.cert-status.valid')).first().waitFor()
    await noOverflow(anon)
    assert.ok(await anon.locator('.cert-verify img').evaluate(i=>i.naturalWidth>0))
    await click(p,'Revoke')
    await p.getByText('Revoked certificate · A').waitFor()
    await click(anon,'Check again')
    await anon.locator('.cert-status.revoked').waitFor()
    await patch(cert,a.idToken,publicData.fields)
    await anon.close()
    console.log('Approved manual sign-off, public verification, QR, revocation and denied client issuance passed.')
    for(const action of ['refresh evidence','automatic revocation']){
      await edit(p,'Supported',action)
      await dialog.waitFor({state:'hidden'})
      if(action==='refresh evidence'){
        const next=await approve(await submit())
        assert.equal((await verifyCertificate(next.id)).status,'valid')
        await edit(p,'Supported','changed evidence')
        await dialog.waitFor({state:'hidden'})
        assert.equal((await verifyCertificate(next.id)).status,'revoked')
      }
    }
    const last=await approve(await submit())
    await click(p,'Delete assessment')
    await dialog.getByRole('button',{name:/Delete/}).click()
    await p.getByRole('heading',{name:'Assessment dashboard'}).waitFor()
    assert.equal((await verifyCertificate(last.id)).status,'revoked')
    console.log('Editing evidence and deleting a certified review both revoked the public link.')
  }finally{
    for(const d of await docs()||[]){
      const ticket=d.fields.ticket?.stringValue
      if(ticket)temp.add('reviewQueue/'+ticket)
    }
    for(const name of temp){
      assert.match(name,/^(certificates|certificateChecks|issuedEvidence|reviewQueue)\/[a-f0-9-]+$/)
      assert.ok((await request(name,admin,'DELETE')).ok)
    }
    console.log('Cleaned up test tickets, certificates and audit records.')
  }
}
