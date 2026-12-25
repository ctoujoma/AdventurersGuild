import { describe, expect, it } from 'vitest';
import { GUARIDA_DIAS, GUARIDA_FAMA } from './balance';
import { bossOf } from './chains';
import { endDay, newGame, reduce } from './game';
import { guaridas, visitaDe, visitable, vuelvenJefes } from './guaridas';
import type { DawnEvent, GameState } from './model';
import { resolveMission } from './resolve';
import { Rng } from './rng';
import { tx } from '../textos';

/** Una partida con la historia de la bestia cumplida (y otra sin jefe, y otra a medias). */
function conBestia(vencido?: number): GameState {
  const s = newGame('guarida');
  s.mode = 'libre';
  s.day = 40;
  s.quests = [];
  s.chains = [
    { id: 'hondogris', step: 4, status: 'hecha', twists: 0, vencido },
    { id: 'caravana', step: 3, status: 'hecha', twists: 0 },
    { id: 'sierpe', step: 1, status: 'activa', twists: 0 },
  ];
  return s;
}

describe('guaridas de los jefes', () => {
  it('solo las de historias cumplidas con jefe; las de antes, ya de vuelta', () => {
    expect(guaridas(conBestia())).toEqual([
      { id: 'hondogris', boss: 'bestia', lugar: 'el vado', faltan: 0 },
    ]);
  });

  it('descansa diez días y, al volver, se avisa una vez', () => {
    const s = conBestia(36);
    expect(guaridas(s)[0]).toMatchObject({ hace: 4, faltan: GUARIDA_DIAS - 4 });
    expect(visitable(s, 'hondogris')).toBe(false);
    expect(reduce(s, { type: 'visitar', id: 'hondogris' })).toBe(s);
    const ev: DawnEvent[] = [];
    for (let d = 40; d < 50; d++) vuelvenJefes({ ...s, day: d }, ev);
    expect(ev).toHaveLength(1);
    expect(tx(ev[0]!.t)).toMatch(/^La bestia de Hondogrís ha vuelto/);
    expect(visitable({ ...s, day: 46 }, 'hondogris')).toBe(true);
  });

  it('la visita va al tablón con su jefe, una sola vez, y no quita sitio a otro encargo', () => {
    const s = reduce(conBestia(), { type: 'visitar', id: 'hondogris' });
    const q = visitaDe(s, 'hondogris')!;
    expect(bossOf(q)).toBe('bestia');
    expect(q.place).toBe('el vado');
    expect(q.chain).toBeUndefined();
    expect(reduce(s, { type: 'visitar', id: 'hondogris' })).toBe(s);
    const sin = endDay(conBestia()).quests.length;
    expect(endDay(s).quests.length).toBe(sin + 1);
  });

  it('con un grupo de camino no se puede preparar otra', () => {
    let s = reduce(conBestia(), { type: 'visitar', id: 'hondogris' });
    const q = visitaDe(s, 'hondogris')!;
    s = reduce(s, { type: 'send', questId: q.id, heroIds: [s.heroes[0]!.id] });
    expect(s.missions).toHaveLength(1);
    expect(visitable(s, 'hondogris')).toBe(false);
  });

  it('al repetir, muy poca fama y sin trofeo', () => {
    const s = reduce(conBestia(), { type: 'visitar', id: 'hondogris' });
    s.rep = 100;
    const quest = visitaDe(s, 'hondogris')!;
    quest.challenges = quest.challenges.map((c) => ({ ...c, diff: 0 }));
    let gana = 0;
    for (let i = 0; i < 12; i++) {
      const x = structuredClone(s);
      const r = resolveMission(
        x,
        { id: `m${i}`, quest, heroIds: x.heroes.map((h) => h.id), daysLeft: 1 },
        new Rng(`v${i}`),
      );
      if (r.outcome === 'Fracaso' || r.outcome === 'Desastre') continue;
      gana++;
      expect(x.rep).toBe(100 + GUARIDA_FAMA);
      expect(x.trophies).toHaveLength(s.trophies.length);
    }
    expect(gana).toBeGreaterThan(0);
  });

  it('ida y vuelta: al vencerlo, vuelve a descansar y trae materiales', () => {
    let ganadas = 0;
    for (let i = 0; i < 6; i++) {
      let s = conBestia(1);
      s.rng = i * 7919 + 1;
      s.heroes = s.heroes.map((h) => ({ ...h, lvl: 30 }));
      s = reduce(s, { type: 'visitar', id: 'hondogris' });
      const quest = visitaDe(s, 'hondogris')!;
      quest.slots = 4;
      s = reduce(s, { type: 'send', questId: quest.id, heroIds: s.heroes.map((h) => h.id) });
      for (let d = 0; d < 6 && !s.reports.some((r) => r.fight?.boss); d++) s = endDay(s);
      const r = s.reports.find((x) => x.fight?.boss)!;
      expect(r).toBeDefined();
      const cs = s.chains!.find((c) => c.id === 'hondogris')!;
      if (r.fight!.won) {
        ganadas++;
        expect(cs.vencido).toBeGreaterThan(38);
        expect(visitable(s, 'hondogris')).toBe(false);
      } else expect(cs.vencido).toBe(1);
      expect(cs.status).toBe('hecha');
    }
    expect(ganadas).toBeGreaterThan(0);
  });
});
