/** Lo que pinta el visor de una expedición (lo rellena `ui/expedition.ts`, `marchNow`). */
import type { FoeKind } from '../../core/journey';
import type { BossFight, ExpKind, ExpWeather, Heading } from '../../core/model';
import type { Terrain } from '../../data/places';
import type { Dress } from '../../data/custom';
import type { ExpEvent } from '../../data/expEvents';
import type { CombatSetup } from '../../core/combat';
import type { FoeArt } from '../../art/foes';
import type { BossKind } from '../../data/bosses';
import type { PixelBuffer } from '../../art/pixel';
import type { Script } from './replay';
import type { EstadoR3 } from './vfx-r3';

/**
 * Un sitio que el bioma no tiene, para una pelea (con Beta): los pinares quemados de la loma de
 * Ceniza, la boca de la cueva de la Sierpe y el vado de la bestia (sus jefes); `gruta`, dentro de
 * una cueva (la pelea al entrar en una cueva de una expedición; `gruta.ts`). `cueva` (pelear
 * delante de la boca) vale también fuera de la sierra, por si hace falta.
 */
export type Lugar = 'quemado' | 'cueva' | 'vado' | 'gruta';

/** Lo que hacen ahora. */
/** Lo que hacen: andar, pelear, acampar o esperar parados (un suceso, un jefe a la vista). */
export type MarchMode = 'walk' | 'fight' | 'camp' | 'wait';

export interface MarchNow {
  seed: string;
  terrain: Terrain;
  crew: BossFight['heroes'];
  mode: MarchMode;
  night: boolean;
  /** De vuelta a casa (andan hacia la izquierda). */
  home: boolean;
  /** Contra qué pelean, si pelean. */
  foe: FoeKind;
  /** Lo salvaje del sitio (0 cerca de casa, 1 muy lejos). */
  wild: number;
  /** El último suceso, si es reciente (sale en un bocadillo). */
  last?: ExpKind;
  /**
   * Hora del día para la luz (0–24, con decimales; 0 medianoche): andan de 7 a 19 y acampan de
   * 19 a 7, así el alba cae en el campamento y la niebla de la mañana al echar a andar.
   */
  hour?: number;
  /** El tiempo del día en el rumbo (`expWeather`). */
  weather?: ExpWeather;
  /** Día de la expedición (para la luna y la semilla del tiempo). */
  day?: number;
  /** Lo de la sastrería de cada héroe (por id): el traje y el color, como en la taberna. */
  dress?: Record<string, Dress>;
  /** La última pelea se ganó (al acabar, los que quedaban caen). */
  won?: boolean;
  /** El rumbo (el guardián que sale a la vista es el suyo). */
  heading?: Heading;
  /** El enemigo de verdad (rumbo y número en `expediciones.enemigos`, o el guardián): su dibujo. */
  /**
   * (`vuelta`: el guardián que vuelve, más grande; `tormenta`: llegó con el cielo cerrado, y
   * mientras pelean hay tormenta, la de su rumbo.)
   */
  rival?: {
    heading: Heading;
    idx: number;
    guardian?: boolean;
    vuelta?: number;
    tormenta?: boolean;
  };
  /** La pelea de verdad (la que guarda el diario): el visor la repite tal cual (`replay.ts`). */
  sim?: CombatSetup;
  /**
   * Segundos de pelea por segundo del visor: al repetirla, 1 (el botón de acelerar adelanta el
   * reloj); en directo, sin poner: tan deprisa como haga falta para que quepa en su hora.
   */
  pace?: number;
  /** El paso del reloj de la taberna (×½, ×2…): la pelea de la tira cabe en lo que dura su hora. */
  reloj?: number;
  /** El suceso que tienen delante mientras esperan a que elijas (con un jefe, cuál). */
  event?: { kind: ExpEvent; foe?: number };
  /**
   * Los muñecos de la pelea ya escogidos (los encargos: los calcados de su familia, como la tira).
   * Sin rival ni esto, los de dibujo viejo de `foe`.
   */
  foes?: FoeArt[];
  /**
   * La pelea da vueltas sin que caiga nadie (los encargos: mientras dura, aún no se sabe cómo
   * acaba; al saberse, caen o se retiran).
   */
  loop?: boolean;
  /**
   * Cuánto lleva la pelea (0–1) al abrir el visor (los encargos): se repite desde ahí, no desde
   * el principio.
   */
  fightU?: number;
  /** Un jefe de los encargos al otro lado: en pie mirando o, ya vencido, caído. */
  jefe?: { kind: BossKind; down: boolean; guardian?: string };
  /** Parados haciendo lo suyo: a ratos trabajan con su arma (los encargos, en la faena). */
  work?: boolean;
  /** El carro de la escolta, detrás del grupo. */
  cart?: boolean;
  /** El botín a la espalda de los sanos al volver (`rico`: con oro asomando, el de delante). */
  loot?: 'rico' | 'saco';
  /** Cuántos llevan saco (los sanos, de delante atrás); sin poner, todos los sanos. */
  sacks?: number;
  /** En retirada: andan más deprisa. */
  hurry?: boolean;
  /** En retirada: de vez en cuando, uno se para un momento a mirar atrás. */
  glance?: boolean;
  /** Parados celebrándolo (brazos arriba y saltitos): vencido un jefe o ganada una pelea. */
  cheer?: boolean;
  /** Parados mirando alrededor (al llegar al sitio). */
  look?: boolean;
  /** Perdida la pelea, los enemigos se quedan en pie viéndolos marchar. */
  stay?: boolean;
  /** El sitio del jefe, si no es el de su bioma (solo la pelea de jefe, con Beta). */
  lugar?: Lugar;
  /** De noche, con la luna algo más fuerte (J5: la pelea de un jefe que se resolvió sola). */
  luna?: boolean;
  /** La pelea en directo (T3.4, con Beta: los jefes en el visor). */
  vivo?: Vivo;
  /**
   * Lo que va en el suelo de la pelea, bajo la gente (la telegrafía de T3.3), en píxeles de la
   * escena: en directo y en «Ver la pelea».
   */
  suelo?: (b: PixelBuffer) => void;
}

/** Lo que se le ve encima a un héroe mientras le dura: un estado, su barrera o que provoca. */
export type Encima = EstadoR3 | 'barrera' | 'provoca';

/**
 * Una pelea que el visor pinta en directo (T3.4): la manda la simulación y el guion crece con ella;
 * quien la pinta dice por dónde va. Los muñecos enemigos van en `foes`, uno por unidad (el jefe, el
 * primero; los que invoca nuevos, al final).
 */
export interface Vivo {
  /** El guion de la pelea hasta ahora (`replay.ts`, `Guion`). */
  script: Script;
  /** Segundos de pelea que se ven ahora (antes de 0, la entrada: el grupo llega andando). */
  at: number;
  /** Lo que dura la entrada (s). */
  entrada: number;
  /** El jefe de la historia (sus efectos), si lo es. */
  jefe?: BossKind;
  /** O el enemigo de la pelea, si es otro (un guardián): para el cielo que trae (`cielo-fase.ts`). */
  foe?: string;
  /** Los de la segunda línea (por muñeco): los que pegan de lejos o lanzan conjuros (CB8). */
  atras: readonly boolean[];
  /**
   * Con las dos líneas del motor (T4.4; el guion trae la línea de cada uno, sus viajes y sus
   * avances): cuántos px de la escena es un paso y si es el móvil (algo más juntos).
   */
  filas?: { paso: number; movil: boolean; huecos?: boolean };
  /** El héroe elegido (o el que se arrastra) y su color: su contorno late, para saber a quién se manda. */
  resalta?: { id: string; color: string };
  /** Acabada: cómo y cuándo (s de pelea). Ganada, lo celebran; perdida, se retiran. */
  fin?: { won: boolean; at: number };
  /**
   * El otro bando, si también son héroes (un duelo): quiénes, la misma pelea contada desde su lado
   * (`enPareja`) y si ganan. Con `filas`; `foes` y `atras` no cuentan. Sus sitios, en `cajas.foes`.
   */
  contra?: {
    crew: BossFight['heroes'];
    dress?: Record<string, Dress>;
    script: Script;
    won?: boolean;
    /** Lo que lleva encima ahora cada uno de un bando y del otro (aquí no lo cuentan los sucesos). */
    encima?: { heroes: readonly Encima[][]; foes: readonly Encima[][] };
  };
}
