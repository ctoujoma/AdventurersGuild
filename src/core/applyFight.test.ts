import { describe, expect, it } from 'vitest';
import { DOWNED_HP } from './balance';
import { applyFight, deathOf, duelo, setLife } from './applyFight';
import { generateHero } from './generate';
import type { Hero } from './model';
import { Rng } from './rng';

const hero = (id: string, cls: Hero['cls'], traits: string[] = []): Hero => {
  const h = generateHero(new Rng(`af-${id}`), id, { rank: 1, tab: 1, cls });
  h.traits = traits.map((t) => ({ id: t }) as Hero['traits'][number]);
  h.hp = 1;
  return h;
};

describe('applyFight: una regla para todas las peleas (T4.1)', () => {
  it('quien no cae acaba con su vida; con desgaste, solo pierde esa parte', () => {
    const a = hero('a', 'guerrero');
    const b = hero('b', 'mago');
    applyFight([a, b], { downed: [], hp: { a: 0.4, b: 0.8 } }, { death: 0 }, new Rng('x'));
    expect(a.hp).toBeCloseTo(0.4);
    expect(b.hp).toBeCloseTo(0.8);
    const c = hero('c', 'guerrero');
    applyFight([c], { downed: [], hp: { c: 0.4 } }, { death: 0, wear: 0.5 }, new Rng('x'));
    expect(c.hp).toBeCloseTo(0.7);
  });

  it('quien cae queda grave y solo él puede morir; con `one`, uno como mucho', () => {
    const a = hero('a', 'guerrero');
    const b = hero('b', 'picaro');
    const c = hero('c', 'mago');
    const out = applyFight(
      [a, b, c],
      { downed: ['a', 'b'], hp: { a: 0, b: 0, c: 0.9 } },
      { death: 1, one: true },
      new Rng('y'),
    );
    expect(out.downed.map((h) => h.id)).toEqual(['a', 'b']);
    for (const h of [a, b]) {
      expect(h.hp).toBeGreaterThanOrEqual(DOWNED_HP[0]);
      expect(h.hp).toBeLessThanOrEqual(DOWNED_HP[1]);
    }
    expect(out.fallen).toHaveLength(1);
    expect(out.fallen[0]!.hero).toBe(a);
  });

  it('en las expediciones la muerte se decide luego, y quien ya iba grave va al suelo', () => {
    const a = hero('a', 'guerrero');
    a.hp = 0.1;
    const out = applyFight(
      [a],
      { downed: ['a'], over: { a: 5 } },
      { death: 1, graveFall: 1, later: true },
      new Rng('z'),
      setLife,
    );
    expect(a.hp).toBe(0);
    expect(out.floor).toEqual([{ hero: a, over: 5 }]);
    expect(out.fallen).toHaveLength(0);
  });

  it('los asaltos no curan', () => {
    const a = hero('a', 'guerrero');
    a.hp = 0.5;
    applyFight([a], { downed: [], hp: { a: 0.9 } }, { death: 0, onlyDown: true }, new Rng('w'));
    expect(a.hp).toBe(0.5);
  });

  it('el cobarde a veces huye y el clérigo a veces salva (U7)', () => {
    const fates = { cobarde: 0, clerigo: 0, muere: 0 };
    for (let i = 0; i < 400; i++) {
      const a = hero('a', 'guerrero', ['cobarde']);
      const cl = hero('cl', 'clerigo');
      fates[deathOf(a, [a, cl], new Rng(`d-${i}`)).fate]++;
    }
    expect(fates.cobarde).toBeGreaterThan(0);
    expect(fates.clerigo).toBeGreaterThan(0);
    expect(fates.muere).toBeGreaterThan(0);
    // El clérigo no se salva a sí mismo.
    const cl = hero('cl', 'clerigo');
    for (let i = 0; i < 50; i++) expect(deathOf(cl, [cl], new Rng(`e-${i}`)).fate).toBe('muere');
  });

  it('el leal sufre el doble; con la capilla, la mitad', () => {
    expect(duelo(hero('a', 'guerrero'), { cap: 0 })).toBe(10);
    expect(duelo(hero('b', 'guerrero', ['leal']), { cap: 0 })).toBe(20);
    expect(duelo(hero('c', 'guerrero', ['leal']), { cap: 2 })).toBe(10);
  });
});
