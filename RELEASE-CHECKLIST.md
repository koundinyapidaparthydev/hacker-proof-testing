# HackerProof release checklist

The [free demo](https://hacker-proof-7ba1a.web.app/website.html#demo) is live on Firebase Spark. The deployed code is [abdc256](https://github.com/koundinyapidaparthydev/hacker-proof-testing/commit/abdc256e44acaeafa7628b56dded88b34830fa74) on redesign/workspace-ui. Billing remains off. Unchecked production items below require a running backend or external verification.

## 1. Establish the release baseline

- [x] Verify the existing release against all nine Firebase Hosting files and the three-page sample comparison.
- [x] Review prior tests for the animated public pages, workspace navigation, guest assessments, link ranking and selection, page ratings, history, scheduled reruns and printable comparisons.
- [x] Push the verified source to the existing GitHub release branch and verify the remote revision. Confirmed cec0105 on redesign/workspace-ui.

## 2. Accounts and persistent history

- [x] Enable production registration, verification, recovery and sign-out. Keep guest data separate.
- [x] Save private assessments and dated reports across devices. Verify account isolation, deletion, and edits from two clients.
- [x] Synchronize consented website history separately from local files and private markup.

Live integration used two temporary verified accounts. Registration, password reset links, denied unverified access, conflicting edits, cross-device sync, isolation, sign-out and deletion passed. Test email delivery was intercepted, and the one-time links were generated using the project operator account. All test records and accounts were removed.

- [ ] Verify real email delivery to an approved inbox.

## 3. Monitoring and measurements

- [ ] Schedule checks independently of browser sessions, with authorization, pause, retries, expiry and duplicate prevention.
- [ ] Automatically measure browser requests, transfer sizes, load times and application indicators for authorized pages. Keep secrets, personal data and response bodies out of reports.
- [ ] Verify scheduled history after closing the client and reopening on another device.

- [x] Verify local scheduling, catch-up, manual reruns, offline release watching, and server retry and authorization behavior using controlled fixtures.
- [x] Verify isolated browser measurements with approved resources and blocked unapproved calls. Production worker deployment remains open.

## 4. Customer experience

- [x] Show historical trends, actionable regressions, fixes, coverage changes and a prioritized next step.
- [x] Add in-product regression alerts and controls, with accessible mobile and desktop layouts.
- [x] Adapt onboarding to explicit preferences and subsequent activity, including help requests. Keep user control and an override.
- [x] Verify navigation, reduced motion, keyboard access and core workflows across desktop, tablet and mobile.

## 5. Production services

- [ ] Deploy the private reviewer queue, certificate approval, public verification, expiry and revocation. Verify owner and reviewer separation.
- [ ] Verify protected live payment configuration, checkout, subscription lifecycle and webhook reconciliation without making unauthorized charges.

- [x] Test owner and reviewer separation, issuance, revocation, expiry and payment mode isolation locally. Stripe tests used intercepted resources and generated signatures. No payments were submitted.

## 6. Final release

- [x] Run all unit, server and browser tests on the final source. Resolve failures and rerun affected workflows.
- [ ] Push changes, deploy frontend and services, verify live behavior, and record revisions, checks and remaining dependencies.

- [x] Push and verify the demo branch. Deploy the Firestore rules and all nine Hosting files. Compare each public response with the tested file and test the public root route.
- [x] Verify the hosted homepage, comparison, signup and recovery forms, and saved preferences at widths of 1280, 820 and 390 pixels.

## Release evidence

- 72 unit and server tests passed. Both production builds passed.
- The final browser run covered 380 cases across Node and Firebase in Chromium and WebKit, with desktop and phone profiles. It passed 341 cases before recovery. All 39 timeouts passed on an unchanged build using two workers.
- The first WebKit run exposed a starting URL input issue. The form now reads the field at submission. Both recovery and reload scenarios passed.
- The sample comparison reported two regressions, two fixes and a score of 79 for both releases.
- The private Firestore database is in us-central1. The Node service uses a separate persistent store. Hosting cannot run its worker, reviewer service or Stripe endpoint. No Google Cloud billing account was linked.
