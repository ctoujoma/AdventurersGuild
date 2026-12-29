/** Los especiales del clérigo. El Castigo se queda con su columna (`vfx-r3.ts`). Las piezas, en `piezas-fx.ts`. */
import type { PixelBuffer } from '../../art/pixel';
import {
  alas,
  aureola,
  cadena,
  destellos,
  estrella,
  fogonazo,
  type FxEspecial,
  h,
  haz,
  out,
  tono,
} from './piezas-fx';
import { clamp01, dith, dot } from './vfx-util';

/** Lanza de luz: una lanza entera que cruza, atraviesa y se queda clavada mientras se deshace. */
export function lanzaLuz(b: PixelBuffer, f: FxEspecial): void {
  const { x, x0, y0, u } = f;
  const lanza = (X: number, k: number) => {
    for (let d = 0; d < 30; d++) {
      dith(b, X - d, y0, tono(f, d < 20 ? 0 : 1), k);
      if (d > 6) dith(b, X - d, y0 + 1, tono(f, 2 + d / 24), k);
    }
    // La punta, y las dos aletas.
    for (let d = 0; d < 9; d++) {
      const n = d < 5 ? d * 0.65 : (9 - d) * 0.8;
      for (let e = -n; e <= n; e++)
        dith(b, X + 3 - d, y0 + e, tono(f, Math.abs(e) > n - 1 ? 2 : 0), k);
    }
  };
  const p = (u - 0.1) / 0.25;
  if (p >= 0 && p < 1) {
    const X = x0 + 14 + (x + 6 - x0 - 14) * p;
    for (let d = 0; d < Math.min(46, X - x0); d++)
      for (let q = -2; q <= 2; q++)
        dith(
          b,
          X - 26 - d < x0 ? x0 : X - 26 - d,
          y0 + q,
          tono(f, 1 + Math.abs(q) + d / 20),
          0.9 - d / 46 - Math.abs(q) * 0.2,
        );
    lanza(X, 1);
    return;
  }
  const t = u - 0.35;
  if (t < 0) return;
  // El destello que ciega: una estrella de cuatro puntas larga.
  if (t < 0.24) estrella(b, f, x + 2, y0, 24 * (1 - t / 0.3), 4);
  if (t < 0.09) fogonazo(b, f, x + 2, y0, 10, 14, 0.3);
  if (t < 0.65) lanza(x + 12, 1.35 - t * 2.1);
  destellos(b, f, x, y0 + 5, 38, 20, 8, t + 0.3, clamp01((0.8 - t) * 2.5));
}

/** Luz sagrada: se abre el cielo y bajan haces inclinados sobre toda la zona. */
export function luzSagrada(b: PixelBuffer, f: FxEspecial): void {
  const { x, x0, y0, floor, u } = f;
  // El bastón contesta: un aro en la punta.
  if (u < 0.5) aureola(b, f, x0, y0, 3 + out(u * 3) * 9, 1.3 - u * 2.4);
  for (const [i, dx, w] of [
    [0, 4, 9],
    [1, -17, 5],
    [2, 24, 6],
    [3, 41, 4],
  ] as const) {
    const t = u - 0.22 - i * 0.09;
    if (t < 0) continue;
    haz(
      b,
      f,
      x + dx,
      Math.min(96, floor),
      17,
      w * out(t * 6),
      Math.min(1, t * 7) * clamp01((0.95 - t) * 2.6) * (0.9 + 0.1 * Math.sin(u * 20 + i)),
    );
  }
  const t = u - 0.5;
  if (t < 0) return;
  if (t < 0.22) estrella(b, f, x + 4, floor - 15, 17 * (1 - t / 0.26), 3);
  destellos(b, f, x + 12, floor - 2, 66, 42, 13, t, clamp01((0.95 - t) * 2.4));
}

/** Atadura: un sello en el suelo y cuatro cadenas de luz que salen, lo rodean y tiran a la vez. */
export function atadura(b: PixelBuffer, f: FxEspecial): void {
  const { x, y, floor, u } = f;
  const cx = x + 4;
  const k = clamp01((1.35 - u) * 4);
  // El sello: dos aros y sus radios.
  const s = out(u * 3);
  for (let g = 0; g < 360 * Math.min(1, u * 3); g += 3) {
    const an = (g * Math.PI) / 180;
    for (const [r, c] of [
      [25, 2],
      [20, 3],
    ] as const)
      dith(b, cx + Math.cos(an) * r * s, floor + 1 + Math.sin(an) * r * s * 0.24, tono(f, c), k);
    if (g % 45 === 0)
      for (let d = 20; d < 25; d++)
        dith(b, cx + Math.cos(an) * d * s, floor + 1 + Math.sin(an) * d * s * 0.24, tono(f, 1), k);
  }
  const t = u - 0.18;
  if (t < 0) return;
  // Antes de tirar cuelgan flojas; a los 0,5 s, tensas.
  const tensa = clamp01((u - 0.42) / 0.08);
  const v = tensa === 1 ? Math.sin(u * 70) * 0.6 * clamp01((0.9 - u) * 3) : 0;
  (
    [
      [-25, -8, 2],
      [25, 8, 2],
      [-19, -3, -8],
      [19, 4, -8],
    ] as const
  ).forEach(([a, z, alto], i) =>
    cadena(
      b,
      f,
      cx + a,
      floor + (i < 2 ? 1 : 3),
      cx + z,
      y + alto + v,
      -13 * (1 - tensa),
      (t - i * 0.03) * 5,
      k,
    ),
  );
  if (tensa === 1) {
    // La vuelta al cuerpo.
    for (const q of [-7, 1]) cadena(b, f, cx - 12, y + q + v, cx + 12, y + q + v, 3, 1, k);
    if (u < 0.6) fogonazo(b, f, cx, y - 2, 8, 12, 0.4);
  }
}

/** Curar (`x`, `y`: el aliado): dos hebras de luz que suben enroscadas, con crucecitas. */
export function curar(b: PixelBuffer, f: FxEspecial): void {
  const { x, floor, u } = f;
  const t = u - 0.24;
  if (t < 0 || t > 0.9) return;
  const k = clamp01((0.9 - t) * 3);
  for (const s of [0, Math.PI])
    for (let d = 0; d < 26; d++) {
      const z = t * 1.7 - d * 0.018;
      if (z < 0 || z > 1) continue;
      const an = z * 9 + s;
      // Por detrás del cuerpo, más tenue.
      const delante = Math.sin(an) > 0;
      const X = x + Math.cos(an) * 10 * (1 - z * 0.35);
      const Y = floor - z * 33 + Math.sin(an) * 2;
      dith(b, X, Y, tono(f, d * 0.12), (delante ? 1.2 : 0.5) * k * (1 - d / 30));
      if (delante) dith(b, X, Y + 1, tono(f, 1 + d * 0.1), k * (1 - d / 26));
    }
  for (let i = 0; i < 4; i++) {
    const z = t * 1.5 - 0.15 - i * 0.16;
    if (z < 0 || z > 1) continue;
    const X = x + [-9, 8, -4, 11][i]!;
    const Y = floor - 12 - z * 22;
    for (let q = -2; q <= 2; q++) {
      dith(b, X + q, Y, tono(f, q ? 1 : 0), 1.6 - z * 1.4);
      dith(b, X, Y + q, tono(f, q ? 1 : 0), 1.6 - z * 1.4);
    }
  }
}

/** Bendición (`x`, `y`: quien la recibe): una aureola baja hasta su cabeza y le caen motas de luz. */
export function bendicion(b: PixelBuffer, f: FxEspecial): void {
  const { x, y, u } = f;
  if (u > 1.2) return;
  const p = out(u / 0.4);
  const k = Math.min(1, u * 6) * clamp01((1.2 - u) * 3);
  aureola(b, f, x, y - 26 + p * 14, 13 - p * 6, k);
  if (u > 0.4 && u < 0.6) estrella(b, f, x, y - 12, 9 * (1 - (u - 0.4) / 0.24), 1);
  for (let i = 0; i < 8; i++) {
    const z = (u * 0.8 + h(f.seed, i)) % 1;
    dith(
      b,
      x + (h(f.seed, i + 3) - 0.5) * 22 + Math.sin(z * 7 + i) * 2,
      y - 10 + z * 34,
      tono(f, 1 + z * 2),
      k * Math.sin(z * Math.PI) * 1.2,
    );
  }
}

/** Levantar (`x`, `y`: el caído): un haz suave y dos alas de luz que lo ponen en pie. */
export function levantar(b: PixelBuffer, f: FxEspecial): void {
  const { x, y, floor, u } = f;
  const t = u - 0.3;
  if (t < 0) return;
  haz(
    b,
    f,
    x,
    Math.min(80, floor),
    0,
    10 * out(t * 5),
    Math.min(1, t * 5) * clamp01((0.95 - t) * 3) * 0.85,
  );
  const a = out((t - 0.12) * 3.2) + Math.sin(Math.max(0, t - 0.45) * 13) * 0.07;
  if (t > 0.12) alas(b, f, x, y - 2, a, clamp01((1.05 - t) * 3.5));
  // Unas plumas que caen.
  for (let i = 0; i < 6; i++) {
    const z = (t - 0.4 - i * 0.05) / 0.65;
    if (z < 0 || z > 1) continue;
    const X = x + (i % 2 ? 1 : -1) * (7 + 3 * i) + Math.sin(z * 8 + i) * 3;
    const Y = y - 14 + z * 28;
    for (let q = 0; q < 3; q++)
      dot(b, X + q, Y + (q === 1 ? 1 : 0), tono(f, z > 0.8 ? 2 : q ? 1 : 0));
  }
}
