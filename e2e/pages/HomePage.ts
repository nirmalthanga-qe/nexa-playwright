import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export type HomeCreateCardLabel =
  | 'Studio'
  | 'Documents'
  | 'Sticky Notes'
  | 'Web Tables'
  | 'Kanban View'
  | 'Flow Chart'
  | 'Infinite Dot Graph';

export class HomePage extends BasePage {
  readonly heroHeading: Locator;
  readonly searchInput: Locator;
  readonly syncButton: Locator;
  readonly archiveButton: Locator;
  readonly trashButton: Locator;
  readonly exportButton: Locator;
  readonly importButton: Locator;
  readonly settingsButton: Locator;
  readonly lockButton: Locator;
  readonly allPagesToggle: Locator;
  readonly selectModeButton: Locator;
  readonly selectAllButton: Locator;
  readonly deleteAllButton: Locator;
  readonly confirmDeleteAllButton: Locator;
  readonly statusFilterSelect: Locator;

  constructor(page: Page) {
    super(page);
    this.heroHeading = page.getByRole('heading', { name: 'Welcome back' });
    this.searchInput = page.getByPlaceholder('Search pages...');
    this.syncButton = page.locator('header.nexa-home-header button').first();
    this.archiveButton = page.getByTitle('Open Archive');
    this.trashButton = page.getByTitle('Open Trash (30-day recovery)');
    this.exportButton = page.getByTitle('Export workspace JSON');
    this.importButton = page.getByTitle('Import JSON');
    this.settingsButton = page.getByTitle('Settings');
    this.lockButton = page.getByTitle('Lock Nexa');
    this.allPagesToggle = page.getByRole('button', { name: /All Pages/ });
    this.selectModeButton = page.getByRole('button', { name: /^(Select|Done)$/ });
    this.selectAllButton = page.getByRole('button', { name: /^(Select All|Clear)$/ });
    this.deleteAllButton = page.getByRole('button', { name: 'Delete All', exact: true });
    this.confirmDeleteAllButton = page.getByRole('button', { name: 'Confirm Delete All' });
    this.statusFilterSelect = page.locator('main select');
  }

  async expectVisible(): Promise<void> {
    await expect(this.heroHeading).toBeVisible();
    await expect(this.searchInput).toBeVisible();
  }

  async createNewPage(label: HomeCreateCardLabel): Promise<void> {
    await this.page
      .locator('section')
      .filter({ hasText: 'Create New Page' })
      .getByRole('button', { name: new RegExp(`^${label}`) })
      .click();
  }

  async expandAllPages(): Promise<void> {
    const labelText = await this.allPagesToggle.innerText();
    if (labelText.includes('Show')) {
      await this.allPagesToggle.click();
    }
  }

  async collapseAllPages(): Promise<void> {
    const labelText = await this.allPagesToggle.innerText();
    if (labelText.includes('Hide')) {
      await this.allPagesToggle.click();
    }
  }

  async filterByKind(shortLabel: string): Promise<void> {
    await this.expandAllPages();
    await this.page
      .locator('section')
      .filter({ hasText: 'All Pages' })
      .getByRole('button', { name: shortLabel, exact: true })
      .click();
  }

  async filterByStatus(status: string): Promise<void> {
    await this.expandAllPages();
    await this.statusFilterSelect.selectOption(status);
  }

  async searchPages(query: string): Promise<void> {
    await this.searchInput.fill(query);
  }

  pageCard(title: string): Locator {
    return this.page
      .locator('section')
      .filter({ hasText: 'All Pages' })
      .locator('div.group')
      .filter({ has: this.page.getByRole('heading', { name: title, exact: true }) })
      .first();
  }

  async openPageFromAllPages(title: string): Promise<void> {
    await this.expandAllPages();
    await this.pageCard(title).click();
  }

  async pinPageFromHome(title: string): Promise<void> {
    await this.expandAllPages();
    await this.pageCard(title)
      .locator('button[title="Pin page"], button[title="Unpin page"]')
      .click();
  }

  async archivePageFromHome(title: string): Promise<void> {
    await this.expandAllPages();
    await this.pageCard(title).getByTitle('Archive page').click();
  }

  async deletePageFromHome(title: string): Promise<void> {
    await this.expandAllPages();
    const card = this.pageCard(title);
    await card.getByTitle('Delete page').click();
    await card.getByRole('button', { name: 'Move to Trash' }).click();
  }

  async openSyncModal(): Promise<void> {
    await this.syncButton.click();
  }

  async openArchive(): Promise<void> {
    await this.archiveButton.click();
  }

  async openTrash(): Promise<void> {
    await this.trashButton.click();
  }

  async openSettings(): Promise<void> {
    await this.settingsButton.click();
  }

  async lockWorkspace(): Promise<void> {
    await this.lockButton.click();
  }
}
