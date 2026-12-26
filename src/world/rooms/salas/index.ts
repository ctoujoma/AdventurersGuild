/**
 * Registro del arte de cada sala: la que está aquí pinta su pared y pone sus muebles; las demás
 * usan lo de siempre (`decorate` en textures.ts y `furnish` en furniture.ts). El salón tiene su
 * propio fichero (`../salon.ts`), que fue el modelo.
 */
import type { RoomType } from '../../../data/rooms';
import type { RoomArt } from './kit';
import { armeria } from './armeria';
import { bodega } from './bodega';
import { dormitorio, servicio, veteranos } from './camas';
import { capilla } from './capilla';
import { enfermeria } from './enfermeria';
import { armas, biblioteca, tiro } from './entrenamiento';
import { forja } from './forja';
import { mapas } from './mapas';
import { tesoro } from './tesoro';
import { cocina } from './cocina';
import { despensa } from './despensa';
import { recibidor } from './recibidor';
import { alquimia } from './alquimia';
import { sastreria } from './sastreria';
import { pintor } from './pintor';
import { almacen } from './almacen';

/** (El Roble no está aquí: su casa, de tres plantas y con su tejado, se pinta aparte, en `../roble/`.) */
export const ART: Partial<Record<RoomType, RoomArt>> = {
  recibidor,
  cocina,
  despensa,
  bodega,
  dormitorio,
  servicio,
  veteranos,
  enfermeria,
  tesoro,
  armeria,
  forja,
  armas,
  tiro,
  biblioteca,
  capilla,
  mapas,
  sastreria,
  alquimia,
  pintor,
  almacen,
};

/**
 * Hasta qué nivel tiene arte cada sala, aunque el juego aún no llegue (solo para verlo en la
 * galería y comprobarlo en las pruebas): las que hoy acaban en el 2 tienen pintado el 3, y
 * estas, también el 4 y el 5 (la «obra maestra», ver `maestras.ts`).
 */
export const ART_MAX: Partial<Record<RoomType, number>> = {
  tesoro: 5,
  dormitorio: 5,
  cocina: 5,
  bodega: 5,
  armas: 5,
  tiro: 5,
  biblioteca: 5,
  recibidor: 4,
  enfermeria: 4,
  capilla: 4,
  mapas: 4,
  armeria: 4,
  forja: 4,
  veteranos: 4,
  servicio: 4,
  despensa: 4,
  sastreria: 4,
  alquimia: 4,
  pintor: 4,
  almacen: 4,
  torre: 4,
};
export const artMax = (t: RoomType) => ART_MAX[t] ?? 3;
