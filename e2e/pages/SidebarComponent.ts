import { expect, type Locator, type Page } from '@playwright/test';

export class SidebarComponent {
  readonly page: Page;
  readonly root: Locator;
  readonly homeNavButton: Locator;
  readonly archiveNavButton: Locator;
  readonly trashNavButton: Locator;
  readonly settingsNavButton: Locator;
  readonly newPageButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.root = page.locator('aside.nexa-sidebar-shell');
    this.homeNavButton = this.root.getByRole('button', { name: 'Home Dashboard' });
    this.archiveNavButton = this.root.getByRole('button', { name: /^Archive/ });
    this.trashNavButton = this.root.getByRole('button', { name: /^Trash \(30 days\)/ });
    this.settingsNavButton = this.root.getByRole('button', { name: 'Settings' });
    this.newPageButton = this.root.getByRole('button', { name: /New Page/ });
  }

  async expectOpen(): Promise<void> {
    await expect(this.root).toBeVisible();
  }

  async ensureOpen(): Promise<void> {
    if (!(await this.root.isVisible().catch(() => false))) {
      await this.page.getByTitle('Toggle Workspace Pages').click();
    }
    await this.expectOpen();
  }

  async expectClosed(): Promise<void> {
    await expect(this.root).toBeHidden();
  }

  pageRow(name: string): Locator {
    return this.root.locator('div.group').filter({ hasText: name }).first();
  }

  async openPage(name: string): Promise<void> {
    await this.expectOpen();
    await this.pageRow(name).click();
  }

  async renamePage(currentName: string, newName: string): Promise<void> {
    const row = this.pageRow(currentName);
    await row.hover();
    await row.getByTitle('Rename').click();
    const input = this.root.locator('input').first();
    await input.fill(newName);
    await input.press('Enter');
  }

  async duplicatePage(name: string): Promise<void> {
    const row = this.pageRow(name);
    await row.hover();
    await row.getByTitle('Duplicate').click();
  }

  async archivePage(name: string): Promise<void> {
    const row = this.pageRow(name);
    await row.hover();
    await row.getByTitle('Archive').click();
  }

  async deletePage(name: string): Promise<void> {
    const row = this.pageRow(name);
    await row.hover();
    await row.getByTitle('Delete').click();
    await row.getByRole('button', { name: /Trash|Delete/ }).last().click();
  }

  async createPageFromSidebar(label: string): Promise<void> {
    await this.expectOpen();
    await this.newPageButton.click();
    await this.root.getByRole('button', { name: new RegExp(label, 'i') }).first().click();
    // Sidebar auto-focuses inline rename input after creating
    const renameInput = this.root.locator('input').first();
    if (await renameInput.isVisible().catch(() => false)) {
      await renameInput.press('Enter');
    }
  }
}
