import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export type FlowchartToolLabel =
  | 'Start/End'
  | 'Process'
  | 'Decision'
  | 'I/O'
  | 'DB'
  | 'Doc'
  | 'Dot'
  | 'Text';

export class CanvasPage extends BasePage {
  readonly toolbar: Locator;
  readonly homeButton: Locator;
  readonly pagesToggleButton: Locator;
  readonly searchButton: Locator;
  readonly syncButton: Locator;
  readonly exportButton: Locator;
  readonly importButton: Locator;
  readonly resetButton: Locator;
  readonly reactFlowPane: Locator;
  readonly flowNodes: Locator;
  readonly flowEdges: Locator;
  readonly drawer: Locator;
  readonly searchModalInput: Locator;

  constructor(page: Page) {
    super(page);
    this.toolbar = page.locator('header.nexa-canvas-toolbar');
    this.homeButton = this.toolbar.getByTitle('Home');
    this.pagesToggleButton = this.toolbar.getByTitle('Switch or create pages');
    this.searchButton = this.toolbar.getByTitle('Search nodes (Cmd/Ctrl + K)');
    this.syncButton = this.toolbar.getByTitle('Sync Settings (Firebase & Local Wi-Fi)');
    this.exportButton = this.toolbar.getByTitle('Export JSON');
    this.importButton = this.toolbar.getByTitle('Import JSON');
    this.resetButton = this.toolbar.getByTitle('Reset to default flow');
    this.reactFlowPane = page.locator('.react-flow__pane');
    this.flowNodes = page.locator('.react-flow__node');
    this.flowEdges = page.locator('.react-flow__edge');
    this.drawer = page.locator('aside').filter({
      has: page.getByRole('button', { name: 'Close panel' }),
    });
    this.searchModalInput = page.getByPlaceholder('Jump to node by title or description...');
  }

  async expectFlowchartLoaded(): Promise<void> {
    await expect(this.toolbar).toBeVisible();
    await expect(this.toolbar.getByRole('button', { name: 'Process' })).toBeVisible();
    await expect(this.reactFlowPane).toBeVisible();
  }

  async expectDotGraphLoaded(): Promise<void> {
    await expect(this.toolbar).toBeVisible();
    await expect(this.toolbar.getByRole('button', { name: 'Add Dot' })).toBeVisible();
    await expect(this.reactFlowPane).toBeVisible();
  }

  async goHomeFromCanvas(): Promise<void> {
    await this.homeButton.click();
  }

  async addFlowchartNode(label: FlowchartToolLabel): Promise<void> {
    await this.toolbar.getByRole('button', { name: label, exact: true }).click();
  }

  async addDotFromToolbar(): Promise<void> {
    await this.toolbar.getByRole('button', { name: 'Add Dot', exact: true }).click();
  }

  async addTextNodeFromToolbar(): Promise<void> {
    await this.toolbar.getByRole('button', { name: 'Text', exact: true }).click();
  }

  async doubleClickDotGraphPane(offsetX = 240, offsetY = 240): Promise<void> {
    const box = await this.reactFlowPane.boundingBox();
    if (!box) throw new Error('ReactFlow pane bounding box not available');
    await this.page.mouse.dblclick(box.x + offsetX, box.y + offsetY);
  }

  nodeByText(text: string): Locator {
    return this.flowNodes.filter({ hasText: text }).first();
  }

  async selectNodeByText(text: string): Promise<void> {
    await this.nodeByText(text).click({ force: true });
    await expect(this.drawer).toBeVisible();
  }

  async switchDrawerMode(mode: 'view' | 'edit'): Promise<void> {
    const label = mode === 'view' ? 'View' : 'Edit';
    await this.drawer.getByRole('button', { name: label, exact: true }).click();
  }

  async editDrawerFields(fields: {
    title?: string;
    summary?: string;
    description?: string;
    variantLabel?: string;
  }): Promise<void> {
    await this.switchDrawerMode('edit');
    if (fields.title !== undefined) {
      await this.drawer
        .locator('div')
        .filter({ has: this.page.locator('label', { hasText: /^Title$/ }) })
        .locator('input')
        .first()
        .fill(fields.title);
    }
    if (fields.summary !== undefined) {
      await this.drawer.getByPlaceholder('Optional concise label').fill(fields.summary);
    }
    if (fields.variantLabel !== undefined) {
      await this.drawer.getByRole('button', { name: fields.variantLabel, exact: true }).click();
    }
    if (fields.description !== undefined) {
      await this.drawer
        .getByPlaceholder('Document responsibilities, flows, SLAs, or notes...')
        .fill(fields.description);
    }
  }

  async addDrawerTable(title: string, firstCellValue: string): Promise<void> {
    await this.switchDrawerMode('edit');
    await this.drawer.getByRole('button', { name: 'Add Table' }).click();
    const titleInput = this.drawer.getByPlaceholder('Table title').last();
    await titleInput.fill(title);
    const firstBodyCell = this.drawer.locator('table tbody tr').first().locator('input').first();
    await firstBodyCell.fill(firstCellValue);
  }

  async addDrawerLink(label: string, url: string): Promise<void> {
    await this.switchDrawerMode('edit');
    await this.drawer.getByPlaceholder('Link label').fill(label);
    await this.drawer.getByPlaceholder('https://...').last().fill(url);
    await this.drawer.getByTitle('Add link').click();
  }

  async duplicateSelectedNode(): Promise<void> {
    await this.drawer.getByRole('button', { name: 'Duplicate' }).click();
  }

  async deleteSelectedNode(): Promise<void> {
    await this.drawer.getByRole('button', { name: 'Delete', exact: true }).click();
    await this.drawer.getByRole('button', { name: 'Confirm Delete' }).click();
    await expect(this.drawer).toBeHidden();
  }

  async closeDrawer(): Promise<void> {
    await this.drawer.getByRole('button', { name: 'Close panel' }).click();
    await expect(this.drawer).toBeHidden();
  }

  async openSearchModalViaButton(): Promise<void> {
    await this.searchButton.click();
    await expect(this.searchModalInput).toBeVisible();
  }

  async openSearchModalViaShortcut(): Promise<void> {
    await this.pressShortcut('k');
    await expect(this.searchModalInput).toBeVisible();
  }

  async jumpToNodeViaSearch(query: string): Promise<void> {
    await this.openSearchModalViaButton();
    await this.searchModalInput.fill(query);
    await this.searchModalInput.press('Enter');
    await expect(this.searchModalInput).toBeHidden();
    await expect(this.drawer).toBeVisible();
  }

  async resetFlowchart(confirm: 'accept' | 'dismiss' = 'accept'): Promise<string> {
    return this.withBrowserDialog(async () => {
      await this.resetButton.click();
    }, confirm);
  }
}
