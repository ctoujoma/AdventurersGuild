/** Lo que comparten los enemigos nuevos de esta carpeta (uno por fichero: descartar uno es borrarlo). */
import type { PixelBuffer } from '../pixel';
import { Encogido, mezcla, tono, type Pt, type Rampa } from '../pinceles';

export const PI = Math.PI;

/** Los pasos de quieto: `n` momentos de una vuelta entera. */
export const vuelta = <T>(n: number, f: (t: number, i: number) => T): T[] =>
  Array.from({ length: n }, (_, i) => f((i / n) * PI * 2, i));

/** Los puntos de una curva que sale de `a`, tira hacia `m` y acaba en `z`. */
export const curva = (a: Pt, m: Pt, z: Pt, n = 10): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n;
    return [
      mezcla(mezcla(a[0], m[0], u), mezcla(m[0], z[0], u), u),
      mezcla(mezcla(a[1], m[1], u), mezcla(m[1], z[1], u), u),
    ];
  });

/** Los puntos de una curva con dos tirones: sale de `a` hacia `c` y llega a `z` desde `d`. */
export const ese = (a: Pt, c: Pt, d: Pt, z: Pt, n = 14): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n;
    const v = 1 - u;
    const [k0, k1, k2, k3] = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
    return [
      a[0] * k0 + c[0] * k1 + d[0] * k2 + z[0] * k3,
      a[1] * k0 + c[1] * k1 + d[1] * k2 + z[1] * k3,
    ];
  });

/** La misma curva, apartada `d` píxeles hacia su derecha (yendo del principio al final). */
export const aparta = (pts: readonly Pt[], d: number | ((u: number) => number)): Pt[] =>
  pts.map((p, i) => {
    const [a, z] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!];
    const l = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1;
    const k = typeof d === 'number' ? d : d(i / (pts.length - 1));
    return [p[0] - ((z[1] - a[1]) / l) * k, p[1] + ((z[0] - a[0]) / l) * k];
  });

/**
 * Un sólido con caras planas (roca, cristal): las esquinas `v` alrededor de la punta `o`, cada cara
 * con la luz de hacia dónde mira.
 */
export function facetas(q: PixelBuffer, o: Pt, v: readonly Pt[], r: Rampa, luz = 0.46): void {
  const cx = v.reduce((s, p) => s + p[0], 0) / v.length;
  const cy = v.reduce((s, p) => s + p[1], 0) / v.length;
  v.forEach((a, i) => {
    const z = v[(i + 1) % v.length]!;
    const m = [(a[0] + z[0]) / 2 - cx, (a[1] + z[1]) / 2 - cy] as const;
    const l = Math.hypot(m[0], m[1]) || 1;
    const k = luz + ((-m[0] * 0.65 - m[1] * 0.75) / l) * 0.36;
    q.poly([o, a, z], (x, y) => tono(r, Math.max(0, Math.min(1, k)), x, y, 0.25));
  });
}

/** Un cristal en punta: nace en `a`, acaba en `z` y tiene `g` de ancho. */
export function cristal(q: PixelBuffer, a: Pt, z: Pt, g: number, r: Rampa, luz = 0): void {
  const l = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1;
  const [nx, ny] = [(-(z[1] - a[1]) / l) * g, ((z[0] - a[0]) / l) * g];
  const h: Pt = [mezcla(a[0], z[0], 0.62), mezcla(a[1], z[1], 0.62)];
  const izq = nx < 0 ? 1 : -1;
  const lado = (s: number, k: number) =>
    q.poly(
      [a, [a[0] + nx * s * 0.7, a[1] + ny * s * 0.7], [h[0] + nx * s, h[1] + ny * s], z],
      (x, y) => tono(r, k + luz, x, y, 0.3),
    );
  lado(izq, 0.78);
  lado(-izq, 0.36);
}

/** Un óvalo girado: `f` recibe el sitio dentro (-1 a 1 en cada eje) y su distancia al centro. */
export function ovalo(
  q: PixelBuffer,
  o: Pt,
  rx: number,
  ry: number,
  a: number,
  f: (u: number, v: number, d: number, x: number, y: number) => string | undefined,
): void {
  const R = Math.ceil(Math.max(rx, ry)) + 1;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  for (let y = Math.floor(o[1] - R); y <= o[1] + R; y++)
    for (let x = Math.floor(o[0] - R); x <= o[0] + R; x++) {
      const [dx, dy] = [x + 0.5 - o[0], y + 0.5 - o[1]];
      const [u, v] = [(dx * c + dy * s) / rx, (-dx * s + dy * c) / ry];
      const d = Math.hypot(u, v);
      const col = d <= 1 ? f(u, v, d, x, y) : undefined;
      if (col) q.set(x, y, col);
    }
}

/** Borra lo que quede por debajo de la fila `y0`. */
export function sega(b: PixelBuffer, y0: number): PixelBuffer {
  const [w, h] = b instanceof Encogido ? [b.w0, b.h0] : [b.w, b.h];
  for (let y = y0; y < h; y++) for (let x = 0; x < w; x++) b.set(x, y, 0);
  return b;
}

/** Las medidas para `arte`, a escala `k`. */
export const aEscala = (
  k: number,
  m: { foot: number; chest: number; span: number; vuela?: number },
) => ({
  ...m,
  foot: Math.floor(m.foot * k),
  chest: Math.round(m.chest * k),
  span: Math.round(m.span * k),
});

/** La misma rampa, teñida hacia el color `c` (`u`: 0, como estaba; 1, toda de ese color). */
export const tinte = (r: Rampa, c: string, u: number): Rampa =>
  r.map((h) => {
    const canal = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
    return `#${[1, 3, 5]
      .map((i) =>
        Math.round(mezcla(canal(h, i), canal(c, i), u))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
  });
