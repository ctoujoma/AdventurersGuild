/**
 * Los jefes que responden a nuestros especiales (usuario, 25 de diciembre): solo los jefes, cada uno a
 * dos colores y siempre que puede. Con Beta (`foeUnits`). Los demás enemigos, solo para medir
 * (`tools/replicas.ts`).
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
  // Es de piedra, y en la biblioteca se guarda silencio.
  archivero: ['amarillo', 'naranja'],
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

export const REPLICA: Omit<Replica, 'colores'> = { p: 1, every: 5, stun: 0.8 };

/** Lo que lleva un jefe para responder. */
export const replicaDe = (foe: string): { replica?: Replica } => {
  const colores = DE_JEFE[foe];
  return colores ? { replica: { ...REPLICA, colores } } : {};
};

/** Los colores que para un enemigo por su ficha (nada: no responde). */
export const paraDe = (foe: string | undefined): readonly Color[] => (foe && DE_JEFE[foe]) || [];

/** Los mismos enemigos, con su reacción los que toque. */
export function conReplica<T extends Unit>(
  foes: T[],
  quien: QuienReplica,
  cifras: Omit<Replica, 'colores'> = REPLICA,
  cuantos = 2,
): T[] {
  return foes.map((u) => {
    if (u.side === 'h') return u;
    const sin = { ...u };
    delete sin.replica;
    if (quien === 'nadie') return sin;
    const jefe = u.foe ? DE_JEFE[u.foe] : undefined;
    if (quien === 'jefe' && !jefe) return sin;
    const kin = u.foe ? (FOES as Record<string, { kin: Kin }>)[u.foe]?.kin : undefined;
    const colores = jefe ? (cuantos > 2 ? TODOS : jefe.slice(0, cuantos)) : kin && [DE_KIN[kin]];
    return colores ? { ...u, replica: { ...cifras, colores } } : sin;
  });
}
