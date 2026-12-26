# HackerProof architecture

## Deployed and local boundaries

```mermaid
flowchart LR
  Visitor[Visitor browser]
  Hosting[Firebase Hosting<br/>dist-firebase build]
  SPA[React PWA<br/>main.jsx and workspace views]
  Auth[Firebase Authentication]
  Firestore[(Owner-only Firestore<br/>saved account reports)]
  Worker[Cloudflare Worker<br/>kp-live-demo]
  DO[(Durable Object SQLite<br/>sessions, quota, short-lived proofs)]
  Browser[Cloudflare Browser binding<br/>public page collection]
  Model[Cloud Run review endpoint<br/>Vertex AI Gemini]
  Local[Optional Node server<br/>Express + SQLite]
  LocalDB[(Local workspace.sqlite)]

  Visitor -->|loads app| Hosting --> SPA
  SPA -->|hosted account sign-in| Auth
  SPA -->|owner scoped report reads/writes| Firestore
  SPA -->|live review, quota, session| Worker
  Worker --> DO
  Worker --> Browser
  Worker -->|sanitized summary after consent| Model
  Visitor -. optional self-hosted workflow .-> Local --> LocalDB
```

Firebase Hosting serves only the static PWA from `dist-firebase/`. The hosted site does not include the Express server. The Node server and its SQLite database are a separate self-hosted workflow; they are not part of the Firebase deployment. Portable builds and local previews do not connect to the hosted account project.

## Live website review flow

```mermaid
sequenceDiagram
  actor Visitor
  participant UI as Hosted React page
  participant Worker as Cloudflare Worker
  participant Limits as Durable Object
  participant Browser as Cloudflare Browser
  participant Review as Cloud Run / Vertex AI

  Visitor->>UI: Open Website Evidence Review
  UI->>Worker: Create or resume signed demo session
  UI->>Worker: Read quota
  Worker->>Limits: Get session, IP and global allowance
  Limits-->>Worker: Quota status
  UI->>Worker: Start bounded public page review
  Worker->>Limits: Reserve allowance
  Worker->>Browser: Fetch allowed public HTTPS page and capture bounded viewports
  Browser-->>Worker: Screenshots, headings, links and limited inventory
  Worker->>Limits: Commit on success or refund on failure
  Worker-->>UI: Evidence and review activity events
  Visitor->>UI: Inspect evidence and approve AI summary
  UI->>Worker: Request defensive report
  Worker->>Review: Send sanitized feature summary
  Review-->>Worker: Defensive review report
  Worker-->>UI: Report for human review
```

The browser review is read-only and bounded. The Worker enforces public HTTPS validation, session and quota checks, redirect and external-host rules, and sends only the sanitized feature summary to the model endpoint after explicit approval. The report is rendered in the visitor's browser. Account report persistence, when signed in on the supported Hosting origin, uses Firebase Auth and owner-only Firestore rules; it is separate from the live Worker quota state.

## Main components

- **React PWA:** `main.jsx` routes the assessment workspace, public pages, account views, and `LiveReview.jsx`. Local guest records use browser storage.
- **Firebase Hosting and account data:** `firebase.json` publishes `dist-firebase/`; `cloud-target.js` enables hosted account integration only on the two official Firebase Hosting origins. Firebase Auth identifies the account, and Firestore rules restrict saved report access to the verified owner.
- **Shared live Worker:** `../live-demo-service/worker.mjs` exposes session, quota, website review, and report endpoints for the allowed demo origins. It uses Cloudflare Browser for bounded collection and calls the configured Cloud Run endpoint for AI review.
- **Durable Object:** The `LIMITS` binding stores short-lived session quota events, reservations, owner test allowances, reset records, and temporary host-verification proofs. It is not the customer report database.
- **Cloud Run review endpoint:** The Worker posts a sanitized context to the configured `/review` endpoint with a server-only shared secret. Cloud Run calls Vertex AI Gemini and returns a defensive report; the browser never receives model credentials.
- **Optional Node service:** `server.js` is a separate Express + SQLite deployment path for account portfolio, reviewer, certificate, and billing workflows. Firebase Hosting does not deploy or run it.

## Deployment ownership

| Surface | Source | Deployment target |
| --- | --- | --- |
| Public PWA | `work/hackerproof-release` | Firebase Hosting project `hacker-proof-7ba1a`, `dist-firebase/` |
| Shared demo APIs and browser collector | `work/live-demo-service` | Cloudflare Worker `kp-live-demo` plus its Durable Object |
| Defensive model endpoint | Worker configuration `REVIEW_MODEL_URL` | Cloud Run service `hackerproof-review` using Vertex AI |
| Full account/reviewer server | `work/hackerproof-release/server.js` | Optional separately operated Node service with private SQLite data |
