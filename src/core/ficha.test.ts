import { describe, expect, it } from 'vitest';
import { combatStats, descubreGafe, heroUnit, heroUnitV1 } from './ficha';
import { generateHero } from './generate';
import { Rng } from './rng';
import { equip } from './resolve';
import { setBeta } from './motor/beta';
import { GEAR } from '../data/items';
import { Combat, setupCombat, type Unit } from './combat';
import type { Hero, Item } from './model';
import type { ClassId, TraitId } from './party';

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
    // Suerte (U4): como el afortunado, se libra una vez de caer (ya no da crítico).
    expect(combatStats(h, { arma: luck }).luck).toBe(bare.luck + 1);
    expect(combatStats(h, { arma: luck }).crit).toBe(bare.crit);
  });

  it('la tabla (U3): rasgos y moral pasan a la pelea por su habilidad', () => {
    const h = { ...hero('explorador'), traits: [], morale: 50 };
    const base = combatStats(h, {});
    const con = (id: TraitId) => combatStats({ ...h, traits: [{ id }] }, {});
    expect(con('curtido').max).toBe(base.max + 6);
    expect(con('cojo').max).toBe(base.max - 6);
    expect(con('velo').mind).toBeGreaterThan(base.mind);
    expect(con('supersticioso').mind).toBeLessThan(base.mind);
    expect(con('valiente').atk).toBeGreaterThan(base.atk);
    const animado = combatStats({ ...h, morale: 90 }, {});
    expect(animado.max).toBeGreaterThan(base.max);
    expect(animado.atk).toBeGreaterThan(base.atk);
    expect(animado.crit).toBeGreaterThan(base.crit);
  });

  it('el afortunado se libra una vez; con Suerte, dos', () => {
    const h = { ...hero('picaro'), traits: [{ id: 'afortunado' as const }] };
    const luck = item((g) => g.perk === 'luck');
    expect(combatStats(h, {}).luck).toBe(1);
    // El báculo de ceniza no es de su clase: no cuenta. La hoja de Vadoverde, sí.
    expect(combatStats(h, { arma: luck }).luck).toBe(1);
    const hoja = item((g) => g.perk === 'luck' && g.icon === 'espada');
    expect(combatStats(h, { arma: hoja }).luck).toBe(2);
  });

  it('el gafe hace fallar a su grupo, salvo que alguien lleve Amparo', () => {
    const g = { ...hero('guerrero'), traits: [{ id: 'gafe' as const }] };
    const m = { ...hero('mago'), traits: [] };
    expect(combatStats(m, {}, { party: [g, m] }).miss).toBeGreaterThan(0);
    expect(combatStats(m, {}, { party: [m] }).miss).toBe(0);
    const amparo = item((g) => g.icon === 'amuleto' && g.perk === 'ward');
    const ma = { ...m, worn: { complemento: amparo } };
    expect(combatStats(ma, undefined, { party: [g, ma] }).miss).toBe(0);
    expect(combatStats(g, {}, { party: [g, ma] }).miss).toBe(0);
  });

  it('arma con aptitud (U6): el mandoble al guerrero, la varita a la maga', () => {
    const espada = item((g) => g.icon === 'espada' && g.rarity === 3);
    const varita = item((g) => g.icon === 'varita' && g.rarity === 2);
    const gain = (cls: ClassId, arma: Item) =>
      combatStats(hero(cls), { arma }).atk - combatStats(hero(cls), {}).atk;
    expect(gain('guerrero', espada)).toBeGreaterThan(gain('mago', espada));
    expect(gain('mago', varita)).toBeGreaterThan(gain('guerrero', varita));
  });

  it('coraza y escudo estorban a pícaro, maga y explorador (la capa no)', () => {
    const coraza = item((g) => g.icon === 'coraza' && g.rarity === 1);
    const capa = item((g) => g.icon === 'capa' && g.rarity === 2);
    for (const cls of ['picaro', 'mago', 'explorador'] as const) {
      const h = hero(cls);
      expect(combatStats(h, { cuerpo: coraza }).every).toBeGreaterThan(combatStats(h, {}).every);
      expect(combatStats(h, { cuerpo: capa }).every).toBe(combatStats(h, {}).every);
    }
    const g = hero('guerrero');
    expect(combatStats(g, { cuerpo: coraza }).every).toBe(combatStats(g, {}).every);
  });

  it('los bonos de Supervivencia de un arma dan vida, no golpe (T2.4)', () => {
    // La espada de soldado (Combate 1, Supervivencia 1) frente a la oxidada (Combate 1).
    const soldado = item((g) => g.icon === 'espada' && g.rarity === 1);
    const oxidada = item((g) => g.icon === 'espada' && g.rarity === 0);
    for (const cls of ['guerrero', 'picaro'] as const) {
      const h = hero(cls);
      const a = combatStats(h, { arma: oxidada });
      const b = combatStats(h, { arma: soldado });
      expect(b.atk).toBe(a.atk);
      expect(b.max).toBe(a.max + 3);
    }
  });

  it('el gafe oculto se descubre tras una pelea con el motor nuevo (T2.4)', () => {
    const mk = () => [
      { traits: [{ id: 'valiente' as const }, { id: 'gafe' as const, hidden: true }] },
      { traits: [{ id: 'leal' as const }, { id: 'afortunado' as const, hidden: true }] },
    ];
    const v1 = mk();
    expect(descubreGafe(v1, 1)).toEqual([]);
    expect(v1[0]!.traits[1]!.hidden).toBe(true);
    const v2 = mk();
    expect(descubreGafe(v2, 2)).toEqual([v2[0]]);
    expect(v2[0]!.traits[1]!.hidden).toBe(false);
    // Los otros rasgos ocultos, no (esos, al volver de un encargo).
    expect(v2[1]!.traits[1]!.hidden).toBe(true);
  });

  it('un complemento con efecto da también sus bonos (U6)', () => {
    const sombra = item((g) => g.icon === 'ganzua' && g.perk === 'ambush');
    const h = hero('picaro');
    expect(combatStats(h, { complemento: sombra }).crit).toBeGreaterThan(combatStats(h, {}).crit);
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
  const dealt = (def: number, miss = 0) => {
    setBeta(true);
    const c = new Combat(setupCombat('def', 'bestia', [{ ...striker, miss }], [foe(def)]));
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

  it('la suerte deja en pie una vez a quien iba a caer', () => {
    setBeta(true);
    const lucky: Unit = { ...foe(0), id: 'jefe', max: 30, luck: 1 };
    const c = new Combat(setupCombat('suerte', 'bestia', [{ ...striker, atk: 200 }], [lucky]));
    let saved = 0;
    while (!c.result) c.tick();
    setBeta(false);
    for (const e of c.events) if (e.kind === 'hit' && e.saved) saved++;
    expect(saved).toBe(1);
    expect(c.result!.won).toBe(true);
  });

  it('a veces un golpe falla', () => {
    const r = dealt(0);
    expect(r.misses).toBeGreaterThan(0);
    expect(r.misses / (r.misses + r.hits)).toBeLessThan(0.12);
  });

  it('con un gafe en el grupo, se falla más', () => {
    const a = dealt(0);
    const b = dealt(0, 0.3);
    expect(b.misses / (b.misses + b.hits)).toBeGreaterThan(a.misses / (a.misses + a.hits) + 0.15);
  });
});
