# Vewport.

**Every screen. One workspace.**

Vewport is a responsive testing workspace for web developers. This is a first implementation, not a production-certified replacement for Sizzy.

## Quick start

Node.js 22.12+ and npm are recommended.

    npm install
    npm run dev

Open the local Vite URL. Enter a public website or localhost URL, select devices, rotate, zoom, and save the workspace automatically. Web mode uses iframes. Localhost and private-network URLs are attempted directly in the browser; Chrome may ask once for Loopback network / Local network access. A target can still refuse iframe embedding.

### Desktop

    npm run desktop

Electron opens the locally built workspace and uses isolated guest browser sessions. HTTP(S) pages and localhost are supported without a remote proxy. Guest pages cannot use Node.js, privileged preload APIs, popup windows or permission requests. This remains a prototype requiring security review; only open trusted targets. Desktop preview uses viewport dimensions and user-agent hints; it is not full native-device emulation. Electron webview is subject to upstream API changes.

### Automated audit

    npx playwright install
    npm run audit -- http://localhost:3000 "iPhone 13" "Pixel 7" "Desktop Chrome"

On Linux CI, use Playwright install --with-deps if needed. Reports include screenshots, overflow heuristics, small targets for review, missing alt counts and page errors. A flagged overflow or failed device returns a nonzero exit code. Findings are heuristic; intentionally offscreen elements may be false positives. No automatic CSS changes.

### AI / coding assistants

Use Copy AI fix prompt in the diagnostics drawer, or:

    npm run ai -- reports/<run>/audit.json

Optional external AI request: set OPENAI_API_KEY and OPENAI_MODEL in your local shell, then append --send. This sends the audit report to the OpenAI API; inspect it first because URLs and errors may contain sensitive data. API charges may apply. No keys are stored in the public repository.

### Packaging and hosting

    npm run dist

The Electron Builder configuration targets macOS DMG/ZIP, Windows NSIS and Linux AppImage on corresponding build hosts. GitHub Actions has a manual desktop packaging workflow; builds are unsigned until signing and notarization are configured. Vercel can host the web-only build; do not deploy a localhost proxy or a Chromium engine to Vercel.

## Status and limitations

See [implementation roadmap](docs/ROADMAP.md). Device names, CSS viewport, DPR, touch and user-agent metadata are imported directly from the installed Playwright catalog. Desktop presets are logical dimensions, not hardware claims. Catalog coverage is not exhaustive, especially legacy and newest models. No real hardware testing is implied. Desktop live inspection is heuristic and the web version cannot inspect cross-origin frames. Scroll and navigation sync are desktop-only and best-effort; clicks, inputs and network throttling are not yet synchronized. Workspaces are local browser storage. No accounts, payments, cloud sync, extension, published installer or production deployment is included.

Brand: Vewport. / #0C0B0E / #F55815 / #FFFFFF. The SVG icon is a flat reconstruction of the approved device motif, not the original raster artwork.

## 0.2.0 additions

- Interactive offline sample in web mode, local named workspaces, duplicate and drag-to-reorder controls.
- Desktop CDP viewport/DPR/touch, network throttling, page color scheme, network summaries and detached DevTools. Some CDP controls may be unavailable while DevTools is attached.
- In-memory screenshot baselines with pixel diff export; CLI visual comparison `npm run audit:compare -- reports/baseline reports/current` (1% threshold).
- Axe accessibility violations in Playwright audit. Browser smoke test: `npm run build`, `npx playwright install chromium`, `npm run test:browser`.
- Production web build is not the desktop browser; external iframe restrictions remain. No credentials, cloud proxy, or signed binaries shipped. New features require runtime verification before production claims.

Action mirroring (desktop, Developer tools): optional and disabled by default. Test environments only. Same-origin/same-path selectors, safe non-form clicks and text/search inputs explicitly marked autocomplete=off; excludes common sensitive fields and synthetic events. Matching DOM structures are required. Never use on live checkout or administrative workflows.

## Local Engine

The hosted web preview cannot reliably embed websites that set frame restrictions, or access some local HTTP services. Vewport now includes a loopback-only Playwright companion. It creates real browser contexts on your computer, streams viewport screenshots and forwards basic pointer, scroll and keyboard input. It does not proxy arbitrary HTTP requests on Vercel or rewrite site headers.

    npm install
    npx playwright install
    npm run companion

Keep the terminal open. Open http://127.0.0.1:4178 (recommended), click Local Engine, and paste the pairing token displayed in your terminal. Alternatively try pairing from https://vewport.vercel.app; browser local-network restrictions may require using the local page. Enter the actual website URL and add devices. The token is randomly generated per launch and held in memory only. The service binds to 127.0.0.1, requires an exact origin and token, and never exposes a public relay. Up to six isolated contexts; viewport cap 3840×2160. Do not share the token, expose the port, or use untrusted sites. Browser binaries must be installed locally.

The streamed view supports basic click, scroll, keyboard, screenshot and audit. It is not a full remote desktop protocol: drag gestures, IME, advanced synchronization, live DevTools and some browser APIs are not supported in this mode. Desktop Electron tools remain separate. No claim that all websites will load: login, CAPTCHA, local network restrictions and browser-specific compatibility can still matter.

Local engine smoke test: `npm run build && npx playwright install chromium && npm run test:companion`. It uses a temporary localhost fixture with X-Frame-Options DENY and CSP frame-ancestors none. This verifies the intended route without modifying the target site's security headers. Run on a free port 4178.

## Studio 0.4.0
Switch English / العربية in the top bar. Thmanyah uses the original portfolio-documented webfont URLs and ss01 feature; font files are not redistributed. The mini sidebar exposes Inspector, temporary CSS, Network, capture and AI report tools. Free canvas supports device dragging via grips and panning via the canvas toggle; resize is per device. The point inspector and overlays are heuristic. Full page capture and screenshot-stream recordings require Local Engine; recordings are not native browser video and are limited to 60 seconds. CSS preview changes are temporary. Direct coding-agent execution and signed releases remain future work. See the roadmap for verification gaps.

Local Engine synchronization now includes best-effort active-device navigation and proportional scrolling. Live reload is an explicit 10-second polling/reload control, not framework HMR. Electron click/input synchronization remains opt-in. Local Engine interaction synchronization is limited to navigation and scrolling. Localization covers common controls; technical messages and site content can remain in English.

## 0.5.0 preview recovery
Auto mode recommends the paired local browser and, when disconnected, shows an explicit unverified preview card for public sites rather than asserting embedding success. Select Try Web Preview or Web Preview mode to attempt embedding. An iframe load only yields an unverified status strip, never a ready status. Private/localhost targets on HTTPS are attempted directly in a browser iframe with the relevant Chrome Local Network Access permissions; public HTTP targets still require the Local Engine. The companion exposes authenticated health metadata and a 12-hour launch token, with bounded frame retry and heartbeat. The same token is in memory only; restart to renew. Realistic, minimal and content-only frames and frame colors are visual only. No public proxy or security-header rewriting.

For the local companion, use the Local Engine dialog and Open local workspace if hosted HTTPS cannot connect. Run diagnostics checks authenticated health and opens an actual Chromium about:blank page (does not prove target URL navigation). Fit all considers width and height. Remote resize retains the context. Test reports should distinguish standalone unit checks, real browser tests and build deployment.

## 0.6.0 browser routing
Auto mode now attempts an actual iframe for public URLs when no local engine is connected. This still cannot guarantee success for GitHub or other frame-restricted sites. On the companion's exact local origin (http://127.0.0.1:4178), pairing is automatic via a same-origin POST with Fetch Metadata and a custom header; cross-origin hosted pairing still requires the terminal token. Restart the companion to renew the token. Cloud Browser is an operator-only pilot disabled by default. See docs/CLOUD.md. It is NOT a publicly enabled browsing service.


## 0.6.1 typography and cloud availability
English interface typography uses the approved Vewport identity font, Inter. Arabic remains Thmanyah. The Cloud Browser option is capability-gated: it is only added to the engine selector and per-device actions when the server's /api/cloud endpoint confirms the provider is configured. Old saved cloud selections safely fall back to Auto while unavailable. An unavailable cloud pilot no longer opens a dead-end modal.


## 0.6.2 direct localhost previews

Auto and Web Preview now attempt `localhost`, `127.0.0.1`, `::1`, `.localhost`, `.local`, and private LAN IP targets directly in the browser iframe. No companion install, terminal command, pairing token, or Local Engine dialog is required for the first attempt. Local-target iframes alone receive the `loopback-network; local-network` Permissions Policy delegation; public website iframes do not receive those permissions. On Chrome 145+, the browser may show a one-time Loopback network permission prompt for localhost or Local network for private LAN addresses. Allow Vewport when prompted. If a target blocks iframe embedding or the browser permission is denied, use the optional Local Engine or open the target in a new tab. The hosted Vewport app does not proxy localhost through Vercel.

Saved localhost URLs are not automatically navigated on initial page load. Press Go to start the first local navigation from a user gesture, as required by Chrome Local Network Access. After permission is granted, the browser remembers the site's permission.


## 0.6.3 Safari localhost support

Safari does not currently implement the Local Network Access permissions used by Chromium to embed a loopback or private-network HTTP target from a hosted HTTPS page. Vewport therefore does not start a doomed iframe or wait for a 25-second timeout in Safari. It offers a Safari-specific Local Vewport route instead.

From a Mac terminal, in the Vewport repository folder run:

```bash
npm install
npx playwright install chromium webkit
npm run companion
```

Then click **Open Local Vewport** in the hosted Safari page. The companion serves the same Vewport workspace at `http://127.0.0.1:4178`; it auto-pairs on this exact loopback origin, receives the target URL through a validated local-workspace query parameter, and renders device previews using Playwright WebKit. Apple device profiles use WebKit by default as well. No pairing token is needed on the local workspace. Keep the terminal process running. This does not proxy localhost through Vercel or bypass Safari's security model. The direct iframe path remains available in browsers that support it.
