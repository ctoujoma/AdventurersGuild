import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DAY_SECONDS } from './balance';
import {
  aporta,
  avanza,
  comoPartida,
  escribeViaje,
  gana,
  leeAporta,
  leeViaje,
  marcaActitud,
  mios,
  mochila,
  parten,
  pregunta,
  recogen,
  sale,
  sortea,
  sueltan,
  type Viaje,
} from './compartida';
import { HOUR, actitudDe, distAt, eligen } from './expedition';
import { newGame } from './game';
import { generateHero } from './generate';
import type { Actitud, DawnEvent, GameState } from './model';
import { setBeta } from './motor/beta';
import { Rng } from './rng';
import type { ExpEvent } from '../data/expEvents';

beforeAll(() => setBeta(true));
afterAll(() => setBeta(false));

/** Una taberna con `n` héroes de ese nivel (los mismos ids en todas, como en el juego). */
function casa(seed: string, n = 3, lvl = 12): GameState {
  const s = newGame(seed);
  const rng = new Rng(seed);
  s.heroes = Array.from({ length: n }, (_, i) => {
    const h = generateHero(rng, `h${i + 1}`, { rank: 3, tab: 3, usedNames: [] });
    return { ...h, lvl, status: 'ok' as const };
  });
  s.food = 80;
  return s;
}
const ids = (s: GameState) => s.heroes.map((h) => h.id);
const viaje = (id = 'x', racion = 8): Viaje => {
  const [a, b] = [casa('ana'), casa('bea')];
  return sale(id, 'sierra', racion, [aporta(a, ids(a)), aporta(b, ids(b))]);
};
/** Hasta que vuelven (o `dias`), sin que nadie vote. */
const entero = (v: Viaje, dias = 60) => avanza(v, dias * DAY_SECONDS).v;

describe('expedición con amigos', () => {
  it('salen los de los dos, cada uno con su marca, y con las raciones de todos', () => {
    const v = viaje();
    expect(v.e.heroIds).toEqual(['0.h1', '0.h2', '0.h3', '1.h1', '1.h2', '1.h3']);
    expect(v.e.rations).toBe(48);
    expect(mios(v, 1)).toEqual(['h1', 'h2', 'h3']);
    expect(v).toEqual(viaje());
  });

  it('cada uno pone lo que quiere, y lo que sobra vuelve en la misma proporción', () => {
    const [a, b] = [casa('ana'), casa('bea')];
    a.potions = 5;
    const v0 = sale('x', 'bosque', 0, [
      aporta(a, ['h1'], { raciones: 30, pociones: 4 }),
      aporta(b, ids(b), { raciones: 10, pociones: 0 }),
    ]);
    expect(v0.e).toMatchObject({ rations: 40, took: 40, potions: 4 });
    const van = (s: GameState, heroIds: string[], raciones: number, pociones: number) =>
      parten(s, { id: 'x', heading: 'bosque', heroIds, raciones, pociones, con: '?' });
    van(a, ['h1'], 30, 4);
    van(b, ids(b), 10, 0);
    expect(a).toMatchObject({ food: 50, potions: 1 });
    const v = leeViaje(escribeViaje({ ...v0, e: { ...v0.e, rations: 8, potions: 3 } }))!;
    recogen(a, 'x', v, 0, 2, []);
    recogen(b, 'x', v, 1, 2, []);
    expect(a).toMatchObject({ food: 56, potions: 4 });
    expect(b.food).toBe(72);
    expect(b.potions ?? 0).toBe(0);
  });

  it('da lo mismo de una vez que hora a hora, y pasando por su texto', () => {
    let v = viaje();
    const de1 = entero(v);
    for (let h = 1; h <= 60 * 24; h++) v = avanza(leeViaje(escribeViaje(v))!, h * HOUR).v;
    expect(v.e.llego).toBe(true);
    expect({ ...v.e, log: v.e.log.length }).toEqual({ ...de1.e, log: de1.e.log.length });
    expect(v.heroes).toEqual(de1.heroes);
  });

  it('las peleas van solas: solo espera lo que se vota', () => {
    let peleas = 0;
    for (let i = 0; i < 6; i++) {
      let v = viaje(`p${i}`);
      while (!v.e.llego) {
        v = avanza(v, (v.e.hours + 1) * HOUR).v;
        expect(['emboscada', 'pelea']).not.toContain(v.e.pending?.kind);
        expect(pregunta(v)?.opciones ?? []).not.toContain('pelear');
      }
      peleas += v.e.won + v.e.lost;
      expect(v.e.log.at(-1)!.k).toBe('llegada');
    }
    expect(peleas).toBeGreaterThan(6);
  });

  /** Un viaje parado ante algo que se vota. */
  const parado = () => {
    for (let i = 0; ; i++) {
      let v = viaje(`q${i}`);
      while (!v.e.llego && !v.e.pending) v = avanza(v, (v.e.hours + 1) * HOUR).v;
      if ((pregunta(v)?.opciones.length ?? 0) > 1) return v;
    }
  };

  it('se decide cuando han votado todos los que están; si falta uno, se le espera', () => {
    const v = parado();
    const { clave, opciones } = pregunta(v)!;
    const seg = v.e.hours * HOUR;
    const uno = { clave, desde: seg, votos: { a: opciones[0]! } };
    expect(avanza(v, seg, [uno], ['a', 'b']).cierra).toEqual([]);
    // Solo está ella: vale su voto.
    const r = avanza(v, seg, [uno], ['a']);
    expect(r.cierra).toEqual([clave]);
    expect(r.v.e.pending).toBeUndefined();
    const dos = { ...uno, votos: { a: opciones[0]!, b: opciones[0]! } };
    expect(avanza(v, seg, [dos], ['a', 'b']).v).toEqual(r.v);
  });

  it('acabado el plazo vale lo votado; sin votos, eligen ellos', () => {
    const v = parado();
    const { clave, opciones } = pregunta(v)!;
    const fin = v.e.pending!.until * HOUR;
    const con = avanza(v, fin, [{ clave, desde: 0, votos: { a: opciones[0]! } }], ['a', 'b']);
    expect(con.cierra).toContain(clave);
    const auto = (x: Viaje) =>
      x.e.log.some((l) => typeof l.t === 'object' && l.t.k === 'expediciones.diario.prudencia');
    expect(auto(con.v)).toBe(false);
    expect(auto(avanza(v, fin).v)).toBe(true);
  });

  it('si no vota nadie no pasan siempre de largo; con alguno grave, con prudencia', () => {
    const ante = (
      kind: ExpEvent,
      hp = 1,
      juntos = true,
      actitudes: Record<string, Actitud> = {},
    ) => {
      const v = viaje('e');
      const s = comoPartida(v, 0);
      const e = {
        ...v.e,
        juntos: juntos || undefined,
        actitudes,
        pending: { kind, h: 0, until: 9 },
      };
      s.heroes = v.heroes.map((h, i) => ({
        ...h,
        cls: 'picaro' as const,
        attrs: { F: 10, D: 10, M: 10 },
        ...(i ? {} : { hp }),
      }));
      return eligen(s, e);
    };
    expect(ante('cofre')).toBe('ganzua');
    expect(ante('campamento')).toBe('registrar');
    expect(ante('campamento', 0.1)).toBe('seguir');
    // Lo que llevan no lo venden sin preguntar, y las peleas siguen yendo solas.
    expect(ante('mercader')).toBe('seguir');
    expect(ante('jefe')).toBe('solos');
    // En las de uno solo, como siempre.
    expect(ante('cofre', 1, false)).toBe('dejar');
    // Arriesgándose, aunque alguno vaya grave.
    expect(ante('campamento', 0.1, true, { 1: 'arriesga' })).toBe('registrar');
  });

  it('manda la actitud más marcada; si empatan, a medias', () => {
    expect(actitudDe([])).toBe('medias');
    expect(actitudDe(['cauto'])).toBe('cauto');
    expect(actitudDe(['cauto', 'arriesga', 'arriesga'])).toBe('arriesga');
    expect(actitudDe(['cauto', 'arriesga'])).toBe('medias');
    const [a, b] = [casa('ana'), casa('bea')];
    const v = sale('x', 'bosque', 8, [aporta(a, ids(a)), aporta(b, ids(b), { actitud: 'cauto' })]);
    expect(v.e.actitudes).toEqual({ 1: 'cauto' });
    const w = leeViaje(escribeViaje(marcaActitud(v, 0, 'arriesga')!))!;
    expect(w.e.actitudes).toEqual({ 0: 'arriesga', 1: 'cauto' });
    expect(marcaActitud(w, 0, 'arriesga')).toBeNull();
  });

  it('sin nadie jugando no se paran a esperar votos; lo que salga con alguien delante, sí', () => {
    const v = parado();
    const h = v.e.hours;
    const seg = (h + 2) * HOUR;
    expect(avanza(v, seg).v.e.pending).toBeDefined();
    const solos = avanza(v, seg, [], ['a'], seg).v;
    expect(solos.e.pending?.h).not.toBe(v.e.pending!.h);
    expect(solos.e.idle ?? 0).toBeLessThan(avanza(v, seg).v.e.idle!);
    // Si alguien votó antes de irse, vale su voto.
    const { clave, opciones } = pregunta(v)!;
    const voto = { clave, desde: h * HOUR, votos: { a: opciones[0]! } };
    const r = avanza(v, seg, [voto], ['b'], seg);
    expect(r.cierra).toContain(clave);
  });

  it('los empates, al azar pero iguales en todos los juegos', () => {
    const v = { a: 'x', b: 'y' };
    const de = Array.from({ length: 40 }, (_, i) => gana(v, ['x', 'y'], `${i}`));
    expect(new Set(de)).toEqual(new Set(['x', 'y']));
    expect(gana({ b: 'y', a: 'x' }, ['x', 'y'], '3')).toBe(de[3]);
    expect(gana({ a: 'x', b: 'y', c: 'y' }, ['x', 'y'], '1')).toBe('y');
    expect(gana({ a: 'otra' }, ['x', 'y'], '1')).toBeNull();
  });

  it('volver se vota también; si el otro no dice nada, al rato vuelven', () => {
    const v = avanza(viaje('v'), 3 * HOUR).v;
    const seg = 3 * HOUR;
    const pide = { clave: 'volver', desde: seg, votos: { a: 'si' } };
    expect(avanza(v, seg, [pide], ['a', 'b']).v.e.turn).toBeUndefined();
    expect(avanza(v, seg, [pide], ['a']).v.e.turn?.why).toBe('jugador');
    expect(avanza(v, seg + 5 * HOUR, [pide], ['a', 'b']).v.e.turn?.why).toBe('jugador');
    const no = { ...pide, votos: { a: 'no', b: 'no' } };
    expect(avanza(v, seg, [no], ['a', 'b'])).toMatchObject({ cierra: ['volver'] });
  });

  it('seis llegan más lejos que tres, y cada uno trae al menos lo que con los suyos', () => {
    const media = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const van = (n: 3 | 6) =>
      Array.from({ length: 16 }, (_, i) => {
        const [a, b] = [casa(`a${i}`), casa(`b${i}`)];
        const xs = [aporta(a, ids(a)), aporta(b, ids(b))].slice(0, n / 3);
        const v = entero(sale(`s${i}`, 'bosque', 12, xs));
        return { lejos: v.e.turn!.dist, oro: v.e.bag.gold / (n / 3) };
      });
    const [tres, seis] = [van(3), van(6)];
    const cifras = {
      lejos: [media(tres.map((x) => x.lejos)), media(seis.map((x) => x.lejos))],
      oro: [media(tres.map((x) => x.oro)), media(seis.map((x) => x.oro))],
    };
    if (process.env.CIFRAS) console.log(cifras, escribeViaje(entero(viaje())).length);
    expect(cifras.lejos[1]).toBeGreaterThan(cifras.lejos[0]!);
    expect(cifras.oro[1]).toBeGreaterThan(cifras.oro[0]! * 0.9);
  });

  it('se reparte por igual, y si falta una pieza sale otra igual de buena', () => {
    const v = entero(viaje());
    v.e.bag = {
      gold: 101,
      mats: { hierro: 5 },
      items: [1, 2, 3].map((n) => ({
        id: `i${n}`,
        name: `p${n}`,
        desc: '',
        value: 10,
        rarity: n as 1 | 2 | 3,
      })),
    };
    const [a, b] = [mochila(v, 0, 2, []), mochila(v, 1, 2, [])];
    for (const x of [a, b]) {
      expect(x.gold).toBe(51);
      expect(x.mats).toEqual({ hierro: 3 });
    }
    expect(a.items!.map((x) => x.name)[0]).toBe('p3');
    expect(b.items!.map((x) => x.name)[0]).toBe('p2');
    const sueltas = [a.items![1]!, b.items![1]!];
    expect(sueltas.map((x) => x.rarity)).toEqual([1, 1]);
    expect(sueltas.filter((x) => x.name === 'p1')).toHaveLength(1);
  });

  it('cada taberna los echa en falta y los recibe con lo suyo; nadie muere', () => {
    const s = casa('ana');
    s.heroes[1]!.job = 'sala';
    const c = {
      id: 'x',
      heading: 'sierra' as const,
      heroIds: ids(s),
      raciones: 24,
      con: 'Bea',
    };
    parten(s, c);
    parten(s, c);
    expect(s.food).toBe(56);
    expect(s.compartidas).toHaveLength(1);
    expect(s.heroes.every((h) => h.status === 'mision')).toBe(true);
    const v = entero(viaje());
    // Uno, en el suelo.
    v.heroes[0]!.hp = 0;
    const news: DawnEvent[] = [];
    const oro = s.gold;
    expect(recogen(s, 'x', v, 0, 2, news)).toEqual(ids(s));
    expect(s.compartidas).toEqual([]);
    expect(s.gold - oro).toBeGreaterThanOrEqual(Math.ceil(v.e.bag.gold / 2));
    expect(s.heroes.map((h) => h.status)).not.toContain('muerto');
    expect(s.heroes[0]!.status).toBe('herido');
    expect(s.heroes[0]!.xp).toBeGreaterThan(0);
    expect(s.expBest?.sierra).toBeUndefined();
    expect(s.reports[0]!.exp).toBeTruthy();
    // Otra vez, nada.
    expect(recogen(s, 'x', v, 0, 2, news)).toEqual([]);
  });

  it('vale para tres tabernas: salen, votan y cada una recoge su tercio', () => {
    const casas = ['ana', 'bea', 'leo'].map((x) => casa(x, 2));
    const v0 = sale(
      'tres',
      'sierra',
      8,
      casas.map((s) => aporta(s, ids(s))),
    );
    expect(v0.e.heroIds).toEqual(['0.h1', '0.h2', '1.h1', '1.h2', '2.h1', '2.h2']);
    // Volver: con dos de tres no basta mientras falte uno; con los tres, la mayoría.
    const v1 = avanza(v0, 3 * HOUR).v;
    const seg = 3 * HOUR;
    const pide = (votos: Record<string, string>) =>
      avanza(v1, seg, [{ clave: 'volver', desde: seg, votos }], ['a', 'b', 'c']).v.e.turn?.why;
    expect(pide({ a: 'si', b: 'si' })).toBeUndefined();
    expect(pide({ a: 'si', b: 'no', c: 'si' })).toBe('jugador');
    expect(pide({ a: 'si', b: 'no', c: 'no' })).toBeUndefined();
    const v = entero(leeViaje(escribeViaje(v0))!);
    expect(v.e.llego).toBe(true);
    casas.forEach((s, puesto) => {
      parten(s, { id: 'x', heading: 'sierra', heroIds: ids(s), raciones: 16, con: 'Ana, Leo' });
      const oro = s.gold;
      expect(recogen(s, 'x', v, puesto, 3, [])).toEqual(ids(s));
      expect(s.gold - oro).toBeGreaterThanOrEqual(Math.ceil(v.e.bag.gold / 3));
      expect(s.heroes.some((h) => h.status === 'mision' || h.status === 'muerto')).toBe(false);
    });
  });

  it('quien se une por el camino se sortea entre los que lo quieren', () => {
    const v = entero(viaje());
    const [uno, dos] = ['Ada', 'Leo'].map((name, i) => ({
      ...v.heroes[0]!,
      id: `h${90 + i}`,
      name,
    }));
    const e = { ...v.e, guest: uno!, guests: [dos!] };
    const gente = ['A', 'B', 'C'];
    const con = (quieren: Record<string, Record<string, boolean>>, seed = 'x') =>
      sortea({ ...v, e: { ...e, seed } }, gente, quieren).map((x) => x.puesto);
    const semillas = Array.from({ length: 60 }, (_, i) => `s${i}`);
    const salen = (q: Record<string, boolean>) =>
      [...new Set(semillas.map((x) => con({ h90: q }, x)[0]))].sort();
    // Solo lo quiere una; dos; nadie ha dicho nada; uno dice que no; y no lo quiere nadie.
    expect(salen({ B: true, A: false })).toEqual([1]);
    expect(salen({ B: true, C: true })).toEqual([1, 2]);
    expect(salen({})).toEqual([0, 1, 2]);
    expect(salen({ A: false })).toEqual([1, 2]);
    expect(salen({ A: false, B: false, C: false })).toEqual([null]);
    // Cada uno, por su lado.
    expect(con({ h90: { A: true }, h91: { C: true } })).toEqual([0, 2]);
  });

  it('cada taberna recibe a los que le tocan, y se le cuenta con quién se van los demás', () => {
    const v = entero(viaje());
    const [uno, dos] = ['Ada', 'Leo'].map((name, i) => ({
      ...v.heroes[0]!,
      id: `h${90 + i}`,
      name,
    }));
    const con = { ...v, e: { ...v.e, guest: uno!, guests: [dos!] } };
    const quieren = { h90: { A: true, B: true }, h91: { A: false, B: false } };
    const van = sortea(con, ['A', 'B'], quieren).map((x) => ({ ...x, con: 'Bea' }));
    const gana = van[0]!.puesto!;
    const vuelve = (puesto: number) => {
      const s = casa(puesto ? 'bea' : 'ana');
      parten(s, { id: 'x', heading: 'sierra', heroIds: ids(s), raciones: 0, con: '?' });
      recogen(s, 'x', con, puesto, 2, [], van);
      const chips = s.reports.at(-1)!.chips.map((c) => (c.t as { k: string }).k);
      return { s, chips: chips.filter((k) => k.startsWith('compartida.')) };
    };
    const [si, no] = [vuelve(gana), vuelve(1 - gana)];
    expect(si.s.joiners?.map((h) => h.name)).toEqual(['Ada']);
    expect(si.chips).toEqual(['compartida.informe.te_toca', 'compartida.informe.se_despide']);
    expect(no.s.joiners).toBeUndefined();
    expect(no.chips).toEqual(['compartida.informe.con_otro', 'compartida.informe.se_despide']);
  });

  it('si no llegan a salir, vuelven con sus raciones', () => {
    const s = casa('ana');
    const comida = s.food;
    parten(s, { id: 'x', heading: 'bosque', heroIds: ['h1'], raciones: 8, con: 'Bea' });
    expect(sueltan(s, 'x')).toEqual(['h1']);
    expect(s.food).toBe(comida);
    expect(s.heroes[0]!.status).toBe('ok');
  });

  it('lo que llega roto o de otra versión no se abre', () => {
    const v = viaje();
    const bien = JSON.parse(escribeViaje(v)) as { e: Record<string, unknown> };
    expect(leeViaje(JSON.stringify(bien))).toEqual(v);
    for (const x of ['', '{}', 'null', '{"e":{}}']) expect(leeViaje(x)).toBeNull();
    expect(leeViaje(JSON.stringify({ ...bien, heroes: [null] }))).toBeNull();
    expect(leeViaje(JSON.stringify({ ...bien, e: { ...bien.e, heading: 'luna' } }))).toBeNull();
    expect(leeAporta('{"heroes":[]}')).toBeNull();
    expect(distAt(comoPartida(v, 0).expeditions![0]!)).toBe(0);
  });
});
