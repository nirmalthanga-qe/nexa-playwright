import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class DocumentPage extends BasePage {
  readonly editorTextarea: Locator;
  readonly editModeButton: Locator;
  readonly splitModeButton: Locator;
  readonly readModeButton: Locator;
  readonly undoButton: Locator;
  readonly redoButton: Locator;
  readonly previewContainer: Locator;

  constructor(page: Page) {
    super(page);
    this.editorTextarea = page.locator('textarea');
    this.editModeButton = page.locator('header').getByRole('button', { name: 'Edit' });
    this.splitModeButton = page.locator('header').getByRole('button', { name: 'Split' });
    this.readModeButton = page.locator('header').getByRole('button', { name: 'Read' });
    this.undoButton = page.getByTitle('Undo (⌘/Ctrl + Z)');
    this.redoButton = page.getByTitle('Redo (⌘/Ctrl + Shift + Z)');
    this.previewContainer = page.locator('div.max-w-3xl');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.splitModeButton).toBeVisible();
  }

  async setViewMode(mode: 'edit' | 'split' | 'read'): Promise<void> {
    if (mode === 'edit') await this.editModeButton.click();
    else if (mode === 'split') await this.splitModeButton.click();
    else await this.readModeButton.click();
  }

  async setMarkdown(content: string): Promise<void> {
    await this.editorTextarea.fill(content);
  }

  async clickFormatButton(title: string): Promise<void> {
    await this.page.getByTitle(title).click();
  }

  async togglePreviewCheckbox(labelText: string): Promise<void> {
    await this.previewContainer
      .locator('label')
      .filter({ hasText: labelText })
      .locator('input[type="checkbox"]')
      .click();
  }
}
