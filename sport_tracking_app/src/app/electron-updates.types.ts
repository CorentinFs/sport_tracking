export type UpdatePhase =
  | 'initializing'
  | 'idle'
  | 'unavailable'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'downloaded'
  | 'installing'
  | 'up-to-date'
  | 'error';

export interface UpdateStatus {
  phase: UpdatePhase;
  version?: string;
  percent?: number;
  message?: string;
}

export interface UpdateAppInfo {
  version: string;
  packaged: boolean;
}

export interface UpdateBridge {
  getInfo(): Promise<UpdateAppInfo>;
  check(): Promise<void>;
  download(): Promise<void>;
  install(): Promise<void>;
  onStatus(listener: (status: UpdateStatus) => void): () => void;
}

declare global {
  interface Window {
    sportTracking?: {
      updates: UpdateBridge;
    };
  }
}
