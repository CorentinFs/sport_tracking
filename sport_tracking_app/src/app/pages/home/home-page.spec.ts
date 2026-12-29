import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import {
  FrequenceCardiaqueDataPoint,
  MetriqueApiService,
  VfcDataPoint,
} from '../../metrique-api.service';
import { HomePage } from './home-page';

describe('HomePage', () => {
  const metriqueApi = {
    getSleepScore: vi.fn(() => of<number | null>(null)),
    getVfcHistory: vi.fn(() => of<VfcDataPoint[]>([])),
    getHeartRateHistory: vi.fn(() => of<FrequenceCardiaqueDataPoint[]>([])),
    syncDailyMetrics: vi.fn(() => of(null)),
    syncActivities: vi.fn(() => of([])),
    getHttpStatus: vi.fn(() => null),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    metriqueApi.getSleepScore.mockReturnValue(of(null));
    metriqueApi.getVfcHistory.mockReturnValue(of([]));
    metriqueApi.getHeartRateHistory.mockReturnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [{ provide: MetriqueApiService, useValue: metriqueApi }],
    })
      .overrideComponent(HomePage, {
        set: { template: '<button [disabled]="dailyAlreadySynced()">Synchroniser</button>' },
      })
      .compileComponents();
  });

  it('loads daily metrics on arrival and disables sync when the day has metrics', () => {
    const today = formatDate(new Date());
    metriqueApi.getHeartRateHistory.mockReturnValue(
      of<FrequenceCardiaqueDataPoint[]>([
        { date: today, minFrequenceCardiaque: null, moyenneFcRepos: null },
      ]),
    );

    const fixture = TestBed.createComponent(HomePage);
    fixture.componentRef.setInput('userId', 4);
    fixture.detectChanges();

    expect(metriqueApi.getSleepScore).toHaveBeenCalledWith(4, today);
    expect(metriqueApi.getVfcHistory).toHaveBeenCalledWith(4, expect.any(String), today);
    expect(metriqueApi.getHeartRateHistory).toHaveBeenCalledWith(4, expect.any(String), today);
    expect(
      (fixture.nativeElement.querySelector('button') as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it('keeps daily sync available when no metrics exist for today', () => {
    const fixture = TestBed.createComponent(HomePage);
    fixture.componentRef.setInput('userId', 4);
    fixture.detectChanges();

    expect((fixture.nativeElement.querySelector('button') as HTMLButtonElement).disabled).toBe(false);
  });
});

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
