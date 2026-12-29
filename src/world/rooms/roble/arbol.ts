/**
 * El roble de El Roble (ver `docs/encargos/arte-roble.md`): un tronco antiguo que sube las tres
 * plantas, se abre en dos brazos y saca la copa por el tejado, con ramas a los lados en cada planta.
 *
 * Se pinta de una vez, en píxeles de la vista a su profundidad (`TREE_Z`), en tres láminas: el
 * follaje de detrás, la madera y el follaje de delante. La madera no se dibuja a mano: cada rama es
 * un hilo con su grueso; todas juntas dan un relieve, y de él salen la luz, las vetas (que siguen a
 * cada rama y se retuercen con el tronco), el musgo de lo que mira arriba y los contornos. Las hojas
 * van en racimos: pinceladas de dos o tres píxeles, claras arriba y oscuras en la panza.
 */
import { Rng } from '../../../core/rng';
import { PixelBuffer } from '../../../art/pixel';

/** Medidas de las láminas; el pie del tronco va en (`TREE_CX`, abajo del todo). */
export const TREE_W = 420;
export const TREE_H = 410;
export const TREE_CX = 210;

/**
 * Un punto de una rama: a la derecha del pie, por encima del suelo, medio grueso (píxeles) y, si
 * va por delante de otra (los tendones del tronco), cuánto sale.
 */
type Pt = readonly [x: number, up: number, r: number, out?: number];

/** Las ramas, de la más gruesa a la más fina (las de luego se pintan encima). */
export const LIMBS: readonly (readonly Pt[])[] = [
  // El tronco, que se ensancha al pie y se inclina a un lado y a otro.
  [
    [6, -4, 36],
    [5, 10, 31],
    [6, 28, 27],
    [11, 52, 24.5],
    [12, 80, 23],
    [5, 108, 22.5],
    [-4, 136, 23],
    [-5, 160, 23],
    [0, 184, 19],
  ],
  // Sus tendones, que se retuercen por delante y bajan a las raíces.
  [
    [40, -3, 9, 14],
    [27, 14, 10, 20],
    [19, 38, 9.5, 20],
    [22, 66, 8.5, 18],
    [20, 96, 8, 18],
    [8, 126, 8.5, 18],
    [-10, 154, 9, 16],
    [-24, 184, 9, 10],
  ],
  [
    [-26, -3, 9, 14],
    [-13, 14, 10, 20],
    [-4, 38, 9.5, 21],
    [2, 66, 8.5, 20],
    [-4, 96, 8, 18],
    [-16, 122, 7.5, 14],
    [-22, 146, 7, 10],
    [-26, 168, 6, 6],
  ],
  [
    [8, -3, 10, 22],
    [8, 16, 9, 24],
    [10, 40, 7, 22],
    [13, 62, 6, 21],
    [8, 88, 6, 21],
    [-2, 112, 6.5, 21],
    [2, 140, 7.5, 18],
    [12, 164, 8.5, 16],
    [22, 190, 9, 10],
  ],
  // Los dos brazos que salen por el tejado.
  [
    [-4, 168, 17],
    [-22, 196, 14],
    [-44, 219, 12],
    [-58, 246, 10],
    [-63, 280, 8.5],
    [-74, 312, 7],
    [-82, 345, 5],
  ],
  [
    [4, 166, 17],
    [20, 196, 14.5],
    [34, 222, 12.5],
    [52, 248, 10.5],
    [62, 282, 9],
    [66, 318, 7.5],
    [78, 356, 5],
  ],
  // El de en medio, más fino.
  [
    [2, 186, 9],
    [4, 214, 6.5],
    [-3, 240, 5],
    [0, 262, 3],
  ],
  // Tercera planta.
  [
    [-30, 206, 8],
    [-58, 214, 6],
    [-88, 209, 4.6],
    [-116, 215, 3],
  ],
  [
    [40, 232, 7.5],
    [68, 236, 5.6],
    [94, 246, 4.2],
    [118, 244, 2.6],
  ],
  [
    [12, 158, 9],
    [34, 178, 6.8],
    [64, 187, 5],
    [98, 192, 3],
  ],
  // Segunda planta.
  [
    [-6, 112, 10],
    [-34, 119, 7.4],
    [-62, 131, 5.4],
    [-94, 134, 3],
  ],
  [
    [16, 104, 10],
    [42, 122, 7.2],
    [70, 131, 5],
    [98, 142, 3],
  ],
  // Planta baja.
  [
    [0, 58, 8],
    [-26, 64, 5.6],
    [-50, 73, 3.8],
    [-66, 74, 2.2],
  ],
  [
    [20, 54, 8],
    [44, 63, 5.4],
    [66, 71, 3.4],
    [80, 70, 2],
  ],
  // Ramillas de la copa.
  [
    [-70, 300, 5],
    [-92, 318, 3.6],
    [-116, 326, 2.4],
  ],
  [
    [-78, 330, 4],
    [-62, 352, 3],
    [-52, 368, 2],
  ],
  [
    [65, 308, 5],
    [90, 326, 3.8],
    [116, 334, 2.4],
  ],
  [
    [72, 338, 4],
    [54, 358, 3],
    [44, 372, 2],
  ],
];

/** Raíces que asoman a los lados del pie (la base, a ras de suelo). */
const ROOTS: readonly (readonly Pt[])[] = [
  [
    [-14, 24, 11],
    [-32, 10, 8],
    [-54, 4, 5.5],
    [-80, 1, 3.5],
    [-100, -1, 2],
  ],
  [
    [26, 24, 11],
    [44, 11, 8],
    [68, 4, 5.5],
    [94, 1, 3.4],
    [116, -1, 2],
  ],
  [
    [-6, 16, 12],
    [-22, 2, 9],
    [-40, -3, 6],
  ],
  [
    [18, 16, 12],
    [34, 2, 9],
    [52, -3, 6],
  ],
];

/** Un racimo grande de hojas: centro, medio ancho y medio alto. */
export interface Mass {
  x: number;
  up: number;
  rx: number;
  ry: number;
  /** 0 a 2: la planta; 3: la copa, por encima del tejado. */
  floor: 0 | 1 | 2 | 3;
  /** Detrás de la madera. */
  back?: boolean;
}

export const MASSES: readonly Mass[] = [
  // La copa: dos cabezas grandes, una por cada brazo, y otra más baja en medio.
  { x: -84, up: 372, rx: 38, ry: 20, floor: 3, back: true },
  { x: 86, up: 380, rx: 36, ry: 20, floor: 3, back: true },
  { x: -6, up: 352, rx: 44, ry: 20, floor: 3, back: true },
  { x: 0, up: 380, rx: 36, ry: 22, floor: 3 },
  { x: -50, up: 366, rx: 40, ry: 26, floor: 3 },
  { x: -96, up: 346, rx: 44, ry: 26, floor: 3 },
  { x: -124, up: 318, rx: 34, ry: 20, floor: 3 },
  { x: -72, up: 326, rx: 26, ry: 14, floor: 3 },
  { x: 46, up: 374, rx: 42, ry: 26, floor: 3 },
  { x: 94, up: 356, rx: 46, ry: 27, floor: 3 },
  { x: 128, up: 326, rx: 34, ry: 20, floor: 3 },
  { x: 76, up: 332, rx: 24, ry: 13, floor: 3 },
  // Tercera planta.
  { x: -22, up: 262, rx: 20, ry: 12, floor: 2, back: true },
  { x: 20, up: 258, rx: 22, ry: 12, floor: 2, back: true },
  { x: -2, up: 270, rx: 28, ry: 16, floor: 2, back: true },
  { x: -118, up: 230, rx: 32, ry: 18, floor: 2 },
  { x: -92, up: 218, rx: 32, ry: 17, floor: 2 },
  { x: 118, up: 256, rx: 32, ry: 18, floor: 2 },
  { x: 100, up: 202, rx: 34, ry: 18, floor: 2 },
  // Segunda planta.
  { x: -102, up: 148, rx: 32, ry: 18, floor: 1 },
  { x: -72, up: 140, rx: 32, ry: 18, floor: 1 },
  { x: 80, up: 144, rx: 32, ry: 17, floor: 1 },
  { x: 110, up: 150, rx: 32, ry: 18, floor: 1 },
  // Planta baja.
  { x: -58, up: 80, rx: 31, ry: 16, floor: 0 },
  { x: 76, up: 77, rx: 30, ry: 16, floor: 0 },
];

const BARK = ['#1c1218', '#2f1e1e', '#46302a', '#5f4231', '#7b583c', '#98724b', '#b8925f'];
const MOSS = ['#1f2f1f', '#2f4a27', '#48682e', '#66863a', '#8fa84c'];
export const LEAVES = ['#16281f', '#1f3d28', '#2d582d', '#437532', '#64953b', '#8db54a', '#bcd568'];

const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x * 374761393 + y * 668265263 + s * 982451653, 1274126177);
  h ^= h >>> 13;
  return ((Math.imul(h, 1103515245) >>> 0) % 4096) / 4096;
};
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Ruido suave (0–1) en una rejilla de un punto por unidad. */
const noise = (x: number, y: number, s: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = smooth(x - xi);
  const fy = smooth(y - yi);
  const a = hash(xi, yi, s) * (1 - fx) + hash(xi + 1, yi, s) * fx;
  const b = hash(xi, yi + 1, s) * (1 - fx) + hash(xi + 1, yi + 1, s) * fx;
  return a * (1 - fy) + b * fy;
};
const tone = (ramp: readonly string[], v: number) =>
  ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(v * ramp.length)))]!;

interface Knot {
  x: number;
  up: number;
  r: number;
  out: number;
  /** Lo que se lleva andado por la rama. */
  s: number;
}

/** Una rama en puntos seguidos (curva suave por los suyos), cada medio píxel. */
function strand(pts: readonly Pt[]): Knot[] {
  const out: Knot[] = [];
  let s = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(2, Math.ceil(len));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const c = (j: 0 | 1 | 2) =>
        0.5 *
        (2 * p1[j] +
          (p2[j] - p0[j]) * t +
          (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t +
          (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t);
      out.push({
        x: c(0),
        up: c(1),
        r: Math.max(0.6, c(2)),
        out: (p1[3] ?? 0) * (1 - t) + (p2[3] ?? 0) * t,
        s: s + len * t,
      });
    }
    s += len;
  }
  return out;
}

/**
 * La madera de unas ramas en una lámina de `w` × `h` con el pie en (`cx`, `h` − `foot`). `mossy`:
 * cuánto musgo (0–1).
 */
export function woodArt(
  limbs: readonly (readonly Pt[])[],
  w: number,
  h: number,
  cx: number,
  foot: number,
  seed: number,
  mossy = 0.5,
): PixelBuffer {
  // El relieve: en cada píxel, lo que más sale de todas las ramas, y su sitio en ella (a lo largo y
  // de lado), para las vetas.
  const H = new Float32Array(w * h).fill(-1);
  const S = new Float32Array(w * h);
  const U = new Float32Array(w * h);
  const I = new Int16Array(w * h).fill(-1);
  // (La veta sale del punto de la rama que queda más cerca, no del que más sale: si no, da saltos.)
  const N = new Float32Array(w * h);
  limbs.forEach((pts, li) => {
    const line = strand(pts);
    N.fill(9);
    line.forEach((p, i) => {
      const q = line[Math.min(line.length - 1, i + 1)]!;
      const o = line[Math.max(0, i - 1)]!;
      const dl = Math.hypot(q.x - o.x, q.up - o.up) || 1;
      const nx = (q.up - o.up) / dl;
      const ny = -(q.x - o.x) / dl;
      // El canto, irregular: nudos y bultos.
      const r = p.r * (0.95 + 0.1 * noise(p.s / 14, li * 7, seed + 3));
      const R = Math.ceil(r);
      const px = cx + p.x;
      const py = h - foot - p.up;
      for (let y = Math.floor(py - R); y <= py + R; y++)
        for (let x = Math.floor(px - R); x <= px + R; x++) {
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          const dx = x + 0.5 - px;
          const dy = y + 0.5 - py;
          const d2 = (dx * dx + dy * dy) / (r * r);
          if (d2 > 1) continue;
          const z = r * Math.sqrt(1 - d2) + p.out;
          const k = y * w + x;
          if (z > H[k]!) {
            if (I[k] !== li) N[k] = 9;
            H[k] = z;
            I[k] = li;
          }
          if (I[k] !== li || d2 >= N[k]!) continue;
          N[k] = d2;
          // De lado, sobre lo redondo (las vetas se juntan en los cantos).
          U[k] = Math.asin(Math.max(-1, Math.min(1, (dx * nx - dy * ny) / r))) * r;
          S[k] = p.s;
        }
    });
  });
  const b = new PixelBuffer(w, h);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : H[y * w + x]!);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      const z = H[k]!;
      if (z < 0) continue;
      const li = I[k]!;
      const u = U[k]!;
      const s = S[k]!;
      const side = (v: number) => (v < 0 ? z * 0.2 : Math.max(z - 5, Math.min(z + 5, v)));
      const gx = (side(at(x + 1, y)) - side(at(x - 1, y))) / 2;
      const gy = (side(at(x, y + 1)) - side(at(x, y - 1))) / 2;
      const nl = Math.hypot(gx, gy, 1);
      // La luz, de arriba a la izquierda y de delante.
      const light = (gx * 0.42 + gy * 0.5 + 0.72) / nl;
      // Las vetas: largas a lo largo de la rama, que se retuercen; y las grietas hondas.
      const tw = u + s * 0.16 + 5 * noise(s / 26, li * 3, seed);
      const fib = noise(tw / 2.1, s / 15, seed + 11 + li);
      const crack = noise(tw / 4.6, s / 30, seed + 29 + li);
      const knot = noise(tw / 9, s / 13, seed + 41 + li);
      let v = 0.1 + light * 0.56 + (fib - 0.5) * 0.36 + (knot - 0.5) * 0.18;
      const deep = crack < 0.3 && z > 3;
      if (deep) v -= 0.2;
      // Los contornos: el borde y donde una rama pasa por delante de otra.
      const edge = at(x - 1, y) < 0 || at(x + 1, y) < 0 || at(x, y - 1) < 0 || at(x, y + 1) < 0;
      const step = Math.max(at(x + 1, y), at(x - 1, y), at(x, y - 1)) - z;
      if (edge) v = Math.min(v - 0.18, 0.3);
      else if (step > 3.5) v -= 0.22;
      b.level = Math.max(
        1,
        Math.round(2 + Math.min(24, z) * 0.5 + (fib - 0.5) * 3 - (deep ? 3 : 0)),
      );
      // El musgo, en lo que mira arriba y a rodales por el tronco.
      const up = gy / nl;
      const m = noise(x / 9, y / 13, seed + 53) * 0.65 + noise(x / 3, y / 4, seed + 57) * 0.35;
      const mossV = up * 0.45 + m + (mossy - 1) * 0.6;
      if (mossV > 0.5 && !edge && !deep)
        b.set(x, y, tone(MOSS, light * 0.62 + (hash(x >> 1, y, seed) - 0.5) * 0.4 + 0.12));
      else b.set(x, y, tone(BARK, v));
    }
  b.level = 0;
  return b;
}

/** Un racimo grande de hojas, en matas: cada una, sus pinceladas de la panza a la cresta. */
export function leafMass(
  b: PixelBuffer,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  shade = 0,
): void {
  const rng = new Rng(`hojas${seed}`);
  // Las matas: repartidas sin pisarse mucho, más pequeñas hacia el borde.
  const tufts: { x: number; y: number; r: number }[] = [];
  const want = Math.round((rx * ry) / 24);
  for (let i = 0; i < want * 14 && tufts.length < want; i++) {
    const a = rng.next() * Math.PI * 2;
    const d = Math.sqrt(rng.next());
    const x = cx + Math.cos(a) * d * (rx - 5);
    const y = cy + Math.sin(a) * d * (ry - 4) + (Math.abs(Math.cos(a)) * d) ** 2 * 3;
    const r = 6.4 + rng.next() * 3.4 - d * 1.6;
    if (tufts.some((o) => Math.hypot(o.x - x, (o.y - y) * 1.35) < (o.r + r) * 0.52)) continue;
    tufts.push({ x, y, r });
  }
  // De arriba abajo: las de abajo van por delante y tapan la panza de las de encima.
  tufts.sort((p, q) => p.y - q.y);
  // El fondo del racimo, en sombra (para que no se vea el cielo entre mata y mata).
  b.level = 2;
  for (const t of tufts)
    for (let y = Math.floor(t.y - t.r); y <= t.y + t.r; y++)
      for (let x = Math.floor(t.x - t.r); x <= t.x + t.r; x++)
        if (
          Math.hypot(x - t.x, (y - t.y) * 1.25) <
          t.r - 0.6 + (hash(x >> 1, y >> 1, seed) - 0.5) * 2
        )
          b.set(x, y, LEAVES[hash(x, y, seed) < 0.3 ? 1 : 0]!);
  for (const t of tufts) {
    const whole = (cy - t.y) / ry; // arriba del racimo, 1; abajo, −1
    const left = (cx - t.x) / rx;
    const n = Math.round(t.r * t.r * 1.15);
    const dabs = Array.from({ length: n }, () => {
      const a = rng.next() * Math.PI * 2;
      const d = Math.sqrt(rng.next());
      return { a, d, x: Math.cos(a) * d * t.r, y: (Math.sin(a) * d * t.r) / 1.25 };
    }).sort((p, q) => q.y - p.y);
    for (const d of dabs) {
      const v =
        0.43 +
        (-d.y / t.r) * 0.38 +
        (-d.x / t.r) * 0.12 +
        whole * 0.16 +
        left * 0.07 +
        (rng.next() - 0.5) * 0.14 -
        shade;
      b.level = Math.max(1, Math.round(4 + (1 - d.d) * 4 + (d.y < 0 ? 2 : 0)));
      const c = tone(LEAVES, Math.max(0.05, Math.min(0.99, v)));
      const x = Math.round(t.x + d.x);
      const y = Math.round(t.y + d.y);
      // La hoja: dos o tres píxeles tumbados hacia fuera, y caída en la punta.
      const dir = d.x < 0 ? -1 : 1;
      b.set(x, y, c);
      b.set(x + dir, y, c);
      if (rng.next() < 0.55) b.set(x + dir * 2, y + (d.d > 0.6 ? 1 : 0), c);
      else if (rng.next() < 0.4) b.set(x, y - 1, c);
    }
  }
  b.level = 0;
}

/** Una lámina recortada a lo pintado: dónde va su centro (desde el pie) y su base. */
export interface Sheet {
  img: PixelBuffer;
  x: number;
  up: number;
}

export interface TreeArt {
  /** Follaje de detrás de la madera. */
  back: Sheet;
  wood: Sheet;
  /** Follaje de delante, dentro de la casa. */
  front: Sheet;
  /** La copa, por encima del tejado. */
  crown: Sheet;
}

/** Recorta una lámina a lo que tiene pintado. */
export function trim(b: PixelBuffer, cx: number, foot: number): Sheet {
  let [x0, y0, x1, y1] = [b.w, b.h, 0, 0];
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++)
      if (b.data[y * b.w + x]!) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y + 1);
      }
  const img = b.crop(x0, y0, x1 - x0, y1 - y0);
  return { img, x: (x0 + x1) / 2 - cx, up: b.h - foot - y1 };
}

/** Matas sueltas alrededor de un racimo y ramillas que cuelgan de su panza, para que no salga redondo. */
function loose(b: PixelBuffer, m: Mass, seed: number): void {
  const rng = new Rng(`sueltas${seed}`);
  const shade = m.back ? 0.16 : 0.03;
  for (let k = 0; k < 4; k++) {
    const side = k % 2 ? 1 : -1;
    const x = m.x + side * m.rx * (0.62 + rng.next() * 0.42);
    const up = m.up + m.ry * (rng.next() * 1.3 - 0.85);
    leafMass(
      b,
      TREE_CX + x,
      TREE_H - up,
      9 + rng.int(0, 5),
      6 + rng.int(0, 3),
      seed * 9 + k,
      shade,
    );
  }
  if (m.back) return;
  for (let k = 0; k < Math.round(m.rx / 5); k++) {
    let x = Math.round(TREE_CX + m.x + (rng.next() * 1.7 - 0.85) * m.rx);
    const off = (x - TREE_CX - m.x) / m.rx;
    const y0 = Math.round(TREE_H - m.up + m.ry * Math.sqrt(1 - Math.min(0.95, off * off)) - 4);
    const len = rng.int(5, 13);
    for (let y = y0; y < y0 + len; y++) {
      b.level = 3;
      b.set(x, y, LEAVES[2]!);
      if (rng.chance(0.7)) {
        const d = rng.chance(0.5) ? 1 : -1;
        const c = LEAVES[rng.int(2, 4)]!;
        b.set(x + d, y, c);
        b.set(x + d * 2, y + 1, c);
      }
      if (rng.chance(0.2)) x += rng.chance(0.5) ? 1 : -1;
    }
  }
  b.level = 0;
}

/** Las láminas del roble. */
export function treeArt(): TreeArt {
  const layer = () => new PixelBuffer(TREE_W, TREE_H);
  const cut = (b: PixelBuffer) => trim(b, TREE_CX, 0);
  const back = layer();
  const front = layer();
  const crown = layer();
  const sheet = (m: Mass) => (m.back ? back : m.floor === 3 ? crown : front);
  MASSES.forEach((m, i) => loose(sheet(m), m, i));
  MASSES.forEach((m, i) =>
    leafMass(sheet(m), TREE_CX + m.x, TREE_H - m.up, m.rx, m.ry, 100 + i, m.back ? 0.14 : 0),
  );
  return {
    back: cut(back),
    wood: cut(woodArt([...ROOTS, ...LIMBS], TREE_W, TREE_H, TREE_CX, 0, 5)),
    front: cut(front),
    crown: cut(crown),
  };
}

/** Las raíces que vienen hacia delante (otra lámina, más cerca): tapan el pie del tronco. */
export function rootsArt(): Sheet {
  const w = 230;
  const h = 34;
  const cx = 112;
  const b = woodArt(
    [
      [
        [-8, 26, 8],
        [-20, 13, 8],
        [-40, 5, 6],
        [-68, 2, 4],
        [-96, 0, 2],
      ],
      [
        [22, 26, 8],
        [32, 13, 8],
        [52, 5, 6],
        [78, 2, 4],
        [104, 0, 2],
      ],
      [
        [4, 22, 7],
        [-3, 10, 7.5],
        [-16, 1, 6],
        [-30, -2, 4],
      ],
      [
        [12, 22, 7],
        [20, 9, 7.5],
        [34, 1, 6],
        [46, -2, 4],
      ],
    ],
    w,
    h,
    cx,
    0,
    23,
    0.7,
  );
  return trim(b, cx, 0);
}
