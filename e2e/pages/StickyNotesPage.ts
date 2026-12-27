import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class StickyNotesPage extends BasePage {
  readonly addNoteButton: Locator;
  readonly filterInput: Locator;
  readonly allColorsButton: Locator;
  readonly noteCards: Locator;

  constructor(page: Page) {
    super(page);
    this.addNoteButton = page.getByRole('button', { name: 'Add Note' });
    this.filterInput = page.getByPlaceholder('Filter sticky notes...');
    this.allColorsButton = page.getByRole('button', { name: /^All \(\d+\)$/ });
    this.noteCards = page.locator('div.grid > div.rounded-2xl');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.addNoteButton).toBeVisible();
    await expect(this.filterInput).toBeVisible();
  }

  async addNote(): Promise<void> {
    await this.addNoteButton.click();
  }

  cardAt(index: number): Locator {
    return this.noteCards.nth(index);
  }

  async editNote(
    index: number,
    fields: { title?: string; content?: string; tags?: string },
  ): Promise<void> {
    const card = this.cardAt(index);
    if (fields.title !== undefined) {
      await card.getByPlaceholder('Note title').fill(fields.title);
    }
    if (fields.content !== undefined) {
      await card.getByPlaceholder('Write your note...').fill(fields.content);
    }
    if (fields.tags !== undefined) {
      await card.getByPlaceholder('tags, comma-separated').fill(fields.tags);
    }
  }

  async togglePin(index: number): Promise<void> {
    await this.cardAt(index)
      .locator('button[title="Pin note"], button[title="Unpin"]')
      .click();
  }

  async duplicateNote(index: number): Promise<void> {
    await this.cardAt(index).getByTitle('Duplicate note').click();
  }

  async deleteNote(index: number, confirm: 'accept' | 'dismiss' = 'accept'): Promise<string> {
    return this.withBrowserDialog(async () => {
      await this.cardAt(index).getByTitle('Delete note').click();
    }, confirm);
  }

  async filterByColorLabel(colorLabel: string): Promise<void> {
    await this.page
      .locator('div')
      .filter({ has: this.filterInput })
      .getByTitle(colorLabel)
      .first()
      .click();
  }

  async setCardColor(index: number, colorLabel: string): Promise<void> {
    await this.cardAt(index).getByTitle(colorLabel).click();
  }
}
