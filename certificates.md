# Documentation review certificates

The dashboard shows a provisional grade, including in guest mode. It measures recorded documentation decisions, not technical security. A certificate records an administrator’s review of a particular assessment version. It is not a technical test, accreditation, proof of asset ownership, compliance determination or guarantee.

## Grading and freshness

Check every control in the selected asset checklist. A gap is a **Needs action** decision. Priorities come from the checklist, not from submitted records. Apply these rules in order:

| Grade | Decision | Term from issue |
| --- | --- | --- |
| U | Any missing, pending or invalid decision, blank note, or invalid or stale attestation | Ineligible |
| D | At least one High-priority gap | Ineligible |
| A | All controls supported | 6 calendar months |
| B | One Medium or Standard gap, no High gaps | 3 calendar months |
| C | Two or more Medium or Standard gaps, no High gaps | 30 days |

Imported attestations must match the decision, with a real `asOf` date from 0 through 90 days ago in UTC. Import time does not refresh evidence. Review the source again before replacing old decisions. Manual notes require the administrator to confirm freshness; software cannot validate the underlying source. The server grades again at issue. A later change in the provisional grade due to aging does not rewrite the issued snapshot.

Calendar terms keep the UTC time and clamp to the last day of the destination month. For example, 31 August 2023 plus six months is 29 February 2024. Validity ends at the expiry instant, even between scheduled sweeps.

## Issue, share and reassess

1. In a server workspace, the owner requests review. Use a public-safe company name. Administrators can read the assessment and notes. A different administrator must review the requested version, record how authorization and sources were checked, confirm that the documentation is current and explicitly approve publication. The reviewer can also return a reason; the owner updates evidence and resubmits. Neither payment nor completion issues a certificate.
2. **Public verification & print** opens the live record. Print or save a PDF there. The QR points to the same public page. Anyone with the link can see the company, asset category, normalized website origin or app listing when applicable, grade, dates, certificate ID and status. Private hardware and firewall nicknames, account IDs, notes and evidence are omitted. Verify online before relying on a printed copy. An issued certificate does not prove the submitter owns that asset.
3. The dashboard reminds users in the final seven days and after expiry or revocation. The owner or an authorized administrator can revoke an active certificate or **Report material change** to revoke it immediately and prompt reassessment. Evidence changes, consent withdrawal and assessment deletion invalidate active certificates too. No email is sent.
4. Reassess, update the evidence and request a new review. A version cannot be certified twice. The server compares a digest of decisions, notes and attestation dates with the last issued record. Withdrawing and requesting again or changing only a save timestamp does not count as fresh evidence. New certificates get distinct links. Old links keep the original summary and final status, even after assessment deletion; the certificate ledger retains the digest and internal review, owner, reviewer and version identifiers.

## Integration and checks

Use Node 22.24 with `node:sqlite`, Express 5 and `qrcode`. Configure the server’s trusted `HP_ORIGIN` to the public HTTPS origin, with no trailing slash. Loopback works for local development, but a phone scanning a localhost QR will contact itself. No QR service, outbound testing or extra signing key is needed.

- `grading.js` exports `grade(review)` for the browser, printable report and server.
- `Certificates.jsx` exports `Certificates({ api, review, user, refresh })` and `Verification({ api, id })`. Import the `.jsx` extension explicitly. Render verification for `/?verify=<id>` without login. The client uses `api(path)` for GET and `api(path, body)` for JSON POST.
- `certificates.js` exports `installCertificates({ app, db, auth, origin, getReview })`. Install after JSON and origin checks, before error handling. The module creates its own SQLite table and index. `auth` sets `req.user`; synchronous `getReview(user, id)` must enforce access. The owner controls `requested`, and assessment versions must increase on change. Call returned `invalidate(id)` in the assessment mutation transaction and `sweep()` periodically. `statusFor(review)` supplies reminders for authorized assessments. All three are synchronous.
- Under `/api/certificates`, authenticated `GET /review/:id` returns status and reminders. `POST /review/:id/issue` takes `{ version, signOff: true, authority, source, caseId }`, recording how the reviewer checked authorization and sources. `POST /review/:id/revoke` and `POST /review/:id/change` take `{ id: certificateId }`. A reviewer can `POST /api/reviews/:id/return` with `{ version, reason }` to send the assessment back. Only `GET /verify/:id` is public; it returns the summary, verification URL and local QR PNG data URL. Status responses use `Cache-Control: no-store`. Missing or invalid IDs show as unavailable, not valid.

Run `node --test certificates.test.js` for isolated in-memory SQLite and loopback HTTP checks. For a manual check, use separate owner and administrator accounts, issue an eligible request, verify in a signed-out browser, then report a material change and reload the original link. It should read **Revoked**.
