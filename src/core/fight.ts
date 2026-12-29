/**
 * El motor común de las peleas: jefes (`combat.ts`), asaltos (`assault.ts`) y el ladrón
 * (`incidents.ts`) pelean igual. Cada uno a su ritmo: golpe con enfriamiento, daño contra la
 * defensa, ataque por clase con su recarga y, los enemigos, sus movimientos con aviso (T3.1).
 * Desde T3.2 (v2), cada héroe lleva también su respuesta (`core/clases.ts`): parar a tiempo la
 * intención de un enemigo la rompe, le aturde y deja un contraataque crítico (CB7: sustituye al
 * rombo de crítico y a «¡Cubríos!», que ya no están en la v2).
 *
 * Determinista: avanza a pasos fijos con una semilla, y las órdenes llevan el paso en que se
 * dieron. Cada pelea pone el sitio (quién tiene delante a quién: todos en la arena del jefe, por
 * salas en el asalto), lo que pasa alrededor (andar, la puerta, la cámara…) y su registro para
 * la escena: el jefe y el asalto apuntan los sucesos comunes tal cual (`FightEvent`, con su paso
 * o su segundo) y el ladrón sus golpes (`DuelHit`, que la escena lee con `duelLog`). Las escenas
 * los enseñan igual (`world/fightLook.ts`) y la barra de los nuestros es una (`ui/FightCrew`).
 *
 * Ojo: los informes guardan la pelea (montaje, semilla y órdenes) para repetirla, con la versión
 * del motor con que se jugó (CB10). Este es el motor en uso (`ENGINE`, `motor/version.ts`); la v1
 * está congelada en `motor/v1/` y las peleas guardadas se repiten con el de su versión
 * (`motor/index.ts`). Para cambiar reglas u orden de tiradas, sube antes `ENGINE`. Las peleas de
 * referencia (`peleas.test.ts`) lo comprueban.
 */
import type { Tumbados } from './gestas';
import type { ClassId, TraitId } from './party';
import { cuerpoACuerpo, type Linea } from './filas';
import { LEYENDA_IDS } from '../data/hilos';
import { DESPIERTA, type DespiertaId } from './despertar';
import { EFECTOS, type EfectoId } from './maestrias';
import { Rng } from './rng';
import { t } from '../textos';
import { foeDef, tipoDe, type FoeDef } from '../data/enemigos';
import {
  AREA,
  FURY_ATK,
  FURY_EVERY,
  HEAL_BELOW,
  MOVES,
  QUE_SANGRA,
  SUMMON_TOPE,
  moveOf,
  QUEMA,
  type ColorR3,
  type Intent,
  type MoveId,
  type MoveUse,
} from './movimientos';
import { PIDE_DOS } from './revanchas';
import {
  ATAQUES,
  COLOR_ESPECIAL,
  DESLUMBRA,
  RESPUESTA,
  RESPUESTAS,
  TACTICAS,
  claseDe,
  claseDeAtaque,
  type Apunta,
  type AtaqueId,
  type RespuestaId,
  type Tactica,
} from './clases';
import { MEJORA } from './arboles';
import { MOMENTO, RASGOS_PELEA, rasgoMult, rasgoSuma } from './rasgos';
import { CON_ARMA, VA_CON, ventaja, type TipoArma } from './armas';

/** Paso fijo de la simulación (s). */
export const STEP = 0.1;
/**
 * Una habilidad lista que el jugador no usa se lanza sola al cabo de esto (s). Ya no en la v2
 * (T3.2): el ataque de un héroe que has tocado solo lo lanzas tú.
 */
export const AUTO_SKILL = 5;
/** Probabilidad de crítico de los enemigos y cuánto multiplica. */
export const CRIT = 0.1;
export const CRIT_MULT = 1.8;
/** La defensa de más mientras provoca (Provocar; R3b: aguanta más, de 3 a 6). */
export const PROVOCA_DEF = 6;
/**
 * Críticos de los héroes, con gesto (hasta T3.1): tras un golpe, a veces queda abierta la ocasión
 * de un crítico en el siguiente; si el jugador lo toca a tiempo (orden `crit`), entra. La ocasión
 * que el jugador no toca la lleva la IA, que acierta esta parte de las veces. Desde T3.2 (CB7) ya no
 * hay rombo: desde 4c, los críticos de los héroes son los de Esquivar y Paso atrás (`RESPUESTA.critico`).
 */
export const CRIT_OPEN = 0.2;
export const AI_CRIT = 0.5;
/**
 * Cuánto antes avisa el jefe de su golpe fuerte (s), y lo que hace si se cubren. Desde T3.2 solo
 * para los montajes de antes de las fichas (el golpe fuerte de siempre, `special`): ya no hay
 * «¡Cubríos!» y la IA se cubre a veces.
 */
export const WARN = 2.2;
export const COVERED = 0.3;
/** Ante un aviso del golpe fuerte de siempre, la IA se cubre a tiempo esta parte de las veces. */
export const AI_COVER = 0.4;
/**
 * La IA y las respuestas (T3.2; desde 4d, el abanico): al avisar un enemigo, cada héroe que no has
 * tocado y que lo pararía tira su `reflejo` (sin él, `responde`); si alguno llega, la IA lo para
 * en un momento al azar dentro del aviso, antes cuanto más reflejo (`momento`). Nunca a menos de
 * `tarde` s del final: sin pulsar en falso, pero sin el último instante. A un caído lo levanta (el
 * clérigo, con Purificar) con `responde` (decidido al caer) y cuando lleva `levanta` s en el
 * suelo. Jugar a tiempo sigue saliendo mejor: siempre llega (`npm run combate`, «sabe»).
 */
export const IA_HEROES = { responde: 0.3, tarde: 0.1, levanta: 16 };

/**
 * Cuánto del aviso ha pasado cuando reacciona la IA (0, al empezar; 1, al final): al azar (`u`
 * de 0 a 1), dentro de un tramo que se acorta con el reflejo (con el 50 %, todo el aviso; con el
 * 85 %, el primer 65 %).
 */
export const momento = (reflejo: number, u: number) => u * Math.min(1, 1.5 - reflejo);
/** Lo más que llega el reflejo de Auto, con sus rasgos (como `FICHA.reflejo.tope`). */
const REFLEJO_TOPE = 0.85;
/** La Puñalada remata: contra uno por debajo de esta parte de su vida, pega esto de más. */
export const REMATA_BAJO = 1 / 3;
/** Los que cuidan (curas y barreras) en el segundo especial: si alguno de los suyos baja de esto. */
const CUIDA_BAJO = 0.6;
export const REMATA = 1.5;

/**
 * Desde la v2 (CB2): la defensa quita una parte de cada golpe, `golpe × DEF_SCALE / (DEF_SCALE +
 * defensa)` (con 5, un 20 %; con 10, un 33 %), y cada golpe puede fallar (`MISS`, todos) o
 * esquivarse (la esquiva de quien lo recibe, `FightUnit.dodge`, de su Destreza).
 */
export const DEF_SCALE = 20;
export const MISS = 0.05;
/** Lo que cura «Curar» (parte de la vida entera de quien la recibe, por la Mente de quien cura). */
export const HEAL = ATAQUES.curar.cura!;

/** Los ataques de los héroes (`core/clases.ts`; desde T4.5, tres por clase). */
export type AbilityId = AtaqueId;

/** Nombre y texto de una habilidad (`peleas.habilidades.<id>`). */
const ability = (id: string) => ({
  name: t(`peleas.habilidades.${id}.nombre`),
  text: t(`peleas.habilidades.${id}.texto`),
});

export const ABILITIES: Record<
  AbilityId,
  { name: string; every: number; text: string; cls: ClassId }
> = Object.fromEntries(
  (Object.keys(ATAQUES) as AbilityId[]).map((id) => [
    id,
    { cls: claseDeAtaque(id), every: ATAQUES[id].every, ...ability(id) },
  ]),
) as Record<AbilityId, { name: string; every: number; text: string; cls: ClassId }>;

/** Los de casa (héroes y trabajadores) y los de fuera (jefes, esbirros, bandidos, el ladrón). */
export type Side = 'h' | 'e';

/** Uno en cualquier pelea: su vida, cómo pega y lo que lleva de habilidad y críticos. */
export interface FightUnit {
  id: string;
  side: Side;
  hp: number;
  max: number;
  atk: number;
  def: number;
  /** Segundos entre golpes, y lo que falta para el siguiente. */
  every: number;
  cool: number;
  /** A quién pega (id). */
  target?: string;
  /** Habilidad (los héroes): lo que falta para tenerla y desde cuándo está lista. */
  ability?: AbilityId;
  charge?: number;
  readyFor?: number;
  /** El segundo especial (4d, desde el nivel 15), su recarga y su cola. */
  ability2?: AbilityId;
  charge2?: number;
  qAtaque2?: string;
  /** Lo que lleva con su mejora del árbol (4d): más cifra y menos recarga (`MEJORA`). */
  mejoras?: readonly (AbilityId | RespuestaId)[];
  /** Lo que multiplica su golpe normal, por el arma (los especiales, no; `core/armas.ts`). */
  golpe?: number;
  /** El tipo de su arma, para el triángulo (el de los enemigos, en su ficha). */
  tipo?: TipoArma;
  /** Las habilidades que van con lo que lleva (`VA_CON`). */
  conArma?: readonly (AbilityId | RespuestaId)[];
  /** Entre golpes, tarda esto de más por ir y volver (el clérigo con maza). */
  lento?: number;
  /** Lleva escudo (la Embestida aturde más). */
  escudo?: boolean;
  /** Provocando: le pegan a él (s que quedan). */
  taunt?: number;
  /** Bendecido (la Bendición, R3b): esta defensa de más y los s que le quedan. */
  bendito?: { def: number; left: number };
  /** Ocasión de crítico abierta para su próximo golpe, y si el jugador la ha cogido. */
  critOpen?: boolean;
  critTaken?: boolean;
  /** Golpe fuerte (el jefe): lo que falta. */
  special?: number;
  /** De lejos (no se pone delante). */
  ranged?: boolean;
  /** Trabajador: se defiende, pero sin críticos. */
  worker?: boolean;
  /** Se ha ido (el bandido que se pierde por el camino): ya no pelea. */
  gone?: boolean;
  /**
   * Sobredaño (CB5): cuánto por debajo de 0 le dejó el golpe que le tumbó (puntos de vida). De él
   * sale la probabilidad de morir de quien cae (`deathOdds`, `core/balance.ts`).
   */
  over?: number;
  // Desde la v2, de la ficha de combate (`core/ficha.ts`); sin ellas, como en la v1.
  /** Probabilidad de esquivar un golpe (aparte de `MISS`). */
  dodge?: number;
  /** Probabilidad de que tras su golpe quede la ocasión de crítico (sin ella, `CRIT_OPEN`). */
  crit?: number;
  /** Probabilidad de que un golpe normal entre crítico: la da el hilo de su arma (`data/hilos.ts`). */
  azar?: number;
  /** Las legendarias despiertas que lleva (`core/despertar.ts`). */
  despierta?: readonly DespiertaId[];
  /** Golpes de cerca que ha recibido con la capa de piel de ceniza, y si la coraza ya ha mudado. */
  ascuas?: number;
  mudada?: boolean;
  /** El efecto de la maestría de su arma (`core/maestrias.ts`) y los golpes que lleva contados. */
  efecto?: EfectoId;
  cuenta?: number;
  /** Segundos que le quedan sin defensa (la maestría de espada del Rompedor). */
  roto?: number;
  /** Parte del daño que se quita (Bloqueo, el efecto `guard`). */
  shield?: number;
  /** Parte del daño del golpe fuerte que se quita (Amparo, `ward`). */
  brace?: number;
  /** Lo que multiplica sus habilidades y sus curas (Mente). */
  mind?: number;
  /**
   * Veces que se libra de caer (afortunado y Suerte, U3/U4): el golpe que le tumbaría le deja en
   * pie con 1 de vida.
   */
  luck?: number;
  /** Fallos de más en sus golpes (el gafe de su grupo, U3). */
  miss?: number;
  /**
   * El abanico de «Auto» (4d, `reflejoDe` en `core/ficha.ts`): la parte de los avisos que su
   * reacción para sola; sin él, `IA_HEROES.responde`.
   */
  reflejo?: number;
  // Desde la v2, los enemigos con ficha (T3.1, `data/enemigos.ts`): sus movimientos y fases.
  /** Su ficha (`FOES`): de ella salen sus movimientos, a quién prefiere y sus fases. */
  foe?: string;
  /** Sus movimientos en marcha (los de su fase): lo que falta para soltar cada uno. */
  slots?: MoveSlot[];
  /** Lo que va a hacer, mientras avisa: lo que pinta la interfaz (T3.3) y paran las respuestas (T3.2). */
  intent?: Intent;
  /** En qué fase va (los jefes; 0, la primera). */
  phase?: number;
  /** Envenenado: lo que le queda por quitar, en cuántos segundos y quién se lo echó. */
  poison?: Dot;
  /** Desde 4b: sangra (el Desgarro; el doble mientras está fuera de su línea) y quema. */
  bleed?: Dot;
  burn?: Dot;
  /** El granizo que ha soltado: lo que falta para que caiga cada piedra, sobre quién y su golpe. */
  piedras?: { left: number; to: string; raw: number }[];
  /** Desde 4b: ciego (s: no pega; la Lanza de luz a los no muertos) y deslumbrado (falla más). */
  blind?: number;
  dazzle?: number;
  /** Desde 4b: el aturdido es un congelado (la Escarcha): un crítico o un especial lo rompen. */
  frozen?: boolean;
  /**
   * Desde 4b (R3): el especial que está cargando (el aviso, como los enemigos): lo que le falta (s
   * de la pelea) y contra quién va. Mientras, no da golpes normales.
   */
  aviso?: { left: number; to?: string; r?: Ranura };
  /** Agarrado: segundos que le quedan sin poder pegar ni lanzar nada. */
  held?: number;
  /** Barrera: lo que aún se come del daño y cuánto le dura. */
  barrier?: number;
  barrierLeft?: number;
  /** Enfurecido (ya no se le pasa). */
  fury?: boolean;
  // Desde T3.2 (v2): la respuesta de los héroes, su contraataque y sus pasivas (`core/clases.ts`).
  /** Su respuesta y lo que le falta para tenerla (s). */
  response?: RespuestaId;
  rcharge?: number;
  /** Los especiales de los héroes que para (los jefes, `core/replicas.ts`). */
  replica?: Replica;
  /** Lo que le falta para poder parar otro (s) y a quién va a parar, y en cuánto. */
  replicaCarga?: number;
  replicaA?: { id: string; left: number; color: Exclude<ColorR3, 'negro'> };
  /** Sus tácticas (CB9): lo que hace la IA con sus botones; sin ellas, las de serie de su clase. */
  tactics?: readonly Tactica[];
  /**
   * En cola (T4.5): tocó su ataque o su respuesta mientras recargaba (o en la pausa del
   * principio) y sale sola en cuanto se pueda. El valor: contra quién (`''`, el de siempre).
   */
  qAtaque?: string;
  qRespuesta?: string;
  /** Su próximo golpe entra crítico y no falla (Paso atrás, 4c, mientras le dura `ef.pasoAtras`). */
  counter?: boolean;
  /** Desde 4c: lo que dejan las reacciones (s que le quedan; `RESPUESTA`). */
  ef?: Partial<Record<EfectoR3, number>>;
  /** Quién le provoca (el Muro) y quién le desviará el próximo tiro (Desviar). */
  provocadoPor?: string;
  desviaPor?: string;
  /** Regenera (las Hierbas): como un veneno, pero cura. */
  regen?: Dot;
  /** Pasiva Área: su golpe salpica a los demás que tiene delante con esta parte. */
  splash?: number;
  /** Pasiva Cura: lo que multiplica sus curas. */
  care?: number;
  /** Pasiva De lejos: su golpe no falla (sí se puede esquivar). */
  sure?: boolean;
  /** Los enemigos: aturdido (s que le quedan sin hacer nada) y marcado (s que recibe de más). */
  stun?: number;
  marked?: number;
  // Desde T4.4 (v2): las dos líneas de cada bando (CB8, `core/filas.ts`); sin ellas, todos juntos.
  /** Su línea: 0, delante; 1, detrás. */
  row?: Linea;
  /** Avanza a la de delante si se vacía (guerrero y pícaro; los enemigos de cuerpo a cuerpo). */
  forward?: boolean;
  /** Fuera de su línea (ha salido a pegar o a cargar): segundos que le quedan para volver. */
  away?: number;
  /** Lo que tardó en llegar en su último viaje (s): de ahí, su ritmo. */
  trip?: number;
  /** Se ha colado de un salto en la segunda línea (el acechador): cualquiera puede ir a por él. */
  colado?: boolean;
  /** Tiene la Trampa puesta: la ranura que recargará cuando alguien caiga. */
  trampa?: Ranura;
  /**
   * Sale, pega y vuelve a su línea en cada golpe (el cobarde). Los demás de cuerpo a cuerpo se
   * acercan una vez y se quedan en el frente (rumbo nuevo, R1).
   */
  vuelve?: boolean;
  // Las revanchas de los jefes (`core/revanchas.ts`).
  /** El golpe de más que trae el jefe, en todas sus fases. */
  mas?: MoveUse;
  /** Tragado, encerrado en hielo o bajo tierra: ni hace nada ni le alcanza nadie. */
  dentro?: 'tragado' | 'hielo' | 'tierra';
  /** El jefe que se ha tragado a uno: a quién, y lo que hay que quitarle para que lo escupa. */
  traga?: { id: string; falta: number; total: number };
  /** Un bloque de hielo: quién está dentro. No pelea ni cuenta para acabar. */
  bloque?: string;
  /** Sus rasgos de pelea (`core/rasgos.ts`), su hermano de armas (id) y cómo van. */
  rasgos?: readonly TraitId[];
  hermano?: string;
  rs?: EstadoRasgos;
}

/** Cómo van los rasgos de uno en esta pelea (segundos de verdad). */
export interface EstadoRasgos {
  /** Lo que lleva peleando. */
  t: number;
  /** Le han hecho daño (hasta entonces no salta nada por la vida) y quién fue el último. */
  rencor?: string;
  /** Huye (el cobarde), lo que le queda; se siente aludido (protector), aguanta (superviviente)… */
  huye?: number;
  cubre?: number;
  aguanta?: number;
  envidia?: number;
  /** Lo que falta para que se levante quien volvió del velo. */
  velo?: number;
  /** El bebedor ha empezado la pelea con resaca. */
  resaca?: true;
  /** Los que ya han saltado (una vez por pelea). */
  hechos: TraitId[];
}

/** Un movimiento con sus cifras en la ficha. */
export type Move = ReturnType<typeof moveOf>;

/** Lo que quita poco a poco, sin defensa: lo que queda, en cuántos s, quién lo echó y lo acumulado. */
export interface Dot {
  dmg: number;
  left: number;
  from: string;
  acc: number;
  /** De golpe en golpe (s): quita lo suyo junto cada tanto, y no punto a punto; `va`, lo que lleva. */
  cada?: number;
  va?: number;
  /** Lo que ya ha quitado (Purificar lo cura). */
  hecho?: number;
}

/**
 * Lo que dejan las reacciones de 4c, en s: provocado (el Muro), su tiro desviado (Desviar), el grupo
 * agachado (¡Cuerpo a tierra!), enfurecido (Aguantar), inmune a lo verde (Antídoto) o a lo morado
 * (Liberar), oculto (Escapista), sin poder lo amarillo (Silencio) y el disparo crítico (Paso atrás).
 * Y lo que dejan los ataques de área de los enemigos: aterido (pega más lento), flojo y arrastrado.
 */
export type EfectoR3 =
  | 'provocado'
  | 'desvia'
  | 'agacha'
  | 'furor'
  | 'inmuneVerde'
  | 'inmuneMorado'
  | 'oculto'
  | 'silencio'
  | 'pasoAtras'
  // Lo que dejan los ataques de área (`AREA`).
  | 'aterido'
  | 'flojo'
  | 'arrastre'
  // El Pisotón (con su `stun`: ni especiales ni reacción) y la Maldición (sin especiales).
  | 'aturdido'
  | 'maldito'
  // Los de atrás, traídos delante (el remolino), y el que pega a los suyos (los hilos).
  | 'remolino'
  | 'hilos';

/**
 * La reacción de un jefe: para los especiales de esos colores, con esa probabilidad, y
 * tarda `every` s en volver a tenerla. El héroe pierde el especial (la recarga sigue) y se tambalea.
 */
export interface Replica {
  colores: readonly Exclude<ColorR3, 'negro'>[];
  p: number;
  every: number;
  /** Lo que aturde al héroe (s). */
  stun: number;
}

/** Lo que deja en un héroe un ataque (lo que se ve en él mientras dura). */
export type Deja =
  | 'aterido'
  | 'flojo'
  | 'arrastre'
  | 'aturdido'
  | 'maldito'
  | 'sangra'
  // Los de las revanchas.
  | 'callado'
  | 'remolino'
  | 'hilos'
  | 'tragado'
  | 'hielo';

/** Un movimiento de la ficha en marcha: cuál, lo que falta para soltarlo y cuántas veces lo hizo. */
export interface MoveSlot {
  use: MoveUse;
  left: number;
  used: number;
  /** Invocar: cuántos esbirros nuevos ha traído (con tope). */
  born?: number;
}

/** Un héroe, un jefe o un esbirro, con nombre (las peleas de jefe se guardan así). */
export interface Unit extends FightUnit {
  name: string;
  /** Clase del héroe, o el jefe y sus esbirros. */
  kind: ClassId | 'jefe' | 'esbirro';
}

export const alive = (u: FightUnit) => u.hp > 0 && !u.gone;

/** El sobredaño en partes de la vida entera (CB5), redondeado a milésimas (para guardarlo). */
export const overOf = (over: number, max: number) =>
  Math.round((1000 * Math.max(0, over)) / Math.max(1, max)) / 1000;

/** La ranura de especial: la de siempre (1) o la segunda (2, desde el nivel 15; 4d). */
export type Ranura = 1 | 2;

/** El especial de una ranura. */
export const abilityOf = (u: FightUnit, r: Ranura = 1) => (r === 2 ? u.ability2 : u.ability);

/** Lo que le falta a una ranura para estar lista (s). */
const chargeOf = (u: FightUnit, r: Ranura) => (r === 2 ? u.charge2 : u.charge) ?? 0;

/** Lo que lleva cargada la habilidad (0–1; 1, lista), para las barras de las interfaces. */
export const skillCharge = (u: FightUnit, r: Ranura = 1) => {
  const a = abilityOf(u, r);
  return a ? 1 - chargeOf(u, r) / ABILITIES[a].every : 0;
};

/** Lo que lleva cargada la respuesta (0–1; 1, lista), para las barras de las interfaces. */
export const responseCharge = (u: FightUnit) =>
  u.response ? 1 - (u.rcharge ?? 0) / RESPUESTAS[u.response].every : 0;

/** Tiene abierta la ocasión de crítico y aún no la ha cogido: ¡ahora! (Nunca desde T3.2.) */
export const critReady = (u: FightUnit) => alive(u) && !!u.critOpen && !u.critTaken;

/** Órdenes del jugador, con el paso en que se dieron (para repetir la pelea igual). */
export type FightOrder = { step: number; who: string } & (
  | { kind: 'target'; to: string }
  /** Su ataque; `to` (desde T3.2): contra ese enemigo (y pasa a ser su blanco). */
  | { kind: 'skill'; to?: string; r?: Ranura }
  /**
   * Su respuesta (T3.2): para la intención de un enemigo (`to`, si se elige; si no, la más próxima
   * que pare) o, sin ninguna, lo que haga sola (Esquivar, Purificar, Tiro certero).
   */
  | { kind: 'respond'; to?: string }
  /** ¡Cubríos! (hasta T3.1, cualquier héroe): el golpe fuerte que viene hace mucho menos. */
  | { kind: 'cover' }
  /** Coger la ocasión de crítico de un héroe (hasta T3.1: tocarlo a tiempo). */
  | { kind: 'crit' }
  /** Ir a una sala y quedarse allí (solo donde hay salas: el asalto). */
  | { kind: 'move'; to: string }
  /**
   * En cola (T4.5): deja su ataque o su respuesta para que salga en cuanto se pueda (si recarga,
   * o en la pausa del principio); otra vez, la quita.
   */
  | { kind: 'cola'; act: 'ataque' | 'ataque2' | 'respuesta'; to?: string }
  /** «Auto» encendido o apagado (4d; `who` vacío): sin él, especiales y reacciones solo a mano. */
  | { kind: 'auto'; on: boolean }
);

/** Una orden tal como la da el jugador (el paso lo pone la pelea). */
export type OrderInput<O extends FightOrder> = O extends FightOrder ? Omit<O, 'step'> : never;

/** Lo que pasa en una pelea, igual en todas; cada una lo apunta a su manera para su escena. */
export type FightEvent =
  /**
   * Un golpe: lo que quita (`amount`) y lo que había de vida para quitar (`dealt`). `saved`: le
   * iba a tumbar y su suerte le dejó en pie (desde la v2).
   */
  | {
      kind: 'hit';
      from: string;
      to: string;
      amount: number;
      dealt: number;
      crit: boolean;
      saved?: boolean;
      /** El crítico es un contraataque (por responder bien; T3.2). */
      counter?: boolean;
      /** El triángulo de las armas (Armas): a favor (1) o en contra (-1), en el golpe normal. */
      vent?: 1 | -1;
      /** Lo que le quita la quemadura que lleva encima (no es un golpe). */
      quema?: true;
      /** Una piedra del granizo: cae sola, sin gesto de quien la soltó. */
      suelta?: true;
    }
  /** Desde la v2, un golpe que no entra: falla (`dodge` false) o lo esquiva quien lo recibe. */
  | { kind: 'miss'; from: string; to: string; dodge: boolean }
  /** Cae; `over`: el sobredaño del golpe que le tumbó (puntos por debajo de 0; CB5). */
  | { kind: 'down'; from: string; to: string; over?: number }
  | { kind: 'skill'; from: string; skill: AbilityId; to?: string }
  /**
   * Desde 4b (R3): un héroe empieza a cargar su especial (`warn`: s de verdad de aviso; `to`: a
   * quién va) y, si le aturden o cae antes de soltarlo, lo pierde (`lost`). Al soltarlo, `skill`.
   */
  | { kind: 'carga'; from: string; skill: AbilityId; warn: number; to?: string }
  | { kind: 'lost'; from: string; skill: AbilityId }
  /** Un enemigo se prepara para parar el especial de `to` (`listo`: en cuántos segundos) o ya se lo ha parado. */
  | { kind: 'replica'; from: string; to: string; color: Exclude<ColorR3, 'negro'>; listo?: number }
  /** Una cura: lo que cura (`amount`) y lo que le faltaba para estar entero (`dealt`). */
  | { kind: 'heal'; from: string; to: string; amount: number; dealt: number }
  /** Se abre la ocasión de crítico de un héroe (hasta su siguiente golpe). */
  | { kind: 'chance'; from: string }
  /**
   * El jefe avisa de su golpe fuerte (`WARN` s antes), se cubren y lo descarga. Desde T3.1 es el
   * movimiento `barrido` (con `intent` y `unleash` también): se siguen apuntando para la interfaz de hoy.
   */
  | { kind: 'warn'; from: string }
  | { kind: 'cover'; from: string }
  | { kind: 'special'; from: string; covered: boolean }
  /**
   * Desde T3.1 (v2): un enemigo empieza a avisar de un movimiento (`to`: a quién; vacío, a todos o
   * a sí mismo; `warn`: segundos de aviso; `name`: su nombre propio) y lo suelta (`unleash`).
   */
  | { kind: 'intent'; from: string; move: MoveId; to: string[]; warn: number; name?: string }
  | { kind: 'unleash'; from: string; move: MoveId; to: string[]; name?: string }
  /** Un jefe pasa de fase (`phase`: la nueva, desde 1). */
  | { kind: 'phase'; from: string; phase: number }
  /**
   * Invocar: levanta a uno de los suyos que había caído o, si no hay, trae uno nuevo (`nuevo`: no
   * estaba en la pelea; sus cifras, en la unidad `to`). La escena pone su efecto.
   */
  | { kind: 'summon'; from: string; to: string; nuevo?: boolean }
  /** Se escabulle con lo que lleva (huir con botín). */
  | { kind: 'flee'; from: string }
  /** Un héroe usa su respuesta (T3.2; `to`: contra quién, si va contra uno). */
  | { kind: 'respond'; from: string; response: RespuestaId; to?: string }
  /**
   * Para a tiempo (T3.2; desde 4c, por color): el héroe `from` rompe la intención `move` del enemigo
   * `to` con `by` (su reacción, o la Puñalada o la Bola), que queda aturdido `stun` segundos. `color`:
   * el de lo que paró (desde 4c; el «¡Parado!»). En peleas viejas, `by` es el gancho de entonces.
   */
  | {
      kind: 'answer';
      from: string;
      to: string;
      move: MoveId;
      by: RespuestaId | 'punalada' | 'bola' | 'marcar';
      stun: number;
      color?: ColorR3;
    }
  /** Desde 4c: pulsa su reacción sin nada de su color que parar: se gasta (en falso). */
  | { kind: 'fallo'; from: string; response: RespuestaId }
  /** Tiro certero: marca a un enemigo (recibe más un rato). */
  | { kind: 'mark'; from: string; to: string }
  /** Empieza a arder (o sigue), `s` segundos: para verlo. `brasas`: por las que tiene bajo los pies. */
  | { kind: 'arde'; from: string; to: string; s: number; brasas?: true }
  /** El granizo: una piedra que caerá en `s` segundos sobre `to`. */
  | { kind: 'piedra'; from: string; to: string; s: number }
  /** Lo que le deja un ataque de un enemigo, `s` segundos (`vida`: o hasta quitarle eso). */
  | { kind: 'deja'; from: string; to: string; que: Deja; s: number; vida?: number }
  /** Se acaba antes de tiempo lo que le dejaron (sale del bloque o de la barriga). */
  | { kind: 'libra'; from: string; to: string; que: Deja }
  /** El hechizado por los hilos pega a uno de los suyos. */
  | { kind: 'hilo'; from: string; to: string }
  /** Le quita lo verde (veneno, sangre, fuego): Purificar y, desde 4c, las verdes. */
  | { kind: 'purge'; from: string; to: string }
  /** Purificar levantaba a un caído (hasta 4c; pasa a los árboles): en peleas viejas. */
  | { kind: 'raise'; from: string; to: string; amount: number }
  /**
   * Desde T4.4 (CB8): sale de su línea a por `to` (cuerpo a cuerpo o carga), llega en `go` s, pega
   * y vuelve en `back` s (tras el golpe, `GOLPE` de `core/filas.ts`).
   */
  | {
      kind: 'trip';
      from: string;
      to: string;
      go: number;
      back: number;
      charge?: boolean;
      /** Se queda donde llega (sin vuelta; R1): en el frente o junto a su blanco, si va detrás. */
      stay?: boolean;
      /** Con `stay`: se queda en el frente (el centro del hueco), no junto a su blanco. */
      frente?: boolean;
      /** El salto del acechador (por encima de la primera línea); `cepo`: cae antes, en la Trampa. */
      salto?: boolean;
      cepo?: boolean;
      /** Va por debajo de la tierra (`TUNEL`). */
      tunel?: boolean;
      /** Un héroe que se gira a por uno que se ha colado detrás. */
      dentro?: boolean;
    }
  /** Pone la Trampa entre las dos líneas; y alguien (`to`) cae en ella. */
  | { kind: 'trampa'; from: string }
  | { kind: 'cepo'; from: string; to: string; s: number }
  /** Pasa a otra línea (avanza a la de delante, que se ha vaciado). */
  | { kind: 'line'; from: string; row: Linea }
  /**
   * Salta un rasgo de `from` (para su palabra y su destello): `s`, lo que dura; `oro`, las monedas
   * que saca el codicioso.
   */
  | { kind: 'rasgo'; from: string; rasgo: TraitId; s?: number; oro?: number; mal?: true }
  /** Salta el efecto de la maestría de su arma, contra `to` (la cura, a uno de los suyos). */
  | { kind: 'maestria'; from: string; to: string; efecto: EfectoId; s?: number }
  /** Despierta una legendaria de `from` (para su palabra). */
  | { kind: 'despierta'; from: string; id: DespiertaId };

/**
 * Lo que puede hacer ahora un héroe con sus dos botones (para la interfaz, T3.3): si está listo,
 * cuánto lleva cargado, contra quién puede ir y, si no puede, por qué.
 */
export interface HeroChoices {
  /**
   * A quién va su golpe (4d, la flecha): su blanco y si está tapado (cuerpo a cuerpo contra uno de
   * la segunda línea: mientras tanto pega al de delante).
   */
  blanco?: { id: string; tapado: boolean };
  ataque?: { id: AbilityId; ready: boolean; charge: number; to: string[]; why?: ChoiceWhy };
  /** El segundo especial (4d, desde el nivel 15). */
  ataque2?: { id: AbilityId; ready: boolean; charge: number; to: string[]; why?: ChoiceWhy };
  respuesta?: {
    id: RespuestaId;
    ready: boolean;
    charge: number;
    /** Los enemigos cuya intención pararía ahora (el primero, el que toca): se enciende. */
    para: string[];
    /** Sin nada que parar, a quién le quitaría lo verde (las verdes). */
    to: string[];
    why?: ChoiceWhy;
  };
}

/** Por qué no se puede: recargando, agarrado, huyendo (el cobarde), nadie delante o nada que parar. */
export type ChoiceWhy =
  'puesta' | 'recarga' | 'agarrado' | 'aturdido' | 'maldito' | 'huye' | 'nadie' | 'nada';

/**
 * Si una reacción para un movimiento (4c): el de su color; huir con botín, el Tiro certero (regla
 * del ladrón). Quién puede (contra él o por el grupo) lo mira la pelea.
 */
export function stops(r: RespuestaId, move: MoveId): boolean {
  const f = MOVES[move].family;
  return f === 'botin' ? r === 'tiro_certero' : f === RESPUESTAS[r].color;
}

/**
 * Si un ataque que también para (T3.2; desde 4c, por color) rompe un movimiento: la Puñalada, lo
 * amarillo (curarse, invocar, la barrera); la Bola de fuego, la barrera. Lo usan la pelea
 * (`strikeBack`) y la leyenda.
 */
export function strikes(by: 'punalada' | 'bola', move: MoveId): boolean {
  return by === 'punalada' ? MOVES[move].family === 'amarillo' : move === 'barrera';
}

/** Lo verde que lleva encima (veneno, sangre, fuego). */
const verdes = ['poison', 'bleed', 'burn'] as const;

/** Lo que mira una habilidad de quien la lleva (la pelea y la ficha hacen la misma cuenta). */
type ConHabilidad = Pick<FightUnit, 'mejoras' | 'conArma' | 'rasgos'>;

/** Si esa habilidad va con su arma y le da eso (`VA_CON`). */
const vaConArma = (u: ConHabilidad, id: AbilityId | RespuestaId, da: 'cifra' | 'recarga') =>
  VA_CON[id]?.da === da && !!u.conArma?.includes(id);

/** Lo que tarda en recargar, con su mejora del árbol, sus rasgos y su arma. */
export function recargaDe(u: ConHabilidad, id: AbilityId | RespuestaId, every: number): number {
  let s = every - (u.mejoras?.includes(id) ? MEJORA.recarga : 0);
  if (u.rasgos && id in ATAQUES) {
    s *= rasgoMult(u.rasgos, 'recarga');
    // El hijo de herrero, con la maza (`heroUnit` solo le pone el rasgo si la lleva).
    if (u.rasgos.includes('herrero') && u.conArma?.includes(id)) s *= MOMENTO.herrero.recarga;
  }
  return vaConArma(u, id, 'recarga') ? s * CON_ARMA.recarga : s;
}

/** Lo que multiplican la mejora y su arma (1 sin ellas). */
export const mejoraDe = (u: ConHabilidad, id: AbilityId | RespuestaId): number =>
  (u.mejoras?.includes(id) ? MEJORA.cifra : 1) * (vaConArma(u, id, 'cifra') ? CON_ARMA.cifra : 1);

/** Si lleva esa legendaria despierta. */
const con = (u: FightUnit, id: DespiertaId): boolean => !!u.despierta?.includes(id);
/** Lo que corre la recarga de sus especiales: la Mente y las botas de siete leguas despiertas. */
const recarga = (u: FightUnit): number =>
  (u.mind ?? 1) * (con(u, 'botas_de_siete_leguas') ? 1 + DESPIERTA.botas_de_siete_leguas.n : 1);
/** Las que saltan en un crítico (las armas). */
const DE_CRITICO: ReadonlySet<DespiertaId> = new Set(LEYENDA_IDS);

/**
 * Una pelea en marcha: se avanza paso a paso (`tick`, que pone cada pelea) y se le pueden dar
 * órdenes. Aquí está lo que es igual en todas: las órdenes, el golpe, el ataque y la respuesta de
 * los héroes, y los movimientos de los enemigos; cada pelea dice quién tiene delante a quién y
 * cómo lo apunta.
 */
export abstract class Fight<U extends FightUnit, O extends FightOrder, R> {
  step = 0;
  /** Órdenes dadas (para volver a jugarla igual). */
  readonly orders: O[] = [];
  result: R | null = null;
  protected readonly rng: Rng;
  private pending: O[];
  /**
   * Héroes que ha tocado el jugador (su ataque o su respuesta): sus botones ya solo los usa él (la
   * IA no los lanza; CB4, §6). Elegir blanco no cuenta.
   */
  private manual = new Set<string>();
  /**
   * «Auto» (4d, usuario 23 dic): encendido, la IA lleva los especiales y las reacciones de los
   * héroes sin tocar; apagado, solo los usa el jugador (el golpe de siempre sigue solo). Tocar
   * cualquier botón (especial, reacción, cola o blanco) lo apaga entero; se vuelve a encender con
   * la orden `auto`. Las peleas que se juegan solas no dan órdenes: siempre encendido.
   */
  private ia = true;

  /** Si «Auto» sigue encendido (lo apaga tocar un botón; para la interfaz). */
  get autoOn(): boolean {
    return this.ia;
  }

  /** Si la IA no lleva sus botones: Auto apagado o tocado por el jugador (solo héroes). */
  protected mano(u: U): boolean {
    return u.side === 'h' && (!this.ia || this.manual.has(u.id));
  }
  /** El golpe fuerte de siempre (montajes sin ficha): si la IA se cubrirá (decidido al avisar). */
  private aiCover = false;
  /**
   * Las intenciones que la IA parará (por enemigo; decidido al avisar): a cuántos s del final y
   * qué héroe llega primero.
   */
  private aiAnswer = new Map<string, { left: number; quien: string }>();

  /**
   * Con qué reglas pelea (la versión del motor): desde la 2, defensa que multiplica, fallos,
   * esquivas y las ventajas de la ficha. Solo el ladrón (`clockDuel`) juega aún las de la 1 con
   * Beta apagada; el resto de peleas de la v1 van a su copia congelada (`motor/v1/`).
   */
  protected rules = 2;
  /**
   * Por cuánto va multiplicada la vida de todos (R2, `VIDA` de `core/combat.ts`): lo que va por
   * partes de la vida (curas, escudos, levantadas) se divide por esto, para que pese lo mismo.
   */
  protected vida = 1;
  /** Segundos de verdad por cada segundo del reloj de la pelea (R2, `RITMO`): para los avisos. */
  protected ritmo = 1;
  /** Mientras dura la orden de reaccionar (aún con Auto encendido, ya cuenta como a mano). */
  private pulsa = false;
  /** Los enemigos que ya le han dado sus monedas al codicioso. */
  private pagados = new Set<string>();
  /** Lo que ha sacado cada codicioso de los que tumba (monedas; no en los asaltos). */
  readonly monedas: Record<string, number> = {};
  /** Lo que ha tumbado cada héroe (cada enemigo, una vez), para las gestas. */
  readonly mata: Record<string, Tumbados> = {};
  /** Algún enemigo ha dejado ardiendo a uno de los suyos (para «Quemado»). */
  protected ardio = false;
  private contados = new Set<string>();
  /** Dentro del efecto de un especial (rompe el congelado). */
  private enEspecial = false;

  /**
   * `orders`: las de una pelea ya jugada (se aplican en su paso). `auto`: sin jugador (las
   * órdenes solo vienen de `orders`); con él, igual, pero se le pueden dar en directo (`order`).
   */
  constructor(
    readonly units: U[],
    rng: Rng,
    orders: readonly O[],
    protected readonly auto: boolean,
    private dt = STEP,
  ) {
    this.rng = rng;
    this.pending = [...orders].sort((a, b) => a.step - b.step);
    for (const u of this.units) {
      if (foeDef(u.foe)) this.arm(u, u.phase ?? 0);
      if (con(u, 'escudo_de_escama_blanca'))
        u.barrier = Math.round(u.max * DESPIERTA.escudo_de_escama_blanca.n);
    }
  }

  abstract tick(): void;

  unit(id: string): U | undefined {
    return this.units.find((u) => u.id === id);
  }

  /** Orden del jugador para el paso de ahora (se guarda para repetirla). */
  order(o: OrderInput<O>): boolean {
    if (this.result) return false;
    const full = { ...o, step: this.step } as O;
    if (!this.apply(full)) return false;
    this.orders.push(full);
    return true;
  }

  /** Juega hasta el final (sin jugador, o repitiendo órdenes). */
  run(): R {
    while (!this.result) this.tick();
    return this.result!;
  }

  /** Si el jugador ha tocado a ese héroe (sus botones ya no los usa la IA). */
  touched(id: string): boolean {
    const u = this.unit(id);
    return u ? this.mano(u) : this.manual.has(id);
  }

  /**
   * Lo que puede hacer ahora un héroe con sus dos botones (para la interfaz): recargas, qué
   * intenciones pararía su respuesta y contra quién puede ir cada uno.
   */
  choices(id: string): HeroChoices {
    const u = this.unit(id);
    if (!u || u.side !== 'h') return {};
    const foes = alive(u) ? this.foesOf(u) : [];
    const held = this.quieto(u);
    const out: HeroChoices = {};
    // Su blanco (sin tocar nada: se puede mirar a cada paso sin cambiar la pelea).
    const marcado = u.target !== undefined ? foes.find((f) => f.id === u.target) : undefined;
    if (marcado)
      out.blanco = {
        id: marcado.id,
        tapado: !this.reach(u, foes, 'golpe').includes(marcado),
      };
    for (const r of [1, 2] as const) {
      const a = abilityOf(u, r);
      if (!a) continue;
      const ready = chargeOf(u, r) <= 0;
      const hay = foes.length > 0 && (ATAQUES[a].a !== 'caido' || !!this.levantable(u));
      const huye = this.huyendo(u);
      const maldito = !!u.ef?.maldito;
      const ok = ready && !held && !maldito && !huye && hay && (r === 1 || !u.aviso);
      out[r === 2 ? 'ataque2' : 'ataque'] = {
        id: a,
        ready: ok,
        charge: skillCharge(u, r),
        to: foes.map((f) => f.id),
        ...(ok
          ? {}
          : {
              why: held
                ? held
                : maldito
                  ? 'maldito'
                  : huye
                    ? 'huye'
                    : u.trampa === r
                      ? 'puesta'
                      : !ready
                        ? 'recarga'
                        : 'nadie',
            }),
      };
    }
    if (u.response) {
      // Desde 4c se puede pulsar siempre que esté lista (en falso, se gasta): `para`, si se enciende.
      const r = u.response;
      const ready = (u.rcharge ?? 0) <= 0;
      const para = alive(u) ? this.answerable(u, r).map((f) => f.id) : [];
      const to =
        alive(u) && RESPUESTAS[r].color === 'verde' ? this.enfermos(u).map((a) => a.id) : [];
      const ok = ready && !held && alive(u);
      out.respuesta = {
        id: r,
        ready: ok,
        charge: responseCharge(u),
        para,
        to,
        ...(ok ? {} : { why: held ? held : !ready ? 'recarga' : 'nadie' }),
      };
    }
    return out;
  }

  /** Si no puede hacer nada por lo que le ha hecho un enemigo, por qué. */
  private quieto(u: U): 'agarrado' | 'aturdido' | undefined {
    return (u.held ?? 0) > 0 ? 'agarrado' : u.ef?.aturdido ? 'aturdido' : undefined;
  }

  // ---------- Lo que pone cada pelea ----------

  /** Los enemigos que tiene delante (en pie). */
  protected abstract foesOf(u: U): U[];
  /** Los suyos que tiene al lado (en pie): a quién puede curar. */
  protected abstract alliesOf(u: U): U[];
  /** A quién pega un héroe que no tiene blanco (los de fuera, a uno cualquiera). */
  protected abstract heroPick(u: U, foes: U[]): U;
  /** Apunta lo que pasa en su registro. */
  protected abstract emit(e: FightEvent): void;

  /**
   * A cuáles de los que tiene delante (`foes`) alcanza con `move` (el golpe o un movimiento): con
   * las dos líneas (T4.4), el cuerpo a cuerpo y las cargas, solo a la primera línea (o a quien
   * esté fuera de la suya). Sin líneas, a todos (devuelve la misma lista).
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected reach(_u: U, foes: U[], _move: MoveId): U[] {
    return foes;
  }

  /**
   * Lo que avisa un especial de héroe antes de salir (s de verdad; 0, al momento). Desde 4b, en
   * las peleas del motor nuevo (`Combat`); el resto, como siempre.
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected avisoDe(_id: AbilityId): number {
    return 0;
  }

  /** Si está fuera de su línea (con las dos líneas; sin ellas, nunca). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected fuera(_u: U): boolean {
    return false;
  }

  /** Segundos entre golpe y golpe (con las dos líneas, el que sale y vuelve tarda más). */
  protected pace(u: U): number {
    return u.every;
  }

  /** Cuánto multiplica su golpe por donde pelea (la empalizada en el patio). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected boost(_u: U): number {
    return 1;
  }

  /**
   * Si su golpe entra crítico: los enemigos, a veces; los héroes, con el contraataque (que se mira
   * aparte, en `act`) o con un arma de crítico (`azar`; solo entonces se tira).
   */
  protected crit(u: U): boolean {
    if (u.side === 'h') return !!u.azar && this.rng.chance(u.azar);
    return this.rng.chance(CRIT);
  }

  /** Cae: se apunta, con su sobredaño (y cada pelea hace lo suyo). */
  protected downed(from: U, to: U): void {
    this.emit({ kind: 'down', from: from.id, to: to.id, over: to.over ?? 0 });
  }

  /** Uno nuevo de los suyos para quien invoca (sin caídos que levantar); sin él, nada. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected spawn(_u: U): U | undefined {
    return undefined;
  }

  /** Orden de ir a una sala: solo donde hay salas. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected moveTo(_u: U, _to: string): boolean {
    return false;
  }

  // ---------- Lo común ----------

  /** Las órdenes de una pelea ya jugada, en su paso (y cuentan como dadas, igual que en directo). */
  protected playOrders(): void {
    while (this.pending.length && this.pending[0]!.step <= this.step) {
      const o = this.pending.shift()!;
      if (this.apply(o)) this.orders.push(o);
    }
  }

  protected apply(o: O): boolean {
    if (o.kind === 'auto') {
      // Al volver a encenderlo, la IA lleva otra vez a todos.
      if (o.on) this.manual.clear();
      this.ia = o.on;
      return true;
    }
    const u = this.unit(o.who);
    if (!u || u.side !== 'h' || !alive(u)) return false;
    switch (o.kind) {
      case 'move':
        return this.moveTo(u, o.to);
      case 'target': {
        const to = this.unit(o.to);
        if (!to || to.side !== 'e' || !alive(to)) return false;
        u.target = to.id;
        this.ia = false;
        return true;
      }
      // Desde T3.2 no hay rombo de crítico ni «¡Cubríos!» (CB7): las sustituyen las respuestas.
      case 'crit':
      case 'cover':
        return false;
      case 'skill': {
        const r = o.r ?? 1;
        const a = abilityOf(u, r);
        if (!a || chargeOf(u, r) > 0 || this.quieto(u) || this.huyendo(u)) return false;
        // La segunda ranura espera a que salga lo que carga la otra.
        if (r === 2 && u.aviso) return false;
        const foes = this.foesOf(u);
        if (!foes.length || !this.puedeUsar(u, a)) return false;
        let to: U | undefined;
        if (o.to !== undefined) {
          to = foes.find((f) => f.id === o.to);
          if (!to) return false;
          u.target = to.id;
        }
        this.manual.add(u.id);
        this.ia = false;
        this.useSkill(u, to, r);
        return true;
      }
      case 'respond': {
        this.pulsa = true;
        const ok = this.respond(u, o.to);
        this.pulsa = false;
        if (!ok) return false;
        this.manual.add(u.id);
        this.ia = false;
        return true;
      }
      case 'cola': {
        // T4.5: en cola (o fuera de ella, si ya estaba). Cuenta como tocarle.
        const q = o.act === 'ataque' ? 'qAtaque' : o.act === 'ataque2' ? 'qAtaque2' : 'qRespuesta';
        const tiene =
          o.act === 'ataque' ? u.ability : o.act === 'ataque2' ? u.ability2 : u.response;
        if (!tiene) return false;
        if (u[q] !== undefined) u[q] = undefined;
        else u[q] = o.to ?? '';
        this.manual.add(u.id);
        this.ia = false;
        return true;
      }
    }
  }

  /** Lo que hace uno en pie en un paso: ataque, respuesta, movimientos y su golpe, a su ritmo. */
  protected act(u: U): void {
    if (u.dentro || u.bloque) return;
    const dt = this.dt;
    if (u.rasgos) this.vaRasgos(u, dt);
    if (u.taunt) u.taunt = Math.max(0, u.taunt - dt);
    if (u.bendito && (u.bendito.left -= dt) <= 0) u.bendito = undefined;
    if (u.marked) u.marked = Math.max(0, u.marked - dt);
    if (u.roto) u.roto = Math.max(0, u.roto - dt);
    if (u.ef) this.pasa(u, dt);
    if (u.piedras) this.graniza(u, dt);
    if (u.regen && alive(u)) u.regen = this.sana(u, u.regen);
    if (u.blind) u.blind = Math.max(0, u.blind - dt);
    if (u.dazzle) u.dazzle = Math.max(0, u.dazzle - dt);
    if (u.poison) u.poison = this.venom(u, u.poison);
    if (u.bleed && alive(u)) u.bleed = this.venom(u, u.bleed, this.fuera(u) ? 2 : 1);
    if (u.burn && alive(u)) {
      this.tic = true;
      u.burn = this.venom(u, u.burn);
      this.tic = false;
    }
    if (!alive(u)) return;
    if (u.barrierLeft !== undefined && (u.barrierLeft -= dt) <= 0) {
      u.barrier = 0;
      u.barrierLeft = undefined;
    }
    if (u.replica) this.replicando(u, dt);
    // Agarrado o aturdido mientras carga su especial (4b): lo pierde (la recarga sigue).
    if (u.aviso && ((u.held ?? 0) > 0 || (u.stun ?? 0) > 0)) this.pierde(u);
    // Agarrado: ni pega ni lanza nada mientras le dura. Aturdido (T3.2), igual.
    if (u.held && (u.held = Math.max(0, u.held - dt)) > 0) return;
    if (u.stun && (u.stun = Math.max(0, u.stun - dt)) > 0) return;
    u.frozen = undefined;
    // Aletargado: los primeros segundos, nada.
    if (this.tiene(u, 'aletargado') && (u.rs?.t ?? 0) <= MOMENTO.aletargado.s) return;
    // El cobarde que huye: ni pega ni lanza nada (su reacción, sí).
    const huye = this.huyendo(u);
    if (u.response !== undefined) {
      // La Mente también la recarga antes.
      if ((u.rcharge ?? 0) > 0) u.rcharge = Math.max(0, u.rcharge! - dt * (u.mind ?? 1));
      // En cola (T4.5): sale en cuanto puede.
      else if (u.qRespuesta !== undefined) {
        if (this.respond(u, this.queuedTo(u.qRespuesta), true)) u.qRespuesta = undefined;
      } else if (!this.mano(u)) this.aiRespuesta(u);
    }
    if (u.ability !== undefined) {
      // Su especial cargando (4b): al acabar el aviso, sale.
      if (u.aviso && (u.aviso.left -= dt) <= 1e-9) this.suelta(u);
      // La Mente (desde la v2) también la recarga antes.
      if ((u.charge ?? 0) > 0) {
        // (Con la Trampa puesta, no recarga hasta que alguien cae.)
        if (u.trampa !== 1) u.charge = Math.max(0, u.charge! - dt * recarga(u));
      } else if (!huye) {
        u.readyFor = (u.readyFor ?? 0) + dt;
        if (u.qAtaque !== undefined) this.queuedSkill(u, 1);
        else {
          const w = this.wantsSkill(u);
          if (w) this.useSkill(u, w === true ? undefined : w);
        }
      }
    }
    // El segundo especial (4d): igual, pero espera a que salga lo que carga el primero.
    if (u.ability2 !== undefined) {
      if ((u.charge2 ?? 0) > 0) {
        if (u.trampa !== 2) u.charge2 = Math.max(0, u.charge2! - dt * recarga(u));
      } else if (!u.aviso && !huye && alive(u)) {
        if (u.qAtaque2 !== undefined) this.queuedSkill(u, 2);
        else if (!this.mano(u) && this.quiereSegundo(u)) this.useSkill(u, undefined, 2);
      }
    }
    if (u.special !== undefined) this.special(u);
    if (u.slots) this.moves(u);
    if (!alive(u)) return;
    // Cargando su especial: quieto, sin golpes normales (4b).
    if (u.aviso || huye) return;
    // Arrastrado por la ola: hasta que vuelve a su sitio, no pega. Aterido, más lento.
    if (u.ef?.arrastre) return;
    u.cool -= dt * (u.ef?.aterido ? AREA.aterido.x : 1);
    if (u.cool > 0) return;
    u.cool += this.pace(u);
    const to = this.targetOf(u);
    if (!to) return;
    // Ciego (la Lanza de luz a los no muertos, 4b): no pega.
    if (u.blind) {
      this.emit({ kind: 'miss', from: u.id, to: to.id, dodge: false });
      return;
    }
    // El disparo de Paso atrás (4c): entra crítico y no falla.
    const counter = !!u.counter;
    u.counter = false;
    if (counter) delete u.ef?.pasoAtras;
    if (this.rules >= 2 && !counter) {
      // Falla (todos, a veces; más con un gafe en el grupo; nunca De lejos) o lo esquiva quien lo
      // recibe (su Destreza).
      const r = this.rng.next();
      const base = u.sure ? 0 : MISS + (u.miss ?? 0);
      const miss = base + rasgoSuma(u.rasgos, 'falla') + (u.dazzle ? DESLUMBRA : 0);
      // ¡Cuerpo a tierra! (4c): el grupo esquiva más.
      const agacha = to.ef?.agacha ? RESPUESTA.agacha : 0;
      if (r < miss + (to.dodge ?? 0) + agacha) {
        this.emit({ kind: 'miss', from: u.id, to: to.id, dodge: r >= miss });
        if (r >= miss && con(to, 'capa_elfica')) {
          to.counter = true;
          this.emit({ kind: 'despierta', from: to.id, id: 'capa_elfica' });
        }
        // El fallo es culpa del gafe: la palabra sale sobre él.
        if (u.miss && r >= MISS && r < base) {
          const gafe = this.units.find((h) => h.side === u.side && this.tiene(h, 'gafe'));
          if (gafe) this.emit({ kind: 'rasgo', from: gafe.id, rasgo: 'gafe' });
        }
        return;
      }
    }
    const medido = this.cuenta(u, 'medido', 1);
    const crit = counter || this.crit(u) || this.critRasgo(u, to) || medido;
    const mult = counter ? RESPUESTA.critico + (u.crit ?? 0) : crit ? CRIT_MULT : 1;
    const raw = u.atk * (u.golpe ?? 1) * this.boost(u) * (0.85 + this.rng.next() * 0.3) * mult;
    if (medido) this.emit({ kind: 'maestria', from: u.id, to: to.id, efecto: 'medido' });
    this.golpea(u, to, raw, crit, counter);
    if (u.despierta && crit && !counter && alive(u)) this.despierta(u, to, raw);
    if (con(to, 'capa_de_piel_de_ceniza')) this.ascuas(to, u);
    this.maestria(u, to, raw);
    // Área (la pasiva del mago): salpica a los demás que tiene delante.
    if (u.splash)
      for (const f of this.foesOf(u)) if (f !== to) this.golpea(u, f, raw * u.splash, false);
  }

  /** El golpe fuerte de siempre (montajes sin ficha) a todos: avisa antes y la IA se cubre a veces. */
  private special(u: U): void {
    const before = u.special!;
    u.special = before - this.dt;
    if (before > WARN && u.special <= WARN) {
      this.emit({ kind: 'warn', from: u.id });
      this.aiCover = this.rng.chance(AI_COVER);
    }
    if (u.special > 0) return;
    u.special = 9;
    const covered = this.aiCover;
    this.emit({ kind: 'special', from: u.id, covered });
    const raw = u.atk * 1.1 * (covered ? COVERED : 1);
    // El amuleto quita parte del golpe fuerte (`brace`, desde la v2).
    for (const h of this.foesOf(u)) this.hit(u, h, raw * (1 - (h.brace ?? 0)), false);
  }

  // ---------- Los movimientos de las fichas (T3.1, v2) ----------

  /** Pone en marcha los movimientos de su ficha para esa fase (0, los de serie). */
  private arm(u: U, phase: number): void {
    const def = foeDef(u.foe)!;
    const suyos = phase ? (def.fases?.[phase - 1]?.moves ?? []) : def.moves;
    const uses = u.mas ? [...suyos, u.mas] : suyos;
    u.phase = phase;
    u.intent = undefined;
    u.slots = uses.map((use) => {
      const m = moveOf(use);
      return { use, left: m.first ?? m.every, used: 0 };
    });
  }

  /**
   * Sus movimientos, cada uno a su recarga: al entrar en su aviso enseña la intención (y a quién va)
   * y al acabarse lo suelta. Uno a la vez: mientras avisa de uno, los demás esperan. Si no puede
   * (nadie a quien curar, nadie caído que levantar…), espera en el borde del aviso. Mientras avisa,
   * la IA de los de enfrente lo para a veces y tarde (T3.2).
   */
  private moves(u: U): void {
    const slots = u.slots!;
    for (let k = 0; k < slots.length; k++) {
      const s = slots[k]!;
      const mine = u.intent?.slot === k;
      if (u.intent && !mine) continue;
      const m = moveOf(s.use);
      if (!mine) {
        if (m.id === 'furia') {
          if (!s.used && u.hp <= u.max * m.power) {
            s.left = m.warn;
            this.begin(u, k, m);
          }
          continue;
        }
        const before = s.left;
        s.left = before - this.dt;
        if (before > m.warn && s.left <= m.warn) {
          if (!this.ready(u, s, m)) s.left = before;
          else this.begin(u, k, m);
        }
        continue;
      }
      s.left -= this.dt;
      u.intent!.left = Math.max(0, s.left);
      if (s.left > 0) {
        const ai = this.aiAnswer.get(u.id);
        if (ai && s.left <= ai.left && this.aiStops(u, ai.quien)) return;
        continue;
      }
      s.left = m.every;
      s.used++;
      // Desviar (4c): también para el siguiente tiro de ese enemigo.
      if (this.desviado(u, m)) continue;
      this.release(u, u.intent!, m);
      if (!alive(u)) return;
    }
  }

  /** Si puede empezar ese movimiento ahora. */
  private ready(u: U, s: MoveSlot, m: Move): boolean {
    // Silencio (4c): nada amarillo mientras le dura.
    if (m.family === 'amarillo' && u.ef?.silencio) return false;
    switch (m.id) {
      case 'barrido':
        return true;
      case 'cura':
        return this.alliesOf(u).some((a) => a.hp < a.max * HEAL_BELOW);
      case 'invocar':
        // Levanta a un caído o, si no hay, trae uno nuevo (hasta su tope).
        return (
          (m.max === undefined || s.used < m.max) &&
          (!!this.fallen(u) || (s.born ?? 0) < (m.tope ?? SUMMON_TOPE))
        );
      case 'barrera':
        return !u.barrier && this.foesOf(u).length > 0;
      case 'huir':
        return this.loot(u) > 0;
      case 'salto':
        return this.presas(u).length > 0;
      default:
        return this.foesOf(u).length > (PIDE_DOS.has(m.id) ? 1 : 0);
    }
  }

  /** Empieza a avisar: decide a quién va, lo enseña y si la IA de enfrente lo parará. */
  private begin(u: U, k: number, m: Move): void {
    const to = this.aimOf(u, m);
    // Si este quema (siempre o, la flecha encendida, a veces) se sabe ya al avisar.
    const quema = !!m.quema && (m.quema >= 1 || this.rng.chance(m.quema));
    const name = quema && m.name === 'flecha' ? 'flecha_encendida' : m.name;
    u.intent = {
      move: m.id,
      ...(name ? { name } : {}),
      ...(quema ? { quema } : {}),
      to: to.map((x) => x.id),
      left: u.slots![k]!.left,
      warn: m.warn,
      slot: k,
    };
    this.emit({
      kind: 'intent',
      from: u.id,
      move: m.id,
      to: u.intent.to,
      warn: m.warn,
      ...(name ? { name } : {}),
    });
    // IA justa (principio 3): cada intención tiene su tirada, la pare luego el jugador o no.
    if (m.family !== 'negro') this.aiTira(u, m);
  }

  /**
   * El abanico (4d): cada héroe de enfrente que la pararía tira su reflejo; de los que llegan, el
   * que antes. Se decide al avisar (`aiAnswer`); al llegar el momento, `aiStops`.
   */
  private aiTira(e: U, m: Move): void {
    this.aiAnswer.delete(e.id);
    let best: { left: number; quien: string } | undefined;
    for (const h of this.units) {
      if (h.side === e.side || !alive(h) || !h.response || this.mano(h)) continue;
      if (!this.quiereParar(h, m.id)) continue;
      const p = this.reflejoCon(h);
      if (!this.rng.chance(p)) continue;
      const pasa = momento(p, this.rng.next());
      const left = Math.max(IA_HEROES.tarde, m.warn * (1 - pasa));
      if (!best || left > best.left) best = { left, quien: h.id };
    }
    if (best) this.aiAnswer.set(e.id, best);
  }

  /** Si sus tácticas le piden parar ese movimiento con su reacción. */
  private quiereParar(h: U, move: MoveId): boolean {
    return this.tacticsOf(h).some(
      (t) =>
        t.usa === 'respuesta' &&
        t.cuando.si === 'intencion' &&
        (!t.cuando.mov || t.cuando.mov === move),
    );
  }

  /** A quién apunta un movimiento (los de enfrente o los suyos); vacío, a todos o a sí mismo. */
  private aimOf(u: U, m: Move): U[] {
    // La carga que atraviesa va a los de detrás (sin nadie allí, como las demás).
    if (m.atraviesa) {
      const foes = this.visibles(u, this.deLinea(u, 'detras'));
      if (foes.length) return [this.rng.pick(this.libres(u, foes))];
    }
    // (La piara va a por todos: se apuntan uno a uno, que su color es de los de esquivar.)
    if (m.id === 'piara') return this.foesOf(u);
    const aim = m.aim;
    const low = (xs: U[]) =>
      xs.reduce<U | undefined>((a, b) => (!a || b.hp / b.max < a.hp / a.max ? b : a), undefined);
    switch (aim) {
      case 'todos':
        return [];
      case 'yo':
        return [u];
      case 'aliado': {
        const a = low(this.alliesOf(u));
        return a ? [a] : [];
      }
      case 'delante':
      case 'detras':
        return this.deLinea(u, aim);
      case 'blanco': {
        const to = this.targetOf(u);
        return to ? [to] : [];
      }
      case 'debil': {
        const to = low(this.libres(u, this.visibles(u, this.reach(u, this.foesOf(u), m.id))));
        return to ? [to] : [];
      }
      case 'atras': {
        let foes = this.presas(u);
        // (Por debajo llega a cualquiera: si no hay nadie detrás, a los de delante.)
        if (m.id === 'tunel') {
          if (!foes.length) foes = this.visibles(u, this.foesOf(u));
          foes = this.libres(u, foes);
        }
        return foes.length ? [this.rng.pick(foes)] : [];
      }
      case 'lejos': {
        const foes = this.libres(u, this.visibles(u, this.reach(u, this.foesOf(u), m.id)));
        const far = foes.filter((f) => f.ranged);
        const to = low(far.length ? far : foes);
        return to ? [to] : [];
      }
    }
  }

  /** Los de enfrente de una línea (sin líneas, o si no hay nadie en ella, todos). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected deLinea(u: U, _cual: 'delante' | 'detras'): U[] {
    return this.foesOf(u);
  }

  /** Le prende fuego; si ya ardía más (la Flecha incendiaria antes que la Bola), sigue con eso. */
  private prende(u: U, d: Dot, brasas?: true): void {
    if (u.burn && u.burn.dmg >= d.dmg) return;
    u.burn = d;
    // (En la escena, en segundos de verdad.)
    const s = d.left * this.ritmo;
    this.emit({ kind: 'arde', from: d.from, to: u.id, s, ...(brasas ? { brasas } : {}) });
  }

  /** Lo quema un ataque de área: `golpe` veces el suyo en `s` segundos de verdad. */
  private abrasa(u: U, h: U, golpe: number, s: number, brasas?: true): void {
    if (!alive(h) || h.ef?.inmuneVerde) return;
    const dmg = u.atk * golpe * (1 - (h.brace ?? 0));
    const cada = AREA.cada / this.ritmo;
    this.prende(h, { ...this.dot(u, h, 'burn', dmg, s / this.ritmo), cada }, brasas);
    this.ardio = true;
  }

  /**
   * Un ataque de área (el `barrido` y los que llevan su nombre): el golpe a cada uno (el Amparo quita
   * parte, `brace`) y lo propio de cada cual (`MoveUse`: brasas, lo que deja, piedras o lluvia).
   */
  private area(u: U, xs: U[], m: Move, i: Intent): void {
    // (Puede no quedar nadie a quien dar: el último, dentro de un bloque de hielo.)
    if (!xs.length) return;
    const atk = u.atk * m.power;
    if (m.llueve) {
      for (const h of xs) this.abrasa(u, h, m.power, AREA.lluvia.s);
      return;
    }
    if (m.piedras) {
      const { primera, cada } = AREA.piedras;
      u.piedras = Array.from({ length: m.piedras }, (_, k) => {
        const to = this.rng.pick(xs).id;
        const s = primera + k * cada;
        this.emit({ kind: 'piedra', from: u.id, to, s });
        return { left: s / this.ritmo, to, raw: atk };
      });
      return;
    }
    const antes = new Map(xs.map((h) => [h, h.hp]));
    for (const h of xs) this.pega(u, h, atk * (1 - (h.brace ?? 0)), i);
    const dados = xs.filter((h) => alive(h) && h.hp < antes.get(h)!);
    if (!dados.length) return;
    if (m.brasas) this.abrasa(u, this.rng.pick(dados), AREA.brasas.golpe, AREA.brasas.s, true);
    if (m.deja) {
      const { s } = AREA[m.deja];
      const lleva = m.deja === 'arrastre' ? this.deLinea(u, 'delante') : dados;
      for (const h of dados)
        if (lleva.includes(h)) {
          this.pon(h, m.deja, s / this.ritmo);
          this.emit({ kind: 'deja', from: u.id, to: h.id, que: m.deja, s });
        }
    }
  }

  /** Van cayendo las piedras del granizo (si quien lo soltó cae, no caen más). */
  private graniza(u: U, dt: number): void {
    for (const p of u.piedras!) {
      p.left -= dt;
      const h = p.left <= 1e-9 ? this.unit(p.to) : undefined;
      if (!h || !alive(h)) continue;
      this.suelto = true;
      this.hit(u, h, p.raw * (1 - (h.brace ?? 0)), false);
      this.suelto = false;
    }
    u.piedras = u.piedras!.filter((p) => p.left > 1e-9);
    if (!u.piedras.length) u.piedras = undefined;
  }

  /** El golpe de un movimiento; si quema y le entra, le deja ardiendo (`QUEMA`). */
  protected pega(u: U, h: U, raw: number, i: Intent): void {
    const antes = h.hp;
    this.hit(u, h, raw, false);
    // Antídoto (4c): inmune a lo verde un rato.
    if (!i.quema || h.hp >= antes || !alive(h) || h.ef?.inmuneVerde) return;
    this.prende(h, this.dot(u, h, 'burn', u.atk * QUEMA.golpe, QUEMA.s));
    this.ardio = true;
  }

  /** Lo suelta: lo que hace cada movimiento. */
  private release(u: U, i: Intent, m: Move): void {
    u.intent = undefined;
    // El blanco que avisó, si sigue delante; si no, otro como él.
    const foes = this.foesOf(u);
    let to = i.to.map((id) => this.unit(id)).filter((x): x is U => !!x && alive(x));
    if (m.aim !== 'todos' && m.aim !== 'yo' && m.aim !== 'aliado') {
      const near = m.atraviesa ? foes : this.reach(u, foes, m.id);
      to = to.filter((x) => near.includes(x));
    }
    if (!to.length && m.aim !== 'todos') to = this.aimOf(u, m);
    this.emit({
      kind: 'unleash',
      from: u.id,
      move: m.id,
      to: to.map((x) => x.id),
      ...(i.name ? { name: i.name } : {}),
    });
    const atk = u.atk * m.power;
    switch (m.id) {
      case 'barrido':
        // El golpe fuerte a todos (sin «¡Cubríos!» desde T3.2: lo para el Escudo arcano).
        this.emit({ kind: 'special', from: u.id, covered: false });
        this.area(u, m.aim === 'todos' ? foes : to, m, i);
        break;
      case 'carga':
        // El que carga pisa la Trampa, si hay una puesta: no llega.
        if (this.pisa(u)) break;
        for (const h of to) this.pega(u, h, atk, i);
        break;
      case 'tiro':
        for (const h of to) this.pega(u, h, atk, i);
        break;
      case 'salto':
        for (const h of to) this.cuela(u, h, atk, i);
        break;
      case 'tunel':
        for (const h of to) this.vaPorAbajo(u, h, atk, i);
        break;
      case 'conjuro':
        for (const h of to) this.hit(u, h, atk * (1 - (h.brace ?? 0)), false);
        break;
      case 'pisoton':
        for (const h of to) {
          this.hit(u, h, atk * (1 - (h.brace ?? 0)), false);
          if (!alive(h) || h.ef?.inmuneMorado) continue;
          const s = (m.lasts ?? 0) * rasgoMult(h.rasgos, 'aturde');
          h.stun = Math.max(h.stun ?? 0, s);
          this.pon(h, 'aturdido', s);
          this.queda(u, h, 'aturdido', s);
        }
        break;
      case 'maldicion':
        for (const h of to) {
          this.hit(u, h, atk * (1 - (h.brace ?? 0)), false);
          if (!alive(h) || h.ef?.inmuneMorado) continue;
          if (h.aviso) this.pierde(h);
          this.pon(h, 'maldito', m.lasts ?? 0);
          this.queda(u, h, 'maldito', m.lasts ?? 0);
        }
        break;
      case 'desgarro':
        for (const h of to) {
          const antes = h.hp;
          this.hit(u, h, atk, false);
          // (Si no entra, o con el Antídoto, no sangra.)
          if (!alive(h) || h.hp >= antes || h.ef?.inmuneVerde) continue;
          h.bleed = this.dot(u, h, 'bleed', u.atk * QUE_SANGRA, m.lasts ?? 0);
          this.queda(u, h, 'sangra', h.bleed.left);
        }
        break;
      case 'agarre':
        for (const h of to) {
          this.hit(u, h, atk, false);
          // Liberar (4c): inmune a lo morado un rato.
          if (alive(h) && !h.ef?.inmuneMorado)
            h.held = (m.lasts ?? 0) * rasgoMult(h.rasgos, 'agarre');
        }
        break;
      case 'veneno':
        // Antídoto (4c): inmune a lo verde un rato.
        for (const h of to)
          if (!h.ef?.inmuneVerde)
            h.poison = this.dot(u, h, 'poison', atk * (1 - (h.brace ?? 0)), m.lasts ?? 1);
        break;
      case 'cura':
        for (const a of to) {
          const amount = Math.round((a.max * m.power) / this.vida);
          const dealt = Math.min(a.max - a.hp, amount);
          a.hp = Math.min(a.max, a.hp + amount);
          this.emit({ kind: 'heal', from: u.id, to: a.id, amount, dealt });
        }
        break;
      case 'invocar': {
        // Si hay uno de los suyos caído, lo levanta (el mismo); si no, trae uno nuevo.
        const f = this.fallen(u);
        if (f) {
          f.hp = Math.max(1, Math.round((f.max * m.power) / this.vida));
          f.over = undefined;
          f.target = undefined;
          this.emit({ kind: 'summon', from: u.id, to: f.id });
          break;
        }
        const s = u.slots![i.slot!]!;
        if ((s.born ?? 0) >= (m.tope ?? SUMMON_TOPE)) break;
        const n = this.spawn(u);
        if (!n) break;
        s.born = (s.born ?? 0) + 1;
        this.units.push(n);
        if (foeDef(n.foe)) this.arm(n, 0);
        this.emit({ kind: 'summon', from: u.id, to: n.id, nuevo: true });
        break;
      }
      case 'barrera':
        u.barrier = Math.round((u.max * m.power) / this.vida);
        u.barrierLeft = m.lasts ?? 0;
        break;
      case 'huir':
        this.flee(u);
        break;
      case 'furia':
        u.fury = true;
        u.atk *= FURY_ATK;
        u.every *= FURY_EVERY;
        break;
      case 'golpe':
        break;
      default:
        this.golpeRevancha(u, m.id === 'calla' ? foes : to, m, i);
    }
  }

  /** Los golpes de las revanchas: cada pelea que los tenga (`Combat`). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected golpeRevancha(_u: U, _to: U[], _m: Move, _i: Intent): void {}

  /** Apunta lo que deja un golpe, para verlo (`s`: del reloj de la pelea). */
  protected queda(u: U, h: U, que: Deja, s: number, vida?: number): void {
    this.emit({
      kind: 'deja',
      from: u.id,
      to: h.id,
      que,
      s: s * this.ritmo,
      ...(vida ? { vida } : {}),
    });
  }

  /** De los que puede elegir para un movimiento, a los que no apunta ya otro de los suyos. */
  protected libres(_u: U, foes: U[]): U[] {
    return foes;
  }

  /** Sobre quiénes puede saltar un acechador: los de lejos; con las dos líneas, los de la segunda. */
  protected presas(u: U): U[] {
    const foes = this.visibles(u, this.foesOf(u));
    const lejos = foes.filter((f) => f.ranged);
    return lejos.length ? lejos : foes;
  }

  /** El salto del acechador: aquí, el golpe y nada más; con las dos líneas, se cuela (`Combat`). */
  protected cuela(u: U, to: U, raw: number, i: Intent): void {
    this.pega(u, to, raw, i);
  }

  /** Bajo tierra: aquí, el golpe y nada más; con las dos líneas, va y vuelve (`Combat`). */
  protected vaPorAbajo(u: U, to: U, raw: number, i: Intent): void {
    this.pega(u, to, raw, i);
  }

  /** Si vale la pena ponerla: con la Trampa que espera, si alguno salta o carga (la IA). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected cazaria(_id: AbilityId): boolean {
    return true;
  }

  /** Deja puesta la Trampa (con las dos líneas; sin ellas, no: hace lo suyo al momento). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected ponTrampa(_u: U, _id: AbilityId): boolean {
    return false;
  }

  /** Quienes tienen una Trampa puesta contra `u` (en el asalto, los de su sala). */
  protected tramperos(u: U): U[] {
    return this.units.filter((h) => h.side !== u.side && h.trampa);
  }

  /** Si hay una Trampa puesta contra `u`, cae: el golpe, clavado, y a recargar. */
  protected pisa(u: U): boolean {
    const de = this.tramperos(u)[0];
    if (!de) return false;
    de.trampa = undefined;
    this.emit({ kind: 'cepo', from: de.id, to: u.id, s: ATAQUES.trampa.stun ?? 0 });
    this.enEspecial = true;
    this.muerde(de, u, 'trampa');
    this.enEspecial = false;
    return true;
  }

  /** El golpe y el aturdido de un especial, fuera de su lanzamiento (la Trampa al cerrarse). */
  private muerde(u: U, f: U, id: AbilityId): void {
    const k = ATAQUES[id];
    const mind = (u.mind ?? 1) * this.mej(u, id) * rasgoMult(u.rasgos, 'especial');
    if (k.golpe) this.hit(u, f, u.atk * k.golpe * mind, false);
    if (k.stun && alive(f)) f.stun = Math.max(f.stun ?? 0, k.stun * rasgoMult(f.rasgos, 'aturde'));
  }

  /** El veneno quita lo suyo poco a poco (sin defensa), a puntos enteros. */
  /**
   * Lo que quita en este paso lo que va poco a poco (veneno, sangre o fuego; `x`: más deprisa) y lo
   * que queda (nada, si se acabó).
   */
  private venom(u: U, p: Dot, x = 1): Dot | undefined {
    const dt = Math.min(this.dt * x, p.left);
    p.acc += (p.dmg * dt) / Math.max(dt, p.left);
    p.dmg -= (p.dmg * dt) / Math.max(dt, p.left);
    p.left -= dt;
    p.va = (p.va ?? 0) + dt;
    const n = p.va + 1e-9 >= (p.cada ?? 0) ? Math.floor(p.acc + 1e-9) : 0;
    if (n >= 1 || p.left <= 1e-9) {
      p.va = 0;
      const amount = Math.max(n, p.left <= 1e-9 ? Math.round(p.acc) : 0);
      p.acc -= amount;
      if (amount > 0) {
        p.hecho = (p.hecho ?? 0) + amount;
        this.wound(this.unit(p.from) ?? u, u, amount, false);
      }
    }
    return p.left <= 1e-9 ? undefined : p;
  }

  /** Lo que cura en este paso lo que regenera (las Hierbas) y lo que queda. */
  private sana(u: U, p: Dot): Dot | undefined {
    const dt = Math.min(this.dt, p.left);
    const x = (p.dmg * dt) / Math.max(dt, p.left);
    p.acc += x;
    p.dmg -= x;
    p.left -= dt;
    const n = Math.floor(p.acc + 1e-9);
    if (n >= 1 || p.left <= 1e-9) {
      const amount = Math.max(n, p.left <= 1e-9 ? Math.round(p.acc) : 0);
      p.acc -= amount;
      if (amount > 0) this.cura(this.unit(p.from) ?? u, u, amount);
    }
    return p.left <= 1e-9 ? undefined : p;
  }

  /** Cura `amount` puntos (sin pasar de su vida entera) y lo apunta. */
  private cura(from: U, to: U, amount: number): void {
    const dealt = Math.min(to.max - to.hp, amount);
    to.hp = Math.min(to.max, to.hp + amount);
    this.emit({ kind: 'heal', from: from.id, to: to.id, amount, dealt });
  }

  /** Lo que cura una reacción: `parte` de su vida entera (con la Mente y la pasiva Cura). */
  private curaParte(from: U, to: U, parte: number): void {
    if (!alive(to)) return;
    const x = this.cuidados(from, to);
    const n = Math.round((to.max * parte * (from.mind ?? 1) * (from.care ?? 1) * x) / this.vida);
    this.cura(from, to, Math.max(1, n));
  }

  /** Pasa el tiempo de lo que dejan las reacciones (4c). */
  private pasa(u: U, dt: number): void {
    const ef = u.ef!;
    for (const k of Object.keys(ef) as EfectoR3[]) {
      const v = (ef[k] ?? 0) - dt;
      if (v > 1e-9) ef[k] = v;
      else {
        delete ef[k];
        if (k === 'provocado') u.provocadoPor = undefined;
        if (k === 'desvia') u.desviaPor = undefined;
        if (k === 'pasoAtras') u.counter = false;
      }
    }
  }

  /** Le pone lo que deja una reacción (`s` segundos; si ya lo tenía, lo que más dure). */
  protected pon(u: U, k: EfectoR3, s: number): void {
    u.ef = { ...u.ef, [k]: Math.max(u.ef?.[k] ?? 0, s) };
  }

  /** Los que no están ocultos (el Escapista): si todos lo están, todos. */
  protected visibles(u: U, xs: U[]): U[] {
    if (u.side !== 'e') return xs;
    const v = xs.filter((x) => !x.ef?.oculto);
    return v.length ? v : xs;
  }

  /** Uno de los suyos que ha caído (y no se ha ido), para levantarlo. */
  private fallen(u: U): U | undefined {
    return this.units.find((f) => f.side === u.side && f !== u && f.hp <= 0 && !f.gone && f.foe);
  }

  // ---------- Los rasgos (`core/rasgos.ts`) ----------

  private tiene(u: U, id: TraitId): boolean {
    return !!u.rasgos?.includes(id);
  }

  private estado(u: U): EstadoRasgos {
    return (u.rs ??= { t: 0, hechos: [] });
  }

  /** Salta un rasgo: se apunta para su palabra y su destello. */
  private salta(u: U, rasgo: TraitId, s?: number): void {
    this.emit({ kind: 'rasgo', from: u.id, rasgo, ...(s ? { s } : {}) });
  }

  /** La primera vez en la pelea (y lo apunta); las demás, no. */
  private estrena(u: U, rasgo: TraitId): boolean {
    const r = this.estado(u);
    if (!this.tiene(u, rasgo) || r.hechos.includes(rasgo)) return false;
    r.hechos.push(rasgo);
    return true;
  }

  /** El cobarde que se ha retirado: atrás, sin pegar, unos segundos. */
  protected huyendo(u: U): boolean {
    return (u.rs?.huye ?? 0) > 0;
  }

  /** Se retira (con las dos líneas, deja su puesto). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected retira(_u: U): void {}

  /** Si está solo en su línea (sin líneas, si no tiene a nadie al lado). */
  protected solo(u: U): boolean {
    return this.alliesOf(u).every((a) => a === u);
  }

  /** Si pelea en la cámara del tesoro, y si la pelea es en casa (los asaltos). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected enCamara(_u: U): boolean {
    return false;
  }
  protected readonly enCasa: boolean = false;

  /** Pasa el tiempo de sus rasgos y saltan los de empezar y los de quedarse con poca vida. */
  private vaRasgos(u: U, dt: number): void {
    const s = dt * this.ritmo;
    const r = this.estado(u);
    if (!r.t) {
      if (
        this.tiene(u, 'supersticioso') &&
        this.units.some((f) => f.side !== u.side && foeDef(f.foe)?.kin === 'muerto')
      ) {
        u.cool += MOMENTO.supersticioso.s / this.ritmo;
        this.salta(u, 'supersticioso', MOMENTO.supersticioso.s);
      }
      if (this.tiene(u, 'bebedor')) {
        if (this.rng.chance(0.5)) r.resaca = true;
        this.emit({
          kind: 'rasgo',
          from: u.id,
          rasgo: 'bebedor',
          ...(r.resaca ? { mal: true } : {}),
        });
      }
      for (const id of ['fanfarron', 'aletargado'] as const)
        if (this.tiene(u, id)) this.salta(u, id, MOMENTO[id].s);
    }
    const antes = r.t;
    r.t += s;
    for (const k of ['huye', 'cubre', 'aguanta', 'envidia'] as const)
      if (r[k]) r[k] = Math.max(0, r[k] - s);
    // Al fanfarrón se le acaba la función: los que iban a por él eligen otra vez.
    const f = MOMENTO.fanfarron.s;
    if (antes < f && r.t >= f && this.tiene(u, 'fanfarron'))
      for (const e of this.units) if (e.side !== u.side && e.target === u.id) e.target = undefined;
    if (r.rencor === undefined || !alive(u)) return;
    const vida = u.hp / u.max;
    if (vida < MOMENTO.temerario.bajo && this.estrena(u, 'temerario')) this.salta(u, 'temerario');
    if (vida < MOMENTO.quejica.bajo && this.estrena(u, 'quejica')) {
      this.salta(u, 'quejica');
      for (const e of this.units)
        if (e.side !== u.side && alive(e) && e.target !== u.id && this.foesOf(e).includes(u))
          if (this.rng.chance(MOMENTO.quejica.cambia)) e.target = u.id;
    }
    if (vida < MOMENTO.superviviente.bajo && this.estrena(u, 'superviviente')) {
      r.aguanta = MOMENTO.superviviente.s;
      this.salta(u, 'superviviente', r.aguanta);
    }
    // Huye si puede (ni agarrado ni aturdido) y si queda alguien detrás de quien ponerse.
    if (
      vida < MOMENTO.cobarde.bajo &&
      !u.held &&
      !u.stun &&
      this.alliesOf(u).some((a) => a !== u) &&
      this.estrena(u, 'cobarde')
    ) {
      r.huye = MOMENTO.cobarde.s;
      if (u.aviso) this.pierde(u);
      this.retira(u);
      this.salta(u, 'cobarde', r.huye);
    }
  }

  /** Lo que mueven los rasgos cuando cae uno: los suyos se crecen, saca sus monedas… */
  private caeRasgos(from: U, to: U): void {
    if (to.side === 'h') {
      if (this.estrena(to, 'velo')) this.estado(to).velo = MOMENTO.velo.s;
      if (to.worker) return;
      for (const a of this.alliesOf(to))
        if (a !== to && alive(a) && this.estrena(a, 'leal')) this.salta(a, 'leal');
      return;
    }
    if (from.side !== 'h') return;
    this.apunta(from, to);
    if (this.tiene(from, 'sanguinario') && alive(from) && from.hp < from.max)
      this.cura(from, from, Math.max(1, Math.round(from.max * MOMENTO.sanguinario.vida)));
    if (this.tiene(from, 'codicioso') && !this.enCasa && !this.pagados.has(to.id)) {
      this.pagados.add(to.id);
      const oro = MOMENTO.codicioso.oro;
      this.monedas[from.id] = (this.monedas[from.id] ?? 0) + oro;
      this.emit({ kind: 'rasgo', from: from.id, rasgo: 'codicioso', oro });
    }
    for (const a of this.alliesOf(from))
      if (a !== from && alive(a) && this.tiene(a, 'envidioso')) {
        this.estado(a).envidia = MOMENTO.envidioso.s;
        this.salta(a, 'envidioso', MOMENTO.envidioso.s);
      }
  }

  /** Apunta a quién ha tumbado (bestias, jefes y, en los asaltos, bandidos). */
  private apunta(from: U, to: U): void {
    if (from.worker || this.contados.has(to.id)) return;
    this.contados.add(to.id);
    const fd = foeDef(to.foe);
    const k: (keyof Tumbados)[] = [
      ...(fd?.kin === 'bestia' ? ['bestia' as const] : []),
      ...(this.enCasa ? ['bandido' as const] : []),
      ...(fd?.fases?.length ? ['jefe' as const] : []),
    ];
    if (!k.length) return;
    const m = (this.mata[from.id] ??= {});
    for (const x of k) m[x] = (m[x] ?? 0) + 1;
  }

  /** Los caídos que vuelven del velo (cada paso, lo llama la pelea; `ya`: se acaba, que se levante). */
  protected vuelven(ya = false): void {
    for (const u of this.units) {
      const r = u.rs;
      if (!r?.velo) continue;
      r.velo = alive(u) ? 0 : Math.max(0, r.velo - this.dt * this.ritmo);
      if (alive(u) || (r.velo > 0 && !ya)) continue;
      r.velo = 0;
      u.hp = Math.max(1, Math.round(u.max * MOMENTO.velo.vida));
      u.over = undefined;
      u.target = undefined;
      this.levantado(u);
      this.emit({ kind: 'raise', from: u.id, to: u.id, amount: u.hp });
      this.salta(u, 'velo');
    }
  }

  /** Se ha levantado del velo (cada pelea hace lo suyo). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected levantado(_u: U): void {}

  /** Si va a levantarse (la pelea no se ha perdido aún). */
  protected volvera(u: U): boolean {
    return (u.rs?.velo ?? 0) > 0;
  }

  /** Lo que suman sus rasgos al reflejo con esa reacción (puntos; negativo, resta). */
  private reflejoMas(u: U, r: RespuestaId): number {
    if (!u.rasgos) return 0;
    const { color, quien } = RESPUESTAS[r];
    let x = 0;
    for (const id of u.rasgos) {
      const k = RASGOS_PELEA[id];
      x += (k?.reflejo ?? 0) + (k?.color?.[color] ?? 0) + (k?.quien?.[quien] ?? 0);
    }
    if (quien === 'grupo' && u.hermano !== undefined) {
      const h = this.unit(u.hermano);
      if (h && h.side === u.side && alive(h)) x += MOMENTO.hermano.reflejo;
    }
    return x;
  }

  /** Su reflejo con Auto (`reflejoDe`), con lo que ponen sus rasgos. */
  private reflejoCon(u: U): number {
    const p = u.reflejo ?? IA_HEROES.responde;
    if (!u.rasgos || !u.response) return p;
    const x = this.reflejoMas(u, u.response);
    return x ? Math.max(0.05, Math.min(REFLEJO_TOPE, p + x)) : p;
  }

  /** Lo que multiplican sus rasgos el golpe contra ese. */
  private golpeRasgos(u: U, to: U): number {
    const r = this.estado(u);
    const vida = u.hp / u.max;
    const fd = foeDef(to.foe);
    const jefe = !!fd?.fases?.length;
    let x = jefe ? rasgoMult(u.rasgos, 'jefe') : 1;
    for (const id of u.rasgos!) {
      if (fd) x *= RASGOS_PELEA[id]?.contra?.[fd.kin] ?? 1;
      switch (id) {
        case 'codicioso':
          if (this.loot(to) > 0 || this.enCamara(u)) x *= MOMENTO.codicioso.golpe;
          break;
        case 'bebedor':
          x *= r.resaca ? MOMENTO.bebedor.resaca : MOMENTO.bebedor.bien;
          break;
        case 'leal':
          if (r.hechos.includes('leal')) x *= MOMENTO.leal.golpe;
          break;
        case 'arrogante':
          if (jefe || this.foesOf(u).every((f) => f.hp <= to.hp)) x *= MOMENTO.arrogante.golpe;
          break;
        case 'rencoroso':
          if (r.rencor === to.id) x *= MOMENTO.rencoroso.golpe;
          break;
        case 'solitario':
          x *= this.solo(u) ? MOMENTO.solitario.solo : MOMENTO.solitario.juntos;
          break;
        case 'temerario':
          if (vida < MOMENTO.temerario.bajo) x *= MOMENTO.temerario.golpe;
          break;
        case 'compasivo':
          if (to.hp < to.max * MOMENTO.compasivo.bajo) x *= MOMENTO.compasivo.golpe;
          break;
        case 'envidioso':
          if (r.envidia) x *= MOMENTO.envidioso.golpe;
          break;
      }
    }
    return x;
  }

  /** La defensa que le ponen (o quitan) ahora sus rasgos. */
  private defensaRasgos(u: U): number {
    if (!u.rasgos) return 0;
    const r = u.rs;
    let x = this.enCasa ? rasgoSuma(u.rasgos, 'enCasa') : 0;
    if (r?.cubre) x += MOMENTO.protector.defensa;
    if (r?.aguanta) x += MOMENTO.superviviente.defensa;
    if (this.tiene(u, 'fanfarron') && (r?.t ?? 0) < MOMENTO.fanfarron.s)
      x += MOMENTO.fanfarron.defensa;
    if (this.tiene(u, 'temerario') && u.hp < u.max * MOMENTO.temerario.bajo)
      x += MOMENTO.temerario.defensa;
    return x;
  }

  /** Los críticos de sus golpes normales por sus rasgos (sin ellos, ni se tira). */
  private critRasgo(u: U, to: U): boolean {
    if (!u.rasgos) return false;
    let p = rasgoSuma(u.rasgos, 'critico');
    if (this.tiene(u, 'calculador') && (to.stun || to.held || to.poison || to.bleed))
      p += MOMENTO.calculador.critico;
    return p > 0 && this.rng.chance(p);
  }

  /** Lo que pesa uno cuando un enemigo elige blanco (1, lo normal). */
  private pesoRasgos(e: U, f: U): number {
    if (!f.rasgos) return 1;
    const kin = foeDef(e.foe)?.kin;
    let x = rasgoMult(f.rasgos, 'peso');
    if (kin) for (const id of f.rasgos) x *= RASGOS_PELEA[id]?.pesoDe?.[kin] ?? 1;
    if (this.tiene(f, 'fanfarron') && (f.rs?.t ?? 0) < MOMENTO.fanfarron.s)
      x *= MOMENTO.fanfarron.peso;
    if (this.tiene(f, 'quejica') && f.hp < f.max * MOMENTO.quejica.bajo) x *= MOMENTO.quejica.peso;
    return x;
  }

  /** Lo que multiplican las curas los rasgos de quien cura y de quien la recibe. */
  private cuidados(from: U, to: U): number {
    return rasgoMult(from.rasgos, 'cuida') * rasgoMult(to.rasgos, 'recibe');
  }

  /** Un veneno, sangrado o quemadura, con lo que cambian los rasgos de los dos. */
  private dot(from: U, to: U, k: 'poison' | 'bleed' | 'burn', dmg: number, left: number): Dot {
    const dura = rasgoMult(to.rasgos, 'verdeDura');
    let x = rasgoMult(to.rasgos, 'verde') * dura;
    if (k === 'burn') x *= rasgoMult(to.rasgos, 'quema') * rasgoMult(from.rasgos, 'incendia');
    return { dmg: dmg * x, left: left * dura, from: from.id, acc: 0 };
  }

  /** Lo que lleva encima (el botín de un bandido): sin él no huye. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected loot(_u: U): number {
    return 0;
  }

  /** Se escabulle (huir con botín): deja la pelea. Cada pelea hace lo suyo (el asalto, el oro). */
  protected flee(u: U): void {
    u.gone = true;
    u.intent = undefined;
    this.emit({ kind: 'flee', from: u.id });
  }

  /**
   * Se va sin soltar lo que avisaba (el cabecilla que sale de la sala): lo deja para la próxima
   * pelea, a un segundo de avisar otra vez.
   */
  protected postpone(u: U): void {
    if (u.special !== undefined && u.special <= WARN) u.special = WARN + 1;
    const i = u.intent;
    if (!i) return;
    const s = u.slots![i.slot!]!;
    s.left = moveOf(s.use).warn + 1;
    u.intent = undefined;
  }

  /** Si entra en otra fase con la vida que le queda (los jefes). */
  private phaseUp(u: U, def: FoeDef): void {
    const fases = def.fases ?? [];
    let k = u.phase ?? 0;
    while (k < fases.length && u.hp > 0 && u.hp <= u.max * fases[k]!.at) k++;
    if (k === (u.phase ?? 0)) return;
    this.arm(u, k);
    this.emit({ kind: 'phase', from: u.id, phase: k });
  }

  // ---------- Las reacciones de los héroes (T3.2; por color desde 4c) ----------

  /**
   * Los enemigos que tiene delante con una intención que su reacción para ahora (la más próxima
   * primero; `to`, solo ese): la de su color, y según quién puede (`RESPUESTAS[r].quien`): las de
   * apartarse, solo lo que va contra él; las de cubrir, lo que va contra cualquiera de los suyos; las
   * amarillas, al que se prepara. Arremeter, solo a los que alcanza (llegar atrás es cosa del
   * pícaro). Huir con botín no tiene color: lo para el Tiro certero (regla del ladrón).
   */
  private answerable(u: U, r: RespuestaId, to?: string): U[] {
    const R = RESPUESTAS[r];
    const foes = r === 'arremeter' ? this.reach(u, this.foesOf(u), 'golpe') : this.foesOf(u);
    return foes
      .filter((e) => {
        const i = e.intent;
        if (!i || (to !== undefined && e.id !== to)) return false;
        if (!stops(r, i.move)) return false;
        if (MOVES[i.move].family === 'botin') return true;
        if (R.quien === 'el') return i.to.includes(u.id);
        if (R.quien === 'grupo')
          return i.to.length
            ? i.to.some((id) => this.unit(id)?.side === u.side)
            : MOVES[i.move].aim === 'todos';
        return true;
      })
      .sort((a, b) => a.intent!.left - b.intent!.left);
  }

  /**
   * Usa su reacción: para la intención de un enemigo (`to` o la más próxima). Sin ninguna, las
   * verdes quitan lo verde que ya tenga el grupo; si no, se gasta en falso (4c, pregunta 4), salvo
   * en cola (`cola`: espera a que haya algo). Devuelve si la usó.
   */
  private respond(u: U, toId?: string, cola = false): boolean {
    const r = u.response;
    if (!r || (u.rcharge ?? 0) > 0 || this.quieto(u)) return false;
    const e = this.answerable(u, r, toId)[0];
    if (e) {
      this.answer(u, r, e);
      return true;
    }
    if (this.limpia(u, r)) return true;
    if (cola) return false;
    this.spend(u, r);
    this.emit({ kind: 'fallo', from: u.id, response: r });
    return true;
  }

  /** Los suyos con algo verde encima (veneno, sangre, fuego). */
  private enfermos(u: U): U[] {
    return this.alliesOf(u).filter((a) => verdes.some((k) => a[k]));
  }

  /**
   * Una verde sin nada que parar (4c, pregunta 5): quita lo verde que ya tenga el grupo (Purificar
   * cura además lo que había hecho). Devuelve si lo hizo.
   */
  private limpia(u: U, r: RespuestaId): boolean {
    if (RESPUESTAS[r].color !== 'verde') return false;
    const sick = this.enfermos(u);
    if (!sick.length) return false;
    this.spend(u, r, sick.length === 1 ? sick[0] : undefined);
    this.quitaVerde(u, sick, r === 'purificar');
    return true;
  }

  /** Les quita lo verde y, con `sana`, les cura lo que había hecho. */
  private quitaVerde(u: U, xs: U[], sana: boolean): void {
    for (const a of xs) {
      let hecho = 0;
      for (const k of verdes) {
        hecho += a[k]?.hecho ?? 0;
        a[k] = undefined;
      }
      this.emit({ kind: 'purge', from: u.id, to: a.id });
      if (sana && hecho > 0) this.cura(u, a, Math.round(hecho));
    }
  }

  /** Gasta la reacción (recarga) y lo apunta. */
  private spend(u: U, r: RespuestaId, to?: U): void {
    // Sin Auto (o en su mano), el reflejo de sus rasgos cambia lo que tarda en volver a tenerla.
    const mano = this.pulsa || this.mano(u);
    const every = RESPUESTAS[r].every * (mano ? 1 - this.reflejoMas(u, r) : 1);
    u.rcharge = this.recarga(u, r, every);
    this.emit({ kind: 'respond', from: u.id, response: r, ...(to ? { to: to.id } : {}) });
  }

  /**
   * Para a tiempo: rompe la intención de `e` (no la suelta, vuelve a su recarga y se tambalea) y da
   * el extra de su reacción (`extra`).
   */
  private answer(u: U, r: RespuestaId, e: U): void {
    const i = e.intent!;
    const s = e.slots![i.slot!]!;
    const m = moveOf(s.use);
    this.spend(u, r, e);
    const stun =
      r === 'arremeter' || r === 'romper'
        ? RESPUESTA.aturde
        : r === 'contrahechizo'
          ? Math.min(m.lasts ?? RESPUESTA.devuelveMax, RESPUESTA.devuelveMax)
          : RESPUESTA.tambalea;
    this.broken(u, e, i.move, r, stun);
    s.left = m.every;
    this.extra(u, r, e, i, m);
    if (this.tiene(u, 'protector') && RESPUESTAS[r].quien === 'grupo') {
      this.estado(u).cubre = MOMENTO.protector.s;
      this.salta(u, 'protector', MOMENTO.protector.s);
    }
  }

  /** La intención de `e`, rota por `u`: no la suelta y queda aturdido `stun` s. */
  private broken(
    u: U,
    e: U,
    move: MoveId,
    by: RespuestaId | 'punalada' | 'bola',
    stun = RESPUESTA.tambalea,
  ): void {
    e.intent = undefined;
    e.stun = Math.max(e.stun ?? 0, stun);
    this.aiAnswer.delete(e.id);
    const fam = MOVES[move].family;
    this.emit({
      kind: 'answer',
      from: u.id,
      to: e.id,
      move,
      by,
      stun,
      ...(fam !== 'golpe' && fam !== 'botin' ? { color: fam } : {}),
    });
  }

  /** El extra de cada reacción al parar (4c; cifras en `RESPUESTA`). */
  private extra(u: U, r: RespuestaId, e: U, i: Intent, m: Move): void {
    const mind = u.mind ?? 1;
    // Lo que iba a pegar y a quién (el de los suyos al que iba; si no, él).
    const golpe = e.atk * m.power;
    const blanco =
      i.to.map((id) => this.unit(id)).find((x): x is U => !!x && x.side === u.side && alive(x)) ??
      u;
    switch (r) {
      case 'interponerse':
        this.hit(u, e, golpe * RESPUESTA.devuelve * this.mej(u, r), false);
        return;
      case 'muro_llamas':
        // 4d: el que cargaba se quema.
        this.prende(
          e,
          this.dot(
            u,
            e,
            'burn',
            u.atk * RESPUESTA.llamas * mind * this.mej(u, r),
            RESPUESTA.llamasS,
          ),
        );
        return;
      case 'esquivar':
        this.hit(u, e, u.atk * (RESPUESTA.critico + (u.crit ?? 0)) * mind, true, true);
        return;
      case 'escudo_fe':
        this.curaParte(u, blanco, RESPUESTA.cura);
        return;
      case 'paso_atras':
        u.counter = true;
        this.pon(u, 'pasoAtras', RESPUESTA.pasoAtras);
        return;
      case 'desviar':
        this.pon(e, 'desvia', RESPUESTA.desvia);
        e.desviaPor = u.id;
        return;
      case 'rodar':
        if (u.ability)
          u.charge = Math.max(0, (u.charge ?? 0) - ABILITIES[u.ability].every * RESPUESTA.rodar);
        return;
      case 'parpadeo': {
        // El tiro sigue de largo y da a otro de los suyos.
        const otro = this.foesOf(u).find((f) => f !== e);
        if (otro) this.hit(e, otro, golpe, false);
        return;
      }
      case 'al_vuelo':
        this.hit(u, e, golpe, false);
        return;
      case 'muro':
        this.pon(e, 'provocado', RESPUESTA.provoca);
        e.provocadoPor = u.id;
        return;
      case 'escudo_arcano':
        if (u.ability)
          u.charge = Math.max(
            0,
            (u.charge ?? 0) - RESPUESTA.arcano * this.mej(u, r) * this.foesOf(e).length,
          );
        return;
      case 'egida':
        for (const a of this.alliesOf(u)) this.curaParte(u, a, RESPUESTA.curaTodos);
        return;
      case 'cuerpo_tierra':
        for (const a of this.alliesOf(u)) this.pon(a, 'agacha', RESPUESTA.agachaS);
        return;
      case 'purificar':
        this.quitaVerde(u, this.enfermos(u), true);
        return;
      case 'antidoto':
        this.pon(blanco, 'inmuneVerde', RESPUESTA.inmune);
        return;
      case 'hierbas':
        blanco.regen = {
          dmg:
            (blanco.max *
              RESPUESTA.hierbas *
              RESPUESTA.hierbasS *
              mind *
              this.cuidados(u, blanco)) /
            this.vida,
          left: RESPUESTA.hierbasS,
          from: u.id,
          acc: 0,
        };
        return;
      case 'sudor_frio':
        this.pon(u, 'furor', RESPUESTA.furorS);
        return;
      case 'escapista':
        this.pon(u, 'oculto', RESPUESTA.oculto);
        return;
      case 'liberar':
        this.pon(blanco, 'inmuneMorado', RESPUESTA.inmune);
        return;
      case 'tiro_certero':
        this.shoot(u, e);
        return;
      case 'disipar':
        e.barrier = 0;
        e.barrierLeft = undefined;
        return;
      case 'silencio':
        this.pon(e, 'silencio', RESPUESTA.silencio);
        return;
      case 'zancadilla': {
        const antes = e.hp;
        this.hit(u, e, u.atk * RESPUESTA.roba * mind, false);
        const robado = antes - e.hp;
        if (robado > 0 && alive(u)) this.cura(u, u, robado);
        return;
      }
      // Arremeter, Romper ataduras y Contrahechizo: su extra es el aturdido (`answer`).
      default:
        return;
    }
  }

  /**
   * Desviar (4c): el siguiente tiro (naranja) de ese enemigo, si llega mientras le dura, tampoco
   * sale. Devuelve si lo paró.
   */
  private desviado(e: U, m: Move): boolean {
    if (m.family !== 'naranja' || !e.ef?.desvia) return false;
    const h = e.desviaPor ? this.unit(e.desviaPor) : undefined;
    delete e.ef.desvia;
    e.desviaPor = undefined;
    if (!h || !alive(h)) return false;
    this.broken(h, e, m.id, 'desviar');
    return true;
  }

  /** El Tiro certero: pega y marca (el marcado recibe más un rato). */
  private shoot(u: U, to: U): void {
    to.marked = RESPUESTA.markFor;
    this.emit({ kind: 'mark', from: u.id, to: to.id });
    const m = this.mej(u, 'tiro_certero');
    this.hit(u, to, u.atk * RESPUESTA.shot * (u.mind ?? 1) * m, false);
  }

  /**
   * Un ataque que también para (T3.2; 4c, pregunta 6): la Puñalada, lo amarillo; la Bola de fuego,
   * la barrera (la que tiene puesta y la que avisa). Cuenta como parar (sale el «¡Parado!»).
   */
  private strikeBack(u: U, e: U, by: 'punalada' | 'bola'): void {
    const i = e.intent;
    if (i && strikes(by, i.move)) {
      const s = e.slots![i.slot!]!;
      s.left = moveOf(s.use).every;
      this.broken(u, e, i.move, by);
    } else if (by === 'bola' && e.barrier) {
      e.barrier = 0;
      e.barrierLeft = undefined;
      this.broken(u, e, 'barrera', by);
    }
  }

  // ---------- La IA de los héroes (tácticas, CB9) ----------

  /** Sus tácticas: las suyas o las de serie de su clase (sin respuesta, las de antes). */
  private tacticsOf(u: U): readonly Tactica[] {
    if (u.tactics) return u.tactics;
    if (u.response) return TACTICAS[claseDe(u.response)];
    return u.ability === 'curar'
      ? [{ usa: 'ataque', cuando: { si: 'aliado_bajo', bajo: 0.6 } }]
      : [{ usa: 'ataque', cuando: { si: 'listo' } }];
  }

  /**
   * Si se cumple una condición de sus tácticas (T4.5): `true`, o contra quién (el jefe que tiene
   * delante; el que avisa de algo que su ataque corta). La intención de la reacción va aparte
   * (`aiStops`: a veces y tarde).
   */
  private holds(u: U, t: Tactica): boolean | U {
    const c = t.cuando;
    switch (c.si) {
      case 'listo':
        return true;
      case 'aliado_bajo':
        return this.alliesOf(u).some((h) => h.hp < h.max * c.bajo);
      case 'yo_bajo':
        return u.hp < u.max * c.bajo;
      case 'jefe':
        return this.foesOf(u).find((f) => !!foeDef(f.foe)?.fases?.length) ?? false;
      case 'enemigos':
        return this.foesOf(u).length >= c.n;
      case 'delante':
        // En el frente cuenta como delante (el cuerpo a cuerpo que se ha acercado, R1).
        return ((u.away ?? 0) > 0 ? 0 : (u.row ?? 0)) === 0;
      case 'intencion': {
        // Solo el ataque (la respuesta, en `aiStops`): la Puñalada y la Bola, contra lo que paran.
        const by = u.ability;
        if (t.usa !== 'ataque' || (by !== 'punalada' && by !== 'bola') || !u.response) return false;
        return (
          this.foesOf(u).find(
            (f) => !!f.intent && strikes(by, f.intent.move) && (!c.mov || f.intent.move === c.mov),
          ) ?? false
        );
      }
    }
  }

  /** Contra quién va lo que está en cola (si sigue en pie; si no, el de siempre). */
  private queuedTo(id: string): string | undefined {
    const to = id ? this.unit(id) : undefined;
    return to && alive(to) ? id : undefined;
  }

  /** El ataque en cola (T4.5): sale en cuanto hay alguien delante. */
  private queuedSkill(u: U, r: Ranura): void {
    const foes = this.foesOf(u);
    if (!foes.length || !this.puedeUsar(u, abilityOf(u, r)!)) return;
    const q = r === 2 ? 'qAtaque2' : 'qAtaque';
    const id = this.queuedTo(u[q]!);
    const to = id !== undefined ? foes.find((f) => f.id === id) : undefined;
    if (to) u.target = to.id;
    u[q] = undefined;
    this.useSkill(u, to, r);
  }

  /**
   * Si puede lanzar ese especial ahora (además de recarga y enemigos delante): Levantar, solo con
   * alguien caído.
   */
  private puedeUsar(u: U, a: AbilityId): boolean {
    if (u.ef?.maldito) return false;
    return ATAQUES[a].a !== 'caido' || !!this.levantable(u);
  }

  /**
   * La IA con el segundo especial (4d): las reglas de serie de lo que es (los que cuidan, si alguno
   * de los suyos baja; Levantar, con alguien caído; los demás, en cuanto esté listo). Las tácticas
   * a mano son del primero.
   */
  private quiereSegundo(u: U): boolean {
    const a = u.ability2!;
    if (!this.foesOf(u).length || !this.puedeUsar(u, a)) return false;
    const k = ATAQUES[a];
    if (k.cura || k.barrera) return this.alliesOf(u).some((h) => h.hp < h.max * CUIDA_BAJO);
    return true;
  }

  /**
   * La IA para la intención de `e` (tarde: ya decidió al avisar que lo haría): con el primero de
   * enfrente que no has tocado, con la respuesta lista y que lo tenga en sus tácticas (con `mov`,
   * solo ese movimiento).
   */
  private aiStops(e: U, primero?: string): boolean {
    const move = e.intent?.move;
    if (!move) return false;
    // El que llegó en la tirada, primero; si ya no puede, el siguiente que pueda.
    const hs = [...this.units].sort((a, b) => +(b.id === primero) - +(a.id === primero));
    for (const h of hs) {
      if (h.side === e.side || !alive(h) || !h.response || (h.rcharge ?? 0) > 0) continue;
      if ((h.held ?? 0) > 0 || (h.stun ?? 0) > 0 || this.mano(h)) continue;
      if (!this.quiereParar(h, move)) continue;
      if (!this.answerable(h, h.response, e.id).length) continue;
      this.answer(h, h.response, e);
      return true;
    }
    return false;
  }

  /**
   * La IA con su reacción lista, por sus tácticas de arriba abajo: desde 4c, sin nada que parar
   * solo usa las verdes, para quitar lo verde que ya tenga el grupo (nunca en falso). Parar
   * intenciones va aparte (`aiStops`).
   */
  private aiRespuesta(u: U): void {
    for (const t of this.tacticsOf(u)) {
      if (t.usa !== 'respuesta' || t.cuando.si === 'intencion') continue;
      if (this.holds(u, t) && this.limpia(u, u.response!)) return;
    }
  }

  /** Si la IA lanza su ataque (por sus tácticas, de arriba abajo) y contra quién. */
  private wantsSkill(u: U): boolean | U {
    // Si el jugador ya ha tocado a ese héroe, sus botones solo los usa él (CB4, §6).
    if (this.mano(u)) return false;
    // Sin tocar: sus tácticas (las de serie: curar solo si hace falta; lo demás, en cuanto se
    // puede).
    if (!this.puedeUsar(u, u.ability!) || !this.cazaria(u.ability!)) return false;
    for (const t of this.tacticsOf(u)) {
      if (t.usa !== 'ataque') continue;
      const w = this.holds(u, t);
      if (w) return w;
    }
    return false;
  }

  /**
   * Lanza su especial: la recarga empieza ya (4b, pregunta 2) y, si avisa, se queda cargándolo
   * (`aviso`) y sale al acabar (`suelta`); si no, sale ahora.
   */
  private useSkill(u: U, at?: U, r: Ranura = 1): void {
    const id = abilityOf(u, r)!;
    // La recarga (con su mejora, algo menos).
    const every = this.recarga(u, id, ABILITIES[id].every);
    if (r === 2) u.charge2 = every;
    else {
      u.charge = every;
      u.readyFor = 0;
    }
    const warn = this.avisoDe(id) * rasgoMult(u.rasgos, 'aviso');
    if (warn > 0) {
      const to = this.aQuien(u, id, at ?? this.targetOf(u));
      u.aviso = {
        left: warn / this.ritmo,
        ...(at ? { to: at.id } : {}),
        ...(r === 2 ? { r } : {}),
      };
      this.emit({ kind: 'carga', from: u.id, skill: id, warn, ...(to ? { to: to.id } : {}) });
      this.replican(u, id, u.aviso.left);
      return;
    }
    this.efecto(u, at, id);
  }

  /** Los jefes que responden: el primer enemigo que para ese color y la tiene lista tira su suerte. */
  private replican(u: U, id: AbilityId, warn: number): void {
    const color = COLOR_ESPECIAL[id as AtaqueId];
    if (!color) return;
    const e = this.foesOf(u).find(
      (x) =>
        x.replica?.colores.includes(color) &&
        !((x.replicaCarga ?? 0) > 0) &&
        !x.replicaA &&
        // Cargando lo suyo no está a lo nuestro: es el momento de soltar el especial.
        !x.intent &&
        !x.stun &&
        !x.held,
    );
    if (!e || !this.rng.chance(e.replica!.p)) return;
    e.replicaA = { id: u.id, left: warn * 0.6, color };
    this.emit({ kind: 'replica', from: e.id, to: u.id, color, listo: warn * 0.6 * this.ritmo });
  }

  /** Los jefes que responden: su recarga y, llegado el momento, para el especial (aturdido o agarrado, no). */
  private replicando(e: U, dt: number): void {
    if (e.replicaCarga) e.replicaCarga = Math.max(0, e.replicaCarga - dt);
    const a = e.replicaA;
    if (!a) return;
    if (e.stun || e.held) {
      e.replicaA = undefined;
      return;
    }
    if ((a.left -= dt) > 0) return;
    e.replicaA = undefined;
    const h = this.unit(a.id);
    if (!h?.aviso || !alive(h)) return;
    e.replicaCarga = e.replica!.every;
    this.pierde(h);
    const s = e.replica!.stun;
    h.stun = Math.max(h.stun ?? 0, s);
    this.pon(h, 'aturdido', s);
    this.queda(e, h, 'aturdido', s);
    this.emit({ kind: 'replica', from: e.id, to: h.id, color: a.color });
  }

  private recarga(u: U, id: AbilityId | RespuestaId, every: number): number {
    return recargaDe(u, id, every);
  }

  private mej(u: U, id: AbilityId | RespuestaId): number {
    return mejoraDe(u, id);
  }

  /** El triángulo de las armas entre los dos (solo el golpe normal). */
  private golpea(u: U, to: U, raw: number, crit: boolean, counter = false): void {
    const v = ventaja(u.tipo ?? tipoDe(u.foe), to.tipo ?? tipoDe(to.foe));
    this.vent = v > 1 ? 1 : v < 1 ? -1 : undefined;
    this.hit(u, to, raw * v, crit, counter);
    this.vent = undefined;
  }

  /**
   * Cuenta un golpe para la maestría de su arma y dice si toca: uno de cada `cada` (el último o,
   * con `en`, ese). Solo si tiene ese efecto.
   */
  private cuenta(u: U, e: EfectoId, en = 0): boolean {
    if (u.efecto !== e) return false;
    u.cuenta = (u.cuenta ?? 0) + 1;
    return u.cuenta % EFECTOS[e].cada === en;
  }

  /** El más tocado de los suyos. */
  private tocado(u: U): U | undefined {
    return [...this.alliesOf(u)].sort((x, y) => x.hp / x.max - y.hp / y.max)[0];
  }

  /**
   * Tras un golpe normal que entra crítico por azar (no el de un contraataque, que si no se
   * encadenaría): lo que hace su legendaria despierta (`DESPIERTA`).
   */
  private despierta(u: U, to: U, raw: number): void {
    const g = u.atk * (u.golpe ?? 1);
    const otro = this.foesOf(u).find((f) => f !== to && alive(f));
    // Si ha caído, a otro.
    const a = alive(to) ? to : otro;
    const D = DESPIERTA;
    for (const id of u.despierta!) {
      if (!DE_CRITICO.has(id)) continue;
      const dice = () => this.emit({ kind: 'despierta', from: u.id, id });
      if (id === 'hoja_de_vadoverde') {
        dice();
        u.cool *= 1 - D[id].n;
        continue;
      }
      if (id === 'hacha_de_guerra_runica') {
        if (!this.rng.chance(D[id].n)) continue;
        dice();
        u.counter = true;
        continue;
      }
      if (id === 'amen') {
        const s = this.tocado(u);
        if (!s || s.hp >= s.max) continue;
        dice();
        this.cura(u, s, Math.max(1, Math.round(g * D[id].n)));
        continue;
      }
      if (!a || (id === 'la_ultima_palabra' && a.hp >= a.max / 2)) continue;
      dice();
      switch (id) {
        case 'mandoble_de_hierronegro':
          a.roto = Math.max(a.roto ?? 0, D[id].s);
          break;
        case 'la_ultima_palabra':
          this.golpea(u, a, raw * D[id].n, false);
          break;
        case 'colmillo_de_vibora':
          a.poison = this.dot(u, a, 'poison', (g * D[id].n) / D[id].s, D[id].s);
          break;
        case 'partecumbres':
          for (const f of this.foesOf(u)) this.golpea(u, f, raw * D[id].n, false);
          break;
        case 'la_penitente':
          a.stun = Math.max(a.stun ?? 0, D[id].s * rasgoMult(a.rasgos, 'aturde'));
          break;
        case 'arco_de_la_luna_vieja':
          a.marked = Math.max(a.marked ?? 0, D[id].s);
          break;
        case 'arco_de_los_dos_vientos':
        case 'varita_de_la_abuela_tormenta':
          this.golpea(u, otro ?? a, raw * (otro ? D[id].n : D[id].solo), false);
          break;
        case 'baculo_del_primer_invierno':
          a.stun = Math.max(a.stun ?? 0, D[id].s * rasgoMult(a.rasgos, 'aturde'));
          a.frozen = true;
          break;
        case 'baculo_de_ceniza':
          this.prende(a, this.dot(u, a, 'burn', (g * D[id].n) / D[id].s, D[id].s));
          break;
        case 'cetro_de_la_reina':
          this.pon(a, 'flojo', D[id].s);
          break;
      }
    }
  }

  /** La capa de piel de ceniza: uno de cada dos golpes de cerca prende a quien pega. */
  private ascuas(to: U, de: U): void {
    if (!alive(de) || !cuerpoACuerpo(de)) return;
    to.ascuas = (to.ascuas ?? 0) + 1;
    const { n, s } = DESPIERTA.capa_de_piel_de_ceniza;
    if (to.ascuas % 2 === 0)
      this.prende(de, this.dot(to, de, 'burn', (to.atk * (to.golpe ?? 1) * n) / s, s));
  }

  /** Tras un golpe normal: el efecto de la maestría de quien pega y el contraataque de quien recibe. */
  private maestria(u: U, to: U, raw: number): void {
    const salta = (de: U, a: U, s?: number) =>
      this.emit({
        kind: 'maestria',
        from: de.id,
        to: a.id,
        efecto: de.efecto!,
        ...(s ? { s } : {}),
      });
    const fuera = to.stun || to.held || to.aviso || this.huyendo(to);
    // (Solo cuentan los golpes cuerpo a cuerpo: a quien pega de lejos no le llega.)
    if (alive(to) && alive(u) && !fuera && cuerpoACuerpo(u) && this.cuenta(to, 'contraataque')) {
      salta(to, u);
      this.golpea(to, u, to.atk * (to.golpe ?? 1) * EFECTOS.contraataque.golpe!, false);
    }
    const id = u.efecto;
    if (!id || id === 'contraataque' || id === 'medido' || !alive(u) || !this.cuenta(u, id)) return;
    const { golpe = 0, s = 0 } = EFECTOS[id];
    const g = u.atk * (u.golpe ?? 1) * golpe;
    if (id === 'cura') {
      const a = [...this.alliesOf(u)].sort((x, y) => x.hp / x.max - y.hp / y.max)[0];
      if (!a || a.hp >= a.max) return;
      salta(u, a);
      this.cura(u, a, Math.max(1, Math.round(g)));
      return;
    }
    if (id === 'rebote') {
      const otro = this.foesOf(u).find((f) => f !== to && alive(f));
      const a = otro ?? (alive(to) ? to : undefined);
      if (!a) return;
      salta(u, a);
      this.golpea(u, a, raw * golpe * (otro ? 1 : 0.5), false);
      return;
    }
    if (!alive(to)) return;
    salta(u, to, s);
    switch (id) {
      case 'doble':
        this.golpea(u, to, raw * golpe, false);
        break;
      case 'sangra':
        to.bleed = this.dot(u, to, 'bleed', g / s, s);
        break;
      case 'veneno':
        to.poison = this.dot(u, to, 'poison', g / s, s);
        break;
      case 'brasa':
        to.burn = this.dot(u, to, 'burn', g / s, s);
        this.emit({ kind: 'arde', from: u.id, to: to.id, s: to.burn.left });
        break;
      case 'aturde':
        to.stun = Math.max(to.stun ?? 0, s * rasgoMult(to.rasgos, 'aturde'));
        break;
      case 'rompe':
        to.roto = Math.max(to.roto ?? 0, s);
        break;
      case 'deslumbra':
        to.dazzle = Math.max(to.dazzle ?? 0, s);
        break;
      case 'marca':
        to.marked = Math.max(to.marked ?? 0, s);
        break;
    }
  }

  private vent: 1 | -1 | undefined;
  /** Lo que quita ahora es la quemadura (`quema`). */
  private tic = false;
  /** El golpe de ahora es una piedra del granizo (`suelta`). */
  protected suelto = false;

  /** A quién va un especial (para el visor): el más tocado de los suyos (Curar, Barrera) o `to`. */
  private aQuien(u: U, id: AbilityId, to: U | undefined): U | undefined {
    const a = ATAQUES[id].a;
    if (a === 'suyo_bajo')
      return [...this.alliesOf(u)].sort((x, y) => x.hp / x.max - y.hp / y.max)[0];
    if (a === 'atras') return this.atras(u) ?? to;
    if (a === 'caido') return this.levantable(u);
    return to;
  }

  /** El de más atrás de los que tiene delante (el Cuchillo arrojadizo). */
  private atras(u: U): U | undefined {
    const foes = this.foesOf(u);
    return [...foes].sort((a, b) => (b.row ?? 0) - (a.row ?? 0))[0];
  }

  /** Acaba el aviso: sale contra quien iba (si sigue delante; si no, contra su blanco). */
  private suelta(u: U): void {
    const { to: id, r } = u.aviso!;
    u.aviso = undefined;
    const to = id ? this.foesOf(u).find((f) => f.id === id) : undefined;
    this.efecto(u, to, abilityOf(u, r ?? 1)!);
  }

  /** Le aturden, le agarran o cae mientras carga: lo pierde (la recarga sigue; 4b, pregunta 3). */
  protected pierde(u: U): void {
    const r = u.aviso?.r ?? 1;
    u.aviso = undefined;
    this.emit({ kind: 'lost', from: u.id, skill: abilityOf(u, r)! });
  }

  /** Lo que hace el especial al salir. */
  private efecto(u: U, at: U | undefined, id: AbilityId): void {
    const to = at ?? this.targetOf(u);
    const low = this.aQuien(u, id, to);
    this.emit({ kind: 'skill', from: u.id, skill: id, ...(low ? { to: low.id } : {}) });
    if (con(u, 'corona_del_rey_ahogado')) {
      const a = this.tocado(u);
      if (a) this.curaParte(u, a, DESPIERTA.corona_del_rey_ahogado.n);
    }
    this.enEspecial = true;
    try {
      this.efectoDe(u, id, to);
    } finally {
      this.enEspecial = false;
    }
    if (this.tiene(u, 'asmatico')) {
      u.cool += MOMENTO.asmatico.s / this.ritmo;
      this.salta(u, 'asmatico', MOMENTO.asmatico.s);
    }
  }

  /**
   * El catálogo común (4d): junta las piezas del especial (`ATAQUES`). Por cada uno al que va:
   * corta, pega (las veces que toque, si sigue en pie) y deja lo suyo (aturdido, marca, veneno…).
   */
  private efectoDe(u: U, id: AbilityId, to: U | undefined): void {
    const k = ATAQUES[id];
    // La Mente (desde la v2) da más peso a habilidades y curas; la mejora del árbol (4d), a lo que
    // hace (golpe, lo que deja, cura y barrera).
    const mind = (u.mind ?? 1) * this.mej(u, id) * rasgoMult(u.rasgos, 'especial');
    if (k.provoca) u.taunt = k.provoca;
    if (k.espera && this.ponTrampa(u, id)) return;
    for (const f of this.blancos(u, k.a, to)) {
      if (k.levanta) {
        f.hp = Math.max(1, Math.round(f.max * k.levanta * this.mej(u, id)));
        f.over = undefined;
        f.target = undefined;
        this.emit({ kind: 'raise', from: u.id, to: f.id, amount: f.hp });
        continue;
      }
      if (k.cura) {
        const cuida = (u.care ?? 1) * this.cuidados(u, f);
        const amount = Math.round((f.max * k.cura * mind * cuida) / this.vida);
        const dealt = Math.min(f.max - f.hp, amount);
        f.hp = Math.min(f.max, f.hp + amount);
        this.emit({ kind: 'heal', from: u.id, to: f.id, amount, dealt });
      }
      if (k.barrera) {
        const x = mind * rasgoMult(u.rasgos, 'cuida');
        f.barrier = Math.round((f.max * k.barrera * x) / this.vida);
        f.barrierLeft = k.lasts ?? 6;
      }
      if (k.bendice && u.side === f.side && alive(f))
        f.bendito = {
          def: k.bendice * mind * rasgoMult(u.rasgos, 'cuida'),
          left: k.lasts ?? 6,
        };
      if (u.side === f.side) continue;
      // Remata al que está tocado (T3.2; se mira antes de cortar y pegar).
      const low = k.remata && this.rules >= 2 && u.response && f.hp < f.max * REMATA_BAJO;
      if (k.corta && u.response) this.strikeBack(u, f, id as 'punalada' | 'bola');
      if (k.golpe) {
        const muerto = k.muertos && foeDef(f.foe)?.kin === 'muerto' ? k.muertos : 1;
        // Certera: si el blanco está pegando a otro, crítico seguro.
        const certera = !!k.certera && !!f.target && f.target !== u.id;
        const golpe =
          u.atk * k.golpe * mind * (low ? REMATA : 1) * muerto * (certera ? CRIT_MULT : 1);
        for (let i = 0; i < (k.veces ?? 1) && alive(f); i++) this.hit(u, f, golpe, certera);
        // El Rayo: si lo tumba, salta al siguiente en pie.
        if (k.salta && !alive(f)) {
          const otro = this.foesOf(u).find((o) => o !== f);
          if (otro) this.hit(u, otro, u.atk * k.golpe * k.salta * mind, false);
        }
      }
      if (!alive(f)) continue;
      if (k.stun) {
        // Aturdido: ni pega ni avanza lo suyo (su intención espera).
        const s = (u.escudo && k.stunEscudo) || k.stun;
        f.stun = Math.max(f.stun ?? 0, s * rasgoMult(f.rasgos, 'aturde'));
        if (k.congela) f.frozen = true;
      }
      if (k.marca) {
        f.marked = RESPUESTA.markFor;
        this.emit({ kind: 'mark', from: u.id, to: f.id });
      }
      if (k.deja) {
        const d = this.dot(u, f, k.deja, u.atk * (k.dot ?? 0) * mind, k.lasts ?? 6);
        if (k.deja === 'burn') this.prende(f, d);
        else f[k.deja] = d;
      }
      if (k.ciega && foeDef(f.foe)?.kin === 'muerto') f.blind = Math.max(f.blind ?? 0, k.ciega);
      if (k.deslumbra) f.dazzle = Math.max(f.dazzle ?? 0, k.lasts ?? 0);
    }
  }

  /** A quiénes va un especial (`Apunta` en `core/clases.ts`). */
  private blancos(u: U, a: Apunta, to: U | undefined): U[] {
    switch (a) {
      case 'uno':
        return to ? [to] : [];
      case 'todos':
        return this.foesOf(u);
      case 'alcance':
        return this.reach(u, this.foesOf(u), 'golpe');
      case 'atras': {
        const f = this.atras(u) ?? to;
        return f ? [f] : [];
      }
      case 'suyo_bajo': {
        const low = this.alliesOf(u).sort((x, y) => x.hp / x.max - y.hp / y.max)[0];
        return low ? [low] : [];
      }
      case 'suyos':
        return this.alliesOf(u);
      case 'yo':
        return [];
      case 'segunda': {
        // La Danza de hojas: salta a la segunda línea (sin ella, a todos los de delante).
        const foes = this.foesOf(u);
        const atras = foes.filter((f) => (f.row ?? 0) >= 1);
        return atras.length ? atras : foes;
      }
      case 'caido': {
        const f = this.levantable(u);
        return f ? [f] : [];
      }
    }
  }

  /**
   * Uno de los suyos caído al que levantar (Levantar, 4d): el primero que cayó y sigue ahí. Donde
   * no se puede (el asalto), nadie.
   */
  protected levantable(u: U): U | undefined {
    return this.units.find((f) => f.side === u.side && f !== u && f.hp <= 0 && !f.gone && !f.foe);
  }

  protected hit(from: U, to: U, raw: number, crit: boolean, counter = false): void {
    // Aguantar (4c): enfurecido, pega más.
    if (from.ef?.furor) raw *= 1 + RESPUESTA.furor;
    if (from.ef?.flojo) raw *= AREA.flojo.x;
    if (from.rasgos) raw *= this.golpeRasgos(from, to);
    // Congelado (la Escarcha): un crítico o un especial lo rompen.
    if (to.frozen && (crit || this.enEspecial)) {
      to.frozen = undefined;
      to.stun = 0;
    }
    // Marcado (Tiro certero): recibe más.
    if (to.marked) raw *= 1 + RESPUESTA.mark;
    // Provocando aguanta más (R3b: de 3 a 6); bendecido, lo suyo.
    const pose = (to.taunt ? PROVOCA_DEF : 0) + (to.bendito?.def ?? 0);
    const def = to.roto ? 0 : Math.max(0, to.def + pose + this.defensaRasgos(to));
    // v2: la defensa quita una parte (y la guardia, otra); v1 (el ladrón sin Beta): resta fija.
    const amount =
      this.rules >= 2
        ? Math.max(1, Math.round(((raw * DEF_SCALE) / (DEF_SCALE + def)) * (1 - (to.shield ?? 0))))
        : Math.max(1, Math.round(raw - def * 0.5));
    this.wound(from, to, amount, crit, counter);
  }

  /** Le quita `amount` (ya con su defensa): la barrera se come lo que pueda y la suerte le salva. */
  protected wound(from: U, to: U, amount: number, crit: boolean, counter = false): void {
    if (to.barrier) {
      const eat = Math.min(to.barrier, amount);
      to.barrier -= eat;
      amount -= eat;
      if (!amount) {
        this.emit({ kind: 'hit', from: from.id, to: to.id, amount: 0, dealt: 0, crit });
        return;
      }
    }
    // La suerte (v2): el golpe que le tumbaría le deja en pie, con 1 de vida.
    const saved = this.rules >= 2 && !!to.luck && amount >= to.hp;
    if (saved) {
      to.luck = to.luck! - 1;
      amount = Math.max(0, to.hp - 1);
    }
    const dealt = Math.min(to.hp, amount);
    to.hp = Math.max(0, to.hp - amount);
    this.emit({
      kind: 'hit',
      from: from.id,
      to: to.id,
      amount,
      dealt,
      crit,
      ...(saved ? { saved } : {}),
      ...(counter ? { counter } : {}),
      ...(this.vent ? { vent: this.vent } : {}),
      ...(this.tic ? { quema: true as const } : {}),
      ...(this.suelto ? { suelta: true as const } : {}),
    });
    this.vent = undefined;
    if (to.rasgos && from !== to) this.estado(to).rencor = from.id;
    if (to.hp <= 0) {
      // Lo que le sobró al golpe por debajo de 0: el sobredaño (CB5).
      to.over = amount - dealt;
      to.intent = undefined;
      to.poison = undefined;
      to.bleed = undefined;
      to.burn = undefined;
      if (to.aviso) this.pierde(to);
      to.counter = false;
      to.regen = undefined;
      this.downed(from, to);
      this.caeRasgos(from, to);
    } else {
      if (!to.mudada && to.hp < to.max / 2 && con(to, 'coraza_de_escamas_de_sierpe')) {
        to.mudada = true;
        this.emit({ kind: 'despierta', from: to.id, id: 'coraza_de_escamas_de_sierpe' });
        this.cura(to, to, Math.round(to.max * DESPIERTA.coraza_de_escamas_de_sierpe.n));
      }
      const fd = foeDef(to.foe);
      if (fd?.fases) this.phaseUp(to, fd);
    }
  }

  /**
   * A quién pega: el que provoca; si no, su blanco si sigue delante; si no, otro. Con las dos líneas
   * (T4.4), entre los que alcanza; si su blanco sigue en pie pero no lo alcanza (va detrás), pega a
   * otro sin olvidarlo.
   */
  protected targetOf(u: U): U | undefined {
    const all = this.foesOf(u);
    const foes = this.reach(u, all, 'golpe');
    if (!foes.length) return undefined;
    if (u.side === 'e') {
      // El Muro (4c): sus golpes van al que le provoca.
      const muro = u.provocadoPor ? foes.find((f) => f.id === u.provocadoPor) : undefined;
      if (muro) return muro;
      const taunter = foes.find((f) => f.taunt);
      if (taunter) return taunter;
      // El Escapista (4c): al oculto no le apuntan.
      const vis = this.visibles(u, foes);
      const t = vis.find((f) => f.id === u.target);
      if (t) return t;
      const pick = this.pick(u, vis);
      if (foes === all || !all.some((f) => f.id === u.target)) u.target = pick.id;
      return pick;
    }
    // El codicioso, con Auto: primero, quien lleva oro encima.
    const saco =
      this.tiene(u, 'codicioso') && !this.mano(u) ? foes.find((f) => this.loot(f) > 0) : undefined;
    if (saco) {
      u.target = saco.id;
      return saco;
    }
    const t = foes.find((f) => f.id === u.target);
    if (t) return t;
    const pick = this.pick(u, foes);
    if (foes === all || !all.some((f) => f.id === u.target)) u.target = pick.id;
    return pick;
  }

  /** Blanco nuevo: los de fuera, a uno cualquiera (más a los de delante). */
  protected pick(u: U, foes: U[]): U {
    if (u.side === 'h') return this.heroPick(u, foes);
    // Los rasgos que le hacen elegir a unos más que a otros (cara cortada, fanfarrón…).
    const peso = (f: U) => this.pesoRasgos(u, f);
    // Los de ficha, a quien prefieren (v2, T3.1); el de siempre, más a los de delante.
    switch (foeDef(u.foe)?.prefer) {
      case 'debil':
        return foes.reduce((a, b) => (b.hp / b.max / peso(b) < a.hp / a.max / peso(a) ? b : a));
      case 'lejos':
        return this.rng.weighted(foes.map((f) => [f, (f.ranged ? 2 : 1) * peso(f)] as const));
      case 'azar':
        return foes.some((f) => peso(f) !== 1)
          ? this.rng.weighted(foes.map((f) => [f, peso(f)] as const))
          : this.rng.pick(foes);
      default:
        return this.rng.weighted(foes.map((f) => [f, (f.ranged ? 1 : 2) * peso(f)] as const));
    }
  }
}

/**
 * Uno contra uno con reloj (el ladrón): si `a` tumba a `b` antes de `limit` segundos, gana; si
 * no, `b` se escapa. Sin habilidades ni ocasiones de crítico; solo `a` mete críticos, a veces.
 * `engine`: las reglas (la 1 con Beta apagada; desde la 2, defensa que multiplica, fallos y la
 * ficha: el crítico de `a` sale de su ficha, como el de la IA en las otras peleas).
 */
export function clockDuel(
  a: FightUnit,
  b: FightUnit,
  seed: string,
  limit: number,
  engine = 1,
): {
  won: boolean;
  t: number;
  hits: { t: number; by: 'a' | 'b'; amount: number; crit?: boolean }[];
} {
  const d = new ClockDuel(a, b, seed, limit, engine);
  d.run();
  return { won: d.result!.won, t: d.t, hits: d.hits };
}

class ClockDuel extends Fight<FightUnit, never, { won: boolean }> {
  readonly hits: { t: number; by: 'a' | 'b'; amount: number; crit?: boolean }[] = [];

  constructor(
    a: FightUnit,
    b: FightUnit,
    seed: string,
    private limit: number,
    engine: number,
  ) {
    super(
      [
        { ...a, side: 'h', ability: undefined, ability2: undefined, target: b.id },
        { ...b, side: 'e', ability: undefined, ability2: undefined, target: a.id },
      ],
      new Rng(seed),
      [],
      true,
    );
    this.rules = engine;
  }

  /** Segundos, contados en décimas para no arrastrar decimales. */
  get t(): number {
    return this.step / 10;
  }

  tick(): void {
    const [a, b] = this.units as [FightUnit, FightUnit];
    if (this.t >= this.limit || !alive(a) || !alive(b)) {
      this.result = { won: !alive(b) };
      return;
    }
    for (const u of this.units) if (alive(u)) this.act(u);
    this.step++;
  }

  protected foesOf(u: FightUnit): FightUnit[] {
    return this.units.filter((f) => f.side !== u.side && alive(f));
  }

  protected alliesOf(): FightUnit[] {
    return [];
  }

  protected heroPick(_u: FightUnit, foes: FightUnit[]): FightUnit {
    return foes[0]!;
  }

  protected crit(u: FightUnit): boolean {
    if (u.side !== 'h') return false;
    return this.rng.chance(this.rules >= 2 ? (u.crit ?? CRIT_OPEN) * AI_CRIT : CRIT);
  }

  protected emit(e: FightEvent): void {
    if (e.kind !== 'hit') return;
    const by = e.from === this.units[0]!.id ? 'a' : 'b';
    this.hits.push({ t: this.t, by, amount: e.dealt, ...(e.crit ? { crit: true } : {}) });
  }
}
