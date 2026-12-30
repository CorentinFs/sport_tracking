import { Component, DestroyRef, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { MetriqueApiService } from '../../metrique-api.service';
import { FacteursZones, SeanceApiService } from '../../seance-api.service';
import { UpdateService } from '../../update.service';

const FACTEUR_KEYS = [
  'facteur_t_zone_1',
  'facteur_t_zone_2',
  'facteur_t_zone_3',
  'facteur_t_zone_4',
  'facteur_t_zone_5',
] as const;

type FacteurKey = (typeof FACTEUR_KEYS)[number];
type FacteurValues = Record<FacteurKey, string>;

@Component({
  selector: 'app-settings-page',
  templateUrl: './settings-page.html',
})
export class SettingsPage implements OnInit {
  readonly updates = inject(UpdateService);
  readonly createProfile = output<void>();
  readonly userId = input<number | null>(null);

  protected readonly facteurValues = signal<FacteurValues>({
    facteur_t_zone_1: '',
    facteur_t_zone_2: '',
    facteur_t_zone_3: '',
    facteur_t_zone_4: '',
    facteur_t_zone_5: '',
  });
  protected readonly facteursLoading = signal(true);
  protected readonly facteurLoadError = signal('');
  protected readonly isSavingFactors = signal(false);
  protected readonly facteurSaveMessage = signal('');
  protected readonly facteurSaveError = signal('');
  protected readonly canSaveFactors = computed(
    () =>
      !this.facteursLoading() &&
      !this.isSavingFactors() &&
      FACTEUR_KEYS.every((key) => {
        const value = this.facteurValues()[key].trim();
        return value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0;
      }),
  );
  protected readonly dateDebut = signal('');
  protected readonly dateFin = signal('');
  protected readonly isSyncing = signal(false);
  protected readonly syncMessage = signal('');
  protected readonly syncError = signal('');
  protected readonly canSyncActivities = computed(
    () =>
      this.userId() !== null &&
      this.dateDebut() !== '' &&
      this.dateFin() !== '' &&
      this.dateDebut() <= this.dateFin() &&
      !this.isSyncing(),
  );
  protected readonly nightDateDebut = signal('');
  protected readonly nightDateFin = signal('');
  protected readonly isSyncingNights = signal(false);
  protected readonly nightSyncMessage = signal('');
  protected readonly nightSyncError = signal('');
  protected readonly canSyncNights = computed(
    () =>
      this.userId() !== null &&
      this.nightDateDebut() !== '' &&
      this.nightDateFin() !== '' &&
      this.nightDateDebut() <= this.nightDateFin() &&
      !this.isSyncingNights(),
  );

  private readonly metriqueApi = inject(MetriqueApiService);
  private readonly seanceApi = inject(SeanceApiService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.loadFactors();
  }

  protected setFactorValue(key: FacteurKey, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    this.facteurValues.update((values) => ({ ...values, [key]: target.value }));
    this.facteurSaveMessage.set('');
    this.facteurSaveError.set('');
  }

  protected saveFactors(event: Event): void {
    event.preventDefault();
    if (!this.canSaveFactors()) {
      return;
    }

    const values = this.facteurValues();
    const facteurs: FacteursZones = {
      facteur_t_zone_1: Number(values.facteur_t_zone_1),
      facteur_t_zone_2: Number(values.facteur_t_zone_2),
      facteur_t_zone_3: Number(values.facteur_t_zone_3),
      facteur_t_zone_4: Number(values.facteur_t_zone_4),
      facteur_t_zone_5: Number(values.facteur_t_zone_5),
    };
    this.isSavingFactors.set(true);
    this.facteurSaveMessage.set('');
    this.facteurSaveError.set('');

    this.seanceApi
      .updateFacteurs(facteurs)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSavingFactors.set(false)),
      )
      .subscribe({
        next: (updatedFactors) => {
          this.setFactorValues(updatedFactors);
          this.facteurSaveMessage.set('Les facteurs ont été enregistrés.');
        },
        error: (error: unknown) => {
          this.facteurSaveError.set(this.factorRequestError(error, 'enregistrer'));
        },
      });
  }

  private loadFactors(): void {
    this.seanceApi
      .getFacteurs()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.facteursLoading.set(false)),
      )
      .subscribe({
        next: (facteurs) => {
          if (!this.areFactorsValid(facteurs)) {
            this.facteurLoadError.set('Les facteurs des cinq zones reçus par l’API sont invalides.');
            return;
          }
          this.setFactorValues(facteurs);
        },
        error: (error: unknown) => {
          this.facteurLoadError.set(this.factorRequestError(error, 'charger'));
        },
      });
  }

  private setFactorValues(facteurs: FacteursZones): void {
    this.facteurValues.set({
      facteur_t_zone_1: String(facteurs.facteur_t_zone_1),
      facteur_t_zone_2: String(facteurs.facteur_t_zone_2),
      facteur_t_zone_3: String(facteurs.facteur_t_zone_3),
      facteur_t_zone_4: String(facteurs.facteur_t_zone_4),
      facteur_t_zone_5: String(facteurs.facteur_t_zone_5),
    });
  }

  private areFactorsValid(facteurs: FacteursZones): boolean {
    return FACTEUR_KEYS.every((key) => Number.isFinite(facteurs[key]) && facteurs[key] >= 0);
  }

  private factorRequestError(error: unknown, action: 'charger' | 'enregistrer'): string {
    const status = this.seanceApi.getHttpStatus(error);
    return status === 0
      ? 'Impossible de joindre le serveur local. Vérifiez qu’il est démarré, puis réessayez.'
      : status === null
        ? `Une erreur inattendue a empêché ${action === 'charger' ? 'de charger' : 'd’enregistrer'} les facteurs.`
        : `Impossible ${action === 'charger' ? 'de charger' : 'd’enregistrer'} les facteurs (erreur HTTP ${status}).`;
  }

  protected setDateDebut(event: Event): void {
    this.dateDebut.set((event.target as HTMLInputElement).value);
  }

  protected setDateFin(event: Event): void {
    this.dateFin.set((event.target as HTMLInputElement).value);
  }

  protected setNightDateDebut(event: Event): void {
    this.nightDateDebut.set((event.target as HTMLInputElement).value);
  }

  protected setNightDateFin(event: Event): void {
    this.nightDateFin.set((event.target as HTMLInputElement).value);
  }

  protected importNightMetrics(event: Event): void {
    event.preventDefault();
    const userId = this.userId();
    if (userId === null || !this.canSyncNights()) {
      return;
    }

    this.isSyncingNights.set(true);
    this.nightSyncMessage.set('');
    this.nightSyncError.set('');

    this.metriqueApi
      .syncNightMetricsForPeriod(userId, this.nightDateDebut(), this.nightDateFin())
      .pipe(finalize(() => this.isSyncingNights.set(false)))
      .subscribe({
        next: (count) => {
          this.nightSyncMessage.set(
            count === 0
              ? 'Aucune donnée existante à mettre à jour sur cette période.'
              : `${count} nuit${count > 1 ? 's' : ''} mise${count > 1 ? 's' : ''} à jour.`,
          );
        },
        error: (error: unknown) => {
          const status = this.metriqueApi.getHttpStatus(error);
          this.nightSyncError.set(
            status === 0
              ? 'Impossible de joindre le serveur local. Vérifiez qu’il est démarré, puis réessayez.'
              : status === null
                ? 'Une erreur inattendue a empêché la récupération des données nocturnes.'
                : `Impossible de récupérer les données nocturnes (erreur HTTP ${status}).`,
          );
        },
      });
  }

  protected importActivities(event: Event): void {
    event.preventDefault();
    const userId = this.userId();
    if (userId === null || !this.canSyncActivities()) {
      return;
    }

    this.isSyncing.set(true);
    this.syncMessage.set('');
    this.syncError.set('');

    this.metriqueApi
      .syncActivitiesForPeriod(userId, this.dateDebut(), this.dateFin())
      .pipe(finalize(() => this.isSyncing.set(false)))
      .subscribe({
        next: (seances) => {
          const count = seances.length;
          this.syncMessage.set(
            count === 0
              ? 'Aucune nouvelle séance à importer sur cette période.'
              : `${count} séance${count > 1 ? 's' : ''} importée${count > 1 ? 's' : ''}.`,
          );
        },
        error: (error: unknown) => {
          const status = this.metriqueApi.getHttpStatus(error);
          if (status === 409) {
            this.syncMessage.set('Aucune nouvelle séance à importer sur cette période.');
          } else {
            this.syncError.set(
              status === 0
                ? 'Impossible de joindre le serveur local. Vérifiez qu’il est démarré, puis réessayez.'
                : status === null
                  ? 'Une erreur inattendue a empêché la récupération des séances.'
                  : `Impossible de récupérer les séances (erreur HTTP ${status}).`,
            );
          }
        },
      });
  }
}
