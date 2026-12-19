import { assetLabel, firewall, hardware, mobile, websiteLabel } from './assets.js'

export const controls = [
  {
    id: 'mfa', title: 'Multi-factor authentication', category: 'Access control', priority: 'High',
    question: 'Does every administrator need a second factor to sign in?',
    evidence: 'A dated identity policy summary showing coverage of privileged roles.',
    action: 'Require MFA for all privileged roles and document any approved exceptions.',
  },
  {
    id: 'transport', title: 'Encryption in transit', category: 'Data protection', priority: 'High',
    question: 'Is encrypted transport required for all website traffic?',
    evidence: 'An approved hosting policy and certificate renewal record.',
    action: 'Require HTTPS for the website and assign ownership of certificate renewal.',
  },
  {
    id: 'access', title: 'Role-based access', category: 'Access control', priority: 'High',
    question: 'Do access grants match approved responsibilities?',
    evidence: 'A role matrix and the most recent access review decision.',
    action: 'Review grants with service owners, remove unnecessary access and schedule the next review.',
  },
  {
    id: 'backup', title: 'Backup & recovery', category: 'Resilience', priority: 'High',
    question: 'Can the team restore critical data within its recovery targets?',
    evidence: 'A recent restoration exercise summary and agreed recovery objectives.',
    action: 'Run a supervised restoration exercise in an isolated environment and record the results.',
  },
  {
    id: 'retention', title: 'Data retention', category: 'Data protection', priority: 'Medium',
    question: 'Are retention and deletion periods defined and applied?',
    evidence: 'An approved retention schedule and a dated deletion job summary.',
    action: 'Define retention periods by data type and assign a recurring deletion review.',
  },
  {
    id: 'logging', title: 'Audit logging', category: 'Monitoring', priority: 'Medium',
    question: 'Are sensitive administrative changes recorded and reviewed?',
    evidence: 'A redacted audit review summary with an owner and review frequency.',
    action: 'Record administrative changes without sensitive values and arrange recurring reviews.',
  },
  {
    id: 'patch', title: 'Software updates', category: 'Operations', priority: 'High',
    question: 'Are software updates assigned, scheduled and tracked?',
    evidence: 'An update policy and a recent maintenance completion record.',
    action: 'Assign a maintenance owner and set deadlines for routine and urgent updates.',
  },
  {
    id: 'secrets', title: 'Secret management', category: 'Data protection', priority: 'High',
    question: 'Are application secrets managed through approved storage and rotation processes?',
    evidence: 'A policy reference and last rotation review date. Do not provide any secret values.',
    action: 'Use managed secret storage and document rotation and revocation responsibilities.',
  },
  {
    id: 'response', title: 'Incident response', category: 'Resilience', priority: 'Medium',
    question: 'Is there a practiced process for escalating and resolving incidents?',
    evidence: 'A runbook reference and date of the latest tabletop exercise.',
    action: 'Assign responders, agree on escalation criteria and rehearse the runbook.',
  },
  {
    id: 'offboarding', title: 'Account offboarding', category: 'Access control', priority: 'High',
    question: 'Is access revoked promptly when staff or vendors leave?',
    evidence: 'A redacted offboarding review showing when access was removed.',
    action: 'Connect offboarding to access revocation and retain a record of completion.',
  },
  {
    id: 'release', title: 'Release approvals', category: 'Operations', priority: 'Medium',
    question: 'Are production changes independently reviewed before release?',
    evidence: 'A release approval record with the review date and rollback decision.',
    action: 'Require peer review and a rollback plan for production changes.',
  },
  {
    id: 'owner', title: 'Service ownership', category: 'Operations', priority: 'Standard',
    question: 'Does the website have a current owner and an escalation route?',
    evidence: 'A service directory reference and its last review date.',
    action: 'Record the responsible team, escalation route and next ownership review.',
  },
]

export const labels = { supported: 'Supported', action: 'Needs action', pending: 'Unreviewed' }

const checklists = { website: controls, mobile, hardware, firewall }
export const assetType = review => review.type ?? 'website' // Original v1 records had no type.
export const checklist = review => checklists[assetType(review)]

export function websiteOrigin(input) {
  const raw = input.trim()
  if (/[/?#]/.test(raw.replace(/^https?:\/\//i, '').replace(/\/$/, ''))) {
    throw Error('Use an HTTP or HTTPS website address without a page path.')
  }
  return websiteLabel(raw)
}

export function makeReview(company, url, type = 'website') {
  if (!company.trim()) throw Error('Enter the company name.')
  const label = assetLabel(type, url)
  const id = crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-')
  return { id, company: company.trim(), type, url: label, records: {} }
}

export function updateRecord(review, id, status, text) {
  if (!checklist(review).some(c => c.id === id) || !Object.hasOwn(labels, status)) throw Error('Invalid review entry.')
  const note = text.trim()
  if (status !== 'pending' && !note) throw Error('Add a short evidence reference or a reason for the decision.')
  const records = { ...review.records, [id]: { status, note, updated: new Date().toISOString() } }
  return { ...review, records }
}

export function summarize(review) {
  const rows = checklist(review).map(control => ({
    ...control, status: 'pending', note: '', ...review.records[control.id],
  }))
  const count = status => rows.filter(row => row.status === status).length
  const reviewed = rows.length - count('pending')
  const order = ['High', 'Medium', 'Standard']
  const actions = rows.filter(row => row.status === 'action')
    .sort((a, b) => order.indexOf(a.priority) - order.indexOf(b.priority))
  return { rows, actions, reviewed, count, percent: Math.round(100 * reviewed / rows.length) }
}

export const sample = {
  id: 'demo', company: 'Northstar Commerce', url: 'https://northstar.example',
  records: {
    mfa: { status: 'supported', note: 'Access review A-12 confirms all privileged roles use a second factor.' },
    transport: { status: 'supported', note: 'Hosting policy H-04 requires HTTPS. Certificate renewals are tracked by Platform.' },
    access: { status: 'action', note: 'The monthly access review was missed. The role matrix needs a new owner.' },
    backup: { status: 'pending', note: '' },
    retention: { status: 'action', note: 'The retention schedule excludes archived customer exports.' },
    logging: { status: 'supported', note: 'Review log L-11 documents weekly reviews by Operations.' },
    patch: { status: 'supported', note: 'Maintenance record M-17 covers the last scheduled update window.' },
    secrets: { status: 'supported', note: 'Quarterly rotation review R-03 signed off by Platform.' },
    response: { status: 'action', note: 'The escalation runbook has not been rehearsed since the team changed.' },
    release: { status: 'supported', note: 'Release record C-08 includes sign-off and a rollback plan.' },
  },
}
