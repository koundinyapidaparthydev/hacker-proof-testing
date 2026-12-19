# Collection & analysis

This feature is for signed-in assessment owners using the Node server. It does not contact assets, inspect devices, verify evidence or collect system settings. Collection imports customer decisions. Analysis only suggests documentation to review.

## Opt in to a local evidence drop

1. In the assessment, choose **Collection & analysis → Enable scheduled collection**. This authorizes automatic application of eligible answers, without a second preview. For a one-off preview, use the ordinary **Import evidence** flow instead.
2. Expand **Prepare a redacted evidence file** and download the template. Confirm it belongs to this assessment; the file identifies the asset type, not the individual asset. Set `asOf` to the UTC evidence date, replace `null` with `true` (supported) or `false` (needs action), and remove unanswered entries. Example for a website:

   ```json
   {"version":1,"assetType":"website","asOf":"2024-05-01","controls":{"mfa":true,"backup":false}}
   ```

   Use UTF-8 JSON, at most 4 KiB. Use only those four fields, a real nonfuture date and at least one known control for the asset type. No duplicate keys, escapes, text notes, personal data, logs, configurations, attachments or secrets.
3. Give the completed file and the exact generated filename to the trusted server operator. A browser download alone does **not** place the file on the server. The operator creates the private `inbox` directory inside the server's `HP_DATA_DIR` (default `.hackerproof/inbox` under the application root). Keep this directory and its parent outside public file serving and under trusted operator control. Use a local filesystem, owner-only permissions, and atomically rename a finished regular file into place. Do not grant customers shared filesystem access. Never use links. Platforms without no-follow and nonblocking file-open support fail closed.
4. Choose **Sync now** or wait for the server timer. Reopen the dialog for the latest check and import times. Reload the assessment after a scheduled change. Existing decisions and nonempty notes are skipped. Changes pass through the normal versioned save, withdraw pending review requests and invalidate certificates. Missing, invalid or unreadable files do not change the assessment. Correct the file and retry if needed.

Each owner/assessment opt-in gets a random 192-bit filename. The server reads only that drop, never lists the inbox and never deletes files. Publish a new drop by replacing the previous one. Identical successfully processed bytes are skipped even after intervening files; a failed save can be retried. SQLite stores the binding, check/import metadata and successful file digests, not the input files. Normal assessment records retain the applied self-reports. **Disable collection** retires the filename and receipts; it does not undo imports. Remove retired files separately. Re-enabling creates a new filename.

## Documentation priorities

With no `OLLAMA_MODEL` set, **Summarize evidence** uses checklist rules, explicitly labeled **not AI**. It counts decisions and self-reports and lists up to three documentation needs, prioritizing action items, unreviewed controls and then confirmation of self-reports, by checklist priority.

For optional AI ranking, the operator must provision a trusted, offline-only Ollama instance on the **server** with a locally installed model supporting structured output. Disable Ollama cloud features (`OLLAMA_NO_CLOUD=1` on the Ollama service), prohibit outbound access and configure `OLLAMA_MODEL` on the app server with that local model name before startup. Do not use cloud models or a forwarding proxy. The app does not install models or check service availability at startup.

Only **Analyze with local AI** requests a ranking. The app sends a fixed prompt and candidate checklist IDs, titles, priorities, statuses and evidence-source categories directly to `http://127.0.0.1:11434/api/generate`. No names, asset addresses, user notes, dates, files or credentials are included. The local service may retain requests; configure its logging accordingly. The model can only select and order eligible control IDs. Counts, descriptions and documentation requests are application text, not model prose. Busy, timed-out (15 seconds), malformed, oversized or unavailable responses fall back to the non-AI rules. No candidates means no model call. Neither mode saves analysis, changes controls, assigns grades or issues certificates.

## Integration

- Call `installInsights({ app, db, auth, getReview, saveReview })` after authentication services, Origin checks and JSON parsing. Call the returned `collect()` from the server timer. It is synchronous; the module creates no independent timer. Each pass rechecks owner access and retires inaccessible or changed-scope bindings.
- All routes require authentication and ownership. `GET /api/insights/:id` returns status. POST to `/collection` with `{ "enabled": true, "version": 1 }` using the current version, or `{ "enabled": false }` to stop. POST `{}` to `/sync` for `{ state, review }` or `/analyze` for `{ ai, summary, requests, version }` under the same assessment path.
- Import `Insights` from `./Insights.jsx` in the modal and pass `api`, `review`, `user` and `onSave`. The callback receives the already-saved assessment; do not save it again.
- Run `node --test insights.test.js` with Node 22.24. Tests use in-memory SQLite, mocked filesystem and Ollama responses, and an ephemeral loopback Express listener. No real inbox or provider is needed.
