/**
 * El terreno de entre lo último comprado (la casa o el anexo) y El Roble (el último de `RoomsLayout.pasos`):
 * los solares sin comprar, de camino a una ruina. Un camino pisado por donde cruza la gente y, a los
 * lados, las parcelas (una por hueco) con sus mojones, estacas y cuerda, algún cartel y lo que ha
 * crecido solo; cuanto más cerca de El Roble, más dejado. Todo se cuenta desde El Roble: al comprar un
 * solar se va la parcela de al lado de la casa y las demás se quedan como estaban.
 */
import { DoubleSide, Group, Vector3, type Mesh, type ShaderMaterial } from 'three';
import { Rng } from '../../../core/rng';
import { t } from '../../../textos';
import { tinyMask } from '../../../art/digits';
import { GRASS_FRAMES } from '../../../art/grass';
import { P } from '../../../art/palette';
import { PixelBuffer } from '../../../art/pixel';
import { Look, mesh, quad, type Corners, type Shared, type SurfaceOpts } from '../gl';
import { CELL_W, STAIR_W, WALL, type RoomsLayout } from '../layout';
import { memo, memoOf } from '../memo';
import { ROBLE_YARD } from '../patio';
import { moodGround } from '../suelo';
import { scaleAt } from '../view3d';
import { CREAM, TIMBER, brace, rubbleArt, timber } from './casa';

/** El camino, a lo hondo, y las dos filas de estacas de las parcelas (delante y al fondo). */
export const PATH = { z0: 8, z1: 46, mid: 26 } as const;
export const PLOT = { front: 50, back: 104 } as const;

export type CosaTipo =
  | 'mojon'
  | 'estaca'
  | 'torcida'
  | 'cartel'
  | 'espigas'
  | 'zarza'
  | 'cardos'
  | 'piedra'
  | 'tocon'
  | 'muro'
  | 'cascotes';

export interface Cosa {
  tipo: CosaTipo;
  x: number;
  z: number;
  /** Variante del dibujo. */
  v: number;
}

/** Una cuerda, de estaca a estaca; caída, por el suelo. */
export interface Cuerda {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  caida: boolean;
}

export interface Parcela {
  x0: number;
  x1: number;
  cosas: Cosa[];
  cuerdas: Cuerda[];
}

export interface Terreno {
  /** El camino: de lo último construido (o del jardín) al patio de El Roble. */
  x0: number;
  x1: number;
  /** Los solares sin comprar, de la casa o del anexo (con el anexo entero, ninguno). */
  parcelas: Parcela[];
}

/** Dónde acaba lo construido en la planta baja del último solar comprado. */
function builtEnd(L: RoomsLayout): number {
  const g = L.garden;
  const ends = [
    ...L.rooms.filter(({ room: r }) => r.type !== 'torre' && r.floor <= 0 && r.floor + r.h > 0),
    ...L.stairs
      .filter((s) => s.floors.includes(0) || s.halls.includes(0))
      .map((s) => ({ rect: { x: s.x, w: STAIR_W } })),
  ].map(({ rect }) => rect.x + rect.w + WALL);
  return Math.max(g ? g.x + g.w : L.left, ...ends);
}

/** Qué hay entre lo construido y el patio de El Roble (nulo: nada, o El Roble no está). */
export function terrenoDe(L: RoomsLayout): Terreno | null {
  if (!L.roble) return null;
  const x1 = L.roble.x - ROBLE_YARD;
  const x0 = builtEnd(L);
  if (x1 - x0 < 8) return null;
  // (Con el anexo entero, solo queda el patio y no cabe ninguna.)
  const paso = L.pasos.find((p) => p.tipo !== 'jardin')?.rect;
  return { x0, x1, parcelas: paso ? parcelasDe(paso.x, x1) : [] };
}

/** Las parcelas de `x0` (la cara de fuera del último solar comprado) a `x1`. */
function parcelasDe(x0: number, x1: number): Parcela[] {
  // Las parcelas caen en los huecos de verdad (donde irán los solares).
  const from = x0 - WALL;
  const n = Math.floor((x1 - from) / CELL_W);
  const { front, back } = PLOT;
  return Array.from({ length: Math.max(0, n) }, (_, i): Parcela => {
    // `j`: lo lejos que está de El Roble (0, la de al lado).
    const j = n - 1 - i;
    const rng = new Rng(`parcela-${j}`);
    const a = from + i * CELL_W;
    const b = a + CELL_W;
    const cosas: Cosa[] = [];
    const put = (tipo: CosaTipo, x: number, z: number, v = rng.int(0, 2)) =>
      cosas.push({ tipo, x, z, v });
    const cuerdas: Cuerda[] = [];
    const wild = j < 3;
    // La esquina de la derecha (la de la izquierda es de la parcela de antes; la primera, las dos).
    const corner = (x: number, k: number) => {
      const bent = k < 2;
      put(k % 3 === 0 && !bent ? 'mojon' : bent ? 'torcida' : 'estaca', x, front, k % 3);
      if (k > 0) put(k === 1 ? 'torcida' : 'estaca', x, back, k % 3);
    };
    if (!i) corner(a + 14, j + 1);
    corner(b, j);
    if (j > 0) {
      const l = i ? a : a + 14;
      cuerdas.push({ x0: l, z0: front, x1: b, z1: front, caida: j === 1 || j === 4 });
      cuerdas.push({ x0: l, z0: back, x1: b, z1: back, caida: j === 2 });
      if (j > 1) cuerdas.push({ x0: b, z0: front, x1: b, z1: back, caida: false });
    }
    if (j % 4 === 2) put('cartel', a + 58, front + 5, (j >> 2) % 2);
    // Con solo las dos últimas (el anexo sin acabar), el cartel va en la que toca comprar, a un lado
    // de la tapia; y la de El Roble, si queda sola, con su cuerda, que se vea que es un solar.
    if (!i && j < 2) put('cartel', a + (j ? 40 : 88), front + 5, 0);
    if (!i && !j) cuerdas.push({ x0: a + 14, z0: front, x1: b, z1: front, caida: false });
    // Lo que ha crecido: más, cerca de la ruina. Por el fondo y, alguna, al borde del camino.
    const weeds = (['espigas', 'zarza', 'espigas', 'cardos'] as const).slice();
    for (let k = 0; k < (wild ? 7 : 4); k++)
      put(
        weeds[rng.int(0, 3)]!,
        a + 12 + ((k + rng.next()) * (CELL_W - 24)) / (wild ? 7 : 4),
        rng.int(front + 12, back - 4),
      );
    if (j % 2 === 0) put('espigas', a + rng.int(20, 106), front + 2);
    if (rng.chance(0.6)) put('piedra', a + rng.int(16, 110), rng.int(front + 6, back - 10));
    // En la orilla de delante, alguna piedra que se apartó del camino.
    if (j % 3 === 1) put('piedra', a + rng.int(16, 110), 5);
    if (j === 3) put('tocon', a + 74, 66, 0);
    if (j === 7) put('tocon', a + 40, 78, 1);
    // Lo que queda de la tapia de El Roble.
    if (j === 1) put('muro', a + 84, 74, 0);
    if (j === 0) {
      put('muro', a + 26, 70, 1);
      put('cascotes', a + 84, 62, 0);
      put('piedra', a + 112, 52, 1);
      put('piedra', a + 60, 6, 2);
    }
    return { x0: a, x1: b, cosas, cuerdas };
  });
}

const GRASS = ['#24372a', '#33492f', '#456137', '#5d7a3f', '#7d9448', '#a3a85a'] as const;
const STONE = ['#3b3738', '#565150', '#746d67', '#928a7e', '#b3a994', '#cbc3ae'] as const;
const ROPE = ['#6b5236', '#a78758', '#cfb27c'] as const;
const OUT: SurfaceOpts = { ambient: [0.3, 0.28, 0.42], sun: 1, outdoor: true, wrap: 0.6 };
const POST_H = 21;

const hash = (x: number, y: number) => {
  let h = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  h ^= h >>> 13;
  return ((Math.imul(h, 1103515245) >>> 0) % 4096) / 4096;
};

/**
 * El camino pisado, de `w` × `d` (la fila 0, la del fondo), a media resolución como el resto del
 * suelo: gastado por el medio, con dos roderas y guijarros, y la hierba que lo muerde por las orillas;
 * hacia El Roble (la derecha) se estrecha y se va cerrando.
 */
export function dirtArt(w: number, d: number): PixelBuffer {
  const b = new PixelBuffer(w, d);
  const rng = new Rng('camino-terreno');
  const row = (z: number) => ((PATH.z1 - z) / (PATH.z1 - PATH.z0)) * d;
  for (let x = 0; x < w; x++) {
    // (Contado desde El Roble, para que no baile al comprar solares.)
    const u = w - x;
    const wild = Math.max(0, 1 - u / 210);
    const mid = row(PATH.mid) + Math.sin(u * 0.028) * 1.7 + Math.sin(u * 0.071) * 0.8;
    const half = 6.7 - wild * 2.2 + Math.sin(u * 0.05 + 1) * 0.7;
    for (let y = 0; y < d; y++) {
      const n = rng.next();
      const off = Math.abs(y + 0.5 - mid);
      const edge = half + (n - 0.5) * 1.6;
      if (off > edge) continue;
      if (off > half - 1.4 && n < 0.34 + wild * 0.3) continue;
      // Una franja de hierba baja entre las dos roderas, a trechos.
      if (off < 0.9 && Math.sin(u * 0.043 + 2) > 0.35 - wild && n > 0.3) {
        b.set(x, y, n > 0.75 ? P.leaf : P.forest);
        continue;
      }
      const rut = Math.abs(off - 2.7) < 0.9;
      let c: string = rut ? (n < 0.35 ? P.umber : P.bark) : n < 0.35 ? P.mocha : P.cocoa;
      if (off > half - 1.6) c = n < 0.4 ? P.umber : P.bark;
      b.set(x, y, c);
    }
  }
  return b;
}

/** Una estaca de madera con la punta pintada y la cuerda anudada; torcida, medio caída. */
export function stakeArt(bent: boolean, v: number): PixelBuffer {
  const b = new PixelBuffer(bent ? 16 : 7, POST_H + 2);
  const H = b.h;
  if (bent) {
    const top = v % 2 ? 12 : 3;
    brace(b, 8, H - 1, top, 5, 4, 5 + v, 0.04);
    b.level = 6;
    b.rect(top - 1, 4, 4, 2, CREAM[3]);
  } else {
    timber(b, 1, 3, 5, H - 3, 3 + v, 0.06);
    b.level = 7;
    b.rect(2, 1, 3, 2, TIMBER[5]);
    b.rect(1, 3, 5, 3, CREAM[4]);
    b.vline(5, 3, 3, CREAM[2]);
    // El nudo.
    b.level = 8;
    b.hline(0, 7, 7, ROPE[1]);
    b.hline(1, 8, 5, ROPE[0]);
  }
  b.level = 3;
  for (let x = 0; x < b.w; x++)
    if ((x * 5 + v) % 3) b.vline(x, H - 1 - ((x * 7 + v) % 3), 3, GRASS[1 + ((x + v) % 3)]!);
  b.level = 0;
  return b;
}

/** Un mojón: una piedra hincada, con su cruz tallada y musgo. */
export function markerArt(v: number): PixelBuffer {
  const b = new PixelBuffer(14, 22);
  for (let y = 0; y < 22; y++) {
    const half = y < 4 ? 2 + y : 5.5 + (y > 16 ? 1 : 0);
    for (let x = 0; x < 14; x++) {
      const d = x + 0.5 - 7;
      if (Math.abs(d) > half) continue;
      const lit =
        3.2 - (d / half) * 1.3 - (y / 22) * 0.9 + (hash((x >> 1) + v * 9, y >> 1) - 0.5) * 0.8;
      b.level = Math.round(8 - Math.abs(d));
      b.set(x, y, STONE[Math.max(0, Math.min(5, Math.round(lit)))]!);
    }
  }
  b.level = 4;
  b.vline(7, 6, 6, STONE[0]);
  b.hline(5, 8, 5, STONE[0]);
  b.level = 9;
  for (const [x, y, w] of [
    [2, 3, 4],
    [2, 4, 2],
    [2, 15, 3],
    [1, 17, 4],
  ] as const)
    b.hline(x, y, w, GRASS[3 + (v % 2)]!);
  b.level = 3;
  for (let x = 0; x < 14; x++) {
    const up = Math.floor(hash(x, v + 3) * 4);
    b.vline(x, 21 - up, up + 1, GRASS[up > 2 ? 3 : 1 + (x % 2)]!);
  }
  b.level = 0;
  return b;
}

/** La cuerda entre dos estacas, combada, con trapos atados; caída, por el suelo. */
export function ropeArt(w: number, fallen: boolean, seed: number): PixelBuffer {
  const h = 18;
  const b = new PixelBuffer(w, h);
  const rng = new Rng(`cuerda-${seed}`);
  b.level = 4;
  const yAt = (x: number) => {
    const u = x / (w - 1);
    if (!fallen) return 1 + 7 * 4 * u * (1 - u) * 0.8;
    // Suelta por un lado: cae deprisa y sigue por la hierba.
    return Math.min(h - 2 - Math.abs(Math.sin(x * 0.16)) * 1.4, 1 + u * 46);
  };
  let last = Math.round(yAt(0));
  for (let x = 0; x < w; x++) {
    const y = Math.round(yAt(x));
    for (let q = Math.min(y, last); q <= Math.max(y, last); q++)
      b.set(x, q, ROPE[(x >> 1) % 2 ? 1 : 2]!);
    b.set(x, y + 1, ROPE[0]);
    last = y;
  }
  if (!fallen)
    for (let x = 15 + rng.int(0, 5); x < w - 10; x += rng.int(19, 27)) {
      const y = Math.round(yAt(x)) + 1;
      const c = rng.chance(0.5) ? ['#c96a55', '#944438'] : ['#e0d2ae', '#b09a74'];
      b.level = 6;
      for (let k = 0; k < 5; k++)
        b.hline(x + (k > 2 ? 1 : 0), y + k, 3 - (k >> 1), c[k > 2 ? 1 : 0]!);
    }
  b.level = 0;
  return b;
}

/** El cartel de los solares en venta, con sus palabras una debajo de otra. */
export function saleArt(text: string, v: number): PixelBuffer {
  const words = text.split(' ').map(tinyMask);
  const bw = Math.max(26, ...words.map((m) => m.w + 8));
  const bh = words.length * 7 + 6;
  const W = bw + 4;
  const H = bh + 20;
  const b = new PixelBuffer(W, H);
  timber(b, Math.round(W / 2) - 3, 0, 5, H, 6 + v, -0.05);
  // Dos o tres tablas claras, clavadas.
  for (let y = 0; y < bh; y++)
    for (let x = 0; x < bw; x++) {
      const board = Math.floor(y / 7);
      const nick = (x < 1 || x >= bw - 1) && (board + v) % 2 === 0;
      if (nick) continue;
      const grain = Math.sin(x * 0.4 + board * 5 + Math.sin(x * 0.13) * 3 + y * 1.7) * 0.5;
      const c = y % 7 === 6 ? 1 : y % 7 === 0 ? 5 : Math.round(3.6 + grain * 0.7);
      b.level = 9;
      b.set(2 + x, 2 + y, CREAM[Math.max(0, Math.min(5, c))]!);
    }
  words.forEach((m, k) => {
    const x0 = 2 + Math.round((bw - m.w) / 2);
    b.level = 8;
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < m.w; i++) if (m.on(i, j)) b.set(x0 + i, 5 + k * 7 + j, '#5a2620');
  });
  b.level = 10;
  for (const x of [4, bw - 1]) b.set(x, 4, TIMBER[0]);
  b.level = 3;
  for (let x = Math.round(W / 2) - 7; x < W / 2 + 7; x++)
    b.vline(x, H - 1 - ((x * 7 + v) % 4), 4, GRASS[1 + ((x + v) % 4)]!);
  b.level = 0;
  return b;
}

const WEED = { w: 36, h: 24 } as const;
/** Una mata alta (espigas, zarza con moras o cardos), en `GRASS_FRAMES` fotogramas de viento. */
export function weedArt(kind: 'espigas' | 'zarza' | 'cardos', v: number): PixelBuffer {
  const { w, h } = WEED;
  const b = new PixelBuffer(w * GRASS_FRAMES, h);
  const rng = new Rng(`maleza-${kind}-${v}`);
  const thorn = kind === 'zarza';
  const stems = Array.from({ length: thorn ? 9 : 17 }, (_, i) => {
    const x = 6 + (i * (w - 13)) / (thorn ? 8 : 16) + rng.next() * 2 - 1;
    const c = 1 - Math.abs(x - w / 2) / (w / 2);
    return {
      x,
      h: thorn
        ? 7 + c * 10 + rng.next() * 3
        : (kind === 'espigas' ? 8 : 6) + c * 9 + rng.next() * 5,
      lean: (x - w / 2) * 0.16 + rng.next() * 2 - 1,
      tone: rng.int(0, 2),
      tip: rng.chance(kind === 'cardos' ? 0.45 : 0.6),
    };
  });
  for (let f = 0; f < GRASS_FRAMES; f++) {
    const ox = f * w;
    const wind = [-0.8, 0, 1.1, 2.2][f]! * (thorn ? 0.5 : 1);
    const dot = (x: number, y: number, c: string) => {
      if (x >= 0 && x < w && y >= 0) b.set(ox + x, y, c);
    };
    for (const s of stems) {
      const H = Math.min(h - 3, s.h);
      for (let j = 0; j < H; j++) {
        const u = j / H;
        const bend = (s.lean + wind) * u * u * (thorn ? 2 : 1);
        const x = Math.round(s.x + bend);
        const y = h - 1 - Math.round(thorn ? H * Math.sin(u * 2.2) : j);
        b.level = 3;
        dot(x, y, GRASS[Math.min(4, Math.round(u * 2.4) + (s.tone > 1 ? 1 : 0))]!);
        // Las hojas: a los lados del tallo.
        if (thorn ? j % 2 === 0 : j % 5 === 3 && kind === 'cardos') {
          dot(x - 1, y, GRASS[1 + s.tone]!);
          dot(x + 1, y - 1, GRASS[2 + s.tone]!);
          if (thorn && j % 4 === 0) dot(x + 1, y + 1, GRASS[1]);
          if (thorn && (j * 3 + s.tone) % 7 === 0) dot(x, y - 1, s.tone ? '#5b2f4e' : '#8d3a44');
        }
      }
      if (!s.tip || thorn) continue;
      const x = Math.round(s.x + s.lean + wind);
      const y = h - 1 - Math.round(H);
      b.level = 5;
      if (kind === 'espigas')
        for (let k = 0; k < 4; k++)
          dot(x + (k < 2 ? Math.sign(wind) : 0), y + k, k < 2 ? '#d9c078' : '#b08d50');
      else {
        dot(x - 1, y, '#a86c9c');
        dot(x, y - 1, '#c88fb4');
        dot(x + 1, y, '#8a5484');
        dot(x, y, '#a86c9c');
        dot(x, y + 1, GRASS[3]);
      }
    }
  }
  b.level = 0;
  return b;
}

/** Una piedra grande medio enterrada, o tres juntas. */
export function rockArt(v: number): PixelBuffer {
  const b = new PixelBuffer(26, 14);
  const list = [
    [[12, 12, 10, 9]],
    [
      [8, 12, 7, 7],
      [19, 12, 5, 5],
    ],
    [
      [6, 12, 5, 5],
      [15, 12, 8, 8],
      [22, 12, 3, 3],
    ],
  ][v % 3]!;
  for (const [cx, cy, rx, ry] of list as [number, number, number, number][])
    for (let y = cy - ry; y < 14; y++)
      for (let x = cx - rx; x <= cx + rx; x++) {
        const dx = (x - cx) / rx;
        const dy = Math.min(0, y - cy) / ry;
        const r = Math.abs(dx) ** 2.6 + Math.abs(dy) ** 2.2;
        if (r > 1) continue;
        // La cara de arriba, clara; la de la derecha, en sombra.
        const v2 =
          2.1 - dx * 1.1 - dy * 1.3 - (y > cy ? 1.2 : 0) + (hash(x >> 1, y >> 1) - 0.5) * 0.5;
        b.level = Math.round((1 - r) * 6 + 1);
        b.set(x, y, STONE[Math.max(0, Math.min(5, Math.round(v2)))]!);
        // Musgo, por la izquierda.
        if (dx < -0.1 && dy < -0.25 && hash(x, y + 9) < 0.5) b.set(x, y, GRASS[2 + (y % 2)]!);
      }
  // La hierba que las tapa por abajo, casi seguida.
  b.level = 3;
  for (let x = 1; x < 25; x++) {
    const up = Math.floor(hash(x, v) * 4);
    if (b.data[12 * b.w + x]) b.vline(x, 13 - up, up + 1, GRASS[up > 2 ? 3 : 1 + (x % 2)]!);
  }
  b.level = 0;
  return b;
}

/** Un tocón con sus anillos y sus raíces; el segundo, con un rebrote. */
export function stumpArt(v: number): PixelBuffer {
  const b = new PixelBuffer(34, 24);
  for (let y = 9; y < 24; y++) {
    const half = 9 + Math.max(0, y - 16) ** 1.5 * 0.33;
    for (let x = Math.floor(17 - half); x <= 17 + half; x++) {
      const d = (x - 17) / half;
      const bark = Math.sin(x * 1.7 + Math.sin(y * 0.5) * 0.7);
      const c = 2.9 - d * 1.5 + bark * 0.7 - (y > 21 ? 0.8 : 0);
      b.level = Math.round(7 - Math.abs(d) * 5);
      b.set(x, y, TIMBER[Math.max(0, Math.min(4, Math.round(c)))]!);
    }
  }
  for (let y = 4; y < 13; y++)
    for (let x = 7; x < 28; x++) {
      const r = Math.hypot((x - 17) / 9.5, (y - 8.5) / 3.6);
      if (r > 1) continue;
      b.level = 9;
      const ring = Math.sin(r * 15 + Math.sin(x * 0.5) * 0.6);
      b.set(x, y, r > 0.88 ? TIMBER[3] : ring > 0.45 ? CREAM[2] : CREAM[3]);
    }
  b.set(17, 8, CREAM[1]);
  b.hline(18, 8, 6, CREAM[1]);
  b.level = 9;
  for (const [x, y, w] of [
    [7, 12, 4],
    [8, 13, 2],
    [21, 19, 5],
    [5, 20, 4],
  ] as const)
    b.hline(x, y, w, GRASS[3]);
  if (v) {
    for (let k = 0; k < 7; k++) b.set(26 + (k > 3 ? 1 : 0), 12 - k, GRASS[2]);
    for (const [x, y] of [
      [25, 8],
      [28, 7],
      [26, 5],
      [28, 4],
    ] as const)
      b.rect(x, y, 2, 2, GRASS[4]);
  }
  b.level = 0;
  return b;
}

/** Un trozo de tapia de piedra seca, bajo y desmoronado: el entero (0) y lo que queda al lado (1). */
export function lowWallArt(v: number): PixelBuffer {
  const w = v ? 66 : 96;
  const h = 27;
  const b = new PixelBuffer(w, h);
  const rng = new Rng(`tapia-${v}`);
  // Lo alto que queda en cada sitio: a un lado, casi entera; al otro, por el suelo.
  const keep = (x: number) => {
    const u = v ? 1 - x / w : x / w;
    return h - 5 - Math.max(0, u * 1.15 - 0.2) * 17 + Math.sin(x * 0.21 + v) * 2;
  };
  for (let row = 0; row < 5; row++) {
    const y1 = h - 2 - row * 5;
    for (let x = -rng.int(0, 5); x < w;) {
      const rw = rng.int(7, 12);
      const cx = Math.max(0, Math.min(w - 1, x + rw / 2));
      if (h - y1 + 4 < keep(cx) + rng.int(-1, 1)) {
        const v0 = 1.7 + rng.next() * 1.5;
        for (let y = 0; y < 5; y++)
          for (let i = 0; i < rw - 1; i++) {
            if ((i === 0 || i === rw - 2) && (y === 0 || y === 4)) continue;
            const e = y === 0 ? 1.1 : y === 4 ? -1.2 : i === rw - 2 ? -0.7 : 0;
            b.level = y === 4 ? 2 : 5;
            b.set(x + i, y1 - 4 + y, STONE[Math.max(0, Math.min(5, Math.round(v0 + e)))]!);
          }
        if (rng.chance(0.25)) {
          b.level = 6;
          b.hline(x + 1, y1 - 4, rng.int(2, 5), GRASS[3]);
        }
      }
      x += rw;
    }
  }
  // Las que han caído, al pie.
  for (let k = 0; k < 7; k++) {
    const x = rng.int(2, w - 9);
    b.level = 6;
    b.rect(x, h - 4, rng.int(4, 6), 3, STONE[2]);
    b.hline(x, h - 4, 4, STONE[4]);
  }
  b.level = 3;
  for (let x = 0; x < w; x++)
    if (rng.chance(0.45)) b.vline(x, h - rng.int(2, 6), 6, GRASS[rng.int(1, 4)]!);
  b.level = 0;
  return b;
}

const WEEDS = new Set<CosaTipo>(['espigas', 'zarza', 'cardos']);

/** Cada cosa, dibujada una vez. */
function cosaArt(c: Cosa): PixelBuffer {
  const text = c.tipo === 'cartel' ? t('roble.se_vende') : '';
  return memo(`terreno:${c.tipo}${c.v}${text}`, () => {
    switch (c.tipo) {
      case 'mojon':
        return markerArt(c.v);
      case 'estaca':
        return stakeArt(false, c.v);
      case 'torcida':
        return stakeArt(true, c.v);
      case 'cartel':
        return saleArt(text, c.v);
      case 'espigas':
      case 'zarza':
      case 'cardos':
        return weedArt(c.tipo, c.v);
      case 'piedra':
        return rockArt(c.v);
      case 'tocon':
        return stumpArt(c.v);
      case 'muro':
        return lowWallArt(c.v);
      case 'cascotes':
        return rubbleArt(54, 17, 6);
    }
  });
}

/** El terreno montado en la escena: solo se rehace si cambia de sitio, y se pinta lo que se ve. */
export class TerrenoArt {
  readonly group = new Group();
  private look: Look;
  private key = '';
  private plots: { g: Group; x0: number; x1: number }[] = [];
  private paths: { classic: Mesh; mood: Mesh } | null = null;
  private weeds: { m: Mesh; x: number; seed: number }[] = [];
  private tick = -1;

  constructor(private shared: Shared) {
    this.look = new Look(shared);
  }

  set(L: RoomsLayout | null): void {
    const T = L && terrenoDe(L);
    const key = T ? `${T.x0}:${T.x1}:${T.parcelas.length}` : '';
    if (key === this.key) return;
    this.key = key;
    this.group.clear();
    this.plots = [];
    this.weeds = [];
    this.paths = null;
    const old = this.look;
    this.look = new Look(this.shared, old);
    if (T) this.raise(T);
    old.dispose();
  }

  /** Antes de pintar: qué parcelas se ven, en qué estilo va el suelo y cómo sopla el viento. */
  draw(view: { x0: number; x1: number }, mood: boolean, time: number, gust: (x: number) => number) {
    if (!this.paths) return;
    this.paths.classic.visible = !mood;
    this.paths.mood.visible = mood;
    for (const p of this.plots) p.g.visible = view.x1 > p.x0 - 60 && view.x0 < p.x1 + 60;
    const tick = Math.floor(time * 8);
    if (tick === this.tick) return;
    this.tick = tick;
    for (const w of this.weeds) {
      if (!w.m.parent!.visible) continue;
      const g = gust(w.x) + (w.seed - 0.5) * 0.4;
      const f = g < -0.4 ? 0 : g < 0.35 ? 1 : g < 1.05 ? 2 : 3;
      (w.m.material as ShaderMaterial).uniforms.uUvOffset!.value.x = f / GRASS_FRAMES;
    }
  }

  private raise(T: Terreno): void {
    const at = (x: number, up: number, z: number) => new Vector3(x, up, -z);
    const add = (g: Group, img: PixelBuffer, c: Corners, o: SurfaceOpts) => {
      const m = mesh(quad(c, this.look), this.look.surface(img, c, o));
      m.renderOrder = -2 - c.reduce((n, p) => n + p.z, 0) / 4 / 200;
      g.add(m);
      return m;
    };
    // El camino: hasta las losas del patio de El Roble (un poco por debajo de ellas).
    const w = Math.round(T.x1 + 44 - T.x0);
    const img = memo(`terreno:camino${w}`, () => dirtArt(w, (PATH.z1 - PATH.z0) / 2));
    const { z0, z1 } = PATH;
    const flat: Corners = [
      at(T.x0, 0.2, z0),
      at(T.x0 + w, 0.2, z0),
      at(T.x0 + w, 0.2, z1),
      at(T.x0, 0.2, z1),
    ];
    const soil = { ...OUT, wrap: undefined, dither: 0 };
    this.paths = {
      classic: add(this.group, img, flat, soil),
      mood: add(
        this.group,
        memoOf(img, 'ambiente', () => moodGround(img, 7)),
        flat,
        soil,
      ),
    };
    for (const p of T.parcelas) {
      const g = new Group();
      this.group.add(g);
      this.plots.push({ g, x0: p.x0, x1: p.x1 });
      for (const c of p.cosas) {
        const art = cosaArt(c);
        const wind = WEEDS.has(c.tipo);
        const k = scaleAt(c.z);
        const hw = art.w / (wind ? GRASS_FRAMES : 1) / k / 2;
        const h = art.h / k;
        const m = add(
          g,
          art,
          [at(c.x - hw, 0, c.z), at(c.x + hw, 0, c.z), at(c.x + hw, h, c.z), at(c.x - hw, h, c.z)],
          wind ? { ...OUT, frames: GRASS_FRAMES } : OUT,
        );
        if (wind) this.weeds.push({ m, x: c.x, seed: Math.abs(c.x * 0.37) % 1 });
      }
      for (const [i, r] of p.cuerdas.entries()) {
        const side = r.x0 === r.x1;
        const len = Math.round(side ? r.z1 - r.z0 : (r.x1 - r.x0) * scaleAt(r.z0));
        const seed = i + (Math.round(p.x0 / CELL_W) % 3) * 3;
        const rope = memo(`terreno:cuerda${len}${r.caida}${seed}`, () =>
          ropeArt(len, r.caida, seed),
        );
        // Atada al nudo de las estacas.
        const [ka, kb] = [scaleAt(r.z0), scaleAt(r.z1)];
        const top = (k: number) => (POST_H + 2 - 6) / k;
        const low = (k: number) => (r.caida ? 0 : top(k) - rope.h / k);
        const dz = side ? 0 : 0.3;
        add(
          g,
          rope,
          [
            at(r.x0, low(ka), r.z0 - dz),
            at(r.x1, low(kb), r.z1 - dz),
            at(r.x1, top(kb), r.z1 - dz),
            at(r.x0, top(ka), r.z0 - dz),
          ],
          { ...OUT, side: DoubleSide },
        );
      }
    }
  }

  dispose(): void {
    this.look.dispose();
  }
}
