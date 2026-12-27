import { Component, input } from '@angular/core';

export interface PlannedChart {
  category: string;
  title: string;
  wide: boolean;
}

@Component({
  selector: 'app-chart-card',
  templateUrl: './chart-card.html',
})
export class ChartCard {
  readonly chart = input.required<PlannedChart>();
}
