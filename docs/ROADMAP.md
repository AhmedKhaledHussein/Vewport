# Eight-phase implementation matrix

| Phase | Implemented in this initial release | Remaining acceptance gates |
|---|---|---|
| 01 Premium UI | Full-height dark/light workspace, orange accents, grid, accessible controls, reduced motion, reconstructed icon | Original brand assets, marketing page, visual review across browsers |
| 02 Devices | Generated Playwright catalog, category/search, custom size, rotation, DPR metadata, desktop logical presets | Verified historical iPhones, Samsung/Xiaomi/other model catalog and provenance, newest-device updates |
| 03 Multi-device browser | Up to six interactive frames/desktop guests, independent guest sessions, zoom and frame toggles | Resizable draggable canvas, reliable frame-block detection, full CDP metrics and touch for live preview |
| 04 Localhost and synchronization | Local desktop HTTP(S), master navigation and proportional scroll sync, local workspace storage | Synchronize click/input, SPA history, robust live reload and browser storage policy |
| 05 Debugging | Guest console, viewport capture, basic in-page diagnostics | Full element inspector, network waterfall, CSS editor, network throttling |
| 06 Automated testing | Playwright CLI with browser-specific profiles and screenshots, overflow/target/alt heuristics, JSON report | axe accessibility, visual regression baselines, overlap and clipping validation, test suites and performance budgets |
| 07 AI integration | Copy structured prompt and opt-in local CLI API request | In-app model settings, agent connectors, codebase mapping and safe patch review |
| 08 Desktop/publishing | Electron configuration, platform packaging workflow, Vercel config, CI | Lockfile, dependency/security audit, signed installers, notarization, release artifacts, production deployment |

## Definition of done

Each phase requires passing automated checks, real browser smoke tests and documented limitations. Device emulation is not real hardware. The hosted web mode must respect frame policies; no header rewriting, public localhost relay, or insecure proxy. Release only after review of Electron guest security, dependency audit and packaging tests. Never store credentials or private reports in this public repository.
