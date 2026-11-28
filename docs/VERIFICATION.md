# Verification record — release 0.2.0

Live app: https://tracefold-3447.web.app

## Executed

- TypeScript project check passed with Firebase JS SDK 13.4.0.
- Production Vite build passed using Rollup's official WebAssembly implementation. Windows Application Control blocked the native Rollup library; no security policy was changed.
- 16 core tests passed on 27 November: parsing/error boundaries, credential exclusion including nested fields, namespace-aware aliases, relationship loss, missing evidence, approval revision matching, rejection of invalid model references, imported-packet trust, deterministic report export, truncated identifiers, missing timestamps, and HAR-versus-packet format dispatch.
- The redesigned interface passed 13 local browser workflow checks: positive desktop column spacing, visible primary mismatch, approval blocked after evidence loss, credential exclusion, automatic local handoff, both downloads, actual Firebase cloud explanation, invalidation after edits, imported-packet trust, modal keyboard dismissal, usage guide, reviewer notes and five viewport widths from 360 to 1366 pixels without page overflow. No browser page errors occurred. The same 13 checks passed against the redesigned hosted release on 28 November, including an actual cloud model response. This automated run used an isolated, temporarily registered App Check debug credential because reCAPTCHA correctly rejected the low-score automated browser. The credential was revoked afterward; the production provider remains reCAPTCHA Enterprise at 0.5. A separate request without a token was rejected with HTTP 401. See [hosted browser record](../evaluation/integration/REDESIGN_VERIFICATION.json).
- Browser workflow passed nine checks: initial workspace relation; deliberately collapsed aliases detected; reviewed approval; Markdown/JSON downloads; export disabled after edits; missing evidence remains unchecked; reopened packet not recertified; Escape dismissal; 412px mobile layout without horizontal overflow. No page errors or external requests were observed during this deterministic workflow.
- Captured actual HTTP traffic from the owned synthetic test app through Playwright HAR recording. Imported that file through the browser worker and confirmed its workspace relationship through the UI.
- Local-development and hosted-production workflows both exchanged a reCAPTCHA Enterprise token with App Check (HTTP 200) and generated a report through Firebase AI Logic (HTTP 200). The SDK reported `IN_CLOUD` for the explicit cloud action. Seeded private values were absent from the inspected model request.
- A request to the hosted project's model endpoint without an App Check token was rejected with HTTP 401.
- Device-only contextual review on this laptop returned a local-model-unavailable error and made zero provider generation requests. After packet approval, prefer-device analysis successfully fell back to cloud and reported `IN_CLOUD`.
- The selected personal project had no billing enabled when inspected. Free-tier availability and quotas can change; there is no unlimited-usage claim.

## Actual device-only execution

On 28 November, [the hosted Chrome run passed](https://github.com/kathir-iTech/TraceFold/actions/runs/46038028025/attempts/2). Chrome 158.0.8127.36 on Linux, four CPU cores and 16,760,320,000 bytes RAM downloaded the real native model. The deployed app then called Firebase AI Logic with `ONLY_ON_DEVICE`, validated the response source and suggested field IDs, and displayed four accepted suggestions from all 12 selected non-credential fields. Actual source: `ON_DEVICE`. No mocks, replay, forced hardware eligibility or cloud substitute were used. The machine was a free public GitHub Actions runner, not the owner's laptop. The original failed attempt is retained; attempt 2 is the successful run.

The bounded record is [ON_DEVICE_VERIFICATION.json](../evaluation/integration/ON_DEVICE_VERIFICATION.json). Chrome's internal debug page did not expose a model build identifier. The SDK source and browser version are recorded; an independently inspected weight version is not claimed. This proves one real device execution, not universal device support or suggestion quality.

## Deterministic comparison results

24 generated controlled cases (12 development / 12 held-out parameter variants), four technique baselines, 96 rows. No seeded credential leaks were found in those outputs. Full case-level results are in `evaluation/results.json` and `.csv`.

The consistent-alias baseline and TraceFold tie on retained values by construction. This is not evidence of superior aliasing or measured user benefit. The variants share author-created templates. A Chrome DevTools export comparison, model-suggestion quality comparison and owner task timings have not been completed.

## Still unverified

- Independent users or real customer incidents. The real network capture above still comes from an intentionally faulty, owned synthetic test app.
- General privacy completeness, root cause correctness or diagnostic coverage for arbitrary APIs. The checker verifies selected supported relationships only. Valid model references do not certify the interpretation.
- The owner's manual usability rating and requested revisions.

The app is ready for owner testing. These checks do not establish a competition ranking or submission completeness.
