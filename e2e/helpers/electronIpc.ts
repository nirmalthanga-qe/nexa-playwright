import type { ElectronApplication, Page } from '@playwright/test';

export interface ElectronWindowMetrics {
  title: string;
  isVisible: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  isFullScreen: boolean;
  isDestroyed: boolean;
  bounds: { width: number; height: number; x: number; y: number };
  minimumSize: number[];
  workAreaSize: { width: number; height: number };
}

export interface PreloadBridgeSnapshot {
  isElectron: boolean;
  platform: string | undefined;
  methods: Record<string, boolean>;
}

/**
 * Inspects the Electron BrowserWindow directly in the main process.
 */
export async function getMainWindowMetrics(
  electronApp: ElectronApplication,
): Promise<ElectronWindowMetrics> {
  return electronApp.evaluate(({ BrowserWindow, screen }) => {
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) {
      throw new Error('No BrowserWindow found in Electron main process');
    }
    const bounds = win.getBounds();
    const display = screen.getDisplayMatching(bounds);
    return {
      title: win.getTitle(),
      isVisible: win.isVisible(),
      isMinimized: win.isMinimized(),
      isMaximized: win.isMaximized(),
      isFullScreen: win.isFullScreen(),
      isDestroyed: win.isDestroyed(),
      bounds,
      minimumSize: win.getMinimumSize(),
      workAreaSize: display.workAreaSize,
    };
  });
}

/**
 * Resizes the Electron main BrowserWindow to specific width & height.
 */
export async function setMainWindowSize(
  electronApp: ElectronApplication,
  width: number,
  height: number,
): Promise<{ width: number; height: number }> {
  return electronApp.evaluate(
    ({ BrowserWindow }, size) => {
      const win = BrowserWindow.getAllWindows()[0];
      if (!win) throw new Error('No BrowserWindow found');
      if (win.isMaximized()) win.unmaximize();
      win.setSize(size.width, size.height, false);
      const b = win.getBounds();
      return { width: b.width, height: b.height };
    },
    { width, height },
  );
}

/**
 * Maximizes or restores (unmaximizes) the Electron main BrowserWindow.
 */
export async function setMainWindowMaximized(
  electronApp: ElectronApplication,
  maximized: boolean,
): Promise<void> {
  await electronApp.evaluate(({ BrowserWindow }, shouldMaximize) => {
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) throw new Error('No BrowserWindow found');
    if (shouldMaximize) {
      win.maximize();
    } else if (win.isMaximized()) {
      win.unmaximize();
    }
  }, maximized);
}

/**
 * Enters or exits native fullscreen on the Electron main BrowserWindow.
 */
export async function setMainWindowFullScreen(
  electronApp: ElectronApplication,
  fullScreen: boolean,
): Promise<void> {
  await electronApp.evaluate(({ BrowserWindow }, shouldFullScreen) => {
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) throw new Error('No BrowserWindow found');
    win.setFullScreen(shouldFullScreen);
  }, fullScreen);
}

/**
 * Returns top-level native application menu labels configured by setupApplicationMenu().
 */
export async function getApplicationMenuLabels(
  electronApp: ElectronApplication,
): Promise<string[]> {
  return electronApp.evaluate(({ Menu }) => {
    const menu = Menu.getApplicationMenu();
    if (!menu) return [];
    return menu.items.map((item: { label: string }) => item.label);
  });
}

/**
 * Mocks Electron's native save dialog in the main process so `nexa:save-json` writes
 * directly to `targetPath` without opening an OS modal dialog.
 */
export async function mockNextSaveDialog(
  electronApp: ElectronApplication,
  targetPath: string | null,
): Promise<void> {
  await electronApp.evaluate(({ dialog }, filePath) => {
    const original = dialog.showSaveDialog.bind(dialog);
    dialog.showSaveDialog = (async () => {
      dialog.showSaveDialog = original;
      if (!filePath) {
        return { canceled: true, filePath: undefined };
      }
      return { canceled: false, filePath };
    }) as typeof dialog.showSaveDialog;
  }, targetPath);
}

/**
 * Mocks Electron's native open dialog in the main process so `nexa:open-json` reads
 * directly from `sourcePath` without opening an OS file picker.
 */
export async function mockNextOpenDialog(
  electronApp: ElectronApplication,
  sourcePath: string | null,
): Promise<void> {
  await electronApp.evaluate(({ dialog }, filePath) => {
    const original = dialog.showOpenDialog.bind(dialog);
    dialog.showOpenDialog = (async () => {
      dialog.showOpenDialog = original;
      if (!filePath) {
        return { canceled: true, filePaths: [] };
      }
      return { canceled: false, filePaths: [filePath] };
    }) as typeof dialog.showOpenDialog;
  }, sourcePath);
}

/**
 * Verifies every expected method exposed via `electron/preload.cjs` contextBridge.
 */
export async function inspectPreloadBridge(page: Page): Promise<PreloadBridgeSnapshot> {
  return page.evaluate(() => {
    const b = window.nexaElectron;
    return {
      isElectron: Boolean(b?.isElectron),
      platform: b?.platform,
      methods: {
        startWifiHost: typeof b?.startWifiHost === 'function',
        stopWifiHost: typeof b?.stopWifiHost === 'function',
        getWifiHostInfo: typeof b?.getWifiHostInfo === 'function',
        broadcastWifiSnapshot: typeof b?.broadcastWifiSnapshot === 'function',
        onWifiSnapshot: typeof b?.onWifiSnapshot === 'function',
        onWifiHostStatus: typeof b?.onWifiHostStatus === 'function',
        saveJsonFile: typeof b?.saveJsonFile === 'function',
        saveDataUrlFile: typeof b?.saveDataUrlFile === 'function',
        openJsonFile: typeof b?.openJsonFile === 'function',
        isFullscreen: typeof b?.isFullscreen === 'function',
        onFullscreenChange: typeof b?.onFullscreenChange === 'function',
        canUseTouchId: typeof b?.canUseTouchId === 'function',
        promptTouchId: typeof b?.promptTouchId === 'function',
      },
    };
  });
}
