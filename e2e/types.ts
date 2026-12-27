export type PageStatus = 'draft' | 'in-progress' | 'review' | 'done';

export type DbColumnType = 'text' | 'number' | 'select' | 'checkbox' | 'date' | 'url';

export type KanbanPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface CanvasSnapshot {
  pages?: Array<Record<string, unknown>>;
  trashedPages?: Array<Record<string, unknown>>;
  activePageId?: string;
  nodes: Array<Record<string, unknown>>;
  edges: Array<Record<string, unknown>>;
  updatedAt: number;
  updatedBy: string;
}

export interface ElectronNexaBridge {
  isElectron: true;
  platform: string;
  startWifiHost: (options: Record<string, unknown>) => Promise<Record<string, unknown>>;
  stopWifiHost: () => Promise<Record<string, unknown>>;
  getWifiHostInfo: () => Promise<Record<string, unknown>>;
  broadcastWifiSnapshot: (snapshot: CanvasSnapshot) => Promise<void>;
  onWifiSnapshot: (callback: (snapshot: CanvasSnapshot) => void) => () => void;
  onWifiHostStatus: (callback: (info: Record<string, unknown>) => void) => () => void;
  saveJsonFile: (defaultName: string, content: string) => Promise<boolean>;
  saveDataUrlFile?: (defaultName: string, dataUrl: string) => Promise<boolean>;
  openJsonFile: () => Promise<string | null>;
  isFullscreen?: () => Promise<boolean>;
  onFullscreenChange?: (callback: (fullscreen: boolean) => void) => () => void;
  canUseTouchId?: () => Promise<boolean>;
  promptTouchId?: (reason?: string) => Promise<boolean | { ok: boolean; error?: string }>;
}

declare global {
  interface Window {
    nexaElectron?: ElectronNexaBridge;
  }
}
