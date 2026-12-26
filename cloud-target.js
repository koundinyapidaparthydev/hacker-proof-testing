// Keep portable files, local previews and arbitrary mirrors off the production project.
export const hostedAccounts=import.meta.env?.MODE==='firebase' &&
  ['https://hacker-proof-7ba1a.web.app','https://hacker-proof-7ba1a.firebaseapp.com'].includes(location.origin)
