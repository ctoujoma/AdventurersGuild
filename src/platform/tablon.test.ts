import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { idDe } from '../../puente/codigo';
import {
  ARRIBA,
  Tablon,
  TOPES,
  empieza,
  lazo,
  type Cifras,
  type Peticion,
  type Sql,
} from '../../puente/tablon';

/** La base de datos de verdad (SQLite, como la de Cloudflare), en memoria. */
function base(): Sql {
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
  const db = new DatabaseSync(':memory:');
  return {
    exec: (q, ...b) => {
      const filas = db.prepare(q).all(...b);
      return { toArray: () => filas };
    },
  };
}

const MES = '2026-12';
const HORA = 3_600_000;
let ahora = 0;
let tablon: Tablon;
const [ana, leo, eva] = await Promise.all(['ana', 'leo', 'eva'].map((x) => idDe(x)));
const nada: Cifras = { fama: 0, jefes: 0, asaltos: 0, encargos: 0 };
const pon = (id: string, c: Partial<Cifras>, mas: Partial<NonNullable<Peticion['apunta']>> = {}) =>
  tablon.apunta(id, {
    nombre: [1, 2, 3],
    escudo: ['mar', 'llave'],
    grado: 4,
    comarca: true,
    lazos: [],
    cifras: { ...nada, ...c },
    ...mas,
  });
const mira = (id: string, amigos: string[] = [], cual: keyof Cifras = 'fama') =>
  tablon.mira(id, { cual, amigos });

beforeEach(() => {
  ahora = empieza(MES) + 24 * HORA;
  tablon = new Tablon(base(), MES, () => ahora);
});

describe('el tablón del puente', () => {
  it('ordena la Comarca por la cifra pedida, sin decir quién es cada uno', async () => {
    pon(ana!, { fama: 50, jefes: 1 });
    pon(leo!, { fama: 80 });
    pon(eva!, { fama: 50, jefes: 3 });
    const r = await mira(ana!);
    expect(r.arriba.map((x) => [x.puesto, x.valor, !!x.yo])).toEqual([
      [1, 80, false],
      [2, 50, true],
      [2, 50, false],
    ]);
    expect(JSON.stringify(r)).not.toContain(leo!);
    expect((await mira(ana!, [], 'jefes')).arriba.map((x) => x.valor)).toEqual([3, 1]);
    expect(r).toMatchObject({ total: 3, yo: { puesto: 2, valor: 50 } });
  });

  it('quien no ha entrado en la Comarca no sale, y puede dejar de salir', async () => {
    pon(ana!, { fama: 50 }, { comarca: false });
    expect(await mira(ana!)).toMatchObject({ arriba: [], yo: null, total: 0 });
    pon(ana!, { fama: 50 });
    expect((await mira(leo!)).arriba).toHaveLength(1);
    pon(ana!, { fama: 50 }, { comarca: false });
    expect((await mira(leo!)).arriba).toHaveLength(0);
  });

  it('a un amigo solo se le ve si él también te tiene', async () => {
    pon(leo!, { fama: 80 }, { comarca: false, lazos: [await lazo(leo!, ana!)] });
    expect((await mira(ana!, [leo!, eva!])).amigos).toMatchObject([
      { id: leo, cifras: { fama: 80 }, grado: 4 },
    ]);
    expect((await mira(eva!, [leo!])).amigos).toEqual([]);
  });

  it('recorta lo que sube demasiado deprisa y echa lo imposible', async () => {
    pon(ana!, { fama: 100 });
    ahora += 60_000;
    const cabe = TOPES.fama.golpe + TOPES.fama.minuto;
    pon(ana!, { fama: 100 + cabe * 2 });
    expect(await mira(ana!)).toMatchObject({ fuera: false, yo: { valor: 100 + cabe } });
    ahora += 60_000;
    pon(ana!, { fama: 1e8 });
    expect(await mira(ana!)).toMatchObject({ fuera: true, yo: null, arriba: [] });
    ahora += 24 * HORA;
    pon(ana!, { fama: 10 });
    expect((await mira(ana!)).fuera).toBe(true);
  });

  it('una partida nueva no borra lo ganado', async () => {
    pon(ana!, { fama: 50 });
    pon(ana!, { fama: 3 });
    expect((await mira(ana!)).yo?.valor).toBe(50);
  });

  it('aguanta lo que venga mal escrito', async () => {
    const malo = {
      comarca: true,
      cifras: { fama: Infinity, jefes: -3, asaltos: 'x', encargos: 2.7 },
      nombre: ['<b>', -1],
      escudo: ["'; DROP TABLE fila", 7],
      grado: null,
      lazos: 'x',
    };
    tablon.apunta(ana!, malo as unknown as NonNullable<Peticion['apunta']>);
    const r = await mira(ana!, ['x', leo!], 'fama; DROP TABLE fila' as keyof Cifras);
    expect(r).toMatchObject({ arriba: [], yo: { nombre: [0, 0, 0], escudo: ['', ''], valor: 0 } });
    expect((await mira(ana!, [], 'encargos')).yo?.valor).toBe(2);
  });

  it('enseña los primeros y, aparte, tu puesto; y se borra lo de uno', async () => {
    for (let i = 0; i < ARRIBA + 5; i++) pon(await idDe(`n${i}`), { fama: 100 + i });
    pon(ana!, { fama: 5 });
    const r = await mira(ana!);
    expect(r.arriba).toHaveLength(ARRIBA);
    expect(r.yo?.puesto).toBe(ARRIBA + 6);
    tablon.borra(ana!);
    expect(await mira(ana!)).toMatchObject({ yo: null, total: ARRIBA + 5 });
  });
});

it('el mes que viene, también en diciembre', () => {
  expect(new Date(empieza(MES, 1)).toISOString()).toBe('2027-01-01T00:00:00.000Z');
});

describe('lo que manda el juego', () => {
  const mandado: Peticion[] = [];
  const datos = new Map<string, string>();
  beforeEach(() => {
    mandado.length = 0;
    datos.clear();
    vi.resetModules();
    vi.stubEnv('VITE_PUENTE', 'ws://puente');
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => void datos.set(k, v),
    });
    vi.stubGlobal('fetch', (_: string, x: { body: string }) => {
      mandado.push(JSON.parse(x.body) as Peticion);
      return Promise.resolve(Response.json({}));
    });
    datos.set(
      'jarro:amigos',
      JSON.stringify({ llave: 'l'.repeat(64), lista: [{ id: leo, nombre: 'Leo' }] }),
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('nada hasta aceptar; con trucos, a los amigos sí y a la Comarca no; y al irse, se borra', async () => {
    const { mandaTablon, guardaPreferencias, preferencias } = await import('./tablon');
    const { newGame } = await import('../core/game');
    const { conTrucos, mesDe } = await import('../core/temporada');
    const s = newGame('tablon');
    await mandaTablon(s, true);
    expect(mandado).toEqual([]);

    const p = {
      comarca: true,
      nombre: [1, 1, 1] as [number, number, number],
      sale: true,
      mandado: false,
      premio: '',
    };
    guardaPreferencias(p);
    await mandaTablon(s, true);
    expect(mandado.at(-1)?.apunta).toMatchObject({ comarca: true, lazos: [expect.any(String)] });
    await mandaTablon(conTrucos(s, mesDe(Date.now())), true);
    expect(mandado.at(-1)?.apunta?.comarca).toBe(false);

    guardaPreferencias({ ...preferencias(), comarca: false, sale: false });
    await mandaTablon(s, true);
    expect(mandado.at(-1)).toMatchObject({ borra: true });
    await mandaTablon(s, true);
    expect(mandado).toHaveLength(3);
  });

  it('el podio del mes pasado se mira una vez, y solo si se sale en la Comarca', async () => {
    const { miraPremio, guardaPreferencias, preferencias } = await import('./tablon');
    expect(await miraPremio()).toBeNull();
    expect(mandado).toEqual([]);
    vi.stubGlobal('fetch', (_: string, x: { body: string }) => {
      mandado.push(JSON.parse(x.body) as Peticion);
      return Promise.resolve(Response.json({ mes: '2026-11', yo: { puesto: 3, valor: 9 } }));
    });
    guardaPreferencias({ ...preferencias(), comarca: true, sale: true });
    expect(await miraPremio()).toEqual({ mes: '2026-11', puesto: 3 });
    expect(mandado[0]).toMatchObject({ pasado: true, mira: { cual: 'fama' } });
    expect(preferencias().premio).toBe('2026-11');
    expect(await miraPremio()).toBeNull();
    expect(mandado).toHaveLength(1);
  });
});
