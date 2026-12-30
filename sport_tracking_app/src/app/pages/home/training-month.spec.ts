import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { FacteursZones, Seance, SeanceApiService } from '../../seance-api.service';
import { TrainingMonth } from './training-month';

describe('TrainingMonth', () => {
  const factors: FacteursZones = {
    facteur_t_zone_1: 1,
    facteur_t_zone_2: 2,
    facteur_t_zone_3: 3,
    facteur_t_zone_4: 4,
    facteur_t_zone_5: 5,
  };
  const seance: Seance = {
    id: 1,
    idUtilisateur: 4,
    typeSport: 'running',
    typeSeance: 'running',
    tZone1: 60,
    tZone2: 60,
    tZone3: 60,
    tZone4: 60,
    tZone5: 60,
    distance: null,
    puissanceMoyenne: null,
    fcMoyenne: null,
    date: formatDate(new Date().getFullYear(), new Date().getMonth(), 1),
    commentaire: null,
  };
  const seanceApi = {
    findForMonth: vi.fn(() => of([seance])),
    getFacteurs: vi.fn(() => of(factors)),
    getHttpStatus: vi.fn(() => null),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    seanceApi.findForMonth.mockReturnValue(of([seance]));
    seanceApi.getFacteurs.mockReturnValue(of(factors));

    await TestBed.configureTestingModule({
      imports: [TrainingMonth],
      providers: [{ provide: SeanceApiService, useValue: seanceApi }],
    }).compileComponents();
  });

  it('displays raw zone durations and applies factors only to session and monthly charge', () => {
    const fixture = TestBed.createComponent(TrainingMonth);
    fixture.componentRef.setInput('userId', 4);
    fixture.componentRef.setInput('selectedDate', seance.date);
    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    expect(nativeElement.querySelector('.session-card h4')?.textContent?.trim())
      .toBe('Course à pied - 5min');
    const sessionZoneValues = Array.from(
      nativeElement.querySelectorAll<HTMLElement>('.session-zones dd'),
      (element) => element.textContent?.trim(),
    );
    expect(sessionZoneValues).toEqual(['1 min', '1 min', '1 min', '1 min', '1 min', '15']);

    const runningRow = Array.from(
      nativeElement.querySelectorAll<HTMLElement>('.monthly-summary tbody tr'),
    ).find((row) => row.querySelector('th')?.textContent?.trim() === 'Course à pied');
    const monthlyCells = runningRow
      ? Array.from(runningRow.querySelectorAll<HTMLElement>('td'), (element) => element.textContent?.trim())
      : [];
    expect(monthlyCells).toEqual(['1 min', '1 min', '1 min', '1 min', '1 min', '15', '20 %']);
  });

  it('adds duration to running and cycling titles and distance to swimming titles', () => {
    const date = formatDate(new Date().getFullYear(), new Date().getMonth(), 1);
    const sessions: Seance[] = [
      { ...seance, id: 1, tZone1: 4500, tZone2: 0, tZone3: 0, tZone4: 0, tZone5: 0 },
      {
        ...seance,
        id: 2,
        typeSport: 'cycling',
        typeSeance: 'cycling',
        tZone1: 0,
        tZone2: 4500,
        tZone3: 0,
        tZone4: 0,
        tZone5: 0,
      },
      {
        ...seance,
        id: 3,
        typeSport: 'swimming',
        typeSeance: 'swimming',
        distance: 1850,
        tZone1: 0,
      },
    ].map((session) => ({ ...session, date }));
    seanceApi.findForMonth.mockReturnValue(of(sessions));

    const fixture = TestBed.createComponent(TrainingMonth);
    fixture.componentRef.setInput('userId', 4);
    fixture.componentRef.setInput('selectedDate', date);
    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const titles = Array.from(
      nativeElement.querySelectorAll<HTMLElement>('.session-card h4'),
      (element) => element.textContent?.trim(),
    );
    expect(titles).toEqual(['Course à pied - 1h15', 'Vélo - 1h15', 'Natation - 1850m']);
  });

  it('displays four Sunday-to-Saturday weeks followed by a summary tile', () => {
    const fixture = TestBed.createComponent(TrainingMonth);
    fixture.componentRef.setInput('userId', 4);
    fixture.componentRef.setInput('selectedDate', seance.date);
    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    const weekRows = Array.from(nativeElement.querySelectorAll<HTMLElement>('.calendar-week-row'));

    expect(nativeElement.querySelectorAll('.calendar-day')).toHaveLength(28);
    expect(weekRows).toHaveLength(4);
    for (const weekRow of weekRows) {
      expect(weekRow.children).toHaveLength(8);
      expect(weekRow.lastElementChild?.classList.contains('calendar-week-summary')).toBe(true);
    }
  });

  it('loads a complete four-week period across year boundaries and displays its week and month range', () => {
    const fixture = TestBed.createComponent(TrainingMonth);
    fixture.componentRef.setInput('userId', 4);
    fixture.componentRef.setInput('selectedDate', '2026-12-30');
    fixture.detectChanges();

    const nativeElement = fixture.nativeElement as HTMLElement;
    expect(seanceApi.findForMonth).toHaveBeenCalledWith(4, '2026-12-06', '2027-01-02');
    expect(nativeElement.querySelector('.month-navigation h3')?.textContent?.trim())
      .toBe('Semaine 50 - 53');
    expect(nativeElement.querySelector('.training-month-range')?.textContent?.trim())
      .toBe('Décembre 2026 - Janvier 2027');
    expect(Array.from(
      nativeElement.querySelectorAll<HTMLElement>('.calendar-day-header small'),
      (element) => element.textContent?.trim(),
    ).slice(0, 7)).toEqual([
      'Décembre',
      'Décembre',
      'Décembre',
      'Décembre',
      'Décembre',
      'Décembre',
      'Décembre',
    ]);
    expect(nativeElement.querySelector('[data-date="2027-01-01"] .calendar-day-header small')?.textContent?.trim())
      .toBe('Janvier');
  });

  it('rounds charge values up to the nearest integer', () => {
    const fixture = TestBed.createComponent(TrainingMonth);
    const component = fixture.componentInstance as unknown as {
      formatCharge(charge: number): string;
    };

    expect(component.formatCharge(14.1)).toBe('15');
  });

  it('formats weekly durations as hours and minutes', () => {
    const fixture = TestBed.createComponent(TrainingMonth);
    const component = fixture.componentInstance as unknown as {
      formatHours(hours: number): string;
    };

    expect(component.formatHours(1.5)).toBe('1h30');
    expect(component.formatHours(2)).toBe('2h');
    expect(component.formatHours(0.25)).toBe('15min');
  });
});

function formatDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
