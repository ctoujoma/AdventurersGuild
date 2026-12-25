import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JEFE_PLAZAS } from './balance';
import { bossOf, chainQuest } from './chains';
import { medidaJefe } from './combat';
import { newGame } from './game';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import { bossChance } from './poder';
import { partyScorer, questEstimate } from './resolve';
import { Rng } from './rng';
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

  it('el jefe pesa más cuantos más van', () => {
    const de = [1, 2, 3, 4].map((n) => medidaJefe('bestia', 10, 8, n));
    expect(de).toEqual([...de].sort((a, b) => a - b));
  });

  it('heridos, con el suelo grande o con el arma en contra, peor', () => {
    const g = { cuantos: 3, vida: 1, medida: 1, arma: 0 };
    const p = bossChance('bestia', g);
    expect(bossChance('bestia', { ...g, vida: 0.6 })).toBeLessThan(p / 1.5);
    expect(bossChance('bestia', { ...g, medida: 0.8 })).toBeLessThan(0.1);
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
