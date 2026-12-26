/**
 * Las seis bandas de los asaltos (decidido con el usuario, 26 dic; `docs/combate-rumbo.md`): cada una
 * con su gente y su dureza, en el orden de `asaltos.bandas`. La amenaza de la comarca decide cuál
 * viene; el aspecto está en `art/bandas.ts`. Solo desde la v2 (con Beta).
 */
import type { FoeId } from '../data/enemigos';
import { BANDS } from '../data/raids';
import type { Txt } from '../textos';
import { BANDA_CALMA, BANDA_REVUELTA } from './balance';
import { bandKey } from './bestiary';
import type { Rng } from './rng';

export interface Banda {
  /** Quién viene, del cabecilla al último (si vienen menos, los primeros). */
  gente: readonly FoeId[];
  /** Lo que multiplica la vida y el golpe de todos. */
  dureza: number;
  /** De las que vienen con la comarca revuelta (las demás, en calma). */
  dura?: true;
}

export const BANDAS: readonly Banda[] = [
  // El Tuerto Garra: un poco de todo.
  { gente: ['cabecilla', 'maton', 'arquero', 'ganzua', 'maton', 'arquero'], dureza: 1 },
  // Los Hermanos Cuervo: tiran de lejos.
  { gente: ['cabecilla', 'arquero', 'arquero', 'arquero', 'maton', 'ganzua'], dureza: 1 },
  // Las Ratas del Vado: a robar, no a pelear.
  { gente: ['cabecilla', 'ganzua', 'ganzua', 'ganzua', 'arquero', 'ganzua'], dureza: 0.85 },
  // La Compañía Sin Bandera: soldados sin señor.
  {
    gente: ['cabecilla', 'maton', 'maton', 'arquero', 'maton', 'degollador'],
    dureza: 1.2,
    dura: true,
  },
  // Los Lobos de Hondogrís: aguantan delante.
  {
    gente: ['cabecilla', 'maton', 'maton', 'maton', 'degollador', 'arquero'],
    dureza: 1.1,
    dura: true,
  },
  // Mano Negra: a por los de detrás.
  {
    gente: ['cabecilla', 'arquero', 'degollador', 'ganzua', 'degollador', 'arquero'],
    dureza: 1.1,
    dura: true,
  },
];

/** Cuál es (por su nombre guardado); la primera, si no se sabe (partidas viejas). */
export function bandaDe(band: Txt | undefined): number {
  const n = Number((band && bandKey(band))?.split(':')[1] ?? 0);
  return n in BANDAS ? n : 0;
}

/** El tipo del bandido `i` de una banda; los degolladores, solo desde Oro (antes, un matón). */
export function banditType(i: number, banda = 0, oro = true): FoeId {
  const { gente } = BANDAS[banda] ?? BANDAS[0]!;
  const foe = i ? gente[1 + ((i - 1) % (gente.length - 1))]! : gente[0]!;
  return foe === 'degollador' && !oro ? 'maton' : foe;
}

/** Las que pueden venir con esta amenaza: en calma, las flojas; revuelta, las duras. */
export function bandasCon(amenaza: number, ultima?: number): number[] {
  return BANDAS.map((_, i) => i).filter(
    (i) =>
      i !== ultima &&
      (amenaza < BANDA_CALMA ? !BANDAS[i]!.dura : amenaza < BANDA_REVUELTA || !!BANDAS[i]!.dura),
  );
}

/** La que viene esta vez (nunca la misma dos veces seguidas). */
export const eligeBanda = (rng: Rng, amenaza: number, ultima?: number): Txt =>
  BANDS[rng.pick(bandasCon(amenaza, ultima))]!;
