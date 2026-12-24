/** Los especiales del mago (el Rayo está en `vfx-especiales.ts`). Las piezas, en `piezas-fx.ts`. */
import type { PixelBuffer } from '../../art/pixel';
import {
  calavera,
  cristal,
  destellos,
  estallidoDeFuego,
  fogonazo,
  type FxEspecial,
  h,
  llama,
  out,
  tono,
  velo,
} from './piezas-fx';
import { clamp01, dith, dot } from './vfx-util';

/** Bola de fuego: cruza creciendo con una cola de llamas, revienta y deja el suelo ardiendo. */
export function bola(b: PixelBuffer, f: FxEspecial): void {
  const { x, y, x0, y0, floor, u } = f;
  const p = (u - 0.05) / 0.35;
  if (p >= 0 && p < 1) {
    const en = (q: number) =>
      [x0 + (x - x0) * q, y0 + (y - y0) * q - Math.sin(q * Math.PI) * 7] as const;
    const [X, Y] = en(p);
    const R = 4 + p * 2;
    // La cola: bocanadas que se achican y se enrojecen.
    for (let i = 26; i >= 1; i--) {
      const [cx, cy] = en(Math.max(0, p - i * 0.014));
      const w = i / 26;
      const r = R * (1 - w) + 0.5;
      const o = Math.sin(i * 1.7 + u * 40) * w * 3;
      for (let v = -r; v <= r; v++)
        for (let q = -r; q <= r; q++)
          if (Math.hypot(q, v) <= r)
            dith(b, cx + q, cy + v + o, tono(f, 1.6 + w * 2.6), 1.2 - w * 0.8);
    }
    for (let v = -R; v <= R; v++)
      for (let q = -R; q <= R; q++) {
        const d = Math.hypot(q, v) / R;
        if (d <= 1) dot(b, X + q, Y + v, tono(f, d * d * 2.8));
      }
    return;
  }
  const t = u - 0.4;
  if (t < 0) return;
  estallidoDeFuego(b, f, x + 2, y + 2, 21, t);
  if (t < 0.08) fogonazo(b, f, x + 2, y + 2, 12, 26, 0.2);
  // El suelo arde un rato.
  if (t > 0.18)
    for (let i = 0; i < 7; i++) {
      const H = (5 + 6 * h(f.seed, i)) * clamp01((t - 0.18) * 7) * clamp01((0.85 - t) * 3.5);
      if (H > 1) llama(b, f, x - 20 + i * 7.5, floor + 1, H, i);
    }
}

/** Plaga: el veneno corre por el suelo desde el bastón y, donde llega, borbotea y suelta calaveras. */
export function plaga(b: PixelBuffer, f: FxEspecial): void {
  const { x, x0, floor, u } = f;
  const L = x + 26 - x0;
  const frente = L * out(u / 0.42);
  const k = clamp01((1.7 - u) * 2.5);
  for (let d = 0; d < frente; d++) {
    // El reguero se seca; bajo el enemigo queda un charco de orilla irregular.
    const c = (d - (L - 30)) / 31;
    const charco = Math.abs(c) < 1 ? 3 * Math.sqrt(1 - c * c) : 0;
    const reguero = (1 + Math.sin(d * 0.35 + u * 14) * 0.8) * clamp01(1 - (u - 0.3) * 2.6);
    const n = Math.max(charco + (charco > 0 ? Math.sin(d * 0.6) * 0.5 : 0), reguero);
    if (n < 0.4) continue;
    for (let q = -n; q <= n; q++)
      dith(
        b,
        x0 + d,
        floor + 1 + q,
        tono(f, q < -n + 1 ? 2 : Math.abs(q) < 0.6 && (d + Math.round(u * 9)) % 13 < 4 ? 2.4 : 3.6),
        k * 0.9,
      );
  }
  // La cresta de la ola.
  if (u < 0.42)
    for (let i = 0; i < 9; i++) {
      const H = 9 - i;
      for (let v = 0; v < H; v++)
        dith(
          b,
          x0 + frente - i * 1.6,
          floor - v,
          tono(f, 1 + (v / H) * 1.5 + i * 0.25),
          1.2 - i * 0.08,
        );
    }
  // Burbujas gordas que se hinchan y revientan.
  if (u > 0.4)
    for (let i = 0; i < 9; i++) {
      const z = (u * 1.5 + h(f.seed, i)) % 1;
      const X = x - 22 + i * 6.2;
      const r = 1 + 2.6 * z;
      const Y = floor - 1 - z * 9;
      const paso = z > 0.85 ? 60 : 24;
      for (let g = 0; g < 360; g += paso)
        dith(
          b,
          X + Math.cos((g * Math.PI) / 180) * r,
          Y + Math.sin((g * Math.PI) / 180) * r,
          tono(f, g > 180 ? 1 : 3),
          k,
        );
    }
  // Tres calaveras, una detrás de otra.
  [0.5, 0.75, 1].forEach((t0, i) => {
    const s = (u - t0) / 0.75;
    if (s > 0 && s < 1)
      calavera(
        b,
        f,
        x + [2, -16, 19][i]!,
        floor - 20 - s * 14 - (i ? 0 : 6),
        Math.min(1.1, s * 6) * clamp01((1 - s) * 2.4),
      );
  });
}

/** Escarcha: los cristales brotan en fila hasta el enemigo y lo encierran; al final se quiebran. */
export function escarcha(b: PixelBuffer, f: FxEspecial): void {
  const { x, x0, floor, u } = f;
  const cx = x + 4;
  const D = cx - 18 - x0;
  const n = Math.max(3, Math.round(D / 7));
  for (let i = 0; i < n; i++) {
    const t = u - 0.04 - (i / n) * 0.32;
    if (t < 0) continue;
    const H = (7 + 6 * h(f.seed, i)) * out(t * 9) * clamp01((0.75 - t) * 5);
    cristal(b, f, x0 + (D * i) / n, floor + 1 + (i % 2), 0.35 + (h(f.seed, i + 9) - 0.5) * 0.5, H);
  }
  const t = u - 0.38;
  if (t < 0) return;
  if (t < 0.1) fogonazo(b, f, cx, floor - 9, 10, 17, 0.1);
  // La jaula de hielo, abierta por arriba: se le ve dentro.
  const roto = u - 1.05;
  const G = [
    [-19, -0.5, 15],
    [-13, -0.2, 21],
    [-6, -0.12, 11],
    [4, 0.1, 10],
    [12, 0.22, 20],
    [18, 0.5, 15],
  ] as const;
  if (roto < 0)
    G.forEach(([dx, an, H], i) =>
      cristal(b, f, cx + dx, floor + 2, an, H * out((t - i * 0.015) * 10)),
    );
  else if (roto < 0.35)
    for (let i = 0; i < 30; i++) {
      const T = roto / 0.35;
      const [dx, , H] = G[i % 6]!;
      const X = cx + dx + (h(f.seed, i) - 0.5) * 22 * T;
      const Y = floor - H * h(f.seed, i + 30) - 9 * T + 22 * T * T;
      if (Y < floor + 2) {
        dith(b, X, Y, tono(f, i % 3), 1.5 - T);
        dith(b, X + 1, Y, tono(f, 2 + (i % 2)), 1.5 - T);
        dith(b, X, Y + 1, tono(f, 3), 1.4 - T);
      }
    }
  destellos(b, f, cx, floor - 2, 40, 24, 7, t, clamp01((1.1 - t) * 3));
}

/** Barrera (`x`, `y`: el aliado): una cúpula de losetas de luz que se cierra de abajo arriba. */
export function barreraFx(b: PixelBuffer, f: FxEspecial): void {
  const { x, floor, u } = f;
  const t = u - 0.26;
  if (t < 0 || t > 0.85) return;
  const RX = 13;
  const RY = 31;
  const sube = out(t * 3.4);
  const k = clamp01((0.85 - t) * 3);
  for (let v = 0; v <= RY; v++) {
    const z = v / RY;
    if (z > sube) break;
    const n = RX * Math.sqrt(1 - z ** 2.6);
    for (let e = -n; e <= n; e++) {
      const borde = Math.abs(e) > n - 1.2 || v > RY - 1.5;
      // Juntas de las losetas, en ladrillo.
      const fila = Math.floor(v / 6);
      const junta = v % 6 === 0 || (Math.round(e) + 60 + (fila % 2) * 4) % 8 === 0;
      const frente = sube < 1 && z > sube - 0.09;
      if (borde || frente)
        dith(b, x + e, floor + 1 - v, tono(f, frente ? 0 : e < 0 ? 1 : 2), k * 1.2);
      else velo(b, x + e, floor + 1 - v, tono(f, junta ? 1 : 2), k * (junta ? 0.5 : 0.22));
    }
  }
}
