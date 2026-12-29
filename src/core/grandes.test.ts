import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { RANKS, HUMILDE, pagaLibre } from './balance';
import { bossOf } from './chains';
import { missionCombat } from './combat';
import { endDay, newGame, reduce, tickMissions } from './game';
import { generateHero } from './generate';
import {
  cuentaEnTablon,
  encargo,
  escenaGuardian,
  grandeEncargo,
  ponHumilde,
  rivalesDe,
} from './grandes';
import type { GameState, Quest } from './model';
import { setBeta } from './motor/beta';
import { questEstimate, partyScorer } from './resolve';
import { Rng } from './rng';
import { GUARDIANES_SUELTOS, guardianDe } from '../data/rivales';
import { DAY_SECONDS } from './balance';

const enRango = (id: string, seed = 'g'): GameState => {
  const s = newGame(seed);
  s.mode = 'libre';
  s.rep = RANKS.find((r) => r.id === id)!.at;
  s.heroes = (['guerrero', 'mago', 'clerigo', 'picaro'] as const).map((cls, i) => ({
    ...generateHero(new Rng(`h${i}`), `h${i}`, { rank: 3, tab: 1, cls }),
    lvl: 10,
  }));
  return s;
};
const mediana = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

describe('los grandes encargos y los humildes', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('la paga sube con el rango; en Leyenda, casi el doble que en Cobre', () => {
    expect(pagaLibre(0)).toBe(0.5);
    expect(pagaLibre(6)).toBeCloseTo(0.89, 2);
  });

  it('los grandes pagan mucho más que los corrientes', () => {
    const s = enRango('oro');
    const rng = new Rng('x');
    const pagas = (f: () => Quest) => mediana(Array.from({ length: 200 }, () => f().reward));
    expect(pagas(() => grandeEncargo(s, rng))).toBeGreaterThan(pagas(() => encargo(s, rng)) * 1.8);
  });

  it('sin conocer a nadie, no hay enemigo con nombre; con un jefe vencido, sí, y sin su botín', () => {
    const s = enRango('leyenda');
    expect(rivalesDe(s)).toEqual([]);
    s.chains = [{ id: 'hondogris', step: 2, status: 'hecha', twists: 0 }];
    expect(rivalesDe(s)).toHaveLength(1);
    const rng = new Rng('j');
    const qs = Array.from({ length: 200 }, () => grandeEncargo(s, rng)).filter(
      (q) => q.grande?.boss,
    );
    expect(qs.length).toBeGreaterThan(80);
    for (const q of qs) {
      expect(bossOf(q)).toBe('bestia');
      expect(q.item).toBeUndefined();
      expect(q.guarida).toBeUndefined();
    }
    // Su versión fuerte, rara vez, puede pasar de 2.000.
    const fuertes = qs.filter((q) => q.revancha);
    expect(fuertes.length).toBeGreaterThan(5);
    expect(fuertes.length).toBeLessThan(qs.length / 2);
    expect(Math.max(...fuertes.map((q) => q.reward))).toBeGreaterThan(2000);
  });

  it('contra un guardián: sale él, el riesgo cuadra y al ganarle solo da oro', () => {
    for (const key of GUARDIANES_SUELTOS) expect(guardianDe(key), key).not.toBeNull();
    const s = enRango('platino');
    s.bestiary = { 'guardian:viejo_golem': { n: 1, day: 1 } };
    const rng = new Rng('v');
    let q = grandeEncargo(s, rng);
    while (!q.grande?.guardian) q = grandeEncargo(s, rng);
    const ids = s.heroes.map((h) => h.id);
    const est = questEstimate(q, s.heroes, s.fac, s.arbol);
    expect(est.jefe).toBeDefined();
    const sc = partyScorer(q, s.heroes, s.fac, s.arbol);
    let p = 0;
    ids.forEach((_, i) => (p = sc.push(i)));
    expect(p).toBeCloseTo(est.total, 6);

    q.challenges[0]!.diff = 5;
    s.quests = [q];
    let t = reduce(s, { type: 'send', questId: q.id, heroIds: ids });
    expect(t.missions).toHaveLength(1);
    const foe = missionCombat(t, t.missions[0]!, bossOf(q)!).units.find((u) => u.side === 'e')!;
    expect(foe.foe).toBe('golem');
    expect(escenaGuardian(q)?.exp).toMatchObject({ heading: 'ruinas', foe: 2, guardian: true });
    // Hasta que llega ante él; ahí espera a que el jugador diga.
    t.missions[0]!.daysLeft = 1;
    t.clock = DAY_SECONDS * 0.99;
    t = tickMissions(t).next;
    expect(t.missions[0]!.waiting).toBe(true);
    const equipo = t.inventory.length;
    t = reduce(t, { type: 'boss', id: t.missions[0]!.id });
    const r = t.reports[0]!;
    expect(r.fight?.won).toBe(true);
    expect(r.fight?.exp?.guardian).toBe(true);
    expect(t.gold).toBeGreaterThan(s.gold + q.reward * 0.7);
    expect(t.inventory.length).toBe(equipo);
    expect(t.bestiary!['guardian:viejo_golem']!.n).toBe(2);
  });

  it('desde Plata, siempre hay uno humilde de más; antes, no', () => {
    const rng = new Rng('h');
    const bajo = enRango('hierro');
    expect(ponHumilde(bajo, rng)).toBe(false);
    for (const id of ['plata', 'leyenda']) {
      const s = endDay(enRango(id));
      const hs = s.quests.filter((q) => q.humilde);
      expect(hs).toHaveLength(1);
      expect(cuentaEnTablon(hs[0]!)).toBe(false);
      expect(hs[0]!.slots).toBeLessThanOrEqual(2);
      expect(hs[0]!.danger).toBeLessThanOrEqual(1);
      expect(ponHumilde(s, rng)).toBe(false);
    }
    expect(HUMILDE.desde).toBe(2);
  });
});
