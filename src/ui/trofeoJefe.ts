/**
 * El trofeo grande de un jefe (usuario, 25 dic): su cabeza, de su propio dibujo, en una tabla con forma
 * de escudo. El marco, del metal del rango en que se le ha vencido: platino, mitril u oro.
 */
import { bossFoeArt } from '../art/bossCalco';
import { P } from '../art/palette';
import { PixelBuffer, alpha } from '../art/pixel';
import type { BossKind } from '../data/bosses';
import { foeFrame } from '../world/visor/gente';
import { caraJefe } from './jefeVisor';

/** Los tonos de cada marco: filo a la luz y a la sombra, y canto a la luz y a la sombra. */
const MARCO: readonly (readonly [string, string, string, string])[] = [
  [P.white, P.fog, P.mist, P.steel],
  [P.white, P.sky, P.sky, P.deep],
  [P.lemon, P.orange, P.gold, P.rust],
];
const hechos = new Map<string, PixelBuffer>();

/** El trofeo de ese jefe; `vez`, la mejor versión vencida (1, «(II)»). */
export function trofeoJefe(boss: BossKind, vez = 1): PixelBuffer {
  const clave = `${boss}:${vez}`;
  const hay = hechos.get(clave);
  if (hay) return hay;
  const [m0, m1, m2, m3] = MARCO[Math.min(vez, MARCO.length) - 1]!;
  const art = bossFoeArt(boss);
  const img = foeFrame(art, 'idle', 0, 0);
  const r = caraJefe(boss, img);
  const w = 41;
  const h = 46;
  const b = new PixelBuffer(w, h);
  const corte = (y: number) => {
    const k = y - (h - 14);
    return k <= 0 ? 0 : Math.round((k / 14) ** 2 * (w / 2 - 3));
  };
  for (let y = 0; y < h; y++) {
    const c = corte(y);
    for (let x = c; x < w - c; x++) {
      const d = Math.min(x - c, w - c - 1 - x, y, y >= h - 14 ? 99 : h - y);
      const borde = y === h - 1 || corte(y + 1) > x || corte(y + 1) > w - 1 - x ? 0 : d;
      const luz = x + y < (w + h) / 2;
      b.set(
        x,
        y,
        borde === 0
          ? P.black
          : borde === 1
            ? luz
              ? m0
              : m1
            : borde === 2
              ? luz
                ? m2
                : m3
              : borde === 3
                ? P.bark
                : (x * 3 + (y >> 2)) % 11 === 0
                  ? P.bark
                  : P.umber,
      );
    }
  }
  // La cabeza, mirando a la izquierda, con su filo oscuro.
  const en = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < r.w && y < r.h && alpha(img.get(r.x + r.w - 1 - x, r.y + y)) > 0;
  for (let y = -1; y <= r.h; y++)
    for (let x = -1; x <= r.w; x++) {
      const px = ((w - r.w) >> 1) + x;
      const py = 5 + ((29 - r.h) >> 1) + y;
      if (en(x, y)) b.data[py * w + px] = img.get(r.x + r.w - 1 - x, r.y + y);
      else if (
        px > 3 &&
        px < w - 4 &&
        (en(x - 1, y) || en(x + 1, y) || en(x, y - 1) || en(x, y + 1))
      )
        b.set(px, py, P.black);
    }
  hechos.set(clave, b);
  return b;
}
