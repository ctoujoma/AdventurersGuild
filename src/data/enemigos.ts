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
import type { TipoArma } from '../core/armas';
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
  /**
   * Una banda (las de las expediciones): cada uno de los que se ven lleva, por turno, la ficha de
   * uno de estos tipos (sus cifras, por las de la banda; sus movimientos, los suyos).
   */
  banda?: readonly string[];
  /** Los jefes: sus fases, de más vida a menos (la primera, con `moves`, no va aquí). */
  fases?: readonly FoePhase[];
  /**
   * Solo para la escena (CB8, T3.4): va en la segunda línea aunque no pegue de lejos (la Reina, que
   * lanza conjuros). No cambia la pelea.
   */
  detras?: boolean;
  /** Acechador: espera detrás y salta sobre uno de la segunda línea (`core/combat.ts`). */
  acecha?: boolean;
}

/** El golpe fuerte de siempre (a todos, con aviso): lo que hacían todos los jefes hasta T3.1. */
const BARRIDO: MoveUse = { id: 'barrido' };
/** Movimientos con su nombre propio (el de la ficha; la regla es la del repertorio). */
// Los ataques de área, cada uno con lo suyo (usuario, 25 de diciembre; `tools/areas.html`).
/** Fuerte, a los de delante; deja brasas bajo uno. */
const ALIENTO: MoveUse = {
  id: 'barrido',
  name: 'aliento',
  aim: 'delante',
  power: 1.6,
  brasas: true,
};
/** El barrido de los de fuego (el jabalí de ceniza y la sierpe que quema pastos): deja brasas. */
const BARRIDO_FUEGO: MoveUse = { id: 'barrido', brasas: true };
/** A todos, y los deja pegando más lento. */
const ALIENTO_HELADO: MoveUse = {
  id: 'barrido',
  name: 'aliento_helado',
  power: 0.9,
  deja: 'aterido',
};
/** Quita poco, y los deja pegando más flojo. */
const LAMENTO: MoveUse = { id: 'barrido', name: 'lamento', power: 0.6, deja: 'flojo' };
/** A todos; a los de delante los arrastra, y tardan en volver. */
const OLA: MoveUse = { id: 'barrido', name: 'ola', power: 0.9, deja: 'arrastre' };
/** Muy fuerte, solo a los de delante. */
const ZARPAZO: MoveUse = { id: 'barrido', name: 'zarpazo', aim: 'delante', power: 1.7 };
/** Piedras sueltas, cada una a quien toque. */
const GRANIZO: MoveUse = { id: 'barrido', name: 'granizo', every: 7, power: 0.7, piedras: 6 };
/** Quema a los de atrás mientras cae. */
const LLUVIA: MoveUse = {
  id: 'barrido',
  name: 'lluvia_ceniza',
  every: 7,
  aim: 'detras',
  power: 1.8,
  llueve: true,
};
const EMBESTIDA: MoveUse = { id: 'carga', name: 'embestida' };
/** La de los jabalíes grandes: cruza la primera línea y va a por uno de detrás. */
const EMBESTIDA_LARGA: MoveUse = {
  id: 'carga',
  name: 'embestida_larga',
  atraviesa: true,
};
/** El muñeco del entrenamiento: gira y pega con el palo. */
const PALO: MoveUse = { id: 'carga', name: 'palo' };
const DENTELLADA: MoveUse = { id: 'carga', name: 'dentellada' };
const ABRAZO: MoveUse = { id: 'agarre', name: 'abrazo' };
const MORDISCO: MoveUse = { id: 'veneno', name: 'mordisco' };
const AGUIJON: MoveUse = { id: 'veneno', name: 'aguijon' };
const REGENERA: MoveUse = { id: 'cura', name: 'regenera' };
const LEVANTA = (max: number): MoveUse => ({ id: 'invocar', name: 'levanta', max });
const PISOTON: MoveUse = { id: 'pisoton' };
const DESGARRO: MoveUse = { id: 'desgarro' };
const SALTO: MoveUse = { id: 'salto' };
const TUNEL: MoveUse = { id: 'tunel' };
const FURIA: MoveUse = { id: 'furia' };

/** Uno con sus cifras de serie (1) y lo que se le cambia. */
const def = (kin: Kin, moves: readonly MoveUse[], more: Partial<FoeDef> = {}): FoeDef => ({
  kin,
  vida: 1,
  golpe: 1,
  moves,
  prefer: 'delante',
  ...more,
});

/** Las fichas, por id (el que lleva cada unidad en `FightUnit.foe`). */
export const FOES = {
  // ---- Jefes de historia (`data/bosses.ts`; propuesta §3.2): cada uno con lo suyo y una fase a
  // media vida. Los que traen esbirros, con menos vida (como antes de T3.1).
  bestia: def('bestia', [ZARPAZO, DENTELLADA], {
    vida: 0.95,
    golpe: 0.95,
    fases: [{ at: 0.5, name: 'enfurecida', moves: [ZARPAZO, FURIA] }],
  }),
  ahogado: def('muerto', [OLA, { id: 'agarre' }], {
    vida: 0.62,
    golpe: 0.955,
    fases: [{ at: 0.5, name: 'al_fondo', moves: [{ id: 'agarre' }, LEVANTA(2)] }],
  }),
  sierpe: def('alimana', [BARRIDO_FUEGO, { id: 'veneno' }], {
    fases: [{ at: 0.5, name: 'muda', moves: [{ id: 'veneno' }, { id: 'barrera', name: 'muda' }] }],
  }),
  jabali: def('bestia', [EMBESTIDA_LARGA, BARRIDO_FUEGO], {
    vida: 0.96,
    golpe: 0.96,
    fases: [{ at: 0.5, name: 'ceniza', moves: [EMBESTIDA_LARGA, LLUVIA, FURIA] }],
  }),
  reina: def('muerto', [LAMENTO, LEVANTA(3)], {
    vida: 0.61,
    golpe: 0.94,
    detras: true,
    fases: [{ at: 0.5, name: 'cripta', moves: [{ id: 'maldicion' }, { id: 'conjuro' }] }],
  }),
  dragona: def('dragon', [ALIENTO_HELADO, { id: 'carga' }], {
    vida: 0.96,
    golpe: 0.96,
    // (Sin vuelo: el usuario lo quitó, no hay arte. Es de hielo: sus nombres, provisionales, del
    // usuario (12 de diciembre); el arte, `vfx-jefes.ts`: aliento de hielo con escarcha, la
    // ventisca al entrar en la fase y el granizo.)
    fases: [{ at: 0.5, name: 'ventisca', moves: [GRANIZO] }],
  }),
  // El bibliotecario de piedra: como el gólem de las ruinas (su mismo cuerpo), con su fase.
  archivero: def('gigante', [BARRIDO, { id: 'barrera', name: 'piel_piedra' }], {
    vida: 0.85,
    golpe: 0.85,
    fx: { bloqueo: 0.15 },
    fases: [{ at: 0.5, name: 'silencio', moves: [BARRIDO, FURIA] }],
  }),

  // ---- Esbirros (`MinionKind`): el golpe y nada más.
  esbirro_lobo: def('bestia', []),
  esbirro_lobo_gris: def('bestia', []),
  esbirro_jabato: def('bestia', []),
  esbirro_trasgo: def('trasgo', []),
  esbirro_sanguijuela: def('alimana', []),
  esbirro_ahogado: def('muerto', []),
  esbirro_esqueleto: def('muerto', []),

  // ---- Expediciones (`data/rivales.ts`), por rumbo y en su orden.
  lobos: def('bestia', [DENTELLADA], { vida: 0.93, golpe: 0.93, prefer: 'debil' }),
  jabali_monte: def('bestia', [EMBESTIDA]),
  oso: def('bestia', [ABRAZO, ZARPAZO], { vida: 0.95, golpe: 0.95 }),
  lobo_enorme: def('bestia', [DENTELLADA, DESGARRO, FURIA], { vida: 0.92, golpe: 0.92 }),
  trol: def('gigante', [BARRIDO, REGENERA], { vida: 0.91, golpe: 0.91 }),
  lobos_grises: def('bestia', [DENTELLADA], { vida: 0.93, golpe: 0.93, prefer: 'debil' }),
  trasgos: def('trasgo', [{ id: 'tiro', name: 'pedrada' }], { prefer: 'azar' }),
  oso_pardo: def('bestia', [ABRAZO, DESGARRO], { vida: 0.95, golpe: 0.95 }),
  gigante: def('gigante', [BARRIDO, PISOTON, FURIA], { vida: 0.92, golpe: 0.92 }),
  sanguijuelas: def('alimana', [MORDISCO, TUNEL], { vida: 1.03, golpe: 1.03 }),
  ahogado_suelto: def('muerto', [{ id: 'agarre' }], { vida: 1.03, golpe: 1.03 }),
  contrabandistas: def('gente', [], {
    vida: 0.98,
    golpe: 0.98,
    banda: ['cabecilla', 'arquero', 'maton'],
  }),
  culebra: def('alimana', [{ id: 'veneno' }], { vida: 1.03, golpe: 1.03 }),
  ahogado_gigante: def('muerto', [OLA, { id: 'agarre' }], { vida: 0.96, golpe: 0.96 }),
  trol_pantano: def('gigante', [BARRIDO, REGENERA], { vida: 0.91, golpe: 0.91 }),
  esqueletos: def('muerto', [], { vida: 1.02, golpe: 1.02, fx: { bloqueo: 0.15 } }),
  saqueadores: def('gente', [], { vida: 0.96, golpe: 0.96, banda: ['maton', 'arquero', 'maton'] }),
  ratas: def('alimana', [MORDISCO], { vida: 0.97, golpe: 0.97, prefer: 'debil' }),
  // Los que vuelan (usuario, 31 de diciembre): el murciélago muerde a quien pilla; la avispa clava
  // el aguijón (envenena) a los más débiles.
  murcielagos: def('alimana', [MORDISCO], { vida: 0.97, golpe: 0.97, prefer: 'azar' }),
  avispas: def('alimana', [AGUIJON], { vida: 1, golpe: 1, prefer: 'debil' }),
  // El espectro (usuario, 31 de diciembre): uno solo; su lamento quita poco a todos y los deja flojos.
  espectro: def('muerto', [LAMENTO], { vida: 1.25, golpe: 1.2, prefer: 'azar' }),
  golem: def('gigante', [PISOTON, { id: 'barrera', name: 'piel_piedra' }], {
    vida: 0.88,
    golpe: 0.88,
    fx: { bloqueo: 0.15 },
  }),
  // Los acechadores (usuario, 25 de diciembre): uno por manada o banda, dos lejos (`acechanAt`).
  // Mientras esperan a saltar no pegan: lo hacen más fuerte cuando llegan (medido).
  lobo_acechador: def('bestia', [SALTO], { vida: 0.85, golpe: 1.35, acecha: true }),
  lobo_gris_acechador: def('bestia', [SALTO], { vida: 0.85, golpe: 1.35, acecha: true }),
  trasgo_cuchillero: def('trasgo', [SALTO], { vida: 0.85, golpe: 1.4, acecha: true }),
  degollador: def('gente', [SALTO], { vida: 0.85, golpe: 1.4, acecha: true }),
  // Los que vuelan, también (usuario, 31 de diciembre): el rojizo y la naranja.
  murcielago_acechador: def('alimana', [SALTO], { vida: 0.85, golpe: 1.35, acecha: true }),
  avispa_acechadora: def('alimana', [SALTO], { vida: 0.85, golpe: 1.35, acecha: true }),
  // El espectro violeta (usuario, 31 de diciembre: otro tipo): tirador, con su rayo, desde detrás.
  espectro_violeta: def('muerto', [{ id: 'conjuro' }], { vida: 0.5, golpe: 0.45, lejos: true }),
  // Los guardianes: los de su jefe, con una fase.
  viejo_colmillo: def('bestia', [ZARPAZO, DENTELLADA], {
    vida: 0.91,
    golpe: 0.91,
    fases: [{ at: 0.5, name: 'enfurecida', moves: [DENTELLADA, FURIA] }],
  }),
  viejo_jabali: def('bestia', [EMBESTIDA_LARGA, BARRIDO], {
    vida: 0.95,
    golpe: 0.95,
    fases: [{ at: 0.5, name: 'enfurecida', moves: [EMBESTIDA_LARGA, FURIA] }],
  }),
  sierpe_blanca: def('alimana', [BARRIDO, { id: 'veneno' }], {
    fases: [{ at: 0.5, name: 'muda', moves: [{ id: 'veneno' }, { id: 'barrera', name: 'muda' }] }],
  }),
  reina_juncal: def('alimana', [BARRIDO, MORDISCO], {
    vida: 1.02,
    golpe: 1.02,
    fases: [{ at: 0.5, name: 'al_fondo', moves: [MORDISCO, LEVANTA(2)] }],
  }),
  rey_ahogado: def('muerto', [OLA, { id: 'agarre' }], {
    vida: 1.02,
    golpe: 1.02,
    fases: [{ at: 0.5, name: 'al_fondo', moves: [{ id: 'agarre' }, LEVANTA(2)] }],
  }),
  // El Guardián de las Nieves: el gigante, con granizo a media vida (usuario, 25 de diciembre).
  guardian_nieves: def('gigante', [BARRIDO, FURIA], {
    vida: 0.91,
    golpe: 0.91,
    fases: [{ at: 0.5, name: 'ventisca', moves: [GRANIZO, FURIA] }],
  }),
  dragona_ceniza: def('dragon', [ALIENTO, { id: 'carga' }], {
    vida: 0.98,
    golpe: 0.98,
    // (Sin vuelo: el usuario lo quitó, no hay arte. En la fase 2 cambia de ataques.)
    fases: [{ at: 0.5, name: 'lluvia', moves: [LLUVIA] }],
  }),

  // ---- Bandidos (asalto y las bandas de las expediciones), por tipos (propuesta §3.2).
  // El matón aguanta más; el arquero tira de lejos al más tocado; la ganzúa abre antes la
  // cerradura y se escabulle con lo que lleva; el cabecilla, su golpe fuerte y se venda.
  maton: def('gente', [], { vida: 1.25 }),
  // (En el asalto solo corre el reloj de sus movimientos mientras pelean, y las peleas de cada sala
  // son cortas: los suyos empiezan antes.)
  // (De cada cinco flechas, una va encendida: `flecha_encendida`.)
  arquero: def(
    'gente',
    [{ id: 'tiro', name: 'flecha', first: 3, every: 6, power: 1.3, quema: 0.2 }],
    {
      vida: 0.9,
      lejos: true,
    },
  ),
  ganzua: def('gente', [{ id: 'huir', first: 4.5 }], {
    vida: 0.9,
    fx: { cerradura: 1.5 },
  }),
  cabecilla: def('gente', [
    { id: 'barrido', first: LEADER_SPECIAL },
    { id: 'cura', name: 'venda', first: 6 },
  ]),
  // El muñeco de paja del entrenamiento (`core/entreno.ts`): no sale en ningún otro sitio.
  muneco_paja: def('gente', [PALO]),
} satisfies Record<string, FoeDef>;

export type FoeId = keyof typeof FOES;

/** El tipo de arma de cada enemigo, para el triángulo (aprobado): por lo que es… */
const TIPO_KIN: Readonly<Record<Kin, TipoArma>> = {
  bestia: 'pesada',
  muerto: 'pesada',
  alimana: 'ligera',
  gente: 'pesada',
  trasgo: 'ligera',
  gigante: 'pesada',
  dragon: 'magica',
};
/** … y los que no son como los suyos. */
const TIPO_FOE: Readonly<Partial<Record<FoeId, TipoArma>>> = {
  bestia: 'ligera',
  esbirro_lobo: 'ligera',
  esbirro_lobo_gris: 'ligera',
  lobos: 'ligera',
  lobos_grises: 'ligera',
  lobo_enorme: 'ligera',
  viejo_colmillo: 'ligera',
  reina: 'magica',
  reina_juncal: 'magica',
  esqueletos: 'magica',
  espectro: 'magica',
  espectro_violeta: 'magica',
  esbirro_esqueleto: 'magica',
  archivero: 'magica',
  lobo_acechador: 'ligera',
  lobo_gris_acechador: 'ligera',
  degollador: 'ligera',
  arquero: 'ligera',
  ganzua: 'ligera',
};
/** El tipo de una unidad con ficha (nada: héroes y peleas de la v1). */
export function tipoDe(id: string | undefined): TipoArma | undefined {
  const d = foeDef(id);
  return d && (TIPO_FOE[id as FoeId] ?? TIPO_KIN[d.kin]);
}

/** La ficha de una unidad (o nada: héroes y peleas de la v1). */
export const foeDef = (id: string | undefined): FoeDef | undefined =>
  id ? (FOES as Record<string, FoeDef>)[id] : undefined;

/** La ficha del esbirro de cada criatura. */
export const minionFoe = (kind: string): FoeId => `esbirro_${kind}` as FoeId;

/**
 * Las marcas de las fases de un enemigo en su barra de vida (partes de la vida, de más a menos) y
 * sus rótulos: lo que pinta la interfaz desde el principio de la pelea (maquetas de T3.3, «e»).
 */
export const phaseMarks = (id: string | undefined): { at: number; name: string }[] =>
  (foeDef(id)?.fases ?? []).map((f) => ({ at: f.at, name: f.name }));

/** Lo que sabe hacer en cada fase (la leyenda al tocar al enemigo): sin fases, solo una. */
export const movesByPhase = (id: string | undefined): readonly (readonly MoveUse[])[] => {
  const d = foeDef(id);
  return d ? [d.moves, ...(d.fases ?? []).map((f) => f.moves)] : [];
};
