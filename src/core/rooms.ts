/**
 * Reglas de obra del gremio por salas: qué cabe dónde, cuánto cuesta y qué se puede hacer
 * antes y después de pagar la deuda. TS puro, sin DOM: lo usan el reducer, la escena y los tests.
 *
 * Cada `plan…` mira si la obra se puede hacer y devuelve el edificio como quedaría y lo que
 * cuesta, sin tocar el estado; el reducer lo aplica con `applyPlan`.
 */
import { ROOMS, YARD, type RoomType, type YardKey } from '../data/rooms';
import {
  DEMOLISH_REFUND,
  DIG_COST,
  EXTEND_RATE,
  MAX_COLS,
  MAX_DOWN,
  MAX_UP,
  MOVE_COST,
  NOT_IN_WING,
  PLOT_COST,
  ROOM_COST,
  ROOM_SIZE_COST,
  STAIR_COST,
  STAIR_STEP,
  START_COLS,
  UPGRADE_COST,
  WING_COL,
  WING_COST,
  WING_MAX,
  WING_PLOT_COST,
  WING_RANK,
  WING_START,
  ROBLE_COL,
  ROBLE_H,
  ROBLE_W,
  RANKS,
  floorRank,
  floorsFor,
  levelRank,
  rankIndex,
  roomMax,
} from './balance';
import type { Building, DawnEvent, Facilities, GameState, Room } from './model';
import { isBeta } from './motor/beta';
import { msg, t } from '../textos';

export type Planned = { b: Building; cost: number };
export type Plan = { error: string } | Planned;
export type ExtendDir = 'left' | 'right' | 'up';

export const LOCKED = t('obras.cerradas');

const key = (c: number, f: number) => `${c},${f}`;

/** La taberna del tío al empezar: cada cosa en su sitio y muchas salas rotas. */
export function uncleBuilding(): Building {
  let n = 0;
  const room = (type: RoomType, col: number, floor: number, w: number, level: number): Room => ({
    id: `t${++n}`,
    type,
    col,
    floor,
    w,
    h: 1,
    level,
    spent: 0,
  });
  return {
    cols: START_COLS,
    stairs: [-1, 0, 1].map((floor) => ({ at: 1, floor })),
    dug: [0, 1, 2, 3].map((c) => key(c, -1)),
    rooms: [
      room('torre', 0, 3, 1, 0),
      room('mapas', 0, 2, 1, 0),
      room('enfermeria', 0, 1, 1, 0),
      room('dormitorio', 1, 1, 2, 1),
      room('capilla', 3, 1, 1, 0),
      room('recibidor', 0, 0, 1, 1),
      room('salon', 1, 0, 2, 1),
      room('cocina', 3, 0, 1, 1),
      room('bodega', 0, -1, 1, 1),
      room('armeria', 1, -1, 1, 0),
      room('forja', 2, -1, 1, 0),
      room('tesoro', 3, -1, 1, 1),
    ],
    yard: { establo: 0, patio: 0, empal: 0 },
  };
}

// ---------- Consultas ----------

/**
 * Los solares de la cuadrícula, de izquierda a derecha: el edificio (desde el hueco 0), el anexo
 * (si se ha comprado, desde `WING_COL`) y El Roble (si está, desde `ROBLE_COL`: el sitio fijo de
 * la sala del árbol). Entre dos solares queda un paso en la planta baja (`pasos`).
 */
export type LoteTipo = 'casa' | 'anexo' | 'roble';
export interface Lote {
  tipo: LoteTipo;
  desde: number;
  w: number;
}

/** Si el edificio tiene El Roble (con Beta se pone solo, en su sitio). */
export const hasRoble = (b: Building) => b.rooms.some((r) => r.type === 'roble');

export function lotes(b: Building): Lote[] {
  const out: Lote[] = [{ tipo: 'casa', desde: 0, w: b.cols }];
  if (b.wing) out.push({ tipo: 'anexo', desde: WING_COL, w: b.wing });
  if (hasRoble(b)) out.push({ tipo: 'roble', desde: ROBLE_COL, w: ROBLE_W });
  return out;
}

/** El solar del hueco `c`, si lo hay. */
export const loteDe = (b: Building, c: number): Lote | undefined =>
  lotes(b).find((l) => c >= l.desde && c < l.desde + l.w);

/**
 * Lo de entre dos solares, que se cruza por la planta baja y en lo que no se construye: el jardín
 * (entre el edificio y el anexo, el que se adorna), el patio (entre el anexo y El Roble) o, sin
 * anexo, el terreno de entre el edificio y El Roble (con los solares sin comprar).
 */
export type PasoTipo = 'jardin' | 'patio' | 'terreno';
export interface Paso {
  tipo: PasoTipo;
  desde: number;
  /** El primer hueco del solar de la derecha. */
  hasta: number;
}

export function pasos(b: Building): Paso[] {
  const ls = lotes(b);
  const out: Paso[] = [];
  for (let i = 1; i < ls.length; i++) {
    const a = ls[i - 1]!;
    const c = ls[i]!;
    const tipo: PasoTipo = c.tipo === 'anexo' ? 'jardin' : a.tipo === 'anexo' ? 'patio' : 'terreno';
    out.push({ tipo, desde: a.desde + a.w, hasta: c.desde });
  }
  return out;
}

/** Huecos de la cuadrícula: del primer solar al final del último (con los pasos de en medio). */
export const spanOf = (b: Building) => {
  const l = lotes(b).at(-1)!;
  return l.desde + l.w;
};

/** El hueco `c` es del anexo. */
export const inWing = (b: Building, c: number) => loteDe(b, c)?.tipo === 'anexo';

/** El hueco `c` es del solar de El Roble (ahí solo va El Roble). */
export const inRoble = (b: Building, c: number) => loteDe(b, c)?.tipo === 'roble';

/** El hueco `c` es del jardín de entre el edificio y el anexo (el que se adorna). */
export const inGarden = (b: Building, c: number) =>
  pasos(b).some((p) => p.tipo === 'jardin' && c >= p.desde && c < p.hasta);

/** El hueco `c` es de un paso entre solares (jardín, patio o terreno): se cruza, no se construye. */
export const inPaso = (b: Building, c: number) => pasos(b).some((p) => c >= p.desde && c < p.hasta);

/**
 * Los huecos que se pueden excavar, de `desde` a `hasta` (sin contarlo): seguidos, de uno a la
 * izquierda de la casa (bajo el patio) a uno a la derecha del último solar comprado. Bajo el jardín
 * también, menos en la primera planta (`bajoJardin`): más abajo, las dos casas se unen.
 */
export const bajoSuelo = (b: Building) => {
  const last = lotes(b)
    .filter((l) => l.tipo !== 'roble')
    .at(-1)!;
  return { desde: -1, hasta: last.desde + last.w + 1 };
};

/**
 * Justo debajo del jardín (la primera planta bajo tierra) queda tierra: ni se excava ni se construye
 * (usuario, 27 dic). También antes de comprar el patio trasero, que luego será jardín.
 */
export const bajoJardin = (c: number, f: number) => f === -1 && c >= MAX_COLS && c < WING_COL;

/** Por qué no se puede excavar ni construir en el hueco `c` de la planta `f`, bajo tierra (o null). */
function underIssue(b: Building, c: number, f: number): string | null {
  const { desde, hasta } = bajoSuelo(b);
  if (c < desde || c >= hasta) return t('obras.fuera_solar');
  return bajoJardin(c, f) ? t('obras.bajo_jardin') : null;
}

/** Los huecos de una planta, del primero al último (bajo tierra se sale de los solares). */
export function colsAt(b: Building, floor: number): number[] {
  const { desde, hasta } = floor < 0 ? bajoSuelo(b) : { desde: 0, hasta: spanOf(b) };
  return Array.from({ length: hasta - desde }, (_, i) => desde + i);
}

/** Por qué no se construye en el hueco `c` de la planta `f` por el solar que es (o null). */
function lotIssue(b: Building, type: RoomType, c: number, f: number): string | null {
  if (f < 0) return type === 'roble' ? t('obras.fuera_solar') : underIssue(b, c, f);
  if (inPaso(b, c)) return t(inGarden(b, c) ? 'obras.jardin' : 'obras.fuera_solar');
  if (!onLot(b, c)) return t('obras.fuera_solar');
  // El solar de El Roble es solo suyo, y El Roble no sale de él.
  if (inRoble(b, c) !== (type === 'roble')) return t('obras.solar_roble');
  if (inWing(b, c) && NOT_IN_WING.includes(type))
    return t('obras.no_anexo', { sala: ROOMS[type].name });
  return null;
}

/** En el hueco `c` se puede construir: es de un solar (el de El Roble, solo para El Roble). */
export const onLot = (b: Building, c: number) => !!loteDe(b, c);

/**
 * Cabe una columna de escalera a la izquierda del hueco `at`: dentro o al borde del edificio o
 * del anexo (El Roble no lleva escaleras: se sube por dentro del árbol).
 */
const stairFits = (b: Building, at: number) =>
  lotes(b).some((l) => l.tipo !== 'roble' && at >= Math.max(1, l.desde) && at <= l.desde + l.w);

/** Columnas de escalera (la que va a la izquierda del hueco `x`), de izquierda a derecha. */
export const shafts = (b: Building): number[] =>
  [...new Set(b.stairs.map((s) => s.at))].sort((x, y) => x - y);

export const isShaft = (b: Building, x: number) => b.stairs.some((s) => s.at === x);

const hasStair = (b: Building, x: number, f: number) =>
  b.stairs.some((s) => s.at === x && s.floor === f);

/** Hay rellano en la columna `x` y la planta `f`: algún tramo llega a ella. */
export const landing = (b: Building, x: number, f: number) =>
  hasStair(b, x, f) || hasStair(b, x, f - 1);

/** Se va por la escalera de la columna `x` de la planta `a` a la `c` (todos los tramos están). */
export function stairLinks(b: Building, x: number, a: number, c: number): boolean {
  if (a === c) return landing(b, x, a);
  for (let f = Math.min(a, c); f < Math.max(a, c); f++) if (!hasStair(b, x, f)) return false;
  return true;
}

/** Lo que cuesta el próximo tramo de escalera: cada uno, un poco más. */
export const stairCost = (b: Building) => STAIR_COST + STAIR_STEP * b.stairs.length;

/** Las obras de verdad (construir, ampliar, mover…) se abren al pagar la deuda. */
export const worksOpen = (s: GameState) => s.mode === 'libre';

export function cellsOf(r: Room): [number, number][] {
  const out: [number, number][] = [];
  for (let f = r.floor; f < r.floor + r.h; f++)
    for (let c = r.col; c < r.col + r.w; c++) out.push([c, f]);
  return out;
}

export const roomAt = (b: Building, c: number, f: number) =>
  b.rooms.find((r) => c >= r.col && c < r.col + r.w && f >= r.floor && f < r.floor + r.h);

export const isDug = (b: Building, c: number, f: number) => f >= 0 || b.dug.includes(key(c, f));

/** Lo que cuenta hoy de una sala: construyéndose o moviéndose no funciona; ampliándose, cuenta lo de antes. */
export function active(r: Room): { level: number; cells: number } {
  if (r.works && r.works.kind !== 'extend') return { level: 0, cells: 0 };
  const size = r.works?.from ?? r;
  return { level: r.level, cells: size.w * size.h };
}

/** Nivel de cada instalación de antes: el de su sala (la mejor, si hay varias) o el del patio. */
export function facOf(b: Building): Facilities {
  const f: Facilities = {
    dorm: 0,
    enf: 0,
    tab: 0,
    mapas: 0,
    arm: 0,
    cap: 0,
    forja: 0,
    establo: b.yard.establo,
    patio: b.yard.patio,
    empal: b.yard.empal,
    torre: 0,
    vet: 0,
  };
  for (const r of b.rooms) {
    const k = ROOMS[r.type].fac;
    if (k) f[k] = Math.max(f[k], active(r).level);
  }
  return f;
}

export const syncFac = (s: GameState) => {
  s.fac = facOf(s.building);
};

/**
 * Camas por hueco en un dormitorio (nivel + 1, hasta 4: dos literas; en el 5, que aún no se puede
 * construir, seis: las mismas dos, de tres pisos) o en los cuartos de veteranos (2 por nivel, hasta
 * 4). El 4 da otra cosa (ver `DORM_REST`).
 */
export function bedsPerCell(type: RoomType, level: number): number {
  if (type === 'dormitorio') return level >= 5 ? 6 : level > 0 ? Math.min(level + 1, 4) : 0;
  if (type === 'veteranos') return 2 * Math.min(level, 2);
  return 0;
}

/** Camas para héroes de una sala (las que está construyendo no cuentan hasta que acaba). */
export function roomBeds(r: Room): number {
  const a = active(r);
  return a.cells * bedsPerCell(r.type, a.level);
}

/** Camas para héroes de todo el edificio: el tope de héroes del gremio. */
export function beds(b: Building): number {
  return b.rooms.reduce((n, r) => n + roomBeds(r), 0);
}

/**
 * Mejorar: lo que pone la tabla para el nivel siguiente, con recargo si es más grande que la de
 * serie. En el salón solo cuenta el ancho: la planta de arriba (la galería) no encarece (E1).
 */
export function upgradeCostOf(r: Room): number | null {
  if (r.level >= roomMax(r.type)) return null;
  // La planta de arriba del salón y la del recibidor (aire y la pasarela) no encarecen.
  const size = r.type === 'salon' || r.type === 'recibidor' ? r.w : r.w * r.h;
  const extra = Math.max(0, size - (ROOMS[r.type].base ?? 1));
  return Math.round(ROOM_COST[r.type][r.level + 1]! * (1 + ROOM_SIZE_COST * extra));
}

/** Ampliar: cada hueco nuevo, una parte de lo que cuesta llevar un hueco hasta su nivel. */
export function extendCostOf(r: Room, cells: number): number {
  const sum = ROOM_COST[r.type].slice(1, r.level + 1).reduce((a, x) => a + x, 0);
  return Math.round(cells * EXTEND_RATE * sum);
}

/**
 * En el plano se puede dejar alguna sala sin paso mientras se sigue reformando (para mover salas
 * sin tener el camino ya hecho); al pagar, el edificio tiene que cuadrar del todo.
 */
let lax = false;

/** Salas que siempre tiene que haber: las que no se pueden tirar fuera del plano. */
/**
 * Las que no pueden faltar en el edificio. El Roble no se quita, pero no se pide: sin Beta no está
 * (y con Beta se pone solo, `ponRoble`).
 */
export const MUST = (Object.keys(ROOMS) as RoomType[]).filter(
  (t) => ROOMS[t].keep && t !== 'roble',
);

/**
 * El borrador del modo obras: las salas que ya estaban antes de empezarlo (las demás son nuevas
 * del borrador: se quitan devolviendo todo y se mueven gratis), las que ya se han movido en él
 * (la mudanza se paga una vez) y los tramos de escalera que ya estaban.
 */
interface Borrador {
  base: Set<string>;
  moved: Set<string>;
  flights: Set<string>;
  /** Dónde estaba cada sala al empezar (volver a ponerla ahí no es mudanza). */
  home: Map<string, string>;
  /** Forma de cada sala al empezar (encoger lo ampliado en el borrador lo devuelve todo). */
  shape: Map<string, Pick<Room, 'col' | 'floor' | 'w' | 'h'>>;
}
let draft: Borrador | null = null;
const isFresh = (id: string) => !!draft && !draft.base.has(id);

/**
 * Prueba `fn` dentro del borrador de ahora sin que cuente: las mudanzas que cobre no quedan
 * apuntadas (para calcular cada casilla con su precio de verdad).
 */
export function trying<T>(fn: () => T): T {
  const was = draft;
  draft = copiaBorrador();
  try {
    return fn();
  } finally {
    draft = was;
  }
}

/** El borrador de ahora, para seguir luego desde aquí (ver `drafting`). */
export const copiaBorrador = (b = draft): Borrador | null => b && { ...b, moved: new Set(b.moved) };

/**
 * Hace `fn` como borrador de obras sobre la taberna `base`, dejando la casa a medias. Con `desde`,
 * sigue desde ese punto del borrador en vez de empezarlo.
 */
export function drafting<T>(base: Building, fn: () => T, desde?: Borrador | null): T {
  const was = draft;
  draft = copiaBorrador(desde ?? null) ?? {
    base: new Set(base.rooms.map((r) => r.id)),
    moved: new Set(),
    flights: new Set(base.stairs.map((x) => key(x.at, x.floor))),
    home: new Map(base.rooms.map((r) => [r.id, key(r.col, r.floor)])),
    shape: new Map(base.rooms.map((r) => [r.id, { col: r.col, floor: r.floor, w: r.w, h: r.h }])),
  };
  try {
    return laxly(fn);
  } finally {
    draft = was;
  }
}

/** Hace `fn` dejando pasar salas sin paso desde el recibidor (se arregla con más obras). */
export function laxly<T>(fn: () => T): T {
  const was = lax;
  lax = true;
  try {
    return fn();
  } finally {
    lax = was;
  }
}

/** Lo que falla en un edificio (o null si todo cuadra): tamaños, solapes, apoyos y paso. */
export function problem(b: Building): string | null {
  const flights = new Set<string>();
  for (const s of b.stairs) {
    const k = key(s.at, s.floor);
    if (!stairFits(b, s.at) || s.floor < -MAX_DOWN || s.floor >= MAX_UP || flights.has(k))
      return t('obras.escalera_no_cabe');
    flights.add(k);
  }
  const cols = shafts(b);
  const at = new Map<string, Room>();
  const count = new Map<RoomType, number>();
  for (const r of b.rooms) {
    const d = ROOMS[r.type];
    if (r.w < 1 || r.w > d.maxW || r.h < 1 || r.h > d.maxH)
      return t('obras.no_crece', { sala: d.name });
    const roof = r.type === 'torre' ? MAX_UP + 1 : MAX_UP;
    if (r.floor < -MAX_DOWN || r.floor + r.h - 1 > roof) return t('obras.fuera_solar');
    for (const [c, f] of cellsOf(r)) {
      const lot = lotIssue(b, r.type, c, f);
      if (lot) return lot;
    }
    if (
      r.type === 'roble' &&
      (r.col !== ROBLE_COL || r.floor !== 0 || r.w !== ROBLE_W || r.h !== ROBLE_H)
    )
      return t('obras.solar_roble');
    if (d.place === 'baja' && r.floor !== 0) return t('obras.planta_baja', { sala: d.name });
    if (r.type === 'recibidor' && r.col !== 0) return t('obras.recibidor');
    if (cols.some((x) => x > r.col && x < r.col + r.w)) return t('obras.cruza_escalera');
    for (const [c, f] of cellsOf(r)) {
      if (at.has(key(c, f))) return t('obras.ocupado');
      if (f < 0 && !b.dug.includes(key(c, f))) return t('obras.excavar_antes');
      at.set(key(c, f), r);
    }
    count.set(r.type, (count.get(r.type) ?? 0) + 1);
  }
  // Cada tramo sale de algo: hacia arriba, de una planta con sala al lado; hacia abajo, de una
  // sala o un hueco excavado de la planta de encima; o de otro tramo.
  const beside = (x: number, f: number) =>
    [at.get(key(x - 1, f)), at.get(key(x, f))].some((r) => r && r.type !== 'torre') ||
    (f < 0 && (isDug(b, x - 1, f) || isDug(b, x, f)));
  for (const { at: x, floor: f } of b.stairs) {
    const from =
      f > 0
        ? hasStair(b, x, f - 1) || beside(x, f)
        : f < 0
          ? hasStair(b, x, f + 1) || beside(x, f + 1)
          : hasStair(b, x, -1) || hasStair(b, x, 1) || beside(x, 0) || beside(x, 1);
    if (!from) return t('obras.escalera_aire');
  }
  if (lax) return null;
  // En el borrador se puede dejar algo en el cajón o en el aire un momento; para pagar, no.
  if (b.stash?.length) return t('obras.cajon_lleno');
  const loose = unsupported(b)[0];
  if (loose) return propIssue(loose, at) ?? t('obras.voladizo');
  // Las salas que no pueden faltar (se pueden quitar en el plano para ponerlas en otro sitio).
  const gone = MUST.find((t) => !count.get(t));
  if (gone) return t('obras.falta', { sala: ROOMS[gone].name });
  const lost = cutOff(b, at);
  return lost ? t('obras.sin_paso', { sala: ROOMS[lost.type].name }) : null;
}

/** Las salas por hueco, para mirar apoyos. */
function cellMap(b: Building): Map<string, Room> {
  const at = new Map<string, Room>();
  for (const r of b.rooms) for (const [c, f] of cellsOf(r)) at.set(key(c, f), r);
  return at;
}

/**
 * Lo que falla en el apoyo de `r` (o null): la torre va encima de una sala; encima de la torre
 * no va nada; y una planta solo sobresale un hueco de la de abajo.
 */
function propIssue(r: Room, at: Map<string, Room>): string | null {
  const under = (c: number, f: number) => at.get(key(c, f - 1));
  if (r.type === 'torre') {
    const below = under(r.col, r.floor);
    return r.floor < 1 || !below || below.type === 'torre' ? t('obras.torre_encima') : null;
  }
  for (let c = r.col; c < r.col + r.w; c++) {
    if (under(c, r.floor)?.type === 'torre') return t('obras.sobre_torre');
    const holds = (x: number) => {
      const u = under(x, r.floor);
      return !!u && u.type !== 'torre';
    };
    if (r.floor > 0 && ![c - 1, c, c + 1].some(holds))
      return t('obras.sin_apoyo', { sala: ROOMS[r.type].name });
  }
  return null;
}

/**
 * Salas que se han quedado en el aire (al sacar, mover o encoger la de debajo). En el borrador
 * se marcan en rojo y no dejan pagar; la que se acaba de poner, en cambio, tiene que tener apoyo.
 */
export function unsupported(b: Building): Room[] {
  const at = cellMap(b);
  return b.rooms.filter((r) => propIssue(r, at));
}

/**
 * La primera sala a la que no se llega desde el recibidor. Se anda por la planta de abajo de cada
 * sala (en las de dos alturas, la de arriba es aire). Se pasa de una sala a la de al lado
 * (con columna de escalera en medio también: sin tramo, es un pasillo), a la torre desde la sala
 * de debajo y, por los tramos de cada escalera, a las salas que dan a sus rellanos.
 */
function cutOff(b: Building, at: Map<string, Room>): Room | null {
  const start = b.rooms.find((r) => r.type === 'recibidor');
  if (!start) return b.rooms[0] ?? null;
  const seen = new Set<Room>([start]);
  const landed = new Set<string>();
  const queue: Room[] = [start];
  // Se anda por el suelo de cada sala: en las altas, solo por la planta de abajo.
  const visit = (r: Room | undefined, f: number) => {
    if (r && r.type !== 'torre' && r.floor === f && !seen.has(r)) {
      seen.add(r);
      queue.push(r);
    }
  };
  // Sube y baja por la escalera desde un rellano, entrando en las salas de cada planta.
  const climb = (x: number, f0: number) => {
    const todo = landing(b, x, f0) ? [f0] : [];
    while (todo.length) {
      const f = todo.pop()!;
      if (landed.has(key(x, f))) continue;
      landed.add(key(x, f));
      if (opens(x, f)) cross(x);
      visit(at.get(key(x - 1, f)), f);
      visit(at.get(key(x, f)), f);
      if (hasStair(b, x, f)) todo.push(f + 1);
      if (hasStair(b, x, f - 1)) todo.push(f - 1);
    }
  };
  // Los pasos de entre solares (el jardín, el patio, el terreno): se cruzan por la planta baja. Se
  // entra por la sala que da a ellos o por el rellano de una escalera al borde (sin rellano, la
  // escalera tapa el paso), y se sale por el otro lado.
  const crossed = new Set<Paso>();
  const ps = pasos(b);
  const cross = (x: number) => {
    for (const p of ps) {
      if ((x !== p.desde && x !== p.hasta) || crossed.has(p)) continue;
      crossed.add(p);
      for (const [e, c] of [
        [p.desde, p.desde - 1],
        [p.hasta, p.hasta],
      ] as const) {
        if (!isShaft(b, e)) visit(at.get(key(c, 0)), 0);
        climb(e, 0);
      }
    }
  };
  const opens = (x: number, f: number) =>
    f === 0 && (inPaso(b, x - 1) || inPaso(b, x)) && (!isShaft(b, x) || landing(b, x, 0));
  const side = (x: number, c: number, f: number) => {
    visit(at.get(key(c, f)), f);
    climb(x, f);
    if (opens(x, f)) cross(x);
  };
  while (queue.length) {
    const r = queue.shift()!;
    side(r.col, r.col - 1, r.floor);
    side(r.col + r.w, r.col + r.w, r.floor);
    for (let c = r.col; c < r.col + r.w; c++) {
      const up = at.get(key(c, r.floor + r.h));
      if (up?.type === 'torre') seen.add(up);
    }
  }
  // El Roble está siempre (con Beta) y no se mueve: si no se llega a él, no tumba las obras (la
  // gente no puede ir, nada más; se le llega por la planta baja del edificio o del anexo).
  const lost = b.rooms.filter((r) => !seen.has(r) && r.type !== 'roble');
  return lost.find((r) => r.type !== 'torre') ?? lost[0] ?? null;
}

/** Hueco libre para una sala nueva de un hueco (planta baja hacia arriba y luego hacia abajo). */
export function freeSpot(b: Building, type: RoomType): { col: number; floor: number } | null {
  const floors = [0, 1, 2, 3, 4, 5, -1, -2, -3, -4, -5, -6];
  for (const floor of floors)
    for (const col of colsAt(b, floor)) {
      if (roomAt(b, col, floor) || lotIssue(b, type, col, floor)) continue;
      const test = { ...b, rooms: [...b.rooms, newRoom(b, type, col, floor)] };
      if (!problem(test)) return { col, floor };
    }
  return null;
}

/** Un id de sala sin usar: `r` y el número siguiente (`roble` y otros con nombre no cuentan). */
function freeRoomId(b: Building): string {
  const n = [...b.rooms, ...(b.stash ?? [])].reduce(
    (m, r) => Math.max(m, Number(/^r(\d+)$/.exec(r.id)?.[1] ?? 0)),
    0,
  );
  return `r${n + 1}`;
}

function newRoom(b: Building, type: RoomType, col: number, floor: number): Room {
  return { id: freeRoomId(b), type, col, floor, w: 1, h: 1, level: 1, spent: 0 };
}

/**
 * Partidas con salas de id repetido (con El Roble puesto, todas las nuevas salían `rNaN` y al
 * tocar una se elegía otra): la primera se queda con el suyo y las demás estrenan uno.
 */
export function fixRoomIds(b: Building): void {
  const seen = new Set<string>();
  for (const r of [...b.rooms, ...(b.stash ?? [])]) {
    if (seen.has(r.id)) r.id = freeRoomId(b);
    seen.add(r.id);
  }
}

/**
 * Partidas del 26 dic, cuando se podía excavar justo debajo del jardín: vuelve a ser tierra y las
 * salas que lo pisen se quitan (las que no pueden faltar van en la planta baja). Devuelve si ha tocado algo.
 */
export function clearBajoJardin(b: Building): boolean {
  const dug = b.dug.filter((k) => {
    const [c, f] = k.split(',').map(Number) as [number, number];
    return !bajoJardin(c, f);
  });
  if (dug.length === b.dug.length) return false;
  b.dug = dug;
  b.rooms = b.rooms.filter((r) => !cellsOf(r).some(([c, f]) => bajoJardin(c, f)));
  return true;
}

/**
 * Dos salas del mismo tipo y nivel que se tocan en la misma planta se juntan en una (si no se
 * pasan del ancho máximo y no hay una escalera entre ellas). Las que están en obras esperan.
 */
function joinable(b: Building, a: Room, c: Room): boolean {
  return (
    a !== c &&
    a.type === c.type &&
    a.type !== 'torre' &&
    a.level === c.level &&
    a.floor === c.floor &&
    a.h === c.h &&
    a.col + a.w === c.col &&
    !isShaft(b, c.col) &&
    a.w + c.w <= ROOMS[a.type].maxW &&
    !a.works &&
    !c.works
  );
}

export function mergeRooms(b: Building): void {
  for (;;) {
    let pair: [Room, Room] | null = null;
    for (const a of b.rooms) {
      const c = b.rooms.find((x) => joinable(b, a, x));
      if (c) {
        pair = [a, c];
        break;
      }
    }
    if (!pair) return;
    const [a, c] = pair;
    a.w += c.w;
    a.spent += c.spent;
    b.rooms = b.rooms.filter((x) => x !== c);
  }
}

// ---------- Planes de obra ----------

function finish(s: GameState, b: Building, cost: number, placed?: [number, number]): Plan {
  mergeRooms(b);
  if (b.stash && !b.stash.length) delete b.stash;
  // Lo que se acaba de poner no puede quedar en el aire (lo de alrededor, en el borrador, sí).
  const here = placed && roomAt(b, placed[0], placed[1]);
  const loose = here ? propIssue(here, cellMap(b)) : null;
  if (loose)
    return {
      error:
        loose === t('obras.sin_apoyo', { sala: ROOMS[here!.type].name })
          ? t('obras.voladizo')
          : loose,
    };
  const e = problem(b) ?? rankIssue(s, b);
  if (e) return { error: e };
  // En el borrador el oro se mira al pagarlo todo junto (`planIssue`).
  if (!lax && cost > s.gold) return { error: t('partida.error.faltan', { n: cost - s.gold }) };
  return { b, cost };
}

/** «La planta 5 se abre con el rango de plata.» */
const lockedFloor = (f: number) =>
  t('obras.planta_rango', { n: f, rango: RANKS[floorRank(f)]?.name ?? RANKS.at(-1)!.name });

/**
 * Lo que el rango del gremio aún no deja hacer en `b`: plantas que no se han abierto. Solo mira
 * lo nuevo o lo que se ha movido o crecido, para no bloquear obras por lo que ya estaba.
 */
function rankIssue(s: GameState, b: Building): string | null {
  const top = floorsFor(rankIndex(s.rep));
  const before = s.building;
  for (const r of b.rooms) {
    const same = before.rooms.some(
      (o) => o.id === r.id && o.col === r.col && o.floor === r.floor && o.w === r.w && o.h === r.h,
    );
    if (same) continue;
    // La torre asoma una planta por encima del tejado.
    const high = r.floor + r.h - 1 - (r.type === 'torre' ? 1 : 0);
    if (high > top) return lockedFloor(high);
  }
  for (const st of b.stairs) {
    if (before.stairs.some((o) => o.at === st.at && o.floor === st.floor)) continue;
    if (st.floor + 1 > top) return lockedFloor(st.floor + 1);
  }
  return null;
}

function find(s: GameState, id: string): { b: Building; r: Room } | { error: string } {
  const b = structuredClone(s.building);
  const r = b.rooms.find((x) => x.id === id);
  return r ? { b, r } : { error: t('pintor.sin_sala') };
}

/** Como `find`, pero también en el cajón (`stashed`: estaba ahí y ya se ha sacado de él). */
function findAny(
  s: GameState,
  id: string,
): { b: Building; r: Room; stashed: boolean } | { error: string } {
  const got = find(s, id);
  if (!('error' in got)) return { ...got, stashed: false };
  const b = structuredClone(s.building);
  const r = b.stash?.find((x) => x.id === id);
  if (!r) return got;
  b.stash = b.stash!.filter((x) => x !== r);
  return { b, r, stashed: true };
}

/** Las salas (menos `r`) que pisan los huecos del rectángulo de `r`. */
function overlapping(b: Building, r: Room): Room[] {
  return b.rooms.filter(
    (o) =>
      o !== r &&
      o.col < r.col + r.w &&
      r.col < o.col + o.w &&
      o.floor < r.floor + r.h &&
      r.floor < o.floor + o.h,
  );
}

/** Lo que estorba va al cajón (no si es el recibidor). Devuelve el error, si lo hay. */
function pushAside(b: Building, list: Room[]): string | null {
  const stuck = list.find((o) => ROOMS[o.type].fixed);
  if (stuck) return t('obras.ocupado');
  b.rooms = b.rooms.filter((x) => !list.includes(x));
  b.stash = [...(b.stash ?? []), ...list];
  return null;
}

/** Lo que cuesta la mudanza de `r` a donde está ahora (una vez por borrador; volver a casa, gratis). */
function moveCost(r: Room): number {
  const home = draft?.home.get(r.id) === key(r.col, r.floor);
  if (isFresh(r.id) || draft?.moved.has(r.id) || home) return 0;
  draft?.moved.add(r.id);
  return MOVE_COST * r.w * r.h;
}

/** Arreglar (si está rota) o subir de nivel una sala. Se puede desde el primer día. */
export function planUpgrade(s: GameState, id: string): Plan {
  const got = find(s, id);
  if ('error' in got) return got;
  const { b, r } = got;
  // El Roble, además: solo con Beta y tras la deuda (las demás se arreglan desde el primer día).
  if (r.type === 'roble') {
    if (!isBeta()) return { error: t('roble.error.beta') };
    if (!worksOpen(s)) return { error: t('roble.error.deuda') };
  }
  const cost = upgradeCostOf(r);
  if (cost === null) return { error: t('obras.al_maximo') };
  const need = levelRank(r.type, r.level + 1);
  if (need > rankIndex(s.rep))
    return { error: t('obras.nivel_rango', { n: r.level + 1, rango: RANKS[need]!.name }) };
  r.level++;
  r.spent += cost;
  return finish(s, b, cost);
}

/**
 * Lo que impide poner una sala nueva de un hueco en (`col`, `floor`), mirado sin copiar el
 * edificio: lo mismo que diría `problem()` de esa sala (fuera del solar, el jardín, la planta
 * baja, sin excavar, ocupado, en el aire). La hoja de obras y las casillas prueban cada hueco
 * de cada sala; así casi todos se descartan sin copiar la casa entera (era lo que más pesaba).
 */
export function spotIssue(b: Building, type: RoomType, col: number, floor: number): string | null {
  const d = ROOMS[type];
  const roof = type === 'torre' ? MAX_UP + 1 : MAX_UP;
  if (floor < -MAX_DOWN || floor > roof) return t('obras.fuera_solar');
  const lot = lotIssue(b, type, col, floor);
  if (lot) return lot;
  if (d.place === 'baja' && floor !== 0) return t('obras.planta_baja', { sala: d.name });
  if (type === 'recibidor' && col !== 0) return t('obras.recibidor');
  if (roomAt(b, col, floor)) return t('obras.ocupado');
  if (floor < 0 && !b.dug.includes(key(col, floor))) return t('obras.excavar_antes');
  if (type === 'torre') {
    const below = roomAt(b, col, floor - 1);
    if (floor < 1 || !below || below.type === 'torre') return t('obras.torre_encima');
  } else if (floor > 0) {
    if (roomAt(b, col, floor - 1)?.type === 'torre') return t('obras.sobre_torre');
    const holds = (x: number) => {
      const u = roomAt(b, x, floor - 1);
      return !!u && u.type !== 'torre';
    };
    if (![col - 1, col, col + 1].some(holds)) return t('obras.voladizo');
  }
  return null;
}

/**
 * Construir una sala nueva de un hueco: queda lista al pagar. Al lado de otra igual y de nivel 1
 * cuenta como ampliarla: se junta con ella y cuesta lo que una ampliación.
 */
export function planBuild(s: GameState, type: RoomType, col: number, floor: number): Plan {
  if (!worksOpen(s)) return { error: LOCKED };
  const rank = levelRank(type, 1);
  if (rank > rankIndex(s.rep)) return { error: t('obras.rango', { rango: RANKS[rank]!.name }) };
  const quick = spotIssue(s.building, type, col, floor);
  if (quick) return { error: quick };
  const b = structuredClone(s.building);
  const fresh: Room = newRoom(b, type, col, floor);
  const next = b.rooms.find(
    (r) => !roomAt(b, col, floor) && (joinable(b, r, fresh) || joinable(b, fresh, r)) && r.h === 1,
  );
  // Las únicas: una (contando la del cajón); junto a la que hay, construir es ampliarla.
  if (!next && ROOMS[type].unique && [...b.rooms, ...(b.stash ?? [])].some((r) => r.type === type))
    return { error: t('obras.ya_tienes', { sala: ROOMS[type].name }) };
  if (next) {
    if (next.col > col) next.col = col;
    next.w++;
    const cost = extendCostOf(next, 1);
    next.spent += cost;
    return finish(s, b, cost);
  }
  const cost = ROOM_COST[type][1]!;
  b.rooms.push({ ...fresh, spent: cost });
  return finish(s, b, cost, [col, floor]);
}

/** Ampliar un hueco a un lado (o una planta hacia arriba, el salón). */
export function planExtend(s: GameState, id: string, dir: ExtendDir): Plan {
  if (!worksOpen(s)) return { error: LOCKED };
  const got = find(s, id);
  if ('error' in got) return got;
  const { b, r } = got;
  if (r.level === 0) return { error: t('obras.arreglar_antes') };
  const before = r.w * r.h;
  if (dir === 'up') r.h++;
  else {
    r.w++;
    if (dir === 'left') r.col--;
  }
  // Lo que ocupa el hueco nuevo va al cajón (se vuelve a colocar en el mismo borrador).
  const blocked = pushAside(b, overlapping(b, r));
  if (blocked) return { error: blocked };
  const cost = extendCostOf(r, r.w * r.h - before);
  r.spent += cost;
  return finish(s, b, cost, [r.col, r.floor]);
}

/**
 * Encoger una sala un hueco por un lado (o quitar la planta de arriba, el salón). Lo ampliado en
 * este borrador se devuelve entero; lo de antes, la mitad de su parte.
 */
export function planShrink(s: GameState, id: string, dir: ExtendDir): Plan {
  if (!worksOpen(s)) return { error: LOCKED };
  const got = find(s, id);
  if ('error' in got) return got;
  const { b, r } = got;
  const before = r.w * r.h;
  if (r.type === 'roble' || (dir === 'up' ? r.h < 2 : r.w < 2))
    return { error: t('obras.no_encoger', { sala: ROOMS[r.type].name }) };
  // Los huecos que se quitan: la fila de arriba o la columna de ese lado.
  const strip: [number, number][] = [];
  if (dir === 'up') for (let c = r.col; c < r.col + r.w; c++) strip.push([c, r.floor + r.h - 1]);
  else {
    const c = dir === 'left' ? r.col : r.col + r.w - 1;
    for (let f = r.floor; f < r.floor + r.h; f++) strip.push([c, f]);
  }
  const was = draft?.shape.get(id);
  const inside = (o: { col: number; floor: number; w: number; h: number }, c: number, f: number) =>
    c >= o.col && c < o.col + o.w && f >= o.floor && f < o.floor + o.h;
  const gone = strip.length;
  // Cuántos de esos huecos se ampliaron en este borrador: si la sala sigue donde estaba, los que
  // caen fuera de su forma de antes; si se ha movido, como mucho lo que ha crecido.
  const grown = isFresh(id)
    ? gone
    : !was
      ? 0
      : inside(r, was.col, was.floor) && inside(r, was.col + was.w - 1, was.floor + was.h - 1)
        ? strip.filter(([c, f]) => !inside(was, c, f)).length
        : Math.min(gone, Math.max(0, before - was.w * was.h));
  if (dir === 'up') r.h--;
  else {
    r.w--;
    if (dir === 'left') r.col++;
  }
  // Lo ampliado en el borrador devuelve lo que costó; lo de antes, la mitad de su parte.
  const fresh = extendCostOf(r, grown);
  const old = gone - grown;
  const share = old ? Math.round(((r.spent - fresh) * old) / (before - grown)) : 0;
  r.spent = Math.max(0, r.spent - fresh - share);
  return finish(s, b, -(fresh + Math.floor(share * DEMOLISH_REFUND)));
}

/** Guardar una sala en el cajón del borrador (gratis; menos el recibidor, que es la puerta). */
export function planStash(s: GameState, id: string): Plan {
  if (!worksOpen(s)) return { error: LOCKED };
  const got = find(s, id);
  if ('error' in got) return got;
  const { b, r } = got;
  if (ROOMS[r.type].fixed) return { error: t('obras.no_cajon', { sala: ROOMS[r.type].name }) };
  pushAside(b, [r]);
  return finish(s, b, 0);
}

/**
 * Mover una sala (o sacarla del cajón) a otro sitio. Si ahí hay otra del mismo tamaño, se cambian
 * de sitio; si hay otras, van al cajón. En el borrador se puede mover tantas veces como se quiera:
 * la mudanza se paga una vez, volver a su sitio de antes no cuesta y las salas nuevas, tampoco.
 */
export function planMove(s: GameState, id: string, col: number, floor: number): Plan {
  if (!worksOpen(s)) return { error: LOCKED };
  const got = findAny(s, id);
  if ('error' in got) return got;
  const { b, r, stashed } = got;
  if (ROOMS[r.type].fixed) return { error: t('obras.fija', { sala: ROOMS[r.type].name }) };
  if (!stashed && r.col === col && r.floor === floor) return { error: t('obras.ya_ahi') };
  const from = { col: r.col, floor: r.floor };
  r.col = col;
  r.floor = floor;
  if (stashed) b.rooms.push(r);
  const others = overlapping(b, r);
  const swap = others.length === 1 && !stashed ? others[0]! : null;
  let cost = 0;
  if (swap && swap.w === r.w && swap.h === r.h && !ROOMS[swap.type].fixed) {
    swap.col = from.col;
    swap.floor = from.floor;
    cost += moveCost(swap);
  } else {
    const blocked = pushAside(b, others);
    if (blocked) return { error: blocked };
  }
  cost += moveCost(r);
  return finish(s, b, cost, [col, floor]);
}

/** Destruir una sala: se recupera la mitad de lo gastado en ella. */
export function planDemolish(s: GameState, id: string): Plan {
  if (!worksOpen(s)) return { error: LOCKED };
  const got = findAny(s, id);
  if ('error' in got) return got;
  const { b, r } = got;
  // Las que no pueden faltar no se tiran: se guardan en el cajón para cambiarlas de sitio.
  if (ROOMS[r.type].keep) return { error: t('obras.no_quitar', { sala: ROOMS[r.type].name }) };
  b.rooms = b.rooms.filter((x) => x !== r);
  // Una sala puesta en este mismo borrador se quita devolviendo todo.
  return finish(s, b, -(isFresh(id) ? r.spent : Math.floor(r.spent * DEMOLISH_REFUND)));
}

/**
 * Excavar un hueco: junto a otro excavado o junto a un rellano de escalera. Junto al rellano de
 * más abajo de una escalera, la escalera baja un tramo con él (y se paga el tramo).
 */
export function planDig(s: GameState, col: number, floor: number): Plan {
  if (!worksOpen(s)) return { error: LOCKED };
  const b = structuredClone(s.building);
  if (floor >= 0 || floor < -MAX_DOWN) return { error: t('obras.no_excavar') };
  if (bajoJardin(col, floor)) return { error: t('obras.bajo_jardin') };
  if (underIssue(b, col, floor)) return { error: t('obras.no_excavar') };
  if (isDug(b, col, floor)) return { error: t('obras.excavado') };
  const sides = [col, col + 1];
  const byStair = sides.some((x) => landing(b, x, floor));
  const down = byStair ? undefined : sides.find((x) => landing(b, x, floor + 1));
  if (!byStair && down === undefined && !isDug(b, col - 1, floor) && !isDug(b, col + 1, floor))
    return { error: t('obras.excavar_junto') };
  let cost = DIG_COST[-floor]!;
  if (down !== undefined) {
    cost += stairCost(b);
    b.stairs.push({ at: down, floor });
    b.stairs.sort((x, y) => x.at - y.at || x.floor - y.floor);
  }
  b.dug.push(key(col, floor));
  return finish(s, b, cost);
}

/**
 * Comprar el solar de la derecha: un hueco más de ancho en todas las plantas. Con el edificio a
 * todo lo ancho, los solares que quedan son los del anexo (a su derecha).
 */
export function planPlot(s: GameState): Plan {
  if (!worksOpen(s)) return { error: LOCKED };
  const b = structuredClone(s.building);
  if (b.cols < MAX_COLS) {
    const cost = PLOT_COST[b.cols - START_COLS]!;
    b.cols++;
    return finish(s, b, cost);
  }
  if (!b.wing) return { error: t('obras.compra_patio') };
  if (b.wing >= WING_MAX) return { error: t('obras.sin_solares') };
  const cost = WING_PLOT_COST[b.wing - WING_START]!;
  b.wing++;
  return finish(s, b, cost);
}

/**
 * Comprar el patio trasero: un anexo de `WING_START` huecos a la derecha, con el jardín en medio.
 * Se construye en él como en el edificio (con sus escaleras, sus plantas y su sótano).
 */
export function planWing(s: GameState): Plan {
  if (!worksOpen(s)) return { error: LOCKED };
  const b = structuredClone(s.building);
  if (b.wing) return { error: t('obras.ya_patio') };
  if (b.cols < MAX_COLS) return { error: t('obras.solares_antes') };
  if (rankIndex(s.rep) < WING_RANK)
    return { error: t('obras.rango', { rango: RANKS[WING_RANK]!.name }) };
  b.wing = WING_START;
  return finish(s, b, WING_COST);
}

/**
 * Poner un tramo de escalera a la izquierda del hueco `at`, de la planta `floor` a la de encima.
 * Bajo tierra, la escalera abre su propio hueco (luego se excava junto a ella).
 */
export function planStair(s: GameState, at: number, floor: number): Plan {
  if (!worksOpen(s)) return { error: LOCKED };
  // (Antes de copiar nada: se pregunta por todos los tramos posibles.)
  if (hasStair(s.building, at, floor)) return { error: t('obras.hay_escalera') };
  const b = structuredClone(s.building);
  const cost = stairCost(b);
  b.stairs.push({ at, floor });
  b.stairs.sort((x, y) => x.at - y.at || x.floor - y.floor);
  return finish(s, b, cost);
}

/**
 * Quitar un tramo de escalera (si no deja otro en el aire). Uno
 * puesto en este mismo borrador devuelve lo que costó; uno que ya estaba, la mitad.
 */
export function planUnstair(s: GameState, at: number, floor: number): Plan {
  if (!worksOpen(s)) return { error: LOCKED };
  if (!hasStair(s.building, at, floor)) return { error: t('obras.sin_escalera') };
  const b = structuredClone(s.building);
  b.stairs = b.stairs.filter((x) => x.at !== at || x.floor !== floor);
  const paid = stairCost(b);
  const fresh = !!draft && !draft.flights.has(key(at, floor));
  return finish(s, b, -(fresh ? paid : Math.floor(paid * DEMOLISH_REFUND)));
}

const isYard = (k: keyof Facilities): k is YardKey => (YARD as readonly string[]).includes(k);
const typeOf = (k: keyof Facilities) =>
  (Object.keys(ROOMS) as RoomType[]).find((t) => ROOMS[t].fac === k)!;

/**
 * Mejorar una instalación como antes: la del patio sube de nivel; la sala se arregla o se
 * mejora; si no existe (los veteranos), se construye donde quepa cuando las obras están abiertas.
 */
export function planFacility(s: GameState, k: keyof Facilities): Plan {
  if (isYard(k)) {
    const level = s.building.yard[k];
    const cost = UPGRADE_COST[k][level + 1];
    if (cost === undefined) return { error: t('obras.al_maximo') };
    const b = structuredClone(s.building);
    b.yard[k]++;
    return finish(s, b, cost);
  }
  const type = typeOf(k);
  const room = s.building.rooms.find((r) => r.type === type);
  if (room) return planUpgrade(s, room.id);
  if (!worksOpen(s)) return { error: t('obras.tras_deuda', { sala: ROOMS[type].name }) };
  const spot = freeSpot(s.building, type);
  if (!spot) return { error: t('obras.sin_sitio') };
  return planBuild(s, type, spot.col, spot.floor);
}

/** Lo que cuesta el siguiente paso de una instalación (null si está al máximo). */
export function facilityCost(s: GameState, k: keyof Facilities): number | null {
  if (isYard(k)) return UPGRADE_COST[k][s.building.yard[k] + 1] ?? null;
  const type = typeOf(k);
  const room = s.building.rooms.find((r) => r.type === type);
  return room ? upgradeCostOf(room) : ROOM_COST[type][1]!;
}

/** Aplica un plan sobre una copia del estado (el reducer ya ha copiado `s`). */
export function applyPlan(s: GameState, plan: Planned) {
  s.building = plan.b;
  s.gold -= plan.cost;
  syncFac(s);
}

/** Avanza las obras una noche y avisa de las que acaban. */
export function stepWorks(s: GameState, events: DawnEvent[]) {
  let done = false;
  for (const r of s.building.rooms) {
    if (!r.works || --r.works.nights > 0) continue;
    events.push({
      t: msg(
        `obras.acaba.${r.works.kind === 'build' || r.works.kind === 'extend' ? r.works.kind : 'move'}`,
        {
          sala: msg(`salas.salas.${r.type}.nombre`),
        },
      ),
      k: 'good',
    });
    delete r.works;
    done = true;
  }
  if (done) {
    mergeRooms(s.building);
    syncFac(s);
  }
}

/** Modo prueba: todo al máximo, con los cuartos de veteranos donde quepan. */
export function maxOut(b: Building) {
  if (!b.rooms.some((r) => r.type === 'veteranos')) {
    const spot = freeSpot(b, 'veteranos');
    if (spot) b.rooms.push(newRoom(b, 'veteranos', spot.col, spot.floor));
  }
  for (const r of b.rooms) {
    r.level = roomMax(r.type);
    delete r.works;
  }
  for (const k of YARD) b.yard[k] = UPGRADE_COST[k].length - 1;
}
