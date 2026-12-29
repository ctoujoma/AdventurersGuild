import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GEAR } from '../data/items';
import { LEYENDA_IDS, HILO_IDS } from '../data/hilos';
import { TRAIT_INFO } from '../data/traits';
import { ARBOLES, LIBRE } from './arboles';
import { ARMAS_DE, leVale } from './armas';
import { delArbol } from './clases';
import { Duelo, Maquina, deHeroe, equipoValido, type Equipo } from './duelo';
import { peleadorDe } from './duelo-aspecto';
import { conFichas, type Casa } from './duelo-ficha';
import { heroUnit } from './ficha';
import { slotOf, type Gear } from './gear';
import { CLASSES, generateHero } from './generate';
import { deHilo, deLeyenda } from './hilos';
import type { Hero, Rarity } from './model';
import { setBeta } from './motor/beta';
import type { TraitId } from './party';
import { Rng } from './rng';

const RASGOS = Object.keys(TRAIT_INFO) as TraitId[];

/** Un héroe como los de una taberna: nivel, rasgos, habilidades y equipo al azar. */
function alguien(rng: Rng, id: string, lvl: number): Hero {
  const h = generateHero(rng, id, { rank: 0, tab: 1, cls: rng.pick(CLASSES) });
  h.lvl = lvl;
  for (const k of ['F', 'D', 'M'] as const) h.attrs[k] = Math.min(20, h.attrs[k] + (lvl >> 1));
  h.traits = [rng.pick(RASGOS), rng.pick(RASGOS)].map((t) => ({ id: t }));
  const pool = delArbol(h.cls);
  h.kit = {
    ataque: rng.pick(pool.ataques),
    ataque2: rng.pick(pool.ataques),
    respuesta: rng.pick(pool.respuestas),
  };
  const armas = [
    ...HILO_IDS.map((x) => deHilo(x, rng.int(0, 3) as Rarity)),
    ...LEYENDA_IDS.map(deLeyenda),
  ].filter((x) => leVale(h.cls, x));
  const worn: Gear = { arma: { id: `${id}-a`, ...rng.pick(armas) } };
  for (const s of ['cuerpo', 'complemento'] as const)
    worn[s] = { id: `${id}-${s}`, ...rng.pick(GEAR.filter((x) => slotOf(x) === s)) };
  h.worn = worn;
  return h;
}

/** Una casa con cuatro y su equipo, con la ficha de cada uno. */
function casa(semilla: string, nivel: (r: Rng) => number): Equipo {
  const rng = new Rng(semilla);
  const heroes = [0, 1, 2, 3].map((i) => alguien(rng, `${semilla}-${i}`, nivel(rng)));
  heroes[1]!.traits = [{ id: 'hermano', de: { id: heroes[0]!.id, name: heroes[0]!.name } }];
  const c: Casa = { heroes, fac: {} as Casa['fac'], arbol: LIBRE };
  return {
    semilla,
    heroes: conFichas(
      heroes.map((h) => deHeroe(h, LIBRE)),
      c,
      1,
    ),
  };
}

const viaja = (e: Equipo) => equipoValido(JSON.parse(JSON.stringify(e)));

function juega(k: string, a: Equipo, b: Equipo): Duelo {
  const d = new Duelo(k, a, b, true);
  const ms = { a: new Maquina('a', `${k}a`), b: new Maquina('b', `${k}b`) };
  while (!d.fin) {
    for (const x of d.turno) for (const o of ms[x].piensa(d)) d.ordena(x, o);
    d.tick();
  }
  return d;
}

describe('el duelo con todo', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('en los duelos cuentan las maestrías de arma, como lo demás del árbol', () => {
    const h = {
      ...alguien(new Rng('mae'), 'mae', 15),
      cls: 'picaro',
      serie: 'punal',
      worn: {},
      kit: { rama: 'ponzona', ataque: 'hoja_veneno' },
    } as unknown as Hero;
    const con = (investigado: string[]) => {
      const arbol = {
        investigado: { picaro: investigado },
        pergaminos: [],
        alcanzado: { picaro: 15 },
      };
      const [e] = conFichas([deHeroe(h, arbol)], { heroes: [h], fac: {} as Casa['fac'], arbol }, 1);
      return { u: e!.ficha!.u, suya: heroUnit(h, { party: [h], arbol }, 2) };
    };
    const especiales = ARBOLES.picaro.flatMap((n) => (n.k === 'maestria' ? [] : [n.id]));
    const maestrias = ARBOLES.picaro.flatMap((n) => (n.k === 'maestria' ? [n.id] : []));
    const [sin, todo] = [con(especiales), con([...especiales, ...maestrias])];
    expect(todo.suya.atk / todo.suya.every).toBeGreaterThan(sin.suya.atk / sin.suya.every);
    // En el duelo, igual que en su taberna: el manejo y el efecto.
    expect(todo.u.atk / todo.u.every).toBeGreaterThan(sin.u.atk / sin.u.every);
    expect(todo.u.efecto).toBeDefined();
    expect(todo.u.efecto).toBe(todo.suya.efecto);
    expect(sin.u.efecto).toBeUndefined();
    expect(todo.u.ability).toBe('hoja_veneno');
  });

  it('la ficha llega entera al otro lado, sea quien sea', () => {
    for (let i = 0; i < 60; i++) {
      const e = casa(`v${i}`, (r) => r.int(1, 15));
      expect(viaja(e)).toEqual(e);
    }
  });

  it('no se deja nada de lo que calcula la ficha de siempre', () => {
    const rng = new Rng('campos');
    const aparte = ['id', 'side', 'name', 'tactics', 'hermano', 'hp'];
    for (let i = 0; i < 80; i++) {
      const h = alguien(rng, `h${i}`, rng.int(1, 15));
      const u = heroUnit(h, { party: [h], arbol: LIBRE }, 2);
      const [e] = conFichas(
        [deHeroe(h, LIBRE)],
        { heroes: [h], fac: {} as Casa['fac'], arbol: LIBRE },
        1,
      );
      for (const [k, v] of Object.entries(u))
        if (v !== undefined && !aparte.includes(k)) expect(e!.ficha!.u, k).toHaveProperty(k, v);
    }
  });

  it('cuentan el nivel, los rasgos y lo que lleva; el hermano, por su sitio', () => {
    const [x, y] = [casa('flojos', () => 2), casa('fuertes', () => 15)];
    const d = new Duelo('n', x, y, true);
    expect(d.unit('b0')!.max).toBeGreaterThan(d.unit('a0')!.max * 1.2);
    expect(d.unit('b1')!.hermano).toBe('b0');
    expect(d.unit('b0')!.ability2).toBeDefined();
    // En el modo igualado, no.
    const j = new Duelo('n', x, y);
    expect(j.unit('b0')!.ability2).toBeUndefined();
  });

  it('cualquier pelea acaba, y sale igual en los dos ordenadores', () => {
    let segundos = 0;
    for (let i = 0; i < 40; i++) {
      const [a, b] = [casa(`p${i}`, (r) => r.int(1, 15)), casa(`q${i}`, (r) => r.int(1, 15))];
      const x = juega(`k${i}`, a, viaja(b)!);
      const y = juega(`k${i}`, viaja(a)!, b);
      expect(x.huella()).toBe(y.huella());
      expect(x.fin).toEqual(y.fin);
      if (x.events.some((e) => e.kind === 'carga')) segundos++;
    }
    expect(segundos).toBeGreaterThan(30);
  });

  it('el segundo especial se lanza con su orden', () => {
    const d = new Duelo(
      'dos',
      casa('uno', () => 15),
      casa('otro', () => 15),
      true,
    );
    const u = d.bando('a').find((x) => x.ability2)!;
    let ok = false;
    for (let i = 0; i < 300 && !ok; i++) {
      ok = !!d.choices(u.id).ataque2?.ready && d.ordena('a', { kind: 'skill', who: u.id, r: 2 });
      if (!ok) d.tick();
    }
    expect(ok).toBe(true);
    if (u.aviso) expect(d.avisoVisible(u)!.id).toBe(u.ability2);
  });

  it('lo que se le ve puesto llega al otro lado, y no cambia la pelea', () => {
    for (let i = 0; i < 20; i++) {
      const e = casa(`p${i}`, () => 9);
      const desnudo = {
        ...e,
        heroes: e.heroes.map((h) => ({ ...h, quien: { ...h.quien!, aspecto: undefined } })),
      };
      const [x, y] = [juega('ropa', viaja(e)!, e), juega('ropa', desnudo, desnudo)];
      expect(x.huella()).toBe(y.huella());
      for (const [j, h] of x.heroesDe.a.entries()) {
        const p = peleadorDe(h);
        const suyo = e.heroes[j]!;
        expect(p.arma).toBe(suyo.ficha!.arma);
        // El arma con su dibujo (de estas, todas lo tienen) y, con ella, el cuerpo y el complemento.
        expect(p.leyenda ?? p.hilo).toBeDefined();
        expect(p.gear).toHaveLength(3);
        // Igualados y con otra arma en la mano, la de casa no se le ve; lo demás, sí.
        const otra = ARMAS_DE[h.cls].find((a) => a !== p.arma);
        if (!otra) continue;
        const q = peleadorDe({ ...h, serie: otra });
        expect(q).toMatchObject({ arma: otra });
        expect(q.leyenda ?? q.hilo).toBeUndefined();
        expect(q.gear).toHaveLength(2);
      }
    }
  });

  it('de lo que se le ve, quita lo que no conoce y sigue', () => {
    const [h] = casa('rara', () => 9).heroes;
    const con = (aspecto: unknown) =>
      equipoValido({
        semilla: 'x',
        heroes: [{ ...h, quien: { ...h!.quien, aspecto } }],
      })!.heroes[0]!.quien!.aspecto;
    expect(con('nada')).toBeUndefined();
    expect(con({ leyenda: 'toString', hilo: 'constructor', gear: 'x' })).toBeUndefined();
    expect(con({ scar: true, gear: [null, { icon: 'toString', rarity: 1 }] })).toEqual({
      scar: true,
    });
    expect(con({ gear: [{ icon: 'capa', rarity: 9 }] })).toBeUndefined();
    expect(
      con({ gear: [{ icon: 'capa', rarity: 4, unique: 'toString', modelo: 'del_futuro' }] }),
    ).toEqual({ gear: [{ icon: 'capa', rarity: 4 }] });
  });

  it('no traga fichas rotas', () => {
    const e = casa('rota', () => 5);
    const con = (cambia: object) =>
      viaja({
        ...e,
        heroes: e.heroes.map((h) => ({
          ...h,
          ficha: { ...h.ficha!, u: { ...h.ficha!.u, ...cambia } },
        })),
      });
    expect(con({})).not.toBeNull();
    expect(con({ max: 'mucho' })).toBeNull();
    expect(con({ max: 1e12 })).toBeNull();
    expect(con({ every: 0 })).toBeNull();
    expect(con({ ability: 'toString' })).toBeNull();
    expect(con({ intent: { move: 'x' } })!.heroes[0]!.ficha!.u).not.toHaveProperty('intent');
  });

  it('los de prueba van al nivel que se diga, y se puede ir con menos de cuatro', () => {
    const [e] = conFichas(
      [{ cls: 'mago', ataque: 'bola', respuesta: 'escudo_arcano', arma: ARMAS_DE.mago[0]! }],
      null,
      12,
    );
    expect(e!.ficha!.lvl).toBe(12);
    const d = juega(
      'solo',
      { semilla: 'x', heroes: [e!] },
      casa('grupo', () => 10),
    );
    expect(d.fin!.gana).toBe('b');
  });
});
