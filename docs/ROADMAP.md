# Vewport implementation roadmap — 0.8.0

**Product:** Vewport  
**Tagline:** Every screen. One workspace.  
**Purpose:** A focused responsive website testing workspace for developers, designers, QA engineers, and product teams.

Vewport brings multiple browser viewports, device profiles, preview engines, diagnostics, and a spatial canvas into one workspace. The product should remain honest about the difference between a browser emulation preset and a real physical device.

## Implementation and acceptance matrix

| Stage | What ships | Acceptance still required |
|---|---|---|
| 01 — CI and test recovery | Unit tests, syntax checks, production build, browser smoke tests, companion smoke tests, manual workflow | GitHub-hosted runners must start; until then use the Vercel/local verification path and report CI as blocked |
| 02 — Real Device Engine | Manufacturer-linked chassis measurements, derived panel geometry, model-family frames, DPR/touch/UA/orientation emulation | Verify Chromium/WebKit/Firefox behavior and compare model frames against official references; no claim of physical-device testing |
| 03 — Smart Canvas | Free/row layout, drag, pan, zoom, grid snapping, smart guides, collision resolution, group/ungroup, align/distribute, fit selected/all, keyboard shortcuts | Execute browser smoke tests; inspect selection, saved positions, transforms, and collision edge cases on desktop and mobile |
| 04 — Device Library | 200+ generated browser descriptors, curated physical models, search, category filters, favorites, recents, sorting, custom create/edit/remove | Verify persistence, custom edit behavior for active previews, and catalogue behavior with 12 simultaneous devices |
| 05 — Responsive Workspace | Desktop, tablet, and phone layouts; mobile tool rail; responsive canvas, toolbar, dialogs, and logs | Run viewport smoke tests at 320, 390, 768, 1024, and 1440 CSS px; review screenshots and accessibility |
| 06 — Synchronization | Desktop navigation/scroll sync, Local Engine URL/scroll sync, opt-in safe action mirroring | Verify SPA route changes, scroll ratios, browser history, active-device changes, and ensure excluded fields stay excluded |
| 07 — Developer Tools | Inspector, CSS preview, network panel, per-device console, issue overlays, screenshots, recording, audit and export | Validate logs and screenshots in all supported engines; assess false positives and performance |
| 08 — AI and Desktop | Electron isolated guests, IPC allowlist, DPR/touch/UA emulation, AI repair prompt and optional local API call | Add reviewable agent patches only behind explicit user approval; test signed/notarized desktop builds on each target OS |
| 09 — Production and release | README, device specification notes, execution status, Vercel preview, security policy and release checks | Complete E2E acceptance, accessibility review, dependency/security review, native packaging, signing, and production rollout |

## Current execution state

The active implementation branch is `codex/master-overhaul-2026-11-29` (verified commit `da9fd155b4a4f601da8f3f7efdd4749e26c16e4f`). The production branch `main` remains separate while acceptance checks are pending.

- Stages 02–07 have implementation changes and corresponding test coverage added. The latest Vercel preview for this branch is READY and returned HTTP 200; `npm run verify` passed 39/39 unit tests, syntax checks, and Vite production build. Browser interaction and companion E2E tests are still pending.
- Draft PR [#1](https://github.com/AhmedKhaledHussein/Vewport/pull/1) is open for review and has not been merged.
- Stage 08 is partial: desktop and AI-report workflows exist; direct code-patch application and signed desktop installers remain open.
- Stage 09 is in progress.
- Stage 01 remains blocked by GitHub-hosted runner allocation before job steps begin. GitHub Actions is manual-only while blocked; no paid runner workaround was enabled.
- Vercel preview builds run `npm run verify`. The latest inspected deployment passed **39/39 unit tests**, all configured syntax checks, and the Vite production build, and returned HTTP 200.
- Browser/companion smoke tests are available through `npm run verify:e2e`; they still require installed Playwright browser binaries and a running Local Engine companion.

## Verification gates

### Gate A — unit, syntax, and production build

```bash
npm run verify
```

This command runs Node unit tests, checks key JavaScript entry points, and builds the Vite production application. Vercel preview builds use the same command.

### Gate B — browser and Local Engine

```bash
npx playwright install chromium webkit firefox
npm run verify:e2e
```

The browser smoke suite checks the workspace in Chromium, WebKit, and Firefox. The companion suite checks authentication, Chromium/WebKit/Firefox sessions, viewport emulation, screenshot capture, audit, inspector, CSS preview, console logging, and Safari's Local Vewport path.

### Gate C — desktop release

```bash
npm run dist
```

Packaging must be performed and verified on each target OS. Current targets are macOS DMG/ZIP, Windows NSIS, and Linux AppImage. Signing and notarization are not yet configured or claimed.

## Device measurement rules

1. CSS viewport pixels, DPR, and native panel pixel resolution are separate values.
2. Manufacturer chassis measurements are only used when a manufacturer source is recorded.
3. If only display diagonal and native resolution are published, panel width/height are derived mathematically and labelled as derived.
4. Browser viewport values are emulation presets, not proof of a specific operating system/browser build.
5. Generic laptop/desktop profiles remain viewport-only unless a physical device model and official measurement source are supplied.
6. Custom hardware dimensions are user-defined and must never be labelled manufacturer-verified.
7. Canvas zoom must not alter the browser's CSS viewport or DPR.

See [Device Specifications](./DEVICE-SPECIFICATIONS.md) for the curated catalogue and sources.

## Security and product boundaries

- No remote localhost proxy or public route to a user's private network.
- Local Engine binds to loopback and uses a short-lived in-memory pairing token.
- Browser permission prompts are not bypassed.
- Action mirroring remains opt-in and excludes forms, sensitive fields, downloads, and cross-origin links.
- Cloud Browser remains disabled until provider configuration and egress/security review are complete.
- AI report transmission requires explicit local `--send` opt-in and a locally supplied API key.
- Vewport is browser emulation and responsive QA software, not a substitute for testing on physical hardware.

## Change history

### 0.8.0

- Added manufacturer-linked physical device profiles and model-family frame rendering.
- Added physical viewport containment, DPR/touch/user-agent emulation, and device-specification documentation.
- Rebuilt the Smart Canvas with shared world coordinates, smart guides, collision handling, grouping, alignment, distribution, and fit controls.
- Added custom profile create/edit/remove, improved mobile workspace layout, and Local Engine navigation/scroll synchronization.
- Added per-device console capture and export, including uncaught page errors.
- Added Electron IPC frame validation and stronger session clearing.
- Updated README, local verification commands, and Vercel preview verification workflow.
