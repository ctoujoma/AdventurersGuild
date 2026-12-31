/**
 * La escena del gremio por salas, en 3D pixelado: cada sala es una caja de verdad detrás del
 * plano de corte, con sus muebles como figuras planas y la luz de sus faroles; fuera, el cielo,
 * el patio y los tejados. Se maneja igual que la taberna dibujada (mismos métodos), para que la
 * interfaz no tenga que saber cuál está mirando.
 *
 * La cámara es la 2D de siempre (arrastre, inercia, zoom entero y límites): lo que encuadra en
 * el plano de corte es justo lo que se ve, píxel a píxel. Los toques se resuelven ahí mismo.
 */
import {
  deepReach,
  inked,
  knock,
  stepSwing,
  wallStop,
  type Swing,
  type SwingSpec,
} from './balanceo';
import {
  MAX_GLOWS,
  emptyMask,
  glassMaterial,
  rainMask,
  rainMaterial,
  rainSurfaces,
} from './lluvia';
import { CLEAR, approach, weatherAt, weatherOf, type Weather, type WeatherKind } from '../weather';
import { tinyDigits } from '../../art/digits';
import { GRASS_FRAMES, grassTuft, lawnTex, type TuftKind } from '../../art/grass';
import { Rng } from '../../core/rng';
import { inPaso, isShaft } from '../../core/rooms';
import {
  BufferGeometry,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  Object3D,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  Texture,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
  DepthTexture,
  UnsignedIntType,
  type ShaderMaterial,
} from 'three';
import { P, darker } from '../../art/palette';
import { PixelBuffer, bayer, rgba, toHex } from '../../art/pixel';
import type { Building, Duel, Rarity, RaidResult, Room, RoomYield } from '../../core/model';
import { ROOMS } from '../../data/rooms';
import { INCIDENTS } from '../../data/incidents';
import { TINTS, type GardenEdgeId, type RoofId, type TintId } from '../../data/custom';
import { paintOver, stripeOf } from './pintura';
import { Camera, MAX_ZOOM, ZOOM_TIME, crispBelow, crispNear, stepZoom } from '../camera';
import { fpsCap, frameGate } from '../../platform/frames';
import { Soltura } from '../soltura';
import { dropFondo } from './fondo';
import { Paced } from '../../art/paced';
import { memo, memoOf, memoRound } from './memo';
import { corrido, MONTADO, siluetas, trozo, type Silueta } from './montaje';
import { GROUND } from '../geometry';
import { Particles, WEARY_OUT, type Particle, type PKind } from '../particles';
import * as Prop from '../props';
import type {
  Point,
  SceneCallbacks,
  SceneCraft,
  SceneCraftEnd,
  SceneModel,
  ScenePaint,
  SoundName,
  Gesto,
} from '../scene';
import { potionIcon, rackIcon } from '../../art/items';
import { hasLegend } from '../../art/heroes/gear';
import { LANTERN, dummy, furnish, gearRoom, type Glow, type RGB } from './furniture';
import { chalkPlan } from './ruina';
import { NOTE_AT, awayGroups, awayNote, awayPaper, bedNote, cloakOf, madeBed } from './fuera';
import { quiltRamp } from './salas/camas';
import { towerLampY, watchtower } from './salas/torre';
import {
  BLIND,
  CANDLE,
  markWall,
  takeWallActs,
  snuffable,
  takeWallCloths,
  TURNS,
  type ActId,
  type PoiKind,
  type React,
  type Round,
} from './salas/kit';
import { FLIGHT_Z, flightArt, goesRight } from './stairs';
import { dress, tintOf } from './salas/tintes';
import {
  Crowd,
  DRINK_TIME,
  MUG_GONE,
  MUG_LANDS,
  TOPE_LIGERO,
  WALK_Z,
  type Hit,
  type PaintSpan,
  type Poi,
  type Talk,
} from './crowd';
import { drawGoal, goalBox, goalIcon, type GoalIcon } from './goalMark';
import { clothOf } from '../../art/heroes/hero';
import { LAWN_D, tuftAllowed, yardBushes, yardTrees } from './patio';
import { bushCnc, oakCnc, pineCnc } from './arboles';
import { moodGround, moodTuft, softened } from './suelo';
import {
  CLOISTER_W,
  cloisterParts,
  type CloisterParts,
  COL_R,
  EDGE_Z,
  LIME,
  PARAPET,
  SPRING,
  LAMP_Z,
  PIECE_Z,
  VERGE_Z,
  cloisterEnd,
  cloisterSide,
  eaveFront,
  flowerFace,
  hedgeFace,
  leafTex,
  edgeArt,
  galleryFloor,
  paintGround,
  pieceArt,
  BUCKET,
  PLANT,
  railFace,
  verge,
} from './jardin';
import { RobleArt } from './roble';
import { TerrenoArt } from './roble/terreno';
import { Pets, kindOf, type Perch, type PetId } from './pets';
import { IncidentArt } from './incidents';
import { FLAME_FRAMES, FLAME_H, FLAME_W, flameStrip } from './flame';
import type { Mat } from './volume';
import { PalomarArt } from './palomar';
import { sitioPalomar } from './palomar/sitio';
import { costados } from './cuerpo';
import { RaidShow, isBandit } from './raid';
import { pintaCapa } from '../intenciones';
import { DAY_SECONDS, WORK_END } from '../../core/balance';
import { catHunts, duelLog, nappers } from '../../core/incidents';
import { CRIT_SOUND, NUMBER_COLOR, numberOf } from '../fightLook';
import type { AssaultRun } from '../../core/assault';
import { HEARTH_RIGHT, NO_LOOK, type MatsLook, type SalonLook } from './salon';
import {
  DECK,
  EDGE,
  GAL_STEPS,
  deckEnd,
  deckTop,
  deckUnder,
  fascia,
  galleryOf,
  railing,
  shadeFloor,
  shadeWall,
  spiralPiece,
  type Gallery,
} from './galeria';
import {
  BALC_OUT,
  BALC_Z0,
  BALC_Z1,
  WALK_Z0,
  WALK_Z1,
  balconyEnd,
  bracket,
  hasWalk,
} from './pasarela';
import {
  pocasLuces,
  RELIEF_MARCH,
  Look,
  MAX_BOXES,
  MAX_LIGHTS,
  mesh,
  haloMesh,
  quad,
  sharedUniforms,
  type Corners,
} from './gl';
import type { LightZone } from './lightGrid';
import { route, type Place } from './people';
import {
  CELL_W,
  DEPTH,
  PATIO_W,
  PARTITION,
  PITCH,
  ROOF_H,
  SLAB,
  WALL,
  YARD_D,
  colX,
  gardenSlots,
  floorTop,
  floorY,
  focusPoint,
  interior,
  roofLift,
  roofRuns,
  roomsLayout,
  sidesOf,
  type Rect,
  type RoomsLayout,
  type Side,
} from './layout';
import { Sky, type Daylight, type NightLight } from './sky';
import {
  backWall,
  takeWindows,
  bare,
  caveBack,
  caveCells,
  earthBuf,
  ceilingTex,
  facade,
  facadeSteps,
  floorTex,
  groundTex,
  mirror,
  outerSide,
  palisade,
  roofTiles,
  ruined,
  scaffold,
  DOOR_H,
  DOOR_U0,
  DOOR_U1,
  doorJamb,
  doorPanel,
  sideTex,
  sideReveal,
  SIDE_WIN,
  stable,
  stairBack,
  outsideSteps,
  STREET_LEAF,
  streetLeaf,
  stairCells,
  themeOf,
  type Theme,
} from './textures';
import { BACK, EYE, LIFT, eyeOf, frustum, pinShift, project, scaleAt, type View } from './view3d';
import { GAME_TOP, SPOT } from './salas/recibidor';
import { t } from '../../textos';
import { isBeta } from '../../core/motor/beta';

/** Duración del día de la escena hasta que anochece (el reloj de verdad llega con el día vivo). */
const DAY_LENGTH = 720;
/**
 * La hora del reloj, llevada a la curva de luz (hecha para una jornada hasta 0,82): la jornada se
 * estira hasta `WORK_END` y la noche se hace oscura en su primera parte (luego, noche cerrada).
 */
function lightTod(tod: number): number {
  if (tod <= WORK_END) return (tod / WORK_END) * 0.82;
  const dark = WORK_END + 0.1;
  if (tod <= dark) return 0.82 + ((tod - WORK_END) / (dark - WORK_END)) * 0.15;
  return 0.97 + ((tod - dark) / (1 - dark)) * 0.03;
}
/** Cámara lenta del asalto mientras se arrastra a alguien (parte del ritmo normal). */
const RAID_SLOW = 0.3;
/** Cada cuánto aparece uno de los que faltan por dibujar, con mucha gente en casa (ms). */
const TRAE_CADA = 200;
/** La vista previa de un color en una sala: lo que dura y lo que tarda el fundido. */
const PREVIEW_S = 3.5;
const FADE_S = 0.6;
/** La parte de la resolución a la que se pinta lo 3D de lejos en el modo rendimiento. */
const LITE_RES = 0.67;
/** Lo que tiene que correr la vista para bajar la resolución al mover (píxeles CSS por segundo). */
const SUELTA_MIN = 24;
/** Lo que ruedan los dados de los de guardia al tirarlos (s). */
const DICE_ROLL = 0.5;
/** Hasta dónde llega la luz de cada antorcha del asalto. */
const RAID_TORCH_R = 95;
/**
 * Su fuerza: dentro y fuera. En el patio, menos: van dos juntas y, sumadas, dejaban a todos a plena
 * luz, como si no fuera de noche.
 */
const RAID_TORCH = { dentro: 1.25, fuera: 0.62 };
/** Los faroles de la noche: el del mensajero (abierto) y el del ladrón (tapado, apenas alumbra). */
const MESSENGER_LAMP = { r: 70, power: 0.95, halo: 9 };
const THIEF_LAMP = { r: 52, power: 0.85, halo: 6 };
/** El del ladrón caído al suelo en la pelea, ya destapado: alumbra el duelo. */
const THIEF_LAMP_FALLEN = { r: 110, power: 1.6, halo: 8 };
/** Cada cuánto llama a la puerta el mensajero (s de la escena). */
const KNOCK_EVERY = 2.8;
/** Al acabar el asalto, segundos que sigue de noche antes de amanecer. */
const RAID_AFTER = 3;
/**
 * Terreno de más a cada lado del mundo: al fondo la perspectiva lo estrecha a la mitad y, con
 * el zoom más alejado y una esquina en el centro, la vista llega muy lejos.
 */
const TERRAIN_PAD = 3200;
/** Ancho del trozo de terreno o de tierra que se repite hasta allí. */
const TILE = 512;
const DAWN_LIGHT = 0.65;
/** Lo que tarda en cerrarse la noche desde que se acuestan (parte del día). */
const NIGHT_CLOSE = 0.1;
const NEAR = 20;
const FAR = EYE + 400;
/** Lo que tarda en levantarse una sala al pagar las obras (s). */
const RAISE = 2.4;
/** Lo que se quiere ver al empezar en un teléfono (en el mundo): el ancho del salón, y de alto una planta y algo. */
const START_W = 240;
const START_H = 150;
/** Lo que tapa abajo la barra del día (píxeles CSS): el suelo del salón se encuadra por encima. */
const BOTTOM_UI = 52;

type Tint = readonly [number, number, number];

/** Cada árbol del patio, dibujado una vez (los dos estilos; no cambia con las obras). */
const treeArt = (t: { conifer: boolean; x: number; h: number }) =>
  memo(`arbol:${t.conifer}:${t.x}:${t.h}`, () =>
    t.conifer
      ? [Prop.pine(`pino${t.x}`, t.h), pineCnc(`pino${t.x}`, t.h)]
      : [Prop.oakTree(`roble${t.x}`, t.h), oakCnc(`roble${t.x}`, t.h)],
  );
/** Cada mata del patio, igual. */
const bushArt = (seed: string) => memo(`mata:${seed}`, () => [Prop.bush(seed), bushCnc(seed)]);
/** El corte de la fachada en dos (lo de encima del suelo y la tierra), uno por corte. */
const cutOf = (F: { buf: PixelBuffer }, cut: number) => ({
  top: memoOf(F.buf, 'arriba', () => F.buf.crop(0, 0, F.buf.w, cut)),
  bottom: memoOf(F.buf, 'abajo', () => {
    // Una obra de encima del suelo deja la tierra igual: el mismo búfer de antes, y así su
    // textura (más de un millón de píxeles) no se vuelve a subir.
    const b = F.buf.crop(0, cut, F.buf.w, F.buf.h - cut);
    if (lastEarth && samePixels(lastEarth, b)) return lastEarth;
    return (lastEarth = b);
  }),
});
let lastEarth: PixelBuffer | null = null;
const sameData = (a: Uint32Array | Uint8Array, b: Uint32Array | Uint8Array) => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};
const samePixels = (a: PixelBuffer, b: PixelBuffer) =>
  a.w === b.w &&
  a.h === b.h &&
  !a.relief === !b.relief &&
  sameData(a.data, b.data) &&
  (!a.relief || sameData(a.relief, b.relief!));
/** El suelo de un trozo de terreno (`groundTex`), hecho una vez por medida y semilla. */
const soil = (w: number, d: number, patio: boolean, seed: string, road = patio) =>
  memo(`suelo:${w}:${d}:${patio}:${seed}:${road}`, () => groundTex(w, d, patio, seed, road));
/** Las tejas de una vertiente, hechas una vez por largo, semilla y tejado. */
const tiles = (len: number, seed: string, roof?: RoofId) =>
  memo(`tejas:${len}:${seed}:${roof ?? ''}`, () => roofTiles(len, seed, roof));
/** Luz de fondo de cada sitio (0–1 por canal): la noche sin faroles. */
/** Profundidad de las chimeneas del tejado: justo detrás del hastial (que tapa su pie). */
const CHIMNEY_Z = 8;
const OUTDOOR: Tint = [0.3, 0.28, 0.42];
/**
 * Luz con ambiente (Ajustes): la luz de fondo de las salas se multiplica por esto y los focos
 * por `MOOD_LAMPS`, así quedan charcos de luz alrededor de fuegos, faroles y velas.
 */
const MOOD_AMBIENT = 0.45;
const MOOD_LAMPS = 1.6;
/** Lo que tarda el tiempo que se ve en acercarse al que toca (segundos; ver `approach`). */
const WEATHER_TAU = 10;
const ROOM_LIT: Tint = [0.44, 0.38, 0.46];
const ROOM_DEEP: Tint = [0.42, 0.37, 0.52];
const ROOM_DIM: Tint = [0.34, 0.31, 0.46];
/** Sala rota: apagada y fría (azulada), que se distinga de lejos de las que se usan. */
const ROOM_RUIN: Tint = [0.28, 0.31, 0.46];
const STAIRS: Tint = [0.4, 0.35, 0.5];
const CAVE: Tint = [0.3, 0.27, 0.4];
/** El corte de la tierra y la roca, que se vea aunque no le dé ningún farol. */
const EARTH: Tint = [0.62, 0.56, 0.72];

const smooth = (k: number) => k * k * (3 - 2 * k);

const noise = (a: number, b: number) => {
  let h = Math.imul(a * 374761393 + b * 668265263, 1274126177);
  h ^= h >>> 13;
  return ((Math.imul(h, 1103515245) >>> 0) % 1000) / 1000;
};

/** Punto del espacio 3D a partir de una x y una y del mundo 2D (y hacia abajo) y una profundidad. */
const at = (x: number, y: number, depth: number) => new Vector3(x, GROUND - y, -depth);
/** El rótulo que se balancea: pulso propio (rad/s), roce, empujón de un toque y tope. */
const SIGN_W = 6.5;
/** Lo que se queda al menos el banderín de destino (aunque ya esté allí: hoy se le pone). */
const GOAL_MIN = 1.1;
/** Lo que dura el camino de quien se manda a un sitio (luego se borra). */
const TRAIL_LIFE = 3.5;
const SIGN_DAMP = 1.5;
const SIGN_KNOCK = 4.2;
const SIGN_SPIN_MAX = 6;

/** Un mueble anclado: su malla, su esquina de arriba a la izquierda, su escala y su pared. */
/** Una sala tal como se montó: su pared, su luz y la sala vestida (para pintar encima). */
interface RoomBox {
  r: Rect;
  back: PixelBuffer;
  ambient: Tint;
  sun: number;
  room: Room;
}

interface Pin {
  mesh: Object3D;
  x: number;
  y: number;
  k: number;
  wx: number;
  wy: number;
  /**
   * En vez de a la pared, a un eje (la escalera de caracol): ese punto (x, y del mundo) se ve
   * donde caería a la escala `kp` (la del eje), aunque la figura vaya a otro fondo.
   */
  axis?: { x: number; y: number; kp: number };
}

/** Cada cuánto se pinta la escena con algo delante que la tapa entera (ms). */
const TAPADA_MS = 500;
/** Montando el edificio en un móvil lento y con la cámara quieta, cada cuánto se pinta (ms). */
const MONTA_MS = 260;

/** `focus` de El Palomar con todas sus plantas a la vista, entre las ventanas de PC. */
export const TORRE_ENTERA = 'palomar:entera';
/** Lo que ocupa a cada lado una columna de ventanas flotantes (`.ventanas-lado`), con su margen. */
const VENTANA_W = 396;

/** Lo que tapan los paneles y fichas abiertos, en píxeles CSS desde cada borde de la escena. */
export interface Cover {
  right: number;
  bottom: number;
  /**
   * Lo tapa la barra de las obras: sin nada enfocado, la vista baja lo que sube la barra (lo
   * que se miraba queda en lo libre, no detrás).
   */
  works?: boolean;
  /** La tapa entera (en el móvil, un panel subido del todo): no hace falta pintarla a menudo. */
  todo?: boolean;
}

export interface Spot {
  id: string;
  label: string;
  rect: Rect;
  /** Casilla tachada: se ve, pero no se puede hacer la obra (si tapa una sala, se toca la sala). */
  blocked?: boolean;
  /** Obra que quita algo (un tramo de escalera): en coral, con lo que devuelve. */
  remove?: boolean;
  /** Solo para enseñar un sitio (el anexo libre): borde claro, sin cruz. */
  info?: boolean;
}

/** Lo que hay que dejar el dedo quieto sobre una sala, en obras, para cogerla (ms). */
const LONG_PRESS = 350;

/** La hoja de una puerta entre salas: gira sobre su gozne (al fondo del hueco) hacia `dir`. */
interface Door {
  mesh: Mesh;
  mat: ShaderMaterial;
  xm: number;
  yb: number;
  floor: number;
  open: number;
  dir: 1 | -1;
  /** La de la calle: su gozne (a lo hondo), su ancho y su alto, y siempre se abre hacia dentro. */
  street?: { zh: number; len: number; h: number };
}

/** Un foco: dónde está, hasta dónde llega y la zona a la que alumbra (en 3D, y hacia arriba). */
export interface Lamp {
  pos: Vector3;
  /** Centro del halo: la llama tal como está dibujada (a la profundidad de su figura). */
  glow: Vector3;
  r: number;
  color: RGB;
  power: number;
  flicker: number;
  zone: [number, number, number, number];
  seed: number;
  /** Los faroles se notan menos de día; el fuego, igual. */
  fire: boolean;
  /** En una sala a la que no llega el sol (bajo tierra, el tesoro): alumbra igual de día. */
  deep?: boolean;
  /** Radio (en píxeles de pantalla) del halo que se ve en el aire alrededor de la llama. */
  halo: number;
  /** La luz que entra por una ventana (luz con ambiente): sigue al sol y no tiene halo. */
  sun?: boolean;
  /** Solo de noche y con luz con ambiente (la puerta encendida, el óculo del hastial). */
  night?: boolean;
  /** Un farol de fuera: su halo, con luz con ambiente, flota delante de él (`haloSprites`). */
  outdoor?: boolean;
  /** Lo que se corre de lado ahora mismo, si cuelga de algo que se balancea (ver `swings`). */
  dx?: number;
  /** El fuego recién tocado: lo que le queda de avivarse (de 1 a 0). */
  flare?: number;
  /** Una vela apagada de un soplido. */
  off?: boolean;
  /**
   * Su zona acaba justo en el muro del edificio (lo de fuera junto a la puerta): no se ensancha
   * al grueso del muro como las de las salas, que su luz entraba en la sala con un corte.
   */
  walled?: boolean;
}

/**
 * El halo de cada luz: grande en los fuegos, mediano en los faroles y las arañas y pequeño en
 * las velas y los apliques.
 */
/**
 * El centro del cristal del farol de camino (`Prop.lampPost`): a cuánto del suelo y del centro
 * del dibujo. En el mundo se divide por `scaleAt` de su profundidad, como el dibujo.
 */
const LANTERN_UP = 35;
const LANTERN_DX = 4;
const lanternAt = (x: number, z: number) =>
  at(x + LANTERN_DX / scaleAt(z), GROUND - LANTERN_UP / scaleAt(z), z);
/**
 * Los faroles del patio, en fila por el camino desde la entrada hasta donde empieza la escena: el
 * primero, entre el letrero y el pozo (x desde la izquierda del patio).
 */
const ROAD_LAMPS = [90, 10, -70, -150, -230];
/** De lo lejos que sale un dardo (hacia la cámara). */
const FLY = 40;
const ROAD_LAMP_Z = 24;
const ROAD_SWING: SwingSpec = { kind: 'lampara', hook: Prop.ROAD_LANTERN_HOOK };
/** El escudo con su rango, solo si va pintado en el hastial (si no, el corte no cambia con él). */
const conRango = (m: SceneModel) =>
  m.look?.sign === 'pintado' && m.rango ? { ...m.crest, rango: m.rango } : m.crest;
/** Algo que cuelga y se balancea al tocarlo (ver `hangSign`). */
interface Hanging {
  pivots: Group[];
  shades: { u: Vector3; base: Vector3 }[];
  rect: Rect;
  depth: number;
  angle: number;
  spin: number;
  /** El cuervo se posa en él (grazna si se le da). */
  raven: boolean;
}
/** Algo de la escena que se mueve al tocarlo: lo que se corre con ello y dónde se toca. */
interface SceneSwing extends Swing {
  tilts: Vector3[];
  /** Su luz de fondo, si gira: más clara al ir hacia atrás (mira al cielo) y oscura al venir. */
  shades: { u: Vector3; base: Vector3 }[];
  /** Las luces que van con ello. */
  lamps: Lamp[];
  /** La altura del gancho (en el mundo, hacia arriba). */
  hookY: number;
  /** Sus piezas; `img`, para tocar solo lo pintado (en los árboles, no el aire de alrededor). */
  rects: { rect: Rect; z: number; img: PixelBuffer; ink: { x: number; y: number } }[];
  /** Fuera: se mece con el viento. */
  outdoor: boolean;
}
/** De dónde sale lo que suelta un mueble (vapor, burbujas…). */
interface Emitter {
  kind: PKind;
  rate: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  z: number;
}
/** Algo que hace algo al tocarlo sin moverse (el fuego, el laúd, el agua). */
interface SceneTouch {
  react: React;
  rect: Rect;
  z: number;
  outdoor: boolean;
  /** Su luz: con el toque, el fuego se aviva un momento y la vela se apaga. */
  lamp?: Lamp;
  /** Sus dibujos (la bola en cada postura; la vela encendida y apagada) y cuál se ve. */
  faces?: Object3D[][];
  face: number;
  /** La bola: lo que ha girado (en posturas) y a cuánto va (posturas por segundo). */
  turn: number;
  spin: number;
  /** Su dibujo, si solo se toca lo pintado (no el aire de alrededor). */
  img?: PixelBuffer;
  /** De dónde sale lo que suelta un caldero. */
  emit?: Emitter;
  /** La diana: sus dardos y lo que mide un píxel de la pared en el mundo. */
  darts?: Dart[];
  texel?: { x: number; y: number };
}
/** Un dardo de la diana: `fly`, lo que le queda de vuelo (1 a 0). */
interface Dart {
  g: Group;
  fly: number;
}
/** Lo que hay bajo el dedo: dónde se le ha dado (en el plano de corte) y hacia dónde se va. */
type Tapped = { x: number; y: number } & (
  | { s: SceneSwing; dir: 1 | -1 }
  // `u`, `v`: a qué parte de su recuadro (0 a 1).
  | { touch: SceneTouch; u: number; v: number }
);
/** El letrero de pie con el nombre: a qué x del patio y a qué profundidad. */
const NAME_X = 138;
const NAME_Z = 30;

const haloOf = (r: number, power: number, fire: boolean) =>
  fire ? 22 : r >= 70 ? Math.round(14 * Math.sqrt(power)) : Math.max(7, Math.round(r / 4));

/** Lo que se lee al pasar el ratón por encima de cada cosa tocable de las salas. */
const ACT_LABEL: Record<ActId, string> = {
  tablon: t('escena.roomscene.tablon_de_encargos'),
  mapa: t('escena.roomscene.mapa_de_la_comarca'),
  candidatos: t('escena.roomscene.la_barra_quien_busca'),
  equipo: t('escena.roomscene.equipo_del_gremio'),
  fuera: t('escena.roomscene.quien_esta_fuera'),
};

/** Iconos de 7×5 de los bocadillos (k negro, r rojo, w blanco, g oro, y limón, o roble, m plata, t y c pan). */
const TALK_ICONS: Record<Talk, string[]> = {
  puntos: ['.......', '.......', '.k.k.k.', '.......', '.......'],
  exclama: ['...r...', '...r...', '...r...', '.......', '...r...'],
  pregunta: ['..kkk..', '.....k.', '...kk..', '.......', '...k...'],
  jarra: ['.www...', '.gggo..', '.gygo..', '.gggo..', '.ggg...'],
  moneda: ['..ggg..', '.gyggg.', '.gyggg.', '.ggggg.', '..ggg..'],
  corazon: ['.rr.rr.', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'],
  nota: ['...kk..', '...k.k.', '...k...', '.kkk...', '.kk....'],
  espada: ['......m', '.....m.', '.o.mm..', '..oo...', '.o.o...'],
  pan: ['.......', '..ttt..', '.ttttt.', 'ccccccc', '.......'],
  risa: ['.......', '.k...k.', '.......', '.k...k.', '..kkk..'],
  hola: ['.t.t.t.', '.t.t.t.', '.ttttt.', 't.tttt.', '.tttt..'],
};
const TALK_INK: Record<string, string> = {
  k: P.black,
  r: P.red,
  w: P.white,
  g: P.gold,
  y: P.lemon,
  o: P.oak,
  m: P.fog,
  t: P.tan,
  c: P.clay,
};

/** Una cosa tocable de una sala: su recuadro en el mundo a su profundidad. */
interface PropSpot {
  act?: ActId;
  /** Lo que se lee al pasar por encima, si no es el de siempre de `act` (la nota de los de fuera). */
  label?: string;
  /** Sitio al que va la gente a hacer algo (sin `act`, no se toca: solo se usa). */
  poi?: PoiKind;
  room: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  z: number;
}

/**
 * Las luces de los talleres que se avivan con trabajo (ver `workshop`): el fuego de la forja y
 * los alambiques de la alquimia, por lo mucho que tiemblan.
 */
const WORK_FIRE: Partial<Record<string, number>> = { forja: 0.2, alquimia: 0.14 };

/** Lo que pasa en la sala con cada golpe de la gente (ver `Hit` en crowd.ts): dónde y qué suena. */
const HIT_AT: Record<Hit['kind'], { poi: PoiKind; v: number; sound?: SoundName }> = {
  martillo: { poi: 'yunque', v: 0.1, sound: 'hammer' },
  temple: { poi: 'artesa', v: 0.2, sound: 'hiss' },
  tijera: { poi: 'corte', v: 0.2 },
  tinte: { poi: 'tinte', v: 0.2 },
  remover: { poi: 'caldero', v: 0.15 },
  gota: { poi: 'alambique', v: 0.45 },
};

/** El oro de la cámara, en octavos: la escena solo se repinta cuando cambia de octavo. */
const vaultStep = (v = 0) => Math.round(Math.max(0, Math.min(1, v)) * 8);
/** Los materiales en décimos (no se rehace la escena con cada unidad). */
const matsStep = (m?: SceneModel['mats']): MatsLook => ({
  fill: Object.fromEntries(
    Object.entries(m?.fill ?? {}).map(([k, f]) => [
      k,
      Math.round(Math.max(0, Math.min(1, f)) * 10) / 10,
    ]),
  ),
  store: !!m?.store,
});

/** Nombre de una sala tal como se enseña al tocarla. */
export function roomLabel(b: Building, id: string): string {
  const r = b.rooms.find((x) => x.id === id);
  if (!r) return '';
  const name = ROOMS[r.type].name;
  if (r.works) return t('escena.roomscene.en_obras', { nombre: name });
  if (r.level === 0)
    return r.type === 'torre'
      ? t('escena.roomscene.sin_levantar', { nombre: name })
      : t('escena.roomscene.rota', { nombre: name });
  return t('escena.roomscene.nivel', { nombre: name, nivel: r.level });
}

/** Al llegar a la taberna de un amigo: lo que se ve la fachada y lo que tarda la vista en entrar (ms). */
const FACHADA = 600;
const ENTRA = 1050;

/**
 * Lo más que se espera, en segundos de la escena, a que salga el grupo de una expedición: lo que
 * se esperan en la puerta (`MUSTER_MAX`) y el camino hasta el borde, con holgura.
 */
const BYE_MAX = 130;

export class RoomScene {
  readonly camera = new Camera();
  speed = 1;
  /**
   * El ritmo del reloj (x½, x1, x2, x4, x8): la gente, las puertas y los efectos van a ese ritmo para que
   * lo que se ve no se quede atrás del reloj. La cámara y la noche del asalto, no.
   */
  pace = 1;
  /** Segundos de mundo vistos (corren con `pace`). */
  private wt = 0;
  /**
   * El modo rendimiento (Ajustes), para móviles lentos: las luces grandes de cada sala, el
   * relieve sin sombras, sin charcos ni salpicaduras y, de lejos, menos resolución.
   */
  private lite = false;
  /** Al mover la cámara en ese modo: la parte de la resolución de ahora. */
  private soltura = new Soltura();
  private suelta = 1;
  /** Cuándo se dibujó al último de los que faltaban por aparecer (ms). */
  private traido = 0;
  private antesCam = { x: 0, y: 0, z: 0, now: 0 };
  get ligero(): boolean {
    return this.lite;
  }
  set ligero(on: boolean) {
    if (on === this.lite) return;
    this.lite = on;
    this.crowd.tope = on ? TOPE_LIGERO : Infinity;
    if (this.model) this.crowd.setPeople(this.model.heroes);
    this.soltura = new Soltura();
    this.suelta = 1;
    if (this.cssW) this.fitCanvas();
  }
  /** Luz con ambiente (Ajustes): menos luz de fondo en las salas y focos más fuertes. */
  moodLight = false;
  /** Clima (Ajustes): el que toque o siempre despejado. Solo con luz con ambiente. */
  weatherMode: 'normal' | 'clear' = 'normal';
  /** Modo prueba: un tiempo fijo (null: el que toque por la semilla, el día y la hora). */
  forceWeather: WeatherKind | null = null;
  /** El tiempo que se ve: se acerca poco a poco al que toca (nunca cambia de golpe). */
  private wx: Weather = CLEAR;
  private wxAt = 0;
  /** Lo mojado de fuera: se moja deprisa con lluvia y se seca despacio. */
  private wetness = 0;
  /** Lo cubierto de nieve que está lo de fuera (0–1). */
  private snowCover = 0;
  private wxSaid = 0;
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private cam3 = new PerspectiveCamera();
  private flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** Materiales del edificio (se rehacen con él) y los de las láminas de pantalla. */
  /** Día y focos: los mismos para el edificio, las láminas y la gente. */
  private shared = sharedUniforms();
  /** Prueba de sombras: la profundidad de la escena, de una primera pasada. */
  private depthRT: WebGLRenderTarget | null = null;
  private noDepth = this.shared.uDepth.value;
  private look = new Look(this.shared);
  private keep = new Look(this.shared);
  /** Se acaba de montar la escena: la `look` de antes se suelta tras el próximo dibujo. */
  private lookFresh = false;
  private crowd = new Crowd(this.shared, (x, floor) => this.tintAt(x, floor));
  /** El gato y el perro del salón. */
  private pets = new Pets(this.shared, (x, floor) => this.tintAt(x, floor));
  /** Los incidentes en marcha, dibujados en su sala (y la luz del fuego). */
  private incidents = new IncidentArt(this.shared, (x, floor) => this.tintAt(x, floor));
  /** El Roble, la sala del árbol: un edificio aparte, a la derecha del todo (con Beta). */
  private roble = new RobleArt(this.shared);
  /** El terreno sin comprar de entre la casa y él. */
  private terreno = new TerrenoArt(this.shared);
  /** El Palomar, la torre de detrás de una escalera (con Beta). */
  private palomar = new PalomarArt(this.shared);
  private incidentLamps: Lamp[] = [];
  /** Donde se posa el cuervo: encima del rótulo (o del farol, si el rótulo va pintado). */
  /**
   * Las marcas de destino (ver `goalMark.ts`): a quién se ha soltado, dónde (pies, en el plano
   * de corte) y con qué icono; cuándo se clavó y, al llegar, cuándo empezó a fundirse.
   */
  private goals = new Map<
    string,
    { room: string; x: number; floor: number; icon: GoalIcon; t0: number; out?: number }
  >();
  private perch: Perch | null = null;
  /**
   * Lo que cuelga y se balancea (ver `hangSign`): el rótulo y el letrero con el nombre. Sus dos
   * versiones (de siempre y con ambiente) giran sobre el gancho; dónde se toca (en el plano de
   * corte) y cómo se balancea (ángulo y velocidad).
   */
  private signs: Hanging[] = [];
  /** Lo que se mueve al tocarlo (lámparas, campana, jamones, muñecos…): ver `balanceo.ts`. */
  private swings: SceneSwing[] = [];
  private touches: SceneTouch[] = [];
  /** Hasta cuándo suena el laúd (no se pisa a sí mismo). */
  private luteUntil = 0;
  /** Persona señalada con el ratón y la que se ha buscado desde su ficha (un rato). */
  private hoverHero: string | null = null;
  private marker: { id: string; until: number } | null = null;
  /** A quién sigue la cámara (la ficha del héroe con «Ropa y colores» abierto). */
  private following: string | null = null;
  /** Lo que tapan los paneles abiertos (ver `setCover`). */
  private covered: Cover = { right: 0, bottom: 0 };
  /**
   * Lo último que se ha enfocado (una sala o alguien), hasta que se toque la escena: si cambia
   * lo que tapan los paneles, se vuelve a encuadrar en lo que queda libre.
   */
  private aim:
    | { room: string }
    | { hero: string }
    /** Los sitios de la obra que se coloca (`moved`: la cámara ya ha tenido que ir a ellos). */
    | { spots: true; moved: boolean }
    | null = null;
  /** Al alejar para que una sala quepa sobre un panel: el zoom de antes y el puesto. */
  private zoomBack: { from: number; to: number } | null = null;
  /** El zoom que había antes de mirar la torre entera. */
  private torreAntes: number | null = null;
  private world = new Group();
  private lamps: Lamp[] = [];
  /** Bocas de las chimeneas del tejado (en el mundo 2D), por donde sale el humo. */
  private smokeAt: { x: number; y: number }[] = [];
  private smokeT = 0;
  private crossT = 0;
  /** La pesadilla: cada cuánto sube la nubecilla (o los «zzz») y si ya salió la jarra. */
  private dreamT = 0;
  private mugOn = false;
  private mugGone = false;
  /** La nubecilla de cada guardia agotado (ver `wearyFx`). */
  private wearyAt = new Map<string, Particle>();
  /** Rayos de luz de las salas rotas (en el mundo) y cada cuánto sale una mota de polvo. */
  private shafts: { x: number; y0: number; y1: number; z: number }[] = [];
  private dustT = 0;
  private towerRect: Rect | null = null;
  private flames: Mesh[] = [];
  /** Rayos de sol de las ventanas (luz con ambiente). */
  private sunbeams: Mesh[] = [];
  private unitPlane = new PlaneGeometry(1, 1);
  /** La hierba que mueve el viento: cada mata, con su sitio (el viento pasa por x). */
  private grass: { m: Mesh; x: number; seed: number }[] = [];
  /** Lo de fuera en dos estilos: el de siempre y el de «luz con ambiente» (se ve uno). */
  private styled: { classic: Group; mood: Group }[] = [];
  /**
   * Mientras se monta algo de fuera (el jardín), lo que se pinta en `world` con `figure` o
   * `plane` va por duplicado: tal cual a `classic` y, en el estilo de luz con ambiente, a `mood`.
   */
  private dual: { classic: Group; mood: Group } | null = null;
  /**
   * La vista desde fuera (luz con ambiente): con el zoom al mínimo, un paso más de alejar pone la
   * tapa (`cover`) y uno de acercar la quita; `coverFade` la funde de 0 a 1.
   */
  /** El halo de cada farol de fuera, delante de él (luz con ambiente; ver `outdoor`). */
  private haloSprites = new Map<Lamp, Mesh>();
  private outside = false;
  private coverFade = 0;
  private cover: Mesh | null = null;
  /** Hace la tapa (ver `rebuild`): se llama la primera vez que hace falta. */
  private coverMake: (() => void) | null = null;
  private coverArt: Paced<{ buf: PixelBuffer; glass: PixelBuffer }> | null = null;
  private coverGlass: Mesh | null = null;
  private coverIdleId: number | null = null;
  private coverAt = 0;
  private grassTick = -1;
  /** El fuego de cada forja, para avivarlo o bajarlo según haya trabajo (ver `workshop`). */
  private forgeLamps: { room: string; lamp: Lamp; base: number }[] = [];
  /** Los trabajos de taller de antes (para saber cuál acaba de terminar). */
  private crafted = new Map<string, SceneCraft>();
  /**
   * Las paredes que se están pintando (por sala): sus texturas (la clásica y la de «luz con
   * ambiente»), cada una con el dibujo del color nuevo, y por qué franja va (ver `pintura.ts`).
   */
  private walls = new Map<
    string,
    {
      maps: { tex: DataTexture; fresh: Uint8Array }[];
      w: number;
      h: number;
      /** La pared, en el mundo (para las gotas al acabar). */
      x0: number;
      x1: number;
      y0: number;
      y1: number;
      at: string;
      /** El pintor ya ha llegado: desde entonces se ve avanzar (antes, aunque cuente, no). */
      started: boolean;
      /** Los lados: el de la izquierda se pinta al empezar; el de la derecha, con la última franja. */
      sides: { tex: DataTexture; fresh: Uint8Array; right: boolean; done?: boolean }[];
    }
  >();
  /** Lo que se pintaba antes (para saber cuál acaba de terminar). */
  private painted = new Map<string, ScenePaint>();
  /**
   * La vista previa de un color en una sala (al elegirlo en su ficha): se ve unos segundos así y
   * vuelve sola al de verdad. Al entrar y al salir, un fundido desde lo que se veía (`snapFade`).
   */
  private preview: { room: string; tint: TintId | null; until: number } | null = null;
  /** Lo que hacer justo después de pintar el próximo fotograma (la foto para el fundido). */
  private afterDraw: (() => void) | null = null;
  /** Las salas recién pintadas que aún gotean (ver `dripPaint`). */
  private drips: { box: Rect; ramp: readonly string[]; until: number }[] = [];
  /** Las texturas de los lados de la última sala puesta y su dibujo del color nuevo (ver `box`). */
  private sideMaps: { tex: DataTexture; fresh: Uint8Array; right: boolean }[] = [];
  /** Los materiales de la última pared del fondo puesta (ver `box`). */
  private backMats: { mat: ShaderMaterial; mood: boolean }[] = [];
  /**
   * Las piezas recién acabadas: en la forja, un momento en el yunque brillando; en los demás
   * talleres, el dibujo de lo que se ha hecho, que sube un poco sobre su mesa y se apaga.
   */
  private finished: {
    room: string;
    at: number;
    until: number;
    rarity: number;
    icon: SceneCraft['icon'];
    hilo?: SceneCraft['hilo'];
    unique?: string;
    potion?: boolean;
    x: number;
    y: number;
  }[] = [];
  /** Muebles que sueltan partículas (ver `Emit` en `salas/kit.ts`), con su zona en el mundo. */
  private emitters: Emitter[] = [];
  /** La tira de fotogramas de las llamas (la misma para todas). */
  private flameImg = flameStrip();
  /** Muebles anclados a la pared del fondo de su sala (ver `pin`) y la vista con la que se ajustaron. */
  private pins: Pin[] = [];
  private pinnedAt = '';
  /**
   * El cielo y las chispas van en láminas aparte, debajo y encima del lienzo (que es transparente
   * donde se ve el cielo): las junta el navegador. Dentro de la escena había que mandarlas enteras a
   * la gráfica en cada fotograma, y de lejos era más de la mitad del trabajo.
   */
  private skyCanvas = document.createElement('canvas');
  private skyCtx = this.skyCanvas.getContext('2d')!;
  private skyScene = new Scene();
  private skyAt = '';
  private top = document.createElement('canvas');
  private topCtx = this.top.getContext('2d')!;
  /** La lluvia: la capa de lejos va detrás de lo 3D, sobre el cielo; las de cerca, en su lámina tras lo 3D. */
  private rainMask = emptyMask();
  private rainFar = rainMaterial(false, this.rainMask);
  private rainNear = rainMaterial(true, this.rainMask);
  private rainScene = new Scene();
  /** Las gotas de los cristales de las ventanas del fondo. */
  private glass: Mesh[] = [];
  /** Los árboles del patio que mece el viento: su uniforme, dónde están y lo altos que son. */
  private swayers: { u: { value: number }; x: number; k: number; seed: number }[] = [];
  /** «Menos movimiento» (Ajustes): los relámpagos, más suaves. */
  calm = false;
  /** El último relámpago: cuándo fue (segundos de `performance`), dónde cae el rayo y el siguiente. */
  private bolt: { at: number; fx: number; seed: number } | null = null;
  private boltNext = 6;
  private leafT = 0;
  private topLive = false;
  /** Lo último pintado en la lámina de delante cuando solo había casillas (para no repetirlo). */
  private topKey = '';
  /** Algo de la lámina ha cambiado (casillas, la elegida, el camino): hay que repintarla. */
  private topDirty = true;
  private sky = new Sky();
  private layout: RoomsLayout | null = null;
  private particles = new Particles();
  private spots: Spot[] = [];
  private hover: Spot | null = null;
  /** Lo tocable de las salas (el tablón, el mapa…) y lo que hay bajo el ratón. */
  private props: PropSpot[] = [];
  /** Las hojas de las puertas entre salas, que se abren cuando alguien pasa (ver `doorway`). */
  private doors: Door[] = [];
  private hoverProp: PropSpot | null = null;
  /** El animal bajo el ratón (o bajo el dedo): también lleva sus esquinas. */
  private hoverPet: PetId | null = null;
  /** El cronista de El Roble, bajo el ratón. */
  private hoverCron = false;
  /** En el móvil, las esquinas de lo tocado se quedan un momento tras soltar (y luego se van). */
  private pressMarkTimer = 0;
  /**
   * Lo de los que están fuera (ver `fuera.ts`): sus camas hechas y la nota del tablón, en su
   * grupo (con su `Look` y sus anclas a la pared), que se rehace solo si cambia `awayAt`.
   */
  private awayAt = '';
  private awayGroup: Group | null = null;
  private awayLook: Look | null = null;
  private awayPins: Pin[] = [];
  private boxes = new Map<string, RoomBox>();
  /** Sitios para una obra: mientras los hay, solo se tocan ellos. */
  private targets: Spot[] | null = null;
  private chosen: string | null = null;
  /** La obra que se está colocando (ver `setTargets`). */
  private placing: object | null = null;
  /** Hasta dónde se puede poner en el centro de la vista: el edificio (ver `fitReach`). */
  private baseReach: { x0: number; x1: number; y0: number; y1: number } | null = null;
  /** Lo que dio cada sala anoche: cifras que suben y se desvanecen encima de la sala. */
  /** Cifras que suben: comida o cerveza del día y, en obras, el precio (`coin`) de lo apuntado. */
  private floats: {
    rect: Rect | null;
    id?: string;
    n: number;
    beer: boolean;
    coin?: boolean;
    t0: number;
  }[] = [];
  /** Último sitio tocado en el mundo (para poner ahí el precio de una obra sin sala). */
  private lastTap: { x: number; y: number } | null = null;
  /** Salas que se están levantando tras pagar las obras (andamio, polvo y martillazos). */
  private raising: { id: string; t0: number; knock: number }[] = [];
  /** Marcas de siempre del modo obras: se tocan ellas y también las salas, sin mover la cámara. */
  private soft = false;
  private model: SceneModel | null = null;
  private key = '';
  /** El edificio con el que la gente buscó sitio por última vez. */
  private shape = '';
  private t = 0;
  private dayStart = 0;
  /** Hora del día que lleva el reloj de la partida (0 mañana, 1 noche); manda sobre la propia. */
  private clockTod: number | null = null;
  private dayAtNightfall = 0;
  /** Lo cerrada que estaba ya la noche del reloj al empezar la transición al día siguiente. */
  private darkAtNightfall = 0;
  private night: {
    start: number;
    dur: number;
    /** Segundos de más a oscuras (mientras dura un asalto, hasta que acabe). */
    hold: number;
    done: (() => void) | null;
    /** Ya se ha acostado a quien no llegó a tiempo (al quedar a negro). */
    out?: boolean;
  } | null = null;
  /** El asalto de esta noche: espera a que oscurezca y luego se ve entero (o se salta). */
  private raid: RaidShow | null = null;
  /**
   * Asalto (T1.2): la cámara sigue la pelea hasta que el jugador arrastra la vista (luego, «Seguir
   * la pelea» la vuelve a poner); la velocidad (×1/×2).
   */
  raidFollow = true;
  raidSpeed = 1;
  /**
   * Con Beta: el héroe con la ficha abierta (`MandosAsalto`), con sus blancos marcados en la escena.
   */
  raidChosen: string | null = null;
  /** Con Beta: tocar a uno de los nuestros en el asalto (lo mismo que su botón). */
  raidToca: ((id: string) => void) | null = null;
  /** La capa lisa del asalto (flechas y aros, 4d-4), creada la primera vez que hace falta. */
  private capa: HTMLCanvasElement | null = null;
  private raidAutoOn = false;
  /** «Auto» (4d): sin él, los especiales y las reacciones solo los usa el jugador (orden `auto`). */
  get raidAuto(): boolean {
    return this.raidAutoOn;
  }
  set raidAuto(on: boolean) {
    if (on !== this.raidAutoOn) this.raidLive?.order({ kind: 'auto', who: '', on });
    this.raidAutoOn = on;
  }
  /** T3.3 (con Beta): la pelea, parada del todo (la nota de la primera vez o la leyenda «i»). */
  raidHold = false;
  /** Va a cámara lenta (ver `RAID_SLOW`). */
  private slowed = false;
  private raidPlan: RaidResult['plan'] | null = null;
  /** Si el asalto que se ve acaba bien (en directo se sabe al acabar). */
  private raidWon: boolean | undefined;
  /** El asalto que se juega en directo esta noche (si lo hay). */
  private raidLive: AssaultRun | null = null;
  /** Zoom de antes del asalto (durante la pelea se acerca un poco). */
  private raidZoom: number | null = null;
  /** Por dónde entrarían los bandidos hasta la cámara: puntos del camino (en el mundo). */
  private routeIds = '';
  private routePts: { x: number; y: number }[] | null = null;
  private last = 0;
  private raf = 0;
  private pointers = new Map<number, Point>();
  private press: { x: number; y: number; moved: boolean; time: number } | null = null;
  /** Alguien cogido con el dedo: dónde está el dedo (css), la sala de debajo y si vale soltarlo ahí. */
  private drag: {
    id: string;
    x: number;
    y: number;
    moved: boolean;
    room: string | null;
    ok: boolean;
    /** De dónde se le ha cogido (sus pies) y el camino de muestra hasta donde caería. */
    from?: Place | null;
    /** Dónde pisaba al empezar a llevarlo (en el mundo). */
    pisa?: Point | undefined;
    /** En el asalto (4d-4): el bandido al que se engancha la flecha (soltarlo ahí, su blanco). */
    foe?: string | null;
    trail?: { key: string; pts: Place[] | null };
  } | null = null;
  /**
   * Los caminos de quien se acaba de mandar a un sitio: de donde estaba hasta el banderín, por
   * puertas y escaleras; se borran solos en unos segundos (ver `trails`).
   */
  private paths: { id: string; t0: number }[] = [];
  /** Modo obras: la sala elegida, que se puede coger para moverla, y la que se lleva con el dedo. */
  private grabbable: string | null = null;
  /** En obras, las salas que se pueden coger sin elegirlas antes, dejando el dedo quieto. */
  private movable = new Set<string>();
  /** El dedo quieto sobre una de ellas: al cumplirse el plazo, se coge. */
  private longPress = 0;
  private roomDrag: {
    id: string;
    x: number;
    y: number;
    moved: boolean;
    rect: Rect;
    /** Cogida con el dedo quieto: dónde (si se suelta sin moverla, no pasa nada). */
    held?: Point;
  } | null = null;
  /** La sala que se trae del cajón (fuera de la escena): su silueta bajo el dedo. */
  private fromStash: { id: string; x: number; y: number; moved: boolean; rect: Rect } | null = null;
  /** El pellizco en marcha: distancia y zoom al empezar, y el punto entre los dedos (en la vista). */
  private pinch: { d0: number; z0: number; mid: Point; raw: number } | null = null;
  /** El zoom animado en marcha (ver `zoomTo`). */
  private zoomAnim: {
    from: number;
    to: number;
    t0: number;
    ax: number;
    ay: number;
    /** Al llegar a una taberna (`llega`): lo que dura, y el centro de la vista, de dónde a dónde. */
    ms?: number;
    viaje?: { de: Point; a: Point };
  } | null = null;
  /** Lo que va corrido el lienzo (ver `placeCanvas`), en píxeles CSS. */
  private shift = { x: 0, y: 0 };
  /** El tamaño del lienzo en píxeles del juego (para no rehacerlo si no cambia). */
  private canvasW = 0;
  private canvasH = 0;
  /** Rueda del ratón: lo que se lleva girado y cuándo fue el último salto de zoom. */
  private wheel = 0;
  private wheelAt = 0;
  private cssW = 0;
  private cssH = 0;
  private framed = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private cb: SceneCallbacks = {},
  ) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      stencil: false,
      powerPreference: 'low-power',
    });
    this.renderer.setPixelRatio(1);
    this.renderer.autoClear = false;
    // Las cuentas de lo dibujado se suman en todo el fotograma (para el medidor de rendimiento).
    this.renderer.info.autoReset = false;
    this.renderer.setClearColor(P.black, 0);
    // Lo de delante, primero: lo que queda tapado ya no se alumbra (el orden de serie de three.js
    // va por material, y aquí cada pieza tiene el suyo).
    this.renderer.setOpaqueSort(
      (a, b) =>
        a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id,
    );
    for (const c of [this.skyCanvas, this.top]) {
      c.classList.add('pixel', 'scene-lamina');
      c.setAttribute('aria-hidden', 'true');
    }
    canvas.before(this.skyCanvas);
    canvas.after(this.top);
    const sheet = this.keep.own(new PlaneGeometry(2, 2));
    this.skyScene.add(new Mesh(sheet, this.keep.own(this.rainFar)));
    this.rainScene.add(new Mesh(sheet, this.keep.own(this.rainNear)));
    this.scene.add(this.world);
    this.scene.add(this.crowd.group);
    this.scene.add(this.pets.group);
    this.scene.add(this.incidents.group);
    this.scene.add(this.roble.group, this.terreno.group);
    this.scene.add(this.palomar.group, this.palomar.tramo);
    this.incidents.sound = (name, v) => this.cb.onSound?.(name, v);
    this.incidents.emit = (kind, x, y, z, o = {}) => {
      // (Las partículas se pintan sin perspectiva: se pasa el punto del mundo a la vista.)
      const c = this.camera;
      const view: View = { px: c.px, py: c.py, vw: c.vw, vh: c.vh };
      const p = project(view, x, y, z);
      const ay = o.land === undefined ? undefined : view.py + project(view, x, o.land, z).y;
      this.particles.spawn(kind, view.px + p.x, view.py + p.y, { ...o, ay });
    };
    this.roble.emit = (kind, x, y, z) => this.incidents.emit?.(kind, x, y, z);
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    this.pets.sound = (name, v) => this.cb.onSound?.(name, v);
    // La caza de noche: polvo y un chillido donde el gato cae encima de la rata.
    this.pets.caught = (x, y, z) => {
      const c = this.camera;
      const s = project({ px: c.px, py: c.py, vw: c.vw, vh: c.vh }, x, y, z);
      const X = c.px + s.x;
      const Y = c.py + s.y;
      for (let i = 0; i < 3; i++) this.particles.spawn('puff', X - 4 + i * 3, Y - 3);
      this.cb.onSound?.('squeak', 0.35);
    };
    this.crowd.onArrive = (id, room) => this.cb.onArrive?.(id, room);
    this.incidents.onBlock = (x, level, to) => this.crowd.chase(x, level, to);
    this.incidents.onThiefIn = (id) => this.cb.onThiefIn?.(id);
    this.bindInput();
  }

  // ---------- API (la misma que la taberna dibujada) ----------

  /**
   * Marca los sitios donde se puede hacer una obra (y el elegido), o los quita con null. `pick` es
   * la obra que se está colocando: la cámara busca sus sitios al empezarla (salvo con `soft`), y
   * ya no se mueve sola aunque cambien (tras poner un tramo de escalera se sigue eligiendo).
   */
  setTargets(
    list: Spot[] | null,
    chosen: string | null = null,
    soft = false,
    pick: object | null = null,
  ): void {
    const fresh = !!pick && pick !== this.placing;
    this.placing = pick;
    this.targetsDe = list;
    this.targets = list?.map((s) => ({ ...s, rect: this.enElDeAhora(s.rect) })) ?? null;
    this.chosen = chosen;
    this.soft = soft;
    this.hover = null;
    this.hoverProp = null;
    this.topLive = true;
    this.topDirty = true;
    this.fitReach();
    // Al empezar a colocar mandan los sitios: al cambiar de alto la barra no se vuelve a lo
    // último enfocado (el patio, una sala…), que dejaba la vista en una esquina.
    if (fresh || (this.aim && 'spots' in this.aim && (!pick || soft))) this.aim = null;
    if (!fresh || soft || !list?.length || !this.cssW) return;
    this.aim = { spots: true, moved: false };
    // La hoja de salas se va a cerrar: se cuenta solo con la barra (luego, `setCover` lo ajusta).
    this.frameSpots(0, 0);
  }

  /**
   * Si no se ven todos los sitios marcados en lo que no tapan los paneles (`right` y `bottom`, en
   * píxeles CSS), la cámara se aleja lo justo (sin pasarse) y los centra ahí.
   */
  private frameSpots(right: number, bottom: number): void {
    const aim = this.aim;
    const list = this.targets;
    if (!aim || !('spots' in aim) || !list?.length) return;
    const x0 = Math.min(...list.map((t) => t.rect.x)) - 16;
    const y0 = Math.min(...list.map((t) => t.rect.y)) - 16;
    const x1 = Math.max(...list.map((t) => t.rect.x + t.rect.w)) + 16;
    const y1 = Math.max(...list.map((t) => t.rect.y + t.rect.h)) + 16;
    // Abajo queda sitio, como poco, para la barra de la obra (unos 90 píxeles de pantalla).
    const low = Math.max(90, bottom);
    const cur = this.zoomAnim?.to ?? this.camera.zoom;
    if (!aim.moved) {
      const { x, y } = this.camera.goal;
      const w = this.cssW / 2 / cur;
      const h = this.cssH / 2 / cur;
      if (x0 >= x - w && x1 <= x + w - right / cur && y0 >= y - h && y1 <= y + h - low / cur)
        return;
    }
    aim.moved = true;
    const fit = Math.floor(
      Math.min((this.cssW - right) / (x1 - x0), (this.cssH - low - 30) / (y1 - y0)),
    );
    const z = Math.max(this.minZoom(this.cssW, this.cssH), Math.min(cur, fit));
    if (z !== cur) this.zoomTo(z);
    this.camera.centerOn((x0 + x1) / 2 + right / 2 / z, (y0 + y1) / 2 + low / 2 / z);
  }

  /**
   * Hasta dónde llega la cámara: cualquier sala del edificio puede quedar en el centro y, en obras,
   * también el centro de cada sitio de obra (el patio trasero y el solar de al lado quedan fuera del
   * edificio: en una pantalla estrecha o con zoom no se podía llegar a ellos y no se veían).
   */
  private fitReach(): void {
    const r = this.baseReach;
    if (!r) return;
    const mid = (this.targets ?? []).map((t) => ({
      x: t.rect.x + t.rect.w / 2,
      y: t.rect.y + t.rect.h / 2,
    }));
    this.camera.reach = {
      x0: Math.min(r.x0, ...mid.map((m) => m.x)),
      x1: Math.max(r.x1, ...mid.map((m) => m.x)),
      y0: Math.min(r.y0, ...mid.map((m) => m.y)),
      y1: Math.max(r.y1, ...mid.map((m) => m.y)),
    };
    this.camera.clamp();
  }

  /** En el modo obras, la sala elegida se puede coger con el dedo para moverla (o ninguna). */
  setGrabbable(id: string | null, movable: readonly string[] = []): void {
    this.grabbable = id;
    this.movable = new Set(movable);
  }

  /**
   * Una sala que se arrastra desde el cajón (fuera del lienzo): su silueta de `w`×`h` (del mundo)
   * sigue al punto (`x`, `y`) de la página, verde sobre una casilla buena. Sin `id`, se quita.
   */
  carry(id: string | null, w = 0, h = 0, x = 0, y = 0): void {
    if (!id) {
      this.fromStash = null;
      return;
    }
    const c = this.canvas.getBoundingClientRect();
    this.fromStash = { id, x: x - c.left, y: y - c.top, moved: true, rect: { x: 0, y: 0, w, h } };
  }

  /** La casilla de obra (válida) bajo un punto de la página, para soltar lo que viene del cajón. */
  targetAtPage(x: number, y: number): string | null {
    const c = this.canvas.getBoundingClientRect();
    return this.moveTargetAt(x - c.left, y - c.top)?.id ?? null;
  }

  /** Rectángulo de una sala en el mundo (para anclar menús encima de ella). */
  roomRect(id: string): Rect | null {
    return this.spots.find((s) => s.id === `sala:${id}`)?.rect ?? null;
  }

  /** Marca el camino que harían los bandidos (ids de sala, del recibidor a la cámara), o lo quita. */
  setRoute(ids: string[] | null): void {
    const key = ids?.join(' ') ?? '';
    if (key === this.routeIds && (this.routePts !== null) === !!ids) return;
    this.routeIds = key;
    this.routePts = ids ? this.routePoints(ids) : null;
    this.topLive = true;
    this.topDirty = true;
  }

  private routePoints(ids: string[]): { x: number; y: number }[] | null {
    const L = this.layout;
    if (!L) return null;
    const centers: Place[] = [{ x: -PATIO_W + 30, floor: 0 }];
    for (const id of ids) {
      const r = L.todas.find((x) => x.room.id === id);
      if (!r) continue;
      const i = interior(r.rect);
      centers.push({ x: i.x + i.w / 2, floor: r.room.floor });
    }
    const out: { x: number; y: number }[] = [];
    const lift = 8;
    centers.forEach((c, k) => {
      if (k === 0) {
        out.push({ x: c.x, y: floorY(c.floor) - lift });
        return;
      }
      const prev = centers[k - 1]!;
      const path = route(L, prev, c) ?? [c];
      for (const q of path) out.push({ x: q.x, y: floorY(q.floor) - lift });
    });
    return out;
  }

  /**
   * Pinta de antemano (en la caché de dibujos) lo caro de un edificio que aún no se ve: el corte
   * de un borrador de obras guardado, para que abrir obras no tenga que pintarlo.
   */
  prewarm(model: SceneModel): void {
    if (!model.building) return;
    // Lo caro y puro que cambia con el borrador: la fachada y su corte, y los árboles y las
    // matas (se corren con un solar nuevo). Las salas que no cambian ya están guardadas.
    const L = roomsLayout(model.building);
    const F = facade(L, model.look ?? {}, conRango(model));
    cutOf(F, GROUND - F.y);
    for (const t of yardTrees(L)) treeArt(t);
    for (const bu of yardBushes(L)) bushArt(bu.seed);
  }

  /** Lo que se ve. `entero`: sin esperar, para un cambio que va con su propio fundido. */
  setModel(model: SceneModel, entero = false): void {
    const b = model.building;
    if (!b) return;
    const key = this.claveDe(model, b);
    // Ya se está montando: con lo último que se sepa, y se estrena al acabar.
    const m = this.montaje;
    if (m && m.key === key && !entero) {
      m.campos.model = model;
      return;
    }
    this.dejaMontaje();
    if (key !== this.key) {
      const L = roomsLayout(b);
      // A la vista y ya jugando, a ratos; si no (al cargar, en un asalto, con la escena parada), de golpe.
      this.empiezaMontaje(L, model, key, !!m);
      if (!this.layout || !this.raf || this.raid || this.raidPlan || entero) this.acabaMontaje();
      return;
    }
    this.model = model;
    this.genteAlDia(model);
    this.showRoble();
    this.showCarbon(model);
    if (this.layout && this.showPalomar(this.layout)) this.abarca(this.layout);
    this.crowd.setPeople(model.heroes);
    this.showAway();
    this.showIncidents();
  }

  /** Se está cambiando de taberna (no de obras): nada está recién hecho. */
  private deOtra = false;
  /** A la taberna de un amigo, o de vuelta a la suya: de golpe (va con su propio fundido). */
  muda(model: SceneModel): void {
    this.deOtra = true;
    this.crowd.vacia();
    this.particles.list = [];
    try {
      this.setModel(model, true);
    } finally {
      this.deOtra = false;
    }
    this.follow(null);
    this.aim = null;
    this.marker = null;
  }

  /**
   * La llegada a la taberna en la que se acaba de entrar: se ve cerrada, desde fuera, se abre y la vista
   * entra hasta el salón; entonces avisa con `ya`. Con `calma`, ya dentro. Devuelve cómo saltárselo.
   */
  llega(calma: boolean, ya: () => void): () => void {
    const L = this.layout;
    const p = L ? focusPoint(L, 'sala') : null;
    if (!L || !p || !this.cssW) {
      ya();
      return () => {};
    }
    const cerca = this.startZoom(this.cssW, this.cssH);
    let espera: ReturnType<typeof setTimeout> | undefined;
    let cuadro = 0;
    const para = () => {
      clearTimeout(espera);
      cancelAnimationFrame(cuadro);
    };
    const dentro = () => {
      para();
      this.outside = false;
      this.zoomAnim = null;
      this.camera.setView(this.cssW, this.cssH, cerca);
      this.fitCanvas();
      this.frame();
    };
    const llegado = () => {
      dentro();
      ya();
    };
    dentro();
    if (calma) {
      ya();
      return () => {};
    }
    const a = this.camera.goal;
    this.camera.setView(this.cssW, this.cssH, this.minZoom(this.cssW, this.cssH));
    this.fitCanvas();
    // (El suelo, abajo: que no se vaya media vista en el sótano.)
    this.camera.centerOn(p.x, GROUND - this.camera.vh * 0.32, false);
    // La fachada, puesta desde el principio (se acaba de hacer detrás del fundido).
    if (this.moodLight) {
      if (this.coverMake) {
        this.coverArt!.step(Infinity);
        this.coverMake();
        this.coverMake = null;
      }
      this.outside = true;
      this.coverFade = 1;
    }
    const abre = () => {
      this.outside = false;
      this.zoomAnim = {
        ...{ from: this.camera.zoom, to: cerca, t0: performance.now() + 80, ax: 0, ay: 0 },
        ms: ENTRA,
        viaje: { de: this.camera.goal, a },
      };
      espera = setTimeout(ya, ENTRA + 80);
    };
    // (Se cuenta desde que se ha pintado: montar una taberna grande lleva un rato.)
    cuadro = requestAnimationFrame(() => {
      cuadro = requestAnimationFrame(() => (espera = setTimeout(abre, FACHADA)));
    });
    return llegado;
  }

  /** Lo que, si cambia, pide montar el edificio otra vez. */
  private claveDe(model: SceneModel, b: Building): string {
    return JSON.stringify([
      b,
      model.crest,
      model.rango,
      model.facade,
      model.name,
      model.look,
      model.garden,
      model.decor,
      this.tintsNow(model),
      model.trophies,
      model.dog,
      model.raven,
      model.gear,
      vaultStep(model.vault),
      matsStep(model.mats),
      (model.paints ?? []).map((p) => [p.room, p.tint]),
    ]);
  }

  /** Quién hay hoy, sin tocar el edificio. */
  private genteAlDia(model: SceneModel): void {
    if (model.visitors) this.crowd.setVisitors(model.visitors);
    this.crowd.setStranger(!!model.stranger);
    this.crowd.setMessenger(model.messenger ?? null);
    this.crowd.setNightmare(model.nightmare ?? null);
    this.crowd.setTints(this.tintsNow(model));
    this.shiners = model.heroes.filter((h) => hasLegend(h.marks.gear)).map((h) => h.id);
  }

  // ---------- El montaje, a ratos (`montaje.ts`) ----------

  /** El edificio que se está montando por detrás: sus campos (`MONTADO`), aparte de los que se ven. */
  private montaje: {
    key: string;
    L: RoomsLayout;
    campos: Record<string, unknown> & { model: SceneModel };
    pasos: Paced<void>;
    /** Lo que cambia, dibujado encima mientras tanto. */
    siluetas: Silueta[];
    /** Los fotogramas que se esperan antes de empezar: la silueta sale ya. */
    espera: number;
    /** Lo que hay que hacer con el edificio nuevo ya puesto. */
    luego: (() => void)[];
  } | null = null;
  /** Las casillas de obra tal como llegan: las del edificio que se está montando. */
  private targetsDe: Spot[] | null = null;

  private empiezaMontaje(L: RoomsLayout, model: SceneModel, key: string, sigue: boolean): void {
    // (Si el de antes se ha quedado a medias, sus dibujos siguen contando como los de este montaje.)
    if (!sigue) memoRound();
    const yo = this as unknown as Record<string, unknown>;
    const campos = {
      ...Object.fromEntries(MONTADO.map((k) => [k, yo[k]])),
      layout: L,
      model,
    };
    this.montaje = {
      key,
      L,
      campos,
      pasos: new Paced(this.monta(L, model)),
      siluetas: this.layout ? siluetas(this.layout, L) : [],
      espera: 1,
      luego: [],
    };
    this.topDirty = true;
  }

  private *monta(L: RoomsLayout, model: SceneModel): Generator<void, void> {
    yield* this.rebuild(L, model);
    // Los dibujos nuevos, a la gráfica también a trozos (los que ya estaban no cuestan nada).
    const vistos = new Set<unknown>();
    const mallas: Mesh[] = [];
    this.world.traverse((o) => o instanceof Mesh && mallas.push(o));
    for (const { material } of mallas)
      for (const u of Object.values((material as ShaderMaterial).uniforms ?? {})) {
        if (!(u.value instanceof Texture) || vistos.has(u.value)) continue;
        vistos.add(u.value);
        this.renderer.initTexture(u.value);
        yield;
      }
  }

  /** Pone en la escena los campos del edificio que se monta (y guarda los de ahora), o al revés. */
  private cambia(campos: Record<string, unknown>): void {
    const yo = this as unknown as Record<string, unknown>;
    for (const k of MONTADO) [yo[k], campos[k]] = [campos[k], yo[k]];
  }

  /** Un trozo del montaje (hasta `ms`); al acabarlo, se estrena. */
  private avanzaMontaje(ms: number): void {
    const m = this.montaje;
    if (!m) return;
    if (m.espera && ms < Infinity) {
      m.espera--;
      return;
    }
    let listo = false;
    this.cambia(m.campos);
    try {
      listo = m.pasos.step(ms);
    } catch (e) {
      // Si algo falla, se sigue con el edificio de antes.
      this.montaje = null;
      throw e;
    } finally {
      this.cambia(m.campos);
    }
    if (listo) this.estrena();
  }

  private acabaMontaje(): void {
    this.avanzaMontaje(Infinity);
  }

  /** Lo que se estaba montando ya no vale (otra obra, o se ha deshecho): fuera. */
  private dejaMontaje(): void {
    const m = this.montaje;
    if (!m) return;
    this.montaje = null;
    this.topDirty = true;
    if (m.campos.look !== this.look) (m.campos.look as Look).abandon();
    if (this.targetsDe) this.targets = this.targetsDe;
  }

  /** Un sitio del edificio que se está montando, donde cae en el que se ve. */
  private enElDeAhora(r: Rect): Rect {
    const m = this.montaje;
    if (!m || !this.layout) return r;
    return { ...r, x: r.x - corrido(this.layout.b, m.L.b, r.x) };
  }

  /** Dónde va a salir una sala que aún se está montando (o null). */
  private dondeSale(id: string): Rect | null {
    const r = this.montaje?.L.todas.find((x) => x.room.id === id)?.rect;
    return r ? this.enElDeAhora(r) : null;
  }

  /** El edificio nuevo, a la vista en lugar del de antes. */
  private estrena(): void {
    const m = this.montaje!;
    this.montaje = null;
    const prev = this.model?.building;
    this.key = m.key;
    // Lo que se mira (la sala en el centro de la vista): si las obras la corren (una escalera
    // nueva a su izquierda ensancha el edificio), la cámara se corre con ella.
    const seen = this.centerRoom();
    const L = m.L;
    const model = m.campos.model;
    this.scene.remove(this.world);
    this.cambia(m.campos);
    this.scene.add(this.world);
    (m.campos.awayLook as Look | null)?.dispose();
    const b = L.b;
    this.lookFresh = true;
    this.hoverProp = null;
    if (this.targetsDe) this.targets = this.targetsDe;
    this.topDirty = true;
    this.shadowBoxes(L);
    this.coverIdle();
    this.genteAlDia(model);
    this.showRoble();
    this.setRain(L);
    // Solo si cambia el edificio la gente busca sitio de nuevo: un escudo o un adorno nuevos
    // no sacan a nadie de la cama.
    const shape = JSON.stringify(b);
    if (shape !== this.shape) {
      this.shape = shape;
      this.crowd.setLayout(L);
    }
    this.pets.setLayout(L, !!model.dog);
    this.pets.setCritters(L);
    this.enLaTorre = null;
    this.showCarbon(model);
    this.crowd.setPois(this.poisOf(L));
    this.crowd.setPeople(model.heroes);
    this.showAway();
    this.showIncidents();
    if (this.routePts) this.routePts = this.routePoints(this.routeIds.split(' '));
    // (Solo si sigue en su hueco: si es la sala que se ha movido, la vista se queda donde está.)
    const now = seen && L.todas.find((r) => r.room.id === seen.id);
    if (seen && now && now.room.col === seen.col && now.room.floor === seen.floor)
      this.camera.shiftBy(now.rect.x - seen.rect.x, now.rect.y - seen.rect.y);
    this.showPalomar(L);
    this.abarca(L);
    if (!this.framed && this.cssW) this.frame();
    // Polvo y monedas donde algo ha mejorado o se ha construido.
    if (prev && !this.deOtra)
      for (const r of b.rooms) {
        const before = prev.rooms.find((x) => x.id === r.id);
        if (!before || r.level > before.level || (before.works && !r.works)) this.celebrate(r.id);
      }
    for (const hacer of m.luego) hacer();
  }

  /** Hasta dónde llega la vista, y lo que se puede tocar en ella. */
  private abarca(L: RoomsLayout): void {
    const { techo } = this.palomar;
    // (Con El Palomar, sitio de sobra por encima de su veleta.)
    this.camera.world = { x0: L.x0, x1: L.far, y0: this.cielo(L), y1: L.y1 };
    // Cualquier sala puede quedar en el centro (y verse de frente), aunque esté en una esquina.
    this.baseReach = {
      x0: L.left,
      x1: L.roble ? L.roble.x + L.roble.w : L.right,
      y0: Math.min(floorTop(L.top), L.roble?.y ?? 0, techo === null ? 0 : techo + 100),
      y1: floorY(L.deepest),
    };
    this.fitReach();
    // La torre del vigía se toca donde se ve, encima del tejado.
    this.spots = L.todas.map(({ room, rect }) => ({
      id: `sala:${room.id}`,
      label: roomLabel(L.b, room.id),
      rect: room.type === 'torre' ? (this.towerRect ?? rect) : rect,
    }));
    if (this.cssW) this.resize(this.cssW, this.cssH);
  }

  private cielo(L: RoomsLayout): number {
    const { techo } = this.palomar;
    return techo === null ? L.y0 : Math.min(L.y0, techo - 70);
  }

  /** Carbón está en su cartel o, con la gaceta sin leer, en la torre (null: por mirar). */
  private enLaTorre: boolean | null = null;
  private showCarbon(model: SceneModel): void {
    const torre = !!model.palomar?.gaceta;
    if (torre === this.enLaTorre) return;
    this.enLaTorre = torre;
    this.pets.setRaven(model.raven && !torre ? this.perch : null);
  }

  /** El Palomar, en su sitio y como esté hoy. Dice si ha cambiado lo que se ve de él. */
  private showPalomar(L: RoomsLayout): boolean {
    const m = this.model;
    const p = m?.palomar;
    const antes = this.palomar.techo;
    this.palomar.set(
      p ? sitioPalomar(L, p.at) : null,
      p,
      m && {
        tejado: m.look?.roof,
        color: m.crest.field,
        oscuro: m.crest.dark,
        simbolo: m.crest.symbol,
      },
    );
    this.crowd.setTorre(this.palomar.subida);
    return this.palomar.techo !== antes;
  }

  /** El Roble, con lo de hoy, y el terreno de camino a él. */
  private showRoble(): void {
    const L = this.layout;
    const room = L?.todas.find((r) => r.room.type === 'roble')?.room;
    const now = this.model?.roble;
    // El nivel, el de la sala (también el de un borrador de obras); sin Beta, la casa sin más.
    const data = room && {
      ...(now ?? { orbes: [], cronista: false, ayuda: false }),
      nivel: room.level,
    };
    this.roble.set(L?.roble ?? null, data);
    this.terreno.set(L);
  }

  /** Duelos con el ladrón ya empezados (la cámara ya ha ido) y acabados (`<sala>#fin`). */
  private duelSeen = new Set<string>();
  /** Golpes del duelo con el ladrón ya enseñados (por sala). */
  private duelShown = new Map<string, number>();

  /**
   * La pelea con el ladrón: cada golpe a su segundo del reloj (quien ha llegado ataca y el ladrón
   * responde), con la vida de los dos encima y los números de daño.
   */
  private drawDuels(ctx: CanvasRenderingContext2D, px: number, py: number): void {
    const secs = (this.clockTod ?? 0) * DAY_SECONDS;
    type Fight = {
      key: string;
      d: Duel;
      now: number;
      thief: { x: number; y: number; floor: number } | null;
      beat: (heroX: number, beat?: 'stab' | 'hurt') => void;
    };
    const fights: Fight[] = [];
    for (const inc of this.model?.incidents ?? [])
      if (inc.duel)
        fights.push({
          key: inc.room,
          d: inc.duel,
          now: secs - inc.duel.at,
          thief: this.incidents.thiefAt(inc.room),
          beat: (x, b) => this.incidents.duel(inc.room, x, b),
        });
    // El ladrón que huye y se topa con el de guardia en el recibidor (gane o pierda este).
    for (const f of this.incidents.doorFights())
      fights.push({
        key: `puerta:${f.id}`,
        d: f.duel,
        now: f.t,
        thief: f,
        beat: (x, b) => this.incidents.doorBeat(f.id, x, b),
      });
    const keys = new Set(fights.map((f) => f.key));
    for (const key of [...this.duelShown.keys()]) if (!keys.has(key)) this.duelShown.delete(key);
    for (const key of [...this.duelSeen])
      if (!keys.has(key.split('#')[0]!)) this.duelSeen.delete(key);
    for (const { key, d, now, thief, beat: hit } of fights) {
      const hero = this.crowd.where(d.who);
      if (!thief || !hero) continue;
      // Al empezar, la cámara va a la pelea (si no se está moviendo con el dedo).
      if (!this.duelSeen.has(key)) {
        this.duelSeen.add(key);
        if (!this.pointers.size && now < 1) this.camera.centerOn(thief.x, thief.y - 20);
        // El de guardia (en la cámara o en la puerta) se planta delante del ladrón.
        this.crowd.engage(d.who, thief.x, thief.floor);
      }
      const shown = this.duelShown.get(key) ?? 0;
      const past = duelLog(d).filter((h) => h.t <= now);
      const dir = thief.x >= hero.x ? 1 : -1;
      // Los golpes nuevos: el héroe atiza y el ladrón lo encaja, o el ladrón acuchilla y el
      // héroe recula; chispas donde da y su sonido.
      let beat: 'stab' | 'hurt' | undefined;
      for (const h of past.slice(shown)) {
        if (h.from === d.who) {
          this.crowd.strike(d.who, dir);
          beat = 'hurt';
          for (let i = 0; i < (h.crit ? 6 : 3); i++)
            this.particles.spawn('spark', thief.x + (Math.random() - 0.5) * 6, thief.y - 14);
        } else {
          beat = 'stab';
          this.crowd.flinch(d.who, dir > 0 ? -1 : 1);
          for (let i = 0; i < 3; i++)
            this.particles.spawn(
              'spark',
              hero.x + dir * 3,
              hero.y - 14 + (Math.random() - 0.5) * 4,
            );
        }
        this.cb.onSound?.('hit', h.crit ? 0.9 : 0.5);
        if (h.crit && h.from === d.who) this.cb.onSound?.(CRIT_SOUND.name, CRIT_SOUND.volume);
      }
      hit(hero.x, beat);
      // Si gana el héroe: al acabar, lo celebra dando saltos donde está (el ladrón cae en cuanto
      // el núcleo cierra el incidente). Si no, en guardia mientras el ladrón siga ahí.
      if (d.won && now >= d.end) {
        if (!this.duelSeen.has(`${key}#fin`)) {
          this.duelSeen.add(`${key}#fin`);
          this.crowd.cheerHere([d.who]);
          this.cb.onSound?.('cheer', 0.6);
        }
      } else this.crowd.guardUp(d.who, dir);
      this.duelShown.set(key, past.length);
      // Si gana el ladrón: el héroe se queda doblado un momento y él se va corriendo (sin que le
      // persigan, ver `IncidentArt.leave`).
      if (!d.won && now >= d.end - 0.6 && !this.duelSeen.has(`${key}#fin`)) {
        this.duelSeen.add(`${key}#fin`);
        this.crowd.flinch(d.who, dir > 0 ? -1 : 1, 0.9);
      }
      const lost = (id: string) => past.filter((h) => h.to === id).reduce((a, h) => a + h.dealt, 0);
      const bar = (x: number, y: number, k: number, color: string) => {
        const X = Math.round(x - px) - 6;
        const Y = Math.round(y - py) - 31;
        ctx.fillStyle = P.black;
        ctx.fillRect(X - 1, Y - 1, 14, 4);
        ctx.fillStyle = P.steel;
        ctx.fillRect(X, Y, 12, 2);
        ctx.fillStyle = color;
        ctx.fillRect(X, Y, Math.max(0, Math.round(12 * k)), 2);
      };
      bar(hero.x, hero.y, 1 - lost(d.who) / d.hp.h, P.lime);
      bar(thief.x, thief.y, 1 - lost('ladron') / d.hp.l, P.red);
      // Los números de los golpes del último segundo, subiendo.
      for (const h of past) {
        const k = now - h.t;
        if (k > 0.9) continue;
        const at = h.from === d.who ? thief : hero;
        const { text, kind } = numberOf(h, (id) => id === d.who)!;
        const X = Math.round(at.x - px - text.length * 2);
        const Y = Math.round(at.y - py - 36 - k * 10);
        tinyDigits(ctx, text, X + 1, Y + 1, P.black);
        tinyDigits(ctx, text, X, Y, NUMBER_COLOR[kind]);
      }
    }
  }

  /**
   * Los faroles de la noche, que se mueven con quien los lleva: el del mensajero en la puerta y el
   * farol tapado del ladrón nocturno (apenas una rendija: se le ve venir, poco más).
   */
  private nightLamps(): Lamp[] {
    const out: Lamp[] = [];
    const m = this.crowd.messengerAt();
    const hand = this.messengerHand();
    if (m && hand)
      out.push(
        this.carried(
          { x: hand.x, y: hand.y, floor: 0, power: 1, seed: 17 },
          MESSENGER_LAMP,
          [255, 196, 120],
        ),
      );
    for (const [i, l] of this.incidents.lanterns().entries())
      out.push(
        this.carried(
          { ...l, seed: 31 + i },
          l.fallen ? THIEF_LAMP_FALLEN : THIEF_LAMP,
          [255, 160, 90],
        ),
      );
    return out;
  }

  /** La luz de algo que se lleva en la mano (antorcha o farol), con la zona que alumbra. */
  private carried(
    l: { x: number; y: number; floor: number; power: number; seed: number },
    k: { r: number; power: number; halo: number },
    color: RGB,
  ): Lamp {
    const L = this.layout!;
    const room = L.todas.find(
      ({ room: r, rect }) => r.floor === l.floor && l.x >= rect.x && l.x < rect.x + rect.w,
    );
    // Fuera (el patio y el camino): hasta donde llegue la luz, pero no dentro del edificio
    // (si no, su luz y su halo se verían a través del muro).
    const out = l.x < L.left ? L.left - WALL : l.x > L.right ? L.right + WALL : null;
    const reach = k.r * 1.5;
    const zone: Lamp['zone'] = room
      ? this.zoneOf(room.rect)
      : [
          out !== null && l.x > L.right ? Math.max(l.x - reach, out) : l.x - reach,
          GROUND - (floorY(l.floor) + 12),
          out !== null && l.x < L.left ? Math.min(l.x + reach, out) : l.x + reach,
          GROUND - (floorY(l.floor) - reach),
        ];
    const z = WALK_Z - 6;
    return {
      pos: new Vector3(l.x, GROUND - l.y, -z + 6),
      glow: new Vector3(l.x, GROUND - l.y, -z),
      r: k.r,
      color,
      power: k.power * l.power,
      flicker: 0.3,
      zone,
      seed: l.seed,
      fire: true,
      deep: true,
      halo: k.halo,
      walled: !room,
    };
  }

  /** Dónde lleva el mensajero el farol: en la mano de delante, a media altura. */
  private messengerHand(): { x: number; y: number } | null {
    const m = this.crowd.messengerAt();
    if (!m) return null;
    return { x: m.x + m.dir * 6, y: m.y - 11 };
  }

  /** La última vez que el mensajero ha llamado a la puerta (para sus golpes, cada poco). */
  private knockAt = -9;

  /**
   * El farol del mensajero: la caja de hierro con su cristal encendido, colgando de la mano. Y,
   * ya en la puerta, de vez en cuando llama: un «¡!» junto a la hoja.
   */
  private messengerLantern(ctx: CanvasRenderingContext2D, px: number, py: number): void {
    const m = this.crowd.messengerAt();
    const h = this.messengerHand();
    if (!m || !h) return;
    const { camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    if (!m.walking && this.layout && this.wt - this.knockAt > KNOCK_EVERY) {
      this.knockAt = this.wt;
      const k = project(v, this.layout.left - 3, m.y - 27, m.z);
      this.particles.spawn('bark', v.px + k.x, v.py + k.y);
    }
    const p = project(v, h.x, h.y, m.z);
    const x = Math.round(p.x);
    // Se mece un poco al andar.
    const y = Math.round(p.y + (m.walking ? Math.round(Math.sin(this.wt * 9)) : 0));
    const dot = (dx: number, dy: number, c: string, w = 1, hh = 1) => {
      ctx.fillStyle = c;
      ctx.fillRect(x + dx, y + dy, w, hh);
    };
    void px;
    void py;
    const f = Math.floor(this.wt * 7) % 3;
    ctx.globalAlpha = 0.25;
    dot(-3, -3, '#ffcf70', 7, 9);
    ctx.globalAlpha = 1;
    dot(0, -4, P.black, 1, 2);
    dot(-2, -2, P.black, 5, 1);
    dot(-2, -1, P.black, 1, 4);
    dot(2, -1, P.black, 1, 4);
    dot(-1, -1, f === 1 ? '#f2902f' : '#ffb35c', 3, 3);
    dot(0, 0, '#ffe1a0', 1, 1 + (f === 2 ? 1 : 0));
    dot(-2, 3, P.black, 5, 1);
  }

  /**
   * Las antorchas de los bandidos en el asalto: un fuego que les sigue y alumbra la sala en la
   * que están (y a quien pelea alrededor). Es lo que deja ver la pelea en la bodega o el sótano.
   */
  private raidLamps(): Lamp[] {
    const L = this.layout;
    if (!this.raid || !L) return [];
    return this.raid.lights().map((l) => {
      const room = L.todas.find(
        ({ room: r, rect }) => r.floor === l.floor && l.x >= rect.x && l.x < rect.x + rect.w,
      );
      // Fuera (el patio y el camino): hasta donde llegue la luz, pero no dentro del edificio
      // (si no, su luz y su halo se verían a través del muro).
      const out = l.x < L.left ? L.left - WALL : l.x > L.right ? L.right + WALL : null;
      const zone: Lamp['zone'] = room
        ? this.zoneOf(room.rect)
        : [
            out !== null && l.x > L.right ? Math.max(l.x - 140, out) : l.x - 140,
            GROUND - (floorY(l.floor) + 12),
            out !== null && l.x < L.left ? Math.min(l.x + 140, out) : l.x + 140,
            GROUND - (floorY(l.floor) - 140),
          ];
      const z = WALK_Z - 6;
      return {
        pos: new Vector3(l.x, GROUND - l.y, -z + 6),
        glow: new Vector3(l.x, GROUND - l.y, -z),
        r: RAID_TORCH_R,
        color: [255, 168, 92],
        power: (room ? RAID_TORCH.dentro : RAID_TORCH.fuera) * l.power,
        flicker: 0.35,
        zone,
        seed: l.seed,
        fire: true,
        deep: true,
        halo: l.power < 1 ? 10 : 16,
      };
    });
  }

  /** Pone en sus salas los incidentes de ahora (y la luz del fuego) y quita los que acabaron. */
  private showIncidents(): void {
    const L = this.layout;
    const m = this.model;
    if (!L || !m) return;
    this.workshop(m.crafts ?? [], m.craftEnds ?? []);
    this.painting(m.paints ?? [], m.tints ?? {});
    this.incidents.set(L, m.building, m.incidents ?? [], m.clock, m.incidentEnds);
    // Ratas en una sala de la planta del salón: el gato va a cazarlas.
    const rats = (m.incidents ?? []).find(
      (i) => i.kind === 'ratas' && catHunts(m.building, i.room),
    );
    const den = rats ? L.todas.find((r) => r.room.id === rats.room) : undefined;
    this.pets.setHunt(
      den ? [interior(den.rect).x + 14, interior(den.rect).x + interior(den.rect).w - 14] : null,
    );
    // De noche, el gato de caza por la despensa o la bodega (`core/nightCat.ts`).
    const lair = m.nightCat ? L.todas.find((r) => r.room.id === m.nightCat!.room) : undefined;
    const li = lair ? interior(lair.rect) : null;
    this.pets.setNightHunt(
      li && lair ? { x0: li.x + 10, x1: li.x + li.w - 10, floor: lair.room.floor } : null,
    );
    this.incidentLamps = this.incidents.lights().map((l) => ({
      pos: new Vector3(l.x, GROUND - l.y, -l.z + 6),
      glow: new Vector3(l.x, GROUND - l.y, -l.z),
      r: l.r,
      color: [...l.color],
      power: l.power,
      flicker: l.flicker,
      zone: this.zoneOf(l.rect),
      seed: Math.round(l.x * 7 + l.y * 13),
      fire: true,
      deep: true,
      halo: 22,
    }));
  }

  /**
   * El tamaño de la vista. Con `zoom`, ese de golpe; sin él, el que hay (la primera vez, o al
   * girar el teléfono, el de partida: ver `startZoom`): así, al cambiar de alto la ventana (la
   * barra del navegador del móvil que sale y se esconde) no cambia lo que se mira.
   */
  /** Lo que costó el último fotograma, para el medidor del modo prueba. */
  perfStats(): { calls: number; tris: number; tex: number; geo: number; w: number; h: number } {
    const i = this.renderer.info;
    const c = this.renderer.domElement;
    return {
      calls: i.render.calls,
      tris: i.render.triangles,
      tex: i.memory.textures,
      geo: i.memory.geometries,
      w: c.width,
      h: c.height,
    };
  }

  resize(cssW: number, cssH: number, zoom?: number): void {
    const turned = !this.cssW || cssW > cssH !== this.cssW > this.cssH;
    this.cssW = cssW;
    this.cssH = cssH;
    const min = this.minZoom(cssW, cssH);
    if (zoom !== undefined || turned) this.zoomAnim = null;
    const want = zoom ?? (turned ? this.startZoom(cssW, cssH) : this.camera.zoom);
    this.camera.setView(cssW, cssH, Math.max(min, want));
    this.fitCanvas();
    if (!this.framed && this.layout) this.frame();
  }

  /** El lienzo y lo que va a su tamaño, al de la vista de ahora (si ha cambiado). */
  private fitCanvas(): void {
    const { vw, vh, zoom: z } = this.camera;
    for (const c of [this.skyCanvas, this.canvas, this.top]) {
      c.style.width = `${vw * z}px`;
      c.style.height = `${vh * z}px`;
    }
    // En el modo rendimiento, de lejos, lo 3D se pinta a menos resolución (y se estira).
    const k = this.lite ? Math.min(1, Math.max(LITE_RES, z)) * this.suelta : 1;
    const w = Math.round(vw * k);
    const h = Math.round(vh * k);
    if (this.canvas.width !== w || this.canvas.height !== h) this.renderer.setSize(w, h, false);
    if (vw === this.canvasW && vh === this.canvasH) return;
    this.canvasW = vw;
    this.canvasH = vh;
    for (const c of [this.skyCanvas, this.top]) {
      c.width = vw;
      c.height = vh;
    }
    this.skyAt = '';
    this.topLive = true;
    this.topDirty = true;
  }

  /** Modo rendimiento: mientras se mueve la cámara a mano, menos resolución si hace falta y sirve. */
  private sueltaCam(now: number): void {
    const { x, y, zoom: z } = this.camera;
    const a = this.antesCam;
    // Por debajo de esto parece quieta: la cola de la inercia, un par de segundos, ya se ve nítida.
    const lento = (SUELTA_MIN * (now - a.now)) / 1000;
    const corre = z !== a.z || Math.hypot(x - a.x, y - a.y) * z > lento;
    this.antesCam = { x, y, z, now };
    const mano = !!this.pinch || (this.camera.dragging && !!this.press?.moved);
    const k = this.soltura.fotograma(
      now,
      corre && (mano || this.camera.inercia),
      z < 1,
      1000 / fpsCap(),
    );
    if (k === this.suelta) return;
    this.suelta = k;
    this.fitCanvas();
  }

  /**
   * El zoom con el que se empieza: en un teléfono de pie, que quepa el ancho del salón; tumbado,
   * que se vea una planta entera y algo de las de al lado por encima de la barra del día. En
   * pantallas grandes, el de siempre (un píxel del juego, dos o más de la pantalla).
   */
  private startZoom(cssW: number, cssH: number): number {
    const fit = Math.min(cssW / START_W, (cssH - BOTTOM_UI) / START_H);
    if (fit >= 2) return Math.max(2, Math.floor(Math.min(cssW / 200, cssH / 240)));
    // Lo más cerca que deja verlo, con el píxel nítido en la pantalla del teléfono.
    return Math.max(1, crispBelow(fit));
  }

  /** La primera vez, la cámara mira al salón (con su suelo por encima de la barra del día). */
  private frame(): void {
    this.framed = true;
    const L = this.layout;
    const p = L ? focusPoint(L, 'sala') : null;
    if (!L || !p) return;
    const sala = L.rooms.find((r) => r.room.type === 'salon')?.rect;
    const { vh, zoom } = this.camera;
    let cy = p.y - 20;
    if (sala) cy = Math.max(cy, sala.y + sala.h + 8 + BOTTOM_UI / zoom - vh / 2);
    this.camera.centerOn(p.x, cy, false);
  }

  /**
   * Lo más lejos: lo que llene la pantalla de mundo o, si el edificio ya no cabe, lo justo para
   * verlo entero (con su tejado y sitio para los botones), sin bajar de un píxel de la pantalla
   * por píxel del juego (ni de medio de CSS, que se perdería el dibujo).
   */
  private minZoom(cssW: number, cssH: number): number {
    const L = this.layout;
    if (!L) return 1;
    const cover = Math.max(cssW / (L.far - L.x0), cssH / (L.y1 - this.cielo(L)));
    const w = (L.roble ? L.roble.x + L.roble.w : L.right) - L.left + 60;
    const alto = Math.min(floorTop(L.top) - SLAB - ROOF_H, this.palomar.techo ?? 0);
    const h = floorY(L.deepest) + SLAB - alto + 140;
    const fit = Math.min(cssW / w, cssH / h);
    const px = Math.max(0.5, 1 / (window.devicePixelRatio || 1));
    return Math.max(px, Math.ceil(Math.min(cover, fit) * 100) / 100);
  }

  /** Un paso de zoom (+1 acerca, −1 aleja), animado y con el centro de la vista quieto. */
  zoomBy(step: number): void {
    this.zoomAt(step, this.cssW / 2, this.cssH / 2, false);
  }

  /**
   * Un paso de zoom dejando quieto el punto del mundo que hay bajo (cssX, cssY), en el lienzo
   * (o en la vista, sin `onCanvas`). Se anima (`zoomTo`); si ya iba hacia otro, el paso cuenta
   * desde allí (dos golpes de rueda seguidos, dos pasos).
   */
  zoomAt(step: number, cssX: number, cssY: number, onCanvas = true): void {
    const min = this.minZoom(this.cssW, this.cssH);
    const cur = this.zoomAnim?.to ?? this.camera.zoom;
    // La vista desde fuera: un paso más allá del zoom mínimo (y al acercar, se quita primero).
    if (this.moodLight && step < 0 && cur <= min + 0.001) {
      this.outside = true;
      return;
    }
    if (this.outside && step > 0) {
      this.outside = false;
      return;
    }
    const z = stepZoom(cur, step, min);
    // Del lienzo a la vista: el lienzo va corrido lo que no es entero de la posición.
    const ax = cssX + (onCanvas ? this.shift.x : 0);
    const ay = cssY + (onCanvas ? this.shift.y : 0);
    this.zoomTo(z, ax, ay);
  }

  /**
   * Lleva el zoom a `z` en `ZOOM_TIME`, suave al llegar, dejando quieto el punto de la vista
   * (ax, ay) (o el centro). Con la escena parada, de golpe.
   */
  zoomTo(z: number, ax = this.cssW / 2, ay = this.cssH / 2): void {
    if (!this.cssW) return;
    const from = this.camera.zoom;
    if (!this.raf) {
      this.zoomAnim = null;
      this.camera.zoomAround(z, ax, ay);
      this.fitCanvas();
      return;
    }
    if (Math.abs(z - from) < 0.001 && !this.zoomAnim) return;
    this.zoomAnim = { from, to: z, t0: performance.now(), ax, ay };
  }

  /** Un fotograma del zoom animado (si lo hay): el zoom de ahora, con su punto quieto. */
  private stepZoomAnim(now: number): void {
    const a = this.zoomAnim;
    if (!a) return;
    const k = Math.min(1, Math.max(0, (now - a.t0) / (a.ms ?? ZOOM_TIME)));
    // Rápido al salir y suave al llegar (en un viaje, suave también al salir).
    const e = a.viaje ? k * k * (3 - 2 * k) : 1 - (1 - k) * (1 - k);
    const to = Math.max(this.minZoom(this.cssW, this.cssH), a.to);
    this.camera.zoomAround(k >= 1 ? to : a.from + (to - a.from) * e, a.ax, a.ay);
    if (a.viaje) {
      // (El centro va con el zoom: de lejos se mueve mucho y al acercarse, casi nada.)
      const { de, a: al } = a.viaje;
      const z = this.camera.zoom;
      const m = k >= 1 ? 1 : (1 / a.from - 1 / z) / (1 / a.from - 1 / to || 1);
      this.camera.centerOn(de.x + (al.x - de.x) * m, de.y + (al.y - de.y) * m, false);
    }
    this.fitCanvas();
    if (k >= 1) this.zoomAnim = null;
  }

  /**
   * Mientras el zoom va por valores de paso (animándose o con el pellizco), la posición no se
   * redondea en pantalla: el lienzo (pintado en la posición entera) se corre lo que falta, y así
   * el punto que se queda quieto no baila. Parado, sin correr: cada píxel en su sitio.
   */
  private placeCanvas(): void {
    const c = this.camera;
    const moving = !!this.zoomAnim || !!this.pinch;
    const x = moving ? (c.px - c.x) * c.zoom : 0;
    const y = moving ? (c.py - c.y) * c.zoom : 0;
    if (x === this.shift.x && y === this.shift.y) return;
    this.shift = { x, y };
    const at = x || y ? `translate(${x}px, ${y}px)` : '';
    for (const c of [this.skyCanvas, this.canvas, this.top]) c.style.transform = at;
  }

  /** Punto del mundo junto al techo de una sala (para colgar de él un aviso), o null. */
  roomTop(id: string): Point | null {
    const r = this.layout?.rooms.find((x) => x.room.id === id);
    return r ? { x: r.rect.x + r.rect.w / 2, y: r.rect.y + 14 } : null;
  }

  /** Dónde cae una sala en la pantalla (en píxeles de la página), o null. */
  roomOnScreen(id: string): { x: number; y: number; w: number; h: number } | null {
    const r = this.layout?.rooms.find((x) => x.room.id === id);
    if (!r) return null;
    // Del lienzo (su rectángulo ya cuenta con lo que va corrido: ver `placeCanvas`).
    const a = this.camera.toScreen(r.rect.x, r.rect.y);
    const b = this.camera.toScreen(r.rect.x + r.rect.w, r.rect.y + r.rect.h);
    const c = this.canvas.getBoundingClientRect();
    return {
      x: c.left + Math.min(a.x, b.x),
      y: c.top + Math.min(a.y, b.y),
      w: Math.abs(b.x - a.x),
      h: Math.abs(b.y - a.y),
    };
  }

  /** Centra la cámara en una casilla de obra marcada (`obra:…`), si no se ve entera. */
  showTarget(id: string): void {
    const r = this.targets?.find((x) => x.id === id)?.rect;
    if (!r) return;
    // La casilla manda: al cambiar de alto la barra de abajo no se vuelve a la última sala.
    this.aim = null;
    // En lo que no tapan la barra, los paneles ni la nota del tutorial (`setCover`).
    const cam = this.camera;
    const z = this.zoomAnim?.to ?? cam.zoom;
    const dx = this.covered.right / z;
    const dy = this.covered.bottom / z;
    const { px, py, vw, vh } = cam;
    const fits = (q: Rect) =>
      q.x >= px && q.x + q.w <= px + vw - dx && q.y >= py && q.y + q.h <= py + vh - dy;
    if (fits(r)) return;
    cam.setLift(this.covered.right / 2, this.covered.bottom / 2, z);
    cam.centerOn(r.x + r.w / 2 + dx / 2, r.y + r.h / 2 + dy / 2);
  }

  /** Dónde cae en la pantalla una casilla de obra marcada (`obra:…`), en píxeles de la página. */
  targetOnScreen(id: string): { x: number; y: number; w: number; h: number } | null {
    const r = this.targets?.find((x) => x.id === id)?.rect;
    if (!r) return null;
    const a = this.camera.toScreen(r.x, r.y);
    const b = this.camera.toScreen(r.x + r.w, r.y + r.h);
    const c = this.canvas.getBoundingClientRect();
    return {
      x: c.left + Math.min(a.x, b.x),
      y: c.top + Math.min(a.y, b.y),
      w: Math.abs(b.x - a.x),
      h: Math.abs(b.y - a.y),
    };
  }

  /** Dónde cae en la pantalla una cosa tocable (el tablón, la barra…), en píxeles de la página. */
  actOnScreen(act: ActId): { x: number; y: number; w: number; h: number } | null {
    const { camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    const p = this.props.find((x) => x.act === act);
    if (!p) return null;
    const r = this.propRect(p, v);
    const c = this.canvas.getBoundingClientRect();
    return {
      x: c.left + (r.x - camera.px) * camera.zoom,
      y: c.top + (r.y - camera.py) * camera.zoom,
      w: r.w * camera.zoom,
      h: r.h * camera.zoom,
    };
  }

  /** De cerca: un paso de zoom si la cámara está lejos, y centrada en la sala. */
  closeUp(room: string, zoom = 3): void {
    const z = crispNear(zoom);
    if ((this.zoomAnim?.to ?? this.camera.zoom) < z) this.zoomTo(z);
    this.focus(room);
  }

  /** Dónde cae un punto del mundo en la escena (en píxeles CSS, desde su esquina). */
  screenOf(wx: number, wy: number): Point {
    const p = this.camera.toScreen(wx, wy);
    return { x: p.x + this.shift.x, y: p.y + this.shift.y };
  }

  /**
   * La cámara va a una sala (o a la primera de una lista). Con `soft`, solo si no se ve ya (ni
   * ninguna de la lista): así, al hacer o pagar obras, no se mueve sola si se está mirando.
   */
  focus(room: string | readonly string[], soft = false): void {
    const list = typeof room === 'string' ? [room] : room;
    if (!list.length) return;
    if (soft && list.some((id) => this.inView(id))) return;
    const L = this.montaje?.L ?? this.layout;
    const id = list[0]!;
    if (id.startsWith('palomar')) {
      this.montaje?.luego.push(() => this.focusPalomar(id));
      return this.focusPalomar(id);
    }
    const p = L ? focusPoint(L, id) : null;
    if (!L || !p) return;
    this.aim = { room: id };
    const hit = L.todas.find((x) => x.room.id === id) ?? L.todas.find((x) => x.room.type === id);
    // (Si se está montando, a donde va a salir: su silueta ya se ve.)
    const aqui = this.enElDeAhora({ ...p, w: 0, h: 0 });
    this.aimAt({ x: aqui.x, y: p.y }, hit ? this.enElDeAhora(hit.rect) : null);
  }

  /** A una estancia de El Palomar (`palomar:posta`) o, si no la tiene, a la de arriba. */
  private focusPalomar(id: string): void {
    const eje = this.palomar.eje;
    if (eje === null) return;
    if (id === TORRE_ENTERA) return this.focusTorre(eje);
    // Se corre al moverse la cámara: se busca dónde caerá con ella ya en su sitio.
    const { right, bottom } = this.covered;
    const zoom = this.zoomAnim?.to ?? this.camera.zoom;
    const mira = (ojo: { x: number; y: number }) => {
      const zonas = this.palomar.zonas(ojo);
      return zonas.find((x) => id === `palomar:${x.id}`) ?? zonas[0]!;
    };
    let z = mira({ x: eje, y: 0 });
    for (let i = 0; i < 5; i++)
      z = mira({
        x: z.x + z.w / 2 + right / 2 / zoom,
        y: z.y + z.h / 2 + bottom / 2 / zoom - LIFT,
      });
    this.aim = { room: id };
    this.aimAt({ x: z.x + z.w / 2, y: z.y + z.h / 2 }, z);
  }

  /**
   * La torre entera en medio, entre las ventanas flotantes (PC): todas sus plantas y, si cabe, el
   * tejado; si no, las plantas pegadas abajo. Al dejarla (`sueltaTorre`) se vuelve al zoom de antes.
   */
  private focusTorre(eje: number): void {
    const { cssW, cssH } = this;
    const mide = (y: number) => {
      const zonas = this.palomar.zonas({ x: eje, y: y - LIFT }).filter((z) => z.id !== 'polea');
      const plantas = zonas.filter((z) => z.id !== 'tejado');
      return {
        tejado: Math.min(...zonas.map((z) => z.y)),
        arriba: Math.min(...plantas.map((z) => z.y)),
        pie: Math.max(...plantas.map((z) => z.y + z.h)),
        ancho: Math.max(...plantas.map((z) => z.w)),
      };
    };
    const m = mide(0);
    const libre = Math.max(cssW * 0.36, cssW - 2 * VENTANA_W);
    const cabe = Math.min(libre / (m.ancho * 0.9), (cssH - 16) / (m.pie - m.arriba));
    const min = this.minZoom(cssW, cssH);
    const z = Math.max(min, Math.min(MAX_ZOOM, crispBelow(cabe)));
    this.torreAntes ??= this.zoomBack?.from ?? this.zoomAnim?.to ?? this.camera.zoom;
    this.zoomBack = null;
    this.zoomTo(z);
    // Se corre al moverse la cámara: se busca dónde caerá con ella ya en su sitio.
    let y = 0;
    for (let i = 0; i < 12; i++) {
      const { tejado, pie } = mide(y);
      const entera = (pie - tejado) * z <= cssH - 24;
      y = entera ? (tejado + pie) / 2 : pie + 30 / z - cssH / 2 / z;
    }
    this.aim = { room: TORRE_ENTERA };
    // (Con otra cosa abierta al lado, en lo que queda libre.)
    const { right, bottom } = this.covered;
    this.camera.setLift(right / 2, bottom / 2, z);
    this.camera.centerOn(eje + right / 2 / z, y + bottom / 2 / z);
  }

  /** Se deja de mirar la torre entera: al zoom de antes, si nadie lo ha tocado. */
  sueltaTorre(): void {
    const from = this.torreAntes;
    this.torreAntes = null;
    if (!this.aim || !('room' in this.aim) || this.aim.room !== TORRE_ENTERA) return;
    this.aim = null;
    if (from !== null) this.zoomTo(from);
  }

  /** Dónde se ve en la pantalla cada parte de El Palomar (para colgar sus carteles). */
  torreEnPantalla(): { id: string; x: number; y: number; w: number; h: number }[] {
    const { px, py, vw, vh, zoom } = this.camera;
    return this.palomar.zonas(eyeOf({ px, py, vw, vh })).map((r) => {
      const p = this.screenOf(r.x, r.y);
      return { id: r.id, x: p.x, y: p.y, w: r.w * zoom, h: r.h * zoom };
    });
  }

  /**
   * Lo que tapan los paneles y fichas abiertos (lo mide la interfaz al abrirlos, cerrarlos o
   * cambiar de alto). Lo que se acaba de enfocar se vuelve a encuadrar en lo que queda libre.
   */
  setCover(c: Cover): void {
    const was = this.covered;
    this.tapada = !!c.todo;
    if (c.right === was.right && c.bottom === was.bottom) return;
    this.covered = c;
    this.camera.coverCss = { ...c };
    const open = c.right > 0 || c.bottom > 0;
    if (!open) {
      // Si se alejó para que la sala cupiera y nadie ha tocado el zoom, vuelve al de antes.
      const back = this.zoomBack;
      this.zoomBack = null;
      if (back && Math.abs((this.zoomAnim?.to ?? this.camera.zoom) - back.to) < 0.01)
        this.zoomTo(back.from);
    }
    const aim = this.aim;
    if (aim && 'room' in aim) this.focus(aim.room);
    else if (aim && 'hero' in aim) this.focusHero(aim.hero, false);
    else if (!open) this.camera.unlift();
    else if (c.works && c.bottom !== was.bottom) {
      const z = this.zoomAnim?.to ?? this.camera.zoom;
      this.camera.liftTo(c.right / 2, c.bottom / 2, z);
    }
    if (open) this.frameSpots(c.right, c.bottom);
    if (!open) this.aim = null;
  }

  /**
   * La cámara a un punto, puesto en el centro de lo que no tapan los paneles; con `fit` (la
   * sala), si no cabe ahí, se aleja lo justo (con el píxel nítido).
   */
  private aimAt(p: Point, fit: Rect | null): void {
    const { right, bottom } = this.covered;
    const cam = this.camera;
    let z = this.zoomAnim?.to ?? cam.zoom;
    // El zoom que se tenía antes de alejar para encuadrar (si nadie lo ha cambiado desde
    // entonces): con otro panel más bajo se puede volver a acercar hasta él, no más.
    if (this.zoomBack && Math.abs(this.zoomBack.to - z) > 0.01) this.zoomBack = null;
    const base = this.zoomBack?.from ?? z;
    let want = base;
    const fw = this.cssW - right;
    const fh = this.cssH - bottom;
    if ((right || bottom) && fit && fw > 0 && fh > 0) {
      const k = Math.min((fw - 16) / fit.w, (fh - 16) / fit.h);
      // Sin bajar de un píxel CSS por píxel del juego (más lejos no se distingue nada): en una
      // franja muy baja se ve el centro de la sala.
      const least = Math.max(this.minZoom(this.cssW, this.cssH), Math.min(base, 1));
      want = Math.min(base, Math.max(least, crispBelow(k)));
    }
    if (Math.abs(want - z) > 0.001) {
      this.zoomTo(want);
      z = want;
    }
    this.zoomBack = want < base - 0.001 ? { from: base, to: want } : null;
    // El centro de lo libre queda a la izquierda y por encima del de la vista: la cámara, al
    // revés. Los límites se estiran lo mismo, para poder encuadrar también lo de los bordes.
    const dx = right / 2 / z;
    const dy = bottom / 2 / z;
    cam.setLift(right / 2, bottom / 2, z);
    cam.centerOn(p.x + dx, p.y + dy);
  }

  /** La sala que hay en el centro de la vista (o la más cercana a él), con su sitio. */
  private centerRoom(): { id: string; rect: Rect; col: number; floor: number } | null {
    const L = this.layout;
    if (!L || !this.camera.vw) return null;
    const cx = this.camera.x + this.camera.vw / 2;
    const cy = this.camera.y + this.camera.vh / 2;
    let best: { id: string; rect: Rect; col: number; floor: number } | null = null;
    let far = Infinity;
    for (const { room, rect } of L.todas) {
      const dx = Math.max(rect.x - cx, 0, cx - rect.x - rect.w);
      const dy = Math.max(rect.y - cy, 0, cy - rect.y - rect.h);
      const d = dx * dx + dy * dy;
      if (d < far) {
        far = d;
        best = { id: room.id, rect: { ...rect }, col: room.col, floor: room.floor };
      }
    }
    return best;
  }

  /** Si se ve el centro de una sala, con algo de margen por los bordes. */
  private inView(id: string): boolean {
    const s = (this.montaje?.L ?? this.layout)?.todas.find((x) => x.room.id === id)?.rect;
    if (!s) return false;
    const r = this.enElDeAhora(s);
    const { px, py, vw, vh, zoom } = this.camera;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const m = Math.min(vw, vh) * 0.1;
    const { right, bottom } = this.covered;
    return (
      cx > px + m &&
      cx < px + vw - m - right / zoom &&
      cy > py + m &&
      cy < py + vh - m - Math.max(BOTTOM_UI, bottom) / zoom
    );
  }

  /**
   * El botón de casa: a la sala; con anexo, si ya se está mirando la sala, salta al anexo (y
   * desde el anexo, de vuelta), que con los dos edificios el camino arrastrando es largo.
   */
  home(): void {
    const L = this.layout;
    const sala = L ? focusPoint(L, 'sala') : null;
    const anexo = L ? focusPoint(L, 'anexo') : null;
    if (!sala) return;
    const cx = this.camera.x + this.camera.vw / 2;
    const near = Math.abs(cx - sala.x) < this.camera.vw / 4;
    const p = anexo && near ? anexo : sala;
    this.aim = null;
    this.camera.centerOn(p.x, p.y);
  }

  /** La entrada de la partida: la cámara empieza fuera, a la izquierda, y entra despacio hasta la sala. */
  travelIn(room: string): void {
    const p = this.layout ? focusPoint(this.layout, room) : null;
    if (!p) return;
    this.camera.jump(-1e6, p.y - this.camera.vh / 2);
    this.camera.centerOn(p.x, p.y, true, true);
  }

  /** Hay algo opaco delante de toda la escena: lo que miden los paneles (`setCover`)… */
  private tapada = false;
  /** …y lo que dice la interfaz (una pelea, un duelo). */
  oculta = false;
  /** Cuándo se pintó la última vez. */
  private pintada = 0;

  /** Cada fotograma pintado (para saber si va lento, `platform/vigia.ts`). */
  onTick: ((now: number) => void) | null = null;

  start(): void {
    if (this.raf) return;
    const due = frameGate();
    const loop = (now: number) => {
      if (!due(now)) {
        this.raf = requestAnimationFrame(loop);
        return;
      }
      const dt = Math.max(0, Math.min(0.05, (now - (this.last || now)) / 1000));
      this.last = now;
      this.stepZoomAnim(now);
      this.update(dt * this.speed);
      // Tapada, la vida sigue pero casi no se pinta: lo de delante responde antes.
      const descansa = (this.tapada || this.oculta) && !this.afterDraw;
      // Montando en un móvil lento, el tiempo es para acabar antes (si no se mueve la vista).
      const { x, y, zoom } = this.camera;
      const en = `${x} ${y} ${zoom}`;
      const monta =
        !!this.montaje && !this.montaje.espera && this.resto > 35 && en === this.pintadaEn;
      const cada = descansa ? TAPADA_MS : monta ? MONTA_MS : 0;
      const pinta = now - this.pintada >= cada;
      if (pinta) {
        this.pintada = now;
        this.pintadaEn = en;
        if (this.lite) this.sueltaCam(now);
        this.placeCanvas();
        this.draw();
        this.onTick?.(now);
      }
      this.raf = requestAnimationFrame(loop);
      this.aTrozos(now, pinta);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private pintadaEn = '';
  /** Lo que tarda un fotograma pintado, sin contar el trozo de `aTrozos` que llevaba. */
  private resto = 0;
  private trozoDe = { now: 0, ms: 0, pinta: false };
  /** Lo pendiente, un poco en cada fotograma: el edificio nuevo y la vista desde fuera. */
  private aTrozos(now: number, pinta: boolean): void {
    const antes = this.trozoDe;
    const t0 = performance.now();
    if (antes.pinta) this.resto = now - antes.now - antes.ms;
    const ms = trozo(this.resto);
    if (this.montaje) this.avanzaMontaje(ms);
    else if (this.outside && this.coverMake && this.coverArt!.step(ms)) {
      this.coverMake();
      this.coverMake = null;
    }
    this.trozoDe = { now, ms: performance.now() - t0, pinta };
  }

  stop(): void {
    this.acabaMontaje();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.last = 0;
  }

  /** Suelta lo que la escena tiene en la tarjeta gráfica. */
  /**
   * La tapa, en un rato libre y con su textura ya en la GPU: hacerla al alejar del todo congelaba
   * el móvil un segundo. Sin la luz con ambiente no se ve nunca: se deja para cuando se pida.
   */
  private coverIdle(warm = true): void {
    if (this.coverIdleId !== null || typeof requestIdleCallback !== 'function') return;
    if (this.inWorks) return;
    this.coverIdleId = requestIdleCallback(
      () => {
        this.coverIdleId = null;
        if (this.inWorks || this.montaje) return;
        if (warm) this.warmPrograms();
        if (!this.moodLight || !this.coverMake) return;
        if (warm) return this.coverIdle(false);
        // Un trozo cada vez, y a esperar otro rato libre.
        if (!this.coverArt!.step(6)) return this.coverIdle(false);
        this.coverMake();
        this.coverMake = null;
        for (const m of [this.cover, this.coverGlass])
          for (const u of Object.values(
            (m?.material as ShaderMaterial | undefined)?.uniforms ?? {},
          ))
            if (u.value instanceof Texture) this.renderer.initTexture(u.value);
      },
      { timeout: warm ? 4000 : 500 },
    );
  }

  private inWorks = false;
  /**
   * En obras, cada paso cambia el edificio: la tapa espera a acabarlas (solo se ve al alejar del
   * todo, y entonces se hace en el momento).
   */
  set working(on: boolean) {
    if (this.inWorks === on) return;
    this.inWorks = on;
    if (!on && this.coverMake) this.coverIdle();
  }

  /**
   * En la pantalla de carga: manda a la gráfica los dibujos de toda la taberna y compila los
   * sombreadores. Si no, cada pieza iba la primera vez que salía en la vista, y explorar daba tirones.
   */
  calienta(): void {
    this.acabaMontaje();
    this.warmPrograms();
    const vistas = new Set<Texture>();
    this.scene.traverse((o) => {
      const m = (o as Mesh).material as ShaderMaterial | undefined;
      for (const u of Object.values(m?.uniforms ?? {})) {
        if (!(u.value instanceof Texture) || vistas.has(u.value)) continue;
        vistas.add(u.value);
        this.renderer.initTexture(u.value);
      }
    });
  }

  /**
   * Compila de antemano los sombreadores de lo que aún no se ve (halos de farol, la tapa...):
   * compilarlos el día que aparecen, como al pagar obras con la cámara yendo a la sala, congelaba.
   */
  private warmPrograms(): void {
    const hidden: Object3D[] = [];
    this.scene.traverse((o) => {
      if (!o.visible) {
        hidden.push(o);
        o.visible = true;
      }
    });
    this.renderer.compile(this.scene, this.cam3);
    for (const o of hidden) o.visible = false;
  }

  dispose(): void {
    if (this.coverIdleId !== null) cancelIdleCallback(this.coverIdleId);
    this.stop();
    this.look.dispose();
    this.keep.dispose();
    this.crowd.dispose();
    this.pets.dispose();
    this.roble.dispose();
    this.terreno.dispose();
    this.incidents.dispose();
    this.skyCanvas.remove();
    this.top.remove();
    this.capa?.remove();
    this.rainMask.dispose();
    this.renderer.dispose();
  }

  /** Dónde se ve a alguien (arriba de su cabeza), en coordenadas del plano de corte. */
  heroPosition(id: string): Point | null {
    const r = this.heroRect(id);
    return r ? { x: r.x + r.w / 2, y: r.y } : null;
  }

  /** Centra la cámara en alguien (en lo que no tapan los paneles) y lo marca un rato. */
  focusHero(id: string, mark = true): boolean {
    const p = this.heroPosition(id);
    if (!p) return false;
    this.aim = { hero: id };
    this.aimAt({ x: p.x, y: p.y + 14 }, null);
    if (mark) this.marker = { id, until: this.t + 4 };
    return true;
  }

  /**
   * La cámara sigue a alguien hasta que se pase `null` (o deje de verse), en lo que no tapa su
   * ficha.
   */
  follow(id: string | null): void {
    this.following = id;
    this.stepFollow();
  }

  private stepFollow(): void {
    if (!this.following) return;
    const p = this.heroPosition(this.following);
    if (!p) return;
    this.aimAt({ x: p.x, y: p.y + 14 }, null);
  }

  /** Recuadro de alguien en coordenadas del plano de corte (lo que tapa en pantalla). */
  private heroRect(id: string): Rect | null {
    const { camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    const r = this.crowd.screenRect(id, v);
    return r ? { x: r.x + camera.px, y: r.y + camera.py, w: r.w, h: r.h } : null;
  }

  /** Luz de fondo donde está alguien: fuera, en una sala o bajo tierra. */
  private tintAt(x: number, floor: number): { ambient: Tint; sun: number } {
    if (x < 0 && floor >= 0) return { ambient: OUTDOOR, sun: 1 };
    // El terreno y el patio de El Roble también son la calle.
    const out = this.layout?.pasos.some(
      ({ tipo, rect }) => tipo !== 'jardin' && x >= rect.x && x < rect.x + rect.w,
    );
    if (floor === 0 && out) return { ambient: OUTDOOR, sun: 1 };
    // En una sala rota, la luz fría de la sala (lo que pasa por ella, a oscuras como ella).
    const room = this.layout?.todas.find(
      ({ room: r, rect }) =>
        r.level === 0 &&
        !r.works &&
        r.type !== 'torre' &&
        r.floor === floor &&
        x >= rect.x &&
        x < rect.x + rect.w,
    );
    if (room) return { ambient: ROOM_RUIN, sun: 0.1 };
    if (floor < 0) return { ambient: ROOM_DEEP, sun: 0 };
    return { ambient: ROOM_LIT, sun: 0.25 };
  }

  nightfall(done: () => void, dur = 2.6, hold = 0): void {
    this.night?.done?.();
    this.dayAtNightfall = this.daylight().day;
    this.darkAtNightfall = this.nightLight().dark;
    this.night = { start: this.t, dur, hold, done };
  }

  /**
   * Noche con asalto: al oscurecer llegan los bandidos y se ve la pelea sala a sala tal como la
   * ha decidido el núcleo; al acabar (o al saltarla), amanece.
   */
  raidNight(
    raid: Pick<RaidResult, 'plan'> & { won?: boolean },
    done: () => void,
    live?: AssaultRun,
  ): void {
    if (!raid.plan || !this.layout) {
      live?.run();
      return this.nightfall(done);
    }
    this.raidPlan = raid.plan;
    this.raidWon = raid.won;
    this.raidLive = live ?? null;
    if (!this.raidAutoOn) this.raidLive?.order({ kind: 'auto', who: '', on: false });
    this.nightfall(done, 2.6, Infinity);
  }

  /** El asalto en directo que se está viendo (para la tira de retratos), si lo hay. */
  get liveRaid(): RaidShow | null {
    return this.raid?.live ? this.raid : null;
  }

  skipRaid(): void {
    if (this.raid) this.raid.finish();
    else if (this.raidPlan && this.night) {
      // Aún no había empezado: se da por visto (en directo, se lo apañan solos) y amanece.
      this.raidLive?.run();
      this.raidLive = null;
      this.raidPlan = null;
      this.night.hold = 0;
    }
  }

  /** La hora del reloj de la partida: el cielo y la gente la siguen. */
  setTime(tod: number): void {
    this.clockTod = Math.max(0, Math.min(1, tod));
  }

  /** Al amanecer, lo que hizo cada sala sube flotando sobre ella (raciones y jarras). */
  yields(list: RoomYield[]): void {
    list.forEach((y, i) => {
      const spot = this.spots.find((s) => s.id === `sala:${y.room}`);
      const n = y.food ?? y.beer ?? 0;
      if (spot && n > 0)
        this.floats.push({ rect: spot.rect, n, beer: !y.food, t0: this.t + 0.3 + i * 0.35 });
    });
  }

  /**
   * Las obras pagadas se levantan a la vista: cada sala tocada sale con andamio, polvo y
   * martillazos un par de segundos, una detrás de otra.
   */
  raise(ids: string[]): void {
    if (this.montaje) {
      this.montaje.luego.push(() => this.raise(ids));
      return;
    }
    const gap = Math.min(0.5, 2 / Math.max(1, ids.length));
    ids.forEach((id, i) => {
      const t0 = this.t + i * gap;
      this.raising.push({ id, t0, knock: t0 });
    });
  }

  /**
   * El precio de una obra apuntada sube flotando: sobre su sala (si la tiene) o donde se tocó.
   * Negativo, lo que se recupera.
   */
  priceTag(id: string | null, n: number): void {
    const at = this.lastTap;
    const rect = id ? null : at ? { x: at.x - 40, y: at.y - 20, w: 80, h: 40 } : null;
    if (!id && !rect) return;
    this.floats.push({ rect, id: id ?? undefined, n, beer: false, coin: true, t0: this.t });
  }

  /** Una entrega de la caja: unas monedas saltan en el salón. */
  pay(): void {
    const p = this.layout ? focusPoint(this.layout, 'barra') : null;
    if (!p) return;
    for (let i = 0; i < 6; i++)
      this.particles.spawn(
        'coin',
        p.x - 30 + (Math.random() - 0.5) * 30,
        p.y + 10 - Math.random() * 10,
      );
  }

  /**
   * Los talleres: la gente sabe qué se hace en cada uno (y trabaja solo con trabajo); la fragua
   * se aviva con trabajo y se apaga sin él; al acabar, la pieza brilla en el yunque.
   */
  private workshop(list: SceneCraft[], ends: readonly SceneCraftEnd[]): void {
    this.crowd.setCrafts(list);
    const now = new Map(list.map((c) => [c.id, c]));
    for (const f of this.forgeLamps) {
      const here = list.filter((c) => c.room === f.room);
      const lit = here.some((c) => !c.stalled);
      f.lamp.power = f.base * (!here.length ? 0.55 : lit ? 1.35 : 0.75);
    }
    // Lo que ya no está: según cómo acabó (cancelado, o sin saberlo, no se celebra nada).
    for (const [id, c] of this.crafted)
      if (!now.has(id)) {
        const end = ends.find((e) => e.id === id);
        if (end && end.how !== 'cancelado') this.craftDone(c, end);
      }
    this.crafted = now;
  }

  /** Los colores de las salas que se ven ahora: los de verdad, con la vista previa encima. */
  private tintsNow(m: SceneModel): Readonly<Record<string, TintId>> {
    const p = this.preview;
    if (!p) return m.tints ?? {};
    const out = { ...m.tints };
    if (p.tint) out[p.room] = p.tint;
    else delete out[p.room];
    return out;
  }

  /**
   * Enseña una sala con otro color unos segundos (`PREVIEW_S`) y vuelve sola a la de verdad, con
   * un fundido al entrar y al salir. Con el color de ahora, deja de enseñarla.
   */
  previewTint(room: string, tint: TintId | null): void {
    const m = this.model;
    if (!m) return;
    const now = (m.tints?.[room] ?? null) === tint;
    if (now && !this.preview) return;
    this.snapFade(() => {
      this.preview = now ? null : { room, tint, until: this.t + PREVIEW_S };
    });
  }

  /**
   * Cambia lo que se ve con un fundido: se hace una foto de lo de ahora, se cambia (`change`), se
   * rehace la escena y la foto se va apagando encima.
   */
  private snapFade(change: () => void): void {
    this.afterDraw = () => {
      const ahora = this.montaje?.campos.model ?? this.model;
      const src = this.canvas;
      const box = src.getBoundingClientRect();
      const host = src.parentElement;
      if (!host || !box.width) {
        change();
        if (ahora) this.setModel(ahora, true);
        return;
      }
      const shot = document.createElement('canvas');
      shot.width = this.top.width;
      shot.height = this.top.height;
      const ctx = shot.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        for (const c of [this.skyCanvas, src, this.top])
          ctx.drawImage(c, 0, 0, shot.width, shot.height);
      }
      const at = host.getBoundingClientRect();
      Object.assign(shot.style, {
        position: 'absolute',
        left: `${box.left - at.left}px`,
        top: `${box.top - at.top}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
        imageRendering: 'pixelated',
        pointerEvents: 'none',
        transition: `opacity ${FADE_S}s ease`,
        opacity: '1',
      });
      host.appendChild(shot);
      change();
      if (ahora) this.setModel(ahora, true);
      // Al fotograma siguiente (ya con lo nuevo debajo), la foto se apaga y se quita.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          shot.style.opacity = '0';
          setTimeout(() => shot.remove(), FADE_S * 1000 + 100);
        }),
      );
    };
  }

  /**
   * Las salas que se pintan: la pared del fondo pasa al color nuevo por franjas según lo que
   * lleva (mientras el pintor va de camino, nada); el pintor lo sabe para ponerse en la franja.
   * Al acabar (la sala ya es de ese color), gotas de pintura que caen por la pared y destellos.
   */
  private painting(list: ScenePaint[], tints: Readonly<Record<string, TintId>>): void {
    const spans: PaintSpan[] = [];
    for (const p of list) {
      const wall = this.walls.get(p.room);
      if (!wall) continue;
      spans.push({ ...p, x0: wall.x0, x1: wall.x1, w: wall.w });
      if (p.walking) continue;
      if (!wall.started && !this.crowd.painterIn(p.painter, p.room)) continue;
      wall.started = true;
      const s = stripeOf(p.frac, wall.w);
      const at = `${s.full}:${Math.floor(s.part * 12)}`;
      if (at === wall.at) continue;
      wall.at = at;
      for (const m of wall.maps) {
        const img = m.tex.image as unknown as { data: Uint8Array };
        paintOver(img.data, m.fresh, wall.w, wall.h, s);
        m.tex.needsUpdate = true;
      }
      for (const m of wall.sides) {
        if (m.done || (m.right && s.full < s.n - 1)) continue;
        m.done = true;
        (m.tex.image as unknown as { data: Uint8Array }).data.set(m.fresh);
        m.tex.needsUpdate = true;
      }
    }
    this.crowd.setPaints(spans);
    const now = new Map(list.map((p) => [p.id, p]));
    for (const [id, p] of this.painted)
      if (!now.has(id) && (tints[p.room] ?? null) === p.tint) this.paintDone(p);
    this.painted = now;
  }

  /** Acaba de pintarse una sala: gotas del color nuevo que caen por la pared y unos destellos. */
  private paintDone(p: ScenePaint): void {
    const r = this.layout?.rooms.find((x) => x.room.id === p.room);
    if (!r) return;
    const box = interior(r.rect);
    const ramp = p.tint ? TINTS[p.tint].ramp : ([P.bark, P.rust, P.clay, P.tan] as const);
    this.drips.push({ box, ramp, until: this.t + 2.6 });
    for (let i = 0; i < 10; i++) {
      const g = this.onWall(box.x + Math.random() * box.w, box.y + Math.random() * box.h * 0.8);
      this.particles.spawn('glint', g.x, g.y, { max: 0.5 + Math.random() * 0.7 });
    }
    this.cb.onSound?.('coin', 0.3);
  }

  /** Quién lleva algún legendario: de vez en cuando le salta un destello. */
  private shiners: string[] = [];
  private shineIn = 2;
  private shineLegends(dt: number): void {
    this.shineIn -= dt;
    if (this.shineIn > 0 || !this.shiners.length) return;
    this.shineIn = 1.4 + Math.random() * 1.6;
    for (const id of this.shiners) {
      const w = this.crowd.where(id);
      if (!w || w.down || Math.random() < 0.4) continue;
      const x = w.x + (Math.random() - 0.5) * 12;
      this.particles.spawn('glint', x, w.y - 6 - Math.random() * 18, {
        max: 0.4 + Math.random() * 0.4,
      });
    }
  }

  /** Un punto de la pared del fondo (en el mundo) en la vista, para las partículas. */
  private onWall(x: number, y: number): { x: number; y: number } {
    const c = this.camera;
    const view: View = { px: c.px, py: c.py, vw: c.vw, vh: c.vh };
    const s = project(view, x, y, DEPTH - 1);
    return { x: view.px + s.x, y: view.py + s.y };
  }

  /** Las gotas de la pintura recién acabada: van cayendo de la cenefa, a ratos, un par de segundos. */
  private dripPaint(dt: number): void {
    this.drips = this.drips.filter((d) => d.until > this.t);
    for (const d of this.drips) {
      const n = Math.random() < dt * 12 ? 1 : 0;
      for (let i = 0; i < n; i++) {
        const x = d.box.x + 6 + Math.random() * (d.box.w - 12);
        const top = this.onWall(x, d.box.y + 6 + Math.random() * 6);
        const floor = this.onWall(x, d.box.y + d.box.h - 1);
        this.particles.spawn('paint', top.x, top.y, {
          vy: 4 + Math.random() * 10,
          ay: floor.y,
          max: 4,
          c: d.ramp[1 + Math.floor(Math.random() * 3)],
        });
      }
    }
  }

  /** Dónde se ve lo que se crea en cada taller: el yunque, la mesa de cortar, el alambique. */
  private doneSpot(room: string): PropSpot | undefined {
    return (
      this.spotOf(room, 'yunque') ??
      this.spotOf(room, 'corte') ??
      this.spotOf(room, 'alambique') ??
      this.spotOf(room, 'caldero')
    );
  }

  /** El sitio de un mueble de trabajo de una sala (el yunque, el banco…), si lo hay. */
  private spotOf(room: string, poi: PoiKind): PropSpot | undefined {
    return this.props.find((p) => p.room === room && p.poi === poi);
  }

  /** Donde se desmonta: el banco, o el yunque en la forja pequeña (que no tiene). */
  private benchOf(room: string): PropSpot | undefined {
    return this.spotOf(room, 'banco') ?? this.doneSpot(room);
  }

  /** Un punto de un mueble (de 0 a 1 en su ancho y su alto) en la vista, para las partículas. */
  private onProp(p: PropSpot, u: number, v: number): { x: number; y: number } {
    const c = this.camera;
    const view: View = { px: c.px, py: c.py, vw: c.vw, vh: c.vh };
    const s = project(view, p.x0 + (p.x1 - p.x0) * u, p.y0 + (p.y1 - p.y0) * v, p.z);
    return { x: view.px + s.x, y: view.py + s.y };
  }

  /**
   * Acaba un trabajo, según cómo (`craftEnds`): hecho, la pieza brilla (más, y con monedas, si
   * es de las buenas); desmontado, se deshace en polvo y chispas y, si sale la receta, sube un
   * pergamino; vestido, destellos alrededor del héroe.
   */
  private craftDone(c: SceneCraft, end: SceneCraftEnd): void {
    if (end.how === 'vestido') {
      const w = c.hero ? this.crowd.where(c.hero) : null;
      if (!w) return;
      for (let i = 0; i < 12; i++)
        this.particles.spawn(
          'glint',
          w.x + (Math.random() - 0.5) * 16,
          w.y - 4 - Math.random() * 24,
          { max: 0.5 + Math.random() * 0.7 },
        );
      this.cb.onSound?.('coin', 0.35);
      return;
    }
    const spot = c.undo ? this.benchOf(c.room) : this.doneSpot(c.room);
    if (!spot) return;
    const p = this.onProp(spot, 0.5, 0.15);
    if (c.undo) {
      for (let i = 0; i < 12; i++)
        this.particles.spawn('puff', p.x + (Math.random() - 0.5) * 16, p.y + Math.random() * 6);
      for (let i = 0; i < 8; i++) this.particles.spawn('spark', p.x, p.y);
      if (end.how === 'receta') {
        this.particles.spawn('scroll', p.x - 3, p.y - 6);
        this.cb.onSound?.('coin', 0.4);
      }
      return;
    }
    const good = (end.rarity ?? 0) >= 2;
    this.finished.push({
      room: c.room,
      at: this.t,
      until: this.t + (good ? 2.6 : 1.8),
      rarity: end.rarity ?? 0,
      icon: c.icon,
      ...(isBeta() ? { hilo: c.hilo, unique: c.unique } : {}),
      potion: c.potion,
      x: p.x,
      y: p.y,
    });
    const n = good ? 16 : 7;
    for (let i = 0; i < n; i++)
      this.particles.spawn(
        'glint',
        p.x + (Math.random() - 0.5) * (good ? 28 : 14),
        p.y - Math.random() * (good ? 18 : 8),
        { max: 0.5 + Math.random() * 0.6 },
      );
    if (good) for (let i = 0; i < 10; i++) this.particles.spawn('coin', p.x, p.y);
    this.cb.onSound?.('coin', good ? 0.6 : 0.3);
  }

  /**
   * La pieza al rojo en el yunque mientras se forja (y no está parado) y, al acabar, la pieza
   * fría un momento con un brillo que la recorre (dorado, si es de las buenas).
   */
  private hotPieces(): void {
    const { topCtx: ctx, camera } = this;
    this.finished = this.finished.filter((f) => this.t <= f.until);
    for (const f of this.finished) {
      const spot = this.spotOf(f.room, 'yunque');
      if (!spot) {
        // En los demás talleres: el dibujo de lo que se ha hecho sube un poco y se apaga.
        const k = (this.t - f.at) / (f.until - f.at);
        const x = Math.round(f.x - camera.px) - 6;
        const y = Math.round(f.y - camera.py - 14 - k * 10);
        this.paintFading(
          f.potion ? potionIcon() : rackIcon(f.icon, f.rarity as Rarity, 0, f.hilo, f.unique),
          x,
          y,
          1 - Math.max(0, k - 0.6) / 0.4,
        );
        continue;
      }
      if ([...this.crafted.values()].some((c) => c.room === f.room && !c.undo)) continue;
      const wy = spot.y0 + (spot.y1 - spot.y0) * 0.12;
      if (this.crowd.covers((spot.x0 + spot.x1) / 2, wy, spot.z)) continue;
      const p = this.onProp(spot, 0.5, 0.12);
      const x = Math.round(p.x - camera.px) - 3;
      const y = Math.round(p.y - camera.py) - 1;
      // Con su borde oscuro, para que se lea sobre el yunque: la hoja y la empuñadura.
      ctx.fillStyle = P.black;
      ctx.fillRect(x - 1, y - 2, 11, 4);
      ctx.fillStyle = f.rarity >= 2 ? P.gold : P.mist;
      ctx.fillRect(x, y - 1, 7, 2);
      ctx.fillStyle = f.rarity >= 2 ? P.lemon : P.white;
      ctx.fillRect(x, y - 1, 7, 1);
      ctx.fillStyle = P.oak;
      ctx.fillRect(x + 7, y - 1, 2, 2);
      ctx.fillStyle = P.white;
      ctx.fillRect(x + (Math.floor(this.t * 9) % 7), y - 1, 1, 2);
    }
    for (const c of this.crafted.values()) {
      if (c.undo) continue;
      const spot = this.spotOf(c.room, 'yunque');
      if (!spot) continue;
      // Va en la capa de arriba: si alguien pasa por delante, no se pinta (que no le tape).
      const wy = spot.y0 + (spot.y1 - spot.y0) * 0.12;
      if (this.crowd.covers((spot.x0 + spot.x1) / 2, wy, spot.z)) continue;
      const p = this.onProp(spot, 0.5, 0.12);
      const x = Math.round(p.x - camera.px) - 3;
      const y = Math.round(p.y - camera.py) - 1;
      const hot = !c.stalled && Math.floor(this.t * 6) % 3 !== 0;
      ctx.fillStyle = c.stalled ? P.rust : P.orange;
      ctx.fillRect(x, y, 7, 2);
      ctx.fillStyle = hot ? P.lemon : P.gold;
      ctx.fillRect(x + 1, y, 4, 1);
      if (!c.stalled) {
        ctx.fillStyle = P.white;
        ctx.fillRect(x + 2 + (Math.floor(this.t * 3) % 3), y, 1, 1);
      }
    }
  }

  /** Pinta un dibujo en la capa de arriba, deshaciéndose en tramado con `k` (1 entero, 0 nada). */
  private paintFading(img: PixelBuffer, x: number, y: number, k: number): void {
    const ctx = this.topCtx;
    for (let j = 0; j < img.h; j++)
      for (let i = 0; i < img.w; i++) {
        const c = img.get(i, j);
        if (!c || bayer(x + i, y + j) >= k) continue;
        ctx.fillStyle = toHex(c);
        ctx.fillRect(x + i, y + j, 1, 1);
      }
  }

  /** Dónde saltan en pantalla las monedas de la caja (las de `pay`), en píxeles CSS. */
  payPoint(): Point | null {
    const p = this.layout ? focusPoint(this.layout, 'barra') : null;
    return p ? this.camera.toScreen(p.x - 30, p.y + 5) : null;
  }

  /** Los que vuelven de un encargo esperan fuera hasta que se lea su informe (ver `letIn`). */
  keepOut(ids: readonly string[]): void {
    this.crowd.keepOut(ids);
  }

  /** Ya entran: por el camino y el patio hasta la puerta. */
  letIn(ids: readonly string[]): void {
    this.crowd.letIn(ids);
  }

  /** Ronda en la barra: notas y monedas, y los que se dan (`ids`) lo celebran dando saltos. */
  cheer(room = 'barra', ids: readonly string[] = []): void {
    this.crowd.celebrate(ids);
    const p = this.layout ? focusPoint(this.layout, room) : null;
    if (!p) return;
    for (let i = 0; i < 12; i++)
      this.particles.spawn('note', p.x + (Math.random() - 0.5) * 70, p.y - 6 - Math.random() * 14);
    for (let i = 0; i < 14; i++)
      this.particles.spawn('coin', p.x + (Math.random() - 0.5) * 60, p.y - Math.random() * 16);
    this.cb.onSound?.('cheer');
  }

  /** Lo que sube su bocadillo por encima de él, si dice algo (px de pantalla). */
  bocadillo(id: string): number {
    return this.crowd.bubbles().some((b) => b.id === id) ? 9 * this.camera.zoom : 0;
  }

  /** El héroe de un amigo hace un gesto. Dice si se le ve (en la pantalla y sin nada delante). */
  gesto(id: string, que: Gesto): boolean {
    this.crowd.haz(id, que);
    const p = this.heroPosition(id);
    if (!p) return false;
    const { x, y } = this.camera.toScreen(p.x, p.y);
    const { right, bottom } = this.covered;
    const { vw, vh, zoom } = this.camera;
    return x > 0 && y > 0 && x < vw * zoom - right && y < vh * zoom - bottom;
  }

  /**
   * La despedida de una expedición (EX13): notas en la puerta y los de casa (`home`) que están de
   * pie dan saltos. La cámara la lleva la interfaz (`focus` y `follow`).
   */
  /**
   * Despedida de un grupo que sale: los de casa les dicen adiós y la cámara les sigue (al que va
   * delante y, cuando sale, al siguiente). `done` se llama cuando ya no queda ninguno en la escena.
   */
  farewell(home: readonly string[], party: readonly string[] = [], done?: () => void): void {
    this.crowd.waveOff(home);
    const lead = party[0];
    this.bye = done ? { ids: [...party], done, at: this.wt } : null;
    // Más cerca, para que se les vea salir (al acabar, `farewellEnd` vuelve al zoom de antes).
    // (Si ya salía otro grupo, el de antes de aquel.)
    const cur = this.byeZoom ?? this.zoomAnim?.to ?? this.camera.zoom;
    this.byeZoom = cur;
    const near = Math.min(MAX_ZOOM, crispNear(cur * 2));
    if (near > cur + 0.001) this.zoomTo(near);
    if (lead) this.follow(lead);
    const p = this.layout ? focusPoint(this.layout, 'puerta') : null;
    if (!p) return;
    for (let i = 0; i < 8; i++)
      this.particles.spawn('note', p.x + (Math.random() - 0.5) * 50, p.y - 6 - Math.random() * 14);
  }

  private byeZoom: number | null = null;
  private bye: { ids: string[]; done: () => void; at: number } | null = null;

  /**
   * Mientras salen: la cámara pasa al siguiente que queda y, cuando no queda nadie, `done`. Si
   * alguno no llega a salir, `done` igual pasado `BYE_MAX` (en tiempo de la escena: a x½ se espera
   * el doble de tiempo de verdad, como tardan ellos).
   */
  private stepBye(): void {
    if (!this.bye) return;
    const left = this.bye.ids.filter((id) => this.crowd.porSalir(id));
    if (!left.length || this.wt - this.bye.at > BYE_MAX) {
      const { done } = this.bye;
      this.bye = null;
      done();
      return;
    }
    if (this.following && !left.includes(this.following)) this.follow(left[0]!);
  }

  /** Acaba la despedida: deja de seguirles y vuelve el zoom de antes. */
  farewellEnd(): void {
    this.bye = null;
    this.follow(null);
    if (this.byeZoom !== null) this.zoomTo(this.byeZoom);
    this.byeZoom = null;
  }

  celebrate(room: string): void {
    const p = this.layout ? focusPoint(this.layout, room) : null;
    if (!p) return;
    for (let i = 0; i < 26; i++)
      this.particles.spawn('puff', p.x + (Math.random() - 0.5) * 80, p.y + 10 + Math.random() * 20);
    for (let i = 0; i < 10; i++)
      this.particles.spawn('coin', p.x + (Math.random() - 0.5) * 60, p.y + Math.random() * 20);
    this.cb.onSound?.('build');
  }

  /** Dónde no llueve (las salas), dónde salpica y qué aleros gotean: cambia con el edificio. */
  private setRain(L: RoomsLayout): void {
    // (En El Roble llueve por dentro hasta que tiene cubierta.)
    const level = L.b.rooms.find((r) => r.type === 'roble')?.level ?? 0;
    const dry = level > 2 ? L.roble : null;
    const { tex, at } = rainMask(L, dry);
    this.rainMask.dispose();
    this.rainMask = tex;
    this.shared.uRainMask.value = tex;
    this.shared.uRainMaskAt.value.copy(at);
    const { segs, eaves } = rainSurfaces(L);
    for (const m of [this.rainFar, this.rainNear]) {
      const u = m.uniforms;
      u.uMask!.value = tex;
      u.uMaskAt!.value.copy(at);
      segs.forEach((v, i) => (u.uSeg!.value as Vector4[])[i]!.copy(v));
      u.uSegN!.value = segs.length;
      eaves.forEach((v, i) => (u.uEave!.value as Vector4[])[i]!.copy(v));
      u.uEaveN!.value = eaves.length;
    }
  }

  /** La lluvia de este fotograma: lo fuerte, el viento y lo que se ve (sin máscara desde fuera). */
  private stepRain(view: View, wx: Weather): boolean {
    const on = wx.rain > 0.01 || wx.snow > 0.01;
    const dl = this.daylight();
    const day = Math.min(1, dl.day + dl.dusk * 0.6);
    for (const m of [this.rainFar, this.rainNear]) {
      const u = m.uniforms;
      u.uView!.value.set(view.px, view.py, view.vw, view.vh);
      u.uTime!.value = performance.now() / 1000;
      u.uRain!.value = wx.rain;
      u.uSnow!.value = wx.snow;
      u.uWind!.value = wx.wind;
      u.uSlant!.value = 0.22 + wx.wind * 0.4;
      u.uCover!.value = this.coverFade > 0.5 ? 1 : 0;
      u.uSplash!.value = this.lite ? 0 : 1;
      // Del color de la luz que hay: gris claro de día, azul apagado de noche.
      const lum = Math.min(1.3, 0.36 + 0.64 * day + this.flashK() * 0.6);
      u.uColor!.value.set(0.72 * lum, 0.77 * lum, (0.86 * lum + 0.06) * (1 - day * 0.06));
      u.uHead!.value.set(0.88 * lum, 0.91 * lum, 0.96 * lum + 0.04);
      u.uFlake!.value.set(0.97 * lum + 0.03, 0.98 * lum + 0.02, lum * 0.96 + 0.06);
      // Los faroles de fuera encendidos (de noche o con niebla), los de la vista.
      const glows = u.uGlow!.value as Vector4[];
      const gc = u.uGlowC!.value as Vector3[];
      let n = 0;
      const k = Math.max(0, Math.min(1, 1 - day * 1.4)) * (this.moodLight ? 1 : 0);
      for (const l of this.lamps) {
        if (n >= MAX_GLOWS || k <= 0.02 || !l.outdoor) continue;
        const x = l.pos.x;
        const y = GROUND - l.pos.y;
        if (x < view.px - 60 || x > view.px + view.vw + 60) continue;
        glows[n]!.set(x, y, 38, k);
        gc[n]!.set(1, 0.78, 0.42);
        n++;
      }
      u.uGlowN!.value = n;
    }
    this.rainFar.visible = on;
    this.shared.uWetCover.value = this.coverFade > 0.5 ? 1 : 0;
    // Los charcos: sin el modo rendimiento. Reflejan el cielo de la hora (gris de día, oscuro de noche).
    this.shared.uPuddle.value = this.lite ? 0 : 1;
    this.shared.uClock.value = performance.now() / 1000;
    this.shared.uSkyRefl.value.set(
      0.12 + (0.5 + 0.12 * dl.dusk) * day,
      0.14 + 0.5 * day,
      0.24 + 0.5 * day,
    );
    const wet = this.moodLight ? this.wetness : 0;
    for (const g of this.glass) {
      g.visible = wet > 0.02;
      if (!g.visible) continue;
      const u = (g.material as ShaderMaterial).uniforms;
      u.uTime!.value = performance.now() / 1000;
      u.uWet!.value = wet;
      u.uRain!.value = wx.rain;
    }
    return on;
  }

  /** El tiempo que se ve ahora (ver `weather.ts`). */
  get weather(): Weather {
    return this.wx;
  }

  /** Acerca el tiempo que se ve al que toca: la semilla, el día y la hora (de noche, la última). */
  private stepWeather(dl: Daylight): Weather {
    const m = this.model;
    const target =
      !this.moodLight || this.weatherMode === 'clear'
        ? CLEAR
        : this.forceWeather
          ? weatherOf(this.forceWeather)
          : m?.seed && m.clock
            ? weatherAt(m.seed, m.clock.day, this.night ? 1 : dl.tod)
            : CLEAR;
    const now = performance.now() / 1000;
    const dt = this.wxAt ? Math.min(0.5, now - this.wxAt) : 1e3;
    this.wxAt = now;
    this.wx = approach(this.wx, target, dt, WEATHER_TAU);
    // La nieve posada: crece mientras nieva (en un minuto y pico, hasta cubrirlo todo) y, al
    // parar, se funde despacio; mientras se funde, lo de fuera queda mojado.
    const step = Math.min(dt, 0.5);
    if (dt > 100) this.snowCover = this.wx.snow > 0.05 ? 1 : 0;
    else if (this.wx.snow > 0.05)
      this.snowCover = Math.min(1, this.snowCover + (step * this.wx.snow) / 70);
    else this.snowCover = Math.max(0, this.snowCover - step / 150);
    const melting = this.wx.snow < 0.05 && this.snowCover > 0.02 ? 0.7 : 0;
    const wetTo = Math.max(Math.min(1, this.wx.rain * 1.6), melting);
    const k = 1 - Math.exp(-step / (wetTo > this.wetness ? 12 : 90));
    this.wetness = dt > 100 ? wetTo : this.wetness + (wetTo - this.wetness) * k;
    this.shared.uWet.value = this.moodLight ? this.wetness : 0;
    this.shared.uSnowCover.value = this.moodLight ? this.snowCover : 0;
    // Al sonido, cuatro veces por segundo: lo que hace y si se mira fuera o dentro.
    if (now - this.wxSaid > 0.25 && this.layout) {
      this.wxSaid = now;
      const L = this.layout;
      const cx = this.camera.px + this.camera.vw / 2;
      const cy = this.camera.py + this.camera.vh / 2;
      const outside = this.coverFade > 0.5 || cx < L.left || cx > L.right || cy > GROUND ? 1 : 0.35;
      this.cb.onWeather?.({
        rain: this.wx.rain,
        wind: this.wx.wind,
        storm: this.wx.storm,
        snow: this.wx.snow,
        fog: this.wx.fog,
        outside: cy > GROUND ? 0.15 : outside,
      });
    }
    return this.wx;
  }

  /** Luz del día (0–1), del atardecer (0–1) y avance del día (0 mañana – 1 noche). */
  daylight(): Daylight {
    const n = this.night;
    if (n) {
      const p = this.nightP();
      if (p < 0.35) return { day: this.dayAtNightfall * (1 - smooth(p / 0.35)), dusk: 0, tod: 1 };
      if (p < 0.9) return { day: 0, dusk: 0, tod: 0 };
      return { day: smooth(Math.min(1, (p - 0.9) / 0.9)) * DAWN_LIGHT, dusk: 0, tod: 0 };
    }
    const tod = lightTod(this.clockTod ?? Math.min(1, (this.t - this.dayStart) / DAY_LENGTH));
    const k = (a: number, b: number) => Math.max(0, Math.min(1, (tod - a) / (b - a)));
    const day =
      tod < 0.12 ? DAWN_LIGHT + (1 - DAWN_LIGHT) * smooth(k(0, 0.12)) : 1 - smooth(k(0.6, 0.95));
    const dusk = smooth(k(0.55, 0.78)) * (1 - smooth(k(0.82, 1)));
    return { day, dusk, tod };
  }

  private nightP(): number {
    const n = this.night!;
    const te = this.t - n.start;
    const a = 0.35 * n.dur;
    const plateau = 0.15 * n.dur + n.hold;
    if (te < a) return te / n.dur;
    if (te < a + plateau) return 0.35 + (0.15 * (te - a)) / plateau;
    return 0.5 + (te - a - plateau) / n.dur;
  }

  /**
   * La noche cerrada del reloj: desde que se acuestan (`WORK_END`) se va cerrando y sigue cerrada
   * hasta que acaba el día (la noche que cuenta el núcleo es la que se ve).
   */
  private clockDark(): number {
    const tod = this.clockTod ?? Math.min(1, (this.t - this.dayStart) / DAY_LENGTH);
    return smooth(Math.max(0, Math.min(1, (tod - WORK_END) / NIGHT_CLOSE)));
  }

  private nightLight(): NightLight {
    if (!this.night) return { dark: this.clockDark(), warm: 0 };
    const p = this.nightP();
    const ramp = (a: number, b: number) => Math.max(0, Math.min(1, (p - a) / (b - a)));
    // Con asalto, algo menos oscuro: que se vea la pelea.
    const full = this.raid ? 0.45 : 1;
    // Al pasar al día siguiente se sigue desde lo oscura que ya estaba (de noche, sin bajón).
    const from = this.darkAtNightfall;
    return {
      dark: p < 0.35 ? from + (full - from) * ramp(0, 0.35) : full * (1 - ramp(0.5, 0.9)),
      warm: ramp(0.45, 0.9) * (1 - ramp(1.05, 1.8)),
    };
  }

  // ---------- Montaje del edificio ----------

  /**
   * Monta el edificio, a trozos: cada `yield` es un sitio donde se puede dejar para luego. Solo toca
   * lo de `MONTADO`; lo que es de la escena entera va en `estrena`.
   */
  private *rebuild(L: RoomsLayout, model: SceneModel): Generator<void, void> {
    this.world = new Group();
    // La de antes se suelta tras el primer dibujo con la nueva (`lookFresh`): así three.js no
    // tiene que compilar otra vez los mismos sombreadores (se van con el último material que los
    // usa) y las texturas de los dibujos que se repiten pasan tal cual, sin volver a subirlas.
    this.look.dropPrev();
    this.look = new Look(this.shared, this.look);
    this.lamps = [];
    this.haloSprites = new Map();
    this.flames = [];
    this.sunbeams = [];
    this.glass = [];
    this.swayers = [];
    this.grass = [];
    this.styled = [];
    this.emitters = [];
    this.forgeLamps = [];
    this.walls = new Map();
    this.pins = [];
    this.perch = null;
    this.signs = [];
    this.swings = [];
    this.touches = [];
    this.shafts = [];
    this.pinnedAt = '';
    this.towerRect = null;
    this.props = [];
    this.doors = [];
    this.hoverProp = null;
    this.boxes = new Map();
    this.awayAt = '';
    this.awayGroup = null;
    this.awayLook = null;
    this.awayPins = [];
    const b = L.b;
    const g = this.world;

    // El plano de corte, en dos: lo de encima del suelo, a la luz del día, y la tierra.
    const look = model.look ?? {};
    const F = yield* facadeSteps(L, look, conRango(model));
    yield;
    // De noche (luz con ambiente), el óculo de cada hastial encendido (el desván tiene luz): un
    // brillo cálido con su halo, delante de la fachada. Como en `gable` (textures.ts): en los
    // hastiales de más de 24 de alto, salvo el del escudo pintado.
    const painted =
      look.sign === 'pintado' && model.crest
        ? F.runs.reduce((a, r) => (r.x1 - r.x0 > a.x1 - a.x0 ? r : a))
        : null;
    for (const run of F.runs) {
      if (run.h <= 24 || run === painted) continue;
      const ox = (run.x0 + run.x1) / 2;
      const oy = run.base - Math.round(run.h * 0.38);
      this.lamps.push({
        pos: at(ox, oy, -10),
        glow: at(ox, oy, 0),
        r: 26,
        color: [255, 196, 120],
        power: 1.1,
        flicker: 0.08,
        zone: [ox - 34, GROUND - (oy + 34), ox + 34, GROUND - (oy - 34)],
        seed: Math.round(ox),
        fire: false,
        halo: 9,
        night: true,
      });
    }
    const fx1 = F.x + F.buf.w;
    const fy1 = F.y + F.buf.h;
    const cut = GROUND - F.y;
    // La tapa de la vista desde fuera (luz con ambiente, al alejar del todo): delante del corte,
    // sin la luz ni el halo de las salas en su cara de fuera (`wrap` 0, `halo` 0). Aparece con
    // un fundido por tramas (`uFade`, ver `outside`). Se hace la primera vez que se pide (es
    // cara y, sin la luz con ambiente o sin alejar del todo, no se ve nunca).
    this.cover = null;
    this.coverGlass = null;
    this.coverArt = memoOf(
      F,
      `fuera:${model.seed}`,
      () => new Paced(outsideSteps(L, look, F, model.seed)),
    );
    this.coverMake = () => {
      const { buf: img, glass } = this.coverArt!.get();
      const corners: Corners = [
        at(F.x, fy1, -0.6),
        at(fx1, fy1, -0.6),
        at(fx1, F.y, -0.6),
        at(F.x, F.y, -0.6),
      ];
      const mat = this.look.surface(img, corners, {
        ambient: OUTDOOR,
        sun: 1,
        wrap: 0,
        halo: 0,
        outdoor: true,
      });
      mat.uniforms.uFade!.value = this.coverFade;
      this.cover = mesh(quad(corners, this.look), mat);
      this.cover.visible = this.coverFade > 0.01;
      g.add(this.cover);
      // De noche, el cristal encendido, justo detrás de la tapa (brilla por sí solo).
      const gc: Corners = [
        at(F.x, fy1, -0.3),
        at(fx1, fy1, -0.3),
        at(fx1, F.y, -0.3),
        at(F.x, F.y, -0.3),
      ];
      this.coverGlass = mesh(quad(gc, this.look), this.look.glow(glass, 1));
      this.coverGlass.visible = false;
      g.add(this.coverGlass);
    };
    // Los trozos del corte, como el corte: los mismos mientras no cambie (y su textura también).
    this.plane(
      g,
      cutOf(F, cut).top,
      [at(F.x, GROUND, 0), at(fx1, GROUND, 0), at(fx1, F.y, 0), at(F.x, F.y, 0)],
      { ambient: OUTDOOR, sun: 1 },
    );
    yield;
    this.plane(
      g,
      cutOf(F, cut).bottom,
      [at(F.x, fy1, 0), at(fx1, fy1, 0), at(fx1, GROUND, 0), at(F.x, GROUND, 0)],
      { ambient: EARTH, sun: 0 },
    );
    yield;
    // Más tierra a los lados y negro debajo: al alejar la cámara o centrar una sala de una
    // esquina, la vista se sale del mundo. Un trozo de tierra que se repite (`TILE`).
    const n = Math.ceil(TERRAIN_PAD / TILE);
    const tx0 = F.x - n * TILE;
    const tx1 = fx1 + n * TILE;
    const dark = { ambient: EARTH, sun: 0, repeat: n };
    this.plane(
      g,
      memo(`tierra:${TILE}:${fy1 - GROUND}:1`, () => earthBuf(TILE, fy1 - GROUND, true)),
      [at(tx0, fy1, 0), at(F.x, fy1, 0), at(F.x, GROUND, 0), at(tx0, GROUND, 0)],
      dark,
    );
    this.plane(
      g,
      memo(`tierra:${TILE}:${fy1 - GROUND}:0`, () => earthBuf(TILE, fy1 - GROUND, false)),
      [at(fx1, fy1, 0), at(tx1, fy1, 0), at(tx1, GROUND, 0), at(fx1, GROUND, 0)],
      dark,
    );
    const black = new PixelBuffer(1, 1);
    black.set(0, 0, P.black);
    this.plane(
      g,
      black,
      [
        at(tx0, fy1 + TERRAIN_PAD, 0),
        at(tx1, fy1 + TERRAIN_PAD, 0),
        at(tx1, fy1, 0),
        at(tx0, fy1, 0),
      ],
      { ambient: EARTH, sun: 0 },
    );

    // Salas, escaleras y huecos excavados.
    for (const { room, rect } of L.rooms) {
      if (room.type !== 'torre') this.roomBox(room, rect, b);
      yield;
    }
    for (const s of stairCells(L)) {
      yield;
      const left = b.rooms.some((r) => this.covers(r, s.s - 1, s.floor))
        ? 'sala'
        : s.floor < 0
          ? 'tierra'
          : 'aire';
      const right = b.rooms.some((r) => this.covers(r, s.s, s.floor))
        ? 'sala'
        : s.floor < 0
          ? 'tierra'
          : 'aire';
      this.box(
        s.rect,
        themeOf(s.floor),
        STAIRS,
        s.floor >= 0 ? 0.35 : 0,
        `escalera${s.s}${s.floor}`,
        {
          back: stairBack(
            themeOf(s.floor),
            interior(s.rect).w,
            s.rect.h,
            s.floor,
            s.steps,
            s.flight,
          ),
          sides: { left: [left], right: [right] },
          floor: s.floor,
          // En el rellano de la planta baja de una escalera al borde, la puerta al jardín.
          garden: {
            left: s.floor === 0 && s.steps && inPaso(b, s.s - 1),
            right: s.floor === 0 && s.steps && inPaso(b, s.s),
          },
        },
      );
      const inner = interior(s.rect);
      const sun = s.floor >= 0 ? 0.35 : 0;
      // El tramo que sube desde aquí, a su profundidad (la gente lo pisa justo delante).
      if (s.flight)
        this.figure(
          g,
          flightArt(s.floor),
          inner.x + inner.w / 2,
          floorY(s.floor),
          FLIGHT_Z,
          STAIRS,
          sun,
        );
      // La luz del aplique del rellano (pintado en `stairBack`, a 22 del fondo desde arriba).
      if (s.steps) {
        const bh = Math.round(s.rect.h * BACK);
        const bx = goesRight(s.floor) ? 4 : Math.round(inner.w * BACK) - 5;
        this.addLight(
          { dy: 0, r: 46, color: CANDLE, power: 0.45, flicker: 0.12 },
          inner.x + bx / BACK,
          GROUND - floorY(s.floor) + (bh - 22) / BACK,
          DEPTH - 6,
          this.zoneOf(s.rect),
          sun < 0.2,
        );
      }
    }
    for (const c of caveCells(L)) {
      yield;
      const r = interior(c.rect);
      this.box(c.rect, 'cueva', CAVE, 0, `cueva${c.col}${c.floor}`, {
        back: caveBack(r.w, r.h, `cueva${c.col}${c.floor}`),
        sides: { left: ['tierra'], right: ['tierra'] },
        floor: c.floor,
      });
    }

    // Tejados: las dos vertientes, por detrás de su hastial.
    for (const run of F.runs) {
      yield;
      const mid = (run.x0 + run.x1) / 2;
      const eave = run.base + 2;
      const ridge = run.base - run.h;
      const len = Math.round(Math.hypot((run.x1 - run.x0) / 2, run.h));
      const d = DEPTH + 6;
      const opts = { ambient: OUTDOOR, sun: 1, dither: 0 };
      this.plane(
        g,
        tiles(len, `tejado${run.x0}`, look.roof),
        [at(run.x0, eave, d), at(run.x0, eave, 0), at(mid, ridge, 0), at(mid, ridge, d)],
        opts,
      );
      this.plane(
        g,
        tiles(len, `tejado${run.x1}`, look.roof),
        [at(run.x1, eave, 0), at(run.x1, eave, d), at(mid, ridge, d), at(mid, ridge, 0)],
        opts,
      );
    }

    // El terreno de arriba: patio, hierba y lo de detrás del edificio. Va mucho más allá de lo
    // que deja ver la cámara: al fondo la perspectiva lo estrecha y si no se le vería el final.
    const yard = { ambient: OUTDOOR, sun: 1, dither: 0 };
    // Cada trozo de suelo, en los dos estilos: el de siempre y el de «luz con ambiente».
    const groundC = new Group();
    const groundM = new Group();
    g.add(groundC, groundM);
    this.styled.push({ classic: groundC, mood: groundM });
    let gi = 0;
    // `wide`: con luz con ambiente, el suelo que se repite se pinta entero a lo ancho, cada
    // trozo con su ruido (si no, se ve la repetición).
    const ground = (
      tex: PixelBuffer,
      corners: Corners,
      o: typeof yard & { repeat?: number },
      wide?: () => PixelBuffer,
    ) => {
      this.plane(groundC, tex, corners, o);
      const src = wide ? wide() : tex;
      const seed = gi++;
      this.plane(
        groundM,
        memoOf(src, `suelo${seed}`, () => moodGround(src, seed)),
        corners,
        {
          ...o,
          repeat: wide ? undefined : o.repeat,
        },
      );
    };
    const back = DEPTH + 2;
    // A los lados, un trozo de patio y otro de hierba que se repiten (`TILE`) hasta muy lejos.
    const reps = (from: number) => Math.ceil((from + TERRAIN_PAD) / TILE);
    const nl = reps(L.left - L.x0);
    const nr = reps(L.x1 - L.right);
    const x0 = L.left - nl * TILE;
    const x1 = L.right + nr * TILE;
    ground(
      soil(TILE, YARD_D / 2, true, 'patio', false),
      [
        at(x0, GROUND, 0),
        at(L.left, GROUND, 0),
        at(L.left, GROUND, YARD_D),
        at(x0, GROUND, YARD_D),
      ],
      { ...yard, repeat: nl },
      () => soil(TILE * nl, YARD_D / 2, true, 'patio-ancho', false),
    );
    yield;
    ground(
      soil(TILE, YARD_D / 2, false, 'solares'),
      [
        at(L.right, GROUND, 0),
        at(x1, GROUND, 0),
        at(x1, GROUND, YARD_D),
        at(L.right, GROUND, YARD_D),
      ],
      { ...yard, repeat: nr },
      () => soil(TILE * nr, YARD_D / 2, false, 'solares-ancho'),
    );
    yield;
    // Detrás del edificio, la hierba del terreno; en el jardín, su césped (más abajo) hasta
    // `LAWN_D`, y de ahí a los árboles, el terreno otra vez.
    const garden = L.garden;
    const behind: [number, number, number][] = garden
      ? [
          [L.left, garden.x, back],
          [garden.x, garden.x + garden.w, LAWN_D],
          [garden.x + garden.w, L.right, back],
        ]
      : [[L.left, L.right, back]];
    for (const [a, c, z] of behind)
      ground(
        soil(Math.round(c - a), (YARD_D - z) / 2, false, a === L.left ? 'huerto' : `huerto${a}`),
        [at(a, GROUND, z), at(c, GROUND, z), at(c, GROUND, YARD_D), at(a, GROUND, YARD_D)],
        yard,
      );
    yield;
    // Dentro del ancho del edificio, donde la planta baja está vacía (un solar sin construir,
    // a menudo encima de un hueco excavado), también hay terreno: si no, se vería el hueco.
    const used: [number, number][] = [];
    for (const { room, rect } of L.rooms)
      if (room.type !== 'torre' && room.floor <= 0 && room.floor + room.h > 0)
        used.push([rect.x, rect.x + rect.w]);
    for (const s of stairCells(L)) if (s.floor === 0) used.push([s.rect.x, s.rect.x + s.rect.w]);
    // El jardín, aparte: césped cuidado con el camino pisado de una puerta a la otra (las
    // puertas están hacia `WALK_Z`, por donde cruza la gente), que acaba en un borde sin segar.
    if (garden) {
      const gx0 = garden.x;
      const gx1 = garden.x + garden.w;
      // El suelo elegido y el lecho de cada pieza (ver `jardin.ts`).
      const lawn = lawnTex(Math.round(gx1 - gx0), LAWN_D / 2, 'jardin', 8, 36, back);
      const gl = model.garden ?? {};
      const parts = cloisterParts(gl.cloister);
      paintGround(
        lawn,
        gl.ground ?? 'hierba',
        gl.slots ?? [],
        gardenSlots(b).map((r) => r.x + r.w / 2 - gx0),
        back,
        LAWN_D,
        parts.edificio || parts.anexo ? DEPTH : 0,
        parts,
      );
      ground(
        lawn,
        [at(gx0, GROUND, 0), at(gx1, GROUND, 0), at(gx1, GROUND, LAWN_D), at(gx0, GROUND, LAWN_D)],
        yard,
      );
      used.push([gx0, gx1]);
      yield;
    }
    used.sort((a, c) => a[0] - c[0]);
    let gx = L.left;
    for (const [a, c] of [...used, [L.right, L.right] as [number, number]]) {
      if (a > gx + 1)
        ground(
          soil(Math.round(a - gx), back / 2, false, `solar${Math.round(gx)}`),
          [at(gx, GROUND, 0), at(a, GROUND, 0), at(a, GROUND, back), at(gx, GROUND, back)],
          yard,
        );
      gx = Math.max(gx, c);
    }
    yield;
    yield* this.yard(L, model);
    yield;

    // La torre del vigía, sobre el caballete del tejado que tenga debajo.
    const tower = L.rooms.find((x) => x.room.type === 'torre');
    if (tower) {
      const cx = tower.rect.x + tower.rect.w / 2;
      const base = floorY(tower.room.floor);
      const lift = roofLift(F.runs, cx, base) - 2;
      const img = watchtower(tower.room.level, model.crest);
      this.figure(g, img, cx, base - lift, DEPTH / 2, OUTDOOR, 1);
      const k = scaleAt(DEPTH / 2);
      const top = Math.min(tower.rect.y, base - lift - img.h / k);
      this.towerRect = { x: cx - img.w / 2, y: top, w: img.w, h: base - top };
      if (tower.room.level > 0) {
        this.lamps.push({
          pos: at(cx, base - lift - (img.h - towerLampY(tower.room.level)) / k, DEPTH / 2 - 8),
          glow: at(cx, base - lift - (img.h - towerLampY(tower.room.level)) / k, DEPTH / 2),
          r: 60,
          color: [255, 168, 92],
          power: 0.9,
          flicker: 0.2,
          zone: [cx - 60, GROUND - base + lift, cx + 60, GROUND - base + lift + 140],
          seed: 7,
          fire: true,
          halo: haloOf(60, 0.9, false),
          outdoor: true,
        });
      }
    }
  }

  private covers(r: Room, c: number, f: number): boolean {
    return r.type !== 'torre' && c >= r.col && c < r.col + r.w && f >= r.floor && f < r.floor + r.h;
  }

  /** Caja de una sala con sus muebles, sus faroles y, si está en obras, el andamio delante. */
  private roomBox(plain: Room, rect: Rect, b: Building): void {
    // Vestida con su tema de color: el arte de las telas lo lee de ella.
    const room = dress(plain, this.model ? this.tintsNow(this.model) : undefined);
    const r = interior(rect);
    const ruin = ruined(room) && room.type !== 'torre';
    const dim = ruined(room) || bare(room);
    const ambient = ruin ? ROOM_RUIN : dim ? ROOM_DIM : room.floor < 0 ? ROOM_DEEP : ROOM_LIT;
    const sun =
      room.floor < 0
        ? 0
        : ruin
          ? 0.25
          : room.type === 'tesoro' || room.type === 'despensa'
            ? 0.15
            : 0.55;
    const theme = themeOf(room.floor);
    const seed = `${room.id}${room.type}`;
    const sides = sidesOf(b, room);
    // Sin nada debajo de su primer o último hueco, la pared de fuera baja hasta debajo del forjado.
    const free = (c: number) =>
      room.floor > 0 && !b.rooms.some((o) => this.covers(o, c, room.floor - 1));
    // Si se está pintando, la pared del color nuevo (antes que la de ahora: las dos dejan
    // ventanas y cosas tocables, y valen las de la de ahora).
    const job = this.model?.paints?.find((p) => p.room === room.id);
    const fresh = job
      ? backWall(dress(plain, job.tint ? { [plain.id]: job.tint } : {}), r.w, r.h, this.salonLook())
      : null;
    if (fresh) {
      takeWindows();
      takeWallCloths();
    }
    // La galería del salón de dos alturas: su sombra en la pared y en el suelo de debajo.
    const gal = galleryOf(room, r.w);
    // La pared del fondo, con sus ventanas y lo tocable que pinta: igual mientras la sala sea
    // igual (al abrir obras casi todas lo son). La que se está pintando, nueva: el pintado
    // escribe en su textura.
    const wall = () => {
      const buf = backWall(room, r.w, r.h, this.salonLook());
      if (gal) shadeWall(buf, gal, r.h);
      return { buf, panes: takeWindows(), acts: takeWallActs(), cloths: takeWallCloths() };
    };
    const made = job
      ? wall()
      : memo(`pared:${JSON.stringify(room)}:${r.w}:${r.h}:${this.lookKey(room)}`, wall);
    const back = made.buf;
    takeWallActs();
    for (const a of made.acts) markWall(a);
    this.boxes.set(room.id, { r, back, ambient, sun, room });
    // La luz que entra por cada ventana: un foco del color del día un poco por delante de la
    // pared, a la altura del alféizar (solo se enciende con luz con ambiente y de día).
    const panes = made.panes;
    if (room.floor >= 0)
      for (const p of panes) {
        const at = new Vector3(
          r.x + p.x * (r.w / back.w),
          GROUND - (r.y + p.y * (r.h / back.h)) + 2,
          -(DEPTH - 16),
        );
        this.lamps.push({
          pos: at,
          glow: at.clone(),
          r: 95,
          color: [255, 226, 180],
          power: 1.3,
          flicker: 0,
          zone: this.zoneOf(rect),
          seed: 0,
          fire: false,
          halo: 0,
          sun: true,
        });
        // El rayo en el aire: de la ventana al suelo de la sala.
        const sx = r.w / back.w;
        const sy = r.h / back.h;
        const mat = this.look.shaft();
        const u = mat.uniforms;
        // Sale de lo alto de la ventana: el ancho y la x dependen de la inclinación del sol, se
        // ponen en cada fotograma (ver `sunbeams`).
        u.uTop!.value.set(r.x + (p.x - p.w / 2) * sx, GROUND - (r.y + p.top * sy), -(DEPTH - 1));
        u.uW!.value = p.w * sx;
        // No llega al suelo: se apaga antes (dos tercios del alto que queda).
        u.uDrop!.value = (r.h - p.top * sy) * 0.66;
        u.uWin!.value.set(p.w * sx, (p.y - p.top) * sy);
        // Casi pegado a la pared del fondo: si avanza mucho hacia la cámara, la perspectiva lo
        // tuerce y lo despega de la ventana cuanto más lejos del centro de la pantalla.
        u.uIn!.value = 4;
        const beam = new Mesh(this.unitPlane, mat);
        beam.userData.win = {
          x0: r.x + (p.x - p.w / 2) * sx,
          w: p.w * sx,
          h: (p.y - p.top) * sy,
        };
        beam.frustumCulled = false;
        beam.visible = false;
        this.world.add(beam);
        this.sunbeams.push(beam);
        // Las gotas en el cristal (con lluvia): una lámina pegada a la ventana, por dentro.
        const gw = p.w * sx;
        const gh = (p.y - p.top) * sy;
        const gm = this.look.own(glassMaterial(gw, gh, this.glass.length * 7.3 + r.x * 0.1));
        const glass = new Mesh(this.unitPlane, gm);
        glass.scale.set(gw, gh, 1);
        glass.position.set(
          r.x + (p.x - p.w / 2) * sx + gw / 2,
          GROUND - (r.y + p.top * sy) - gh / 2,
          -(DEPTH - 0.5),
        );
        glass.visible = false;
        this.world.add(glass);
        this.glass.push(glass);
      }
    // Puerta al jardín en la planta baja, si no hay en medio una escalera sin rellano (que tapa
    // el paso; con rellano, la puerta va en ella). Como `opens` en `cutOff` (`core/rooms.ts`).
    const gate = (c: number, x: number) => room.floor === 0 && inPaso(b, c) && !isShaft(b, x);
    // Lo tocable que se ha pintado en la pared (en sus píxeles), pasado al mundo.
    const live = room.level > 0 && !(room.works && room.works.kind !== 'extend');
    const tx = r.w / back.w;
    const ty = r.h / back.h;
    if (live)
      for (const a of takeWallActs())
        this.props.push({
          act: a.act,
          room: room.id,
          x0: r.x + a.x * tx,
          y0: r.y + a.y * ty,
          x1: r.x + (a.x + a.w) * tx,
          y1: r.y + (a.y + a.h) * ty,
          z: DEPTH,
        });
    // El suelo, como la pared: el mismo mientras la sala sea igual.
    const ground = memo(`suelo-sala:${JSON.stringify(room)}:${theme}:${r.w}`, () => {
      const f = floorTex(room, theme, r.w, seed);
      if (gal) shadeFloor(f, gal);
      return f;
    });
    this.box(rect, theme, ambient, sun, seed, {
      back,
      floorTex: ground,
      sides,
      floor: room.floor,
      door: room.type === 'recibidor' ? room.level : undefined,
      garden: {
        left: gate(room.col - 1, room.col),
        right: gate(room.col + room.w, room.col + room.w),
      },
      hang: { left: free(room.col), right: free(room.col + room.w - 1) },
      room,
      fresh: job ? dress(plain, job.tint ? { [plain.id]: job.tint } : {}) : undefined,
    });
    if (fresh && job) {
      const mood = softened(moodGround(fresh), false);
      this.walls.set(room.id, {
        maps: this.backMats.map(({ mat, mood: m }) => {
          const b = m ? mood : fresh;
          return {
            tex: mat.uniforms.map!.value as DataTexture,
            fresh: new Uint8Array(b.data.buffer, b.data.byteOffset, b.data.byteLength),
          };
        }),
        w: back.w,
        h: back.h,
        x0: r.x,
        x1: r.x + r.w,
        y0: r.y,
        y1: r.y + r.h,
        at: '',
        started: false,
        sides: this.sideMaps,
      });
    }
    // En voladizo (sin nada debajo), la cara de abajo del suelo, que se ve desde el patio.
    if (room.floor > 0) {
      const under = { ambient: OUTDOOR, sun: 0.6, dither: 0 };
      const y = r.y + r.h + SLAB;
      const last = room.col + room.w - 1;
      for (let c = room.col; c <= last; c++) {
        if (b.rooms.some((o) => this.covers(o, c, room.floor - 1))) continue;
        // Hasta la cara de fuera del muro donde da al aire; si no, hasta media pared.
        const x0 = c === room.col && sides.left[0] === 'aire' ? rect.x - WALL : colX(b, c);
        const x1 =
          c === last && sides.right[0] === 'aire' ? rect.x + rect.w + WALL : colX(b, c) + CELL_W;
        this.plane(
          this.world,
          ceilingTex('madera', Math.round(x1 - x0), `${seed}bajo${c}`),
          [at(x0, y, DEPTH), at(x1, y, DEPTH), at(x1, y, 0), at(x0, y, 0)],
          under,
        );
      }
    }
    const zone = this.zoneOf(rect);
    const floor3 = GROUND - (r.y + r.h);
    const ceil3 = GROUND - r.y;
    // Los muebles, como la pared: los mismos mientras la sala sea igual (se leen, no se pintan).
    const things = memo(`muebles:${JSON.stringify(room)}:${r.w}:${this.lookKey(room)}`, () =>
      furnish(room, r.w, this.salonLook())
        // (Las de la capilla no se apagan: son por los caídos.)
        .map((x) => (room.type === 'capilla' ? x : snuffable(x))),
    );
    // Los tapices y pendones, pegados a la pared: al tocarlos vienen hacia delante y rebotan.
    for (const c of made.cloths) {
      const x = r.x + (c.x + c.img.w / 2) * (r.w / back.w);
      const base = r.y + (c.y + c.img.h) * (r.h / back.h);
      const z = DEPTH - 1;
      if (c.board) {
        if (live) this.dartboard(c, r, back, ambient, sun);
        continue;
      }
      const draw = () =>
        this.figure(this.world, c.img, x, base, z, ambient, sun, { wall: { r, back } });
      if (live) this.swinging({ kind: 'tela', deep: 'pared' }, c.img, x, base, z, draw);
      else draw();
    }
    const groups = new Map<string, SceneSwing>();
    for (const th of things) {
      const k = scaleAt(th.z);
      const h = th.img.h / k;
      const x = r.x + th.x;
      const bottom = th.hang ? ceil3 - h - th.y : floor3 + th.y;
      const lit = th.dim
        ? ([ambient[0] * th.dim, ambient[1] * th.dim, ambient[2] * th.dim] as const)
        : ambient;
      const draw = (img = th.img) =>
        this.figure(this.world, img, x, GROUND - bottom, th.z, lit, th.dim ? sun * th.dim : sun, {
          wall: { r, back },
          box: th.box || !!th.thick,
          thick: th.thick,
          round: th.round,
          mound: th.mound,
          mat: th.mat,
        });
      let swing: SceneSwing | undefined;
      if (th.swing && live) {
        const g = th.swing.group;
        swing = this.swinging(
          th.swing,
          th.img,
          x,
          GROUND - bottom,
          th.z,
          draw,
          g ? groups.get(g) : undefined,
        );
        if (g) groups.set(g, swing);
      } else if (!live || !th.frames) draw();
      let touch: SceneTouch | undefined;
      if (th.touch && live) {
        const [x0, y0, x1, y1] = th.touch.at;
        // Sus dibujos, todos en el mismo sitio: solo se ve uno.
        const faces = th.frames
          ? [th.img, ...th.frames].map((img, i) => {
              const n = this.world.children.length;
              draw(img);
              const objs = this.world.children.slice(n);
              for (const o of objs) o.visible = i === 0;
              return objs;
            })
          : undefined;
        touch = {
          faces,
          img: th.touch.react === 'barril' ? th.img : undefined,
          face: 0,
          turn: 0,
          spin: 0,
          react: th.touch.react,
          rect: {
            x: x + (x0 - th.img.w / 2) / k,
            y: GROUND - bottom - h + y0 / k,
            w: (x1 - x0) / k,
            h: (y1 - y0) / k,
          },
          z: th.z,
          outdoor: false,
        };
        this.touches.push(touch);
      }
      // Lo que suelta (destellos, vapor, burbujas): su zona, ya en el mundo.
      if (live)
        for (const e of th.emit ?? []) {
          const left = x - th.img.w / k / 2;
          const top = GROUND - bottom - h;
          this.emitters.push({
            kind: e.kind,
            rate: e.rate,
            x0: left + e.at[0] / k,
            y0: top + e.at[1] / k,
            x1: left + e.at[2] / k,
            y1: top + e.at[3] / k,
            z: th.z,
          });
          // Lo que borbotea o echa vapor, más al tocarlo (el fuego de debajo, antes).
          if (touch || (e.kind !== 'bubble' && e.kind !== 'steam')) continue;
          touch = {
            react: e.kind === 'bubble' ? 'hierve' : 'vapor',
            rect: { x: left, y: top, w: th.img.w / k, h },
            z: th.z + 0.1,
            outdoor: false,
            face: 0,
            turn: 0,
            spin: 0,
            img: th.img,
            emit: this.emitters.at(-1)!,
          };
          this.touches.push(touch);
        }
      if ((th.act || th.poi) && live)
        this.props.push({
          act: th.act,
          poi: th.poi,
          room: room.id,
          x0: x - th.img.w / k / 2,
          y0: GROUND - bottom - h,
          x1: x + th.img.w / k / 2,
          y1: GROUND - bottom,
          z: th.z,
        });
      if (th.light) {
        this.addLight(th.light, x, bottom, th.z, zone, sun < 0.2 || !!th.light.steady);
        swing?.lamps.push(this.lamps.at(-1)!);
        if (touch?.react === 'vela') touch.lamp = this.lamps.at(-1)!;
        // Los fuegos (no las velas) sueltan chispas al tocarlos.
        const flames = th.light.flames?.filter((f) => f.size >= 0.5) ?? [];
        if (live && flames.length) {
          const half = (FLAME_W / 2 + 2) / k;
          const xs = flames.map((f) => x + f.dx / k);
          const y1 =
            GROUND - bottom - (Math.min(...flames.map((f) => f.dy)) + th.light.dy - 10) / k;
          const tall = (Math.max(...flames.map((f) => f.size)) * FLAME_H + 4) / k;
          const x0 = Math.min(...xs) - half;
          this.touches.push({
            react: 'fuego',
            rect: { x: x0, y: y1 - tall, w: Math.max(...xs) + half - x0, h: tall },
            z: th.z,
            outdoor: false,
            face: 0,
            turn: 0,
            spin: 0,
            lamp: this.lamps.at(-1)!,
          });
        }
        // El fuego de los talleres: más vivo con trabajo, bajo sin él (ver `workshop`).
        if (WORK_FIRE[room.type] !== undefined && th.light.flicker >= WORK_FIRE[room.type]!)
          this.forgeLamps.push({ room: room.id, lamp: this.lamps.at(-1)!, base: th.light.power });
      }
      // El rayo de luz de una sala rota: ahí flota el polvo (ver `puffs`).
      if (th.light?.steady)
        this.shafts.push({ x, y0: GROUND - bottom - h, y1: GROUND - bottom, z: th.z });
    }
    if (gal) this.gallery(gal, r, ambient, sun);
    if (hasWalk(room)) this.walkway(r, ambient, sun);
    if (ruin) {
      // El plano en tiza de lo que tendrá al repararla, en la pared del fondo.
      const plan = chalkPlan(
        furnish({ ...room, level: 1 }, r.w, this.salonLook()),
        r.w,
        r.h,
        DEPTH - 1,
      );
      this.figure(this.world, plan, r.x + r.w / 2, r.y + r.h, DEPTH - 1, ambient, sun);
    }
    if (room.works) {
      const k = scaleAt(3);
      const img = scaffold(r.w * k, r.h * k);
      this.figure(this.world, img, r.x + r.w / 2, r.y + r.h, 3, ROOM_DIM, sun);
    }
  }

  /**
   * Quien está fuera se nota (`fuera.ts`): su cama, hecha y vacía, en su dormitorio (una de las
   * que no usa nadie de casa: `Crowd.awayBeds`) y la nota del tablón del salón. Las dos se leen
   * al pasar por encima o al tocarlas. Se rehace solo si cambia quién falta, qué cama le espera o
   * dónde está el tablón.
   */
  private showAway(): void {
    const list = this.model?.away ?? [];
    const beds = this.crowd.awayBeds(list);
    const board = this.props.find((p) => p.act === 'tablon');
    const key = JSON.stringify([
      list.map((a) => [a.id, a.name, a.why, a.group, a.task, a.days, cloakOf(a)]),
      [...beds].map(([id, b]) => [id, b.roomId, b.x, b.top]),
      board ? [board.room, board.x0, board.y0] : null,
    ]);
    if (key === this.awayAt) return;
    this.awayAt = key;
    if (this.awayGroup) this.world.remove(this.awayGroup);
    this.awayLook?.dispose();
    const old = new Set(this.awayPins);
    this.pins = this.pins.filter((p) => !old.has(p));
    this.awayPins = [];
    this.props = this.props.filter((p) => p.act !== 'fuera');
    this.hoverProp = null;
    this.pinnedAt = '';
    this.awayGroup = null;
    this.awayLook = null;
    if (!list.length) return;
    const g = new Group();
    this.world.add(g);
    const look = new Look(this.shared);
    this.awayGroup = g;
    this.awayLook = look;
    const put = (img: PixelBuffer, x: number, base: number, z: number, box: RoomBox) => {
      const n = this.pins.length;
      this.figure(g, img, x, base, z, box.ambient, box.sun, { wall: box, look });
      this.awayPins.push(...this.pins.slice(n));
      // Delante de lo que está a su misma profundidad (la litera, el tablón).
      const m = (g.children.at(-1) as Mesh).material as ShaderMaterial;
      m.polygonOffset = true;
      m.polygonOffsetFactor = -1;
      m.polygonOffsetUnits = -4;
    };
    for (const a of list) {
      const bed = beds.get(a.id);
      const box = bed && this.boxes.get(bed.roomId);
      if (!bed || !box || bed.kind !== 'litera') continue;
      const tall = bed.tall ?? 40;
      const cloak = cloakOf(a);
      const base = box.r.y + box.r.h;
      put(
        madeBed(tall, bed.top, quiltRamp(box.room), cloak.field, cloak.dark),
        bed.x,
        base,
        bed.z,
        box,
      );
      // Se toca el piso de la cama (no la litera entera).
      const k = scaleAt(bed.z);
      const row = base - (40 - bed.top) / k;
      this.props.push({
        act: 'fuera',
        label: bedNote(a),
        room: bed.roomId,
        x0: bed.x - 10 / k,
        y0: row - 4 / k,
        x1: bed.x + 10 / k,
        y1: row + 7 / k,
        z: bed.z,
      });
    }
    const box = board && this.boxes.get(board.room);
    if (!board || !box) return;
    const img = awayPaper(awayGroups(list));
    const x0 = board.x0 + (NOTE_AT.x * box.r.w) / box.back.w;
    const y0 = board.y0 + (NOTE_AT.y * box.r.h) / box.back.h;
    const z = DEPTH - 1;
    const k = scaleAt(z);
    put(img, x0 + img.w / k / 2, y0 + img.h / k, z, box);
    this.props.push({
      act: 'fuera',
      label: awayNote(list),
      room: board.room,
      x0,
      y0,
      x1: x0 + img.w / k,
      y1: y0 + img.h / k,
      z,
    });
  }

  /** Lo que el salón enseña de la partida: decoración, escudo y trofeos. */
  private salonLook(): SalonLook {
    const m = this.model;
    if (!m) return NO_LOOK;
    return {
      decor: m.decor,
      crest: m.crest,
      trophies: m.trophies,
      gear: m.gear,
      gearRoom: m.building ? gearRoom(m.building) : null,
      vault: vaultStep(m.vault) / 8,
      mats: matsStep(m.mats),
    };
  }

  /**
   * Lo del aspecto que cambia el dibujo de una sala (para las claves de la caché): el oro de la
   * cámara solo al tesoro, las materias solo al almacén y el equipo suelto solo a la sala donde
   * se guarda. Con todo, al pagar unas obras (baja el oro) se repintaban y subían todas las salas.
   */
  private lookKey(room: Room): string {
    const { vault, mats, gear, gearRoom, ...rest } = this.salonLook();
    const mine = gearRoom === room.id;
    return JSON.stringify({
      ...rest,
      vault: room.type === 'tesoro' ? vault : 0,
      mats: room.type === 'almacen' ? mats : 0,
      gear: mine ? gear : 0,
      mine,
    });
  }

  /** Zona que alumbran los focos de un hueco: su interior y media pared de cada lado. */
  private zoneOf(rect: Rect): [number, number, number, number] {
    return [
      rect.x + 1,
      GROUND - (rect.y + rect.h + SLAB),
      rect.x + rect.w - 1,
      GROUND - (rect.y - SLAB),
    ];
  }

  private addLight(
    l: Glow,
    x: number,
    bottom: number,
    z: number,
    zone: Lamp['zone'],
    deep = false,
  ): void {
    const k = scaleAt(z);
    const y = bottom + l.dy / k;
    this.lamps.push({
      pos: new Vector3(x, y, -z + 6),
      glow: new Vector3(x, y, -z),
      r: l.r,
      color: l.color,
      power: l.power,
      flicker: l.flicker,
      zone,
      seed: Math.round(x * 7 + y * 13),
      fire: l.flicker >= 0.2,
      deep,
      halo: l.flames?.length
        ? Math.max(8, Math.round(22 * Math.max(...l.flames.map((f) => f.size))))
        : haloOf(l.r, l.power, false),
    });
    for (const f of l.flames ?? []) {
      // Una llama de pixel art que cambia de fotograma (ver `draw`); sin luz: brilla sola.
      const w = FLAME_W * f.size * 0.9;
      const h = FLAME_H * f.size * 0.9;
      const m = mesh(
        quad(
          [
            new Vector3(-w / 2, 0, 0),
            new Vector3(w / 2, 0, 0),
            new Vector3(w / 2, h, 0),
            new Vector3(-w / 2, h, 0),
          ],
          this.look,
        ),
        this.look.glow(this.flameImg, FLAME_FRAMES),
      );
      m.scale.setScalar(1 / k);
      m.position.set(x + f.dx / k, bottom + (f.dy + l.dy - 8) / k, -z + 0.6);
      this.world.add(m);
      this.flames.push(m);
    }
  }

  /**
   * Caja de un hueco: fondo, suelo, techo y los dos lados (con puerta a lo que haya al otro lado
   * en cada planta); por fuera, la pared del edificio donde da al aire.
   */
  private box(
    rect: Rect,
    theme: Theme,
    ambient: Tint,
    sun: number,
    seed: string,
    o: {
      back: PixelBuffer;
      floorTex?: PixelBuffer;
      sides: { left: Side[]; right: Side[] };
      floor: number;
      /** La puerta de la calle (en el recibidor), con su nivel. */
      door?: number;
      /** La puerta al jardín de la planta baja, de cada lado. */
      garden?: { left: boolean; right: boolean };
      /** Sin sala debajo del hueco de cada lado (en voladizo). */
      hang?: { left: boolean; right: boolean };
      /** La sala (para los acabados de sus lados). */
      room?: Room;
      /** Si se está pintando, la sala con el color nuevo (para sus lados). */
      fresh?: Room;
    },
  ): void {
    const g = this.world;
    const r = interior(rect);
    const x0 = r.x;
    const x1 = r.x + r.w;
    const yt = r.y;
    const yb = r.y + r.h;
    const D = DEPTH;
    const opts = { ambient, sun };
    const flat = { ambient, sun, dither: 0 };
    this.backMats = [];
    this.plane(
      g,
      o.back,
      [at(x0, yb, D), at(x1, yb, D), at(x1, yt, D), at(x0, yt, D)],
      opts,
      this.backMats,
    );
    this.plane(
      g,
      o.floorTex ?? floorTex(null, theme, r.w, seed),
      [at(x0, yb, 0), at(x1, yb, 0), at(x1, yb, D), at(x0, yb, D)],
      flat,
    );
    this.plane(
      g,
      memo(`techo:${theme}:${r.w}:${seed}:${(o.room && tintOf(o.room)) ?? ''}`, () =>
        ceilingTex(theme, r.w, seed, o.room),
      ),
      [at(x0, yt, D), at(x1, yt, D), at(x1, yt, 0), at(x0, yt, 0)],
      flat,
    );
    const doors = (s: Side[]) => s.flatMap((x, i) => (x === 'sala' || x === 'escalera' ? [i] : []));
    // Ventanas a la calle en los muros de los lados: cada planta que da al aire y no tiene la
    // puerta de la calle o la del jardín (ni en las salas sin ventanas).
    const blind = !!o.room && (BLIND.has(o.room.type) || o.room.type === 'torre');
    // El recibidor de dos alturas: arriba a la izquierda, la puerta del balcón (no ventana).
    const balc = o.room && hasWalk(o.room) && o.sides.left[1] === 'aire' ? [1] : [];
    const wins = (side: 'left' | 'right') =>
      blind
        ? []
        : o.sides[side].flatMap((x, i) =>
            x !== 'aire' ||
            (i === 0 && ((side === 'left' && o.door !== undefined) || !!o.garden?.[side])) ||
            (side === 'left' && balc.includes(i))
              ? []
              : [i],
          );
    const winL = wins('left');
    const winR = wins('right');
    // Los lados se guardan (`memo`) salvo mientras se pintan: la pintura cambia su textura.
    const keep = (args: unknown[], make: () => PixelBuffer) =>
      o.fresh ? make() : memo(`lado:${JSON.stringify(args)}`, make);
    const left = (room?: Room) => {
      const args = [
        theme,
        r.h,
        doors(o.sides.left),
        `${seed}i`,
        o.door !== undefined || o.garden?.left ? [0] : [],
        o.door,
        room,
        winL,
        balc,
      ] as const;
      return keep([...args], () => sideTex(...args));
    };
    const right = (room?: Room) => {
      const args = [
        theme,
        r.h,
        doors(o.sides.right),
        `${seed}d`,
        o.garden?.right ? [0] : [],
        1,
        room,
        winR,
      ] as const;
      return keep(['d', ...args], () => mirror(sideTex(...args)));
    };
    const matsL: { mat: ShaderMaterial; mood: boolean }[] = [];
    const matsR: { mat: ShaderMaterial; mood: boolean }[] = [];
    this.plane(
      g,
      left(o.room),
      [at(x0, yb, 0), at(x0, yb, D), at(x0, yt, D), at(x0, yt, 0)],
      flat,
      matsL,
    );
    this.plane(
      g,
      right(o.room),
      [at(x1, yb, D), at(x1, yb, 0), at(x1, yt, 0), at(x1, yt, D)],
      flat,
      matsR,
    );
    // Si se está pintando, los lados del color nuevo (ver `painting`).
    this.sideMaps = o.fresh
      ? [
          { mats: matsL, img: left(o.fresh), right: false },
          { mats: matsR, img: right(o.fresh), right: true },
        ].flatMap(({ mats, img, right }) => {
          const soft = softened(moodGround(img), false);
          return mats.map(({ mat, mood }) => {
            const b = mood ? soft : img;
            return {
              tex: mat.uniforms.map!.value as DataTexture,
              fresh: new Uint8Array(b.data.buffer, b.data.byteOffset, b.data.byteLength),
              right,
            };
          });
        })
      : [];
    // La hoja de la puerta de la calle, sobre su hueco: gira hacia dentro cuando pasa alguien.
    if (o.door !== undefined) {
      const { z0, z1, h } = STREET_LEAF;
      const xm = x0 + 0.4;
      const corners: Corners = [
        at(xm, yb, z0),
        at(xm, yb, z1),
        at(xm, yb - h, z1),
        at(xm, yb - h, z0),
      ];
      const mat = this.look.surface(streetLeaf(o.door, `${seed}i`), corners, {
        ...flat,
        side: DoubleSide,
      });
      const leaf = new Mesh(quad(corners, this.look), mat);
      leaf.frustumCulled = false;
      g.add(leaf);
      this.doors.push({
        mesh: leaf,
        mat,
        xm,
        yb,
        floor: o.floor,
        open: 0,
        dir: 1,
        street: { zh: z1, len: z1 - z0, h },
      });
    }
    // El paso de cada puerta a la sala de la derecha (la de la izquierda la pone esa sala).
    for (const i of doors(o.sides.right))
      this.doorway(x1, x1 + PARTITION, floorY(o.floor + i), o.floor + i, theme, ambient, sun);
    // Paredes de fuera, planta a planta, donde el hueco da al aire.
    const outdoor = { ambient: OUTDOOR, sun: 1, dither: 0 };
    let doorDone = o.door === undefined;
    for (const [side, list] of [
      ['left', o.sides.left],
      ['right', o.sides.right],
    ] as const)
      list.forEach((s, i) => {
        if (s !== 'aire') return;
        const f = o.floor + i;
        const top = floorTop(f) - SLAB;
        const bottom = floorY(f) + (i === 0 && o.hang?.[side] ? SLAB : 0);
        const street = !doorDone && i === 0;
        if (street) doorDone = true;
        const toBalc = side === 'left' && balc.includes(i);
        const hasWin = (side === 'left' ? winL : winR).includes(i);
        const args = [
          themeOf(f),
          bottom - top,
          street || toBalc || (i === 0 && !!o.garden?.[side]),
          `${seed}f${side}${i}`,
          street ? o.door : 1,
          this.model?.look?.walls,
          hasWin ? (o.room && ruined(o.room) ? 'tablas' : 'cristal') : undefined,
        ] as const;
        const tex = memo(`fuera:${JSON.stringify(args)}`, () => outerSide(...args));
        if (hasWin && !(o.room && ruined(o.room)))
          this.sideOpening(
            side,
            side === 'left' ? rect.x - WALL : x1,
            top + SLAB,
            themeOf(f),
            `${seed}${side}${i}`,
          );
        if (side === 'left') {
          const x = rect.x - WALL;
          this.plane(
            g,
            memoOf(tex, 'espejo', () => mirror(tex)),
            [at(x, bottom, D), at(x, bottom, 0), at(x, top, 0), at(x, top, D)],
            outdoor,
          );
          if (toBalc) this.balcony(g, x, bottom);
        } else {
          const x = rect.x + rect.w + WALL;
          this.plane(
            g,
            tex,
            [at(x, bottom, 0), at(x, bottom, D), at(x, top, D), at(x, top, 0)],
            outdoor,
          );
        }
      });
  }

  /**
   * El grosor del muro en una ventana de los lados (de `xa` a `xa + 2·WALL`, del muro de fuera
   * a la cara de dentro): las dos jambas, el dintel y el alféizar; y, de día, la luz que entra
   * (un foco de sol junto a la ventana, como las del fondo).
   */
  private sideOpening(
    side: 'left' | 'right',
    xa: number,
    top: number,
    theme: Theme,
    seed: string,
  ): void {
    const { u0, u1 } = SIDE_WIN;
    const y0 = top + SIDE_WIN.top;
    const y1 = y0 + SIDE_WIN.h;
    const xb = xa + 2 * WALL;
    const tex = sideReveal(theme, seed);
    const o = { ambient: ROOM_LIT, sun: 0.4, dither: 0 };
    const add = (c: Corners) => {
      const m = this.look.surface(tex, c, { ...o, side: DoubleSide });
      this.world.add(mesh(quad(c, this.look), m));
    };
    add([at(xa, y1, u0), at(xb, y1, u0), at(xb, y0, u0), at(xa, y0, u0)]);
    add([at(xa, y1, u1), at(xb, y1, u1), at(xb, y0, u1), at(xa, y0, u1)]);
    add([at(xa, y0, u0), at(xb, y0, u0), at(xb, y0, u1), at(xa, y0, u1)]);
    add([at(xa, y1, u0), at(xb, y1, u0), at(xb, y1, u1), at(xa, y1, u1)]);
    // La luz que entra, un poco hacia dentro de la sala (solo de día y con luz con ambiente).
    const pos = at(side === 'left' ? xb + 8 : xa - 8, y1 - 2, (u0 + u1) / 2);
    this.lamps.push({
      pos,
      glow: pos.clone(),
      r: 70,
      color: [255, 226, 180],
      power: 1,
      flicker: 0,
      zone: [Math.min(xa, xb) - 120, GROUND - y1 - 70, Math.max(xa, xb) + 120, GROUND - y0 + 60],
      seed: 0,
      fire: false,
      halo: 0,
      sun: true,
    });
  }

  /** Lo de fuera: pozo, muñecos, establo, empalizada, el escudo y el farol de la puerta. */
  private *yard(L: RoomsLayout, model: SceneModel): Generator<void, void> {
    const g = this.world;
    this.chimneys(L);
    yield;
    const y = L.b.yard;
    const px = L.patio.x;
    // Todo lo de fuera, en los dos estilos: el de siempre y, con luz con ambiente, suavizado
    // (`softened`) o, los árboles, el de `arboles.ts`.
    const classic = new Group();
    const mood = new Group();
    g.add(classic, mood);
    this.styled.push({ classic, mood });
    const soft = new Map<PixelBuffer, PixelBuffer>();
    const put = (img: PixelBuffer, x: number, depth: number, up = 0) => {
      this.figure(classic, img, x, GROUND - up, depth, OUTDOOR, 1);
      if (!soft.has(img)) soft.set(img, softened(img));
      this.figure(mood, soft.get(img)!, x, GROUND - up, depth, OUTDOOR, 1);
    };
    // El pozo: el brocal salpica y el cubo se balancea.
    const well = Prop.well(false);
    put(well, px + 40, 70);
    this.wet(well, px + 40, 70, Prop.WELL_RIM);
    const swung = [classic, mood];
    const bucket = Prop.wellBucket();
    this.swinging(
      BUCKET,
      bucket,
      px + 40,
      GROUND,
      69.7,
      () => put(bucket, px + 40, 69.7),
      undefined,
      swung,
    );
    const both = (a: PixelBuffer, b: PixelBuffer, x: number, depth: number) => {
      this.figure(classic, a, x, GROUND, depth, OUTDOOR, 1);
      this.figure(mood, b, x, GROUND, depth, OUTDOOR, 1);
    };
    for (const t of yardTrees(L)) {
      const n0 = classic.children.length;
      const n1 = mood.children.length;
      // Cada árbol, dibujado una vez (no cambia con las obras).
      const [a, b] = treeArt(t);
      this.swinging(
        PLANT,
        a,
        t.x,
        GROUND,
        t.depth,
        () => both(a, b, t.x, t.depth),
        undefined,
        swung,
      );
      // Los árboles se mecen con el viento (ver `stepWind`): los altos, más.
      for (const m of [...classic.children.slice(n0), ...mood.children.slice(n1)]) {
        const u = m instanceof Mesh ? (m.material as ShaderMaterial).uniforms?.uSway : undefined;
        if (u) this.swayers.push({ u, x: t.x, k: t.h / 80, seed: t.x * 0.37 });
      }
    }
    yield;
    this.plantGrass(L, classic, mood);
    yield;
    for (const bu of yardBushes(L)) {
      const [a, b] = bushArt(bu.seed);
      this.swinging(
        PLANT,
        a,
        bu.x,
        GROUND,
        bu.depth,
        () => both(a, b, bu.x, bu.depth),
        undefined,
        swung,
      );
    }
    // (Con el letrero de pie, uno a cada lado de él: detrás no se veían ni se podían tocar.)
    const signed = !!model.name && !!model.facade?.includes('letrero');
    const dummiesX = signed ? [74, 180] : [110, 140];
    for (let i = 0; i < Math.min(2, y.patio); i++) {
      const [img, dummyX, z] = [dummy(), px + dummiesX[i]!, 40 + i * 16];
      this.swinging(
        { kind: 'golpe', foot: true },
        img,
        dummyX,
        GROUND,
        z,
        () => put(img, dummyX, z),
        undefined,
        [classic, mood],
      );
    }
    yield;
    this.gardenArt(L, model);
    yield;
    if (y.establo > 0) put(stable(y.establo), px + 120, 150);
    if (y.empal > 0)
      for (let x = px; x < L.left - 20; x += 38)
        put(palisade(y.empal > 1 ? 30 : 22), x + 20, YARD_D - 30);
    const door = L.rooms.find((x) => x.room.type === 'recibidor');
    if (door) {
      const dx = door.rect.x - WALL;
      // El rótulo: el tablero colgado de siempre, el de hierro que sale de la pared o, pintado
      // en el hastial (ver `facade`), ninguno aquí.
      const { field, dark, symbol } = model.crest;
      const sign = model.look?.sign ?? 'tablero';
      // El cuervo se posa encima (`ox`, `oy`: dónde, en píxeles del dibujo desde arriba al centro).
      const perch = (
        img: PixelBuffer,
        x: number,
        depth: number,
        up: number,
        ox: number,
        oy: number,
      ) => {
        const k = scaleAt(depth);
        this.perch = { x: x + ox / k, y: GROUND - up - (img.h - oy) / k, z: depth - 0.5 };
      };
      const lantern = Prop.lanternBody();
      perch(lantern, dx - 8, 4, 46, 0, 1);
      if (sign === 'tablero') {
        // La viga, fija en la pared; el tablero con sus cadenas, colgando (se balancea al tocarlo).
        const k = scaleAt(6);
        const beam = Prop.signBeam();
        const img = Prop.chained(Prop.crestBoard(field, dark, symbol, model.rango));
        put(beam, dx - 19, 6.5, 68);
        const up = 68 + (beam.h - 5 - img.h) / k;
        this.hangSign(classic, mood, soft, img, dx - 26, 6, up, img.w / 2, true);
        // En la viga, hacia la punta.
        perch(beam, dx - 19, 6.5, 68, -14, 2);
      } else if (sign === 'hierro') {
        // El brazo, fijo; la tabla con sus cadenas, colgando (se balancea al tocarla).
        const { arm, board, hook } = Prop.ironSignParts(field, dark, symbol, model.rango);
        const up = 50 - (arm.h - Prop.ironSign(field, dark, symbol).h) / scaleAt(2);
        put(arm, dx - 17, 2, up);
        this.hangSign(classic, mood, soft, board, dx - 17, 2, up, hook, true);
        // En el brazo de hierro, hacia la punta.
        perch(arm, dx - 17, 2, up, -8, 3);
      }
      // El farol, siempre por delante del rótulo (al balancearse, la tabla viene hacia delante y
      // lo atravesaría): se pinta después y sin que lo tape lo que tenga delante.
      const before = [classic.children.length, mood.children.length];
      put(lantern, dx - 8, 4, 46);
      for (const [g, n] of [
        [classic, before[0]!],
        [mood, before[1]!],
      ] as const)
        for (const o of g.children.slice(n))
          o.traverse((m) => {
            const mat = (m as Mesh).material as ShaderMaterial | undefined;
            if (!mat) return;
            mat.depthTest = false;
            m.renderOrder = 5;
          });
      // La fachada: lo que se ve desde el camino.
      const facade = model.facade ?? [];
      const named = facade.includes('letrero') && !!model.name;
      if (named) {
        // De pie en el patio, delante de la entrada; la tabla cuelga del travesaño.
        const { frame, board, hang } = Prop.nameSign(model.name!);
        const nx = px + NAME_X;
        const k = scaleAt(NAME_Z);
        put(frame, nx, NAME_Z);
        const up = (frame.h - hang - board.h) / k;
        this.hangSign(classic, mood, soft, board, nx, NAME_Z - 1, up, board.w / 2);
      }
      if (facade.includes('flores')) {
        // (Con el letrero, más cerca de la puerta.)
        const fx = named ? dx - 25 : dx - 36;
        for (const [id, x, z] of [
          ['flores1', fx, 5],
          ['flores2', fx - 14, 9],
        ] as const) {
          const img = Prop.flowerPot(id);
          this.swinging(PLANT, img, x, GROUND, z, () => put(img, x, z), undefined, swung);
        }
      }
      if (facade.includes('banderines')) {
        const img = Prop.bunting(120, model.crest.field, P.lemon);
        const draw = () => put(img, dx - 70, 30, 62);
        const spec = { kind: 'tela', deep: true } as const;
        this.swinging(spec, img, dx - 70, GROUND - 62, 30, draw, undefined, swung);
      }
      if (facade.includes('faroles'))
        for (const lx of ROAD_LAMPS.map((x) => px + x)) {
          put(Prop.lampPost(), lx, ROAD_LAMP_Z);
          const img = Prop.roadLantern();
          const z = ROAD_LAMP_Z - 0.3;
          const swing = this.swinging(
            ROAD_SWING,
            img,
            lx,
            GROUND,
            z,
            () => put(img, lx, z),
            undefined,
            [classic, mood],
          );
          this.lamps.push({
            pos: lanternAt(lx, ROAD_LAMP_Z),
            glow: lanternAt(lx, ROAD_LAMP_Z),
            r: 60,
            color: LANTERN,
            power: 1,
            flicker: 0.1,
            zone: [lx - 60, -SLAB, lx + 60, 140],
            seed: lx,
            fire: false,
            halo: haloOf(50, 0.9, false),
            outdoor: true,
          });
          swing.lamps.push(this.lamps.at(-1)!);
        }
      this.lamps.push({
        pos: at(dx - 8, GROUND - 52, 0),
        glow: at(dx - 8, GROUND - 51, 4),
        r: 60,
        color: LANTERN,
        power: 1,
        flicker: 0.1,
        zone: [px - 40, -SLAB, dx + PARTITION / 2, 140],
        walled: true,
        seed: 3,
        fire: false,
        halo: haloOf(60, 1, false),
        outdoor: true,
      });
      // De noche (luz con ambiente), la puerta encendida: un charco de luz cálida en el patio,
      // delante de ella.
      this.lamps.push({
        pos: at(dx - 14, GROUND - 34, 14),
        glow: at(dx - 14, GROUND - 34, 14),
        r: 110,
        color: [255, 190, 112],
        power: 3,
        flicker: 0.05,
        zone: [dx - 140, -SLAB, dx + PARTITION / 2, 140],
        walled: true,
        seed: 5,
        fire: false,
        halo: 0,
        night: true,
      });
    }
  }

  /**
   * Lo que se pone en el jardín (`GardenLook`): una pieza en cada trozo, detrás de por donde
   * cruza la gente; el borde de delante, bajo; y, con `lamps`, un farol entre trozo y trozo,
   * con su halo.
   */
  private gardenArt(L: RoomsLayout, model: SceneModel): void {
    if (!L.garden) return;
    const classic = new Group();
    const mood = new Group();
    this.world.add(classic, mood);
    this.styled.push({ classic, mood });
    this.dual = { classic, mood };
    try {
      this.gardenPieces(L, model);
    } finally {
      this.dual = null;
    }
  }

  /** El jardín: su canto, las piezas, el borde, el claustro y los faroles. */
  private gardenPieces(L: RoomsLayout, model: SceneModel): void {
    const garden = L.garden;
    if (!garden) return;
    const g = this.world;
    // El canto del césped, delante del todo; con claustro, entre sus arcos (bajo ellos hay losas).
    const parts = cloisterParts(model.garden?.cloister);
    const il = parts.edificio ? CLOISTER_W : 0;
    const ir = parts.anexo ? CLOISTER_W : 0;
    const span = garden.w - il - ir;
    const mid = garden.x + il + span / 2;
    this.figure(g, verge(Math.round(span * scaleAt(VERGE_Z))), mid, GROUND, VERGE_Z, OUTDOOR, 1);
    const look = model.garden;
    if (!look) return;
    const slots = gardenSlots(L.b);
    (look.slots ?? []).forEach((p, i) => {
      const r = slots[i];
      if (!p || !r) return;
      for (const { img, dz, swing, water } of pieceArt(p, `${i}`)) {
        const x = r.x + r.w / 2;
        const z = PIECE_Z + dz;
        const draw = () => this.figure(g, img, x, GROUND, z, OUTDOOR, 1);
        if (swing) this.swinging(swing, img, x, GROUND, z, draw);
        else draw();
        if (water !== undefined) this.wet(img, x, z, water);
      }
    });
    if (look.edge)
      this.figure(
        g,
        edgeArt(look.edge, Math.round(span * scaleAt(EDGE_Z))),
        mid,
        GROUND,
        EDGE_Z,
        OUTDOOR,
        1,
        // El seto y las flores, con cuerpo: de arriba se les ve el lomo (la verja, no: se ve a
        // través).
        look.edge === 'verja' ? {} : { box: true, thick: 6 },
      );
    if (parts.edificio || parts.anexo) this.cloister(L, model, parts);
    if (look.edge) this.backEdge(garden, look.edge);
    if (look.lamps)
      for (const r of slots.slice(1)) {
        const lx = r.x;
        this.figure(g, Prop.lampPost(), lx, GROUND, LAMP_Z, OUTDOOR, 1);
        const img = Prop.roadLantern();
        const swing = this.swinging(ROAD_SWING, img, lx, GROUND, LAMP_Z - 0.3, () =>
          this.figure(g, img, lx, GROUND, LAMP_Z - 0.3, OUTDOOR, 1),
        );
        this.lamps.push({
          pos: lanternAt(lx, LAMP_Z),
          glow: lanternAt(lx, LAMP_Z),
          r: 72,
          color: LANTERN,
          power: 1.1,
          flicker: 0.1,
          zone: [lx - 80, -SLAB, lx + 80, 140],
          seed: lx,
          fire: false,
          halo: haloOf(60, 1, false),
          outdoor: true,
        });
        swing.lamps.push(this.lamps.at(-1)!);
      }
  }

  /**
   * El claustro: soportales de piedra pegados a las dos fachadas que dan al jardín, de
   * `CLOISTER_W` de ancho y a todo el fondo, con tantas plantas como tenga cada edificio junto
   * al jardín. Cada planta: columnas de verdad (cilindros con capitel y basa) a lo hondo, los
   * arcos delante y de lado con su grosor (dos caras), el techo de vigas y, en las de arriba, el
   * suelo de la galería y el antepecho. Encima, un tejadillo con las tejas del edificio.
   */
  private cloister(L: RoomsLayout, model: SceneModel, parts: CloisterParts): void {
    const garden = L.garden;
    if (!garden) return;
    const g = this.world;
    const D = DEPTH;
    const lit = { ambient: OUTDOOR, sun: 1, dither: 0 };
    const shade = { ambient: OUTDOOR, sun: 0.55, dither: 0 };
    const deep = { ambient: OUTDOOR, sun: 0.25, dither: 0 };
    const cells = [
      ...L.rooms
        .filter(({ room }) => room.type !== 'torre')
        .flatMap(({ room, rect }) =>
          Array.from({ length: room.h }, (_, i) => ({ rect, floor: room.floor + i })),
        ),
      ...stairCells(L).map((c) => ({ rect: c.rect, floor: c.floor })),
    ];
    // Las columnas a lo hondo: la primera, detrás del arco de delante; la última, al fondo.
    const T = 2 * COL_R + 2;
    const zs = [0, 1, 2, 3].map((i) => COL_R + 1 + (i * (D - T)) / 3);
    for (const s of [1, -1] as const) {
      const xw = s === 1 ? garden.x : garden.x + garden.w;
      const touch = (r: Rect) => Math.abs(s === 1 ? r.x + r.w + WALL - xw : r.x - WALL - xw) < 1;
      const floors = new Set(
        cells.filter((c) => touch(c.rect) && c.floor >= 0).map((c) => c.floor),
      );
      // Las plantas de este lado: las que tenga el edificio junto al jardín, seguidas desde la
      // baja, y no más de las que se hayan hecho (`parts`).
      const want = s === 1 ? parts.edificio : parts.anexo;
      let top = -1;
      while (floors.has(top + 1) && top + 1 < want) top++;
      if (top < 0) continue;
      const xa = xw + s * CLOISTER_W;
      const xc = xa - s * (COL_R + 1);
      const [x0, x1] = s === 1 ? [xw, xa] : [xa, xw];
      const flip = (b: PixelBuffer) => (s === 1 ? b : mirror(b));
      // Una cara del costado, a `x`, mirando al jardín (o, con `back`, a la fachada).
      const sideAt = (img: PixelBuffer, x: number, yb: number, yt: number, o: typeof lit) =>
        this.plane(
          g,
          flip(img),
          s === 1
            ? [at(x, yb, 0), at(x, yb, D), at(x, yt, D), at(x, yt, 0)]
            : [at(x, yb, D), at(x, yb, 0), at(x, yt, 0), at(x, yt, D)],
          o,
        );
      // El tejado: el faldón del edificio que da al jardín sigue, con la misma pendiente y las
      // mismas tejas, hasta pasar los arcos; delante, el mismo canto de tejas que el hastial. Si
      // el claustro se queda más bajo que el edificio (hecho por partes), un tejadillo propio
      // contra la fachada, con las mismas tejas.
      const roof = model.look?.roof;
      const base = floorTop(top) - SLAB;
      const run = roofRuns(L).find(
        (r) => r.base === base && Math.abs((s === 1 ? r.x1 - 6 : r.x0 + 6) - xw) < 1.5,
      );
      const xr = run ? (s === 1 ? run.x1 : run.x0) : xw;
      const yr = run ? base + 2 : base - 16;
      const slope = run ? (run.h + 2) / ((run.x1 - run.x0) / 2) : 18 / (CLOISTER_W + 5);
      const xe = xa + s * 5;
      const ye = yr + slope * Math.abs(xe - xr);
      const d = D + 6;
      // La línea del tejado en cada x (lo de la planta de arriba que quede por encima, fuera).
      const roofY = (x: number) => yr + slope * s * (x - xr);
      const underRoof = (img: PixelBuffer, xAt: (i: number) => number, yt: number) => {
        for (let i = 0; i < img.w; i++) {
          const cut = Math.ceil(roofY(xAt(i)) - yt);
          for (let j = 0; j < Math.min(img.h, cut); j++) img.clear(i, j);
        }
        return img;
      };
      for (let f = 0; f <= top; f++) {
        const yt = floorTop(f) - SLAB;
        const yb = floorY(f);
        const up = f > 0;
        const spring = yt + SLAB + SPRING;
        // Delante, el arco: la cara de fuera a la luz y la de dentro, más honda, en sombra.
        let end = flip(cloisterEnd(CLOISTER_W, PITCH, up, SLAB, f < top));
        if (f === top) end = underRoof(end, (i) => x0 + i + 0.5, yt);
        this.plane(g, end, [at(x0, yb, 0), at(x1, yb, 0), at(x1, yt, 0), at(x0, yt, 0)], lit);
        this.plane(g, end, [at(x0, yb, T), at(x1, yb, T), at(x1, yt, T), at(x0, yt, T)], deep);
        // De lado, igual: fuera, a la luz; dentro (hacia la fachada), en sombra.
        const side = cloisterSide(
          D / 2,
          PITCH,
          up,
          SLAB,
          zs.map((z) => z / 2),
          f < top,
        );
        const cropAt = (x: number) =>
          f === top ? underRoof(side.crop(0, 0, side.w, side.h), () => x, yt) : side;
        sideAt(cropAt(xa), xa, yb, yt, shade);
        sideAt(cropAt(xa - s * T), xa - s * T, yb, yt, deep);
        // Las columnas, con su basa y su capitel.
        for (const z of zs) {
          const base = up ? yb - PARAPET + 2 : yb;
          this.block(
            g,
            xc - COL_R - 1,
            xc + COL_R + 1,
            base - 2,
            base,
            z - COL_R - 1,
            z + COL_R + 1,
          );
          this.block(
            g,
            xc - COL_R - 1,
            xc + COL_R + 1,
            spring - 2,
            spring + 1,
            z - COL_R - 1,
            z + COL_R + 1,
          );
          this.pillar(g, xc, z, COL_R, spring + 1, base - 2);
        }
        // El techo de vigas, visto desde abajo.
        const ceil = yt + SLAB;
        this.plane(
          g,
          ceilingTex(themeOf(f), CLOISTER_W, `claustro${xw}${f}`),
          [at(x0, ceil, D), at(x1, ceil, D), at(x1, ceil, 0), at(x0, ceil, 0)],
          deep,
        );
        if (up)
          this.plane(
            g,
            galleryFloor(CLOISTER_W, D / 2),
            [at(x0, yb, 0), at(x1, yb, 0), at(x1, yb, D), at(x0, yb, D)],
            shade,
          );
      }
      this.plane(
        g,
        roofTiles(Math.round(Math.hypot(xe - xr, ye - yr)), `claustro${xw}`, roof),
        s === 1
          ? [at(xe, ye, 0), at(xe, ye, d), at(xr, yr, d), at(xr, yr, 0)]
          : [at(xe, ye, d), at(xe, ye, 0), at(xr, yr, 0), at(xr, yr, d)],
        lit,
      );
      const ew = Math.round(Math.abs(xe - xr));
      const band = eaveFront(ew, ye - yr, roof);
      const [ex0, ex1] = s === 1 ? [xr, xe] : [xe, xr];
      this.plane(
        g,
        flip(band),
        [
          at(ex0, yr - 1 + band.h, -0.3),
          at(ex1, yr - 1 + band.h, -0.3),
          at(ex1, yr - 1, -0.3),
          at(ex0, yr - 1, -0.3),
        ],
        lit,
      );
    }
  }

  /**
   * El paso de una puerta entre dos salas, por el grueso del tabique (de `xa` a `xb`): el umbral,
   * el dintel, la jamba del fondo y la hoja, que gira sobre su gozne cuando pasa alguien.
   */
  private doorway(
    xa: number,
    xb: number,
    yb: number,
    floor: number,
    theme: Theme,
    ambient: Tint,
    sun: number,
  ): void {
    const g = this.world;
    const zf = DOOR_U0 * 2;
    const zh = DOOR_U1 * 2;
    const yt = yb - DOOR_H;
    const o = { ambient, sun, dither: 0 };
    const w = Math.round(xb - xa);
    const sill = new PixelBuffer(w, (zh - zf) / 2);
    for (let y = 0; y < sill.h; y++)
      for (let x = 0; x < w; x++) sill.set(x, y, x % 5 === 0 ? P.rust : P.oak);
    this.plane(g, sill, [at(xa, yb, zf), at(xb, yb, zf), at(xb, yb, zh), at(xa, yb, zh)], o);
    const dark = new PixelBuffer(w, 1);
    dark.hline(0, 0, w, P.ebony);
    this.plane(g, dark, [at(xa, yt, zh), at(xb, yt, zh), at(xb, yt, zf), at(xa, yt, zf)], o);
    this.plane(
      g,
      doorJamb(theme, w, `jamba${xa}${floor}`),
      [at(xa, yb, zh), at(xb, yb, zh), at(xb, yt, zh), at(xa, yt, zh)],
      o,
    );
    // La hoja, cerrada: en medio del grueso, de la jamba de delante al gozne.
    const xm = (xa + xb) / 2;
    const corners: Corners = [at(xm, yb, zf), at(xm, yb, zh), at(xm, yt, zh), at(xm, yt, zf)];
    const mat = this.look.surface(doorPanel(), corners, { ...o, side: DoubleSide });
    const mesh = new Mesh(quad(corners, this.look), mat);
    mesh.frustumCulled = false;
    g.add(mesh);
    this.doors.push({ mesh, mat, xm, yb, floor, open: 0, dir: 1 });
  }

  /** Abre las puertas por las que pasa alguien (hacia el lado contrario del que viene). */
  private swingDoors(dt: number): void {
    const zh = DOOR_U1 * 2;
    const len = (DOOR_U1 - DOOR_U0) * 2;
    for (const d of this.doors) {
      const who = this.crowd.near(d.xm, d.floor, 16) ?? this.incidents.near(d.xm, d.floor, 16);
      if (who !== null && d.open < 0.05 && !d.street) d.dir = who < d.xm ? 1 : -1;
      const target = who === null ? 0 : 1;
      let next = d.open + (target - d.open) * Math.min(1, dt * 6);
      if (Math.abs(next - target) < 0.003) next = target;
      if (next === d.open) continue;
      d.open = next;
      // (La de la calle se abre menos: abierta del todo taparía medio recibidor.)
      const a = d.open * (d.street ? 1.0 : 1.4);
      const L = d.street?.len ?? len;
      const zH = d.street?.zh ?? zh;
      const xf = d.xm + d.dir * L * Math.sin(a);
      const zfree = zH - L * Math.cos(a);
      const yt = d.yb - (d.street?.h ?? DOOR_H);
      const c: Corners = [
        at(xf, d.yb, zfree),
        at(d.xm, d.yb, zH),
        at(d.xm, yt, zH),
        at(xf, yt, zfree),
      ];
      const pos = d.mesh.geometry.getAttribute('position') as Float32BufferAttribute;
      c.forEach((v, i) => pos.setXYZ(i, v.x, v.y, v.z));
      pos.needsUpdate = true;
      const u = d.mat.uniforms;
      const [p0, p1, , p3] = c;
      (u.uOrigin!.value as Vector3).copy(p0);
      (u.uAxisU!.value as Vector3).subVectors(p1, p0);
      (u.uAxisV!.value as Vector3).subVectors(p3, p0);
      (u.uNormal!.value as Vector3)
        .crossVectors(u.uAxisU!.value as Vector3, u.uAxisV!.value as Vector3)
        .normalize();
    }
  }

  /** Una columna de piedra de verdad: un cilindro de caras con la luz por delante a la izquierda. */
  private pillar(g: Group, cx: number, cz: number, r: number, yt: number, yb: number): void {
    const K = 10;
    const n = Math.max(4, Math.round(yb - yt));
    for (let i = 0; i < K; i++) {
      const a0 = (i / K) * Math.PI * 2;
      const a1 = ((i + 1) / K) * Math.PI * 2;
      const am = (a0 + a1) / 2;
      // La luz: de delante (z negativa) y de la izquierda.
      const l = Math.max(0, -0.55 * Math.cos(am) - 0.85 * Math.sin(am));
      const tone = l > 0.75 ? 4 : l > 0.45 ? 3 : l > 0.15 ? 2 : 1;
      const t = new PixelBuffer(1, n);
      for (let j = 0; j < n; j++) {
        const u = j / (n - 1);
        // El fuste, algo más oscuro abajo (la hierba y el polvo) y con estrías en las caras.
        const c = Math.max(0, tone - (u > 0.85 ? 1 : 0) - (i % 2 && tone > 1 ? 1 : 0));
        t.set(0, j, LIME[c]!);
      }
      const p = (a: number) => [cx + r * Math.cos(a), cz + r * Math.sin(a)] as const;
      const [xa, za] = p(a0);
      const [xb, zb] = p(a1);
      this.plane(g, t, [at(xa, yb, za), at(xb, yb, zb), at(xb, yt, zb), at(xa, yt, za)], {
        ambient: OUTDOOR,
        sun: 0.8,
        dither: 0,
      });
    }
  }

  /** Un bloque de piedra (capitel, basa): frente, lados y tapa, cada uno de su tono. */
  private block(
    g: Group,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
  ): void {
    const flat = (c: string) => {
      const b = new PixelBuffer(1, 1);
      b.set(0, 0, c);
      return b;
    };
    const o = { ambient: OUTDOOR, sun: 0.9, dither: 0 };
    this.plane(
      g,
      flat(LIME[3]),
      [at(x0, y1, z0), at(x1, y1, z0), at(x1, y0, z0), at(x0, y0, z0)],
      o,
    );
    this.plane(
      g,
      flat(LIME[4]),
      [at(x0, y0, z0), at(x1, y0, z0), at(x1, y0, z1), at(x0, y0, z1)],
      o,
    );
    this.plane(
      g,
      flat(LIME[2]),
      [at(x0, y1, z1), at(x0, y1, z0), at(x0, y0, z0), at(x0, y0, z1)],
      o,
    );
    this.plane(
      g,
      flat(LIME[1]),
      [at(x1, y1, z0), at(x1, y1, z1), at(x1, y0, z1), at(x1, y0, z0)],
      o,
    );
  }

  /**
   * El borde del fondo del jardín, igual que el de delante para que cierre igual: uno a lo ancho,
   * al fondo del césped, y a cada lado desde donde se acaba el edificio. El seto y las flores,
   * con cuerpo (cara, lomo y testeros); la verja, de barrotes que dejan ver a través.
   */
  private backEdge(garden: Rect, edge: GardenEdgeId): void {
    const g = this.world;
    const H = edge === 'flores' ? 9 : 14;
    // Lo que entra cada lado; la verja, sin grueso.
    const T = edge === 'verja' ? 0 : 8;
    const zb = LAWN_D - 18;
    const o = { ambient: OUTDOOR, sun: 1, dither: 0 };
    const top = GROUND - H;
    const xl = garden.x + 2;
    const xr = garden.x + garden.w - 2;
    // La cara, de `w` (`side`: a lo hondo, a media resolución) y el lomo, de `w` × `d`.
    const face = (w: number, seed: string, side: boolean) =>
      edge === 'seto'
        ? hedgeFace(w, H, seed, side ? 23 : 46)
        : edge === 'flores'
          ? flowerFace(w, H, seed)
          : side
            ? railFace(w, H, 2, 31)
            : railFace(w, H, 4, 62);
    const lid = (w: number, d: number, seed: string) =>
      edge === 'seto' ? leafTex(w, d, seed, true) : flowerFace(w, d, seed, true);
    // Al fondo: la cara que mira al jardín y el lomo.
    this.plane(
      g,
      face(Math.round(xr - xl), 'fondo', false),
      [at(xl, GROUND, zb), at(xr, GROUND, zb), at(xr, top, zb), at(xl, top, zb)],
      o,
    );
    if (T)
      this.plane(
        g,
        lid(Math.round(xr - xl), T / 2, /* no es texto */ 'fondo lomo'),
        [at(xl, top, zb), at(xr, top, zb), at(xr, top, zb + T), at(xl, top, zb + T)],
        o,
      );
    // A los lados, desde el fondo de los edificios hasta el del fondo.
    const z0 = DEPTH + 4;
    const len = Math.round((zb - z0) / 2);
    for (const [xo, xi] of [
      [xl, xl + T],
      [xr, xr - T],
    ] as const) {
      const right = xo === xr;
      this.plane(
        g,
        face(len, `lado${xo}`, true),
        right
          ? [at(xi, GROUND, zb), at(xi, GROUND, z0), at(xi, top, z0), at(xi, top, zb)]
          : [at(xi, GROUND, z0), at(xi, GROUND, zb), at(xi, top, zb), at(xi, top, z0)],
        { ...o, sun: 0.7 },
      );
      if (!T) continue;
      const [a, c] = right ? [xi, xo] : [xo, xi];
      this.plane(
        g,
        lid(Math.round(c - a), T, /* no es texto */ `lado lomo${xo}`),
        [at(a, top, z0), at(c, top, z0), at(c, top, zb), at(a, top, zb)],
        o,
      );
      this.plane(
        g,
        edge === 'seto'
          ? hedgeFace(Math.round(c - a), H, `testero${xo}`, 99)
          : flowerFace(Math.round(c - a), H, `testero${xo}`),
        [at(a, GROUND, z0), at(c, GROUND, z0), at(c, top, z0), at(a, top, z0)],
        o,
      );
    }
  }

  /**
   * Figura plana a `depth`, del tamaño de su dibujo; (x, base) del mundo 2D. Con `wall`, anclada
   * a esa pared (`pin`); con `box`, con volumen hasta ella (`volume`).
   */
  /**
   * Matas de hierba por el patio y alrededor, a varias profundidades: en la tierra pisada del
   * patio, pocas y en los bordes; en la hierba, muchas. Cada una cambia de fotograma con el
   * viento que pasa por su sitio (ver `draw`).
   */
  /**
   * El edificio como cajas para su sombra fuera (luz con ambiente): el perfil de lo alto (cada
   * sala sobre el suelo, la de arriba con el tejado) en tramos de igual altura.
   */
  private shadowBoxes(L: RoomsLayout): void {
    const x0 = Math.floor(L.left - WALL);
    const x1 = Math.ceil(L.right + WALL);
    const top = new Float32Array(Math.max(0, x1 - x0));
    for (const { room, rect } of L.rooms) {
      if (room.floor < 0) continue;
      const above = L.rooms.some(
        (o) => o.rect.y < rect.y && o.rect.x < rect.x + rect.w && o.rect.x + o.rect.w > rect.x,
      );
      const h = GROUND - rect.y + (above ? 0 : Math.max(24, rect.w * 0.22));
      for (let x = Math.floor(rect.x - WALL); x < rect.x + rect.w + WALL; x++)
        if (x >= x0 && x < x1) top[x - x0] = Math.max(top[x - x0]!, h);
    }
    // La escalera también es edificio (si no, su columna queda fuera y le cae sombra mellada).
    for (const { floor, rect } of stairCells(L))
      for (let x = Math.floor(rect.x - WALL); x < rect.x + rect.w + WALL && floor >= 0; x++)
        if (x >= x0 && x < x1) top[x - x0] = Math.max(top[x - x0]!, GROUND - rect.y);
    let runs: [number, number, number][] = [];
    for (let x = 0; x < top.length; x++) {
      const h = top[x]!;
      const last = runs[runs.length - 1];
      if (last && Math.abs(last[2] - h) < 1) last[1] = x0 + x + 1;
      else if (h > 0) runs.push([x0 + x, x0 + x + 1, h]);
    }
    // Si son muchos tramos, se juntan los vecinos más parecidos (con el más alto).
    while (runs.length > MAX_BOXES - (L.roble ? 1 : 0)) {
      let k = 0;
      for (let i = 1; i < runs.length - 1; i++)
        if (Math.abs(runs[i]![2] - runs[i + 1]![2]) < Math.abs(runs[k]![2] - runs[k + 1]![2]))
          k = i;
      const [a, c] = [runs[k]!, runs[k + 1]!];
      runs = [...runs.slice(0, k), [a[0], c[1], Math.max(a[2], c[2])], ...runs.slice(k + 2)];
    }
    // El Roble, una caja más, a la altura de sus muros.
    if (L.roble) runs.push([L.roble.x, L.roble.x + L.roble.w, L.roble.h]);
    runs.forEach((r, i) => this.shared.uBox.value.set([r[0], r[1], r[2], 0], i * 4));
    this.shared.uBoxN.value = runs.length;
    this.shared.uBoxZ.value.set(-DEPTH, 0);
  }

  private plantGrass(L: RoomsLayout, classic: Group, mood: Group): void {
    const moodArt = new Map<string, PixelBuffer>();
    const rng = new Rng(t('escena.roomscene.matas_del_patio'));
    const kinds: TuftKind[] = ['mata', 'mata', 'alta', 'flores', 'trebol', 'mata', 'alta'];
    const art = new Map<string, ReturnType<typeof grassTuft>>();
    // Las 220 de siempre y, con luz con ambiente, 140 matas de flores más (el suelo ya no lleva
    // florecillas de un píxel).
    // Y, con El Roble, las del camino hasta él.
    const more = L.roble ? Math.round(Math.max(0, L.far - L.right - 360) * 0.2) : 0;
    for (let i = 0; i < 360 + more; i++) {
      const road = i >= 360;
      const extra = i >= 220 && (!road || i % 3 === 0);
      const x = road
        ? L.right + 460 + rng.next() * Math.max(0, L.far + 100 - L.right - 460)
        : L.left - 460 + rng.next() * (L.right - L.left + 920);
      const z = 4 + rng.next() * (YARD_D - 30);
      if (!tuftAllowed(L, x, z)) continue;
      const pickKind = kinds[rng.int(0, kinds.length - 1)]!;
      const kind: TuftKind = extra ? 'flores' : pickKind;
      const key = `${kind}${rng.int(0, 5)}`;
      let a = art.get(key);
      if (!a) art.set(key, (a = grassTuft(kind, key)));
      const k = scaleAt(z);
      const w = a.w / k;
      const h = a.h / k;
      const corners: Corners = [
        at(x - w / 2, GROUND, z),
        at(x + w / 2, GROUND, z),
        at(x + w / 2, GROUND - h, z),
        at(x - w / 2, GROUND - h, z),
      ];
      const seed = rng.next();
      const moodImg = moodArt.get(key) ?? moodArt.set(key, moodTuft(a.img)).get(key)!;
      for (const [img, to] of extra
        ? ([[moodImg, mood]] as const)
        : ([
            [a.img, classic],
            [moodImg, mood],
          ] as const)) {
        const m = mesh(
          quad(corners, this.look),
          this.look.surface(img, corners, {
            ambient: OUTDOOR,
            sun: 1,
            wrap: 0.6,
            dither: 0.03,
            frames: GRASS_FRAMES,
          }),
        );
        to.add(m);
        this.grass.push({ m, x, seed });
      }
    }
  }

  /**
   * El viento en `x` con el tiempo que hace: con calma, el de siempre; con viento, rachas más
   * fuertes y la hierba tumbada hacia un lado.
   */
  private gust(x: number, t: number): number {
    const W = this.moodLight ? this.wx.wind : 0.15;
    const k = 0.6 + 1.6 * W;
    return 0.35 + (this.windAt(x, t * (0.8 + W)) - 0.35) * k + Math.max(0, W - 0.3) * 1.2;
  }

  /**
   * Lo que mueve el viento en cada fotograma: los árboles (en píxeles enteros, para que el
   * dibujo no se emborrone), el humo, el rótulo y las hojas que cruzan el patio.
   */
  private stepWind(dt: number): void {
    const W = this.moodLight ? this.wx.wind : 0;
    const t = this.t;
    for (const s of this.swayers) {
      const g = this.gust(s.x, t + s.seed) - 0.35;
      s.u.value = Math.round(g * (0.4 + 2.4 * W) * s.k);
    }
    this.particles.wind = W;
    // El rótulo y el letrero: con rachas, se balancean solos (empujones al ritmo del viento ahí).
    if (W > 0.3)
      for (const s of this.signs) {
        const push = Math.max(0, this.gust(s.rect.x + s.rect.w, t) - 0.6);
        s.spin += push * (W - 0.3) * 1.6 * dt;
      }
    if (W > 0.3)
      for (const s of this.swings) {
        // (Los árboles tienen su propio vaivén: `swayers`.)
        if (!s.outdoor || s.kind === 'golpe' || s.kind === 'planta') continue;
        const push = Math.max(0, this.gust(s.rects[0]!.rect.x, t) - 0.6);
        s.spin += (s.deep ? 1 : -s.side) * push * (W - 0.3) * 1.6 * dt;
      }
    // Hojas sueltas que cruzan el patio (no por dentro de las salas: ahí se acaban).
    const L = this.layout;
    if (!L) return;
    if (W > 0.45) {
      this.leafT -= dt;
      if (this.leafT <= 0) {
        this.leafT = (0.5 + Math.random()) / (1 + W * 4);
        const c = this.camera;
        this.particles.spawn('leaf', c.px - 4, c.py + Math.random() * c.vh * 0.8, {
          vy: 4 + Math.random() * 10,
          max: 12,
        });
      }
    }
    const open = this.coverFade > 0.5;
    for (const p of this.particles.list)
      if (p.kind === 'leaf' && (p.y > GROUND || (!open && p.x > L.left && p.x < L.right)))
        p.life = 0;
  }

  /**
   * La tormenta: cada rato (más seguido cuanto más fuerte), un relámpago. Con «luz con ambiente»
   * y solo con tormenta.
   */
  private stepStorm(dt: number): void {
    const k = this.moodLight ? this.wx.storm : 0;
    if (k < 0.2) return;
    this.boltNext -= dt;
    if (this.boltNext > 0) return;
    this.boltNext = (5 + Math.random() * 14) / (0.4 + k);
    this.lightning(0.6 + 0.4 * k);
  }

  /**
   * Un relámpago ya (también desde el modo prueba): el destello, el rayo en el cielo en algún
   * sitio de la vista y, con retraso (lo lejos que cae), el trueno.
   */
  lightning(power = 1): void {
    this.bolt = {
      at: performance.now() / 1000,
      fx: 0.12 + Math.random() * 0.76,
      seed: Math.random(),
    };
    const delay = 0.5 + Math.random() * 2.6;
    this.cb.onThunder?.(delay, power * (1 - delay / 4));
  }

  /**
   * Lo fuerte del destello ahora (0–1), en escalones: un fogonazo, un respiro, otro más corto y
   * se apaga. Con «menos movimiento», bastante más flojo.
   */
  private flashK(): number {
    if (!this.bolt) return 0;
    // Para las capturas: el destello fijo desde la consola.
    const fixed = (window as unknown as { __flash?: number }).__flash;
    if (fixed !== undefined) return fixed;
    const u = performance.now() / 1000 - this.bolt.at;
    const k =
      u < 0.07
        ? 1
        : u < 0.14
          ? 0.25
          : u < 0.22
            ? 0.75
            : u < 0.5
              ? 0.5 * (1 - (u - 0.22) / 0.28)
              : 0;
    if (k <= 0) return 0;
    return (Math.ceil(k * 4) / 4) * (this.calm ? 0.4 : 1);
  }

  /** El viento en `x` (más o menos −1 a 2): rachas que cruzan de izquierda a derecha. */
  private windAt(x: number, t: number): number {
    return (
      0.35 +
      Math.sin(t * 1.15 - x * 0.022) * 0.55 +
      Math.sin(t * 0.37 - x * 0.007) * 0.75 +
      Math.max(0, Math.sin(t * 0.21 - x * 0.004)) ** 6 * 1.2
    );
  }

  /**
   * El rótulo colgado de su gancho (`hook`: x del dibujo donde se engancha, arriba del todo), en
   * las dos versiones, dentro de un pivote que gira sobre ese punto: al tocarlo se balancea.
   */
  private hangSign(
    classic: Group,
    mood: Group,
    soft: Map<PixelBuffer, PixelBuffer>,
    img: PixelBuffer,
    x: number,
    depth: number,
    up: number,
    hook: number,
    raven = false,
  ): void {
    const k = scaleAt(depth);
    const base = GROUND - up;
    const left = x - img.w / 2 / k;
    const top = base - img.h / k;
    const pin = at(left + hook / k, top, depth);
    if (!soft.has(img)) soft.set(img, softened(img));
    const pivots: Group[] = [];
    for (const [g, pic] of [
      [classic, img],
      [mood, soft.get(img)!],
    ] as const) {
      // El pivote, en el gancho; dentro, la figura en su sitio de siempre.
      const pivot = new Group();
      pivot.position.copy(pin);
      const inner = new Group();
      inner.position.copy(pin).negate();
      pivot.add(inner);
      g.add(pivot);
      this.figure(inner, pic, x, base, depth, OUTDOOR, 1);
      pivots.push(pivot);
    }
    // Su luz de fondo, para aclararla al ir hacia atrás (mira al cielo) y oscurecerla al venir.
    const shades: { u: Vector3; base: Vector3 }[] = [];
    for (const p of pivots)
      p.traverse((o) => {
        const u = ((o as Mesh).material as ShaderMaterial | undefined)?.uniforms?.uAmbient;
        if (u) shades.push({ u: u.value as Vector3, base: (u.value as Vector3).clone() });
      });
    this.signs.push({
      pivots,
      shades,
      rect: { x: left, y: top, w: img.w / k, h: img.h / k },
      depth,
      angle: 0,
      spin: 0,
      raven,
    });
  }

  /** El rótulo o letrero que cuelga en un punto de la pantalla (con algo de margen, para el dedo). */
  private signAt(cssX: number, cssY: number): Hanging | undefined {
    if (this.targets || this.raid) return undefined;
    const { camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    const x = cssX / camera.zoom;
    const y = cssY / camera.zoom;
    return this.signs.find((s) => {
      const p0 = project(v, s.rect.x - 2, s.rect.y, s.depth);
      const p1 = project(v, s.rect.x + s.rect.w + 2, s.rect.y + s.rect.h + 3, s.depth);
      return x >= p0.x && x < p1.x && y >= p0.y && y < p1.y;
    });
  }

  /**
   * Un golpe al rótulo: se va hacia atrás (hacia la pared del fondo) y vuelve hacia delante,
   * como una tabla colgada de su gancho (más si ya iba hacia atrás), con un tintineo de cadenas;
   * si el cuervo estaba encima, grazna.
   */
  private knockSign(s: Hanging): void {
    s.spin = Math.min(SIGN_SPIN_MAX, Math.max(s.spin, 0) + SIGN_KNOCK);
    this.cb.onSound?.('chain', 0.7);
    if (s.raven) this.pets.touch('cuervo');
  }

  /**
   * Una figura de fuera con agua (el pozo, la fuente), de pie en el suelo: salpica al tocarla, de
   * su píxel `from` hacia abajo.
   */
  private wet(img: PixelBuffer, x: number, z: number, from: number): void {
    const k = scaleAt(z);
    const h = (img.h - from) / k;
    const rect = { x: x - img.w / 2 / k, y: GROUND - h, w: img.w / k, h };
    this.touches.push({ react: 'agua', rect, z, outdoor: true, face: 0, turn: 0, spin: 0 });
  }

  /**
   * Dibuja algo que se mueve al tocarlo (`draw`, con `figure`) y lo apunta en `swings`: `x`,
   * `base` y `z`, los mismos de la figura. Con `into`, es otra pieza de lo mismo (la lámpara de
   * una cadena) y se mueve desde su gancho.
   */
  private swinging(
    spec: SwingSpec,
    img: PixelBuffer,
    x: number,
    base: number,
    z: number,
    draw: () => void,
    into?: SceneSwing,
    groups: Group[] = this.dual ? [this.dual.classic, this.dual.mood] : [this.world],
  ): SceneSwing {
    const before = groups.map((g) => g.children.length);
    draw();
    const k = scaleAt(z);
    const ink = inked(img);
    const top = base - (img.h - (spec.hook ?? ink.y)) / k;
    const rect: Rect = {
      x: x + (ink.x - img.w / 2) / k,
      y: base - (img.h - ink.y) / k,
      w: ink.w / k,
      h: ink.h / k,
    };
    const s: SceneSwing = into ?? {
      kind: spec.kind,
      side: spec.foot ? 1 : -1,
      len: 0,
      tilt: 0,
      spin: 0,
      tilts: [],
      shades: [],
      lamps: [],
      hookY: GROUND - (spec.foot ? base : top),
      rects: [],
      outdoor: groups[0] !== this.world,
    };
    s.rects.push({ rect, z, img, ink });
    s.len = Math.max(s.len, spec.foot ? rect.h : s.hookY - (GROUND - rect.y - rect.h));
    if (spec.deep) {
      s.deep = deepReach(s.len);
      // Dentro, rebota en la pared del fondo; lo que cuelga de ella solo viene hacia delante.
      if (!s.outdoor) s.stop = spec.deep === 'pared' ? 0 : wallStop(s.len, DEPTH - 1 - z);
    }
    groups.forEach((g, n) => {
      for (const o of g.children.slice(before[n]))
        o.traverse((m) => {
          const u = ((m as Mesh).material as ShaderMaterial | undefined)?.uniforms;
          if (!u?.uTilt) return;
          const tilt = u.uTilt.value as Vector3;
          tilt.set(0, s.hookY, 0);
          s.tilts.push(tilt);
          const amb = u.uAmbient?.value as Vector3 | undefined;
          if (s.deep && amb) s.shades.push({ u: amb, base: amb.clone() });
        });
    });
    if (!into) this.swings.push(s);
    return s;
  }

  /**
   * Lo que se mueve en un punto de la pantalla (con algo de margen, para el dedo), hacia dónde se
   * va (se aparta del dedo) y dónde se le ha dado (en el plano de corte).
   */
  private swingAt(cssX: number, cssY: number): Tapped | null {
    if (this.targets || this.raid) return null;
    // Lo de fuera que asoma por detrás de una sala no se toca a través de ella.
    const indoors = this.roomAt(cssX, cssY) !== null;
    const { camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    const x = cssX / camera.zoom;
    const y = cssY / camera.zoom;
    let best: Tapped | null = null;
    let near = Infinity;
    for (const s of this.swings)
      for (const { rect, z, img, ink } of s.rects) {
        if (s.outdoor && indoors) continue;
        const p0 = project(v, rect.x, rect.y, z);
        const p1 = project(v, rect.x + rect.w, rect.y + rect.h, z);
        if (x < p0.x - 2 || x >= p1.x + 2 || y < p0.y - 2 || y >= p1.y + 2 || z >= near) continue;
        if (s.kind === 'planta') {
          const k = scaleAt(z);
          const ix = ink.x + Math.floor(((x - p0.x) / (p1.x - p0.x)) * rect.w * k);
          const iy = ink.y + Math.floor(((y - p0.y) / (p1.y - p0.y)) * rect.h * k);
          if (!img.get(ix, iy)) continue;
        }
        near = z;
        best = { s, dir: x < (p0.x + p1.x) / 2 ? 1 : -1, x: v.px + x, y: v.py + y };
      }
    for (const touch of this.touches) {
      const { rect, z } = touch;
      if ((touch.outdoor && indoors) || z >= near) continue;
      const p0 = project(v, rect.x, rect.y, z);
      const p1 = project(v, rect.x + rect.w, rect.y + rect.h, z);
      if (x < p0.x || x >= p1.x || y < p0.y || y >= p1.y) continue;
      const u = (x - p0.x) / (p1.x - p0.x);
      const w = (y - p0.y) / (p1.y - p0.y);
      const { img } = touch;
      if (img && !img.get(Math.floor(u * img.w), Math.floor(w * img.h))) continue;
      near = z;
      best = {
        touch,
        x: v.px + x,
        y: v.py + y,
        u,
        v: w,
      };
    }
    return best;
  }

  /** Un toque a algo que se mueve: se va hacia `dir`, con su sonido (y polvo, si es un golpe). */
  private nudge(s: SceneSwing, dir: 1 | -1, x: number, y: number): void {
    // Lo que gira se va hacia el fondo (lo pegado a la pared, hacia delante). Lo demás, de lado;
    // la punta de lo colgado está por debajo del gancho: se inclina al revés.
    knock(s, s.deep ? (s.stop === 0 ? -1 : 1) : ((dir * s.side) as 1 | -1));
    if (s.kind === 'golpe') {
      this.cb.onSound?.('thud', 0.5);
      for (let i = 0; i < 4; i++) this.particles.spawn('dust', x - 3 + i * 2, y - (i % 2) * 2);
    } else if (s.kind === 'planta') {
      this.cb.onSound?.('hojas', 0.8);
      for (let i = 0; i < 5; i++)
        this.particles.spawn(
          'leaf',
          x + (Math.random() - 0.5) * 16,
          y + (Math.random() - 0.5) * 8,
          {
            max: 1.2 + Math.random(),
          },
        );
    } else if (s.kind === 'campana') this.cb.onSound?.('bell', 1);
    else if (s.kind === 'tela') this.cb.onSound?.('whoosh', 0.5);
    else this.cb.onSound?.(s.kind === 'cuelga' ? 'creak' : 'chain', 0.6);
  }

  /** Una diana de la pared: su sitio y sus tres dardos, aún sin tirar. */
  private dartboard(
    c: { img: PixelBuffer; x: number; y: number },
    r: Rect,
    back: PixelBuffer,
    ambient: Tint,
    sun: number,
  ): void {
    const texel = { x: r.w / back.w, y: r.h / back.h };
    const z = DEPTH - 1;
    // Cada dardo se dibuja con la punta en el centro y se corre con su grupo.
    const img = Prop.dart();
    const x = r.x + (c.x + c.img.w / 2 + 2) * texel.x;
    const y = r.y + (c.y + c.img.h / 2 + 0.5) * texel.y;
    const darts = Array.from({ length: 3 }, (): Dart => {
      const g = new Group();
      g.visible = false;
      this.world.add(g);
      this.figure(g, img, x, y, z - 0.5, ambient, sun, { wall: { r, back } });
      return { g, fly: 0 };
    });
    this.touches.push({
      react: 'diana',
      rect: {
        x: r.x + c.x * texel.x,
        y: r.y + c.y * texel.y,
        w: c.img.w * texel.x,
        h: c.img.h * texel.y,
      },
      z,
      outdoor: false,
      face: 0,
      turn: 0,
      spin: 0,
      darts,
      texel,
    });
  }

  /** Un dardo a la diana, más o menos adonde se apunta; con los tres clavados, se recogen antes. */
  private throwDart(o: SceneTouch, u: number, v: number): void {
    const darts = o.darts!;
    if (darts.some((d) => d.fly > 0)) return;
    if (darts.every((d) => d.g.visible)) for (const d of darts) d.g.visible = false;
    const dart = darts.find((d) => !d.g.visible)!;
    let dx = (u - 0.5) * 13 + (Math.random() - 0.5) * 3;
    let dy = (v - 0.5) * 13 + (Math.random() - 0.5) * 3;
    const far = Math.hypot(dx, dy);
    if (far > 5.5) [dx, dy] = [(dx * 5.5) / far, (dy * 5.5) / far];
    dx = Math.round(dx);
    dy = Math.round(dy);
    dart.g.position.set(dx * o.texel!.x, -dy * o.texel!.y, FLY);
    dart.g.visible = true;
    dart.fly = 1;
    // `face`: si este va al centro (se celebra al clavarse).
    o.face = Math.hypot(dx, dy) <= 1.5 ? 1 : 0;
    this.cb.onSound?.('whoosh', 0.3);
  }

  /** Lo tocado que sigue un rato: los fuegos se calman, las bolas giran y los dardos vuelan. */
  private stepTouch(o: SceneTouch, dt: number): void {
    if (o.lamp?.flare) o.lamp.flare = Math.max(0, o.lamp.flare - dt * 1.8);
    if (o.react === 'globo' && o.spin) {
      o.turn += o.spin * dt;
      o.spin *= Math.exp(-dt * 0.9);
      if (Math.abs(o.spin) < 1.2) o.spin = 0;
      this.showFace(o, ((Math.floor(o.turn) % TURNS) + TURNS) % TURNS);
    }
    for (const d of o.darts ?? []) {
      if (!d.fly) continue;
      d.fly = Math.max(0, d.fly - dt / 0.16);
      d.g.position.z = d.fly * FLY;
      if (d.fly) continue;
      this.cb.onSound?.('thud', 0.25);
      if (!o.face) continue;
      this.cb.onSound?.('cheer', 0.4);
      const { camera } = this;
      const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
      const p = project(v, o.rect.x + o.rect.w / 2, o.rect.y + o.rect.h / 2, o.z);
      for (let i = 0; i < 6; i++)
        this.particles.spawn(
          'glint',
          v.px + p.x + (Math.random() - 0.5) * 16,
          v.py + p.y + (Math.random() - 0.5) * 16,
        );
    }
  }

  /** Enseña el dibujo `i` de una pieza que tiene varios. */
  private showFace(o: SceneTouch, i: number): void {
    if (i === o.face || !o.faces) return;
    for (const m of o.faces[o.face]!) m.visible = false;
    for (const m of o.faces[i]!) m.visible = true;
    o.face = i;
  }

  /** Un toque a algo que no se balancea: cada cosa, lo suyo (ver `React`). */
  private react(o: SceneTouch, x: number, y: number, u: number, v: number): void {
    const near = (w: number) => x + (Math.random() - 0.5) * w;
    if (o.react === 'fuego') {
      this.cb.onSound?.('sparks', 0.6);
      for (let i = 0; i < 9; i++) this.particles.spawn('spark', near(8), y);
      for (let i = 0; i < 6; i++) this.particles.spawn('ember', near(12), y);
      if (o.lamp) o.lamp.flare = 1;
    } else if (o.react === 'agua') {
      this.cb.onSound?.('splash', 0.8);
      for (let i = 0; i < 12; i++) this.particles.spawn('splash', near(8), y);
    } else if (o.react === 'hierve' || o.react === 'vapor') {
      const { camera } = this;
      const view: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
      const e = o.emit!;
      const boil = o.react === 'hierve';
      this.cb.onSound?.(boil ? 'burbujas' : 'hiss', boil ? 0.8 : 0.4);
      for (let i = 0; i < 14; i++) {
        const p = project(
          view,
          e.x0 + Math.random() * (e.x1 - e.x0),
          e.y0 + Math.random() * (e.y1 - e.y0),
          e.z,
        );
        this.particles.spawn(boil && i < 11 ? 'bubble' : 'steam', view.px + p.x, view.py + p.y, {
          max: 0.5 + Math.random() * 1.1,
        });
      }
    } else if (o.react === 'barril') {
      this.cb.onSound?.('thud', 0.35);
      this.cb.onSound?.('drip', 0.8);
      const { camera } = this;
      const view: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
      const ay = view.py + project(view, o.rect.x, o.rect.y + o.rect.h, o.z).y;
      for (let i = 0; i < 5; i++)
        this.particles.spawn('paint', near(5), y - i * 3, { ay, c: i % 2 ? P.gold : P.amber });
    } else if (o.react === 'vela') {
      const out = o.face === 0;
      this.showFace(o, out ? 1 : 0);
      if (o.lamp) o.lamp.off = out;
      this.cb.onSound?.(out ? 'whoosh' : 'sparks', out ? 0.3 : 0.15);
      for (let i = 0; i < 3; i++)
        this.particles.spawn(out ? 'smoke' : 'spark', near(2), y - 2, { max: out ? 1.2 : 0.4 });
    } else if (o.react === 'globo') {
      // Gira hacia donde se empuja; cada toque, más deprisa.
      const dir = u < 0.5 ? 1 : -1;
      o.spin = Math.max(-40, Math.min(40, (o.spin * dir > 0 ? o.spin : 0) + dir * 20));
      this.cb.onSound?.('whoosh', 0.35);
    } else if (o.react === 'diana') this.throwDart(o, u, v);
    else if (this.t >= this.luteUntil) {
      this.luteUntil = this.t + 1.8;
      this.cb.onSound?.('lute', 0.8);
      for (let i = 0; i < 4; i++)
        this.particles.spawn('note', near(14), y - i * 5, { max: 1.4 + i * 0.3 });
    }
  }

  /** Lo que se mueve, un paso más: se corre con sus luces y, en las vueltas con fuerza, suena. */
  private stepSwing(s: SceneSwing, dt: number): void {
    if (!s.tilt && !s.spin) return;
    const turn = stepSwing(s, dt);
    if (s.kind === 'campana' && turn > 0.45) this.cb.onSound?.('bell', turn * 0.5);
    else if (['lampara', 'cuelga', 'letrero'].includes(s.kind) && turn > 0.4)
      this.cb.onSound?.('creak', turn * 0.4);
    if (s.deep) {
      for (const u of s.tilts) u.z = s.tilt;
      const lit = Math.max(0.7, Math.min(1.35, 1 + s.tilt * 0.9));
      for (const sh of s.shades) sh.u.copy(sh.base).multiplyScalar(lit);
      return;
    }
    for (const u of s.tilts) u.x = s.tilt;
    for (const l of s.lamps) l.dx = s.tilt * (l.glow.y - s.hookY);
  }

  /** El rótulo, como un péndulo con roce: unas oscilaciones que se apagan en unos 3 s. */
  private swingSign(s: Hanging, dt: number): void {
    if (!s.angle && !s.spin) return;
    const was = s.spin;
    // Paso a paso (a pocos fotogramas por segundo, el péndulo se desbocaría).
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      s.spin += (-SIGN_W * SIGN_W * s.angle - SIGN_DAMP * s.spin) * h;
      s.angle += s.spin * h;
    }
    // En cada vuelta con fuerza, un crujido de las cadenas.
    if (Math.sign(was) !== Math.sign(s.spin) && Math.abs(s.angle) > 0.08)
      this.cb.onSound?.('creak', Math.min(0.6, Math.abs(s.angle) * 2));
    if (Math.abs(s.angle) < 0.004 && Math.abs(s.spin) < 0.03) {
      s.angle = 0;
      s.spin = 0;
    }
    // Sobre el eje del gancho, paralelo a la fachada: la tabla va hacia atrás y hacia delante.
    for (const p of s.pivots) p.rotation.x = s.angle;
    const lit = Math.max(0.7, Math.min(1.35, 1 + s.angle * 0.9));
    for (const sh of s.shades) sh.u.copy(sh.base).multiplyScalar(lit);
  }

  private figure(
    g: Group,
    img: PixelBuffer,
    x: number,
    base: number,
    depth: number,
    ambient: Tint,
    sun: number,
    o: {
      wall?: { r: Rect; back: PixelBuffer };
      box?: boolean;
      thick?: number;
      round?: Round;
      mound?: boolean;
      mat?: Mat;
      /** Con otro `Look` (lo que se rehace aparte: las camas de los de fuera). */
      look?: Look;
    } = {},
  ): void {
    // Por duplicado (ver `dual`): la de siempre y la de luz con ambiente.
    const d = this.dual;
    if (d && g === this.world) {
      this.dual = null;
      this.figure(d.classic, img, x, base, depth, ambient, sun, o);
      this.figure(d.mood, softened(moodTuft(img)), x, base, depth, ambient, sun, o);
      this.dual = d;
      return;
    }
    const k = scaleAt(depth);
    const w = img.w / k;
    const h = img.h / k;
    const corners: Corners = [
      at(x - w / 2, base, depth),
      at(x + w / 2, base, depth),
      at(x + w / 2, base - h, depth),
      at(x - w / 2, base - h, depth),
    ];
    // Un montón: en vez de la figura plana, su cuerpo de revolución (ver `mound`).
    const m = o.mound
      ? this.mound(img, corners, x - w / 2, base - h, depth, k, ambient, sun)
      : mesh(
          quad(corners, o.look ?? this.look),
          (o.look ?? this.look).surface(img, corners, {
            ambient,
            sun,
            wrap: 0.6,
            dither: 0.03,
            bevel: true,
            outdoor: ambient === OUTDOOR,
          }),
        );
    // Con volumen, la cara y sus lados van juntos (y se anclan juntos).
    const obj = o.box || o.round ? new Group() : m;
    if (o.box || o.round) obj.add(m);
    if (o.round) this.cylinder(obj as Group, o.round, x - w / 2, base - h, depth, k, ambient, sun);
    else if (o.box)
      this.volume(obj as Group, img, x - w / 2, base - h, depth, ambient, sun, o.thick, o.mat);
    g.add(obj);
    const wall = o.wall;
    if (!wall) return;
    // El ancla: la junta de téxeles de la pared que cae junto al mueble (vista con la sala en el
    // centro). Los téxeles de la pared no miden justo un píxel (su ancho se redondea), así que
    // vale la de al lado y no la esquina de la pared.
    const { r, back } = wall;
    const tw = r.w / back.w;
    const th = r.h / back.h;
    const ex = r.x + r.w / 2;
    const ey = r.y + r.h / 2 - LIFT;
    const xl = x - w / 2;
    const yt = base - h;
    const wx = r.x + Math.round((ex + ((xl - ex) * k) / BACK - r.x) / tw) * tw;
    const wy = r.y + Math.round((ey + ((yt - ey) * k) / BACK - r.y) / th) * th;
    this.pins.push({ mesh: obj, x: xl, y: yt, k, wx, wy });
  }

  /**
   * Los lados y la parte de arriba de una figura con volumen: salen de su silueta (`faces`) y van
   * de su cara hasta la pared del fondo, como una caja. La perspectiva hace que al mover la
   * cámara se le vea el costado.
   */
  private volume(
    g: Group,
    img: PixelBuffer,
    left: number,
    top: number,
    depth: number,
    ambient: Tint,
    sun: number,
    thick?: number,
    mat?: Mat,
  ): void {
    // Hasta la pared (lo empotrado) o, con `thick`, solo ese grosor (lo suelto por la sala).
    const back = thick ? Math.min(DEPTH - 0.5, depth + thick) : DEPTH - 0.5;
    const opts = { ambient, sun, wrap: 0.6, dither: 0.03 };
    for (const { tex, corners } of costados(img, left, top, depth, back, mat))
      this.plane(g, tex, corners, opts);
  }

  /**
   * Cada mueble, a un número entero de píxeles de la pared del fondo de su sala. Por su
   * profundidad, al mover la cámara avanzan a otro paso que la pared (la perspectiva) y, al
   * redondear cada uno a su píxel por su lado, el mueble bailaba un píxel adelante y atrás contra
   * la pared. Así la distancia que da la perspectiva se redondea una sola vez y cambia de píxel
   * en píxel, siempre hacia el mismo lado.
   */
  private pin(view: View): void {
    const key = `${view.px},${view.py},${view.vw},${view.vh}`;
    if (key === this.pinnedAt) return;
    this.pinnedAt = key;
    const e = eyeOf(view);
    for (const p of this.pins) {
      if (p.axis) {
        const f = (p.axis.kp - p.k) / p.k;
        p.mesh.position.x = (p.axis.x - e.x) * f;
        p.mesh.position.y = -(p.axis.y - e.y) * f;
        continue;
      }
      const d = pinShift(view, p, p.k, p.wx, p.wy);
      p.mesh.position.x = d.x;
      p.mesh.position.y = -d.y;
    }
  }

  /**
   * Un cilindro de verdad detrás del dibujo (cubas tumbadas, barriles de pie): caras alrededor,
   * con sus duelas y aros, que la luz sombrea según hacia dónde miran. Al mover la cámara se ve
   * el cuerpo redondo; el dibujo sigue delante (la tapa o el frente pintados).
   */
  private cylinder(
    g: Group,
    c: Round,
    left: number,
    top: number,
    depth: number,
    k: number,
    ambient: Tint,
    sun: number,
  ): void {
    const K = 16;
    const R = c.r / k;
    const cx = left + c.cx / k;
    const cy = top + c.cy / k;
    const opts = { ambient, sun, wrap: 0.35, dither: 0.03 };
    // Duelas (una clara y otra oscura) y aros, a lo largo del eje.
    const staves = (i: number, n: number, hoops: number[]) => {
      const t = new PixelBuffer(2, n);
      for (let j = 0; j < n; j++) {
        const u = j / Math.max(1, n - 1);
        const hoop = hoops.some((hp) => Math.abs(u - hp) < 0.6 / n + 0.02);
        const col = hoop ? c.hoop : i % 2 ? c.dark : c.wood;
        t.set(0, j, col);
        t.set(1, j, hoop ? c.hoop : c.dark);
      }
      return t;
    };
    if (c.axis === 'fondo') {
      const z0 = depth + 0.3;
      const z1 = depth + c.len;
      const n = Math.max(6, Math.round(c.len));
      const P = (a: number) => [cx + R * Math.cos(a), cy - R * Math.sin(a)] as const;
      for (let i = 0; i < K; i++) {
        const [x0, y0] = P((i / K) * Math.PI * 2);
        const [x1, y1] = P(((i + 1) / K) * Math.PI * 2);
        this.plane(
          g,
          staves(i, n, [0.12, 0.88]),
          [at(x1, y1, z0), at(x0, y0, z0), at(x0, y0, z1), at(x1, y1, z1)],
          opts,
        );
      }
      return;
    }
    // De pie: el frente toca el dibujo; el centro, un radio más al fondo.
    const zc = depth + R + 0.3;
    const yt = cy - c.len / 2 / k;
    const yb = cy + c.len / 2 / k;
    const n = Math.max(6, Math.round(c.len));
    const P = (a: number) => [cx + R * Math.cos(a), zc + R * Math.sin(a)] as const;
    for (let i = 0; i < K; i++) {
      const [x0, z0] = P((i / K) * Math.PI * 2);
      const [x1, z1] = P(((i + 1) / K) * Math.PI * 2);
      this.plane(
        g,
        staves(i, n, [0.2, 0.75]),
        [at(x0, yb, z0), at(x1, yb, z1), at(x1, yt, z1), at(x0, yt, z0)],
        opts,
      );
    }
    // La tapa de arriba: un redondel de madera con su borde.
    const s = Math.max(4, Math.round(c.r * 2));
    const lid = new PixelBuffer(s, s);
    lid.ellipse(s / 2, s / 2, s / 2, s / 2, c.dark);
    lid.ellipse(s / 2, s / 2, s / 2 - 1, s / 2 - 1, c.wood);
    this.plane(
      g,
      lid,
      [
        at(cx - R, yt, zc - R),
        at(cx + R, yt, zc - R),
        at(cx + R, yt, zc + R),
        at(cx - R, yt, zc + R),
      ],
      opts,
    );
  }

  /**
   * Un montón de verdad: cada fila del dibujo es un aro (de su ancho, con su centro) alrededor de
   * un eje vertical, aplastado en profundidad para no llegar a la pared. La mitad de delante
   * lleva el dibujo tal cual, visto de frente (así de frente se ve igual que la figura plana); la
   * de atrás, el mismo oro algo más oscuro (es lo que asoma por arriba y por los lados).
   */
  private mound(
    img: PixelBuffer,
    corners: Corners,
    left: number,
    top: number,
    depth: number,
    k: number,
    ambient: Tint,
    sun: number,
  ): Group {
    const K = 14;
    const rows: { c: number; r: number }[] = [];
    let t0 = img.h;
    for (let y = 0; y < img.h; y++) {
      let x0 = -1;
      let x1 = -1;
      for (let x = 0; x < img.w; x++)
        if (img.get(x, y)) {
          if (x0 < 0) x0 = x;
          x1 = x + 1;
        }
      if (x0 >= 0) t0 = Math.min(t0, y);
      rows.push(x0 < 0 ? { c: img.w / 2, r: 0 } : { c: (x0 + x1) / 2, r: (x1 - x0) / 2 });
    }
    const rMax = Math.max(1, ...rows.map((r) => r.r));
    // Lo hondo: casi como ancho, pero sin pasar de la pared del fondo.
    const rz = Math.min((rMax * 0.6) / k, (DEPTH - 0.5 - depth) / 2);
    const zc = depth + rz;
    const g = new Group();
    const half = (front: boolean, tex: PixelBuffer) => {
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      // Las juntas entre filas: la de arriba de la primera fila sale en punta.
      for (let b = t0; b <= img.h; b++) {
        const row = rows[Math.min(img.h - 1, b)]!;
        const up = rows[Math.max(t0, b - 1)]!;
        const r = b === t0 ? row.r * 0.4 : Math.max(row.r, up.r);
        const c = b === t0 ? row.c : (row.c + up.c) / 2;
        for (let i = 0; i <= K; i++) {
          // De la izquierda a la derecha, por delante o por detrás.
          const a = Math.PI * (1 - i / K);
          const px = c + r * Math.cos(a);
          const dz = (r / rMax) * rz * Math.sin(a);
          pos.push(left + px / k, top + b / k, front ? zc - dz : zc + dz);
          // El color, un poco hacia dentro del borde: el contorno del dibujo no se estira por
          // el costado (de frente apenas se nota).
          const tx = c + Math.max(0, r - 0.7) * Math.cos(a);
          uv.push(Math.max(0, Math.min(1, tx / img.w)), 1 - b / img.h);
        }
      }
      const n = K + 1;
      for (let b = 0; b < img.h - t0; b++)
        for (let i = 0; i < K; i++) {
          const p = b * n + i;
          idx.push(p, p + n, p + 1, p + 1, p + n, p + n + 1);
        }
      const geo = new BufferGeometry();
      geo.setAttribute(
        'position',
        new Float32BufferAttribute(
          pos.map((v, j) => (j % 3 === 1 ? GROUND - v : j % 3 === 2 ? -v : v)),
          3,
        ),
      );
      geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      const m = this.look.surface(tex, corners, {
        ambient,
        sun,
        wrap: 0.6,
        dither: 0.03,
        side: DoubleSide,
      });
      g.add(mesh(this.look.own(geo), m));
    };
    half(true, img);
    const dark = img.clone();
    dark.map((c) => (c ? rgba(darker(toHex(c), 1)) : 0));
    half(false, dark);
    return g;
  }

  /**
   * El suelo de la galería del salón (ver `galeria.ts`), en 3D: por encima (las tablas), por
   * debajo (las viguetas, en sombra) y el extremo de la escalera; el canto de delante es una
   * figura. Con la de caracol, también sus peldaños (cada uno a su fondo, así quien sube pasa
   * por delante y por detrás del eje), los barrotes y el pasamanos.
   */
  private gallery(g: Gallery, r: Rect, ambient: Tint, sun: number): void {
    const x0 = r.x;
    const x1 = r.x + g.x1;
    const floor = r.y + r.h;
    const top = floor - PITCH;
    const under = top + DECK;
    const rows = Math.round((DEPTH - EDGE) / 2);
    const w = Math.round(g.x1);
    const shade = [ambient[0] * 0.5, ambient[1] * 0.5, ambient[2] * 0.5] as const;
    this.plane(
      this.world,
      deckTop(w, rows),
      [at(x0, top, EDGE), at(x1, top, EDGE), at(x1, top, DEPTH), at(x0, top, DEPTH)],
      { ambient, sun, dither: 0 },
    );
    this.plane(
      this.world,
      deckUnder(w, rows),
      [at(x0, under, DEPTH), at(x1, under, DEPTH), at(x1, under, EDGE), at(x0, under, EDGE)],
      { ambient: shade, sun: sun * 0.4, dither: 0 },
    );
    this.plane(
      this.world,
      deckEnd(rows, DECK),
      [at(x1, under, EDGE), at(x1, under, DEPTH), at(x1, top, DEPTH), at(x1, top, EDGE)],
      { ambient, sun: sun * 0.8, dither: 0 },
    );
    // La escalera de caracol: cada peldaño, con su tramo de zanca y de pasamanos, es un dibujo a
    // su fondo (ver `spiralPiece`); el eje es una figura con volumen (en `galleryThings`). Cada
    // peldaño se ancla al eje: al mover la cámara, su arranque sigue pegado a él aunque vaya a
    // otro fondo (si no, la perspectiva los despegaba).
    const ax = r.x + g.axis.x;
    const kp = scaleAt(g.axis.z);
    const groups = this.dual ? [this.dual.classic, this.dual.mood] : [this.world];
    for (let i = 1; i < GAL_STEPS; i++) {
      const p = spiralPiece(i, g.x1 - g.axis.x);
      const k = scaleAt(p.z);
      const x = ax + (p.img.w / 2 - p.ox) / k;
      const base = floor - p.h + (p.img.h - p.oy) / k;
      const before = groups.map((gr) => gr.children.length);
      this.figure(this.world, p.img, x, base, p.z, ambient, sun);
      const axis = { x: ax, y: floor - p.h, kp };
      groups.forEach((gr, n) => {
        for (const mesh of gr.children.slice(before[n]))
          this.pins.push({ mesh, x: 0, y: 0, k, wx: 0, wy: 0, axis });
      });
    }
  }

  /**
   * El suelo de la pasarela del recibidor de dos alturas (ver `pasarela.ts`), en 3D: por encima
   * y por debajo, de pared a pared (sus extremos dan a las puertas de los lados).
   */
  private walkway(r: Rect, ambient: Tint, sun: number): void {
    const x0 = r.x;
    const x1 = r.x + r.w;
    const top = r.y + r.h - PITCH;
    const under = top + DECK;
    const rows = Math.round((WALK_Z1 - WALK_Z0) / 2);
    const w = Math.round(r.w);
    const shade = [ambient[0] * 0.5, ambient[1] * 0.5, ambient[2] * 0.5] as const;
    this.plane(
      this.world,
      memo(`pasarela:${w}:${rows}`, () => deckTop(w, rows)),
      [at(x0, top, WALK_Z0), at(x1, top, WALK_Z0), at(x1, top, WALK_Z1), at(x0, top, WALK_Z1)],
      { ambient, sun, dither: 0 },
    );
    this.plane(
      this.world,
      memo(`pasarela-bajo:${w}:${rows}`, () => deckUnder(w, rows)),
      [
        at(x0, under, WALK_Z1),
        at(x1, under, WALK_Z1),
        at(x1, under, WALK_Z0),
        at(x0, under, WALK_Z0),
      ],
      { ambient: shade, sun: sun * 0.4, dither: 0 },
    );
  }

  /**
   * El balcón del recibidor de dos alturas, fuera, delante de su puerta (en el muro de la
   * izquierda, a la altura de la planta de arriba): el suelo, que vuela sobre el patio, su canto,
   * la barandilla (delante y en la punta) y las ménsulas que lo sujetan contra el muro (`xw`). `yb`: su suelo.
   */
  private balcony(g: Group, xw: number, yb: number): void {
    const xa = xw - BALC_OUT;
    const under = yb + DECK;
    const rows = Math.round((BALC_Z1 - BALC_Z0) / 2);
    const o = { ambient: OUTDOOR, sun: 1, dither: 0 };
    this.plane(
      g,
      memo(`balcon:${rows}`, () => deckTop(BALC_OUT, rows)),
      [at(xa, yb, BALC_Z0), at(xw, yb, BALC_Z0), at(xw, yb, BALC_Z1), at(xa, yb, BALC_Z1)],
      o,
    );
    this.plane(
      g,
      memo(`balcon-bajo:${rows}`, () => deckUnder(BALC_OUT, rows)),
      [
        at(xa, under, BALC_Z1),
        at(xw, under, BALC_Z1),
        at(xw, under, BALC_Z0),
        at(xa, under, BALC_Z0),
      ],
      {
        ...o,
        ambient: [OUTDOOR[0] * 0.55, OUTDOOR[1] * 0.55, OUTDOOR[2] * 0.55] as const,
        sun: 0.4,
      },
    );
    this.plane(
      g,
      memo(`balcon-punta:${rows}`, () => deckEnd(rows, DECK)),
      [at(xa, under, BALC_Z1), at(xa, under, BALC_Z0), at(xa, yb, BALC_Z0), at(xa, yb, BALC_Z1)],
      o,
    );
    // La barandilla del extremo, a lo largo del fondo (con sus huecos: se ve el patio).
    const end = memo(`balcon-baranda:${BALC_Z1 - BALC_Z0}`, () => balconyEnd(BALC_Z1 - BALC_Z0));
    const rh = end.h;
    this.plane(
      g,
      end,
      [
        at(xa, yb, BALC_Z1),
        at(xa, yb, BALC_Z0),
        at(xa, yb - rh, BALC_Z0),
        at(xa, yb - rh, BALC_Z1),
      ],
      { ...o, side: DoubleSide },
    );
    const mid = (xa + xw) / 2;
    const kf = scaleAt(BALC_Z0);
    const fa = memo(`balcon-canto`, () => fascia(Math.round(BALC_OUT * kf), Math.round(DECK * kf)));
    this.figure(g, fa, mid, under + 3 / kf, BALC_Z0, OUTDOOR, 1, { mat: 'madera' });
    // Las barandillas de los lados: la de delante y la de detrás (contra el fondo del patio).
    for (const z of [BALC_Z0 + 1, BALC_Z1 - 1]) {
      const n = Math.round(BALC_OUT * scaleAt(z));
      this.figure(
        g,
        memo(`balcon-baranda:${n}`, () => railing(n)),
        mid,
        yb,
        z,
        OUTDOOR,
        1,
      );
    }
    const br = memo('balcon-mensula', bracket);
    for (const z of [BALC_Z0 + 2, BALC_Z1 - 2])
      this.figure(g, br, xw - br.w / 2 / scaleAt(z), under + br.h / scaleAt(z), z, OUTDOOR, 1);
  }

  private plane(
    g: Group,
    img: PixelBuffer,
    corners: Corners,
    o: {
      ambient: Tint;
      sun: number;
      wrap?: number;
      dither?: number;
      repeat?: number;
      side?: typeof DoubleSide;
    },
    /** Si se da, se le añaden los materiales hechos (con la luz con ambiente, son dos). */
    out?: { mat: ShaderMaterial; mood: boolean }[],
  ): ShaderMaterial {
    const d = this.dual;
    if (d && g === this.world) {
      this.dual = null;
      const soft = this.plane(d.mood, softened(moodGround(img), false), corners, o);
      const m = this.plane(d.classic, img, corners, o);
      this.dual = d;
      out?.push({ mat: soft, mood: true }, { mat: m, mood: false });
      return m;
    }
    const m = this.look.surface(img, corners, { ...o, outdoor: o.ambient === OUTDOOR });
    g.add(mesh(quad(corners, this.look), m));
    out?.push({ mat: m, mood: false });
    return m;
  }

  // ---------- Simulación y dibujo ----------

  private update(dt: number): void {
    this.t += dt;
    let paso = dt;
    // En el asalto, el peso de los golpes para a todos un instante (`RaidShow.paso`).
    if (this.raid && !this.raidHold) {
      this.raid.auto = this.raidAuto;
      paso = this.raid.paso(dt, this.raidSpeed);
    }
    // Se acaba la vista previa de un color: vuelve al de verdad, fundiéndose.
    if (this.preview && this.t > this.preview.until && !this.afterDraw)
      this.snapFade(() => (this.preview = null));
    // De noche (el asalto) todo va a su ritmo; de día, la gente sigue al reloj.
    // En el asalto en directo, mientras se arrastra a alguien, todo va a cámara lenta.
    const slow = this.night && this.drag?.moved && this.liveRaid ? RAID_SLOW : 1;
    // Se avisa al entrar y al salir (la interfaz oscurece los bordes y apaga el sonido).
    if (slow < 1 !== this.slowed) {
      this.slowed = slow < 1;
      this.cb.onSlow?.(this.slowed);
    }
    const w = this.night ? paso * slow : dt * this.pace;
    this.wt += w;
    this.swingDoors(w);
    if (this.night) this.raidStep(paso * slow);
    if (this.night) {
      const p = this.nightP();
      // A negro (sin asalto): quien no ha llegado a la cama se acuesta ahora, sin que se vea.
      if (p >= 0.35 && !this.night.out && !this.raidPlan && !this.raid) {
        this.night.out = true;
        this.crowd.lightsOut();
      }
      if (p >= 0.85 && this.night.done) {
        const done = this.night.done;
        this.night.done = null;
        done();
      }
      if (p >= 1.8) {
        this.night = null;
        this.dayStart = this.t;
      }
    }
    // A la cama: al atardecer van andando y de noche ya están acostados.
    const tod = this.clockTod ?? Math.min(1, (this.t - this.dayStart) / DAY_LENGTH);
    // La jornada acaba a la misma hora que en el núcleo (`WORK_END`): ahí se van a dormir.
    this.crowd.setNight(
      this.night && this.nightP() < 1.6 ? 'night' : tod > WORK_END ? 'dusk' : 'day',
    );
    this.crowd.setClock(this.night ? 1 : tod);
    // A x4 un fotograma son muchos pasos: se anda en trozos para no saltarse las esquinas.
    const parts = Math.max(1, Math.ceil(w / 0.05));
    const ahora = performance.now();
    if (ahora - this.traido > TRAE_CADA) {
      this.traido = ahora;
      this.crowd.trae();
    }
    for (let i = 1; i <= parts; i++) this.crowd.update(w / parts, this.wt - w + (w * i) / parts);
    this.pets.update(w, this.wt);
    this.roble.update(dt);
    this.palomar.update(dt, this.crowd.arriba(), this.wt, this.pets.carbonFuera, this.calm);
    // La siesta y las cabezadas de noche de los de guardia (la misma cuenta que el núcleo, por
    // puesto): cabecean en su taburete o, en la cámara, quietos de pie.
    // (Los de la cámara no llevan `guard`, que es el de la puerta: se miran por `sentry`.)
    const guards = this.model?.heroes.filter((h) => h.sentry && h.status === 'ok') ?? [];
    const post = (vault: boolean) =>
      guards
        .filter((h) => !h.balcon && !!h.vault === vault)
        .map((h) => ({ id: h.id, ...h.sentry! }));
    const day = this.model?.clock?.day ?? 0;
    const part = this.clockTod ?? 0;
    this.crowd.nappers = new Set([
      ...nappers(post(false), part, day),
      ...nappers(post(true), part, day),
    ]);
    this.incidents.update(w, this.wt);
    this.edgePan(dt);
    this.stepWind(dt);
    this.stepStorm(dt);
    for (const s of this.signs) this.swingSign(s, dt);
    for (const s of this.swings) this.stepSwing(s, dt);
    for (const o of this.touches) this.stepTouch(o, dt);
    if (this.marker && this.t > this.marker.until) this.marker = null;
    this.stepBye();
    this.stepFollow();
    this.camera.update(dt);
    this.puffs(w);
    this.dripPaint(w);
    this.shineLegends(w);
    // Las gotas de la gotera (y las de pintura) salpican al caer.
    this.particles.update(w, this.t, (p) => {
      if (p.kind !== 'drip' && p.kind !== 'paint') return;
      for (let i = 0; i < 3; i++) this.particles.spawn('splash', p.x, p.y - 1, { c: p.c });
    });
  }

  /**
   * Chimeneas sobre el tejado: encima del hogar del salón y de la cocina (si están en uso), cada
   * una en la vertiente que tenga encima.
   */
  private chimneys(L: RoomsLayout): void {
    this.smokeAt = [];
    const runs = roofRuns(L);
    for (const { room, rect } of L.rooms) {
      if (room.level < 1 || (room.type !== 'salon' && room.type !== 'cocina')) continue;
      const r = interior(rect);
      const x = room.type === 'salon' ? r.x + r.w - HEARTH_RIGHT : r.x + r.w * 0.3;
      const run = runs.find((u) => x > u.x0 + 8 && x < u.x1 - 8);
      if (!run) continue;
      const roof = run.base - roofLift(runs, x, run.base);
      const img = Prop.chimneyStack();
      const k = scaleAt(CHIMNEY_Z);
      // Hundida un poco en el tejado: lo de debajo lo tapa el hastial.
      const base = roof + 10;
      this.figure(this.world, img, x, base, CHIMNEY_Z, OUTDOOR, 1);
      this.smokeAt.push({ x, y: base - img.h / k });
    }
  }

  /** Humo de las chimeneas: más seguido de noche, cuando se enciende más el fuego. */
  private puffs(dt: number): void {
    // Los talleres con trabajo: brasas que suben de la fragua; desmontando, chispas en el banco.
    for (const c of this.crafted.values()) {
      if (c.stalled) continue;
      const forge = this.spotOf(c.room, 'fuelle');
      if (forge && Math.random() < 5 * dt) {
        const p = this.onProp(forge, 0.35 + Math.random() * 0.3, 0.55);
        this.particles.spawn('ember', p.x, p.y);
      }
      const bench = c.undo ? this.benchOf(c.room) : undefined;
      if (bench && Math.random() < 2 * dt) {
        const p = this.onProp(bench, 0.3 + Math.random() * 0.4, 0.2);
        for (let i = 0; i < 3; i++) this.particles.spawn('spark', p.x, p.y);
      }
    }
    // Recién contratado: destellos y unas monedas que saltan sobre él, en la barra.
    for (const id of this.crowd.hired.splice(0)) {
      const w = this.crowd.where(id);
      if (!w) continue;
      for (let i = 0; i < 10; i++)
        this.particles.spawn(
          'glint',
          w.x + (Math.random() - 0.5) * 18,
          w.y - 6 - Math.random() * 22,
          {
            max: 0.5 + Math.random() * 0.6,
          },
        );
      for (let i = 0; i < 5; i++) this.particles.spawn('coin', w.x, w.y - 26);
      this.cb.onSound?.('coin', 0.4);
    }
    // Los golpes de la gente: martillazo (chispas), temple (vapor), tijeretazo (hilachas), tinte
    // y caldero (burbujas y vapor), la gota del alambique (destello); con su sonido si se ven.
    for (const h of this.crowd.hits.splice(0)) {
      const room = this.layout?.todas.find(
        (r) => r.rect.x <= h.x && h.x <= r.rect.x + r.rect.w && floorY(r.room.floor) === h.y,
      )?.room.id;
      const at = HIT_AT[h.kind];
      const spot = room ? this.spotOf(room, at.poi) : undefined;
      if (!spot) continue;
      const p = this.onProp(spot, 0.5, at.v);
      const spread = (k: PKind, n: number, w: number) => {
        for (let i = 0; i < n; i++) this.particles.spawn(k, p.x + (Math.random() - 0.5) * w, p.y);
      };
      if (h.kind === 'martillo') spread('spark', 9, 0);
      else if (h.kind === 'temple') spread('steam', 14, 10);
      else if (h.kind === 'tijera') spread('dust', 3, 6);
      else if (h.kind === 'tinte' || h.kind === 'remover') {
        spread('bubble', 3, 12);
        spread('steam', 5, 12);
      } else this.particles.spawn('glint', p.x, p.y, { max: 0.6 });
      const c = this.camera;
      if (at.sound && p.x > c.px && p.x < c.px + c.vw && p.y > c.py && p.y < c.py + c.vh)
        this.cb.onSound?.(at.sound, 0.35);
    }
    // Lo que sueltan los muebles: cada uno a su ritmo, en un punto al azar de su zona.
    if (this.emitters.length) {
      const c = this.camera;
      const view: View = { px: c.px, py: c.py, vw: c.vw, vh: c.vh };
      for (const e of this.emitters) {
        if (Math.random() > e.rate * dt) continue;
        if (e.x1 < view.px - 20 || e.x0 > view.px + view.vw + 20) continue;
        const p = project(
          view,
          e.x0 + Math.random() * (e.x1 - e.x0),
          e.y0 + Math.random() * (e.y1 - e.y0),
          e.z,
        );
        this.particles.spawn(e.kind, view.px + p.x, view.py + p.y);
      }
    }
    // Motas de polvo que bajan despacio por el rayo de luz de las salas rotas.
    this.dustT -= dt;
    if (this.dustT <= 0 && this.shafts.length) {
      this.dustT = 0.35;
      const c = this.camera;
      const view: View = { px: c.px, py: c.py, vw: c.vw, vh: c.vh };
      for (const s of this.shafts) {
        const y = s.y0 + 8 + Math.random() * (s.y1 - s.y0 - 16);
        const p = project(view, s.x + (Math.random() - 0.5) * 14, y, s.z);
        this.particles.spawn('dust', view.px + p.x, view.py + p.y, { max: 3, vy: 2, vx: 0.6 });
      }
    }
    // Una cruz roja que sube, de vez en cuando, sobre cada herido acostado.
    this.crossT -= dt;
    if (this.crossT <= 0) {
      this.crossT = 2.6;
      // (Las partículas se pintan sin perspectiva: se pasa el punto de la cama a la vista.)
      const c = this.camera;
      const view: View = { px: c.px, py: c.py, vw: c.vw, vh: c.vh };
      for (const p of this.crowd.injured()) {
        const s = project(view, p.x, p.y, p.z);
        this.particles.spawn('cross', view.px + s.x - 3, view.py + s.y - 10);
      }
    }
    this.dreamFx(dt);
    this.wearyFx();
    if (!this.smokeAt.length) return;
    this.smokeT -= dt;
    if (this.smokeT > 0) return;
    // Con nieve (hace frío: el fuego de dentro, más vivo), el humo sale más espeso.
    const cold = this.moodLight ? Math.max(this.wx.snow, this.snowCover * 0.6) : 0;
    this.smokeT = (this.night ? 0.12 : 0.25) * (0.7 + Math.random() * 0.6) * (1 - 0.5 * cold);
    for (const p of this.smokeAt) {
      this.particles.spawn('chimney', p.x + (Math.random() - 0.5) * 3, p.y - 1);
      if (cold > 0.3) this.particles.spawn('chimney', p.x + (Math.random() - 0.5) * 6, p.y - 3);
    }
  }

  /**
   * Los de guardia agotados: su nubecilla gris (`weary`) va pegada encima de la cabeza mientras
   * les dure; al descansar, se apaga tramada.
   */
  private wearyFx(): void {
    const c = this.camera;
    const view: View = { px: c.px, py: c.py, vw: c.vw, vh: c.vh };
    const seen = new Set<string>();
    for (const g of this.crowd.weary()) {
      seen.add(g.id);
      let p = this.wearyAt.get(g.id);
      // (También si se ha vaciado la lista de partículas: la vieja ya no se pinta.)
      if (!p || p.life <= 0 || !this.particles.list.includes(p)) {
        const n = this.particles.list.length;
        this.particles.spawn('weary', 0, 0);
        p = this.particles.list.length > n ? this.particles.list[n] : undefined;
        if (!p) continue;
        this.wearyAt.set(g.id, p);
      }
      // (Las partículas se pintan sin perspectiva: se pasa el punto de la cabeza a la vista.)
      const s = project(view, g.x, g.y, g.z);
      // Algo por encima y a la izquierda (a la derecha le salen las «zzz» cuando cabecea).
      p.x = view.px + s.x - 6;
      p.y = view.py + s.y - 9;
      p.life = Math.max(p.life, WEARY_OUT + 0.01);
    }
    for (const [id, p] of this.wearyAt)
      if (!seen.has(id)) {
        p.life = Math.min(p.life, WEARY_OUT);
        this.wearyAt.delete(id);
      }
  }

  /**
   * La pesadilla: una nubecilla oscura sube de quien da vueltas en la cama; al llevarle el trago,
   * la jarra aparece sobre la cama y baja a sus manos (deshaciendo la nube), y luego, «zzz».
   */
  private dreamFx(dt: number): void {
    const nm = this.crowd.nightmare();
    if (!nm) {
      this.mugOn = false;
      this.mugGone = false;
      return;
    }
    const c = this.camera;
    const view: View = { px: c.px, py: c.py, vw: c.vw, vh: c.vh };
    const s = project(view, nm.x, nm.y, nm.z);
    const x = view.px + s.x;
    const y = view.py + s.y;
    if (nm.state === 'drink') {
      // La jarra del fotograma al pecho, en pantalla: la que baja flotando acaba justo ahí y
      // allí se la coge (desde entonces, la lleva el dibujo).
      const m = project(view, nm.mug.x, nm.mug.y, nm.z);
      const mx = view.px + m.x;
      const my = view.py + m.y;
      if (!this.mugOn) {
        this.mugOn = true;
        const left = MUG_LANDS - nm.since;
        const drop = 12;
        if (left > 0.1)
          this.particles.spawn('mug', mx - 3.5, my - drop, { vy: drop / left, ay: my, max: left });
        for (let i = 0; i < 4; i++)
          this.particles.spawn('puff', x - 6 + i * 3, y - 11 - (i % 2) * 2);
        this.dreamT = DRINK_TIME;
      }
      // Al acabar el trago, la jarra se deshace en una nubecilla.
      if (!this.mugGone && nm.since >= MUG_GONE) {
        this.mugGone = true;
        for (let i = 0; i < 3; i++) this.particles.spawn('puff', mx - 3 + i * 3, my + 1 - (i % 2));
      }
    } else {
      this.mugOn = false;
      this.mugGone = false;
    }
    this.dreamT -= dt;
    if (this.dreamT > 0) return;
    // Mientras no se le lleve el trago, siempre con su nube (también entre una vuelta y otra).
    if (!this.crowd.nightmareEased()) {
      this.dreamT = 1.1;
      this.particles.spawn('gloom', x - 4, y - 13);
    } else if (nm.state === 'calm') {
      this.dreamT = 2.4;
      this.particles.spawn('zzz', x + 2, y - 8);
    }
  }

  /** El asalto: empieza a oscuras, la cámara sigue a los bandidos y, al acabar, sigue la noche. */
  private raidStep(dt: number): void {
    const n = this.night!;
    const dark = this.t - n.start >= 0.35 * n.dur;
    if (this.raidPlan && dark && this.layout) {
      this.crowd.setScripted(true);
      // (En los planes de la v2) los de fuera huyen o se esconden: nadie pasa por detrás.
      if ((this.raidPlan.engine ?? 1) >= 2)
        this.crowd.asustar(new Set(Object.keys(this.raidPlan.start)));
      this.raid = new RaidShow(
        this.raidPlan,
        this.layout,
        this.crowd,
        {
          burst: (kind, x, y, k) => {
            for (let i = 0; i < k; i++)
              this.particles.spawn(
                kind,
                x + (Math.random() - 0.5) * 8,
                y + (Math.random() - 0.5) * 6,
              );
          },
          sound: (name, v) => this.cb.onSound?.(name, v ?? 1),
        },
        this.raidLive,
      );
      this.raidPlan = null;
      this.raidLive = null;
      this.raidFollow = true;
      this.raidChosen = null;
      // Con asalto no se acuesta a nadie de golpe (ni al acabar): cada uno va a lo suyo andando.
      n.out = true;
      this.raidZoom = this.zoomAnim?.to ?? this.camera.zoom;
      const z = crispNear(Math.min(6, Math.max(3, Math.floor(this.camera.zoom) + 1)));
      if (this.cssW && z !== this.camera.zoom) this.zoomTo(z);
    }
    const raid = this.raid;
    if (!raid) return;
    // Sigue corriendo aunque haya acabado: los números y los efectos acaban de subir y apagarse.
    raid.chosen = this.raidChosen;
    raid.update(this.raidHold ? 0 : dt * (raid.enLineas ? 1 : this.raidSpeed));
    if (!raid.done) {
      const f = raid.focus();
      if (f && this.raidFollow && !this.pointers.size) this.camera.centerOn(f.x, f.y);
      return;
    }
    // Se acabó: sigue de noche un rato (se ve cómo ha acabado) y luego amanece poco a poco.
    if (n.hold === Infinity) n.hold = Math.max(0, this.t - n.start - 0.5 * n.dur) + RAID_AFTER;
    if (this.nightP() >= 0.85) {
      this.crowd.setScripted(false);
      // Repelido: los que lo han defendido y siguen en pie lo celebran donde están.
      const won = raid.live ? raid.live.result?.escaped === 0 : this.raidWon;
      if (won) {
        this.crowd.cheerHere(raid.defenders());
        this.cb.onSound?.('cheer');
      }
      this.raidWon = undefined;
      this.raid = null;
      this.crowd.elegido = null;
      if (this.raidZoom !== null && this.cssW) this.zoomTo(this.raidZoom);
      this.raidZoom = null;
    }
  }

  /** El temblor de los golpes del asalto y el acercamiento del último, sobre el lienzo. */
  private sacude(): void {
    const v = this.raid?.vista;
    const css =
      v && (v.zoom > 1.001 || v.x || v.y)
        ? `translate(${v.x.toFixed(1)}px, ${v.y.toFixed(1)}px) scale(${v.zoom.toFixed(3)})`
        : '';
    if (css !== this.sacudida) this.canvas.style.transform = this.sacudida = css;
  }
  private sacudida = '';

  private draw(): void {
    if (!this.layout || !this.camera.vw) return;
    this.sacude();
    const { camera } = this;
    const view: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    const t = this.t;
    const dl = this.daylight();
    const nl = this.nightLight();
    const wx = this.stepWeather(dl);
    // Lo tapado que está el sol: con el cielo cubierto o con niebla, luz plana, sin rayos ni sombra.
    const hide = Math.max(smooth(Math.max(0, Math.min(1, (wx.cloud - 0.5) / 0.45))), wx.fog * 0.9);

    // Cámara: el ojo delante del corte y el encuadre justo de la vista.
    const e = eyeOf(view);
    this.cam3.position.set(e.x, GROUND - e.y, EYE);
    this.pin(view);
    const f = frustum(view, NEAR);
    this.cam3.projectionMatrix.makePerspective(f.left, f.right, f.top, f.bottom, NEAR, FAR);
    this.cam3.projectionMatrixInverse.copy(this.cam3.projectionMatrix).invert();

    // Luz del día (o de la luna) y los focos más cercanos a la vista.
    const s = this.look.shared;
    const moon = 1 - dl.day;
    s.uDaylight.value.set(
      0.78 * dl.day + 0.3 * dl.dusk + 0.16 * moon + 0.22 * nl.warm,
      0.76 * dl.day + 0.12 * dl.dusk + 0.18 * moon + 0.12 * nl.warm,
      0.72 * dl.day + 0.32 * moon * (1 - 0.4 * nl.dark),
    );
    // Bajo las nubes, la luz más apagada y fría.
    // Con lluvia, más aún (y algo más azul).
    const wet = wx.rain;
    s.uDaylight.value.multiply(
      new Vector3(
        (1 - 0.2 * hide) * (1 - 0.32 * wet),
        (1 - 0.16 * hide) * (1 - 0.3 * wet),
        (1 - 0.08 * hide) * (1 - 0.24 * wet),
      ),
    );
    // La nieve en el suelo devuelve luz: algo más claro y frío.
    if (this.snowCover > 0.01)
      s.uDaylight.value.multiply(
        new Vector3(1 + 0.08 * this.snowCover, 1 + 0.1 * this.snowCover, 1 + 0.16 * this.snowCover),
      );
    this.shared.uSunHide.value = hide;
    // El destello del relámpago: una luz blanca y lila que lo baña todo un instante.
    const fk = this.flashK();
    if (fk > 0) s.uDaylight.value.add(new Vector3(0.6 * fk, 0.6 * fk, 0.8 * fk));
    const boost =
      (window as unknown as { __lampK?: number }).__lampK ?? (this.moodLight ? MOOD_LAMPS : 1);
    const lampK = (0.3 + 0.7 * (1 - dl.day)) * boost;
    const fireK = (0.6 + 0.4 * (1 - dl.day)) * boost;
    // La luz de las ventanas (luz con ambiente): llena de día, algo menos al atardecer, nada de
    // noche; su color, el del día (más dorado al atardecer).
    // Con nublado, la luz de las ventanas baja y se enfría; los rayos de sol se apagan.
    // Con un relámpago, las ventanas se encienden de blanco un instante (también de noche).
    const sunLampK = this.moodLight
      ? Math.max(Math.max(dl.day, dl.dusk * 0.8) * (1 - 0.6 * hide), fk * 1.1)
      : 0;
    const beamK = sunLampK * (1 - hide) * (1 - hide);
    const cool = Math.max(hide, fk);
    const sunC = [
      1 - 0.12 * cool,
      (0.88 - 0.3 * dl.dusk) * (1 - cool) + 0.9 * cool,
      (0.7 - 0.38 * dl.dusk) * (1 - cool) + 0.98 * cool,
    ] as const;
    // Las luces de noche de fuera (luz con ambiente): se encienden al oscurecer, y con niebla.
    const nightK = this.moodLight
      ? Math.max(0, Math.min(1, Math.max(1 - dl.day * 1.4 - dl.dusk * 0.5, wx.fog * 0.85)))
      : 0;
    // Los rayos de sol de las ventanas: se inclinan al contrario del sol y toman su color.
    const sd = this.shared.uSunDir.value;
    for (const b of this.sunbeams) {
      b.visible = beamK > 0.02;
      const u = (b.material as ShaderMaterial).uniforms;
      u.uK!.value = beamK;
      // Inclinación (x por cada píxel que baja): con el sol de lado, hasta casi 45°.
      const slant = Math.max(-0.95, Math.min(0.95, -sd.x * 1.5));
      u.uSlant!.value = slant;
      // El rayo, como la luz de verdad: la ventana entera arrastrada hacia donde cae la luz,
      // entre la recta que pasa por la esquina de arriba del lado contrario al sol y la que pasa
      // por la de abajo del lado del sol (el shader recorta lo que sobra en el alto de la
      // ventana). Desde lo alto de la ventana, el paralelogramo que la contiene.
      const win = b.userData.win as { x0: number; w: number; h: number };
      const add = Math.abs(slant) * win.h;
      u.uTop!.value.x = slant < 0 ? win.x0 : win.x0 - add;
      u.uW!.value = win.w + add;
      u.uSlantF!.value = slant;
      u.uColor!.value.set(1, 0.88 - 0.3 * dl.dusk, 0.7 - 0.38 * dl.dusk);
      u.uTime!.value = performance.now() / 1000;
      u.uDbg!.value = (window as unknown as { __beamDbg?: boolean }).__beamDbg ? 1 : 0;
    }
    const cx = view.px + view.vw / 2;
    const cy = GROUND - (view.py + view.vh / 2);
    const x0 = view.px - 40;
    const x1 = view.px + view.vw + 40;
    const y0 = GROUND - (view.py + view.vh + 40);
    const y1 = GROUND - (view.py - 40);
    this.roble.draw({ x0, x1 }, { lamp: lampK, night: nightK }, 1 - dl.day, this.moodLight);
    this.terreno.draw({ x0, x1 }, this.moodLight, t, (x) => this.gust(x, t));
    this.palomar.draw(e, this.coverFade, nightK);
    const cerca =
      (dx: number, dy: number) =>
      ({ zone: [a, b, c, d] }: Lamp) =>
        c + dx > x0 && a + dx < x1 && d + dy > y0 && b + dy < y1;
    // (Los de la torre, contando con lo que se corre.)
    const torre = this.palomar.corre(e);
    let near = [
      ...this.lamps,
      ...this.roble.lamps,
      ...this.incidentLamps,
      ...this.raidLamps(),
      ...this.nightLamps(),
    ]
      .filter(cerca(0, 0))
      .concat(this.palomar.lamps.filter(cerca(torre.x, -torre.y)))
      .filter((l) => !l.off && (!l.sun || sunLampK > 0.02) && (!l.night || nightK > 0.02))
      .sort(
        (a, b) => Math.hypot(a.pos.x - cx, a.pos.y - cy) - Math.hypot(b.pos.x - cx, b.pos.y - cy),
      );
    if (this.lite) near = pocasLuces(near);
    const n = Math.min(near.length, MAX_LIGHTS);
    s.uMarch.value = this.lite ? 0 : RELIEF_MARCH;
    const tex = s.uLights.value;
    const data = tex.image.data as unknown as Float32Array;
    const row = MAX_LIGHTS * 4;
    for (let i = 0; i < n; i++) {
      const l = near[i]!;
      const fl = 1 - l.flicker * noise(Math.floor(t * 9), l.seed);
      const k =
        (l.sun ? sunLampK : l.night ? nightK : l.deep ? 1 : l.fire ? fireK : lampK) *
        l.power *
        fl *
        (1 + (l.flare ?? 0) * 0.6);
      data.set([l.pos.x + (l.dx ?? 0), l.pos.y, l.pos.z, l.r], i * 4);
      const c = l.sun ? sunC : [l.color[0] / 255, l.color[1] / 255, l.color[2] / 255];
      data.set(
        [c[0]! * k, c[1]! * k, c[2]! * k, l.outdoor && this.moodLight ? 0 : l.halo],
        row + i * 4,
      );
      data.set(l.zone, 2 * row + i * 4);
      data.set([l.glow.x + (l.dx ?? 0), l.glow.y, l.glow.z, l.walled ? 0 : 1], 3 * row + i * 4);
    }
    // Qué focos alumbran cada trozo del mundo (la zona, ensanchada como en el shader).
    const pad = this.moodLight ? WALL + PARTITION / 2 : 0;
    const grid = s.uGrid.grid;
    const zones = near.slice(0, n).map((l): LightZone => {
      const p = l.walled ? 0 : pad;
      return [l.zone[0] - p, l.zone[1], l.zone[2] + p, l.zone[3]];
    });
    if (grid.build(zones)) {
      s.uGrid.value.needsUpdate = true;
      s.uGridList.value.needsUpdate = true;
      s.uGridAt.value.set(...grid.at);
    }
    // Los halos de los faroles de fuera (con luz con ambiente): flotan delante y se suman a lo
    // de detrás, sea lo que sea (también el cielo); así no se cortan donde se acaba lo que hay
    // alrededor. Mismo cálculo que el de las superficies.
    for (const l of this.lamps) {
      if (!l.outdoor || !l.halo) continue;
      let m = this.haloSprites.get(l);
      if (!m) {
        m = haloMesh(this.look, l.glow, l.halo);
        this.haloSprites.set(l, m);
        this.world.add(m);
      }
      m.visible = this.moodLight;
      if (!m.visible) continue;
      m.position.x = l.dx ?? 0;
      // Como en la textura de los focos: su color por su fuerza (la de los faroles, `lampK`).
      const fl = 1 - l.flicker * noise(Math.floor(t * 9), l.seed);
      const k = (l.night ? nightK : l.fire ? fireK : lampK) * l.power * fl;
      (m.material as ShaderMaterial).uniforms.uColor!.value.set(
        (l.color[0] / 255) * k,
        (l.color[1] / 255) * k,
        (l.color[2] / 255) * k,
      );
    }
    tex.needsUpdate = true;
    // La hierba, con el viento que pasa por su sitio (unas 8 veces por segundo).
    const gt = Math.floor(t * 8);
    if (gt !== this.grassTick) {
      this.grassTick = gt;
      for (const gr of this.grass) {
        const w = this.gust(gr.x, t) + (gr.seed - 0.5) * 0.4;
        const f = w < -0.4 ? 0 : w < 0.35 ? 1 : w < 1.05 ? 2 : 3;
        const u = (gr.m.material as ShaderMaterial).uniforms.uUvOffset!.value;
        u.x = f / GRASS_FRAMES;
      }
    }
    // Cada llama, a su aire: otro fotograma y algo más alta o más baja cada poco.
    for (const m of this.flames) {
      const tick = Math.floor(t * 9);
      const u = (m.material as ShaderMaterial).uniforms.uUvOffset!.value;
      u.x = Math.floor(noise(tick, m.id) * FLAME_FRAMES) / FLAME_FRAMES;
      m.scale.y = m.scale.x * (0.8 + noise(tick, m.id + 17) * 0.4);
    }

    // El cielo, solo cuando cambia (la cámara se mueve o pasa un rato).
    // El manto del nublado se pinta poco a poco, unas pocas nubes por fotograma.
    this.sky.weather = { cloud: wx.cloud, fog: wx.fog, rain: wx.rain, snow: this.snowCover };
    this.sky.flash = this.bolt && fk > 0 ? { k: fk, fx: this.bolt.fx, seed: this.bolt.seed } : null;
    if (this.moodLight && this.sky.buildDeck()) this.skyAt = '';
    const skyKey = `${view.px},${view.py},${Math.floor(t * 8)},${view.vw},${view.vh},${Math.round(wx.cloud * 40)},${Math.round(wx.fog * 40)},${Math.round(wx.rain * 40)},${Math.round(this.snowCover * 8)},${Math.round(fk * 8)}`;
    if (skyKey !== this.skyAt) {
      this.skyAt = skyKey;
      // El horizonte: donde acaba el terreno, al fondo (con la perspectiva, sube y baja con la cámara).
      const hz = project(view, view.px + view.vw / 2, GROUND, YARD_D).y;
      this.sky.mood = this.moodLight;
      for (const st of this.styled) {
        st.classic.visible = !this.moodLight;
        st.mood.visible = this.moodLight;
      }
      this.sky.draw(this.skyCtx, view.px, view.vw, view.vh, t, dl, nl, hz);
      dropFondo();
    }

    // Partículas y la marca de la sala señalada, en una lámina por delante.
    const busy =
      this.particles.list.length > 0 ||
      !!this.hover ||
      !!this.hoverProp ||
      !!this.hoverHero ||
      !!this.hoverPet ||
      this.hoverCron ||
      !!this.marker ||
      this.floats.length > 0 ||
      !!this.drag?.moved ||
      this.goals.size > 0 ||
      this.paths.length > 0 ||
      !!this.roomDrag?.moved ||
      !!this.fromStash ||
      this.raising.length > 0 ||
      !!this.montaje?.siluetas.length ||
      !!this.raid ||
      !!this.model?.incidents?.some((i) => i.duel) ||
      this.incidents.doorFights().length > 0 ||
      (!this.night && !!this.model?.heroes.some((h) => h.train)) ||
      this.crowd.drilling() ||
      this.crowd.bubbles().length > 0 ||
      this.crowd.guards().length > 0 ||
      this.crowd.vaultNappers().length > 0 ||
      !!this.crowd.messengerAt();
    // Las casillas de obra y el camino de los bandidos solo cambian con la cámara y con su paso
    // de animación: sin nada más vivo, la lámina no se repinta ni se sube cada fotograma (en el
    // modo obras siempre hay casillas y eso pesaba mucho en el móvil).
    const marks = !!this.targets?.length || !!this.routePts;
    const live = busy || marks;
    const calm = marks && !busy && this.topLive && !this.topDirty;
    const key = calm
      ? [
          view.px,
          view.py,
          view.vw,
          view.vh,
          this.targets?.length ? Math.floor(this.t * 2) % 2 : 0,
          this.routePts && !this.raid ? Math.floor(this.t * 12) % 8 : 0,
          this.coverFade < 0.5,
        ].join(' ')
      : '';
    const same = calm && key === this.topKey;
    this.topKey = key;
    this.topDirty = false;
    if ((live || this.topLive) && !same) {
      const ctx = this.topCtx;
      ctx.clearRect(0, 0, view.vw, view.vh);
      if (this.routePts && !this.raid) this.raidRoute(this.routePts);
      if (this.montaje) this.obraEnMarcha(this.montaje.siluetas);
      if (this.targets) this.marks(this.targets);
      this.roomGhost();
      this.scaffolds();
      this.dropMark();
      // Con la tapa de la vista desde fuera, lo de dentro de las salas no se ve a través.
      if (this.coverFade < 0.5) {
        this.trainBars();
        this.talkBubbles();
        this.guardGame();
        this.messengerLantern(ctx, view.px, view.py);
        this.flyingArrows();
        this.raid?.draw(ctx, view.px, view.py, view);
        this.drawDuels(ctx, view.px, view.py);
        this.hotPieces();
        this.particles.draw(ctx, view.px, view.py, t);
        this.floatUp();
      } else this.particles.draw(ctx, view.px, view.py, t, ['chimney', 'leaf']);
      if (this.hover) this.brackets(this.hover.rect);
      if (this.hoverProp) this.brackets(this.propRect(this.hoverProp, view));
      for (const id of [this.hoverHero, this.marker?.id]) {
        const r = id ? this.heroRect(id) : null;
        if (r) this.brackets(r);
      }
      if (this.hoverPet) {
        const r = this.pets.screenRect(this.hoverPet, view);
        if (r) this.brackets({ x: r.x + view.px, y: r.y + view.py, w: r.w, h: r.h });
      }
      if (this.hoverCron) {
        const r = this.cronRect(view);
        if (r) this.brackets({ x: r.x + view.px, y: r.y + view.py, w: r.w, h: r.h });
      }
      this.top.style.visibility = live ? '' : 'hidden';
      this.topLive = live;
    }

    this.pintaCapa();
    const r = this.renderer;
    // Primera pasada (prueba de sombras): la escena a una textura, solo por su profundidad.
    const w = window as unknown as {
      __shadows?: boolean;
      __ambK?: number;
      __lampK?: number;
      __bands?: boolean;
    };
    // Prueba de luz (estudio del estilo nuevo), apagada salvo que se pida desde la consola.
    const shadows = w.__shadows === true;
    r.info.reset();
    this.shared.uAmbK.value = w.__ambK ?? (this.moodLight ? MOOD_AMBIENT : 1);
    // El sol con dirección (luz con ambiente): sale por la derecha y se pone por la izquierda,
    // como el del cielo, y viene algo de delante; de noche, la luna, alta y de lado.
    const dl0 = this.daylight();
    const p = Math.min(1, 0.1 + dl0.tod * 0.95);
    const sunUp = Math.max(dl0.day, dl0.dusk) > 0.05;
    const sunDir = sunUp
      ? new Vector3(1 - 2 * p, 0.2 + 0.9 * Math.sin(Math.PI * p), 0.6)
      : new Vector3(-0.45, 0.75, 0.6);
    this.shared.uSunDir.value.copy(sunDir.normalize());
    // La tapa de la vista desde fuera, fundiéndose hacia lo que toca (en unos 0,4 s).
    {
      const now = performance.now() / 1000;
      const dt = Math.min(0.1, Math.max(0, now - this.coverAt));
      this.coverAt = now;
      const goal = this.zoomAnim?.to ?? this.camera.zoom;
      if (!this.moodLight || goal > this.minZoom(this.cssW, this.cssH) + 0.001)
        this.outside = false;
      // (Hasta que esté hecha, ver `aTrozos`, se sigue viendo el corte.)
      const want = this.outside && this.cover ? 1 : 0;
      const f = this.coverFade + Math.sign(want - this.coverFade) * dt * 2.5;
      this.coverFade = Math.max(
        0,
        Math.min(1, want > this.coverFade ? Math.min(f, 1) : Math.max(f, 0)),
      );
      if (this.cover) {
        this.cover.visible = this.coverFade > 0.01;
        (this.cover.material as ShaderMaterial).uniforms.uFade!.value = this.coverFade;
      }
      if (this.coverGlass) {
        const dln = this.daylight();
        const lit = this.coverFade * Math.max(0, Math.min(1, 1 - dln.day * 1.4 - dln.dusk * 0.5));
        this.coverGlass.visible = lit > 0.01;
        (this.coverGlass.material as ShaderMaterial).uniforms.uFade!.value = lit;
      }
    }
    // La sombra del edificio, con el sol de lado del todo (si viene algo de delante, cae casi
    // toda detrás, donde no se ve): se tiende junto a la taberna, a su misma profundidad. Nunca
    // más larga que lo que da un sol a 0,3 de alto.
    const sh = this.shared.uShadowDir.value;
    if (this.moodLight && sunUp) sh.set(sunDir.x, Math.max(0.3, sunDir.y), 0).normalize();
    else sh.set(0, 0, 0);
    this.shared.uSunK.value = this.moodLight ? 1 : 0;
    this.shared.uBands.value = (w.__bands ?? this.moodLight) ? 1 : 0;
    this.shared.uZonePad.value = this.moodLight ? WALL + PARTITION / 2 : 0;
    if (shadows) {
      const { vw, vh } = this.camera;
      if (!this.depthRT || this.depthRT.width !== vw || this.depthRT.height !== vh) {
        this.depthRT?.dispose();
        const dt = new DepthTexture(vw, vh);
        dt.type = UnsignedIntType;
        this.depthRT = new WebGLRenderTarget(vw, vh, { depthTexture: dt, depthBuffer: true });
      }
      this.shared.uShadows.value = 0;
      this.shared.uDepth.value =
        this.shared.uDepth.value === this.depthRT.depthTexture
          ? this.noDepth
          : this.shared.uDepth.value;
      r.setRenderTarget(this.depthRT);
      r.clear();
      r.render(this.scene, this.cam3);
      r.setRenderTarget(null);
      this.shared.uShadows.value = (window as unknown as { __dbg?: boolean }).__dbg ? 2 : 1;
      this.shared.uDepth.value = this.depthRT.depthTexture;
      this.shared.uProj.value.copy(this.cam3.projectionMatrix);
    } else this.shared.uShadows.value = 0;
    const raining = this.stepRain(view, wx);
    r.clear();
    if (raining) {
      r.render(this.skyScene, this.flat);
      r.clearDepth();
    }
    r.render(this.scene, this.cam3);
    if (raining) r.render(this.rainScene, this.flat);
    if (shadows) this.shared.uDepth.value = this.noDepth;
    // (Un poco en cada fotograma: soltarla de golpe daba un tirón.)
    if (this.lookFresh) this.lookFresh = !this.look.dropSome(8);
    // La foto para un fundido, ahora que el lienzo aún tiene el fotograma.
    const after = this.afterDraw;
    this.afterDraw = null;
    after?.();
  }

  /**
   * Lo que se está montando, en silueta: lo que sale, en sombra con su contorno dorado y unas tablas
   * que suben; lo que se va, solo en sombra.
   */
  private obraEnMarcha(list: readonly Silueta[]): void {
    const { topCtx: ctx, camera } = this;
    for (const { rect, va } of list) {
      const x = Math.round(rect.x - camera.px);
      const y = Math.round(rect.y - camera.py);
      const w = Math.round(rect.w);
      const h = Math.round(rect.h);
      ctx.globalAlpha = va ? 0.55 : 0.7;
      ctx.fillStyle = P.black;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
      if (va) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = P.bark;
      const sube = Math.floor(this.t * 14) % 12;
      for (let j = h + 12 - sube; j > -12; j -= 12) ctx.fillRect(x, y + j, w, 3);
      ctx.restore();
      ctx.fillStyle = P.gold;
      ctx.fillRect(x, y, w, 1);
      ctx.fillRect(x, y + h - 1, w, 1);
      ctx.fillRect(x, y, 1, h);
      ctx.fillRect(x + w - 1, y, 1, h);
    }
  }

  /** Los sitios de una obra: un recuadro de puntos que late; el elegido, lleno y con marca. */
  private marks(list: Spot[]): void {
    const { topCtx: ctx, camera } = this;
    const beat = Math.floor(this.t * 2) % 2;
    for (const s of list) {
      const x = Math.round(s.rect.x - camera.px) + 2;
      const y = Math.round(s.rect.y - camera.py) + 2;
      const w = Math.round(s.rect.w) - 4;
      const h = Math.round(s.rect.h) - 4;
      const on = s.id === this.chosen;
      if (s.info) {
        // Un sitio que solo se enseña: borde claro de puntos, sin cruz.
        ctx.globalAlpha = 0.1;
        ctx.fillStyle = P.mist;
        ctx.fillRect(x, y, w, h);
        ctx.globalAlpha = 1;
        for (let i = beat; i < w; i += 4) {
          ctx.fillRect(x + i, y, 2, 1);
          ctx.fillRect(x + i, y + h - 1, 2, 1);
        }
        for (let i = beat; i < h; i += 4) {
          ctx.fillRect(x, y + i, 1, 2);
          ctx.fillRect(x + w - 1, y + i, 1, 2);
        }
        continue;
      }
      if (s.blocked) {
        // Tachada: borde rojo de puntos y una cruz en medio.
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = P.red;
        ctx.fillRect(x, y, w, h);
        ctx.globalAlpha = 1;
        ctx.fillStyle = P.red;
        for (let i = beat; i < w; i += 4) {
          ctx.fillRect(x + i, y, 2, 1);
          ctx.fillRect(x + i, y + h - 1, 2, 1);
        }
        for (let i = beat; i < h; i += 4) {
          ctx.fillRect(x, y + i, 1, 2);
          ctx.fillRect(x + w - 1, y + i, 1, 2);
        }
        const cx = Math.round(x + w / 2);
        const cy = Math.round(y + h / 2);
        for (let k = -4; k <= 4; k++) {
          ctx.fillRect(cx + k, cy + k, 1, 1);
          ctx.fillRect(cx + k, cy - k, 1, 1);
        }
        continue;
      }
      const tone = s.remove ? P.coral : P.lime;
      ctx.globalAlpha = on ? 0.45 : 0.18;
      ctx.fillStyle = on ? P.gold : tone;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
      ctx.fillStyle = on ? P.lemon : tone;
      for (let i = beat; i < w; i += 4) {
        ctx.fillRect(x + i, y, 2, 1);
        ctx.fillRect(x + i, y + h - 1, 2, 1);
      }
      for (let i = beat; i < h; i += 4) {
        ctx.fillRect(x, y + i, 1, 2);
        ctx.fillRect(x + w - 1, y + i, 1, 2);
      }
      if (on) this.brackets(s.rect);
      // El precio en medio, en una placa oscura, como en las obras de un refugio.
      const cost = /· (\d+)$/.exec(s.label)?.[1];
      if (cost) {
        const tw = cost.length * 4 + 6;
        const cx = Math.round(x + w / 2 - tw / 2);
        const cy = Math.round(y + h / 2 - 4);
        ctx.fillStyle = P.black;
        ctx.globalAlpha = 0.75;
        ctx.fillRect(cx - 2, cy - 2, tw + 3, 9);
        ctx.globalAlpha = 1;
        ctx.fillStyle = P.gold;
        ctx.fillRect(cx, cy + 1, 3, 3);
        ctx.fillStyle = P.lemon;
        ctx.fillRect(cx + 1, cy + 1, 1, 1);
        // Lo que devuelve, en verde, como el precio que sube al quitarlo.
        tinyDigits(ctx, cost, cx + 5, cy, on ? P.lemon : s.remove ? P.lime : P.white);
      }
    }
  }

  /** Las cifras de lo que dio cada sala: «+12» con su pan o su jarra, en una placa oscura y a doble tamaño. */
  private floatUp(): void {
    const { topCtx: ctx, camera } = this;
    const LIFE = 3.2;
    this.floats = this.floats.filter((f) => this.t - f.t0 < LIFE);
    for (const f of this.floats) {
      const k = this.t - f.t0;
      const rect = f.rect ?? (f.id ? (this.roomRect(f.id) ?? this.dondeSale(f.id)) : null);
      if (k < 0 || !rect) continue;
      const text = String(Math.abs(f.n));
      const tw = 10 + text.length * 4;
      const x = Math.round(rect.x + rect.w / 2 - camera.px - tw);
      const y = Math.round(rect.y + rect.h * 0.4 - camera.py - Math.min(1, k / 1.2) * 16);
      const alpha = k > LIFE - 0.8 ? (LIFE - k) / 0.8 : Math.min(1, k * 4);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(2, 2);
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillStyle = P.black;
      ctx.fillRect(-2, -2, tw + 3, 9);
      ctx.globalAlpha = alpha;
      // La moneda, el pan o la jarra.
      if (f.coin) {
        ctx.fillStyle = P.gold;
        ctx.fillRect(0, 1, 5, 3);
        ctx.fillRect(1, 0, 3, 5);
        ctx.fillStyle = P.lemon;
        ctx.fillRect(1, 1, 2, 2);
      } else if (f.beer) {
        ctx.fillStyle = P.gold;
        ctx.fillRect(0, 1, 4, 4);
        ctx.fillStyle = P.white;
        ctx.fillRect(0, 0, 4, 1);
        ctx.fillStyle = P.lemon;
        ctx.fillRect(4, 2, 1, 2);
      } else {
        ctx.fillStyle = P.tan;
        ctx.fillRect(0, 1, 5, 3);
        ctx.fillRect(1, 0, 3, 1);
        ctx.fillStyle = P.clay;
        ctx.fillRect(0, 4, 5, 1);
      }
      // El signo y la cifra (en obras, menos lo que se gasta y más lo que se recupera).
      const spent = f.coin && f.n > 0;
      const c = spent ? P.coral : f.coin ? P.lime : f.beer ? P.lemon : P.white;
      ctx.fillStyle = c;
      ctx.fillRect(6, 2, 3, 1);
      if (!spent) ctx.fillRect(7, 1, 1, 3);
      tinyDigits(ctx, text, 10, 0, c);
      ctx.restore();
    }
  }

  /**
   * Lo tocable bajo un punto (alguien, un animal, un objeto o una sala) queda marcado con las
   * esquinas doradas, igual para todo. Con el ratón, además su nombre; con el dedo, solo las
   * esquinas mientras se apoya (no hay ratón que pase por encima).
   */
  private hoverAt(p: { x: number; y: number }, label: boolean): void {
    const c = this.canvas;
    const who = this.heroAt(p.x, p.y);
    const pet = who ? null : this.petAt(p.x, p.y);
    const cron = !who && !pet && this.cronAt(p.x, p.y);
    const prop = who || pet || cron ? null : this.propAt(p.x, p.y);
    const room = who || pet || cron || prop ? null : this.hit(...this.worldXY(p));
    this.hoverHero = who;
    this.hoverPet = pet;
    this.hoverCron = cron;
    this.hoverProp = prop;
    this.hover = room;
    if (!label) return;
    c.style.cursor = who || pet || cron || prop || room ? 'pointer' : 'grab';
    const text = pet
      ? this.pets.label(pet)
      : cron
        ? `${t('roble.cronista.nombre')}\n${t('roble.cronista.sub_corto')}`
        : prop
          ? (prop.label ?? ACT_LABEL[prop.act!])
          : who
            ? this.crowd.hoverOf(who)
            : (room?.label ?? null);
    this.cb.onHover?.(text, text ? p : null);
  }

  private worldXY(p: { x: number; y: number }): [number, number] {
    const w = this.camera.toWorld(p.x, p.y);
    return [w.x, w.y];
  }

  /** Quita las esquinas de lo que se marcaba (y su nombre). */
  private clearHover(): void {
    this.hover = null;
    this.hoverProp = null;
    this.hoverHero = null;
    this.hoverPet = null;
    this.hoverCron = false;
  }

  private brackets(rc: Rect): void {
    const { topCtx: ctx, camera } = this;
    const pulse = Math.floor(this.t * 3) % 2;
    const x0 = rc.x - camera.px - 2 - pulse;
    const y0 = rc.y - camera.py - 2 - pulse;
    const x1 = rc.x + rc.w - camera.px + 1 + pulse;
    const y1 = rc.y + rc.h - camera.py + 1 + pulse;
    ctx.fillStyle = P.gold;
    for (const [x, y, dx, dy] of [
      [x0, y0, 1, 1],
      [x1, y0, -1, 1],
      [x0, y1, 1, -1],
      [x1, y1, -1, -1],
    ] as const) {
      ctx.fillRect(dx > 0 ? x : x - 3, y, 4, 1);
      ctx.fillRect(x, dy > 0 ? y : y - 3, 1, 4);
    }
  }

  // ---------- Interacción ----------

  private hit(wx: number, wy: number): Spot | null {
    const inside = (s: Spot) =>
      wx >= s.rect.x && wx < s.rect.x + s.rect.w && wy >= s.rect.y && wy < s.rect.y + s.rect.h;
    const room = this.spots.find(inside) ?? this.palomarAt(wx, wy);
    const target = this.targets?.find((t) => inside(t) && !(t.blocked && room));
    if (target || (this.targets && !this.soft)) return target ?? null;
    return room;
  }

  /** La parte de El Palomar que se ve en ese punto (se corre un poco al mover la cámara). */
  private palomarAt(wx: number, wy: number): Spot | null {
    const { px, py, vw, vh } = this.camera;
    const ojo = eyeOf({ px, py, vw, vh });
    const n = this.palomar.nido(wx, wy, ojo);
    if (n) {
      const nombre = this.model?.palomar?.amigos?.find((a) => a.id === n.id)?.nombre;
      return { id: `palomar:amigo:${n.id}`, label: nombre ?? t('palomar.nombre'), rect: n };
    }
    const z = this.palomar
      .zonas(ojo)
      .find((r) => wx >= r.x && wx < r.x + r.w && wy >= r.y && wy < r.y + r.h);
    return z ? { id: `palomar:${z.id}`, label: t('palomar.nombre'), rect: z } : null;
  }

  /**
   * Los sitios a los que la gente va a hacer algo: leer el tablón y los mapas, calentarse en la
   * chimenea y rezar ante el altar (con la planta de su sala).
   */
  private poisOf(L: RoomsLayout): Poi[] {
    const out: Poi[] = [];
    for (const p of this.props) {
      const kind: PoiKind | undefined =
        p.poi ?? (p.act === 'tablon' || p.act === 'mapa' ? 'read' : undefined);
      const room = L.rooms.find((r) => r.room.id === p.room)?.room;
      if (!kind || !room) continue;
      out.push({
        x: (p.x0 + p.x1) / 2,
        floor: room.floor,
        kind,
        half: (p.x1 - p.x0) / 2,
        z: p.z,
      });
    }
    return out;
  }

  /** Los bocadillos de quien habla: un globo blanco con su icono encima de la cabeza. */
  /** Los de guardia ya vistos plantar carta (para tirar los dados una vez por golpe). */
  private guardSlams = new Set<string>();
  /** Cuándo se tiraron los dados por última vez, y cuántas tiradas van (alguna se gana). */
  private diceAt = -9;
  private diceN = 0;
  /** Cuándo soltó cada uno de guardia sus últimas «zzz». */
  private snoreAt = new Map<string, number>();

  /**
   * El puesto de los de guardia: de día, al plantar uno la carta, los dos dados ruedan por la
   * tapa del barril y se quedan (alguna vez salta una moneda: alguien gana la mano); de
   * madrugada, quien cabecea suelta unas «zzz».
   */
  private guardGame(): void {
    const L = this.layout;
    // Los de la cámara que cabecean de pie: sus «zzz» (sin dados ni taburete).
    if (L)
      for (const g of this.crowd.vaultNappers()) {
        if (this.wt - (this.snoreAt.get(g.id) ?? -9) < 1.3) continue;
        this.snoreAt.set(g.id, this.wt);
        const { camera } = this;
        const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
        const p = project(v, g.x + 4, g.y - 31, g.z);
        this.particles.spawn('zzz', v.px + p.x, v.py + p.y);
      }
    const list = this.crowd.guards();
    if (!L || !list.length) return;
    const desk = L.rooms.find((r) => r.room.type === 'recibidor');
    if (!desk) return;
    const { camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    const t = this.wt;
    const tx = interior(desk.rect).x + SPOT.game;
    const ty = floorY(0) - GAME_TOP;
    const tz = SPOT.gameZ;
    for (const g of list) {
      if (g.night) {
        if (!g.dozing) continue;
        if (t - (this.snoreAt.get(g.id) ?? -9) < 1.3) continue;
        this.snoreAt.set(g.id, t);
        const p = project(v, g.x + 4, g.y - 31, g.z);
        this.particles.spawn('zzz', v.px + p.x, v.py + p.y);
        continue;
      }
      if (!g.slam) {
        this.guardSlams.delete(g.id);
        continue;
      }
      if (this.guardSlams.has(g.id)) continue;
      this.guardSlams.add(g.id);
      this.diceAt = t;
      if (++this.diceN % 3 === 0) {
        const p = project(v, tx, ty - 2, tz);
        this.particles.spawn('coin', v.px + p.x, v.py + p.y);
      }
    }
    // Los dados: ruedan medio segundo dando botes y se quedan quietos.
    const ctx = this.topCtx;
    const age = t - this.diceAt;
    for (const [i, base] of [-2, 1].entries()) {
      const rolling = age < DICE_ROLL;
      const dx = rolling ? base - 3 + (age / DICE_ROLL) * 3 + i : base;
      const dy = rolling ? -Math.abs(Math.sin(age * 16 + i)) * 2 : 0;
      const p = project(v, tx + dx, ty + dy, tz);
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      if (x < -4 || y < -4 || x > v.vw + 4 || y > v.vh + 4) continue;
      // Un dado de 2×2 con su sombra debajo (sin contorno: a esta escala parecería un ojo).
      ctx.fillStyle = P.bark;
      ctx.fillRect(x, y + 2, 2, 1);
      ctx.fillStyle = P.white;
      ctx.fillRect(x, y, 2, 2);
      // El punto del dado (cambia mientras rueda).
      ctx.fillStyle = P.wine;
      const face = rolling ? Math.floor(age * 20 + i) % 4 : (this.diceN + i) % 4;
      ctx.fillRect(x + (face & 1), y + (face >> 1), 1, 1);
    }
  }

  private talkBubbles(): void {
    const { topCtx: ctx, camera } = this;
    for (const b of this.crowd.bubbles()) {
      const r = this.heroRect(b.id);
      if (!r) continue;
      const w = 11;
      const h = 9;
      const x = Math.round(r.x + r.w / 2 - camera.px - 2);
      const y = Math.round(r.y - camera.py) - h + 3;
      ctx.fillStyle = P.black;
      ctx.fillRect(x - 1, y, w + 2, h);
      ctx.fillRect(x, y - 1, w, h + 2);
      ctx.fillRect(x + 1, y + h, 3, 2);
      ctx.fillStyle = P.white;
      ctx.fillRect(x, y, w, h);
      ctx.fillRect(x + 2, y + h, 1, 1);
      TALK_ICONS[b.talk].forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          const c = TALK_INK[row[i]!];
          if (!c) continue;
          ctx.fillStyle = c;
          ctx.fillRect(x + 2 + i, y + 2 + j, 1, 1);
        }
      });
    }
  }

  /** Recuadro de una cosa tocable en el plano de corte (donde se ve con la vista de ahora). */
  private propRect(p: PropSpot, v: View): Rect {
    const a = project(v, p.x0, p.y0, p.z);
    const b = project(v, p.x1, p.y1, p.z);
    return { x: a.x + v.px, y: a.y + v.py, w: b.x - a.x, h: b.y - a.y };
  }

  /** La cosa tocable bajo un punto de la pantalla (la de delante), salvo en obras. */
  private propAt(cssX: number, cssY: number): PropSpot | null {
    if (this.targets) return null;
    const { camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    const x = camera.px + cssX / camera.zoom;
    const y = camera.py + cssY / camera.zoom;
    let best: PropSpot | null = null;
    for (const p of this.props) {
      if (!p.act) continue;
      const r = this.propRect(p, v);
      if (x < r.x || x >= r.x + r.w || y < r.y || y >= r.y + r.h) continue;
      if (!best || p.z < best.z) best = p;
    }
    return best;
  }

  /** La persona que hay bajo un punto de la pantalla (no mientras se elige sitio para una obra). */
  private heroAt(cssX: number, cssY: number): string | null {
    if (this.targets && !this.soft) return null;
    const { camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    const [x, y] = [cssX / camera.zoom, cssY / camera.zoom];
    return this.crowd.hit(v, x, y) ?? this.palomar.visita(v.px + x, v.py + y, eyeOf(v));
  }

  /** El animal que hay bajo un punto de la pantalla (no mientras se elige sitio para una obra). */
  private petAt(cssX: number, cssY: number): PetId | null {
    if (this.targets) return null;
    const { camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    return this.pets.hit(v, cssX / camera.zoom, cssY / camera.zoom);
  }

  /** El cronista de El Roble en la pantalla (relativo a la vista), si está. */
  private cronRect(v: View): Rect | null {
    const b = this.roble.cronista();
    if (!b) return null;
    const p0 = project(v, b.x, b.y, b.z);
    const p1 = project(v, b.x + b.w, b.y + b.h, b.z);
    return { x: p0.x, y: p0.y, w: p1.x - p0.x, h: p1.y - p0.y };
  }

  /** Si el cronista de El Roble está bajo un punto (no mientras se elige sitio para una obra). */
  private cronAt(cssX: number, cssY: number): boolean {
    if (this.targets) return false;
    const { camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    const r = this.cronRect(v);
    if (!r) return false;
    const x = cssX / camera.zoom;
    const y = cssY / camera.zoom;
    // Un poco de margen a los lados: es delgado.
    return x >= r.x + r.w * 0.2 - 2 && x < r.x + r.w * 0.8 + 2 && y >= r.y + 2 && y < r.y + r.h;
  }

  /** Tocar al gato (ronronea con corazones) o al perro (se sienta y ladra). */
  private pat(id: PetId): void {
    const head = this.pets.touch(id);
    if (!head) return;
    const c = this.camera;
    const view: View = { px: c.px, py: c.py, vw: c.vw, vh: c.vh };
    const s = project(view, head.x, head.y, head.z);
    const x = view.px + s.x;
    const y = view.py + s.y;
    const kind = kindOf(id);
    if (kind === 'rata') this.cb.onSound?.('squeak');
    else if (kind === 'murcielago') this.cb.onSound?.('bats');
    else if (kind === 'gato') {
      for (let i = 0; i < 4; i++) this.particles.spawn('heart', x - 4 + i * 2, y - 2 - i * 3);
      this.cb.onSound?.('purr');
    } else if (kind === 'perro') {
      this.particles.spawn('bark', x - 2, y - 6);
      this.particles.spawn('bark', x + 2, y - 4, { max: 0.9 });
      this.cb.onSound?.('bark');
    } else {
      for (let i = 0; i < 2; i++) this.particles.spawn('feather', x - 1 + i * 3, y + 2);
      this.cb.onSound?.('caw');
    }
  }

  private click(cssX: number, cssY: number): void {
    const w = this.camera.toWorld(cssX, cssY);
    this.lastTap = w;
    // En el asalto en directo: tocar a un bandido (a por él) o a uno de los nuestros (crítico o
    // habilidad). Nada de abrir fichas.
    const live = this.liveRaid;
    if (live) {
      const id = this.heroAt(cssX, cssY);
      if (!id) {
        this.tapGoal(cssX, cssY);
        return;
      }
      if (isBandit(id)) live.aim(id);
      else if (isBeta() && live.live?.choices) this.raidToca?.(id);
      else if (live.tap(id)) this.cb.onSound?.('click', 0.8);
      return;
    }
    const who = this.heroAt(cssX, cssY);
    if (who) {
      const p = this.heroPosition(who);
      this.cb.onHero?.(who, { x: cssX, y: cssY, wx: p?.x ?? w.x, wy: p?.y ?? w.y });
      return;
    }
    // Un banderín: su camino otra vez (antes que la sala que hay detrás).
    if (this.tapGoal(cssX, cssY)) return;
    const pet = this.petAt(cssX, cssY);
    if (pet) {
      this.pat(pet);
      this.cb.onHotspot?.(`bicho:${pet}`, this.pets.label(pet), {
        x: cssX,
        y: cssY,
        wx: w.x,
        wy: w.y,
      });
      return;
    }
    if (this.cronAt(cssX, cssY)) {
      this.cb.onSound?.('click', 0.6);
      this.cb.onHotspot?.('cronista', t('roble.cronista.nombre'), {
        x: cssX,
        y: cssY,
        wx: w.x,
        wy: w.y,
      });
      return;
    }
    const sign = this.signAt(cssX, cssY);
    if (sign) {
      this.knockSign(sign);
      return;
    }
    const prop = this.propAt(cssX, cssY);
    if (prop) {
      this.cb.onSound?.('click', 0.5);
      this.cb.onHotspot?.(`cosa:${prop.act!}:${prop.room}`, prop.label ?? ACT_LABEL[prop.act!], {
        x: cssX,
        y: cssY,
        wx: w.x,
        wy: w.y,
      });
      return;
    }
    // Lo que se mueve al tocarlo: después de la gente y de lo que abre algo, antes que la sala.
    const swing = this.swingAt(cssX, cssY);
    if (swing) {
      if ('touch' in swing) this.react(swing.touch, swing.x, swing.y, swing.u, swing.v);
      else this.nudge(swing.s, swing.dir, swing.x, swing.y);
      return;
    }
    const h = this.hit(w.x, w.y);
    if (!h) {
      this.cb.onEmpty?.();
      return;
    }
    this.cb.onSound?.('click', 0.5);
    this.cb.onHotspot?.(h.id, h.label, { x: cssX, y: cssY, wx: w.x, wy: w.y });
  }

  // ---------- Arrastrar personas ----------

  /** La sala que hay bajo un punto de la pantalla (id), si hay. */
  private roomAt(cssX: number, cssY: number): string | null {
    const w = this.camera.toWorld(cssX, cssY);
    const h = this.hit(w.x, w.y);
    return h?.id.startsWith('sala:') ? h.id.slice(5) : null;
  }

  private moveDrag(p: Point): void {
    const d = this.drag!;
    d.x = p.x;
    d.y = p.y;
    if (!d.moved && this.press && Math.hypot(p.x - this.press.x, p.y - this.press.y) > 6) {
      d.moved = true;
      this.press.moved = true;
      this.cb.onSound?.('click', 0.4);
    }
    if (!d.moved) return;
    d.pisa ??= this.crowd.where(d.id) ?? undefined;
    const { camera } = this;
    // En el asalto (4d-4, un solo gesto): cerca de un bandido, el héroe se queda en su sitio y sale
    // la flecha enganchada a él (soltar ahí: su blanco); si no, se le lleva a otra sala, como antes.
    const show = this.liveRaid;
    if (show && isBeta() && show.live?.choices) {
      const w = camera.toWorld(p.x, p.y);
      const foe = show.foeNear(w.x, w.y);
      if (foe) {
        if (!d.foe) this.crowd.drop(d.id, null);
        d.foe = foe;
        d.room = null;
        d.ok = false;
        show.apunta = { who: d.id, x: w.x, y: w.y, to: foe };
        this.hover = null;
        this.cb.onHover?.(null, null);
        return;
      }
      d.foe = null;
      show.apunta = null;
    }
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    this.crowd.hold(d.id, v, p.x / camera.zoom, p.y / camera.zoom);
    d.room = this.roomAt(p.x, p.y);
    d.ok = this.liveRaid ? !!d.room : !!this.cb.onDragOver?.(d.id, d.room, p)?.ok;
    this.hover = null;
    this.cb.onHover?.(null, null);
  }

  /** Suelta a quien se lleva: si la sala vale, se queda allí; si no, vuelve a donde estaba. */
  private endDrag(): void {
    const d = this.drag;
    this.drag = null;
    if (!d) return;
    // En el asalto: la orden de ir a esa sala (va corriendo por su camino y se queda allí).
    const live = this.liveRaid;
    if (live) {
      live.apunta = null;
      // Soltado sobre un bandido (la flecha, 4d-4): ese es su blanco.
      if (d.foe) {
        live.marca(d.id, d.foe);
        return;
      }
      this.crowd.drop(d.id, null);
      if (d.room && live.send(d.id, d.room)) {
        const r = this.layout?.rooms.find((x) => x.room.id === d.room);
        if (r) {
          // A plantar cara: el banderín con la espada y el camino por el que va corriendo.
          const wx = this.camera.toWorld(d.x, d.y).x;
          const x = Math.max(r.rect.x + 12, Math.min(r.rect.x + r.rect.w - 12, wx));
          this.showPath(d.id);
          this.goals.set(d.id, {
            room: r.room.id,
            x,
            floor: r.room.floor,
            icon: 'espada',
            t0: this.t,
          });
        }
        this.cb.onSound?.('build', 0.5);
      }
      return;
    }
    const r = d.ok && d.room ? this.layout?.rooms.find((x) => x.room.id === d.room) : undefined;
    if (r) {
      const w = this.camera.toWorld(d.x, d.y);
      const x = Math.max(r.rect.x + 12, Math.min(r.rect.x + r.rect.w - 12, w.x));
      this.crowd.drop(d.id, { x, floor: r.room.floor });
      this.showPath(d.id);
      this.goals.set(d.id, {
        room: r.room.id,
        x,
        floor: r.room.floor,
        icon: this.goalIconFor(d.id, r.room),
        t0: this.t,
      });
      this.cb.onDrop?.(d.id, d.room);
      this.cb.onSound?.('build', 0.5);
    } else {
      this.crowd.drop(d.id, null);
      this.cb.onDrop?.(d.id, null);
    }
  }

  /** A quién se puede coger en el asalto en directo: a los nuestros que siguen en pie. */
  private raidGrab(p: Point): string | null {
    const id = this.heroAt(p.x, p.y);
    const u = id ? this.liveRaid?.live?.unit(id) : undefined;
    return u && u.side === 'h' && !u.down ? id : null;
  }

  /** Dónde pisa uno del asalto en la pantalla (si se le lleva con el dedo, donde estaba), o null. */
  raidPies(id: string): Point | null {
    const d = this.drag;
    const w = (d?.id === id && d.pisa) || this.crowd.where(id);
    return w && !('down' in w && w.down) ? this.camera.toScreen(w.x, w.y) : null;
  }

  /** Lleva a uno de los nuestros desde su botón, como si se le cogiera en la escena. */
  raidLleva(id: string, clientX: number, clientY: number): void {
    const u = this.liveRaid?.live?.unit(id);
    if (!u || u.down) return this.raidSuelta(false);
    const r = this.canvas.getBoundingClientRect();
    const p = { x: clientX - r.left, y: clientY - r.top };
    if (this.drag?.id !== id) {
      this.cancelDrag();
      this.drag = {
        id,
        ...p,
        moved: true,
        room: null,
        ok: false,
        from: this.crowd.where(id),
      };
    }
    this.moveDrag(p);
  }

  /** Lo suelta donde está el dedo (`vale`) o lo deja donde estaba. */
  raidSuelta(vale: boolean): void {
    if (vale) this.endDrag();
    else this.cancelDrag();
  }

  /** La casilla de mudanza bajo un punto de la pantalla (si es válida). */
  private moveTargetAt(cssX: number, cssY: number): Spot | null {
    const w = this.camera.toWorld(cssX, cssY);
    return (
      this.targets?.find(
        (t) =>
          !t.blocked &&
          w.x >= t.rect.x &&
          w.x < t.rect.x + t.rect.w &&
          w.y >= t.rect.y &&
          w.y < t.rect.y + t.rect.h,
      ) ?? null
    );
  }

  /**
   * En obras, el dedo quieto un momento sobre una sala que se puede mover la coge (sin elegirla
   * antes): la vista deja de correr y su silueta va con el dedo, como al arrastrar la elegida.
   */
  private holdRoom(w: Point, p: Point): void {
    clearTimeout(this.longPress);
    const spot = this.spots.find(
      (s) =>
        s.id.startsWith('sala:') &&
        this.movable.has(s.id.slice(5)) &&
        w.x >= s.rect.x &&
        w.x < s.rect.x + s.rect.w &&
        w.y >= s.rect.y &&
        w.y < s.rect.y + s.rect.h,
    );
    if (!spot) return;
    this.longPress = window.setTimeout(() => {
      const press = this.press;
      if (!press || press.moved || this.pointers.size !== 1) return;
      this.camera.dragging = false;
      this.camera.stopInertia();
      press.moved = true;
      const id = spot.id.slice(5);
      this.roomDrag = { id, x: p.x, y: p.y, moved: true, rect: spot.rect, held: p };
      this.cb.onRoomDrag?.(id);
      this.cb.onSound?.('click', 0.6);
      navigator.vibrate?.(15);
    }, LONG_PRESS);
  }

  /** Suelta la sala que se llevaba: en una casilla válida se muda; si no, se queda donde estaba. */
  private endRoomDrag(p: Point): void {
    const held = this.roomDrag?.held;
    this.roomDrag = null;
    // Cogida y soltada sin moverla: se deja como estaba, sin aviso.
    if (held && Math.hypot(p.x - held.x, p.y - held.y) < 8) return void this.cb.onRoomDrop?.();
    // Soltada sobre una zona de la interfaz que la recoge (el cajón), manda esa zona aunque
    // debajo haya una casilla.
    const c = this.canvas.getBoundingClientRect();
    const at = { x: p.x + c.left, y: p.y + c.top };
    if (document.elementFromPoint(at.x, at.y)?.closest('[data-drop]'))
      return void this.cb.onRoomDrop?.(at);
    const t = this.moveTargetAt(p.x, p.y);
    if (t) {
      const w = this.camera.toWorld(p.x, p.y);
      this.lastTap = w;
      this.cb.onHotspot?.(t.id, t.label, { x: p.x, y: p.y, wx: w.x, wy: w.y });
      this.cb.onSound?.('build', 0.5);
    } else this.cb.onRoomDrop?.(at);
  }

  /** El andamio de las salas que se levantan: lo que falta por subir, en sombra, y el polvo. */
  private scaffolds(): void {
    if (!this.raising.length) return;
    const { topCtx: ctx, camera, t } = this;
    this.raising = this.raising.filter((s) => {
      if (t < s.t0 + RAISE) return true;
      const r = this.roomRect(s.id);
      if (!r) return false;
      // Acabada: cae el andamio en una nube de polvo.
      for (let i = 0; i < 18; i++)
        this.particles.spawn('puff', r.x + Math.random() * r.w, r.y + r.h - Math.random() * 20);
      this.cb.onSound?.('build', 0.6);
      return false;
    });
    for (const s of this.raising) {
      const k = (t - s.t0) / RAISE;
      const r = this.roomRect(s.id);
      if (k < 0 || !r) continue;
      const x = Math.round(r.x - camera.px);
      const y = Math.round(r.y - camera.py);
      const w = Math.round(r.w);
      const h = Math.round(r.h);
      // La sala sube de abajo arriba: lo que falta, en sombra (que entra poco a poco: de golpe y
      // con la cámara encima, la pantalla se quedaba a oscuras).
      const up = Math.min(1, k / 0.85);
      const rest = Math.round(h * (1 - up));
      ctx.globalAlpha = 0.5 * Math.min(1, k / 0.1);
      ctx.fillStyle = P.black;
      ctx.fillRect(x, y, w, rest);
      // El andamio: postes y tablones de madera, que se van al final.
      ctx.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1;
      const poles: number[] = [];
      for (let px = 4; px < w - 6; px += Math.max(30, Math.floor((w - 10) / 3))) poles.push(px);
      poles.push(w - 7);
      for (const px of poles) {
        ctx.fillStyle = P.black;
        ctx.fillRect(x + px - 1, y, 5, h);
        ctx.fillStyle = P.oak;
        ctx.fillRect(x + px, y, 3, h);
      }
      for (let py = h - 6; py > 4; py -= 28) {
        ctx.fillStyle = P.black;
        ctx.fillRect(x + 2, y + py - 1, w - 4, 5);
        ctx.fillStyle = P.clay;
        ctx.fillRect(x + 3, y + py, w - 6, 3);
      }
      ctx.globalAlpha = 1;
      // Martillazos con su polvo donde se está subiendo.
      if (k < 0.85 && t >= s.knock) {
        s.knock = t + 0.28 + Math.random() * 0.18;
        const wx = r.x + 8 + Math.random() * (r.w - 16);
        const wy = r.y + r.h * (1 - up);
        for (let i = 0; i < 3; i++) this.particles.spawn('puff', wx, wy + Math.random() * 6);
        this.particles.spawn('dust', wx, wy);
        this.cb.onSound?.('hammer', 0.7);
      }
    }
  }

  /** Lo que se ve mientras se lleva una sala: su silueta bajo el dedo, verde si cabe ahí. */
  private roomGhost(): void {
    const d = this.fromStash ?? this.roomDrag;
    if (!d?.moved) return;
    const { topCtx: ctx, camera } = this;
    const t = this.moveTargetAt(d.x, d.y);
    const w = camera.toWorld(d.x, d.y);
    const r = t?.rect ?? { ...d.rect, x: w.x - d.rect.w / 2, y: w.y - d.rect.h / 2 };
    const x = Math.round(r.x - camera.px) + 1;
    const y = Math.round(r.y - camera.py) + 1;
    const rw = Math.round(r.w) - 2;
    const rh = Math.round(r.h) - 2;
    const c = t ? P.lime : P.red;
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = c;
    ctx.fillRect(x, y, rw, rh);
    ctx.globalAlpha = 1;
    ctx.fillStyle = c;
    ctx.fillRect(x, y, rw, 2);
    ctx.fillRect(x, y + rh - 2, rw, 2);
    ctx.fillRect(x, y, 2, rh);
    ctx.fillRect(x + rw - 2, y, 2, rh);
  }

  /**
   * La capa lisa del asalto (4d-4, como la de la pelea): la flecha y los aros a la resolución de
   * la pantalla, encima del lienzo. Se crea la primera vez que hace falta, junto al lienzo.
   */
  private pintaCapa(): void {
    const raid = this.raid;
    const nada = !raid || (!raid.capa.flechas.length && !raid.capa.aros.length);
    if (nada && !this.capa) return;
    if (!this.capa) {
      const c = document.createElement('canvas');
      c.className = 'scene-capa';
      c.setAttribute('aria-hidden', 'true');
      this.canvas.parentElement?.appendChild(c);
      this.capa = c;
    }
    pintaCapa(
      this.canvas,
      this.capa,
      this.camera.vw,
      nada ? [] : raid!.capa.flechas,
      nada ? [] : raid!.capa.aros,
    );
  }

  private cancelDrag(): void {
    if (!this.drag) return;
    this.drag.ok = false;
    this.drag.foe = null;
    this.endDrag();
  }

  /** El camino de los bandidos: puntos rojos que avanzan del patio a la cámara del tesoro. */
  private raidRoute(pts: { x: number; y: number }[]): void {
    const { topCtx: ctx, camera } = this;
    const shift = Math.floor(this.t * 12) % 8;
    let walked = 0;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1]!;
      const b = pts[k]!;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = 0; d < len; d++) {
        if ((walked + d + 8 - shift) % 8 >= 4) continue;
        const x = Math.round(a.x + ((b.x - a.x) * d) / len - camera.px);
        const y = Math.round(a.y + ((b.y - a.y) * d) / len - camera.py);
        ctx.fillStyle = P.black;
        ctx.fillRect(x - 1, y - 1, 3, 3);
        ctx.fillStyle = P.red;
        ctx.fillRect(x, y, 1, 1);
      }
      walked += len;
    }
    // Al final, la cámara: una marca dorada.
    const end = pts.at(-1);
    if (!end) return;
    const x = Math.round(end.x - camera.px);
    const y = Math.round(end.y - camera.py);
    ctx.fillStyle = P.black;
    ctx.fillRect(x - 3, y - 3, 7, 7);
    ctx.fillStyle = P.gold;
    ctx.fillRect(x - 2, y - 2, 5, 5);
    ctx.fillStyle = P.lemon;
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }

  /** Encima de quien entrena, su barra: se va llenando a lo largo del día. */
  private trainBars(): void {
    const tod = this.clockTod ?? 0;
    if (this.night || tod > WORK_END) return;
    const { topCtx: ctx, camera } = this;
    for (const h of this.crowd.visible()) {
      if (!h.train) continue;
      const r = this.heroRect(h.id);
      if (!r) continue;
      const fill = Math.min(1, h.train.at + h.train.perDay * tod);
      const W = 16;
      const x = Math.round(r.x + r.w / 2 - camera.px - W / 2);
      const y = Math.round(r.y - camera.py) + 6;
      ctx.fillStyle = P.black;
      ctx.fillRect(x - 1, y - 1, W + 2, 5);
      ctx.fillStyle = P.steel;
      ctx.fillRect(x, y, W, 3);
      ctx.fillStyle = fill >= 1 ? P.lemon : P.lime;
      ctx.fillRect(x, y, Math.max(1, Math.round(W * fill)), 3);
      // Al tope: una estrella que parpadea al lado de la barra («ya no aprende más aquí»).
      if (h.train.max && Math.floor(this.t * 2) % 2 === 0) {
        const sx = x + W + 3;
        ctx.fillStyle = P.black;
        ctx.fillRect(sx - 2, y - 1, 5, 5);
        ctx.fillStyle = P.lemon;
        ctx.fillRect(sx - 1, y + 1, 3, 1);
        ctx.fillRect(sx, y, 1, 3);
      }
    }
  }

  /** Las flechas que cruzan la sala de tiro: astil, punta de hierro y plumas blancas. */
  private flyingArrows(): void {
    const { topCtx: ctx, camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    for (const a of this.crowd.arrows(v)) {
      const len = Math.max(5, Math.round(7 * a.k));
      const x = Math.round(a.x);
      const y = Math.round(a.y);
      const tail = x - a.dir * len;
      ctx.fillStyle = P.oak;
      ctx.fillRect(Math.min(x, tail), y, len, 1);
      ctx.fillStyle = P.fog;
      ctx.fillRect(x - (a.dir > 0 ? 1 : 0), y, 2, 1);
      ctx.fillStyle = P.white;
      ctx.fillRect(tail - (a.dir > 0 ? 0 : 1), y - 1, 1, 3);
    }
  }

  /** La sala bajo el dedo mientras se lleva a alguien: verde si vale, roja si no. */
  private dropMark(): void {
    const d = this.drag;
    const r = d?.room ? this.layout?.rooms.find((x) => x.room.id === d.room) : undefined;
    if (d && r) {
      const { topCtx: ctx, camera } = this;
      const x = Math.round(r.rect.x - camera.px) + 1;
      const y = Math.round(r.rect.y - camera.py) + 1;
      const w = Math.round(r.rect.w) - 2;
      const h = Math.round(r.rect.h) - 2;
      const c = d.ok ? P.lime : P.red;
      ctx.globalAlpha = d.ok ? 0.08 : 0.12;
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = d.ok ? 0.6 : 1;
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, 1);
      ctx.fillRect(x, y + h - 1, w, 1);
      ctx.fillRect(x, y, 1, h);
      ctx.fillRect(x + w - 1, y, 1, h);
      ctx.globalAlpha = 1;
      // Si vale, el banderín de muestra donde caerá (tenue y flotando).
      if (d.ok) {
        const wx = this.camera.toWorld(d.x, d.y).x;
        const gx = Math.max(r.rect.x + 12, Math.min(r.rect.x + r.rect.w - 12, wx));
        const key = `${r.room.id}:${Math.round(gx / 6)}`;
        if (d.trail?.key !== key)
          d.trail = {
            key,
            pts: d.from ? this.wayTo(d.from, { x: gx, floor: r.room.floor }) : null,
          };
        if (d.trail.pts)
          this.trace(
            d.trail.pts.map((q) => ({ x: q.x, y: floorY(q.floor) })),
            0.5,
          );
        this.goalAt(d.id, gx, r.room.floor, this.goalIconFor(d.id, r.room), 0, 0.55, true);
      }
    }
    this.trails();
    this.goalMarks();
  }

  /** El camino de un sitio a otro, con el de salida delante (null si no se puede llegar). */
  private wayTo(from: Place, to: Place): Place[] | null {
    const L = this.layout;
    const way = L ? route(L, from, to) : null;
    return way ? [{ x: from.x, floor: from.floor }, ...way] : null;
  }

  /** Enseña unos segundos el camino de alguien que va a su banderín (o lo vuelve a empezar). */
  private showPath(id: string): void {
    this.paths = this.paths.filter((p) => p.id !== id);
    this.paths.push({ id, t0: this.t });
  }

  /** El banderín (de quién) que hay bajo un punto de la pantalla, si hay. */
  private goalHit(cssX: number, cssY: number): string | null {
    const { camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    const x = cssX / camera.zoom;
    const y = cssY / camera.zoom;
    for (const [id, g] of this.goals) {
      if (g.out !== undefined) continue;
      const p = project(v, g.x, floorY(g.floor), WALK_Z);
      const b = goalBox(p.x, p.y);
      if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return id;
    }
    return null;
  }

  /** Tocar un banderín: vuelve a enseñar el camino de quien va hacia él. */
  private tapGoal(cssX: number, cssY: number): boolean {
    const id = this.goalHit(cssX, cssY);
    if (!id) return false;
    this.showPath(id);
    this.cb.onSound?.('click', 0.5);
    return true;
  }

  /**
   * Los caminos de quien va a su banderín: lo que le queda por andar, desde sus pies (se acorta
   * según avanza), un rato y luego se apaga. Si ha llegado o ya no va, se quita.
   */
  private trails(): void {
    this.paths = this.paths.filter((p) => this.t - p.t0 < TRAIL_LIFE && this.goals.has(p.id));
    for (const p of this.paths) {
      const pts = this.crowd.pathOf(p.id);
      if (!pts) continue;
      const k = (this.t - p.t0) / TRAIL_LIFE;
      this.trace(pts, k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3);
    }
  }

  /**
   * Un camino punteado por el suelo (al paso de la gente; pies: x e y en el plano de corte), con
   * los puntos que avanzan hacia el final.
   */
  private trace(pts: { x: number; y: number }[], alpha: number): void {
    const { topCtx: ctx, camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    const sp = pts.map((q) => project(v, q.x, q.y, WALK_Z));
    const shift = Math.floor(this.t * 14) % 6;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    let walked = 0;
    for (let k = 1; k < sp.length; k++) {
      const a = sp[k - 1]!;
      const b = sp[k]!;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = 0; d < len; d++) {
        const at = walked + d;
        if ((at - shift + 6) % 6 >= 3) continue;
        const x = Math.round(a.x + ((b.x - a.x) * d) / len);
        const y = Math.round(a.y + ((b.y - a.y) * d) / len) - 1;
        ctx.fillStyle = P.black;
        ctx.fillRect(x - 1, y - 1, 3, 3);
        ctx.fillStyle = P.lemon;
        ctx.fillRect(x, y, 1, 1);
      }
      walked += len;
    }
    ctx.restore();
  }

  /**
   * El icono del banderín: lo que pasa en la sala (si se arregla mandando a alguien), descansar
   * o lo de la sala.
   */
  private goalIconFor(id: string, room: Room): GoalIcon {
    const inc = this.model?.incidents?.find((i) => i.room === room.id && !i.entering);
    const how = inc ? INCIDENTS[inc.kind].how : null;
    const worker = !!this.model?.heroes.find((h) => h.id === id)?.staff;
    return goalIcon(room.type, { incident: how === 'heroe' || how === 'alguien', worker });
  }

  /** Un banderín en un sitio del suelo (pies, en el plano de corte), al paso de la gente. */
  private goalAt(
    id: string,
    x: number,
    floor: number,
    icon: GoalIcon,
    age: number,
    alpha: number,
    preview = false,
  ): void {
    const { camera } = this;
    const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
    const p = project(v, x, floorY(floor), WALK_Z);
    // Del color de su ropa (el de su clase o su tinte); si no se le encuentra, el del gremio.
    const h = this.model?.heroes.find((x) => x.id === id);
    const { field, dark } = h
      ? clothOf(h.look)
      : (this.model?.crest ?? { field: P.red, dark: P.wine });
    drawGoal(this.topCtx, { x: p.x, y: p.y, t: this.t, age, alpha, icon, field, dark, preview });
  }

  /**
   * Las marcas de destino de quien se ha soltado: el banderín sigue clavado hasta que llega (al
   * menos un momento, para que se vea dónde) y entonces se funde. Si deja de verse (se va de
   * misión, lo cogen otra vez…), se quita.
   */
  private goalMarks(): void {
    const FADE = 0.4;
    for (const [id, g] of this.goals) {
      const at = this.crowd.where(id);
      if (!at || this.drag?.id === id) {
        this.goals.delete(id);
        continue;
      }
      const age = this.t - g.t0;
      const here =
        this.crowd.arrived(id, g.room) ||
        (!at.moving && at.floor === g.floor && Math.abs(at.x - g.x) < 8);
      if (g.out === undefined && (here || age > 90) && age > GOAL_MIN) {
        g.out = this.t;
        // Al llegar, unos destellos donde estaba el banderín.
        const { camera } = this;
        const v: View = { px: camera.px, py: camera.py, vw: camera.vw, vh: camera.vh };
        const p = project(v, g.x, floorY(g.floor), WALK_Z);
        for (let i = 0; i < 3; i++)
          this.particles.spawn('glint', v.px + p.x - 4 + i * 4, v.py + p.y - 30 + i * 4);
      }
      const k = g.out === undefined ? 1 : 1 - (this.t - g.out) / FADE;
      if (k <= 0) {
        this.goals.delete(id);
        continue;
      }
      this.goalAt(id, g.x, g.floor, g.icon, age, k);
    }
  }

  /** Llevando a alguien cerca del borde, la cámara se desliza hacia allí. */
  private edgePan(dt: number): void {
    const d = this.drag?.moved ? this.drag : this.roomDrag?.moved ? this.roomDrag : null;
    if (!d || !this.cssW) return;
    const EDGE = 36;
    const speed = 260 * dt;
    const dx = d.x < EDGE ? speed : d.x > this.cssW - EDGE ? -speed : 0;
    const dy = d.y < EDGE ? speed : d.y > this.cssH - EDGE ? -speed : 0;
    if (dx || dy) {
      this.camera.drag(dx, dy, 0);
      if (d === this.drag) this.moveDrag({ x: d.x, y: d.y });
    }
  }

  /** El punto entre dos dedos, en la vista (los dedos van en el lienzo, que va corrido). */
  private between(a: Point, b: Point): Point {
    return { x: (a.x + b.x) / 2 + this.shift.x, y: (a.y + b.y) / 2 + this.shift.y };
  }

  /**
   * Se acaba el pellizco: el zoom va, suave, al nítido más cercano. Pellizcando hacia fuera
   * del todo (con luz con ambiente), la vista desde fuera; hacia dentro, se quita.
   */
  private endPinch(): void {
    const pin = this.pinch;
    if (!pin) return;
    this.pinch = null;
    const min = this.minZoom(this.cssW, this.cssH);
    if (this.moodLight && pin.raw < min * 0.85) this.outside = true;
    else if (this.outside && pin.raw > pin.z0 * 1.15) this.outside = false;
    const z = Math.max(min, Math.min(MAX_ZOOM, crispNear(this.camera.zoom)));
    this.zoomTo(z, pin.mid.x, pin.mid.y);
  }

  private bindInput(): void {
    const c = this.canvas;
    const local = (e: PointerEvent | WheelEvent) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    c.addEventListener('pointerdown', (e) => {
      // Quien toca la escena manda: ya no se reencuadra lo último enfocado.
      this.aim = null;
      c.setPointerCapture(e.pointerId);
      const p = local(e);
      this.pointers.set(e.pointerId, p);
      if (this.pointers.size === 1) {
        this.press = { x: p.x, y: p.y, moved: false, time: performance.now() };
        this.camera.stopInertia();
        // Con el dedo, lo que se va a tocar se marca ya al apoyarlo (como el ratón al pasar).
        if (e.pointerType !== 'mouse') {
          clearTimeout(this.pressMarkTimer);
          this.hoverAt(p, false);
        }
        // Sobre alguien que se puede coger, el dedo lo lleva; si no, mueve la cámara.
        const live = this.liveRaid;
        const who = this.targets
          ? null
          : live
            ? this.raidGrab(p)
            : this.raid
              ? null
              : this.heroAt(p.x, p.y);
        const w = this.camera.toWorld(p.x, p.y);
        const grab = this.grabbable ? this.roomRect(this.grabbable) : null;
        if (who && (live || this.cb.canDrag?.(who)))
          this.drag = {
            id: who,
            x: p.x,
            y: p.y,
            moved: false,
            room: null,
            ok: false,
            from: this.crowd.where(who),
          };
        else if (
          grab &&
          w.x >= grab.x &&
          w.x < grab.x + grab.w &&
          w.y >= grab.y &&
          w.y < grab.y + grab.h
        )
          this.roomDrag = { id: this.grabbable!, x: p.x, y: p.y, moved: false, rect: grab };
        else {
          this.camera.dragging = true;
          this.holdRoom(w, p);
        }
      } else if (this.pointers.size === 2) {
        this.cancelDrag();
        this.clearHover();
        const [a, b] = [...this.pointers.values()];
        // El pellizco manda: se para el zoom animado que hubiera y se sigue desde donde va.
        this.zoomAnim = null;
        this.pinch = {
          d0: Math.max(1, Math.hypot(a!.x - b!.x, a!.y - b!.y)),
          z0: this.camera.zoom,
          mid: this.between(a!, b!),
          raw: this.camera.zoom,
        };
        if (this.press) this.press.moved = true;
      }
    });
    c.addEventListener('pointermove', (e) => {
      const p = local(e);
      const prev = this.pointers.get(e.pointerId);
      if (!prev) {
        this.hoverAt(p, true);
        return;
      }
      this.pointers.set(e.pointerId, p);
      if (this.pointers.size === 2) {
        const pin = this.pinch;
        if (!pin) return;
        // El zoom sigue a los dedos sin saltos (al soltar, se ajusta a uno nítido: `endPinch`) y
        // lo que había entre ellos sigue entre ellos, también si se mueven a la vez.
        const [a, b] = [...this.pointers.values()];
        const mid = this.between(a!, b!);
        if (this.raid && isBeta()) this.raidFollow = false;
        pin.raw = (pin.z0 * Math.hypot(a!.x - b!.x, a!.y - b!.y)) / pin.d0;
        const z = Math.max(this.minZoom(this.cssW, this.cssH), Math.min(MAX_ZOOM, pin.raw));
        this.camera.zoomAround(z, pin.mid.x, pin.mid.y);
        this.camera.drag(mid.x - pin.mid.x, mid.y - pin.mid.y, 0);
        pin.mid = mid;
        this.fitCanvas();
        this.placeCanvas();
        return;
      }
      if (this.drag) {
        this.moveDrag(p);
        if (this.drag?.moved) this.clearHover();
        return;
      }
      if (this.roomDrag) {
        const d = this.roomDrag;
        d.x = p.x;
        d.y = p.y;
        if (!d.moved && this.press && Math.hypot(p.x - this.press.x, p.y - this.press.y) > 6) {
          d.moved = true;
          this.press.moved = true;
          this.cb.onRoomDrag?.(d.id);
          this.cb.onSound?.('click', 0.4);
        }
        if (d.moved) {
          this.clearHover();
          this.cb.onHover?.(null, null);
        }
        return;
      }
      const now = performance.now();
      const dt = (now - (this.press?.time ?? now)) / 1000;
      if (this.press) {
        if (Math.hypot(p.x - this.press.x, p.y - this.press.y) > 5) {
          this.press.moved = true;
          clearTimeout(this.longPress);
        }
        this.press.time = now;
      }
      if (this.press?.moved) {
        c.style.cursor = 'grabbing';
        // En el asalto, arrastrar la vista deja de seguir la pelea (hasta «Seguir la pelea»).
        if (this.raid && isBeta()) this.raidFollow = false;
        this.camera.drag(p.x - prev.x, p.y - prev.y, dt);
        this.clearHover();
        this.cb.onHover?.(null, null);
      }
    });
    const end = (e: PointerEvent) => {
      clearTimeout(this.longPress);
      const p = local(e);
      if (this.roomDrag?.moved) {
        this.pointers.delete(e.pointerId);
        this.endRoomDrag(p);
        this.press = null;
        return;
      }
      this.roomDrag = null;
      if (this.drag?.moved) {
        this.pointers.delete(e.pointerId);
        this.endDrag();
        this.press = null;
        return;
      }
      this.drag = null;
      const wasClick = this.press && !this.press.moved && this.pointers.size === 1;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.endPinch();
      if (this.pointers.size === 0) {
        this.camera.release();
        if (e.pointerType !== 'mouse') {
          clearTimeout(this.pressMarkTimer);
          this.pressMarkTimer = window.setTimeout(() => this.clearHover(), 250);
        }
        if (wasClick) {
          swallowGhostClick(c);
          this.click(p.x, p.y);
        }
        this.press = null;
        c.style.cursor = 'grab';
      }
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', (e) => {
      this.pointers.delete(e.pointerId);
      if (e.pointerType !== 'mouse') this.clearHover();
      if (this.pointers.size < 2) this.endPinch();
      this.cancelDrag();
      if (this.roomDrag?.moved) this.cb.onRoomDrop?.();
      this.roomDrag = null;
      this.camera.release();
      this.press = null;
    });
    c.addEventListener('pointerleave', () => {
      if (!this.pointers.size) {
        this.clearHover();
        this.cb.onHover?.(null, null);
      }
    });
    c.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.aim = null;
        // La rueda acerca y aleja (hacia donde apunta el ratón); de lado o con mayúsculas, mueve.
        const side = e.shiftKey ? e.deltaY || e.deltaX : e.deltaX;
        if (!e.ctrlKey && Math.abs(side) > Math.abs(e.deltaY) * (e.shiftKey ? 0 : 1)) {
          this.camera.drag(-side, 0, 0);
          return;
        }
        // Una rueda da saltos de unos 100; un panel táctil, muchos pasitos: se van sumando, y
        // tras cada paso de zoom se espera un momento (si no, un solo gesto lo cruzaría entero).
        const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1;
        const now = performance.now();
        if (now - this.wheelAt < 140) {
          this.wheel = 0;
          return;
        }
        this.wheel += e.deltaY * unit * (e.ctrlKey ? 4 : 1);
        if (Math.abs(this.wheel) < 40) return;
        const p = local(e);
        this.zoomAt(this.wheel < 0 ? 1 : -1, p.x, p.y);
        this.wheel = 0;
        this.wheelAt = now;
      },
      { passive: false },
    );
  }
}

/**
 * Tras un toque en la escena, el navegador manda un «click» al mismo punto. Si el toque ha
 * abierto algo encima (la ficha de un héroe), ese click cae en lo nuevo: en el fondo, que la
 * cierra al momento (en horizontal parecía que tocar a un héroe no hacía nada), o en un botón
 * de la ficha. Se descarta el click que llegue enseguida fuera del lienzo.
 */
function swallowGhostClick(canvas: HTMLCanvasElement): void {
  const stop = (e: MouseEvent) => {
    // El click fantasma ha caído en el lienzo (no se abrió nada encima): ya pasó, se deja de
    // vigilar. Si no, el siguiente toque en un botón (el reloj) en esos 400 ms se perdía.
    if (e.target === canvas) return done();
    e.preventDefault();
    e.stopPropagation();
    done();
  };
  const done = () => {
    window.removeEventListener('click', stop, true);
    clearTimeout(t);
  };
  window.addEventListener('click', stop, true);
  const t = setTimeout(done, 400);
}
