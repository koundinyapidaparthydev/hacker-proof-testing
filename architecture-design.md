# Design and further flows

## Documentation review flow

```mermaid
flowchart LR
  Scope[Choose a scope<br/>website, app, hardware, firewall] --> Evidence[Compare each control<br/>with your records]
  Evidence --> Decide{Does the record<br/>answer it?}
  Decide -->|yes| Supported[Supported]
  Decide -->|documented gap| Action[Needs action]
  Decide -->|unknown| Open[Unreviewed]
  Supported --> Report[Report and grade]
  Action --> Report
  Open --> Report
  Action --> Plan[Prioritized action plan]
```

Links and device names are labels only. The documentation workspace does not visit them. Each changed save keeps up to ten earlier versions of an assessment. Grade U means evidence is missing or outdated. A means all controls are supported, B one lower-priority gap, C several and D a high-priority gap. A private grade is not a certification.

## Offline install and portable copy

```mermaid
flowchart TD
  Build[Vite build] --> Shell[Single self-contained page]
  Shell --> Portable[Portable HTML<br/>no network access]
  Shell --> PWA[Installable web app]
  PWA --> SW[Service worker caches<br/>a versioned shell list]
  SW --> Offline[Guest reviews keep working offline]
```

Scripts, styles and fonts are built into the page. The service worker caches a fixed list of files under a content-derived version and removes older versions when it activates. The walkthrough video and the diagram renderer are separate files that load only when asked for.

## Website quality check

```mermaid
sequenceDiagram
  actor Owner
  participant Page as Website checker
  participant Site as Owner's public page
  participant Store as This browser
  Owner->>Page: Enter a public URL and confirm permission
  Page->>Site: Read selected public HTML without cookies
  alt Cross-origin read is blocked
    Owner->>Page: Choose a saved HTML file instead
  end
  Page->>Page: Score markup checks locally
  Page->>Store: Save the report on request
  Owner->>Page: Compare with an earlier release
```

The checker is a separate document with its own content security policy. It reads HTML in the visitor's browser and scores markup. It does not measure security or certify anything.

## Privacy boundaries

| Data | Where it stays |
| --- | --- |
| Guest assessments and notes | This browser, unencrypted |
| Signed-in account reports | Owner-only Firestore records |
| Screenshots and page text from a live review | The visitor's session |
| Sanitized counts, header presence and rule names | Sent for AI review only after consent |

## Visual design

- **Paper and ink:** warm paper background, near-black type and one coral signal colour for actions and attention.
- **Type:** Inter for headlines and reading, a monospace face for labels and evidence references.
- **Motion:** used to show order and state, such as a scan in progress or a decision being recorded. Reduced-motion settings turn it off.
- **Accessibility:** outcomes are always written as text, never shown by colour or animation alone.
