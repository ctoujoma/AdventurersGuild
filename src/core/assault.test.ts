import { VIDA } from './combat';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ARBOLES } from './arboles';
import { heroUnit } from './ficha';
import { generateHero } from './generate';
import { deHilo } from './hilos';
import { LOCK_TIME, VAULT_STORE } from './balance';
import {
  Assault,
  YARD,
  assaultSetup,
  banditCount,
  gradeOf,
  raidGrade,
  raidGraph,
  raidRoute,
  simulate,
  type AssaultSetup,
} from './assault';
import { endDay, guardsFull, newGame, reduce } from './game';
import type { GameState, Item } from './model';
import { GEAR } from '../data/items';
import { Rng } from './rng';
import { goldCap, lockTime } from './vault';
import { tx } from '../textos';
import { cuerpoACuerpo } from './filas';
import { guardIssue, type Post } from './guards';
import { setBeta } from './motor/beta';

// Las reglas nuevas del asalto (grados, guardias de la cámara, rampa, CB5): con Beta.
setBeta(true);

const roomOf = (s: GameState, type: string) => s.building.rooms.find((r) => r.type === type)!;

/** Asalto de prueba sobre la taberna del tío: los bandidos y quién defiende, a mano. */
function setup(s: GameState, over: Partial<AssaultSetup> = {}): AssaultSetup {
  return { ...assaultSetup(s, 20, new Rng('x')), defenders: [], ...over };
}

describe('la cámara del tesoro', () => {
  it('guarda el oro según su tamaño y nivel; lo que no cabe se pierde y se avisa', () => {
    let s = newGame('camara');
    expect(goldCap(s)).toBe(VAULT_STORE[1]);
    s.gold = goldCap(s) - 10;
    s.inventory.push({ id: 'x', name: 'Cáliz', desc: '', value: 40, kind: 'tesoro' });
    s = reduce(s, { type: 'sell', itemId: 'x' });
    expect(s.gold).toBe(goldCap(s));
    expect(s.spilt).toBe(30);
    const next = endDay({ ...s, tips: ['*'] });
    expect(next.spilt).toBeUndefined();
    expect(next.dawn.some((e) => /cámara del tesoro está llena/.test(tx(e.t)))).toBe(true);
    // Mejorarla: cabe más y la cerradura aguanta más.
    const v = roomOf(s, 'tesoro');
    v.level = 3;
    v.w = 2;
    expect(goldCap(s)).toBe(VAULT_STORE[3] * 2);
    expect(lockTime(s)).toBe(LOCK_TIME[3]);
  });

  it('en la puerta caben dos de guardia', () => {
    let s = newGame('guardias');
    s.heroes.push({ ...s.heroes[0]!, id: 'h3' });
    for (const h of s.heroes) s = reduce(s, { type: 'guard', id: h.id, on: true });
    expect(s.heroes.filter((h) => h.guard)).toHaveLength(2);
    expect(guardsFull(s)).toBe(true);
  });

  it('en la cámara caben otros dos de guardia, aparte de los de la puerta', () => {
    let s = newGame('guardias-camara');
    s.heroes.push({ ...s.heroes[0]!, id: 'h3' }, { ...s.heroes[0]!, id: 'h4' });
    s = reduce(s, { type: 'guard', id: s.heroes[0]!.id, on: true });
    for (const h of s.heroes.slice(1))
      s = reduce(s, { type: 'guard', id: h.id, on: true, post: 'tesoro' });
    expect(s.heroes.filter((h) => h.guard && !h.post)).toHaveLength(1);
    expect(s.heroes.filter((h) => h.post === 'tesoro')).toHaveLength(2);
    expect(guardsFull(s)).toBe(false);
    expect(guardsFull(s, 'tesoro')).toBe(true);
    // Al dejar la guardia se olvida el puesto.
    const id = s.heroes[1]!.id;
    s = reduce(s, { type: 'guard', id, on: false });
    expect(s.heroes[1]!.post).toBeUndefined();
  });
});

describe('el asalto sala a sala', () => {
  it('el camino de los bandidos va del recibidor a la cámara por la escalera', () => {
    const s = newGame('ruta');
    const route = raidRoute(s.building);
    expect(route[0]).toBe(roomOf(s, 'recibidor').id);
    expect(route.at(-1)).toBe(roomOf(s, 'tesoro').id);
    // Baja por la escalera al sótano y cruza la armería y la forja.
    expect(route).toContain(roomOf(s, 'armeria').id);
    expect(
      raidGraph(s.building)
        .get(YARD)!
        .some((e) => e.to === route[0]),
    ).toBe(true);
  });

  it('sin nadie en casa: rompen la puerta, abren la cámara y se llevan lo que cargan', () => {
    const s = newGame('vacia');
    s.gold = 400;
    const set = setup(s);
    const r = simulate(set, new Rng('a'));
    const kinds = r.plan.log!.map((x) => x.kind);
    expect(kinds).toContain('door');
    expect(kinds).toContain('broke');
    expect(kinds).toContain('open');
    expect(r.escaped).toBe(set.bandits.length);
    expect(r.stolen).toBe(Math.min(400, set.carry * set.bandits.length));
    // La puerta se rompe antes de abrir la cámara, y la cámara antes de escapar.
    expect(kinds.indexOf('broke')).toBeLessThan(kinds.indexOf('open'));
    expect(kinds.lastIndexOf('escape')).toBe(kinds.length - 1);
  });

  it('los de guardia pelean en el patio y, si ganan, no entra nadie', () => {
    const s = newGame('patio');
    const door = roomOf(s, 'recibidor').id;
    const set = setup(s, {
      defenders: [
        { id: 'g1', power: 50, hp: 40, at: door, guard: true, wake: 0 },
        { id: 'g2', power: 50, hp: 40, at: door, guard: true, wake: 0 },
      ],
    });
    const r = simulate(set, new Rng('b'));
    expect(r.plan.log!.find((x) => x.kind === 'fight')).toMatchObject({ at: YARD });
    expect(r.plan.log!.some((x) => x.kind === 'broke')).toBe(false);
    expect(r.escaped).toBe(0);
    expect(r.downed).toBe(set.bandits.length);
  });

  it('los de guardia en la cámara esperan allí despiertos: la última defensa', () => {
    const s = newGame('ultima');
    s.gold = 300;
    const h = s.heroes.find((x) => x.status === 'ok')!;
    h.guard = true;
    h.post = 'tesoro';
    const vault = roomOf(s, 'tesoro').id;
    const set = assaultSetup(s, 20, new Rng('x'));
    const d = set.defenders.find((x) => x.id === h.id)!;
    expect(d).toMatchObject({ at: vault, vault: true, wake: 0 });
    expect(d.guard).toBeFalsy();
    // Sin la alarma de la puerta: los demás despiertan con el jaleo.
    expect(set.arrive).toBe(
      assaultSetup(
        { ...s, heroes: s.heroes.map((x) => ({ ...x, guard: undefined, post: undefined })) },
        20,
        new Rng('x'),
      ).arrive,
    );
    // Uno fuerte en la cámara: no sale de ella y allí para a todos.
    const only = setup(s, {
      defenders: [{ id: 'k', power: 80, hp: 200, at: vault, vault: true, wake: 0 }],
      door: 1,
    });
    const r = simulate(only, new Rng('d'));
    const moves = r.plan.log!.filter((x) => x.kind === 'move' && x.ids.includes('k'));
    expect(moves).toEqual([]);
    expect(r.plan.log!.some((x) => x.kind === 'wake' && x.id === 'k')).toBe(false);
    expect(r.plan.log!.find((x) => x.kind === 'fight')).toMatchObject({ at: vault });
    expect(r.escaped).toBe(0);
    expect(r.stolen).toBe(0);
  });

  it('los que duermen acuden; si paran a los bandidos al salir, el oro se recupera', () => {
    const s = newGame('vuelta');
    s.gold = 300;
    const bed = roomOf(s, 'dormitorio').id;
    // Llegan tarde (se despiertan cuando ya han abierto la cámara), pero pegan fuerte.
    const set = setup(s, {
      defenders: [{ id: 'h', power: 90, hp: 80, at: bed, wake: 17 }],
      lock: 3,
      door: 1,
    });
    const r = simulate(set, new Rng('c'));
    expect(r.plan.log!.some((x) => x.kind === 'open')).toBe(true);
    expect(r.escaped).toBe(0);
    expect(r.stolen).toBe(0);
    expect(r.recovered).toBeGreaterThan(0);
  });

  it('una cerradura mejor da tiempo a que lleguen los refuerzos', () => {
    const s = newGame('cerradura');
    const bed = roomOf(s, 'dormitorio').id;
    const late = { id: 'h', power: 60, hp: 80, at: bed, wake: 14 };
    const weak = simulate(setup(s, { defenders: [late], lock: 1, door: 1 }), new Rng('d'));
    const strong = simulate(setup(s, { defenders: [late], lock: 30, door: 1 }), new Rng('d'));
    expect(weak.plan.log!.some((x) => x.kind === 'open')).toBe(true);
    expect(strong.plan.log!.some((x) => x.kind === 'open')).toBe(false);
  });

  it('el informe del asalto lleva la pelea para verla en la escena', () => {
    const s = newGame('informe');
    s.day = 20;
    s.raid = { day: 20, band: 'los Hermanos Cuervo', strength: 20, warned: true };
    const next = endDay({ ...s, tips: ['*'] });
    const plan = next.lastRaid?.plan;
    expect(plan?.route.length).toBeGreaterThan(1);
    expect(plan?.log?.length).toBeGreaterThan(3);
    expect(plan?.end).toBeGreaterThan(0);
    // Quien cae, cae herido (no muere) y deja la guardia.
    for (const id of next.lastRaid!.hurt)
      expect(next.heroes.find((h) => h.id === id)).toMatchObject({ status: 'herido' });
  });

  it('cada uno tiene su vida y cada golpe quita lo suyo', () => {
    const s = newGame('golpes');
    s.gold = 300;
    const r = simulate(assaultSetup(s, 20, new Rng('g')), 'g');
    const hits = r.plan.log!.filter((x) => x.kind === 'hit');
    expect(hits.length).toBeGreaterThan(5);
    // Nadie pierde más vida de la que tiene: quien cae, cae con su última vida gastada.
    const left: Record<string, number> = { ...r.plan.hp };
    for (const h of hits) if (h.kind === 'hit') left[h.to]! -= h.dealt;
    for (const x of r.plan.log!) if (x.kind === 'down') expect(left[x.to]).toBeLessThanOrEqual(0);
  });

  it('con órdenes: el héroe va a la sala que se le dice y se repite igual', () => {
    const s = newGame('ordenes');
    const vault = roomOf(s, 'tesoro').id;
    const set = assaultSetup(s, 20, new Rng('o'));
    const a = new Assault(set, 'o');
    const hero = a.defs().find((d) => !d.worker)!;
    a.tick();
    expect(a.order({ kind: 'move', who: hero.id, to: vault })).toBe(true);
    // A una sala que no existe, no.
    expect(a.order({ kind: 'move', who: hero.id, to: 'nada' })).toBe(false);
    const r = a.run();
    const moves = r.plan.log!.filter((x) => x.kind === 'move' && x.ids.includes(hero.id));
    expect(moves.at(-1)).toMatchObject({ to: vault });
    // Con las mismas órdenes, lo mismo.
    const again = simulate(set, 'o', a.orders);
    expect(again.plan.log!).toEqual(r.plan.log!);
  });

  it('jugado en directo, el anochecer usa lo que pasó', () => {
    const s = newGame('directo');
    s.day = 20;
    s.raid = { day: 20, band: 'los Hermanos Cuervo', strength: 20, warned: true };
    const fake = simulate(assaultSetup(s, 20, new Rng('z')), 'z');
    const fought = reduce({ ...s, tips: ['*'] }, { type: 'raidFought', result: fake });
    const next = endDay(fought);
    expect(next.lastRaid?.plan).toEqual(fake.plan);
    expect(next.raidLive).toBeUndefined();
  });

  it('el asalto cae la noche en que falta uno para `raid.day` y se puede jugar en directo', () => {
    const s = newGame('directo');
    s.day = 19;
    s.raid = { day: 20, band: 'los Hermanos Cuervo', strength: 20, warned: true };
    const fake = simulate(assaultSetup(s, 20, new Rng('z')), 'z');
    const fought = reduce({ ...s, tips: ['*'] }, { type: 'raidFought', result: fake });
    expect(fought.raidLive).toBeDefined();
    const next = endDay(fought);
    expect(next.raid).toBeNull();
    expect(next.lastRaid?.plan).toEqual(fake.plan);
  });

  it('las bandas fuertes traen más bandidos (no solo más fuertes)', () => {
    expect(banditCount(12)).toBe(2);
    expect(banditCount(36)).toBe(6);
    expect(banditCount(50)).toBeGreaterThan(6);
    // El redondeo, al azar: con 39 vienen 6 o 7.
    expect(banditCount(39, 0)).toBe(6);
    expect(banditCount(39, 0.99)).toBe(7);
    const s = newGame('banda');
    const set = assaultSetup(s, 54, new Rng('b'));
    // Como mucho 6: los que faltan hasta los 9 de antes, repartidos entre los que vienen.
    expect(set.bandits).toHaveLength(6);
    const floja = assaultSetup(s, 36, new Rng('b'));
    expect(set.bandits[1]!.power).toBeGreaterThan(1.3 * floja.bandits[1]!.power);
    // Los de más pegan igual que los demás, y el cabecilla aguanta más.
    expect(new Set(set.bandits.map((b) => b.power)).size).toBe(1);
    expect(set.bandits[0]).toMatchObject({ leader: true });
    expect(set.bandits[0]!.hp).toBeGreaterThan(set.bandits[1]!.hp);
  });

  it('por grados: repelido si no sale nadie de la cámara con lo suyo; saqueo si sale la mayoría', () => {
    expect(raidGrade(0, 0)).toBe('repelido');
    expect(raidGrade(4, 0)).toBe('repelido');
    expect(raidGrade(4, 1)).toBe('algo');
    expect(raidGrade(4, 2)).toBe('algo');
    expect(raidGrade(4, 3)).toBe('saqueo');
    expect(raidGrade(2, 1)).toBe('algo');
    // Los de antes de los grados: ganado o perdido.
    expect(gradeOf({ won: true })).toBe('repelido');
    expect(gradeOf({ won: false })).toBe('saqueo');
    expect(gradeOf({ escaped: 0 })).toBe('repelido');
    // Sin nadie en casa, saqueo; con uno fuerte en la cámara, repelido (llegan, pero no salen).
    const s = newGame('grados');
    s.gold = 400;
    const vacia = simulate(setup(s), new Rng('a'));
    expect(vacia).toMatchObject({ grade: 'saqueo', away: vacia.looted });
    const vault = roomOf(s, 'tesoro').id;
    const r = simulate(
      setup(s, { defenders: [{ id: 'k', power: 80, hp: 200, at: vault, vault: true, wake: 0 }] }),
      new Rng('d'),
    );
    expect(r).toMatchObject({ grade: 'repelido', away: 0, stolen: 0 });
  });

  it('los que se van sin llegar a la cámara no se llevan nada (se acaba el tiempo)', () => {
    const s = newGame('tiempo');
    s.gold = 400;
    const r = simulate(setup(s, { door: 1000 }), new Rng('t'));
    expect(r.escaped).toBeGreaterThan(0);
    expect(r).toMatchObject({ looted: 0, away: 0, stolen: 0, grade: 'repelido' });
  });

  it('con guardia en la cámara, los que despiertan acuden allí: no caen más que con guardia en la puerta', () => {
    let door = 0;
    let vault = 0;
    // Con 12 partidas, el azar pesaba más que el margen.
    const n = 60;
    for (let k = 0; k < n; k++)
      for (const post of [undefined, 'tesoro'] as const) {
        const s = newGame(`camara-${k}`);
        s.day = 20;
        s.heroes.forEach((h, i) => {
          h.guard = i < 1 || undefined;
          h.post = i < 1 ? post : undefined;
          h.traits = [];
        });
        const rng = new Rng(`r-${k}`);
        const fell = simulate(assaultSetup(s, 22, rng), rng).fell.length;
        if (post) vault += fell;
        else door += fell;
      }
    expect(vault).toBeLessThanOrEqual(door + 0.1 * n);
  });

  it('el sobredaño de cada héroe que cae queda en el resultado y en el registro (CB5)', () => {
    const s = newGame('sobredano');
    const bed = roomOf(s, 'dormitorio').id;
    const set = setup(s, {
      defenders: [{ id: 'h', power: 1, hp: 5, full: 50, at: bed, wake: 0 }],
    });
    const r = simulate(set, new Rng('o'));
    expect(r.fell).toEqual(['h']);
    const down = r.plan.log!.find((e) => e.kind === 'down' && e.to === 'h');
    expect(down).toMatchObject({ over: expect.any(Number) });
    // En partes de su vida entera (`full`), no de la que tenía al empezar (en el registro, en la
    // vida de la pelea, ×`VIDA`).
    expect(r.over!.h).toBeCloseTo((down as { over: number }).over / (50 * VIDA), 2);
  });

  it('el cabecilla avisa de su golpe a todos y, si el mago pone el Escudo arcano, lo para', () => {
    const s = newGame('cabecilla');
    const door = roomOf(s, 'recibidor').id;
    const set = setup(s, {
      defenders: [
        {
          id: 'g1',
          power: 4,
          hp: 400,
          at: door,
          guard: true,
          wake: 0,
          fx: { cool: 0, response: 'escudo_arcano' },
        },
        { id: 'g2', power: 4, hp: 400, at: door, guard: true, wake: 0 },
      ],
    });
    const hurt = (seed: string, shield: boolean) => {
      const a = new Assault(set, seed);
      while (!a.result && !a.log.some((e) => e.kind === 'special' || e.kind === 'answer')) {
        if (shield && a.log.some((e) => e.kind === 'intent' && e.move === 'barrido'))
          a.order({ kind: 'respond', who: 'g1' });
        a.tick();
      }
      const log = a.log;
      const intent = log.findIndex((e) => e.kind === 'intent' && e.move === 'barrido');
      // Parado (4c): no lo suelta.
      const parado = log.find((e) => e.kind === 'answer' && e.move === 'barrido');
      if (parado) return { hits: 0, parado: parado.kind === 'answer' && parado.by };
      const special = log.find((e) => e.kind === 'special')!;
      // Sin «¡Cubríos!»: avisa con su intención.
      expect(log.some((e) => e.kind === 'warn')).toBe(false);
      expect(intent).toBeGreaterThanOrEqual(0);
      expect(intent).toBeLessThan(log.indexOf(special));
      const hits = log
        .filter((e) => e.kind === 'hit' && e.t === special.t && e.from === special.from)
        .reduce((n, e) => n + (e.kind === 'hit' ? e.amount : 0), 0);
      return { hits, parado: undefined };
    };
    // Sin jugador, la IA responde a veces: una semilla en la que no.
    const seed = ['c', 'd', 'e', 'f', 'g'].find((x) => !hurt(x, false).parado)!;
    expect(hurt(seed, false).hits).toBeGreaterThan(0);
    expect(hurt(seed, true)).toEqual({ hits: 0, parado: 'escudo_arcano' });
  });
});

describe('Alerta en el asalto (U4)', () => {
  it('quien lleva Alerta no duerme: despierta al momento; los demás, con el jaleo', () => {
    const s = newGame('alerta');
    const [a, b] = s.heroes.filter((x) => x.status === 'ok');
    const capa = GEAR.find((g) => g.perk === 'ambush' && g.icon === 'capa')!;
    a!.worn = { cuerpo: { id: 'capa', ...capa } as Item };
    const set = assaultSetup(s, 20, new Rng('x'));
    expect(set.defenders.find((d) => d.id === a!.id)!.wake).toBe(0);
    expect(set.defenders.find((d) => d.id === a!.id)!.fx?.cool).toBe(0);
    if (b) expect(set.defenders.find((d) => d.id === b.id)!.wake).toBeGreaterThan(0);
  });
});

describe('las dos líneas, los turnos y el balcón (25 dic)', () => {
  /** La taberna con el recibidor de dos alturas y un grupo a mano (el arquero, `h2`). */
  function casa(): GameState {
    const s = newGame('balcon');
    roomOf(s, 'recibidor').h = 2;
    const base = s.heroes[0]!;
    s.heroes = (['guerrero', 'picaro', 'explorador', 'mago', 'guerrero', 'guerrero'] as const).map(
      (cls, i) => ({ ...base, id: `h${i}`, cls, lvl: 6, traits: [] }),
    );
    return s;
  }
  const pega = (s: GameState, id: string, post: Post) =>
    guardIssue(
      s,
      s.heroes.find((h) => h.id === id)!,
      post,
    );
  /** Juega el asalto entero mirando cada paso. */
  function juega(s: GameState, fuerza: number, seed: string, mira: (a: Assault) => void) {
    const a = new Assault(assaultSetup(s, fuerza, new Rng(seed)), new Rng(seed));
    while (!a.result) {
      a.tick();
      mira(a);
    }
    return a;
  }

  it('en el balcón cabe uno, que pegue de lejos, y solo con el recibidor de dos alturas', () => {
    let s = casa();
    expect(pega(s, 'h0', 'balcon')).toMatch(/de cerca/);
    expect(pega(s, 'h2', 'balcon')).toBeNull();
    s = reduce(s, { type: 'guard', id: 'h2', on: true, post: 'balcon' });
    expect(s.heroes[2]).toMatchObject({ guard: true, post: 'balcon' });
    expect(pega(s, 'h3', 'balcon')).toMatch(/Ya hay alguien/);
    // No quita sitio en la puerta.
    expect(pega(s, 'h0', 'puerta')).toBeNull();
    const bajo = casa();
    roomOf(bajo, 'recibidor').h = 1;
    expect(pega(bajo, 'h2', 'balcon')).toMatch(/no tiene balcón/);
  });

  it('al del balcón solo le dan los de lejos, y baja cuando entran', () => {
    let s = casa();
    s = reduce(s, { type: 'guard', id: 'h2', on: true, post: 'balcon' });
    let bajo = 0;
    for (const seed of ['a', 'b', 'c', 'd']) {
      const lejos = new Map<string, boolean>();
      const a = juega(s, 60, seed, (x) => {
        for (const b of x.bands()) lejos.set(b.id, !cuerpoACuerpo(b));
      });
      const log = a.log;
      const baja = log.find((e) => e.kind === 'move' && e.ids.includes('h2'));
      if (baja) bajo++;
      const hasta = baja?.t ?? Infinity;
      // Mientras los bandidos están en el patio, no se mueve de su sitio.
      const entran = log.find((e) => e.kind === 'broke');
      if (baja) expect(baja.t).toBeGreaterThanOrEqual(entran!.t);
      const suyos = log.filter((e) => e.kind === 'hit' && e.to === 'h2' && e.t < hasta);
      for (const e of suyos) if (e.kind === 'hit') expect(lejos.get(e.from)).toBe(true);
      // Y tira al patio desde arriba.
      expect(log.some((e) => e.kind === 'hit' && e.from === 'h2' && e.t < hasta)).toBe(true);
      expect(a.result!.plan.balcon).toBe('h2');
    }
    expect(bajo).toBeGreaterThan(0);
  });

  it('en una sala pequeña pelean tres por línea; los que esperan ni pegan ni reciben', () => {
    const s = casa();
    const peques = assaultSetup(s, 70, new Rng('x')).peques!;
    expect(peques).toContain(roomOf(s, 'recibidor').id);
    let esperaron = 0;
    for (const seed of ['a', 'b', 'c']) {
      const espera = new Set<string>();
      let visto = 0;
      juega(s, 70, seed, (a) => {
        for (const id of peques)
          for (const side of ['h', 'e'])
            for (const cerca of [true, false]) {
              const n = a.units.filter(
                (u) =>
                  u.node === id &&
                  !u.to &&
                  !u.down &&
                  !u.gone &&
                  u.awake &&
                  u.side === side &&
                  !u.espera &&
                  cuerpoACuerpo(u) === cerca,
              ).length;
              const pelea = ['h', 'e'].every((k) =>
                a.units.some((u) => u.side === k && u.node === id && !u.to && !u.down && u.awake),
              );
              if (pelea) expect(n).toBeLessThanOrEqual(3);
            }
        for (; visto < a.log.length; visto++) {
          const e = a.log[visto]!;
          if (e.kind === 'turno') {
            if (e.espera) espera.add(e.id);
            else espera.delete(e.id);
            if (e.espera) esperaron++;
          } else if (e.kind === 'move') e.ids.forEach((id) => espera.delete(id));
          else if (e.kind === 'hit') {
            expect(espera.has(e.to)).toBe(false);
            expect(espera.has(e.from)).toBe(false);
          }
        }
      });
    }
    expect(esperaron).toBeGreaterThan(0);
  });
});

describe('la ficha entera, también en el asalto (usuario, 29 dic)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('lo que lleva un héroe en las demás peleas le llega al asalto', () => {
    const s = newGame('ficha-entera');
    const arma: Item = { ...deHilo('espada_ropera', 3), id: 'e', plus: 3 };
    const h = {
      ...generateHero(new Rng('fe'), 'fe', { rank: 1, tab: 1, cls: 'guerrero' }),
      lvl: 15,
      kit: { rama: 'rompedor' as const, ataque2: 'desgarro' as const },
      worn: { arma },
    };
    s.heroes = [h];
    s.arbol = {
      investigado: { guerrero: ARBOLES.guerrero.map((n) => n.id) },
      pergaminos: [{ id: 'todos', de: '' }],
      alcanzado: { guerrero: 15 },
    };
    const u = heroUnit(h, { fac: s.fac, party: [h], arbol: s.arbol });
    const d = assaultSetup(s, 20, new Rng('x')).defenders.find((x) => x.id === 'fe')!;
    const en = new Assault(assaultSetup(s, 20, new Rng('x')), 'x').unit('fe')!;
    // (Lo demás lo pone el asalto: su vida y su golpe, y las líneas, por salas.)
    const suyo = ['id', 'side', 'name', 'kind', 'max', 'hp', 'atk', 'def', 'every', 'charge'];
    const lineas = ['ranged', 'row', 'forward', 'vuelve'];
    for (const [k, v] of Object.entries(u))
      if (v !== undefined && ![...suyo, ...lineas].includes(k)) {
        expect(d.fx, k).toHaveProperty(k, v);
        expect(en, k).toHaveProperty(k, v);
      }
    // Y lo que antes se perdía, está.
    for (const k of ['azar', 'efecto', 'ability2', 'mejoras', 'reflejo'])
      expect(en, k).toHaveProperty(k);
  });
});
