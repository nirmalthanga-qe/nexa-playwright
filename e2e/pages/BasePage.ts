import { expect, type Dialog, type Locator, type Page } from '@playwright/test';
import type { PageStatus } from '../types';

export abstract class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  get backToHomeButton(): Locator {
    return this.page.getByTitle('Back to Home');
  }

  get toggleSidebarButton(): Locator {
    return this.page.getByTitle('Toggle Workspace Pages');
  }

  get themeToggleButton(): Locator {
    return this.page.locator(
      'button[title="Switch to light theme"], button[title="Switch to dark theme"]',
    );
  }

  get pageTitleInput(): Locator {
    return this.page.locator('header input[placeholder="Untitled page"]');
  }

  get statusSelect(): Locator {
    return this.page.locator('div[title="Change page status"] select');
  }

  get saveDraftButton(): Locator {
    return this.page.getByTitle('Save this new page to your workspace');
  }

  async getTheme(): Promise<string | null> {
    return this.page.locator('html').getAttribute('data-theme');
  }

  async toggleTheme(): Promise<void> {
    await this.themeToggleButton.first().click();
  }

  async goHome(): Promise<void> {
    await this.backToHomeButton.click();
  }

  async toggleSidebar(): Promise<void> {
    await this.toggleSidebarButton.click();
  }

  async renameCurrentPage(title: string): Promise<void> {
    await expect(this.pageTitleInput).toBeVisible();
    await this.pageTitleInput.fill(title);
    await this.pageTitleInput.blur();
  }

  async setPageStatus(status: PageStatus): Promise<void> {
    await this.statusSelect.selectOption(status);
  }

  async saveDraftIfVisible(): Promise<void> {
    if (await this.saveDraftButton.isVisible().catch(() => false)) {
      await this.saveDraftButton.click();
    }
  }

  /**
   * Executes an action that triggers a browser `window.confirm` or `window.alert`,
   * captures its message, and accepts or dismisses it deterministically.
   */
  async withBrowserDialog(
    action: () => Promise<void>,
    behavior: 'accept' | 'dismiss' = 'accept',
  ): Promise<string> {
    let message = '';
    const handler = async (dialog: Dialog) => {
      message = dialog.message();
      if (behavior === 'accept') {
        await dialog.accept();
      } else {
        await dialog.dismiss();
      }
    };
    this.page.once('dialog', handler);
    await action();
    return message;
  }

  async pressShortcut(key: string): Promise<void> {
    const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
    await this.page.keyboard.press(`${modifier}+${key}`);
  }
}
