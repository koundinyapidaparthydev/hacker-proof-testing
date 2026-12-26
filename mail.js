// A private HTTPS mail relay accepts {to,subject,text}. Never put credentials in the client bundle.
export async function deliver({email, link, purpose}) {
  const endpoint = new URL(process.env.HP_MAIL_URL)
  if (endpoint.protocol !== 'https:' || !process.env.HP_MAIL_KEY) throw Error('Mail unavailable')
  const subject = purpose === 'verify' ? 'Verify your HackerProof account' : 'Reset your HackerProof password'
  const result = await fetch(endpoint, {method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
    headers:{Authorization:'Bearer '+process.env.HP_MAIL_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({to:email,subject,text:subject+' within 30 minutes. Ignore this email if you did not request it.\n'+link})})
  if(!result.ok) throw Error('Delivery failed')
}
