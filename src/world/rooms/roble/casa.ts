/**
 * La casa de El Roble, pintada: el muro del fondo y los de los lados con sus ventanales en arco, el
 * suelo con el círculo tallado entre las raíces, las galerías, la cubierta de cristal y los cortes.
 * Cada planta va arreglada (`f < nivel`) o en ruinas: sin enlucido, sin cristales, con hiedra y,
 * arriba del todo, el muro mellado y el cielo.
 *
 * Aquí solo se pinta; lo monta en 3D `RobleArt` (`index.ts`).
 */
import { Rng } from '../../../core/rng';
import { PixelBuffer, alpha } from '../../../art/pixel';
import { PITCH } from '../layout';

/** Fondo de la casa (más que el de las salas: cabe el roble) y su escala. */
export const ROBLE_D = 80;
export const ROBLE_BACK = 0.75;
/** Alto de los muros, del suelo al alero (tres plantas). */
export const WALL_H = 3 * PITCH;
/** Lo que sube el tejado del alero al caballete. */
export const RIDGE_H = 72;

export const CREAM = ['#5d4636', '#8a6c4c', '#ab8c62', '#c6a878', '#d8be8e', '#e6d2a6'] as const;
export const TIMBER = ['#1d1215', '#2f1d1e', '#46302a', '#613f30', '#80573c', '#a0744c'] as const;
export const NAVY = ['#141930', '#1f2644', '#2c365a', '#3c4972', '#50608c'] as const;
const DIRT = ['#2c1f1c', '#3f2d26', '#553d31', '#6b4f3d', '#83644b'] as const;
const GRASS = ['#24372a', '#33492f', '#456137', '#5d7a3f', '#7d9448'] as const;
const STONE = ['#33323c', '#4a4a55', '#64646c', '#807f82', '#a09d98', '#bdb8ac'] as const;
const CHALK = '#aebccd';

const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x * 374761393 + y * 668265263 + s * 982451653, 1274126177);
  h ^= h >>> 13;
  return ((Math.imul(h, 1103515245) >>> 0) % 4096) / 4096;
};
const smooth = (t: number) => t * t * (3 - 2 * t);
const noise = (x: number, y: number, s: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = smooth(x - xi);
  const fy = smooth(y - yi);
  return (
    (hash(xi, yi, s) * (1 - fx) + hash(xi + 1, yi, s) * fx) * (1 - fy) +
    (hash(xi, yi + 1, s) * (1 - fx) + hash(xi + 1, yi + 1, s) * fx) * fy
  );
};
const tone = (ramp: readonly string[], v: number) =>
  ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(v * ramp.length)))]!;

/** Una viga de `x0` a `x1` (o de arriba abajo), con su canto claro, su sombra y sus vetas. */
export function timber(
  b: PixelBuffer,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  lum = 0,
): void {
  const flat = w >= h;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const across = flat ? j / Math.max(1, h - 1) : i / Math.max(1, w - 1);
      const g = flat ? noise(i / 13, j * 0.9, seed) : noise(i * 0.9, j / 13, seed);
      const v = 0.62 - across * 0.4 + (g - 0.5) * 0.34 + lum;
      b.level = 6;
      b.set(x + i, y + j, tone(TIMBER, v));
    }
  b.level = 0;
}

/** Una viga inclinada, de (x0, y0) a (x1, y1), de `t` de gruesa. */
export function brace(
  b: PixelBuffer,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  t: number,
  seed: number,
  lum = 0,
): void {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const ux = (x1 - x0) / len;
  const uy = (y1 - y0) / len;
  b.level = 5;
  for (let y = Math.floor(Math.min(y0, y1) - t); y <= Math.max(y0, y1) + t; y++)
    for (let x = Math.floor(Math.min(x0, x1) - t); x <= Math.max(x0, x1) + t; x++) {
      const s = (x - x0) * ux + (y - y0) * uy;
      const d = -(x - x0) * uy + (y - y0) * ux;
      if (s < 0 || s > len || Math.abs(d) > t / 2) continue;
      // Clara por arriba, sea hacia donde sea.
      const across = 0.5 + (ux < 0 ? -d : d) / t;
      b.set(x, y, tone(TIMBER, 0.62 - across * 0.4 + (noise(s / 13, d, seed) - 0.5) * 0.3 + lum));
    }
  b.level = 0;
}

/**
 * Enlucido crema con ladrillo que asoma, más sucio abajo y en las esquinas; roto, sin color, con
 * grietas y el ladrillo a la vista a rodales.
 */
function plaster(
  b: PixelBuffer,
  x0: number,
  y0: number,
  w: number,
  h: number,
  seed: number,
  ok: boolean,
): void {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = x0 + i;
      const y = y0 + j;
      const big = noise(x / 26, y / 18, seed) * 0.6 + noise(x / 9, y / 7, seed + 1) * 0.4;
      const row = Math.floor(y / 4);
      const bx = x + (row % 2 ? 4 : 0);
      const joint = y % 4 === 3 || bx % 8 === 7;
      const brick = big < (ok ? 0.3 : 0.5);
      let v = 0.72 + (noise(x / 14, y / 10, seed + 2) - 0.5) * 0.24;
      v += (hash(bx >> 3, row, seed) - 0.5) * (brick ? 0.26 : 0.06);
      if (brick) v -= joint ? 0.3 : 0.12;
      else if (joint && noise(x / 11, y / 8, seed + 4) > 0.6) v -= 0.09;
      // El borde de cada desconchón, en sombra.
      if (!brick && big < (ok ? 0.33 : 0.53)) v -= 0.12;
      v -= Math.max(0, (j - h * 0.72) / h) * 0.5;
      if (!ok) v -= 0.2 + noise(x / 20, y / 34, seed + 6) * 0.16;
      b.level = brick ? (joint ? 1 : 2) : 3;
      b.set(x, y, tone(CREAM, v));
    }
  b.level = 0;
}

/**
 * Un ventanal en arco, con su canto de madera y sus junquillos: el cristal es un hueco (se ve el
 * paisaje de verdad) con algún reflejo. Sin arreglar, sin cristales, con tablas y ramas.
 */
export function archWindow(
  b: PixelBuffer,
  cx: number,
  base: number,
  w: number,
  h: number,
  ok: boolean,
  seed: number,
): void {
  const r = w / 2;
  const spring = base - h + r; // donde empieza el arco
  const inside = (x: number, y: number, pad: number) => {
    const dx = Math.abs(x + 0.5 - cx);
    if (y >= base + (pad > 0 ? 1 : 0) || dx > r + pad) return false;
    return y >= spring || Math.hypot(dx, y + 0.5 - spring) <= r + pad;
  };
  for (let y = Math.floor(base - h - 4); y <= base + 3; y++)
    for (let x = Math.floor(cx - r - 4); x <= cx + r + 4; x++) {
      if (inside(x, y, 0)) {
        const dx = x + 0.5 - cx;
        const mid = Math.abs(dx) < 0.8;
        const bar = y >= spring && (base - y) % 9 === 0;
        const rib =
          y < spring &&
          (Math.abs(Math.abs(dx) - (spring - y) * 0.75) < 0.75 ||
            Math.abs(Math.hypot(dx, y - spring) - r * 0.45) < 0.6);
        const broken = !ok && hash(x >> 3, y >> 3, seed) < 0.6;
        if ((mid || bar || rib) && !broken) {
          b.level = 2;
          b.set(x, y, TIMBER[mid || bar ? 3 : 2]!);
        } else if (ok && (x + y * 2 + seed) % 23 < 2 && hash(x, y, seed) < 0.75) {
          b.level = 0;
          b.set(x, y, '#a9cbe4');
        } else b.clear(x, y);
      } else if (inside(x, y, 2)) {
        b.level = 5;
        b.set(x, y, tone(TIMBER, x < cx ? 0.75 : 0.45));
      } else if (inside(x, y, 3.2)) {
        b.level = 1;
        b.set(x, y, CREAM[ok ? 1 : 0]);
      }
    }
  // El alféizar.
  b.level = 7;
  b.rect(Math.round(cx - r - 3), base, Math.round(w + 6), 2, TIMBER[4]);
  b.hline(Math.round(cx - r - 3), base + 2, Math.round(w + 6), TIMBER[1]);
  if (!ok)
    for (let k = 0; k < 2; k++) {
      const y = Math.round(base - h * (0.3 + k * 0.32) + (hash(k, seed, 3) - 0.5) * 8);
      const tilt = (hash(k, seed, 5) - 0.5) * 9;
      brace(b, cx - r - 2, y - tilt, cx + r + 2, y + tilt, 4, seed + k, -0.1);
    }
  b.level = 0;
}

/** Hiedra que cuelga desde (`x`, `y`): `n` tallos de hasta `len` píxeles. */
export function hanging(
  b: PixelBuffer,
  x: number,
  y: number,
  len: number,
  seed: number,
  over = false,
): void {
  const rng = new Rng(`hiedra${seed}`);
  const put = (px: number, py: number, c: string) => {
    if (over || alpha(b.get(px, py))) b.set(px, py, c);
  };
  b.level = 6;
  for (let s = 0; s < 4; s++) {
    let sx = x + rng.int(-7, 7);
    const end = y + len * (0.4 + rng.next() * 0.6);
    for (let sy = y; sy < end; sy++) {
      if (rng.chance(0.22)) sx += rng.chance(0.5) ? 1 : -1;
      put(sx, sy, '#2c4a2a');
      if (rng.chance(0.55)) {
        const d = rng.chance(0.5) ? 1 : -1;
        const c = rng.pick(['#3a6331', '#4f7d39', '#6f9c45']);
        put(sx + d, sy, c);
        put(sx + d * 2, sy, c);
        put(sx + d, sy + 1, '#2c4a2a');
      }
    }
  }
  b.level = 0;
}

/** Borde mellado de un muro roto: hasta dónde llega por arriba en cada columna. */
const ragged = (x: number, seed: number, amp: number) =>
  Math.floor(noise(x / 17, seed, 7) * amp + noise(Math.floor(x / 5), seed, 9) * amp * 0.5);

/** Columnas de ventanales del muro del fondo, en sus píxeles. */
const BACK_WINS = [58, 206, 242];

/**
 * El muro del fondo entero (`w` × `h` a escala del fondo), con las plantas arregladas hasta
 * `nivel`. El suelo de cada planta, a `PITCH · ROBLE_BACK`.
 */
export function backWallArt(w: number, h: number, nivel: number): PixelBuffer {
  const b = new PixelBuffer(w, h);
  const step = PITCH * ROBLE_BACK;
  for (let f = 0; f < 3; f++) {
    const ok = f < nivel;
    const y1 = Math.round(h - f * step);
    const y0 = f === 2 ? 0 : Math.round(h - (f + 1) * step);
    plaster(b, 0, y0, w, y1 - y0, 31 + f, ok);
    // El arrimadero de tablas.
    const skirt = f === 0 ? 15 : 13;
    if (ok || f === 0)
      for (let x = 0; x < w; x++)
        for (let j = 0; j < skirt; j++) {
          const gap = x % 7 === 0 || j === 0 || j === skirt - 2;
          if (!ok && hash(Math.floor(x / 7), f, 5) < 0.45) continue;
          b.level = gap ? 2 : 4;
          b.set(
            x,
            y1 - skirt + j,
            tone(TIMBER, (gap ? 0.12 : 0.34) + (hash(Math.floor(x / 7), 1, f) - 0.5) * 0.18),
          );
        }
    // Ventanales.
    for (const cx of BACK_WINS)
      if (cx !== 58 || f > 0) archWindow(b, cx, y1 - 20, 21, 44, ok, f * 10 + cx);
    // Entramado: postes, durmiente y jabalcones.
    for (const x of [0, 96, 178, w - 5]) {
      timber(b, x, y0, 5, y1 - y0, x + f, ok ? -0.06 : -0.16);
      if (x > 0 && x < w - 10) {
        brace(b, x + 2, y0 + 20, x - 14, y0 + 5, 4, x, ok ? -0.08 : -0.18);
        brace(b, x + 2, y0 + 20, x + 18, y0 + 5, 4, x + 3, ok ? -0.08 : -0.18);
      }
    }
    timber(b, 0, y0, w, 5, f + 60, ok ? -0.04 : -0.16);
    if (!ok) {
      // Grietas y boquetes por los que se ve el campo.
      const rng = new Rng(`roto${f}`);
      for (let k = 0; k < 3; k++) {
        const cx = rng.int(14, w - 14);
        const cy = rng.int(y0 + 16, y1 - 24);
        const rx = rng.int(4, 9);
        const ry = rng.int(3, 7);
        for (let y = cy - ry - 2; y <= cy + ry + 2; y++)
          for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
            const d =
              Math.hypot((x - cx) / rx, (y - cy) / ry) + (hash(x >> 1, y >> 1, k) - 0.5) * 0.4;
            if (d < 0.85) b.clear(x, y);
            else if (d < 1.15 && alpha(b.get(x, y))) b.set(x, y, CREAM[0]);
          }
      }
      for (let k = 0; k < 4; k++) {
        let x = rng.int(6, w - 6);
        for (let y = y0 + rng.int(4, 20), n = rng.int(14, 36); n > 0; n--, y++) {
          if (alpha(b.get(x, y))) b.set(x, y, CREAM[0]);
          if (rng.chance(0.45)) x += rng.chance(0.5) ? 1 : -1;
        }
      }
      chalk(b, f, w, y0, y1);
      for (const x of [20, 120, 168, 226]) hanging(b, x + f * 9, y0 + 3, 40, x + f);
    }
  }
  // Lo de arriba, si la cubierta no está: el muro acaba en dientes, más comido por un lado.
  if (nivel < 3)
    for (let x = 0; x < w; x++) {
      const lean = Math.max(0, 1 - Math.abs(x - w * 0.62) / (w * 0.3)) * 26;
      const cut = ragged(x, 3, 20) + Math.round(lean);
      for (let y = 0; y < cut; y++) b.clear(x, y);
      for (let y = cut; y < cut + 2; y++) if (alpha(b.get(x, y))) b.set(x, y, CREAM[0]);
    }
  return b;
}

/** El plano en tiza de lo que tendrá la planta: la galería con su barandilla y unos orbes. */
function chalk(b: PixelBuffer, f: number, w: number, y0: number, y1: number): void {
  const dot = (x: number, y: number) => {
    if ((x * 5 + y * 3) % 7 !== 0 && alpha(b.get(x, y))) b.set(x, y, CHALK);
  };
  const line = (xa: number, xb: number, y: number) => {
    for (let x = xa; x < xb; x++) dot(x, y);
  };
  if (f > 0) {
    line(10, w - 10, y1 - 4);
    line(10, w - 10, y1 - 16);
    for (let x = 12; x < w - 10; x += 7) for (let y = y1 - 16; y < y1 - 4; y++) dot(x, y);
  }
  for (const [cx, cy] of [
    [34, y0 + 34],
    [120, y0 + 30],
    [154, y0 + 44],
  ] as const)
    for (let a = 0; a < 26; a++)
      dot(
        Math.round(cx + Math.cos((a / 26) * Math.PI * 2) * 4.5),
        Math.round(cy + Math.sin((a / 26) * Math.PI * 2) * 4.5),
      );
}

/**
 * Un muro de los lados por dentro (`w`: a lo hondo, del corte al fondo). El de la derecha
 * (`wins`), con dos ventanales por planta; el de la izquierda, con la puerta del patio.
 */
export function sideWallArt(w: number, h: number, nivel: number, wins: boolean): PixelBuffer {
  const b = new PixelBuffer(w, h);
  for (let f = 0; f < 3; f++) {
    const ok = f < nivel;
    const y1 = h - f * PITCH;
    const y0 = f === 2 ? 0 : h - (f + 1) * PITCH;
    plaster(b, 0, y0, w, y1 - y0, 71 + f + (wins ? 9 : 0), ok);
    for (let x = 0; x < w; x++)
      for (let j = 0; j < 19; j++) {
        const gap = x % 9 === 0 || j < 2 || j === 16;
        if (!ok && hash(Math.floor(x / 9), f, 5) < 0.5) continue;
        b.level = gap ? 2 : 4;
        b.set(x, y1 - 19 + j, tone(TIMBER, gap ? 0.14 : 0.36));
      }
    if (wins) sideWindows(b, y1, ok, f);
    else if (f === 0) sideDoor(b, y1, nivel > 0);
    timber(b, 0, y0, w, 7, f + 80, ok ? -0.04 : -0.16);
    timber(b, 0, y0, 4, y1 - y0, f + 84, -0.08);
    timber(b, w - 4, y0, 4, y1 - y0, f + 87, -0.08);
    if (!ok) hanging(b, 30 + f * 12, y0 + 4, 60, f + 20);
  }
  if (nivel < 3)
    for (let x = 0; x < w; x++) {
      const cut = ragged(x, wins ? 5 : 8, 26) + (wins ? 6 : 18);
      for (let y = 0; y < cut; y++) b.clear(x, y);
      b.set(x, cut, CREAM[0]);
    }
  return b;
}

function sideWindows(b: PixelBuffer, y1: number, ok: boolean, f: number): void {
  const { at, base, w, h } = SIDE_WINS;
  for (const cx of at) archWindow(b, cx, y1 - base, w, h, ok, f * 7 + cx);
}

/** La puerta que da al patio, en el muro de la izquierda (a lo hondo, por donde anda la gente). */
export const DOOR = { u0: 14, u1: 46, h: 58 } as const;
function sideDoor(b: PixelBuffer, y1: number, ok: boolean): void {
  const { u0, u1, h } = DOOR;
  const r = (u1 - u0) / 2;
  const cx = (u0 + u1) / 2;
  for (let y = y1 - h - 3; y < y1; y++)
    for (let x = u0 - 4; x < u1 + 4; x++) {
      const dy = Math.min(0, y - (y1 - h + r));
      const d = Math.hypot(x + 0.5 - cx, dy);
      if (d < r) b.clear(x, y);
      else if (d < r + 3) {
        b.level = 6;
        b.set(x, y, tone(TIMBER, (ok ? 0.62 : 0.4) + (hash(x, y >> 2, 3) - 0.5) * 0.2));
      }
    }
  b.level = 0;
}

/** Los ventanales de los lados: su centro a lo hondo, su alto sobre el suelo de la planta y su hueco. */
export const SIDE_WINS = { at: [23, 57], base: 27, w: 23, h: 58 } as const;

/**
 * El grueso del muro en un hueco (`w`: de la cara de fuera a la de dentro). `cal`: jambas y arco,
 * enlucidos; `luz`, lo mismo recién encalado, claro por el día que entra; `losa`, el umbral; `tabla`, el alféizar. `broken`: roto por arriba.
 */
export function revealArt(
  w: number,
  h: number,
  kind: 'cal' | 'luz' | 'losa' | 'tabla',
  ok: boolean,
  broken = false,
): PixelBuffer {
  const b = new PixelBuffer(w, h);
  if (kind === 'cal' || (kind === 'luz' && !ok)) plaster(b, 0, 0, w, h, 93, ok);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (kind === 'losa') {
        const joint = y % 11 === 10 || (x + (Math.floor(y / 11) % 2) * 7) % 14 === 13;
        b.level = joint ? 1 : 3;
        const v = 0.42 + (hash(x >> 1, y >> 1, 12) - 0.5) * 0.14;
        b.set(x, y, tone(STONE, joint ? 0.12 : ok ? v : v - 0.14));
      } else if (kind === 'luz' && ok) {
        // Más claro hacia fuera (a la derecha).
        b.level = 3;
        b.set(
          x,
          y,
          tone(CREAM, 0.74 + (x / w) * 0.26 - (hash(x >> 1, y >> 2, 15) < 0.12 ? 0.1 : 0)),
        );
      } else if (kind === 'tabla') {
        b.level = 3;
        b.set(x, y, tone(TIMBER, (ok ? 0.6 : 0.36) + (hash(x, y >> 3, 14) - 0.5) * 0.16));
      }
      if (broken && y < ragged(x * 3, 15, 8)) b.clear(x, y);
    }
  b.level = 0;
  return b;
}

/**
 * Un muro de fuera (de lado): enlucido claro con bandas de madera en cada forjado, sus ventanas
 * oscuras y, en el de la izquierda, la puerta.
 */
export function outerWallArt(w: number, h: number, nivel: number, door: boolean): PixelBuffer {
  const b = new PixelBuffer(w, h);
  for (let f = 0; f < 3; f++) {
    const ok = f < nivel;
    const y1 = h - f * PITCH;
    const y0 = f === 2 ? 0 : h - (f + 1) * PITCH;
    plaster(b, 0, y0, w, y1 - y0, 51 + f, ok);
    if (door && f === 0) sideDoor(b, y1, nivel > 0);
    else if (door) {
      for (const cx of [26, 56]) {
        b.level = 5;
        b.rect(cx - 8, y1 - 66, 16, 34, TIMBER[ok ? 3 : 2]!);
        b.level = 0;
        b.rect(cx - 6, y1 - 64, 12, 30, ok ? '#3b2a1e' : '#120e16');
        b.level = 4;
        b.vline(cx, y1 - 64, 30, TIMBER[2]);
        b.hline(cx - 6, y1 - 50, 12, TIMBER[2]);
      }
      b.level = 0;
    } else sideWindows(b, y1, ok, f);
    timber(b, 0, y0, w, 10, f + 180, ok ? 0 : -0.12);
    if (!ok) hanging(b, 24 + f * 14, y0 + 8, 70, f + 40);
  }
  // Zócalo de piedra.
  for (let y = h - 13; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!alpha(b.get(x, y))) continue;
      const row = Math.floor((h - 1 - y) / 6);
      const joint = (h - 1 - y) % 6 === 5 || (x + row * 5) % 11 === 0;
      b.level = joint ? 2 : 5;
      b.set(
        x,
        y,
        tone(
          STONE,
          joint ? 0.1 : 0.45 + (hash(Math.floor((x + row * 5) / 11), row, 4) - 0.5) * 0.3,
        ),
      );
    }
  if (nivel < 3)
    for (let x = 0; x < w; x++) {
      const cut = ragged(x, door ? 8 : 5, 26) + (door ? 18 : 6);
      for (let y = 0; y < cut; y++) b.clear(x, y);
      b.set(x, cut, CREAM[0]);
    }
  b.level = 0;
  return b;
}

/** El corte de un muro (en el plano de delante): sillarejo azulado con el enlucido a cada lado. */
export function cutWallArt(w: number, h: number, nivel: number, seed: number): PixelBuffer {
  const b = new PixelBuffer(w, h);
  const cut = (x: number) => (nivel < 3 ? 14 + ragged(x * 3, seed, 22) : 0);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (y < cut(x)) continue;
      const row = Math.floor(y / 4);
      const joint = y % 4 === 3 || (x + (row % 2) * 3) % 7 === 6;
      const v = joint ? 0.05 : 0.42 + (hash((x + (row % 2) * 3) / 7, row, seed) - 0.5) * 0.5;
      const skin = x === 0 || x === w - 1;
      b.level = joint ? 1 : 2;
      b.set(x, y, skin ? CREAM[nivel > 2 - Math.floor(y / PITCH) ? 3 : 1]! : tone(NAVY, v));
    }
  b.level = 0;
  return b;
}

/**
 * El suelo (visto desde arriba; la fila de abajo, el corte): losas irregulares y tierra, hierba y
 * musgo hacia el pie del roble (`cx`, a `cz` del corte) y, desde el nivel 1, el círculo tallado.
 * En ruinas, tierra, hierbajos y cascotes.
 */
export function floorArt(w: number, d: number, nivel: number, cx: number, cz: number): PixelBuffer {
  const b = new PixelBuffer(w, d);
  // Las losas, a la buena de Dios (Voronoi).
  const rng = new Rng('losas');
  const seeds = Array.from({ length: Math.round((w * d) / 150) }, () => ({
    x: rng.next() * w,
    y: rng.next() * d,
    v: rng.next(),
  }));
  for (let y = 0; y < d; y++)
    for (let x = 0; x < w; x++) {
      const z = d - 1 - y;
      const e = Math.hypot((x - cx) / 104, (z - cz) / 34);
      const n = noise(x / 12, y / 5, 13) * 0.7 + noise(x / 4, y / 2, 14) * 0.3;
      let a = 1e9;
      let c = 1e9;
      let v = 0;
      for (const s of seeds) {
        const q = Math.hypot(s.x - x, (s.y - y) * 1.5);
        if (q < a) [c, a, v] = [a, q, s.v];
        else if (q < c) c = q;
      }
      const joint = c - a < 1.4;
      const green = e + (n - 0.5) * 0.7;
      const slab = nivel > 0 ? n > 0.24 : n > 0.72;
      if (green < 0.7 || (nivel === 0 && n < 0.42)) {
        b.level = 2;
        b.set(x, y, tone(GRASS, 0.3 + n * 0.5 + (hash(x >> 1, y, 6) - 0.5) * 0.3));
      } else if (slab && !joint) {
        b.level = 3;
        b.set(
          x,
          y,
          tone(
            nivel > 0 ? ['#4b3a34', '#614a3e', '#7a5e4b', '#93745a'] : DIRT,
            0.32 + v * 0.42 + (n - 0.5) * 0.3,
          ),
        );
      } else {
        b.level = 1;
        b.set(x, y, tone(joint && slab ? GRASS : DIRT, 0.2 + n * 0.4));
      }
      if (nivel > 0) {
        // El círculo: dos aros claros con marcas entre medias.
        const ring = Math.hypot((x - cx) / 92, (z - cz) / 32);
        const ang = (Math.atan2((z - cz) / 32, (x - cx) / 92) / Math.PI) * 24;
        const on =
          Math.abs(ring - 1) < 0.022 ||
          Math.abs(ring - 0.84) < 0.022 ||
          (ring > 0.88 && ring < 0.96 && Math.abs(ang - Math.round(ang)) < 0.13);
        const band = ring > 0.82 && ring < 1.02;
        if (band) {
          b.level = on ? 1 : 4;
          b.set(x, y, on ? '#e2c98e' : tone(STONE, 0.34 + (n - 0.5) * 0.5));
        }
      }
    }
  b.level = 0;
  return b;
}

/** Bajo el suelo, en el corte: la tierra con las raíces que bajan y los cimientos a los lados. */
export function underArt(w: number, h: number, cx: number, wall: number): PixelBuffer {
  const b = new PixelBuffer(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const row = Math.floor(y / 6);
      const side = Math.min(x, w - 1 - x);
      const inWall = side < wall + 8 + row * 1.5 && y > 5;
      if (inWall) {
        const joint = y % 6 === 5 || (x + (row % 2) * 6) % 12 === 11;
        b.set(
          x,
          y,
          tone(NAVY, joint ? 0 : 0.18 + hash(Math.floor((x + (row % 2) * 6) / 12), row, 2) * 0.3),
        );
      } else {
        const n = noise(x / 15, y / 5, 4) * 0.7 + hash(x >> 1, y, 5) * 0.3;
        const deep = y / h;
        b.set(
          x,
          y,
          tone(['#181018', '#211519', '#2c1d1d', '#3b2822'], 0.75 * n + 0.42 * (1 - deep) - 0.1),
        );
      }
      if (y < 3 && !inWall) b.set(x, y, tone(GRASS, 0.5 - y * 0.2 + hash(x, y, 8) * 0.3));
    }
  // Las raíces: bajan a tirones y se parten.
  const rng = new Rng('raices');
  const root = (x: number, y: number, dx: number, t: number) => {
    while (t > 0.5 && y < h - 4) {
      const r = Math.max(0, Math.round(t / 2));
      for (let i = -r; i <= r; i++)
        b.set(x + i, y, i <= -r ? '#8a6242' : i < r ? '#5f4231' : '#2f1e1e');
      if (rng.chance(0.75)) y++;
      x +=
        Math.sign(dx) * (rng.chance(Math.min(0.95, Math.abs(dx))) ? 1 : 0) +
        (rng.chance(0.1) ? 1 : 0);
      t -= 0.055;
      if (t > 1.6 && rng.chance(0.045)) root(x, y, dx > 0 ? dx - 0.7 : dx + 0.7, t * 0.7);
    }
  };
  for (const [ox, dx, t] of [
    [-44, -0.8, 5],
    [-20, -0.35, 6],
    [6, 0.15, 5],
    [30, 0.5, 6],
    [52, 0.85, 5],
  ] as const)
    root(Math.round(cx + ox), 0, dx, t);
  return b;
}

/** El suelo de una galería visto desde arriba (`w` × `d`), con el hueco del roble transparente. */
export interface Deck {
  /** Ancho de las alas de los lados y hasta dónde llega la franja del fondo (del corte). */
  wing: number;
  back: number;
  front: number;
}
export const DECK: Deck = { wing: 62, back: 54, front: 10 };

export function deckArt(w: number, d: number, under: boolean): PixelBuffer {
  const b = new PixelBuffer(w, d);
  for (let y = 0; y < d; y++)
    for (let x = 0; x < w; x++) {
      const z = d - 1 - y;
      const side = x < DECK.wing || x >= w - DECK.wing;
      if (z < (side ? DECK.front : DECK.back)) continue;
      if (under) {
        // Por debajo: las viguetas y las tablas a oscuras.
        const joist = x % 16 < 3;
        b.set(x, y, joist ? TIMBER[2] : tone(TIMBER, 0.12 + hash(x, y >> 3, 2) * 0.12));
      } else {
        const plank = y % 5 === 4 || (x + Math.floor(y / 5) * 23) % 58 === 0;
        b.level = plank ? 1 : 3;
        b.set(
          x,
          y,
          tone(TIMBER, plank ? 0.2 : 0.56 + (noise(x / 18, Math.floor(y / 5), 6) - 0.5) * 0.36),
        );
      }
    }
  b.level = 0;
  return b;
}

/** El canto de una galería con su barandilla: `w` de ancho; `rail`, el alto de la barandilla. */
export function railArt(w: number, rail: number, beam: number, rope = false): PixelBuffer {
  const b = new PixelBuffer(w, rail + beam);
  timber(b, 0, rail, w, beam, 7, 0.02);
  b.hline(0, rail + beam - 1, w, TIMBER[0]);
  if (rope) {
    // Un tramo de cuerda: dos maromas que ceden en medio, con sus cabos.
    for (let x = 0; x < w; x++) {
      const s = Math.sin((x / (w - 1)) * Math.PI);
      const y = Math.round(2 + s * 4);
      const y2 = Math.round(rail * 0.55 + s * 3);
      b.level = 4;
      b.set(x, y, x % 3 ? '#b8925f' : '#7b583c');
      b.set(x, y2, x % 3 ? '#a0764a' : '#5f4231');
      if (x % 6 === 3) for (let j = y; j < rail; j++) b.set(x, j, '#8a6242');
    }
  } else {
    for (let x = 1; x < w; x += 5) {
      b.level = 3;
      b.vline(x, 3, rail - 3, TIMBER[4]);
      b.vline(x + 1, 3, rail - 3, TIMBER[2]);
    }
    b.level = 5;
    b.hline(0, 1, w, TIMBER[5]);
    b.hline(0, 2, w, TIMBER[3]);
    b.hline(0, 3, w, TIMBER[1]);
  }
  for (const x of [0, w - 3]) {
    b.level = 6;
    b.rect(x, 0, 3, rail, TIMBER[4]);
    b.vline(x + 2, 0, rail, TIMBER[2]);
    b.hline(x, 0, 3, TIMBER[5]);
  }
  b.level = 0;
  return b;
}

/** Un poste de galería con sus dos jabalcones. */
export function postArt(h: number, left: boolean, right: boolean): PixelBuffer {
  const w = 37;
  const b = new PixelBuffer(w, h);
  if (left) brace(b, 17, 26, 1, 2, 5, 4, -0.02);
  if (right) brace(b, 19, 26, 35, 2, 5, 5, -0.02);
  timber(b, 15, 0, 7, h, 3, 0.02);
  b.level = 7;
  b.rect(14, 0, 9, 3, TIMBER[4]);
  b.rect(14, h - 4, 9, 4, TIMBER[2]);
  b.level = 0;
  return b;
}

export function ladderArt(h: number): PixelBuffer {
  const b = new PixelBuffer(13, h);
  for (let y = 4; y < h; y += 7) {
    b.level = 4;
    b.rect(2, y, 9, 2, TIMBER[5]);
    b.hline(2, y + 2, 9, TIMBER[1]);
  }
  for (const x of [0, 10]) {
    b.level = 6;
    b.vline(x, 0, h, TIMBER[5]);
    b.vline(x + 1, 0, h, TIMBER[4]);
    b.vline(x + 2, 0, h, TIMBER[2]);
  }
  b.level = 0;
  return b;
}

/**
 * Una vertiente de la cubierta (`w`: del alero al caballete; `d`: a lo hondo): tejas en el alero,
 * tablas junto al caballete y, en medio, cristal entre junquillos (huecos con reflejos).
 */
export function glassRoofArt(w: number, d: number): PixelBuffer {
  const b = new PixelBuffer(w, d);
  for (let y = 0; y < d; y++)
    for (let x = 0; x < w; x++) {
      const rafter = y % 23 < 3;
      const purlin = x % 26 < 2;
      const tiles = x < 26 || y < 5 || y >= d - 5;
      const ridge = x > w - 20;
      if (rafter || ridge || (tiles && x >= 26)) {
        b.level = 5;
        b.set(x, y, tone(TIMBER, (rafter ? 0.6 : 0.36) + (noise(x / 12, y, 5) - 0.5) * 0.3));
      } else if (tiles) {
        const lip = x % 5 === 0;
        b.level = lip ? 5 : 3;
        b.set(
          x,
          y,
          tone(
            ['#321c22', '#54292a', '#7a3a30', '#9a5038'],
            (lip ? 0.75 : 0.3) + (hash(x / 5, y >> 2, 2) - 0.5) * 0.3,
          ),
        );
      } else if (purlin) {
        b.level = 4;
        b.set(x, y, TIMBER[3]);
      } else if ((x * 2 + y * 3) % 37 < 3 && hash(x, y, 7) < 0.8) {
        b.level = 1;
        b.set(x, y, '#a9cbe4');
      }
    }
  b.level = 0;
  return b;
}

/** La cercha del hastial: tirante, pares, pendolón y tornapuntas; por lo demás, abierto. */
export function trussArt(w: number, h: number, tie: number, front: boolean): PixelBuffer {
  const b = new PixelBuffer(w, h + tie);
  const mid = w / 2;
  const slope = h / mid;
  const t = front ? 9 : 6;
  const lum = front ? 0 : -0.14;
  // Tornapuntas y pendolón.
  brace(b, mid, h - 4, mid - w * 0.2, h - h * 0.52, t - 2, 21, lum);
  brace(b, mid, h - 4, mid + w * 0.2, h - h * 0.52, t - 2, 22, lum);
  timber(b, Math.round(mid - t / 2), 4, t, h, 23, lum);
  // Los pares, siguiendo la pendiente.
  for (const s of [-1, 1])
    brace(b, mid, t * 0.75, mid + s * mid, h + t * 0.75, t, 24 + s, lum + 0.04);
  timber(b, 0, h, w, tie, 27, lum);
  if (front) {
    // El canto de las tejas, por encima de los pares.
    for (let x = 0; x < w; x++) {
      const y = Math.round(Math.abs(x + 0.5 - mid) * slope);
      b.level = 8;
      const lip = x % 5 === 0;
      b.set(x, y, lip ? '#321c22' : '#9a5038');
      b.set(x, y + 1, lip ? '#321c22' : '#7a3a30');
      b.set(x, y + 2, '#321c22');
    }
    // Clavos de forja en los nudos.
    b.level = 8;
    for (const x of [mid - 3, mid + 2]) b.rect(x, h + tie / 2 - 1, 2, 2, '#8b9bb4');
    b.hline(0, h, w, TIMBER[5]);
    b.hline(0, h + tie - 1, w, TIMBER[0]);
  }
  // Por fuera de los pares no hay nada.
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (y < Math.abs(x + 0.5 - mid) * slope - 1) b.clear(x, y);
  b.level = 0;
  return b;
}

/** Restos de la ruina en el suelo: un montón de cascotes, tablas y una viga caída. */
export function rubbleArt(w: number, h: number, seed: number): PixelBuffer {
  const b = new PixelBuffer(w, h);
  const rng = new Rng(`cascotes${seed}`);
  brace(b, 2, h - 3, w - 8, h * 0.25, 5, seed, -0.08);
  for (let k = 0; k < w / 3; k++) {
    const x = rng.int(2, w - 9);
    const top = Math.sin((x / w) * Math.PI) * (h - 8);
    const y = h - 3 - Math.round(rng.next() * top);
    const rw = rng.int(4, 8);
    const rh = rng.int(3, 5);
    const ramp = rng.chance(0.4) ? CREAM : rng.chance(0.5) ? STONE : NAVY;
    const v = 0.3 + rng.next() * 0.3;
    b.level = 4;
    b.rect(x, y - rh + 3, rw, rh, tone(ramp, v));
    b.hline(x, y - rh + 3, rw, tone(ramp, v + 0.25));
    b.hline(x, y + 2, rw, tone(ramp, v - 0.25));
  }
  for (let x = 0; x < w; x++)
    if (hash(x, seed, 3) < 0.4)
      b.vline(x, h - rng.int(2, 5), 5, tone(GRASS, 0.3 + rng.next() * 0.6));
  b.level = 0;
  return b;
}
