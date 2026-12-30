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
import { furnish } from '../../src/world/rooms/furniture';
import {
  CELL_W,
  DEPTH,
  PARTITION,
  ROOM_H,
  interior,
  roomsLayout,
} from '../../src/world/rooms/layout';
import { NO_LOOK } from '../../src/world/rooms/salon';
import { artMax } from '../../src/world/rooms/salas/index';
import { cellsOf, takeWallCloths, type Thing } from '../../src/world/rooms/salas/kit';
import { FLIGHT_Z, flightArt } from '../../src/world/rooms/stairs';
import {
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
import { OBJETOS, dibujoDe, type Objeto, type ObjetoId } from './objetos';

/** Dónde se nota el color: en toda la pared, en la pared con su tono oscuro o solo en las telas. */
type Modo = 'pared' | 'suave' | 'telas';
/** Un objeto puesto: `x` desde la izquierda de la sala y, en la pared, `y` desde el suelo. */
interface Puesto {
  id: number;
  item: ObjetoId;
  x: number;
  y: number;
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
const L = roomsLayout({ cols: 5, stairs, dug, rooms, yard: {} } as never);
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

interface Base {
  iw: number;
  px: Uint32Array;
  /** De cada píxel que es suelo, su punto en la textura (para las alfombras). */
  suelo: Int32Array;
  cosas: Thing[];
  sala: Room;
}
const bases = new Map<string, Base>();
const EY = 15;
const sala = (tipo: string) => L.rooms.find((r) => r.room.id === tipo)!.room;
const ancho = (r: Room) => r.w * CELL_W - PARTITION;

function base(tipo: string, nivel: number, tint: TintId | null, modo: Modo): Base {
  if (nivel < (TINT_FROM[tipo as RoomType] ?? 9)) tint = null;
  const clave = [tipo, nivel, tint, tint && modo].join();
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
  const wall = obra((r) => {
    const b = backWall(r, iw, ROOM_H, LOOK);
    for (const c of takeWallCloths()) if (!c.board) b.blit(c.img, c.x, c.y);
    return b;
  });
  const lado = obra((r) => sideTex(theme, ROOM_H, [], 's', [], 1, r));
  const fl = floorTex(room, theme, iw, 's');
  const techo = ceilingTex(theme, iw, 's', room);
  const px = new Uint32Array(iw * ROOM_H);
  const suelo = new Int32Array(iw * ROOM_H).fill(-1);
  const ex = iw / 2;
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
      else c = lado.get(Math.floor(Z), Math.floor(Y));
      px[i] = c || 0xff000000;
    }
  const cosas = furnish(room, iw, LOOK).sort((a, b) => b.z - a.z);
  const out = { iw, px, suelo, cosas, sala: room };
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
const sitio = (o: Puesto) => OBJETOS[o.item].sitio;
const dib = (o: Puesto) => dibujoDe(o.item, o.flip);

/** Dónde se ve un objeto en su sala, en píxeles de la sala. */
function caja(tipo: string, o: Puesto) {
  const iw = ancho(sala(tipo));
  const img = dib(o);
  const s = sitio(o);
  const k = scaleAt(FONDO[s]);
  const cx = iw / 2 + (o.x - iw / 2) * k;
  if (s === 'alfombra') {
    const y = (z: number) => EY + (ROOM_H - EY) * scaleAt(z);
    const y0 = y(FONDO[s] + img.h);
    const y1 = y(FONDO[s] - img.h);
    return { x: cx - (img.w * k) / 2, y: y0, w: img.w * k, h: y1 - y0, k };
  }
  const y =
    s === 'techo' ? Math.round(EY * (1 - k)) : Math.round(EY + (ROOM_H - o.y - EY) * k) - img.h;
  return { x: Math.round(cx - img.w / 2), y, w: img.w, h: img.h, k };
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
) {
  const { iw, px, suelo, cosas } = base(tipo, nivel, tint, modo);
  const out = new PixelBuffer(iw, ROOM_H);
  out.data.set(px);
  for (const o of puestos)
    if (sitio(o) === 'alfombra') {
      const img = dib(o);
      const v0 = DEPTH / 2 - 1 - FONDO.alfombra / 2 - Math.floor(img.h / 2);
      const x0 = Math.round(o.x - img.w / 2);
      for (let i = 0; i < suelo.length; i++) {
        const s = suelo[i]!;
        if (s < 0) continue;
        const c = img.get((s % iw) - x0, Math.floor(s / iw) - v0);
        if (c >>> 24) out.data[i] = c;
      }
    }
  const ex = iw / 2;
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
  const todo: Thing[] = [
    ...puestos
      .filter((o) => sitio(o) !== 'alfombra')
      .map((o) => {
        const s = sitio(o);
        const luz = (OBJETOS[o.item] as Objeto).luz;
        return {
          img: dib(o),
          x: o.x,
          z: FONDO[s],
          y: o.y,
          hang: s === 'techo',
          light: luz,
        } as Thing;
      }),
    ...cosas,
  ];
  const g = gente[tipo]!;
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

type R = [x0: number, y0: number, x1: number, y1: number];
const pisa = (a: R, b: R) =>
  Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
  Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/** Lo que ocupa en la sala: de lado y, contra la pared, también de alto (desde el suelo). */
function hueco(img: PixelBuffer, x: number, y: number, z: number): R {
  const k = scaleAt(z);
  const w = img.w / k / 2;
  return [x - w, y, x + w, y + img.h / k];
}

function cabe(tipo: string, nivel: number, o: Puesto, otros: readonly Puesto[]): boolean {
  const { iw, cosas, sala: room } = base(tipo, nivel, null, 'pared');
  const s = sitio(o);
  const img = dib(o);
  const a: R =
    s === 'alfombra'
      ? [o.x - img.w / 2, 0, o.x + img.w / 2, 1]
      : hueco(img, o.x, s === 'pared' ? o.y : 0, FONDO[s]);
  if (a[0] < 1 || a[2] > iw - 1) return false;
  for (const b of otros) {
    if (b.id === o.id || sitio(b) !== s) continue;
    const bi = dib(b);
    const r: R =
      s === 'alfombra'
        ? [b.x - bi.w / 2, 0, b.x + bi.w / 2, 1]
        : hueco(bi, b.x, s === 'pared' ? b.y : 0, FONDO[s]);
    if (s === 'pared' ? pisa(a, r) > 0 : Math.min(a[2], r[2]) - Math.max(a[0], r[0]) > 1)
      return false;
  }
  if (s === 'techo' || s === 'alfombra') return true;
  const area = (a[2] - a[0]) * (a[3] - a[1]);
  if (s === 'pared') {
    if (a[1] < 18 || a[3] > ROOM_H - 6) return false;
    for (const c of cellsOf(room, iw))
      if (c.glass && pisa(a, [c.win - 13, 42, c.win + 13, 76]) > 0) return false;
    // Que no lo tape un mueble (un poco, vale).
    let tapado = 0;
    for (const t of cosas)
      if (!t.hang && t.z > 34 && t.img.w > 2) tapado += pisa(a, hueco(t.img, t.x, t.y, t.z));
    return tapado < area * 0.22;
  }
  for (const t of cosas) {
    if (t.hang || t.y > 14 || t.img.w <= 2 || t.img.h < 5) continue;
    if (s === 'fondo' ? t.z < 30 : t.z > 24) continue;
    const r = hueco(t.img, t.x, t.y, t.z);
    if (Math.min(a[2], r[2]) - Math.max(a[0], r[0]) > (a[2] - a[0]) * 0.15) return false;
  }
  return true;
}

/** El primer sitio libre para un objeto, del centro hacia los lados (o null si no cabe). */
function busca(tipo: string, nivel: number, item: ObjetoId, otros: readonly Puesto[], id = 0) {
  const iw = ancho(sala(tipo));
  const ys = OBJETOS[item].sitio === 'pared' ? [46, 42, 50, 38, 54, 34, 30, 58, 26, 22, 18] : [0];
  for (const y of ys)
    for (let d = 0; d < iw / 2; d += 4)
      for (const x of d ? [iw / 2 - d, iw / 2 + d] : [iw / 2]) {
        const o: Puesto = { id, item, x: Math.round(x), y };
        if (cabe(tipo, nivel, o, otros)) return o;
      }
  return null;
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
  cabe,
  busca,
};
