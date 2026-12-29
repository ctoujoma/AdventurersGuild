/**
 * Lo común a los efectos del visor (`vfx.ts`, `vfx-jefes.ts`): poner un punto, mezclar con lo de
 * debajo, colores por nombre, bocanadas de polvo (o de ceniza) y recorrer el dibujo de un muñeco
 * tal como se pegó en la escena (para los efectos que siguen su silueta: el contorno de la furia,
 * el brillo de la barrera, la escarcha).
 */
import { bayer, rgba, type PixelBuffer } from '../../art/pixel';
import type { Luz } from './luz';
import { pack, tintColor, unpack } from './luz';

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function dot(b: PixelBuffer, x: number, y: number, c: number): void {
  b.set(Math.round(x), Math.round(y), c);
}

/** Mezcla con lo que hay debajo (para el polvo, que se transparenta). */
export function blend(b: PixelBuffer, x: number, y: number, c: number, k: number): void {
  x = Math.round(x);
  y = Math.round(y);
  if (!b.inside(x, y)) return;
  const i = y * b.w + x;
  // (Sobre nada, en la capa de efectos del asalto: tramado, que mezclar con negro ensucia.)
  if (!(b.data[i]! >>> 24)) {
    if (bayer(x, y) < k) b.data[i] = c;
    return;
  }
  const d = unpack(b.data[i]!);
  const s = unpack(c);
  b.data[i] = pack([d[0] + (s[0] - d[0]) * k, d[1] + (s[1] - d[1]) * k, d[2] + (s[2] - d[2]) * k]);
}

const cols = new Map<string, number>();
/** Un color por su `#rrggbb` (con caché). */
export const col = (h: string) => {
  let c = cols.get(h);
  if (c === undefined) cols.set(h, (c = rgba(h)));
  return c;
};

/** Un punto «transparente» al modo del pixel art: sale si su tramado está por debajo de `k`. */
export function dith(b: PixelBuffer, x: number, y: number, c: number, k: number): void {
  const X = Math.round(x);
  const Y = Math.round(y);
  if (k >= 1 || bayer(X, Y) < k) b.set(X, Y, c);
}

/**
 * Bocanadas que salen a los lados, suben un poco y se deshacen: el polvo de siempre (`color`
 * arena) o la ceniza (gris, más alta: `rise`).
 */
export function puff(
  b: PixelBuffer,
  x: number,
  y: number,
  a: number,
  w: number,
  l: Luz,
  color = '#d9c8a6',
  rise = 1,
): void {
  if (a < 0 || a >= 1) return;
  const c = tintColor(col(color), l);
  const ease = 1 - (1 - a) ** 2;
  const n = Math.max(2, Math.round(w / 4));
  for (let side = -1; side <= 1; side += 2)
    for (let i = 0; i < n; i++) {
      const out = (i + 1) / n;
      const cx = x + side * (2 + out * w * ease);
      const cy = y - 1 - ease * (1.5 + (1 - out) * 2.5) * rise;
      const r = (1.2 + (1 - out) * 1.6) * (0.7 + ease * 0.6) * (0.6 + rise * 0.4);
      const R = Math.ceil(r);
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 > r * r) continue;
          const X = Math.round(cx + dx);
          const Y = Math.round(cy + dy);
          if (Y > y) continue;
          // Al final se deshace en tramado (de fuera adentro).
          if (a > 0.55 && bayer(X, Y) < (a - 0.55) / 0.45 + (d2 / (r * r)) * 0.3) continue;
          blend(b, X, Y, c, (d2 < r * r * 0.4 ? 0.6 : 0.35) * (1 - a * 0.5));
        }
    }
}

/**
 * Un muñeco tal como está pegado en la escena (los mismos datos que `put`): su dibujo, el centro
 * de sus pies en la pantalla y dentro del dibujo, y si va en espejo.
 */
export interface Spr {
  img: PixelBuffer;
  x: number;
  feet: number;
  fx: number;
  fy: number;
  left?: boolean;
}

/** La esquina de arriba a la izquierda del dibujo en la pantalla (como `put`). */
export function origin(s: Spr): [number, number] {
  const ox = Math.round(s.left ? s.x - (s.img.w - 1 - s.fx) : s.x - s.fx);
  return [ox, Math.round(s.feet - s.fy)];
}

/** Si el píxel (`u`, `v`) del dibujo, ya en espejo si va en espejo, está pintado. */
export function solid(s: Spr, u: number, v: number): boolean {
  const { img } = s;
  if (u < 0 || v < 0 || u >= img.w || v >= img.h) return false;
  return !!(img.data[v * img.w + (s.left ? img.w - 1 - u : u)]! >>> 24);
}

/** Cada píxel pintado del muñeco, con su sitio en la pantalla y en el dibujo. */
export function eachSolid(s: Spr, f: (X: number, Y: number, u: number, v: number) => void): void {
  const [ox, oy] = origin(s);
  for (let v = 0; v < s.img.h; v++)
    for (let u = 0; u < s.img.w; u++) if (solid(s, u, v)) f(ox + u, oy + v, u, v);
}

/** Cada píxel vacío que toca al muñeco (su contorno por fuera), con hacia dónde mira (arriba…). */
export function eachEdge(
  s: Spr,
  f: (X: number, Y: number, up: boolean, side: boolean) => void,
): void {
  const [ox, oy] = origin(s);
  for (let v = -1; v <= s.img.h; v++)
    for (let u = -1; u <= s.img.w; u++) {
      if (solid(s, u, v)) continue;
      const below = solid(s, u, v + 1);
      const side = solid(s, u - 1, v) || solid(s, u + 1, v);
      if (below || side || solid(s, u, v - 1)) f(ox + u, oy + v, below, side);
    }
}
