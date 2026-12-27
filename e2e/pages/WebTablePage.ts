import { expect, type Locator, type Page } from '@playwright/test';
import type { DbColumnType } from '../types';
import { BasePage } from './BasePage';

export class WebTablePage extends BasePage {
  readonly addColumnButton: Locator;
  readonly addRowButton: Locator;
  readonly searchRowsInput: Locator;
  readonly rowCountLabel: Locator;
  readonly headerCells: Locator;
  readonly bodyRows: Locator;

  constructor(page: Page) {
    super(page);
    this.addColumnButton = page.locator('header').getByRole('button', { name: 'Column' });
    this.addRowButton = page.locator('header').getByRole('button', { name: 'Row' });
    this.searchRowsInput = page.getByPlaceholder('Search rows...');
    this.rowCountLabel = page.getByText(/\d+ \/ \d+ rows/);
    this.headerCells = page.locator('table thead th').filter({ has: page.locator('input') });
    this.bodyRows = page.locator('table tbody tr').filter({ has: page.locator('[data-wt-cell]') });
  }

  async expectLoaded(): Promise<void> {
    await expect(this.addColumnButton).toBeVisible();
    await expect(this.addRowButton).toBeVisible();
    await expect(this.searchRowsInput).toBeVisible();
  }

  cell(rowIdx: number, colIdx: number): Locator {
    return this.page.locator(`[data-wt-cell="${rowIdx}-${colIdx}"]`);
  }

  async addColumn(name?: string, type?: DbColumnType): Promise<number> {
    const before = await this.headerCells.count();
    await this.addColumnButton.click();
    await expect(this.headerCells).toHaveCount(before + 1);
    const colIdx = before;
    if (name !== undefined) {
      await this.headerCells.nth(colIdx).locator('input').fill(name);
    }
    if (type !== undefined) {
      await this.headerCells.nth(colIdx).locator('select').selectOption(type);
    }
    return colIdx;
  }

  async deleteColumn(colIdx: number, confirm: 'accept' | 'dismiss' = 'accept'): Promise<string> {
    return this.withBrowserDialog(async () => {
      await this.headerCells.nth(colIdx).getByTitle('Delete column').click();
    }, confirm);
  }

  async sortByColumn(colIdx: number): Promise<void> {
    await this.headerCells.nth(colIdx).getByTitle('Sort column').click();
  }

  async addRow(): Promise<number> {
    const before = await this.bodyRows.count();
    await this.addRowButton.click();
    await expect(this.bodyRows).toHaveCount(before + 1);
    return before;
  }

  async duplicateRow(rowIdx: number): Promise<void> {
    await this.bodyRows.nth(rowIdx).getByTitle('Duplicate row').click();
  }

  async deleteRow(rowIdx: number, confirm: 'accept' | 'dismiss' = 'accept'): Promise<string> {
    return this.withBrowserDialog(async () => {
      await this.bodyRows.nth(rowIdx).getByTitle('Delete row').click();
    }, confirm);
  }
}
