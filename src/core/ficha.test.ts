import { describe, expect, it } from 'vitest';
import { combatStats, heroUnit, heroUnitV1 } from './ficha';
import { generateHero } from './generate';
import { Rng } from './rng';
import { equip } from './resolve';
import { setBeta } from './motor/beta';
import { GEAR } from '../data/items';
import { Combat, setupCombat, type Unit } from './combat';
import type { Hero, Item } from './model';
import type { ClassId } from './party';

const hero = (cls: ClassId, lvl = 5): Hero => {
  const h = generateHero(new Rng(`ficha-${cls}`), `f-${cls}`, { rank: 1, tab: 1, cls });
  h.lvl = lvl;
  return h;
};
const item = (pred: (g: (typeof GEAR)[number]) => boolean): Item => {
  const g = GEAR.find(pred)!;
  return { id: 'x', ...g } as Item;
};

describe('la ficha de combate (CB2, v2)', () => {
  it('con Beta apagada, la cuenta de siempre (v1)', () => {
    setBeta(false);
    const h = { ...equip([hero('guerrero')])[0]!, id: 'g', name: 'G' };
    expect(heroUnit(h)).toEqual(heroUnitV1(h));
    setBeta(true);
    expect(heroUnit(h)).not.toEqual(heroUnitV1(h));
    setBeta(false);
  });

  it('el guerrero arriba de vida, pero no al doble del mago', () => {
    const g = combatStats(hero('guerrero'));
    const m = combatStats(hero('mago'));
    expect(g.max).toBeGreaterThan(m.max);
    expect(g.max).toBeLessThan(2 * m.max);
  });

  it('la Destreza da ritmo, esquiva y crítico; la Mente, habilidades', () => {
    const h = hero('picaro');
    const a = combatStats(h);
    const b = combatStats({ ...h, attrs: { ...h.attrs, D: h.attrs.D + 4, M: h.attrs.M + 4 } });
    expect(b.every).toBeLessThan(a.every);
    expect(b.dodge).toBeGreaterThan(a.dodge);
    expect(b.crit).toBeGreaterThan(a.crit);
    expect(b.mind).toBeGreaterThan(a.mind);
    expect(b.cool).toBeLessThan(a.cool);
  });

  it('equipo por ranura: arma golpe, cuerpo defensa y vida, ventajas', () => {
    const h = hero('guerrero');
    const bare = combatStats(h, {});
    const arma = item((g) => g.icon === 'hacha' && g.rarity === 2);
    const cuerpo = item((g) => g.icon === 'escudo' && g.perk === 'guard');
    const amuleto = item((g) => g.icon === 'amuleto' && g.perk === 'ward');
    const capa = item((g) => g.perk === 'ambush');
    const luck = item((g) => g.perk === 'luck');
    expect(combatStats(h, { arma }).atk).toBeGreaterThan(bare.atk);
    const body = combatStats(h, { cuerpo });
    expect(body.def).toBeGreaterThan(bare.def);
    expect(body.max).toBeGreaterThan(bare.max);
    expect(body.guard).toBe(0.15);
    expect(combatStats(h, { complemento: amuleto }).brace).toBeGreaterThan(0);
    expect(combatStats(h, { complemento: capa }).first).toBe(true);
    expect(combatStats(h, { complemento: capa }).cool).toBe(0);
    expect(combatStats(h, { arma: luck }).crit).toBeGreaterThan(bare.crit);
  });
});

describe('el motor v2: defensa que multiplica, fallos y esquivas', () => {
  const foe = (def: number): Unit => ({
    id: 'jefe',
    side: 'e',
    name: 'J',
    kind: 'jefe',
    max: 10000,
    hp: 0,
    atk: 0.001,
    def,
    every: 99,
    cool: 99,
  });
  const striker: Unit = {
    id: 'h',
    side: 'h',
    name: 'H',
    kind: 'guerrero',
    max: 100,
    hp: 0,
    atk: 20,
    def: 0,
    every: 1,
    cool: 0,
    crit: 0,
  };
  const dealt = (def: number) => {
    setBeta(true);
    const c = new Combat(setupCombat('def', 'bestia', [striker], [foe(def)]));
    for (let i = 0; i < 300; i++) c.tick();
    setBeta(false);
    const hits = c.events.filter((e) => e.kind === 'hit');
    const misses = c.events.filter((e) => e.kind === 'miss');
    const avg = hits.reduce((a, e) => a + (e.kind === 'hit' ? e.amount : 0), 0) / hits.length;
    return { avg, misses: misses.length, hits: hits.length };
  };

  it('defensa 5 quita un 20 %, 10 un 33 %', () => {
    const d0 = dealt(0).avg;
    expect(dealt(5).avg / d0).toBeCloseTo(0.8, 1);
    expect(dealt(10).avg / d0).toBeCloseTo(0.667, 1);
  });

  it('a veces un golpe falla', () => {
    const r = dealt(0);
    expect(r.misses).toBeGreaterThan(0);
    expect(r.misses / (r.misses + r.hits)).toBeLessThan(0.12);
  });
});
