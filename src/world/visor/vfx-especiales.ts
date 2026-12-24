/**
 * Los especiales de héroe con dibujo propio, a la altura de los efectos de las legendarias
 * (`vfx-leyendas.ts`): el estándar para los demás (usuario, 24 dic). Los ponen los gestos de
 * `gestos.ts`.
 *
 * El color sigue siendo el de su firma (`TONO_R3`): es lo que dice con qué se para. Todo sale de
 * `u`, los segundos desde que empieza la acción (en la carga, de `a`, de 0 a 1).
 */
import type { PixelBuffer } from '../../art/pixel';
import { hash } from './tonos';
import { clamp01, col, dith, dot } from './vfx-util';

export type FxEspecial = {
  k: 'especial';
  /** `junta`: lo que se le junta al arma en la carga. */
  que: 'junta' | 'brutal' | 'rayo' | 'flechas';
  color: 'rojo' | 'naranja' | 'azul';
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

/** De lo más claro a lo más oscuro. */
const TONOS = {
  rojo: ['#ffffff', '#ffe0cc', '#ff8a6a', '#e43b44', '#8a1c2c'],
  naranja: ['#ffffff', '#fff3c0', '#ffc24a', '#f77622', '#9a3a1a'],
  azul: ['#ffffff', '#d8f0ff', '#7cc8ff', '#2f86e0', '#1c4488'],
} as const;
const TIERRA = ['#c9a27a', '#8f6a4c', '#5c4232', '#38281f'].map((x) => col(x));
const tono = (f: FxEspecial, i: number) =>
  col(TONOS[f.color][Math.max(0, Math.min(4, Math.round(i)))]!);
const h = (s: number, i: number) => hash(s * 7919 + i * 131);
const out = (t: number) => 1 - (1 - clamp01(t)) ** 2;
const entre = (u: number, a: number, b: number) => u >= a && u < b;

/** La carga: la fuerza viene de fuera, en rayitas, y el filo se enciende cada vez más. */
function junta(b: PixelBuffer, f: FxEspecial): void {
  const { x, y, u: a } = f;
  if (a <= 0 || a >= 1) return;
  for (let i = 0; i < 12; i++) {
    const t = (a * 2.4 + h(f.seed, i)) % 1;
    const an = h(f.seed, i + 20) * Math.PI * 2;
    const r = (1 - t) * 20 + 3;
    for (let d = 0; d < 3; d++)
      dith(b, x + Math.cos(an) * (r + d), y + Math.sin(an) * (r + d), tono(f, 1 + d), 0.35 + t);
  }
  const R = 1.5 + a * 3 + (Math.floor(a * 26) % 2 ? 0.6 : 0);
  for (let v = -6; v <= 6; v++)
    for (let w = -6; w <= 6; w++) {
      const d = Math.hypot(v, w);
      if (d <= R * 0.55) dot(b, x + w, y + v, tono(f, 0));
      else if (d <= R) dot(b, x + w, y + v, tono(f, 2));
      else if (d <= R + 1.5) dith(b, x + w, y + v, tono(f, 3), 0.45);
    }
  if (a > 0.75)
    for (let d = 2; d < 11; d++)
      for (const [p, q] of [
        [d, 0],
        [-d, 0],
        [0, d],
        [0, -d],
      ] as const)
        dot(b, x + p, y + q, tono(f, d > 7 ? 2 : 0));
}

/** Golpe brutal: una media luna enorme que baja, y el suelo que revienta y se queda ardiendo. */
function brutal(b: PixelBuffer, f: FxEspecial): void {
  const { x, floor } = f;
  // El tajo, de lo más alto al suelo.
  const a = (f.u - 0.04) / 0.36;
  if (a >= 0 && a < 1) {
    const cx = x - 15;
    const cy = floor - 19;
    const R = 27;
    const head = -115 + 175 * out(a * 2.6);
    const tail = Math.max(-115, head - 160 * (a < 0.4 ? 1 : 1 - (a - 0.4) / 0.6));
    for (let g = tail; g <= head; g += 1) {
      const w = (g - tail) / (head - tail || 1);
      const an = (g * Math.PI) / 180;
      const th = 11 * Math.sin(Math.PI * Math.min(1, w * 0.72 + 0.08));
      for (let k = 0; k < th; k++) {
        const px = cx + Math.cos(an) * (R - k);
        const py = cy + Math.sin(an) * (R - k);
        if (py > floor + 3) continue;
        dith(b, px, py, tono(f, k < 2 ? 0 : (k / th) * 4 + (1 - w)), 0.35 + w * 1.2);
      }
    }
  }
  const t = f.u - 0.15;
  if (t < 0) return;
  // El fogonazo, con rayos largos.
  if (t < 0.12) {
    const r = 9 + t * 40;
    for (let v = -r; v <= r; v++)
      for (let w = -r; w <= r; w++) {
        const d = Math.abs(w) ** 0.6 + Math.abs(v) ** 0.6;
        const m = r ** 0.6;
        if (d < m)
          dot(b, x - 4 + w, floor - 12 + v, tono(f, d < m * 0.7 ? 0 : d < m * 0.85 ? 1 : 2));
      }
  }
  // Grietas que corren por el suelo, encendidas por dentro.
  const k = t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45;
  if (k > 0)
    for (const [dx, dy, L] of [
      [-1, 0.05, 34],
      [1, 0.05, 40],
      [-0.9, 0.2, 22],
      [0.9, 0.2, 26],
    ] as const) {
      let yy = floor + 1;
      for (let i = 0; i < L * out(t * 5); i++) {
        if (i % 4 === 0) yy = floor + 1 + dy * i + (h(f.seed, i + L) - 0.5) * 3;
        dith(b, x - 4 + dx * i, yy, tono(f, t < 0.25 ? i / L : 2 + t * 2), k);
        dith(b, x - 4 + dx * i, yy + 1, i < L * 0.6 ? tono(f, 4) : TIERRA[3]!, k);
      }
    }
  // Losas que se levantan a los lados.
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const p = t * 5 - i * 0.45;
      if (p < 0 || t > 0.9) continue;
      const H = (14 - i * 3) * out(p) * (t > 0.6 ? 1 - (t - 0.6) / 0.3 : 1);
      const bx = Math.round(x - 4 + s * (12 + i * 8));
      for (let v = 0; v < H; v++) {
        const w = Math.round(3 * (1 - (v / Math.max(1, H)) * 0.7));
        for (let q = -w; q <= w; q++)
          dot(
            b,
            bx + q + s * Math.floor(v * 0.35),
            floor + 1 - v,
            q * s === -w ? tono(f, t < 0.3 ? 2 : 3) : TIERRA[q * s < 0 ? 1 : 2]!,
          );
      }
    }
  // Piedras y ascuas.
  for (let i = 0; i < 26; i++) {
    const an = -Math.PI * (0.1 + 0.8 * h(f.seed, i));
    const v = 28 + 34 * h(f.seed, i + 40);
    const T = t * 1.35;
    const px = x - 4 + Math.cos(an) * v * T;
    const py = floor - 4 + Math.sin(an) * v * T * 1.5 + 70 * T * T;
    if (py > floor + 1 || T > 1) continue;
    if (i % 3) dot(b, px, py, tono(f, 1 + T * 4));
    else for (let q = 0; q < 3; q++) for (let w = 0; w < 3; w++) dot(b, px + w, py + q, TIERRA[q]!);
  }
}

/** Un rayo quebrado y gordo, con sus ramas. */
function quebrado(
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

/** Rayo: del bastón al blanco, el cielo contesta y al enemigo le quedan chispazos por el cuerpo. */
function rayo(b: PixelBuffer, f: FxEspecial): void {
  const { x, y, x0, y0, floor, u } = f;
  const fase = Math.floor(u * 18);
  if (entre(u, 0, 0.3)) quebrado(b, f, x0, y0, x, y, fase, u < 0.2 ? 2 : 1);
  if (entre(u, 0.14, 0.42))
    quebrado(b, f, x + 12, floor - 92, x, floor, fase + 40, u < 0.32 ? 2 : 1);
  // El estallido: una estrella de puntas desiguales.
  const t = u - 0.05;
  if (entre(t, 0, 0.26))
    for (let i = 0; i < 12; i++) {
      const an = (i * Math.PI) / 6 + h(f.seed + fase, i) * 0.4;
      const L = (8 + 13 * h(f.seed + fase, i + 9)) * (1 - t * 2);
      for (let d = 0; d < L; d++) {
        dot(b, x + Math.cos(an) * d, y + Math.sin(an) * d, tono(f, (d / L) * 3));
        if (d < L * 0.5) dot(b, x + Math.cos(an) * d + 1, y + Math.sin(an) * d, tono(f, 1));
      }
    }
  // La onda por el suelo donde cae el del cielo.
  const s = (u - 0.16) / 0.4;
  if (entre(s, 0, 1))
    for (let g = 0; g < 360; g += 3) {
      const an = (g * Math.PI) / 180;
      const r = 6 + out(s) * 32;
      dith(
        b,
        x + Math.cos(an) * r,
        floor + 1 + Math.sin(an) * r * 0.2,
        tono(f, 1 + s * 3),
        1.3 - s,
      );
    }
  // Chispazos que le recorren y humo.
  if (entre(u, 0.4, 1.05) && fase % 3)
    for (let i = 0; i < 3; i++) {
      const px = x + 4 + (h(f.seed + fase, i) - 0.5) * 18;
      const py = floor - 3 - h(f.seed + fase, i + 5) * 13;
      quebrado(b, f, px, py, px + (h(fase, i) - 0.5) * 16, py - 7, fase + i, 0);
    }
  if (entre(u, 0.45, 1.2))
    for (let i = 0; i < 10; i++) {
      const p = (u - 0.45) / 0.75;
      const px = x + 4 + (h(f.seed, i) - 0.5) * 14 + Math.sin(p * 5 + i) * 2;
      const py = floor - 22 - p * 20 - h(f.seed, i + 4) * 8;
      for (let q = 0; q < 3; q++) dith(b, px + (q % 2), py + q, col('#6a6070'), 0.6 * (1 - p));
    }
}

/** Lluvia de flechas: suben en haz y caen en diagonal, cada una con su estela; se quedan clavadas. */
function flechas(b: PixelBuffer, f: FxEspecial): void {
  const { x, x0, y0, floor, u } = f;
  const flecha = (px: number, py: number, ux: number, uy: number, cola: number, k = 1) => {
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
  };
  // Las que suben.
  for (let i = 0; i < 9; i++) {
    const t = (u - Math.floor(i / 3) * 0.13) / 0.32;
    if (t < 0 || t > 1) continue;
    const an = -1.32 + (i % 3) * 0.2;
    flecha(
      x0 + Math.cos(an) * t * 110,
      y0 + Math.sin(an) * t * 110,
      Math.cos(an),
      Math.sin(an),
      18,
    );
  }
  // Las que caen: la zona entera, de izquierda a derecha y vuelta.
  const an = 1.18;
  const ux = Math.cos(an);
  const uy = Math.sin(an);
  for (let i = 0; i < 34; i++) {
    const t0 = 0.4 + i * 0.018 + h(f.seed, i) * 0.06;
    const fx = x - 34 + ((i * 29) % 78) + h(f.seed, i + 9) * 4;
    const fy = floor - 3 + h(f.seed, i + 30) * 8;
    const t = (u - t0) / 0.2;
    if (t < 0) continue;
    if (t < 1) flecha(fx - ux * (1 - t) * 105, fy - uy * (1 - t) * 105, ux, uy, 34);
    else {
      const v = u - t0 - 0.2;
      const k = u < 1.35 ? 1 : 1 - (u - 1.35) / 0.25;
      if (k <= 0) continue;
      // Clavada: tiembla un instante.
      const z = v < 0.12 ? Math.sin(v * 90) * 0.08 : 0;
      flecha(fx, fy, Math.cos(an + z), Math.sin(an + z), 0, k);
      // La salpicadura de luz.
      if (v < 0.2) {
        const p = v / 0.2;
        for (let g = 0; g < 360; g += 20)
          dith(
            b,
            fx + Math.cos((g * Math.PI) / 180) * (2 + p * 8),
            fy + 1 + Math.sin((g * Math.PI) / 180) * (0.6 + p * 2),
            tono(f, p * 3),
            1.2 - p,
          );
        for (let q = 0; q < 3; q++)
          dot(
            b,
            fx + (q - 1) * (2 + p * 5),
            fy - 2 - p * 9 * (q === 1 ? 1.4 : 1),
            tono(f, 1 + p * 2),
          );
      }
    }
  }
}

export function drawEspecial(b: PixelBuffer, f: FxEspecial): void {
  if (f.u < 0) return;
  if (f.dir < 0) {
    // Hacia la izquierda: el mismo dibujo, dado la vuelta en torno a donde da.
    const alReves = Object.create(b) as PixelBuffer;
    alReves.set = (x, y, c) => b.set(2 * Math.round(f.x) - Math.round(x), y, c);
    return drawEspecial(alReves, { ...f, dir: 1, x0: 2 * f.x - f.x0 });
  }
  ({ junta, brutal, rayo, flechas })[f.que](b, f);
}

/** La luz que dan (`luces.ts`). */
export function lucesEspecial(
  f: FxEspecial,
): { x: number; y: number; color: string; r: number; k: number }[] {
  const luz = (x: number, y: number, r: number, k: number) =>
    k > 0 ? [{ x, y, color: TONOS[f.color][2], r, k: Math.min(1, k) }] : [];
  const { u } = f;
  if (u < 0) return [];
  if (f.que === 'junta') return u < 1 ? luz(f.x, f.y, 24 + u * 26, u) : [];
  if (f.que === 'brutal')
    return luz(f.x - 4, f.floor - 8, 92, u < 0.15 ? 0.3 : 1.2 - (u - 0.15) * 1.7);
  if (f.que === 'rayo')
    return u < 0.45
      ? [
          ...luz(f.x, f.y, 100, Math.floor(u * 18) % 2 ? 1 : 0.7),
          ...luz(f.x0, f.y0, 40, u < 0.3 ? 0.8 : 0),
        ]
      : luz(f.x, f.y, 30, 0.5 - (u - 0.45));
  return u < 0.4
    ? luz(f.x0, f.y0, 34, 0.7 - u)
    : luz(f.x, f.floor - 8, 66, 0.9 - Math.abs(u - 0.75) * 1.6);
}
