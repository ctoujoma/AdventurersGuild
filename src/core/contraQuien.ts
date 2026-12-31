/**
 * Contra quién se pelea en un encargo y qué arma le va mejor (usuario, 31 dic): lo usan el riesgo de la
 * hoja, «Sugerir» y las marcas de cada héroe, para que digan todos lo mismo.
 */
import { BICHOS } from '../data/bichos';
import { tipoDe, type FoeId } from '../data/enemigos';
import { guardianDe } from '../data/rivales';
import { ARMAS, armaDe, ventaja, type TipoArma } from './armas';
import { bossOf } from './chains';
import type { Gear } from './gear';
import { bichoOf } from './bichoOf';
import type { Quest } from './model';
import { engineNuevo } from './motor/beta';
import type { Member } from './party';

/** El enemigo de un encargo con pelea segura (jefe o desafío de Combate); si no la hay, nada. */
export function enemigoDe(q: Quest): FoeId | undefined {
  const boss = bossOf(q);
  if (boss) return guardianDe(q.grande?.guardian ?? '')?.rival.foe ?? boss;
  return q.challenges.some((c) => c.skill === 'Combate') ? BICHOS[bichoOf(q)].foe : undefined;
}

/** Su tipo en el triángulo (solo en las peleas nuevas). */
export const tipoEnemigo = (q: Quest): TipoArma | undefined =>
  engineNuevo() >= 2 ? tipoDe(enemigoDe(q)) : undefined;

/** Cómo le va a alguien, con el arma que lleva, contra ese tipo: 1 a favor, -1 en contra, 0 igual. */
export const armaContra = (m: Member & { worn?: Gear }, tipo: TipoArma | undefined): number =>
  Math.sign(ventaja(ARMAS[armaDe(m, m.worn?.arma).arma].tipo, tipo) - 1);

/**
 * Lo que rinde un grupo en una pelea corriente según sus armas (la media, de -1 a 1): con todas a
 * favor, como si tuviera un 8 % más de poder; con todas en contra, un 8 % menos. Medido con 7.800
 * encargos jugados tres veces, cambiando solo el tipo de arma.
 */
const ARMA_RINDE = 0.08;
export const armasRinden = (suma: number, cuantos: number): number =>
  Math.exp((ARMA_RINDE * suma) / Math.max(1, cuantos));
