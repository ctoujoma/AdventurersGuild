import { TINTS, type TintId } from '../data/custom';

/** La muestra de un color: media, el de la pared (lo que más se ve en la sala), y encima sus luces. */
export function muestra(id: TintId): string {
  const [, pared, motivo, luz] = TINTS[id].ramp;
  return `linear-gradient(${luz} 0 22%, ${motivo} 22% 50%, ${pared} 50%)`;
}
