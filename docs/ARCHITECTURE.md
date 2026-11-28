# Architecture

TraceFold is a static TypeScript/React application. HAR parsing occurs in a Web Worker; transformations and relationship checks are deterministic browser code. Firebase AI Logic supplies optional contextual review and report generation. App Check is initialized before Firebase model use. No server receives private captures.

```
HAR file -> worker parser -> private Incident
                               |
                 field actions + selected requests
                               |
                    deterministic transformation
                               |
               relationship comparison -> reviewed Packet
                               |
                 inspect exact content + approve digest
                               |
        local deterministic handoff OR Firebase AI Logic
                               |
               validated report references -> export
```

Private contextual review branches from selected non-credential fields into ONLY_ON_DEVICE. It returns proposed field IDs; it never changes approval or privacy actions automatically.

`src/core/har.ts`: bounded HAR parsing and conservative field defaults.
`src/core/transform.ts`: alias namespaces, per-field policies, relationship comparisons and revision approval.
`src/core/report.ts`: deterministic report, strict model output parsing and Markdown rendering.
`src/core/packet.ts`: evidence import validation and loss of source certification.
`src/ai.ts`: explicit Firebase routing and approved-only cloud adapter.
`src/core/input.ts`: top-level HAR versus exported-packet format dispatch.
`src/useWorkbench.ts`: workbench state, approval invalidation and reviewed user actions.
`src/ReviewScreen.tsx`: three-step evidence, sharing and handoff interface.
`src/Dialogs.tsx`: device configuration and relationship dialogs.

Source HTML and model output are rendered as React text. Imported markup is never injected into the DOM. Captured requests are not executed. A configurable model is useful for changing free-tier availability; SDK and dependency versions are pinned after installation and recorded in the lockfile.

## Operating constraints

20 MB HAR input; 600 requests; 12,000 scalar fields; eight nesting levels; 150 array items; 200 object keys at each node; 8,000-character inspected scalar strings. Truncation is disclosed in warnings. Incomplete scalar values and missing timestamps are excluded from source-derived relationship certification. Responses without captured content cannot receive source-derived body checks. The initial example selects one request; larger HAR imports select up to the first 30 requests. Selection remains user-controlled.

The core and deterministic handoff operate on this laptop. Real device model verification requires supported hardware and a successfully initialized local model. Browser API availability alone does not verify inference. Cloud access requires an enabled Firebase AI Logic project, registered web app and valid App Check provider.
