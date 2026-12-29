import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { ChartsPage } from './pages/charts/charts-page';
import { FreeViewPage } from './pages/free-view/free-view-page';
import { HomePage } from './pages/home/home-page';
import { SettingsPage } from './pages/settings/settings-page';
import { ProfileDialog } from './shared/profile-dialog/profile-dialog';
import { Sidebar } from './layout/sidebar/sidebar';
import { Topbar } from './layout/topbar/topbar';
import { NavigationItem, ViewId } from './app.types';
import { Utilisateur, UtilisateurApiService } from './utilisateur-api.service';

@Component({
  imports: [Sidebar, Topbar, HomePage, ChartsPage, FreeViewPage, SettingsPage, ProfileDialog],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
  encapsulation: ViewEncapsulation.None,
})
export class App {
  protected readonly navigation: ReadonlyArray<NavigationItem> = [
    { id: 'home', label: 'Accueil', initial: 'A' },
    { id: 'charts', label: 'Graphiques / résumé', initial: 'G' },
    { id: 'free', label: 'Vue libre', initial: 'V' },
    { id: 'settings', label: 'Paramètres', initial: 'P' },
  ];

  protected readonly activeView = signal<ViewId>('home');
  protected readonly selectedHomeDate = signal<string | null>(null);
  protected readonly activeViewLabel = computed(
    () => this.navigation.find((item) => item.id === this.activeView())?.label ?? 'Accueil',
  );
  protected readonly users = signal<Utilisateur[]>([]);
  protected readonly activeUserId = signal<number | null>(null);
  protected readonly activeUser = computed(
    () => this.users().find((user) => user.id === this.activeUserId()) ?? null,
  );
  protected readonly loadingUsers = signal(false);
  protected readonly usersError = signal('');
  protected readonly createProfileOpen = signal(false);

  private readonly platformId = inject(PLATFORM_ID);
  private readonly utilisateurApi = inject(UtilisateurApiService);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.loadUsers();
    }
  }

  protected setActiveView(view: ViewId): void {
    if (view === 'home') {
      this.selectedHomeDate.set(null);
    }
    this.activeView.set(view);
  }

  protected openHomeDate(date: string): void {
    this.selectedHomeDate.set(date);
    this.activeView.set('home');
  }

  protected loadUsers(): void {
    this.loadingUsers.set(true);
    this.usersError.set('');

    this.utilisateurApi
      .findAll()
      .pipe(finalize(() => this.loadingUsers.set(false)))
      .subscribe({
        next: (users) => {
          this.users.set(users);
          if (!users.some((user) => user.id === this.activeUserId())) {
            this.activeUserId.set(users[0]?.id ?? null);
          }
        },
        error: (error: unknown) => {
          const status = this.utilisateurApi.getHttpStatus(error);
          this.usersError.set(
            status === 0
              ? 'Impossible de joindre le serveur local. Vérifiez qu’il est démarré, puis réessayez.'
              : status === null
                ? 'Une erreur inattendue a empêché le chargement des profils.'
                : `Impossible de charger les profils (erreur HTTP ${status}).`,
          );
        },
      });
  }

  protected openCreateProfile(): void {
    this.createProfileOpen.set(true);
  }

  protected closeCreateProfile(): void {
    this.createProfileOpen.set(false);
  }

  protected onProfileCreated(user: Utilisateur): void {
    this.users.update((users) => [...users, user]);
    this.activeUserId.set(user.id);
    this.createProfileOpen.set(false);
  }
}
