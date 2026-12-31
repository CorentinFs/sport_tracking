import {
  Component,
  ElementRef,
  HostListener,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

export interface ChartPoint {
  date: string;
  value: number;
}

export interface ChartSeries {
  label: string;
  color: string;
  unit: string;
  points: ReadonlyArray<ChartPoint>;
}

export interface PlannedChart {
  category: string;
  title: string;
  wide: boolean;
  sharedScale?: boolean;
}

interface ChartMarker extends ChartPoint {
  x: number;
  y: number;
}

@Component({
  selector: 'app-chart-card',
  templateUrl: './chart-card.html',
})
export class ChartCard {
  readonly chart = input.required<PlannedChart>();
  readonly series = input.required<ReadonlyArray<ChartSeries>>();
  readonly loading = input(false);
  readonly message = input('');
  readonly pointSelected = output<string>();

  protected readonly expanded = signal(false);
  private readonly graphScroll = viewChild<ElementRef<HTMLElement>>('graphScroll');

  protected readonly dates = computed(() =>
    [...new Set(this.series().flatMap((item) => item.points.map((point) => point.date)))].sort(),
  );
  protected readonly visibleDates = computed(() => {
    const dates = this.dates();
    return this.expanded() ? dates : dates.slice(-8);
  });
  protected readonly graphWidth = computed(() => Math.max(360, this.visibleDates().length * 64));

  protected linePoints(series: ChartSeries): string {
    return this.markersFor(series)
      .map(({ x, y }) => `${x},${y}`)
      .join(' ');
  }

  protected xForDate(index: number): number {
    const dates = this.visibleDates();
    return dates.length === 1
      ? this.graphWidth() / 2
      : 28 + (index * (this.graphWidth() - 56)) / (dates.length - 1);
  }

  protected markersFor(series: ChartSeries): ChartMarker[] {
    const dates = this.visibleDates();
    if (dates.length === 0) {
      return [];
    }

    const allValues = this.chart().sharedScale
      ? this.series().flatMap((item) =>
          item.points
            .filter((point) => dates.includes(point.date))
            .map((point) => point.value),
        )
      : series.points
          .filter((point) => dates.includes(point.date))
          .map((point) => point.value);
    const minimum = Math.min(...allValues);
    const maximum = Math.max(...allValues);
    const range = maximum - minimum || 1;

    return series.points
      .filter((point) => dates.includes(point.date))
      .sort((left, right) => left.date.localeCompare(right.date))
      .map((point) => {
        const dateIndex = dates.indexOf(point.date);
        return {
          ...point,
          x: this.xForDate(dateIndex),
          y: 132 - ((point.value - minimum) / range) * 100,
        };
      });
  }

  protected formatDate(date: string): string {
    const [year, month, day] = date.slice(0, 10).split('-').map(Number);
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(
      new Date(year, month - 1, day),
    );
  }

  protected formatValue(value: number): string {
    return value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  }

  protected selectPoint(date: string): void {
    this.pointSelected.emit(date);
  }

  protected closeExpanded(): void {
    this.expanded.set(false);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.expanded()) {
      this.closeExpanded();
    }
  }

  protected scrollGraph(direction: -1 | 1): void {
    this.graphScroll()?.nativeElement.scrollBy({ left: direction * 480, behavior: 'smooth' });
  }
}
