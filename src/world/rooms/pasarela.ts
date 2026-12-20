/**
 * El recibidor de dos alturas (elegido por el usuario, 20 dic): la sala sigue alta hasta el
 * techo, y a la altura de la planta de arriba la cruza una pasarela de tablas con barandilla,
 * de la puerta de la escalera (a la derecha) a la del balcón (a la izquierda).
 * Fuera, el balcón vuela sobre el patio delante de su puerta: de ahí dispararán los tiradores en
 * los asaltos (eso, en la tanda de combate).
 *
 * Todo en coordenadas de la sala (x desde la pared de la izquierda, z hacia el fondo, y desde el
 * suelo hacia arriba). Lógica pura: dice dónde va cada cosa y su dibujo; la escena monta los
 * suelos en 3D (`RoomScene.walkway` y `RoomScene.balcony`).
 */
import { P, R } from '../../art/palette';
import { PixelBuffer } from '../../art/pixel';
import type { Room } from '../../core/model';
import * as Prop from '../props';
import { fascia, railing, DECK } from './galeria';
import { PITCH } from './layout';
import type { Thing } from './salas/kit';
import { scaleAt } from './view3d';

const W = R.wood; // [black, plum, bark, rust, oak, clay, tan]

/** La pasarela va de `WALK_Z0` a `WALK_Z1` de fondo: delante de las puertas de los lados. */
export const WALK_Z0 = 17;
export const WALK_Z1 = 41;
/** Lo que vuela el balcón (fuera, en x) y su fondo (delante de su puerta). */
export const BALC_OUT = 26;
export const BALC_Z0 = 12;
export const BALC_Z1 = 46;

/** Si la sala lleva pasarela: el recibidor de dos alturas, en uso. */
export function hasWalk(room: Room): boolean {
  return (
    room.type === 'recibidor' &&
    room.h > 1 &&
    room.level > 0 &&
    !(room.works && room.works.kind !== 'extend')
  );
}

/** El canto de delante y la barandilla de la pasarela de una sala de ancho `w`. */
export function walkThings(w: number): Thing[] {
  const ke = scaleAt(WALK_Z0);
  const fa = fascia(Math.round(w * ke), Math.round(DECK * ke));
  const front = scaleAt(WALK_Z0 + 1);
  // (Solo la barandilla de delante: con la de detrás, los balaustres se juntaban en una franja.)
  return [
    { img: fa, x: w / 2, z: WALK_Z0, y: PITCH - fa.h / ke, mat: 'madera' },
    { img: railing(Math.round(w * front)), x: w / 2, z: WALK_Z0 + 1, y: PITCH },
  ];
}

/** Barandilla del balcón vista de lado (en su extremo, a lo largo del fondo). */
export function balconyEnd(len: number): PixelBuffer {
  return railing(len);
}

/** Ménsula que sujeta el balcón por debajo: un tornapuntas de madera contra el muro. */
export function bracket(): PixelBuffer {
  return Prop.piece(14, 14, (b) => {
    b.rect(10, 0, 4, 14, W[3]!);
    b.vline(10, 0, 14, W[4]!);
    b.vline(13, 0, 14, W[1]!);
    b.rect(0, 0, 14, 3, W[3]!);
    b.hline(0, 0, 14, W[5]!);
    b.hline(0, 2, 14, W[1]!);
    for (let i = 0; i < 10; i++) {
      b.set(1 + i, 3 + i, W[4]!);
      b.set(2 + i, 3 + i, W[3]!);
      b.set(1 + i, 4 + i, W[1]!);
    }
    b.set(11, 12, P.slate);
  });
}
