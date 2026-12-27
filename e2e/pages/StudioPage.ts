import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export type StudioBlockButtonLabel =
  | 'Heading'
  | 'Text'
  | 'Checklist'
  | 'Callout'
  | 'Code'
  | 'Anchor Link'
  | 'Sticky Note'
  | 'Table'
  | 'Kanban'
  | 'Page Link'
  | 'Divider';

export class StudioPage extends BasePage {
  readonly blockCanvas: Locator;
  readonly blocks: Locator;

  constructor(page: Page) {
    super(page);
    this.blockCanvas = page.locator('div.max-w-4xl');
    this.blocks = this.blockCanvas.locator('> div.group');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page.getByText('+ Add')).toBeVisible();
  }

  addBlockButton(label: StudioBlockButtonLabel): Locator {
    return this.page
      .locator('div')
      .filter({ hasText: '+ Add' })
      .getByRole('button', { name: label, exact: true })
      .first();
  }

  async addBlock(label: StudioBlockButtonLabel): Promise<void> {
    await this.addBlockButton(label).click();
  }

  blockAt(index: number): Locator {
    return this.blocks.nth(index);
  }

  async getBlockCount(): Promise<number> {
    return this.blocks.count();
  }

  async moveBlockUp(index: number): Promise<void> {
    const blk = this.blockAt(index);
    await blk.hover();
    await blk.getByTitle('Move up').click();
  }

  async moveBlockDown(index: number): Promise<void> {
    const blk = this.blockAt(index);
    await blk.hover();
    await blk.getByTitle('Move down').click();
  }

  async duplicateBlock(index: number): Promise<void> {
    const blk = this.blockAt(index);
    await blk.hover();
    await blk.getByTitle('Duplicate block').click();
  }

  async deleteBlock(index: number, confirm: 'accept' | 'dismiss' = 'accept'): Promise<string> {
    const blk = this.blockAt(index);
    await blk.hover();
    return this.withBrowserDialog(async () => {
      await blk.getByTitle('Delete block').click();
    }, confirm);
  }
}
