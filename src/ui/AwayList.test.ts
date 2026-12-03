import { describe, expect, it } from 'vitest';
import { emptyStats } from '../core/feats';
import { newGame, reduce } from '../core/game';
import { awayRows } from './AwayList';

describe('la lista «Fuera» de PC', () => {
  it('sale quien está fuera, con lo que espera respuesta primero', () => {
    let s = newGame('fuera');
    delete s.tutorial;
    s.stats = { ...emptyStats(), maxLvl: 8 };
    s.food = 60;
    for (const h of s.heroes) {
      h.lvl = 8;
      h.status = 'ok';
      delete h.guard;
      delete h.job;
    }
    s.building.rooms.find((r) => r.type === 'mapas')!.level = 3;
    expect(awayRows(s)).toEqual([]);
    const ids = s.heroes.map((h) => h.id);
    s = reduce(s, { type: 'send', questId: s.quests[0]!.id, heroIds: ids.slice(0, 1) });
    s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: ids.slice(1, 3), rations: 10 });
    expect(awayRows(s).map((r) => r.go)).toEqual([
      { exp: s.expeditions![0]!.id },
      { trip: s.missions[0]!.id },
    ]);
    const e = s.expeditions![0]!;
    e.pending = { kind: 'cofre', h: e.hours, until: e.hours + 6 };
    s.missions[0]!.waiting = true;
    const rows = awayRows(s);
    expect(rows.every((r) => r.wait)).toBe(true);
    expect(rows[0]!.sub).toBe('¡Pregunta qué hacer!');
    s.missions[0]!.waiting = false;
    expect(awayRows(s)[0]!.go).toEqual({ exp: e.id });
    expect(awayRows(s)[1]!.title).toMatch(/ · 1$/);
  });
});
