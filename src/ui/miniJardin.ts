import { P } from '../art/palette';
import { PixelBuffer } from '../art/pixel';
import type { GardenPieceId } from '../data/custom';
import { cloisterEnd, pieceArt } from '../world/rooms/jardin';

/** Lo que mide una miniatura (como las de las salas, `miniaturas.ts`). */
const W = 110;
const H = 90;
/** Dónde se apoya lo dibujado: el suelo, una franja más oscura abajo. */
const FLOOR = H - 12;

const cache = new Map<string, string>();

/** Cuántas filas de un dibujo tienen algo pintado (los dibujos llevan aire transparente). */
function inked(src: PixelBuffer): number {
  let n = 0;
  for (let y = 0; y < src.h; y++)
    for (let x = 0; x < src.w; x++)
      if (src.data[y * src.w + x]! >>> 24) {
        n++;
        break;
      }
  return n;
}

/** Un dibujo al doble, píxel a píxel (como se ve de cerca en la escena). */
function twice(src: PixelBuffer): PixelBuffer {
  const out = new PixelBuffer(src.w * 2, src.h * 2);
  for (let y = 0; y < out.h; y++)
    for (let x = 0; x < out.w; x++)
      out.data[y * out.w + x] = src.data[(y >> 1) * src.w + (x >> 1)]!;
  return out;
}

/**
 * La miniatura de una pieza del jardín (o del claustro) para la tira de obras: su dibujo de la
 * escena, a tamaño real, sobre un fondo liso de césped con su franja de tierra (así se lee de un
 * vistazo, sin el patio detrás). Se hace una vez y se guarda.
 */
export function gardenThumb(p: GardenPieceId | 'claustro'): string | undefined {
  const hit = cache.get(p);
  if (hit) return hit;
  if (typeof document === 'undefined') return undefined;
  const b = new PixelBuffer(W, H);
  b.rect(0, 0, W, H, P.forest);
  b.rect(0, FLOOR, W, H - FLOOR, P.deep);
  b.hline(0, FLOOR, W, P.leaf);
  // Lo de atrás primero (más `dz`, más al fondo): un poco más arriba, como en la escena.
  const parts =
    p === 'claustro'
      ? [{ img: cloisterEnd(52, 70, false, 6), dz: 0 }]
      : pieceArt(p, 'mini').sort((a, c) => c.dz - a.dz);
  // Lo bajo (flores, huerto), al doble: si no, apenas se ve en la tarjeta.
  const k = Math.max(...parts.map((x) => inked(x.img))) < 30 ? 2 : 1;
  for (const { img: src, dz } of parts) {
    const img = k > 1 ? twice(src) : src;
    // Apoyado en el suelo, lo de atrás algo más arriba. Lo que no cabe (el árbol es alto) se
    // recorta por arriba: se ve la copa y el tronco.
    const y = FLOOR - img.h + 2 - Math.round((dz * k) / 3);
    b.blit(img, Math.round((W - img.w) / 2), y);
  }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return undefined;
  const img = ctx.createImageData(W, H);
  img.data.set(new Uint8Array(b.data.buffer, b.data.byteOffset, b.data.byteLength));
  ctx.putImageData(img, 0, 0);
  const url = c.toDataURL();
  cache.set(p, url);
  return url;
}
