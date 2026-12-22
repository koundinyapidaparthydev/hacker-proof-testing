import {doc, getDoc} from 'firebase/firestore/lite'
import {grade} from './grading.js'

const root='projects/hacker-proof-7ba1a/databases/(default)/documents'
const base='https://hacker-proof-7ba1a.web.app/'
export async function verifyCertificate(id) {
  if(!/^[a-f0-9-]{36}$/.test(id)) throw Error('Invalid certificate link.')
  // A fresh Firestore read supplies the clock for expiry, even on a misconfigured device.
  const response=await fetch('https://firestore.googleapis.com/v1/'+root+':batchGet',{
    method:'POST',cache:'no-store',credentials:'omit',redirect:'error',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({documents:[root+'/certificates/'+id]}),signal:AbortSignal.timeout(15000)})
  if(!response.ok) throw Error('Could not check the certificate.')
  const [{found,readTime}]=await response.json()
  const f=found?.fields
  const now=Date.parse(readTime)
  const issued=Number(f?.issued?.integerValue), expires=Number(f?.expires?.integerValue)
  if(!f || !Number.isFinite(now) || !Number.isFinite(issued) || !(expires>issued) || now<issued ||
      typeof f.revoked?.booleanValue!=='boolean') throw Error('Certificate unavailable.')
  const status=f.revoked.booleanValue?'revoked':now>=expires?'expired':'valid'
  const reminder=status==='expired'?'Certificate expired. Reassess and update the evidence.':
    status==='revoked'?'Certificate revoked. Update the evidence before requesting another review.':
    expires-now<=7*86400000?'Expires within a week. Schedule a reassessment.':null
  return {id,status,issued,expires,reminder,needsUpdate:status!=='valid',url:base+'?verify='+id,
    company:f.company.stringValue,type:f.type.stringValue,scope:f.scope?.stringValue,
    grade:f.grade.stringValue,qr:f.qr.stringValue}
}

export async function reviewStatus(db,target) {
  const found=await getDoc(target)
  if(!found.exists()) throw Error('Assessment removed. Refresh your workspace.')
  const {certificateId,version,payload}=found.data()
  const certificate=certificateId?await verifyCertificate(certificateId):null
  return {certificate,version,grade:grade(JSON.parse(payload)),
    reminder:certificate?.reminder,needsUpdate:certificate?.needsUpdate}
}

// Every evidence change, withdrawal and deletion retires the linked ticket or certificate
// in the same commit. Firestore rules independently enforce these invariants.
export async function retire(tx,db,previous,expectedId) {
  if(expectedId && previous.certificateId!==expectedId) throw Error('Certificate changed. Refresh and try again.')
  if(previous.certificateId){
    const ref=doc(db,'certificates',previous.certificateId)
    const current=await tx.get(ref)
    if(!current.data().revoked) tx.update(ref,{revoked:true})
  }
  if(previous.ticket) tx.delete(doc(db,'reviewQueue',previous.ticket))
}
