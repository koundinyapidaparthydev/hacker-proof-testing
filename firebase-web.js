import { initializeApp } from 'firebase/app'

// Hosting only uses the public web app identity. No Analytics, Auth, Firestore
// or Storage service is started; guest records must stay in this browser.
export const firebaseApp = initializeApp({
  projectId: 'hacker-proof-7ba1a',
  appId: '1:273420502978:web:ae7002d5485eb2613af85b',
  authDomain: 'hacker-proof-7ba1a.firebaseapp.com',
  messagingSenderId: '273420502978',
}, { automaticDataCollectionEnabled: false })
