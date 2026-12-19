import { describe, expect, it } from 'vitest';
import { MAX_DOWN, MAX_UP } from '../../core/balance';
import { newGame } from '../../core/game';
import { laxly, problem, roomAt, spanOf, spotIssue } from '../../core/rooms';
import { ROOMS, type RoomType } from '../../data/rooms';
import { buildChoice, targetsFor } from './works';

/** Una partida con las obras abiertas, rango alto y unos huecos excavados más. */
function game() {
  const s = { ...newGame('rapido'), mode: 'libre' as const, gold: 9999, rep: 400 };
  s.building = { ...s.building, cols: 6, dug: [...s.building.dug, '0,-2', '1,-2'] };
  return s;
}
const types = Object.keys(ROOMS) as RoomType[];

describe('obras: atajos de rendimiento', () => {
  it('spotIssue solo descarta huecos que problem() también descarta', () => {
    const s = game();
    const b = s.building;
    for (const type of types)
      for (let f = -MAX_DOWN; f <= MAX_UP + 1; f++)
        for (let c = 0; c < spanOf(b); c++) {
          if (roomAt(b, c, f) || !spotIssue(b, type, c, f)) continue;
          const room = { id: 'x', type, col: c, floor: f, w: 1, h: 1, level: 1, spent: 0 };
          // Sin el borrador: los apoyos solo se miran al pagar (en el borrador, la de al lado
          // puede quedar en el aire un momento; la que se pone, no: lo mira `finish`).
          const err = problem({ ...b, rooms: [...b.rooms, room] });
          expect(err, `${type} en ${c},${f}`).not.toBeNull();
        }
  });

  it('buildChoice dice lo mismo que la lista completa de sitios', () => {
    const s = game();
    laxly(() => {
      for (const type of types) {
        const list = targetsFor(s, { kind: 'build', type });
        const got = buildChoice(s, type);
        expect(got.ok, type).toBe(list.length > 0);
        const own = ROOMS[type].unique && s.building.rooms.some((r) => r.type === type);
        if (own && list.length) expect(got.cost).toBe(Math.min(...list.map((x) => x.cost)));
      }
    });
  });
});
