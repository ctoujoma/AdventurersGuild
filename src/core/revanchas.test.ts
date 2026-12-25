import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BOSSES, type BossKind } from '../data/bosses';
import {
  Combat,
  conGolpe,
  fuerzaRevancha,
  heroUnit,
  questFoes,
  setupCombat,
  type CombatEvent,
  type Unit,
} from './combat';
import type { RespuestaId } from './clases';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import type { ClassId } from './party';
import { GOLPE_REVANCHA, REVANCHA } from './revanchas';
import { Rng } from './rng';

beforeAll(() => setBeta(true));
afterAll(() => setBeta(false));

const DELANTE = ['guerrero', 'picaro'];
const DETRAS = ['mago', 'explorador'];
const heroe = (cls: string, o: Partial<Unit> = {}): Unit => ({
  ...heroUnit({
    ...generateHero(new Rng(cls), cls, { cls: cls as ClassId, rank: 0, tab: 0 }),
    lvl: 10,
  }),
  max: 4000,
  response: undefined,
  ...o,
});
/** Dos delante y dos detrás contra la revancha de ese jefe (sin tumbar a nadie). */
function contra(boss: BossKind, clases = [...DELANTE, ...DETRAS], o: Partial<Unit> = {}) {
  const foes = conGolpe(boss, questFoes(boss, [], 'r', 40)).map((u, k) =>
    k ? { ...u, max: 40000 } : { ...u, max: 40000, replica: undefined },
  );
  const c = new Combat(
    setupCombat(
      'r',
      boss,
      clases.map((x) => heroe(x, o)),
      foes,
    ),
  );
  const jefe = c.foes()[0]!;
  const hasta = (ok: () => boolean, s = 40) => {
    const fin = c.t + s;
    while (!c.result && c.t < fin && !ok()) c.tick();
    return ok();
  };
  const id = GOLPE_REVANCHA[boss].id;
  const suelta = () => de(c, 'unleash').find((e) => e.move === id);
  expect(
    hasta(() => !!suelta()),
    boss,
  ).toBe(true);
  return { c, jefe, hasta, u: suelta()! };
}
const de = <K extends CombatEvent['kind']>(c: Combat, k: K) =>
  c.events.filter((e): e is Extract<CombatEvent, { kind: K }> => e.kind === k);

describe('el golpe nuevo de cada jefe en su revancha', () => {
  it('la bestia salta detrás, pega dos veces al mismo y vuelve al frente', () => {
    const { c, jefe, hasta, u } = contra('bestia');
    expect(DETRAS).toContain(u.to[0]);
    hasta(() => false, 4);
    const saltos = de(c, 'trip').filter((e) => e.from === jefe.id && e.salto);
    expect(saltos).toHaveLength(2);
    expect(saltos[1]).toMatchObject({ frente: true });
    const golpes = de(c, 'hit').filter(
      (e) => e.from === jefe.id && e.step > u.step && e.step <= saltos[1]!.step,
    );
    expect(golpes.map((e) => e.to)).toEqual([u.to[0], u.to[0]]);
    expect(golpes[1]!.amount).toBeLessThan(golpes[0]!.amount);
  });

  it('el Archivero calla a todos cuatro segundos, uno tras otro', () => {
    const { c, hasta, u } = contra('archivero');
    hasta(() => false, 1);
    const callados = de(c, 'deja').filter((e) => e.que === 'callado');
    expect(callados.map((e) => e.to).sort()).toEqual([...DELANTE, ...DETRAS].sort());
    for (const e of callados) expect(e.s).toBeCloseTo(REVANCHA.calla.s);
    expect(new Set(callados.map((e) => e.step)).size).toBeGreaterThan(2);
    const fin = u.step + 35;
    hasta(() => c.step >= fin, 5);
    expect(de(c, 'skill').filter((e) => e.step > u.step + 6)).toEqual([]);
    for (const h of c.heroes()) expect(c.choices(h.id).ataque?.why ?? 'maldito').toBe('maldito');
  });

  it('el Rey Ahogado trae a los de atrás y les cae un golpe de los de delante', () => {
    const { c, hasta, u } = contra('ahogado');
    expect([...u.to].sort()).toEqual([...DETRAS].sort());
    hasta(() => false, REVANCHA.remolino.s);
    const golpes = de(c, 'hit').filter(
      (e) => e.step > u.step && DETRAS.includes(e.to) && !DETRAS.includes(e.from),
    );
    expect(golpes.length).toBeGreaterThan(0);
  });

  it('la sierpe se traga a uno, que no hace nada ni le alcanzan, y lo escupe al quitarle bastante', () => {
    const { c, jefe, hasta, u } = contra('sierpe');
    const h = c.unit(u.to[0]!)!;
    expect(h.dentro).toBe('tragado');
    jefe.traga!.falta = 1;
    expect(hasta(() => !h.dentro, 4)).toBe(true);
    expect(de(c, 'libra').at(-1)).toMatchObject({ to: h.id, que: 'tragado' });
    expect(jefe.traga).toBeUndefined();
    expect(
      de(c, 'hit').filter((e) => e.from === h.id && e.step > u.step && e.step < c.step - 1),
    ).toEqual([]);
  });

  it('… y a los seis segundos lo suelta sola', () => {
    const { jefe, hasta, c, u } = contra('sierpe');
    jefe.traga!.falta = 1e9;
    expect(hasta(() => !jefe.traga, 7)).toBe(true);
    expect((c.step - u.step) / 10).toBeCloseTo(REVANCHA.engulle.max, 0);
  });

  it('la piara pasa por todos: antes por los de delante', () => {
    const { c, jefe, hasta, u } = contra('jabali');
    hasta(() => false, 2.2);
    const pasa = de(c, 'hit').filter((e) => e.from === jefe.id && e.suelta && e.step > u.step);
    expect(
      pasa
        .map((e) => e.to)
        .slice(0, 2)
        .sort(),
    ).toEqual([...DELANTE].sort());
    expect(new Set(pasa.map((e) => e.to)).size).toBe(4);
  });

  it('la Reina hace que uno pegue dos veces a los suyos', () => {
    const { c, hasta, u } = contra('reina');
    hasta(() => false, 3.5);
    const hilos = de(c, 'hilo');
    expect(hilos).toHaveLength(2);
    for (const e of hilos) {
      expect(e.from).toBe(u.to[0]);
      expect(e.to).not.toBe(e.from);
      expect(c.unit(e.to)!.side).toBe('h');
    }
    expect(c.unit(u.to[0]!)!.held ?? 0).toBeCloseTo(0);
  });

  it('la dragona encierra a uno; «Auto» va a por el bloque y, al romperlo, sale', () => {
    const { c, hasta, u } = contra('dragona');
    const h = c.unit(u.to[0]!)!;
    expect(h.dentro).toBe('hielo');
    const b = c.foes().find((f) => f.bloque === h.id)!;
    b.hp = 1;
    hasta(() => false, REVANCHA.hielo.auto + 0.2);
    expect(hasta(() => !alivo(b), 5)).toBe(true);
    expect(h.dentro).toBeUndefined();
  });

  it('… el hielo se funde solo y no alarga la pelea', () => {
    const { c, hasta, u } = contra('dragona');
    const b = c.foes().find((f) => f.bloque)!;
    b.hp = b.max = 1e9;
    expect(hasta(() => !alivo(b), 9)).toBe(true);
    expect((c.step - u.step) / 10).toBeCloseTo(REVANCHA.hielo.max, 0);
    const otra = contra('dragona');
    otra.jefe.hp = 0;
    otra.c.tick();
    expect(otra.c.result?.won).toBe(true);
  });

  it('con uno solo en pie, ni lo tragan, ni lo hechizan, ni lo encierran', () => {
    for (const boss of ['sierpe', 'reina', 'dragona'] as const) {
      const foes = conGolpe(boss, questFoes(boss, [], 'r', 40)).map((u) => ({ ...u, max: 9e6 }));
      const c = new Combat(setupCombat('r', boss, [heroe('guerrero', { max: 9e6 })], foes));
      while (!c.result && c.t < 40) c.tick();
      expect(de(c, 'unleash').some((e) => e.move === GOLPE_REVANCHA[boss].id)).toBe(false);
    }
  });

  it('si solo queda en pie el del hielo, la pelea sigue hasta que se funde', () => {
    const { c, hasta } = contra('dragona');
    for (const h of c.heroes()) if (!h.dentro) h.hp = 0;
    const jefe = c.foes()[0]!;
    for (const s of jefe.slots!) s.left = 0.2;
    jefe.hp = jefe.max / 2 - 1;
    hasta(() => false, 6);
    expect(c.result).toBeNull();
  });

  it('una reacción de su color lo para', () => {
    const PARA: Record<BossKind, RespuestaId> = {
      bestia: 'interponerse',
      archivero: 'escudo_arcano',
      ahogado: 'liberar',
      sierpe: 'interponerse',
      jabali: 'interponerse',
      reina: 'liberar',
      dragona: 'liberar',
    };
    for (const boss of Object.keys(BOSSES) as BossKind[]) {
      const id = GOLPE_REVANCHA[boss].id;
      const hs = [...DELANTE, ...DETRAS].map((x, k) =>
        heroe(x, k ? {} : { response: PARA[boss], rcharge: 0, reflejo: 1 }),
      );
      const foes = conGolpe(boss, questFoes(boss, [], 'r', 40)).map((u) => ({
        ...u,
        max: 40000,
        slots: undefined,
      }));
      const c = new Combat(setupCombat('r', boss, hs, foes), [], false);
      while (!c.result && c.t < 30 && c.foes()[0]!.intent?.move !== id) c.tick();
      const g = c.unit('guerrero')!;
      g.rcharge = 0;
      c.order({ kind: 'respond', who: g.id });
      c.tick();
      expect(
        de(c, 'answer').some((e) => e.move === id),
        boss,
      ).toBe(true);
    }
  });

  it('las revanchas, más duras cada vez; lo demás, igual', () => {
    expect([undefined, 1, 2, 3, 4].map(fuerzaRevancha)).toEqual([1, 1.3, 1.45, 1.6, 1.6]);
  });
});

const alivo = (u: Unit) => u.hp > 0;
