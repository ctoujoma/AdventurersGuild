/**
 * Modelo de la partida. Todo es JSON serializable: guardar es `JSON.stringify(state)`.
 * El núcleo no conoce el DOM ni el arte; el aspecto de cada héroe sale de su `seed`.
 */
import type { HiloId, LeyendaId } from '../data/hilos';
import type { PiezaId, ReliquiaId } from '../data/piezas';
import type { Tumbados } from './gestas';
import type { ArmaId } from './armas';
import type { ArbolState } from './arboles';
import type { PalomarState } from './palomar';
import type { RobleState } from './roble';
import type { IncidentKind } from '../data/incidents';
import type { Hecho } from './gaceta';
import type { Temporada } from './temporada';
import type { BossKind } from '../data/bosses';
import type {
  CrestColor,
  CrestSymbol,
  DecorId,
  Dress,
  FacadeId,
  FacadeLook,
  GardenLook,
  StaffId,
  TintId,
} from '../data/custom';
import type { Trade } from '../data/workers';
import type { RoomType } from '../data/rooms';
import type { RecipeId } from '../data/recipes';
import type { UnlockId } from '../data/unlocks';
import type { Tutorial } from './tutorial';
import type { Attrs, Challenge, ClassId, SkillId, Trait, TraitId } from './party';
import type { AbilityId, CombatSetup, Order } from './combat';
import type { FightEvent } from './fight';
import type { Gear } from './gear';
import type { Fila } from './filas';
import type { Kit } from './clases';
import type { Mats } from './materials';
import type { Txt } from '../textos';
import type { ExpEvent } from '../data/expEvents';
import type { Terrain } from '../data/places';
import type { BichoId } from '../data/bichos';
import type { FoeKind } from '../data/journey';

/**
 * 6: los textos se guardan como mensajes (las de la 5 se convierten al cargar: `core/convert.ts`).
 * 8: las peleas guardadas llevan la versión del motor (`engine`; las de la 7 se marcan con la 1).
 * 9: los asaltos acaban por grados (`RaidGrade`; los de la 8, repelido o saqueo).
 */
export const SAVE_VERSION = 9;

export type Sex = 'm' | 'f';

export type HeroStatus = 'ok' | 'mision' | 'herido' | 'desaparecido' | 'muerto';

export interface Hero {
  id: string;
  /** Semilla del aspecto (retrato y sprite). */
  seed: string;
  /** Tinte y prenda de la sastrería (solo se ven). */
  dress?: Dress;
  name: string;
  /** Apodo (de una herida grave): un texto, se traduce. */
  nick?: Txt;
  sex: Sex;
  cls: ClassId;
  lvl: number;
  xp: number;
  attrs: Attrs;
  traits: Trait[];
  morale: number;
  salary: number;
  /** Prima de fichaje (solo cuenta mientras es candidato). */
  fee: number;
  status: HeroStatus;
  /** Días que le quedan fuera (o, desaparecido, para volver). */
  days: number;
  /** La vida que le queda (0–1; sin esto, entera): ver `core/health.ts`. */
  hp?: number;
  quote: Txt;
  history: Txt[];
  /** Petición pendiente: aumento (desanimado) o caché (al hacerse veterano o maestro). */
  request?: 'raise' | 'cache';
  /** El nivel del último caché que pidió (pagado o no): no lo vuelve a pedir. */
  cacheAt?: number;
  /** Caché negado y aún sin pagar (sueldo que pide): moral más baja hasta que se le pague. */
  owed?: number;
  /** Veterano con la regla de antes (nivel 4): lo sigue siendo aunque no llegue al 8. */
  vet?: boolean;
  /** Lo que lleva puesto, por ranura (ver `core/gear.ts`). Se pierde si cae o deserta. */
  worn?: Gear;
  /** Sin su arma de serie (Beta, `core/armas.ts`): si no lleva otra, pelea a puñetazos. */
  sinArma?: boolean;
  /**
   * Los rasgos que se ganan (Beta, `core/gestas.ts`): lo que lleva contado (tumbados y encargos con
   * cada compañero), las gestas que esperan a que se elija cuál deja y las que se rechazaron.
   */
  gestas?: {
    bandidos?: number;
    bestias?: number;
    juntos?: Record<string, number>;
    espera?: Trait[];
    no?: TraitId[];
  };
  /**
   * Dónde quiere ir en la pelea (CB8, T4.4): delante o detrás. Sin esto, la de serie de su clase
   * (`FILA_DE_SERIE`, `core/filas.ts`); el cobarde, siempre detrás. La interfaz no lo escribe: la
   * formación es automática (R1); queda para cuando la fila salga del arma.
   */
  fila?: Fila;
  /**
   * Lo que lleva a la pelea (CB9, T4.5, con Beta; pestaña «Tácticas» de su ficha): ataque y
   * respuesta de su abanico y sus tácticas. Sin esto, lo de serie de su clase.
   */
  kit?: Kit;
  /** De guardia: no sale de misión y defiende mejor la taberna (no duerme: pierde moral). */
  guard?: boolean;
  /** Noches en casa sin salir de aventura (la guardia no cuenta); con muchas, se aburre. */
  idle?: number;
  /** Dónde hace la guardia: sin esto, en la puerta; `tesoro`, en la cámara (patrulla dentro). */
  post?: 'tesoro' | 'balcon';
  /** Dónde se le perdió la pista (si está desaparecido). */
  lostAt?: string;
  /** Sala en la que echa una mano o entrena mientras está en casa (id). */
  job?: string;
  /** La que tenía al salir de encargo: al volver, la recupera si sigue habiendo sitio. */
  jobBefore?: string;
  /** Dormitorio elegido a mano (id); sin esto, el que le toque (ver `core/beds.ts`). */
  dorm?: string;
  /** En un catre de esta enfermería (id), en cama hasta tener la vida entera (`core/infirmary.ts`). */
  cot?: string;
  /** Le dieron el alta a mano: no se le acuesta solo en un catre hasta curarse o volver a caer. */
  cotOff?: boolean;
  /**
   * Rencor por negarle un aumento o su caché: hasta el día `until`, su moral no pasa del tope de
   * siempre menos `cap`. Se le pasa antes si se le paga lo siguiente que pida.
   */
  grudge?: { cap: number; until: number };
  /** Ya se ha quejado de no tener cama en el ala de veteranos (para avisar una vez). */
  vetSnub?: boolean;
  /** Estaba de guardia al caer herido: al curarse, vuelve a su puesto (`post`) si queda sitio. */
  guardBefore?: boolean;
  /**
   * Va de camino a su sala (tarea nueva): no cuenta hasta que llega (acción `arrived`) o, si
   * nadie lo dice, hasta esta parte del día. Se borra al llegar y cada noche.
   */
  walk?: number;
  /** Parte de hoy desde la que cuenta en su sala (llegó a media jornada). Se borra cada noche. */
  since?: number;
  /** Progreso de entrenamiento hacia el siguiente punto de cada atributo. */
  train?: Partial<Attrs>;
  /**
   * Volvió del velo (lo revivió el forastero de la tormenta): hasta este día su moral no pasa
   * del tope de siempre menos `VEIL_CAP`.
   */
  veil?: number;
}

/** Quien trabaja en la taberna: no sale de misión, cobra poco y rinde más en su oficio. */
export interface Worker {
  id: string;
  /** Semilla del aspecto. */
  seed: string;
  name: string;
  sex: Sex;
  /** Maña, de 1 a 10: lo que rinde. Sube trabajando. */
  skill: number;
  trade: Trade;
  /** Noches trabajadas hacia la siguiente subida de Maña. */
  xp: number;
  salary: number;
  /** Prima por empezar (solo cuenta mientras pide trabajo). */
  fee: number;
  /** Sala en la que trabaja (id); sin sala, descansa. */
  room?: string;
  /** Cuarto del servicio elegido a mano (id); sin esto, el que le toque. */
  dorm?: string;
  /**
   * Va de camino a su sala (tarea nueva): no cuenta hasta que llega (acción `arrived`) o, si
   * nadie lo dice, hasta esta parte del día. Se borra al llegar y cada noche.
   */
  walk?: number;
  /** Parte de hoy desde la que cuenta en su sala (llegó a media jornada). Se borra cada noche. */
  since?: number;
  /** Uno de los tres del pueblo que ya trabajaban para tu tío. */
  village?: StaffId;
  quote: Txt;
}

export type QuestType = 'Cazar' | 'Escoltar' | 'Explorar' | 'Recuperar' | 'Investigar' | 'Limpiar';
export type Danger = 0 | 1 | 2 | 3;

export type ItemKind = 'arma' | 'armadura' | 'amuleto' | 'herramienta' | 'tesoro';
/** Dibujo del objeto en la escena y en las fichas. */
export type ItemIcon =
  'espada' | 'hacha' | 'escudo' | 'coraza' | 'amuleto' | 'ganzua' | 'botas' | 'capa' | 'varita';
/**
 * Efectos especiales: guard (quien lo lleva se hiere la mitad), luck (repite una tirada
 * fallida), ward (anula al gafe del grupo), ambush (esquiva la mitad de las emboscadas).
 */
export type ItemPerk = 'guard' | 'luck' | 'ward' | 'ambush';
/** Rareza: 0 común, 1 bueno, 2 raro, 3 épico, 4 legendario. */
export type Rarity = 0 | 1 | 2 | 3 | 4;

export interface Item {
  id: string;
  /** Mensaje del catálogo (`objetos.…`); las partidas viejas traen la frase. */
  name: Txt;
  desc: Txt;
  value: number;
  /** Sin tipo (partidas antiguas) cuenta como tesoro: solo se vende. */
  kind?: ItemKind;
  rarity?: Rarity;
  icon?: ItemIcon;
  bonus?: Partial<Record<SkillId, number>>;
  perk?: ItemPerk;
  /** Qué arma es (`core/armas.ts`), si su dibujo no lo dice. */
  arma?: ArmaId;
  /** Su hilo (`data/hilos.ts`) o, si es una legendaria, cuál. */
  hilo?: HiloId;
  leyenda?: LeyendaId;
  /** Lo mismo, del resto del equipo (`data/piezas.ts`): su modelo o cuál es, si es legendaria. */
  pieza?: PiezaId | ReliquiaId;
  /** Mejoras de taller (+1 a +3) a su habilidad principal. */
  plus?: number;
  /** Con candado: ni se vende a mano ni se gasta en un taller, y de noche se vende la última. */
  candado?: boolean;
}

/** Una pieza puesta, para dibujarla: con Beta, también su modelo (`art/heroes/gear.ts`). */
export interface Marca {
  icon: ItemIcon;
  rarity: Rarity;
  /** El nombre del objeto, para los legendarios con dibujo propio. */
  unique?: string;
  modelo?: PiezaId | HiloId | LeyendaId;
}

export type TrophyIcon =
  | 'cabeza'
  | 'colmillos'
  | 'estandarte'
  | 'calavera'
  | 'idolo'
  | 'mascara'
  | 'copa_oro'
  | 'copa_plata'
  | 'copa_bronce';

/** Recuerdo de una gran hazaña: se exhibe en la sala y atrae clientela. */
export interface Trophy {
  id: string;
  name: Txt;
  desc: Txt;
  icon: TrophyIcon;
  /** Quién lo consiguió, dónde (id del lugar) y cuándo. */
  who: Txt;
  place: string;
  day: number;
  value: number;
  /** El trofeo grande de un jefe (`core/revanchas.ts`) y la mejor versión vencida: el metal del marco. */
  jefe?: { boss: BossKind; vez: number };
  /** La copa del tablón de renombre (`core/temporada.ts`): de qué mes. */
  temporada?: string;
}

export interface Quest {
  id: string;
  title: Txt;
  /** Id del cliente (`encargos.clientes.<id>`); las partidas viejas traen la etiqueta. */
  client: string;
  type: QuestType;
  text: Txt;
  /** Id del lugar: su nombre en español (`data/places.ts`); se escribe con `placeName`. */
  place: string;
  challenges: Challenge[];
  slots: number;
  days: number;
  reward: number;
  danger: Danger;
  /** El cliente no dice la verdad sobre el peligro. */
  dangerHidden?: boolean;
  /** Días que sigue en el tablón. */
  expires: number;
  item?: Item;
  /** Giro oculto: más duro de lo que parece. Un mago en el grupo lo detecta. */
  twist?: Txt;
  fresh?: boolean;
  /** Rescate de un héroe desaparecido (su id). */
  rescue?: string;
  /** Paso de una cadena de misiones (no caduca ni cuenta para el tablón). */
  chain?: { id: string; step: number };
  /** Día del último recordatorio de este paso de historia (`core/recordatorio.ts`). */
  recordado?: number;
  /** Con más fuerza y su golpe nuevo: qué versión es (1, «(II)»; `core/revanchas.ts`). */
  revancha?: number;
  /** Visita a un jefe ya vencido, en su guarida: su historia (`core/guaridas.ts`; no cuenta para el tablón). */
  guarida?: string;
  /** Salió de un rumor de la barra (no cuenta para el tablón; botín bueno o legendario). */
  rumor?: boolean;
  /** Lo trajo el mensajero tardío: urgente, mejor pagado y caduca pronto (no cuenta para el tablón). */
  urgent?: boolean;
  /** Recuperar lo robado a una caravana asaltada: mejor pagado, con fama de más (no cuenta para el tablón). */
  caravan?: boolean;
  /**
   * Un gran encargo (`core/grandes.ts`): más duro y mucho mejor pagado. Puede ser contra un jefe ya
   * vencido o un guardián de las expediciones (su clave), que aquí solo dan oro.
   */
  grande?: { boss?: BossKind; guardian?: string };
  /** Sencillo, para los más flojos de la casa (`core/grandes.ts`; no cuenta para el tablón). */
  humilde?: boolean;
}

/** Un rumor en la barra: se oye un rato y, si se toca a tiempo, abre un encargo especial. */
export interface Rumor {
  id: string;
  text: Txt;
  /** Reloj del día (s) en que empieza y en que se pierde. */
  from: number;
  until: number;
}

export interface Mission {
  id: string;
  quest: Quest;
  heroIds: string[];
  daysLeft: number;
  /**
   * Ya se sabe cómo ha ido (se resuelve al acabar lo suyo, no al volver): el informe ya ha
   * llegado y vuelven con esto. `fates`: cómo vuelve cada uno (los muertos y perdidos, no).
   */
  /** Ante el jefe, esperando a que el jugador diga (ver la pelea o que se las apañen). */
  waiting?: boolean;
  done?: {
    report: string;
    outcome: Outcome;
    fates: Record<string, { status: HeroStatus; days: number }>;
  };
  /**
   * La pelea de un encargo sin jefe, jugada con el motor al empezar (`core/questFight.ts`): acaba
   * como acabará la tirada del encargo, y la tira la repite tal cual.
   */
  fight?: { setup: CombatSetup; won: boolean; at?: number };
  /**
   * Con Beta (T4.2: CB1 y U2 de `docs/propuesta-unificar.md`), las pruebas del camino, tiradas al
   * salir (`core/pruebas.ts`). Si lo lleva, el encargo lo decide la pelea del motor (con lo que
   * dejaron las pruebas); si no, la tirada de antes.
   */
  plan?: QuestPlan;
}

/** Cómo salieron las pruebas del camino de un encargo (con Beta, `core/pruebas.ts`). */
export interface QuestPlan {
  /**
   * Una por desafío, en su orden: si salió bien y quién tuvo suerte (repitió la tirada). El de
   * Combate no es prueba: es la pelea (null).
   */
  tests: ({ ok: boolean; luck?: string } | null)[];
  /** Una emboscada en el viaje: `seen`, quién la vio venir (si nadie, les pillan). */
  ambush?: { seen?: string };
  /** Si la de Trampas salió mal: una trampa (heridas) o la alarma (un enemigo más). */
  trap?: 'trampa' | 'alarma';
  /** Pruebas fáciles (de media, más del 80 %): sin pelea, si salen todas, brillante. */
  easy?: boolean;
}

/** Los cuatro rumbos de las expediciones. */
export type Heading = 'bosque' | 'sierra' | 'marismas' | 'ruinas';
/** El tiempo de una expedición, por rumbo (bloque 5). */
export type ExpWeather = 'claro' | 'lluvia' | 'niebla' | 'nieve' | 'viento' | 'polvo' | 'tormenta';

/** Lo que pasa en una expedición, para el diario y el visor. */
export type ExpKind =
  | 'salida'
  | 'camino'
  | 'hallazgo'
  | 'raciones'
  | 'pelea'
  | 'herida'
  | 'cura'
  | 'noche'
  | 'aviso'
  | 'vuelta'
  | 'llegada'
  | 'suceso'
  | 'eleccion';

/** Una línea del diario: la hora (desde la salida), qué fue y el texto guardado. */
export interface ExpLine {
  h: number;
  k: ExpKind;
  t: Txt;
  /** Quién sale (el visor lo señala); en una pelea, si se ganó. */
  hero?: string;
  won?: boolean;
  /** En una pelea, contra quién (su número en `expediciones.enemigos.<rumbo>`). */
  foe?: number;
  /** La pelea, para verla luego («Ver la pelea»): se vuelve a jugar igual. */
  fight?: BossFight;
  /**
   * Ya vista entera en el visor (jugada o «Ver la pelea»): la tira no la repite, la pinta acabada
   * (usuario, 24 dic: al cerrar el visor seguían peleando un rato en la tira).
   */
  vista?: true;
  /** Brillo de lo que se encontró (bloque 4): 1 bueno, 2 raro, 3 legendario (común, sin él). */
  g?: Glow;
}

/** La escala de brillo de los hallazgos: común (nada), bueno, raro y legendario. */
export type Glow = 1 | 2 | 3;

/** Un suceso esperando a que el jugador elija (o, al llegar `until`, eligen ellos). */
export interface ExpChoice {
  kind: ExpEvent;
  /** Hora en que salió y hora hasta la que esperan. */
  h: number;
  until: number;
  /** El paraje del mapa (si es un sitio donde se puede entrar). */
  site?: string;
  /** El jefe a la vista: cuál de `expediciones.enemigos.<rumbo>`. */
  foe?: number;
  /** Una pelea que espera (con Beta, T4.3): cuántos son, si no los de siempre (una emboscada). */
  n?: number;
  /** Y lo fuerte que es (por defecto, 1; el ataque al campamento, menos). */
  mult?: number;
  /** El guardián que vuelve: qué vuelta es (1, 2…; más grande y con más esbirros). */
  vuelta?: number;
  /** La pelea que sale de lo que eligió el jugador en otro suceso: cuál (dice lo que ganan). */
  tras?: 'campamento' | 'oso' | 'cueva' | 'nido' | 'ruinas';
  /** No se la esperaban (una tirada mala, lo que despierta en las ruinas): se juega al momento. */
  sorpresa?: boolean;
}

/** Un paraje que queda en el mapa para siempre (bloque 3): dónde y si ya se entró. */
export interface ExpSite {
  id: string;
  kind: ExpEvent;
  heading: Heading;
  /** Lejanía (días) y desvío a un lado del camino (−1 a 1). */
  dist: number;
  side: number;
  /** Día en que se vio y día en que se entró (si se entró). */
  day: number;
  done?: number;
}

/** Lo que quedó tirado cuando cayeron todos (EX6): otra expedición al rumbo puede recogerlo. */
export interface ExpBundle {
  id: string;
  heading: Heading;
  dist: number;
  side: number;
  day: number;
  /** Quiénes lo perdieron (nombres, para el texto). */
  who: string[];
  gold: number;
  mats: Mats;
  items?: Item[];
}

/** Por qué dieron la vuelta. */
export type ExpTurn = 'raciones' | 'jugador' | 'herido' | 'caidos' | 'hambre' | 'guardian';

/** Cómo eligen los de una expedición cuando no hay nadie para decidir. */
export type Actitud = 'arriesga' | 'medias' | 'cauto';

/**
 * Una expedición (ver `core/expedition.ts`): sin destino, cada día más lejos. Corre por horas
 * desde `from` (segundos de juego desde el día 1); `hours` son las ya contadas.
 */
export interface Expedition {
  id: string;
  heading: Heading;
  heroIds: string[];
  /** Semilla de sus sucesos (cada hora tira con la suya: igual abierto que cerrado). */
  seed: string;
  from: number;
  hours: number;
  /** Raciones que quedan en la mochila. */
  rations: number;
  /** Las que llevaban al salir. */
  took: number;
  /** Desde cuándo vuelven (hora) y a qué lejanía estaban. */
  turn?: { h: number; dist: number; why: ExpTurn; idle?: number };
  /**
   * Partidas de antes: heridas contadas de cada uno. Ahora la vida va en `Hero.hp` (se pasa a
   * vida al seguir; ver `legacyHurt`).
   */
  hurt?: Record<string, number>;
  /**
   * Los que están en el suelo (vida 0) por un golpe en una pelea: su sobredaño (CB5, en partes de
   * su vida entera), del que sale su probabilidad de morir al volver (`deathOdds`). Sin él (cayó
   * por un suceso, con la v1 o partidas de antes), la del sitio tal cual.
   */
  fall?: Record<string, number>;
  /** Los rasgos ganados por el camino (se cuentan al volver). */
  gana?: Gana[];
  /** A quién ya se avisó de que va herido (una vez cada uno). */
  hurtWarned?: string[];
  /** Lo que traen. */
  bag: { gold: number; mats: Mats; items?: Item[] };
  log: ExpLine[];
  /** Escalones de peligro ya avisados. */
  warned: number;
  /** Peleas ganadas y perdidas. */
  won: number;
  lost: number;
  /** El suceso que espera a que elijas. */
  pending?: ExpChoice;
  /** Horas parados (esperando un suceso): no cuentan para la lejanía. */
  idle?: number;
  /** Silenciada: sin avisos y sin esperar (eligen ellos con prudencia). */
  mute?: boolean;
  /** Alguien que se les ha unido por el camino (al volver, pide entrar en el gremio). */
  guest?: Hero;
  /** Los que se han unido después de ese (aparte: un juego de antes solo entiende `guest`). */
  guests?: Hero[];
  /** Ya les salió el guardián (de partidas de antes: el 1.º; ahora, `guardians`). */
  guardian?: boolean;
  /** Y el segundo (de partidas de antes; ahora, `guardians`). */
  guardian2?: boolean;
  /** Cuántos de los tres guardianes les han salido ya, y vueltas (usuario, 24 dic). */
  guardians?: number;
  /** La lejanía a la que salió el último guardián (para las vueltas, cada `EXP_GUARDIAN_VUELTA`). */
  guardAt?: number;
  /** Parajes y fardos del mapa por los que ya han pasado (bloque 3). */
  passed?: string[];
  /** Ya pasaron el récord del rumbo (se apunta una vez en el diario). */
  record?: boolean;
  /** El tiempo que ya se apuntó en el diario (bloque 5). */
  sky?: ExpWeather;
  /** Pociones que llevan (bloque 5). */
  potions?: number;
  /** Con héroes de varias tabernas (`core/compartida.ts`): pelean solos y las decisiones se votan. */
  juntos?: true;
  /** En la de varios: lo que ha marcado cada taberna (por su puesto) para cuando no vote nadie. Manda la más marcada. */
  actitudes?: Record<string, Actitud>;
  /** Y ya está en casa, a falta de que cada uno recoja lo suyo. */
  llego?: true;
}

/** Los suyos que están en una expedición con amigos (el viaje, en el puente: `core/compartida.ts`). */
export interface Compartida {
  /** La del puente. */
  id: string;
  heading: Heading;
  heroIds: string[];
  /** Lo que puso de la despensa (vuelve si no llegan a salir). */
  raciones: number;
  /** Y las pociones. */
  pociones?: number;
  /** Con quién. */
  con: string;
  /** Ya han salido (si no, esperan listos a los demás). */
  va?: true;
}

/** Un encargo resuelto, para el historial (ver `GameState.questLog`). */
export interface QuestLogEntry {
  /** Id de la misión. */
  id: string;
  title: Txt;
  place: string;
  /** Día en que salió el grupo y día en que llegó el informe. */
  sent: number;
  day: number;
  /** El grupo, en palabras («Ana y Bruno»). */
  who: Txt;
  outcome: Outcome;
  /** Id del informe (puede que el correo ya no lo guarde). */
  report: string;
}

export type Outcome = 'Éxito brillante' | 'Éxito' | 'Éxito parcial' | 'Fracaso' | 'Desastre';

export type ChipKind = 'good' | 'bad' | 'warn' | 'info';

export interface Report {
  id: string;
  day: number;
  title: Txt;
  heroIds: string[];
  who: Txt;
  outcome: Outcome;
  body: Txt[];
  chips: { t: Txt; k: ChipKind }[];
  /** Los rasgos ganados (Beta), para el resultado de la pelea. */
  gana?: Gana[];
  read: boolean;
  /** Informe de un asalto a la taberna (con su propio titular). */
  raid?: { won: boolean; grade?: RaidGrade };
  /** Titular propio (cartas de clientes, finales de cadena). */
  heading?: Txt;
  /** Pelea contra un jefe, guardada para verla (y repetirla). */
  fight?: BossFight;
  /** Informe de una expedición: su diario (con sus peleas, para verlas luego). */
  /** La carta del veterano que abre las expediciones (bloque 5): al cerrarla, su tutorial. */
  vet?: boolean;
  /** La carta que avisa de que el jefe de esta historia ha vuelto a su guarida, más fuerte. */
  guarida?: string;
  exp?: {
    log: ExpLine[];
    /** Para «La mochila» (bloque 4): el rumbo, días fuera, lejanía, si fue récord y lo que trajeron. */
    heading?: Heading;
    days?: number;
    far?: number;
    record?: boolean;
    bag?: { gold: number; mats: Mats; items?: Item[]; potions?: number };
  };
}

/** Un rasgo ganado (`core/gestas.ts`): quién y cuál; `elige`, si espera a que se diga cuál deja. */
export interface Gana {
  id: string;
  rasgo: TraitId;
  tipo: 'gesta' | 'secuela';
  elige?: true;
  /** El que ha perdido por ella (con cuatro, el ganado más antiguo). */
  quita?: TraitId;
  /** El hermano de armas del que habla. */
  de?: { id: string; name: string };
}

/** Quién peleó contra el jefe y cómo acabó cada uno (para pintar la pelea más tarde). */
export interface BossFight {
  boss: BossKind;
  place: string;
  won: boolean;
  /** Los rasgos ganados en ella, si no tiene informe propio (las de expedición). */
  gana?: Gana[];
  heroes: {
    id: string;
    name: string;
    seed: string;
    cls: ClassId;
    sex: Sex;
    eyepatch?: boolean;
    scar?: boolean;
    /** Lo que se le ve puesto: una pieza (sin Beta y peleas de antes) o todas. */
    gear?: Marca | Marca[];
    /** Con qué va (Beta, `core/armas.ts`): lo que lleva en la mano en la escena. */
    arma?: ArmaId;
    /** Si es una legendaria, cuál: pone sus efectos en la escena (`visor/vfx-leyendas.ts`). */
    leyenda?: LeyendaId;
    /** Si es de un modelo, cuál y de qué calidad: su dibujo en la mano (`world/enMano.ts`). */
    hilo?: HiloId;
    rareza?: Rarity;
    /** Pelea con un puñal en cada mano (su maestría): lo pone la escena, no se guarda. */
    segundo?: true;
    /** Cómo quedó tras la pelea. */
    fate: HeroStatus;
  }[];
  /** La pelea jugada de verdad (`core/combat.ts`): para repetirla igual. Sin ella, la de antes. */
  sim?: { setup: CombatSetup; orders: Order[]; auto?: boolean };
  /**
   * La hora del juego (`clock`) a la que se peleó en directo (el jugador la vio al llegar el aviso):
   * la escena del visor va a esa hora (J5). Sin ella, la que se resolvió sola: de noche.
   */
  clock?: number;
  /** Campo de pruebas: la hora del día y el tiempo elegidos (la escena; la pelea no cambia). */
  hora?: number;
  tiempo?: ExpWeather;
  /** Pelea de expedición: contra quién (en vez del nombre del jefe), dónde y el paisaje. */
  foe?: Txt;
  where?: Txt;
  terrain?: Terrain;
  /**
   * Pelea de una expedición: lo justo para repetirla con la escena del visor (rumbo, enemigo,
   * lejanía, si iban de vuelta, el momento en segundos de juego y el tiempo que hacía).
   */
  exp?: {
    heading: Heading;
    foe: number;
    dist: number;
    home: boolean;
    at: number;
    weather: ExpWeather;
    guardian?: boolean;
    /** El guardián que vuelve: qué vuelta (más grande en el visor). */
    vuelta?: number;
    /** Llegó con el cielo cerrado (`guardianTormenta`): en el visor, tormenta mientras pelean. */
    tormenta?: boolean;
    /** Pelearon dentro de una cueva (al entrar, `cueva.entrar`): la escena, en la gruta (T3.4). */
    gruta?: boolean;
  };
  /**
   * Pelea de un encargo sin jefe (`core/questFight.ts`): lo justo para repetirla con la escena del
   * visor, como en la tira (el viaje, la familia de enemigos, el terreno y el momento).
   */
  quest?: {
    seed: string;
    foe: FoeKind;
    /** Cuál y cuántos (los informes de antes de `data/bichos.ts` no los traen). */
    bicho?: BichoId;
    cuantos?: number;
    terrain: Terrain;
    wet?: boolean;
    /** El momento de la pelea (segundos de juego), para la luz. */
    at: number;
  };
}

export interface Fallen {
  /** Nombre (con su apodo, si lo tiene). */
  name: Txt;
  epitaph: Txt;
  /** Id del héroe (los caídos de antes no lo traen: se buscan por el nombre). */
  id?: string;
  /** Día en que volvió del velo (el forastero de la tormenta): sigue en el Muro, tachado. */
  back?: number;
}

export interface Facilities {
  dorm: number;
  enf: number;
  tab: number;
  /** Sala de mapas (desván): más encargos y, a nivel 2, el peligro real a la vista. */
  mapas: number;
  /** Armería (bodega): equipo para todos. */
  arm: number;
  /** Capilla (anexo): moral, desaparecidos y una vela por cada caído. */
  cap: number;
  /** Forja (derecha): mejora el equipo que llevan puesto. */
  forja: number;
  /** Establo (derecha): viajes más cortos y escoltas mejor pagadas. */
  establo: number;
  /** Patio de entrenamiento (izquierda): experiencia mientras descansan. */
  patio: number;
  /** Empalizada (izquierda): defensa contra asaltos. */
  empal: number;
  /** Torre del vigía (izquierda): avisa de los asaltos y trae encargos. */
  torre: number;
  /** Ala de veteranos (colgada de la fachada derecha): moral para los de nivel alto. */
  vet: number;
}

/**
 * Un trabajo en un taller: crear un objeto de una receta o desmontar uno (`item`) para intentar
 * sacar su receta. Avanza con el trabajo de la sala (`workAt`), también con el juego cerrado.
 */
/** Una sala que se está pintando (ver `core/paint.ts`). */
export interface Paint {
  id: string;
  /** El taller del pintor y el pintor (trabajador) que ha ido. */
  shop: string;
  painter: string;
  /** La sala que se pinta y el color nuevo (null: los de la casa). */
  room: string;
  tint: TintId | null;
  /** Trabajo que pide y el que lleva (como en los talleres). */
  need: number;
  done: number;
  /** Parte del día hasta la que está contado `done` (o, con `wait`, hasta cuándo se le espera). */
  at: number;
  /** El pintor aún va de camino (empieza al llegar: acción `arrived`). */
  wait?: true;
  /** Lo pagado (se devuelve al cancelar). */
  gold: number;
}

export interface Craft {
  id: string;
  /** El taller (id de sala). */
  room: string;
  /** Lo que se crea (o cuya receta se busca al desmontar). Sin receta, es vestir (`dress`). */
  recipe?: RecipeId;
  /** Vestir a un héroe en la sastrería: quién y cómo queda (el héroe va allí mientras dura). */
  dress?: { hero: string; to: Dress };
  /** Trabajo que pide y el que lleva (en unidades de `workAt` por día). */
  need: number;
  done: number;
  /** Parte del día (0–1) hasta la que ya está contado `done`. */
  at: number;
  /**
   * Vestir: el héroe aún no ha llegado a la sala. Se empieza cuando la escena dice que ha llegado
   * (acción `arrived`) o, si no lo dice (sin escena, con la app cerrada), al llegar a `at`.
   */
  wait?: true;
  /** Lo pagado al empezar (se devuelve al cancelar). */
  gold: number;
  /** El objeto que se desmonta o, con `temper`, el que se mejora. */
  item?: Item;
  /**
   * De quién es `item`, si lo llevaba puesto: al recogerlo (o cancelar) vuelve a él. `escudo`: el
   * que tuvo que soltar al quedarse con su arma de dos manos (su id, en el arcón).
   */
  de?: { hero: string; escudo?: string };
  /** Mejorar `item` (+1 a su habilidad principal) en lugar de desmontarlo. */
  temper?: true;
  /** Subir `item` de calidad (o fundir una legendaria: +5); `con`, la repetida que se gasta. */
  sube?: true;
  con?: Item;
  /** Lo que saldrá (al subir, el arma; al desmontarla, su material): se fija al empezar, haya Beta o no al recoger. */
  queda?: Item;
  da?: Mats;
  /** Materiales gastados al empezar (se devuelven al cancelar). */
  mats?: Mats;
  /** Una poción (alquimia): al acabar, `GameState.potions` sube (no sale un objeto). */
  potion?: true;
  /**
   * Acabado y esperando a que lo recojan (flota sobre la sala): ocupa su puesto del taller hasta
   * entonces. Lo que sale se decide al recoger (`collectCraft`).
   */
  ready?: true;
}

/** Cómo acabó un trabajo de taller (por su id). */
export interface CraftEnd {
  id: string;
  room: string;
  /**
   * hecho: salió un objeto (`rarity` 2 si es de las buenas); receta o nada: al desmontar;
   * vestido: el héroe estrena ropa; cancelado: se canceló o el taller ya no está.
   */
  how: 'hecho' | 'receta' | 'nada' | 'vestido' | 'templado' | 'cancelado';
  rarity?: Rarity;
  /** Al desmontar: el objeto, lo que se aprende (si sale) y el día, para el aviso de la campanita. */
  undo?: { item: Txt; recipe: RecipeId; day: number };
}

/** Obra en curso: la sala nueva o movida no funciona hasta que acaba; la ampliada, sí. */
export interface Works {
  kind: 'build' | 'extend' | 'move';
  nights: number;
  /** Al ampliar: el tamaño de antes, que es el que cuenta hasta que acaba la obra. */
  from?: { col: number; w: number; h: number };
}

/** Una sala del corte del edificio. Ocupa `w` huecos de ancho y `h` plantas de alto. */
export interface Room {
  id: string;
  type: RoomType;
  /** Hueco de la izquierda (0 = junto al patio). */
  col: number;
  /** Planta de abajo (0 = planta baja; las negativas, bajo tierra). */
  floor: number;
  w: number;
  h: number;
  /** 0 = rota o sin levantar. */
  level: number;
  /** Monedas gastadas en ella: al destruirla se devuelve una parte. */
  spent: number;
  works?: Works;
}

/**
 * Un tramo de escalera: une la planta `floor` con la de encima en la columna de escalera que va
 * justo a la izquierda del hueco `at`. La columna existe (y ensancha el edificio) si tiene algún
 * tramo; en las plantas a las que no llega ninguno, es muro.
 */
export interface Stair {
  at: number;
  floor: number;
}

/** El edificio: salas, escaleras, lo excavado y lo que hay en el patio. */
export interface Building {
  /** Ancho en huecos del edificio principal, sin contar las escaleras. */
  cols: number;
  /**
   * Huecos del anexo, si se ha comprado (empieza en el hueco `WING_COL`; entre los dos, el
   * jardín). Sin él, no hay anexo: las partidas de antes no lo traen.
   */
  wing?: number;
  /** Tramos de escalera, sin límite (como los ascensores de Fallout Shelter). */
  stairs: Stair[];
  /** Huecos excavados bajo tierra, como «hueco,planta». */
  dug: string[];
  rooms: Room[];
  /**
   * El cajón del modo obras: salas sacadas del edificio mientras se recoloca el resto (con su
   * nivel y lo gastado). Solo existe en el borrador: no se puede pagar con algo dentro.
   */
  stash?: Room[];
  /** Establo, muñecos de entrenamiento y empalizada, por nivel. */
  yard: Record<'establo' | 'patio' | 'empal', number>;
}

/** Lo que da una sala al terminar el día. */
export interface RoomYield {
  room: string;
  food?: number;
  beer?: number;
}

/** Lo que pasó al terminar un día: se enseña en la transición del amanecer. */
/** Un incidente en marcha en una sala (ver `core/incidents.ts`). */
export interface Incident {
  id: string;
  kind: IncidentKind;
  /** Id de la sala. */
  room: string;
  /** Reloj del día (s) en que empezó y en que sale mal si nadie hace nada. */
  from: number;
  until: number;
  /** Los de tocar: toques que faltan. */
  taps?: number;
  /**
   * Alguien va de camino a arreglarlo: se arregla cuando llega (acción `arrived`) o, si nadie lo
   * dice, a los `at` segundos del reloj. Mientras va, no sale mal.
   */
  coming?: { who: string; at: number };
  /** El ladrón: al llegar el héroe se pelean; acaba a los `end` segundos de `at`. */
  duel?: Duel;
  /** El recaudador: el de guardia (id) le entretiene en la puerta (ya se ha alargado el plazo). */
  held?: string;
  /** Las ratas: el gato caza una al llegar a este segundo del reloj (y luego otra, y otra). */
  cat?: number;
  /** Las ratas que ya ha cazado el gato (como mucho `CAT_MAX`: el resto, el jugador). */
  caught?: number;
  /**
   * El nocturno, aún entrando por el patio: no hay aviso ni cuenta su plazo hasta que llega a su
   * sala (acción `thiefIn`) o, si nadie lo dice, al reloj `from` (ver `NIGHT_THIEF_WALK`).
   */
  entering?: boolean;
}

/** Un golpe del duelo con el ladrón: el héroe (`h`) o el ladrón (`l`), y cuánto quita. */
export interface DuelHit {
  t: number;
  by: 'h' | 'l';
  amount: number;
  crit?: boolean;
}

/**
 * Cómo acabó un incidente (para que la escena lo enseñe igual): bien o mal; con el ladrón que
 * se escapa, además, si le cerró el paso el de guardia en la puerta (`puerta`, con su id) o si
 * se le coló porque cabeceaba (`cuela`).
 */
export interface IncidentEnd {
  id: string;
  kind: IncidentKind;
  room: string;
  how: 'bien' | 'mal' | 'puerta' | 'cuela';
  guard?: string;
  /** La pelea en la puerta con el de guardia (`guard`), gane o pierda, para que se vea. */
  door?: Duel;
}

export interface Duel {
  who: string;
  at: number;
  end: number;
  /** Si le pilla (el ladrón cae) o se escapa. */
  won: boolean;
  hits: DuelHit[];
  /** Vida al empezar del héroe y del ladrón. */
  hp: { h: number; l: number };
}

export interface DawnEvent {
  t: Txt;
  k?: ChipKind;
  /** Encabezado (el día, en la carta de «Mientras no estabas»). */
  head?: boolean;
  /** Lo bueno de verdad (subir de rango, botín raro, una historia cumplida…): la carta lo abre con brillo. */
  big?: boolean;
  /** Un hallazgo de una expedición: su brillo (suena y se ve según la rareza). */
  glow?: Glow;
  /** La expedición que espera respuesta: tocar el aviso abre su visor. */
  exp?: string;
}

export interface Custom {
  name: string;
  color: CrestColor;
  symbol: CrestSymbol;
  dog: boolean;
  decor?: DecorId[];
  /** Lo que adorna la fachada (atrae visitantes). */
  facade?: FacadeId[];
  raven?: boolean;
  /** Día en que se montó la fiesta de la comarca. */
  feast?: number;
  /** Tema de color de las telas de cada sala (por id); sin él, los de la casa. */
  colors?: Record<string, TintId>;
  /** Tejado, paredes, rótulo y jardineras de la fachada (solo se ve). */
  look?: FacadeLook;
  /** El jardín de entre el edificio y el anexo (solo se ve). */
  garden?: GardenLook;
}

export interface PendingEvent {
  id: string;
  /** Héroes que aparecen en el suceso. */
  who: string[];
  text: Txt;
  options: { label: Txt; hint: Txt }[];
}

export interface ChainState {
  id: string;
  step: number;
  status: 'activa' | 'hecha';
  /** Veces que la historia se ha torcido (cada una, el paso vuelve más difícil). */
  twists: number;
  /** Quién fue al último paso (para mandar al mismo grupo al siguiente). */
  party?: string[];
  /** La del cronista, tras salir mal: el día en que el paso vuelve al tablón. */
  vuelve?: number;
  /** El último día que se venció a su jefe (en la historia o en su guarida). */
  vencido?: number;
  /** El día que se avisó de que ha vuelto más fuerte, y su mejor versión vencida (1, «(II)»). */
  avisado?: number;
  vez?: number;
  /** Sin recordatorios: lo pidió el jugador desde la carta. */
  callada?: boolean;
}

export interface Raid {
  day: number;
  /** La banda (`asaltos.bandas.<n>`); las partidas viejas traen el nombre. */
  band: Txt;
  strength: number;
  warned: boolean;
}

export interface RaidResult {
  day: number;
  band: Txt;
  bandits: number;
  defenders: string[];
  /** Repelido (lo mismo que `grade === 'repelido'`; las partidas de antes de los grados, solo esto). */
  won: boolean;
  /** El grado del asalto (desde la partida 9; con la v1 del motor, no lo trae: `gradeOf`). */
  grade?: RaidGrade;
  /** Defensores que acabaron heridos. */
  hurt: string[];
  stolen: number;
  /** Oro que cargaban los bandidos que cayeron antes de salir (vuelve a la cámara). */
  recovered?: number;
  /** La pelea sala a sala, segundo a segundo, para verla en la escena. */
  plan?: RaidPlan;
}

/**
 * Lo que pasa por la casa en un asalto (lo de pelear va con el registro común, `FightEvent`).
 * Los sitios son salas (por id), el patio ('patio') o el camino ('fuera'). Las figuras son
 * héroes, trabajadores o bandidos ('b0', 'b1'…).
 */
export type RaidHouse =
  /** Echan a andar hacia una sala vecina y llegan en `dur` segundos. */
  | { kind: 'move'; ids: string[]; to: string; dur: number }
  /** Se despierta y sale corriendo (los que duermen). */
  | { kind: 'wake'; id: string }
  /** Empiezan a pelear en una sala. */
  | { kind: 'fight'; at: string }
  /** En una sala pequeña no caben todos: espera en la puerta, o entra al caer uno de los suyos. */
  | { kind: 'turno'; id: string; espera: boolean }
  /** Empiezan a romper la puerta, y la rompen. */
  | { kind: 'door'; dur: number }
  | { kind: 'broke' }
  /** Empiezan con la cerradura de la cámara, y la abren. */
  | { kind: 'lock'; dur: number }
  | { kind: 'open' }
  /** Un bandido carga su saco. */
  | { kind: 'loot'; id: string; gold: number }
  /** Un bandido se pierde por el camino con lo que lleva. */
  | { kind: 'escape'; id: string; gold: number };

/** El registro de un asalto, en segundos desde que se oyen las botas: la casa y la pelea. */
export type RaidEntry = (RaidHouse | FightEvent) & { t: number };

/**
 * El registro viejo de los asaltos (los informes guardados antes del registro común): se lee
 * con `raidLog` (`core/assault.ts`).
 */
export type RaidStep =
  /** Echan a andar hacia una sala vecina y llegan en `dur` segundos. */
  | { t: number; k: 'move'; ids: string[]; to: string; dur: number }
  /** Se despierta y sale corriendo (los que duermen). */
  | { t: number; k: 'wake'; id: string }
  /** Empiezan a pelear en una sala. */
  | { t: number; k: 'fight'; at: string }
  /** Cae un defensor (herido, no muerto). */
  | { t: number; k: 'fall'; id: string }
  /** Cae un bandido; si cargaba oro, se recupera. */
  | { t: number; k: 'down'; id: string; gold: number }
  /** Empiezan a romper la puerta, y la rompen. */
  | { t: number; k: 'door'; dur: number }
  | { t: number; k: 'broke' }
  /** Empiezan con la cerradura de la cámara, y la abren. */
  | { t: number; k: 'lock'; dur: number }
  | { t: number; k: 'open' }
  /** Un bandido carga su saco. */
  | { t: number; k: 'loot'; id: string; gold: number }
  /** Un bandido se pierde por el camino con lo que lleva. */
  | { t: number; k: 'escape'; id: string; gold: number }
  /** Un golpe: quién, a quién y cuánta vida le quita. */
  | { t: number; k: 'hit'; from: string; id: string; amount: number; crit?: boolean }
  /** Habilidad de un héroe y curas. */
  | { t: number; k: 'skill'; id: string; skill: AbilityId }
  | { t: number; k: 'heal'; from: string; id: string; amount: number }
  /** Ocasión de crítico de un héroe (hasta su siguiente golpe). */
  | { t: number; k: 'chance'; id: string };

/**
 * Cómo acaba un asalto (por grados, desde la v2 del motor): repelido (no se llevan nada), se
 * llevaron algo o saqueo. Solo se llevan algo los bandidos que llegan a la cámara, cargan y salen
 * con ello.
 */
export type RaidGrade = 'repelido' | 'algo' | 'saqueo';

/** Lo que sale de un asalto jugado (core/assault.ts). */
export interface AssaultOutcome {
  plan: RaidPlan;
  fell: string[];
  fought: string[];
  downed: number;
  escaped: number;
  stolen: number;
  recovered: number;
  /** La vida con la que acabó cada héroe (0–1). */
  hp?: Record<string, number>;
  /** Bandidos que llegaron a la cámara y cargaron, y cuántos de ellos salieron con lo suyo. */
  looted?: number;
  away?: number;
  /** El grado (`raidGrade`); los de antes de los grados no lo traen (`gradeOf`). */
  grade?: RaidGrade;
  /** El sobredaño de cada héroe que cayó (CB5), en partes de su vida entera. */
  over?: Record<string, number>;
  /** Lo que ha tumbado cada héroe (para las gestas). */
  mata?: Record<string, Tumbados>;
  /** Alguno de los nuestros ha ardido. */
  fuego?: true;
}

export interface RaidPlan {
  /** Camino de los bandidos: del recibidor a la cámara (ids de sala). */
  route: string[];
  /** Dónde está cada uno al empezar. */
  start: Record<string, string>;
  /** Lo que pasa (léase con `raidLog`: los informes viejos traen `steps` en su lugar). */
  log?: RaidEntry[];
  steps?: RaidStep[];
  /** Segundo en el que acaba todo. */
  end: number;
  /** Vida de cada uno al empezar (los informes viejos no la traen). */
  hp?: Record<string, number>;
  /** Qué banda es y el tipo de cada bandido (`core/bandas.ts`): su aspecto en la escena. */
  banda?: number;
  tipos?: Record<string, string>;
  /** Quien empieza en el balcón del recibidor (tira al patio desde arriba), si lo hay. */
  balcon?: string;
  /**
   * Versión del motor con que se jugó (`ENGINE`, sin ella la 1). El registro va entero, así que
   * no hace falta para verlo: queda apuntada por si una escena tiene que saber cómo leerlo.
   */
  engine?: number;
}

/** Contadores de la partida: hazañas, desafíos y récords. */
export interface Stats {
  missions: number;
  wins: number;
  brilliant: number;
  trophies: number;
  goldEarned: number;
  maxLvl: number;
  /** Último día con una baja (muerte); para «días sin bajas». */
  lastDeath: number;
  raids: number;
  /** Asaltos repelidos sin que nadie caiga herido. */
  cleanRaids?: number;
  chains?: number;
  /** Incidentes de la taberna resueltos. */
  incidents?: number;
  /** Ladrones tumbados (en la cámara o en la puerta). */
  thieves?: number;
  /** Rumores de la barra apuntados. */
  rumors?: number;
  /** Objetos creados en los talleres. */
  crafted?: number;
  /** Héroes vestidos en la sastrería. */
  dressed?: number;
  /** Salas pintadas. */
  painted?: number;
  /** Puntos de atributo ganados entrenando. */
  trained?: number;
  /** Caídos que han vuelto del velo. */
  revived?: number;
  /** Expediciones de vuelta, parajes vistos por primera vez y fardos recuperados. */
  expeditions?: number;
  expSites?: number;
  expBundles?: number;
  /** Jarras que se han bebido los visitantes del salón. */
  beerServed?: number;
  /** Veces que se ha recogido a mano la caja del salón. */
  tills?: number;
  /** Raciones y jarras recogidas a mano de la cocina y la bodega. */
  gathered?: number;
  /** Héroes que se han levantado curados del catre de la enfermería. */
  healed?: number;
  /** Pociones preparadas y objetos mejorados en los talleres. */
  potions?: number;
  tempered?: number;
  /** Encargos de peligro 3 cumplidos y jefes vencidos (en encargos y guardianes de expedición). */
  hardWins?: number;
  /** Grandes encargos cumplidos (`core/grandes.ts`). */
  grandes?: number;
  /** Lo hecho con amigos: regalos mandados, visitas a su taberna y a la propia, y expediciones juntos. */
  regalos?: number;
  visitas?: number;
  recibidas?: number;
  juntos?: number;
  bosses?: number;
  byType: Partial<Record<QuestType, number>>;
}

/** Cómo se llega a la apertura del gremio: se compara entre intentos. */
export interface Arrival {
  day: number;
  heroes: number;
  gold: number;
  rep: number;
  trophies: number;
  facilities: number;
  fallen: number;
  score: number;
}

/** Un objetivo en curso: el contador al salir (los de contar), lo que pide y su premio. */
export interface ActiveGoal {
  id: string;
  text: Txt;
  base: number;
  target: number;
  reward: Reward;
}

/** Objetivos: los tres en curso, cuántas veces se ha cumplido cada uno y el historial. */
export interface Goals {
  active: ActiveGoal[];
  done: Record<string, number>;
  log: { day: number; text: Txt; reward: Txt }[];
}

export interface Reward {
  gold?: number;
  rep?: number;
  /** Rareza del equipo de regalo. */
  item?: Rarity;
  /** Algo que se ve (pieza de fachada o tema de color). */
  unlock?: UnlockId;
}

export type GameOver = { kind: 'victoria' | 'derrota'; text: Txt; score: number } | null;

/** Las piezas entre las que se elige al entrar en un rango. */
export interface PremioRango {
  /** Índice de `RANKS`. */
  rango: number;
  piezas: Item[];
  /** A quien ya jugaba antes de los escalones: lo cuenta entero, y la fama que tenía si bajó. */
  estreno?: { antes?: number };
  /** No es de un rango, sino de la revancha contra este jefe. */
  jefe?: { boss: BossKind; vez: number };
}

export interface GameState {
  version: number;
  seed: string;
  /** Estado del generador aleatorio: la partida es reproducible. */
  rng: number;
  uid: number;
  /**
   * El árbol de habilidades (4d): lo investigado por clase y los pergaminos encontrados. Lo llena la
   * sala del árbol; sin él, cada héroe lleva solo el nodo inicial de su clase.
   */
  arbol?: ArbolState;
  /** El Roble, la sala que investiga el árbol (`core/roble.ts`); sin él, en ruinas y sin cola. */
  roble?: RobleState;
  /** El Palomar, la torre de lo online (`core/palomar.ts`); sin él, en ruinas y en su sitio. */
  palomar?: PalomarState;
  day: number;
  gold: number;
  rep: number;
  /** Lo ganado este mes de verdad, para el tablón de renombre (`core/temporada.ts`). */
  temporada?: Temporada;
  /** Lo sonado de los últimos días, para la gaceta de El Palomar (`core/gaceta.ts`). */
  hechos?: Hecho[];
  /** Deuda ya pagada al prestamista. */
  paid: number;
  /** Segundos que lleva el día de hoy (el reloj se para con el juego cerrado). */
  clock?: number;
  /** Lo que la caja de hoy ya ha entregado durante el día (en la bolsa de la barra). */
  till?: number;
  /** Lo que ya se ha recogido de la caja hoy (lo demás espera en la bolsa: `core/collect.ts`). */
  tillTaken?: number;
  /**
   * La cola de cada cocina y bodega (sala → raciones y jarras hechas que esperan a que se recojan,
   * con decimales): `core/collect.ts`. `queueAt`: la parte del día hasta la que está contada.
   */
  queue?: Record<string, { food?: number; beer?: number }>;
  queueAt?: number;
  /** Raciones en la cocina y la despensa, y jarras en la bodega. */
  food: number;
  beer: number;
  /** Lo que hizo cada sala anoche (para enseñarlo flotando al amanecer). */
  yields?: RoomYield[];
  /** Las salas y el patio. */
  building: Building;
  /** Nivel de cada instalación de antes, sacado del edificio (ver core/rooms.ts). */
  fac: Facilities;
  heroes: Hero[];
  candidates: Hero[];
  /** Los que se unieron en una expedición y, a la vuelta, esperan tu respuesta: contratarlos, que
   * esperen en la barra o que se vayan. */
  joiners?: Hero[];
  /** Trabajadores de la casa y gente que ha venido a pedir trabajo. */
  workers: Worker[];
  seekers: Worker[];
  /** El anuncio de la barra: qué oficio se busca y desde qué día. Se quita al contratar a uno. */
  ad?: { trade: Trade; day: number };
  quests: Quest[];
  missions: Mission[];
  reports: Report[];
  inventory: Item[];
  trophies: Trophy[];
  fallen: Fallen[];
  /** Resumen del último amanecer (vacío el primer día). */
  dawn: DawnEvent[];
  flavor: Txt;
  over: GameOver;
  /** Notas del tutorial ya leídas ('*' = sin consejos). */
  tips?: string[];
  /** Notas atrasadas al volver a recibirlas: ya no saltan, se leen en la guía (`ui/tips.ts`). */
  tipsCalladas?: string[];
  /** Avisos de novedades ya vistos (`core/novedades.ts`); sin el campo, ninguno. */
  seenNews?: string[];
  /** Pociones hechas en la alquimia, para llevar a las expediciones (como las raciones). */
  potions?: number;
  /** Día en que se abrieron las expediciones (llegó la carta del veterano). */
  expOpened?: number;
  /**
   * Toca pedir nombre a la taberna (se pide al pagar la deuda, y una vez a las partidas de antes
   * de que existiera el aviso) si aún lleva el de serie.
   */
  askName?: boolean;
  /** «La deuda» (30 días) o modo libre tras pagarla. */
  mode?: 'deuda' | 'libre';
  /** Resumen de la llegada a la apertura; se enseña una vez al pagar la deuda. */
  opening?: Arrival & { seen: boolean };
  stats?: Stats;
  /**
   * El bestiario: cada enemigo vencido (clave en `core/bestiary.ts`), cuántas veces y el primer día.
   * Con Beta, también las veces que ha ganado él (`lost`; con `n` 0, aún sin vencer).
   */
  bestiary?: Record<string, { n: number; day: number; lost?: number }>;
  /** Hazañas: cuántos niveles se han cobrado de cada una. */
  feats?: Record<string, number>;
  /** Objetivos siempre activos (sustituyen a los desafíos del mes). */
  goals?: Goals;
  /** Cosas que se ven ganadas con hazañas y objetivos (las de serie no se apuntan). */
  unlocks?: UnlockId[];
  /** Días de pago seguidos sin poder pagar los salarios (modo libre). */
  unpaid?: number;
  /** Asalto en camino (si `warned`, el jugador lo sabe). */
  raid?: Raid | null;
  /** Sin asaltos hasta este día (tras repeler uno, se corre la voz). */
  truce?: number;
  /** Cómo es la taberna: nombre, escudo, decoración, personal y mascota. */
  custom?: Custom;
  /** Amenaza regional (0–100): crece si se ignoran o fallan las historias. */
  threat?: number;
  /** Suceso de la taberna esperando una decisión. */
  event?: PendingEvent | null;
  /** Lo que pasó con la última decisión (para avisar). */
  lastChoice?: Txt | null;
  /** Cadenas de misiones empezadas. */
  chains?: ChainState[];
  /** El último grupo que salió de misión («Como la última vez» en la hoja del encargo). */
  lastParty?: string[];
  /** Lo ganado y gastado el día `dia` (`core/cuenta.ts`). */
  cuentaOro?: { dia: number; entra: number; sale: number };
  /** El último pago hecho (cuota a Merlo y salarios): la interfaz enseña el cobro ese amanecer. */
  payday?: { day: number; debt: number; wages: number };
  /**
   * El pago de hoy sin cubrir: Merlo espera en la puerta (el día no sigue) mientras se vende del
   * arcón o se ve el anuncio (uno por pago). Rendirse (`giveUp`) es perder la taberna.
   */
  short?: { day: number; debt: number; wages: number };
  /** Ya se le dieron los abalorios de Fausto (a las partidas de antes, al cargarlas). */
  keepsake?: boolean;
  /** Lugares de la comarca ya visitados (levantan la niebla del mapa). */
  explored?: string[];
  /** Día en que un espía de los bandidos estudió la casa (más riesgo de asalto unos días). */
  scout?: number;
  /** Oro que no cabía en la cámara y se ha perdido desde el último amanecer. */
  spilt?: number;
  /** Último asalto, para verlo en la escena al amanecer. */
  lastRaid?: RaidResult | null;
  /** El asalto de esta noche, jugado en directo (lo usa el anochecer en lugar de jugarlo solo). */
  raidLive?: { day: number; result: AssaultOutcome };
  /** Informe de la pelea contra un jefe de esta noche (para el aviso del amanecer). */
  lastFight?: string | null;
  /**
   * Borrador de obras guardado para luego (las obras apuntadas, sin pagar): se recupera al volver
   * al modo obras. Son acciones del reductor (`Action` de `game.ts`).
   */
  worksDraft?: readonly { type: string }[];
  /** Lo que se está creando o desmontando en los talleres (ver `core/crafting.ts`). */
  crafts?: Craft[];
  /** Las salas que se están pintando. */
  paints?: Paint[];
  /** Materiales guardados (ver `core/materials.ts`). */
  mats?: Mats;
  /**
   * Los últimos trabajos de taller que han terminado (acabados o cancelados), para que la escena
   * sepa cómo acabó el que desaparece de `crafts`. Solo los más recientes.
   */
  craftLog?: CraftEnd[];
  /** Los últimos incidentes que han acabado, y cómo (ver `IncidentEnd`). */
  incidentLog?: IncidentEnd[];
  /** Recetas aprendidas (las de serie no se apuntan). */
  recipes?: RecipeId[];
  /** Ya tiene las armas por hilos (Beta; `core/hilos.ts`). */
  hilos?: boolean;
  /** Grupo que acaba de llegar ante su jefe con el juego abierto (la interfaz avisa). */
  bossWait?: string | null;
  /** Incidentes en marcha (uno a la vez). */
  incidents?: Incident[];
  /** Tutorial guiado (fase 2a): sin él, no hay (partidas viejas o saltado). */
  tutorial?: Tutorial;
  /** Rumor que se oye ahora en la barra (solo con el juego abierto). */
  rumor?: Rumor;
  /** Lo último que ha pasado con los incidentes, para el aviso de la interfaz (de paso). */
  incidentNews?: { t: Txt; k: ChipKind; glow?: Glow; exp?: string }[];
  /** Rango más alto ya anunciado (para avisar al subir; ver `core/ranks.ts`). */
  rankSeen?: number;
  /** Escalón más alto ya premiado (`gradoDe`); sin él, una partida de antes de los escalones. */
  grado?: number;
  /** Los premios de rango por elegir, el primero delante (`core/ranks.ts`). */
  premios?: PremioRango[];
  /** La fama que tenía antes de estrenar los escalones, si se le bajó (`FAMA_ESTRENO`). */
  famaAntes?: number;
  /** Ya lleva la fama con la curva de rangos del 28 de diciembre (`estrenaCurva`). */
  famaCurva?: true;
  /** Noches seguidas sin nadie fuera de encargo (la comarca se olvida del gremio). */
  quiet?: number;
  /** El rango que se perdió por falta de encargos (para avisar al recuperarlo). */
  rankLost?: number;
  /**
   * Historial de encargos resueltos, el más nuevo primero (el correo solo guarda los últimos
   * informes; esto, un resumen corto de cada uno, con tope `QUEST_LOG_KEEP`).
   */
  questLog?: QuestLogEntry[];
  /** Hora real (ms) de la última vez que se guardó con el juego abierto (tiempo que corre solo). */
  /** Los caminos dan miedo hasta este día (incluido): viene menos gente al salón. */
  roadFear?: number;
  lastSeen?: number;
  /** Sucesos nocturnos: la última noche ya tirada y el último día de cada suceso (`core/night.ts`). */
  nights?: NightLog;
  /** El forastero de la tormenta, si está en el salón (ver `core/stranger.ts`). */
  stranger?: Stranger | null;
  /** El mensajero tardío, si está llamando a la puerta (ver `core/messenger.ts`). */
  messenger?: Messenger | null;
  /**
   * Lo que ha pasado esta noche con el juego abierto (el ladrón, el mensajero…): no sale en avisos
   * sueltos; se cuenta al amanecer, en la carta.
   */
  nightLines?: DawnEvent[];
  /** La pesadilla de esta noche, si la hay (ver `core/nightmare.ts`). */
  nightmare?: Nightmare | null;
  /** El gato de caza por la noche (ver `core/nightCat.ts`); se recoge al amanecer. */
  nightCat?: NightCat | null;
  /** Expediciones fuera (ver `core/expedition.ts`). */
  expeditions?: Expedition[];
  /** Los que están fuera con los de un amigo. */
  compartidas?: Compartida[];
  /** Récord de lejanía (días) de cada rumbo. */
  expBest?: Partial<Record<Heading, number>>;
  /** Parajes vistos y fardos perdidos, en el mapa de rumbos (bloque 3). */
  expSites?: ExpSite[];
  expBundles?: ExpBundle[];
}

/** Un héroe da vueltas en la cama la noche del día `day`; `eased`: ya se le llevó el trago. */
export interface Nightmare {
  day: number;
  hero: string;
  eased?: boolean;
}

/** El gato caza `n` ratas en la sala `room` la noche del día `day`. */
export interface NightCat {
  day: number;
  room: string;
  n: number;
}

/** El mensajero tardío: llama a la puerta la noche del día `day` con un encargo urgente. */
export interface Messenger {
  day: number;
  /** Reloj (s) en que llamó (se va a los `MESSENGER_WAIT` s si nadie le abre). */
  at: number;
  /** El encargo que trae (ya hecho: la tarjeta lo enseña tal cual). */
  quest: Quest;
  /** El de guardia (id) que estaba despierto cuando llamó y le recogerá el recado. */
  guard?: string;
  /** Ya se ha ido de la puerta sin que nadie le atendiera (se cuenta al amanecer). */
  gone?: boolean;
}

export interface NightLog {
  /** Último día cuya noche ya se ha tirado (una vez por noche). */
  rolled: number;
  /** Último día en que pasó cada suceso (para no repetirlo enseguida). */
  last: Record<string, number>;
}

/** El forastero de la tormenta: llegó la noche del día `day` y se va al día siguiente a mediodía. */
export interface Stranger {
  day: number;
  /** Reloj (s) de la noche en que entró (la escena le ve entrar si aún es reciente). */
  at: number;
}
