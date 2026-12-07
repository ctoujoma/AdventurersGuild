/**
 * Qué motor juega cada pelea (CB10). «Ver la pelea» no guarda vídeo: vuelve a jugar la pelea a
 * partir de su montaje (con las cifras de cada uno), su semilla y sus órdenes. Para que las
 * guardadas se sigan viendo igual cuando cambien las reglas, cada una lleva la versión del motor
 * con que se jugó (`engine` en su `CombatSetup`; sin ella, la 1) y se repite con esa.
 *
 * - `ENGINE` (`motor/version.ts`) es la versión en uso: la de las peleas nuevas, que juega el motor
 *   de `core/fight.ts` y `core/combat.ts` (el que cambia).
 * - `FROZEN` guarda las copias congeladas (`motor/vN/`, no se tocan). Una versión con copia se
 *   repite siempre con ella; una sin copia, con el motor en uso.
 *
 * Así sirve para las dos formas de llevar las versiones mientras cambian las reglas (duda abierta
 * con el usuario): congelar una copia por cada fusión que cambie reglas (copiar el motor a
 * `motor/vN/`, añadirla aquí y subir `ENGINE`), o dejar que las de la versión en curso se vean
 * distintas hasta congelarla al final (sin copia, van al motor en uso).
 *
 * Todo lo que repite una pelea guardada (o juega una cuyo resultado se guarda tras jugarla en
 * directo) pasa por aquí: `engineFor(setup)` o `replayCombat`. Las peleas nuevas sin jugador
 * pueden ir directas a `runCombat`: su montaje sale de `setupCombat`, que pone `ENGINE`. Por eso,
 * mientras la versión en uso tenga copia congelada (hoy, la 1), la copia y el motor en uso tienen
 * que dar exactamente lo mismo: lo comprueban las peleas de referencia (`core/peleas.test.ts`).
 * Para cambiar reglas, primero se sube `ENGINE`.
 */
import {
  Combat,
  STEP,
  type CombatEvent,
  type CombatResult,
  type CombatSetup,
  type Order,
  type Unit,
} from '../combat';
import type { OrderInput } from '../fight';
import * as v1 from './v1/combat';
import { STEP as STEP_V1 } from './v1/fight';
import { ENGINE } from './version';

export { ENGINE } from './version';

/** Una pelea (jefe, expedición o encargo) en marcha, la juegue el motor que sea. */
export interface CombatRun {
  readonly units: Unit[];
  readonly events: CombatEvent[];
  readonly orders: Order[];
  readonly step: number;
  /** Segundos desde que empezó. */
  readonly t: number;
  readonly result: CombatResult | null;
  heroes(): Unit[];
  foes(): Unit[];
  unit(id: string): Unit | undefined;
  /** Orden del jugador para el paso de ahora (se guarda para repetirla). */
  order(o: OrderInput<Order>): boolean;
  tick(): void;
  run(): CombatResult;
}

/** Un motor: su versión, su paso fijo y cómo arma una pelea. */
export interface Engine {
  version: number;
  /** Paso fijo de la simulación (s). */
  STEP: number;
  /**
   * La pelea de un montaje. `orders`: las de una pelea ya jugada (se aplican en su paso). `auto`:
   * sin jugador (las habilidades, en cuanto están listas).
   */
  combat(setup: CombatSetup, orders?: readonly Order[], auto?: boolean): CombatRun;
}

/** Las versiones congeladas, cada una con su copia del motor (no se tocan). */
const FROZEN: Readonly<Record<number, Engine>> = {
  1: {
    version: 1,
    STEP: STEP_V1,
    combat: (setup, orders = [], auto = true) => new v1.Combat(setup, orders, auto),
  },
};

/** Las versiones con copia congelada (sus peleas de referencia no se vuelven a grabar). */
export const FROZEN_VERSIONS: readonly number[] = Object.keys(FROZEN).map(Number);

/** El motor en uso (`core/combat.ts`), el que cambia. */
const CURRENT: Engine = {
  version: ENGINE,
  STEP,
  combat: (setup, orders = [], auto = true) => new Combat(setup, orders, auto),
};

/**
 * El motor de una versión: su copia congelada si la tiene; si no, el que está en uso. Sin versión
 * (las peleas guardadas de antes de llevarla), la 1.
 */
export function engineOf(engine: number | undefined): Engine {
  return FROZEN[engine ?? 1] ?? CURRENT;
}

/** El motor con que se jugó (y se repite) una pelea guardada. */
export const engineFor = (setup: Pick<CombatSetup, 'engine'>): Engine => engineOf(setup.engine);

/**
 * Juega una pelea guardada entera con el motor de su versión: sin órdenes (se las apañan) o
 * repitiendo las del jugador. Como `runCombat`, pero para lo que se guarda.
 */
export function replayCombat(setup: CombatSetup, orders?: readonly Order[]): CombatResult {
  return engineFor(setup)
    .combat(setup, orders ?? [], !orders)
    .run();
}
