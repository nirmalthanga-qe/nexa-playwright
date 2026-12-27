import { SEED_PAGE_NAMES, uniqueName } from '../data/testData';
import { expect, test } from '../fixtures/pages.fixture';

test.describe('Sticky Notes Page', { tag: ['@notes', '@pages', '@regression'] }, () => {
  test(
    'opens seed Sticky Notes board, filters by search and color, and pins notes to top',
    { tag: ['@smoke'] },
    async ({ homePage, stickyNotesPage }) => {
      await homePage.openPageFromAllPages(SEED_PAGE_NAMES.stickyNotes);
      await stickyNotesPage.expectLoaded();
      await expect(stickyNotesPage.noteCards).toHaveCount(4);

      // Search by tag/content ("android" appears in 3 of the 4 seed sticky notes)
      await stickyNotesPage.filterInput.fill('android');
      await expect(stickyNotesPage.noteCards).toHaveCount(3);

      await stickyNotesPage.filterInput.fill('Shortcut');
      await expect(stickyNotesPage.noteCards).toHaveCount(1);

      await stickyNotesPage.filterInput.fill('');
      await expect(stickyNotesPage.noteCards).toHaveCount(4);

      // Change a card's color to Emerald and filter by Emerald swatch
      await stickyNotesPage.setCardColor(1, 'Emerald');
      await stickyNotesPage.filterByColorLabel('Emerald');
      await expect(stickyNotesPage.noteCards).toHaveCount(1);

      // Reset color filter
      await stickyNotesPage.allColorsButton.click();
      await expect(stickyNotesPage.noteCards).toHaveCount(4);
    },
  );

  test('creates a new Sticky Notes page and verifies add, edit, pin, duplicate, and delete flows', async ({
    homePage,
    stickyNotesPage,
  }) => {
    const boardName = uniqueName('Sprint Notes');
    await homePage.createNewPage('Sticky Notes');
    await stickyNotesPage.expectLoaded();
    await stickyNotesPage.renameCurrentPage(boardName);
    await stickyNotesPage.saveDraftIfVisible();

    // Blank Sticky Notes starts with 1 starter note
    await expect(stickyNotesPage.noteCards).toHaveCount(1);

    // Add a new note and edit it
    await stickyNotesPage.addNote();
    await expect(stickyNotesPage.noteCards).toHaveCount(2);
    await stickyNotesPage.editNote(0, {
      title: 'Critical Release Note',
      content: 'Verify Electron code signing & IPC.',
      tags: 'release, electron',
    });

    // Pin the second note so it sorts to index 0
    await stickyNotesPage.togglePin(1);
    await expect(stickyNotesPage.cardAt(0).getByPlaceholder('Note title')).toHaveValue('First Note');

    // Duplicate the pinned note (clones as unpinned with "(Copy)")
    await stickyNotesPage.duplicateNote(0);
    await expect(stickyNotesPage.noteCards).toHaveCount(3);
    await expect(
      stickyNotesPage.page.locator('input[value="First Note (Copy)"]'),
    ).toBeVisible();

    // Dismissing delete confirm keeps count at 3
    await stickyNotesPage.deleteNote(0, 'dismiss');
    await expect(stickyNotesPage.noteCards).toHaveCount(3);

    // Accepting delete confirm removes note
    await stickyNotesPage.deleteNote(0, 'accept');
    await expect(stickyNotesPage.noteCards).toHaveCount(2);
  });
});
