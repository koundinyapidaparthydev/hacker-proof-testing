export const assets = {
  website: { name: 'Website', field: 'Website address', placeholder: 'https://example.com',
    help: 'Only the site origin is saved. Page paths, queries and fragments are discarded.' },
  mobile: { name: 'Mobile app', field: 'App Store or Google Play link', placeholder: 'https://apps.apple.com/us/app/id123456789',
    help: 'Paste an HTTPS listing link. Only the store and app ID are kept, without tracking details.' },
  hardware: { name: 'Hardware', field: 'Hardware label', placeholder: 'Workshop tablets',
    help: 'Name a device group or product. Omit serial numbers, technical details and locations.' },
  firewall: { name: 'Firewall', field: 'Firewall label', placeholder: 'Office perimeter policy',
    help: 'Use a policy nickname. Omit network addresses, rules and configuration details.' },
}

function parseAddress(input, message) {
  const raw = input.trim()
  if (raw.length > 4096 || /[\s\\\p{Cc}\p{Cf}]/u.test(raw) ||
      !/^https?:\/\/[^/?#@%]+(?:[/?#]|$)/i.test(raw)) throw Error(message)
  try { return new URL(raw) } catch { throw Error(message) }
}

export function websiteLabel(input) {
  const raw = input.trim()
  const message = 'Enter a website like https://example.com without sign-in information.'
  const url = parseAddress(/^[a-z][\w+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`, message)
  if (url.hostname.length > 253 || !url.hostname.includes('.') ||
      url.hostname.split('.').some(part => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))) {
    throw Error(message)
  }
  return url.origin
}

export function listingLabel(input) {
  const message = 'Use a direct HTTPS listing from apps.apple.com or play.google.com.'
  const url = parseAddress(input, message)
  const direct = /^https:\/\/(?:apps\.apple\.com|play\.google\.com)(?::443)?\//i
  const path = input.trim().split(/[?#]/)[0]
  if (!direct.test(path) || /\/(?:\.|%2e){1,2}\//i.test(path)) throw Error(message)
  if (url.host === 'apps.apple.com') {
    const match = url.pathname.match(/^\/(?:[a-z]{2}\/)?app\/(?:[^/]+\/)?id([1-9]\d{0,18})\/?$/)
    if (match) return `https://apps.apple.com/app/id${match[1]}`
  }
  if (url.host === 'play.google.com' && /^\/store\/apps\/details\/?$/.test(url.pathname)) {
    const ids = url.searchParams.getAll('id')
    if (ids.length === 1 && ids[0].length <= 255 && /^[a-z]\w*(?:\.[a-z]\w*)+$/i.test(ids[0])) {
      return `https://play.google.com/store/apps/details?id=${ids[0]}`
    }
  }
  throw Error(message)
}

export function assetLabel(type, input) {
  if (type === 'website') return websiteLabel(input)
  if (type === 'mobile') return listingLabel(input)
  if (!Object.hasOwn(assets, type)) throw Error('Choose a valid asset type.')
  const label = input.trim()
  if (!/^[\p{L}\p{N}][\p{L}\p{N} &()_-]{0,79}$/u.test(label)) {
    throw Error('Use a short nickname with letters, numbers, spaces or & ( ) _ - only.')
  }
  return label
}

export const mobile = [
  {
    id: 'permissions', title: 'Permission requests', category: 'Privacy', priority: 'High',
    question: 'Is every requested permission justified by a current app feature?',
    evidence: 'A dated sign-off on permission purposes and user choices.',
    action: 'Ask the product owner to retire unjustified permissions and document remaining purposes.',
  },
  {
    id: 'storage', title: 'On-device data', category: 'Data protection', priority: 'High',
    question: 'Does policy limit what the app retains locally and cover deletion at sign-out?',
    evidence: 'Approved data lifecycle summary covering local storage and sign-out.',
    action: 'Define retention and deletion rules for on-device data with the privacy team.',
  },
  {
    id: 'distribution', title: 'Store release approval', category: 'Distribution', priority: 'High',
    question: 'Does each store release have an accountable approver and a documented recovery plan?',
    evidence: 'A redacted release approval and recovery decision for the current version.',
    action: 'Require a second reviewer and a documented response to a failed rollout.',
  },
  {
    id: 'disclosure', title: 'Store privacy disclosures', category: 'Privacy', priority: 'Medium',
    question: 'Are the store disclosures reconciled with approved data uses at each release?',
    evidence: 'Last disclosure review date and approval outcome.',
    action: 'Assign a reviewer to reconcile the listing with approved data practices.',
  },
  {
    id: 'sdk', title: 'Third-party SDK review', category: 'Suppliers', priority: 'High',
    question: 'Are third-party libraries subject to a documented privacy and support review?',
    evidence: 'A supplier review decision covering third-party data use and support.',
    action: 'Require documented approval before adding or renewing an SDK.',
  },
  {
    id: 'versions', title: 'Supported OS versions', category: 'Lifecycle', priority: 'Medium',
    question: 'Are platform support windows and end-of-support notices documented?',
    evidence: 'Published support policy and date of the last platform review.',
    action: 'Agree on support windows and how affected users will be notified.',
  },
  {
    id: 'notifications', title: 'Lock screen privacy', category: 'Privacy', priority: 'Medium',
    question: 'Does policy prevent sensitive content in lock screen notifications?',
    evidence: 'Design review summary for notification content and defaults.',
    action: 'Require privacy review of notification templates and user preferences.',
  },
  {
    id: 'publisher', title: 'Publisher oversight', category: 'Ownership', priority: 'Standard',
    question: 'Is a team responsible for store notices, user reports and publisher continuity?',
    evidence: 'Publisher ownership review and handover policy reference.',
    action: 'Document publisher responsibilities, backup ownership and escalation procedures.',
  },
]

export const hardware = [
  {
    id: 'custody', title: 'Physical custody', category: 'Ownership', priority: 'High',
    question: 'Is each handover covered by a documented chain of custody?',
    evidence: 'A dated handover policy review without device or staff identifiers.',
    action: 'Assign a custodian and require documented acceptance at each transfer.',
  },
  {
    id: 'firmware', title: 'Firmware maintenance', category: 'Lifecycle', priority: 'High',
    question: 'Are supplier maintenance notices reviewed and firmware changes formally approved?',
    evidence: 'Maintenance policy and last approval summary from the qualified owner.',
    action: 'Assign supplier notice review and require a safety sign-off on maintenance decisions.',
  },
  {
    id: 'repair', title: 'Authorized servicing', category: 'Suppliers', priority: 'High',
    question: 'Are repairs restricted to authorized providers under a documented handling policy?',
    evidence: 'Approved repair policy and a redacted service review decision.',
    action: 'Document authorized service providers and custody conditions for repairs.',
  },
  {
    id: 'retirement', title: 'Safe retirement', category: 'Data protection', priority: 'High',
    question: 'Does retirement require evidence of approved data disposal and responsible recycling?',
    evidence: 'A redacted retirement decision and disposal policy reference.',
    action: 'Require a disposal attestation from the responsible team before closing retirement.',
  },
  {
    id: 'support', title: 'Supplier support window', category: 'Lifecycle', priority: 'Medium',
    question: 'Are end-of-support dates and replacement decisions reviewed regularly?',
    evidence: 'Lifecycle review summary with the next decision date.',
    action: 'Assign lifecycle reviews and agree on replacement criteria before support ends.',
  },
  {
    id: 'loss', title: 'Loss reporting', category: 'Response', priority: 'High',
    question: 'Is there a documented reporting route for damaged, missing or suspect equipment?',
    evidence: 'Reporting policy and date of the last staff briefing.',
    action: 'Clarify reporting responsibilities and when to involve qualified safety staff.',
  },
  {
    id: 'continuity', title: 'Equipment continuity', category: 'Resilience', priority: 'Medium',
    question: 'Is there an approved continuity plan for equipment unavailability?',
    evidence: 'Summary of a continuity planning review by operations and safety owners.',
    action: 'Document approved alternatives and recovery responsibilities with operations.',
  },
  {
    id: 'sourcing', title: 'Approved sourcing', category: 'Suppliers', priority: 'Standard',
    question: 'Do procurement decisions require an approved supplier and acceptance record?',
    evidence: 'A procurement assurance summary and latest acceptance decision.',
    action: 'Agree on sourcing criteria and document acceptance responsibilities.',
  },
]

export const firewall = [
  {
    id: 'policy', title: 'Traffic policy approval', category: 'Governance', priority: 'High',
    question: 'Does an approved policy limit traffic permissions to documented business needs?',
    evidence: 'A dated policy approval summary, without addresses or rules.',
    action: 'Assign business ownership and require justification for permitted traffic.',
  },
  {
    id: 'exceptions', title: 'Exception expiry', category: 'Governance', priority: 'High',
    question: 'Does each firewall policy exception have an owner and an expiry decision?',
    evidence: 'A redacted exception review outcome without technical details.',
    action: 'Require named ownership and renewal decisions before exceptions expire.',
  },
  {
    id: 'changes', title: 'Change authorization', category: 'Change control', priority: 'High',
    question: 'Do firewall policy changes require independent approval and a recovery decision?',
    evidence: 'A change management sign-off summary only.',
    action: 'Require independent sign-off and an approved recovery plan for changes.',
  },
  {
    id: 'administration', title: 'Administrative oversight', category: 'Access control', priority: 'High',
    question: 'Is administrative responsibility restricted to approved roles and periodically reviewed?',
    evidence: 'Summary of a privileged role review, without any identities.',
    action: 'Assign periodic reviews of administrative roles to an independent owner.',
  },
  {
    id: 'recertification', title: 'Policy recertification', category: 'Governance', priority: 'Medium',
    question: 'Do policy owners periodically confirm the continued business need for permissions?',
    evidence: 'Most recent policy renewal outcome and next review date.',
    action: 'Schedule recurring recertification and record decisions on outdated permissions.',
  },
  {
    id: 'escalation', title: 'Alert escalation', category: 'Monitoring', priority: 'Medium',
    question: 'Are review responsibilities and escalation times for firewall alerts defined?',
    evidence: 'Escalation policy and date of the last oversight review. Do not include logs.',
    action: 'Document review coverage, escalation timing and ownership of follow-ups.',
  },
  {
    id: 'fallback', title: 'Service continuity', category: 'Resilience', priority: 'High',
    question: 'Does the continuity plan address firewall service disruption and recovery ownership?',
    evidence: 'Continuity approval and a summary of the most recent planning exercise.',
    action: 'Confirm continuity responsibilities and escalation criteria with service owners.',
  },
  {
    id: 'renewal', title: 'Support renewal', category: 'Lifecycle', priority: 'Standard',
    question: 'Does an owner track firewall product support and renewal decisions?',
    evidence: 'Lifecycle policy and redacted support review date.',
    action: 'Assign responsibility for product support dates and renewal planning.',
  },
]
