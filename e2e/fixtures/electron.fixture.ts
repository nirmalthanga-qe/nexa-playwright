import { test as base, _electron as electron } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { E2E_CONFIG } from '../config/env';
import { expectCleanConsoleErrors } from '../helpers/assertions';

export interface LaunchedElectronSession {
  app: ElectronApplication;
  page: Page;
  pageErrors: string[];
  close: () => Promise<void>;
}

/**
 * Resolves the Electron binary from the target Nexa app so E2E tests always
 * execute against the exact Electron version Nexa ships with.
 */
function resolveElectronExecutable(): string | undefined {
  if (E2E_CONFIG.electronBin) {
    return E2E_CONFIG.electronBin;
  }
  const appPackageJson = path.join(E2E_CONFIG.appRoot, 'package.json');
  if (!fs.existsSync(appPackageJson)) {
    return undefined;
  }
  const appRequire = createRequire(appPackageJson);
  const electronPath: unknown = appRequire('electron');
  return typeof electronPath === 'string' ? electronPath : undefined;
}

/**
 * Launches Nexa Electron with an explicit userData directory so tests can either
 * stay completely isolated OR intentionally relaunch against the same profile to
 * verify persistent local storage across restarts.
 */
export async function launchNexaElectron(
  userDataDir: string,
): Promise<LaunchedElectronSession> {
  if (!fs.existsSync(E2E_CONFIG.distIndexPath)) {
    throw new Error(
      `Nexa renderer bundle not found at ${E2E_CONFIG.distIndexPath}. Run "npm run build" in ${E2E_CONFIG.appRoot} or set NEXA_APP_PATH.`,
    );
  }

  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (key !== 'ELECTRON_RUN_AS_NODE' && value !== undefined) {
      env[key] = value;
    }
  }

  const launchArgs = [E2E_CONFIG.appRoot, `--user-data-dir=${userDataDir}`];
  if (process.platform === 'linux' || process.env.NEXA_E2E_NO_SANDBOX === '1') {
    launchArgs.push(
      '--no-sandbox',
      '--disable-gpu',
      '--disable-gpu-sandbox',
      '--disable-dev-shm-usage',
      '--ozone-platform=x11',
    );
  }

  const executablePath = resolveElectronExecutable();
  const app = await electron.launch({
    executablePath,
    args: launchArgs,
    env,
    timeout: 30_000,
  });

  const page = await app.firstWindow();
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => {
    pageErrors.push(err.stack ?? err.message);
  });

  await page.waitForLoadState('domcontentloaded');

  return {
    app,
    page,
    pageErrors,
    close: async () => {
      await app.close();
    },
  };
}

export interface ElectronWorkerFixtures {
  userDataDir: string;
  electronApp: ElectronApplication;
  window: Page;
  pageErrors: string[];
  tempArtifactsDir: string;
}

export const electronTest = base.extend<ElectronWorkerFixtures>({
  userDataDir: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexa-e2e-profile-'));
    try {
      await use(dir);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  },

  tempArtifactsDir: async ({}, use) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexa-e2e-files-'));
    try {
      await use(dir);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  },

  pageErrors: async ({}, use) => {
    const errors: string[] = [];
    await use(errors);
    if (E2E_CONFIG.failOnPageError) {
      await expectCleanConsoleErrors(errors);
    }
  },

  electronApp: async ({ userDataDir }, use) => {
    const session = await launchNexaElectron(userDataDir);
    try {
      await use(session.app);
    } finally {
      await session.close();
    }
  },

  window: async ({ electronApp, pageErrors }, use) => {
    const page = await electronApp.firstWindow();
    page.on('pageerror', (err) => {
      pageErrors.push(err.stack ?? err.message);
    });
    await page.waitForLoadState('domcontentloaded');
    await use(page);
  },
});
