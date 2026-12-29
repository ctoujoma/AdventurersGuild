import { describe, expect, it } from 'vitest';
import { DECK } from './casa';
import { pathTo, wayBack, type Leg, type Spot3, type Walk } from './vida';

const W: Walk = { half: 181, ladders: [-133, -159], lectern: 83, cushion: -66 };
const HOME: Spot3 = { x: 66, up: 0.6, z: 15 };

/** Si (`x`, `z`) cae en las tablas de la galería (y no en el hueco del roble). */
const onDeck = (x: number, z: number) =>
  Math.abs(x) <= W.half && (Math.abs(x) >= W.half - DECK.wing ? z >= 5 : z >= DECK.back);

/** Los puntos del camino, cada poco. */
function walk(from: Spot3, legs: readonly Leg[]) {
  const out: (Spot3 & { climb: boolean })[] = [];
  let p = from;
  for (const l of legs) {
    for (let i = 0, k = 0; i <= 20; k = ++i / 20)
      out.push({
        x: p.x + (l.x - p.x) * k,
        up: p.up + (l.up - p.up) * k,
        z: p.z + (l.z - p.z) * k,
        climb: !!l.climb,
      });
    p = l;
  }
  return out;
}

describe('los paseos del cronista', () => {
  for (const floor of [0, 1, 2, 3])
    for (const top of [0, 1, 2])
      it(`planta ${floor}, con galerías hasta la ${top}: ni vuela ni atraviesa el hueco`, () => {
        for (const x of [-150, -60, 0, 70, 150]) {
          const legs = pathTo(W, x, floor, top);
          const all = [...walk(HOME, legs), ...walk(legs.at(-1)!, wayBack(HOME, legs))];
          for (const p of all) if (p.up > 1 && !p.climb) expect(onDeck(p.x, p.z)).toBe(true);
          // Solo se sube y se baja por las escaleras de mano.
          for (const p of all) if (p.climb) expect(W.ladders).toContain(p.x);
          expect(all.at(-1)).toMatchObject(HOME);
          expect(legs.at(-1)!.up).toBeCloseTo(Math.min(floor, top) * 106 + 0.6);
        }
      });
});
