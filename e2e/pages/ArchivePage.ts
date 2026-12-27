import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class ArchivePage extends BasePage {
  readonly heading: Locator;
  readonly emptyState: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Archive' });
    this.emptyState = page.getByText('No archived pages');
  }

  async expectVisible(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  archivedRow(pageName: string): Locator {
    return this.page
      .locator('main div.rounded-2xl')
      .filter({ hasText: pageName })
      .first();
  }

  async unarchivePage(pageName: string): Promise<void> {
    await this.archivedRow(pageName).getByRole('button', { name: 'Unarchive' }).click();
  }

  async moveArchivedToTrash(pageName: string): Promise<void> {
    const row = this.archivedRow(pageName);
    await row.getByRole('button', { name: 'Trash', exact: true }).click();
    await row.getByRole('button', { name: 'Move to Trash' }).click();
  }
}
