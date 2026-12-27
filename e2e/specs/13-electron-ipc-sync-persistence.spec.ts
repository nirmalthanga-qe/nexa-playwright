import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { E2E_CONFIG } from '../config/env';
import { buildImportableSnapshot, uniqueName } from '../data/testData';
import { launchNexaElectron } from '../fixtures/electron.fixture';
import { expect, test } from '../fixtures/pages.fixture';
import {
  getApplicationMenuLabels,
  getMainWindowMetrics,
  inspectPreloadBridge,
  mockNextOpenDialog,
  mockNextSaveDialog,
} from '../helpers/electronIpc';
import { DocumentPage } from '../pages/DocumentPage';
import { HomePage } from '../pages/HomePage';
import { LockScreenPage } from '../pages/LockScreenPage';

function connectWifiClient(
  url: string,
  pin: string,
): Promise<{ type: string; message?: string; snapshot?: unknown; close: () => void }> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const timeout = setTimeout(() => {
      ws.close();
      reject(new Error(`Timed out waiting for Wi-Fi sync auth response from ${url}`));
    }, 8_000);

    ws.once('open', () => {
      ws.send(JSON.stringify({ type: 'auth', pin }));
    });

    ws.once('message', (raw) => {
      clearTimeout(timeout);
      const parsed = JSON.parse(String(raw)) as {
        type: string;
        message?: string;
        snapshot?: unknown;
      };
      resolve({
        ...parsed,
        close: () => ws.close(),
      });
    });

    ws.once('error', (err) => {
      clearTimeout(timeout);
      reject(err);
    });
  });
}

test.describe('Electron Main Process, IPC, Wi-Fi Sync & Restart Persistence', { tag: ['@ipc', '@regression'] }, () => {
  test(
    'verifies BrowserWindow properties, native application menu, and full preload IPC bridge',
    { tag: ['@smoke'] },
    async ({ electronApp, unlockedWindow }) => {
      const metrics = await getMainWindowMetrics(electronApp);
      expect(metrics.title).toContain('Nexa');
      expect(metrics.isVisible).toBe(true);
      expect(metrics.isDestroyed).toBe(false);
      expect(metrics.bounds.width).toBeGreaterThanOrEqual(920);
      expect(metrics.bounds.height).toBeGreaterThanOrEqual(620);
      expect(metrics.minimumSize).toEqual([920, 620]);

      const menuLabels = await getApplicationMenuLabels(electronApp);
      expect(menuLabels).toEqual(expect.arrayContaining(['Edit', 'View', 'Window']));

      const bridge = await inspectPreloadBridge(unlockedWindow);
      expect(bridge.isElectron).toBe(true);
      expect(bridge.platform).toBe(process.platform);
      for (const [methodName, present] of Object.entries(bridge.methods)) {
        expect(present, `Expected window.nexaElectron.${methodName} to be exposed`).toBe(true);
      }
    },
  );

  test(
    'exports real workspace JSON and imports a snapshot through mocked Electron native dialogs',
    { tag: ['@smoke'] },
    async ({ electronApp, homePage, tempArtifactsDir }) => {
      const exportPath = path.join(tempArtifactsDir, 'nexa-exported.json');
      await mockNextSaveDialog(electronApp, exportPath);

      await homePage.exportButton.click();

      // Wait for main process fs.writeFileSync to finish
      await expect
        .poll(() => fs.existsSync(exportPath), { timeout: 8_000 })
        .toBe(true);

      const exportedRaw = fs.readFileSync(exportPath, 'utf-8');
      const exportedJson = JSON.parse(exportedRaw) as { pages?: unknown[]; updatedAt?: number };
      expect(Array.isArray(exportedJson.pages)).toBe(true);
      expect(exportedJson.pages!.length).toBeGreaterThanOrEqual(7);
      expect(typeof exportedJson.updatedAt).toBe('number');

      // Now import a deterministic custom snapshot via nexa:open-json IPC
      const importedTitle = uniqueName('Imported Snapshot Page');
      const importPath = path.join(tempArtifactsDir, 'nexa-import.json');
      fs.writeFileSync(
        importPath,
        JSON.stringify(buildImportableSnapshot(importedTitle), null, 2),
        'utf-8',
      );

      await mockNextOpenDialog(electronApp, importPath);
      await homePage.importButton.click();

      await homePage.expandAllPages();
      await expect(homePage.pageCard(importedTitle)).toBeVisible();
    },
  );

  test('starts Local Wi-Fi Sync WebSocket host via Electron IPC and authenticates live WS clients', async ({
    unlockedWindow,
    homePage,
    syncModal,
  }) => {
    await homePage.openSyncModal();
    await syncModal.expectVisible();

    const wsUrl = await syncModal.startWifiHost(E2E_CONFIG.wifiTestPort, E2E_CONFIG.wifiTestPin);
    expect(wsUrl).toContain(`:${E2E_CONFIG.wifiTestPort}`);

    // Connect using loopback directly to the running Electron Wi-Fi WebSocket server
    const loopbackUrl = `ws://127.0.0.1:${E2E_CONFIG.wifiTestPort}`;

    // 1. Invalid PIN must be rejected with auth_error
    const badClient = await connectWifiClient(loopbackUrl, '0000');
    expect(badClient.type).toBe('auth_error');
    expect(badClient.message).toContain('Invalid pairing PIN');
    badClient.close();

    // 2. Valid PIN must succeed with auth_ok and increment connected client count in UI
    const goodClient = await connectWifiClient(loopbackUrl, E2E_CONFIG.wifiTestPin);
    try {
      expect(goodClient.type).toBe('auth_ok');
      expect(goodClient.snapshot).toBeTruthy();
      await expect(unlockedWindow.getByText(/1 connected/)).toBeVisible();
    } finally {
      goodClient.close();
    }

    // Stop Wi-Fi host cleanly by switching back to Offline mode
    await syncModal.switchToOffline();
    await syncModal.close();
  });

  test(
    'persists PIN hash, theme preference, and newly created pages across a full Electron app restart',
    { tag: ['@persistence'] },
    async () => {
      const persistentDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexa-e2e-persist-'));
      const createdTitle = uniqueName('Persisted Across Restart');

      try {
        // Session 1: Create PIN, switch to Light theme, create & save a new Document, then close Electron
        const session1 = await launchNexaElectron(persistentDir);
        try {
          const lock1 = new LockScreenPage(session1.page);
          await lock1.setupPinAndUnlock(E2E_CONFIG.defaultPin);

          const home1 = new HomePage(session1.page);
          await home1.toggleTheme();
          await expect(session1.page.locator('html')).toHaveAttribute('data-theme', 'light');

          await home1.createNewPage('Documents');
          const doc1 = new DocumentPage(session1.page);
          await doc1.renameCurrentPage(createdTitle);
          await doc1.setMarkdown('# Restart Proof\n\nSaved to disk before restart.');
          await doc1.saveDraftIfVisible();
          await doc1.goHome();
          await home1.expandAllPages();
          await expect(home1.pageCard(createdTitle)).toBeVisible();
        } finally {
          await session1.close();
        }

        // Session 2: Relaunch Electron with the SAME userDataDir
        const session2 = await launchNexaElectron(persistentDir);
        try {
          // Must land on Unlock ("Welcome back"), NOT first-time setup ("Welcome to Nexa")
          const lock2 = new LockScreenPage(session2.page);
          await lock2.expectUnlockScreen();
          await expect(session2.page.locator('html')).toHaveAttribute('data-theme', 'light');

          await lock2.unlockWithPin(E2E_CONFIG.defaultPin);

          const home2 = new HomePage(session2.page);
          await home2.expectVisible();
          await home2.expandAllPages();
          await expect(home2.pageCard(createdTitle)).toBeVisible();

          // Open the persisted document and confirm its markdown content survived
          await home2.openPageFromAllPages(createdTitle);
          const doc2 = new DocumentPage(session2.page);
          await expect(doc2.editorTextarea).toHaveValue(/Saved to disk before restart\./);
          expect(session2.pageErrors).toEqual([]);
        } finally {
          await session2.close();
        }
      } finally {
        fs.rmSync(persistentDir, { recursive: true, force: true });
      }
    },
  );
});
