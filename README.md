# TraceFold

**Hide the identities. Keep the evidence.**

[Open the live workbench](https://tracefold-3447.web.app) · [Executed verification and limits](docs/VERIFICATION.md)

TraceFold prepares a network incident for a useful bug handoff. Import a HAR, select the relevant requests, review private fields and aliases, check whether selected relationships survive the transformation, then generate and export a report tied to the retained evidence.

The first screen opens a clearly labeled synthetic workspace mismatch. A request targets workspace B while a returned document belongs to workspace A. Consistent aliases preserve that mismatch; collapsing every identifier to one placeholder hides it. The checker exposes the loss.

## Run

Requires Node.js 22.12+ and a modern browser.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The deterministic workflow needs no account. Private captures remain in browser memory. Do not import captures you are not authorized to inspect.

```sh
npm test
npm run evaluate
npm run build
```

## Core workflow

1. Inspect the bundled example or import a HAR. Select only the useful request sequence.
2. Review Original and Shared views. Add a relationship if the developer knows which fields matter. A false equality can itself be important bug evidence.
3. In Privacy review, choose Exclude, Alias or Keep. Credential-bearing fields are locked to Exclude. Contextual device AI can suggest fields, but it never silently changes your decisions.
4. Inspect the complete outbound JSON, including field names and retained relationships. Confirm review and approve its revision. Edits reset approval; lost selected relationships block it.
5. Prepare a deterministic handoff or analyze the approved packet with Firebase AI Logic. Observations and hypotheses are separate. Export Markdown and reviewed evidence JSON. Imported packets cannot be recertified against an unavailable source.

## Firebase AI Logic and App Check

Copy `.env.example` to `.env.local` and set your Firebase **public web configuration** and reCAPTCHA Enterprise **public site key**. Never place a service-account file, refresh token or App Check debug token in source or these public variables.

1. Create a no-billing Spark Firebase project and register a web app.
2. Enable AI Logic with Gemini Developer API. Verify a model available to that project's free tier; SDK installation does not establish model entitlement.
3. Register the web app in App Check with reCAPTCHA Enterprise and allow the actual hosting and local-test domains. The included hosting configuration sets security headers; test App Check on the final origin.
4. Build and deploy static output with `firebase deploy --only hosting --project YOUR_PROJECT_ID`. Use your own `.firebaserc` when forking this repository.

No database, Authentication account or paid model feature is needed for the core task. Free service quotas are finite. The app offers local review/report/export when provider access fails; this fallback is explicitly labeled deterministic, not model inference.

Private context review uses `InferenceMode.ONLY_ON_DEVICE`. The approved report path uses `PREFER_ON_DEVICE` or explicitly `ONLY_IN_CLOUD`. The actual source is taken from the SDK response. Raw incident objects are not accepted by the report adapter.

Local inference requires supported desktop Chrome/hardware and a downloaded model. Check current Firebase hybrid guidance and Chrome requirements. API availability is not proof that inference ran. Nothing Phone (2a) is a mobile web review target, not a claimed Nano-supported device.

- [Firebase hybrid setup](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started)
- [Routing and actual inference source](https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options)
- [Chrome device requirements](https://developer.chrome.com/docs/ai/prompt-api)
- [Firebase pricing](https://firebase.google.com/docs/ai-logic/pricing)

## Controlled capture

```sh
node scripts/fixture-server.mjs
```

Open `http://127.0.0.1:5180`, open the Network panel, and click Load workspace B documents. Export that owned test capture, then import it into TraceFold. All values are synthetic. This test app deliberately violates its workspace contract; it is not a real customer incident.

## Evidence and limitations

`npm test` checks important parser, privacy, aliasing, approval, import and report-reference boundaries. `npm run evaluate` writes case-level CSV/JSON for 24 author-created controlled cases split into development and held-out parameter variants. The variants share templates and are not an independent real-world dataset.

The consistent-alias baseline and TraceFold retain the same transformed values by construction. This comparison cannot establish superiority in diagnostic preservation. The proposed additional value is explicit checking and review; user benefit needs separate testing. Contextual model quality, actual inference latency and owner preparation time are not supplied by the deterministic evaluation.

Checks establish only that selected facts retain their truth values. They do not prove privacy completeness, API correctness, root cause, authorization, causal ordering or a genuinely reproduced defect. Existing tools already provide sanitization, stable pseudonyms, bug capture and HAR analysis. TraceFold combines a scoped review and evidence-checking workflow; it does not claim to invent those techniques.

See [architecture](docs/ARCHITECTURE.md) and [privacy boundaries](docs/PRIVACY.md). Untrusted request bodies and model content render as text; captured requests are never executed by the workbench.

## License and attribution

New application source is Apache-2.0. React, Vite, Lucide, Firebase and other dependencies retain their own licenses. The UI fonts are DM Sans and Manrope, distributed under the SIL Open Font License and served locally. Existing sanitizers and bug-reporting products informed the problem comparison; their implementations were not copied into this application. This is a new project; controlled fixtures are authored for it.
