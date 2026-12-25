import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JEFE_FUERZA, JEFE_PLAZAS } from './balance';
import { bossOf, chainQuest } from './chains';
import { jefeFuerza, missionCombat } from './combat';
import { newGame } from './game';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import { bossChance } from './poder';
import { partyScorer, questEstimate } from './resolve';
import { Rng } from './rng';
import type { Mission } from './model';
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

  it('el jefe es el mismo vaya quien vaya: ni su nivel, ni cuántos, ni la fama', () => {
    const { s, q } = encargo('fijo');
    const boss = bossOf(q)!;
    const de = (ids: number[], lvl: number, rep: number) => {
      const st = { ...s, rep, heroes: s.heroes.map((h) => ({ ...h, lvl })) };
      const m = { id: 'm', quest: chainQuest(st, new Rng('q'), def, paso, 0), daysLeft: 1 };
      const heroIds = ids.map((i) => s.heroes[i]!.id);
      const u = missionCombat(st, { ...m, heroIds } as Mission, boss).units.find(
        (x) => x.id === 'jefe',
      )!;
      return [u.max, u.atk, u.def];
    };
    expect(de([0, 1, 2, 3], 15, 900)).toEqual(de([0], 2, 0));
    // Las historias, de menos a más.
    const fs = CHAINS.flatMap((c) => c.steps.flatMap((x) => (x.boss ? [x.boss] : [])));
    const nv = fs.map((b) => JEFE_FUERZA[b]!.nv);
    expect(nv).toEqual([...nv].sort((a, b) => a - b));
    expect(fs.every((b) => jefeFuerza(b)! > 0)).toBe(true);
  });

  it('más fuertes, mejor; heridos o con el arma en contra, peor', () => {
    const g = { cuantos: 3, vida: 1, poder: 1, arma: 0 };
    const p = bossChance('bestia', g);
    expect(bossChance('bestia', { ...g, vida: 0.6 })).toBeLessThan(p / 1.5);
    expect(bossChance('bestia', { ...g, poder: 0.7 })).toBeLessThan(p / 1.5);
    expect(bossChance('bestia', { ...g, poder: 1.4 })).toBeGreaterThan(p);
    expect(bossChance('bestia', { ...g, arma: -1 })).toBeLessThan(p);
    expect(bossChance('bestia', { ...g, arma: 1 })).toBeGreaterThan(p);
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
