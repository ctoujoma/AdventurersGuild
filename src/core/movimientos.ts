/**
 * El repertorio de movimientos de los enemigos (T3.1, CB3; `docs/propuesta-combate.md` §3.2 y §6):
 * lo que sabe hacer cualquier enemigo, en código y con parámetros. Cada enemigo es solo datos
 * (`FoeDef`, `data/enemigos.ts`): elige de 1 a 3 movimientos de aquí y les pone sus cifras.
 *
 * Todos menos el golpe **avisan**: el enemigo enseña su intención (qué, a quién y cuánto falta;
 * `Intent`, en `FightUnit.intent`) durante `warn` segundos y luego lo suelta. Eso es lo que pinta la
 * interfaz (T3.3) y lo que paran las respuestas de las clases (T3.2, `core/clases.ts`). Aquí van los
 * ganchos de esas respuestas (`para`, `corta`, `rompe`); lo que hace cada una, en `core/fight.ts`.
 * Desde T3.2 ya no hay «¡Cubríos!»: el golpe a todos (`barrido`) lo para el Escudo arcano.
 *
 * Solo en el motor nuevo (v2, con Beta): las peleas de la v1 no los conocen.
 */
import { t } from '../textos';

/** Los movimientos (ids internos; los nombres, en `peleas.movimientos.<id>`). */
export type MoveId =
  | 'golpe'
  | 'tiro'
  | 'carga'
  | 'barrido'
  | 'conjuro'
  | 'cura'
  | 'invocar'
  | 'barrera'
  | 'veneno'
  | 'agarre'
  | 'huir'
  | 'furia';

/**
 * A quién apunta: su blanco de siempre, el más tocado (menos vida en proporción), el de más atrás
 * (los de lejos primero), a todos los de enfrente, a sí mismo o al suyo más tocado.
 */
export type Aim = 'blanco' | 'debil' | 'lejos' | 'todos' | 'yo' | 'aliado';

/**
 * La familia de la intención: qué la para y, con ello, su color en la interfaz (maquetas de T3.3,
 * aprobadas: el color de la intención es el del botón que la para; la telegrafía del suelo, siempre
 * roja). A uno: carga, agarre y tiro (naranja; Interponerse o Esquivar). Área y barrera: barrido y
 * barrera (azul; Escudo arcano; la Bola de fuego rompe la barrera). Se corta: conjuro,
 * cura e invocar (violeta; Puñalada o Tiro certero). Veneno (verde; Purificar). Huir con botín
 * (amarillo; Marcar o tumbarlo antes). Furia (rojo: no se para, se aguanta). El golpe de siempre
 * (gris, sin aviso).
 */
export type MoveFamily = 'golpe' | 'uno' | 'area' | 'corte' | 'veneno' | 'botin' | 'furia';

/** El color de cada familia (el del botón que la para; `FAMILY_COLOR`, para la interfaz). */
export const FAMILY_COLOR: Readonly<Record<MoveFamily, string>> = {
  golpe: 'gris',
  uno: 'naranja',
  area: 'azul',
  corte: 'violeta',
  veneno: 'verde',
  botin: 'amarillo',
  furia: 'rojo',
};

/** La telegrafía en el suelo: ninguna, línea de carga, zona de área, círculo de runas o tiro. */
export type Telegraph = 'nada' | 'linea' | 'zona' | 'circulo' | 'arco';

/**
 * Las respuestas y ataques de los héroes que paran algo (ids; las respuestas son de T3.2, con los
 * nombres de U5: `interponerse` es la del guerrero). El Tiro certero del explorador vale por
 * `tiro_certero` (corta) y por `marcar` (para al que huye).
 */
export type Counter =
  | 'interponerse'
  | 'esquivar'
  | 'escudo_arcano'
  | 'purificar'
  | 'marcar'
  | 'punalada'
  | 'tiro_certero'
  | 'bola';

/** Un movimiento del repertorio, con sus parámetros de serie (cada ficha puede cambiarlos). */
export interface MoveDef {
  family: MoveFamily;
  aim: Aim;
  shape: Telegraph;
  /** Fuerza: lo que pega (veces su golpe), cura (parte de la vida) o aguanta (la barrera). */
  power: number;
  /** Recarga (s): de soltarlo a soltarlo otra vez (el golpe: su ritmo, de la ficha). */
  every: number;
  /** Aviso (s): cuánto enseña la intención antes de soltarlo. */
  warn: number;
  /** Cuándo lo suelta la primera vez (s desde que pelea; sin él, `every`). */
  first?: number;
  /** Cuánto dura lo que deja (veneno, agarre, barrera; s). */
  lasts?: number;
  /** Lo para (lo deja en poco o se lo queda otro): interponerse, escudo arcano… */
  para: readonly Counter[];
  /** Lo corta (no llega a soltarlo) si le pegan con esto mientras avisa. */
  corta: readonly Counter[];
  /** Rompe lo que deja (la barrera). */
  rompe: readonly Counter[];
  /** Invocar: cuántos nuevos trae como mucho en toda la pelea (sin él, `SUMMON_TOPE`). */
  tope?: number;
}

/** El repertorio (12). Las cifras de serie están medidas con `npm run combate -- --modo fichas`. */
export const MOVES: Readonly<Record<MoveId, MoveDef>> = {
  // El de siempre: a su ritmo y sin aviso. Su ritmo y fuerza salen de la ficha.
  golpe: {
    family: 'golpe',
    aim: 'blanco',
    shape: 'nada',
    power: 1,
    every: 1.8,
    warn: 0,
    para: [],
    corta: [],
    rompe: [],
  },
  // Un tiro al más tocado (el arquero).
  tiro: {
    family: 'uno',
    aim: 'debil',
    shape: 'arco',
    power: 1.6,
    every: 8,
    warn: 1.6,
    para: ['interponerse', 'esquivar'],
    corta: [],
    rompe: [],
  },
  // Se lanza contra uno (el de más atrás) y le pega fuerte.
  carga: {
    family: 'uno',
    aim: 'lejos',
    shape: 'linea',
    power: 2.2,
    every: 10,
    warn: 2.5,
    para: ['interponerse', 'esquivar'],
    corta: [],
    rompe: [],
  },
  // El golpe fuerte de siempre: a todos (barrido, aliento, Lamento). El Escudo arcano lo deja en poco.
  barrido: {
    family: 'area',
    aim: 'todos',
    shape: 'zona',
    power: 1.1,
    every: 9,
    warn: 2.2,
    first: 8,
    para: ['escudo_arcano'],
    corta: [],
    rompe: [],
  },
  // Un conjuro a uno, que se puede cortar.
  conjuro: {
    family: 'corte',
    aim: 'debil',
    shape: 'circulo',
    power: 2,
    every: 11,
    warn: 3,
    para: ['escudo_arcano'],
    corta: ['punalada', 'tiro_certero'],
    rompe: [],
  },
  // Cura al suyo más tocado (parte de su vida entera), si alguno baja de la mitad.
  cura: {
    family: 'corte',
    aim: 'aliado',
    shape: 'circulo',
    power: 0.25,
    every: 14,
    warn: 3,
    para: [],
    corta: ['punalada', 'tiro_certero'],
    rompe: [],
  },
  // Levanta a uno de los suyos que haya caído (el mismo) o, si no hay, trae uno nuevo (con tope).
  invocar: {
    family: 'corte',
    aim: 'yo',
    shape: 'circulo',
    power: 1,
    every: 16,
    warn: 3,
    para: [],
    corta: ['punalada', 'tiro_certero'],
    rompe: [],
  },
  // Se cubre con una barrera que se come el daño (parte de su vida entera) un rato.
  barrera: {
    family: 'area',
    aim: 'yo',
    shape: 'nada',
    power: 0.2,
    every: 15,
    warn: 1.5,
    lasts: 6,
    para: [],
    corta: [],
    rompe: ['bola'],
  },
  // Envenena a uno: le quita su fuerza (veces su golpe) poco a poco, en `lasts` segundos.
  veneno: {
    family: 'veneno',
    aim: 'blanco',
    shape: 'nada',
    power: 2,
    every: 10,
    warn: 2,
    lasts: 6,
    para: ['purificar'],
    corta: [],
    rompe: [],
  },
  // Agarra a uno: le pega y no le deja pegar ni lanzar nada un rato. Como la carga (usuario, maquetas
  // de T3.3): «a uno», lo para Interponerse (o Esquivar).
  agarre: {
    family: 'uno',
    aim: 'blanco',
    shape: 'linea',
    power: 1.2,
    every: 12,
    warn: 2.5,
    lasts: 3,
    para: ['interponerse', 'esquivar'],
    corta: [],
    rompe: [],
  },
  // Se escabulle con lo que lleva (solo si lleva botín).
  huir: {
    family: 'botin',
    aim: 'yo',
    shape: 'nada',
    power: 0,
    every: 30,
    warn: 4,
    para: ['marcar'],
    corta: [],
    rompe: [],
  },
  // Por debajo de `power` de su vida, se enfurece: pega más fuerte y más deprisa. Una vez.
  furia: {
    family: 'furia',
    aim: 'yo',
    shape: 'nada',
    power: 0.3,
    every: 0,
    warn: 1,
    para: [],
    corta: [],
    rompe: [],
  },
};

/** La furia: cuánto más pega y cuánto más deprisa (lo que multiplica su ritmo). */
export const FURY_ATK = 1.3;
export const FURY_EVERY = 0.8;
/** La cura solo si alguno de los suyos baja de esto. */
export const HEAL_BELOW = 0.5;
/**
 * Invocar sin caídos: cuántos nuevos trae como mucho (en toda la pelea) y, si no hay ningún esbirro
 * en la pelea del que copiar, su vida y su golpe (partes de los de quien invoca).
 */
export const SUMMON_TOPE = 2;
export const SUMMON_HP = 0.2;
export const SUMMON_ATK = 0.25;

/**
 * Un movimiento en la ficha de un enemigo: cuál y lo que cambia de los de serie. `name`: su nombre
 * propio en esa ficha (clave de `peleas.movimientos_propios`: el aliento de la dragona es un
 * barrido), para la interfaz; no cambia la regla.
 */
export interface MoveUse {
  id: MoveId;
  power?: number;
  every?: number;
  warn?: number;
  first?: number;
  lasts?: number;
  aim?: Aim;
  name?: string;
  /**
   * `invocar`: a quién llama (id de ficha; sin él, uno como sus esbirros), cuántas veces como
   * mucho en toda la pelea y cuántos nuevos como mucho (`tope`).
   */
  calls?: string;
  max?: number;
  tope?: number;
}

/** Las cifras de un movimiento en una ficha: las de serie con lo que cambia la ficha. */
export const moveOf = (m: MoveUse): MoveDef & MoveUse => ({ ...MOVES[m.id], ...m });

/**
 * Lo que un enemigo va a hacer, mientras avisa: lo que lee la interfaz (T3.3: icono, cuenta atrás,
 * telegrafía y diana) y lo que paran las respuestas (T3.2). Está en la unidad (`intent`) desde que
 * empieza a avisar hasta que lo suelta; el registro lo apunta (`intent` y `unleash`).
 */
export interface Intent {
  move: MoveId;
  /** Su nombre propio (`MoveUse.name`), si lo tiene. */
  name?: string;
  /** A quién va (ids); vacío, a todos los de enfrente (área) o a sí mismo. */
  to: string[];
  /** Segundos que le quedan y los que avisó en total. */
  left: number;
  warn: number;
  /** Cuál de sus movimientos es (el índice en los de su fase; por dentro). */
  slot?: number;
}

/** Las cifras de la intención para la interfaz: familia (color), telegrafía y ganchos. */
export const intentLook = (i: Pick<Intent, 'move'>): MoveDef => MOVES[i.move];

/** El nombre de una intención: el propio de la ficha (el aliento) o el del movimiento (barrido). */
export const intentName = (i: Pick<Intent, 'move' | 'name'>): string =>
  i.name ? t(`peleas.movimientos_propios.${i.name}`) : t(`peleas.movimientos.${i.move}.nombre`);
