// Explicit integration check. Uses isolated, short-lived identities in the configured project.
// No messages are delivered. Verification is exercised with a project-admin generated test link.
import {execFileSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'

const project='hacker-proof-7ba1a'
const base='https://'+project+'.web.app'
const live=process.argv[2]==='--live'
if(!live && process.argv[2]!=='--candidate')throw Error('Choose --candidate or --live explicitly.')
const cfg=await (await fetch(base+'/__/firebase/init.json')).json()
assert.equal(cfg.projectId,project)
const admin=execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8'}).trim()
const accounts=[]
async function rest(method,data,operator=false){
  const path=operator?'projects/'+project+'/accounts:'+method:'accounts:'+method+'?key='+cfg.apiKey
  const r=await fetch('https://identitytoolkit.googleapis.com/v1/'+path,{
    method:'POST',headers:{'content-type':'application/json',...(operator?{Authorization:'Bearer '+admin,'x-goog-user-project':project}:{})},body:JSON.stringify(data)})
  const result=await r.json()
  if(!r.ok) throw Error(method+' '+r.status+' '+result.error.message.slice(0,100))
  return result
}
const store='https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents/members/'
async function newPage(width){
  const p=await browser.newPage({serviceWorkers:'block',viewport:{width,height:920},reducedMotion:'reduce'})
  p.on('pageerror',e=>console.log('page error',e.name,e.message.slice(0,120)))
  p.on('response',r=>{if(r.status()>=400) console.log('HTTP',r.status(),new URL(r.url()).hostname)})
  p.setDefaultTimeout(12000)
  if(!live)await p.route(base+'/**',route=>{
    const path=new URL(route.request().url()).pathname
    if(['/', '/index.html','/website.html'].includes(path))return route.fulfill({contentType:'text/html',body:readFileSync('dist-firebase'+(path==='/'?'/index.html':path))})
    return route.continue()
  })
  return p
}
async function registerViaForm(email,password){
  const page=await newPage(390)
  let verified=false,recovery=false
  // Capture the two outgoing delivery requests. Actual verification uses a
  // project-admin generated one-time link below, without sending mail.
  await page.route('https://identitytoolkit.googleapis.com/**',route=>{
    const path=new URL(route.request().url()).pathname
    if(path.endsWith('accounts:sendOobCode')){
      const kind=route.request().postDataJSON().requestType
      if(kind==='VERIFY_EMAIL')verified=true
      if(kind==='PASSWORD_RESET')recovery=true
      return route.fulfill({status:200,json:{email},headers:{'access-control-allow-origin':'*'}})
    }
    if(path.endsWith('accounts:signUp')||path.endsWith('accounts:lookup'))return route.continue()
    return route.abort()
  })
  await page.goto(base+'/#/sign-up')
  await page.getByLabel('Email',{exact:true}).fill(email)
  await page.getByLabel('Password',{exact:true}).fill(password)
  const created=page.waitForResponse(r=>new URL(r.url()).pathname.endsWith('accounts:signUp')&&r.request().method()==='POST')
  await page.getByRole('button',{name:'Register',exact:true}).click()
  const result=await (await created).json()
  assert.ok(result.localId)
  accounts.push(result)
  await page.getByText(/Check your inbox/).waitFor()
  assert.equal(verified,true)
  await page.goto(base+'/#/forgot')
  await page.getByLabel('Email',{exact:true}).fill(email)
  await page.getByRole('button',{name:'Send reset link'}).click()
  await page.getByText(/If this address has an account/).waitFor()
  assert.equal(recovery,true)
  await page.close()
  console.log('Registration and recovery forms passed. Delivery requests intercepted.')
  return result
}
async function signup(){
  const email='hp-demo-'+randomUUID()+'@example.com',password=randomUUID()
  const fromForm=!accounts.length
  const a=fromForm?await registerViaForm(email,password):await rest('signUp',{email,password,returnSecureToken:true})
  const account={...a,email,password}
  if(!fromForm)accounts.push(account)
  const read=async token=>(await fetch(store+a.localId+'/reviews',{headers:{Authorization:'Bearer '+token}})).status
  assert.equal(await read(a.idToken),403)
  const verification=await rest('sendOobCode',{requestType:'VERIFY_EMAIL',email,returnOobLink:true},true)
  const oobCode=new URL(verification.oobLink).searchParams.get('oobCode')
  assert.ok(oobCode)
  await rest('update',{oobCode})
  const reset=await rest('sendOobCode',{requestType:'PASSWORD_RESET',email,returnOobLink:true},true)
  account.password=randomUUID()
  await rest('resetPassword',{oobCode:new URL(reset.oobLink).searchParams.get('oobCode'),newPassword:account.password})
  const verified=await rest('signInWithPassword',{email,password:account.password,returnSecureToken:true})
  account.idToken=verified.idToken
  assert.equal(await read(account.idToken),200)
  console.log('Verified account, denied unverified access and tested password recovery.')
  return account
}
async function open(account,width) {
  const p=await newPage(width)
  await p.goto(base+'/#/sign-in')
  await p.getByLabel('Email',{exact:true}).fill(account.email)
  await p.getByLabel('Password',{exact:true}).fill(account.password)
  await p.getByRole('button',{name:'Sign in',exact:true}).click()
  await p.getByRole('heading',{name:'Assessment dashboard'}).waitFor()
  return p
}
const click=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'}).click()
const noOverflow=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
const browser=await chromium.launch()
try{
 const a=await signup()
 const p=await open(a,1320)
 await click(p,'New assessment')
 const form=p.getByRole('dialog')
 await form.getByText('Website',{exact:true}).click()
 await form.getByLabel('Company name').fill('Cloud verification')
 await form.locator('input[name=site]').fill('shop.example')
 await form.getByRole('checkbox').check()
 await click(form,'Create assessment')
 await p.getByRole('heading',{name:'Cloud verification',exact:true}).waitFor()
 const review=p.url()
 const second=await open(a,820)
 await second.goto(review)
 const control=page=>page.getByRole('region',{name:'Security controls'}).getByRole('button',{name:/Multi-factor authentication/})
 await control(second).waitFor()
 async function edit(page,decision,note) {
   await control(page).click()
   const modal=page.getByRole('dialog')
   await modal.getByRole('radio',{name:decision}).check()
   await modal.getByRole('textbox').fill(note)
   await click(modal,'Save review')
 }
 await edit(p,'Supported','First reference')
 await form.waitFor({state:'hidden'})
 await edit(second,'Needs action','Stale reference')
 await second.getByText(/changed on another device/).waitFor()
 await edit(p,'Needs action','Updated reference')
 await form.waitFor({state:'hidden'})
 await second.reload()
 await click(second,'View report')
 await second.getByText(/Supported → Needs action/).waitFor()
 await second.getByLabel('Report history').selectOption('1')
 await second.getByText('First reference',{exact:true}).waitFor()
 await noOverflow(second)
 console.log('Two clients, conflict detection and historical report passed.')
 await p.goto(base+'/website.html')
 await click(p,'Try a sample store')
 await p.locator('.option').first().click()
 await click(p,'Rate 2 pages')
 await click(p,'Save assessment')
 p.on('dialog',d=>d.accept())
 await click(p,'Save to account')
 await p.getByText(/Private copy for/).waitFor()
 await click(p,'All sites')
 await p.locator('.saved-site').filter({hasText:'Browser'}).click()
 await click(p,'Simulate next release')
 await p.getByText(/1 regression · 1 fixed/).waitFor()
 await click(p,'Save to account')
 await p.getByText(/Private copy for/).waitFor()
 await second.goto(base+'/website.html')
 await second.locator('.saved-site').filter({hasText:'Account'}).click()
 await second.getByText(/1 regression · 1 fixed/).waitFor()
 await noOverflow(second)
 assert.equal(await second.evaluate(()=>localStorage.getItem('hackerproof:page-history:v1')),null)
 console.log('Private website reports synced across browsers without copying to guest storage.')
 const b=await signup()
 for(const kind of ['reviews','sites']){
   const r=await fetch(store+a.localId+'/'+kind,{headers:{Authorization:'Bearer '+b.idToken}})
   assert.equal(r.status,403)
 }
 const isolated=await open(b,390)
 await noOverflow(isolated)
 assert.equal(await isolated.getByText('Cloud verification').count(),0)
 await click(isolated,'Account')
 await click(isolated,'Sign out')
 await isolated.getByRole('button',{name:'Sign in'}).waitFor()
 second.on('dialog',d=>d.accept())
 await click(second,'Delete history')
 await second.locator('#site').waitFor()
 await p.goto(review)
 await click(p,'Delete assessment')
 await p.getByRole('dialog').getByRole('button',{name:/Delete/}).click()
 await p.getByRole('heading',{name:'Assessment dashboard'}).waitFor()
 for(const kind of ['reviews','sites']){
   const r=await fetch(store+a.localId+'/'+kind,{headers:{Authorization:'Bearer '+a.idToken}})
   assert.equal((await r.json()).documents?.length||0,0)
 }
 console.log('Second-owner isolation, sign-out and deletion passed.')
}finally{
 await browser.close()
 for(const a of accounts){
   for(const kind of ['reviews','sites']){
     const headers={Authorization:'Bearer '+admin}
     const r=await fetch(store+a.localId+'/'+kind,{headers})
     if(!r.ok)throw Error('Unable to check for test records.')
     for(const {name} of (await r.json()).documents||[]){
       assert.ok(name.startsWith('projects/'+project+'/databases/(default)/documents/members/'+a.localId+'/'))
       const result=await fetch('https://firestore.googleapis.com/v1/'+name,{method:'DELETE',headers})
       assert.ok(result.ok)
     }
   }
   await rest('delete',{localId:a.localId},true)
   console.log('Removed temporary account and its test data.')
 }
}
