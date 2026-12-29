/** Los especiales del explorador (la Lluvia está en `vfx-especiales.ts`). Las piezas, en `piezas-fx.ts`. */
import type { PixelBuffer } from '../../art/pixel';
import {
  arcoDeOnda,
  aroDePie,
  estallidoDeFuego,
  flechaDeLuz,
  fogonazo,
  type FxEspecial,
  h,
  llama,
  mira,
  out,
  TIERRA,
  tono,
} from './piezas-fx';
import { clamp01, dith, dot } from './vfx-util';

/** Mientras apunta (`u`, de 0 a 1): la mira se cierra sobre el blanco. */
export function apunta(b: PixelBuffer, f: FxEspecial): void {
  const a = f.u;
  if (a < 1) mira(b, f, f.x + 4, f.y, 19 - out(a * 1.15) * 11, a * 200, Math.min(1, a * 5));
}

/** Disparo apuntado: una raya que atraviesa la escena, con sus anillos, y sale por el otro lado. */
export function disparo(b: PixelBuffer, f: FxEspecial): void {
  const { x, x0, y0, u } = f;
  const cx = x + 4;
  const fin = cx + 30;
  const cabeza = x0 + (fin - x0) * Math.min(1, u / 0.15);
  // La raya: blanca y gorda al salir, se afina y se deshace.
  const k = 1 - u / 0.55;
  if (k > 0)
    for (let X = x0; X < cabeza; X++) {
      const w = (X - x0) / (fin - x0);
      const n = (0.6 + 2.2 * w) * k * (X > cx ? 1 - (X - cx) / 34 : 1);
      for (let e = -n; e <= n; e++)
        dith(
          b,
          X,
          y0 + e,
          tono(f, (Math.abs(e) / (n || 1)) * 2.4 + (1 - k) * 2),
          0.3 + k + w * 0.3,
        );
    }
  if (u < 0.16) flechaDeLuz(b, f, Math.min(cabeza, cx + 6), y0, 1, 0, 0);
  // Los anillos que deja al cruzar.
  for (const [q, r] of [
    [0.28, 5],
    [0.52, 7],
    [0.76, 9],
  ] as const) {
    const t = (u - q * 0.13) / 0.36;
    if (t > 0 && t < 1) aroDePie(b, f, x0 + (cx - x0) * q, y0, 2 + out(t) * r, 1.2 - t);
  }
  const t = u - 0.12;
  if (t < 0) return;
  if (t < 0.12) fogonazo(b, f, cx - 3, y0, 12, 20, 0.13);
  // Astillas hacia delante, en cono.
  for (let i = 0; i < 18; i++) {
    const T = t * 2;
    if (T > 1) break;
    const an = (h(f.seed, i) - 0.5) * 1.1;
    const v = 20 + 34 * h(f.seed, i + 20);
    for (let q = 0; q < 3; q++)
      dot(
        b,
        cx + 5 + Math.cos(an) * (v * T - q),
        y0 + Math.sin(an) * (v * T - q) + 12 * T * T,
        tono(f, T * 3 + q * 0.4),
      );
  }
}

/** Flecha de fuego: vuela en llamas y, al clavarse, prende al enemigo por los pies. */
export function flechaFuego(b: PixelBuffer, f: FxEspecial): void {
  const { x, x0, y0, floor, u } = f;
  const cx = x + 4;
  const p = u / 0.25;
  if (p < 1) {
    const X = x0 + (x - x0) * p;
    // La cola de fuego: maciza, se afina y se enrojece.
    const L = Math.min(30, Math.max(0, X - x0));
    for (let d = 0; d < L; d++) {
      const w = d / 30;
      const n = 4.2 * (1 - w) * (0.75 + 0.25 * Math.sin(d * 0.9 - u * 90));
      const o = Math.sin(d * 0.45 - u * 60) * w * 3;
      for (let e = -n; e <= n; e++)
        dith(
          b,
          X - 2 - d,
          y0 + e + o - w * 3,
          tono(f, (Math.abs(e) / (n || 1)) * 1.6 + w * 3),
          1.3 - w,
        );
    }
    flechaDeLuz(b, f, X + 4, y0, 1, 0, 0);
    return;
  }
  const t = u - 0.25;
  estallidoDeFuego(b, f, x, y0, 11, t);
  // Las llamas: prenden de un pie al otro, crecen y se apagan.
  for (let i = 0; i < 9; i++) {
    const z = t - 0.05 - i * 0.025;
    if (z < 0) continue;
    const H = (8 + 9 * h(f.seed, i)) * out(z * 5) * clamp01((0.95 - z) * 2.6);
    if (H > 1.5) llama(b, f, cx - 17 + i * 4.2, floor + 1 + (i % 2), H, i);
  }
  for (let i = 0; i < 10; i++) {
    const z = (t * 1.1 + h(f.seed, i + 5)) % 1;
    if (t < 0.15 || t > 1.05) break;
    dith(
      b,
      cx + (h(f.seed, i) - 0.5) * 30 + Math.sin(z * 8 + i) * 2,
      floor - 6 - z * 30,
      tono(f, 1 + z * 3),
      1.4 - z,
    );
  }
}

/** Trampa (`u`: s desde que se cierra): las fauces saltan de los lados y muerden, con tierra. */
export function trampaFx(b: PixelBuffer, f: FxEspecial): void {
  const { x, floor, u } = f;
  const a = u / 0.4;
  if (a < 1) {
    const cierre = Math.min(1, a * 5);
    for (const s of [-1, 1])
      for (let i = 0; i <= 16; i++) {
        // Cada fauce, un arco que se cierra hacia el centro, con dientes.
        const z = i / 16;
        const an = (z * Math.PI) / 2;
        const ab = 1 - cierre * 0.86;
        const X =
          x +
          s *
            (2 +
              Math.sin(an) * 0 +
              17 * ab * z +
              (1 - z) * 13 * (1 - ab * 0.4) * Math.sin(an + 0.6));
        const Y = floor - z * 17 * (0.35 + cierre * 0.65);
        for (let e = 0; e < 3; e++) dith(b, X + s * e, Y, tono(f, 1 + e), 1.5 - a);
        if (i % 4 === 2)
          for (let d = 1; d < 5; d++) dith(b, X - s * d, Y + d * 0.3, tono(f, 0), 1.6 - a);
      }
    if (a < 0.25) fogonazo(b, f, x, floor - 8, 8, 12, 0.35);
  }
  for (let i = 0; i < 16; i++) {
    const T = u * 1.8;
    if (T > 1) break;
    const an = -Math.PI * (0.15 + 0.7 * h(f.seed, i));
    const v = 15 + 20 * h(f.seed, i + 30);
    const Y = floor - 1 + Math.sin(an) * v * T + 32 * T * T;
    if (Y > floor + 1) continue;
    dot(b, x + Math.cos(an) * v * T, Y, i % 3 ? TIERRA[i % 2]! : tono(f, 1 + T * 3));
  }
}

/** Grito: el silbido sale en arcos cortos y una mira se clava en el blanco, que late mientras dura. */
export function grito(b: PixelBuffer, f: FxEspecial): void {
  const { x, y, x0, y0, u } = f;
  for (let n = 0; n < 4; n++) {
    const z = (u - n * 0.09) / 0.34;
    if (z > 0 && z < 1) arcoDeOnda(b, f, x0, y0, 3 + z * 20, 0.5, 2, 0.5 + z * 2, 1.2 - z);
  }
  const t = u - 0.34;
  if (t < 0 || t > 1.2) return;
  const r = 10 + 11 * (1 - out(t * 6)) + Math.sin(t * 9) * 0.6;
  mira(b, f, x + 4, y, r, t * 50, Math.min(1, t * 8) * clamp01((1.2 - t) * 4));
}
