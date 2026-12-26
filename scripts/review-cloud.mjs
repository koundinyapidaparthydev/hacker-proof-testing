// Project operator only. This file and gcloud credentials never enter the Hosting build.
import {execFileSync} from 'node:child_process'
import {randomUUID,createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import QRCode from 'qrcode'
import {expiresAt,evidenceDigest} from '../certificates.js'
import {grade,authorityMethods,sourceMethods,returnReasons} from '../grading.js'
import {checklist,makeReview} from '../review.js'

const project='hacker-proof-7ba1a'
const root='projects/'+project+'/databases/(default)/documents'
const firestore='https://firestore.googleapis.com/v1/'
const valid=value=>typeof value==='string' && /^[\w-]{1,128}$/.test(value)
const fingerprint=value=>createHash('sha256').update(value).digest('hex')
const field=value=>typeof value==='number'?{integerValue:String(value)}:
  typeof value==='boolean'?{booleanValue:value}:{stringValue:value}
const fields=object=>Object.fromEntries(Object.entries(object).map(([key,value])=>[key,field(value)]))
const create=(path,data)=>({update:{name:root+'/'+path,fields:fields(data)},currentDocument:{exists:false}})

function identity(address){
  const [name,domain]=address.toLowerCase().split('@')
  if(!name||!domain)throw Error('A verified human account is required.')
  return ['gmail.com','googlemail.com'].includes(domain)?
    name.split('+')[0].replaceAll('.','')+'@gmail.com':name.split('+')[0]+'@'+domain
}

export function inspect(payload,reviewer,email,now) {
  if(identity(reviewer)===identity(email))throw Error('Independent reviewer required.')
  const input=JSON.parse(payload)
  if(typeof input.company!=='string'||input.company.length>120||/[\p{Cc}\p{Cf}]/u.test(input.company))
    throw Error('Invalid company label.')
  const {company,url,type}=makeReview(input.company,input.url,input.type)
  const records={}
  for(const {id} of checklist({type})){
    const entry=input.records?.[id]
    if(!entry)continue
    const {status,note,attestation}=entry
    if(!['supported','action','pending'].includes(status)||typeof note!=='string'||note.length>5000)
      throw Error('Invalid evidence record.')
    records[id]={status,note}
    if(attestation!==undefined) records[id].attestation={asOf:attestation?.asOf,value:attestation?.value}
  }
  const review={company,url,type,records}
  return {...review,grade:grade(review,now)}
}

export function publication(review,issued,approval){
  const {authority,source,caseId,signOff}=approval
  if(signOff!==true||typeof caseId!=='string'||!Object.hasOwn(authorityMethods,authority)||!Object.hasOwn(sourceMethods,source)||
    !/^[a-zA-Z0-9][a-zA-Z0-9_-]{2,39}$/.test(caseId))throw Error('Missing independent checks or case ID.')
  const {company,type,url}=review
  const letter=grade(review,issued)
  return {company,type,scope:['website','mobile'].includes(type)?url:'',grade:letter,issued,
    expires:expiresAt(letter,issued),revoked:false}
}

export function operator(){
  const cli=args=>execFileSync('gcloud',args,{encoding:'utf8'}).trim()
  const reviewer=cli(['auth','list','--filter=status:ACTIVE','--format=value(account)'])
  if(!/^[^\s@]+@[^\s@]+$/.test(reviewer)||reviewer.endsWith('gserviceaccount.com'))throw Error('Use a human project operator account.')
  const token=cli(['auth','print-access-token','--account='+reviewer])
  async function api(url,data){
    const response=await fetch(url,{method:data?'POST':'GET',headers:{
      Authorization:'Bearer '+token,'Content-Type':'application/json','x-goog-user-project':project},
      redirect:'error',signal:AbortSignal.timeout(20000),body:data?JSON.stringify(data):undefined})
    if(!response.ok)throw Error('Project request failed ('+response.status+'). Refresh the queue and verify permissions.')
    return response.json()
  }
  const get=path=>api(firestore+root+'/'+path)
  const commit=writes=>api(firestore+root+':commit',{writes})
  async function list(){
    const items=[]
    let cursor=''
    do {
      const page=await get('reviewQueue?pageSize=100&pageToken='+encodeURIComponent(cursor))
      for(const doc of page.documents||[])items.push({ticket:doc.name.split('/').pop(),submitted:doc.fields.submitted.timestampValue})
      cursor=page.nextPageToken
    }while(cursor)
    return items
  }
  async function decide(action,ticket,expected,options={}){
    if(!valid(ticket))throw Error('Invalid ticket.')
    const queue=await get('reviewQueue/'+ticket)
    const {owner:{stringValue:owner},reviewId:{stringValue:id},version:{integerValue:version}}=queue.fields
    if(!valid(owner)||!valid(id))throw Error('Invalid submission.')
    const name=root+'/members/'+owner+'/reviews/'+id
    const [{found,readTime}]=await api(firestore+root+':batchGet',{documents:[name]})
    const f=found?.fields
    if(f?.ticket?.stringValue!==ticket || f.version.integerValue!==version ||
        f.modified.timestampValue!==queue.fields.submitted.timestampValue)throw Error('Request changed.')
    const lookup=await api('https://identitytoolkit.googleapis.com/v1/projects/'+project+'/accounts:lookup',{localId:[owner]})
    const user=lookup.users?.[0]
    if(!user?.emailVerified||user.disabled||user.localId!==owner)throw Error('Verified owner required.')
    const now=Date.parse(readTime)
    const review=inspect(f.payload.stringValue,reviewer,user.email,now)
    const revision=fingerprint(JSON.stringify([ticket,queue.updateTime,found.updateTime,review]))
    if(action==='show')return {revision,review}
    if(expected!==revision)throw Error('Submission changed. Review the new version before signing.')
    const updated={payload:f.payload,version:field(Number(version)+1)}
    const writes=[{delete:queue.name,currentDocument:{updateTime:queue.updateTime}},
      {update:{name,fields:updated},updateTransforms:[{fieldPath:'modified',setToServerValue:'REQUEST_TIME'}],
        currentDocument:{updateTime:found.updateTime}}]
    if(action==='return'&&Object.hasOwn(returnReasons,options.reason)){
      updated.returnReason=field(options.reason)
      await commit(writes)
      return {returned:true}
    }
    if(action!=='issue')throw Error('Invalid review decision.')
    const publicationData=publication(review,now,options)
    const certificateId=randomUUID()
    const url='https://'+project+'.web.app/?verify='+certificateId
    updated.certificateId=field(certificateId)
    const qr=await QRCode.toDataURL(url,{width:320,margin:4})
    const evidence=fingerprint(JSON.stringify([owner,id,evidenceDigest(review)]))
    writes.push(create('certificates/'+certificateId,{...publicationData,qr}),
      create('certificateChecks/'+certificateId,{owner,reviewer,revision,evidence,authority:options.authority,
        source:options.source,caseId:options.caseId}),
      create('issuedEvidence/'+evidence,{certificateId}))
    await commit(writes)
    return {certificateId,url}
  }
  return {list,decide}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [action,ticket,revision,authority,source,caseId,confirm]=process.argv.slice(2)
  if(!['list','show','issue','return'].includes(action))throw Error('Choose list, show, return or issue. See certificates.md.')
  const service=operator()
  const result=action==='list'?await service.list():await service.decide(action,ticket,revision,
    {reason:authority,authority,source,caseId,signOff:confirm==='--approve'})
  console.log(JSON.stringify(result,null,2).replace(/[\p{Cf}\u2028\u2029]/gu,''))
}
