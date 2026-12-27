import { expect, type Locator, type Page } from '@playwright/test';
import type { KanbanPriority } from '../types';
import { BasePage } from './BasePage';

export class KanbanPage extends BasePage {
  readonly addColumnButton: Locator;
  readonly columns: Locator;
  readonly cardModal: Locator;

  constructor(page: Page) {
    super(page);
    this.addColumnButton = page.locator('header').getByRole('button', { name: 'Column' });
    this.columns = page.locator('div.min-w-max > div');
    this.cardModal = page.locator('div.fixed.inset-0.z-40');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.addColumnButton).toBeVisible();
    await expect(this.columns.first()).toBeVisible();
  }

  columnByTitle(title: string): Locator {
    return this.columns.filter({
      has: this.page.locator(`input[value="${title}"]`),
    });
  }

  columnAt(index: number): Locator {
    return this.columns.nth(index);
  }

  async addColumn(title?: string): Promise<number> {
    const before = await this.columns.count();
    await this.addColumnButton.click();
    await expect(this.columns).toHaveCount(before + 1);
    if (title) {
      await this.columnAt(before).locator('input').first().fill(title);
    }
    return before;
  }

  async deleteColumn(index: number, confirm: 'accept' | 'dismiss' = 'accept'): Promise<string> {
    return this.withBrowserDialog(async () => {
      await this.columnAt(index).getByTitle('Delete column').click();
    }, confirm);
  }

  async addCardInColumn(columnIndex: number): Promise<void> {
    await this.columnAt(columnIndex).getByRole('button', { name: 'Add Card' }).click();
    await expect(this.cardModal).toBeVisible();
  }

  async editOpenCard(fields: {
    title?: string;
    columnLabel?: string;
    priority?: KanbanPriority;
    dueDate?: string;
    description?: string;
    tags?: string;
    checklistItems?: string[];
  }): Promise<void> {
    await expect(this.cardModal).toBeVisible();
    if (fields.title !== undefined) {
      await this.cardModal.locator('input').first().fill(fields.title);
    }
    if (fields.columnLabel !== undefined) {
      await this.cardModal.locator('select').nth(0).selectOption({ label: fields.columnLabel });
    }
    if (fields.priority !== undefined) {
      await this.cardModal.locator('select').nth(1).selectOption(fields.priority);
    }
    if (fields.dueDate !== undefined) {
      await this.cardModal.locator('input[type="date"]').fill(fields.dueDate);
    }
    if (fields.description !== undefined) {
      await this.cardModal.locator('textarea').fill(fields.description);
    }
    if (fields.tags !== undefined) {
      await this.cardModal.getByPlaceholder('design, qa, android').fill(fields.tags);
    }
    if (fields.checklistItems) {
      const checkInput = this.cardModal.getByPlaceholder('Add checklist item...');
      for (const item of fields.checklistItems) {
        await checkInput.fill(item);
        await this.cardModal.getByRole('button', { name: 'Add', exact: true }).click();
      }
    }
  }

  async closeCardModal(): Promise<void> {
    await this.cardModal.getByRole('button', { name: 'Done' }).click();
    await expect(this.cardModal).toBeHidden();
  }

  async deleteOpenCard(confirm: 'accept' | 'dismiss' = 'accept'): Promise<string> {
    return this.withBrowserDialog(async () => {
      await this.cardModal.getByRole('button', { name: 'Delete Card' }).click();
    }, confirm);
  }

  async openCardByTitle(title: string): Promise<void> {
    await this.page.locator('div[draggable="true"]').filter({ hasText: title }).first().click();
    await expect(this.cardModal).toBeVisible();
  }

  async dragCardToColumn(cardTitle: string, targetColumnIndex: number): Promise<void> {
    const card = this.page.locator('div[draggable="true"]').filter({ hasText: cardTitle }).first();
    const targetCol = this.columnAt(targetColumnIndex);
    const dataTransfer = await this.page.evaluateHandle(() => new DataTransfer());
    await card.dispatchEvent('dragstart', { dataTransfer });
    await targetCol.dispatchEvent('dragover', { dataTransfer });
    await targetCol.dispatchEvent('drop', { dataTransfer });
    await card.dispatchEvent('dragend', { dataTransfer });
    await dataTransfer.dispose();
  }
}
