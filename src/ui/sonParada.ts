/** Cómo suena parar un golpe (4c), igual en todas las peleas: por el color de lo parado. */
import type { Sfx } from '../audio/audio';
import type { ColorR3 } from '../core/movimientos';

/** El de una reacción que para, por el color de lo parado: el rojo (y la Trampa), acero. */
export const PARA_SON: Partial<Record<ColorR3, Sfx>> = {
  naranja: 'para_naranja',
  azul: 'para_azul',
  verde: 'para_verde',
  morado: 'para_morado',
  amarillo: 'para_amarillo',
};
