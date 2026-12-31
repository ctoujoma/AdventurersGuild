import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { acechadorArt } from '../art/acechadores';
import { expFoeArt } from '../art/expFoes';
import { foeDef } from '../data/enemigos';
import { expRival } from '../data/rivales';
import { ATAQUES } from './clases';
import { Combat, heroUnit, packUnits, setupCombat, type CombatEvent, type Unit } from './combat';
import { SALTO } from './filas';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import type { ClassId } from './party';
import { Rng } from './rng';

beforeAll(() => setBeta(true));
afterAll(() => setBeta(false));

const heroe = (cls: ClassId, id: string, o: Partial<Unit> = {}): Unit => ({
  ...heroUnit({ ...generateHero(new Rng(id), id, { cls, rank: 0, tab: 0 }), lvl: 6 }),
  // Que aguante: aquí se mira quién va a por quién.
  max: 4000,
  hp: 4000,
  // (Sin reacciones: que nadie pare el salto.)
  response: undefined,
  ...o,
});
const grupo = (o: Partial<Record<ClassId, Partial<Unit>>> = {}) =>
  (['guerrero', 'picaro', 'mago', 'explorador'] as const).map((c) => heroe(c, c, o[c]));

function pelea(
  hs: Unit[],
  n = 4,
  acechan = 1,
  seed = 'acecha',
): { c: Combat; corre: (s: number) => CombatEvent[] } {
  const foes = packUnits(
    'bestia',
    60,
    n,
    0,
    { foe: 'lobos', acecha: 'lobo_acechador' },
    acechan,
  ).map((u) => ({ ...u, max: 9000, hp: 9000 }));
  const c = new Combat(setupCombat(seed, 'bestia', hs, foes));
  return {
    c,
    corre: (s) => {
      while (c.t < s && !c.result) c.tick();
      return c.events;
    },
  };
}
const de = <K extends CombatEvent['kind']>(es: CombatEvent[], k: K) =>
  es.filter((e): e is Extract<CombatEvent, { kind: K }> => e.kind === k);

describe('los acechadores', () => {
  it('uno por manada, el último y detrás; nunca todos', () => {
    const { c } = pelea(grupo());
    const foes = c.units.filter((u) => u.side === 'e');
    expect(foes.map((f) => f.foe)).toEqual(['lobos', 'lobos', 'lobos', 'lobo_acechador']);
    expect(foes.map((f) => f.row)).toEqual([0, 0, 0, 1]);
    const solo = packUnits('bestia', 10, 1, 0, { foe: 'lobos', acecha: 'lobo_acechador' }, 1);
    expect(solo[0]!.foe).toBe('lobos');
  });

  it('los murciélagos y las avispas también llevan el suyo, de otro color', () => {
    for (const [h, i] of [
      ['bosque', 5],
      ['bosque', 6],
      ['sierra', 5],
    ] as const) {
      const r = expRival(h, i);
      expect(foeDef(r.acecha)?.acecha).toBe(true);
      expect(acechadorArt(r.acecha)).toBeDefined();
      expect(acechadorArt(r.acecha)).not.toBe(expFoeArt(h, i).art);
    }
  });

  it('avisa, salta sobre uno de la segunda línea y se queda pegando allí', () => {
    const { c, corre } = pelea(grupo());
    const es = corre(14);
    const salto = de(es, 'trip').find((e) => e.salto)!;
    expect(['mago', 'explorador']).toContain(salto.to);
    const lobo = c.units.find((u) => u.id === salto.from)!;
    expect(lobo.colado).toBe(true);
    const golpes = de(es, 'hit').filter((e) => e.from === lobo.id);
    expect(golpes.length).toBeGreaterThan(1);
    // Antes de caer no pega, y todos los golpes van a los de detrás.
    const cae = salto.step + Math.floor(SALTO / 0.1);
    for (const g of golpes) {
      expect(g.step).toBeGreaterThanOrEqual(cae);
      expect(['mago', 'explorador']).toContain(g.to);
    }
  });

  it('con «Auto» se gira uno solo a por él, y tras un momento', () => {
    const { corre } = pelea(grupo());
    const es = corre(16);
    const salto = de(es, 'trip').find((e) => e.salto)!;
    const van = de(es, 'trip').filter((e) => e.dentro);
    expect(new Set(van.map((e) => e.from)).size).toBe(1);
    expect(van[0]!.to).toBe(salto.from);
    expect(van[0]!.step).toBeGreaterThan(salto.step);
  });

  it('Provocar lo saca de detrás', () => {
    const { c, corre } = pelea(grupo());
    corre(12);
    const lobo = c.units.find((u) => u.foe === 'lobo_acechador')!;
    expect(lobo.colado).toBe(true);
    c.units.find((u) => u.id === 'guerrero')!.taunt = 9;
    const n = c.events.length;
    corre(18);
    expect(lobo.colado).toBeFalsy();
    const golpes = de(c.events.slice(n), 'hit').filter((e) => e.from === lobo.id);
    expect(golpes.length).toBeGreaterThan(0);
    for (const g of golpes) expect(g.to).toBe('guerrero');
  });

  it('la Trampa se queda puesta y lo caza en el aire: no llega, y solo entonces recarga', () => {
    const { c, corre } = pelea(grupo({ explorador: { ability: 'trampa', charge: 0 } }));
    const es = corre(20);
    const puesta = de(es, 'trampa')[0]!;
    const cepo = de(es, 'cepo')[0]!;
    expect(puesta.from).toBe('explorador');
    expect(cepo.step).toBeGreaterThan(puesta.step);
    const cae = c.units.find((u) => u.id === cepo.to)!;
    expect(cae.foe).toBe('lobo_acechador');
    expect(de(es, 'hit').some((e) => e.from === cae.id && e.step <= cepo.step)).toBe(false);
    // Sin recargar mientras está puesta: la siguiente, tras una recarga entera.
    const otra = de(corre(60), 'trampa')[1];
    if (otra) expect((otra.step - cepo.step) * 0.1).toBeGreaterThan(ATAQUES.trampa.every);
  });

  it('las peleas con acechadores se repiten igual', () => {
    const a = pelea(grupo()).corre(30);
    const b = pelea(grupo()).corre(30);
    expect(a).toEqual(b);
  });
});

describe('a quién pegan los enemigos', () => {
  it('una manada no va toda a por uno, y cambian de blanco de vez en cuando', () => {
    const { corre } = pelea(grupo(), 3, 0);
    const es = corre(40);
    const quien = new Map<string, Set<string>>();
    const cuenta: Record<string, number> = {};
    for (const h of de(es, 'hit'))
      if (h.from.startsWith('jefe') || h.from.startsWith('enemigo') || !h.to.startsWith('e')) {
        if (!['guerrero', 'picaro'].includes(h.to)) continue;
        quien.set(h.from, (quien.get(h.from) ?? new Set()).add(h.to));
        cuenta[h.to] = (cuenta[h.to] ?? 0) + 1;
      }
    expect(Object.keys(cuenta).sort()).toEqual(['guerrero', 'picaro']);
    const total = cuenta.guerrero! + cuenta.picaro!;
    for (const n of Object.values(cuenta)) expect(n / total).toBeGreaterThan(0.25);
    expect([...quien.values()].some((s) => s.size > 1)).toBe(true);
  });

  it('no avisan todos a la vez ni al mismo', () => {
    const es = pelea(grupo(), 3, 0).corre(16);
    const av = de(es, 'intent');
    expect(new Set(av.map((e) => e.step)).size).toBe(av.length);
    expect(new Set(av.flatMap((e) => e.to)).size).toBeGreaterThan(1);
  });

  it('el que provoca se los lleva a todos', () => {
    const { c, corre } = pelea(grupo(), 3, 0);
    corre(5);
    c.units.find((u) => u.id === 'picaro')!.taunt = 8;
    const n = c.events.length;
    corre(9);
    const es = c.events.slice(n);
    expect(de(es, 'hit').filter((h) => h.to === 'guerrero').length).toBeLessThanOrEqual(1);
  });
});

describe('la Trampa y los que llegan a pie', () => {
  /** El guerrero y el pícaro caen enseguida: la manada va a por los de detrás. */
  const cae = { max: 30, hp: 30 };
  const sin = (trampa: boolean) =>
    pelea(
      grupo({
        guerrero: cae,
        picaro: cae,
        ...(trampa ? { explorador: { ability: 'trampa', charge: 0 } } : {}),
      }),
      3,
      0,
    );

  it('sin nadie delante, el primero que va a por los de detrás la pisa y no llega aún', () => {
    const { corre } = sin(true);
    const es = corre(40);
    const va = de(es, 'trip').find((e) => e.cepo)!;
    const cepo = de(es, 'cepo')[0]!;
    expect(va.salto).toBeFalsy();
    expect(cepo.to).toBe(va.from);
    expect((cepo.step - va.step) * 0.1).toBeCloseTo(va.go, 0);
    const golpes = de(es, 'hit').filter((e) => e.from === va.from && e.step > va.step);
    expect(golpes[0]!.step).toBeGreaterThan(cepo.step);
    // Al soltarse sigue desde allí hasta su blanco.
    const luego = de(es, 'trip').find((e) => e.from === va.from && e.step > cepo.step)!;
    expect(['mago', 'explorador']).toContain(luego.to);
  });

  it('con gente delante, nadie llega a pie hasta ella (solo la pisa el que carga)', () => {
    const { corre } = pelea(grupo({ explorador: { ability: 'trampa', charge: 0 } }), 3, 0);
    const es = corre(30);
    expect(de(es, 'trip').some((e) => e.cepo)).toBe(false);
    for (const x of de(es, 'cepo'))
      expect(de(es, 'unleash').some((e) => e.from === x.to && e.step === x.step)).toBe(true);
  });
});
