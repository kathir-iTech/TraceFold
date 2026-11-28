# Submission readiness

Reviewed 27 November 2026. This is a release checklist, not an eligibility certificate.

## Available for review

- [Live application](https://tracefold-3447.web.app), without a reviewer account.
- [Three-step usage guide](https://tracefold-3447.web.app/#guide) and [implementation notes](https://tracefold-3447.web.app/#project).
- Public source, Apache-2.0 license, setup instructions, asset provenance and AI assistance disclosure in this repository.
- Firebase AI Logic runtime integration: private review uses `ONLY_ON_DEVICE`; approved reports use `PREFER_ON_DEVICE` or the explicit `ONLY_IN_CLOUD` action. The UI reports the SDK's actual execution source.
- reCAPTCHA Enterprise App Check configured for the hosted web application. No private capture is sent to cloud generation; the adapter receives only the approved packet.
- Synthetic examples and local report/export work without a model download. They demonstrate the workflow and are labeled synthetic.

## Required before submission

- **Real device inference evidence is pending.** This owner's laptop reports its local model unavailable. A separate public hosted-runner experiment downloads a real Chrome model and attempts Firebase device-only review; a download or an available API alone is not an inference pass. Do not describe it as verified until the SDK returns `ON_DEVICE` with accepted output.
- Create the English demonstration video, within the event's duration limit, showing the actual app and the verified platform behavior. Do not present a replay, fixture or cloud fallback as local inference.
- Owner reviews the final Devpost fields, confirms eligibility and team information, and submits. The signed-in submission form has not been independently inspected.
- Keep the live application accessible during judging and check cloud quota before recording and submission.

## Scope of claims

This is a web implementation. No Android-native, iOS-native, customer adoption, universal privacy guarantee or competition ranking is claimed. The deterministic evaluation uses author-created controlled cases; it does not establish superiority on real incidents. Selected supported relationships are checked, not all possible debugging evidence.

Review the [official event rules](https://firebasehybridaihackathon.devpost.com/rules) when submitting. Registration alone does not satisfy the technical and submission requirements.
