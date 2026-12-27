import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { E2E_CONFIG } from '../config/env';
import { ArchivePage } from '../pages/ArchivePage';
import { CanvasPage } from '../pages/CanvasPage';
import { DocumentPage } from '../pages/DocumentPage';
import { HomePage } from '../pages/HomePage';
import { KanbanPage } from '../pages/KanbanPage';
import { LockScreenPage } from '../pages/LockScreenPage';
import { SaveDraftModal } from '../pages/SaveDraftModal';
import { SettingsPage } from '../pages/SettingsPage';
import { SidebarComponent } from '../pages/SidebarComponent';
import { StickyNotesPage } from '../pages/StickyNotesPage';
import { StudioPage } from '../pages/StudioPage';
import { SyncModal } from '../pages/SyncModal';
import { TrashPage } from '../pages/TrashPage';
import { WebTablePage } from '../pages/WebTablePage';
import { electronTest } from './electron.fixture';

export interface NexaPageFixtures {
  /** Raw window on first launch (PIN not set up yet) */
  lockPage: LockScreenPage;
  /** Unlocks the app via PIN setup and returns the active Page */
  unlockedWindow: Page;
  homePage: HomePage;
  sidebar: SidebarComponent;
  saveDraftModal: SaveDraftModal;
  syncModal: SyncModal;
  studioPage: StudioPage;
  documentPage: DocumentPage;
  stickyNotesPage: StickyNotesPage;
  webTablePage: WebTablePage;
  kanbanPage: KanbanPage;
  canvasPage: CanvasPage;
  archivePage: ArchivePage;
  trashPage: TrashPage;
  settingsPage: SettingsPage;
}

export const test = electronTest.extend<NexaPageFixtures>({
  lockPage: async ({ window }, use) => {
    await use(new LockScreenPage(window));
  },

  unlockedWindow: async ({ window, lockPage }, use) => {
    await lockPage.setupPinAndUnlock(E2E_CONFIG.defaultPin);
    await use(window);
  },

  homePage: async ({ unlockedWindow }, use) => {
    await use(new HomePage(unlockedWindow));
  },

  sidebar: async ({ unlockedWindow }, use) => {
    await use(new SidebarComponent(unlockedWindow));
  },

  saveDraftModal: async ({ unlockedWindow }, use) => {
    await use(new SaveDraftModal(unlockedWindow));
  },

  syncModal: async ({ unlockedWindow }, use) => {
    await use(new SyncModal(unlockedWindow));
  },

  studioPage: async ({ unlockedWindow }, use) => {
    await use(new StudioPage(unlockedWindow));
  },

  documentPage: async ({ unlockedWindow }, use) => {
    await use(new DocumentPage(unlockedWindow));
  },

  stickyNotesPage: async ({ unlockedWindow }, use) => {
    await use(new StickyNotesPage(unlockedWindow));
  },

  webTablePage: async ({ unlockedWindow }, use) => {
    await use(new WebTablePage(unlockedWindow));
  },

  kanbanPage: async ({ unlockedWindow }, use) => {
    await use(new KanbanPage(unlockedWindow));
  },

  canvasPage: async ({ unlockedWindow }, use) => {
    await use(new CanvasPage(unlockedWindow));
  },

  archivePage: async ({ unlockedWindow }, use) => {
    await use(new ArchivePage(unlockedWindow));
  },

  trashPage: async ({ unlockedWindow }, use) => {
    await use(new TrashPage(unlockedWindow));
  },

  settingsPage: async ({ unlockedWindow }, use) => {
    await use(new SettingsPage(unlockedWindow));
  },
});

export { expect };
