/**
 * Geometría del gremio por salas: dónde cae cada sala, cada escalera y cada planta del corte
 * del edificio, en píxeles del mundo. Lógica pura (sin DOM): la escena y el pintor solo
 * dibujan lo que diga este fichero.
 */
import type { RoomType } from '../../data/rooms';
import { GARDEN_W, MAX_DOWN, MAX_UP, WING_COL } from '../../core/balance';
import type { Building, Room } from '../../core/model';
import { isShaft, landing, lotes, pasos, shafts, spanOf } from '../../core/rooms';
import type { Paso, PasoTipo } from '../../core/rooms';
import { GROUND } from '../geometry';

/** Paredes entre salas: la mitad del grosor cae dentro de cada hueco. */
export const PARTITION = 16;
/**
 * Ancho de un hueco (110 de sala por dentro más su tabique), de una escalera y alto de una
 * planta (90 de sala más el forjado, igual de grueso que los tabiques).
 */
export const CELL_W = 110 + PARTITION;
export const STAIR_W = 40;
export const ROOM_H = 90;
export const SLAB = 16;
export const PITCH = ROOM_H + SLAB;
/** Lo que el muro de fuera sobresale del hueco (con su media pared, igual de grueso). */
export const WALL = PARTITION / 2;
/** Fondo de las salas, del plano de corte a la pared del fondo. */
export const DEPTH = 60;
/** El patio, a la izquierda del edificio, y el terreno de la derecha (solares). */
export const PATIO_W = 200;
/**
 * Fondo del terreno que se ve a los lados y por detrás del edificio: ahí acaba el mundo 3D y
 * empiezan las capas lejanas del cielo (que tienen que moverse más despacio que este borde).
 */
export const YARD_D = 220;
/** (Cabe el hueco que se excava bajo el solar de al lado, con su roca.) */
const RIGHT = 170;
/** Lo que se ve de terreno pasado El Roble. */
const ROBLE_RIGHT = 150;
/** Cielo que se deja por encima del tejado o de la torre. */
const SKY = 120;
/** Lo más alto que puede subir un tejado y lo que asoma la torre por encima de su sala. */
export const ROOF_H = 50;
export const TOWER_H = 84;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

/** Una sala y el hueco que ocupa. */
export interface Placed {
  room: Room;
  rect: Rect;
}

export interface RoomsLayout {
  b: Building;
  /** Límites del mundo visible. */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /**
   * Cara de fuera de los muros del gremio: el edificio y el anexo, con sus solares (sin El Roble,
   * que va aparte).
   */
  left: number;
  right: number;
  /** Planta más alta con salas (sin la torre) y la más honda excavada. */
  top: number;
  deepest: number;
  /** Las salas del gremio, las que se pintan en el corte (sin El Roble). */
  rooms: Placed[];
  /** Todas, con El Roble: las que se tocan, se enfocan y se andan. */
  todas: Placed[];
  /** Columnas de escalera, de izquierda a derecha. */
  stairs: Shaft[];
  patio: Rect;
  /**
   * El jardín entre el edificio y el anexo (si se ha comprado el patio trasero), de la cara de
   * fuera de un muro a la del otro y a la altura de la planta baja. Por él se anda (planta 0).
   */
  garden: Rect | null;
  /**
   * El Roble, si está: de la cara de fuera de un muro a la del otro, a sus tres plantas. Es una sala
   * más de las obras, pero su casa se pinta aparte (`roble/`), no con el corte ni los tejados.
   */
  roble: Rect | null;
  /** Hasta dónde llega el mundo por la derecha (con El Roble, mucho más que el corte, `x1`). */
  far: number;
  /**
   * Todos los pasos entre solares (el jardín, el patio de El Roble, el terreno sin comprar), igual
   * que el jardín: de muro a muro y a la altura de la planta baja. Por ellos se anda (planta 0).
   */
  pasos: { tipo: PasoTipo; rect: Rect }[];
}

/** Una columna de escalera: dónde va, sus tramos, sus rellanos y sus pasillos. */
export interface Shaft {
  /** Va justo a la izquierda del hueco `at`; `x` es el borde izquierdo de su hueco. */
  at: number;
  x: number;
  /** Plantas desde las que sube un tramo. */
  flights: number[];
  /** Plantas con rellano (a las que llega algún tramo). */
  floors: number[];
  /** Plantas sin rellano con sala a los dos lados: ahí la columna es un pasillo. */
  halls: number[];
}

/** Arriba del interior de una planta y su suelo. */
export const floorTop = (f: number) => GROUND - f * PITCH - ROOM_H;
export const floorY = (f: number) => GROUND - f * PITCH;

const stairsBefore = (b: Building, c: number, inclusive: boolean) =>
  shafts(b).filter((s) => (inclusive ? s <= c : s < c)).length;

/** Borde izquierdo de un hueco (las escaleras de su izquierda lo empujan). */
export const colX = (b: Building, c: number) =>
  WALL + c * CELL_W + STAIR_W * stairsBefore(b, c, true);

/** Borde izquierdo de la escalera que va a la izquierda del hueco `s`. */
export const stairX = (b: Building, s: number) =>
  WALL + s * CELL_W + STAIR_W * stairsBefore(b, s, false);

export const innerWidth = (b: Building) => spanOf(b) * CELL_W + shafts(b).length * STAIR_W;

/** Lo de entre dos solares, de la cara de fuera de un muro a la del otro (planta baja). */
const pasoRect = (b: Building, p: Paso): Rect => {
  const x = colX(b, p.desde) + WALL;
  return { x, y: floorTop(0), w: stairX(b, p.hasta) - WALL - x, h: ROOM_H };
};

/** El jardín de entre los dos edificios (sin anexo, no hay). */
export function gardenRect(b: Building): Rect | null {
  const p = pasos(b).find((x) => x.tipo === 'jardin');
  return p ? pasoRect(b, p) : null;
}

/**
 * Los huecos del jardín, de izquierda a derecha, para las piezas de `GardenLook.slots` (el
 * jardín partido en `GARDEN_W` trozos iguales; sin anexo, ninguno).
 */
export function gardenSlots(b: Building): Rect[] {
  const g = gardenRect(b);
  if (!g) return [];
  const w = g.w / GARDEN_W;
  return Array.from({ length: GARDEN_W }, (_, i) => ({ ...g, x: g.x + i * w, w }));
}

export function roomRect(b: Building, r: Room): Rect {
  const y = floorTop(r.floor + r.h - 1);
  return { x: colX(b, r.col), y, w: r.w * CELL_W, h: floorY(r.floor) - y };
}

/** Interior de un hueco o de una sala: sin la media pared de cada lado. */
export const interior = (r: Rect): Rect => ({
  x: r.x + PARTITION / 2,
  y: r.y,
  w: r.w - PARTITION,
  h: r.h,
});

function shaftOf(b: Building, at: number): Shaft {
  // Pasillo solo entre suelos: la planta de arriba de una sala alta no tiene.
  const by = (c: number, f: number) =>
    b.rooms.some((r) => r.type !== 'torre' && c >= r.col && c < r.col + r.w && f === r.floor);
  const floors: number[] = [];
  const halls: number[] = [];
  for (let f = -MAX_DOWN; f <= MAX_UP; f++) {
    if (landing(b, at, f)) floors.push(f);
    else if (by(at - 1, f) && by(at, f)) halls.push(f);
  }
  const flights = b.stairs.filter((s) => s.at === at).map((s) => s.floor);
  return { at, x: stairX(b, at), flights, floors, halls };
}

/** La casa de El Roble, con sus muros de fuera (nulo si no está). */
export function robleRect(b: Building): Rect | null {
  const room = b.rooms.find((r) => r.type === 'roble');
  if (!room) return null;
  const r = roomRect(b, room);
  return { ...r, x: r.x - WALL, w: r.w + 2 * WALL };
}

export function roomsLayout(b: Building): RoomsLayout {
  const plain = b.rooms.filter((r) => r.type !== 'torre' && r.type !== 'roble');
  const top = Math.max(0, ...plain.map((r) => r.floor + r.h - 1));
  const deepest = Math.min(0, ...b.dug.map((k) => Number(k.split(',')[1])));
  const tower = b.rooms.find((r) => r.type === 'torre');
  const last = lotes(b)
    .filter((l) => l.tipo !== 'roble')
    .at(-1)!;
  const right = colX(b, last.desde + last.w) + WALL;
  const sky = tower ? floorTop(tower.floor) - TOWER_H : floorTop(top) - SLAB - ROOF_H;
  // Una planta de roca por debajo de lo excavado (para ver dónde se puede seguir cavando).
  const bottom = Math.max(deepest - 1, -MAX_DOWN);
  const tree = robleRect(b);
  const todas = b.rooms.map((room) => ({ room, rect: roomRect(b, room) }));
  return {
    b,
    x0: -PATIO_W - 40,
    x1: right + RIGHT,
    // (Con El Roble, sitio para su copa.)
    y0: Math.min(0, sky - SKY, tree ? tree.y - 230 : 0),
    // Debajo, sitio para que la barra de abajo no tape la última planta.
    y1: floorY(bottom) + SLAB + 90,
    left: 0,
    right,
    top,
    deepest,
    rooms: todas.filter(({ room }) => room.type !== 'roble'),
    todas,
    stairs: shafts(b).map((at) => shaftOf(b, at)),
    patio: { x: -PATIO_W, y: floorTop(0), w: PATIO_W, h: ROOM_H },
    garden: gardenRect(b),
    roble: tree,
    far: tree ? tree.x + tree.w + ROBLE_RIGHT : right + RIGHT,
    pasos: pasos(b).map((p) => ({ tipo: p.tipo, rect: pasoRect(b, p) })),
  };
}

export const centerOf = (r: Rect): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

export function roomAtPoint(L: RoomsLayout, x: number, y: number): Room | null {
  const hit = L.todas.find(
    ({ rect }) => x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h,
  );
  return hit?.room ?? null;
}

/** Los sitios de la taberna dibujada, en el edificio por salas (para los avisos y las notas). */
const LEGACY: Record<string, RoomType | 'patio'> = {
  dormitorios: 'dormitorio',
  enfermeria: 'enfermeria',
  sala: 'salon',
  barra: 'salon',
  tablon: 'salon',
  puerta: 'recibidor',
  rellano: 'recibidor',
  bodega: 'bodega',
  cofres: 'tesoro',
  despacho: 'mapas',
  armeria: 'armeria',
  capilla: 'capilla',
  forja: 'forja',
  veteranos: 'veteranos',
  torre: 'torre',
  exterior: 'patio',
  patio: 'patio',
  camino: 'patio',
  establo: 'patio',
  'patio-entreno': 'patio',
  empalizada: 'patio',
};

/** Punto al que mirar para un sitio: una sala por su id o tipo, o un nombre de antes. */
export function focusPoint(L: RoomsLayout, name: string): Point | null {
  const byId = L.todas.find((x) => x.room.id === name);
  if (byId) return centerOf(byId.rect);
  const kind = LEGACY[name] ?? name;
  if (kind === 'patio') return centerOf(L.patio);
  if (name === 'jardin') return L.garden ? centerOf(L.garden) : null;
  // El anexo: la mitad de su planta baja (sin anexo, no hay).
  if (name === 'anexo' && L.b.wing) {
    const x = colX(L.b, WING_COL);
    const end = stairX(L.b, WING_COL + L.b.wing);
    return centerOf({ x, y: floorTop(0), w: end - x, h: ROOM_H });
  }
  const hit = L.todas.find((x) => x.room.type === kind);
  return hit ? centerOf(hit.rect) : null;
}

/** Tramo de tejado: de dos aguas, de x0 a x1, apoyado en `base` y con caballete a `h` de altura. */
export interface RoofRun {
  x0: number;
  x1: number;
  base: number;
  h: number;
}

/** Tejados sobre cada tramo de huecos (y escaleras) que acaban a la misma altura. */
export function roofRuns(L: RoomsLayout): RoofRun[] {
  const runs: RoofRun[] = [];
  const segs: { x: number; w: number; top: number }[] = [];
  const topOf = (x: number, w: number) =>
    Math.max(
      -99,
      ...L.rooms
        .filter((o) => o.room.type !== 'torre' && o.rect.x < x + w && o.rect.x + o.rect.w > x)
        .map((o) => o.room.floor + o.room.h - 1),
    );
  for (let c = 0; c < spanOf(L.b); c++)
    segs.push({ x: colX(L.b, c), w: CELL_W, top: topOf(colX(L.b, c), CELL_W) });
  for (const s of L.stairs)
    segs.push({ x: s.x, w: STAIR_W, top: Math.max(-99, ...s.floors, ...s.halls) });
  segs.sort((a, c) => a.x - c.x);
  let i = 0;
  while (i < segs.length) {
    let j = i;
    while (
      j + 1 < segs.length &&
      segs[j + 1]!.top === segs[i]!.top &&
      segs[j + 1]!.x === segs[j]!.x + segs[j]!.w
    )
      j++;
    const top = segs[i]!.top;
    if (top >= 0) {
      const x0 = segs[i]!.x - WALL - 6;
      const x1 = segs[j]!.x + segs[j]!.w + WALL + 6;
      runs.push({
        x0,
        x1,
        base: floorTop(top) - SLAB,
        h: Math.min(ROOF_H, Math.round((x1 - x0) / 3)),
      });
    }
    i = j + 1;
  }
  return runs;
}

/** Altura del tejado en una x (lo que sube la torre para apoyarse en el caballete). */
export function roofLift(runs: RoofRun[], x: number, base: number): number {
  const run = runs.find((u) => x > u.x0 && x < u.x1 && u.base === base);
  if (!run) return 0;
  const half = (run.x1 - run.x0) / 2;
  return Math.round(run.h * (1 - Math.abs(x - (run.x0 + half)) / half));
}

/** Qué hay al otro lado de cada pared de una sala, planta a planta. */
export type Side = 'sala' | 'escalera' | 'muro' | 'aire' | 'tierra';

/**
 * Si la sala lleva pasarela arriba: el recibidor de dos alturas, en uso (su dibujo, en
 * `pasarela.ts`). Arriba tiene paso a la escalera, que da a la pasarela.
 */
export function walksUp(r: Room): boolean {
  return (
    r.type === 'recibidor' && r.h > 1 && r.level > 0 && !(r.works && r.works.kind !== 'extend')
  );
}

export function sidesOf(b: Building, r: Room): { left: Side[]; right: Side[] } {
  const look = (c: number, f: number, stair: number): Side => {
    const o = b.rooms.find(
      (x) =>
        x.type !== 'torre' && c >= x.col && c < x.col + x.w && f >= x.floor && f < x.floor + x.h,
    );
    // Solo hay paso de suelo a suelo: en las salas altas, la planta de arriba es pared (salvo
    // la escalera que da a la pasarela del recibidor).
    const walk = f === r.floor || (f === r.floor + 1 && walksUp(r) && landing(b, stair, f));
    if (landing(b, stair, f)) return walk ? 'escalera' : 'muro';
    if (!o) return f < 0 ? 'tierra' : 'aire';
    if (!walk || o.floor !== f) return 'muro';
    // Con la columna de escalera en medio y sin tramo, se pasa por un pasillo.
    return isShaft(b, stair) ? 'escalera' : 'sala';
  };
  const left: Side[] = [];
  const right: Side[] = [];
  for (let f = r.floor; f < r.floor + r.h; f++) {
    left.push(look(r.col - 1, f, r.col));
    right.push(look(r.col + r.w, f, r.col + r.w));
  }
  return { left, right };
}
