<p align="center">
  <img src="./public/brand/mark.svg" alt="Vewport brand mark" width="112" />
</p>

<h1 align="center">Vewport.</h1>

<p align="center">
  <strong>EVERY SCREEN. ONE WORKSPACE.</strong>
</p>

<p align="center">
  A focused workspace for testing responsive websites across multiple browser viewports.
  Preview, inspect, compare, and diagnose — without constantly resizing one browser window.
</p>

<p align="center">
  <a href="https://vewport-git-codex-master-overhaul-2026-11-29-oka7med.vercel.app"><strong>Open Vewport Preview</strong></a>
  &nbsp;·&nbsp;
  <a href="./docs/ROADMAP.md">Roadmap</a>
  &nbsp;·&nbsp;
  <a href="./docs/CLOUD.md">Cloud Browser pilot notes</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/preview-0.8.0-F55815?style=flat-square" alt="Preview 0.8.0" />
  <img src="https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?style=flat-square&logo=javascript&logoColor=111111" alt="JavaScript ES2022" />
  <img src="https://img.shields.io/badge/Vite-7.x-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 7" />
  <img src="https://img.shields.io/badge/Playwright-1.51%2B-2EAD33?style=flat-square&logo=playwright&logoColor=white" alt="Playwright" />
  <img src="https://img.shields.io/badge/Electron-39.x-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron 39" />
  <img src="https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 22" />
</p>

---

## What is Vewport?

Vewport is a responsive website testing workspace for people who build and review websites.

Enter a public website or a local development URL, add device profiles, and view the same page across multiple viewport sizes in one workspace. Switch between preview engines when browser restrictions get in the way, then use built-in diagnostics and capture tools to investigate layout issues.

Instead of repeatedly changing the dimensions of one browser window, Vewport gives you a shared place to compare how a page behaves at different screen sizes.

### Who is it for?

- **Frontend and web developers** who need to check layouts while building responsive interfaces.
- **UI/UX and product designers** who want to review spacing, hierarchy, and behavior across screen sizes.
- **QA engineers and testers** who need repeatable viewport checks, screenshots, and diagnostic reports.
- **Independent makers and product teams** who want a faster feedback loop before shipping a website.

### The idea

One URL. Multiple viewports. A single, organized workspace.

Vewport is designed to make responsive review more focused: keep the page, device profiles, and useful diagnostics together instead of scattering the work across tabs and manually resized windows.

---

## What you can do with Vewport

| Capability | What it does |
| --- | --- |
| **Multi-device workspace** | Preview a page in up to twelve device slots at the same time. |
| **Device profiles** | Combine Playwright browser descriptors with selected manufacturer-sourced chassis measurements, derived display geometry, DPR, touch, and user-agent metadata. |
| **Custom viewports** | Create custom width and height presets for project-specific breakpoints. |
| **Device controls** | Rotate, reload, duplicate, remove, zoom, and reorder previews. |
| **Canvas workspace** | Switch between row and free-canvas layouts; drag single devices or groups, pan and zoom around the pointer, snap to a grid, align, distribute, avoid collisions, and fit all or selected devices. |
| **Frame appearance** | Model-family shells for supported phones, tablets, and laptops, with display bezels, cutouts, buttons, cameras, speakers, hinges, keyboard decks, and selectable frame colors. Visual details remain a rendering approximation, not a physical-device certification. |
| **Multiple preview engines** | Use browser-based Web Preview, the local Playwright companion, or the Electron desktop app. |
| **Responsive diagnostics** | Review possible overflow, clipping, small interactive targets, overlapping controls, missing image alt text, and page errors. |
| **Accessibility checks** | The Playwright audit includes axe-core accessibility violation reporting. |
| **Screenshots and comparison** | Capture previews, save audit screenshots, and generate pixel-difference reports against a previous audit. |
| **Developer tools** | Use the Inspector, temporary CSS preview, diagnostic overlays, Console, and Network summaries where the selected engine supports them. |
| **Browser conditions** | In the desktop app, emulate network conditions and page color scheme, and apply viewport, DPR, and touch settings. |
| **Localization and themes** | Switch between English and Arabic (RTL), and between Dark and Light themes. |
| **Saved workspaces** | Save named workspace configurations locally in the browser. |

Feature availability depends on the selected engine. The engine guide below explains the differences.

---

## Choose the right preview engine

Vewport has three primary ways to render a target website. They are complementary modes, not interchangeable implementations.

| Engine | Best for | Important details |
| --- | --- | --- |
| **Web Preview** | Quick checks of public websites and supported local URLs | Uses a browser iframe. Sites can block embedding through CSP or X-Frame-Options. Local-network permissions may be required by the browser. |
| **Local Engine** | Localhost, private-network sites, and websites that cannot be embedded | Runs Playwright browser contexts on your computer and streams rendered previews to Vewport. Supports Chromium, WebKit, and Firefox when the corresponding browser binaries are installed. |
| **Desktop App** | A standalone workspace with deeper browser controls | Uses Electron and isolated browser guest sessions. Provides Chromium DevTools Protocol controls, network simulation, page appearance emulation, console/network information, and detached DevTools. |

### Web Preview

The hosted web application attempts to display the target site in an iframe.

This is the quickest way to start, but it follows normal browser security rules. A website that sends restrictive frame headers may appear blank or unavailable. Vewport does not remove or rewrite those headers.

For localhost and private-network targets, the browser may ask you to grant local-network access. Safari requires the Local Vewport workspace for hosted-page localhost testing.

### Local Engine

The Local Engine is an optional companion process that runs on your computer.

It creates isolated Playwright browser contexts, renders the target locally, and streams viewport screenshots back to the workspace. Basic pointer, scroll, and keyboard interaction is forwarded to the local browser.

The companion:

- Binds to <code>127.0.0.1:4178</code> only.
- Uses a random pairing token held in memory.
- Expires the launch token after 12 hours.
- Supports up to twelve active device contexts when the host has enough browser resources.
- Enforces a maximum preview viewport of 3840 × 2160.
- Does not act as a public proxy or route localhost traffic through Vercel.

The Local Engine stream is not a full remote-desktop protocol. Drag gestures, IME input, live DevTools, advanced synchronization, and some browser APIs are not supported in this mode.

### Desktop App

The Electron desktop app uses isolated guest browser sessions for website previews. It provides deeper local browser controls than the hosted iframe mode, including viewport and DPR emulation, touch emulation, network throttling presets, page color-scheme emulation, request summaries, console messages, and detached DevTools.

These are browser-emulation capabilities — not a claim of testing on physical hardware or reproducing every native browser/device behavior.

---

## Get started

### Requirements

- Node.js **22.12 or newer** recommended.
- npm.
- A supported desktop operating system for the Electron app.
- Playwright browser binaries for the engines you plan to use.

### 1. Clone the repository

~~~bash
git clone https://github.com/AhmedKhaledHussein/Vewport.git
cd Vewport
~~~

### 2. Install dependencies and browsers

~~~bash
npm install
npx playwright install
~~~

Playwright device profiles are generated automatically before the development server and production build run.

### 3. Start the web workspace

~~~bash
npm run dev
~~~

Open the local URL printed by Vite. Enter a public website or a local address such as <code>http://localhost:3000</code>, then add the device profiles you want to review.

### 4. Start the Local Engine (optional)

~~~bash
npm run companion
~~~

This command builds the web workspace and starts the local companion at:

<code>http://127.0.0.1:4178</code>

Keep the terminal open while using it. The terminal prints a temporary pairing token. Open the local workspace directly, or choose Local Engine in the hosted workspace and enter the token when prompted.

For Safari localhost testing, use **Open Local Vewport** from the hosted Safari page. The local workspace uses Playwright WebKit when the WebKit browser binary is installed.

For Chrome, allow the browser's Loopback network or Local network permission if it asks. If a direct iframe preview remains blank, use the Local Engine.

### 5. Run the desktop app (optional)

~~~bash
npm run desktop
~~~

This builds the web workspace and opens it in Electron.

To create a platform package on the corresponding build host:

~~~bash
npm run dist
~~~

Configured targets are macOS DMG/ZIP, Windows NSIS, and Linux AppImage. Packages are unsigned until signing and notarization are configured.

---

## Common commands

| Command | Purpose |
| --- | --- |
| <code>npm run dev</code> | Start the Vite development server. |
| <code>npm run build</code> | Generate device profiles and build the web app. |
| <code>npm run preview</code> | Preview the production web build locally. |
| <code>npm run companion</code> | Build the web app and start the Local Engine. |
| <code>npm run desktop</code> | Build and launch the Electron desktop app. |
| <code>npm run dist</code> | Package the desktop app for the current build platform. |
| <code>npm test</code> | Run Node.js unit tests. |
| <code>npm run verify</code> | Run unit tests, syntax checks, and the production build without GitHub Actions. |
| <code>npm run verify:e2e</code> | Run the Playwright workspace and Local Engine companion smoke tests. |
| <code>npm run test:browser</code> | Run the Playwright browser smoke test. |
| <code>npm run test:companion</code> | Run the Local Engine and WebKit companion smoke test. |
| <code>npm run audit -- URL "iPhone 13" "Pixel 7"</code> | Audit a URL using named Playwright device profiles. |
| <code>npm run audit:compare -- reports/baseline reports/current</code> | Compare screenshots from two audit runs and export pixel diffs. |
| <code>npm run ai -- reports/&lt;run&gt;/audit.json</code> | Generate a coding-assistant repair prompt from an audit report. |
| <code>npm run ai -- reports/&lt;run&gt;/audit.json --send --output reports/ai-review.md</code> | Request an optional AI review and save its review-only output locally. |

### Responsive audit example

Start your local website first, then run:

~~~bash
npm run audit -- http://localhost:3000 "iPhone 13" "Pixel 7" "Desktop Chrome"
~~~

Reports are written under <code>reports/</code>. The audit checks for likely horizontal overflow, clipping, small interactive targets, possible interactive overlap, missing image alt text, page errors, and axe-core accessibility violations.

Audit findings are diagnostic hints, not automatic proof of a defect. Some checks are heuristic and may produce false positives — for example, intentionally off-screen elements. Vewport does not automatically rewrite your website's CSS.

### Optional AI-assisted review

Generate a repair prompt locally:

~~~bash
npm run ai -- reports/<run>/audit.json
~~~

To send the report to the OpenAI API, set <code>OPENAI_API_KEY</code> and <code>OPENAI_MODEL</code> in your local shell and add <code>--send</code>:

~~~bash
OPENAI_API_KEY=your_key OPENAI_MODEL=your_model npm run ai -- reports/<run>/audit.json --send --output reports/ai-review.md
~~~

Review the report before sending it. It may contain target URLs and browser errors, and API charges may apply. Use `--output` to save the response for review. AI output is explicitly labelled as an untrusted proposal; Vewport never applies code changes automatically. Never commit API keys or other secrets.

---

## How it fits together

~~~mermaid
flowchart TD
    UI["Vewport workspace<br/>Vite + JavaScript"] --> ROUTER{"Preview engine"}
    ROUTER --> WEB["Web Preview<br/>Browser iframe"]
    ROUTER --> LOCAL["Local Engine<br/>Loopback companion"]
    ROUTER --> DESKTOP["Desktop App<br/>Electron"]
    LOCAL --> PW["Playwright contexts"]
    DESKTOP --> GUEST["Isolated browser guests"]
    GUEST --> CDP["Chromium DevTools Protocol"]
    PW --> OUTPUT["Rendered previews<br/>Interaction · Capture · Diagnostics"]
    CDP --> OUTPUT
    UI --> AUDIT["Responsive audit<br/>Playwright + axe-core"]
    AUDIT --> REPORT["JSON report<br/>Screenshots · Pixel diffs"]
~~~

### Project structure

~~~text
Vewport/
├── api/                  # Optional server-side Cloud Browser pilot endpoint
├── desktop/               # Electron main process and isolated preload
├── docs/                  # Roadmap, acceptance notes, and cloud pilot guidance
├── public/brand/          # Vewport brand mark
├── scripts/               # Device generation, companion, audit, AI, and test scripts
├── src/
│   ├── advanced.js        # Desktop browser controls and advanced actions
│   ├── bridge.js          # Local Engine connection and preview bridge
│   ├── canvas.js          # Free canvas, device movement, and pan controls
│   ├── core.js            # URL, viewport, and diagnostic utilities
│   ├── diagnostics.js     # Inspector, temporary CSS, and issue overlays
│   ├── i18n.js            # English and Arabic localization
│   ├── main.js            # Workspace application and preview orchestration
│   ├── panels.js          # Developer tools and diagnostic panels
│   ├── preview-state.js   # Preview routing and state handling
│   ├── sync.js            # Optional desktop action synchronization
│   ├── style.css          # Workspace styling
│   ├── tokens.css         # Theme and brand tokens
│   └── typography.css     # English and Arabic typography
└── tests/                 # Unit and browser/companion smoke tests
~~~

---

## Brand and visual identity

Vewport's identity is intentionally minimal, technical, and workspace-focused. Its official mark combines overlapping screen silhouettes to represent multiple devices in one place. The charcoal canvas keeps attention on the page being tested; the orange accent signals selection, focus, and important actions. English uses Inter, while the Arabic interface uses the documented Thmanyah webfont sources.

| Brand element | Value |
| --- | --- |
| Brand name | Vewport |
| Tagline | Every screen. One workspace. |
| Charcoal | <code>#0C0B0E</code> |
| Orange accent | <code>#F55815</code> |
| White | <code>#FFFFFF</code> |
| English typography | Inter |
| Arabic typography | Thmanyah |

<p>
  <img src="https://img.shields.io/badge/CHARCOAL-0C0B0E?style=flat-square&labelColor=0C0B0E" alt="Charcoal #0C0B0E" />
  <img src="https://img.shields.io/badge/ORANGE-F55815?style=flat-square&labelColor=F55815" alt="Orange #F55815" />
  <img src="https://img.shields.io/badge/WHITE-FFFFFF?style=flat-square&labelColor=FFFFFF&color=FFFFFF" alt="White #FFFFFF" />
</p>

The Arabic interface uses the documented Thmanyah webfont sources; font binaries are not redistributed in this repository.

---

## Current status and known limitations

Vewport is an actively developed **0.8.0 preview**, not a production-certified replacement for a full commercial device-testing lab. The repository includes working web, local-companion, desktop, and audit paths, but some capabilities still need broader verification.

Please keep these limitations in mind:

- **Not physical-device testing:** selected curated models include manufacturer-sourced chassis dimensions. Where a manufacturer publishes only display diagonal and native resolution, panel width/height are mathematically derived and labelled as such. Browser viewport/DPR values remain emulation presets, not proof of a specific OS/browser build. Generic desktop and laptop presets are viewport-only, not hardware measurements.
- **Not native hardware emulation:** browser viewport, DPR, touch, and user-agent settings do not reproduce every detail of a real phone, tablet, laptop, operating system, or browser.
- **Iframe restrictions remain:** Web Preview cannot override a target site's CSP or X-Frame-Options policy.
- **Local access is browser-dependent:** hosted localhost previews may require browser permission. Safari uses the local workspace and WebKit companion path.
- **The Local Engine is not a public proxy:** it runs on the user's computer and does not route private addresses through Vercel.
- **Synchronization is best-effort:** navigation and proportional scrolling are supported in selected modes; complete interaction synchronization across all engines is not available.
- **Local persistence only:** saved workspaces use browser-local storage. User accounts, hosted workspace sync, team collaboration, and payments are not currently included.
- **Desktop distribution is not signed:** platform packaging is configured, but signing and notarization still need to be set up and verified.
- **Cloud Browser is an operator-only pilot:** it is disabled unless explicitly configured and security-reviewed. It is not a public browsing service. See [Cloud Browser notes](./docs/CLOUD.md).

**Current branch verification:** the Vercel preview runs `npm run verify` and the latest inspected build passed **39/39 unit tests**, all configured JavaScript syntax checks, and the Vite production build; the preview returns HTTP 200. GitHub Actions is manual-only while hosted-runner assignment remains blocked before job steps begin. Playwright browser/Local Engine E2E and Electron packaging/signing have not yet been executed. See the [execution status](./docs/EXECUTION-STATUS.md), [implementation roadmap](./docs/ROADMAP.md), and [device specification notes](./docs/DEVICE-SPECIFICATIONS.md).

---

## Security and privacy notes

- Only preview websites you own or are authorized to test.
- Keep the Local Engine terminal and pairing token private. Do not expose port <code>4178</code> to a public network.
- The companion binds to loopback, uses an in-memory token, and applies origin and request checks. Restarting it creates a new token.
- Do not commit API keys, access codes, tokens, or private environment files.
- The optional AI command sends an audit report to the OpenAI API only when you explicitly use <code>--send</code>. Inspect the report first.
- The Cloud Browser pilot requires a separate provider and egress-security review before it can be enabled.

---

## Development and contributions

Vewport is evolving. Bug reports, reproducible test cases, and focused pull requests are welcome.

Before submitting a change, run the local verification path:

~~~bash
npm run verify
~~~

For browser and companion acceptance, install the required Playwright browser binaries and run:

~~~bash
npm run verify:e2e
~~~

For changes affecting browser previews or the companion, also install the required Playwright browsers and run the relevant browser and companion smoke tests.

When reporting a problem, include:

- The preview engine you used (Web Preview, Local Engine, or Desktop).
- Your operating system and browser.
- The target URL type (public, localhost, or private LAN).
- The device profile and viewport dimensions.
- Reproduction steps and relevant console or audit output.

Avoid sharing access tokens, credentials, private URLs, or sensitive website data in issues.

---

## License

No license file is currently included in this repository. Until a license is added, do not assume that the source code is available for reuse, redistribution, or commercial modification.

---

<p align="center">
  <strong>Vewport.</strong><br />
  Every screen. One workspace.
</p>
