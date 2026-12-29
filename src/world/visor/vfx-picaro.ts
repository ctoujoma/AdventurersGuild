/** Los especiales del pícaro. Los pone `gestos.ts`; las piezas, en `piezas-fx.ts`. */
import type { PixelBuffer } from '../../art/pixel';
import {
  barrido,
  calavera,
  corte,
  dagaDeLuz,
  estelaDeSalto,
  fogonazo,
  type FxEspecial,
  gotas,
  h,
  out,
  TIERRA,
  tono,
} from './piezas-fx';
import { dith, dot } from './vfx-util';

/** Puñalada (`x0`: de dónde salta): salta por encima y clava por la espalda; la hoja asoma por delante. */
export function punalada(b: PixelBuffer, f: FxEspecial): void {
  const { x, y, x0, floor, u } = f;
  const cx = x + 4;
  estelaDeSalto(b, f, x0, x + 16, floor - 12, 26, u / 0.3, 4);
  const t = u - 0.32;
  if (t < 0) return;
  // La cuchillada, de la espalda al pecho.
  if (t < 0.26)
    corte(
      b,
      f,
      cx - 3,
      y,
      Math.PI + 0.12,
      21,
      t < 0.08 ? 4 : 3 * (1 - t / 0.26),
      Math.min(1, t / 0.05),
      t * 8,
    );
  if (t < 0.1) fogonazo(b, f, cx + 9, y, 8, 12, 0.3);
  // Lo que sale por delante.
  gotas(b, f, cx - 8, y, t, 14, { an: Math.PI * 0.72, abre: 0.75, v: 26, mas: 26 });
}

/** Cuchillo: una rueda de filo que cruza zumbando, se clava y se queda vibrando. */
export function cuchillo(b: PixelBuffer, f: FxEspecial): void {
  const { x, y0, x0, floor, u } = f;
  const p = (u - 0.12) / 0.28;
  const X1 = x - 1;
  if (p >= 0 && p < 1) {
    const X = x0 + (X1 - x0) * p;
    // El surco en el aire.
    for (let d = 0; d < Math.min(X - x0, 42); d++) {
      const w = d / 42;
      dith(
        b,
        X - 5 - d,
        y0 + Math.sin(d * 0.5 - u * 50) * 2.4 * (1 - w),
        tono(f, 1 + w * 3),
        1.2 - w,
      );
      if (d % 2) dith(b, X - 5 - d, y0, tono(f, 3), 0.7 - w * 0.6);
    }
    // El filo, girando: dos medias lunas y la daga.
    const g = u * 1900;
    for (const s of [0, 180]) barrido(b, f, X, y0, 8, 8, g + s, g + s + 120, 3);
    dagaDeLuz(b, f, X, y0, (-g * Math.PI) / 180, 1);
    return;
  }
  const t = u - 0.4;
  if (t < 0) return;
  if (t < 0.12) fogonazo(b, f, X1, y0, 10, 15, 0.15);
  // Clavado: vibra y al final cae.
  if (t < 0.5) dagaDeLuz(b, f, X1 - 3, y0, Math.sin(t * 95) * 0.35 * Math.max(0, 1 - t * 4), 1);
  else if (t < 0.75) {
    const c = (t - 0.5) / 0.25;
    dagaDeLuz(b, f, X1 - 4 - c * 4, Math.min(floor, y0 + c * c * 14), c * 5, 1.3 - c);
  }
  // Chispas hacia atrás, por donde ha entrado.
  for (let i = 0; i < 14; i++) {
    const T = t * 2.6;
    if (T > 1) break;
    const an = Math.PI + (h(f.seed, i) - 0.5) * 2.2;
    const v = 12 + 22 * h(f.seed, i + 20);
    for (let q = 0; q < 2; q++)
      dot(
        b,
        X1 + Math.cos(an) * (v * T - q),
        y0 + Math.sin(an) * (v * T - q) + 12 * T * T,
        tono(f, 1 + T * 3),
      );
  }
}

/** Hoja envenenada: un tajo verde que salpica; el veneno humea en forma de calavera y encharca el suelo. */
export function hojaVeneno(b: PixelBuffer, f: FxEspecial): void {
  const { x, y, floor, u } = f;
  const cx = x + 4;
  const t = u - 0.18;
  if (t < 0) return;
  if (t < 0.3)
    corte(
      b,
      f,
      cx - 2,
      y,
      0.35,
      19,
      t < 0.08 ? 4 : 2.6 * (1 - t / 0.3),
      Math.min(1, t / 0.05),
      t * 6,
    );
  gotas(b, f, cx, y, t, 16, { an: Math.PI / 2, abre: 1.2, v: 18, mas: 24 });
  // El charco, con sus burbujas.
  const c = Math.min(1, (t - 0.2) * 4) * Math.min(1, (1 - t) * 4);
  if (c > 0) {
    for (let w = -15; w <= 15; w++)
      for (let q = 0; q < 3; q++)
        if (Math.hypot(w / 15, (q - 1) / 1.6) < 1)
          dith(b, cx + w, floor + q, tono(f, q ? 4 : 3), c * 0.8);
    for (let i = 0; i < 4; i++) {
      const z = (t * 1.8 + h(f.seed, i)) % 1;
      const bx = cx + (h(f.seed, i + 5) - 0.5) * 24;
      for (const [q, w] of [
        [0, 1],
        [1, 0],
        [1, 2],
        [2, 1],
      ] as const)
        dith(b, bx + w, floor - 1 - z * 6 + q, tono(f, 1 + z * 2), c * (1.3 - z));
    }
  }
  // El humo.
  const s = (t - 0.14) / 0.75;
  if (s > 0 && s < 1)
    calavera(b, f, cx, y - 14 - s * 11, Math.min(1.15, s * 6) * Math.min(1, (1 - s) * 2.4));
}

/** Golpe bajo: se desliza levantando tierra y siega las patas a ras de suelo. */
export function golpeBajo(b: PixelBuffer, f: FxEspecial): void {
  const { x, x0, floor, u } = f;
  const cx = x + 4;
  // El surco del deslizar.
  if (u < 0.34)
    for (let i = 0; i < 4; i++) {
      const L = 16 + 16 * h(f.seed, i);
      const k = Math.min(1, u * 8) * (u < 0.2 ? 1 : 1 - (u - 0.2) / 0.14);
      for (let d = 0; d < L; d++)
        dith(b, x0 - 6 - d, floor - i * 2.4, tono(f, 1 + (d / L) * 3), (1.1 - d / L) * k);
    }
  const a = (u - 0.18) / 0.3;
  if (a >= 0 && a < 1) {
    const head = 190 - 215 * out(a * 2.4);
    const tail = Math.min(190, head + 190 * (a < 0.4 ? 1 : 1 - (a - 0.4) / 0.6));
    barrido(b, f, cx - 2, floor - 5, 24, 7, head, tail, 5);
  }
  const t = u - 0.22;
  if (t < 0) return;
  if (t < 0.08) fogonazo(b, f, cx - 5, floor - 5, 8, 11, 0.2);
  // La tierra que arranca.
  for (let i = 0; i < 18; i++) {
    const T = t * 1.9;
    if (T > 1) break;
    const an = -Math.PI * (0.12 + 0.76 * h(f.seed, i));
    const v = 16 + 22 * h(f.seed, i + 30);
    const Y = floor - 2 + Math.sin(an) * v * T + 34 * T * T;
    if (Y > floor + 1) continue;
    const X = cx + Math.cos(an) * v * T;
    dot(b, X, Y, i % 3 ? TIERRA[i % 2]! : tono(f, 1 + T * 3));
    if (i % 3 === 1) dot(b, X + 1, Y, TIERRA[2]!);
  }
}

/** Danza de hojas (`x`: dónde cae, en la segunda línea; `x0`: de dónde salta): tres giros y las hojas que salen. */
export function danza(b: PixelBuffer, f: FxEspecial): void {
  const { x, y, x0, floor, u } = f;
  estelaDeSalto(b, f, x0, x, floor - 12, 34, u / 0.34, 4);
  [0.38, 0.52, 0.66].forEach((t0, i) => {
    const a = (u - t0) / 0.26;
    if (a < 0 || a >= 1) return;
    // Un giro entero, cada uno a una altura y hacia un lado.
    const g = i * 130 - 400 * out(a * 1.6);
    const cola = 230 * (a < 0.4 ? 1 : 1 - (a - 0.4) / 0.6);
    barrido(b, f, x, y + 3 - i * 5, 25 - i * 2, 8, g, g + cola, 5);
    // Las hojas, en abanico.
    for (let q = 0; q < 4; q++) {
      const an = (q * Math.PI) / 2 + i * 0.6 + 0.4;
      const r = 12 + out(a) * 22;
      dagaDeLuz(
        b,
        f,
        x + Math.cos(an) * r,
        y - i * 4 + Math.sin(an) * r * 0.45,
        Math.atan2(Math.sin(an) * 0.45, Math.cos(an)),
        1.4 - a,
      );
    }
  });
}
