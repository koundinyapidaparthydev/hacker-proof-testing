import {initializeApp} from 'firebase/app'
import {initializeAuth,browserLocalPersistence,createUserWithEmailAndPassword,
  signInWithEmailAndPassword,signOut,sendEmailVerification,sendPasswordResetEmail,onAuthStateChanged} from 'firebase/auth'
import {getFirestore,doc,collection,getDoc,getDocs,runTransaction,serverTimestamp} from 'firebase/firestore/lite'
import {makeReview,summarize} from './review.js'
import {grade} from './grading.js'
import {saveLocalVersion} from './review-history.js'
import {cleanPages,siteKey} from './site-report.js'
import {appendRun,snapshot} from './history.js'
import {hostedAccounts} from './cloud-target.js'

export function registeredApp(config){
  if(config.projectId!=='hacker-proof-7ba1a'||config.appId!=='1:273420502978:web:ae7002d5485eb2613af85b'||!config.apiKey)
    throw Error('Unexpected workspace configuration.')
  return initializeApp({apiKey:config.apiKey,appId:config.appId,projectId:config.projectId,
    authDomain:config.authDomain},{automaticDataCollectionEnabled:false})
}

let ready
async function connect() {
  if (!hostedAccounts) throw Error('Open the hosted workspace.')
  const response=await fetch('/__/firebase/init.json',{cache:'no-store',redirect:'error'})
  if(!response.ok) throw Error('Cannot reach account settings.')
  const config=await response.json()
  const app=registeredApp(config)
  const auth=initializeAuth(app,{persistence:browserLocalPersistence})
  await auth.authStateReady()
  onAuthStateChanged(auth,u=>window.dispatchEvent(new CustomEvent('hp-cloud-session',{detail:profile(u)})))
  return {auth,db:getFirestore(app)}
}
const profile=u=>u?.emailVerified?{id:u.uid,email:u.email,role:'customer',cloud:true}:null
const conflict='This report changed on another device. Refresh before saving.'
const unpack=d=>({...JSON.parse(d.data().payload),id:d.id,version:d.data().version})
const pack=(value,version)=>({payload:JSON.stringify(value),version,modified:serverTimestamp()})

async function handle(path,body,user) {
  const {auth,db}=await (ready ??= connect().catch(e=>{ready=null;throw e}))
  const session=()=>profile(auth.currentUser)
  if(path==='/api/session') return {user:session(),requireMail:false}
  const email=body?.email?.trim()
  if(path==='/api/forgot') {
    try { await sendPasswordResetEmail(auth,email) } catch(e){if(e.code!=='auth/user-not-found') throw e}
    return {ok:true}
  }
  if(path==='/api/register'||path==='/api/login') {
    const register=path.endsWith('register')
    const {user:account}=await (register?createUserWithEmailAndPassword:signInWithEmailAndPassword)(auth,email,body.password)
    if (!account.emailVerified) {
      try { await sendEmailVerification(account) } finally { await signOut(auth) }
      return {pending:true,cloud:true}
    }
    return {user:profile(account)}
  }
  if(!user || session()?.id!==user.id) throw Error('Account changed. Sign in again.')
  if(path==='/api/logout') {await signOut(auth);return {ok:true}}
  const ref=kind=>collection(db,'members',user.id,kind)
  const list=async kind=>(await getDocs(ref(kind))).docs.sort((a,b)=>b.data().modified.toMillis()-a.data().modified.toMillis()).map(unpack)
  if(path.startsWith('/api/reviews?')) {
    const selected=new URL(path,location.origin).searchParams.get('selected')
    const items=(await list('reviews')).map(({history,records,...item})=>{
      const review={...item,records}
      const {reviewed,percent,actions,rows,count}=summarize(review)
      return {...item,owner:user.id,grade:grade(review),progress:{reviewed,percent,total:rows.length,
        pending:count('pending'),action:actions.length,supported:count('supported')},...(item.id===selected?{records}:{})}
    })
    return {items,user,reminders:[]}
  }
  if(path==='/api/sites'&&!body) return {sites:await list('sites')}
  if(path==='/api/sites') {
    if(body.authorized!==true) throw Error('Confirm permission to save this report.')
    const pages=cleanPages(body.pages)
    const url=siteKey(pages)
    const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(url))),n=>n.toString(16).padStart(2,'0')).join('')
    const target=doc(ref('sites'),key)
    return runTransaction(db,async tx=>{
      const found=await tx.get(target)
      const site=found.exists()?unpack(found):null
      if ((site?.version??0)!==body.version) throw Error(conflict)
      const next=appendRun(site,snapshot(pages,'Account copy'),url.startsWith('sample:'))
      tx.set(target,pack(next,body.version+1))
      return {...next,id:key,version:body.version+1}
    })
  }
  if(path==='/api/reviews'||path==='/api/copy-local') {
    if(body.authorized!==true) throw Error('Permission required.')
    const item=makeReview(body.company,body.url,body.type)
    const copy=path==='/api/copy-local'
    if(copy) {
      if(!/^[\w-]{1,100}$/.test(body.id)) throw Error('Invalid local assessment.')
      item.id='copy-'+body.id
      item.records=body.records
    }
    const target=doc(ref('reviews'),item.id)
    return runTransaction(db,async tx=>{
      const found=await tx.get(target)
      if(found.exists()) return {item:{...unpack(found),owner:user.id},copied:false}
      tx.set(target,pack(item,1))
      const result={...item,version:1,owner:user.id}
      return copy?{item:result,copied:true}:result
    })
  }
  const match=path.match(/^\/api\/(reviews|sites)\/([\w-]+)\/(save|history|remove)$/)
  if(!match) throw Error('This action requires the reviewer service.')
  const [,kind,id,action]=match
  const target=doc(ref(kind),id)
  if(action==='history'){
    const found=await getDoc(target)
    if(!found.exists()) throw Error(conflict)
    const {version,history=[]}=unpack(found)
    return {version,history}
  }
  return runTransaction(db,async tx=>{
    const found=await tx.get(target)
    if(!found.exists()||found.data().version!==body.version) throw Error(conflict)
    if(action==='remove'){tx.delete(target);return {ok:true}}
    const current=unpack(found)
    const next=saveLocalVersion(current,{...current,records:body.records})
    if(next!==current) tx.set(target,pack(next,current.version+1))
    return {...next,version:current.version+Number(next!==current),owner:user.id}
  })
}

export async function cloudRequest(path,body,user){
  try {return await handle(path,body,user)}
  catch(e) {
    if(!e.code) throw e
    if(e.code==='auth/too-many-requests') throw Error('Please wait a few minutes and try again.')
    if(e.code==='auth/weak-password'||e.code==='auth/password-does-not-meet-requirements') throw Error('Choose a stronger password.')
    if(e.code==='auth/email-already-in-use') throw Error('Try signing in or recovering your account.')
    if(e.code==='auth/invalid-email') throw Error('Check the email address.')
    if(e.code==='auth/network-request-failed'||e.code==='unavailable') throw Error('Reconnect and try again.')
    if(e.code.startsWith('auth/')) throw Error('Could not sign in. Check your email and password or use password recovery.')
    throw Error('Unable to access this private report. Reconnect and sign in again.')
  }
}
