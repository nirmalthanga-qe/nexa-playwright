import { SEED_PAGE_NAMES } from '../data/testData';
import { expect, test } from '../fixtures/pages.fixture';
import { expectTheme } from '../helpers/assertions';

test.describe('Home Dashboard', { tag: ['@home', '@regression'] }, () => {
  test(
    'displays all 7 seed pages, supports search, kind filters, and status filters',
    { tag: ['@smoke'] },
    async ({ unlockedWindow, homePage }) => {
      await homePage.expectVisible();
      await homePage.expandAllPages();

      for (const seedTitle of Object.values(SEED_PAGE_NAMES)) {
        await expect(homePage.pageCard(seedTitle)).toBeVisible();
      }

      // Filter by page kind
      await homePage.filterByKind('Kanban');
      await expect(homePage.pageCard(SEED_PAGE_NAMES.kanban)).toBeVisible();
      await expect(homePage.pageCard(SEED_PAGE_NAMES.document)).toHaveCount(0);

      await homePage.filterByKind('All');
      await expect(homePage.pageCard(SEED_PAGE_NAMES.document)).toBeVisible();

      // Filter by status
      await homePage.filterByStatus('done');
      await expect(homePage.pageCard(SEED_PAGE_NAMES.document)).toBeVisible();
      await expect(homePage.pageCard(SEED_PAGE_NAMES.stickyNotes)).toHaveCount(0);
      await homePage.filterByStatus('all');

      // Live search
      await homePage.searchPages('Constellation');
      await expect(homePage.pageCard(SEED_PAGE_NAMES.dotGraph)).toBeVisible();
      await expect(homePage.pageCard(SEED_PAGE_NAMES.studio)).toHaveCount(0);

      await homePage.searchPages('non-existent-page-xyz');
      await expect(unlockedWindow.getByText(/No matching pages yet/)).toBeVisible();
    },
  );

  test('toggles dark and light theme cleanly', { tag: ['@smoke'] }, async ({ unlockedWindow, homePage }) => {
    await expectTheme(unlockedWindow, 'dark');
    await homePage.toggleTheme();
    await expectTheme(unlockedWindow, 'light');
    await homePage.toggleTheme();
    await expectTheme(unlockedWindow, 'dark');
  });

  test('supports pinning, Select Mode multi-selection, and bulk deletion to Trash', async ({
    unlockedWindow,
    homePage,
    trashPage,
  }) => {
    await homePage.expandAllPages();

    // Pin an unpinned page and verify its button flips to Unpin
    await homePage.pinPageFromHome(SEED_PAGE_NAMES.stickyNotes);
    await expect(
      homePage.pageCard(SEED_PAGE_NAMES.stickyNotes).getByTitle('Unpin page'),
    ).toBeVisible();

    // Select 2 pages and bulk delete them
    await homePage.selectModeButton.click();
    await homePage.pageCard(SEED_PAGE_NAMES.stickyNotes).click();
    await homePage.pageCard(SEED_PAGE_NAMES.webTable).click();

    await unlockedWindow.getByRole('button', { name: 'Delete (2)' }).click();
    await unlockedWindow.getByRole('button', { name: 'Confirm (2)' }).click();

    await expect(homePage.pageCard(SEED_PAGE_NAMES.stickyNotes)).toHaveCount(0);
    await expect(homePage.pageCard(SEED_PAGE_NAMES.webTable)).toHaveCount(0);

    // Verify both pages arrived in Trash
    await homePage.openTrash();
    await trashPage.expectVisible();
    await expect(trashPage.trashedRow(SEED_PAGE_NAMES.stickyNotes)).toBeVisible();
    await expect(trashPage.trashedRow(SEED_PAGE_NAMES.webTable)).toBeVisible();
  });
});
