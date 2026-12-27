import type { Page } from '@playwright/test';
import { SEED_PAGE_NAMES } from '../data/testData';
import { expect, test } from '../fixtures/pages.fixture';
import {
  getMainWindowMetrics,
  setMainWindowFullScreen,
  setMainWindowMaximized,
  setMainWindowSize,
} from '../helpers/electronIpc';

async function expectNoRootHorizontalOverflow(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    scrollWidth,
    `Expected no horizontal root overflow (scrollWidth=${scrollWidth}, clientWidth=${clientWidth})`,
  ).toBeLessThanOrEqual(clientWidth + 1);
}

test.describe(
  'Window Sizing: Full Maximize, Fullscreen, Standard & Small Screen Sizes',
  { tag: ['@responsive', '@window', '@regression'] },
  () => {
    test(
      'launches at standard desktop screen size (1360x860) and renders multi-column layouts cleanly',
      { tag: ['@smoke'] },
      async ({ electronApp, unlockedWindow, homePage, documentPage, canvasPage }) => {
        const metrics = await getMainWindowMetrics(electronApp);
        const expectedWidth = Math.min(1360, metrics.workAreaSize.width);
        const expectedHeight = Math.min(860, metrics.workAreaSize.height);

        expect(metrics.bounds.width).toBeGreaterThanOrEqual(Math.min(920, expectedWidth));
        expect(metrics.bounds.height).toBeGreaterThanOrEqual(Math.min(620, expectedHeight));
        expect(metrics.minimumSize).toEqual([920, 620]);

        await homePage.expectVisible();
        await expectNoRootHorizontalOverflow(unlockedWindow);

        // macOS Electron reserves a 44px drag strip for traffic lights outside fullscreen
        if (process.platform === 'darwin') {
          await expect(unlockedWindow.locator('html')).toHaveClass(/is-electron-mac/);
          const titlebarBox = await unlockedWindow.locator('.nexa-mac-titlebar').boundingBox();
          expect(titlebarBox?.height).toBeCloseTo(44, 0);
        }

        // Standard laptop size (1280x720): Documents Split mode renders editor & preview side by side
        await setMainWindowSize(electronApp, 1280, 720);
        await expect
          .poll(async () => (await getMainWindowMetrics(electronApp)).bounds.width)
          .toBeLessThanOrEqual(1280);

        await homePage.openPageFromAllPages(SEED_PAGE_NAMES.document);
        await documentPage.expectLoaded();
        await expectNoRootHorizontalOverflow(unlockedWindow);

        const editorBox = await documentPage.editorTextarea.boundingBox();
        const previewBox = await documentPage.previewContainer.boundingBox();
        expect(editorBox).not.toBeNull();
        expect(previewBox).not.toBeNull();
        // Side-by-side split view: preview starts to the right of the editor textarea
        expect(previewBox!.x).toBeGreaterThan(editorBox!.x);

        // Flowchart at standard screen size renders toolbar, minimap, sidebar, and right drawer
        await documentPage.goHome();
        await homePage.openPageFromAllPages(SEED_PAGE_NAMES.flowchart);
        await canvasPage.expectFlowchartLoaded();
        await expect(unlockedWindow.locator('.react-flow__minimap')).toBeVisible();
        await canvasPage.jumpToNodeViaSearch('Jira');
        await expect(canvasPage.drawer).toBeVisible();
        const drawerBox = await canvasPage.drawer.boundingBox();
        expect(drawerBox).not.toBeNull();
        expect(drawerBox!.x + drawerBox!.width).toBeLessThanOrEqual(1285);
      },
    );

    test(
      'full maximizes and unmaximizes cleanly while keeping all core pages responsive and interactive',
      { tag: ['@smoke'] },
      async ({
        electronApp,
        unlockedWindow,
        homePage,
        studioPage,
        documentPage,
        kanbanPage,
        canvasPage,
        settingsPage,
      }) => {
        // Start from a known smaller-than-max standard size so maximize visibly expands the window
        await setMainWindowSize(electronApp, 1024, 700);
        const before = await getMainWindowMetrics(electronApp);

        try {
          await setMainWindowMaximized(electronApp, true);

          await expect
            .poll(async () => (await getMainWindowMetrics(electronApp)).isMaximized, {
              timeout: 8_000,
            })
            .toBe(true);

          const maximized = await getMainWindowMetrics(electronApp);
          expect(maximized.bounds.width).toBeGreaterThanOrEqual(before.bounds.width);
          expect(maximized.bounds.height).toBeGreaterThanOrEqual(before.bounds.height);
          // Fills display workArea within OS frame tolerance
          expect(maximized.bounds.width).toBeGreaterThanOrEqual(
            maximized.workAreaSize.width - 40,
          );
          expect(maximized.bounds.height).toBeGreaterThanOrEqual(
            maximized.workAreaSize.height - 60,
          );

          // Verify Home while fully maximized
          await homePage.expectVisible();
          await homePage.expandAllPages();
          await expectNoRootHorizontalOverflow(unlockedWindow);

          // Verify Studio while fully maximized
          await homePage.openPageFromAllPages(SEED_PAGE_NAMES.studio);
          await studioPage.expectLoaded();
          await expectNoRootHorizontalOverflow(unlockedWindow);
          await studioPage.goHome();

          // Verify Documents Split view expands horizontally when maximized
          await homePage.openPageFromAllPages(SEED_PAGE_NAMES.document);
          await documentPage.expectLoaded();
          await expectNoRootHorizontalOverflow(unlockedWindow);
          await documentPage.goHome();

          // Verify Kanban board while maximized
          await homePage.openPageFromAllPages(SEED_PAGE_NAMES.kanban);
          await kanbanPage.expectLoaded();
          await expect(kanbanPage.columns).toHaveCount(3);
          await expectNoRootHorizontalOverflow(unlockedWindow);
          await kanbanPage.goHome();

          // Verify Flowchart + NodeDetailDrawer fit inside maximized viewport
          await homePage.openPageFromAllPages(SEED_PAGE_NAMES.flowchart);
          await canvasPage.expectFlowchartLoaded();
          await canvasPage.jumpToNodeViaSearch('Jira');
          const drawerBox = await canvasPage.drawer.boundingBox();
          expect(drawerBox).not.toBeNull();
          expect(drawerBox!.x + drawerBox!.width).toBeLessThanOrEqual(
            maximized.bounds.width + 2,
          );
          await canvasPage.closeDrawer();
          await canvasPage.goHomeFromCanvas();

          // Verify Settings while maximized
          await homePage.openSettings();
          await settingsPage.expectVisible();
          await expectNoRootHorizontalOverflow(unlockedWindow);

          // Unmaximize and verify window restores cleanly
          await setMainWindowMaximized(electronApp, false);
          await expect
            .poll(async () => (await getMainWindowMetrics(electronApp)).isMaximized, {
              timeout: 8_000,
            })
            .toBe(false);
        } finally {
          await setMainWindowMaximized(electronApp, false).catch(() => undefined);
        }
      },
    );

    test(
      'enforces minimum window bounds (920x620) and keeps all pages usable at small standard screen sizes',
      { tag: ['@smoke'] },
      async ({
        electronApp,
        unlockedWindow,
        homePage,
        studioPage,
        documentPage,
        stickyNotesPage,
        webTablePage,
        kanbanPage,
        canvasPage,
        settingsPage,
      }) => {
        // Attempting to shrink below 920x620 must be clamped by Electron minWidth/minHeight
        const clamped = await setMainWindowSize(electronApp, 600, 480);
        expect(clamped.width).toBeGreaterThanOrEqual(920);
        expect(clamped.height).toBeGreaterThanOrEqual(620);

        // Set explicit minimum small desktop window (920x620)
        const small = await setMainWindowSize(electronApp, 920, 620);
        expect(small.width).toBe(920);
        expect(small.height).toBe(620);

        // 1. Home at 920x620
        await homePage.expectVisible();
        await homePage.expandAllPages();
        await expectNoRootHorizontalOverflow(unlockedWindow);
        const searchBox = await homePage.searchInput.boundingBox();
        expect(searchBox).not.toBeNull();
        expect(searchBox!.x + searchBox!.width).toBeLessThanOrEqual(920);

        // 2. Studio at 920x620
        await homePage.openPageFromAllPages(SEED_PAGE_NAMES.studio);
        await studioPage.expectLoaded();
        await expectNoRootHorizontalOverflow(unlockedWindow);
        await studioPage.goHome();

        // 3. Documents at 920x620
        await homePage.openPageFromAllPages(SEED_PAGE_NAMES.document);
        await documentPage.expectLoaded();
        await expect(documentPage.editorTextarea).toBeVisible();
        await expectNoRootHorizontalOverflow(unlockedWindow);
        await documentPage.goHome();

        // 4. Sticky Notes at 920x620
        await homePage.openPageFromAllPages(SEED_PAGE_NAMES.stickyNotes);
        await stickyNotesPage.expectLoaded();
        await expect(stickyNotesPage.noteCards).toHaveCount(4);
        await expectNoRootHorizontalOverflow(unlockedWindow);
        await stickyNotesPage.goHome();

        // 5. Web Tables at 920x620
        await homePage.openPageFromAllPages(SEED_PAGE_NAMES.webTable);
        await webTablePage.expectLoaded();
        await expect(webTablePage.addRowButton).toBeVisible();
        await expectNoRootHorizontalOverflow(unlockedWindow);
        await webTablePage.goHome();

        // 6. Kanban at 920x620 (columns scroll internally without overflowing root)
        await homePage.openPageFromAllPages(SEED_PAGE_NAMES.kanban);
        await kanbanPage.expectLoaded();
        await expect(kanbanPage.addColumnButton).toBeVisible();
        await expectNoRootHorizontalOverflow(unlockedWindow);
        await kanbanPage.goHome();

        // 7. Flowchart at 920x620 (toolbar fits within 96% width; drawer opens & closes cleanly)
        await homePage.openPageFromAllPages(SEED_PAGE_NAMES.flowchart);
        await canvasPage.expectFlowchartLoaded();
        const toolbarBox = await canvasPage.toolbar.boundingBox();
        expect(toolbarBox).not.toBeNull();
        expect(toolbarBox!.width).toBeLessThanOrEqual(920);
        await canvasPage.jumpToNodeViaSearch('Jira');
        await expect(canvasPage.drawer).toBeVisible();
        await canvasPage.closeDrawer();
        await canvasPage.goHomeFromCanvas();

        // 8. Settings at 920x620
        await homePage.openSettings();
        await settingsPage.expectVisible();
        await expect(settingsPage.updatePinButton).toBeVisible();
        await expect(settingsPage.lockNowButton).toBeVisible();
        await expectNoRootHorizontalOverflow(unlockedWindow);

        // 9. Compact standard 4:3 / small laptop size (1024x768)
        await settingsPage.goHome();
        const compact = await setMainWindowSize(electronApp, 1024, 768);
        expect(compact.width).toBe(1024);
        expect(compact.height).toBe(768);
        await homePage.expectVisible();
        await expectNoRootHorizontalOverflow(unlockedWindow);
      },
    );

    test('toggles Electron fullscreen IPC and collapses macOS titlebar strip cleanly', async ({
      electronApp,
      unlockedWindow,
      homePage,
    }) => {
      test.skip(
        process.platform !== 'darwin',
        'Native macOS titlebar collapse in fullscreen is macOS-specific',
      );

      await homePage.expectVisible();

      const initialFs = await unlockedWindow.evaluate(() =>
        window.nexaElectron?.isFullscreen?.(),
      );
      expect(initialFs).toBe(false);

      try {
        await setMainWindowFullScreen(electronApp, true);

        await expect
          .poll(async () => (await getMainWindowMetrics(electronApp)).isFullScreen, {
            timeout: 10_000,
          })
          .toBe(true);

        await expect(unlockedWindow.locator('html')).toHaveClass(/is-fullscreen/);

        // Wait for 160ms CSS transition to collapse titlebar to 0px
        await expect
          .poll(
            async () => {
              const box = await unlockedWindow.locator('.nexa-mac-titlebar').boundingBox();
              return box ? Math.round(box.height) : 0;
            },
            { timeout: 5_000 },
          )
          .toBe(0);

        await expectNoRootHorizontalOverflow(unlockedWindow);
      } finally {
        await setMainWindowFullScreen(electronApp, false);
        await expect
          .poll(async () => (await getMainWindowMetrics(electronApp)).isFullScreen, {
            timeout: 10_000,
          })
          .toBe(false);
      }

      // After leaving fullscreen, macOS titlebar strip restores to 44px
      await expect(unlockedWindow.locator('html')).not.toHaveClass(/is-fullscreen/);
      await expect
        .poll(
          async () => {
            const box = await unlockedWindow.locator('.nexa-mac-titlebar').boundingBox();
            return box ? Math.round(box.height) : 0;
          },
          { timeout: 5_000 },
        )
        .toBe(44);
    });
  },
);
