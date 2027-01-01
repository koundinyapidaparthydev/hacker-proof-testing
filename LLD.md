# HackerProof low-level design

## LLD: review from your AI

```mermaid
sequenceDiagram
  actor Owner
  participant AI as AI app
  participant MCP as MCP Worker
  participant API as Review Worker
  participant Limits as Durable Object
  participant Browser as Cloud browser

  Owner->>AI: Review my page
  AI->>MCP: review_page(url, confirm_authorized)
  alt Not confirmed
    MCP-->>AI: Ask the owner first
  else Confirmed
    MCP->>API: review(url)
    API->>API: Require public HTTPS address
    API->>Limits: reserve
    API->>Browser: Open page, block other hosts and non-GET
    Browser-->>API: Headers, signals, text, screenshots
    API->>Limits: commit, or refund on failure
    API-->>MCP: Evidence and reviews left
    MCP-->>AI: Structured evidence
    AI->>MCP: get_review_guide
    AI-->>Owner: Report to verify
  end
```

## LLD: allowance states

```mermaid
stateDiagram-v2
  [*] --> Checking: review requested
  Checking --> Refused: pool or capacity used up
  Checking --> Reserved: place held
  Reserved --> Committed: evidence collected
  Reserved --> Refunded: collection failed
  Committed --> [*]
  Refunded --> [*]
  Refused --> [*]
```

## LLD: evidence collector

```mermaid
flowchart TD
  URL[Address] --> Check{Public HTTPS host?}
  Check -->|no| Stop[Refuse]
  Check -->|yes| Load[Load in an isolated browser<br/>15 second limit]
  Load --> Scroll[Up to five scroll positions]
  Scroll --> Shots[Up to three screenshots]
  Scroll --> Text[Headings, links, text, forms]
  Load --> Source[Re-read same-host HTML, CSS and JS<br/>no cookies]
  Source --> Signals[Fixed-rule code signals]
  Load --> Headers[Five security headers]
  Shots --> Out[Evidence]
  Text --> Out
  Signals --> Out
  Headers --> Out
```

## LLD: hosted account data

```mermaid
erDiagram
  MEMBER ||--o{ REVIEW : owns
  MEMBER ||--o{ SITE : owns
  REVIEW ||--o| REVIEW_TICKET : "is queued by"
  REVIEW ||--o| CERTIFICATE : "may receive"
```

- Only the verified owner can read or write a saved report.
- Each save must raise the version by one, so a stale save fails.

## LLD: how a grade is decided

```mermaid
flowchart TD
  Controls[Controls with your evidence] --> Fresh{Missing or outdated?}
  Fresh -->|yes| U[Grade U]
  Fresh -->|no| Gaps{Gaps documented?}
  Gaps -->|none| A[Grade A]
  Gaps -->|one lower priority| B[Grade B]
  Gaps -->|two or more lower priority| C[Grade C]
  Gaps -->|any high priority| D[Grade D]
```

A private grade is not a certification.
