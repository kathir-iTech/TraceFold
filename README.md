# TraceFold

**Share the bug. Keep the evidence.**

[Open the app](https://tracefold-3447.web.app) · [How to use](https://tracefold-3447.web.app/#guide) · [Project & proof](https://tracefold-3447.web.app/#project) · [Checks](../../actions/workflows/verify.yml)

TraceFold turns a private browser network capture into a reviewable bug handoff. Remove credentials and private context, keep useful identities distinct through aliases, and check whether selected relationships survive. Only the exact revision you approve can reach cloud analysis or an export.

![TraceFold workbench showing the workspace mismatch before sharing](docs/images/workbench.png)

## Try the judge path

No sign-in or API key is needed on the hosted app.

1. **Select evidence:** the synthetic example requests workspace A but receives a document belonging to B. The comparison makes that mismatch visible with shared aliases.
2. **Try collapsing aliases:** one generic placeholder hides the difference. Turn the switch off to restore it.
3. **Review sharing:** inspect original and shared values side by side. Credentials stay locked to Remove. Open the exact JSON packet, confirm your review, then select **Approve & continue**.
4. **Build handoff:** a deterministic local report appears immediately. Optionally choose **Explain approved evidence** for a real Firebase model call. The report identifies the actual inference source and separates observations from hypotheses.
5. **Export:** download the Markdown report or evidence JSON. Reopen JSON with **Import HAR**; source preservation is marked unverified because the private original is absent.

[Judge walkthrough](docs/JUDGE_GUIDE.md) · [Executed verification](docs/VERIFICATION.md) · [Privacy boundaries](docs/PRIVACY.md)

## Why this workflow

A sanitized capture can remove the clue that made a bug understandable. In the example, replacing both workspace IDs with one placeholder hides their inequality. Consistent aliases preserve that distinction; TraceFold then checks the selected fact and exposes its outcome before sharing.

HAR sanitization, stable pseudonyms and AI bug reports are existing techniques. The proposed contribution is the complete review and evidence-checking workflow. The consistent-alias baseline ties on retained values in our controlled comparison. We do not claim a new alias algorithm, universal privacy, proven root cause or measured superiority over existing products.

## Firebase at runtime

| Stage                  | Actual implementation                                                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Private context review | Firebase AI Logic `ONLY_ON_DEVICE`; suggests existing sensitive field IDs for user review. There is no raw-content cloud fallback.    |
| Approved explanation   | `PREFER_ON_DEVICE`, or explicitly `ONLY_IN_CLOUD`, on the approved packet only. `inferenceSource` is validated from the SDK response. |
| Request protection     | Firebase App Check with reCAPTCHA Enterprise; unauthorized requests are rejected. No debug token is shipped.                          |
| Core task and recovery | Browser-local parsing, review, scoped relationship checks and deterministic report/export.                                            |

The SDK is imported and actually called in [src/ai.ts](src/ai.ts). Runtime configuration and documented limits are in [architecture](docs/ARCHITECTURE.md) and [verification](docs/VERIFICATION.md). A model-unavailable state is never presented as an inference pass.

## Run locally

Node.js 24 is used in CI; Node.js 22.12+ is supported.

```sh
git clone https://github.com/kathir-iTech/TraceFold.git
cd TraceFold
npm ci
npm run dev
```

The local deterministic workflow needs no account. For real Firebase calls, copy `.env.example` to `.env.local`, add your **public web app configuration** and **public App Check site key**, activate Firebase AI Logic with Gemini Developer API, and register the intended origin in App Check. Verify a model available to your project's free tier. Never place passwords, service-account keys or debug credentials in source.

The hosted project uses Spark without billing. Free quotas are finite; provider failures leave the reviewed packet and local handoff available. On-device inference needs supported desktop Chrome, eligible hardware, sufficient storage and a downloaded model. [Current Firebase hybrid setup](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started) · [Chrome requirements](https://developer.chrome.com/docs/ai/prompt-api)

Real device-only execution passed on Chrome 158 through Firebase AI Logic: 12 fields reviewed and four accepted suggestions, actual source `ON_DEVICE`. [Recorded run (attempt 2)](https://github.com/kathir-iTech/TraceFold/actions/runs/46038028025/attempts/2) · [Bounded evidence](evaluation/integration/ON_DEVICE_VERIFICATION.json). Device support varies; this was a supported hosted computer.

## Verify

```sh
npm test
npm run evaluate
npm run build
```

Tests cover important parsing, credential, alias, approval, import and source-reference boundaries. The 24-case evaluation produces 96 technique-comparison rows, with development and held-out parameter variants. These share author-created templates and are not a real-world incident dataset. Browser and production integration records are in [evaluation/integration](evaluation/integration).

To create a real network capture from an owned synthetic app:

```sh
node scripts/fixture-server.mjs
```

Open `http://127.0.0.1:5180`, open Chrome's Network panel and load the deliberately faulty workspace request. Export HAR and review it in TraceFold. All identities, credentials and incidents in these fixtures are synthetic.

## Deployment

```sh
npm run build
firebase deploy --only hosting --project YOUR_PROJECT_ID
```

When forking, change `.firebaserc` and `firebase.json` to your own project and hosting site. The static app needs no database or user account. Source and dependency versions are pinned; the official Rollup WebAssembly build supports environments that block native `.node` libraries.

## License and provenance

Apache-2.0 for new application code. React, Firebase, Vite, Lucide and other dependencies retain their own licenses. Locally served DM Sans and Manrope fonts include SIL OFL notices. This is a new implementation for #BuildHybridAI 2026, developed with AI coding assistance. Previous projects informed interaction research; their application code was not copied. [Architecture](docs/ARCHITECTURE.md) · [Assets](docs/ASSETS.md) · [Submission readiness](docs/SUBMISSION_READINESS.md)

## Optional browser checks

Install `playwright-core` in a disposable checkout (`npm install --no-save --package-lock=false playwright-core`), with Chrome installed. Run `node scripts/verify-ui.mjs https://tracefold-3447.web.app`. Automated cloud checks require your own registered App Check test credential through `TRACEFOLD_TEST_APPCHECK`; keep it out of files and revoke it afterward. Normal production browser protection remains active. Screenshots and results go to ignored `test-results/`. The separate **Real on-device verification** workflow is manually dispatched on a supported hosted runner; it uses a real model and never treats cloud fallback as a device pass.
