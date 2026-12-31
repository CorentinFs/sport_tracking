import {
  Component,
  DestroyRef,
  OnChanges,
  SimpleChanges,
  ViewChild,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { ElementRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize, forkJoin } from 'rxjs';
import { FacteursZones, Seance, SeanceApiService } from '../../seance-api.service';
import { calculateTrainingLoad } from '../../training-load';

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
  nomMois: string;
  estAujourdhui: boolean;
  seances: Seance[];
}

interface BilanHebdomadaire {
  activites: Array<{ label: string; heures: number }>;
  charge: number;
}

interface SemaineCalendrier {
  weekNumber: number;
  days: JourCalendrier[];
  summary: BilanHebdomadaire;
}

interface TotalSport {
  type: TypeSeance;
  label: string;
  zones: number[];
  volume: string;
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
  readonly selectedDate = input<string | null>(null);

  @ViewChild('calendarScroll')
  private calendarScroll?: ElementRef<HTMLDivElement>;

  @ViewChild('topNavigation')
  private topNavigation?: ElementRef<HTMLDivElement>;

  @ViewChild('footerNavigation')
  private footerNavigation?: ElementRef<HTMLDivElement>;

  protected readonly periodStart = signal(this.firstSundayOfPeriod(new Date()));
  protected readonly seances = signal<Seance[]>([]);
  protected readonly facteurs = signal<FacteursZones | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal('');
  protected readonly savingIds = signal<ReadonlySet<number>>(new Set());
  protected readonly commentErrors = signal<Readonly<Record<number, string>>>({});
  protected readonly powerErrors = signal<Readonly<Record<number, string>>>({});

  protected readonly periodLabel = computed(() => {
    const weeks = this.calendarWeeks();
    const firstWeek = weeks[0]?.weekNumber;
    const lastWeek = weeks[weeks.length - 1]?.weekNumber;
    return firstWeek === lastWeek
      ? `Semaine ${firstWeek}`
      : `Semaine ${firstWeek} - ${lastWeek}`;
  });
  protected readonly monthsLabel = computed(() => {
    const start = this.periodStart();
    const end = this.addDays(start, 27);
    const includesMultipleYears = start.getFullYear() !== end.getFullYear();
    const months = new Map<string, string>();

    for (let day = 0; day < 28; day += 1) {
      const date = this.addDays(start, day);
      const monthName = new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(date);
      const capitalizedMonth = monthName.charAt(0).toLocaleUpperCase('fr-FR') + monthName.slice(1);
      const label = includesMultipleYears
        ? `${capitalizedMonth} ${date.getFullYear()}`
        : capitalizedMonth;
      months.set(`${date.getFullYear()}-${date.getMonth()}`, label);
    }

    return [...months.values()].join(' - ');
  });
  protected readonly calendarWeeks = computed(() => {
    const weeks: SemaineCalendrier[] = [];
    const periodStart = this.periodStart();
    const today = this.formatDate(new Date());
    const weekdayFormatter = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' });
    const monthFormatter = new Intl.DateTimeFormat('fr-FR', { month: 'long' });

    for (let weekIndex = 0; weekIndex < 4; weekIndex += 1) {
      const weekStart = this.addDays(periodStart, weekIndex * 7);
      const days = Array.from({ length: 7 }, (_, dayIndex): JourCalendrier => {
        const date = this.addDays(weekStart, dayIndex);
        const isoDate = this.formatDate(date);
        const monthName = monthFormatter.format(date);
        return {
          date: isoDate,
          numero: date.getDate(),
          nomJour: weekdayFormatter.format(date),
          nomMois: monthName.charAt(0).toLocaleUpperCase('fr-FR') + monthName.slice(1),
          estAujourdhui: isoDate === today,
          seances: this.seances().filter((seance) => seance.date?.slice(0, 10) === isoDate),
        };
      });
      const weekSessions = days.flatMap((day) => day.seances);
      weeks.push({
        weekNumber: this.isoWeekNumber(this.addDays(weekStart, 4)),
        days,
        summary: this.weeklySummary(weekSessions),
      });
    }

    return weeks;
  });
  protected readonly totalsBySport = computed(() => {
    const sessions = this.seances();

    if (this.facteurs() === null) {
      return [];
    }

    const sports: Array<{ type: TypeSeance; types: TypeSeance[] }> = [
      { type: TypeSeance.VELO, types: [TypeSeance.VELO, TypeSeance.VELO_INTERIEUR] },
      { type: TypeSeance.COURSE_A_PIED, types: [TypeSeance.COURSE_A_PIED] },
      { type: TypeSeance.NATATION, types: [TypeSeance.NATATION] },
    ];

    return sports.map(({ type, types }): TotalSport => {
      const zones = [0, 0, 0, 0, 0];
      let total = 0;
      for (const seance of sessions) {
        const sessionType = this.getTypeSeance(seance);
        if (sessionType === null || !types.includes(sessionType)) {
          continue;
        }
        this.zoneValues(seance).forEach((zone, index) => {
          zones[index] += zone.minutes;
        });
        total += this.totalForSeance(seance);
      }

      const totalTime = zones.reduce((sum, zone) => sum + zone, 0);
      const distance = sessions
        .filter((seance) => {
          const sessionType = this.getTypeSeance(seance);
          return sessionType !== null && types.includes(sessionType);
        })
        .reduce(
          (sum, seance) =>
            sum + (typeof seance.distance === 'number' && Number.isFinite(seance.distance)
              ? seance.distance
              : 0),
          0,
        );
      return {
        type,
        label: LIBELLES_SPORT[type],
        zones,
        volume: type === TypeSeance.VELO
          ? this.formatHours(totalTime / 60)
          : this.formatDistance(distance),
        total,
        proportionZone1: totalTime === 0 ? null : (zones[0] / totalTime) * 100,
      };
    });
  });

  private readonly api = inject(SeanceApiService);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;
  private shouldScrollToSelectedDate = false;
  private pageScrollAnchor: { footer: boolean; top: number } | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    const selectedDate = this.selectedDate();
    if (changes['selectedDate']) {
      this.shouldScrollToSelectedDate = true;
      this.periodStart.set(
        this.firstSundayOfPeriod(
          selectedDate === null ? new Date() : new Date(`${selectedDate}T00:00:00`),
        ),
      );
    }
    this.loadMonth();
  }

  protected previousPeriod(event: MouseEvent): void {
    this.shouldScrollToSelectedDate = false;
    this.capturePageScrollAnchor(event);
    this.periodStart.update((start) => this.addDays(start, -28));
    this.loadMonth();
  }

  protected nextPeriod(event: MouseEvent): void {
    this.shouldScrollToSelectedDate = false;
    this.capturePageScrollAnchor(event);
    this.periodStart.update((start) => this.addDays(start, 28));
    this.loadMonth();
  }

  protected retry(): void {
    this.loadMonth();
  }

  protected zoneValues(seance: Seance): ZoneValue[] {
    return this.zoneTimes(seance).map((time, index) => ({
      label: ZONE_LABELS[index],
      minutes: time / 60,
    }));
  }

  protected totalForSeance(seance: Seance): number {
    const factors = this.facteurs();
    if (factors === null) {
      return 0;
    }

    return calculateTrainingLoad(seance, factors);
  }

  protected formatCharge(charge: number): string {
    return Math.ceil(charge).toLocaleString('fr-FR', { maximumFractionDigits: 0 });
  }

  protected formatMinutes(minutes: number): string {
    return `${minutes.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} min`;
  }

  protected formatPercentage(value: number): string {
    return `${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;
  }

  protected formatDistance(meters: number): string {
    return `${(meters / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km`;
  }

  protected formatHours(hours: number): string {
    if (!Number.isFinite(hours)) {
      return '0min';
    }

    const totalMinutes = Math.round(hours * 60);
    const wholeHours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (wholeHours > 0) {
      return `${wholeHours}h${minutes > 0 ? String(minutes).padStart(2, '0') : ''}`;
    }

    return `${minutes}min`;
  }

  protected typeLabel(seance: Seance): string {
    const type = this.getTypeSeance(seance);
    return type === null ? 'Sport non reconnu' : LIBELLES_SPORT[type];
  }

  protected sessionTitle(seance: Seance): string {
    const type = this.getTypeSeance(seance);
    const label = this.typeLabel(seance);

    if (type === TypeSeance.NATATION) {
      return typeof seance.distance !== 'number' || !Number.isFinite(seance.distance)
        ? label
        : `${label} - ${Math.round(seance.distance)}m`;
    }

    if (
      type !== TypeSeance.VELO
      && type !== TypeSeance.VELO_INTERIEUR
      && type !== TypeSeance.COURSE_A_PIED
    ) {
      return label;
    }

    const totalMinutes = Math.round(
      this.zoneTimes(seance).reduce((total, seconds) => total + seconds, 0) / 60,
    );
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const duration = hours > 0
      ? `${hours}h${minutes > 0 ? String(minutes).padStart(2, '0') : ''}`
      : `${minutes}min`;

    return `${label} - ${duration}`;
  }

  protected isCycling(seance: Seance): boolean {
    const type = this.getTypeSeance(seance);
    return type === TypeSeance.VELO || type === TypeSeance.VELO_INTERIEUR;
  }

  protected isSaving(seanceId: number): boolean {
    return this.savingIds().has(seanceId);
  }

  protected commentError(seanceId: number): string {
    return this.commentErrors()[seanceId] ?? '';
  }

  protected powerError(seanceId: number): string {
    return this.powerErrors()[seanceId] ?? '';
  }

  protected savePower(seance: Seance, event: FocusEvent): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    const rawValue = target.value.trim();
    const puissanceMoyenne = rawValue === '' ? null : target.valueAsNumber;
    if (
      target.validity.badInput
      || (puissanceMoyenne !== null && (!Number.isFinite(puissanceMoyenne) || puissanceMoyenne < 0))
    ) {
      this.setPowerError(seance.id, 'Saisissez une puissance positive ou laissez le champ vide.');
      return;
    }
    this.setPowerError(seance.id, '');
    if (puissanceMoyenne === seance.puissanceMoyenne || this.isSaving(seance.id)) {
      return;
    }

    const userId = this.userId();
    if (userId === null) {
      this.setPowerError(seance.id, 'Sélectionnez un profil avant d’enregistrer la puissance.');
      return;
    }

    this.savingIds.update((ids) => new Set(ids).add(seance.id));
    this.api
      .updatePower(userId, seance.id, puissanceMoyenne)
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
              item.id === seance.id ? { ...item, puissanceMoyenne } : item,
            ),
          );
        },
        error: (error: unknown) => {
          const status = this.api.getHttpStatus(error);
          this.setPowerError(
            seance.id,
            status === 0
              ? 'Impossible de joindre le serveur local. La puissance n’a pas été enregistrée.'
              : status === null
                ? 'Une erreur inattendue a empêché l’enregistrement de la puissance.'
                : `Impossible d’enregistrer la puissance (erreur HTTP ${status}).`,
          );
        },
      });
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

    const dateDebut = this.formatDate(this.periodStart());
    const dateFin = this.formatDate(this.addDays(this.periodStart(), 27));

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
          setTimeout(() => {
            this.centerCalendarView();
            this.shouldScrollToSelectedDate = false;
            this.restorePageScrollAnchor();
          }, 0);
        },
        error: (error: unknown) => {
          const status = this.api.getHttpStatus(error);
          this.loadError.set(
            status === 0
              ? 'Impossible de joindre le serveur local. Vérifiez qu’il est démarré, puis réessayez.'
              : status === null
                ? 'Une erreur inattendue a empêché le chargement des séances.'
                : `Impossible de charger les séances de la période (erreur HTTP ${status}).`,
          );
        },
      });
  }

  private capturePageScrollAnchor(event: MouseEvent): void {
    const target = event.currentTarget;
    if (this.userId() === null || !(target instanceof HTMLElement)) {
      this.pageScrollAnchor = null;
      return;
    }

    const navigation = target.closest<HTMLElement>('.month-navigation');
    if (!navigation) {
      this.pageScrollAnchor = null;
      return;
    }

    this.pageScrollAnchor = {
      footer: target.closest('.training-month-footer') !== null,
      top: navigation.getBoundingClientRect().top,
    };
  }

  private restorePageScrollAnchor(): void {
    if (!this.pageScrollAnchor) {
      return;
    }

    const navigation = this.pageScrollAnchor.footer
      ? this.footerNavigation?.nativeElement
      : this.topNavigation?.nativeElement;
    if (navigation) {
      window.scrollBy(0, navigation.getBoundingClientRect().top - this.pageScrollAnchor.top);
    }
    this.pageScrollAnchor = null;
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

  private weeklySummary(sessions: Seance[]): BilanHebdomadaire {
    const sports: Array<{ label: string; types: TypeSeance[] }> = [
      { label: 'Vélo', types: [TypeSeance.VELO_INTERIEUR, TypeSeance.VELO] },
      { label: 'Course à pied', types: [TypeSeance.COURSE_A_PIED] },
      { label: 'Natation', types: [TypeSeance.NATATION] },
    ];

    return {
      activites: sports.map(({ label, types }) => ({
        label,
        heures: sessions
          .filter((seance) => {
            const type = this.getTypeSeance(seance);
            return type !== null && types.includes(type);
          })
          .reduce((total, seance) => total + this.zoneTimes(seance).reduce((sum, time) => sum + time, 0), 0)
          / 3600,
      })),
      charge: sessions.reduce((total, seance) => total + this.totalForSeance(seance), 0),
    };
  }

  private zoneTimes(seance: Seance): number[] {
    return [
      seance.tZone1 ?? 0,
      seance.tZone2 ?? 0,
      seance.tZone3 ?? 0,
      seance.tZone4 ?? 0,
      seance.tZone5 ?? 0,
    ];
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

  private setPowerError(seanceId: number, error: string): void {
    this.powerErrors.update((errors) => {
      const updated = { ...errors };
      if (error) {
        updated[seanceId] = error;
      } else {
        delete updated[seanceId];
      }
      return updated;
    });
  }


  private firstSundayOfPeriod(date: Date): Date {
    const sunday = this.addDays(date, -date.getDay());
    const anchor = new Date(1970, 0, 4);
    const daysSinceAnchor = this.dayDifference(anchor, sunday);
    return this.addDays(anchor, Math.floor(daysSinceAnchor / 28) * 28);
  }

  private dayDifference(start: Date, end: Date): number {
    const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
    const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
    return Math.round((endUtc - startUtc) / 86_400_000);
  }

  private addDays(date: Date, days: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  }

  private isoWeekNumber(thursday: Date): number {
    const yearStart = new Date(thursday.getFullYear(), 0, 1);
    return Math.ceil((this.dayDifference(yearStart, thursday) + 1) / 7);
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private centerCalendarView(): void {
    const scrollContainer = this.calendarScroll?.nativeElement;
    if (!scrollContainer) {
      return;
    }

    const targetDate = this.selectedDate() ?? this.formatDate(new Date());
    const targetDay = scrollContainer.querySelector<HTMLElement>(`[data-date="${targetDate}"]`);
    if (!targetDay) {
      return;
    }

    if (
      this.shouldScrollToSelectedDate
      && this.selectedDate()
      && typeof targetDay.scrollIntoView === 'function'
    ) {
      targetDay.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    }

    const containerBounds = scrollContainer.getBoundingClientRect();
    const targetBounds = targetDay.getBoundingClientRect();
    if (targetBounds.left < containerBounds.left) {
      scrollContainer.scrollLeft -= containerBounds.left - targetBounds.left;
    } else if (targetBounds.right > containerBounds.right) {
      scrollContainer.scrollLeft += targetBounds.right - containerBounds.right;
    }
  }
}
