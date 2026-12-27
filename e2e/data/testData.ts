import type { CanvasSnapshot } from '../types';

let counter = 0;

export function uniqueName(prefix: string): string {
  counter += 1;
  return `${prefix} ${Date.now().toString(36).slice(-4)}-${counter}`;
}

export const SEED_PAGE_NAMES = {
  studio: 'Project Hub Studio',
  document: 'Engineering Handbook',
  stickyNotes: 'Quick Capture Notes',
  webTable: 'Tooling & Stack DB',
  kanban: 'Nexa Roadmap Board',
  flowchart: 'Quality Architecture',
  dotGraph: 'Idea Constellation',
} as const;

export function buildImportableSnapshot(pageTitle: string): CanvasSnapshot {
  const now = Date.now();
  return {
    activePageId: 'home',
    updatedAt: now,
    updatedBy: 'e2e-suite',
    nodes: [],
    edges: [],
    pages: [
      {
        id: `page-imported-${now}`,
        name: pageTitle,
        kind: 'text',
        status: 'done',
        pinned: true,
        description: 'Imported via Electron native open-json IPC roundtrip test',
        nodes: [],
        edges: [],
        richText: {
          align: 'left',
          markdown: `# ${pageTitle}\n\nVerified end-to-end JSON import.`,
        },
        updatedAt: now,
      },
    ],
  };
}
