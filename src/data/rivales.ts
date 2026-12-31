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
  /** Con Beta, el acechador (o, con el espectro, el tirador) que va con ellos (uno; dos, lejos: `acechanAt`). */
  acecha?: FoeId;
  /** Si siempre trae estos (el Rey Ahogado, sus dos ahogados), lejos o no. */
  always?: number;
  /** Uno de los grandes del rumbo (se ve de lejos y espera; trae esbirros). Puede haber varios. */
  big?: true;
  /**
   * Con Beta (T4.3): cuántos salen en una emboscada grande (una pelea importante, que avisa). Solo
   * los que van en grupo; el visor dibuja tantos como unidades.
   */
  emboscada?: number;
  /** Va solo hasta esta lejanía (días); desde ella, uno más: el de `acecha`. */
  compaDesde?: number;
  /** Cuántos vienen crece con la lejanía (`ENJAMBRE`): los que vuelan. */
  enjambre?: true;
  /** Solo sale con poca luz (usuario): al alba, al caer la tarde, de noche o en una cueva. */
  oscuro?: true;
  /** Solo dentro de las cuevas de ese rumbo (`expCueva`). */
  cueva?: true;
}

/** Los enemigos de cada rumbo, en el orden de `expediciones.enemigos.<rumbo>`. */
const FOES: Record<Heading, readonly Rival[]> = {
  bosque: [
    { engine: 'bestia', foe: 'lobos', emboscada: 6, acecha: 'lobo_acechador' },
    { engine: 'jabali', foe: 'jabali_monte' },
    { engine: 'bestia', foe: 'oso' },
    { engine: 'bestia', foe: 'lobo_enorme', minion: 'lobo', big: true },
    // El trol verde (usuario, 29 de noviembre: otro grande del bosque), con trasgos.
    { engine: 'jabali', foe: 'trol', minion: 'trasgo', big: true },
    { engine: 'sierpe', foe: 'avispas', acecha: 'avispa_acechadora', enjambre: true },
    {
      engine: 'bestia',
      foe: 'murcielagos',
      acecha: 'murcielago_acechador',
      enjambre: true,
      oscuro: true,
    },
  ],
  sierra: [
    { engine: 'bestia', foe: 'lobos_grises', emboscada: 6, acecha: 'lobo_gris_acechador' },
    { engine: 'bestia', foe: 'trasgos', emboscada: 6, acecha: 'trasgo_cuchillero' },
    { engine: 'bestia', foe: 'oso_pardo' },
    { engine: 'jabali', foe: 'gigante', minion: 'trasgo', big: true },
    { engine: 'sierpe', foe: 'avispas', acecha: 'avispa_acechadora', enjambre: true },
    {
      engine: 'bestia',
      foe: 'murcielagos',
      acecha: 'murcielago_acechador',
      enjambre: true,
      oscuro: true,
      cueva: true,
    },
    { engine: 'ahogado', foe: 'espectro', acecha: 'espectro_violeta', compaDesde: 6 },
  ],
  marismas: [
    { engine: 'sierpe', foe: 'sanguijuelas', emboscada: 5 },
    { engine: 'ahogado', foe: 'ahogado_suelto' },
    { engine: 'bestia', foe: 'contrabandistas', emboscada: 5, acecha: 'degollador' },
    { engine: 'sierpe', foe: 'culebra' },
    // El ahogado gigante (el grande de las marismas), con ahogados.
    { engine: 'ahogado', foe: 'ahogado_gigante', minion: 'ahogado', big: true },
    // El trol verde, también en las marismas, con trasgos.
    { engine: 'jabali', foe: 'trol_pantano', minion: 'trasgo', big: true },
    { engine: 'sierpe', foe: 'avispas', acecha: 'avispa_acechadora', enjambre: true },
    {
      engine: 'bestia',
      foe: 'murcielagos',
      acecha: 'murcielago_acechador',
      enjambre: true,
      oscuro: true,
      cueva: true,
    },
    { engine: 'ahogado', foe: 'espectro', acecha: 'espectro_violeta', compaDesde: 6 },
  ],
  ruinas: [
    { engine: 'ahogado', foe: 'esqueletos', emboscada: 5 },
    { engine: 'bestia', foe: 'saqueadores', emboscada: 5, acecha: 'degollador' },
    { engine: 'bestia', foe: 'ratas' },
    { engine: 'jabali', foe: 'golem', minion: 'esqueleto', big: true },
    {
      engine: 'bestia',
      foe: 'murcielagos',
      acecha: 'murcielago_acechador',
      enjambre: true,
      oscuro: true,
    },
    { engine: 'ahogado', foe: 'espectro', acecha: 'espectro_violeta', compaDesde: 6 },
  ],
};

/**
 * Un guardián: un rival con su clave (`expediciones.guardianes.<clave>` y `guardian:<clave>` en el
 * bestiario; va por criatura, no por puesto, para no romper partidas guardadas) y, si es un
 * «crecido», cuánto más grande se dibuja.
 */
export interface Guardian extends Rival {
  key: string;
  /** El mismo enemigo, más grande (`art/crecido.ts`). */
  crece?: number;
}

/**
 * Los tres guardianes de cada rumbo, en el orden en que salen (usuario, 24 de diciembre): el 1.º
 * los días 4–6, el 2.º los 9–10 y el 3.º los 15–17 (`EXP_GUARDIANS`). Las jefas de las historias
 * salen tal cual; los crecidos son el enemigo del camino, en grande.
 */
const GUARDIANS: Record<Heading, readonly Guardian[]> = {
  bosque: [
    { key: 'bosque_2', engine: 'jabali', foe: 'viejo_jabali', minion: 'jabato' },
    // El Viejo Colmillo (el huargo), un poco más grande que el lobo enorme.
    { key: 'bosque', engine: 'bestia', foe: 'viejo_colmillo', minion: 'lobo', crece: 1.25 },
    { key: 'jabali_ceniza', engine: 'jabali', foe: 'jabali', minion: 'jabato' },
  ],
  sierra: [
    { key: 'sierra', engine: 'sierpe', foe: 'sierpe_blanca', minion: 'lobo_gris' },
    // El gigante de las nieves, crecido, con sus trasgos.
    {
      key: 'guardian_nieves',
      engine: 'jabali',
      foe: 'guardian_nieves',
      minion: 'trasgo',
      crece: 1.4,
    },
    { key: 'corona_blanca', engine: 'dragona', foe: 'dragona', minion: 'lobo_gris' },
  ],
  marismas: [
    // El ahogado gigante, crecido, con sanguijuelas (los ahogados son del Rey).
    {
      key: 'ahogado_colosal',
      engine: 'ahogado',
      foe: 'ahogado_gigante',
      minion: 'sanguijuela',
      crece: 1.2,
    },
    { key: 'marismas_2', engine: 'ahogado', foe: 'rey_ahogado', minion: 'ahogado', always: 2 },
    { key: 'marismas', engine: 'sierpe', foe: 'reina_juncal', minion: 'sanguijuela' },
  ],
  ruinas: [
    { key: 'ruinas', engine: 'dragona', foe: 'dragona_ceniza', minion: 'esqueleto' },
    { key: 'reina_cripta', engine: 'reina', foe: 'reina', minion: 'esqueleto' },
    // El gólem de piedra, crecido, con esqueletos.
    { key: 'viejo_golem', engine: 'jabali', foe: 'golem', minion: 'esqueleto', crece: 1.4 },
  ],
};

/** El guardián de un rumbo en ese puesto (0, 1 o 2). */
export const guardianOf = (heading: Heading, n: number): Guardian =>
  GUARDIANS[heading][n] ?? GUARDIANS[heading][0]!;

/** Un guardián por su clave: su rumbo y su puesto. */
export function guardianDe(key: string): { heading: Heading; n: number; rival: Guardian } | null {
  for (const heading of Object.keys(GUARDIANS) as Heading[]) {
    const n = GUARDIANS[heading].findIndex((g) => g.key === key);
    if (n >= 0) return { heading, n, rival: GUARDIANS[heading][n]! };
  }
  return null;
}

/** Los guardianes que no son también el jefe de una historia (los de los grandes encargos). */
export const GUARDIANES_SUELTOS: readonly string[] = [
  'bosque_2',
  'bosque',
  'sierra',
  'guardian_nieves',
  'ahogado_colosal',
  'marismas',
  'ruinas',
  'viejo_golem',
];

/** Los guardianes de un rumbo, en orden. */
export const guardiansOf = (heading: Heading): readonly Guardian[] => GUARDIANS[heading];

/**
 * La criatura de una pelea de expedición: un enemigo del rumbo (`foe`) o, con `guardian` (su
 * puesto: 0, 1 o 2), su guardián.
 */
export function expRival(heading: Heading, foe: number, guardian: number | null = null): Rival {
  if (guardian !== null) return guardianOf(heading, guardian);
  return FOES[heading][foe] ?? { engine: 'bestia', foe: 'lobos' };
}

/** Los enemigos de un rumbo (sus índices): los grandes (`big`) o los demás; `sol`, los de pleno día. */
export function expFoes(heading: Heading, big: boolean, sol = false): number[] {
  return FOES[heading].flatMap((r, i) =>
    !!r.big === big && !r.cueva && !(sol && r.oscuro) ? [i] : [],
  );
}

/** Cuántos enemigos tiene un rumbo, contando los de sus cuevas (el bestiario). */
export const cuantosExp = (heading: Heading): number => FOES[heading].length;

/** Los murciélagos de las cuevas de un rumbo. */
export const expCueva = (heading: Heading): number => FOES[heading].findIndex((r) => r.oscuro);

/** Quién puede haber en una cueva en la que entran mal: murciélagos o, en el bosque y la sierra, lobos. */
export const enCueva = (heading: Heading): number[] => [
  expCueva(heading),
  ...(heading === 'bosque' || heading === 'sierra' ? [0] : []),
];

/** Desde qué lejanía (días) trae uno y dos esbirros (los que no los traen siempre). */
export const MINIONS_FROM = [6, 9] as const;

/** Cuántos esbirros trae a esa lejanía. */
export function minionsAt(r: Rival, dist: number): number {
  if (!r.minion) return 0;
  if (r.always !== undefined) return r.always;
  return MINIONS_FROM.filter((d) => dist >= d).length;
}

/**
 * Cuántos acechadores van con ellos a esa lejanía: uno; dos, en las lejanas (desde donde los grandes
 * traen dos esbirros), y entonces son uno más, para que delante no quede solo uno.
 */
export function acechanAt(r: Rival, dist: number): number {
  if (!r.acecha) return 0;
  if (r.compaDesde) return dist >= r.compaDesde ? 1 : 0;
  if (r.enjambre && dist < ENJAMBRE[0]) return 0;
  return dist >= MINIONS_FROM[1] ? 2 : 1;
}

/**
 * Los que vuelan (usuario, 31 de diciembre): dos cerca (sin acechador) y uno más desde cada una de
 * estas lejanías (días): tres, cuatro y cinco.
 */
export const ENJAMBRE = [3, 6, 9] as const;

/** Cuántos vienen a esa lejanía: `base`, los de siempre de su grupo. */
export function vienenAt(r: Rival, base: number, dist: number, acechan: number): number {
  if (r.enjambre) return 2 + ENJAMBRE.filter((d) => dist >= d).length;
  return base + (acechan > (r.compaDesde ? 0 : 1) ? 1 : 0);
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
