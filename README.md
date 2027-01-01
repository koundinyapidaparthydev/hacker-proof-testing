# HackerProof · Assurance workspace

Review existing documentation for a website, mobile app, hardware group or firewall. This installable web app (PWA) runs on desktop and mobile. The documentation workspace treats links and nicknames as assessment labels. It never requests a pasted link, checks whether an app exists, inspects equipment, reads system settings or verifies a control independently.

## Review a page from your own AI

```sh
claude mcp add --transport http hackerproof https://kp-mcp.live-demo-service.workers.dev/hackerproof/mcp
```

The connector opens one public page in a read-only cloud browser and returns evidence. Your AI writes the report. No account is needed, and everyone shares 10 reviews a day. Review only pages you own or have permission to review. [Setup and data notes](https://hacker-proof-7ba1a.web.app/#/connect-ai)

## Run the full workspace

Extract the ZIP, open a terminal in the folder containing `package.json` and use Node.js 24.12+ (tested with 24.24) and npm:

```sh
npm ci
npm run build
npm start
```

Open **http://localhost:4180/**. Both `/` and `#/` open the assessment dashboard, showing your saved browser assessments or, when signed in, your account portfolio. Select **New assessment** to start or **Sign in** to use the server. On narrow screens, **Menu** contains **Portfolio**, **Methodology** and **Install app**.

The separate practice route is **http://localhost:4180/#/demo** (append `#/demo` to any build’s address). It has no dashboard link. Its fictional records exist only in memory. Use **View sample report**, **Reset** or **Exit demo** without changing your assessments.

Keep the process running. The server listens on loopback only. `PORT` changes the port. `HP_DATA_DIR` selects the private directory for `workspace.sqlite` and any evidence inbox (default `.hackerproof`); keep it outside `dist/` and any other publicly served folder. The archive includes a prebuilt `dist/` but no accounts, database, dependencies or settings.

### Firebase Spark deployment

The Firebase project is `hacker-proof-7ba1a`, not the separate `hackerproof` Google Cloud project. Keep Spark with no billing account linked. Use **Firebase Hosting**, not App Hosting. Do not upgrade to Blaze. The CLI configuration targets only `dist-firebase/`, which is separate from the Node server's `dist/`. Never put data, credentials or inbox files under either build folder.

Run `npm run build:firebase` and `npm run preview:firebase` to preview guest behavior. Only the two standard HTTPS hosting domains for this project use Firebase Authentication and the private Firestore database in us-central1. The app obtains its public settings from Hosting at runtime and checks the project and web app IDs. Analytics stays off. Portable files and development previews remain disconnected from customer accounts.

On the [hosted app](https://hacker-proof-7ba1a.web.app/), create an account, verify the email link and sign in. Use **Forgot password?** to request a reset. Opening a guest review never uploads it. **Copy local review** transfers current decisions after explicit confirmation. A signed-in user can save a copy of a website assessment or sample to the account. This transfers selected URLs and summary checks. Raw HTML, files, suggested links and browser schedules stay on the device. **Website reports** opens the same account on a second device. Use **Refresh reports** to pick up changes. A stale save fails until refreshed.

Firestore rules allow only the authenticated, verified owner to read and update their private collections. The saved report is a self-assessment. Its contents never grant a role, certificate or payment status. Deploy these rules separately with `firebase deploy --only firestore:rules --project hacker-proof-7ba1a`. The hosted build has no Express backend. Background browser workers, the administrator queue, issuing certificates and live Stripe processing require an independently deployed trusted service.

The [interactive release comparison](https://hacker-proof-7ba1a.web.app/website.html#demo) uses fictional releases without saving the reports. It shows how a score can stay at 79 while two checks break and two improve. The chart allows keyboard selection of recent reports. Use **Alerts on** to mute in-page regression alerts on this device. No email or push alert is sent.

### Try the Node customer and reviewer workflow

1. Select **Sign in → Create account**. Use a fictional email and a unique password of 12–128 characters. Server assessments and the guest workspace are separate. Signing in does not upload local data.
2. The account portfolio lists each asset with progress, grade and review status. Create an assessment and record decisions. The evidence plan names missing or outdated controls. Select **Request certificate review → Share and request** to share this assessment and its notes with administrators. Use only information approved for sharing. If issued, the company and website or app listing appear on a public record.
3. In another browser profile register a separate reviewer account and copy its ID from **Account**. There is no default administrator. In another terminal in the same folder, using the same `HP_DATA_DIR`, replace `ACCOUNT_ID` with that reviewer ID and run `node server.js promote ACCOUNT_ID`. Sign back in as the reviewer. `node server.js demote ACCOUNT_ID` removes the role. Either change ends that account's sessions.
4. Open **Admin**, select a pending request and review the read-only documentation. The reviewer can return a reason or, for an eligible assessment, record authorization and source checks and issue the certificate. **Public verification & print** opens a signed-out status page with QR and PDF printing. It omits private notes, account information and hardware/firewall nicknames. A localhost QR works only on the serving computer; cross-device links require a separately hosted server and a trusted HTTPS `HP_ORIGIN` without a trailing slash.
5. Both the owner and an authorized administrator can permanently revoke the certificate or report a material change. Editing evidence withdraws the request and invalidates the certificate. Refresh the original verification page to see its status. Reassess and update the evidence before requesting a replacement.

### Offline hardware and firewall companion

With Node.js 22+, from this folder:

```sh
node companion.js
node companion.js check hardware-evidence.json
```

The [companion](companion.md) writes a private JSON attestation for later import. It does not inspect devices.

### What runs automatically

- [Grading and certificates](certificates.md): **U** means incomplete or stale evidence. **D** means a high-priority gap. Neither is eligible. **A** (all supported), **B** (one lower-priority gap) and **C** (multiple lower-priority gaps) are eligible for 6 months, 3 months and 30 days respectively. Terms schedule reassessment, not a prediction of future safety. The server checks expiration every minute and at lookup. The dashboard shows reminders during the final week and after expiration or revocation. No email reminders are sent.
- [Collection & analysis](insights.md): opt in to scheduled imports from a private, operator-managed JSON inbox, checked every minute. Only empty decisions are populated. This is not device monitoring. Documentation suggestions use rules by default; a separately installed, offline Ollama model can optionally rank those suggestions. Neither changes the grade.
- [Billing](billing.md): simulate one-time or monthly support and cancellation locally. Stripe test credentials enable hosted test checkout and signed webhook updates. Live mode is separately gated. No live charges or paid certificates.

## Run the prebuilt guest app

Extract the entire ZIP. From the folder containing `launch.py`, run **one** command in a terminal:

- macOS or Linux: `python3 launch.py`
- Windows: `py -3 launch.py` (or `python launch.py` with Python 3 on PATH)

Use Python 3.8+; no package installs or internet connection are needed. Open **http://localhost:4179/** on the same computer, leave that terminal running during setup, and select **Install app**. The launcher only serves the built files on loopback. Press Ctrl+C to stop; run the same command to serve again. If the port is busy, use the portable file instead.

**No server or Python:** open `dist/hackerproof.html` directly in a modern browser. It includes all scripts, styles, fonts and video guides. This file is also available from **Install app → Download portable HTML** on the built site. It does not include saved data and cannot install itself. File storage varies by browser and file location.

### Installation and offline use

Use the production app over HTTPS or localhost. Open it once while the server is available. Check **Install app** for “Offline shell ready” before disconnecting. If offered, use **Install now**, or:

- **Desktop:** Chrome or Edge → address-bar install icon or browser menu → Install. On recent macOS, Safari → File → Add to Dock.
- **Android:** Chrome → ⋮ → Add to Home screen → Install.
- **iPhone/iPad:** Safari → Share → Add to Home Screen → enable Open as Web App if offered → Add.

Browser support and menu wording vary. On a phone, `localhost` means the phone itself. Use a trusted HTTPS copy of the contents of `dist/` on a dedicated origin, or a local server on that device. Do not expose the loopback launcher to the network. No hosted site or app store package is included. Launch the installed app once with its server available and check readiness there too. Cached files can be evicted; reconnect to the same server if needed. Close all app windows and reopen after serving an update.

Use the same profile, protocol, host and port for consistent guest persistence. Legacy `hackerproof:workspace:v1` reviews are read as website assessments. Guest data does not sync across origins (including different ports) or devices. Installed apps may have separate storage. Portable files opened in the same browser may share a workspace even from different folders. Do not rely on separate files for isolation. The Python launcher, static hosting, portable file and offline shell support guest mode only; accounts and live verification require the Node server.

## Work with assessments

1. Select an asset shortcut on the empty dashboard or choose **New assessment**. Enter a redacted company name. Website URLs are reduced to an HTTP(S) origin. Direct HTTPS `apps.apple.com` and `play.google.com/store/apps/details` links are normalized to the store and app ID, without tracking details. Use only nicknames for hardware and firewalls.
2. Choose **Review next** or open a control. Review the suggested documentation separately and record a redacted reference or a reason for follow-up. Use **Unreviewed** when you don't know. Expand **Evidence plan** for the full list of outstanding decisions.
3. **Action plan** sorts documented follow-ups by suggested priority, not measured severity. Save a new decision after reviewing updated evidence.
4. **View report → Print / Save PDF** exports the current decisions, notes, action plan and outstanding requests. Browser Back returns to the review. Use **Back to portfolio** to search by company, label or asset type, or select a status count to filter assessments. While signed in, **Open local workspace** opens a separate browser-only portfolio (`#/local`); **Account workspace** returns to the server portfolio (`#/workspace`).

**Video guides:** Select **Create an assessment** or **Review evidence** on the dashboard. Each silent 16-second animation includes a written walkthrough, inline playback controls and an MP4 (H.264) plus WebM (VP9) version embedded in the app. No video host or network connection is needed after installation. With reduced motion enabled, use the native play button to start.

Progress is supported plus needs action, divided by all controls (12 website, 8 each for mobile, hardware or firewall). A review can be 100% complete even when every control needs action. This custom checklist is not a security score, certification or compliance framework.

### Importing high-level attestations

Use **Import evidence → Download template** for the selected assessment. **Control IDs & questions** explains each key. Edit the JSON in a plain text editor. Replace `null` with a boolean for each known answer and **remove unanswered keys**. Set `asOf` to the evidence date (UTC). For example:

```json
{
  "version": 1,
  "assetType": "firewall",
  "asOf": "2026-01-15",
  "controls": { "policy": true, "exceptions": false }
}
```

The four files in `examples/` are fictional. Use only in a practice assessment of the matching type. They are not evidence for a real asset.

- Use a UTF-8 `.json` file up to 4 KiB. Only the four fields shown are accepted, once each, without escapes. `version` is the number 1. `assetType` must exactly match `website`, `mobile`, `hardware` or `firewall`. `asOf` must be a real, nonfuture `YYYY-MM-DD` date. Include at least one matching control ID and only literal `true` (Supported) or `false` (Needs action). No names, identifiers, file attachments, configuration, logs or free text.
- Choose the file, check the scope and preview, then confirm and apply. Nothing is applied on selection. The file cannot identify the individual asset; the reviewer is responsible for matching it. Existing decisions and nonempty notes are skipped. Omitted controls stay unchanged.
- Manual import records the self-reported value, source type, evidence date and import time, not the filename or file. Editing a decision manually replaces that attribution. The source is not authenticated. The separate owner report history retains up to ten prior versions of the decisions and their notes.

## Build from source

Use the same Node and npm versions as the full workspace:

```sh
npm ci
npm test
npm run build
npm run dev
```

`npm run dev` is for development only. `npm run build` generates both the standalone file and the installable production shell with a content-versioned worker. Use the launcher above to check installation and offline behavior.

## Local performance check

`npm run benchmark` uses a temporary SQLite database and one HTTP client on loopback. It creates an equal rotation of website, app, hardware and firewall assessments with dated answers. Each measurement includes parsing the response, five warmups and 50 sequential samples. The dashboard includes details for one selected assessment; `?selected=` with no ID sends no notes. These are local measurements, not estimates of simultaneous users or hosted latency.

- **1 assessment:** Dashboard 2,386 bytes, median 1.374 ms, p95 1.702 ms. Full list 2,290 bytes, median 1.370 ms, p95 2.101 ms. No additional database pages needed.
- **100 assessments:** Dashboard 34,680 bytes, median 5.037 ms, p95 6.295 ms. Full list 169,325 bytes, median 5.670 ms, p95 8.432 ms. SQLite growth 245,760 bytes.
- **500 assessments:** Dashboard 168,080 bytes, median 24.256 ms, p95 31.576 ms. Full list 846,525 bytes, median 22.711 ms, p95 26.569 ms. SQLite growth 1,183,744 bytes.

Growth counts allocated pages above the signed-in, empty workspace, excluding the write-ahead log. At 500 assessments the dashboard transfers about 80% fewer bytes but takes longer to compute than the full list. The server still reads every authorized assessment to calculate summaries; measure concurrent use and add pagination before extrapolating to larger portfolios.

## Incident library

**Research cutoff: December 18, 2026.** Choose the service you operate. Each Markdown chapter contains 40 numbered defensive lessons, with incident reporting, an interpretation and a concrete record to review. These reference documents are separate from the app’s four checklists.

- [Web applications](incident-library/web-apps.md) — browser-facing products and online services.
- [Mobile apps](incident-library/mobile-apps.md) — mobile products, devices and platform controls.
- [Wi-Fi and internet access](incident-library/wifi-internet.md) — wireless access, connectivity and network operators.
- [APIs and integrations](incident-library/apis.md) — data exchange between services and partners.
- [Servers and cloud infrastructure](incident-library/servers.md) — hosting and infrastructure operations.
- [Embedded software and firmware](incident-library/embedded.md) — trusted software on hardware and its lifecycle.
- [Internet of Things](incident-library/iot.md) — connected products and the services behind them.
- [Industrial machinery](incident-library/machinery.md) — controls, physical safety and production continuity.

### How to use the reporting

1. **Read the source.** Start with the named event, date and observed effect. A report about a shutdown does not prove that an attacker controlled the equipment. A potential impact is not an observed harm. Later disclosures may change the account.
2. **Decide whether the dependency exists here.** Identify the owner, the service or physical process at stake and the safeguard you expect. Distinguish one shared supplier from genuinely independent fallback options.
3. **Request existing evidence.** Use dated, redacted records from an authorized owner. Record what they establish and what remains unknown. No live testing or changes to equipment are needed.
4. **Track a decision and a follow-up.** Assign an owner, due date and acceptance criteria to each gap. Close it only after a second review of updated evidence. For safety-critical equipment, defer decisions to qualified operations and safety personnel.

**Example:** [Industrial lesson 21](incident-library/machinery.md#21-remote-supervision-can-stop-while-generation-continues) describes a loss of remote supervision while electricity production continued. A production chart supports a claim about output, not about remote visibility. Ask the operations lead for a separate record of data freshness and control availability. If only the production chart is available, leave remote supervision unreviewed.

The 320 entries are not 320 unique incidents or attack techniques. One event can teach several different lessons. The selection includes recent news, first-party accounts, government notices and older documented cases; it is not an exhaustive list, a frequency ranking or a security certification. **Observed** describes the linked reporting. **Lesson** and **Review** are interpretations and defensive recommendations, not claims about the affected organization's internal practices.

## Data limits

Use synthetic or redacted information. Never enter personal information, credentials, confidential evidence or secrets in assessment fields.

This product is a documentation review of submitted records. It is not technical validation: it does not test systems, inspect devices or confirm that a control works in production.

Minimum inputs for a usable decision: a company name, one asset label, and for each control either a yes/no attestation dated in UTC or a short redacted reference. Optional later: a review request, reviewer case ID and billing simulation. Original records stay with the owner.

Retention: guest reviews remain in browser storage until deleted or cleared. Account assessments remain until deleted. Node sessions expire after eight hours or end earlier on logout or suspension. There is no automatic purge of activity, certificate summaries or private reviewer checks (authorization method, source method and case ID). These remain in the operator's database after assessment deletion. The demo never writes guest or account storage.

Guest reviews are stored unencrypted in browser storage; anyone using that profile can read them, and clearing browser data can erase them. The private Node service stores account records in SQLite and salts and hashes passwords. Its HTTPS configuration requires a mail relay. Hosted Spark accounts use Firebase Authentication and owner-only Firestore documents. The Firebase client reads the signed-in owner’s reports and their saved versions. Sign out on a shared device. Account verification does not establish asset ownership.

Administrators can view accounts, recent activity and requested reviews. Suspensions end customer sessions, withdraw requests and invalidate certificates. Deleting an assessment does not erase exported reports, activity records, operator-managed inbox files or issued certificate summaries. Anyone with the verification link can still see a revoked or expired record. The full private report includes notes; share only the verification link when that is all the recipient needs.

### Website quality trial

Open `/website.html` or choose **Check a website** on the hosted homepage. The sample store is fictional and makes no requests. This tool has its own document and content policy. The documentation workspace and portable review file keep their existing connection restrictions.

With permission, enter a final public HTTPS URL without credentials, query parameters or fragments. The browser reads one HTML document and lists up to 12 unique same-origin navigation choices from the first 500 links. Checkout and cart come first. The visitor can select up to two additional pages. Direct reads omit cookies, reject redirects and have a 2 MB limit and 10 second timeout. Sites must allow browser cross-origin reads. For blocked or script-rendered pages, select a saved public HTML file. The files are processed locally. Use a copy without customer or session data.

Every applicable markup check earns one point. The overall score is 100 times the total passed divided by total applicable, rounded to the nearest integer. Unreadable pages receive no grade. A page's HTML retrieval time and the number of resource references do not describe the complete page load. Optional Lighthouse JSON for the exact page contributes network totals and largest contentful paint separately. The report does not measure security, verify transactions or certify compliance.

### Repeat checks and report history

- On the results page, **Save assessment** keeps up to 30 reports per starting URL in this browser. The checker stores selected URLs, check outcomes, page counts, sizes and imported measurement totals. It discards page contents, discovered links, file names and raw Lighthouse data. Anyone using that browser profile can open these reports. **Delete history** removes that site and cancels repeat checks.
- **Run again** rereads only the approved pages with the same restrictions as the first check. Under **Repeat checks**, choose hourly, daily or weekly only with permission. Leave the checker open. Browsers can throttle background tabs. Reopening performs one overdue check per site and sets the next due time from completion. Off cancels scheduling. Saving a fresh manual assessment disables the previous schedule. Files require fresh uploads. The sample has its own history and simulated releases.
- The comparison matches URL and check name. A pass turning into a failure is a regression. A failure turning into a pass is a fix. Coverage, source and footprint changes appear separately. After a failed read the next successful run compares with the most recent readable result for a page that stayed in scope. Changes in coverage suppress the overall score difference. Imported Lighthouse values are compared only when available.
- In the workspace choose **View report → Report history**. Each changed evidence save or import retains up to ten previous versions per assessment, starting with the first recorded decision. Dates on historical reports use the saved evidence time. Current grades reflect today's evidence freshness. Guest versions stay in the local profile. Account versions are in SQLite and available to the owner only. A copy to an account transfers only current records. Deleting an assessment removes its versions. Printed files remain separate.

### Check exported pages after each release

With this repository's existing Playwright Chromium and a current Node build (`npm run build`), place a pages.json file beside one to three authorized public HTML exports in a private folder outside any web root. Use a different folder per starting URL. Use simple HTML filenames, each up to 2 MB.

```json
[
  {"url":"https://shop.example/","file":"home.html"},
  {"url":"/checkout","file":"checkout.html"}
]
```

Run `npm run check:release -- /private/store/pages.json` after each build, or append `--watch` to check for updated files every five seconds until stopped. The watcher reads its configuration once. Restart after editing the page list. Publish the exports together before checking. The isolated browser runs offline. No account or hosted scheduler is required.

The private folder's `.hackerproof/reports/` holds a dated PDF for each completed run and history.json for the last 30 reports. Keep this directory across builds and use one writer. PDFs remain until removed. A single run exits with 2 for newly regressed checks, 1 for a failed run and 0 for a first baseline or no new regressions. An unchanged existing failure does not count as a new regression. Review the PDF for all open issues.
