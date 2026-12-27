import { SEED_PAGE_NAMES, uniqueName } from '../data/testData';
import { expect, test } from '../fixtures/pages.fixture';

test.describe('Flow Chart Canvas Page', { tag: ['@flowchart', '@pages', '@regression'] }, () => {
  test(
    'opens seed Flowchart, jumps via Quick Search (Cmd/Ctrl+K), and inspects Node Detail Drawer',
    { tag: ['@smoke'] },
    async ({ homePage, canvasPage }) => {
      await homePage.openPageFromAllPages(SEED_PAGE_NAMES.flowchart);
      await canvasPage.expectFlowchartLoaded();

      // Seed flowchart renders multiple nodes and edges
      const nodeCount = await canvasPage.flowNodes.count();
      expect(nodeCount).toBeGreaterThanOrEqual(3);

      // Open Quick Search via keyboard shortcut and jump to first matching node
      await canvasPage.openSearchModalViaShortcut();
      await canvasPage.searchModalInput.fill('Jira');
      await canvasPage.searchModalInput.press('Enter');

      // NodeDetailDrawer opens in View mode
      await expect(canvasPage.drawer).toBeVisible();
      await expect(canvasPage.drawer.locator('h2')).toContainText(/Jira/i);

      await canvasPage.closeDrawer();
    },
  );

  test('creates a new Flowchart, adds shapes, edits drawer details/tables/links, duplicates & deletes nodes', async ({
    homePage,
    canvasPage,
  }) => {
    const flowName = uniqueName('CI Pipeline Flow');
    await homePage.createNewPage('Flow Chart');
    await canvasPage.expectFlowchartLoaded();
    await canvasPage.saveDraftIfVisible();

    // Blank flowchart starts empty; add multiple shape variants
    await canvasPage.addFlowchartNode('Start/End');
    await canvasPage.addFlowchartNode('Process');
    await canvasPage.addFlowchartNode('Decision');
    await canvasPage.addFlowchartNode('DB');
    await expect(canvasPage.flowNodes).toHaveCount(4);

    // Adding a node auto-selects it and opens the NodeDetailDrawer
    await expect(canvasPage.drawer).toBeVisible();

    await canvasPage.editDrawerFields({
      title: 'Postgres Primary',
      summary: 'RDS Aurora',
      description: 'Stores workspace snapshots and audit logs.',
    });
    await canvasPage.addDrawerTable('SLA Targets', '99.99%');
    await canvasPage.addDrawerLink('Runbook', 'https://example.com/runbook');

    // Switch back to View mode and verify all rendered details
    await canvasPage.switchDrawerMode('view');
    await expect(canvasPage.drawer).toContainText('Postgres Primary');
    await expect(canvasPage.drawer).toContainText('RDS Aurora');
    await expect(canvasPage.drawer).toContainText('Stores workspace snapshots and audit logs.');
    await expect(canvasPage.drawer).toContainText('SLA Targets');
    await expect(canvasPage.drawer).toContainText('99.99%');
    await expect(canvasPage.drawer.getByRole('link', { name: 'Runbook' })).toBeVisible();

    // Duplicate the node -> 5 nodes
    await canvasPage.duplicateSelectedNode();
    await expect(canvasPage.flowNodes).toHaveCount(5);

    // Delete the selected duplicate -> back to 4 nodes
    await canvasPage.deleteSelectedNode();
    await expect(canvasPage.flowNodes).toHaveCount(4);

    // Verify status change works from Canvas toolbar
    await canvasPage.setPageStatus('review');
    await expect(canvasPage.statusSelect).toHaveValue('review');

    // Verify Reset dialog respects dismiss vs accept
    await canvasPage.resetFlowchart('dismiss');
    await expect(canvasPage.flowNodes).toHaveCount(4);

    await canvasPage.resetFlowchart('accept');
    // Fit view so React Flow's `onlyRenderVisibleElements` renders all reset nodes
    await canvasPage.page.locator('.react-flow__controls-fitview').click();
    await expect
      .poll(async () => canvasPage.flowNodes.count(), { timeout: 5_000 })
      .toBeGreaterThan(4);

    // Return Home cleanly
    await canvasPage.goHomeFromCanvas();
    await homePage.expectVisible();
    void flowName;
  });
});
