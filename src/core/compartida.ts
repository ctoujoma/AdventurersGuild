/**
 * La expedición con amigos (`docs/palomar.md`): una como las demás (`core/expedition.ts`), con héroes de varias
 * tabernas. Pelean solos, lo que se encuentran se vota y nadie muere. No es de ninguna partida: vive en el puente
 * (`puente/compartidas.ts`) en un texto, y el juego de cualquiera de los que van la pone al día. Aquí, cómo se
 * empieza con lo que manda cada uno, cómo avanza, cómo se cuentan los votos y lo que se lleva cada taberna.
 *
 * Su reloj son los segundos de viaje desde la salida (al alba). Con todos jugando corre como la taberna a x1;
 * si falta alguien, un día por cada día de verdad. Lo lleva el puente.
 */
import type { Votacion } from '../../puente/compartidas';
import { DAY_SECONDS, EXP_HOURS } from './balance';
import {
  HEADINGS,
  HOUR,
  arrive,
  callBack,
  canKeepOn,
  chooseOption,
  conUnidos,
  drinkPotion,
  eligenYa,
  keepOn,
  optionIssue,
  stepExpeditions,
  unidos,
} from './expedition';
import type { ArbolState } from './arboles';
import { emptyStats } from './feats';
import { repite } from './gestas';
import { hpOf, setHp } from './health';
import { botin } from './hilos';
import type { Material, Mats } from './materials';
import type {
  Actitud,
  ChipKind,
  Compartida,
  DawnEvent,
  Expedition,
  Facilities,
  GameState,
  Heading,
  Hero,
  Item,
  Rarity,
} from './model';
import type { ClassId } from './party';
import { Rng } from './rng';
import { EXP_EVENTS } from '../data/expEvents';
import { msg, type Txt } from '../textos';

/** Los minutos de un día de viaje con todos jugando: los de la taberna a x1 (el puente lleva el suyo, `DIA_VIVO`). */
export const DIA_MIN = Math.round(DAY_SECONDS / 60);
/** Las raciones: las que se proponen por cabeza, y las que puede poner cada taberna como mucho. */
export const RACIONES = { serie: 8, max: 300 } as const;
/** Las peleas que se guardan enteras (para verlas); de las de antes queda su línea del diario. */
const CON_PELEA = 6;
/** Lo que se espera a que conteste el otro si alguien pide volver (horas de viaje). */
const ESPERA_VUELTA = 4;

/** Lo que pone cada taberna: sus héroes, con lo suyo para pelear como en casa. */
export interface Aporta {
  heroes: Hero[];
  fac: Facilities;
  arbol?: ArbolState;
  /** El nivel de su sala de mapas (para la pista de riesgo). */
  mapas: number;
  /** Lo que pone de su despensa. (Un juego de antes no lo dice: las mismas por cabeza para todos.) */
  raciones?: number;
  pociones?: number;
  /** Cómo quiere que elijan si no vota nadie. */
  actitud?: Actitud;
}

/** Las actitudes, de más a menos. */
export const ACTITUDES: readonly Actitud[] = ['arriesga', 'medias', 'cauto'];
/** Por puesto, las de los que han marcado una. */
const marcadas = (xs: readonly (Actitud | undefined)[]): Record<string, Actitud> =>
  Object.fromEntries(xs.flatMap((a, i) => (a && ACTITUDES.includes(a) ? [[i, a]] : [])));

/** El viaje, como se guarda. Los héroes de cada uno llevan delante su puesto («0.h12»). */
export interface Viaje {
  e: Expedition;
  heroes: Hero[];
  uid: number;
  fac: Facilities;
  arbol: ArbolState;
  mapas: number;
  bestiary?: GameState['bestiary'];
  /** Lo que puso cada taberna: lo que sobre vuelve en la misma proporción. */
  pone?: { r: number; p: number }[];
}

// ---------- Salir ----------

/** Un héroe, como viaja: lo que hace falta para pelear y para dibujarlo. */
const viajero = (h: Hero): Hero => {
  const { bandidos, bestias } = h.gestas ?? {};
  return {
    id: h.id,
    seed: h.seed,
    ...(h.dress ? { dress: h.dress } : {}),
    name: h.name,
    ...(h.nick ? { nick: h.nick } : {}),
    sex: h.sex,
    cls: h.cls,
    lvl: h.lvl,
    xp: h.xp,
    attrs: h.attrs,
    traits: h.traits,
    morale: h.morale,
    salary: h.salary,
    fee: 0,
    status: 'mision',
    days: 0,
    ...(h.hp !== undefined ? { hp: h.hp } : {}),
    quote: '',
    history: [],
    ...(h.vet ? { vet: true } : {}),
    ...(h.worn ? { worn: h.worn } : {}),
    ...(h.sinArma ? { sinArma: true } : {}),
    gestas: { ...(bandidos ? { bandidos } : {}), ...(bestias ? { bestias } : {}) },
    ...(h.fila ? { fila: h.fila } : {}),
    ...(h.kit ? { kit: h.kit } : {}),
  };
};

export const aporta = (
  s: GameState,
  ids: readonly string[],
  lleva: Pick<Aporta, 'raciones' | 'pociones' | 'actitud'> = {},
): Aporta => ({
  heroes: s.heroes.filter((h) => ids.includes(h.id)).map(viajero),
  fac: s.fac,
  ...(s.arbol ? { arbol: s.arbol } : {}),
  mapas: s.building.rooms.find((r) => r.type === 'mapas')?.level ?? 0,
  ...lleva,
});

/** De cada mejora, la mejor de las tabernas; de los árboles, lo que sepa cualquiera. */
function suma(xs: readonly Aporta[]): Pick<Viaje, 'fac' | 'arbol' | 'mapas'> {
  const fac = { ...xs[0]!.fac };
  for (const x of xs)
    for (const k of Object.keys(x.fac) as (keyof Facilities)[])
      fac[k] = Math.max(fac[k] ?? 0, x.fac[k] ?? 0);
  const arbol: ArbolState = { investigado: {}, pergaminos: [] };
  const clases = [...new Set(xs.flatMap((x) => Object.keys(x.arbol?.investigado ?? {})))];
  arbol.investigado = Object.fromEntries(
    (clases as ClassId[]).map((c) => [
      c,
      [...new Set(xs.flatMap((x) => x.arbol?.investigado[c] ?? []))],
    ]),
  );
  arbol.pergaminos = xs.flatMap((x) => x.arbol?.pergaminos ?? []);
  return { fac, arbol, mapas: Math.max(...xs.map((x) => x.mapas)) };
}

/** Salen: los de todos, juntos. Con lo mismo sale siempre lo mismo (lo hace el juego de cualquiera). */
export function sale(id: string, heading: Heading, racion: number, xs: readonly Aporta[]): Viaje {
  const heroes = xs.flatMap((x, i) => x.heroes.map((h) => ({ ...h, id: `${i}.${h.id}` })));
  const pone = xs.map((x) => ({
    r: num(x.raciones ?? racion * x.heroes.length, RACIONES.max),
    p: num(x.pociones, 99),
  }));
  const rations = pone.reduce((n, x) => n + x.r, 0);
  const potions = pone.reduce((n, x) => n + x.p, 0);
  const e: Expedition = {
    id,
    heading,
    heroIds: heroes.map((h) => h.id),
    seed: `juntos-${id}`,
    from: 0,
    hours: 0,
    rations,
    took: rations,
    ...(potions ? { potions } : {}),
    bag: { gold: 0, mats: {} },
    log: [],
    warned: 0,
    won: 0,
    lost: 0,
    juntos: true,
    ...(xs.some((x) => x.actitud) ? { actitudes: marcadas(xs.map((x) => x.actitud)) } : {}),
  };
  e.log.push({
    h: 0,
    k: 'salida',
    t: msg('expediciones.diario.salida', {
      grupo: heroes.map((h) => h.name),
      n: heroes.length,
      rumbo: heading,
      raciones: rations,
    }),
  });
  return { e, heroes, uid: 1, pone, ...suma(xs) };
}

// ---------- El texto ----------

/** El de un puesto, sin su marca (y los que no son suyos, fuera). */
export const mios = (v: Viaje, puesto: number): string[] =>
  v.e.heroIds
    .filter((id) => id.startsWith(`${puesto}.`))
    .map((id) => id.slice(`${puesto}.`.length));

export function escribeViaje(v: Viaje): string {
  let n = 0;
  const log = [...v.e.log]
    .reverse()
    .map((l) => {
      if (!l.fight || ++n <= CON_PELEA) return l;
      const sin = { ...l };
      delete sin.fight;
      return sin;
    })
    .reverse();
  return JSON.stringify({ ...v, e: { ...v.e, log } });
}

const esHeroe = (h: Partial<Hero> | null): boolean =>
  !!h &&
  typeof h.id === 'string' &&
  typeof h.seed === 'string' &&
  typeof h.name === 'string' &&
  Number.isFinite(h.lvl) &&
  !!h.attrs &&
  Array.isArray(h.traits);

/** El que llega del puente; null si no se entiende (es de una versión que no conocemos, o viene roto). */
export function leeViaje(texto: string): Viaje | null {
  try {
    const v = JSON.parse(texto) as Partial<Viaje> | null;
    const e = v?.e;
    if (!e || !v.fac || !v.arbol || !Array.isArray(v.heroes) || !v.heroes.every(esHeroe))
      return null;
    if (!HEADINGS.includes(e.heading) || !Array.isArray(e.heroIds) || !Array.isArray(e.log))
      return null;
    if (![e.hours, e.rations, e.bag?.gold, v.uid].every(Number.isFinite) || !e.bag.mats)
      return null;
    if (e.pending && !Object.hasOwn(EXP_EVENTS, e.pending.kind)) return null;
    if (e.actitudes) e.actitudes = marcadas(Array.from({ length: 4 }, (_, i) => e.actitudes![i]));
    return v as Viaje;
  } catch {
    return null;
  }
}

export function leeAporta(texto: string): Aporta | null {
  try {
    const x = JSON.parse(texto) as Partial<Aporta> | null;
    if (!x?.fac || !Array.isArray(x.heroes) || !x.heroes.length || !x.heroes.every(esHeroe))
      return null;
    const { actitud, ...resto } = x as Aporta;
    return {
      ...resto,
      ...(ACTITUDES.includes(actitud!) ? { actitud } : {}),
      mapas: Number(x.mapas) || 0,
      ...(x.raciones === undefined ? {} : { raciones: num(x.raciones, RACIONES.max) }),
      ...(x.pociones === undefined ? {} : { pociones: num(x.pociones, 99) }),
    };
  } catch {
    return null;
  }
}

// ---------- Avanzar ----------

/** El viaje como una partida pequeña: para avanzarlo, y para verlo con las pantallas de siempre. */
export function comoPartida(v: Viaje, seg: number): GameState {
  return {
    version: 0,
    seed: v.e.seed,
    rng: 0,
    uid: v.uid,
    day: Math.floor(seg / DAY_SECONDS) + 1,
    clock: seg % DAY_SECONDS,
    gold: 0,
    rep: 0,
    food: 0,
    beer: 0,
    building: {
      cols: 1,
      stairs: [],
      dug: [],
      rooms: [{ id: 'm', type: 'mapas', col: 0, floor: 0, w: 1, h: 1, level: v.mapas, spent: 0 }],
    },
    fac: v.fac,
    arbol: v.arbol,
    heroes: v.heroes,
    candidates: [],
    workers: [],
    quests: [],
    missions: [],
    reports: [],
    inventory: [],
    trophies: [],
    fallen: [],
    dawn: [],
    stats: emptyStats(),
    feats: {},
    bestiary: v.bestiary ?? {},
    expeditions: [v.e],
  } as unknown as GameState;
}

const deVuelta = (v: Viaje, s: GameState): Viaje => ({
  ...v,
  e: s.expeditions![0]!,
  heroes: s.heroes,
  uid: s.uid,
  bestiary: s.bestiary,
});

/** Lo que se vota ahora de lo que se han encontrado: su clave y lo que se puede elegir. */
export function pregunta(v: Viaje): { clave: string; opciones: string[] } | null {
  const p = v.e.pending;
  if (!p) return null;
  const s = comoPartida(v, v.e.hours * HOUR);
  return {
    clave: `${p.kind}-${p.h}`,
    // (Jugar la pelea no: van solos.)
    opciones: EXP_EVENTS[p.kind].options
      .map((o) => o.id)
      .filter((o) => o !== 'pelear' && !optionIssue(s, v.e, o)),
  };
}

const empatan = (votos: Record<string, string>, opciones: readonly string[]) => {
  const n = (o: string) => Object.values(votos).filter((x) => x === o).length;
  const max = Math.max(1, ...opciones.map(n));
  return opciones.filter((o) => n(o) === max);
};

/** Lo que han votado más; si empatan, al azar entre los que empatan (el mismo en los juegos de todos). */
export function gana(votos: Record<string, string>, opciones: readonly string[], semilla: string) {
  const van = empatan(votos, opciones);
  return van.length < 2 ? (van[0] ?? null) : new Rng(`empate-${semilla}`).pick(van);
}

const SI_NO = ['si', 'no'] as const;
const abierta = (vs: readonly Votacion[], clave: string) => vs.find((x) => x.clave === clave);
/** Lo que se puede pedir ahora: volver o, si ya vuelven y se puede, seguir. */
export const pide = (v: Viaje): 'volver' | 'seguir' | null =>
  v.e.llego
    ? null
    : !v.e.turn
      ? 'volver'
      : canKeepOn(comoPartida(v, v.e.hours * HOUR), v.e)
        ? 'seguir'
        : null;

export interface Avance {
  v: Viaje;
  /** Las votaciones que ya no hacen falta. */
  cierra: string[];
  news: DawnEvent[];
}

/**
 * Pone el viaje al día hasta `seg` y resuelve lo que ya esté votado. `aqui`: los que están jugando; con el voto de
 * todos ellos basta. Si se acaba el plazo, vale lo que haya; sin ningún voto, eligen ellos (`eligen`).
 * `nadie`: hasta entonces (s de viaje) no había nadie jugando: no se paran a esperar votos.
 */
export function avanza(
  v0: Viaje,
  seg: number,
  vs: readonly Votacion[] = [],
  aqui: readonly string[] = [],
  nadie = 0,
): Avance {
  const meta = Math.floor(seg / HOUR);
  const nada = { v: v0, cierra: [], news: [] };
  if (v0.e.llego || (v0.e.hours >= meta && !vs.length)) return nada;
  const s = comoPartida(structuredClone(v0), seg);
  const e = s.expeditions![0]!;
  const ahora = () => deVuelta(v0, s);
  const cierra: string[] = [];
  const news: DawnEvent[] = [];
  const estan = (x: Votacion) => aqui.length > 0 && aqui.every((id) => x.votos[id]);
  let toca = false;

  /** Lo que se han encontrado, si ya se ha votado (`ya`: se acaba el plazo). */
  const suceso = (ya: boolean) => {
    const p = e.pending && pregunta(ahora());
    const x = p && abierta(vs, p.clave);
    if (!x || cierra.includes(x.clave) || !(ya || estan(x))) return;
    const o = gana(x.votos, p.opciones, `${e.seed}-${p.clave}`);
    if (empatan(x.votos, p.opciones).length > 1)
      e.log.push({ h: e.hours, k: 'eleccion', t: msg('compartida.visor.empate') });
    if (o) toca = chooseOption(s, e.id, o) || toca;
    cierra.push(x.clave);
  };
  /** Volver (o seguir), si alguien lo ha pedido. */
  const vuelta = (fin: number) => {
    const que = pide(ahora());
    const x = que && abierta(vs, que);
    if (!x || cierra.includes(x.clave)) return;
    if (!estan(x) && fin < x.desde + ESPERA_VUELTA * HOUR) return;
    if (gana(x.votos, SI_NO, `${e.seed}-${que}-${Math.floor(x.desde)}`) === 'si')
      toca = (que === 'volver' ? callBack(s, e.id) : keepOn(s, e.id)) || toca;
    cierra.push(x.clave);
  };

  suceso(false);
  vuelta(Math.min(seg, (e.hours + 1) * HOUR));
  while (e.hours < meta && !e.llego) {
    const solos = (e.hours + 1) * HOUR <= nadie;
    if (e.pending && (solos || e.hours + 1 >= e.pending.until)) suceso(true);
    if (solos) eligenYa(s, e);
    const r = stepExpeditions(s, (e.hours + 1) * HOUR);
    news.push(...r.news);
    toca = true;
    vuelta(e.hours * HOUR);
  }
  // Las de algo que ya pasó.
  const p = e.pending && pregunta(ahora());
  const que = pide(ahora());
  for (const x of vs)
    if (!cierra.includes(x.clave) && x.clave !== p?.clave && x.clave !== que) cierra.push(x.clave);
  return toca || cierra.length ? { v: toca ? ahora() : v0, cierra, news } : nada;
}

/** Una de las pociones que llevan, para uno. Null si no se puede. */
export function bebe(v: Viaje, heroId: string): Viaje | null {
  const s = comoPartida(structuredClone(v), v.e.hours * HOUR);
  return drinkPotion(s, heroId, v.e.id) ? deVuelta(v, s) : null;
}

/** El de ese puesto marca una actitud. Null si ya era esa, o ya están en casa. */
export function marcaActitud(v: Viaje, puesto: number, a: Actitud): Viaje | null {
  if (v.e.llego || v.e.actitudes?.[puesto] === a) return null;
  return { ...v, e: { ...v.e, actitudes: { ...v.e.actitudes, [puesto]: a } } };
}

/** Los días de viaje que lleva (el primero, 1). */
export const diaDe = (v: Viaje) => Math.floor(v.e.hours / EXP_HOURS) + 1;

// ---------- El reparto ----------

/** Quién quiere en su gremio a cada uno de los que se han unido (true), y quién no (false): por héroe y jugador. */
export type Quieren = Readonly<Record<string, Readonly<Record<string, boolean>>>>;
/** Con quién se va uno de los que se han unido. */
export interface SeVa {
  id: string;
  /** El puesto de quien se lo queda (null: nadie lo quería). */
  puesto: number | null;
  /** Entre cuántos de los que lo querían se ha sorteado (0: no se apuntó nadie, y va entre los que no dijeron nada). */
  entre: number;
  /** Cómo se llama quien se lo queda. */
  con?: string;
}

/**
 * Con quién se van los que se han unido: se sortea entre quienes lo quieran. Si no se ha apuntado nadie, entre los
 * que no han dicho nada; si nadie lo quiere, se despide. Sale lo mismo en los juegos de todos.
 */
export function sortea(v: Viaje, gente: readonly string[], quieren: Quieren = {}): SeVa[] {
  return unidos(v.e).map((h, i) => {
    const dicen = quieren[h.id] ?? {};
    const puestos = gente.map((_, p) => p);
    const si = puestos.filter((p) => dicen[gente[p]!] === true);
    const van = si.length ? si : puestos.filter((p) => dicen[gente[p]!] === undefined);
    // (El primero, con el sorteo de siempre: es el que hace un juego de antes.)
    const rng = new Rng(`${v.e.seed}-invitado${i ? `-${h.id}` : ''}`);
    return { id: h.id, puesto: van.length ? rng.pick(van) : null, entre: si.length };
  });
}

const num = (x: unknown, max: number) => Math.min(max, Math.max(0, Math.floor(Number(x) || 0)));
const reparte = (n: number, entre: number) => Math.ceil(n / entre);

/**
 * Lo que le toca al de un puesto: el oro y los materiales, a partes iguales (lo que no se puede partir, para
 * todos); el equipo, por turnos de mejor a peor, y si no llega para todos, a quien falta le sale otra pieza igual
 * de buena. `clases`: las de los suyos.
 */
export function mochila(
  v: Viaje,
  puesto: number,
  de: number,
  clases: readonly ClassId[],
): Expedition['bag'] {
  const { gold, mats, items = [] } = v.e.bag;
  const orden = items
    .filter((it) => typeof it?.id === 'string' && it.name && Number.isFinite(it.value))
    .sort((a, b) => (b.rarity ?? 0) - (a.rarity ?? 0) || (a.id < b.id ? -1 : 1));
  const suyos: Item[] = [];
  for (let i = 0; i < orden.length; i += de) {
    const tanda = orden.slice(i, i + de);
    // (El primero en elegir cambia en cada tanda.)
    const it = tanda[(puesto + i / de) % de];
    const rareza = Math.min(4, tanda[0]!.rarity ?? 0) as Rarity;
    const otra = () => botin(new Rng(`${v.e.seed}-par-${i}-${puesto}`), rareza, clases);
    suyos.push({ ...(it ?? otra()), id: `c${i}` });
  }
  const m: Mats = {};
  for (const [k, n] of Object.entries(mats)) if (n) m[k as Material] = reparte(num(n, 9999), de);
  return {
    gold: reparte(num(gold, 999_999), de),
    mats: m,
    ...(suyos.length ? { items: suyos } : {}),
  };
}

/**
 * Lo que le toca al de un puesto de lo que sobra: en proporción a lo que puso (o a sus héroes, `parte`, si no puso nadie).
 */
function sobra(v: Viaje, puesto: number, que: 'r' | 'p', n: number, parte: number): number {
  const xs = (Array.isArray(v.pone) ? v.pone : []).map((x) => num(x?.[que], 9999));
  const todo = xs.reduce((a, x) => a + x, 0);
  return Math.floor(num(n, 9999) * (todo ? (xs[puesto] ?? 0) / todo : parte));
}

/** Salen de casa los suyos, sus raciones y sus pociones. Muta `s`. */
export function parten(s: GameState, c: Compartida): void {
  if (s.compartidas?.some((x) => x.id === c.id)) return;
  const van = s.heroes.filter(
    (h) => c.heroIds.includes(h.id) && (h.status === 'ok' || h.status === 'herido'),
  );
  for (const h of van) {
    if (h.guard) {
      delete h.guard;
      h.guardBefore = true;
    }
    h.status = 'mision';
    h.days = 0;
    if (h.job) h.jobBefore = h.job;
    delete h.job;
  }
  const raciones = Math.min(s.food, c.raciones);
  s.food -= raciones;
  const { pociones: pide = 0, ...resto } = c;
  const pociones = Math.min(s.potions ?? 0, pide);
  if (pociones) s.potions = s.potions! - pociones;
  (s.compartidas ??= []).push({
    ...resto,
    heroIds: van.map((h) => h.id),
    raciones,
    ...(pociones ? { pociones } : {}),
  });
}

/** Vuelven sin haber salido (con lo que llevaban), o sin nada: el viaje ya no existe. Muta `s`; dice quiénes. */
export function sueltan(s: GameState, id: string): string[] {
  const c = s.compartidas?.find((x) => x.id === id);
  if (!c) return [];
  s.compartidas = s.compartidas!.filter((x) => x !== c);
  if (!c.va) {
    s.food += c.raciones;
    if (c.pociones) s.potions = (s.potions ?? 0) + c.pociones;
  }
  const van = s.heroes.filter((h) => c.heroIds.includes(h.id) && h.status === 'mision');
  for (const h of van) {
    h.status = 'ok';
    setHp(h, hpOf(h));
  }
  return van.map((h) => h.id);
}

/** Vuelven a casa con su parte (como las demás: `arrive`). Muta `s`; dice quiénes. */
export function recogen(
  s: GameState,
  id: string,
  v: Viaje,
  puesto: number,
  de: number,
  news: DawnEvent[],
  /** Con quién se van los que se han unido. */
  van: readonly SeVa[] = sortea(
    v,
    Array.from({ length: de }, (_, i) => `${i}`),
  ),
): string[] {
  const c = s.compartidas?.find((x) => x.id === id);
  if (!c) return [];
  s.compartidas = s.compartidas!.filter((x) => x !== c);
  const marca = `${puesto}.`;
  const aqui = (x: string) => (x.startsWith(marca) ? x.slice(marca.length) : x);
  const suyos = s.heroes.filter((h) => c.heroIds.includes(h.id) && h.status === 'mision');
  for (const h of suyos) {
    const w = v.heroes.find((x) => x.id === marca + h.id);
    if (!w) continue;
    h.hp = Math.min(1, Math.max(0, Number(w.hp ?? 1)));
    h.morale = num(w.morale, 100);
    const g = w.gestas;
    if (g?.bandidos || g?.bestias)
      h.gestas = {
        ...h.gestas,
        bandidos: Math.max(h.gestas?.bandidos ?? 0, num(g.bandidos, 9999)),
        bestias: Math.max(h.gestas?.bestias ?? 0, num(g.bestias, 9999)),
      };
  }
  for (const [k, x] of Object.entries(v.bestiary ?? {})) {
    const was = s.bestiary?.[k];
    s.bestiary = {
      ...s.bestiary,
      [k]: {
        ...was,
        n: (was?.n ?? 0) + num(x.n, 999),
        day: was?.day ?? s.day,
        ...(was?.lost || x.lost ? { lost: (was?.lost ?? 0) + num(x.lost, 999) } : {}),
      },
    };
  }
  const { gana: ganado = [], ...e } = v.e;
  delete e.fall;
  const n = suyos.length || 1;
  const parte = n / Math.max(1, v.e.heroIds.length);
  const bag = mochila(v, puesto, de, [...new Set(suyos.map((h) => h.cls))]);
  // (Con un nombre suyo en esta partida.)
  for (const it of bag.items ?? []) it.id = `i${s.uid++}`;
  // Los que se unieron: los suyos, a su puerta; de los demás se le cuenta con quién se van.
  const mas: { t: Txt; k: ChipKind }[] = [];
  const suyo = (id: string) => van.find((x) => x.id === id);
  const vienen = unidos(e).filter((h) => {
    const x = suyo(h.id);
    const p = { heroe: h.name, sexo: h.sex, con: x?.con ?? '?', n: x?.entre ?? 0 };
    const mio = x?.puesto === puesto;
    if (!mio)
      mas.push({
        t: msg(`compartida.informe.${x && x.puesto !== null ? 'con_otro' : 'se_despide'}`, p),
        k: 'info',
      });
    else if (p.n > 1) mas.push({ t: msg('compartida.informe.te_toca', p), k: 'good' });
    return mio;
  });
  conUnidos(
    e,
    vienen.map((h) => ({ ...h, id: `h${s.uid++}` })),
  );
  return arrive(
    s,
    {
      ...e,
      heroIds: suyos.map((h) => h.id),
      bag,
      rations: sobra(v, puesto, 'r', e.rations, parte),
      potions: sobra(v, puesto, 'p', e.potions ?? 0, parte),
      gana: repite(
        s,
        ganado.filter((g) => g.id.startsWith(marca)).map((g) => ({ ...g, id: aqui(g.id) })),
      ),
      log: e.log.map((l) => (l.hero ? { ...l, hero: aqui(l.hero) } : l)),
    },
    news,
    mas,
  );
}
