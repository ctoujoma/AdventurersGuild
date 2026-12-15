/**
 * Qué criatura es cada enemigo de las expediciones y qué esbirros trae (usuario, 28 de noviembre:
 * cada jefe, los que tienen sentido con él). Aparte del «perfil del motor» (`BossKind`), que solo
 * dice con qué golpes pelea. Los enemigos normales (manadas, el oso, el jabalí suelto…) no traen.
 */
import type { Heading } from '../core/model';
import type { BossKind } from './bosses';
import type { FoeId } from './enemigos';

/** La criatura que se dibuja para cada esbirro (a tamaño de enemigo normal). */
export type MinionKind =
  'lobo' | 'lobo_gris' | 'jabato' | 'trasgo' | 'sanguijuela' | 'ahogado' | 'esqueleto';

export interface Rival {
  /** Con qué golpes pelea en la v1 y su escena (el jefe del motor). */
  engine: BossKind;
  /** Su ficha (`data/enemigos.ts`): con qué pelea desde la v2 (T3.1). */
  foe: FoeId;
  /** Los esbirros que trae (con la lejanía, ver `minionsAt`). */
  minion?: MinionKind;
  /** Si siempre trae estos (el Rey Ahogado, sus dos ahogados), lejos o no. */
  always?: number;
  /** Uno de los grandes del rumbo (se ve de lejos y espera; trae esbirros). Puede haber varios. */
  big?: true;
  /**
   * Con Beta (T4.3): cuántos salen en una emboscada grande (una pelea importante, que avisa). Solo
   * los que van en grupo; el visor dibuja tantos como unidades.
   */
  emboscada?: number;
}

/** Los enemigos de cada rumbo, en el orden de `expediciones.enemigos.<rumbo>`. */
const FOES: Record<Heading, readonly Rival[]> = {
  bosque: [
    { engine: 'bestia', foe: 'lobos', emboscada: 6 },
    { engine: 'jabali', foe: 'jabali_monte' },
    { engine: 'bestia', foe: 'oso' },
    { engine: 'bestia', foe: 'lobo_enorme', minion: 'lobo', big: true },
    // El trol verde (usuario, 29 de noviembre: otro grande del bosque), con trasgos.
    { engine: 'jabali', foe: 'trol', minion: 'trasgo', big: true },
  ],
  sierra: [
    { engine: 'bestia', foe: 'lobos_grises', emboscada: 6 },
    { engine: 'bestia', foe: 'trasgos', emboscada: 6 },
    { engine: 'bestia', foe: 'oso_pardo' },
    { engine: 'jabali', foe: 'gigante', minion: 'trasgo', big: true },
  ],
  marismas: [
    { engine: 'sierpe', foe: 'sanguijuelas', emboscada: 5 },
    { engine: 'ahogado', foe: 'ahogado_suelto' },
    { engine: 'bestia', foe: 'contrabandistas', emboscada: 5 },
    { engine: 'sierpe', foe: 'culebra' },
    // El ahogado gigante (el grande de las marismas), con ahogados.
    { engine: 'ahogado', foe: 'ahogado_gigante', minion: 'ahogado', big: true },
    // El trol verde, también en las marismas, con trasgos.
    { engine: 'jabali', foe: 'trol_pantano', minion: 'trasgo', big: true },
  ],
  ruinas: [
    { engine: 'ahogado', foe: 'esqueletos', emboscada: 5 },
    { engine: 'bestia', foe: 'saqueadores', emboscada: 5 },
    { engine: 'bestia', foe: 'ratas' },
    { engine: 'jabali', foe: 'golem', minion: 'esqueleto', big: true },
  ],
};

/** Los guardianes de cada rumbo: el primero y, donde lo hay, el segundo (más adelante). */
const GUARDIANS: Record<Heading, readonly Rival[]> = {
  // El Viejo Colmillo (el huargo) con lobos; el Viejo Jabalí con jabatos.
  bosque: [
    { engine: 'bestia', foe: 'viejo_colmillo', minion: 'lobo' },
    { engine: 'jabali', foe: 'viejo_jabali', minion: 'jabato' },
  ],
  // La Sierpe Blanca, con lobos grises.
  sierra: [{ engine: 'sierpe', foe: 'sierpe_blanca', minion: 'lobo_gris' }],
  // La Reina del Juncal con sanguijuelas; el Rey Ahogado, siempre con sus dos ahogados.
  marismas: [
    { engine: 'sierpe', foe: 'reina_juncal', minion: 'sanguijuela' },
    { engine: 'ahogado', foe: 'rey_ahogado', minion: 'ahogado', always: 2 },
  ],
  // La Dragona de Ceniza, con esqueletos.
  ruinas: [{ engine: 'dragona', foe: 'dragona_ceniza', minion: 'esqueleto' }],
};

/**
 * La criatura de una pelea de expedición: un enemigo del rumbo (`foe`) o, con `guardian` (0 el
 * primero, 1 el segundo), su guardián.
 */
export function expRival(heading: Heading, foe: number, guardian: number | null = null): Rival {
  if (guardian !== null) return GUARDIANS[heading][guardian] ?? GUARDIANS[heading][0]!;
  return FOES[heading][foe] ?? { engine: 'bestia', foe: 'lobos' };
}

/** Los enemigos de un rumbo (sus índices): los grandes (`big`) o los demás. */
export function expFoes(heading: Heading, big: boolean): number[] {
  return FOES[heading].flatMap((r, i) => (!!r.big === big ? [i] : []));
}

/** Si el rumbo tiene segundo guardián. */
export const hasGuardian2 = (heading: Heading) => GUARDIANS[heading].length > 1;

/** Desde qué lejanía (días) trae uno y dos esbirros (los que no los traen siempre). */
export const MINIONS_FROM = [6, 9] as const;

/** Cuántos esbirros trae a esa lejanía. */
export function minionsAt(r: Rival, dist: number): number {
  if (!r.minion) return 0;
  if (r.always !== undefined) return r.always;
  return MINIONS_FROM.filter((d) => dist >= d).length;
}

/** Todos los enemigos de las expediciones y los guardianes, con su rumbo y su puesto (herramientas). */
export function allRivals(): { heading: Heading; i: number; guardian: boolean; rival: Rival }[] {
  const out: { heading: Heading; i: number; guardian: boolean; rival: Rival }[] = [];
  for (const heading of Object.keys(FOES) as Heading[]) {
    FOES[heading].forEach((rival, i) => out.push({ heading, i, guardian: false, rival }));
    GUARDIANS[heading].forEach((rival, i) => out.push({ heading, i, guardian: true, rival }));
  }
  return out;
}
