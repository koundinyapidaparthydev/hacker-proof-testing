# HackerProof deployment preference

After completing a requested HackerProof application change, run the relevant tests, build and deploy the tested frontend to the existing Firebase Hosting project `hacker-proof-7ba1a` by default. Follow any later instruction to hold, preview only or skip deployment. Skip publishing for questions, planning and documentation-only changes.

Use `firebase deploy --only hosting --project hacker-proof-7ba1a --non-interactive` from this project. Verify the updated pages at https://hacker-proof-7ba1a.web.app/ before reporting deployment. Report any failures or features that did not go live. Hosting serves only `dist-firebase/`. Server features and local tools require separate infrastructure. Keep credentials and billing unchanged.
