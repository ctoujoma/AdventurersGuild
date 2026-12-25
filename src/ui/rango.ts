import { gradoAt, gradoDe, gradoPaso, gradoRango, romano, RANKS } from '../core/balance';
import { customOf } from '../core/game';
import type { GameState } from '../core/model';
import { CREST_COLORS } from '../data/custom';
import { t } from '../textos';
import { rankShield, type RangoEscudo } from '../world/props';

/** El rango del gremio, como lo enseña su escudo. */
export function rangoEscudo(s: Pick<GameState, 'rep'>): RangoEscudo {
  const g = gradoDe(s.rep);
  return { rango: gradoRango(g), paso: Math.min(3, gradoPaso(g)) };
}

/** «plata II». */
export const gradoNombre = (g: number) =>
  t('rangos.grado', { rango: RANKS[gradoRango(g)]!.name, n: romano(gradoPaso(g)) });

/** Lo que lleva hecho del escalón en el que está, de 0 a 1. */
export function gradoAvance(rep: number): number {
  const g = gradoDe(rep);
  const de = gradoAt(g);
  return (rep - de) / (gradoAt(g + 1) - de);
}

/** El escudo del gremio con un rango (por defecto, el suyo). */
export function escudoDe(s: GameState, r: RangoEscudo = rangoEscudo(s)) {
  const c = customOf(s);
  const col = CREST_COLORS[c.color];
  return rankShield(col.field, col.dark, c.symbol, r);
}
