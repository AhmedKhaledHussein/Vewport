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
