import { Component } from '@angular/core';
import { ChartCard, PlannedChart } from './chart-card';

@Component({
  imports: [ChartCard],
  selector: 'app-charts-page',
  templateUrl: './charts-page.html',
})
export class ChartsPage {
  protected readonly plannedCharts: ReadonlyArray<PlannedChart> = [
    { category: 'RÉCUPÉRATION', title: 'VFC & fréquence cardiaque', wide: true },
    { category: 'PROGRESSION', title: 'VO₂ au fil de l’année', wide: false },
    { category: 'CHARGE', title: 'Charge d’entraînement', wide: false },
    { category: 'VOLUME', title: 'Volume par discipline', wide: false },
    { category: 'INTENSITÉ', title: 'Répartition des zones', wide: false },
  ];
}
