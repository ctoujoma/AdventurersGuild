import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FOES } from '../data/enemigos';
import { Combat, heroUnit, packUnits, setupCombat, type CombatEvent, type Unit } from './combat';
import { TUNEL } from './filas';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import type { ClassId } from './party';
import { Rng } from './rng';

beforeAll(() => setBeta(true));
afterAll(() => setBeta(false));

const heroe = (cls: string, o: Partial<Unit> = {}): Unit => ({
  ...heroUnit({
    ...generateHero(new Rng(cls), cls, { cls: cls as ClassId, rank: 0, tab: 0 }),
    lvl: 10,
  }),
  max: 40000,
  hp: 40000,
  response: undefined,
  ...o,
});
const de = <K extends CombatEvent['kind']>(c: Combat, k: K) =>
  c.events.filter((e): e is Extract<CombatEvent, { kind: K }> => e.kind === k);

/** Contra una sanguijuela, hasta que se mete bajo tierra. */
function contra(clases: string[], o: Partial<Unit> = {}, cuantas = 1) {
  const foes = packUnits('sierpe', 40, cuantas, 0, { foe: 'sanguijuelas' }).map((u) => ({
    ...u,
    max: 40000,
    hp: 40000,
  }));
  const c = new Combat(
    setupCombat(
      't',
      'sierpe',
      clases.map((x) => heroe(x, o)),
      foes,
    ),
  );
  const hasta = (ok: () => boolean, s = 40) => {
    const fin = c.t + s;
    while (!c.result && c.t < fin && !ok()) c.tick();
    return ok();
  };
  const viaje = () => de(c, 'trip').find((e) => e.tunel);
  expect(hasta(() => !!viaje())).toBe(true);
  const v = viaje()!;
  return { c, hasta, v, u: c.unit(v.from)! };
}

describe('«Bajo tierra» de las sanguijuelas', () => {
  it('es de las sanguijuelas de las marismas', () => {
    expect(FOES.sanguijuelas.moves.map((m) => m.id)).toContain('tunel');
  });

  it('sale debajo de uno de los de atrás, le pega una vez y vuelve al frente', () => {
    const { c, hasta, v, u } = contra(['guerrero', 'picaro', 'mago', 'explorador']);
    expect(['mago', 'explorador']).toContain(v.to);
    expect(u.dentro).toBe('tierra');
    const t0 = c.step;
    expect(hasta(() => !u.dentro, 3)).toBe(true);
    expect((c.step - t0) / 10).toBeCloseTo(TUNEL.va, 0);
    const pega = de(c, 'hit').filter((e) => e.from === u.id && e.step >= t0);
    expect(pega.map((e) => e.to)).toEqual([v.to]);
    expect(hasta(() => de(c, 'trip').filter((e) => e.tunel).length === 2, 2)).toBe(true);
    expect(de(c, 'trip').at(-1)).toMatchObject({ from: u.id, frente: true, tunel: true });
    expect(hasta(() => !u.dentro, 3)).toBe(true);
  });

  it('bajo tierra no le alcanza nadie', () => {
    const { c, hasta, u } = contra(['guerrero', 'picaro', 'mago', 'explorador'], {}, 3);
    const t0 = c.step;
    hasta(() => !u.dentro, 3);
    expect(de(c, 'hit').filter((e) => e.to === u.id && e.step > t0 && e.step < c.step)).toEqual([]);
  });

  it('sin nadie detrás, va a por los de delante', () => {
    const { v } = contra(['guerrero', 'picaro']);
    expect(['guerrero', 'picaro']).toContain(v.to);
  });

  it('una Trampa puesta no la caza', () => {
    const { c, hasta, u, v } = contra(['guerrero', 'mago', 'explorador'], { trampa: 1 });
    hasta(() => !u.dentro, 3);
    expect(de(c, 'cepo')).toEqual([]);
    expect(de(c, 'hit').some((e) => e.from === u.id && e.to === v.to)).toBe(true);
  });

  it('aunque todas estén abajo a la vez, la pelea sigue y se acaba', () => {
    for (let k = 0; k < 12; k++) {
      const foes = packUnits('sierpe', 14, 2, 0, { foe: 'sanguijuelas' });
      const c = new Combat(
        setupCombat(
          `fin-${k}`,
          'sierpe',
          ['guerrero', 'mago', 'clerigo'].map((x) => heroe(x, { max: 900, hp: 900 })),
          foes,
        ),
      );
      while (!c.result && c.t < 400) c.tick();
      expect(c.result).toBeTruthy();
    }
  });
});
