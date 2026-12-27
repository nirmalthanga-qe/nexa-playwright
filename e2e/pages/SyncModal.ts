import { expect, type Locator, type Page } from '@playwright/test';

export class SyncModal {
  readonly page: Page;
  readonly heading: Locator;
  readonly offlineTab: Locator;
  readonly firebaseTab: Locator;
  readonly wifiTab: Locator;
  readonly hostRoleButton: Locator;
  readonly clientRoleButton: Locator;
  readonly applyButton: Locator;
  readonly closeButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Nexa Sync Settings' });
    this.offlineTab = page.getByRole('button', { name: 'Offline' });
    this.firebaseTab = page.getByRole('button', { name: 'Firebase Cloud' });
    this.wifiTab = page.getByRole('button', { name: 'Local Wi-Fi' });
    this.hostRoleButton = page.getByRole('button', { name: 'Host on this Mac' });
    this.clientRoleButton = page.getByRole('button', { name: 'Connect to Another Host' });
    this.applyButton = page.getByRole('button', { name: 'Apply & Connect' });
    this.closeButton = page.getByRole('button', { name: 'Close', exact: true });
  }

  async expectVisible(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  async selectMode(mode: 'offline' | 'firebase' | 'wifi'): Promise<void> {
    if (mode === 'offline') await this.offlineTab.click();
    else if (mode === 'firebase') await this.firebaseTab.click();
    else await this.wifiTab.click();
  }

  async startWifiHost(port: number, pin: string): Promise<string> {
    await this.selectMode('wifi');
    await this.hostRoleButton.click();

    await this.page.getByPlaceholder('4789').fill(String(port));
    await this.page.getByPlaceholder('2026').fill(pin);
    await this.applyButton.click();

    const urlSpan = this.page.locator('span.truncate').filter({ hasText: `ws://` }).first();
    await expect(urlSpan).toBeVisible();
    return (await urlSpan.innerText()).trim();
  }

  async switchToOffline(): Promise<void> {
    await this.selectMode('offline');
    await this.applyButton.click();
  }

  async close(): Promise<void> {
    await this.closeButton.click();
    await expect(this.heading).toBeHidden();
  }
}
