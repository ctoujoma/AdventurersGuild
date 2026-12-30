/**
 * Los costados de una figura con volumen: las caras de su silueta (`volume.ts`) como planos en el mundo,
 * de su frente hacia el fondo. La escena y El Palomar los montan con su propia luz.
 */
import { Vector3 } from 'three';
import { PixelBuffer } from '../../art/pixel';
import { GROUND } from '../geometry';
import type { Corners } from './gl';
import { scaleAt } from './view3d';
import { faces, sideTexel, type Mat } from './volume';

const at = (x: number, y: number, depth: number) => new Vector3(x, GROUND - y, -depth);

/**
 * `left` y `top`: la esquina del dibujo en el mundo (hacia abajo); va de `depth` a `back`, y un píxel del
 * dibujo mide `1/k` (`k`, la escala de su hondura).
 */
export function costados(
  img: PixelBuffer,
  left: number,
  top: number,
  depth: number,
  back: number,
  mat?: Mat,
): { tex: PixelBuffer; corners: Corners }[] {
  const k = scaleAt(depth);
  // A lo hondo, un téxel cada dos de mundo (se ve muy de lado: no hace falta más).
  const n = Math.max(2, Math.round((back - depth) / 2));
  const X = (px: number) => left + px / k;
  const Y = (py: number) => top + py / k;
  return faces(img).map((f) => {
    const len = f.to - f.from;
    if (f.side === 'top') {
      const tex = new PixelBuffer(len, n);
      for (let i = 0; i < len; i++)
        for (let j = 0; j < n; j++) tex.set(i, j, sideTexel(f.colors[i]!, i, j, n, mat));
      const y = Y(f.at);
      const [x0, x1] = [X(f.from), X(f.to)];
      return {
        tex,
        corners: [at(x0, y, depth), at(x1, y, depth), at(x1, y, back), at(x0, y, back)],
      };
    }
    const tex = new PixelBuffer(n, len);
    // A lo hondo, de delante (0) al fondo (n): en la izquierda, la textura va al revés.
    for (let j = 0; j < len; j++)
      for (let i = 0; i < n; i++) {
        const d = f.side === 'left' ? n - 1 - i : i;
        tex.set(i, j, sideTexel(f.colors[j]!, j, d, n, mat));
      }
    const x = X(f.at);
    const [y0, y1] = [Y(f.from), Y(f.to)];
    // Cada cara mira hacia fuera (las de detrás no se pintan): la izquierda, del fondo hacia
    // delante; la derecha, de delante hacia el fondo.
    return {
      tex,
      corners:
        f.side === 'left'
          ? [at(x, y1, back), at(x, y1, depth), at(x, y0, depth), at(x, y0, back)]
          : [at(x, y1, depth), at(x, y1, back), at(x, y0, back), at(x, y0, depth)],
    };
  });
}
