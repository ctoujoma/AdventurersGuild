/**
 * El bloque de hielo de la dragona en su revancha (maqueta en `tools/revanchas.ts`): un muñeco más
 * de la pelea, encima del héroe encerrado, que se ve a través. Sus grietas y su vida, en
 * `world/visor/vfx-revancha.ts`.
 */
import type { FoeArt } from './foes';
import { PixelBuffer, rgba } from './pixel';

const ANCHO = 25;
const ALTO = 43;

let hecho: FoeArt | undefined;

export function bloqueArt(): FoeArt {
  if (hecho) return hecho;
  const b = new PixelBuffer(ANCHO, ALTO);
  const [blanco, claro, hondo] = ['#ffffff', '#8be9ff', '#0099db'].map(rgba) as [
    number,
    number,
    number,
  ];
  for (let x = 0; x < ANCHO; x++) {
    // La cima, a picos.
    const cima = Math.floor(ALTO - 2 - Math.abs(x - 12) * 0.6 - (x % 7 === 0 ? 3 : 0));
    for (let y = 0; y <= cima; y++) {
      const orilla = x === 0 || x === ANCHO - 1 || y >= cima - 1 || y === 0;
      const Y = ALTO - 1 - y;
      if (orilla || (x + y) % 11 < 2) b.set(x, Y, blanco);
      else if ((x + y) % 2) b.set(x, Y, x > 16 ? hondo : claro);
    }
  }
  const nada = new PixelBuffer(1, 1);
  hecho = {
    kind: 'grande',
    what: 'hielo',
    poses: {
      idle: b,
      idle2: b,
      walk1: b,
      walk2: b,
      windup: b,
      strike: b,
      hurt: b,
      down: nada,
    } as FoeArt['poses'],
    foot: 12,
    chest: 18,
    span: ANCHO,
    big: false,
  };
  return hecho;
}

export const esBloque = (f: FoeArt | undefined): boolean => f?.what === 'hielo';
