# Vewport baseline

Captured November 29, 2026. Both the local checkout and GitHub's sole branch, `main`, pointed to `312e9d103f57ee4c660c550b37af30d1c3ab317e`. GitHub listed no pull requests. The application declared version `0.7.0`. The original checkout contained an untracked npm lockfile at version `0.6.3` and three untracked source copies. The stage branch was created in a separate worktree from the tracked baseline.

Vercel reported that deployment `dpl_BTtxTSSyZyq9HJAvmhvmiDYnhqmH` was ready and serving the same commit. The production HTML, JavaScript and CSS returned HTTP 200. The public cloud capability endpoint reported disabled. [Production](https://vewport.vercel.app) · [Vercel deployment URL](https://vewport-d08z009lu-oka7med.vercel.app)

## Architecture

```mermaid
flowchart LR
    UI["Vite workspace"] --> Catalog["Profiles, physical geometry, canvas"]
    UI --> Storage["Browser local storage"]
    UI --> Embed["Sandboxed website iframe"]
    UI --> Bridge["Bearer-authenticated loopback API"]
    Bridge --> PW["Isolated Playwright contexts"]
    PW --> UI
    UI --> Guests["Electron guests via restricted IPC"]
    UI --> Cloud["Optional Vercel API and Browserbase"]
    CLI["Audit, visual comparison and AI CLI"] --> Reports["Local diagnostics and reports"]
```

## Baseline evidence

| Area | Verified or observed |
| --- | --- |
| Unit tests | 23 passed. Coverage included URL handling, dimensions, physical scale, alignment, engine selection and preview states. |
| Browser support | All three Playwright executables launched on the Intel macOS host. The original workspace smoke script ran Chromium only. |
| Companion | The original suite exercised real Chromium/WebKit rendering, a Control API and WebKit workspace pairing. It bound TCP 4178, which was occupied during part of the audit. |
| CI | The latest 28 recorded runs concluded failure. The latest three run jobs had runner ID 0 and zero steps. GitHub attributed the most recent failure to a billing lock and published zero artifacts. |
| Dependency graph | The local lock resolved Playwright 1.65.1, Vite 7.3.8, Electron 39.8.10, electron-builder 26.18.0, axe wrapper 4.14.1, Pixelmatch 7.2.0 and PNGJS 7.0.0. CI used a nonfrozen install. |
| Versions | README and package reported 0.7.0. Preload exposed 0.5.0 and the roadmap contained older version references. |

[GitHub baseline CI run](https://github.com/AhmedKhaledHussein/Vewport/actions/runs/46216207249)

## Source findings for later stage verification

- The catalog contained nine curated physical profiles. The Galaxy Tab S9 used the iPad frame family. Accuracy was assigned at profile level, including geometry fields without individual provenance.
- The display used cover scaling and hid overflow. The prior unit suite explicitly accepted that behavior.
- Companion accepted the known descriptor ID and viewport size. Unknown IDs did not carry custom DPR, user agent or touch settings across the bridge.
- Canvas dragging divided pointer displacement by zoom while device coordinates used CSS positions under a translation. Snap candidates were peer origins. Grouping shared a device identifier.
- Project save serialized all slots. Reopen restored at most six, and the active workspace and Companion had a twelve-device cap.
- A Web Preview load event set the preview to attempted and unverified. Local Engine streamed real frames. Desktop supported deeper diagnostics through isolated Chromium guests.
- The workspace offered diagnostic exports. The CLI could send a report to a configured provider, and an authorized provider call was outside baseline verification.
