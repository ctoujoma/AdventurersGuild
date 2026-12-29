/**
 * La pelea del visor, paso a paso, para la barra común (T1.2): se vuelve a jugar como la juega el
 * visor (`world/visor/replay.ts`: sin órdenes y con las habilidades solas, con el motor de su
 * versión) y se apunta la vida y la carga de cada uno en cada paso. Así las fichas de arriba y las
 * tarjetas de abajo dicen lo mismo que se ve, en cualquier momento de la repetición.
 */
import type { CombatEvent, CombatResult, CombatSetup } from '../core/combat';
import type { Unit } from '../core/fight';
import type { Intent } from '../core/movimientos';
import { engineFor } from '../core/motor';

export interface Timeline {
  /** Paso fijo del motor (s). */
  STEP: number;
  /** Las unidades al empezar (para nombre, máximo, habilidad…) y al acabar. */
  start: Unit[];
  end: Unit[];
  /** Vida, carga y blanco de cada unidad (en el orden de `start`) en cada paso. */
  hp: number[][];
  charge: (number | undefined)[][];
  target: (string | undefined)[][];
  /** La intención de cada uno en cada paso (T3.3: los iconos y la telegrafía de la repetición). */
  intent: (Intent | undefined)[][];
  events: readonly CombatEvent[];
  result: CombatResult;
}

const cache = new Map<string, Timeline>();

export function timelineOf(setup: CombatSetup): Timeline {
  const { version, STEP, combat } = engineFor(setup);
  const key = `${version}|${setup.seed}|${setup.boss}|${setup.units.map((u) => u.id).join(',')}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = combat(setup, [], true);
  const start = c.units.map((u) => ({ ...u }));
  const hp: number[][] = [];
  const charge: (number | undefined)[][] = [];
  const target: (string | undefined)[][] = [];
  const intent: (Intent | undefined)[][] = [];
  const snap = () => {
    hp.push(c.units.map((u) => u.hp));
    charge.push(c.units.map((u) => u.charge));
    target.push(c.units.map((u) => u.target));
    intent.push(c.units.map((u) => (u.intent ? { ...u.intent, to: [...u.intent.to] } : undefined)));
  };
  snap();
  while (!c.result) {
    c.tick();
    snap();
  }
  const tl: Timeline = {
    STEP,
    start,
    end: c.units.map((u) => ({ ...u })),
    hp,
    charge,
    target,
    intent,
    events: c.events,
    result: c.result!,
  };
  cache.set(key, tl);
  return tl;
}

/** Las unidades tal como están a los `t` segundos de pelea. */
export function unitsAt(tl: Timeline, t: number): Unit[] {
  const s = Math.max(0, Math.min(tl.hp.length - 1, Math.floor(t / tl.STEP)));
  return tl.start.map((u, i) => ({
    ...u,
    hp: tl.hp[s]![i]!,
    charge: tl.charge[s]![i],
    target: tl.target[s]![i],
    intent: tl.intent[s]![i],
    critOpen: false,
  }));
}
