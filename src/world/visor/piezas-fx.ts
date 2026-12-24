/**
 * Las piezas de los especiales con dibujo propio, sueltas, para montar con ellas las habilidades
 * nuevas (`docs/especiales.md`). Todas toman de `f` el color, la semilla y el suelo.
 */
import { hash } from './tonos';
import type { PixelBuffer } from '../../art/pixel';
import { clamp01, col, dith, dot } from './vfx-util';

/** De lo más claro a lo más oscuro. */
export const TONOS = {
  rojo: ['#ffffff', '#ffe0cc', '#ff8a6a', '#e43b44', '#8a1c2c'],
  naranja: ['#ffffff', '#fff3c0', '#ffc24a', '#f77622', '#9a3a1a'],
  azul: ['#ffffff', '#d8f0ff', '#7cc8ff', '#2f86e0', '#1c4488'],
  verde: ['#ffffff', '#e8ffc0', '#a8ec5a', '#4fb844', '#22683a'],
  amarillo: ['#ffffff', '#fff8c8', '#fee761', '#f0a830', '#96601c'],
  morado: ['#ffffff', '#f4dcff', '#d08cf0', '#9b4fc8', '#4e2468'],
} as const;

export type FxEspecial = {
  k: 'especial';
  /** `junta`: lo que se le junta al arma en la carga. */
  que:
    | 'junta'
    | 'brutal'
    | 'rayo'
    | 'flechas'
    | 'escudazo'
    | 'tajo'
    | 'desgarro'
    | 'provocar'
    | 'punalada'
    | 'cuchillo'
    | 'hojaVeneno'
    | 'golpeBajo'
    | 'danza';
  color: keyof typeof TONOS;
  /** Dónde da (o, en la carga, la punta del arma). */
  x: number;
  y: number;
  /** De dónde sale. */
  x0: number;
  y0: number;
  /** Hacia dónde pega (1: a la derecha, como están escritos). */
  dir: number;
  floor: number;
  /** Segundos de la acción (en `junta`, de 0 a 1). */
  u: number;
  seed: number;
};

export const TIERRA = ['#c9a27a', '#8f6a4c', '#5c4232', '#38281f'].map((x) => col(x));
export const tono = (f: FxEspecial, i: number) =>
  col(TONOS[f.color][Math.max(0, Math.min(4, Math.round(i)))]!);
export const h = (s: number, i: number) => hash(s * 7919 + i * 131);
export const out = (t: number) => 1 - (1 - clamp01(t)) ** 2;
export const entre = (u: number, a: number, b: number) => u >= a && u < b;

/** Un escudo redondo de luz: borde macizo, campo transparente, cruz y bloca. */
export function escudoDeLuz(
  b: PixelBuffer,
  f: FxEspecial,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  k: number,
): void {
  if (k <= 0) return;
  for (let v = -Math.ceil(ry); v <= ry; v++)
    for (let w = -Math.ceil(rx); w <= rx; w++) {
      const d = Math.hypot(w / rx, v / ry);
      if (d > 1) continue;
      const borde = d > 0.84;
      const aro = d > 0.68 && !borde;
      const bloca = d < 0.24;
      const cruz = Math.abs(w) < Math.max(0.8, rx * 0.1) || Math.abs(v) < 1;
      const luz = (w / rx + v / ry) * 0.9;
      const i = borde ? 1 + luz : bloca ? 0.4 + luz : aro ? 3.4 : cruz ? 2 : 3;
      dith(b, cx + w, cy + v, tono(f, i), (borde || bloca ? 1.2 : cruz ? 0.8 : 0.42) * k);
    }
}

/** Un aro de pie, en escorzo: la onda de un golpe que va hacia delante. */
export function aroDePie(
  b: PixelBuffer,
  f: FxEspecial,
  x: number,
  y: number,
  r: number,
  k: number,
): void {
  for (let g = 0; g < 360; g += 3) {
    const an = (g * Math.PI) / 180;
    for (let e = 0; e < 2; e++) {
      const Y = y + Math.sin(an) * (r - e);
      if (Y > f.floor + 2) continue;
      dith(b, x + Math.cos(an) * (r - e) * 0.36, Y, tono(f, e * 2 + (1 - k) * 2), k);
    }
  }
}

/** Un corte: huso gordo en el centro y afilado en las puntas, de `an` radianes. */
export function corte(
  b: PixelBuffer,
  f: FxEspecial,
  x: number,
  y: number,
  an: number,
  L: number,
  gordo: number,
  hasta: number,
  i0: number,
): void {
  const ux = Math.cos(an);
  const uy = Math.sin(an);
  for (let d = -L; d <= -L + 2 * L * hasta; d += 0.6) {
    const w = 1 - (d / L) ** 2;
    const n = gordo * w;
    // Un poco curvo, como un zarpazo.
    const c = w * 5;
    for (let e = -n; e <= n; e += 0.6)
      dot(
        b,
        x + ux * d - uy * (e + c),
        y + uy * d + ux * (e + c),
        tono(f, i0 + (Math.abs(e) / Math.max(0.6, n)) * 3),
      );
  }
}

/** Un rayo quebrado y gordo, con sus ramas. */
export function quebrado(
  b: PixelBuffer,
  f: FxEspecial,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  fase: number,
  g: number,
): void {
  const L = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(4, Math.round(L / 9));
  const nx = -(y1 - y0) / (L || 1);
  const ny = (x1 - x0) / (L || 1);
  let px = x0;
  let py = y0;
  for (let i = 1; i <= n; i++) {
    const j = i === n ? 0 : (h(f.seed + fase * 17, i) - 0.5) * 13;
    const x = x0 + ((x1 - x0) * i) / n + nx * j;
    const y = y0 + ((y1 - y0) * i) / n + ny * j;
    const m = Math.ceil(Math.max(Math.abs(x - px), Math.abs(y - py)));
    for (let q = 0; q <= m; q++) {
      const X = px + ((x - px) * q) / m;
      const Y = py + ((y - py) * q) / m;
      for (let e = -g - 1; e <= g + 1; e++) {
        const c = Math.abs(e) > g ? tono(f, 3) : Math.abs(e) === g ? tono(f, 2) : tono(f, 0);
        if (Math.abs(e) > g) dith(b, X + nx * e, Y + ny * e, c, 0.55);
        else dot(b, X + nx * e, Y + ny * e, c);
      }
    }
    // Una rama de cada dos quiebros.
    if (g > 1 && i % 2 === 1 && i < n) {
      const s = h(f.seed + fase, i + 30) < 0.5 ? -1 : 1;
      quebrado(b, f, x, y, x + (x1 - x0) * 0.13 + nx * s * 13, y + ny * s * 13, fase + i, 0);
    }
    px = x;
    py = y;
  }
}

/** Una flecha de la acción, con la punta en `px, py`, su estela (`cola`, px) y lo que se ve (`k`). */
export function flechaDeLuz(
  b: PixelBuffer,
  f: FxEspecial,
  px: number,
  py: number,
  ux: number,
  uy: number,
  cola: number,
  k = 1,
): void {
  // La estela: gorda y clara junto a la flecha, se afina y se apaga.
  for (let d = 0; d < cola; d++) {
    const w = d / cola;
    const X = px - ux * (d + 8);
    const Y = py - uy * (d + 8);
    dith(b, X, Y, tono(f, w * 3), 1.3 - w);
    if (w < 0.7) dith(b, X + 1, Y, tono(f, 2 + w * 2), 1.2 - w);
    if (w < 0.35) dith(b, X - 1, Y, tono(f, 2), 1);
  }
  for (let d = 0; d < 12; d++) {
    const X = px - ux * d;
    const Y = py - uy * d;
    dith(b, X + 1, Y, col('#3a2a30'), k);
    dith(b, X, Y, d < 4 ? tono(f, 0) : col('#e0b07a'), k);
  }
  // La punta y las plumas.
  for (const s of [-1, 1]) {
    dith(b, px - ux * 2 + uy * s, py - uy * 2 - ux * s, tono(f, 1), k);
    for (let d = 9; d < 13; d++)
      dith(b, px - ux * d + uy * s * 1.4, py - uy * d - ux * s * 1.4, tono(f, d % 2 ? 1 : 2), k);
  }
}

/** Un fogonazo: `n` puntas desiguales de hasta `L` px, macizas en el centro. */
export function fogonazo(
  b: PixelBuffer,
  f: FxEspecial,
  x: number,
  y: number,
  n: number,
  L: number,
  giro = 0,
): void {
  for (let i = 0; i < n; i++) {
    const an = (i * Math.PI * 2) / n + giro;
    const l = L * (0.38 + 0.62 * h(f.seed, i + 3));
    for (let d = 0; d < l; d++) {
      dot(b, x + Math.cos(an) * d, y + Math.sin(an) * d, tono(f, (d / l) * 2.6));
      if (d < l * 0.6) dot(b, x + Math.cos(an) * d, y + Math.sin(an) * d + 1, tono(f, 1));
    }
  }
}

/** Un barrido en redondo: media luna de `cola` a `cabeza` (grados), en una elipse `RX`×`RY`. */
export function barrido(
  b: PixelBuffer,
  f: FxEspecial,
  cx: number,
  cy: number,
  RX: number,
  RY: number,
  cabeza: number,
  cola: number,
  gordo: number,
): void {
  for (let g = cabeza; g <= cola; g += 0.7) {
    const w = 1 - (g - cabeza) / (cola - cabeza || 1);
    const an = (g * Math.PI) / 180;
    const th = gordo * Math.sin(Math.PI * Math.min(1, w * 0.75 + 0.06));
    for (let k = 0; k < th; k++)
      dith(
        b,
        cx + Math.cos(an) * (RX - k * 1.15),
        cy + Math.sin(an) * (RY - k * 0.75),
        tono(f, k < 2 ? 0 : (k / th) * 3.6 + (1 - w)),
        0.35 + w * 1.2,
      );
  }
}

/** Un arco que se abre hacia delante (una voz, una onda): radio `r`, medio ángulo `M`. */
export function arcoDeOnda(
  b: PixelBuffer,
  f: FxEspecial,
  x: number,
  y: number,
  r: number,
  M: number,
  gordo: number,
  tono0: number,
  k: number,
): void {
  for (let an = -M; an <= M; an += 1 / (r + 4))
    for (let e = 0; e < gordo; e++) {
      const Y = y + Math.sin(an) * (r - e);
      if (Y <= f.floor + 2)
        dith(
          b,
          x + Math.cos(an) * (r - e),
          Y,
          tono(f, e + tono0),
          k * (1 - (Math.abs(an) / M) ** 4 * 0.6),
        );
    }
}

/** La estela gorda de un salto en arco: de `x0` a `x1`, `alto` px arriba; `p`, por dónde va (0 a 1). */
export function estelaDeSalto(
  b: PixelBuffer,
  f: FxEspecial,
  x0: number,
  x1: number,
  y: number,
  alto: number,
  p: number,
  gordo: number,
): void {
  if (p <= 0 || p > 1.5) return;
  const cabeza = Math.min(1, p);
  const cola = Math.max(0, p - 0.5);
  for (let s = cola; s <= cabeza; s += 0.006) {
    const w = (s - cola) / (cabeza - cola || 1);
    const X = x0 + (x1 - x0) * out(s);
    const Y = y - Math.sin(s * Math.PI) * alto;
    const n = gordo * w;
    for (let e = -n; e <= n; e++)
      dith(b, X, Y + e, tono(f, (1 - w) * 2 + (Math.abs(e) / (n || 1)) * 2.4), 0.25 + w);
  }
}

/** Gotas que saltan de una herida hacia `an` (radianes, 0 a la derecha y π/2 arriba), caen y manchan el suelo. */
export function gotas(
  b: PixelBuffer,
  f: FxEspecial,
  x: number,
  y: number,
  t: number,
  n: number,
  { an, abre, v, mas }: { an: number; abre: number; v: number; mas: number },
): void {
  if (t < 0) return;
  for (let i = 0; i < n; i++) {
    const a = an + (h(f.seed, i + 60) - 0.5) * 2 * abre;
    const V = v + mas * h(f.seed, i + 90);
    const X = x + Math.cos(a) * V * Math.min(t, 0.6);
    const Y = y - Math.sin(a) * V * t * 1.4 + 95 * t * t;
    if (Y < f.floor) {
      dot(b, X, Y, tono(f, 3));
      if (i % 2) dot(b, X, Y - 1, tono(f, i % 4 === 1 ? 2 : 3));
      if (i % 4 === 0) dot(b, X + 1, Y, tono(f, 4));
    } else if (i % 2)
      for (let q = 0; q < 3; q++) dith(b, X + q, f.floor + (i % 3), tono(f, 4), 1.2 - t);
  }
}

/** Una daga de acero con el canto de la firma, la punta hacia `an` (radianes). */
export function dagaDeLuz(
  b: PixelBuffer,
  f: FxEspecial,
  x: number,
  y: number,
  an: number,
  k: number,
): void {
  const ux = Math.cos(an);
  const uy = Math.sin(an);
  for (let d = -4; d <= 6; d += 0.5) {
    const c = d < -1 ? col('#5c4232') : d < 0 ? tono(f, 2) : col('#ffffff');
    dith(b, x + ux * d, y + uy * d, c, k);
    if (d >= 0 && d < 5) dith(b, x + ux * d - uy, y + uy * d + ux, tono(f, 2), k);
  }
  for (const s of [-1.6, 1.6]) dith(b, x - ux - uy * s, y - uy + ux * s, tono(f, 3), k);
}

const CALAVERA = [
  '..#####..',
  '.#######.',
  '#########',
  '#..###..#',
  '#..###..#',
  '####.####',
  '.#######.',
  '..#.#.#..',
  '..#.#.#..',
];

/** Una calavera de humo, pequeña, que ondea (`k`: lo que se ve). */
export function calavera(b: PixelBuffer, f: FxEspecial, x: number, y: number, k: number): void {
  if (k <= 0) return;
  CALAVERA.forEach((fila, j) => {
    const onda = Math.sin(f.u * 9 + j * 0.8) * 0.7;
    [...fila].forEach((c, i) => {
      dith(
        b,
        x - 4 + i + onda,
        y - 4 + j,
        c === '#' ? tono(f, j < 3 ? 1 + j * 0.5 : 2.4) : tono(f, 4),
        c === '#' ? k : j > 2 && i > 0 && i < 8 ? k : 0,
      );
    });
  });
  // El rastro, por debajo.
  for (let j = 0; j < 7; j++)
    for (let i = -2; i <= 2; i++)
      dith(
        b,
        x + i + Math.sin(f.u * 9 + (j + 9) * 0.8) * 1.4,
        y + 6 + j,
        tono(f, 3),
        k * (0.6 - j * 0.08),
      );
}
