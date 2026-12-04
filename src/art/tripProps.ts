/**
 * Lo que llevan los grupos de los encargos en la tira (`world/tripStrip.ts`, pintado por el visor):
 * el carro de la escolta y el saco del botín a la espalda al volver.
 */
import { P } from './palette';
import type { PixelBuffer } from './pixel';
import { sprite } from './pets';

/** El carro de la escolta: caja de madera con lona y dos ruedas. */
export function cart(): PixelBuffer {
  return sprite(
    [
      '...mmmmmmmm..',
      '..mMMMMMMMMm.',
      '..mMMMMMMMMm.',
      'ooooooooooooo',
      'OoooooooooooO',
      '.OOOOOOOOOOO.',
      '..ww.....ww..',
      '.wkkw...wkkw.',
      '..ww.....ww..',
    ],
    { m: P.sand, M: P.mist, o: P.oak, O: P.rust, w: P.bark, k: P.tan },
  );
}

/** El botín a la espalda, al volver: un saco grande atado (con oro asomando si fue brillante). */
export function loot(rich: boolean): PixelBuffer {
  return sprite(
    [
      rich ? '...yyy....' : '..........',
      rich ? '..yykyy...' : '....kk....',
      '....kk....',
      '...sSSs...',
      '..sSSSSs..',
      '.sSSSSSSs.',
      'sSSSSSSSSs',
      'sSSSSSSSSs',
      'sSSSSSSSSs',
      'sSSSSSSSSs',
      '.sSSSSSSs.',
      '..ssssss..',
    ],
    { s: P.umber, S: P.tan, k: P.bark, y: P.lemon },
  );
}
