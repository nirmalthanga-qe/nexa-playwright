import { SEED_PAGE_NAMES, uniqueName } from '../data/testData';
import { expect, test } from '../fixtures/pages.fixture';

test.describe('Documents Page (Rich Markdown Editor)', { tag: ['@documents', '@pages', '@regression'] }, () => {
  test(
    'opens seed Document, toggles Edit/Split/Read modes, and syncs interactive checkboxes',
    { tag: ['@smoke'] },
    async ({ unlockedWindow, homePage, documentPage }) => {
      await homePage.openPageFromAllPages(SEED_PAGE_NAMES.document);
      await documentPage.expectLoaded();

      // Default split mode shows both textarea and rendered preview
      await expect(documentPage.editorTextarea).toBeVisible();
      await expect(
        documentPage.previewContainer.getByRole('heading', { name: 'Welcome to Nexa' }),
      ).toBeVisible();

      // Toggle an unchecked checkbox inside Preview and verify markdown updates
      await documentPage.togglePreviewCheckbox('Build Android APK via Capacitor');
      await expect(documentPage.editorTextarea).toHaveValue(
        /- \[x\] Build Android APK via Capacitor/,
      );

      // Switch to Read mode -> textarea hides, preview remains visible
      await documentPage.setViewMode('read');
      await expect(documentPage.editorTextarea).toHaveCount(0);
      await expect(
        documentPage.previewContainer.getByRole('heading', { name: 'Sprint Checklist' }),
      ).toBeVisible();

      // Switch to Edit mode -> textarea visible, preview hides
      await documentPage.setViewMode('edit');
      await expect(documentPage.editorTextarea).toBeVisible();
      await expect(documentPage.previewContainer).toHaveCount(0);

      // Back to Split mode
      await documentPage.setViewMode('split');
      await expect(unlockedWindow.getByText(/\d+ words/)).toBeVisible();
    },
  );

  test('creates a new Document and exercises formatting toolbar, alignment, and undo/redo', async ({
    homePage,
    documentPage,
  }) => {
    const docTitle = uniqueName('QA Strategy Doc');

    await homePage.createNewPage('Documents');
    await documentPage.expectLoaded();
    await documentPage.renameCurrentPage(docTitle);
    await documentPage.saveDraftIfVisible();

    await documentPage.setMarkdown('# Architecture Spec\n\nInitial paragraph.');
    await expect(
      documentPage.previewContainer.getByRole('heading', { name: 'Architecture Spec' }),
    ).toBeVisible();

    // Formatting toolbar buttons
    await documentPage.editorTextarea.click();
    await documentPage.clickFormatButton('Bold');
    await expect(documentPage.editorTextarea).toHaveValue(/\*\*bold\*\*/);
    await expect(documentPage.previewContainer.locator('strong', { hasText: 'bold' })).toBeVisible();

    // Undo and Redo
    await documentPage.undoButton.click();
    await expect(documentPage.editorTextarea).not.toHaveValue(/\*\*bold\*\*/);
    await documentPage.redoButton.click();
    await expect(documentPage.editorTextarea).toHaveValue(/\*\*bold\*\*/);

    // Alignment controls
    await documentPage.clickFormatButton('Align Center');
    await expect(documentPage.previewContainer).toHaveCSS('text-align', 'center');
    await documentPage.clickFormatButton('Align Right');
    await expect(documentPage.previewContainer).toHaveCSS('text-align', 'right');
    await documentPage.clickFormatButton('Align Left');
    await expect(documentPage.previewContainer).toHaveCSS('text-align', 'left');
  });
});
