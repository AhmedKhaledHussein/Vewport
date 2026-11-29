# Stage 01 — Restore testing infrastructure and CI/CD

**Status — BLOCKED**

## 1. Work completed

- Committed a version-matched npm lockfile and switched the GitHub workflows to frozen installs with Node 22 and an npm cache.
- Expanded JavaScript syntax validation, added dependency auditing and configured CI to upload build and test evidence even when checks fail.
- Preserved the 23 existing unit tests and added five checks covering custom profile serialization and DPR, bezel orientation, canvas fit and synchronization loop prevention.
- Ran the workspace smoke test on Chromium, Firefox and WebKit against controlled local fixtures. The suite checks device creation, saved workspaces, themes, Arabic and English, navigation, pointer interaction, orientation, drag displacement, group persistence, failure states and recovery.
- Expanded Companion coverage to all three browser engines, real screenshot payloads, viewport resize, responsive audit findings and page exceptions, plus a WebKit UI scenario that stops and restarts the Companion.
- Updated Electron and added a repeatable smoke check for a packaged executable.

## 2. Root causes

GitHub reported a billing lock before allocating a runner. The latest branch run had runner ID 0, zero executable steps and zero artifacts. The previous workflow resolved dependencies on every install, covered Chromium only for the web UI and uploaded only successful web builds. Firefox and WebKit sometimes waited for the application's own navigation timeout after a fixture closed the connection. The test now allows the product timer to expire and then checks that the next controlled navigation renders.

[Branch CI failure](https://github.com/AhmedKhaledHussein/Vewport/actions/runs/46264376574/job/141350931606)

## 3. Files changed

| Files | Changes |
| --- | --- |
| `.github/workflows/ci.yml`, `.github/workflows/desktop.yml` | Frozen installation, expanded verification and evidence collection |
| `package.json`, `package-lock.json` | Test scripts, Electron 42.11.18 and locked dependency graph |
| `scripts/check-syntax.mjs`, `scripts/desktop-smoke.mjs` | Syntax traversal and packaged application smoke |
| `scripts/smoke.mjs`, `scripts/companion-smoke.mjs` | Cross-browser workspace and Companion tests |
| `tests/fixtures/site.mjs`, `tests/workspace-baseline.test.mjs` | Controlled pages and extra unit coverage |
| `README.md`, `docs/BASELINE.md`, `docs/STAGE-01.md` | Test instructions and verification records |

## 4. Architecture changes

Canvas cards use CSS positions under a translating parent. Dragging now applies the pointer displacement in the same units, and header selection is handled once per pointer interaction.

The workspace test starts the built Vite preview and a fixture server on dynamically selected loopback ports. The Companion integration exercises the existing service and restarts it on its normal port. Workflow artifacts gather the built web application, test logs, and screenshots from the controlled runs.

## 5. Tests executed

- `npm ci --ignore-scripts --no-audit --no-fund`
- `npm run test:syntax`
- `npm test`
- `npm run test:security`
- `npm run build`
- `npm run test:browser`
- `npm run test:companion`
- `CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist`
- `node scripts/desktop-smoke.mjs release/mac/Vewport.app/Contents/MacOS/Vewport`
- `hdiutil verify release/Vewport-0.7.0.dmg`
- `unzip -tq release/Vewport-0.7.0-mac.zip`

## 6. Test results

Intel macOS ran 28 passing unit tests with zero failures and zero skips. All three workspace browser runs passed. All three Companion engine checks and the WebKit disconnect and recovery scenario passed. Syntax and production build passed. A clean frozen install, syntax check, baseline unit suite and build also passed on Node 22.23.5. Both macOS packages were generated and passed archive integrity checks. The packaged executable started, created native browser guests and opened a controlled localhost page.

## 7. Visual verification

The local evidence directory contains six workspace screenshots covering English and Arabic across three engines, three Companion JPEGs, and a packaged macOS screenshot. Each engine also verifies captured light and dark fixture pixels against expected colors. Approved reference images for the workspace and device frames remain pending.

## 8. Security verification

Companion denied a health request without a token and a request from an untrusted origin with a valid token. Upgrading Electron cleared the two high-severity dependency findings. Six moderate findings remained in the desktop packaging dependency chain. The audit command exits unsuccessfully at high severity or above.

## 9. Remaining issues

The account owner must clear the GitHub billing lock before a hosted run can execute. The expanded checks cover drag displacement and group persistence in the workspace, mirrored click loop prevention, and slow navigation, dark-mode, RTL and long-page fixtures. Full canvas resize and zoom-to-cursor coverage, desktop synchronization across live guests, and workspace reference image comparisons remain pending. The Windows and Linux packaging jobs require execution on their target runners.

## 10. Git commit

The initial implementation was committed and pushed as [620fea0](https://github.com/AhmedKhaledHussein/Vewport/commit/620fea0b607e627b032b0c3de39d59d67377db57) on [codex/testing-foundation](https://github.com/AhmedKhaledHussein/Vewport/tree/codex/testing-foundation).

## 11. Acceptance checklist

| Criterion | Result |
| --- | --- |
| Unit suites pass | Passed locally. Additional cases remain above. |
| Integration and Companion suites pass | Passed locally on Chromium, Firefox and WebKit. |
| Browser suites pass | Passed locally on Chromium, Firefox and WebKit. |
| Production build succeeds | Passed locally. |
| GitHub Actions completes successfully | Blocked by the billing lock. |
| Test results are accessible | Local logs and captures available. Hosted artifacts blocked. |
| Failure artifacts are preserved | Browser failures capture diagnostics locally. Hosted upload awaits a runner. |
| Existing tests retained | All 23 original unit checks passed. Existing smoke journeys were carried forward. |
| Desktop checks | Intel macOS passed. Windows and Linux await hosted runners. |
