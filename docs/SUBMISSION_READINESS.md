# Submission readiness

Reviewed 28 November 2026. This is a release checklist, not an eligibility certificate.

## Available for review

- [Live application](https://tracefold-3447.web.app), without a reviewer account.
- [Three-step usage guide](https://tracefold-3447.web.app/#guide) and [implementation notes](https://tracefold-3447.web.app/#project).
- Public source, Apache-2.0 license, setup instructions, asset provenance and AI assistance disclosure in this repository.
- Firebase AI Logic runtime integration: private review uses `ONLY_ON_DEVICE`; approved reports use `PREFER_ON_DEVICE` or the explicit `ONLY_IN_CLOUD` action. The UI reports the SDK's actual execution source.
- reCAPTCHA Enterprise App Check configured for the hosted web application. No private capture is sent to cloud generation; the adapter receives only the approved packet.
- Synthetic examples and local report/export work without a model download. They demonstrate the workflow and are labeled synthetic.
- Real device inference passed on a supported hosted Chrome computer: [successful run, attempt 2](https://github.com/kathir-iTech/TraceFold/actions/runs/46038028025/attempts/2), with accepted output and actual SDK source `ON_DEVICE`. The owner's own laptop remains unsupported. This technical check is complete; include the real result in the demonstration.

- Sixteen core tests, the hosted 13-check browser workflow, actual cloud generation and actual device-only review have passed. Production App Check enforcement is retained.

## Required before submission

- Create the English demonstration video, within the event's duration limit, showing the actual app and the verified platform behavior. Do not present a replay, fixture or cloud fallback as local inference.
- Owner reviews the final Devpost fields, confirms eligibility and team information, and submits. The signed-in submission form has not been independently inspected.
- Keep the live application accessible during judging and check cloud quota before recording and submission.

## Scope of claims

This is a web implementation. No Android-native, iOS-native, customer adoption, universal privacy guarantee or competition ranking is claimed. The deterministic evaluation uses author-created controlled cases; it does not establish superiority on real incidents. Selected supported relationships are checked, not all possible debugging evidence.

Review the [official event rules](https://firebasehybridaihackathon.devpost.com/rules) when submitting. Registration alone does not satisfy the technical and submission requirements.
