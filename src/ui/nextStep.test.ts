import { describe, expect, it } from 'vitest';
import { emptyStats } from '../core/feats';
import { newGame, nextPayment, reduce, salaries } from '../core/game';
import type { GameState } from '../core/model';
import { nextSteps } from './nextStep';

/** Partida sin tutorial, con veteranos en casa y la sala de mapas lista para expediciones. */
function ready(seed: string): GameState {
  const s = newGame(seed);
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
  return s;
}
const ids = (s: GameState) => nextSteps(s).map((x) => x.id.split(':')[0]);

describe('«¿Qué hago ahora?»', () => {
  it('con el tutorial en marcha no da consejos', () => {
    expect(nextSteps(newGame('tutorial', { tutorial: true }))).toEqual([]);
  });

  it('lo que espera respuesta va primero y lleva al visor', () => {
    let s = ready('espera');
    const two = s.heroes.slice(0, 2).map((h) => h.id);
    s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: two, rations: 10 });
    const e = s.expeditions![0]!;
    e.pending = { kind: 'cofre', h: e.hours, until: e.hours + 6 };
    const first = nextSteps(s)[0]!;
    expect(first.urgent).toBe(true);
    expect(first.go).toEqual({ exp: e.id });
    expect(first.sub).toBe('Un cofre medio enterrado: quedan 6 h para decidir');
  });

  it('el asalto sin guardia, y deja de avisar al poner a alguien', () => {
    const s = ready('asalto');
    s.raid = { day: s.day + 1, band: 'Los del Cuervo', strength: 3, warned: true };
    expect(ids(s)).toContain('asalto');
    s.heroes[0]!.guard = true;
    expect(ids(s)).not.toContain('asalto');
  });

  it('el pago que no llega, solo la víspera', () => {
    const s = ready('pago');
    s.gold = 0;
    const pay = nextPayment(s)!;
    s.day = pay.day - 3;
    expect(ids(s)).not.toContain('pago');
    s.day = pay.day - 1;
    expect(ids(s)).toContain('pago');
    s.gold = pay.amount + salaries(s);
    expect(ids(s)).not.toContain('pago');
  });

  it('la cocina casi llena: a recoger', () => {
    const s = ready('cola');
    const k = s.building.rooms.find((r) => r.type === 'cocina')!;
    s.food = 0;
    s.queue = { ...(s.queue ?? {}), [k.id]: { food: 7 } };
    const st = nextSteps(s).find((x) => x.id === `cola:${k.id}`);
    expect(st?.go).toEqual({ room: k.id });
  });
});
