# Privacy and evidence boundaries

TraceFold is a scoped review tool, not a guarantee that an arbitrary file is safe to publish.

## Data flow

1. A HAR is read locally and parsed in a dedicated browser worker. The parser rejects oversized input and bounds entry count, fields, array length, object depth and long values. Base64 bodies are omitted, not silently decoded and forwarded.
2. Raw values and alias mappings remain in browser memory. There is no application database, analytics or capture upload endpoint. Reload clears the current private workspace. Other browser software, extensions and the device itself are outside this application's security boundary.
3. Credential-bearing fields are locked to exclusion. Other heuristics are proposals, not authoritative classification. Review keys, values, remaining structure and relationships. Unknown identifiers, encodings and business-sensitive facts can evade detection.
4. Optional contextual model review uses Firebase AI Logic `ONLY_ON_DEVICE`. It has no private-content cloud fallback. A returned source other than `ON_DEVICE` is rejected. Credentials are omitted from this prompt as an additional precaution.
5. The outbound adapter accepts a `Packet`, not a private `Incident`. It snapshots that packet and validates its SHA-256 against the explicit approval before dispatch. Changing the incident, selection, privacy treatment or checks resets approval. Lost checks block approval and dispatch.
6. Approved report analysis can run locally or in the cloud. Prefer-device mode can fall back to cloud; the interface states this. Displayed inference origin comes from the SDK result.
7. Exports require the current approved revision. The original HAR, local alias mapping and unknown top-level imported properties are not exported. The user remains responsible for reviewing retained information before sharing it.

Hosting, App Check and model preparation may exchange normal service metadata. No claim of zero network traffic is made. No debug App Check credential is included in production. Free-tier provider processing is subject to that provider's current terms; approving a packet permits the indicated outbound processing, not a promise that a provider cannot retain it.

## What the relationship checker establishes

A checked relation compares the same supported statement against original selected values and shared selected values. Preserved means its truth value is unchanged. An application-contract equality may be false in both, which preserves the evidence of a mismatch. This is not a proof that the application ought to satisfy a contract unless the developer confirms it.

Checks cover equality, inequality, numeric ordering and presence. Ordering is temporal evidence, not causality. Missing evidence is unchecked; removed endpoints produce a lost check. No claim of globally minimal traces, complete source coverage, root-cause diagnosis or replayed reproduction is made.

Pseudonyms retain structure and equality. That metadata can itself be identifying. Aliases are scoped to one transformed packet and namespace; there is no cross-session identity vault. Different namespaces can break a cross-type relationship; the checker exposes this rather than claiming universal entity resolution.

Imported evidence packets cannot prove preservation against a missing source. Their assertions are marked unchecked. Model citations are validated for existence, but a real citation can still support a mistaken interpretation. Model text remains an unconfirmed explanation for a human to assess.

## Reporting a problem

Do not attach a private HAR or credential to a public issue. Reproduce with the bundled synthetic capture or provide a minimal sanitized example. Include the application version, browser and the affected field/check reference.

## Automated browser attestation

Production uses reCAPTCHA Enterprise at the configured 0.5 threshold. Automated browsers may be rejected even with a valid site token. Release automation uses an explicitly registered, temporary App Check debug credential in an isolated browser, then revokes it. No debug credential is shipped in the application or source. A model request without a valid App Check token is rejected. This testing route follows [Firebase's documented CI procedure](https://firebase.google.com/docs/app-check/web/debug-provider).
