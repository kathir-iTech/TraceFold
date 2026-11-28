# Verification record — release 0.2.0

Live app: https://tracefold-3447.web.app

## Executed

- TypeScript project check passed with Firebase JS SDK 13.4.0.
- Production Vite build passed using Rollup's official WebAssembly implementation. Windows Application Control blocked the native Rollup library; no security policy was changed.
- 16 core tests passed on 27 November: parsing/error boundaries, credential exclusion including nested fields, namespace-aware aliases, relationship loss, missing evidence, approval revision matching, rejection of invalid model references, imported-packet trust, deterministic report export, truncated identifiers, missing timestamps, and HAR-versus-packet format dispatch.
- The redesigned interface passed 13 local browser workflow checks: positive desktop column spacing, visible primary mismatch, approval blocked after evidence loss, credential exclusion, automatic local handoff, both downloads, actual Firebase cloud explanation, invalidation after edits, imported-packet trust, modal keyboard dismissal, usage guide, reviewer notes and five viewport widths from 360 to 1366 pixels without page overflow. No browser page errors occurred. This record is separate from the original production checks below; the redesigned hosted release is being verified separately.
- Browser workflow passed nine checks: initial workspace relation; deliberately collapsed aliases detected; reviewed approval; Markdown/JSON downloads; export disabled after edits; missing evidence remains unchecked; reopened packet not recertified; Escape dismissal; 412px mobile layout without horizontal overflow. No page errors or external requests were observed during this deterministic workflow.
- Captured actual HTTP traffic from the owned synthetic test app through Playwright HAR recording. Imported that file through the browser worker and confirmed its workspace relationship through the UI.
- Local-development and hosted-production workflows both exchanged a reCAPTCHA Enterprise token with App Check (HTTP 200) and generated a report through Firebase AI Logic (HTTP 200). The SDK reported `IN_CLOUD` for the explicit cloud action. Seeded private values were absent from the inspected model request.
- A request to the hosted project's model endpoint without an App Check token was rejected with HTTP 401.
- Device-only contextual review on this laptop returned a local-model-unavailable error and made zero provider generation requests. After packet approval, prefer-device analysis successfully fell back to cloud and reported `IN_CLOUD`.
- The selected personal project had no billing enabled when inspected. Free-tier availability and quotas can change; there is no unlimited-usage claim.

## Deterministic comparison

24 generated controlled cases (12 development / 12 held-out parameter variants), four technique baselines, 96 rows. No seeded credential leaks were found in those outputs. Full case-level results are in `evaluation/results.json` and `.csv`.

The consistent-alias baseline and TraceFold tie on retained values by construction. This is not evidence of superior aliasing or measured user benefit. The variants share author-created templates. A Chrome DevTools export comparison, model-suggestion quality comparison and owner task timings have not been completed.

## Still unverified

- Actual on-device Gemini inference. This laptop reports its model unavailable and no borrowed hardware is available. Public hosted-runner experiments have offered and downloaded a native Chrome model, but have not yet returned an accepted Firebase `ON_DEVICE` result. One subsequent run stopped because the updated release had not deployed. Availability and model downloads are not inference proof; no replay or cloud fallback is substituted.
- Independent users or real customer incidents. The real network capture above still comes from an intentionally faulty, owned synthetic test app.
- General privacy completeness, root cause correctness or diagnostic coverage for arbitrary APIs. The checker verifies selected supported relationships only. Valid model references do not certify the interpretation.
- The owner's manual usability rating and requested revisions.

The app is ready for owner testing. These checks do not establish a competition ranking or submission completeness.
