/** Los especiales del guerrero (el Golpe brutal está en `vfx-especiales.ts`). */
import type { PixelBuffer } from '../../art/pixel';
import {
  arcoDeOnda,
  aroDePie,
  barrido,
  corte,
  escudoDeLuz,
  fogonazo,
  type FxEspecial,
  h,
  out,
  TIERRA,
  tono,
} from './piezas-fx';
import { clamp01, dith, dot } from './vfx-util';

/** Escudazo: embiste detrás de un escudo de luz enorme, que choca y sale en pedazos. */
export function escudazo(b: PixelBuffer, f: FxEspecial): void {
  const { x, y, x0, floor, u } = f;
  const cy = floor - 16;
  if (u < 0.2) {
    // Las rayas de la carrera.
    for (let i = 0; i < 9; i++) {
      const Y = cy - 13 + i * 3.4;
      const L = 14 + 26 * h(f.seed, i);
      for (let d = 0; d < L * Math.min(1, u * 9); d++)
        dith(b, x0 - 8 - d, Y, tono(f, 1 + (d / L) * 3), 1.1 - d / L);
    }
    escudoDeLuz(b, f, x0 + 2, cy, 7, 6 + 9 * out(u * 9), 1);
    return;
  }
  const t = u - 0.2;
  // El escudo empuja un instante más y se apaga.
  if (t < 0.22) escudoDeLuz(b, f, x - 6 + out(t * 5) * 5, cy, 7 + t * 6, 15 + t * 8, 1 - t * 4.5);
  // El fogonazo del choque.
  if (t < 0.1) fogonazo(b, f, x, y, 14, 18, 0.2);
  // Dos ondas que siguen hacia delante.
  for (const z of [0, 0.1]) {
    const p = (t - z) / 0.42;
    if (p > 0 && p < 1) aroDePie(b, f, x + 4 + out(p) * 20, cy + 3, 5 + out(p) * 6, 1.2 - p);
  }
  // Los pedazos del escudo.
  for (let i = 0; i < 18; i++) {
    const T = t * 1.5;
    if (T > 1) break;
    const an = -1.5 + 2 * h(f.seed, i);
    const v = 26 + 46 * h(f.seed, i + 20);
    const X = x + Math.cos(an) * v * T;
    const Y = cy + (h(f.seed, i + 50) - 0.5) * 22 + Math.sin(an) * v * T + 60 * T * T;
    if (Y > floor + 1) continue;
    const n = i % 3 === 0 ? 3 : 2;
    for (let q = 0; q < n; q++)
      for (let w = 0; w < n - (q % 2); w++) dith(b, X + w, Y + q, tono(f, q + T * 3), 1.4 - T);
  }
  // El surco de los pies del que recula.
  if (t < 0.9)
    for (let d = 0; d < 26 * out(t * 4); d++)
      for (const q of [0, 2])
        dith(b, x + 2 + d, floor + q, d % 5 ? TIERRA[3]! : TIERRA[0]!, 0.9 - t * 0.9);
}

/** Tajo: un barrido enorme a ras, en redondo, y el filo que sigue por toda la primera línea. */
export function tajo(b: PixelBuffer, f: FxEspecial): void {
  const { x, x0, y0, floor, u } = f;
  const a = (u - 0.1) / 0.34;
  if (a >= 0 && a < 1) {
    // El barrido: de detrás del héroe, por delante de él, hasta el fondo.
    const cx = x0 - 6;
    const cy = y0 + 1;
    const RX = Math.max(34, x - cx + 14);
    const RY = 14;
    const head = 200 - 250 * out(a * 2.4);
    const tail = Math.min(200, head + 210 * (a < 0.45 ? 1 : 1 - (a - 0.45) / 0.55));
    barrido(b, f, cx, cy, RX, RY, head, tail, 9);
  }
  // El filo suelto, que se va hacia delante y se apaga.
  const p = (u - 0.2) / 0.5;
  if (p > 0 && p < 1) {
    const X = x + out(p) * 62;
    const H = 13 - p * 3;
    for (let v = -H; v <= H; v++) {
      const q = 1 - (v / H) ** 2;
      const th = 1 + q * 6 * (1 - p * 0.5);
      for (let e = 0; e < th; e++)
        dith(b, X + q * 10 - e, y0 - 1 + v, tono(f, (e / th) * 4 + p), 1.35 - p - e * 0.05);
    }
    // La hierba y la tierra que levanta a su paso.
    for (let i = 0; i < 16; i++) {
      const gx = x - 6 + i * 4.6;
      const z = p - ((gx - x) / 62) * 0.5;
      if (gx > X || z < 0 || z > 0.6) continue;
      const Y = floor - Math.sin((z / 0.6) * Math.PI) * (4 + 6 * h(f.seed, i));
      dot(b, gx + z * 8, Y, i % 2 ? TIERRA[0]! : tono(f, 2));
      dot(b, gx + z * 8 + 1, Y, i % 2 ? TIERRA[1]! : tono(f, 3));
    }
  }
  // El corte queda dibujado en el aire.
  const c = (u - 0.24) / 0.55;
  if (c > 0 && c < 1)
    for (let d = -22; d <= 46; d++) {
      const q = 1 - Math.abs((d - 12) / 34);
      const n = q * 2.4 * (1 - c);
      for (let e = -n; e <= n; e++)
        dith(b, x + d, y0 - d * 0.05 + e, tono(f, Math.abs(e) < 0.8 ? 0 : 2), q + 0.9 - c);
    }
}

const CORTES = [
  { t: 0.18, an: 0.95, dx: -3, dy: -2 },
  { t: 0.38, an: 2.2, dx: 3, dy: -1 },
  { t: 0.58, an: 0.12, dx: 0, dy: 1 },
] as const;

/** Desgarro: tres tajos cruzados que se quedan abiertos y, al tercero, revientan a la vez. */
export function desgarro(b: PixelBuffer, f: FxEspecial): void {
  const { x, y, floor, u } = f;
  const cx = x + 4;
  const JUNTOS = 0.76;
  CORTES.forEach(({ t, an, dx, dy }, i) => {
    const p = u - t;
    if (p < 0) return;
    if (u < JUNTOS) {
      const L = i === 2 ? 27 : 23;
      // Entra gordo y blanco; queda fino y encendido.
      const g = p < 0.1 ? 4 : 1.5 + 0.4 * Math.sin(u * 40);
      corte(b, f, cx + dx, y + dy, an, L, g, Math.min(1, p / 0.05), p < 0.1 ? 0 : 1);
      // Lo que salta con cada tajo.
      for (let q = 0; q < 10; q++) {
        const T = p * 3.4;
        if (T > 1) break;
        const v = 14 + 20 * h(f.seed + i, q);
        const a2 = an + (h(f.seed + i, q + 9) - 0.5) * 1.1;
        dot(
          b,
          cx + Math.cos(a2) * v * T,
          y + Math.sin(a2) * v * T + 14 * T * T,
          tono(f, 1 + T * 2),
        );
      }
    } else {
      const k = (u - JUNTOS) / 0.34;
      if (k < 1) corte(b, f, cx + dx, y + dy, an, 23 + 10 * out(k), 5 * (1 - k), 1, k * 2.5);
    }
  });
  const t = u - JUNTOS;
  if (t < 0) return;
  // El estallido, con forma de los tres tajos, y su onda.
  if (t < 0.3)
    for (let g = 0; g < 360; g += 4) {
      const an = (g * Math.PI) / 180;
      const r = 7 + out(t * 3.4) * 23;
      for (let e = 0; e < 2; e++)
        dith(
          b,
          cx + Math.cos(an) * (r - e),
          y + Math.sin(an) * (r - e) * 0.8,
          tono(f, 1 + e + t * 7),
          1.2 - t * 3.6,
        );
    }
  // Las gotas: caen y manchan el suelo.
  const SANGRE = { ...f, color: 'rojo' as const };
  for (let i = 0; i < 24; i++) {
    const an = -Math.PI * h(f.seed, i + 60);
    const v = 22 + 32 * h(f.seed, i + 90);
    const X = cx + Math.cos(an) * v * Math.min(t, 0.6);
    const Y = y + Math.sin(an) * v * t * 1.4 + 95 * t * t;
    if (Y < floor) {
      dot(b, X, Y, tono(SANGRE, 3));
      if (i % 2) dot(b, X, Y - 1, tono(SANGRE, 3));
      if (i % 4 === 0) dot(b, X + 1, Y, tono(SANGRE, 4));
    } else if (i % 2)
      for (let q = 0; q < 3; q++) dith(b, X + q, floor + (i % 3), tono(SANGRE, 4), 1.2 - t);
  }
}

/** Provocar: dos golpes al escudo, con una onda corta cada uno; un escudo de oro se le enciende delante. */
export function provocar(b: PixelBuffer, f: FxEspecial): void {
  const { x0, floor, u } = f;
  const cy = floor - 13;
  [0.12, 0.42].forEach((t, i) => {
    const p = u - t;
    if (p < 0) return;
    if (p < 0.1) fogonazo(b, f, x0, cy, 8, 8 + i * 2, i * 0.4);
    // La onda: nace en el escudo y se apaga a medio camino.
    const z = p / 0.32;
    if (z < 1) arcoDeOnda(b, f, x0 - 2, cy, 5 + out(z) * 19, 0.6, 2, 1 + z * 2, 1.15 - z);
    // El polvo de los pies.
    for (let q = 0; q < 5; q++) {
      const w = (p - q * 0.03) / 0.3;
      if (w > 0 && w < 1)
        dith(b, x0 + 2 + q * 4, floor + 1 - w * 4 * h(f.seed + i, q), TIERRA[q % 2]!, 1.1 - w);
    }
  });
  const g = u - 0.42;
  if (g < 0 || g > 0.7) return;
  const k = clamp01(Math.min(g / 0.08, (0.7 - g) / 0.25));
  escudoDeLuz(b, f, x0 + 2, cy, 4.5, 9 + Math.sin(g * 14) * 0.5, k);
}
