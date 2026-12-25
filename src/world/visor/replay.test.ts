import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Combat, foeUnits, heroUnit, setupCombat } from '../../core/combat';
import { RESPUESTAS } from '../../core/clases';
import { STEP } from '../../core/fight';
import { setBeta } from '../../core/motor/beta';
import { newGame } from '../../core/game';
import { battleSetup } from '../../core/expedition';
import { engineFor } from '../../core/motor';
import type { Expedition, Heading } from '../../core/model';
import { Guion, scriptOf } from './replay';

function fight(heading: Heading, foe: number, dist = 3) {
  const s = newGame('replay');
  for (const h of s.heroes) h.lvl = 8;
  const ids = s.heroes.slice(0, 3).map((h) => h.id);
  const e = { heading, heroIds: ids, seed: 'replay', hours: 30 } as Expedition;
  return { setup: battleSetup(s, e, dist, foe), ids };
}

describe('la repetición del visor es la pelea de verdad', () => {
  it('cada golpe de un héroe sale en el guion, con lo que quitó', () => {
    const { setup, ids } = fight('sierra', 3);
    // Con el motor de su versión (como el visor).
    const c = engineFor(setup).combat(setup, [], true);
    c.run();
    const real = c.events.filter((e) => e.kind === 'hit' && ids.includes(e.from));
    const sc = scriptOf(setup, ids, 1);
    const blows = sc.heroes.flatMap((h) => h.acts.flatMap((a) => a.blows));
    expect(blows.length).toBe(real.length);
    const sum = (xs: number[]) => xs.reduce((a, x) => a + x, 0);
    expect(sum(blows.map((b) => b.amount))).toBe(
      sum(real.map((e) => (e.kind === 'hit' ? e.amount : 0))),
    );
  });

  it('al ganar, el último cae con un golpe de un héroe (no solo)', () => {
    const { setup, ids } = fight('sierra', 3);
    const sc = scriptOf(setup, ids, 1);
    expect(sc.won).toBe(true);
    const at = sc.foes[0]!.downAt;
    expect(sc.foes[0]!.taken.some((x) => x.at === at && !x.heal)).toBe(true);
  });

  it('cada especial de un héroe sale en el guion con su id y su blanco (R3, parte 4)', () => {
    const { setup, ids } = fight('sierra', 3);
    const c = engineFor(setup).combat(setup, [], true);
    c.run();
    const real = c.events.filter((e) => e.kind === 'skill' && ids.includes(e.from));
    expect(real.length).toBeGreaterThan(0);
    const sc = scriptOf(setup, ids, 1);
    const acts = sc.heroes.flatMap((h) => h.acts.filter((a) => a.skill));
    expect(acts.length).toBe(real.length);
    for (const a of acts) {
      // Va a un enemigo o a uno de los suyos (Curar y Barrera), o a nadie en concreto.
      if (a.skill === 'curar' || a.skill === 'barrera') expect(a.foe).toBeUndefined();
      if (a.skill === 'curar') expect(a.kind).toBe('cura');
    }
  });

  it('las cargas de los especiales (4b, con Beta): cuándo empiezan, lo que avisan y las que se pierden', () => {
    setBeta(true);
    const { setup, ids } = fight('sierra', 3);
    setBeta(false);
    const c = engineFor(setup).combat(setup, [], true);
    c.run();
    const cargas = c.events.filter((e) => e.kind === 'carga' && ids.includes(e.from));
    const perdidas = c.events.filter((e) => e.kind === 'lost' && ids.includes(e.from));
    expect(cargas.length).toBeGreaterThan(0);
    const sc = scriptOf(setup, ids, 1);
    const todas = sc.heroes.flatMap((h) => h.cargas ?? []);
    expect(todas.length).toBe(cargas.length);
    expect(todas.filter((x) => x.lost !== undefined).length).toBe(perdidas.length);
    for (const x of todas) {
      expect(x.warn).toBeGreaterThanOrEqual(1.5);
      if (x.lost !== undefined) expect(x.lost).toBeGreaterThanOrEqual(x.at);
    }
  });

  it('los «¡Parado!» (4c, con Beta): uno por cada especial parado por un héroe, con su color', () => {
    let n = 0;
    for (const k of [0, 1, 2, 3]) {
      setBeta(true);
      const { setup, ids } = fight('sierra', k);
      setBeta(false);
      const c = engineFor(setup).combat(setup, [], true);
      c.run();
      const paradas = c.events.filter(
        (e) => e.kind === 'answer' && ids.includes(e.from) && e.color,
      );
      const sc = scriptOf(setup, ids, 1);
      const todos = sc.heroes.flatMap((h) => h.parados ?? []);
      expect(todos.length).toBe(paradas.length);
      n += todos.length;
    }
    expect(n).toBeGreaterThan(0);
  });

  it('las reacciones (4c, con Beta): una por cada parada o limpieza, y ninguna de las que fallan', () => {
    let n = 0;
    for (const k of [0, 1, 2, 3]) {
      setBeta(true);
      const { setup, ids } = fight('sierra', k);
      setBeta(false);
      const c = engineFor(setup).combat(setup, [], true);
      c.run();
      const sc = scriptOf(setup, ids, 1);
      ids.forEach((id, i) => {
        const de = c.events.filter((e) => 'from' in e && e.from === id);
        const pasos = (f: (e: (typeof de)[number]) => boolean) =>
          new Set(de.filter(f).map((e) => e.step));
        const mal = pasos((e) => e.kind === 'fallo');
        const bien = pasos(
          (e) =>
            (e.kind === 'answer' && e.by in RESPUESTAS) ||
            (e.kind === 'respond' && RESPUESTAS[e.response].color === 'verde' && !mal.has(e.step)),
        );
        const rs = sc.heroes[i]!.reacciones ?? [];
        expect(rs.length).toBe(bien.size);
        for (const r of rs) expect(r.al).toBeLessThan(ids.length);
        n += rs.length;
      });
    }
    expect(n).toBeGreaterThan(0);
  });

  it('una manada (una unidad, tres muñecos) cae de uno en uno, a su parte de vida', () => {
    const { setup, ids } = fight('bosque', 0);
    const sc = scriptOf(setup, ids, 3);
    const downs = sc.foes.map((f) => f.downAt);
    expect(downs.every(Number.isFinite)).toBe(true);
    expect([...downs].sort((a, b) => a - b)).toEqual(downs);
    expect(downs[0]).toBeLessThan(downs[2]!);
  });
});

describe('el guion en directo (T3.4)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('crece con la pelea: el Rey trae o levanta a los suyos, y pasa de fase', () => {
    let olas = 0;
    let fases = 0;
    for (const seed of ['g1', 'g2', 'g3', 'g4']) {
      const s = newGame(seed);
      const heroes = s.heroes.slice(0, 3).map((h) => heroUnit(h));
      const setup = setupCombat(seed, 'ahogado', heroes, foeUnits('ahogado', 2, 3));
      const c = new Combat(setup, [], true);
      const foes = c.foes();
      const g = new Guion(
        STEP,
        heroes.map((h) => h.id),
        foes,
        foes.length,
      );
      let seen = 0;
      while (!c.result) {
        c.tick();
        for (; seen < c.events.length; seen++) g.feed(c.events[seen]!);
        g.poll(c.units, c.t);
      }
      const sc = g.end(c.result!.won, c.t);
      // Un muñeco por unidad enemiga (también las nuevas, que salen cuando se invocan).
      expect(sc.foes.length).toBe(c.foes().length);
      const born = sc.foes.filter((f) => f.bornAt !== undefined);
      const nuevos = c.events.filter((e) => e.kind === 'summon' && e.nuevo).length;
      expect(born.length).toBe(nuevos);
      const ups = sc.foes.reduce((a, f) => a + (f.ups?.length ?? 0), 0);
      expect(ups).toBe(c.events.filter((e) => e.kind === 'summon' && !e.nuevo).length);
      // El jefe suelta sus movimientos con nombre (para su efecto) y su fase queda apuntada.
      const jefe = sc.foes[0]!;
      const mine = jefe.acts.filter((a) => a.move === 'barrido' && a.name === 'ola').length;
      expect(mine).toBe(
        c.events.filter((e) => e.kind === 'unleash' && e.move === 'barrido').length,
      );
      olas += mine;
      fases += jefe.phases?.length ?? 0;
    }
    expect(olas).toBeGreaterThan(0);
    expect(fases).toBeGreaterThan(0);
  });
});
