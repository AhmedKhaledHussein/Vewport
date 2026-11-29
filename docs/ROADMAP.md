# Vewport implementation and acceptance matrix — 0.2.0

| Phase | Code shipped | Pending verification / functionality |
|---|---|---|
| 01 Design | Brand tokens, dark/light workspace, device canvas, interactive demo, tools and saved workspace dialogs | Original approved raster/vector asset integration, marketing page, polished visual review |
| 02 Devices | Playwright descriptors, logical desktop presets, search/filter/custom viewports | Complete historical and current manufacturer-verified device database |
| 03 Browser | Six previews, rotation, zoom, duplicate, drag order, isolated Electron sessions, CDP metrics and touch | Cross-platform live browser testing, pan/resize, real device tests |
| 04 Localhost | Electron local access, scroll and navigation sync, named projects | Opt-in safe click/text mirroring implemented; verify cross-device selectors, SPA history and hot reload |
| 05 Debugging | Network presets/logs, detached DevTools, console, screenshots, session reset, page appearance | Integrated inspector/network waterfall and security review |
| 06 Testing | Playwright audit, axe, screenshot baseline/diff in UI and CLI, unit and browser smoke tests | Verified CI, cross-browser tests, stable overlap/clipping diagnostics |
| 07 AI | Export audit prompts and optional local OpenAI CLI | Direct agent integrations, reviewable code patches, opt-in UI credentials |
| 08 Publishing | Vercel web build, Electron target configs and manual packaging workflow | Tested signed/notarized builds and public desktop releases |

Never equate a ready Vercel deployment with complete desktop functionality. No remote localhost proxy or secrets in source. Only open sites you are authorized to test.
## 0.3.0
Loopback companion implementation, token pairing, real Playwright browser contexts, streamed viewport previews and basic interaction, audit and screenshot export. Hosted iframe mode explicitly warns about embedding restrictions. Pending end-to-end validation on macOS/Windows/Linux, CI repair, full device coverage, desktop releases, and full advanced sync/agent integration.

## 0.4.0
Added Arabic/English UI localization with RTL, original documented Thmanyah web font sources (no font binaries copied), mini sidebar, free-position canvas, drag/pan, device resizing, CSS frame classes, point inspector, temporary CSS editor, network panel, full-page capture and 60-second streamed preview recording, clipping and interactive overlap heuristics, visual issue overlays and AI report panel. Runtime, localization coverage, security, model-specific frame accuracy, direct agent code editing, full synchronization, CI and signed installer validation remain open.

0.4.0 follow-up: companion navigation/scroll synchronization, explicit interval reload, font cascade correction, Arabic RTL and free-canvas smoke assertions, and companion inspector/CSS/full-page assertions. Tests have not been confirmed passing. Full direct coding-agent editing, true HMR, complete translation, exact device frames, platform signing and verified release remain acceptance gaps.

## 0.5.0 recovery and frames
Per-device evidence-based states, explicit engine selection, local/private URL classification, navigation cancellation in the UI, bounded screenshot retry, heartbeat and disconnect, health metadata, three frame modes and four colors, position persistence and grid snapping. No cross-origin iframe success detection or remote URL probing. Existing companion still uses authenticated HTTP, not WebSocket; full browser and desktop acceptance remains unverified. See test cases in tests/preview-state.test.mjs.

0.5 follow-up: fit-all considers both canvas axes, local preview resize preserves the current browser context, desktop navigation reuses the guest, authenticated browser probe checks actual Chromium startup, console uses recorded local guest events, and new browser smoke assertions cover unverified and local-required states. Isolated pure preview-state tests passed in a separate Node runtime; repository browser test could not be run locally (environment denied localhost navigation). GitHub CI remains failed. No signed installers, full UI screenshot QA or external website test claimed.

## 0.6.0
Auto attempts web embedding for public sites, local origin auto-pairing, operator-gated Browserbase integration with explicit cloud consent and restricted targets. Cloud remains disabled until provider and egress review configured. Hosted iframe restrictions persist; actual local and cloud browser E2E tests are pending.

## 0.6.1
Hide the Cloud Browser engine and per-device actions unless the API reports enabled; stale saved cloud mode falls back to Auto. Cloud configuration is checked before opening its dialog. Restore Inter for the English brand UI while preserving the existing Thmanyah Arabic font faces and technical LTR typography.


## 0.6.2 direct local previews
Auto/Web mode directly attempts localhost, loopback and private LAN targets inside browser iframes. Local-target iframes delegate only the granular `loopback-network` and `local-network` permissions; public site frames receive no such delegation. Local Engine remains an optional fallback for frame restrictions and browser limitations. Chrome may require a one-time user permission; no browser permission is silently bypassed.

Saved local URLs wait for an explicit Go action on page restore so Chrome's first Local Network Access request always starts from a user gesture.


## 0.6.3 Safari local workspace
Hosted Safari is detected before any local-target iframe is created. Loopback/private HTTP targets route immediately to a clear Safari-specific state with an Open Local Vewport action instead of a 25-second spinner. The local workspace accepts a validated `?url=` launch target, auto-pairs with the same-origin companion, and requests Playwright WebKit for each device preview. The companion browser selection is allowlisted. CI installs Chromium and WebKit and the companion smoke test checks a real WebKit screenshot.


## 0.8.0 — Real Device Engine implementation

The execution branch now includes a versioned physical device profile model, manufacturer-linked body measurements, display panel derivation from published diagonal/native resolution, Playwright viewport descriptor enrichment, model-family hardware renderers, and Local Engine/Electron DPR + touch + user-agent emulation. Generic viewport-only presets are explicitly labelled as not physically measured. See [Device Specifications](./DEVICE-SPECIFICATIONS.md) and [Execution Status](./EXECUTION-STATUS.md).

Vercel preview for the implementation commit reached READY and returned HTTP 200. The preview build does not replace Unit, Playwright browser, Local Engine companion, or Electron runtime tests. GitHub Actions runner allocation remains blocked, so Stage 02 is implemented but not marked closed until runtime tests execute.
