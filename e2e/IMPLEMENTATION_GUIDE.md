# Nexa Electron E2E Automation — Step-by-Step Implementation & Architecture Guide

This guide walks through **everything we implemented** to build a production-grade **Playwright + Electron + TypeScript** end-to-end automation framework for **Nexa** — the step-by-step build process, every mechanism and concept used, real bugs/edge cases we solved, and exactly how **Electron E2E testing differs from standard Web App Playwright testing**.

---

## Table of Contents

1. [What We Built (Overview)](#1-what-we-built-overview)
2. [Architecture & Layering](#2-architecture--layering)
3. [Step-by-Step Implementation Walkthrough](#3-step-by-step-implementation-walkthrough)
4. [Mechanisms & Concepts Used (Deep Dive)](#4-mechanisms--concepts-used-deep-dive)
5. [Real Problems We Hit & How We Solved Them](#5-real-problems-we-hit--how-we-solved-them)
6. [Electron Playwright vs Web App Playwright Testing](#6-electron-playwright-vs-web-app-playwright-testing)
7. [Quick Reference: Commands & Extension Guide](#7-quick-reference-commands--extension-guide)

---

## 1. What We Built (Overview)

- **35 automated E2E tests** across **14 spec files** covering **every view, editor, modal, IPC bridge, live WebSocket sync server, restart persistence, and window sizing mode** in Nexa.
- **15 Page / Component Objects** following the Page Object Model (POM) pattern.
- **Isolated desktop profiles** per test (zero pollution of your real macOS Nexa workspace).
- **Strict TypeScript** config (`tsconfig.json`) with decoupled types (`e2e/types.ts`).
- **Multi-format reporting**: Console `list`, interactive HTML (`playwright-report/`), CI-ready `junit.xml`, and `results.json`.
- **CI/CD pipeline**: GitHub Actions (`.github/workflows/e2e.yml`) with a Typecheck gate, native **macOS** Electron run, and headless **Docker Linux (`xvfb-run`)** run (`Dockerfile` + `docker-compose.yml`).

### Final Folder Layout (Standalone `nexa-e2e` Repo)

```text
nexa-e2e/
├── .dockerignore                         # Keeps Docker build context small
├── .env.example                          # NEXA_APP_PATH, PINs, Wi-Fi port overrides
├── .github/workflows/e2e.yml             # 3-job CI/CD pipeline (typecheck + macOS + Docker)
├── .gitignore
├── Dockerfile                            # Node 22 + Electron Linux libs + Xvfb
├── docker-compose.yml                    # Local Docker runner mounting ../nexa:/nexa:ro
├── playwright.config.ts                  # Runner, timeouts, retries, reporters, artifacts
├── tsconfig.json                         # Strict TypeScript config for E2E
├── package.json                          # Standalone devDependencies & test:e2e:* scripts
├── README.md                             # Quick setup & commands
└── e2e/
    ├── README.md                         # Coverage matrix & design decisions
    ├── IMPLEMENTATION_GUIDE.md           # This deep-dive guide
    ├── types.ts                          # Decoupled E2E types (zero import coupling to ../nexa/src)
    ├── assets/
    │   ├── linkedin-post-electron-e2e.jpg
    │   ├── project-structure.jpg
    │   └── e2e-folder-structure.jpg
    ├── config/
    │   └── env.ts                        # NEXA_APP_PATH resolver, typed env config & constants
    ├── data/
    │   └── testData.ts                   # Seed names, unique ID generators, snapshot builders
    ├── fixtures/
    │   ├── electron.fixture.ts           # Resolves ../nexa Electron binary, temp userDataDir, pageerror guard
    │   └── pages.fixture.ts              # Composed POM fixtures injected into specs
    ├── helpers/
    │   ├── assertions.ts                 # Reusable assertions (theme, clean console errors)
    │   └── electronIpc.ts                # Main-process BrowserWindow/Menu helpers & dialog mocks
    ├── pages/                            # 15 POM classes (1 per page / editor / modal / shell)
    │   ├── BasePage.ts
    │   ├── LockScreenPage.ts
    │   ├── HomePage.ts
    │   ├── SidebarComponent.ts
    │   ├── SaveDraftModal.ts
    │   ├── SyncModal.ts
    │   ├── StudioPage.ts
    │   ├── DocumentPage.ts
    │   ├── StickyNotesPage.ts
    │   ├── WebTablePage.ts
    │   ├── KanbanPage.ts
    │   ├── CanvasPage.ts
    │   ├── ArchivePage.ts
    │   ├── TrashPage.ts
    │   └── SettingsPage.ts
    └── specs/                            # 14 spec files (35 total tests)
        ├── 01-lock-screen.spec.ts
        ├── 02-home-dashboard.spec.ts
        ├── 03-sidebar-and-drafts.spec.ts
        ├── 04-studio-page.spec.ts
        ├── 05-documents-page.spec.ts
        ├── 06-sticky-notes-page.spec.ts
        ├── 07-web-tables-page.spec.ts
        ├── 08-kanban-page.spec.ts
        ├── 09-flowchart-page.spec.ts
        ├── 10-dot-graph-page.spec.ts
        ├── 11-archive-and-trash.spec.ts
        ├── 12-settings-page.spec.ts
        ├── 13-electron-ipc-sync-persistence.spec.ts
        └── 14-window-sizes-and-maximize.spec.ts
```

---

## 2. Architecture & Layering

A production framework separates **what a test verifies** from **how the UI is clicked** and **how the app is launched**. Each layer only depends on the layers below it:

```mermaid
flowchart TD
    Specs["Specs (e2e/specs/*.spec.ts)\nBusiness flows, assertions, tags"]
    Fixtures["Fixtures (e2e/fixtures/*.fixture.ts)\nElectron lifecycle + POM dependency injection"]
    POM["Page Objects (e2e/pages/*.ts)\nLocators, actions, modal/drawer helpers"]
    Helpers["Helpers (e2e/helpers/*.ts)\nMain-process IPC, dialog mocks, window control"]
    ConfigData["Config & Data (e2e/config/, e2e/data/)\nEnv overrides, seed names, factories"]

    Specs --> Fixtures
    Specs --> ConfigData
    Fixtures --> POM
    Fixtures --> Helpers
    POM --> BasePage["BasePage.ts\nShared header, theme, shortcuts, dialogs"]
    Helpers --> ElectronApp["Electron Main Process\n(BrowserWindow, Menu, dialog, ipcMain)"]
    POM --> Renderer["Electron Renderer Process\n(React 19 + Zustand + React Flow DOM)"]
```

Why this separation pays off:
- **Zero selector duplication**: If a button title changes in `HomePage.tsx`, you update **1 line** in `e2e/pages/HomePage.ts`, not 14 spec files.
- **Zero setup boilerplate**: Tests simply ask for `{ homePage, kanbanPage }` in their parameters; Playwright's fixture engine launches Electron, sets up the PIN, unlocks the app, constructs the POMs, checks for uncaught errors, and cleans up the temp directory automatically.
- **Clear process boundaries**: Renderer DOM logic lives in `e2e/pages/`, while Electron main-process logic (`BrowserWindow`, `Menu`, `dialog`, `screen`) lives in `e2e/helpers/electronIpc.ts`.

---

## 3. Step-by-Step Implementation Walkthrough

### Step 1: Audit the Application Under Test
Before writing any test code, we inspected:
- **Electron entrypoints**: `electron/main.cjs`, `electron/preload.cjs`, `electron/wifiSyncServer.cjs`
  - Window defaults: `1360x860`, minimum size `920x620`, `titleBarStyle: 'hiddenInset'`.
  - Preload bridge: `window.nexaElectron` exposed via `contextBridge.exposeInMainWorld`.
  - IPC channels: `nexa:wifi-start`, `nexa:wifi-stop`, `nexa:wifi-info`, `nexa:wifi-broadcast`, `nexa:save-json`, `nexa:save-data-url`, `nexa:open-json`, `nexa:is-fullscreen`, `nexa:touchid-available`, `nexa:touchid-prompt`.
- **State & routing**: `src/App.tsx` and `src/store/useCanvasStore.ts`
  - App always boots into `WelcomeLockScreen` unless `sessionStorage['nexa-session-unlocked'] === '1'`.
  - Local persistence uses Zustand `persist` middleware + `localStorage`.
  - All 7 page kinds (`studio`, `text`, `notes`, `table`, `kanban`, `flowchart`, `dotgraph`) plus special routes (`home`, `archive`, `trash`, `settings`).
- **Seed data**: `src/data/seedPages.ts` (all 7 pre-loaded sample pages and their exact titles).
- **Responsive styling**: `src/index.css` (`.nexa-mac-titlebar` height `44px` on macOS Electron, collapsing to `0px` when `html.is-fullscreen` is set).

### Step 2: Install Playwright (No Browser Downloads Needed!)
```bash
npm install --save-dev @playwright/test
```
**Important detail**: For Electron E2E testing, you **do not** need `npx playwright install chromium`. Playwright's `_electron` launcher connects directly to the Electron binary already installed in `node_modules/electron`.

### Step 3: Add Dedicated Strict TypeScript & Playwright Configs
- **`tsconfig.json`**: Standalone strict TypeScript config (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`) with decoupled types in `e2e/types.ts`.
- **`playwright.config.ts`**:
  - `testDir: './e2e/specs'`
  - `workers: 1` (by default for desktop apps — prevents multiple heavy Electron windows competing for OS focus/ports, while allowing override via `E2E_WORKERS`)
  - `retries`: `0` locally for fast feedback, `2` in CI (`process.env.CI`)
  - `forbidOnly: isCI` (fails CI if someone accidentally commits `test.only`)
  - Multi-reporter array: `list`, `html`, `junit`, `json`
  - Artifacts: `trace: 'retain-on-failure'` locally / `'on-first-retry'` in CI, `screenshot: 'only-on-failure'`.

### Step 4: Centralize Configuration & Test Data
- **`e2e/config/env.ts`**: Single typed source for `appRoot`, `distIndexPath`, default/alternate/invalid PINs, Wi-Fi test port (`4799`), and `failOnPageError`. Every key supports environment variable overrides (e.g., `NEXA_E2E_PIN`, `NEXA_E2E_WIFI_PORT`).
- **`e2e/data/testData.ts`**:
  - `SEED_PAGE_NAMES` constant (prevents typos across 14 specs).
  - `uniqueName(prefix)` generator so page names never collide.
  - `buildImportableSnapshot(title)` typed factory producing a valid `CanvasSnapshot` directly from `src/types/canvas.ts`.

### Step 5: Build the Electron Lifecycle Fixture (`e2e/fixtures/electron.fixture.ts`)
This is the core engine of the framework:
1. Validates `dist/index.html` exists (gives a clear error telling you to run `npm run build`).
2. Strips `ELECTRON_RUN_AS_NODE` from `process.env` — critical when running from VS Code/IDEs/subshells where that variable can make Electron behave like plain Node instead of launching a GUI app.
3. Creates a fresh temporary `--user-data-dir` via `fs.mkdtempSync(path.join(os.tmpdir(), 'nexa-e2e-profile-'))`.
4. On Linux/Docker (`process.platform === 'linux' || process.env.NEXA_E2E_NO_SANDBOX === '1'`), appends `--no-sandbox`, `--disable-gpu`, and `--disable-dev-shm-usage`.
5. Attaches a `pageerror` listener to every launched window and automatically fails the test in teardown if any uncaught JavaScript error happened in the renderer.
6. Closes Electron cleanly and deletes the temporary profile directory in `finally`.
7. Exports `launchNexaElectron(userDataDir)` as a standalone helper so the **restart persistence test** can close Electron and relaunch a second session against the **exact same profile folder**.

### Step 6: Build Electron Main-Process Helpers (`e2e/helpers/electronIpc.ts`)
Created clean wrappers around `electronApp.evaluate(...)` for native desktop capabilities:
- `getMainWindowMetrics()` — title, visibility, minimized/maximized/fullscreen state, bounds, minimum size, display `workAreaSize`.
- `getApplicationMenuLabels()` — inspects `Menu.getApplicationMenu()`.
- `mockNextSaveDialog()` / `mockNextOpenDialog()` — temporarily intercepts `dialog.showSaveDialog` / `dialog.showOpenDialog` in the main process (and restores the original immediately after one call!) so native file dialogs never hang CI.
- `inspectPreloadBridge()` — verifies every method expected on `window.nexaElectron`.
- `setMainWindowSize()`, `setMainWindowMaximized()`, `setMainWindowFullScreen()` — drives real OS window transitions.

### Step 7: Implement the Page Object Model (`e2e/pages/`)
- **`BasePage.ts`**: Shared header actions (`goHome`, `toggleTheme`, `renameCurrentPage`, `setPageStatus`, `saveDraftIfVisible`), OS-aware `pressShortcut()` (`Meta` on macOS, `Control` on Linux/Windows), and `withBrowserDialog()` for deterministic `window.confirm` / `window.alert` handling.
- **14 specialized classes**: `LockScreenPage`, `HomePage`, `SidebarComponent`, `SaveDraftModal`, `SyncModal`, `StudioPage`, `DocumentPage`, `StickyNotesPage`, `WebTablePage`, `KanbanPage`, `CanvasPage`, `ArchivePage`, `TrashPage`, `SettingsPage`.
- Locator strategy strictly follows Playwright best practices: semantic roles (`getByRole`), titles (`getByTitle`), placeholders (`getByPlaceholder`), labels, and stable data attributes (`data-wt-cell="row-col"`), avoiding brittle CSS class chains where possible.

### Step 8: Compose Fixtures (`e2e/fixtures/pages.fixture.ts`)
Extends `electronTest` with:
- `lockPage` — raw first-launch window (no PIN set yet) for testing onboarding/setup.
- `unlockedWindow` — automatically sets up the 6-digit PIN and unlocks to Home so feature tests don't repeat login steps.
- Every POM fixture (`homePage`, `studioPage`, `documentPage`, `kanbanPage`, `canvasPage`, etc.) constructed lazily from `unlockedWindow`.

### Step 9: Write Full-Coverage Specs (Specs `01`–`13`)
Every spec uses Playwright tags (`@smoke`, `@regression`, `@pages`, `@ipc`, `@persistence`, `@lock`, `@home`, `@sidebar`, etc.) so CI and developers can run targeted subsets quickly:
- **Onboarding & Shell**: `01-lock-screen`, `02-home-dashboard`, `03-sidebar-and-drafts`
- **All 7 Page Editors**: `04-studio-page`, `05-documents-page`, `06-sticky-notes-page`, `07-web-tables-page`, `08-kanban-page`, `09-flowchart-page`, `10-dot-graph-page`
- **Workspace Management**: `11-archive-and-trash`, `12-settings-page`
- **Desktop / Native Layer**: `13-electron-ipc-sync-persistence` (real disk Export/Import via IPC, live WebSocket client auth against `wifiSyncServer.cjs`, full quit & relaunch persistence)

### Step 10: Add Window Sizing, Maximize, Fullscreen & Small Screen Spec (`14-window-sizes-and-maximize.spec.ts`)
Tagged `@responsive @window @regression`:
- **Standard desktop (`1360x860` & `1280x720`)**: Verifies default bounds, macOS `44px` traffic-light strip, side-by-side Split Markdown preview, MiniMap + right-docked `NodeDetailDrawer`.
- **Full Maximize & Unmaximize**: Calls `win.maximize()`, verifies window fills `workAreaSize`, checks Home/Studio/Documents/Kanban/Flowchart+Drawer/Settings with zero horizontal overflow, then calls `win.unmaximize()`.
- **Small standard sizes (`920x620` & `1024x768`)**: Verifies Electron clamps attempts to shrink below `920x620`, then validates 8 core views stay usable with zero root horizontal overflow.
- **Native macOS Fullscreen IPC**: Calls `win.setFullScreen(true/false)`, verifies `window.nexaElectron.isFullscreen()`, `html.is-fullscreen`, and `.nexa-mac-titlebar` collapsing from `44px` → `0px` → `44px`.

### Step 11: Add Standalone Docker & GitHub Actions CI/CD
- **`Dockerfile`**: Based on `node:22-bookworm-slim`, installs required Electron 36 Linux shared libraries (`libnss3`, `libgtk-3-0`, `libgbm1`, `libasound2`, etc.) + `xvfb`, runs `npm ci`, typechecks the standalone E2E suite, and sets `ENTRYPOINT` to `xvfb-run --auto-servernum --server-args=-screen 0 1440x900x24 ...`.
- **`docker-compose.yml`**: Sets `shm_size: '2gb'` and `ipc: host` (prevents Chromium tab crashes from tiny `/dev/shm`), mounts `${NEXA_APP_PATH:-../nexa}:/nexa:ro`, and exports `playwright-report/` and `test-results/` back to the host.
- **`.dockerignore`**: Excludes `node_modules`, reports, logs, and `.env` from the image context.
- **`.github/workflows/e2e.yml`**: 3-job multi-repo CI/CD workflow (uses repository variable `vars.NEXA_APP_REPO` to check out the Nexa app repo alongside `nexa-e2e`):
  1. `typecheck` (Ubuntu): `npm run typecheck`.
  2. `electron-e2e-macos` (`macos-latest`): Checks out both repos, builds Nexa, runs Electron natively, and uploads HTML/JUnit/JSON/trace artifacts.
  3. `electron-e2e-docker` (`ubuntu-latest`): Builds Nexa, builds `Dockerfile` with GitHub Actions Buildx cache, mounts `/nexa:ro`, runs Electron headlessly inside Docker under `xvfb-run`, and uploads artifacts.

### Step 12: Extract into Standalone `nexa-e2e` Repo & Verify
- Added decoupled `e2e/types.ts` (zero compile-time imports from `../nexa/src/`).
- Configured `NEXA_APP_PATH` (defaults to `../nexa`) in `e2e/config/env.ts` and `.env.example`, and resolved the Electron binary directly from Nexa's own `node_modules/electron`.
- Kept `nexa/` completely clean of E2E files.
- Verified `npm run typecheck` (`0` errors) and live execution against `../nexa` (`35/35` across full suite; `@ipc` re-verified from standalone `nexa-e2e` with `4 passed` in `14.2s`).

---

## 4. Mechanisms & Concepts Used (Deep Dive)

### A. Two-Context Evaluation: `electronApp.evaluate()` vs `page.evaluate()`
Electron has **two separate JavaScript runtimes**:
- **`electronApp.evaluate()`** runs inside the **Main Process (Node.js)** — has access to `BrowserWindow`, `Menu`, `dialog`, `screen`, `app`, `ipcMain`, and the host OS.
- **`page.evaluate()`** runs inside the **Renderer Process (Chromium)** — has access to `document`, `window`, `localStorage`, React DOM, and the read-only `window.nexaElectron` bridge.

```ts
// Main process: control the OS window
await electronApp.evaluate(({ BrowserWindow }) => {
  BrowserWindow.getAllWindows()[0].maximize();
});

// Renderer process: verify CSS & DOM reacted to the resize
const isOverflowing = await page.evaluate(
  () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
);
```

### B. One-Shot Main-Process Dialog Mocking (Zero Hang, Real IPC)
If a test clicks **Export** in Electron, `electron/main.cjs` calls `dialog.showSaveDialog()`, which opens a **native OS modal** that Playwright DOM selectors cannot click. Instead of bypassing the button with a fake renderer mock, we patch `dialog.showSaveDialog` in the main process for **one invocation** and immediately restore the original:

```ts
export async function mockNextSaveDialog(electronApp: ElectronApplication, targetPath: string | null) {
  await electronApp.evaluate(({ dialog }, filePath) => {
    const original = dialog.showSaveDialog.bind(dialog);
    dialog.showSaveDialog = (async () => {
      dialog.showSaveDialog = original; // restore immediately
      return filePath ? { canceled: false, filePath } : { canceled: true, filePath: undefined };
    }) as typeof dialog.showSaveDialog;
  }, targetPath);
}
```
This tests the **entire real chain**: `Button Click -> Renderer -> contextBridge (preload.cjs) -> ipcRenderer.invoke -> ipcMain.handle -> fs.writeFileSync`.

### C. Isolated Profiles & Restart Persistence
Passing `--user-data-dir=<tempDir>` gives every test its own Chromium `localStorage`, `sessionStorage`, `IndexedDB`, and cache directory.
- **Normal tests**: New temp dir per test → completely independent, never pollutes your personal Nexa data.
- **Persistence test (`13-electron-ipc-sync-persistence.spec.ts`)**: Reuses one `persistentDir` across two `launchNexaElectron()` sessions, proving the PIN hash, light theme, and newly created document survive a full OS process exit and relaunch.

### D. Deterministic Browser Dialog Handling (`window.confirm`)
Playwright automatically **dismisses** native `window.confirm()` dialogs unless you register a listener first. `BasePage.withBrowserDialog()` handles both **cancel** and **confirm** paths cleanly:

```ts
await this.withBrowserDialog(async () => {
  await blk.getByTitle('Delete block').click();
}, 'dismiss'); // verify cancel keeps the block!
```

### E. Live WebSocket Integration Testing
In `13-electron-ipc-sync-persistence.spec.ts`, we don't mock the Wi-Fi sync server — we start the **real** `WifiSyncServer` via the UI (`SyncModal`), connect a real `ws` client to `ws://127.0.0.1:4799`, assert that:
1. A wrong PIN receives `auth_error` (`Invalid pairing PIN`).
2. A valid PIN receives `auth_ok` with the live workspace snapshot.
3. The Electron UI updates live to display `1 connected`.

### F. Automated Uncaught Error Guard
Every test attaches `page.on('pageerror', ...)` inside `electron.fixture.ts`. Even if all UI assertions happen to pass, any uncaught exception or React render crash fails the test automatically in fixture teardown.

### G. Tag-Driven Selective Execution
Using Playwright's native `{ tag: [...] }` annotations lets the same test suite power different feedback loops:
- **PR quick check**: `npm run test:e2e:smoke`
- **Editor changes**: `npm run test:e2e:pages`
- **Layout/CSS changes**: `npm run test:e2e:responsive`
- **Preload/main changes**: `npm run test:e2e:ipc`
- **Nightly / full release**: `npm run test:e2e`

### H. Polling Assertions (`expect.poll`)
For async cross-process or disk side effects (like waiting for `ipcMain` to finish `fs.writeFileSync` or waiting for macOS WindowServer to finish `win.maximize()` / CSS transitions), we use `expect.poll(...)` instead of flaky hardcoded `waitForTimeout()`.

### I. OS-Aware Shortcuts
```ts
const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
await this.page.keyboard.press(`${modifier}+k`);
```
The same spec runs identically on **macOS** (`Cmd+K`, `Cmd+S`) and **Linux Docker** (`Ctrl+K`, `Ctrl+S`).

---

## 5. Real Problems We Hit & How We Solved Them

Building E2E against a real app always surfaces subtle mechanics. Here is every issue we caught and fixed:

| Problem | Root Cause | Solution |
| --- | --- | --- |
| Electron failed to launch inside sandbox | macOS Chromium needs Mach port / GUI access blocked by restricted sandbox | Ran Electron outside the sandbox locally; added `xvfb-run` + `--no-sandbox` for Linux Docker CI |
| Wrong PIN test failed when re-entering valid PIN | `WelcomeLockScreen.tsx` clears `pin` after a `420ms` `.nexa-shake` timer, wiping digits typed during the animation | Added `await lockPage.waitForShakeClear()` (waits for `.nexa-shake` count to become `0`) |
| `tsc --noEmit` type error on `env` | `process.env` has values typed as `string \| undefined`, while `electron.launch({ env })` expects `Record<string, string>` | Filtered out `undefined` entries and `ELECTRON_RUN_AS_NODE` into a typed `Record<string, string>` |
| Kanban `card.dragTo(column)` didn't move the card | HTML5 native drag-and-drop listeners (`onDragStart`/`onDragOver`/`onDrop`) expect a real `DataTransfer` object | Built a `DataTransfer` via `evaluateHandle` and dispatched `dragstart` → `dragover` → `drop` → `dragend` |
| Flowchart showed only 2 nodes after Reset | React Flow has `onlyRenderVisibleElements` enabled, so nodes outside the current viewport are unmounted until zoomed to fit | Clicked `.react-flow__controls-fitview` and polled node count |
| Sidebar Archive/Delete test timed out | `useCanvasStore` automatically redirects `activePageId` to `'home'` when archiving/deleting the active page (and Archive starts with sidebar closed) | Added `sidebar.ensureOpen()` and asserted the actual redirect lifecycle |
| Restoring a trashed archived page didn't show on Home | `restorePage()` preserves `archived: true`, so the page correctly returns to **Archive** rather than active Home | Verified it lands in Archive, unarchived it, and then continued the lifecycle check |
| `metrics.title` assertion failed | `index.html` sets the `<title>` to `"Nexa — Connected Knowledge Workspace"` rather than `"Nexa"` | Changed assertion from exact match to `toContain('Nexa')` |
| Sticky Notes search returned 3 instead of 2 | `"android"` appears in 3 of the 4 seed notes (`content` + `tags`) | Updated expectation to `3` and added a second unique filter check (`"Shortcut"` → `1`) |

---

## 6. Electron Playwright vs Web App Playwright Testing

Even though both use `@playwright/test`, testing a **desktop Electron app** is fundamentally different from testing a **web app** across almost every layer.

### Side-by-Side Comparison Table

| Dimension | Web App Playwright Testing | Electron App Playwright Testing (Nexa) |
| --- | --- | --- |
| **How the app starts** | Connects to a URL (`baseURL: 'https://...'`) via browser | Launches the desktop binary with `_electron.launch({ args: [appRoot] })` |
| **Browser engine** | Downloads Chromium, Firefox, WebKit via `playwright install` | Uses the **Chromium bundled inside Electron** (no separate browser download) |
| **Cross-browser matrix** | Desktop Chrome, Firefox, Safari, Mobile Safari, Pixel | Single engine (Electron's Chromium) — matrix is **OS-based** (macOS, Linux Docker, Windows) |
| **Process model** | Single browser page context | **Two processes**: Main process (Node.js) + Renderer process (Chromium) |
| **First handle** | `({ page })` fixture | `electronApp.firstWindow()` |
| **Code execution** | Only `page.evaluate()` in the browser | Both `page.evaluate()` (renderer) **and** `electronApp.evaluate()` (main/Node) |
| **State isolation** | New `BrowserContext` per test (`context.clearCookies()`) | Fresh OS directory via `--user-data-dir=<tmp>` per test |
| **Persistence testing** | Reload page / reuse `storageState` JSON file | Quit the entire Electron OS process and relaunch with the same `--user-data-dir` |
| **Native OS dialogs** | Browser file chooser (`setInputFiles`) / `page.on('dialog')` | OS Save/Open dialogs cannot be clicked by DOM — mock `dialog.showSaveDialog` in main process |
| **API / IPC layer** | HTTP/REST/GraphQL via `page.route()` or `request` fixture | Electron IPC (`ipcRenderer.invoke` ↔ `ipcMain.handle`) via `contextBridge` (`window.nexaElectron`) |
| **Window & viewport sizing** | `page.setViewportSize({ width, height })` | Real OS window calls: `win.setSize()`, `win.maximize()`, `win.setFullScreen()`, `minWidth`/`minHeight` |
| **OS-specific UI** | CSS responsive breakpoints | Native window chrome, macOS traffic lights (`titleBarStyle: 'hiddenInset'`), native `Menu` bar, fullscreen titlebar collapse |
| **Network / servers** | Remote staging/prod server or `webServer` config | Local `file://.../dist/index.html` + embedded servers (like `WifiSyncServer` WebSocket host) |
| **Parallelism** | Easily runs 4–8+ parallel browser contexts | Typically `workers: 1` (heavy OS processes, shared TCP ports, real window focus) |
| **Headless Linux CI** | Built-in `--headless` mode | Requires a **virtual X11 display (`xvfb-run`)**, `--no-sandbox`, and `--shm-size=2g` in Docker |
| **Auth reuse** | `storageState` (`auth.setup.ts` → `.auth/user.json`) | Either fixture-level unlock (`unlockedWindow`) or pre-seeded `userDataDir` |
| **Crash detection** | Console errors / failed HTTP 5xx requests | Renderer `pageerror` + `BrowserWindow.isDestroyed()` + main-process errors |
| **Video recording** | Built-in `video: 'retain-on-failure'` | Limited / off by default; rely on `screenshot: 'only-on-failure'` + `trace` |

### Code Comparison: Same Intent, Different Mechanism

#### Launching & Getting a Page
```ts
// Web App Playwright
test('loads home', async ({ page }) => {
  await page.goto('/');
});

// Electron Playwright
const app = await electron.launch({
  args: [appRoot, `--user-data-dir=${tempDir}`],
  env: cleanEnv,
});
const page = await app.firstWindow();
await page.waitForLoadState('domcontentloaded');
```

#### Testing Screen Sizes & Maximize
```ts
// Web App Playwright (resizes browser viewport only)
await page.setViewportSize({ width: 1280, height: 720 });

// Electron Playwright (drives real OS window, enforces minWidth/minHeight, triggers native events)
await electronApp.evaluate(({ BrowserWindow }) => {
  const win = BrowserWindow.getAllWindows()[0];
  win.maximize(); // or win.setSize(920, 620) / win.setFullScreen(true)
});
```

#### Testing File Export / Import
```ts
// Web App Playwright
const [download] = await Promise.all([
  page.waitForEvent('download'),
  page.getByRole('button', { name: 'Export' }).click(),
]);

// Electron Playwright (intercepts main-process dialog, verifies real fs.writeFileSync)
await mockNextSaveDialog(electronApp, exportPath);
await homePage.exportButton.click();
await expect.poll(() => fs.existsSync(exportPath)).toBe(true);
```

#### Mental Model Summary
> In **Web Playwright**, you test a **tab inside a browser** talking to a **remote HTTP server**.
> In **Electron Playwright**, you test an **installed desktop application** — both its **Node.js backend (main process)** and its **Chromium UI (renderer process)** — including OS windows, native menus, file system I/O, local WebSocket servers, and restart durability.

---

## 7. Quick Reference: Commands & Extension Guide

### Run Commands (from `nexa-e2e/`)
```bash
# Build target Nexa app first (if needed)
npm --prefix ../nexa run build

# Typecheck E2E suite (strict TS)
npm run typecheck

# Run all 35 tests
npm run test:e2e

# Override target app path
NEXA_APP_PATH=/path/to/nexa npm run test:e2e

# Run by tag
npm run test:e2e:smoke          # Fast critical-path verification
npm run test:e2e:pages          # All 7 page editors + Archive/Trash/Settings
npm run test:e2e:responsive     # Full maximize, fullscreen, standard & small screens
npm run test:e2e:ipc            # Main process, dialogs, Wi-Fi WS sync & persistence
npm run test:e2e:persistence    # Full quit & relaunch durability test
npm run test:e2e:regression     # Full regression suite

# Run inside Docker (Linux Xvfb — requires Docker Desktop)
npm run test:e2e:docker
E2E_SCRIPT=test:e2e:smoke npm run test:e2e:docker

# View interactive HTML report
npm run report
```

### How to Add a New Page Test
1. Create a Page Object in `e2e/pages/<NewPage>.ts` extending `BasePage`.
2. Register it as a lazy fixture in `e2e/fixtures/pages.fixture.ts`.
3. Add a spec file in `e2e/specs/15-<feature>.spec.ts` importing `{ expect, test } from '../fixtures/pages.fixture'`.
4. Tag it appropriately (`@smoke`, `@pages`, `@regression`, etc.).
5. Run `npm run typecheck` and `npx playwright test e2e/specs/15-<feature>.spec.ts`.
