import { isPlatformBrowser } from '@angular/common';
import { DestroyRef, Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import type { UpdateBridge, UpdateStatus } from './electron-updates.types';

@Injectable({ providedIn: 'root' })
export class UpdateService {
  readonly status = signal<UpdateStatus>({ phase: 'initializing' });
  readonly version = signal('');
  readonly supported = signal(false);
  readonly isBusy = computed(() =>
    ['initializing', 'checking', 'downloading', 'installing'].includes(this.status().phase),
  );
  readonly statusMessage = computed(() => {
    const status = this.status();
    switch (status.phase) {
      case 'initializing':
        return 'Chargement des informations de version…';
      case 'idle':
        return `Version installée : ${this.version()}.`;
      case 'unavailable':
        return 'Les mises à jour sont disponibles uniquement dans l’application installée.';
      case 'checking':
        return 'Recherche de mises à jour…';
      case 'available':
        return `La version ${status.version ?? 'disponible'} peut être téléchargée.`;
      case 'downloading':
        return `Téléchargement en cours : ${Math.round(status.percent ?? 0)} %.`;
      case 'downloaded':
        return `La version ${status.version ?? ''} est prête à être installée.`;
      case 'installing':
        return 'Fermeture de l’application et installation…';
      case 'up-to-date':
        return 'L’application est à jour.';
      case 'error':
        return `Échec de la mise à jour : ${status.message ?? 'erreur inconnue'}`;
    }
  });

  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private bridge: UpdateBridge | null = null;

  constructor() {
    if (!isPlatformBrowser(this.platformId)) return;

    this.bridge = window.sportTracking?.updates ?? null;
    if (!this.bridge) {
      this.status.set({ phase: 'unavailable' });
      return;
    }

    this.destroyRef.onDestroy(this.bridge.onStatus((status) => this.status.set(status)));
    void this.loadAppInfo();
  }

  async checkForUpdates(): Promise<void> {
    const bridge = this.getSupportedBridge();
    if (!bridge) return;
    this.status.set({ phase: 'checking' });
    try {
      await bridge.check();
    } catch (error) {
      this.setError(error);
    }
  }

  async downloadUpdate(): Promise<void> {
    const bridge = this.getSupportedBridge();
    if (!bridge) return;
    this.status.set({ phase: 'downloading', percent: 0 });
    try {
      await bridge.download();
    } catch (error) {
      this.setError(error);
    }
  }

  async installUpdate(): Promise<void> {
    const bridge = this.getSupportedBridge();
    if (!bridge) return;
    this.status.set({ phase: 'installing' });
    try {
      await bridge.install();
    } catch (error) {
      this.setError(error);
    }
  }

  private async loadAppInfo(): Promise<void> {
    const bridge = this.bridge;
    if (!bridge) return;

    try {
      const info = await bridge.getInfo();
      this.version.set(info.version);
      this.supported.set(info.packaged);
      this.status.set({ phase: info.packaged ? 'idle' : 'unavailable' });
    } catch (error) {
      this.setError(error);
    }
  }

  private getSupportedBridge(): UpdateBridge | null {
    if (this.bridge && this.supported()) return this.bridge;
    this.setError(new Error('Les mises à jour ne sont pas disponibles dans cet environnement.'));
    return null;
  }

  private setError(error: unknown): void {
    this.status.set({
      phase: 'error',
      message: error instanceof Error ? error.message : String(error),
    });
  }
}
