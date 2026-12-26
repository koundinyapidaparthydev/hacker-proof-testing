# Test HackerProof

## Run locally (no GitHub minutes)

From the repository root, with Node 24.19.0 and npm:

```sh
nvm install 24.19.0
nvm use 24.19.0
npm ci --no-audit --no-fund
npx playwright install --only-shell chromium webkit
npm run test:all
```

On a fresh supported Linux host use `npx playwright install --with-deps --only-shell chromium webkit` instead. This also installs OS libraries and may need sudo. Setup downloads dependencies and browser binaries. No Firebase login, payment configuration, model service, cloud billing or test account is needed.

`npm test` runs the existing Node unit and integration tests. `npm run test:e2e` rebuilds `dist/` and `dist-firebase/` before running Playwright. `npm run test:all` runs both, stopping on a failed command. Don't run a second build at the same time.

To narrow a browser failure:

```sh
npm run test:e2e -- --project=node-chromium-desktop -g "Website:"
npm run test:e2e -- --project=firebase-webkit-phone
```

After a successful build of **both** targets, use `npx playwright test --list` to see the matrix or `npx playwright test --last-failed` to rerun failures without rebuilding. Rebuild after any app change. Look at the failing assertion and local `test-results/` for failure context and screenshots. There are no automatic retries.

## What runs

- The real Node app runs on `127.0.0.1:4391` with an in-memory SQLite database and an isolated inbox path. Operator settings for Stripe and Ollama are disabled. Tests register disposable accounts with generated passwords. Nothing from `.hackerproof/` is needed.
- An independent static server on `127.0.0.1:4392` serves the Firebase build without an API. Previews use guest-only behavior. Account sign-in is restricted to the registered Firebase Hosting domains. The separate cloud check below covers the deployed configuration.
- Keep both ports free. Playwright starts and stops both listeners and refuses to reuse running servers. Each test gets a new browser context. Tests reject unexpected off-origin HTTP requests and guest-host API calls. Store links and `.example` addresses are input labels only.
- Chromium and WebKit each run desktop and phone profiles on both targets. The phone profiles use touch, mobile layout and real browser engines. They are not physical iPhone or Android devices.
- Tests exercise root and hash navigation, the isolated demo, creating and deleting all four assessment types, saving and reopening decisions, search and filtering, action plans, reports, evidence import, install guidance, offline reviews and the portable HTML entry. Both guide videos must decode, advance the playback clock and pause. Node-only cases cover guest/account separation, sign-out and sign-in, review requests, rules-based analysis and sandbox billing.

Browser automation does not install an app on your OS or operate a PDF printer. For final device acceptance, use a trusted test site over HTTPS on a phone. Install from Safari's Share menu or Chrome's app menu, reopen once online, then check an offline guest edit and report on that same device. Use disposable records only. Check print preview manually for page breaks and legibility.

## Manual GitHub Actions run

The [HackerProof checks workflow](.github/workflows/test.yml) only runs on manual dispatch. Once it is on the default branch, go to **Actions → HackerProof checks → Run workflow**, select the branch and confirm. Pushes and pull requests do not trigger it.

Before starting, check the repository owner's **Settings → Billing and licensing → Usage** for GitHub Actions usage and remaining included minutes for the current cycle. Standard hosted runners are free for public repositories; private repositories draw from the owner's included allowance. The workflow cannot see the balance or enforce a free tier. If unsure, run locally. For a private repo, leave at least 15 included Linux minutes per run and check **Budgets and alerts** for a stop-usage limit before dispatch.

There is one standard Ubuntu job, with a 15-minute timeout, read-only repository permissions and no deployment, supplied secrets, cache or artifact uploads. A new dispatch cancels the previous run; already used minutes still count. Inspect the job log for test names, assertions and exit status.

### Cloud integration

Run `node scripts/check-cloud.mjs --candidate` after building Firebase. It uses the local candidate pages with production authentication and database services. Use `--live` to test the deployed pages. The script requires a signed-in Google Cloud operator for the configured project. It creates two isolated temporary identities on example.com, generates verification and recovery links without sending email, verifies cross-device synchronization and denied cross-account reads, then removes the temporary records and identities. It never edits existing users. Mail delivery to a real inbox is a separate check.

### Optional Node monitoring

The Node service checks due work once per minute. Set `HP_APPROVED_SITES` to a private JSON file under operator control, outside the web roots. Approval must identify the account ID, a future expiry, exact public HTTPS pages and any permitted same-origin asset URLs. Keep the list limited to trusted first-party public pages. Review each entry and remove it when authorization ends.

```json
[{
  "owner":"ACCOUNT_ID",
  "until":"2027-01-01T00:00:00Z",
  "pages":["https://shop.example/","https://shop.example/checkout"],
  "assets":["/styles.css","/store.js"]
}]
```

With installed Playwright Chromium and Vite available on the Node host, sign in, save a public assessment to the account, then select **Server checks**. File-based and fictional reports cannot be scheduled on the server. The browser worker starts a fresh isolated context for each approved page, blocks redirects, additional navigations, cookies on outgoing requests, WebSockets, unlisted resources and non-GET requests. It measures the restricted load and stores aggregate counts, never the page markup or values of storage entries. Do not treat restricted measurements as representative of a logged-in session.

An aborted or unreadable result retries twice before saving the partial report. The worker checks permissions again before writing and discards results after changes to the schedule or report. Run `node scripts/check-monitor.mjs` for a local, fully intercepted browser check. This optional service requires a running Node process with persistent private storage. Firebase Hosting does not run it.
