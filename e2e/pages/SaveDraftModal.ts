import { expect, type Locator, type Page } from '@playwright/test';

export class SaveDraftModal {
  readonly page: Page;
  readonly heading: Locator;
  readonly titleInput: Locator;
  readonly saveButton: Locator;
  readonly cancelButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Save Page' });
    this.titleInput = page.getByPlaceholder('Enter a name for this page...');
    this.saveButton = page.locator('form').getByRole('button', { name: 'Save', exact: true });
    this.cancelButton = page.locator('form').getByRole('button', { name: 'Cancel' });
  }

  async expectVisible(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  async saveWithTitle(title: string): Promise<void> {
    await this.expectVisible();
    await this.titleInput.fill(title);
    await this.saveButton.click();
    await expect(this.heading).toBeHidden();
  }

  async cancel(): Promise<void> {
    await this.cancelButton.click();
    await expect(this.heading).toBeHidden();
  }
}
