import { CLERIGO } from './clerigo';
import { ENFRENTE } from './enfrente';
import { EQUIPO } from './equipo';
import type { Muestra } from './escena';
import { EXPLORADOR } from './explorador';
import { GUERRERO } from './guerrero';
import { MAGO } from './mago';
import { PICARO } from './picaro';

/** Todas las muestras, por su id. */
export const BANCO: Readonly<Record<string, Muestra>> = {
  ...GUERRERO,
  ...PICARO,
  ...MAGO,
  ...CLERIGO,
  ...EXPLORADOR,
  ...EQUIPO,
  ...ENFRENTE,
};
