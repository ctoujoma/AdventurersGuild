/**
 * El retrato de una taberna: lo que ve de ella un amigo que viene de visita (`docs/palomar.md`). Sale del
 * mismo modelo con el que se pinta (`sceneModel`), sin las cuentas (ni oro, ni materiales, ni moral) y sin
 * nada que solo vaya con su dueño (quiénes son sus amigos, lo que está pasando en su partida).
 *
 * Al llegar no se fía de nadie: se mira campo a campo, los aspectos se vuelven a sacar de su semilla y lo
 * que no se conoce se quita. Si es de una versión con salas que esta no tiene, no se puede ver.
 */
import type { Visitante } from '../../puente/visitas';
import { generateLook, type HeroLook } from '../art/heroes/look';
import { CLASES } from '../core/clases';
import { ARMAS, type ArmaId } from '../core/armas';
import type { Building, GameState, Hero, ItemIcon, Rarity, Room, Worker } from '../core/model';
import type { ClassId } from '../core/party';
import { workerTitle } from '../core/workers';
import {
  CREST_SYMBOLS,
  DECOR,
  FACADE,
  GARDEN_EDGES,
  GARDEN_GROUNDS,
  GARDEN_PIECES,
  GARMENTS,
  ROOFS,
  SIGNS,
  TINTS,
  WALLS,
  type Dress,
} from '../data/custom';
import { HILOS, LEYENDAS } from '../data/hilos';
import { CLASS_NAMES } from '../data/labels';
import { PIEZAS } from '../data/piezas';
import { ROOMS } from '../data/rooms';
import { VISITORS } from '../data/visitors';
import { t } from '../textos';
import type { HeroStatus, SceneHero, SceneModel } from '../world/scene';
import { lookOf, sceneModel, workerLook } from './view';

const VERSION = 1;
/** El id del héroe de visita en la escena (y, en la tuya, los de los amigos, con el suyo detrás). */
export const VISITANTE = 'visita';

/** Alguien de la casa: `o`, su clase o su oficio; `l`, su nivel o su maña. */
interface Gente extends Pick<
  SceneHero,
  'guard' | 'vault' | 'balcon' | 'dorm' | 'cot' | 'work' | 'staff' | 'arma' | 'marks'
> {
  i: string;
  n: string;
  s: HeroStatus;
  e: string;
  o: string;
  x: 'm' | 'f';
  l: number;
  t?: true;
  v?: Worker['village'];
  d?: Dress;
}
/** Uno que está fuera: su cama y la nota del tablón. */
type Fuera = Pick<Gente, 'i' | 'n' | 'e' | 'o' | 'x'> & { dorm?: string; why: string };
const DEL_MODELO = [
  ...(['building', 'crest', 'rango', 'dog', 'raven', 'decor', 'facade', 'name', 'tints'] as const),
  ...(['look', 'garden', 'roble', 'palomar', 'visitors', 'gear', 'trophies'] as const),
  ...(['clock', 'seed'] as const),
];
interface Retrato {
  v: number;
  m: Partial<SceneModel>;
  gente: Gente[];
  fuera: Fuera[];
}

/** Lo que se sabe de alguien al tocarlo. */
export interface Ficha {
  nombre: string;
  /** Su clase o su oficio, ya escrito. */
  que: string;
  look: HeroLook;
  /** Solo los héroes. */
  nivel?: number;
}
export interface TabernaDeOtro {
  modelo: SceneModel;
  gente: ReadonlyMap<string, Ficha>;
}

// ---------- Hacerlo ----------

export function retratoDe(s: GameState): string {
  const todo = sceneModel(s);
  const m: Partial<SceneModel> = Object.fromEntries(DEL_MODELO.map((k) => [k, todo[k]]));
  const b = s.building;
  m.building = {
    cols: b.cols,
    wing: b.wing,
    stairs: b.stairs,
    dug: b.dug,
    yard: b.yard,
    rooms: b.rooms.map((r) => ({ ...r, spent: 0 })),
  };
  // (Cómo es su paloma ya lo saben sus amigos.)
  if (m.palomar) m.palomar = { ...m.palomar, paloma: undefined };
  const heroes = new Map([...s.heroes, ...s.candidates].map((h) => [h.id, h]));
  const manos = new Map([...s.workers, ...s.seekers].map((w) => [w.id, w]));
  const gente = todo.heroes.flatMap((p): Gente[] => {
    const { guard, vault, balcon, dorm, cot, work, staff, arma } = p;
    const h = heroes.get(p.id);
    const w = manos.get(p.id);
    if (!h && !w) return [];
    const suyo = h
      ? { n: p.name, e: h.seed, o: h.cls, x: h.sex, l: h.lvl, ...(h.dress ? { d: h.dress } : {}) }
      : {
          ...{ n: w!.name, e: w!.seed, o: w!.trade, x: w!.sex, l: w!.skill },
          ...{ t: true as const, v: w!.village },
        };
    const marks = { ...p.marks, low: undefined };
    return [
      { i: p.id, s: p.status, ...suyo, guard, vault, balcon, dorm, cot, work, staff, arma, marks },
    ];
  });
  const fuera = (todo.away ?? []).flatMap(({ id, name, dorm, why }): Fuera[] => {
    const h = heroes.get(id);
    return h ? [{ i: id, n: name, e: h.seed, o: h.cls, x: h.sex, dorm, why }] : [];
  });
  return JSON.stringify({ v: VERSION, m, gente, fuera } satisfies Retrato);
}

/** El héroe que va de visita, para mandarlo. */
export const visitanteDe = (h: Hero): Visitante => ({
  nombre: h.name.slice(0, 20),
  seed: h.seed,
  cls: h.cls,
  sex: h.sex,
  lvl: h.lvl,
  ...(h.dress?.dye ? { dye: h.dress.dye } : {}),
  ...(h.dress?.garment ? { garment: h.dress.garment } : {}),
});

/** Y para pintarlo en la escena: sin sala ni cama, a su aire. Null si no se sabe qué es. */
export function visitanteEnEscena(v: Visitante, id: string): SceneHero | null {
  if (!(v.cls in CLASES)) return null;
  const cls = v.cls as ClassId;
  const ropa = vestido({ dye: v.dye, garment: v.garment });
  return {
    id,
    name: v.nombre,
    title: titulo(cls, v.sex, v.lvl),
    status: 'ok',
    look: aspecto(v.seed, cls, v.sex, ropa),
    marks: {},
    deVisita: true,
  };
}

// ---------- Leerlo ----------

const esCosa = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === 'object' && !Array.isArray(x);
const cosa = (x: unknown): Record<string, unknown> => (esCosa(x) ? x : {});
const lista = (x: unknown, max: number): unknown[] => (Array.isArray(x) ? x.slice(0, max) : []);
/** Un texto corto, sin nada invisible. */
const texto = (x: unknown, max = 40): string =>
  (typeof x === 'string' ? x : '').replace(/\p{C}/gu, '').slice(0, max);
const entero = (x: unknown, a: number, b: number): number =>
  Math.min(b, Math.max(a, Math.round(Number(x)) || 0));
/** Si está en la tabla, ese; si no, nada. */
const de = <K extends string>(tabla: Record<K, unknown>, x: unknown): K | undefined =>
  typeof x === 'string' && Object.hasOwn(tabla, x) ? (x as K) : undefined;
const algunos = <K extends string>(tabla: Record<K, unknown>, x: unknown, max = 60): K[] =>
  lista(x, max).flatMap((y) => de(tabla, y) ?? []);
const color = (x: unknown, si: string): string =>
  typeof x === 'string' && /^#[\da-f]{6}$/i.test(x) ? x : si;

const ICONOS: Record<ItemIcon, 1> = {
  ...{ espada: 1, hacha: 1, escudo: 1, coraza: 1, amuleto: 1 },
  ...{ ganzua: 1, botas: 1, capa: 1, varita: 1 },
};
const TROFEOS: Record<SceneModel['trophies'][number], 1> = {
  ...{ cabeza: 1, colmillos: 1, estandarte: 1, calavera: 1, idolo: 1, mascara: 1 },
  ...{ copa_oro: 1, copa_plata: 1, copa_bronce: 1 },
};
const ESTADOS = { ok: 1, herido: 1, mision: 1, candidato: 1 };
const PUEBLO: Record<NonNullable<Worker['village']>, 1> = { cocinera: 1, mozo: 1, bardo: 1 };
const MODELOS = { ...HILOS, ...PIEZAS, ...LEYENDAS };

const titulo = (cls: ClassId, sex: 'm' | 'f', nivel: number) =>
  t('barra.view.nivel', { clase: CLASS_NAMES[cls][sex], nivel });

function vestido(x: unknown): Dress | undefined {
  const { dye, garment } = cosa(x);
  const d = { dye: de(TINTS, dye), garment: de(GARMENTS, garment) };
  return d.dye || d.garment ? d : undefined;
}
const aspecto = (seed: string, cls: ClassId, sex: 'm' | 'f', dress?: Dress): HeroLook =>
  lookOf({ seed, cls, sex, dress } as Hero);

function pieza(x: unknown) {
  const p = cosa(x);
  const icon = de(ICONOS, p.icon);
  if (!icon) return null;
  return {
    icon,
    rarity: entero(p.rarity, 0, 4) as Rarity,
    ...(p.unique ? { unique: texto(p.unique, 60) } : {}),
  };
}

function edificio(x: unknown): Building | null {
  const b = cosa(x);
  const rooms: Room[] = [];
  for (const y of lista(b.rooms, 200)) {
    const r = cosa(y);
    const type = de(ROOMS, r.type);
    // Una sala que aquí no existe: es de una versión más nueva.
    if (!type) return null;
    const w = cosa(r.works);
    const from = cosa(w.from);
    const caja = (c: Record<string, unknown>) => ({
      col: entero(c.col, 0, 60),
      w: entero(c.w, 1, 12),
      h: entero(c.h, 1, 4),
    });
    const kind = de({ build: 1, extend: 1, move: 1 }, w.kind);
    rooms.push({
      id: texto(r.id),
      type,
      ...caja(r),
      floor: entero(r.floor, -12, 30),
      level: entero(r.level, 0, 5),
      spent: 0,
      ...(kind
        ? {
            works: {
              kind,
              nights: entero(w.nights, 0, 9),
              ...(w.from ? { from: caja(from) } : {}),
            },
          }
        : {}),
    });
  }
  if (!rooms.length) return null;
  const yard = cosa(b.yard);
  return {
    cols: entero(b.cols, 1, 40),
    ...(b.wing ? { wing: entero(b.wing, 1, 40) } : {}),
    stairs: lista(b.stairs, 200).map((s) => ({
      at: entero(cosa(s).at, 0, 60),
      floor: entero(cosa(s).floor, -12, 30),
    })),
    dug: lista(b.dug, 400).filter((d): d is string => /^-?\d{1,2},-?\d{1,2}$/.test(String(d))),
    rooms,
    yard: {
      establo: entero(yard.establo, 0, 5),
      patio: entero(yard.patio, 0, 5),
      empal: entero(yard.empal, 0, 5),
    },
  };
}

function jardin(x: unknown): SceneModel['garden'] {
  if (!esCosa(x)) return undefined;
  const c = x.cloister;
  return {
    ground: de(GARDEN_GROUNDS, x.ground),
    slots: lista(x.slots, 40).map((s) => de(GARDEN_PIECES, s) ?? null),
    edge: de(GARDEN_EDGES, x.edge),
    lamps: x.lamps === true,
    cloister: esCosa(c)
      ? { edificio: entero(c.edificio, 0, 20), anexo: entero(c.anexo, 0, 20) }
      : c === true,
  };
}

/** Null si no se puede ver con esta versión. */
export function leeRetrato(crudo: string): TabernaDeOtro | null {
  let r: Record<string, unknown>;
  try {
    r = cosa(JSON.parse(crudo));
  } catch {
    return null;
  }
  const m = cosa(r.m);
  const building = edificio(m.building);
  if (r.v !== VERSION || !building) return null;
  const salas = new Set(building.rooms.map((x) => x.id));
  const sala = (x: unknown) => (typeof x === 'string' && salas.has(x) ? x : undefined);
  const gente = new Map<string, Ficha>();
  const heroes: SceneHero[] = [];
  for (const y of lista(r.gente, 300)) {
    const p = cosa(y);
    const id = texto(p.i);
    const seed = texto(p.e, 80);
    const sex = p.x === 'f' ? 'f' : 'm';
    const status = de(ESTADOS, p.s);
    const cls = p.t ? undefined : de(CLASES, p.o);
    if (!id || !status || (!cls && !p.t)) continue;
    const nivel = entero(p.l, 1, 99);
    const nombre = texto(p.n) || '?';
    let ficha: Ficha;
    if (cls) {
      const look = aspecto(seed, cls, sex, vestido(p.d));
      ficha = { nombre, que: CLASS_NAMES[cls][sex], look, nivel };
    } else {
      const trade = texto(p.o) as Worker['trade'];
      const w = { name: nombre, seed, sex, trade, village: de(PUEBLO, p.v) } as Worker;
      let que = '';
      try {
        que = workerTitle(w);
      } catch {
        // Un oficio que aquí no existe: solo su nombre.
      }
      ficha = { nombre: que || nombre, que: '', look: workerLook(w) };
    }
    gente.set(id, ficha);
    const k = cosa(p.marks);
    const gear = lista(k.gear, 8).flatMap((g) => {
      const z = pieza(g);
      const modelo = de(MODELOS, cosa(g).modelo);
      const dye = de(TINTS, cosa(g).dye);
      return z ? [{ ...z, ...(modelo ? { modelo } : {}), ...(dye ? { dye } : {}) }] : [];
    });
    heroes.push({
      id,
      name: ficha.nombre,
      title: cls ? titulo(cls, sex, nivel) : undefined,
      status,
      look: ficha.look,
      marks: {
        injured: k.injured === true,
        eyepatch: k.eyepatch === true,
        scar: k.scar === true,
        ...(gear.length ? { gear } : {}),
      },
      ...(de(ARMAS, p.arma) ? { arma: p.arma as ArmaId } : {}),
      guard: p.guard === true || undefined,
      vault: p.vault === true || undefined,
      balcon: p.balcon === true || undefined,
      dorm: sala(p.dorm),
      cot: sala(p.cot),
      work: sala(p.work),
      staff: de({ casa: 1, pueblo: 1 }, p.staff),
    });
  }
  const crest = cosa(m.crest);
  const rango = cosa(m.rango);
  const look = cosa(m.look);
  const roble = cosa(m.roble);
  const torre = cosa(m.palomar);
  const reloj = cosa(m.clock);
  const visitan = cosa(m.visitors);
  const dia = entero(reloj.day, 1, 1e6);
  const modelo: SceneModel = {
    building,
    crest: {
      field: color(crest.field, '#3a4466'),
      dark: color(crest.dark, '#262b44'),
      symbol: de(CREST_SYMBOLS, crest.symbol) ?? 'jarra',
    },
    ...(m.rango
      ? { rango: { rango: entero(rango.rango, 0, 20), paso: entero(rango.paso, 0, 20) } }
      : {}),
    dog: m.dog === true,
    raven: m.raven === true,
    decor: algunos(DECOR, m.decor),
    facade: algunos(FACADE, m.facade),
    ...(m.name ? { name: texto(m.name, 30) } : {}),
    tints: Object.fromEntries(
      Object.entries(cosa(m.tints)).flatMap(([id, x]) => {
        const tinte = de(TINTS, x);
        return salas.has(id) && tinte ? [[id, tinte]] : [];
      }),
    ),
    look: {
      roof: de(ROOFS, look.roof),
      walls: de(WALLS, look.walls),
      sign: de(SIGNS, look.sign),
      boxes: look.boxes === true,
    },
    garden: jardin(m.garden),
    ...(m.roble
      ? {
          roble: {
            nivel: entero(roble.nivel, 0, 5),
            orbes: lista(roble.orbes, 5).flatMap((o) => {
              const cls = de(CLASES, cosa(o).cls);
              return cls ? [{ cls, n: entero(cosa(o).n, 0, 40) }] : [];
            }),
            cronista: roble.cronista === true,
            ayuda: roble.ayuda === true,
          },
        }
      : {}),
    ...(m.palomar
      ? {
          // (De quién son los nidos, no se dice.)
          palomar: {
            nivel: entero(torre.nivel, 0, 3),
            at: torre.at === null ? null : entero(torre.at, 0, 60),
            cerrado: false,
            conectado: true,
            amigos: [],
          },
        }
      : {}),
    visitors: { day: entero(visitan.day, 1, 1e6), kinds: algunos(VISITORS, visitan.kinds, 80) },
    gear: lista(m.gear, 200).flatMap((g) => {
      const z = pieza(g);
      const hilo = de({ ...HILOS, ...PIEZAS }, cosa(g).hilo);
      return z ? [{ ...z, ...(hilo ? { hilo } : {}) }] : [];
    }),
    trophies: algunos(TROFEOS, m.trophies),
    heroes,
    away: lista(r.fuera, 200).flatMap((y) => {
      const f = cosa(y);
      const cls = de(CLASES, f.o);
      const why = de({ encargo: 1, expedicion: 1, perdido: 1 }, f.why);
      if (!cls || !why) return [];
      const l = generateLook(texto(f.e, 80), cls, f.x === 'f' ? 'f' : 'm');
      return [{ id: texto(f.i), name: texto(f.n) || '?', look: l, why, dorm: sala(f.dorm) }];
    }),
    clock: { day: dia, secs: Math.max(0, Number(reloj.secs) || 0) },
    seed: texto(m.seed, 80),
  };
  return { modelo, gente };
}
