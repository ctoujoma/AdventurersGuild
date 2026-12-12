/**
 * Las fichas de los enemigos (T3.1, CB3): cada enemigo es **solo datos**. Sus cifras (frente a lo
 * que pide la pelea), de 1 a 3 movimientos del repertorio (`core/movimientos.ts`: el golpe y hasta
 * dos que avisan), a quién prefiere pegar y su perfil de efectos (los mismos nombres que el equipo
 * de los héroes: Bloqueo, Amparo, Suerte). Los jefes, además, sus fases.
 *
 * Un enemigo nuevo es una ficha más (y su arte), sin código: `npm run combate -- --modo fichas` le
 * saca la dificultad jugando peleas (el punto del 50 % frente al de referencia), así que se
 * calibra solo.
 *
 * Solo en el motor nuevo (v2, con Beta): las peleas de la v1 se montan como siempre.
 */
import { LEADER_SPECIAL } from '../core/balance';
import type { MoveUse } from '../core/movimientos';

/**
 * A quién pega con su golpe: a uno cualquiera, más a los de delante (el de siempre); al más
 * tocado; a los de atrás antes; o a cualquiera.
 */
export type Prefer = 'delante' | 'debil' | 'lejos' | 'azar';

/**
 * De qué es (para lo que mira contra qué se pelea: el supersticioso y los muertos, U3; y para la
 * escena).
 */
export type Kin = 'bestia' | 'muerto' | 'alimana' | 'gente' | 'trasgo' | 'gigante' | 'dragon';

/** Su perfil de efectos (los nombres de U5, como los del equipo; 0–1). */
export interface FoeFx {
  /** Bloqueo: quita esta parte de cada golpe. */
  bloqueo?: number;
  /** Amparo: quita esta parte de los golpes de área, conjuros y veneno. */
  amparo?: number;
  /** Suerte: veces que se libra de caer (le deja con 1 de vida). */
  suerte?: number;
  /** Ganzúa (asalto): lo que multiplica la prisa con que abren la cerradura si está él. */
  cerradura?: number;
}

/** Una fase de un jefe: desde qué parte de su vida (0–1) y lo que hace entonces. */
export interface FoePhase {
  at: number;
  moves: readonly MoveUse[];
  /** Clave de texto del rótulo de la fase (`peleas.fases.<name>`). */
  name: string;
  /**
   * Vuela (la dragona): solo para la escena por ahora (duda para el usuario: que no le alcance el
   * cuerpo a cuerpo).
   */
  vuela?: boolean;
}

export interface FoeDef {
  kin: Kin;
  /**
   * Cifras frente a lo que pide la pelea (1, lo de serie de quien lo monta: `foeUnits`,
   * `packUnits`, el asalto): vida, golpe, defensa (se suma) y ritmo (lo que multiplica los
   * segundos entre golpes: más, más lento).
   */
  vida: number;
  golpe: number;
  defensa?: number;
  ritmo?: number;
  /** De lejos: le pegan menos (no se pone delante). */
  lejos?: boolean;
  /** Lo que sabe hacer además del golpe (hasta dos movimientos que avisan). */
  moves: readonly MoveUse[];
  prefer: Prefer;
  fx?: FoeFx;
  /** Los jefes: sus fases, de más vida a menos (la primera, con `moves`, no va aquí). */
  fases?: readonly FoePhase[];
}

/** El golpe fuerte de siempre (a todos, con aviso): lo que hacían todos los jefes hasta T3.1. */
const BARRIDO: MoveUse = { id: 'barrido' };

const jefe = (kin: Kin, vida = 1): FoeDef => ({
  kin,
  vida,
  golpe: 1,
  moves: [BARRIDO],
  prefer: 'delante',
});
const esbirro = (kin: Kin): FoeDef => ({ kin, vida: 1, golpe: 1, moves: [], prefer: 'delante' });

/** Las fichas, por id (el que lleva cada unidad en `FightUnit.foe`). */
export const FOES = {
  // ---- Jefes de historia (`data/bosses.ts`) ----
  bestia: jefe('bestia'),
  ahogado: jefe('muerto', 0.65),
  sierpe: jefe('alimana'),
  jabali: jefe('bestia'),
  reina: jefe('muerto', 0.65),
  dragona: jefe('dragon'),

  // ---- Esbirros (`MinionKind`) ----
  esbirro_lobo: esbirro('bestia'),
  esbirro_lobo_gris: esbirro('bestia'),
  esbirro_jabato: esbirro('bestia'),
  esbirro_trasgo: esbirro('trasgo'),
  esbirro_sanguijuela: esbirro('alimana'),
  esbirro_ahogado: esbirro('muerto'),
  esbirro_esqueleto: esbirro('muerto'),

  // ---- Expediciones (`data/rivales.ts`), por rumbo y en su orden ----
  lobos: jefe('bestia'),
  jabali_monte: jefe('bestia'),
  oso: jefe('bestia'),
  lobo_enorme: jefe('bestia'),
  trol: jefe('gigante'),
  lobos_grises: jefe('bestia'),
  trasgos: jefe('trasgo'),
  oso_pardo: jefe('bestia'),
  gigante: jefe('gigante'),
  sanguijuelas: jefe('alimana'),
  ahogado_suelto: jefe('muerto'),
  contrabandistas: jefe('gente'),
  culebra: jefe('alimana'),
  ahogado_gigante: jefe('muerto'),
  trol_pantano: jefe('gigante'),
  esqueletos: jefe('muerto'),
  saqueadores: jefe('gente'),
  ratas: jefe('alimana'),
  golem: jefe('gigante'),
  // Los guardianes.
  viejo_colmillo: jefe('bestia'),
  viejo_jabali: jefe('bestia'),
  sierpe_blanca: jefe('alimana'),
  reina_juncal: jefe('alimana'),
  rey_ahogado: jefe('muerto'),
  dragona_ceniza: jefe('dragon'),

  // ---- Bandidos del asalto, por tipos ----
  maton: esbirro('gente'),
  cabecilla: {
    kin: 'gente',
    vida: 1,
    golpe: 1,
    moves: [{ id: 'barrido', first: LEADER_SPECIAL }],
    prefer: 'delante',
  },
} satisfies Record<string, FoeDef>;

export type FoeId = keyof typeof FOES;

/** La ficha de una unidad (o nada: héroes y peleas de la v1). */
export const foeDef = (id: string | undefined): FoeDef | undefined =>
  id ? (FOES as Record<string, FoeDef>)[id] : undefined;

/** La ficha del esbirro de cada criatura. */
export const minionFoe = (kind: string): FoeId => `esbirro_${kind}` as FoeId;
