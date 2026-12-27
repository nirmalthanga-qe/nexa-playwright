# Nexa Electron E2E Automation Framework

Production-grade end-to-end test automation suite for the **Nexa Electron** desktop application, built with **Playwright (`_electron`) + TypeScript + Page Object Model (POM)**.

> Looking for a full step-by-step walkthrough of how this framework was built, the mechanisms used, and how Electron Playwright testing differs from Web App Playwright testing? Read [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md).

## Architecture

```text
e2e/
├── config/
│   └── env.ts                          # Typed runtime configuration & env overrides
├── data/
│   └── testData.ts                     # Deterministic test data factories & seed constants
├── fixtures/
│   ├── electron.fixture.ts             # Isolated Electron app lifecycle, temp userDataDir, pageerror guard
│   └── pages.fixture.ts                # Composed POM fixtures injected into every test
├── helpers/
│   ├── assertions.ts                   # Reusable domain assertions
│   └── electronIpc.ts                  # Main-process BrowserWindow/Menu inspection & native dialog mocks
├── pages/                              # Page Object Model (one class per view/editor/modal)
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
│   ├── CanvasPage.ts                   # Flowchart + Infinite Dot Graph + NodeDetailDrawer + SearchModal
│   ├── ArchivePage.ts
│   ├── TrashPage.ts
│   └── SettingsPage.ts
└── specs/                              # Full coverage across all 12 views + Electron IPC + persistence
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

## Coverage Matrix

| Area | Spec File | Covered Capabilities |
| --- | --- | --- |
| Welcome & PIN Lock | `01-lock-screen.spec.ts` | Keypad & keyboard PIN creation, Backspace, Start over, mismatch handling, Lock/Unlock, shake animation reset |
| Home Dashboard | `02-home-dashboard.spec.ts` | All 7 seed pages, All Pages expand/collapse, kind & status filters, live search, theme toggle, pin, Select Mode bulk delete |
| Sidebar & Drafts | `03-sidebar-and-drafts.spec.ts` | `Cmd/Ctrl+S` Save Draft modal, sidebar page switching, inline rename, duplicate, archive, delete, sidebar New Page |
| Studio Editor | `04-studio-page.spec.ts` | Seed Studio page link jump, all modular blocks (Callout, Checklist, Code, Anchor Link, Sticky Note, Table, Mini Kanban, Page Link, Divider), reorder, duplicate, delete |
| Documents Editor | `05-documents-page.spec.ts` | Edit / Split / Read modes, live interactive checkboxes, toolbar formatting, Undo/Redo, text alignment, word stats |
| Sticky Notes | `06-sticky-notes-page.spec.ts` | Search & color filters, add/edit/pin/duplicate/delete notes, confirm dialog cancel vs accept |
| Web Tables | `07-web-tables-page.spec.ts` | Row search, asc/desc sorting, typed columns (`text`, `select`, `date`, `checkbox`, `number`, `url`), Enter-to-add-row, duplicate/delete rows & columns |
| Kanban Board | `08-kanban-page.spec.ts` | Column CRUD, Card Detail modal (priority, column move, due date, tags, checklist), HTML5 drag-and-drop across columns, delete |
| Flow Chart | `09-flowchart-page.spec.ts` | Seed nodes, `Cmd/Ctrl+K` Quick Search jump, all shape tools, Node Detail Drawer (View/Edit, Tables, Links, Duplicate, Delete), status select, Reset canvas |
| Infinite Dot Graph | `10-dot-graph-page.spec.ts` | Seed 5-dot graph, toolbar Add Dot & Text, double-click pane to drop dots, Node Detail Drawer, Quick Search jump |
| Archive & Trash | `11-archive-and-trash.spec.ts` | Full lifecycle: Archive -> Unarchive -> Archive -> Trash (30-day badge) -> Restore -> Delete Forever -> Empty Trash |
| Settings | `12-settings-page.spec.ts` | Appearance Dark/Light, Sync launch, Archive/Trash shortcuts, full PIN validation matrix, PIN change + Lock Now + verify new PIN |
| Electron IPC & Persistence | `13-electron-ipc-sync-persistence.spec.ts` | Main process BrowserWindow & Menu verification, `window.nexaElectron` bridge audit, native dialog-mocked JSON Export/Import roundtrip, live LAN Wi-Fi Sync WebSocket auth & client counter, full process restart persistence |
| Window Sizes & Maximize | `14-window-sizes-and-maximize.spec.ts` | Standard desktop (`1360x860`, `1280x720`), full maximize & unmaximize across all editors, enforced min-size clamping (`920x620`) & compact screen (`1024x768`), native macOS fullscreen IPC & titlebar collapse |

## Commands

```bash
# Typecheck E2E framework (strict TypeScript)
npm run test:e2e:typecheck

# Build renderer and run full suite
npm run test:e2e:build

# Run full suite (uses existing dist/)
npm run test:e2e

# Targeted suites by tag
npm run test:e2e:smoke
npm run test:e2e:pages
npm run test:e2e:responsive
npm run test:e2e:ipc
npm run test:e2e:persistence
npm run test:e2e:regression

# Run inside Docker (Linux Xvfb headless container)
npm run test:e2e:docker
E2E_SCRIPT=test:e2e:smoke npm run test:e2e:docker

# Open Playwright HTML report
npm run test:e2e:report
```

## CI/CD (GitHub Actions + Docker)

- **GitHub Actions**: `.github/workflows/e2e.yml` runs a 3-job pipeline on every push/PR to `main`/`master` (plus manual `workflow_dispatch`):
  1. `quality-gate` — production Vite build + strict E2E TypeScript typecheck.
  2. `electron-e2e-macos` — runs Electron natively on `macos-latest` and uploads HTML, JUnit, JSON, and trace artifacts.
  3. `electron-e2e-docker` — builds `Dockerfile.e2e` on `ubuntu-latest` with Buildx GHA caching and runs Electron headlessly inside Docker under `xvfb-run` (`--shm-size=2g`).
- **Local Docker**: `Dockerfile.e2e` + `docker-compose.e2e.yml` + `.dockerignore` let any engineer or CI runner execute the entire Electron E2E suite in a reproducible Linux Xvfb container.

## Key Design Decisions

1. **Zero Profile Pollution**: Every test launches Electron with a fresh temporary `--user-data-dir`, deleted in `finally`. Your real Nexa workspace on macOS is never touched.
2. **Real Native IPC Without OS Dialog Hangs**: `mockNextSaveDialog()` and `mockNextOpenDialog()` intercept `dialog.showSaveDialog` / `dialog.showOpenDialog` inside Electron's main process via `electronApp.evaluate()`, exercising the full real `Renderer -> Preload -> ipcMain -> fs` code path.
3. **Uncaught Error Guard**: The base fixture listens to `pageerror` on every window and automatically fails the test if any unexpected renderer exception occurs.
4. **Multi-Format Reporting**: Generates console `list`, interactive `playwright-report/`, CI-ready `test-results/junit.xml`, and machine-readable `test-results/results.json`.
