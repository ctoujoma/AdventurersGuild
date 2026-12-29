/**
 * El repertorio de movimientos de los enemigos (T3.1, CB3; `docs/propuesta-combate.md` §3.2 y §6):
 * lo que sabe hacer cualquier enemigo, en código y con parámetros. Cada enemigo es solo datos
 * (`FoeDef`, `data/enemigos.ts`): elige de 1 a 3 movimientos de aquí y les pone sus cifras.
 *
 * Todos menos el golpe **avisan**: el enemigo enseña su intención (qué, a quién y cuánto falta;
 * `Intent`, en `FightUnit.intent`) durante `warn` segundos y luego lo suelta. Eso es lo que pinta la
 * interfaz (T3.3) y lo que paran las reacciones de los héroes (`core/clases.ts`): desde 4c, por su
 * color (`family`); lo que hace cada una, en `core/fight.ts`.
 *
 * Solo en el motor nuevo (v2, con Beta): las peleas de la v1 no los conocen.
 */
import { t } from '../textos';

/** Los movimientos (ids internos; los nombres, en `peleas.movimientos.<id>`). */
export type MoveId =
  | 'golpe'
  | 'tiro'
  | 'carga'
  | 'salto'
  | 'barrido'
  | 'conjuro'
  | 'cura'
  | 'invocar'
  | 'barrera'
  | 'veneno'
  | 'agarre'
  | 'huir'
  | 'furia'
  | 'pisoton'
  | 'maldicion'
  | 'desgarro'
  // Los de las revanchas de los jefes (`core/revanchas.ts`).
  | 'tunel'
  | 'espalda'
  | 'calla'
  | 'remolino'
  | 'engulle'
  | 'piara'
  | 'hilos'
  | 'hielo';

/**
 * A quién apunta: su blanco de siempre, el más tocado (menos vida en proporción), el de más atrás
 * (los de lejos primero), uno de la segunda línea, a todos los de enfrente, a los de una línea (delante
 * o detrás), a sí mismo o al suyo más tocado.
 */
export type Aim =
  'blanco' | 'debil' | 'lejos' | 'atras' | 'todos' | 'delante' | 'detras' | 'yo' | 'aliado';

/**
 * Los siete colores de R3 (`docs/combate-rumbo.md`, regla 2): lo que hace un especial, de héroe o
 * de enemigo. Una reacción del mismo color lo para. Rojo, a uno cuerpo a cuerpo; naranja, a uno a
 * distancia; azul, a varios; verde, daño que dura; morado, inmoviliza; amarillo, hacia los suyos;
 * negro, imparable (se aguanta).
 */
export type ColorR3 = 'rojo' | 'naranja' | 'azul' | 'verde' | 'morado' | 'amarillo' | 'negro';

/**
 * La familia de la intención: desde 4c, su color (R3, aprobado en 2b): carga, rojo; tiro y conjuro,
 * naranja; barrido, azul; veneno, verde; agarre, morado; cura, invocar y barrera, amarillo; furia,
 * negro. Sin color: el golpe de siempre (sin aviso) y huir con botín (regla del ladrón: lo para el
 * Tiro certero, que lo marca).
 */
export type MoveFamily = 'golpe' | ColorR3 | 'botin';

/** Si una familia es un color (lo que paran las reacciones; el negro no lo para nadie). */
export const esColor = (f: MoveFamily): f is ColorR3 => f !== 'golpe' && f !== 'botin';

/** La telegrafía en el suelo: ninguna, línea de carga, zona de área, círculo de runas o tiro. */
export type Telegraph = 'nada' | 'linea' | 'zona' | 'circulo' | 'arco';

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
  /** Invocar: cuántos nuevos trae como mucho en toda la pelea (sin él, `SUMMON_TOPE`). */
  tope?: number;
}

/** El repertorio (16). Las cifras de serie están medidas con `npm run combate -- --modo fichas`. */
export const MOVES: Readonly<Record<MoveId, MoveDef>> = {
  // El de siempre: a su ritmo y sin aviso. Su ritmo y fuerza salen de la ficha.
  golpe: {
    family: 'golpe',
    aim: 'blanco',
    shape: 'nada',
    power: 1,
    every: 1.8,
    warn: 0,
  },
  // Un tiro al más tocado (el arquero).
  tiro: {
    family: 'naranja',
    aim: 'debil',
    shape: 'arco',
    power: 1.6,
    every: 8,
    warn: 1.6,
  },
  // Se lanza contra uno de la primera línea y le pega fuerte.
  carga: {
    family: 'rojo',
    aim: 'lejos',
    shape: 'linea',
    power: 2.2,
    every: 10,
    warn: 2.5,
  },
  // El acechador: salta por encima de la primera línea sobre uno de la segunda y se queda allí
  // pegando (`Combat.cuela`). La Trampa lo caza antes de llegar.
  salto: {
    family: 'rojo',
    aim: 'atras',
    shape: 'arco',
    power: 2,
    every: 5.5,
    warn: 1.6,
    first: 3,
  },
  // Se mete bajo tierra, sale debajo de uno (de los de atrás, si hay) y vuelve (`Combat.vaPorAbajo`):
  // la versión floja, sin mandarlo por los aires (usuario, 25 de diciembre).
  tunel: {
    family: 'rojo',
    aim: 'atras',
    shape: 'zona',
    power: 0.9,
    every: 11,
    warn: 1.6,
    first: 5,
  },
  // El golpe fuerte de siempre: a todos (barrido, aliento, Lamento). El Escudo arcano lo deja en poco.
  barrido: {
    family: 'azul',
    aim: 'todos',
    shape: 'zona',
    power: 1.1,
    every: 9,
    warn: 2.2,
    first: 8,
  },
  // Un conjuro a uno (naranja: se esquiva o se cubre, como un tiro).
  conjuro: {
    family: 'naranja',
    aim: 'debil',
    shape: 'circulo',
    power: 2,
    every: 11,
    warn: 3,
  },
  // Cura al suyo más tocado (parte de su vida entera), si alguno baja de la mitad.
  cura: {
    family: 'amarillo',
    aim: 'aliado',
    shape: 'circulo',
    power: 0.25,
    every: 14,
    warn: 3,
  },
  // Levanta a uno de los suyos que haya caído (el mismo) o, si no hay, trae uno nuevo (con tope).
  invocar: {
    family: 'amarillo',
    aim: 'yo',
    shape: 'circulo',
    power: 1,
    every: 16,
    warn: 3,
  },
  // Se cubre con una barrera que se come el daño (parte de su vida entera) un rato.
  barrera: {
    family: 'amarillo',
    aim: 'yo',
    shape: 'nada',
    power: 0.2,
    every: 15,
    warn: 1.5,
    lasts: 6,
  },
  // Envenena a uno: le quita su fuerza (veces su golpe) poco a poco, en `lasts` segundos.
  veneno: {
    family: 'verde',
    aim: 'blanco',
    shape: 'nada',
    power: 2,
    every: 10,
    warn: 2,
    lasts: 6,
  },
  // Agarra a uno: le pega y no le deja pegar ni lanzar nada un rato (morado: se suelta).
  agarre: {
    family: 'morado',
    aim: 'blanco',
    shape: 'linea',
    power: 1.2,
    every: 12,
    warn: 2.5,
    lasts: 3,
  },
  // Se escabulle con lo que lleva (solo si lleva botín).
  huir: {
    family: 'botin',
    aim: 'yo',
    shape: 'nada',
    power: 0,
    every: 30,
    warn: 4,
  },
  // Por debajo de `power` de su vida, se enfurece: pega más fuerte y más deprisa. Una vez.
  furia: {
    family: 'negro',
    aim: 'yo',
    shape: 'nada',
    power: 0.3,
    every: 0,
    warn: 1,
  },
  // Aprobados en 2b (usuario, 20 de diciembre).
  // Pisa el suelo: golpe flojo a los de delante, que quedan aturdidos un momento.
  pisoton: {
    family: 'morado',
    aim: 'delante',
    shape: 'zona',
    power: 0.6,
    every: 13,
    warn: 2.2,
    lasts: 1.2,
  },
  // Maldice a uno (de lejos, si hay): pierde el especial que cargaba y no puede usar otro un rato.
  maldicion: {
    family: 'morado',
    aim: 'lejos',
    shape: 'circulo',
    power: 0.6,
    every: 12,
    warn: 2.5,
    lasts: 5,
  },
  // Un zarpazo a uno que lo deja sangrando: `QUE_SANGRA` veces su golpe en `lasts` s.
  desgarro: {
    family: 'verde',
    aim: 'blanco',
    shape: 'nada',
    power: 1,
    every: 11,
    warn: 2,
    lasts: 5,
  },
  // Los de las revanchas (aprobados el 25 de diciembre): uno por jefe, `core/revanchas.ts`.
  // Salta por encima de los de delante, le pega dos veces a uno de atrás y vuelve.
  espalda: {
    family: 'rojo',
    aim: 'atras',
    shape: 'arco',
    power: 1.8,
    every: 14,
    warn: 2.2,
    first: 6,
  },
  // Un mazazo que los calla a todos: sin especiales un rato.
  calla: {
    family: 'azul',
    aim: 'todos',
    shape: 'zona',
    power: 0.35,
    every: 15,
    warn: 2.2,
    first: 6,
  },
  // Trae a los de atrás delante, al alcance de todos.
  remolino: {
    family: 'morado',
    aim: 'detras',
    shape: 'zona',
    power: 0.7,
    every: 14,
    warn: 2.2,
    first: 6,
  },
  // Se traga a uno de delante hasta que le hacen bastante daño.
  engulle: {
    family: 'rojo',
    aim: 'blanco',
    shape: 'linea',
    power: 0.8,
    every: 16,
    warn: 2.5,
    first: 6,
  },
  // Tres jabatos en llamas que cruzan el campo.
  piara: {
    family: 'rojo',
    aim: 'todos',
    shape: 'linea',
    power: 0.8,
    every: 14,
    warn: 2.2,
    first: 6,
  },
  // Hechiza a uno: pega a los suyos.
  hilos: {
    family: 'morado',
    aim: 'blanco',
    shape: 'arco',
    power: 1.1,
    every: 15,
    warn: 2.5,
    first: 6,
  },
  // Encierra a uno en un bloque de hielo que los demás tienen que romper.
  hielo: {
    family: 'morado',
    aim: 'blanco',
    shape: 'arco',
    power: 0.7,
    every: 16,
    warn: 2.5,
    first: 6,
  },
};

/** Lo que sangra el Desgarro en total (veces su golpe). */
export const QUE_SANGRA = 1.4;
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
  /** Deja ardiendo a quien le entra (`QUEMA`): las veces que pasa (1, siempre). */
  quema?: number;
  // Lo propio de cada ataque de área (el `barrido`; decidido el 25 de diciembre, `AREA`).
  /** Deja brasas bajo uno de los alcanzados, que se quema. */
  brasas?: true;
  /** Lo que deja a los que alcanza: pegan más lento, más flojo o (a los de delante) los arrastra. */
  deja?: 'aterido' | 'flojo' | 'arrastre';
  /** No da a todos: tantas piedras sueltas, cada una a quien toque (`power`, el de cada una). */
  piedras?: number;
  /** `carga`: cruza la primera línea y va a por uno de los de detrás (los jabalíes grandes). */
  atraviesa?: true;
  /** No golpea: quema mientras cae (`power`, lo que quita en total a cada uno). */
  llueve?: true;
}

/**
 * Los ataques de área (segundos **de verdad**): lo que duran las brasas y lo que queman (veces su
 * golpe; todo lo que queman, a mordiscos de `cada` s), la lluvia de ceniza, lo que tarda en caer la primera piedra del granizo y cada una tras la
 * anterior, y lo que deja cada uno (`x`, lo que queda del ritmo o del golpe).
 */
export const AREA = {
  cada: 0.8,
  brasas: { golpe: 0.6, s: 4 },
  lluvia: { s: 4 },
  piedras: { primera: 0.7, cada: 0.5 },
  aterido: { x: 0.6, s: 5 },
  flojo: { x: 0.65, s: 6 },
  arrastre: { s: 3 },
} as const;

/** Lo que quema un enemigo: veces su golpe, en esos segundos. */
export const QUEMA = { golpe: 0.4, s: 4 };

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
  /** Este deja ardiendo (`MoveUse.quema`). */
  quema?: true;
}

/** Las cifras de la intención para la interfaz: familia (color) y telegrafía. */
export const intentLook = (i: Pick<Intent, 'move'>): MoveDef => MOVES[i.move];

/** El nombre de una intención: el propio de la ficha (el aliento) o el del movimiento (barrido). */
export const intentName = (i: Pick<Intent, 'move' | 'name'>): string =>
  i.name ? t(`peleas.movimientos_propios.${i.name}`) : t(`peleas.movimientos.${i.move}.nombre`);
