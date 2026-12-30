import { FacteursZones, Seance } from './seance-api.service';

export function calculateTrainingLoad(seance: Seance, factors: FacteursZones): number {
  const zoneTimes = [seance.tZone1, seance.tZone2, seance.tZone3, seance.tZone4, seance.tZone5];
  const zoneFactors = [
    factors.facteur_t_zone_1,
    factors.facteur_t_zone_2,
    factors.facteur_t_zone_3,
    factors.facteur_t_zone_4,
    factors.facteur_t_zone_5,
  ];

  return zoneTimes.reduce<number>((load, seconds, index) => {
    const duration =
      typeof seconds === 'number' && Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
    return load + (duration * zoneFactors[index]) / 60;
  }, 0);
}
