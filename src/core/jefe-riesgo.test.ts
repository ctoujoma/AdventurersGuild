import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JEFE_NIVEL_MIN, JEFE_PLAZAS } from './balance';
import { bossOf, chainQuest } from './chains';
import { jefeFuerza, jefePara, missionCombat } from './combat';
import { newGame } from './game';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import { bossChance, poderPara } from './poder';
import { partyScorer, questEstimate } from './resolve';
import { Rng } from './rng';
import { suggestParty } from './suggest';
import type { Hero, Mission } from './model';
import { CHAINS } from '../data/chains';

const def = CHAINS.find((c) => c.steps.some((x) => x.boss))!;
const paso = def.steps.findIndex((x) => x.boss);
const encargo = (seed: string) => {
  const s = newGame(seed);
  s.heroes = Array.from({ length: 5 }, (_, i) => {
    const h = generateHero(new Rng(`${seed}-${i}`), `h${i}`, { rank: 2, tab: 2 });
    h.lvl = 6 + i;
    return h;
  });
  return { s, q: chainQuest(s, new Rng(seed), def, paso, 0) };
};

describe('el riesgo de un jefe de historia (Beta)', () => {
  beforeEach(() => setBeta(true));
  afterEach(() => setBeta(false));

  it('siempre admite un grupo entero; sin Beta, lo de siempre', () => {
    for (let k = 0; k < 20; k++) expect(encargo(`p${k}`).q.slots).toBe(JEFE_PLAZAS);
    setBeta(false);
    expect(
      new Set(Array.from({ length: 30 }, (_, k) => encargo(`p${k}`).q.slots)).size,
    ).toBeGreaterThan(1);
  });

  it('la fuerza del jefe escala solo con el nivel, con un mínimo de nivel, y no con cuántos van', () => {
    const { s, q } = encargo('nivel');
    const boss = bossOf(q)!;
    const vida = (ids: number[], lvl: number, extra: Partial<Hero> = {}, rep = 0) => {
      const st = { ...s, rep, heroes: s.heroes.map((h) => ({ ...h, lvl, ...extra })) };
      const quest = chainQuest(st, new Rng('q'), def, paso, 0);
      const m = { id: 'm', quest, daysLeft: 1, heroIds: ids.map((i) => s.heroes[i]!.id) };
      return missionCombat(st, m as Mission, boss).units.find((x) => x.id === 'jefe')!.max;
    };
    const cuatro = [0, 1, 2, 3];
    // Ni el equipo ni la fama lo cambian; el nivel, sí.
    expect(vida(cuatro, 9, { worn: {} }, 900)).toBe(vida(cuatro, 9));
    expect(vida(cuatro, 12)).toBeGreaterThan(vida(cuatro, 9));
    // Vayan los que vayan, el mismo jefe; y por debajo de su nivel mínimo, también.
    expect(vida([0], 9)).toBe(vida(cuatro, 9));
    expect(vida([0, 1, 2], 9)).toBe(vida(cuatro, 9));
    expect(vida(cuatro, 1)).toBe(vida(cuatro, JEFE_NIVEL_MIN[boss]!));
    // Un novato de relleno no lo hace más flojo.
    expect(jefeFuerza(boss, [15, 15, 15, 1], 4)).toBe(jefeFuerza(boss, [15, 15, 15, 15], 4));
  });

  it('los primeros jefes se piensan para tres; los últimos y las revanchas, para cuatro', () => {
    expect(jefePara('bestia', { slots: 4 })).toBe(3);
    expect(jefePara('bestia', { slots: 4, revancha: 1 })).toBe(4);
    expect(jefePara('dragona', { slots: 4 })).toBe(4);
    // Uno de antes, sin sitio para el cuarto, conserva su dificultad.
    expect(jefePara('dragona', { slots: 3 })).toBe(3);
    expect(jefeFuerza('dragona', [12, 12, 12], 3)).toBeLessThan(
      jefeFuerza('dragona', [12, 12, 12], 4)!,
    );
  });

  it('más fuertes, mejor; heridos o con el arma en contra, peor', () => {
    const g = { cuantos: 3, vida: 1, poder: 1, arma: 0, nivel: 8 };
    const p = bossChance('bestia', g);
    expect(bossChance('bestia', { ...g, vida: 0.6 })).toBeLessThan(p / 1.5);
    expect(bossChance('bestia', { ...g, poder: 0.7 })).toBeLessThan(p / 1.5);
    expect(bossChance('bestia', { ...g, poder: 1.4 })).toBeGreaterThan(p);
    expect(bossChance('bestia', { ...g, arma: -1 })).toBeLessThan(p);
    expect(bossChance('bestia', { ...g, arma: 1 })).toBeGreaterThan(p);
  });

  it('la raya de la hoja es el poder con que ese grupo lo tendría hecho', () => {
    const g = { cuantos: 4, vida: 0.8, arma: 0.5, nivel: 10 };
    expect(bossChance('sierpe', { ...g, poder: poderPara('sierpe', g, 0.75) })).toBeCloseTo(0.75);
  });

  it('lo que pide la hoja no cambia con cuántos van ni con su vida; lo que puede el grupo, sí', () => {
    const { s, q } = encargo('raya');
    const hs = s.heroes.slice(0, 4).map((h) => ({ ...h, lvl: 9 }));
    const barra = (n: number, hp = 1) =>
      questEstimate(
        q,
        hs.slice(0, n).map((h) => ({ ...h, hp })),
        s.fac,
      ).jefe!;
    for (const x of [barra(1), barra(3), barra(4, 0.5)])
      expect(x.pide).toBeCloseTo(barra(4).pide, 10);
    expect(barra(3).poder).toBeLessThan(barra(4).poder);
    expect(barra(4, 0.5).poder).toBeLessThan(barra(4).poder);
  });

  it('contra un jefe se sugiere el grupo lleno, también cuando con menos ya es pan comido', () => {
    const { s, q } = encargo('lleno');
    s.heroes = s.heroes.map((h) => ({ ...h, lvl: 15, attrs: { F: 10, D: 10, M: 10 }, morale: 80 }));
    s.quests = [q];
    const r = suggestParty(s, q.id);
    expect('ids' in r && r.ids).toHaveLength(JEFE_PLAZAS);
    // Y el cuarto no perjudica.
    const p = (n: number) => questEstimate(q, s.heroes.slice(0, n), s.fac).total;
    expect(p(4)).toBeGreaterThanOrEqual(p(3));
  });

  it('la hoja y el grupo sugerido hacen la misma cuenta', () => {
    const { s, q } = encargo('cuenta');
    expect(bossOf(q)).toBeDefined();
    const cuenta = partyScorer(q, s.heroes, s.fac);
    cuenta.push(1);
    cuenta.push(4);
    cuenta.pop();
    const p = cuenta.push(2);
    expect(p).toBeCloseTo(questEstimate(q, [s.heroes[1]!, s.heroes[2]!], s.fac).total, 10);
  });
});
