import { SEED_PAGE_NAMES } from '../data/testData';
import { expect, test } from '../fixtures/pages.fixture';

test.describe('Infinite Dot Graph Page', { tag: ['@dotgraph', '@pages', '@regression'] }, () => {
  test(
    'opens seed Infinite Dot Graph, renders 5 connected dots, and jumps via Search',
    { tag: ['@smoke'] },
    async ({ unlockedWindow, homePage, canvasPage }) => {
      await homePage.openPageFromAllPages(SEED_PAGE_NAMES.dotGraph);
      await canvasPage.expectDotGraphLoaded();

      await expect(
        unlockedWindow.getByText('Double-click anywhere to drop a dot · Drag handles to connect'),
      ).toBeVisible();
      await expect(canvasPage.flowNodes).toHaveCount(5);

      await canvasPage.jumpToNodeViaSearch('QA Strategy');
      await expect(canvasPage.drawer.locator('h2')).toHaveText('QA Strategy');
      await expect(canvasPage.drawer).toContainText('Playwright E2E suites');
    },
  );

  test('creates a new Infinite Dot Graph, drops dots via toolbar & double-click, and edits dot drawer', async ({
    homePage,
    canvasPage,
  }) => {
    await homePage.createNewPage('Infinite Dot Graph');
    await canvasPage.expectDotGraphLoaded();
    await canvasPage.saveDraftIfVisible();

    // Blank Dot Graph starts with 1 "Central Idea" dot
    await expect(canvasPage.flowNodes).toHaveCount(1);

    // Add a dot via toolbar
    await canvasPage.addDotFromToolbar();
    await expect(canvasPage.flowNodes).toHaveCount(2);

    // Edit newly added dot in Node Detail Drawer
    await canvasPage.editDrawerFields({
      title: 'Electron IPC Hub',
      summary: 'Preload & Main',
      description: 'Connects renderer actions to native macOS APIs.',
    });
    await canvasPage.switchDrawerMode('view');
    await expect(canvasPage.drawer).toContainText('Electron IPC Hub');
    await canvasPage.closeDrawer();

    // Add a floating Text label node via toolbar
    await canvasPage.addTextNodeFromToolbar();
    await expect(canvasPage.flowNodes).toHaveCount(3);
    await canvasPage.closeDrawer();

    // Double-click the pane to drop another dot
    await canvasPage.doubleClickDotGraphPane(220, 220);
    await expect(canvasPage.flowNodes).toHaveCount(4);
  });
});
