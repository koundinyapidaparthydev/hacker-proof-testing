# HackerProof release checklist

Check off production items only after testing the deployed behavior. A local pass alone leaves the production item open.

## 1. Establish the release baseline

- [x] Verify the existing release against all nine Firebase Hosting files and the three-page sample comparison.
- [x] Review prior tests for the animated public pages, workspace navigation, guest assessments, link ranking and selection, page ratings, history, scheduled reruns and printable comparisons.
- [x] Push the verified source to the existing GitHub release branch and verify the remote revision. Confirmed cec0105 on redesign/workspace-ui.

## 2. Accounts and persistent history

- [ ] Enable production registration, verification, recovery and sign-out. Keep guest data separate.
- [ ] Save private assessments and dated reports across devices. Verify account isolation, deletion, and edits from two clients.
- [ ] Synchronize consented website history separately from local files and private markup.

## 3. Monitoring and measurements

- [ ] Schedule checks independently of browser sessions, with authorization, pause, retries, expiry and duplicate prevention.
- [ ] Automatically measure browser requests, transfer sizes, load times and application indicators for authorized pages. Keep secrets, personal data and response bodies out of reports.
- [ ] Verify scheduled history after closing the client and reopening on another device.

## 4. Customer experience

- [ ] Show historical trends, actionable regressions, fixes, coverage changes and a prioritized next step.
- [ ] Add in-product regression alerts and controls, with accessible mobile and desktop layouts.
- [ ] Adapt onboarding to explicit preferences and subsequent activity, including help requests. Keep user control and an override.
- [ ] Verify navigation, reduced motion, keyboard access and core workflows across desktop, tablet and mobile.

## 5. Production services

- [ ] Deploy the private reviewer queue, certificate approval, public verification, expiry and revocation. Verify owner and reviewer separation.
- [ ] Verify protected live payment configuration, checkout, subscription lifecycle and webhook reconciliation without making unauthorized charges.

## 6. Final release

- [ ] Run all unit, server and browser tests on the final source. Resolve failures and rerun affected workflows.
- [ ] Push changes, deploy frontend and services, verify live behavior, and record revisions, checks and remaining dependencies.
