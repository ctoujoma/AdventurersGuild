/**
 * Las lámparas de las obras maestras (nivel 5): una distinta por sala, que se la reconoce de
 * lejos. Son igual de altas que la araña a la que sustituyen (`chandelier`): las que cuelgan
 * delante de una ventana (`low`), de 11 como mucho, para no taparla.
 */
import { P } from '../../../art/palette';
import type { PixelBuffer } from '../../../art/pixel';
import type { RoomType } from '../../../data/rooms';
import * as Prop from '../../props';

/** Una vela con su llama, de `h` de alto, con la base en `y`. */
function wax(p: PixelBuffer, x: number, y: number, h = 2) {
  p.vline(x, y - h, h, P.white);
  p.set(x, y - h - 1, P.lemon);
  p.set(x, y - h - 2, P.gold);
}

/** Cadena de `n` filas. */
function links(p: PixelBuffer, x: number, y: number, n: number, light: string = P.amber) {
  for (let k = 0; k < n; k++) p.set(x, y + k, k % 2 ? light : P.black);
}

/** La luna y las estrellas del dormitorio, colgadas de hilos de oro. */
function moonLamp(): PixelBuffer {
  return Prop.piece(
    27,
    11,
    (p) => {
      for (let y = 1; y < 10; y++)
        for (let x = 8; x < 19; x++) {
          const d = Math.hypot(x + 0.5 - 13, y + 0.5 - 5.5);
          const inner = Math.hypot(x + 0.5 - 15.6, y + 0.5 - 4) < 3.7;
          if (d < 4.9 && !inner) p.set(x, y, d > 4 ? P.amber : x < 11 ? P.lemon : P.gold);
        }
      p.set(13, 0, P.amber);
      // La estrella que arde en el hueco de la luna y otras dos a los lados.
      for (const [x, y, n] of [
        [16, 4, 0],
        [4, 5, 5],
        [23, 6, 6],
        [1, 2, 2],
        [26, 2, 2],
      ] as const) {
        p.vline(x, 0, n, P.amber);
        p.set(x, y, P.white);
        if (n === 2) continue;
        p.hline(x - 1, y, 3, P.lemon);
        p.vline(x, y - 1, 3, P.lemon);
        p.set(x, y, P.white);
      }
    },
    'none',
  );
}

/** La rueda de cobre de la cocina, con sus velas y los cazos y las hierbas que cuelgan. */
function copperWheel(): PixelBuffer {
  return Prop.piece(
    21,
    21,
    (p) => {
      links(p, 10, 0, 8);
      p.line(10, 7, 1, 11, P.amber);
      p.line(10, 7, 19, 11, P.amber);
      p.rect(0, 11, 21, 3, P.amber);
      p.hline(0, 11, 21, P.gold);
      p.hline(0, 13, 21, P.rust);
      for (let x = 2; x < 20; x += 4) p.set(x, 12, P.rust);
      for (const x of [1, 6, 14, 19]) wax(p, x, 11);
      // De la rueda cuelgan un cazo, un manojo de laurel y una ristra.
      p.vline(4, 14, 3, P.rust);
      p.rect(3, 17, 3, 3, P.brick);
      p.set(3, 17, P.gold);
      p.vline(10, 14, 6, P.forest);
      for (let k = 0; k < 5; k++) p.set(10 + (k % 2 ? 1 : -1), 15 + k, k % 2 ? P.lime : P.leaf);
      for (let k = 0; k < 3; k++) p.set(16 + (k % 2), 14 + k * 2, P.white);
      for (let k = 0; k < 3; k++) p.set(16 + ((k + 1) % 2), 15 + k * 2, P.sand);
    },
    'none',
  );
}

/** El aro de barrica de la bodega, con botellas encendidas de colores. */
function bottleRing(): PixelBuffer {
  return Prop.piece(
    21,
    21,
    (p) => {
      links(p, 10, 0, 7, P.steel);
      p.line(10, 6, 2, 10, P.steel);
      p.line(10, 6, 18, 10, P.steel);
      p.rect(0, 10, 21, 3, P.oak);
      p.hline(0, 10, 21, P.gold);
      p.hline(0, 12, 21, P.rust);
      (
        [
          [1, 13, P.leaf, P.lime],
          [6, 15, P.amber, P.lemon],
          [12, 16, P.red, P.coral],
          [17, 13, P.leaf, P.lime],
        ] as const
      ).forEach(([x, y, c, l]) => {
        p.vline(x + 1, 12, y - 12, P.slate);
        p.set(x + 1, y, P.tan);
        p.rect(x, y + 1, 3, 4, c);
        p.vline(x, y + 1, 4, l);
        p.set(x + 1, y + 3, P.white);
      });
    },
    'none',
  );
}

/** La araña de gemas del tesoro: dos pisos de oro y lágrimas de cristal. */
function gemLamp(): PixelBuffer {
  return Prop.piece(
    21,
    20,
    (p) => {
      links(p, 10, 0, 5, P.gold);
      p.hline(6, 6, 9, P.gold);
      p.hline(7, 7, 7, P.amber);
      for (const x of [6, 14]) wax(p, x, 6);
      p.vline(10, 5, 9, P.gold);
      p.hline(0, 12, 21, P.gold);
      p.hline(1, 13, 19, P.amber);
      p.set(0, 11, P.gold);
      p.set(20, 11, P.gold);
      for (const x of [1, 5, 15, 19]) wax(p, x, 12);
      const drop = [P.cyan, P.coral, P.lime, P.cyan, P.coral, P.lime, P.cyan];
      drop.forEach((c, k) => {
        const x = 1 + k * 3;
        const n = 2 + (3 - Math.abs(k - 3));
        p.vline(x, 14, n - 1, P.white);
        p.set(x, 13 + n, c);
      });
    },
    'none',
  );
}

/** La corona de espadas de la sala de armas. */
function swordCrown(): PixelBuffer {
  return Prop.piece(
    21,
    21,
    (p) => {
      links(p, 10, 0, 7, P.steel);
      p.line(10, 6, 1, 10, P.steel);
      p.line(10, 6, 19, 10, P.steel);
      p.rect(0, 10, 21, 3, P.slate);
      p.hline(0, 10, 21, P.fog);
      p.hline(0, 12, 21, P.navy);
      for (let x = 2; x < 20; x += 4) p.set(x, 11, P.gold);
      for (const x of [1, 7, 13, 19]) wax(p, x, 10);
      // Espadas colgadas con la punta hacia abajo.
      for (const [x, n] of [
        [4, 5],
        [10, 7],
        [16, 5],
      ] as const) {
        p.hline(x - 1, 13, 3, P.gold);
        p.vline(x, 14, n, P.mist);
        p.set(x, 14 + n - 1, P.white);
      }
    },
    'none',
  );
}

/** La cornamenta de la galería de tiro: dos astas de ciervo con una vela en cada punta. */
function antlerLamp(): PixelBuffer {
  return Prop.piece(
    21,
    18,
    (p) => {
      links(p, 10, 0, 12, P.leaf);
      for (const d of [-1, 1]) {
        const x = (n: number) => 10 + d * n;
        p.line(x(1), 14, x(6), 13, P.tan);
        p.line(x(6), 13, x(9), 8, P.tan);
        p.line(x(4), 13, x(5), 8, P.sand);
        p.line(x(1), 15, x(6), 14, P.clay);
        p.set(x(10), 7, P.sand);
        for (const [n, y] of [
          [9, 7],
          [5, 7],
        ] as const)
          wax(p, x(n), y);
      }
      // El nudo de cuero y una piña.
      p.rect(9, 13, 3, 3, P.umber);
      p.hline(9, 13, 3, P.oak);
      p.rect(9, 16, 3, 1, P.leaf);
      p.set(10, 17, P.lime);
    },
    'none',
  );
}

/** La esfera armilar de la biblioteca, con un sol encendido dentro. */
function armillary(): PixelBuffer {
  return Prop.piece(
    21,
    20,
    (p) => {
      links(p, 10, 0, 4, P.gold);
      const ring = (rx: number, ry: number, tilt: number, c: string) => {
        for (let a = 0; a < 72; a++) {
          const t = (a / 72) * Math.PI * 2;
          const [u, v] = [Math.cos(t) * rx, Math.sin(t) * ry];
          p.set(
            Math.round(10 + u * Math.cos(tilt) - v * Math.sin(tilt)),
            Math.round(11.5 + u * Math.sin(tilt) + v * Math.cos(tilt)),
            c,
          );
        }
      };
      ring(7.6, 7.6, 0, P.amber);
      ring(9.6, 2.6, -0.35, P.gold);
      ring(7.4, 2, 0.75, P.rust);
      p.ellipse(10.5, 12, 3, 3, P.gold);
      p.ellipse(10.5, 12, 2, 2, P.lemon);
      p.rect(10, 11, 1, 1, P.white);
      p.set(2, 14, P.cyan);
      p.set(18, 8, P.coral);
    },
    'none',
  );
}

const LAMPS: Partial<Record<RoomType, () => PixelBuffer>> = {
  dormitorio: moonLamp,
  cocina: copperWheel,
  bodega: bottleRing,
  tesoro: gemLamp,
  armas: swordCrown,
  tiro: antlerLamp,
  biblioteca: armillary,
};

/** La lámpara de la obra maestra de esa sala, si la tiene. */
export const grandLamp = (type: RoomType, level: number): PixelBuffer | undefined =>
  level >= 5 ? LAMPS[type]?.() : undefined;
