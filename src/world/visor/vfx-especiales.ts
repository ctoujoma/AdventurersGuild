/**
 * Los especiales de héroe con dibujo propio, a la altura de los efectos de las legendarias
 * (`vfx-leyendas.ts`): el estándar para los demás (usuario, 24 dic). Los ponen los gestos de
 * `gestos.ts`.
 *
 * El color sigue siendo el de su firma (`TONO_R3`): es lo que dice con qué se para. Todo sale de
 * `u`, los segundos desde que empieza la acción (en la carga, de `a`, de 0 a 1).
 */
import type { PixelBuffer } from '../../art/pixel';
import {
  entre,
  flechaDeLuz,
  type FxEspecial,
  h,
  out,
  quebrado,
  TIERRA,
  tono,
  TONOS,
} from './piezas-fx';
import { desgarro, escudazo, provocar, tajo } from './vfx-guerrero';
import { cuchillo, danza, golpeBajo, hojaVeneno, punalada } from './vfx-picaro';
import { barreraFx, bola, escarcha, plaga } from './vfx-mago';
import { atadura, bendicion, curar, lanzaLuz, levantar, luzSagrada } from './vfx-clerigo';
import { apunta, disparo, flechaFuego, grito, trampaFx } from './vfx-explorador';
import { col, dith, dot } from './vfx-util';

export type { FxEspecial };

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

/** Rayo: del bastón al blanco, el cielo contesta y al enemigo le quedan chispazos por el cuerpo. */
function rayo(b: PixelBuffer, f: FxEspecial): void {
  const { x, y, x0, y0, floor, u } = f;
  const fase = Math.floor(u * 18);
  if (entre(u, 0, 0.3)) quebrado(b, f, x0, y0, x, y, fase, u < 0.2 ? 2 : 1);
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
  // La onda por el suelo, bajo el golpe.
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
  const flecha = (px: number, py: number, ux: number, uy: number, cola: number, k = 1) =>
    flechaDeLuz(b, f, px, py, ux, uy, cola, k);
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
    alReves.get = (x, y) => b.get(2 * Math.round(f.x) - Math.round(x), y);
    const spr = f.spr && { ...f.spr, x: 2 * f.x - f.spr.x, left: !f.spr.left };
    return drawEspecial(alReves, { ...f, dir: 1, x0: 2 * f.x - f.x0, ...(spr ? { spr } : {}) });
  }
  ({
    junta,
    brutal,
    rayo,
    flechas,
    escudazo,
    tajo,
    desgarro,
    provocar,
    punalada,
    cuchillo,
    hojaVeneno,
    golpeBajo,
    danza,
    bola,
    plaga,
    escarcha,
    barrera: barreraFx,
    lanzaLuz,
    luzSagrada,
    atadura,
    curar,
    bendicion,
    levantar,
    apunta,
    disparo,
    flechaFuego,
    trampa: trampaFx,
    grito,
  })[f.que](b, f);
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
  const viaja = (t: number) => f.x0 + (f.x - f.x0) * Math.max(0, Math.min(1, t));
  switch (f.que) {
    case 'bola':
      return u < 0.4
        ? luz(viaja((u - 0.05) / 0.35), f.y0, 46, 0.8)
        : luz(f.x, f.y, 100, 1.2 - (u - 0.4) * 1.3);
    case 'plaga':
      return luz(viaja(u / 0.42), f.floor - 8, 60, Math.min(0.8, 1.7 - u));
    case 'escarcha':
      return luz(
        viaja(u / 0.38),
        f.floor - 8,
        u < 0.38 ? 40 : 60,
        0.9 - Math.max(0, u - 0.4) * 0.8,
      );
    case 'barrera':
    case 'curar':
    case 'bendicion':
      return luz(f.x, f.floor - 14, 40, u < 0.2 ? 0 : 0.8 - (u - 0.2) * 0.8);
    case 'levantar':
      return luz(f.x, f.floor - 18, 66, u < 0.3 ? 0 : 1 - (u - 0.3) * 0.9);
    case 'lanzaLuz':
      return luz(viaja((u - 0.1) / 0.25), f.y0, u < 0.35 ? 44 : 84, u < 0.1 ? 0 : 1.2 - u * 1.3);
    case 'luzSagrada':
      return luz(f.x + 10, f.floor - 20, 100, u < 0.2 ? 0 : 1.1 - Math.abs(u - 0.6) * 1.6);
    case 'atadura':
      return luz(f.x + 4, f.y, 54, 0.9 - Math.abs(u - 0.6) * 1.1);
    case 'disparo':
      return luz(f.x, f.y0, 80, 1.1 - u * 2.4);
    case 'flechaFuego':
      return u < 0.25
        ? luz(viaja(u / 0.25), f.y0, 38, 0.8)
        : luz(f.x + 4, f.floor - 8, 74, 1.1 - (u - 0.25) * 1.1);
    case 'trampa':
      return luz(f.x, f.floor - 8, 44, 0.9 - u * 2);
    case 'grito':
    case 'apunta':
      return [];
  }
  if (f.que === 'punalada') return luz(f.x + 6, f.y, 58, u < 0.3 ? 0 : 1 - (u - 0.32) * 2.4);
  if (f.que === 'cuchillo')
    return u < 0.4
      ? luz(f.x0 + (f.x - f.x0) * Math.max(0, (u - 0.12) / 0.28), f.y0, 28, u < 0.12 ? 0 : 0.6)
      : luz(f.x, f.y0, 52, 1 - (u - 0.4) * 2.6);
  if (f.que === 'hojaVeneno')
    return luz(f.x + 4, f.y - 4, 46, u < 0.18 ? 0 : 0.9 - (u - 0.18) * 0.9);
  if (f.que === 'golpeBajo')
    return luz(f.x + 2, f.floor - 5, 50, u < 0.16 ? 0 : 0.9 - (u - 0.18) * 2);
  if (f.que === 'danza') return luz(f.x, f.y, 60, entre(u, 0.36, 0.94) ? 0.8 : 0);
  if (f.que === 'escudazo')
    return u < 0.2 ? luz(f.x0, f.y0, 44, 0.8) : luz(f.x, f.y, 84, 1.1 - (u - 0.2) * 2);
  if (f.que === 'tajo') return luz(f.x + (u - 0.2) * 60, f.y0, 70, 0.95 - Math.abs(u - 0.25) * 1.8);
  if (f.que === 'desgarro')
    return luz(f.x + 4, f.y, u < 0.76 ? 44 : 74, u < 0.18 ? 0 : 1.7 - u * 1.3);
  if (f.que === 'provocar') return luz(f.x0, f.floor - 13, 38, u < 0.12 ? 0 : 0.8 - u * 0.65);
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
