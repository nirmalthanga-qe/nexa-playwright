import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class SettingsPage extends BasePage {
  readonly heading: Locator;
  readonly darkModeButton: Locator;
  readonly lightModeButton: Locator;
  readonly configureSyncButton: Locator;
  readonly pinInputs: Locator;
  readonly updatePinButton: Locator;
  readonly lockNowButton: Locator;
  readonly exportBackupButton: Locator;
  readonly importBackupButton: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Settings' });
    this.darkModeButton = page.getByRole('button', { name: 'Dark Mode' });
    this.lightModeButton = page.getByRole('button', { name: 'Light Mode' });
    this.configureSyncButton = page.getByRole('button', { name: 'Configure Sync' });
    this.pinInputs = page.locator('input[type="password"]');
    this.updatePinButton = page.getByRole('button', { name: 'Update PIN' });
    this.lockNowButton = page.getByRole('button', { name: 'Lock Now' });
    this.exportBackupButton = page.getByRole('button', { name: 'Export Workspace JSON' });
    this.importBackupButton = page.getByRole('button', { name: 'Import JSON Backup' });
  }

  async expectVisible(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  async selectAppearance(mode: 'dark' | 'light'): Promise<void> {
    if (mode === 'dark') await this.darkModeButton.click();
    else await this.lightModeButton.click();
  }

  async submitPinChange(currentPin: string, newPin: string, confirmPin: string): Promise<void> {
    await expect(this.pinInputs).toHaveCount(3);
    await this.pinInputs.nth(0).fill(currentPin);
    await this.pinInputs.nth(1).fill(newPin);
    await this.pinInputs.nth(2).fill(confirmPin);
    await this.updatePinButton.click();
  }

  async openArchiveFromBackup(): Promise<void> {
    await this.page.getByRole('button', { name: /^Open Archive/ }).click();
  }

  async openTrashFromBackup(): Promise<void> {
    await this.page.getByRole('button', { name: /^Open Trash/ }).click();
  }
}
