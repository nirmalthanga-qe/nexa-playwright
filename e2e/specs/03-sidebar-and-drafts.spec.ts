import { SEED_PAGE_NAMES, uniqueName } from '../data/testData';
import { expect, test } from '../fixtures/pages.fixture';

test.describe('Workspace Sidebar & Save Draft Modal', { tag: ['@sidebar', '@regression'] }, () => {
  test(
    'creates a draft page, saves via Cmd/Ctrl+S Save Draft modal, and verifies persistence in Home & Sidebar',
    { tag: ['@smoke'] },
    async ({ homePage, documentPage, saveDraftModal, sidebar }) => {
      const draftTitle = uniqueName('Draft Spec');

      await homePage.createNewPage('Documents');
      await documentPage.expectLoaded();
      await expect(documentPage.saveDraftButton).toBeVisible();

      // Trigger Save Draft modal via Cmd/Ctrl+S, test cancel first, then save
      await documentPage.pressShortcut('s');
      await saveDraftModal.expectVisible();
      await saveDraftModal.cancel();
      await expect(documentPage.saveDraftButton).toBeVisible();

      await documentPage.pressShortcut('s');
      await saveDraftModal.saveWithTitle(draftTitle);
      await expect(documentPage.saveDraftButton).toBeHidden();
      await expect(documentPage.pageTitleInput).toHaveValue(draftTitle);

      // Verify saved page appears in sidebar and on Home
      await sidebar.expectOpen();
      await expect(sidebar.pageRow(draftTitle)).toBeVisible();

      await documentPage.goHome();
      await homePage.expandAllPages();
      await expect(homePage.pageCard(draftTitle)).toBeVisible();
    },
  );

  test('supports sidebar page switching, inline rename, duplicate, archive, and delete', async ({
    homePage,
    documentPage,
    sidebar,
    archivePage,
    trashPage,
  }) => {
    const renamed = uniqueName('Renamed Handbook');

    await homePage.openPageFromAllPages(SEED_PAGE_NAMES.document);
    await documentPage.expectLoaded();
    await sidebar.expectOpen();

    // Rename inline inside sidebar
    await sidebar.renamePage(SEED_PAGE_NAMES.document, renamed);
    await expect(sidebar.pageRow(renamed)).toBeVisible();
    await expect(documentPage.pageTitleInput).toHaveValue(renamed);

    // Duplicate from sidebar
    await sidebar.duplicatePage(renamed);
    const copyName = `${renamed} (Copy)`;
    await expect(sidebar.pageRow(copyName)).toBeVisible();

    // Archiving the active page navigates back to Home with Archive count incremented
    await sidebar.archivePage(copyName);
    await homePage.expectVisible();
    await homePage.openArchive();
    await archivePage.expectVisible();
    await expect(archivePage.archivedRow(copyName)).toBeVisible();

    // Ensure sidebar is open on Archive, delete the renamed page, and verify in Trash
    await sidebar.ensureOpen();
    await sidebar.deletePage(renamed);
    // Deleting from Archive switches activePageId to 'home' in store; navigate to Trash cleanly
    if (await sidebar.root.isVisible().catch(() => false)) {
      await sidebar.trashNavButton.click();
    } else {
      await homePage.openTrash();
    }
    await trashPage.expectVisible();
    await expect(trashPage.trashedRow(renamed)).toBeVisible();
  });

  test('creates a new page directly from the sidebar New Page menu', async ({
    homePage,
    documentPage,
    sidebar,
    stickyNotesPage,
  }) => {
    await homePage.openPageFromAllPages(SEED_PAGE_NAMES.document);
    await documentPage.expectLoaded();

    await sidebar.createPageFromSidebar('Notes');
    await stickyNotesPage.expectLoaded();
  });
});
