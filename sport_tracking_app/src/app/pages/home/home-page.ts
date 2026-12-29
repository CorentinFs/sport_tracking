import {
  Component,
  DestroyRef,
  OnChanges,
  SimpleChanges,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, catchError, finalize, forkJoin, of, throwError } from 'rxjs';
import { TrainingMonth } from './training-month';
import {
  FrequenceCardiaqueDataPoint,
  MetriqueApiService,
  VfcDataPoint,
} from '../../metrique-api.service';

@Component({
  selector: 'app-home-page',
  imports: [TrainingMonth],
  templateUrl: './home-page.html',
})
export class HomePage implements OnChanges {
  readonly profileName = input<string | null>(null);
  readonly userId = input<number | null>(null);
  readonly selectedDate = input<string | null>(null);

  protected readonly loading = signal(false);
  protected readonly loadError = signal('');
  protected readonly syncError = signal('');
  protected readonly dailySyncing = signal(false);
  protected readonly activitiesSyncing = signal(false);
  protected readonly dailyAlreadySynced = signal(false);
  protected readonly activitiesAlreadySynced = signal(false);
  protected readonly dataDate = signal('');
  protected readonly sleepScore = signal<number | null>(null);
  protected readonly minHeartRate = signal<number | null>(null);
  protected readonly restingHeartRate = signal<number | null>(null);
  protected readonly nightlyHrv = signal<number | null>(null);
  protected readonly weeklyHrv = signal<number | null>(null);
  protected readonly hrvStatus = signal<string | null>(null);
  protected readonly monthlyRefreshKey = signal(0);

  private readonly metriqueApi = inject(MetriqueApiService);
  private readonly destroyRef = inject(DestroyRef);
  private metricsRequest?: Subscription;
  private dailySyncRequest?: Subscription;
  private activitiesSyncRequest?: Subscription;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['userId']) {
      this.dailySyncRequest?.unsubscribe();
      this.activitiesSyncRequest?.unsubscribe();
      this.dailySyncing.set(false);
      this.activitiesSyncing.set(false);
      this.dailyAlreadySynced.set(false);
      this.activitiesAlreadySynced.set(false);
      this.syncError.set('');
    }
    this.loadMetrics();
  }

  protected retry(): void {
    this.loadMetrics();
  }

  protected canSyncDailyMetrics(): boolean {
    const selectedDate = this.selectedDate();
    return selectedDate === null || selectedDate === this.formatDate(new Date());
  }

  protected syncDailyMetrics(): void {
    const userId = this.userId();
    const today = this.formatDate(new Date());
    if (
      userId === null
      || !this.canSyncDailyMetrics()
      || this.dailySyncing()
      || this.dailyAlreadySynced()
    ) {
      return;
    }

    this.syncError.set('');
    this.dailySyncing.set(true);
    this.dailySyncRequest = this.metriqueApi
      .syncDailyMetrics(userId, today)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.dailySyncing.set(false)),
      )
      .subscribe({
        next: () => {
          this.dailyAlreadySynced.set(true);
          this.loadMetrics();
        },
        error: (error: unknown) => {
          if (this.metriqueApi.getHttpStatus(error) === 409) {
            this.dailyAlreadySynced.set(true);
          } else {
            this.syncError.set(this.formatSyncError(error));
          }
          this.loadMetrics();
        },
      });
  }

  protected syncActivities(): void {
    const userId = this.userId();
    if (userId === null || this.activitiesSyncing() || this.activitiesAlreadySynced()) {
      return;
    }

    this.syncError.set('');
    this.activitiesSyncing.set(true);
    this.activitiesSyncRequest = this.metriqueApi
      .syncActivities(userId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.activitiesSyncing.set(false)),
      )
      .subscribe({
        next: () => {
          this.monthlyRefreshKey.update((value) => value + 1);
          this.loadMetrics();
        },
        error: (error: unknown) => {
          if (this.metriqueApi.getHttpStatus(error) === 409) {
            this.activitiesAlreadySynced.set(true);
          } else {
            this.syncError.set(this.formatSyncError(error));
          }
          this.loadMetrics();
        },
      });
  }

  protected formattedDataDate(): string {
    if (!this.dataDate()) {
      return '';
    }

    const [year, month, day] = this.dataDate().split('-').map(Number);
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(
      new Date(year, month - 1, day),
    );
  }

  protected formattedHrvStatus(): string {
    switch (this.hrvStatus()?.toUpperCase()) {
      case 'BALANCED':
        return 'Équilibrée';
      case 'UNBALANCED':
        return 'Déséquilibrée';
      case 'LOW':
        return 'Basse';
      case 'POOR':
        return 'Très basse';
      default:
        return this.hrvStatus()?.replaceAll('_', ' ') ?? '—';
    }
  }

  private loadMetrics(): void {
    this.metricsRequest?.unsubscribe();
    const userId = this.userId();
    this.loadError.set('');
    this.sleepScore.set(null);
    this.minHeartRate.set(null);
    this.restingHeartRate.set(null);
    this.nightlyHrv.set(null);
    this.weeklyHrv.set(null);
    this.hrvStatus.set(null);
    this.dataDate.set('');

    if (userId === null) {
      this.loading.set(false);
      return;
    }

    const today = this.selectedDate() ?? this.formatDate(new Date());
    const weekStart = new Date(`${today}T00:00:00`);
    weekStart.setDate(weekStart.getDate() - 6);
    const dateDebut = this.formatDate(weekStart);

    this.loading.set(true);
    this.metricsRequest = forkJoin({
      sleepScore: this.metriqueApi.getSleepScore(userId, today).pipe(
        catchError((error: unknown) =>
          this.metriqueApi.getHttpStatus(error) === 404 ? of(null) : throwError(() => error),
        ),
      ),
      vfc: this.metriqueApi.getVfcHistory(userId, dateDebut, today),
      heartRate: this.metriqueApi.getHeartRateHistory(userId, dateDebut, today),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: ({ sleepScore, vfc, heartRate }) => {
          this.sleepScore.set(sleepScore);
          this.dataDate.set(today);

          const latestVfc = this.lastForDate(vfc, today);
          const latestHeartRate = this.lastForDate(heartRate, today);
          const latestWeeklyVfc = this.lastWithWeeklyAverage(vfc);

          this.dailyAlreadySynced.set(
            sleepScore !== null || latestVfc !== null || latestHeartRate !== null,
          );
          this.nightlyHrv.set(latestVfc?.vfcMoyenne ?? null);
          this.weeklyHrv.set(
            latestVfc?.vfcMoyenneSemaine ?? latestWeeklyVfc?.vfcMoyenneSemaine ?? null,
          );
          this.hrvStatus.set(latestVfc?.vfc_status ?? null);
          this.minHeartRate.set(latestHeartRate?.minFrequenceCardiaque ?? null);
          this.restingHeartRate.set(latestHeartRate?.moyenneFcRepos ?? null);
        },
        error: (error: unknown) => {
          const status = this.metriqueApi.getHttpStatus(error);
          this.loadError.set(
            status === 0
              ? 'Impossible de joindre le serveur local. Vérifiez qu’il est démarré, puis réessayez.'
              : status === null
                ? 'Une erreur inattendue a empêché le chargement des indicateurs.'
                : `Impossible de charger les indicateurs (erreur HTTP ${status}).`,
          );
        },
      });
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private formatSyncError(error: unknown): string {
    const status = this.metriqueApi.getHttpStatus(error);
    return status === 0
      ? 'Impossible de joindre le serveur local. Vérifiez qu’il est démarré, puis réessayez.'
      : status === null
        ? 'Une erreur inattendue a empêché la synchronisation Garmin.'
        : `Impossible de synchroniser les données Garmin (erreur HTTP ${status}).`;
  }

  private lastForDate<T extends { date: string }>(points: T[], date: string): T | null {
    return [...points].reverse().find((point) => point.date === date) ?? null;
  }

  private lastWithWeeklyAverage(points: VfcDataPoint[]): VfcDataPoint | null {
    return (
      [...points]
        .reverse()
        .find((point) => point.vfcMoyenneSemaine !== null && point.vfcMoyenneSemaine !== undefined) ??
      null
    );
  }
}
