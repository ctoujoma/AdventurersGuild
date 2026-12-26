/**
 * Obras maestras: el acabado del nivel más alto (el 5) de las salas grandes. Hasta el 4, el
 * material lo pone la planta (yeso, madera, piedra o cueva: ver `acabados.ts`); aquí ya no: cada
 * sala tiene su propia arquitectura, esté en la planta que esté, para que se la reconozca de
 * lejos. La cocina, una galería de arcos con azulejo pintado; el dormitorio, un cielo de
 * estrellas; la bodega, una nave de arcos apuntados llena de barricas; la cámara del tesoro, de
 * lapislázuli y oro; la sala de armas, la de los campeones, con su friso de guerreros; la galería
 * de tiro, un bosque pintado entre troncos labrados; y la biblioteca, un muro de libros bajo un
 * cielo de constelaciones.
 *
 * El color del pintor va en lo que más se ve de cada una (`tone`): el azulejo, el cielo, las
 * telas, el lapislázuli… Por eso estas salas no llevan además la cenefa pintada (ver `bandRamp`).
 */
import { P, type Ramp } from '../../../art/palette';
import { PixelBuffer, bayer, rampAt } from '../../../art/pixel';
import type { Room } from '../../../core/model';
import type { RoomType } from '../../../data/rooms';
import { TINTS, type TintId } from '../../../data/custom';
import { beam, planksV, plaster, stoneWall } from '../../paint';
import { ROOM_H, PITCH } from '../layout';
import { BACK } from '../view3d';
import { frame, goldCornice, goldPanels } from './acabados';
import { WIN_HALF, cellsOf } from './kit';
import { cloth, type Cloth } from './tintes';

const DARK: Ramp = [P.black, P.plum, P.bark, P.rust];
/** Piedra clara de columnas y arcos (de la sombra a la luz). */
const PALE: Ramp = [P.steel, P.fog, P.mist, P.white];
/** Arenisca de la nave de la bodega. */
const SANDY: Ramp = [P.cocoa, P.clay, P.tan, P.sand];
const GILT: Ramp = [P.rust, P.amber, P.gold, P.lemon];

/** El color de la casa de cada sala (el que lleva si no la han pintado). */
const HOUSE: Partial<Record<RoomType, TintId>> = {
  cocina: 'mar',
  dormitorio: 'mar',
  bodega: 'vino',
  tesoro: 'mar',
  armas: 'vino',
  tiro: 'bosque',
  biblioteca: 'morado',
};
/** Los cuatro tonos de la sala: los del tema elegido o los de la casa. */
export const tone = (room: Room): Cloth => cloth(room, TINTS[HOUSE[room.type] ?? 'vino'].ramp);

/** Lo que tiene pintado cada una: la pared del fondo, las de los lados y el suelo. */
interface Finish {
  wall(b: PixelBuffer, room: Room, wain: number, seed: string): void;
  /** Un tramo de pared de lado, de `yt` (techo) a `yb` (suelo): se ve de canto, solo franjas. */
  side(b: PixelBuffer, yt: number, yb: number, room: Room, seed: string): void;
  floor(b: PixelBuffer, room: Room): void;
}

/** Si la sala lleva ya su acabado de obra maestra. */
export const masterwork = (room: Room): Finish | undefined =>
  room.level >= 5 ? FINISH[room.type] : undefined;

export function masterSide(b: PixelBuffer, room: Room, seed: string) {
  const f = masterwork(room);
  for (let k = 0; f && k * PITCH < b.h; k++) {
    const yb = b.h - k * PITCH;
    f.side(b, yb - ROOM_H, yb, room, `${seed}${k}`);
  }
}

// ---------- Lo común: tramos, arcos, columnas ----------

/** Un número fijo por píxel, de 0 a 1 (sin rayas ni dibujos: el azar de las hojas y las motas). */
function speck(x: number, y: number): number {
  let h = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return ((h >>> 0) % 9973) / 9973;
}

/** De píxeles del fondo a los de las paredes de los lados. */
const side = (v: number) => Math.round(v / BACK);

interface Bay {
  x0: number;
  x1: number;
  /** El de una ventana (o donde iría). */
  win: boolean;
}

/**
 * Los tramos de la arquitectura en la pared del fondo: uno por ventana, centrado en ella, y los
 * de entre medias, partidos en dos si son anchos. Los arcos y las columnas van en sus límites:
 * así nunca cae una columna en una ventana.
 */
export function baysOf(room: Room, bw: number): Bay[] {
  const half = Math.round(WIN_HALF * BACK) + 4;
  const wins = cellsOf(room, bw / BACK).map((c) => Math.round(c.win * BACK));
  const out: Bay[] = [];
  const wide = (x0: number, x1: number) => {
    const n = Math.max(1, Math.round((x1 - x0) / 36));
    for (let k = 0; k < n; k++)
      out.push({
        x0: Math.round(x0 + ((x1 - x0) * k) / n),
        x1: Math.round(x0 + ((x1 - x0) * (k + 1)) / n),
        win: false,
      });
  };
  let x = 0;
  for (const c of wins) {
    wide(x, c - half);
    out.push({ x0: c - half, x1: c + half, win: true });
    x = c + half;
  }
  if (bw - x > 3) out.push({ x0: x, x1: bw, win: false });
  return out;
}

/** Alto del intradós de un arco (fila) en la columna `x`: de medio punto o apuntado. */
function crown(x: number, x0: number, x1: number, spring: number, rise: number, pointed: boolean) {
  const cx = (x0 + x1 - 1) / 2;
  const r = (x1 - x0) / 2;
  const t = Math.min(1, Math.abs(x - cx) / r);
  const k = pointed ? (1 - t ** 1.35) ** 0.8 : Math.sqrt(1 - t * t);
  return Math.round(spring - rise * k);
}

/**
 * Una arquería: en cada tramo, un arco que arranca en `spring` y sube `rise`; encima de los
 * arcos, las enjutas (`fill`), y su rosca, de `ring` filas, con dovelas de dos tonos.
 */
function arcade(
  b: PixelBuffer,
  bays: Bay[],
  o: {
    top: number;
    spring: number;
    rise: number;
    ring: number;
    pointed?: boolean;
    fill: (x: number, y: number) => string;
    stone: (k: number) => string;
    edge: string;
  },
) {
  for (const { x0, x1 } of bays) {
    if (x1 - x0 < 14) {
      // Un tramo de nada (el del rincón): macizo hasta el arranque.
      for (let y = o.top; y < o.spring; y++)
        for (let x = x0; x < x1; x++) b.set(x, y, o.fill(x, y));
      continue;
    }
    const cx = (x0 + x1 - 1) / 2;
    for (let x = x0; x < x1; x++) {
      const y1 = crown(x, x0, x1, o.spring, o.rise, !!o.pointed);
      for (let y = o.top; y < y1; y++) {
        // La rosca: lo que cae a menos de `ring` del intradós, medido hacia fuera del arco.
        const near =
          y >= y1 - o.ring ||
          y >=
            crown(x < cx ? x + o.ring - 1 : x - o.ring + 1, x0, x1, o.spring, o.rise, !!o.pointed);
        const a = Math.atan2(o.spring + 4 - y, x - cx);
        b.level = near ? 3 : 1;
        b.set(x, y, near ? o.stone(Math.floor((a / Math.PI) * 18 + 100)) : o.fill(x, y));
      }
      b.level = 0;
      if (y1 < o.spring) b.set(x, y1, o.edge);
    }
  }
  b.level = 0;
}

/** Una columna de 5 con capitel y basa (centro en `x`), de `y0` a `y1`. */
function column(b: PixelBuffer, x: number, y0: number, y1: number, [d, m, l, h]: Ramp, cap: Ramp) {
  b.level = 5;
  b.rect(x - 2, y0, 5, y1 - y0, m!);
  b.vline(x - 2, y0, y1 - y0, l!);
  b.vline(x - 1, y0, y1 - y0, h!);
  b.vline(x + 2, y0, y1 - y0, d!);
  for (const y of [y0, y1 - 3]) {
    b.rect(x - 3, y, 7, 3, cap[1]!);
    b.hline(x - 3, y, 7, cap[2]!);
    b.set(x - 2, y, cap[3]!);
    b.hline(x - 3, y + 2, 7, cap[0]!);
  }
  b.level = 0;
}

/** Los límites entre tramos (donde van las columnas), sin los que se pegan a otro. */
const edgesOf = (bays: Bay[]) => bays.slice(1).map((s) => s.x0);

/** Dibuja un mapa de letras (cada letra, un color; lo demás, hueco) con la esquina en `x, y`. */
export function stamp(
  b: PixelBuffer,
  x: number,
  y: number,
  rows: readonly string[],
  key: Readonly<Record<string, string>>,
  flip = false,
) {
  rows.forEach((r, j) => {
    for (let i = 0; i < r.length; i++) {
      const c = key[r[flip ? r.length - 1 - i : i]!];
      if (c) b.set(x + i, y + j, c);
    }
  });
}

// ---------- La cocina: azulejo pintado y arcos encalados ----------

/** Un cuarto del azulejo (los otros tres, en espejo): una flor con su corona y las esquinas. */
const TALAVERA = [
  'yybb.b.d',
  'ybb..bb.',
  'bb.l..b.',
  'b.lyl..b',
  '...l.b..',
  'bb..b.bb',
  '.bb..byy',
  'd..b.byd',
];

/** Azulejo pintado: piezas de 8 que, de cuatro en cuatro, hacen la flor entera. */
function talavera(b: PixelBuffer, y0: number, y1: number, w: number, [, m, l]: Cloth, x0 = 0) {
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x0 + w; x++) {
      const tx = (x - x0) % 16;
      const ty = (y - y0) % 16;
      const qx = tx < 8 ? 7 - tx : tx - 8;
      const qy = ty < 8 ? 7 - ty : ty - 8;
      const k = TALAVERA[qy]![qx]!;
      b.set(
        x,
        y,
        k === 'y' ? P.gold : k === 'b' ? m : k === 'l' ? l : k === 'd' ? P.navy : P.white,
      );
    }
}

/** Azulejo blanco liso, con su llaga y una florecilla suelta cada tanto. */
function whiteTile(b: PixelBuffer, y0: number, y1: number, w: number, [, m, l]: Cloth) {
  for (let y = y0; y < y1; y++)
    for (let x = 0; x < w; x++) {
      const tx = x % 8;
      const ty = (y - y0) % 6;
      b.set(x, y, tx === 0 || ty === 0 ? P.mist : P.white);
      const flower = (Math.floor(x / 8) + Math.floor((y - y0) / 6) * 2) % 4 === 0;
      if (flower && tx === 4 && ty === 3) b.set(x, y, P.gold);
      else if (flower && Math.abs(tx - 4) + Math.abs(ty - 3) === 1) b.set(x, y, tx === 4 ? m : l);
    }
}

/** Guirnalda de limones y hojas que cuelga entre dos puntos. */
function lemons(b: PixelBuffer, x0: number, x1: number, y: number, dip: number) {
  for (let x = x0; x < x1; x++) {
    const s = (x - x0) / (x1 - x0 - 1);
    const yy = y + Math.round(4 * dip * s * (1 - s));
    b.set(x, yy, P.forest);
    if (x % 2) b.set(x, yy + 1, P.leaf);
    if (x % 3 === 0) b.set(x, yy - 1, P.leaf);
    if ((x - x0) % 9 === 4) {
      b.rect(x - 1, yy + 1, 3, 3, P.gold);
      b.set(x - 1, yy + 1, P.lemon);
      b.set(x, yy + 1, P.lemon);
      b.set(x, yy + 4, P.amber);
      b.set(x + 1, yy, P.lime);
    }
  }
}

const cocina: Finish = {
  wall(b, room, wain, seed) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    plaster(b, 0, 0, bw, rail, seed, [P.skinS, P.skin, P.sand, P.white, P.white]);
    // Los arcos encalados, con las dovelas de azulejo: blanca y de color.
    arcade(b, bays, {
      top: 3,
      spring: 20,
      rise: 13,
      ring: 3,
      fill: (x, y) => (y < 5 ? P.mist : (x * 7 + y * 13) % 41 === 0 ? P.mist : P.white),
      stone: (k) => (k % 2 ? c[1] : P.white),
      edge: P.skinS,
    });
    whiteTile(b, 39, rail, bw, c);
    // La cenefa pintada, entre dos filetes amarillos.
    talavera(b, 39, 47, bw, c);
    for (const y of [38, 47]) {
      b.hline(0, y, bw, P.gold);
      b.hline(0, y + 1, bw, c[0]);
    }
    talavera(b, rail, b.h, bw, c);
    b.hline(0, rail - 1, bw, P.gold);
    b.hline(0, rail, bw, c[0]);
    for (const x of edgesOf(bays)) column(b, x, 18, rail - 1, PALE, [c[0], c[1], c[2], P.white]);
    for (const s of bays) if (!s.win && s.x1 - s.x0 > 20) lemons(b, s.x0 + 5, s.x1 - 4, 9, 4);
  },
  side(b, yt, yb, room, seed) {
    const c = tone(room);
    plaster(b, 0, yt, b.w, ROOM_H, seed, [P.skinS, P.skin, P.sand, P.white, P.white]);
    const y = yt + side(38);
    b.rect(0, y, b.w, yb - y, P.white);
    for (let x = 0; x < b.w; x += 10) b.vline(x, y, yb - y, P.mist);
    for (let j = y; j < yb; j += 8) b.hline(0, j, b.w, P.mist);
    for (const [y0, k] of [
      [y, 12],
      [yb - 18, 18],
    ] as const) {
      b.rect(0, y0, b.w, k, c[1]);
      b.hline(0, y0, b.w, P.gold);
      b.hline(0, y0 + 1, b.w, c[0]);
      for (let x = 4; x < b.w; x += 10) {
        b.rect(x, y0 + k / 2 - 1, 4, 3, P.white);
        b.set(x + 1, y0 + k / 2, P.gold);
      }
      b.hline(0, y0 + k - 1, b.w, c[0]);
    }
  },
  floor(b, room) {
    // Octógonos de barro claro con su taco de color en cada cruce.
    const c = tone(room);
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const tx = x % 12;
        const ty = y % 6;
        const d = Math.min(tx, 12 - tx) + 2 * Math.min(ty, 6 - ty);
        const lit = (Math.floor(x / 12) + Math.floor(y / 6)) % 2 === 0;
        b.set(
          x,
          y,
          d < 3
            ? d < 1
              ? c[2]
              : c[1]
            : d === 3 || tx === 0 || ty === 0
              ? P.rust
              : lit
                ? P.sand
                : P.tan,
        );
      }
    frame(b, b.w, b.h, c[0], P.gold);
  },
};

// ---------- El dormitorio: el cielo de estrellas ----------

/** Constelaciones: puntos (dentro de 24 × 16) y los trazos que los unen. */
const SIGNS: { at: [number, number][]; lines: [number, number][] }[] = [
  // El carro.
  {
    at: [
      [0, 4],
      [5, 2],
      [10, 4],
      [14, 7],
      [21, 6],
      [20, 13],
      [13, 13],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ],
  },
  // La jarra.
  {
    at: [
      [3, 1],
      [13, 1],
      [14, 13],
      [4, 13],
      [19, 4],
      [18, 10],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [1, 4],
      [4, 5],
      [5, 2],
    ],
  },
  // El dragón.
  {
    at: [
      [1, 12],
      [5, 7],
      [10, 9],
      [13, 4],
      [18, 6],
      [22, 1],
      [17, 13],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [2, 6],
    ],
  },
];

/** Una constelación de oro: los trazos punteados y las estrellas en los cruces. */
export function sign(b: PixelBuffer, x: number, y: number, k: number, ink: string = P.amber) {
  const { at, lines } = SIGNS[k % SIGNS.length]!;
  for (const [i, j] of lines) {
    const [ax, ay] = at[i]!;
    const [bx, by] = at[j]!;
    const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let s = 1; s < n; s++)
      if (s % 2)
        b.set(
          x + Math.round(ax + ((bx - ax) * s) / n),
          y + Math.round(ay + ((by - ay) * s) / n),
          ink,
        );
  }
  at.forEach(([sx, sy], i) => star(b, x + sx, y + sy, i % 3 === 0));
}

/** Una estrella: un punto o, si es grande, con sus cuatro puntas. */
function star(b: PixelBuffer, x: number, y: number, big: boolean) {
  b.set(x, y, big ? P.white : P.lemon);
  if (!big) return;
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const)
    b.set(x + dx, y + dy, P.gold);
}

/** El cielo pintado, de `y0` a `y1`: de la noche cerrada arriba a la claridad del horizonte. */
function nightSky(b: PixelBuffer, y0: number, y1: number, ramp: Ramp) {
  for (let y = y0; y < y1; y++)
    for (let x = 0; x < b.w; x++) {
      const t = (y - y0) / (y1 - y0);
      b.set(x, y, rampAt(ramp, t * 0.95, x, y, 0.9));
      // Polvo de estrellas, más arriba que abajo.
      const h = speck(x, y);
      if (h < 0.016 * (1.1 - t)) b.set(x, y, h < 0.006 ? P.white : P.fog);
    }
}

/** La luna en cuarto, de oro. */
export function moon(b: PixelBuffer, cx: number, cy: number, r: number) {
  b.ellipse(cx, cy, r, r, (x, y) => {
    const inner = Math.hypot(x + 0.5 - cx - r * 0.55, y + 0.5 - cy + r * 0.25) < r * 0.85;
    return inner ? b.get(x, y) : x < cx - r * 0.45 ? P.lemon : P.gold;
  });
}

/** Festones de tela de lado a lado bajo la viga, con sus borlas. */
function swags(b: PixelBuffer, y: number, xs: number[], [d, m, l, h]: Cloth, drop = 7) {
  for (let k = 0; k + 1 < xs.length; k++) {
    const [x0, x1] = [xs[k]!, xs[k + 1]!];
    const w = x1 - x0;
    for (let x = x0; x < x1; x++) {
      const s = (x - x0) / Math.max(1, w - 1);
      const dip = Math.round(2 + 4 * (drop - 2) * s * (1 - s));
      for (let j = 0; j < dip; j++) {
        // Los pliegues siguen la curva: bandas claras y oscuras.
        const u = dip > 1 ? j / (dip - 1) : 0;
        b.set(x, y + j, j === 0 ? d : u > 0.86 ? h : u > 0.6 ? l : u > 0.45 ? d : u > 0.2 ? l : m);
      }
      b.set(x, y + dip, P.gold);
    }
  }
  for (const x of xs) {
    if (x <= 0 || x >= b.w - 1) continue;
    b.rect(x - 1, y, 3, 6, l);
    b.vline(x + 1, y, 6, d);
    b.hline(x - 1, y + 6, 3, P.gold);
    b.vline(x, y + 7, 2, P.amber);
  }
}

const dormitorio: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    nightSky(b, 3, rail - 3, [P.black, P.navy, c[0], c[1]]);
    // Montes a lo lejos, sobre el listón: dos sierras, la de atrás más clara.
    for (let x = 0; x < bw; x++) {
      const far = Math.round(7 + Math.sin(x * 0.11) * 3 + Math.sin(x * 0.29 + 1) * 2);
      const near = Math.round(4 + Math.sin(x * 0.17 + 2) * 2 + Math.sin(x * 0.41) * 1.4);
      b.vline(x, rail - 3 - far, far, P.slate);
      b.vline(x, rail - 3 - near, near, P.navy);
    }
    let k = 0;
    for (const s of bays) {
      if (s.win || s.x1 - s.x0 < 26) continue;
      const mid = Math.round((s.x0 + s.x1) / 2);
      if (k % 2 === 0 && s.x1 - s.x0 > 40) moon(b, s.x0 + 9, 20, 5);
      sign(b, mid - (s.x1 - s.x0 > 40 ? 5 : 12), 14, k++);
    }
    // Paneles pintados del color, con su filete de oro.
    painted(b, rail - 3, bw, wain + 3, c);
    for (const x of edgesOf(bays))
      column(b, x, 6, rail - 2, [P.steel, P.mist, P.white, P.white], GILT);
    goldCornice(b, 2, bw);
    swags(b, 6, [0, ...edgesOf(bays), bw], c, 6);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    const y = yb - 21;
    for (let j = yt; j < y; j++)
      for (let x = 0; x < b.w; x++)
        b.set(x, j, rampAt([P.black, P.navy, c[0], c[1]], ((j - yt) / (y - yt)) * 0.95, x, j, 0.8));
    for (let k = 0; k < 14; k++)
      star(b, (k * 23 + 7) % b.w, yt + 16 + ((k * 17) % 44), k % 4 === 0);
    b.rect(0, yt + 6, b.w, 7, c[1]);
    b.hline(0, yt + 6, b.w, c[2]);
    b.hline(0, yt + 13, b.w, P.gold);
    goldCornice(b, yt + 2, b.w);
    dado(b, y, yb, c);
  },
  floor(b) {
    // Tarima oscura con estrellas de taracea.
    planksV(b, 0, 0, b.w, b.h, 'estrellas', [P.black, P.plum, P.bark, P.umber], 6);
    for (let y = 5; y < b.h - 3; y += 6)
      for (let x = 10 + ((y - 5) % 12 ? 12 : 0); x < b.w - 6; x += 24) {
        b.hline(x - 2, y, 5, P.amber);
        b.vline(x, y - 1, 3, P.amber);
        b.set(x, y, P.lemon);
      }
    frame(b, b.w, b.h, P.black, P.gold);
  },
};

/** Zócalo de paneles pintados del color de la sala, con su filete de oro. */
function painted(b: PixelBuffer, y0: number, w: number, h: number, [d, m, l]: Cloth) {
  b.rect(0, y0, w, h, m);
  b.level = 2;
  b.hline(0, y0, w, P.lemon);
  b.hline(0, y0 + 1, w, P.gold);
  b.hline(0, y0 + 2, w, d);
  b.level = 0;
  for (let x = 2; x + 14 <= w; x += 18) {
    const [py, ph] = [y0 + 4, h - 6];
    b.rect(x, py, 14, ph, d);
    b.hline(x + 1, py + ph - 1, 13, l);
    b.vline(x + 13, py + 1, ph - 1, l);
    b.rect(x + 2, py + 2, 10, ph - 4, m);
    b.hline(x + 2, py + 1, 10, P.gold);
    b.hline(x + 2, py + ph - 2, 10, P.amber);
    b.vline(x + 1, py + 2, ph - 4, P.gold);
    b.vline(x + 12, py + 2, ph - 4, P.amber);
  }
}

/** El mismo zócalo visto de canto: liso, con sus filetes. */
function dado(b: PixelBuffer, y0: number, y1: number, [d, m, l]: readonly string[]) {
  b.rect(0, y0, b.w, y1 - y0, m!);
  b.hline(0, y0, b.w, P.lemon);
  b.hline(0, y0 + 1, b.w, P.gold);
  b.hline(0, y0 + 2, b.w, d!);
  b.hline(0, y0 + 5, b.w, P.amber);
  b.hline(0, y1 - 3, b.w, P.amber);
  b.hline(0, y1 - 1, b.w, d!);
  b.hline(0, y0 + 3, b.w, l!);
}

// ---------- La bodega: la nave del vino ----------

/** La testa de una barrica vista de frente, de radio `r`: aros, duelas y su tapón. */
function caskHead(b: PixelBuffer, cx: number, cy: number, r: number, hot: string) {
  b.ellipse(cx, cy, r, r, (x, y, d) => {
    if (d > 0.72) return x + y < cx + cy - 1 ? P.steel : P.slate;
    return (x - Math.floor(cx)) % 3 === 0 ? P.bark : x + y < cx + cy ? P.oak : P.rust;
  });
  b.set(Math.floor(cx), Math.floor(cy), hot);
}

/** Racimos y pámpanos: una hoja y un racimo cada tanto, a lo largo de una línea. */
function vine(b: PixelBuffer, x0: number, x1: number, y: (x: number) => number) {
  for (let x = x0; x < x1; x++) {
    const yy = y(x);
    b.set(x, yy, P.umber);
    const k = (x - x0) % 10;
    if (k === 2 || k === 3) {
      b.vline(x, yy - 2, 2, P.leaf);
      b.set(x, yy + 1, P.forest);
    }
    if (k === 4) b.set(x, yy - 1, P.lime);
    if (k === 7) {
      b.rect(x - 1, yy + 1, 3, 2, P.grape);
      b.set(x - 1, yy + 1, P.rose);
      b.set(x, yy + 3, P.grape);
    }
  }
}

const bodega: Finish = {
  wall(b, room, wain, seed) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    // El fondo de cada arco: penumbra y barricas apiladas hasta donde se pierden.
    b.rect(0, 0, bw, b.h, P.black);
    for (const s of bays) {
      const r = 6;
      for (let j = 0, y = rail + 3; y > 14; j++, y -= 10)
        for (let x = s.x0 + 6 + (j % 2) * 6; x < s.x1 + 4; x += 12)
          caskHead(b, x, y, r, y > 40 ? P.amber : P.rust);
    }
    // Cuanto más arriba, más oscuro.
    for (let y = 8; y < 36; y++)
      for (let x = 0; x < bw; x++) if (bayer(x, y) < (36 - y) / 30) b.set(x, y, P.black);
    stoneWall(b, 0, rail, bw, wain, `${seed}z`, {
      ramp: [P.plum, P.umber, P.cocoa, P.clay, P.tan],
      bw: 14,
      bh: 7,
    });
    b.hline(0, rail, bw, P.tan);
    b.hline(0, rail + 1, bw, P.umber);
    arcade(b, bays, {
      top: 3,
      spring: 32,
      rise: 24,
      ring: 3,
      pointed: true,
      fill: (x, y) =>
        y % 4 === 0 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0
          ? P.plum
          : speck(x >> 2, y >> 2) < 0.3
            ? P.rust
            : P.umber,
      stone: (k) => (k % 3 ? P.sand : P.tan),
      edge: P.rust,
    });
    // Haces de tres columnillas, con el capitel de hojas doradas.
    for (const x of edgesOf(bays)) {
      column(b, x, 30, b.h - 1, SANDY, GILT);
      b.vline(x, 34, b.h - 40, P.umber);
    }
    // En la clave de cada arco ancho, el escudete del color de la sala; por las enjutas, la vid.
    for (const s of bays) {
      if (s.x1 - s.x0 < 20) continue;
      const cx = Math.round((s.x0 + s.x1) / 2) - 1;
      b.rect(cx - 2, 4, 5, 5, c[2]);
      b.vline(cx + 2, 4, 5, c[1]);
      b.hline(cx - 1, 9, 3, c[1]);
      b.set(cx, 10, c[0]);
      b.set(cx, 6, P.gold);
    }
    for (const x of [...edgesOf(bays)])
      vine(b, Math.max(0, x - 9), Math.min(bw, x + 10), (q) =>
        Math.round(20 - Math.abs(q - x) * 1.1),
      );
    beam(b, 0, 0, bw, 3, DARK);
  },
  side(b, yt, yb, _room, seed) {
    stoneWall(b, 0, yt, b.w, ROOM_H, seed, {
      ramp: [P.ebony, P.plum, P.umber, P.rust, P.cocoa],
      bw: 10,
      bh: 5,
    });
    // Medias columnas de los nervios y la imposta.
    for (const x of [8, 34]) {
      b.rect(x, yt, 6, ROOM_H, P.tan);
      b.vline(x + 1, yt, ROOM_H, P.sand);
      b.vline(x + 5, yt, ROOM_H, P.cocoa);
      b.rect(x - 1, yt + side(30), 8, 4, P.gold);
      b.hline(x - 1, yt + side(30) + 3, 8, P.rust);
    }
    b.hline(0, yb - 18, b.w, P.tan);
    b.hline(0, yb - 17, b.w, P.umber);
  },
  floor(b) {
    // Losas de arenisca con una vid de taracea a lo largo.
    stoneWall(b, 0, 0, b.w, b.h, 'nave', {
      ramp: [P.plum, P.umber, P.cocoa, P.clay, P.clay],
      bw: 14,
      bh: 5,
    });
    const y = (x: number) => Math.round(b.h / 2 + Math.sin(x * 0.22) * 2);
    for (let x = 6; x < b.w - 6; x++) {
      b.set(x, y(x), P.plum);
      if (x % 14 === 4) {
        b.hline(x, y(x) - 2, 3, P.forest);
        b.hline(x + 1, y(x) - 3, 2, P.leaf);
      }
      if (x % 14 === 10) {
        b.hline(x - 1, y(x) + 1, 4, P.wine);
        b.hline(x, y(x) + 2, 2, P.grape);
      }
    }
    frame(b, b.w, b.h, P.plum, P.tan);
  },
};

// ---------- La cámara del tesoro: lapislázuli y oro ----------

/** Lapislázuli pulido: azul con nubes, vetas de oro y motas. */
function lapis(b: PixelBuffer, x0: number, y0: number, w: number, h: number, [d, m, l]: Cloth) {
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const X = x0 + x;
      const n = Math.sin(X * 0.21 + y * 0.13) + Math.sin(X * 0.09 - y * 0.27 + 2);
      const v = Math.sin(X * 0.16 + y * 0.34 + Math.sin(X * 0.07) * 3);
      const k = Math.floor(speck(X, y) * 211);
      let c: string = n > 0.7 ? m : n > -0.5 ? (bayer(X, y) < (n + 0.5) / 1.2 ? m : d) : d;
      if (Math.abs(v) < 0.05 && speck(X >> 2, (y0 + y) >> 2) < 0.45) c = P.amber;
      if (k === 0) c = P.gold;
      else if (k === 1) c = l;
      b.set(X, y0 + y, c);
    }
}

/** Una gema engastada en oro (5 × 5). */
export function gem(b: PixelBuffer, x: number, y: number, [d, m, l]: readonly string[]) {
  b.rect(x + 1, y, 3, 5, P.gold);
  b.rect(x, y + 1, 5, 3, P.gold);
  b.set(x + 1, y, P.lemon);
  b.set(x + 3, y + 4, P.amber);
  b.set(x + 4, y + 3, P.amber);
  b.rect(x + 1, y + 1, 3, 3, m!);
  b.set(x + 1, y + 1, l!);
  b.set(x + 3, y + 3, d!);
}
const RUBY = [P.wine, P.red, P.coral];
const EMERALD = [P.forest, P.leaf, P.lime];

const tesoro: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    lapis(b, 0, 0, bw, rail, c);
    // Cada tramo, una losa enmarcada en oro con gemas en las esquinas de arriba.
    b.level = 2;
    for (const s of bays) {
      const w = s.x1 - s.x0;
      if (w < 16) continue;
      const [x0, x1] = [s.x0 + 5, s.x1 - 5];
      for (const y of [12, rail - 6]) {
        b.hline(x0, y, x1 - x0, P.gold);
        b.hline(x0, y + 1, x1 - x0, P.rust);
      }
      b.vline(x0, 12, rail - 17, P.gold);
      b.vline(x1 - 1, 12, rail - 17, P.amber);
      for (const x of [x0 + 2, x1 - 5]) {
        b.set(x + 1, 15, P.gold);
        b.hline(x, 16, 3, P.gold);
        b.set(x + 1, 17, P.gold);
      }
    }
    b.level = 0;
    // El zócalo, de mármol negro con vetas y la moldura de oro.
    for (let y = rail - 3; y < b.h; y++)
      for (let x = 0; x < bw; x++) {
        const vein = (x + y * 2) % 19 === 0 || (x * 2 - y + 90) % 31 === 0;
        b.set(x, y, x % 24 === 0 ? P.ebony : vein ? P.slate : P.black);
      }
    b.hline(0, rail - 3, bw, P.lemon);
    b.hline(0, rail - 2, bw, P.gold);
    b.hline(0, rail - 1, bw, P.rust);
    b.hline(0, b.h - 4, bw, P.amber);
    // Columnas de oro macizo y, en la cornisa, rubíes y esmeraldas engastados.
    for (const x of edgesOf(bays)) column(b, x, 9, rail - 2, GILT, GILT);
    goldCornice(b, 3, bw);
    b.rect(0, 7, bw, 3, P.rust);
    b.hline(0, 9, bw, P.gold);
    for (let x = 6, k = 0; x < bw - 5; x += 14, k++) gem(b, x, 4, k % 2 ? EMERALD : RUBY);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    lapis(b, 0, yt, b.w, ROOM_H, c);
    goldCornice(b, yt + side(3), b.w);
    b.hline(0, yt + side(9), b.w, P.gold);
    for (const x of [6, 32]) {
      b.rect(x, yt + 12, 6, ROOM_H - 30, P.gold);
      b.vline(x + 1, yt + 12, ROOM_H - 30, P.lemon);
      b.vline(x + 5, yt + 12, ROOM_H - 30, P.rust);
    }
    dado(b, yb - 21, yb, [P.ebony, P.black, P.navy]);
  },
  floor(b, room) {
    // Mármol negro con una red de oro y, en cada cuadro, una losa del color.
    const c = tone(room);
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const u = (x + y * 2) % 20;
        const v = (x - y * 2 + 400) % 20;
        const e = Math.min(u, v);
        const in2 = u > 4 && u < 16 && v > 4 && v < 16;
        b.set(
          x,
          y,
          e === 0 ? P.amber : in2 ? ((u + v) % 7 === 0 ? c[2] : c[1]) : e < 2 ? P.black : P.navy,
        );
      }
    frame(b, b.w, b.h, P.black, P.gold);
  },
};

// ---------- La sala de armas: la de los campeones ----------

/** Un guerrero del friso (8 × 9), en relieve de piedra: con lanza, a caballo, con espada… */
const FRIEZE = [
  [
    '.h....s.',
    '.hh...s.',
    '..mm..s.',
    '.mhhm.s.',
    'mmhhmms.',
    '..hm..s.',
    '..mm..s.',
    '.mh.m.s.',
    '.m...ms.',
  ],
  [
    '...hh...',
    '...hm...',
    '.s.mm...',
    '.shhhm..',
    '.smhhmoo',
    '..s.hmoo',
    '...mm.o.',
    '..mh.m..',
    '..m..m..',
  ],
  [
    '.....hh.',
    '.hh..hm.',
    'hhhh.mm.',
    '.mhhhhhm',
    '..mhhhhm',
    '..mmhhmm',
    '..m.m.mm',
    '..m.m..m',
    '.m..m..m',
  ],
  [
    '..hh...s',
    '..hm..s.',
    '..mm.s..',
    '.mhhms..',
    'omhhm...',
    'oohhm...',
    'o.mm....',
    '.mh.m...',
    '.m...m..',
  ],
];

const armas: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    const dadoY = rail - 3;
    // Terciopelo del color, con pliegues verticales que caen de la barra de oro.
    for (let y = 18; y < dadoY; y++)
      for (let x = 0; x < bw; x++) {
        const f = x % 7;
        const deep = y < 22 && f > 1;
        b.set(
          x,
          y,
          deep ? c[0] : f === 0 ? c[0] : f === 1 ? c[2] : f === 2 ? c[1] : f === 5 ? c[0] : c[1],
        );
        if (y === dadoY - 3) b.set(x, y, P.gold);
        if (y === dadoY - 2) b.set(x, y, x % 2 ? P.gold : P.rust);
      }
    // El friso: guerreros en relieve sobre piedra azulada, entre dos molduras.
    b.rect(0, 3, bw, 15, P.steel);
    b.level = 2;
    for (let x = 3, k = 0; x < bw - 6; x += 11, k++)
      stamp(
        b,
        x,
        7,
        FRIEZE[(k * 3 + (k >> 2)) % 4]!,
        { h: P.white, m: P.mist, s: P.fog, o: P.fog },
        k % 2 === 1,
      );
    for (const y of [3, 16]) {
      b.hline(0, y, bw, P.white);
      b.hline(0, y + 1, bw, P.fog);
      b.hline(0, y + 2, bw, P.slate);
    }
    b.level = 0;
    b.hline(0, 19, bw, P.gold);
    b.hline(0, 20, bw, P.rust);
    goldPanels(b, dadoY, bw, wain + 3);
    b.hline(0, dadoY, bw, P.lemon);
    b.hline(0, dadoY + 1, bw, P.amber);
    for (const x of edgesOf(bays)) column(b, x, 16, b.h - 1, PALE, GILT);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    b.rect(0, yt, b.w, ROOM_H, c[1]);
    for (let x = 0; x < b.w; x += 9) {
      b.vline(x, yt, ROOM_H, c[0]);
      b.vline(x + 2, yt, ROOM_H, c[2]);
      b.vline(x + 6, yt, ROOM_H, c[0]);
    }
    b.rect(0, yt, b.w, side(18), P.steel);
    for (const y of [3, 16]) {
      b.hline(0, yt + side(y), b.w, P.white);
      b.hline(0, yt + side(y) + 1, b.w, P.fog);
    }
    b.hline(0, yt + side(19), b.w, P.gold);
    dado(b, yb - 21, yb, [P.ebony, P.umber, P.rust]);
  },
  floor(b, room) {
    // Tarima oscura con el ruedo de los duelos: arena en un óvalo con cerco de latón.
    const c = tone(room);
    planksV(b, 0, 0, b.w, b.h, 'ruedo', [P.plum, P.bark, P.rust, P.oak], 7);
    for (const cell of cellsOf(room, b.w)) {
      const cx = Math.round((cell.x0 + cell.x1) / 2);
      b.ellipse(cx, b.h / 2, 46, 12, c[0]);
      b.ellipse(cx, b.h / 2, 45, 11.4, P.gold);
      b.ellipse(cx, b.h / 2, 43, 10.6, (x, y) => (speck(x, y) < 0.13 ? P.clay : P.tan));
      b.ellipse(cx, b.h / 2, 12, 3, P.clay);
      b.ellipse(cx, b.h / 2, 11, 2.4, P.tan);
    }
    frame(b, b.w, b.h, P.plum, P.gold);
  },
};

// ---------- La galería de tiro: el bosque pintado ----------

/** Un tronco labrado con su veta, que arriba se abre en ramas (centro en `x`). */
function trunk(b: PixelBuffer, x: number, y0: number, y1: number) {
  b.level = 5;
  for (let y = y0; y < y1; y++) {
    const root = Math.max(0, y - (y1 - 5));
    const x0 = x - 2 - Math.floor(root / 2);
    const w = 5 + Math.floor(root / 2) * 2;
    b.hline(x0, y, w, P.bark);
    b.set(x0, y, P.rust);
    b.set(x0 + 1, y, (y * 3) % 7 < 4 ? P.oak : P.rust);
    b.set(x0 + w - 1, y, P.plum);
    if ((y * 5) % 11 < 3) b.set(x + 1, y, P.plum);
  }
  // Un nudo y las dos ramas.
  b.set(x, y0 + 14, P.plum);
  b.set(x + 1, y0 + 14, P.plum);
  for (const d of [-1, 1]) {
    b.line(x + d, y0 + 6, x + d * 8, y0, P.bark);
    b.line(x + d, y0 + 7, x + d * 8, y0 + 1, P.plum);
  }
  b.level = 0;
}

/** La copa: hojas a montones bajo la viga, más bajas junto a los troncos. */
function canopy(b: PixelBuffer, xs: number[], y0: number) {
  b.level = 3;
  for (let x = 0; x < b.w; x++) {
    const near = Math.min(...xs.map((q) => Math.abs(q - x)), 30);
    const depth = 4 + Math.round(Math.max(0, 9 - near * 0.55) + Math.sin(x * 0.9) * 1.2);
    for (let y = y0; y < y0 + depth; y++) {
      const k = speck(x >> 1, y) * 13;
      const low = y > y0 + depth - 3;
      b.set(x, y, k < 2 ? P.lime : k < 6 ? P.leaf : low || k < 10 ? P.forest : P.deep);
    }
  }
  b.level = 0;
}

const tiro: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    const horizon = rail - 3;
    // El mural: luz de la tarde entre los árboles, en tres planos cada vez más oscuros.
    for (let y = 3; y < horizon; y++)
      for (let x = 0; x < bw; x++)
        b.set(
          x,
          y,
          rampAt([P.forest, P.leaf, P.leaf, P.lime, P.sand, P.sand], (y - 3) / (horizon - 3), x, y),
        );
    const wood = (n: number, gap: number, w: number, color: string, floor: number, off: number) => {
      for (let i = 0; i < n; i++) {
        const x = i * gap + off + ((i * 7) % 5);
        b.rect(x, 3, w, horizon - 3, color);
        if (i % 2) b.line(x + w, 22 + (i % 3) * 4, x + w + 5, 15 + (i % 3) * 4, color);
        else b.line(x, 26, x - 5, 19, color);
      }
      for (let x = 0; x < bw; x++) {
        const k = Math.round(floor + Math.sin(x * 0.31 + off) * 1.6 + Math.sin(x * 0.83) * 1);
        b.vline(x, horizon - k, k, color);
      }
    };
    wood(Math.ceil(bw / 9), 9, 1, P.leaf, 12, 3);
    wood(Math.ceil(bw / 15), 15, 2, P.forest, 8, 8);
    wood(Math.ceil(bw / 29), 29, 3, P.deep, 4, 20);
    // Un ciervo que mira, en cada tramo ancho (en el primero y uno sí y otro no).
    bays
      .filter((s) => !s.win && s.x1 - s.x0 > 24)
      .forEach((s, k) => {
        if (k % 2 === 0) stag(b, Math.round((s.x0 + s.x1) / 2) + 2, horizon - 5);
      });
    // El zócalo de tablas del color, con flechas de latón.
    painted(b, rail - 3, bw, wain + 3, [c[0], c[1], c[2], c[3]]);
    const xs = edgesOf(bays);
    for (const x of xs) trunk(b, x, 6, b.h);
    canopy(b, xs, 3);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    for (let y = yt; y < yb; y++)
      for (let x = 0; x < b.w; x++)
        b.set(x, y, rampAt([P.deep, P.forest, P.leaf, P.lime], ((y - yt) / ROOM_H) * 0.9, x, y));
    for (const [x, w, k] of [
      [4, 6, P.deep],
      [22, 4, P.forest],
      [34, 6, P.deep],
      [50, 5, P.forest],
    ] as const)
      b.rect(x, yt, w, ROOM_H, k);
    b.rect(0, yt, b.w, 10, P.forest);
    for (let x = 0; x < b.w; x += 3) b.vline(x, yt + 8, 2 + (x % 4), P.leaf);
    dado(b, yb - 21, yb, c);
  },
  floor(b, room) {
    // Tarima clara con las marcas de la distancia en latón y una flecha de taracea.
    const c = tone(room);
    planksV(b, 0, 0, b.w, b.h, 'tiro', [P.umber, P.rust, P.oak, P.clay], 8);
    for (let x = 14; x < b.w - 6; x += 24) {
      b.vline(x, 3, b.h - 6, P.gold);
      b.vline(x + 1, 3, b.h - 6, P.rust);
    }
    for (const cell of cellsOf(room, b.w)) {
      const x = Math.round((cell.x0 + cell.x1) / 2);
      const y = Math.floor(b.h / 2);
      b.rect(x - 30, y - 3, 60, 7, c[0]);
      b.rect(x - 29, y - 2, 58, 5, c[1]);
      b.hline(x - 22, y, 42, P.gold);
      for (let k = 0; k < 3; k++) b.vline(x + 20 - k, y - k, 1 + 2 * k, P.lemon);
      for (let k = 0; k < 3; k++) {
        b.set(x - 22 + k * 2, y - 1, P.sand);
        b.set(x - 22 + k * 2, y + 1, P.sand);
      }
    }
    frame(b, b.w, b.h, P.umber, P.gold);
  },
};

/** El ciervo del mural (a contraluz), con las patas en `y`. */
function stag(b: PixelBuffer, x: number, y: number) {
  stamp(
    b,
    x - 8,
    y - 15,
    [
      'd..d.d..d.......',
      '.d.d.d.d........',
      '..dd.dd.........',
      '...ddd..........',
      '..dood..........',
      '.oodddd.........',
      '..o.ddd.........',
      '....dddddddddd..',
      '....doddddddddd.',
      '....ddddddddddd.',
      '.....dddddddddd.',
      '.....dd.....ddd.',
      '.....d.d....d.d.',
      '.....d.d....d.d.',
      '.....d.d....d.d.',
    ],
    { d: P.ebony, o: P.rust },
  );
}

// ---------- La biblioteca: el muro de libros ----------

const SPINES = [
  P.wine,
  P.ocean,
  P.forest,
  P.rust,
  P.grape,
  P.slate,
  P.clay,
  P.red,
  P.deep,
  P.amber,
];

/** Una balda de libros de `x0` a `x1` con su tabla en `y`: lomos de alto y color variados. */
export function books(b: PixelBuffer, x0: number, x1: number, y: number, h: number, seed: number) {
  b.rect(x0, y - h, x1 - x0, h, P.black);
  let x = x0 + 1;
  for (let k = seed; x < x1 - 1; k++) {
    const r = Math.floor(speck(k, 17) * 1000);
    const w = Math.min(x1 - 1 - x, 1 + (r % 3 === 0 ? 1 : 0));
    const top = h - 1 - (r % 3);
    if (r % 11 === 0) {
      x += 1;
      continue;
    }
    b.rect(x, y - top, w, top, SPINES[r % SPINES.length]!);
    if (r % 4 === 0) b.hline(x, y - top + 1, w, P.gold);
    if (r % 5 === 0) b.hline(x, y - 2, w, P.sand);
    x += w;
  }
  b.hline(x0, y, x1 - x0, P.oak);
  b.hline(x0, y + 1, x1 - x0, P.plum);
}

const biblioteca: Finish = {
  wall(b, room, wain) {
    const c = tone(room);
    const [bw, rail] = [b.w, b.h - wain];
    const bays = baysOf(room, bw);
    // Arriba, la bóveda pintada: noche del color de la sala, con su constelación y órbitas.
    nightSky(b, 3, 20, [P.black, P.navy, c[0], c[1]]);
    bays.forEach((s, k) => {
      const w = s.x1 - s.x0;
      if (s.win) return;
      if (w > 20) {
        const cx = (s.x0 + s.x1) / 2;
        for (let q = 0; q < 3; q++)
          for (let a = 0; a < 40; a++) {
            const t = Math.PI + (a / 39) * Math.PI;
            const r = 8 + q * 5;
            if ((a + q) % 2 === 0)
              b.set(
                Math.round(cx + Math.cos(t) * r),
                Math.round(21 + Math.sin(t) * r * 0.75),
                P.amber,
              );
          }
        b.ellipse(cx, 20, 3.5, 3.5, P.gold);
        b.ellipse(cx - 0.5, 19.5, 2, 2, P.lemon);
        b.set(Math.round(cx - 11), 13, P.coral);
        b.set(Math.round(cx + 9), 14, P.cyan);
        b.set(Math.round(cx + 4), 8, P.white);
      }
      // Debajo, el muro de libros hasta el zócalo.
      for (let y = 30, j = 0; y <= rail; y += 9, j++) books(b, s.x0, s.x1, y, 8, k * 40 + j * 13);
    });
    for (const s of bays) if (s.win) books(b, s.x0, s.x1, rail - 7, 8, s.x0);
    for (const s of bays) if (s.win) books(b, s.x0, s.x1, rail + 2, 8, s.x0 + 9);
    // La cornisa de las estanterías y su zócalo.
    for (const s of bays) {
      if (s.win) continue;
      b.level = 3;
      b.rect(s.x0, 20, s.x1 - s.x0, 3, P.rust);
      b.hline(s.x0, 20, s.x1 - s.x0, P.gold);
      b.hline(s.x0, 22, s.x1 - s.x0, P.plum);
      b.level = 0;
    }
    goldPanels(b, rail + 2, bw, wain - 2);
    b.hline(0, rail + 2, bw, P.gold);
    for (const x of edgesOf(bays))
      column(b, x, 18, b.h - 1, [P.black, P.bark, P.rust, P.oak], GILT);
    goldCornice(b, 2, bw);
  },
  side(b, yt, yb, room) {
    const c = tone(room);
    for (let y = yt; y < yb; y++)
      for (let x = 0; x < b.w; x++)
        b.set(x, y, rampAt([P.black, P.navy, c[0], c[1]], ((y - yt) / 30) * 0.9, x, y));
    for (let y = yt + 38, j = 0; y < yb - 14; y += 11, j++) books(b, 0, b.w, y, 9, j * 31 + 5);
    b.rect(0, yt + 25, b.w, 3, P.rust);
    b.hline(0, yt + 25, b.w, P.gold);
    goldCornice(b, yt + 2, b.w);
    dado(b, yb - 14, yb, [P.ebony, P.umber, P.rust]);
  },
  floor(b, room) {
    // Tarima casi negra con un círculo arcano de latón en cada hueco.
    const c = tone(room);
    planksV(b, 0, 0, b.w, b.h, 'arcana', [P.black, P.ebony, P.plum, P.bark], 6);
    for (const cell of cellsOf(room, b.w)) {
      const cx = Math.round((cell.x0 + cell.x1) / 2);
      const cy = b.h / 2;
      b.ellipse(cx, cy, 40, 11.5, P.gold);
      b.ellipse(cx, cy, 38.5, 10.8, c[0]);
      b.ellipse(cx, cy, 32, 8.6, P.amber);
      b.ellipse(cx, cy, 30.5, 8, c[1]);
      // La estrella de siete puntas y las runas del cerco.
      for (let k = 0; k < 7; k++) {
        const p = (q: number): [number, number] => {
          const a = (q * 6 * Math.PI) / 7 - Math.PI / 2;
          return [cx + Math.cos(a) * 29, cy + Math.sin(a) * 7.4];
        };
        b.line(...p(k), ...p(k + 1), P.gold);
      }
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8;
        b.hline(
          Math.round(cx + Math.cos(a) * 35) - 1,
          Math.round(cy + Math.sin(a) * 9.6),
          2,
          P.lemon,
        );
      }
    }
    frame(b, b.w, b.h, P.black, P.gold);
  },
};

const FINISH: Partial<Record<RoomType, Finish>> = {
  cocina,
  dormitorio,
  bodega,
  tesoro,
  armas,
  tiro,
  biblioteca,
};

// ---------- Ventanas ----------

/**
 * El marco de ventana de cada obra maestra, encima del de siempre (`x`, `y`: la esquina del
 * cristal, de 16 × 20): el remate de arriba (hasta 9 píxeles), el filete, el alféizar y, en las que
 * llevan telas, las cortinas recogidas a los lados. No toca el cristal.
 */
export function masterWindow(b: PixelBuffer, x: number, y: number, room: Room): void {
  if (!masterwork(room)) return;
  const c = tone(room);
  const [L, T, W2, H] = [x - 3, y - 3, 22, 26];
  const rim = (k: string, l: string, d: string) => {
    b.hline(L, T + H - 1, W2, k);
    b.hline(L, T, W2, l);
    b.vline(L, T, H, l);
    b.vline(L + W2 - 1, T, H, d);
  };
  const sill = (l: string, m: string, d: string) => {
    b.rect(L - 2, y + 23, W2 + 4, 3, m);
    b.hline(L - 2, y + 23, W2 + 4, l);
    b.hline(L - 2, y + 25, W2 + 4, d);
  };
  /** Media luna (la mitad de arriba de una elipse) apoyada en el marco. */
  const lune = (rx: number, ry: number, k: string) => {
    for (let i = -Math.floor(rx); i <= rx; i++)
      b.vline(
        x + 8 + i,
        T - Math.round(ry * Math.sqrt(Math.max(0, 1 - (i / rx) ** 2))),
        Math.round(ry * Math.sqrt(Math.max(0, 1 - (i / rx) ** 2))) + 1,
        k,
      );
  };
  // Las cortinas, por fuera del marco: la caída y el recogido con su lazo de oro.
  const drape = () => {
    b.rect(L - 3, T - 2, W2 + 6, 3, c[1]);
    b.hline(L - 3, T - 2, W2 + 6, P.gold);
    for (let i = 0; i < W2 + 6; i++) {
      const k = Math.round(1.4 * Math.sin(((i % 7) / 6) * Math.PI));
      b.vline(L - 3 + i, T + 1, k + 1, i % 7 < 3 ? c[2] : c[1]);
      b.set(L - 3 + i, T + 1 + k, P.gold);
    }
    for (const s of [0, 1])
      for (let j = 0; j < 22; j++) {
        const w = j < 13 ? 4 - Math.floor(j / 6) : 2 + (j > 16 ? 1 : 0);
        const X = s ? L + W2 - 1 + (3 - w) : L - 2;
        for (let i = 0; i < w; i++)
          b.set(X + i, T + 2 + j, j === 13 ? P.gold : [c[2], c[1], c[0], c[1]][(i + s) % 4]!);
      }
  };
  switch (room.type) {
    case 'cocina': {
      // Azulejo alrededor y una venera encima.
      rim(P.white, P.white, P.mist);
      for (let i = 0; i < W2; i += 3) b.set(L + i, T, c[1]);
      for (let j = 0; j < H; j += 3) {
        b.set(L, T + j, c[1]);
        b.set(L + W2 - 1, T + j, c[1]);
      }
      sill(P.white, P.mist, c[1]);
      lune(5, 4, P.gold);
      lune(3, 2, c[1]);
      b.set(x + 8, T - 1, P.white);
      // Tiestos de albahaca y geranio.
      for (const [dx, f] of [
        [1, P.red],
        [11, P.lime],
      ] as const) {
        b.rect(x + dx, y + 20, 4, 3, P.brick);
        b.hline(x + dx, y + 20, 4, P.amber);
        b.set(x + dx, y + 19, P.leaf);
        b.set(x + dx + 1, y + 18, f);
        b.set(x + dx + 2, y + 19, P.lime);
        b.set(x + dx + 3, y + 18, f);
      }
      break;
    }
    case 'dormitorio':
      rim(P.amber, P.gold, P.rust);
      drape();
      sill(P.gold, P.amber, P.rust);
      break;
    case 'biblioteca': {
      // Arco de madera labrada con un sol naciente.
      rim(P.oak, P.amber, P.rust);
      lune(11, 6, P.amber);
      lune(10, 5, c[0]);
      for (let k = 0; k < 7; k++) {
        const a = Math.PI + (k * Math.PI) / 6;
        b.line(
          x + 8,
          T,
          Math.round(x + 7.5 + Math.cos(a) * 8),
          Math.round(T + Math.sin(a) * 4),
          k % 2 ? P.amber : P.gold,
        );
      }
      b.hline(L, T, W2, P.gold);
      b.ellipse(x + 8, T - 0.5, 2, 1.6, P.lemon);
      sill(P.gold, P.oak, P.bark);
      break;
    }
    case 'armas':
      // Mármol, con el escudo de la casa entre dos ramas de laurel.
      rim(P.mist, P.white, P.fog);
      drape();
      stamp(
        b,
        x + 4,
        T - 6,
        ['GgggggGa', 'gmmddmmg', 'gmdddddg', 'gmdddddg', '.gdddda.', '..gdda..', '...ga...'],
        {
          G: P.lemon,
          g: P.gold,
          a: P.amber,
          m: c[2],
          d: c[1],
        },
      );
      sill(P.white, P.mist, P.fog);
      break;
    case 'tiro': {
      // Ramas vivas que se cruzan encima, con sus hojas.
      rim(P.umber, P.oak, P.bark);
      b.line(L - 1, T + 2, x + 10, T - 4, P.umber);
      b.line(L + W2, T + 2, x + 6, T - 4, P.oak);
      for (let i = 0; i < 26; i++) {
        const k = speck(i, 7);
        const yy = T - 4 + Math.round(Math.abs(i - 13) / 2.4 + k * 3);
        b.set(L - 2 + i, yy, k < 0.35 ? P.lime : k < 0.75 ? P.leaf : P.forest);
        if (k > 0.5) b.set(L - 2 + i, yy - 1, P.leaf);
      }
      for (const [dx, dy] of [
        [-1, 8],
        [22, 5],
        [22, 14],
        [-1, 17],
      ] as const) {
        b.set(L + dx, T + dy, P.lime);
        b.set(L + dx, T + dy + 1, P.leaf);
      }
      sill(P.clay, P.oak, P.bark);
      break;
    }
    case 'bodega':
      rim(P.clay, P.sand, P.cocoa);
      b.rect(x + 6, T - 3, 4, 4, P.sand);
      b.vline(x + 9, T - 3, 4, P.cocoa);
      sill(P.sand, P.tan, P.cocoa);
      break;
    case 'tesoro':
      rim(P.amber, P.gold, P.rust);
      lune(5, 4, P.gold);
      gem(b, x + 6, T - 3, [P.wine, P.red, P.coral]);
      sill(P.lemon, P.gold, P.rust);
      break;
  }
}
