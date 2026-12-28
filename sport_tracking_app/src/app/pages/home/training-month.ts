import { Component, DestroyRef, OnChanges, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize, forkJoin } from 'rxjs';
import { FacteursZones, Seance, SeanceApiService } from '../../seance-api.service';

export enum TypeSeance {
  VELO_INTERIEUR = 'indoor_cycling',
  VELO = 'cycling',
  COURSE_A_PIED = 'running',
  NATATION = 'swimming',
}

interface ZoneValue {
  label: string;
  minutes: number;
}

interface JourCalendrier {
  date: string;
  numero: number;
  nomJour: string;
  estAujourdhui: boolean;
  seances: Seance[];
}

interface TotalSport {
  type: TypeSeance;
  label: string;
  zones: number[];
  total: number;
  proportionZone1: number | null;
}

const LIBELLES_SPORT: Record<TypeSeance, string> = {
  [TypeSeance.VELO_INTERIEUR]: 'Vélo intérieur',
  [TypeSeance.VELO]: 'Vélo',
  [TypeSeance.COURSE_A_PIED]: 'Course à pied',
  [TypeSeance.NATATION]: 'Natation',
};

const ZONE_LABELS = ['Zone 1', 'Zone 2', 'Zone 3', 'Zone 4', 'Zone 5'];

@Component({
  selector: 'app-training-month',
  templateUrl: './training-month.html',
  styleUrl: './training-month.css',
})
export class TrainingMonth implements OnChanges {
  readonly userId = input<number | null>(null);
  readonly refreshKey = input(0);

  protected readonly month = signal(this.firstOfMonth(new Date()));
  protected readonly seances = signal<Seance[]>([]);
  protected readonly facteurs = signal<FacteursZones | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal('');
  protected readonly savingIds = signal<ReadonlySet<number>>(new Set());
  protected readonly commentErrors = signal<Readonly<Record<number, string>>>({});

  protected readonly monthLabel = computed(() =>
    new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(this.month()),
  );
  protected readonly days = computed(() => {
    const month = this.month();
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const today = this.formatDate(new Date());
    const weekdayFormatter = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' });
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

    return Array.from({ length: daysInMonth }, (_, index): JourCalendrier => {
      const date = new Date(year, monthIndex, index + 1);
      const isoDate = this.formatDate(date);
      return {
        date: isoDate,
        numero: index + 1,
        nomJour: weekdayFormatter.format(date),
        estAujourdhui: isoDate === today,
        seances: this.seances().filter((seance) => seance.date?.slice(0, 10) === isoDate),
      };
    });
  });
  protected readonly totalsBySport = computed(() => {
    const sessions = this.seances();
    const factors = this.facteurs();

    if (factors === null) {
      return [];
    }

    return Object.values(TypeSeance).map((type): TotalSport => {
      const zones = [0, 0, 0, 0, 0];
      for (const seance of sessions) {
        if (this.getTypeSeance(seance) !== type) {
          continue;
        }
        this.zoneValues(seance).forEach((zone, index) => {
          zones[index] += zone.minutes;
        });
      }

      const total = zones.reduce((sum, zone) => sum + zone, 0);
      return {
        type,
        label: LIBELLES_SPORT[type],
        zones,
        total,
        proportionZone1: total === 0 ? null : (zones[0] / total) * 100,
      };
    });
  });

  private readonly api = inject(SeanceApiService);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;

  ngOnChanges(): void {
    this.loadMonth();
  }

  protected previousMonth(): void {
    const current = this.month();
    this.month.set(new Date(current.getFullYear(), current.getMonth() - 1, 1));
    this.loadMonth();
  }

  protected nextMonth(): void {
    const current = this.month();
    this.month.set(new Date(current.getFullYear(), current.getMonth() + 1, 1));
    this.loadMonth();
  }

  protected retry(): void {
    this.loadMonth();
  }

  protected zoneValues(seance: Seance): ZoneValue[] {
    const factors = this.facteurs();
    if (factors === null) {
      return [];
    }
    const values: Array<[number | null, number]> = [
      [seance.tZone1, factors.facteur_t_zone_1],
      [seance.tZone2, factors.facteur_t_zone_2],
      [seance.tZone3, factors.facteur_t_zone_3],
      [seance.tZone4, factors.facteur_t_zone_4],
      [seance.tZone5, factors.facteur_t_zone_5],
    ];
    return values.map(([time, factor], index) => ({
      label: ZONE_LABELS[index],
      minutes: ((time ?? 0) * factor) / 60,
    }));
  }

  protected totalForSeance(seance: Seance): number {
    return this.zoneValues(seance).reduce((sum, zone) => sum + zone.minutes, 0);
  }

  protected formatMinutes(minutes: number): string {
    return `${minutes.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} min`;
  }

  protected formatPercentage(value: number): string {
    return `${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;
  }

  protected typeLabel(seance: Seance): string {
    const type = this.getTypeSeance(seance);
    return type === null ? 'Sport non reconnu' : LIBELLES_SPORT[type];
  }

  protected isSaving(seanceId: number): boolean {
    return this.savingIds().has(seanceId);
  }

  protected commentError(seanceId: number): string {
    return this.commentErrors()[seanceId] ?? '';
  }

  protected saveComment(seance: Seance, event: FocusEvent): void {
    const target = event.target;
    if (!(target instanceof HTMLTextAreaElement)) {
      return;
    }
    const commentaire = target.value;
    if (commentaire === (seance.commentaire ?? '') || this.isSaving(seance.id)) {
      return;
    }

    const userId = this.userId();
    if (userId === null) {
      this.setCommentError(seance.id, 'Sélectionnez un profil avant d’enregistrer le commentaire.');
      return;
    }

    this.setCommentError(seance.id, '');
    this.savingIds.update((ids) => new Set(ids).add(seance.id));
    this.api
      .updateComment(userId, seance.id, commentaire)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.savingIds.update((ids) => {
            const updated = new Set(ids);
            updated.delete(seance.id);
            return updated;
          });
        }),
      )
      .subscribe({
        next: () => {
          this.seances.update((sessions) =>
            sessions.map((item) =>
              item.id === seance.id ? { ...item, commentaire } : item,
            ),
          );
        },
        error: (error: unknown) => {
          const status = this.api.getHttpStatus(error);
          this.setCommentError(
            seance.id,
            status === 0
              ? 'Impossible de joindre le serveur local. Le commentaire n’a pas été enregistré.'
              : status === null
                ? 'Une erreur inattendue a empêché l’enregistrement du commentaire.'
                : `Impossible d’enregistrer le commentaire (erreur HTTP ${status}).`,
          );
        },
      });
  }

  private loadMonth(): void {
    this.request?.unsubscribe();
    const userId = this.userId();
    this.loadError.set('');
    this.seances.set([]);
    this.facteurs.set(null);

    if (userId === null) {
      this.loading.set(false);
      return;
    }

    const month = this.month();
    const dateDebut = this.formatDate(month);
    const dateFin = this.formatDate(new Date(month.getFullYear(), month.getMonth() + 1, 0));

    this.loading.set(true);
    this.request = forkJoin({
      seances: this.api.findForMonth(userId, dateDebut, dateFin),
      facteurs: this.api.getFacteurs(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: ({ seances, facteurs }) => {
          if (!this.areFactorsValid(facteurs)) {
            this.loadError.set('Les facteurs des cinq zones reçus par l’API sont invalides.');
            return;
          }
          this.seances.set(seances);
          this.facteurs.set(facteurs);
        },
        error: (error: unknown) => {
          const status = this.api.getHttpStatus(error);
          this.loadError.set(
            status === 0
              ? 'Impossible de joindre le serveur local. Vérifiez qu’il est démarré, puis réessayez.'
              : status === null
                ? 'Une erreur inattendue a empêché le chargement des séances.'
                : `Impossible de charger les séances du mois (erreur HTTP ${status}).`,
          );
        },
      });
  }

  private areFactorsValid(factors: FacteursZones): boolean {
    return [
      factors.facteur_t_zone_1,
      factors.facteur_t_zone_2,
      factors.facteur_t_zone_3,
      factors.facteur_t_zone_4,
      factors.facteur_t_zone_5,
    ].every((factor) => Number.isFinite(factor) && factor >= 0);
  }

  private getTypeSeance(seance: Seance): TypeSeance | null {
    const rawType = (seance.typeSeance || seance.typeSport || '')
      .trim()
      .toLocaleLowerCase('fr-FR')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\s-]+/g, '_');

    switch (rawType) {
      case 'indoor_cycling':
      case 'virtual_ride':
      case 'velo_interieur':
      case 'velointerieur':
        return TypeSeance.VELO_INTERIEUR;
      case 'cycling':
      case 'road_biking':
      case 'mountain_biking':
      case 'gravel_cycling':
      case 'velo':
        return TypeSeance.VELO;
      case 'running':
      case 'trail_running':
      case 'treadmill_running':
      case 'course_a_pied':
      case 'course':
        return TypeSeance.COURSE_A_PIED;
      case 'swimming':
      case 'lap_swimming':
      case 'open_water_swimming':
      case 'natation':
        return TypeSeance.NATATION;
      default:
        return null;
    }
  }

  private setCommentError(seanceId: number, error: string): void {
    this.commentErrors.update((errors) => {
      const updated = { ...errors };
      if (error) {
        updated[seanceId] = error;
      } else {
        delete updated[seanceId];
      }
      return updated;
    });
  }

  private firstOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
