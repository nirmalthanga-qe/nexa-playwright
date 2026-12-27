import { SEED_PAGE_NAMES, uniqueName } from '../data/testData';
import { expect, test } from '../fixtures/pages.fixture';

test.describe('Kanban Board Page', { tag: ['@kanban', '@pages', '@regression'] }, () => {
  test(
    'opens seed Kanban board, edits an existing card, checks off tasks, and moves columns',
    { tag: ['@smoke'] },
    async ({ homePage, kanbanPage }) => {
      await homePage.openPageFromAllPages(SEED_PAGE_NAMES.kanban);
      await kanbanPage.expectLoaded();
      await expect(kanbanPage.columns).toHaveCount(3);

      // Open existing seed card
      await kanbanPage.openCardByTitle('Package macOS .dmg');
      await kanbanPage.editOpenCard({
        priority: 'urgent',
        columnLabel: 'In Progress',
        dueDate: '2026-12-31',
        tags: 'macOS, release, e2e',
      });

      // Check off first checklist item inside modal
      await kanbanPage.cardModal.locator('input[type="checkbox"]').first().check();
      await kanbanPage.closeCardModal();

      // Verify card now lives in "In Progress" column (index 1) with updated badge
      const inProgressCol = kanbanPage.columnAt(1);
      await expect(inProgressCol).toContainText('Package macOS .dmg');
      await expect(inProgressCol).toContainText('urgent');
      await expect(inProgressCol).toContainText('1/2');
    },
  );

  test('creates a new Kanban board, adds columns/cards, drags card across columns, and deletes', async ({
    homePage,
    kanbanPage,
  }) => {
    const boardTitle = uniqueName('Release Kanban');
    await homePage.createNewPage('Kanban View');
    await kanbanPage.expectLoaded();
    await kanbanPage.renameCurrentPage(boardTitle);
    await kanbanPage.saveDraftIfVisible();

    // Blank Kanban starts with 3 columns (To Do, In Progress, Done)
    await expect(kanbanPage.columns).toHaveCount(3);

    // Add a 4th column ("QA Review")
    const qaColIdx = await kanbanPage.addColumn('QA Review');
    await expect(kanbanPage.columns).toHaveCount(4);

    // Add a card to column 0 ("To Do")
    await kanbanPage.addCardInColumn(0);
    await kanbanPage.editOpenCard({
      title: 'Automate Electron E2E',
      priority: 'high',
      description: 'Cover all pages with POM and CI workflow.',
      tags: 'playwright, electron',
      checklistItems: ['Build POMs', 'Verify CI'],
    });
    await kanbanPage.closeCardModal();
    await expect(kanbanPage.columnAt(0)).toContainText('Automate Electron E2E');
    await expect(kanbanPage.columnAt(0)).toContainText('0/2');

    // Drag the card from "To Do" (col 0) into "QA Review" (col 3)
    await kanbanPage.dragCardToColumn('Automate Electron E2E', qaColIdx);
    await expect(kanbanPage.columnAt(qaColIdx)).toContainText('Automate Electron E2E');

    // Open card and delete it (test cancel then confirm)
    await kanbanPage.openCardByTitle('Automate Electron E2E');
    await kanbanPage.deleteOpenCard('dismiss');
    await expect(kanbanPage.cardModal).toBeVisible();
    await kanbanPage.deleteOpenCard('accept');
    await expect(kanbanPage.cardModal).toBeHidden();
    await expect(kanbanPage.columnAt(qaColIdx)).not.toContainText('Automate Electron E2E');

    // Delete the added column
    await kanbanPage.deleteColumn(qaColIdx, 'accept');
    await expect(kanbanPage.columns).toHaveCount(3);
  });
});
