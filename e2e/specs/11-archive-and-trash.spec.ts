import { uniqueName } from '../data/testData';
import { expect, test } from '../fixtures/pages.fixture';

test.describe('Archive & Trash (30-Day Recovery) Pages', { tag: ['@archive', '@trash', '@pages', '@regression'] }, () => {
  test(
    'archives a page, unarchives it, moves archived page to Trash, restores it, and permanently deletes via Empty Trash',
    { tag: ['@smoke'] },
    async ({ homePage, documentPage, archivePage, trashPage }) => {
      const pageA = uniqueName('Lifecycle Doc A');
      const pageB = uniqueName('Lifecycle Doc B');

      // Create and save two pages
      await homePage.createNewPage('Documents');
      await documentPage.renameCurrentPage(pageA);
      await documentPage.saveDraftIfVisible();
      await documentPage.goHome();

      await homePage.createNewPage('Documents');
      await documentPage.renameCurrentPage(pageB);
      await documentPage.saveDraftIfVisible();
      await documentPage.goHome();

      // Verify empty Archive & empty Trash initially
      await homePage.openArchive();
      await archivePage.expectVisible();
      await expect(archivePage.emptyState).toBeVisible();
      await archivePage.goHome();

      await homePage.openTrash();
      await trashPage.expectVisible();
      await expect(trashPage.emptyState).toBeVisible();
      await trashPage.goHome();

      // Archive pageA from Home
      await homePage.archivePageFromHome(pageA);
      await expect(homePage.pageCard(pageA)).toHaveCount(0);

      // Verify in Archive and Unarchive back to Home
      await homePage.openArchive();
      await expect(archivePage.archivedRow(pageA)).toBeVisible();
      await archivePage.unarchivePage(pageA);
      await expect(archivePage.emptyState).toBeVisible();

      await archivePage.goHome();
      await homePage.expandAllPages();
      await expect(homePage.pageCard(pageA)).toBeVisible();

      // Archive pageA again and move it from Archive -> Trash
      await homePage.archivePageFromHome(pageA);
      await homePage.openArchive();
      await archivePage.moveArchivedToTrash(pageA);
      // Moving an archived page to Trash returns to Home (or empties Archive)
      if (await archivePage.heading.isVisible().catch(() => false)) {
        await expect(archivePage.emptyState).toBeVisible();
        await archivePage.goHome();
      } else {
        await homePage.expectVisible();
      }

      // Verify pageA is in Trash with 30-day retention label, then Restore it
      await homePage.openTrash();
      await trashPage.expectVisible();
      const rowA = trashPage.trashedRow(pageA);
      await expect(rowA).toBeVisible();
      await expect(rowA).toContainText('30 days left');
      await trashPage.restorePage(pageA);
      await expect(trashPage.emptyState).toBeVisible();
      await trashPage.goHome();

      // Since pageA was archived before trashing, restoring preserves archived=true -> unarchive back to Home
      await homePage.openArchive();
      await expect(archivePage.archivedRow(pageA)).toBeVisible();
      await archivePage.unarchivePage(pageA);
      await archivePage.goHome();

      // Delete both pageA and pageB from Home
      await homePage.deletePageFromHome(pageA);
      await homePage.deletePageFromHome(pageB);

      // Delete pageA forever individually, then Empty Trash for pageB
      await homePage.openTrash();
      await expect(trashPage.trashedRow(pageA)).toBeVisible();
      await expect(trashPage.trashedRow(pageB)).toBeVisible();

      await trashPage.deleteForever(pageA);
      await expect(trashPage.trashedRow(pageA)).toHaveCount(0);
      await expect(trashPage.trashedRow(pageB)).toBeVisible();

      await trashPage.emptyAllTrash();
      await expect(trashPage.emptyState).toBeVisible();
    },
  );
});
