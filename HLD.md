# HackerProof high-level design

## HLD: system context

Three ways in, each with its own trust boundary.

```mermaid
flowchart LR
  Owner([Site owner])
  AI[Your AI app]
  Web[HackerProof web app]
  MCP[MCP connector]
  API[Review API]
  Page[(One public web page)]
  Account[(Account reports)]

  Owner --> Web
  Owner --> AI
  AI -->|review_page| MCP
  MCP -->|private link| API
  Web -->|live review| API
  API -->|read only| Page
  Web -->|signed in only| Account
```

## HLD: containers

```mermaid
flowchart TB
  subgraph Device[Your device]
    PWA[React PWA<br/>guest reviews in browser storage]
    Client[AI app]
  end
  subgraph Google[Firebase]
    Hosting[Hosting]
    Auth[Authentication]
    Store[(Firestore<br/>owner-only reports)]
  end
  subgraph Edge[Cloudflare]
    Connector[MCP Worker<br/>three tools]
    Review[Review Worker]
    Limits[(Durable Object<br/>allowances)]
    Browser[Cloud browser]
  end
  Model[AI summary service<br/>web app only, after consent]

  Hosting --> PWA
  PWA --> Auth
  PWA --> Store
  PWA --> Review
  Client --> Connector --> Review
  Review --> Limits
  Review --> Browser
  Review --> Model
```

- The connector calls no model. Your AI writes the report.
- Connector users share one daily pool of reviews.
