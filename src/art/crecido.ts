/**
 * Los «crecidos» (usuario, 24 de diciembre): el mismo enemigo, más grande (los guardianes que son
 * un enemigo del camino en grande, y las vueltas de un guardián, cada vez mayor). No es un dibujo
 * nuevo: se agranda el de siempre, píxel a píxel, con todos sus fotogramas.
 */
import type { FoeArt } from './foes';
import { PixelBuffer } from './pixel';

/** Agranda un dibujo `k` veces (vecino más cercano; con el relieve, si lo tiene). */
export function agranda(b: PixelBuffer, k: number): PixelBuffer {
  const w = Math.round(b.w * k);
  const h = Math.round(b.h * k);
  const o = new PixelBuffer(w, h);
  if (b.relief) o.relief = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    // Desde abajo: los pies quedan en la última fila, como en el dibujo.
    const sy = Math.min(b.h - 1, b.h - 1 - Math.floor((h - 1 - y) / k));
    for (let x = 0; x < w; x++) {
      const sx = Math.min(b.w - 1, Math.floor(x / k));
      o.data[y * w + x] = b.data[sy * b.w + sx]!;
      if (o.relief) o.relief[y * w + x] = b.relief![sy * b.w + sx]!;
    }
  }
  return o;
}

const cache = new WeakMap<FoeArt, Map<number, FoeArt>>();

/** El mismo enemigo, `k` veces más grande (`k` = 1: el mismo). */
export function crecido(art: FoeArt, k: number): FoeArt {
  if (k === 1) return art;
  let m = cache.get(art);
  if (!m) cache.set(art, (m = new Map()));
  const hit = m.get(k);
  if (hit) return hit;
  const g = (b: PixelBuffer) => agranda(b, k);
  const out: FoeArt = {
    ...art,
    poses: Object.fromEntries(
      Object.entries(art.poses).map(([p, b]) => [p, g(b)]),
    ) as FoeArt['poses'],
    foot: Math.round(art.foot * k),
    chest: Math.round(art.chest * k),
    span: Math.round(art.span * k),
    big: true,
    ...(art.seq
      ? {
          seq: Object.fromEntries(
            Object.entries(art.seq).map(([p, l]) => [p, l!.map(g)]),
          ) as FoeArt['seq'],
        }
      : {}),
    ...(art.downAlt ? { downAlt: art.downAlt.map((l) => l.map(g)) } : {}),
    ...(art.breath
      ? {
          breath: {
            ...art.breath,
            mouths: art.breath.mouths.map((p) => ({
              x: Math.round(p.x * k),
              y: Math.round(p.y * k),
            })),
          },
        }
      : {}),
  };
  m.set(k, out);
  return out;
}
