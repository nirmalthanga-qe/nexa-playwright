# nexa-e2e

Standalone **Playwright Electron E2E automation framework** for the **Nexa** desktop app (`../nexa`).

> For the complete step-by-step walkthrough, mechanisms used, and Electron vs Web Playwright comparison, see [e2e/IMPLEMENTATION_GUIDE.md](./e2e/IMPLEMENTATION_GUIDE.md).

## Setup

```bash
npm install
```

By default, tests launch the sibling app at `../nexa` (using its own bundled `node_modules/electron` binary and `dist/index.html`). Make sure the app is built:

```bash
npm --prefix ../nexa run build
```

You can override the target app path via `.env` or environment variable:

```bash
NEXA_APP_PATH=/path/to/nexa npm run test:e2e
```

## Commands

```bash
npm run typecheck              # Strict TypeScript check
npm run test:e2e               # Full 35-test suite (14 spec files)
npm run test:e2e:smoke         # Fast @smoke suite
npm run test:e2e:pages         # All 7 page editors + Archive/Trash/Settings
npm run test:e2e:responsive    # Full maximize, fullscreen, standard & small screens
npm run test:e2e:ipc           # Main process, dialogs, Wi-Fi WS sync & persistence
npm run test:e2e:persistence   # Full quit & relaunch durability test
npm run test:e2e:docker        # Run inside Linux Xvfb Docker container
npm run report                 # Open interactive Playwright HTML report
```
