import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FoeId } from '../data/enemigos';
import {
  Combat,
  heroUnit,
  packUnits,
  RITMO,
  setupCombat,
  type CombatEvent,
  type Unit,
} from './combat';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import { AREA } from './movimientos';
import type { ClassId } from './party';
import { Rng } from './rng';

beforeAll(() => setBeta(true));
afterAll(() => setBeta(false));

const DELANTE = ['guerrero', 'picaro'];
const DETRAS = ['mago', 'explorador'];
const heroe = (cls: ClassId, o: Partial<Unit> = {}): Unit => ({
  ...heroUnit({ ...generateHero(new Rng(cls), cls, { cls, rank: 0, tab: 0 }), lvl: 6 }),
  max: 9000,
  hp: 9000,
  response: undefined,
  ...o,
});
/** Dos delante y dos detrás contra esa ficha (`fase`: ya a media vida). */
function contra(foe: FoeId, fase = false, o: Partial<Unit> = {}, seed = 'areas') {
  const hs = [...DELANTE, ...DETRAS].map((c) => heroe(c as ClassId, o));
  const foes = packUnits('bestia', 30, 1, 0, { foe }).map((u) => ({ ...u, max: 90000 }));
  const c = new Combat(setupCombat(seed, 'bestia', hs, foes));
  const jefe = c.foes()[0]!;
  if (fase) jefe.hp = jefe.max / 2 + 1;
  const hasta = (ok: () => boolean, s = 90) => {
    while (!c.result && c.t < s && !ok()) c.tick();
    return c.events;
  };
  return { c, hasta };
}
const de = <K extends CombatEvent['kind']>(es: readonly CombatEvent[], k: K) =>
  es.filter((e): e is Extract<CombatEvent, { kind: K }> => e.kind === k);
/** Suelta ese ataque: a quién alcanza en ese mismo paso y cómo queda cada uno. */
function suelta(foe: FoeId, name: string | undefined, fase = false, o: Partial<Unit> = {}) {
  const { c, hasta } = contra(foe, fase, o);
  const es = hasta(() =>
    de(c.events, 'unleash').some((e) => e.move === 'barrido' && e.name === name),
  );
  const u = de(es, 'unleash').find((e) => e.move === 'barrido' && e.name === name)!;
  expect(u, `${foe} ${name}`).toBeDefined();
  const dados = de(es, 'hit')
    .filter((e) => e.step === u.step && e.from === u.from && !e.quema)
    .map((e) => e.to);
  return { c, u, hasta, dados: [...new Set(dados)] };
}

describe('los ataques de área, cada uno con lo suyo', () => {
  it('el Zarpazo y el aliento de fuego, solo a los de delante; el aliento deja brasas bajo uno', () => {
    for (const foe of ['oso', 'bestia'] as const)
      expect(suelta(foe, 'zarpazo').dados.sort()).toEqual([...DELANTE].sort());
    const { c, u, dados } = suelta('dragona_ceniza', 'aliento');
    expect(dados.sort()).toEqual([...DELANTE].sort());
    const brasas = de(c.events, 'arde').filter((e) => e.step === u.step);
    expect(brasas).toHaveLength(1);
    expect(brasas[0]).toMatchObject({ brasas: true });
    expect(brasas[0]!.s).toBeCloseTo(AREA.brasas.s);
  });

  it('el barrido del jabalí y de la sierpe deja brasas; el de los demás, no', () => {
    const con = (foe: FoeId) => {
      const { c, dados } = suelta(foe, undefined);
      expect(dados).toHaveLength(4);
      return de(c.events, 'arde').filter((e) => e.brasas).length;
    };
    expect([con('jabali'), con('sierpe'), con('sierpe_blanca'), con('trol')]).toEqual([1, 1, 0, 0]);
  });

  it('el aliento helado deja a los cuatro pegando más lento; el Lamento, más flojo', () => {
    const a = suelta('dragona', 'aliento_helado');
    expect(a.dados).toHaveLength(4);
    for (const h of a.c.heroes()) expect(h.ef?.aterido).toBeCloseTo(AREA.aterido.s / RITMO);
    const l = suelta('reina', 'lamento');
    for (const h of l.c.heroes()) expect(h.ef?.flojo).toBeCloseTo(AREA.flojo.s / RITMO);
    // Y se les pasa.
    const t = l.c.t + AREA.flojo.s + 0.2;
    l.hasta(() => l.c.t > t, 200);
    if (!de(l.c.events, 'deja').some((e) => e.step > l.u.step))
      expect(l.c.heroes().some((h) => h.ef?.flojo)).toBe(false);
  });

  it('la ola da a los cuatro y a los de delante los deja sin pegar hasta que vuelven', () => {
    const { c, u, dados, hasta } = suelta('rey_ahogado', 'ola');
    expect(dados).toHaveLength(4);
    const van = de(c.events, 'deja').filter((e) => e.step === u.step);
    expect(van.map((e) => e.to).sort()).toEqual([...DELANTE].sort());
    const t = c.t;
    hasta(() => c.t > t + AREA.arrastre.s - 0.2);
    const pegan = de(c.events, 'hit').filter(
      (e) => e.step > u.step && DELANTE.includes(e.from) && !e.quema,
    );
    const especiales = de(c.events, 'skill').filter((e) => e.step > u.step);
    for (const p of pegan)
      expect(
        especiales.some((s) => s.from === p.from),
        p.from,
      ).toBe(true);
  });

  it('el granizo: seis piedras, cada una a quien toque; si cae quien lo soltó, no caen más', () => {
    for (const foe of ['dragona', 'guardian_nieves'] as const) {
      const { c, u, dados, hasta } = suelta(foe, 'granizo', true);
      expect(dados, foe).toHaveLength(0);
      const ps = de(c.events, 'piedra').filter((e) => e.step === u.step);
      expect(ps).toHaveLength(6);
      const t = c.t;
      hasta(() => c.t > t + 1.5, 200);
      const n = () => de(c.events, 'hit').filter((e) => e.suelta).length;
      expect(n()).toBeGreaterThan(0);
      expect(n()).toBeLessThan(6);
      hasta(() => c.t > t + 4, 200);
      expect(n()).toBe(6);
    }
  });

  it('la lluvia de ceniza quema a los de atrás, y una verde la apaga', () => {
    for (const foe of ['dragona_ceniza', 'jabali'] as const) {
      const { c, dados } = suelta(foe, 'lluvia_ceniza', true, {});
      expect(dados, foe).toHaveLength(0);
      const arden = c.heroes().filter((h) => h.burn);
      for (const id of DETRAS) expect(arden.map((h) => h.id)).toContain(id);
      const mago = c.unit('mago')!;
      mago.response = 'antidoto';
      mago.rcharge = 0;
      expect(c.order({ kind: 'respond', who: 'mago' })).toBe(true);
      expect(c.heroes().some((h) => h.burn)).toBe(false);
    }
  });

  it('todos van en azul: una reacción azul los para', () => {
    const { c, hasta } = contra('oso', false, { response: 'muro', rcharge: 0 });
    hasta(() => c.foes()[0]!.intent?.name === 'zarpazo');
    expect(c.foes()[0]!.intent!.to.sort()).toEqual([...DELANTE].sort());
    expect(c.order({ kind: 'respond', who: 'mago' })).toBe(true);
    expect(c.foes()[0]!.intent).toBeUndefined();
  });
});
