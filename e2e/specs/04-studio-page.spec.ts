import { SEED_PAGE_NAMES, uniqueName } from '../data/testData';
import { expect, test } from '../fixtures/pages.fixture';

test.describe('Studio Page (All-in-One Modular Editor)', { tag: ['@studio', '@pages', '@regression'] }, () => {
  test(
    'opens seed Studio page and navigates to linked Flowchart via nested Page Link block',
    { tag: ['@smoke'] },
    async ({ unlockedWindow, homePage, studioPage, canvasPage }) => {
      await homePage.openPageFromAllPages(SEED_PAGE_NAMES.studio);
      await studioPage.expectLoaded();

      await expect(unlockedWindow.locator('input[value="Nexa Master Hub"]')).toBeVisible();
      await expect(unlockedWindow.getByText('Open Page').first()).toBeVisible();

      // Click the first linked page ("Quality Architecture" Flowchart)
      await unlockedWindow.getByRole('button', { name: 'Open Page' }).first().click();
      await canvasPage.expectFlowchartLoaded();
      await expect(canvasPage.toolbar).toContainText(SEED_PAGE_NAMES.flowchart);
    },
  );

  test('creates a new Studio page and exercises all block types, reordering, duplication, and deletion', async ({
    unlockedWindow,
    homePage,
    studioPage,
  }) => {
    const pageTitle = uniqueName('Release Studio');
    await homePage.createNewPage('Studio');
    await studioPage.expectLoaded();
    await studioPage.renameCurrentPage(pageTitle);
    await studioPage.setPageStatus('in-progress');
    await studioPage.saveDraftIfVisible();

    // Blank Studio starts with 2 blocks (heading + text)
    await expect(studioPage.blocks).toHaveCount(2);

    // 1. Add Callout
    await studioPage.addBlock('Callout');
    await expect(studioPage.blocks).toHaveCount(3);
    await studioPage.blockAt(2).locator('textarea').fill('Release freeze starts Friday.');

    // 2. Add Checklist and add + check an item
    await studioPage.addBlock('Checklist');
    const checklistBlock = studioPage.blockAt(3);
    const addTaskInput = checklistBlock.getByPlaceholder('+ Add task & press Enter');
    await addTaskInput.fill('Run full Electron E2E suite');
    await addTaskInput.press('Enter');
    await expect(checklistBlock.locator('input[type="checkbox"]')).toHaveCount(2);
    await checklistBlock.locator('input[type="checkbox"]').nth(1).check();
    await expect(checklistBlock.locator('input[type="checkbox"]').nth(1)).toBeChecked();

    // 3. Add Code block, switch language & copy
    await studioPage.addBlock('Code');
    const codeBlock = studioPage.blockAt(4);
    await codeBlock.locator('select').selectOption('python');
    await codeBlock.locator('textarea').fill('print("nexa-e2e")');
    await codeBlock.getByRole('button', { name: 'Copy' }).click();

    // 4. Add Anchor Link
    await studioPage.addBlock('Anchor Link');
    const linkBlock = studioPage.blockAt(5);
    await linkBlock.getByPlaceholder('Anchor text (display label)').fill('Playwright Docs');
    await linkBlock.getByPlaceholder('https://example.com').fill('https://playwright.dev');
    await expect(linkBlock.getByRole('link', { name: 'Playwright Docs' })).toBeVisible();

    // 5. Add Sticky Note
    await studioPage.addBlock('Sticky Note');
    const noteBlock = studioPage.blockAt(6);
    await noteBlock.getByPlaceholder('Note title').fill('QA Reminder');
    await noteBlock.getByPlaceholder('Write sticky note...').fill('Verify macOS & Android sync.');

    // 6. Add Embedded Table (+ Row & + Column)
    await studioPage.addBlock('Table');
    const tableBlock = studioPage.blockAt(7);
    await tableBlock.getByRole('button', { name: '+ Row' }).click();
    await expect(tableBlock.locator('tbody tr')).toHaveCount(2);
    await tableBlock.getByRole('button', { name: '+ Column' }).click();
    await expect(tableBlock.locator('thead th')).toHaveCount(4);

    // 7. Add Mini Kanban (Add card + Move ->)
    await studioPage.addBlock('Kanban');
    const kanbanBlock = studioPage.blockAt(8);
    await kanbanBlock.getByRole('button', { name: 'Add' }).first().click();
    await expect(kanbanBlock.locator('input[value="New card"]')).toBeVisible();
    await kanbanBlock.getByRole('button', { name: 'Move →' }).click();

    // 8. Add Page Link & Divider
    await studioPage.addBlock('Page Link');
    const pageLinkBlock = studioPage.blockAt(9);
    await pageLinkBlock.locator('select').selectOption({ label: `${SEED_PAGE_NAMES.kanban} (kanban)` });
    await expect(pageLinkBlock.getByRole('button', { name: 'Open Page' })).toBeVisible();

    await studioPage.addBlock('Divider');
    await expect(studioPage.blocks).toHaveCount(11);

    // Reorder & duplicate & cancel/confirm delete
    await studioPage.moveBlockUp(2);
    await expect(studioPage.blockAt(1).locator('textarea')).toHaveValue('Release freeze starts Friday.');

    await studioPage.duplicateBlock(1);
    await expect(studioPage.blocks).toHaveCount(12);

    // Dismissing delete dialog preserves the block
    await studioPage.deleteBlock(1, 'dismiss');
    await expect(studioPage.blocks).toHaveCount(12);

    // Accepting delete dialog removes the block
    await studioPage.deleteBlock(1, 'accept');
    await expect(studioPage.blocks).toHaveCount(11);
    await expect(unlockedWindow.locator('header input[placeholder="Untitled page"]')).toHaveValue(pageTitle);
  });
});
