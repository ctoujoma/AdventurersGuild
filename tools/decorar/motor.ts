/**
 * Motor de la página «Decorar la taberna» (prototipo, fuera del juego): pinta las salas con el arte
 * del juego en una vista fija de cada una, con su nivel, su color y los objetos que se le pongan.
 * Se empaqueta con `node tools/decorar/build.mjs <carpeta>`.
 */
import { P } from '../../src/art/palette';
import { PixelBuffer } from '../../src/art/pixel';
import { heroSprites } from '../../src/art/heroes/hero';
import { roomMax } from '../../src/core/balance';
import { generateHero } from '../../src/core/generate';
import { bedsPerCell } from '../../src/core/rooms';
import { Rng } from '../../src/core/rng';
import type { Room } from '../../src/core/model';
import { isTheme, TINTS, TINT_FROM, TINT_IDS, type TintId } from '../../src/data/custom';
import { ROOMS, type RoomType } from '../../src/data/rooms';
import { Icon } from '../../src/ui/icons';
import { lookOf } from '../../src/ui/view';
import * as Prop from '../../src/world/props';
import { beds, furnish } from '../../src/world/rooms/furniture';
import {
  CELL_W,
  DEPTH,
  PARTITION,
  ROOM_H,
  interior,
  roomsLayout,
  sidesOf,
} from '../../src/world/rooms/layout';
import { NO_LOOK } from '../../src/world/rooms/salon';
import { ART, artMax } from '../../src/world/rooms/salas/index';
import {
  BLIND,
  SILL,
  cellsOf,
  takeWallActs,
  takeWallCloths,
  type ActId,
  type Glow,
  type Thing,
} from '../../src/world/rooms/salas/kit';
import { FLIGHT_Z, flightArt } from '../../src/world/rooms/stairs';
import {
  DOOR_H,
  DOOR_U0,
  DOOR_U1,
  SIDE_WIN,
  backWall,
  ceilingTex,
  facade,
  floorTex,
  sideTex,
  stairBack,
  stairCells,
  themeOf,
} from '../../src/world/rooms/textures';
import { BACK, EYE, scaleAt } from '../../src/world/rooms/view3d';
import { conCarpinteria } from './carpinteria';
import { OBJETOS, dibujoDe, type Objeto, type ObjetoId } from './objetos';

/** Dónde se nota el color: en toda la pared, en la pared con su tono oscuro o solo en las telas. */
type Modo = 'pared' | 'suave' | 'telas';
/** Las paredes de los lados. */
type Muro = 'izq' | 'der';
/** Desde dónde se mira la sala: de frente o de lado, para ver bien una de las paredes de los lados. */
type Mira = 'frente' | Muro;
/**
 * Un objeto puesto: `x` desde la izquierda de la sala y, en la pared, `y` desde el suelo. En una pared
 * de los lados (`muro`), `x` va desde delante hacia el fondo. Lo que la sala trae de serie va igual,
 * con `suyo` (su sitio en la lista de la sala a ese nivel) en vez de `item`.
 */
interface Puesto {
  id: number | string;
  item?: ObjetoId;
  suyo?: string;
  x: number;
  y: number;
  muro?: Muro;
  flip?: boolean;
}

const PLANTAS: Record<number, [RoomType, RoomType, RoomType]> = {
  3: ['mapas', 'dormitorio', 'veteranos'],
  2: ['enfermeria', 'biblioteca', 'sastreria'],
  1: ['capilla', 'servicio', 'armas'],
  0: ['recibidor', 'salon', 'cocina'],
  [-1]: ['almacen', 'bodega', 'tiro'],
  [-2]: ['pintor', 'forja', 'armeria'],
  [-3]: ['despensa', 'alquimia', 'tesoro'],
};
const rooms: Room[] = [];
const dug: string[] = [];
const stairs: { at: number; floor: number }[] = [];
for (const [f, tipos] of Object.entries(PLANTAS)) {
  const floor = Number(f);
  tipos.forEach((type, i) => {
    const [col, w] = (
      [
        [0, 1],
        [1, 2],
        [3, 2],
      ] as const
    )[i]!;
    rooms.push({ id: type, type, col, floor, w, h: 1, level: 3, spent: 0 });
    if (floor < 0) for (let c = col; c < col + w; c++) dug.push(`${c},${floor}`);
  });
  if (floor < 3) for (const at of [1, 3]) stairs.push({ at, floor });
}
const CASA = { cols: 5, stairs, dug, rooms, yard: {} } as never;
const L = roomsLayout(CASA);
const F = facade(L);
/** Lo que se ve del mundo: el edificio con un poco de cielo, de patio y de tierra. */
const X0 = L.left - 90;
const Y0 = F.y - 26;
const W = L.right + 90 - X0;
const H = Math.max(...L.rooms.map((r) => r.rect.y + r.rect.h)) + 46 - Y0;

// ---------- Una sala ----------

const LOOK = {
  ...NO_LOOK,
  vault: 0.6,
  crest: { field: P.ocean, dark: P.navy, symbol: 'jarra' },
  gearRoom: 'armeria',
  gear: ['espada', 'escudo', 'hacha', 'coraza', 'varita', 'capa', 'botas', 'amuleto', 'ganzua'].map(
    (icon, i) => ({ icon, rarity: i % 4 }),
  ),
  mats: {
    fill: { hierro: 0.8, cuero: 0.5, tela: 0.7, hierbas: 0.6, madera: 0.9, cristal: 1 },
    store: true,
  },
} as never;

/** Lo que se mueve en una sala: su dibujo, dónde va, a qué profundidad y su luz. */
interface Pieza {
  img: PixelBuffer;
  sitio: Objeto['sitio'];
  z: number;
  luz?: Glow;
  /** Con color lleva algo más detrás: lo que se corre su centro. */
  mas?: { x: number; y: number };
}
type R = [x0: number, y0: number, x1: number, y1: number];
interface Base {
  iw: number;
  /** El ojo, de lado. */
  ex: number;
  px: Uint32Array;
  /** De cada píxel que es suelo, su punto en la textura (para las alfombras). */
  suelo: Int32Array;
  /** Y de cada uno que es pared de un lado, a qué profundidad y altura (desde el techo) cae. */
  lados: { i: number; muro: Muro; z: number; y: number }[];
  /** Lo fijo: lo que la gente usa. */
  cosas: Thing[];
  /** Lo que la sala trae y se puede mover o guardar, con su sitio de siempre. */
  suyos: Map<string, Pieza & { x: number; y: number }>;
  /** Lo que no se mueve, con lo que es (para enseñarlo), y lo que ocupa en la pared del fondo. */
  fijas: Map<string, Pieza & { x: number; y: number; que: string }>;
  ocupado: R[];
  sala: Room;
}
const bases = new Map<string, Base>();
const EY = 15;
// Prueba: el taller del pintor ampliado a dos huecos (donde está la forja), con carpintería.
ART.pintor = conCarpinteria(ART.pintor!);
const AMPLIADAS: Record<string, Room> = {
  pintor2: { ...rooms.find((r) => r.id === 'forja')!, id: 'pintor2', type: 'pintor' },
};
const sala = (tipo: string) => AMPLIADAS[tipo] ?? L.rooms.find((r) => r.room.id === tipo)!.room;
const ancho = (r: Room) => r.w * CELL_W - PARTITION;
/** De lado, el ojo se va al otro extremo: así esa pared se abre (como al mover la cámara en el juego). */
const ojo = (iw: number, mira: Mira) =>
  iw / 2 + (mira === 'frente' ? 0 : (mira === 'izq' ? 1 : -1) * Math.max(100, iw * 0.6));

/** La puerta o la ventana de una pared de los lados. */
function vano(room: Room, muro: Muro): { que: 'puerta' | 'ventana'; r: R } | null {
  const lado = sidesOf(CASA, room)[muro === 'izq' ? 'left' : 'right'][0];
  if (lado === 'sala' || lado === 'escalera')
    return { que: 'puerta', r: [2 * DOOR_U0 - 3, 0, 2 * DOOR_U1 + 3, DOOR_H + 2] };
  if (lado !== 'aire' || BLIND.has(room.type)) return null;
  const alto = ROOM_H - SIDE_WIN.top;
  return {
    que: 'ventana',
    r: [SIDE_WIN.u0 - 3, alto - SIDE_WIN.h - 5, SIDE_WIN.u1 + 3, alto + 3],
  };
}

/**
 * Lo que se queda quieto: lo que la gente usa (camas, hogares, mesas de
 * trabajo, máquinas de entrenar, estantes del almacén…).
 */
function fijo(t: Thing, room: Room, iw: number): boolean {
  const { w, h } = t.img;
  // Las lámparas del techo sí se mueven.
  if (t.hang && t.light && !t.y) return false;
  if (t.hang || t.poi || t.act || t.box || t.y > 0 || w <= 2 || h < 5) return true;
  if (beds(room, iw).some((c) => Math.abs(c.x - t.x) < 1 && c.z === t.z)) return true;
  switch (room.type) {
    case 'almacen':
      return true;
    case 'salon':
      return w === 11 || w >= 24;
    case 'recibidor':
      return w === 11;
    case 'armas':
      return w >= 24 || w === 13;
    case 'tiro':
      return w >= 24 || w === 18;
    case 'tesoro':
      return w >= 30;
    default:
      return false;
  }
}

const QUE: Partial<Record<ActId | NonNullable<Thing['poi']>, string>> = {
  tablon: 'Tablón de encargos',
  mapa: 'Mapa de la comarca',
  equipo: 'Equipo del gremio',
  candidatos: 'Lista de candidatos',
  olla: 'Hogar de cocinar',
  mesa: 'Mesa de trabajo',
  fregar: 'Pila de fregar',
  horno: 'Horno',
  cuba: 'Cuba',
  barril: 'Barril de la barra',
  caldera: 'Caldera',
  fuelle: 'Fragua',
  yunque: 'Yunque',
  artesa: 'Artesa de templar',
  banco: 'Banco de trabajo',
  corte: 'Mesa de cortar',
  maniqui: 'Maniquí',
  tinte: 'Tina de tinte',
  caldero: 'Caldero',
  alambique: 'Alambique',
  atril: 'Atril del alquimista',
  caballete: 'Caballete',
  botes: 'Botes de pintura',
  warm: 'Chimenea',
  pray: 'Altar',
  read: 'Libros',
  probador: 'Espejo de probarse',
};
/** Cómo se llama algo fijo, para enseñarlo. */
function queEs(t: Thing, room: Room, iw: number): string {
  const q = QUE[t.act ?? t.poi ?? 'fuera'];
  if (q) return q;
  if (beds(room, iw).some((c) => Math.abs(c.x - t.x) < 1 && c.z === t.z)) return 'Cama';
  const { w } = t.img;
  if (room.type === 'almacen') return 'Estante del almacén';
  if (room.type === 'tesoro') return 'Montón de oro';
  if (room.type === 'armas' || room.type === 'tiro') return 'Puesto de entrenar';
  if (w === 11 && (room.type === 'salon' || room.type === 'recibidor')) return 'Taburete';
  if (room.type === 'salon') return 'Mesa o mostrador';
  return t.box ? 'Hogar de obra' : 'Mueble de la sala';
}

/**
 * Lo que cada sala pinta en su pared del fondo (estantes, cornamentas, hierbas, candelabros…), recortado
 * del dibujo del juego sin tocarlo: lo que la sala pega de una pieza y, aparte, lo que pinta a mano
 * (lo que cambia entre la pared vacía y la pintada, trozo a trozo). Se busca una vez por sala y nivel,
 * con el color de la casa, para que con otro color sean las mismas piezas.
 */
interface Recorte {
  /** En la pared del fondo, en sus píxeles. */
  caja: [x: number, y: number, w: number, h: number];
  /** Qué piezas pegadas y qué píxeles lleva. */
  pegas: number[];
  px: number[];
  /** Si no se mueve, qué es. */
  fijo?: string;
}
interface Pegado {
  img: PixelBuffer;
  x: number;
  y: number;
}
/** Pinta la pared del fondo anotando lo que se pega; `va` dice si además se queda pegado. */
function conPegas(room: Room, iw: number, va: (n: number) => boolean, quita: readonly number[]) {
  const pegado: Pegado[] = [];
  const bw = Math.round(iw * BACK);
  const bh = Math.round(ROOM_H * BACK);
  const pega = PixelBuffer.prototype.blit;
  let antes: PixelBuffer | undefined;
  let hecha: PixelBuffer | undefined;
  const apunta = (f: () => PixelBuffer | void) => {
    PixelBuffer.prototype.blit = function (src, x, y, flip) {
      if (this.w !== bw || this.h !== bh) return pega.call(this, src, x, y, flip);
      if (va(pegado.length)) pega.call(this, src, x, y, flip);
      pegado.push({ img: flip ? alReves(src) : src, x: x | 0, y: y | 0 });
    };
    try {
      return f();
    } finally {
      PixelBuffer.prototype.blit = pega;
    }
  };
  const art = ART[room.type];
  const pared = art?.wall
    ? backWall(room, iw, ROOM_H, LOOK, {
        ...art,
        wall(b, ...resto) {
          antes = b.clone();
          apunta(() => art.wall!(b, ...resto));
          hecha = b.clone();
          for (const i of quita) b.data[i] = antes.data[i]!;
        },
      })
    : // El salón no va aparte: solo lo que pega.
      (apunta(() => backWall(room, iw, ROOM_H, LOOK)) as PixelBuffer);
  return { pared, pegado, antes, hecha, bw, bh };
}
type Trozo = Pick<Recorte, 'caja' | 'px'>;
/** Lo que cambia de la pared vacía a la pintada, en trozos sueltos. */
function cambios(antes: PixelBuffer, hecha: PixelBuffer): Trozo[] {
  const { w: bw, h: bh } = antes;
  const m = new Uint8Array(bw * bh);
  for (let i = 0; i < m.length; i++) m[i] = antes.data[i] !== hecha.data[i] ? 1 : 0;
  const trozos: Trozo[] = [];
  for (let i = 0; i < m.length; i++) {
    if (m[i] !== 1) continue;
    const pila = [i];
    const px: number[] = [];
    let [x0, y0, x1, y1] = [bw, bh, 0, 0];
    m[i] = 2;
    while (pila.length) {
      const j = pila.pop()!;
      const x = j % bw;
      const y = Math.floor(j / bw);
      px.push(j);
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
      for (let v = Math.max(0, y - 1); v <= Math.min(bh - 1, y + 1); v++)
        for (let u = Math.max(0, x - 1); u <= Math.min(bw - 1, x + 1); u++)
          if (m[v * bw + u] === 1) {
            m[v * bw + u] = 2;
            pila.push(v * bw + u);
          }
    }
    const w = x1 - x0 + 1;
    const h = y1 - y0 + 1;
    // Lo enorme es obra (cortinajes, zócalos): se queda pintado.
    if (h <= bh * 0.62 && w <= bw * 0.6) trozos.push({ caja: [x0, y0, w, h], px });
  }
  return trozos;
}
const recortes = new Map<string, Recorte[]>();
function recorta(room: Room, iw: number): Recorte[] {
  const clave = `${room.type},${room.w},${room.level}`;
  const ya = recortes.get(clave);
  if (ya) return ya;
  const limpio = { ...room, tint: undefined } as Room;
  const { pegado, antes, hecha } = conPegas(limpio, iw, () => false, []);
  const actos = takeWallActs();
  const telas = takeWallCloths();
  const out: Recorte[] = pegado.map(({ img, x, y }, i) => ({
    caja: [x, y, img.w, img.h],
    pegas: [i],
    px: [],
  }));
  const dentro = (a: Recorte['caja'], b: Recorte['caja']) =>
    (Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) *
      Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]))) /
    (a[2] * a[3]);
  const une = (a: Recorte, b: Recorte) => {
    const x = Math.min(a.caja[0], b.caja[0]);
    const y = Math.min(a.caja[1], b.caja[1]);
    a.caja = [
      x,
      y,
      Math.max(a.caja[0] + a.caja[2], b.caja[0] + b.caja[2]) - x,
      Math.max(a.caja[1] + a.caja[3], b.caja[1] + b.caja[3]) - y,
    ];
    a.pegas.push(...b.pegas);
    a.px.push(...b.px);
  };
  if (antes && hecha) {
    const trozos = cambios(antes, hecha).map((t) => {
      const n = t.caja[2] * t.caja[3];
      return { ...t, pegas: [] as number[], chico: n < 90, menudo: n < 30 };
    });
    // Los trozos sueltos de una misma cosa, juntos (tiras de muestras, el arco y su carcaj…).
    const lejos = (a: Recorte['caja'], b: Recorte['caja']) =>
      Math.max(a[0] - b[0] - b[2], b[0] - a[0] - a[2], a[1] - b[1] - b[3], b[1] - a[1] - a[3]);
    for (let i = 0; i < trozos.length; i++)
      for (let j = i + 1; j < trozos.length; j++) {
        const a = trozos[i]!;
        const b = trozos[j]!;
        if (lejos(a.caja, b.caja) > 3 || !((a.chico && b.chico) || a.menudo || b.menudo)) continue;
        une(a, b);
        a.menudo &&= b.menudo;
        trozos.splice(j, 1);
        j = i;
      }
    for (const t of trozos) {
      const d = out.find((o) => dentro(t.caja, o.caja) > 0.6);
      if (d) une(d, t);
      else if (t.px.length > 8) out.push({ caja: t.caja, pegas: [], px: t.px });
    }
  }
  for (const o of out) {
    const [, , w, h] = o.caja;
    const acto = actos.find((a) => dentro(o.caja, [a.x, a.y, a.w, a.h]) > 0.5);
    if (acto) o.fijo = QUE[acto.act] ?? 'Se toca';
    else if (room.type === 'almacen') o.fijo = 'Estantes del almacén';
    else if (room.type === 'salon' && w >= 44) o.fijo = 'Alacena de la barra';
    else if (room.type === 'tesoro' && h >= 30) o.fijo = 'Cámara acorazada';
    else if (
      telas.some((t) => t.board && dentro(o.caja, [t.x, t.y, t.img.w, t.img.h]) > 0.8) &&
      room.type === 'tiro'
    )
      o.fijo = 'Diana';
  }
  recortes.set(clave, out);
  return out;
}
/** La pared del fondo sin lo que se mueve, y cada cosa suya en un dibujo aparte. */
function paredDe(room: Room, iw: number) {
  let cortes = recorta(room, iw);
  // Con color, algunas cosas llevan detrás un paño que sin él no está: va con ellas.
  if ((room as { tint?: TintId }).tint) {
    const { antes, hecha } = conPegas(room, iw, () => false, []);
    takeWallCloths();
    if (antes && hecha) {
      const de = new Map<number, number>();
      cortes.forEach((c, k) => c.px.forEach((i) => de.set(i, k)));
      const nuevos = [...cortes];
      for (const t of cambios(antes, hecha)) {
        const suyos = new Set(t.px.flatMap((i) => de.get(i) ?? []));
        const [k] = suyos;
        if (k === undefined || suyos.size > 1 || t.px.length <= cortes[k]!.px.length) continue;
        nuevos[k] = { ...cortes[k]!, ...t };
      }
      cortes = nuevos;
    }
  }
  const casa = recorta(room, iw);
  const sueltas = new Set(cortes.flatMap((c) => (c.fijo ? [] : c.pegas)));
  const quita = cortes.flatMap((c) => (c.fijo ? [] : c.px));
  const { pared, pegado, hecha, bw } = conPegas(room, iw, (n) => !sueltas.has(n), quita);
  const piezas = cortes.map((c, k) => {
    const [x, y, w, h] = c.caja;
    const img = new PixelBuffer(w, h);
    for (const n of c.pegas) img.blit(pegado[n]!.img, pegado[n]!.x - x, pegado[n]!.y - y);
    for (const i of c.px) img.data[(Math.floor(i / bw) - y) * w + (i % bw) - x] = hecha!.data[i]!;
    // Cuánto se corre su centro y su base respecto a la pieza sin color.
    const [u, v, a, b] = casa[k]!.caja;
    const mas = { x: (x + w / 2 - u - a / 2) / BACK, y: (v + b - y - h) / BACK };
    return { img, x, y, mas, fijo: c.fijo };
  });
  return { pared, piezas, telas: takeWallCloths() };
}

function base(
  tipo: string,
  nivel: number,
  tint: TintId | null,
  modo: Modo,
  mira: Mira = 'frente',
): Base {
  if (nivel < (TINT_FROM[sala(tipo).type] ?? 9)) tint = null;
  const clave = [tipo, nivel, tint, tint && modo, mira].join();
  const ya = bases.get(clave);
  if (ya) return ya;
  if (bases.size > 160) bases.clear();
  const room = { ...sala(tipo), level: nivel, ...(tint ? { tint } : {}) } as Room;
  const iw = ancho(room);
  const theme = themeOf(room.floor);
  // La obra (pared y lados) lleva el color entero, su sombra o el de la casa.
  const obra = <T>(pinta: (r: Room) => T): T => {
    // La alcoba (dormitorio 5) ya lleva su color apagado.
    const alcoba = tipo === 'dormitorio' && nivel >= 5 && modo === 'suave';
    // Un tema pinta la obra entera a su manera: no hay mitades.
    if (!tint || modo === 'pared' || alcoba || isTheme(tint)) return pinta(room);
    if (modo === 'telas') return pinta({ ...room, tint: undefined } as Room);
    const t = TINTS[tint] as { ramp: readonly string[] };
    const antes = t.ramp;
    t.ramp = [P.black, antes[0]!, antes[1]!, antes[2]!];
    try {
      return pinta(room);
    } finally {
      t.ramp = antes;
    }
  };
  const suyos: Base['suyos'] = new Map();
  const fijas: Base['fijas'] = new Map();
  const ocupado: R[] = [];
  const { pared: wall, piezas, telas } = obra((r) => paredDe(r, iw));
  const enPared = (img: PixelBuffer, x: number, y: number) => {
    const w = img.w / BACK;
    return {
      img,
      sitio: 'pared' as const,
      z: FONDO.pared,
      // Lo que asomaba por la esquina, entero.
      x: Math.max(w / 2, Math.min(iw - w / 2, (x + img.w / 2) / BACK)),
      y: ROOM_H - (y + img.h) / BACK,
    };
  };
  telas.forEach((c, k) => {
    if (!c.board) suyos.set(`t${k}`, enPared(c.img, c.x, c.y));
  });
  // Las velas pintadas en la pared dan luz: va con ellas.
  const velas = furnish(room, iw, LOOK).filter((t) => t.light && t.img.w === 1 && t.img.h === 1);
  const conVela = new Set<string>();
  const sitioDe = (t: Thing) => `${t.x},${t.y}`;
  piezas.forEach(({ img, x, y, mas, fijo: que }, k) => {
    const p = { ...enPared(img, x, y), mas };
    if (que) {
      fijas.set(`p${k}`, { ...p, que });
      ocupado.push([p.x - img.w / BACK / 2, p.y, p.x + img.w / BACK / 2, p.y + img.h / BACK]);
      return;
    }
    const suyas = velas.filter((t) => {
      const u = t.x * BACK - x;
      const v = (ROOM_H - t.y) * BACK - y;
      return u > -3 && v > -3 && u < img.w + 3 && v < img.h + 3;
    });
    suyas.forEach((t) => conVela.add(sitioDe(t)));
    const v = suyas[0];
    suyos.set(`p${k}`, {
      ...p,
      ...(v ? { luz: { ...v.light!, dy: Math.round((v.y - p.y) * BACK) } } : {}),
    });
  });
  const lado = (muro: Muro) => {
    const v = vano(room, muro)?.que;
    return obra((r) =>
      sideTex(theme, ROOM_H, v === 'puerta' ? [0] : [], 's', [], 1, r, v === 'ventana' ? [0] : []),
    );
  };
  const muros = { izq: lado('izq'), der: lado('der') };
  const fl = floorTex(room, theme, iw, 's');
  const techo = ceilingTex(theme, iw, 's', room);
  const px = new Uint32Array(iw * ROOM_H);
  const suelo = new Int32Array(iw * ROOM_H).fill(-1);
  const ex = ojo(iw, mira);
  const lados: Base['lados'] = [];
  for (let sy = 0; sy < ROOM_H; sy++)
    for (let sx = 0; sx < iw; sx++) {
      const dx = sx + 0.5 - ex;
      const dy = sy + 0.5 - EY;
      const kf = dy > 0 ? (ROOM_H - EY) / dy : Infinity;
      const kc = dy < 0 ? -EY / dy : Infinity;
      const ks = dx > 0 ? (iw - ex) / dx : dx < 0 ? -ex / dx : Infinity;
      const kb = (EYE + DEPTH) / EYE;
      const k = Math.min(kf, kc, ks, kb);
      const X = ex + dx * k;
      const Y = EY + dy * k;
      const Z = EYE * k - EYE;
      const i = sy * iw + sx;
      let c: number;
      if (k === kb) c = wall.get(Math.floor(X * BACK), Math.floor(Y * BACK)) || cielo(Y);
      else if (k === kf) {
        const v = Math.floor(Math.max(0, DEPTH / 2 - 1 - Z / 2));
        c = fl.get(Math.floor(X), v);
        suelo[i] = v * iw + Math.floor(X);
      } else if (k === kc) c = techo.get(Math.floor(X), Math.floor(Z / 2));
      else {
        const muro = dx < 0 ? 'izq' : 'der';
        const y = Math.floor(Y);
        c = muros[muro].get(Math.floor(Z), y) || (y > ROOM_H - DOOR_H ? 0xff1a1220 : cielo(y));
        lados.push({ i, muro, z: Z, y: Y });
      }
      px[i] = c || 0xff000000;
    }
  const cosas: Thing[] = [];
  furnish(room, iw, LOOK).forEach((t, k) => {
    const p = { img: t.img, z: t.z, luz: t.light, x: t.x };
    if (fijo(t, room, iw)) {
      if (conVela.has(sitioDe(t)) && t.img.w === 1) return;
      cosas.push(t);
      if (t.img.w > 2 && t.img.h >= 5 && !t.hang)
        fijas.set(`f${k}`, { ...p, sitio: 'fondo', y: t.y, que: queEs(t, room, iw) });
    } else if (t.hang) suyos.set(`l${k}`, { ...p, sitio: 'techo', y: 0 });
    else if (t.z < 24) suyos.set(`d${k}`, { ...p, sitio: 'delante', y: 0 });
    else suyos.set(`m${k}`, { ...p, sitio: 'fondo', y: 0 });
  });
  const out = { iw, ex, px, suelo, lados, cosas, suyos, fijas, ocupado, sala: room };
  bases.set(clave, out);
  return out;
}
const cielo = (y: number) => (y < 34 ? 0xffe0b080 : 0xffead0b0);

const FONDO: Record<Objeto['sitio'], number> = {
  pared: DEPTH - 1,
  techo: 44,
  fondo: 46,
  alfombra: 24,
  delante: 9,
};
const girados = new Map<PixelBuffer, PixelBuffer>();
const alReves = (b: PixelBuffer) => {
  let f = girados.get(b);
  if (!f) {
    f = new PixelBuffer(b.w, b.h);
    f.blit(b, 0, 0, true);
    girados.set(b, f);
  }
  return f;
};
/** Lo que es un objeto puesto (del catálogo o de la sala); null si la sala ya no lo trae. */
function pieza(B: Base, o: Puesto): Pieza | null {
  if (o.item) {
    const d = OBJETOS[o.item] as Objeto;
    return { img: dibujoDe(o.item, o.flip), sitio: d.sitio, z: FONDO[d.sitio], luz: d.luz };
  }
  const p = B.suyos.get(o.suyo ?? '') ?? B.fijas.get(o.suyo ?? '');
  return p ? { ...p, img: o.flip ? alReves(p.img) : p.img } : null;
}

/** Hasta dónde llega un objeto en una pared de los lados: de delante a atrás y de alto. */
const enMuro = (img: PixelBuffer, o: Puesto): R => [
  o.x - img.w / BACK / 2,
  o.y,
  o.x + img.w / BACK / 2,
  o.y + img.h / BACK,
];

/** Dónde se ve un objeto en su sala, en píxeles de la sala. */
function caja(tipo: string, nivel: number, o: Puesto, mira: Mira) {
  const B = base(tipo, nivel, null, 'pared', mira);
  const { iw, ex } = B;
  const p = pieza(B, o);
  if (!p) return null;
  const { img, sitio: s } = p;
  if (o.muro) {
    const [z0, y0, z1, y1] = enMuro(img, o);
    const px = o.muro === 'izq' ? 0 : iw;
    const [a, b] = [scaleAt(z0), scaleAt(z1)];
    const xs = [ex + (px - ex) * a, ex + (px - ex) * b];
    const alto = (y: number, k: number) => EY + (ROOM_H - y - EY) * k;
    const x = Math.min(...xs);
    const y = Math.min(alto(y1, a), alto(y1, b));
    return {
      x,
      y,
      w: Math.max(3, Math.max(...xs) - x),
      h: Math.max(alto(y0, a), alto(y0, b)) - y,
    };
  }
  const k = scaleAt(p.z);
  const cx = ex + (o.x - ex) * k;
  if (s === 'alfombra') {
    const y = (z: number) => EY + (ROOM_H - EY) * scaleAt(z);
    const y0 = y(p.z + img.h);
    return { x: cx - (img.w * k) / 2, y: y0, w: img.w * k, h: y(p.z - img.h) - y0 };
  }
  const y =
    s === 'techo' ? Math.round(EY * (1 - k)) : Math.round(EY + (ROOM_H - o.y - EY) * k) - img.h;
  return { x: Math.round(cx - img.w / 2), y, w: img.w, h: img.h };
}

/**
 * El sitio que toca al llevar el centro de un objeto a un punto de la sala (en sus píxeles), a pasos de
 * 4. Lo de pared pasa solo a las de los lados.
 */
function lleva(tipo: string, nivel: number, o: Puesto, sx: number, sy: number, mira: Mira) {
  const B = base(tipo, nivel, null, 'pared', mira);
  const { iw, ex } = B;
  const p = pieza(B, o)!;
  const paso = (n: number) => Math.round(n / 4) * 4;
  const entre = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
  const enX = (z: number) => ex + (sx - ex) / scaleAt(z);
  if (p.sitio !== 'pared') return { x: paso(enX(p.z)), y: 0, muro: undefined };
  const alto = (k: number, h: number) =>
    2 * Math.round(entre(ROOM_H - (EY + (sy - EY) / k) - h / 2, 18, ROOM_H - 4 - h) / 2);
  const xi = ex * (1 - BACK);
  const xd = ex + (iw - ex) * BACK;
  const muro: Muro | undefined = sx < xi ? 'izq' : sx > xd ? 'der' : undefined;
  const h = p.img.h / BACK;
  const w = p.img.w / BACK / 2;
  if (!muro)
    return { x: paso(entre(enX(p.z), w + 1, iw - w - 1)), y: alto(BACK, h), muro: undefined };
  const k = Math.max(BACK, muro === 'izq' ? 1 - sx / ex : (sx - ex) / (iw - ex));
  // De lado hay menos sitio: pasos de 1.
  return { x: Math.round(entre(EYE / k - EYE, w + 1, DEPTH - w - 1)), y: alto(k, h), muro };
}

// Alguien en cada sala, para ver la medida de las cosas.
const rng = new Rng('gente');
const gente = Object.fromEntries(
  L.rooms.map(({ room }, i) => {
    const spr = heroSprites(lookOf(generateHero(rng, `g${i}`, { rank: 2, tab: 3, usedNames: [] })));
    return [room.id, { img: spr.idle[0], x: ancho(room) * (0.3 + 0.4 * rng.next()) }];
  }),
);

function pinta(
  tipo: string,
  nivel: number,
  tint: TintId | null,
  modo: Modo,
  puestos: readonly Puesto[],
  conGente: boolean,
  mira: Mira = 'frente',
) {
  const B = base(tipo, nivel, tint, modo, mira);
  const { iw, ex, px, suelo, lados, cosas } = B;
  const out = new PixelBuffer(iw, ROOM_H);
  out.data.set(px);
  const hay = puestos.flatMap((o) => {
    const p = pieza(B, o);
    if (!p) return [];
    const { x, y } = p.mas ?? { x: 0, y: 0 };
    return [{ o: x || y ? { ...o, x: o.x + x, y: o.y + y } : o, p }];
  });
  for (const { o, p } of hay) {
    const { img } = p;
    if (p.sitio === 'alfombra') {
      const v0 = DEPTH / 2 - 1 - FONDO.alfombra / 2 - Math.floor(img.h / 2);
      const x0 = Math.round(o.x - img.w / 2);
      for (let i = 0; i < suelo.length; i++) {
        const s = suelo[i]!;
        if (s < 0) continue;
        const c = img.get((s % iw) - x0, Math.floor(s / iw) - v0);
        if (c >>> 24) out.data[i] = c;
      }
    } else if (o.muro) {
      // En una pared de los lados, con la inclinación de esa pared.
      const [z0, , z1, y1] = enMuro(img, o);
      for (const l of lados) {
        if (l.muro !== o.muro) continue;
        const u = l.muro === 'izq' ? l.z - z0 : z1 - l.z;
        const c = img.get(Math.floor(u * BACK), Math.floor((l.y - (ROOM_H - y1)) * BACK));
        if (c >>> 24) out.data[l.i] = c;
      }
    }
  }
  const luces: { x: number; y: number; r: number; p: number; c: readonly number[] }[] = [];
  const pon = (t: Thing) => {
    const k = scaleAt(t.z);
    const cx = ex + (t.x - ex) * k;
    const y0 = t.hang
      ? Math.round(EY + (t.y - EY) * k)
      : Math.round(EY + (ROOM_H - t.y - EY) * k) - t.img.h;
    out.blit(t.img, Math.round(cx - t.img.w / 2), y0);
    const l = t.light;
    if (l) luces.push({ x: cx, y: y0 + t.img.h - l.dy, r: l.r, p: l.power, c: l.color });
  };
  for (const { o, p } of hay) {
    if (!o.muro || !p.luz) continue;
    const r = caja(tipo, nivel, o, mira)!;
    const { dy, r: radio, power, color } = p.luz;
    luces.push({ x: r.x + r.w / 2, y: r.y + r.h - dy, r: radio, p: power, c: color });
  }
  const todo: Thing[] = [
    ...hay
      .filter(({ o, p }) => p.sitio !== 'alfombra' && !o.muro)
      .map(
        ({ o, p }) =>
          ({
            img: p.img,
            x: o.x,
            z: p.z,
            y: o.y,
            hang: p.sitio === 'techo',
            light: p.luz,
          }) as Thing,
      ),
    ...cosas,
  ];
  const g = gente[B.sala.type]!;
  if (conGente) todo.push({ img: g.img, x: g.x, z: 16, y: 0 } as Thing);
  todo.sort((a, b) => b.z - a.z).forEach(pon);
  // La luz: un poco en toda la sala y un charco por cada lámpara, vela o fuego.
  for (let y = 0; y < ROOM_H; y++)
    for (let x = 0; x < iw; x++) {
      const i = y * iw + x;
      const v = out.data[i]!;
      let r = 0.46;
      let gr = 0.44;
      let b = 0.54;
      for (const l of luces) {
        const d = Math.hypot(x - l.x, y - l.y) / l.r;
        if (d >= 1) continue;
        const f = ((1 - d) * (1 - d) * l.p * 0.8) / 255;
        r += f * l.c[0]!;
        gr += f * l.c[1]!;
        b += f * l.c[2]!;
      }
      const q = (n: number, f: number) => Math.min(255, Math.round(n * Math.min(1.35, f)));
      out.data[i] =
        (0xff000000 |
          (q((v >> 16) & 255, b) << 16) |
          (q((v >> 8) & 255, gr) << 8) |
          q(v & 255, r)) >>>
        0;
    }
  return out;
}

// ---------- Dónde cabe ----------

const pisa = (a: R, b: R) =>
  Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
  Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const tapa = (a: R, b: R) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]);

/** Lo que ocupa en la sala: de lado y, contra la pared, también de alto (desde el suelo). */
function hueco(img: PixelBuffer, x: number, y: number, z: number): R {
  const k = scaleAt(z);
  const w = img.w / k / 2;
  return [x - w, y, x + w, y + img.h / k];
}
const area = (r: R) => (r[2] - r[0]) * (r[3] - r[1]);

function cabe(tipo: string, nivel: number, o: Puesto, otros: readonly Puesto[]): boolean {
  const B = base(tipo, nivel, null, 'pared');
  const { iw, cosas, sala: room } = B;
  const p = pieza(B, o);
  if (!p) return false;
  // Lo de la sala, en su sitio de siempre: vale (así viene).
  const suyo = o.suyo && B.suyos.get(o.suyo);
  if (suyo && !o.muro && suyo.x === o.x && suyo.y === o.y) return true;
  const s = p.sitio;
  const ocupa = (b: Puesto, q: Pieza): R =>
    b.muro
      ? enMuro(q.img, b)
      : q.sitio === 'alfombra'
        ? [b.x - q.img.w / 2, 0, b.x + q.img.w / 2, 1]
        : hueco(q.img, b.x, q.sitio === 'pared' ? b.y : 0, q.z);
  const a = ocupa(o, p);
  if (a[0] < 1 || a[2] > (o.muro ? DEPTH : iw) - 1) return false;
  const vidrios = cellsOf(room, iw).filter((c) => c.glass);
  for (const b of otros) {
    const q = b.id !== o.id && pieza(B, b);
    if (!q) continue;
    const r = ocupa(b, q);
    if (q.sitio === s) {
      if (s === 'pared' ? b.muro === o.muro && pisa(a, r) > 0 : tapa(a, r) > 1) return false;
      // Un mueble alto y un cuadro: que no lo tape.
    } else if (!b.muro && !o.muro) {
      if (s === 'pared' && q.sitio === 'fondo' && pisa(a, r) > area(a) * 0.22) return false;
      if (s === 'fondo' && q.sitio === 'pared' && pisa(a, r) > area(r) * 0.22) return false;
    }
  }
  if (s === 'techo' || s === 'alfombra') return true;
  if (s === 'pared') {
    if (a[1] < 17 || a[3] > ROOM_H - 3) return false;
    if (o.muro) {
      const v = vano(room, o.muro);
      return !v || pisa(a, v.r) === 0;
    }
    if (vidrios.some((c) => pisa(a, [c.win - 13, 42, c.win + 13, 76]) > 0)) return false;
    if (B.ocupado.some((f) => pisa(a, f) > 0)) return false;
    // Que no lo tape un mueble (un poco, vale).
    let tapado = 0;
    for (const t of cosas)
      if (!t.hang && t.z > 34 && t.img.w > 2) tapado += pisa(a, hueco(t.img, t.x, t.y, t.z));
    return tapado < area(a) * 0.22;
  }
  // Bajo una ventana, solo lo bajo.
  if (
    s === 'fondo' &&
    a[3] > SILL + 8 &&
    vidrios.some((c) => tapa(a, [c.win - 11, 0, c.win + 11, 1]) > 0)
  )
    return false;
  for (const t of cosas) {
    if (t.hang || t.y > 14 || t.img.w <= 2 || t.img.h < 5) continue;
    if (s === 'fondo' ? t.z < 30 : t.z > 24) continue;
    if (tapa(a, hueco(t.img, t.x, t.y, t.z)) > (a[2] - a[0]) * 0.15) return false;
  }
  return true;
}

const ALTOS = [46, 42, 50, 38, 54, 34, 30, 58, 26, 22, 18];
/** El primer sitio libre para un objeto (o null si no cabe); lo de pared, antes donde se mira. */
function busca(
  tipo: string,
  nivel: number,
  que: Pick<Puesto, 'item' | 'suyo'>,
  otros: readonly Puesto[],
  id: Puesto['id'] = 0,
  mira: Mira = 'frente',
): Puesto | null {
  const B = base(tipo, nivel, null, 'pared');
  const p = pieza(B, { id, ...que, x: 0, y: 0 });
  if (!p) return null;
  const pared = p.sitio === 'pared';
  const paredes = pared ? ([undefined, 'izq', 'der'] as const) : [undefined];
  const orden = [...paredes].sort((a, b) => +(b === mira) - +(a === mira));
  for (const muro of orden) {
    const fin = muro ? DEPTH : B.iw;
    for (const y of pared ? ALTOS : [0])
      for (let d = 0; d < fin / 2; d += muro ? 1 : 4)
        for (const x of d ? [fin / 2 - d, fin / 2 + d] : [fin / 2]) {
          const o: Puesto = { id, ...que, x: Math.round(x), y, ...(muro ? { muro } : {}) };
          if (cabe(tipo, nivel, o, otros)) return o;
        }
  }
  return null;
}

/** El sitio bueno más cercano a uno donde no cabe (o null si no hay ninguno al lado). */
function cerca(tipo: string, nivel: number, o: Puesto, otros: readonly Puesto[]): Puesto | null {
  let mejor: Puesto | null = null;
  let d = 25;
  for (let dy = -16; dy <= 16; dy += 2)
    for (let dx = -20; dx <= 20; dx += o.muro ? 1 : 4) {
      const n = Math.hypot(dx, dy);
      if (n >= d || (dy && !o.y)) continue;
      const q = { ...o, x: o.x + dx, y: o.y + dy };
      if (cabe(tipo, nivel, q, otros)) [mejor, d] = [q, n];
    }
  return mejor;
}

// ---------- El edificio ----------

function edificio(): PixelBuffer {
  const b = new PixelBuffer(W, H);
  const suelo = -Y0 + 300;
  for (const [x, h, k] of [
    [38, 108, 'p'],
    [8, 78, 'r'],
    [W - 34, 92, 'r'],
    [W - 66, 66, 'p'],
    [W - 6, 120, 'p'],
  ] as const) {
    const t = k === 'p' ? Prop.pine(`p${x}`, h) : Prop.oakTree(`r${x}`, h);
    b.blit(t, Math.round(x - t.w / 2), suelo - t.h + 2);
  }
  for (const x of [58, 74, W - 78, W - 20]) {
    const t = Prop.bush(`b${x}`);
    b.blit(t, x - 11, suelo - t.h + 1);
  }
  b.blit(F.buf, F.x - X0, F.y - Y0);
  for (const s of stairCells(L)) {
    const r = interior(s.rect);
    const pared = stairBack(themeOf(s.floor), r.w / BACK, r.h / BACK, s.floor, s.steps, s.flight);
    const x = r.x - X0;
    const y = r.y - Y0;
    b.blit(pared, x, y);
    if (s.flight) {
      const f = flightArt(s.floor);
      const k = scaleAt(FLIGHT_Z);
      b.blit(f, Math.round(x + r.w / 2 - f.w / 2), Math.round(y + EY + (r.h - EY) * k - f.h));
    }
    for (let j = y; j < y + r.h; j++)
      for (let i = x; i < x + r.w; i++) {
        const v = b.get(i, j);
        const q = (n: number) => Math.round((n & 255) * 0.62);
        b.data[j * W + i] = (0xff000000 | (q(v >> 16) << 16) | (q(v >> 8) << 8) | q(v)) >>> 0;
      }
  }
  return b;
}

(globalThis as unknown as { Jarro: unknown }).Jarro = {
  mundo: { w: W, h: H, suelo: 300 - Y0 },
  salas: L.rooms.map(({ room, rect }) => {
    const r = interior(rect);
    return {
      id: room.id,
      nombre: ROOMS[room.type].name,
      x: r.x - X0,
      y: r.y - Y0,
      w: r.w,
      h: r.h,
      huecos: room.w,
      planta: room.floor,
      desde: TINT_FROM[room.type] ?? 9,
      juego: roomMax(room.type),
      max: Math.max(roomMax(room.type), artMax(room.type)),
      // Las camas de cada nivel (solo en los dormitorios de héroes).
      camas: Array.from({ length: 5 }, (_, k) => bedsPerCell(room.type, k + 1) * room.w),
    };
  }),
  colores: TINT_IDS.map((id) => ({
    id,
    nombre: TINTS[id].name,
    tonos: TINTS[id].ramp,
    tema: isTheme(id),
  })),
  objetos: Object.entries(OBJETOS as Record<string, Objeto>).map(([id, o]) => ({
    id,
    nombre: o.nombre,
    sitio: o.sitio,
    de: o.de,
    simetrico: !!o.simetrico,
  })),
  dibujo: (id: ObjetoId) => dibujoDe(id),
  /** Lo que una sala trae a ese nivel y se puede mover, cada cosa en su sitio. */
  suyos: (tipo: string, nivel: number): Puesto[] =>
    [...base(tipo, nivel, null, 'pared').suyos].map(([suyo, p]) => ({
      id: suyo,
      suyo,
      x: p.x,
      y: p.y,
    })),
  /** Lo que no se mueve, sin repetir lo que sale varias veces. */
  fijos(tipo: string, nivel: number) {
    const vistos = new Set<string>();
    return [...base(tipo, nivel, null, 'pared').fijas].flatMap(([suyo, p]) => {
      const igual = [p.que, p.img.w, p.img.h].join();
      if (vistos.has(igual)) return [];
      vistos.add(igual);
      return [{ id: suyo, suyo, x: p.x, y: p.y, que: p.que }];
    });
  },
  dibujoSuyo(tipo: string, nivel: number, suyo: string) {
    const B = base(tipo, nivel, null, 'pared');
    return (B.suyos.get(suyo) ?? B.fijas.get(suyo))?.img;
  },
  icono(name: 'brocha', size: number) {
    const p = (Icon({ name, size }) as unknown as { props: unknown }).props as {
      viewBox: string;
      children: { props: { d: string; fill: string } }[];
    };
    const trazos = p.children
      .map((c) => `<path d="${c.props.d}" fill="${c.props.fill}"/>`)
      .join('');
    return `<svg viewBox="${p.viewBox}" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true">${trazos}</svg>`;
  },
  edificio,
  pinta,
  caja,
  lleva,
  cabe,
  busca,
  cerca,
};
