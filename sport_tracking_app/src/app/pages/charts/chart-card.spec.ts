import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ChartCard, ChartPoint, ChartSeries } from './chart-card';

describe('ChartCard', () => {
  it('shows eight dates by default, expands to all dates, and emits a selected point date', async () => {
    await TestBed.configureTestingModule({ imports: [ChartCard] }).compileComponents();

    const fixture = TestBed.createComponent(ChartCard);
    const points: ChartPoint[] = Array.from({ length: 10 }, (_, index) => ({
      date: `2026-12-${String(index + 1).padStart(2, '0')}`,
      value: index + 1,
    }));
    const series: ChartSeries = {
      label: 'VFC',
      color: '#397454',
      unit: 'ms',
      points,
    };
    const pointSelected = vi.fn();

    fixture.componentRef.setInput('chart', {
      category: 'RÉCUPÉRATION',
      title: 'VFC',
      wide: false,
    });
    fixture.componentRef.setInput('series', [series]);
    fixture.componentInstance.pointSelected.subscribe(pointSelected);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.chart-point')).toHaveLength(8);

    (fixture.nativeElement.querySelector('.chart-expand') as HTMLButtonElement).click();
    fixture.detectChanges();

    const modalPoints = fixture.nativeElement.querySelectorAll('.chart-modal .chart-point');
    expect(modalPoints).toHaveLength(10);
    (modalPoints[0] as SVGGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(pointSelected).toHaveBeenCalledWith('2026-12-01');
  });
});
