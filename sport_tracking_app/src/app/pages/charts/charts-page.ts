import {
  Component,
  DestroyRef,
  OnChanges,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize, forkJoin } from 'rxjs';
import {
  FrequenceCardiaqueDataPoint,
  MetriqueApiService,
  VfcDataPoint,
} from '../../metrique-api.service';
import { FacteursZones, Seance, SeanceApiService } from '../../seance-api.service';
import { calculateTrainingLoad } from '../../training-load';
import { ChartCard, ChartPoint, ChartSeries, PlannedChart } from './chart-card';

type ChartId =
  | 'recovery'
  | 'weekly-hrv'
  | 'running-efficiency'
  | 'cycling-efficiency'
  | 'training-load'
  | 'zones';

interface ChartDefinition extends PlannedChart {
  id: ChartId;
}

interface DailyTrainingData {
  zones: number[];
}

const CHART_DEFINITIONS: ReadonlyArray<ChartDefinition> = [
  {
    id: 'recovery',
    category: 'RÉCUPÉRATION',
    title: 'VFC quotidienne et sur 7 jours',
    wide: true,
    sharedScale: true,
  },
  { id: 'weekly-hrv', category: 'RÉCUPÉRATION', title: 'Fréquence cardiaque moyenne au repos', wide: false },
  { id: 'running-efficiency', category: 'PERFORMANCE', title: 'Rendement en course à pied', wide: false },
  { id: 'cycling-efficiency', category: 'PERFORMANCE', title: 'Rendement en vélo', wide: false },
  { id: 'training-load', category: 'CHARGE', title: 'Charge d’entraînement hebdomadaire', wide: false },
  { id: 'zones', category: 'INTENSITÉ', title: 'Temps par zone d’intensité', wide: false },
];

const EMPTY_SERIES: Record<ChartId, ReadonlyArray<ChartSeries>> = {
  recovery: [],
  'weekly-hrv': [],
  'running-efficiency': [],
  'cycling-efficiency': [],
  'training-load': [],
  zones: [],
};

@Component({
  imports: [ChartCard],
  selector: 'app-charts-page',
  templateUrl: './charts-page.html',
})
export class ChartsPage implements OnChanges {
  readonly userId = input<number | null>(null);
  readonly dateSelected = output<string>();

  protected readonly loading = signal(false);
  protected readonly loadError = signal('');
  protected readonly chartMessage = computed(() =>
    this.userId() === null ? 'Sélectionnez un profil pour afficher ses données.' : '',
  );
  protected readonly charts = computed(() =>
    CHART_DEFINITIONS.map((chart) => ({ ...chart, series: this.series()[chart.id] })),
  );
  private readonly series = signal(EMPTY_SERIES);

  private readonly metriqueApi = inject(MetriqueApiService);
  private readonly seanceApi = inject(SeanceApiService);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;

  ngOnChanges(): void {
    this.loadCharts();
  }

  protected openDate(date: string): void {
    this.dateSelected.emit(date);
  }

  private loadCharts(): void {
    this.request?.unsubscribe();
    this.series.set(EMPTY_SERIES);
    this.loadError.set('');
    const userId = this.userId();

    if (userId === null) {
      this.loading.set(false);
      return;
    }

    const dateFin = this.formatDate(new Date());
    const dateDebutDate = new Date();
    dateDebutDate.setDate(dateDebutDate.getDate() - 364);
    const dateDebut = this.formatDate(dateDebutDate);
    const firstTrainingWeek = new Date(`${dateDebut}T00:00:00`);
    firstTrainingWeek.setDate(firstTrainingWeek.getDate() - firstTrainingWeek.getDay());
    const dateDebutSeances = this.formatDate(firstTrainingWeek);

    this.loading.set(true);
    this.request = forkJoin({
      vfc: this.metriqueApi.getVfcHistory(userId, dateDebut, dateFin),
      heartRate: this.metriqueApi.getHeartRateHistory(userId, dateDebut, dateFin),
      sessions: this.seanceApi.findForMonth(userId, dateDebutSeances, dateFin),
      factors: this.seanceApi.getFacteurs(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: ({ vfc, heartRate, sessions, factors }) => {
          if (!this.areFactorsValid(factors)) {
            this.loadError.set('Les facteurs des cinq zones reçus par l’API sont invalides.');
            return;
          }
          this.series.set(this.createSeries(vfc, heartRate, sessions, factors));
        },
        error: (error: unknown) => {
          const status = this.metriqueApi.getHttpStatus(error);
          this.loadError.set(
            status === 0
              ? 'Impossible de joindre le serveur local. Vérifiez qu’il est démarré, puis réessayez.'
              : status === null
                ? 'Une erreur inattendue a empêché le chargement des graphiques.'
                : `Impossible de charger les graphiques (erreur HTTP ${status}).`,
          );
        },
      });
  }

  private createSeries(
    vfc: VfcDataPoint[],
    heartRate: FrequenceCardiaqueDataPoint[],
    sessions: Seance[],
    factors: FacteursZones,
  ): Record<ChartId, ReadonlyArray<ChartSeries>> {
    const dailyTraining = this.aggregateTraining(sessions);
    const loadPoints = this.aggregateWeeklyLoad(sessions, factors);
    const zonePoints = Array.from({ length: 5 }, () => [] as ChartPoint[]);

    for (const [date, data] of dailyTraining) {
      data.zones.forEach((seconds, index) => {
        if (seconds > 0) {
          zonePoints[index].push({ date, value: seconds / 60 });
        }
      });
    }

    return {
      recovery: [
        this.metricSeries(
          'VFC moyenne',
          '#397454',
          'ms',
          vfc,
          (point) => point.vfcMoyenne,
        ),
        this.metricSeries(
          'VFC moyenne sur 7 jours',
          '#83a98b',
          'ms',
          vfc,
          (point) => point.vfcMoyenneSemaine,
        ),
      ],
      'weekly-hrv': [
        this.metricSeries(
          'FC moyenne au repos',
          '#d47458',
          'bpm',
          heartRate,
          (point) => point.moyenneFcRepos,
        ),
      ],
      'running-efficiency': [
        {
          label: 'Rendement',
          color: '#397454',
          unit: 'W/bpm',
          points: this.efficiencyPoints(sessions, 'running'),
        },
      ],
      'cycling-efficiency': [
        {
          label: 'Rendement',
          color: '#397454',
          unit: 'W/bpm',
          points: this.efficiencyPoints(sessions, 'cycling'),
        },
      ],
      'training-load': [{ label: 'Charge', color: '#397454', unit: 'points', points: loadPoints }],
      zones: zonePoints.map((points, index) => ({
        label: `Zone ${index + 1}`,
        color: ['#3b82f6', '#22c55e', '#eab308', '#f97316', '#ef4444'][index],
        unit: 'min',
        points,
      })),
    };
  }

  private metricSeries<T extends { date: string }>(
    label: string,
    color: string,
    unit: string,
    entries: T[],
    getValue: (entry: T) => number | null,
  ): ChartSeries {
    return {
      label,
      color,
      unit,
      points: entries.flatMap((entry) => {
        const date = entry.date.slice(0, 10);
        const value = getValue(entry);
        return this.isValidDate(date) && typeof value === 'number' && Number.isFinite(value)
          ? [{ date, value }]
          : [];
      }),
    };
  }

  private efficiencyPoints(
    sessions: Seance[],
    sport: 'running' | 'cycling',
  ): ChartPoint[] {
    const valuesByDate = new Map<string, number[]>();

    for (const session of sessions) {
      const date = session.date?.slice(0, 10);
      if (
        !date
        || !this.isValidDate(date)
        || !this.isEfficiencySport(session, sport)
        || typeof session.puissanceMoyenne !== 'number'
        || !Number.isFinite(session.puissanceMoyenne)
        || session.puissanceMoyenne <= 0
        || typeof session.fcMoyenne !== 'number'
        || !Number.isFinite(session.fcMoyenne)
        || session.fcMoyenne <= 0
      ) {
        continue;
      }

      const values = valuesByDate.get(date) ?? [];
      values.push(session.puissanceMoyenne / session.fcMoyenne);
      valuesByDate.set(date, values);
    }

    return [...valuesByDate.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([date, values]) => ({
        date,
        value: values.reduce((total, value) => total + value, 0) / values.length,
      }));
  }

  private isEfficiencySport(session: Seance, sport: 'running' | 'cycling'): boolean {
    const rawType = (session.typeSeance || session.typeSport || '')
      .trim()
      .toLocaleLowerCase('fr-FR')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\s-]+/g, '_');

    if (sport === 'running') {
      return [
        'running',
        'trail_running',
        'treadmill_running',
        'course_a_pied',
        'course',
      ].includes(rawType);
    }

    return [
      'cycling',
      'road_biking',
      'mountain_biking',
      'gravel_cycling',
      'velo',
      'indoor_cycling',
      'virtual_ride',
      'velo_interieur',
      'velointerieur',
    ].includes(rawType);
  }

  private aggregateTraining(
    sessions: Seance[],
  ): Map<string, DailyTrainingData> {
    const byDate = new Map<string, DailyTrainingData>();

    for (const session of sessions) {
      const date = session.date?.slice(0, 10);
      if (!date || !this.isValidDate(date)) {
        continue;
      }

      const zones = [
        session.tZone1,
        session.tZone2,
        session.tZone3,
        session.tZone4,
        session.tZone5,
      ].map((seconds) =>
        typeof seconds === 'number' && Number.isFinite(seconds) ? Math.max(0, seconds) : 0,
      );
      const daily = byDate.get(date) ?? { zones: [0, 0, 0, 0, 0] };
      zones.forEach((seconds, index) => {
        daily.zones[index] += seconds;
      });
      byDate.set(date, daily);
    }

    return byDate;
  }

  private aggregateWeeklyLoad(sessions: Seance[], factors: FacteursZones): ChartPoint[] {
    const loadByWeek = new Map<string, number>();

    for (const session of sessions) {
      const date = session.date?.slice(0, 10);
      if (!date || !this.isValidDate(date)) {
        continue;
      }

      const weekStart = new Date(`${date}T00:00:00`);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      const week = this.formatDate(weekStart);
      loadByWeek.set(
        week,
        (loadByWeek.get(week) ?? 0) + calculateTrainingLoad(session, factors),
      );
    }

    return [...loadByWeek.entries()]
      .filter(([, load]) => load > 0)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([date, value]) => ({ date, value }));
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

  private isValidDate(date: string): boolean {
    return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(`${date}T00:00:00`));
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
