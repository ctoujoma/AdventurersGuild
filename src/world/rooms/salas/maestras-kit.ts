/**
 * Lo que comparten las obras maestras (`maestras.ts` y `maestras-cuatro.ts`): los tramos de la
 * pared, los arcos y las columnas, y los motivos que se repiten (azulejo, cielo de estrellas,
 * festones, zócalos, gemas, libros…). Nada de aquí sabe de qué sala es.
 */
import { P, type Ramp } from '../../../art/palette';
import { type PixelBuffer, bayer, rampAt } from '../../../art/pixel';
import type { Room } from '../../../core/model';
import { TINTS, type TintId } from '../../../data/custom';
import type { RoomType } from '../../../data/rooms';
import { BACK } from '../view3d';
import { WIN_HALF, cellsOf } from './kit';
import { cloth, type Cloth } from './tintes';

export const DARK: Ramp = [P.black, P.plum, P.bark, P.rust];
/** Piedra clara de columnas y arcos (de la sombra a la luz). */
export const PALE: Ramp = [P.steel, P.fog, P.mist, P.white];
/** Arenisca de la nave de la bodega. */
export const SANDY: Ramp = [P.cocoa, P.clay, P.tan, P.sand];
export const GILT: Ramp = [P.rust, P.amber, P.gold, P.lemon];

/** El color de la casa de cada sala (el que lleva si no la han pintado). */
const HOUSE: Partial<Record<RoomType, TintId>> = {
  cocina: 'mar',
  dormitorio: 'mar',
  bodega: 'vino',
  tesoro: 'mar',
  armas: 'vino',
  tiro: 'bosque',
  biblioteca: 'morado',
  recibidor: 'vino',
  enfermeria: 'bosque',
  capilla: 'vino',
  mapas: 'mar',
  armeria: 'bosque',
  forja: 'ocre',
  veteranos: 'vino',
  servicio: 'vino',
  despensa: 'ocre',
  sastreria: 'morado',
  alquimia: 'bosque',
  pintor: 'mar',
  almacen: 'ocre',
};
/** Los cuatro tonos de la sala: los del tema elegido o los de la casa. */
export const tone = (room: Room): Cloth => cloth(room, TINTS[HOUSE[room.type] ?? 'vino'].ramp);

/** Lo que tiene pintado cada una: la pared del fondo, las de los lados y el suelo. */
export interface Finish {
  wall(b: PixelBuffer, room: Room, wain: number, seed: string): void;
  /** Un tramo de pared de lado, de `yt` (techo) a `yb` (suelo): se ve de canto, solo franjas. */
  side(b: PixelBuffer, yt: number, yb: number, room: Room, seed: string): void;
  floor(b: PixelBuffer, room: Room): void;
}

// ---------- Lo común: tramos, arcos, columnas ----------

/** Un número fijo por píxel, de 0 a 1 (sin rayas ni dibujos: el azar de las hojas y las motas). */
export function speck(x: number, y: number): number {
  let h = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return ((h >>> 0) % 9973) / 9973;
}

/** De píxeles del fondo a los de las paredes de los lados. */
export const side = (v: number) => Math.round(v / BACK);

export interface Bay {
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
export function crown(
  x: number,
  x0: number,
  x1: number,
  spring: number,
  rise: number,
  pointed: boolean,
) {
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
export function arcade(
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
export function column(
  b: PixelBuffer,
  x: number,
  y0: number,
  y1: number,
  [d, m, l, h]: Ramp,
  cap: Ramp,
) {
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
export const edgesOf = (bays: Bay[]) => bays.slice(1).map((s) => s.x0);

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
export function talavera(
  b: PixelBuffer,
  y0: number,
  y1: number,
  w: number,
  [, m, l]: Cloth,
  x0 = 0,
) {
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
export function whiteTile(b: PixelBuffer, y0: number, y1: number, w: number, [, m, l]: Cloth) {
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
export function lemons(b: PixelBuffer, x0: number, x1: number, y: number, dip: number) {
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
export function star(b: PixelBuffer, x: number, y: number, big: boolean) {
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
export function nightSky(b: PixelBuffer, y0: number, y1: number, ramp: Ramp) {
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
export function swags(b: PixelBuffer, y: number, xs: number[], [d, m, l, h]: Cloth, drop = 7) {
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

/** Zócalo de paneles pintados del color de la sala, con su filete de oro. */
export function painted(b: PixelBuffer, y0: number, w: number, h: number, [d, m, l]: Cloth) {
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
export function dado(b: PixelBuffer, y0: number, y1: number, [d, m, l]: readonly string[]) {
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
export function caskHead(b: PixelBuffer, cx: number, cy: number, r: number, hot: string) {
  b.ellipse(cx, cy, r, r, (x, y, d) => {
    if (d > 0.72) return x + y < cx + cy - 1 ? P.steel : P.slate;
    return (x - Math.floor(cx)) % 3 === 0 ? P.bark : x + y < cx + cy ? P.oak : P.rust;
  });
  b.set(Math.floor(cx), Math.floor(cy), hot);
}

/** Racimos y pámpanos: una hoja y un racimo cada tanto, a lo largo de una línea. */
export function vine(b: PixelBuffer, x0: number, x1: number, y: (x: number) => number) {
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

// ---------- La cámara del tesoro: lapislázuli y oro ----------

/** Lapislázuli pulido: azul con nubes, vetas de oro y motas. */
export function lapis(
  b: PixelBuffer,
  x0: number,
  y0: number,
  w: number,
  h: number,
  [d, m, l]: Cloth,
) {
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
export const RUBY = [P.wine, P.red, P.coral];
export const EMERALD = [P.forest, P.leaf, P.lime];

// ---------- La sala de armas: la de los campeones ----------

/** Un guerrero del friso (8 × 9), en relieve de piedra: con lanza, a caballo, con espada… */
export const FRIEZE = [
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

// ---------- La galería de tiro: el bosque pintado ----------

/** Un tronco labrado con su veta, que arriba se abre en ramas (centro en `x`). */
export function trunk(b: PixelBuffer, x: number, y0: number, y1: number) {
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
export function canopy(b: PixelBuffer, xs: number[], y0: number) {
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

/** El ciervo del mural (a contraluz), con las patas en `y`. */
export function stag(b: PixelBuffer, x: number, y: number) {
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

/** Las que llegan al nivel 5; las demás tienen su obra maestra en el 4. */
const FIVE: readonly RoomType[] = [
  'cocina',
  'dormitorio',
  'bodega',
  'tesoro',
  'armas',
  'tiro',
  'biblioteca',
];
/** El nivel de la obra maestra de cada sala: el último. */
export const masterLevel = (type: RoomType) => (FIVE.includes(type) ? 5 : 4);
