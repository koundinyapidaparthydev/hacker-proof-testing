# Offline desktop companion

Use this terminal tool to record what existing hardware or firewall documentation says. It does not contact devices, discover assets, inspect settings, read configurations, test controls or make network requests. It cannot verify a claim or issue a certificate.

## Start

Extract the entire HackerProof ZIP into a private local folder. With Node.js 22 or newer installed, open a terminal in that folder and run:

```sh
node companion.js
```

Keep the companion with the app's source modules. No dependency installation, server, account or internet connection is needed. Choose `hardware` or `firewall`. The default output is `hardware-evidence.json` or `firewall-evidence.json` in the current folder. To choose a new filename instead, run **one** of these examples:

```sh
node companion.js create hardware handover.json
node companion.js create firewall policy-review.json
```

## Record decisions

1. Review authorized, redacted records separately. Type `y` to opt in. Do not paste documents, names, identifiers, addresses, logs, settings or secrets. Your terminal may display what you type.
2. For each question, enter `y` for **Supported** or `n` for **Needs action**. Press Enter or type `skip` for unknown. Skipped questions are omitted; at least one decision is required.
3. Enter the source date in UTC, for example `2026-01-15`. Use the actual evidence date, not the export date. Use separate files for different dates or assets.
4. Check the decisions and summary. Only `y` or `yes` at the save prompt writes a file. Existing files are never overwritten. Choose a different filename if needed.

The unencrypted JSON contains only the format version, asset type, source date and answered control IDs with boolean values. Keep it private and outside any shared, synced or web-served folder. In HackerProof, open the matching assessment, choose **Import evidence**, review the preview and confirm. The file cannot identify the individual asset. Existing decisions and nonempty notes are skipped.

## Check an existing file

```sh
node companion.js check policy-review.json
```

Supply one local, regular UTF-8 `.json` file (up to 4 KiB), not a link or URL. The check validates the original file against the app's import rules without changing it. It prints only the asset type, source date, freshness and counts, not individual answers, file contents or paths.

- **Fresh** means the source date is 0–90 UTC days old, inclusive. Older evidence is stale. Future dates are invalid.
- **Complete** means every question was answered, even if every answer needs action. A valid partial or stale file still returns exit code `0`; an invalid or unreadable file returns `1`.

Run `node companion.js --help` for usage or `node --test companion.test.js` for offline CLI tests using temporary files.
