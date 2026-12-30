/**
 * Dónde va El Palomar en la taberna: a la espalda de una escalera (`core/palomar.ts` dice cuál) y siempre
 * por encima de su tejado. Si la taberna crece, el fuste de piedra se estira solo.
 */
import { GROUND } from '../../geometry';
import { STAIR_W, roofRuns, type RoomsLayout } from '../layout';
import { LEVANTA } from './forma';

export interface SitioPalomar {
  /** El eje de la torre y el pie de su última planta (en el mundo, hacia abajo). */
  x: number;
  y: number;
  /** Lo que baja el fuste de piedra hasta el suelo. */
  fuste: number;
  /** El último rellano de su escalera: de ahí sube un tramo más, por dentro del fuste. */
  rellano: number;
}

/** Lo que ocupa la torre a cada lado de su eje, para saber qué tejados tiene delante. */
const MEDIA = 84;
/** Lo que puede quedar por debajo de la cumbre más alta de la taberna. */
const HUNDE = 80;

export function sitioPalomar(L: RoomsLayout, at: number | null | undefined): SitioPalomar | null {
  const escalera = L.stairs.find((s) => s.at === at);
  const runs = roofRuns(L);
  if (!escalera || !runs.length) return null;
  const x = escalera.x + STAIR_W / 2;
  const cumbres = runs.map((r) => r.base - r.h);
  const suyas = runs.filter((r) => r.x1 > x - MEDIA && r.x0 < x + MEDIA).map((r) => r.base - r.h);
  const y = Math.min(...(suyas.length ? suyas : cumbres), Math.min(...cumbres) + HUNDE) - LEVANTA;
  return { x, y, fuste: GROUND - y, rellano: Math.max(...escalera.floors) };
}
