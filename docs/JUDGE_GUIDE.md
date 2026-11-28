# Review TraceFold

Live application: https://tracefold-3447.web.app

Start with **How to use** if HAR captures are unfamiliar. The hosted path needs no account, installation or API key. The initial case uses synthetic data; it is not a real customer incident.

## See the central mechanism

In **Select evidence**, the request and response refer to different workspaces. The shared aliases remain different. Turn on **Try collapsing aliases**: the comparison is now lost. Turn it off to restore the check. This demonstrates a failure of generic placeholders, not superiority over a strong consistent-alias baseline.

## Complete the task

Open **Review sharing**. Inspect field names and original/shared values. Credentials cannot be set to Keep. Read **Inspect exact packet**, confirm the review, then choose **Approve & continue**. A local handoff appears automatically.

Choose **Explain approved evidence** to make a live Firebase AI Logic request. Device execution is preferred; a supported cloud fallback may be used after approval. **Use cloud only** makes the cloud choice explicit. The displayed source comes from the SDK response. Observations have retained field references; hypotheses remain unconfirmed.

Download Markdown and evidence JSON. Reimport the JSON to inspect the shared evidence; preservation against the absent original cannot be reverified. Alter a privacy decision: the prior approval and report are invalidated.

## Test your own input

Use **Import HAR** for a capture from an application you own or are authorized to inspect. Select the useful sequence and add a relationship if you know which fields matter. The field inspector shows originals and shared values together. Bounded JSON/text bodies are supported; unsupported, missing and truncated evidence cannot justify a preserved check.

## Inspect the integration

- `src/ai.ts`: actual Firebase AI Logic calls and strict private-versus-approved routing.
- `src/core/transform.ts`: aliases, before/after relationship checks and revision approval.
- `src/core/har.ts`: bounded parser and conservative privacy defaults.
- `tests/core.test.ts`: meaningful error, privacy and evidence-boundary tests.
- `docs/VERIFICATION.md`: executed results and explicit limits.
- `evaluation/`: case-level comparison and sanitized integration records.

Free cloud quotas and browser/device support can affect live generation. Local review, deterministic handoff and approved export remain useful when AI is unavailable. See the verification record for which model paths were actually executed; availability alone is not an inference result.
