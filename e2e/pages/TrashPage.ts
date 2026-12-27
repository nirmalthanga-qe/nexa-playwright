import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class TrashPage extends BasePage {
  readonly heading: Locator;
  readonly emptyState: Locator;
  readonly emptyTrashButton: Locator;
  readonly confirmEmptyButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Trash' });
    this.emptyState = page.getByText('Trash is empty');
    this.emptyTrashButton = page.getByRole('button', { name: 'Empty Trash' });
    this.confirmEmptyButton = page.getByRole('button', { name: 'Confirm Empty' });
  }

  async expectVisible(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  trashedRow(pageName: string): Locator {
    return this.page
      .locator('main div.rounded-2xl')
      .filter({ hasText: pageName })
      .first();
  }

  async restorePage(pageName: string): Promise<void> {
    await this.trashedRow(pageName).getByRole('button', { name: 'Restore' }).click();
  }

  async deleteForever(pageName: string): Promise<void> {
    const row = this.trashedRow(pageName);
    await row.getByRole('button', { name: 'Delete Forever' }).click();
    await row.getByRole('button', { name: 'Delete Forever' }).last().click();
  }

  async emptyAllTrash(): Promise<void> {
    await this.emptyTrashButton.click();
    await this.confirmEmptyButton.click();
    await expect(this.emptyState).toBeVisible();
  }
}
