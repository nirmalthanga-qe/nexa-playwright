import { SEED_PAGE_NAMES, uniqueName } from '../data/testData';
import { expect, test } from '../fixtures/pages.fixture';

test.describe('Web Tables Page (Database View)', { tag: ['@tables', '@pages', '@regression'] }, () => {
  test(
    'opens seed Web Table, filters rows, and sorts columns ascending & descending',
    { tag: ['@smoke'] },
    async ({ homePage, webTablePage }) => {
      await homePage.openPageFromAllPages(SEED_PAGE_NAMES.webTable);
      await webTablePage.expectLoaded();
      await expect(webTablePage.bodyRows).toHaveCount(4);
      await expect(webTablePage.rowCountLabel).toHaveText('4 / 4 rows');

      // Search rows
      await webTablePage.searchRowsInput.fill('Electron');
      await expect(webTablePage.bodyRows).toHaveCount(1);
      await expect(webTablePage.rowCountLabel).toHaveText('1 / 4 rows');
      await webTablePage.searchRowsInput.fill('');
      await expect(webTablePage.bodyRows).toHaveCount(4);

      // Sort by Tool column ascending -> Capacitor Android first
      await webTablePage.sortByColumn(0);
      await expect(webTablePage.cell(0, 0)).toHaveValue('Capacitor Android');

      // Sort descending -> React Flow first
      await webTablePage.sortByColumn(0);
      await expect(webTablePage.cell(0, 0)).toHaveValue('React Flow (@xyflow/react)');
    },
  );

  test('creates a new Web Table with typed columns, rows, keyboard nav, duplicate & delete', async ({
    homePage,
    webTablePage,
  }) => {
    const tableName = uniqueName('QA Matrix');
    await homePage.createNewPage('Web Tables');
    await webTablePage.expectLoaded();
    await webTablePage.renameCurrentPage(tableName);
    await webTablePage.saveDraftIfVisible();

    // Blank table starts with 3 columns (Title, Status, Date) and 0 rows
    await expect(webTablePage.headerCells).toHaveCount(3);
    await expect(webTablePage.bodyRows).toHaveCount(0);

    // Add typed columns: checkbox, number, url
    const verifiedCol = await webTablePage.addColumn('Verified', 'checkbox');
    const scoreCol = await webTablePage.addColumn('Score', 'number');
    const urlCol = await webTablePage.addColumn('Reference', 'url');
    await expect(webTablePage.headerCells).toHaveCount(6);

    // Add a row and populate every column type
    await webTablePage.addRow();
    await webTablePage.cell(0, 0).fill('Smoke Suite');
    await webTablePage.cell(0, 1).selectOption('Active');
    await webTablePage.cell(0, 2).fill('2026-12-27');
    await webTablePage.cell(0, verifiedCol).check();
    await webTablePage.cell(0, scoreCol).fill('98');
    await webTablePage.cell(0, urlCol).fill('https://playwright.dev');

    // Pressing Enter inside a text cell inserts a new row automatically
    await webTablePage.cell(0, 0).focus();
    await webTablePage.page.keyboard.press('Enter');
    await expect(webTablePage.bodyRows).toHaveCount(2);
    await webTablePage.cell(1, 0).fill('Regression Suite');

    // Duplicate row 0 -> 3 rows
    await webTablePage.duplicateRow(0);
    await expect(webTablePage.bodyRows).toHaveCount(3);

    // Dismissing delete confirm preserves rows; accepting removes row
    await webTablePage.deleteRow(2, 'dismiss');
    await expect(webTablePage.bodyRows).toHaveCount(3);
    await webTablePage.deleteRow(2, 'accept');
    await expect(webTablePage.bodyRows).toHaveCount(2);

    // Delete the added URL column
    await webTablePage.deleteColumn(urlCol, 'accept');
    await expect(webTablePage.headerCells).toHaveCount(5);
  });
});
