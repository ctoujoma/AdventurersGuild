/**
 * Prototipo (en medida, sin decidir): los enemigos que responden a nuestros especiales. De momento
 * solo lo piden el Campo de pruebas y `tools/replicas.ts`: en el juego nadie lo lleva.
 */
import { FOES, type Kin } from '../data/enemigos';
import type { Unit } from './combat';
import type { Replica } from './fight';
import type { ColorR3 } from './movimientos';

type Color = Exclude<ColorR3, 'negro'>;

export type QuienReplica = 'nadie' | 'jefe' | 'todos';

/** Lo que para cada jefe: primero lo suyo y luego otro. */
const DE_JEFE: Readonly<Record<string, readonly Color[]>> = {
  // El lobo se aparta de los golpes; a la Reina no se le reza delante; el aleteo deshace las áreas…
  bestia: ['rojo', 'naranja'],
  ahogado: ['morado', 'rojo'],
  sierpe: ['verde', 'naranja'],
  jabali: ['naranja', 'morado'],
  reina: ['amarillo', 'azul'],
  dragona: ['azul', 'naranja'],
};
/** El de los demás, por su clase. */
const DE_KIN: Readonly<Record<Kin, Color>> = {
  bestia: 'rojo',
  muerto: 'morado',
  alimana: 'verde',
  gente: 'rojo',
  trasgo: 'rojo',
  gigante: 'naranja',
  dragon: 'azul',
};

const TODOS: readonly Color[] = ['rojo', 'naranja', 'azul', 'verde', 'morado', 'amarillo'];

export const REPLICA: Omit<Replica, 'colores'> = { p: 0.5, every: 12, stun: 0.8 };

/** Los mismos enemigos, con su reacción los que toque. */
export function conReplica<T extends Unit>(
  foes: T[],
  quien: QuienReplica,
  cifras: Omit<Replica, 'colores'> = REPLICA,
  cuantos = 2,
): T[] {
  if (quien === 'nadie') return foes;
  return foes.map((u) => {
    if (u.side === 'h') return u;
    const jefe = u.foe ? DE_JEFE[u.foe] : undefined;
    if (quien === 'jefe' && !jefe) return u;
    const kin = u.foe ? (FOES as Record<string, { kin: Kin }>)[u.foe]?.kin : undefined;
    const colores = jefe ? (cuantos > 2 ? TODOS : jefe.slice(0, cuantos)) : kin && [DE_KIN[kin]];
    return colores ? { ...u, replica: { ...cifras, colores } } : u;
  });
}
