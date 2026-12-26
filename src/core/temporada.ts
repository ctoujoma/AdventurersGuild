/**
 * Lo ganado en la temporada (el mes, en hora universal), para el tablón de renombre
 * (`docs/online.md`, fase 3). Se cuenta comparando la partida antes y después de cada cambio: solo
 * suma lo que se gana, así que perder fama no baja del tablón.
 */
import { msg } from '../textos';
import type { GameState, TrophyIcon } from './model';

export interface Cifras {
  fama: number;
  jefes: number;
  asaltos: number;
  encargos: number;
}
export type Cual = keyof Cifras;
export const CUALES: readonly Cual[] = ['fama', 'jefes', 'asaltos', 'encargos'];

export interface Temporada extends Cifras {
  /** «2026-12». */
  mes: string;
  /** Este mes se ha usado el modo prueba para sacar algo: no cuenta para la Comarca. */
  trucos?: boolean;
}

export const mesDe = (ms: number): string => new Date(ms).toISOString().slice(0, 7);

/** Lo de este mes (a cero si aún no se ha ganado nada). */
export function temporadaDe(s: GameState, mes: string): Temporada {
  return s.temporada?.mes === mes
    ? s.temporada
    : { mes, fama: 0, jefes: 0, asaltos: 0, encargos: 0 };
}

const lleva = (s: GameState): Cifras => ({
  fama: s.rep,
  jefes: s.stats?.bosses ?? 0,
  asaltos: s.stats?.raids ?? 0,
  encargos: s.stats?.wins ?? 0,
});

/** La partida de después, con lo ganado apuntado. */
export function apuntaTemporada(antes: GameState, despues: GameState, mes: string): GameState {
  if (antes === despues || antes.seed !== despues.seed) return despues;
  const [a, b] = [lleva(antes), lleva(despues)];
  if (!CUALES.some((k) => b[k] > a[k])) return despues;
  const va = { ...temporadaDe(despues, mes) };
  for (const k of CUALES) va[k] += Math.max(0, b[k] - a[k]);
  return { ...despues, temporada: va };
}

/** Se ha usado un truco del modo prueba. */
export const conTrucos = (s: GameState, mes: string): GameState => ({
  ...s,
  temporada: { ...temporadaDe(s, mes), trucos: true },
});

/** Lo que se lleva cada puesto del podio de la Comarca. */
const COPAS: readonly { icon: TrophyIcon; value: number }[] = [
  { icon: 'copa_oro', value: 150 },
  { icon: 'copa_plata', value: 110 },
  { icon: 'copa_bronce', value: 80 },
];
export interface Premio {
  mes: string;
  puesto: number;
}

/** La copa de una temporada acabada: un trofeo más del arcón (una por mes). */
export function daCopa(s: GameState, { mes, puesto }: Premio): GameState {
  const copa = COPAS[puesto - 1];
  const id = `temporada-${mes}`;
  if (!copa || s.trophies.some((x) => x.id === id)) return s;
  const p = { puesto, mes: msg(`tablon.meses.m${Number(mes.slice(5))}`), ano: mes.slice(0, 4) };
  return {
    ...s,
    trophies: [
      ...s.trophies,
      {
        id,
        name: msg('tablon.copa.nombre', p),
        desc: msg('tablon.copa.que', p),
        ...copa,
        who: '',
        place: '',
        day: s.day,
        temporada: mes,
      },
    ],
  };
}
