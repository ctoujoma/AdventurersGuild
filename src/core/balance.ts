/**
 * Todas las constantes de equilibrio en un solo sitio, para ajustarlas con el simulador
 * (`npm run sim`) sin tocar la lógica.
 */
import type { RoomType } from '../data/rooms';
import type { Danger, Facilities, Outcome } from './model';
import type { SkillId } from './party';
import { type Msg, msg, t } from '../textos';

export const DAYS = 30;
export const DEBT = 1000;
/** Pagos mínimos al prestamista. Cada pago incluye los salarios de la semana. */
export const SCHEDULE: readonly { day: number; amount: number }[] = [
  { day: 7, amount: 110 },
  { day: 14, amount: 200 },
  { day: 21, amount: 260 },
  { day: 28, amount: 430 },
];

/**
 * Los abalorios de Fausto: el tesoro con que empieza toda partida (con el oro de salida caben en
 * la cámara del principio, 400: venderlos el primer día no pierde nada). Son el respiro de quien
 * no llega a un pago.
 */
export const KEEPSAKE_VALUE = 200;

export const START = {
  gold: 160,
  fac: {
    dorm: 1,
    enf: 0,
    tab: 1,
    mapas: 0,
    arm: 0,
    cap: 0,
    forja: 0,
    establo: 0,
    patio: 0,
    empal: 0,
    torre: 0,
    vet: 0,
  } as Facilities,
  heroes: 2,
  candidates: 3,
  quests: 4,
};

/**
 * Coste de subir a cada nivel (índice = nivel nuevo); el nivel máximo es el último. Los niveles 4
 * y 5, más caros (usuario, 28 de noviembre, tras la auditoría del oro: en el modo libre sobraba
 * dinero): el 4, un 40 % más (750 → 1.050) y el 5 del salón, un 50 % (1.200 → 1.800).
 */
export const UPGRADE_COST: Record<keyof Facilities, readonly number[]> = {
  dorm: [0, 80, 170, 420, 1050],
  enf: [0, 100, 230, 450],
  // El 5 (salón de banquetes): 2 de Atractivo más (ver `salonAppeal`).
  tab: [0, 90, 250, 450, 1050, 1800],
  mapas: [0, 120, 340, 620],
  arm: [0, 150, 380, 650],
  cap: [0, 110, 320, 600],
  forja: [0, 180, 360, 640],
  establo: [0, 140, 300],
  patio: [0, 160, 340],
  empal: [0, 120, 260],
  torre: [0, 200, 380, 600],
  vet: [0, 220, 420, 700],
};

/**
 * La escalera de los héroes (usuario, 22 de noviembre): veterano desde el nivel 8 (primer caché,
 * cuartos de veteranos, expediciones), maestro desde el 12 (segundo caché) y nivel máximo 15.
 * Quien ya era veterano con la regla de antes (nivel 4) lo sigue siendo (`Hero.vet`).
 */
export const VET_LEVEL = 8;
export const MASTER_LEVEL = 12;
export const LEVEL_MAX = 15;
/** Moral extra por noche y tope de moral extra de los veteranos, por nivel del ala. */
export const VET_REST = [0, 4, 8, 12] as const;
export const VET_CAP = [0, 10, 15, 20] as const;
/** Veterano sin cama en el ala: moral de menos por noche y tope de moral más bajo. */
export const VET_SNUB_REST = 2;
export const VET_SNUB_CAP = 10;

/** Dormitorio de nivel 4 (dosel y alfombras): moral extra por noche para todos los de casa. */
export const DORM_REST = [0, 0, 0, 0, 2] as const;
/** Torre de nivel 3 (almenara encendida): las bandas se lo piensan más. */
export const TOWER_DETER = 0.75;

/** Patio de entrenamiento: experiencia por noche descansando, por nivel. */
/** Experiencia por noche en el patio: poca, y nunca hace subir de nivel (se queda en 99). */
export const TRAINING_XP = [0, 1, 2] as const;
/** Experiencia por defender un asalto ganado (sí sube de nivel). */
export const RAID_XP = 25;
export const facilityMax = (k: keyof Facilities) => UPGRADE_COST[k].length - 1;

/** El Roble: coste de cada nivel (el 1 es arreglarlo de la ruina; ver `core/roble.ts`). */
export const ROBLE_COST = [0, 250, 550, 1000];
/**
 * Salas: coste de cada nivel (índice = nivel nuevo; el 1 es construirla o arreglarla). Las
 * que sustituyen a una instalación de antes cuestan lo mismo que ella.
 */
export const ROOM_COST: Record<RoomType, readonly number[]> = {
  recibidor: [0, 100, 150, 320],
  salon: UPGRADE_COST.tab,
  cocina: [0, 100, 220, 400, 1050],
  bodega: [0, 100, 220, 400, 1050],
  tesoro: [0, 120, 260, 480, 1250],
  dormitorio: UPGRADE_COST.dorm,
  enfermeria: UPGRADE_COST.enf,
  capilla: UPGRADE_COST.cap,
  mapas: UPGRADE_COST.mapas,
  armeria: UPGRADE_COST.arm,
  forja: UPGRADE_COST.forja,
  veteranos: UPGRADE_COST.vet,
  torre: UPGRADE_COST.torre,
  servicio: [0, 80, 170, 380],
  despensa: [0, 80, 180, 360],
  armas: [0, 150, 320, 520, 1200],
  tiro: [0, 150, 320, 520, 1200],
  biblioteca: [0, 150, 320, 520, 1200],
  sastreria: [0, 160, 340, 620],
  pintor: [0, 140, 300, 520],
  almacen: [0, 90, 200, 400],
  alquimia: [0, 220, 420, 700],
  roble: ROBLE_COST,
};
export const roomMax = (t: RoomType) => ROOM_COST[t].length - 1;
/** Mejorar una sala más ancha que la de serie cuesta este recargo por hueco de más. */
export const ROOM_SIZE_COST = 0.5;
/** Ampliar: cada hueco nuevo cuesta esta parte de lo que costó subir un hueco a su nivel. */
export const EXTEND_RATE = 0.6;
/** Mover una sala: por hueco. */
export const MOVE_COST = 15;
/** Al destruir una sala se devuelve esta parte de lo gastado en ella. */
export const DEMOLISH_REFUND = 0.5;
/** Excavar un hueco, según la profundidad (índice = plantas bajo tierra). */
export const DIG_COST = [0, 60, 90, 130, 180, 240, 310] as const;
/** Ancho del edificio en huecos: al empezar y como mucho, comprando solares a la derecha. */
export const START_COLS = 4;
export const MAX_COLS = 7;
/** Precio de cada solar nuevo (índice = solares ya comprados). */
export const PLOT_COST = [150, 250, 400] as const;
/**
 * El anexo («patio trasero»): un segundo edificio a la derecha, con un jardín en medio en el
 * que no se construye. Se compra con el edificio ya a todo lo ancho, empieza en el hueco
 * `WING_COL` (así el jardín mide `GARDEN_W` huecos) y se excava bajo él
 * y, desde la segunda planta, bajo el jardín (ver `bajoSuelo`).
 */
export const GARDEN_W = 3;
export const WING_COL = MAX_COLS + GARDEN_W;
/** Huecos del anexo al comprarlo y como mucho (los de más, con solares como los de siempre). */
export const WING_START = 3;
export const WING_MAX = 5;
/**
 * Su sitio en la cuadrícula: pasado el anexo más ancho, con un patio de `ROBLE_PATIO` huecos en
 * medio; mide `ROBLE_W` huecos y `ROBLE_H` plantas (cada nivel arregla una: ver `roble.ts`).
 */
export const ROBLE_PATIO = 2;
export const ROBLE_COL = WING_COL + WING_MAX + ROBLE_PATIO;
export const ROBLE_W = 3;
export const ROBLE_H = 3;
/** Rango que pide (índice de `RANKS`: plata) y lo que cuesta. */
export const WING_RANK = 2;
export const WING_COST = 1200;
/** Precio de cada solar del anexo (índice = los ya comprados). */
export const WING_PLOT_COST = [500, 650] as const;
/** Salas que no se pueden poner en el anexo (de momento, ninguna: es igual que el edificio). */
export const NOT_IN_WING: readonly RoomType[] = [];
/** Plantas como máximo sobre el suelo (con el rango más alto) y bajo tierra. */
export const MAX_UP = 6;
export const MAX_DOWN = DIG_COST.length - 1;
/** Precio de un tramo de escalera: el primero y lo que sube con cada tramo que ya hay. */
export const STAIR_COST = 50;
export const STAIR_STEP = 10;

/** Camas: las de los dormitorios y, con el ala de veteranos, dos más por nivel. */
export const capacity = (dorm: number, vet = 0) => 2 + 2 * dorm + 2 * vet;
/**
 * Segundos que dura un día con el juego abierto (a velocidad normal): unos 250 de jornada y
 * unos 108 de noche (desde `WORK_END`).
 */
export const DAY_SECONDS = 360;
/**
 * «Tiempo que corre solo»: con el juego cerrado o en segundo plano el día dura esto en segundos
 * reales (abierto, `DAY_SECONDS`): un día de juego por cada día real (usuario, 22 de noviembre). Al volver se simula de
 * golpe, hasta `AWAY_MAX_DAYS` días; los asaltos, menos probables (`AWAY_RAID`) y resueltos
 * solos. Menos de `AWAY_MIN_SECONDS` fuera no cuenta.
 */
export const AWAY_DAY_SECONDS = 86400;
export const AWAY_MAX_DAYS = 8;
export const AWAY_RAID = 0.4;
export const AWAY_MIN_SECONDS = 20;
/**
 * Incidentes (`core/incidents.ts`): de media uno cada tanto (segundos del reloj del día: uno al
 * día), desde este día, y lo que sube pagarlos por cada rango.
 */
export const INCIDENT_EVERY = 300;
export const INCIDENT_FROM_DAY = 2;
/** Si ya hay quien sepa arreglarlo en la sala, se pone a ello solo al cabo de esto (s). */
export const INCIDENT_REACT = 3;
/** El de guardia en la cámara se echa encima del ladrón (de día o de noche) al cabo de esto (s). */
export const GUARD_REACT = 1;
export const INCIDENT_RANK_COST = 5;
/** Rumores de la barra: cada cuánto (s de reloj, de media), cuánto se oyen y desde qué día. */
export const RUMOR_EVERY = 420;
export const RUMOR_SECS = 15;
export const RUMOR_FROM_DAY = 2;
/** Lo que paga de más un encargo de rumor, y la parte de legendarios en su botín. */
export const RUMOR_PAY = 1.4;
export const RUMOR_LEGEND = 0.3;
/** Paga mínima de un encargo de rumor, por cada rango (cobre cuenta 1). */
export const RUMOR_MIN_PAY = 80;
/** Parte del día desde la que es anochecer y se puede cerrar la taberna. */
export const DUSK = 0.68;
/**
 * La jornada (partes del día): de cuando llegan a su puesto por la mañana a cuando se van a
 * dormir (la escena manda a todos a la cama a esa hora). Fuera de ella, nadie trabaja: los
 * talleres no avanzan y la cocina, la bodega o el entrenamiento no suman. Un día entero de
 * jornada rinde lo mismo que antes rendía el día entero.
 */
export const WORK_START = 0.05;
export const WORK_END = 0.7;
/**
 * La noche: desde que se van a dormir (`WORK_END`) hasta que acaba el día. «Pasar la noche»
 * hace correr el reloj `NIGHT_RUSH` veces más deprisa hasta el amanecer (ver `nightLeft`).
 */
export const NIGHT_RUSH = 16;
/** Entregas en que llega la caja del día, repartidas hasta el anochecer. */
export const DELIVERIES = 8;
/** Trofeos: cuántos caben en la pared del salón, el Atractivo de cada uno y la fama al conseguirlos. */
export const TROPHY_SLOTS = 4;
export const TROPHY_APPEAL = 2;
export const TROPHY_REP = 1;
/** Días de cama que se recuperan cada noche. */
export const healRate = (enf: number) => 1 + enf;

/**
 * Rangos del gremio (usuario, 25 dic: siete, con tres escalones cada uno): `id` (y clave de
 * `etiquetas.rangos`), nombre escrito, la fama con la que se entra (`at`, el escalón I) y la de
 * los tres escalones. Cada escalón pide entre un 30 y un 50 % más que el anterior (28 dic): lo que
 * se gana al día se triplica en una partida, y con la curva de antes se acababan el día 75.
 */
export const RANKS: readonly {
  id: string;
  name: string;
  at: number;
  pasos: readonly [number, number, number];
}[] = (
  [
    ['cobre', [0, 12, 25]],
    ['hierro', [35, 55, 80]],
    ['plata', [110, 160, 220]],
    ['oro', [300, 410, 550]],
    ['platino', [720, 950, 1250]],
    ['mitril', [1650, 2200, 2900]],
    ['leyenda', [3800, 5000, 6600]],
  ] as const
).map(([id, pasos]) => ({ id, name: t(`etiquetas.rangos.${id}`), at: pasos[0], pasos }));

/** La fama con la que se entraba en cada rango hasta el 28 de diciembre (ver `estrenaCurva`). */
export const RANGOS_ANTES = [0, 40, 100, 180, 300, 650, 1500] as const;

const ULTIMO = RANKS.length * 3 - 1;
/** Pasada Leyenda III, escalones sin fin (IV, V…): cada uno pide esto más que el anterior. */
const SIN_FIN = 1.3;
/** La fama del escalón `n` pasada Leyenda III (1: el IV). */
function sinFin(n: number): number {
  const [, dos, tres] = RANKS.at(-1)!.pasos;
  let at = tres;
  for (let i = 1; i <= n; i++) at += Math.round(((tres - dos) * SIN_FIN ** i) / 100) * 100;
  return at;
}

/** El escalón del gremio, contado desde Cobre I (0). Los rangos van de tres en tres. */
export function gradoDe(rep: number): number {
  let g = 0;
  RANKS.forEach((r, k) => r.pasos.forEach((at, p) => rep >= at && (g = k * 3 + p)));
  if (g === ULTIMO) while (rep >= sinFin(g - ULTIMO + 1)) g++;
  return g;
}
/** La fama con la que se llega a un escalón. */
export const gradoAt = (g: number): number =>
  g > ULTIMO ? sinFin(g - ULTIMO) : RANKS[Math.floor(g / 3)]!.pasos[g % 3]!;
/** El rango de un escalón (índice de `RANKS`). */
export const gradoRango = (g: number) => Math.min(RANKS.length - 1, Math.floor(g / 3));
/** El número del escalón dentro de su rango: 1, 2, 3 (y en el último, 4, 5…). */
export const gradoPaso = (g: number) => g - gradoRango(g) * 3 + 1;
/** «II», «IV»… (los escalones se cuentan en romanos). */
export function romano(n: number): string {
  let out = '';
  for (const [v, r] of [
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ] as const)
    while (n >= v) {
      out += r;
      n -= v;
    }
  return out;
}
/** «plata II», para guardarlo en un texto. */
export const gradoMsg = (g: number): Msg =>
  msg('rangos.grado', { rango: rankMsg(gradoRango(g)), n: romano(gradoPaso(g)) });

/** Días que descansa un jefe vencido antes de volver a su guarida (`core/guaridas.ts`). */
export const GUARIDA_DIAS = 10;
/** Al vencerlo otra vez: la fama (muy poca), los materiales de más y lo que cae una legendaria. */
export const GUARIDA_FAMA = 1;
export const GUARIDA_MATS = 4;
export const GUARIDA_LEYENDA = 0.15;

/** Al estrenar los escalones, la fama de las partidas de antes baja hasta aquí (Platino I). */
export const FAMA_ESTRENO = RANKS[4]!.at;
/** La bolsa de oro de los escalones II y III, por rango; pasado Leyenda III, la última. */
export const BOLSA_GRADO: readonly (readonly [number, number])[] = [
  [40, 60],
  [80, 120],
  [150, 220],
  [250, 350],
  [500, 700],
  [900, 1200],
  [1500, 2000],
];
/** La calidad de las tres piezas a elegir al entrar en un rango (índice de `RANKS`). */
export const PIEZA_RANGO = [1, 1, 2, 2, 3, 3, 4] as const;

/**
 * El oro de los objetivos de contar, por rango (índice de `RANKS`): a más rango, la caja es más
 * grande y el premio tiene que seguir notándose (usuario, 27 de noviembre).
 */
export const GOAL_RANK_GOLD = [1, 1.5, 2.5, 4, 6] as const;

/** El nombre de un rango (índice de `RANKS`), para guardarlo en un texto. */
export const rankMsg = (r: number): Msg => msg(`etiquetas.rangos.${RANKS[r]!.id}`);

/**
 * Lo que abre cada rango del gremio (índice de `RANKS`): las plantas sobre la baja y los niveles
 * de sala que llegaron después. Los de antes no piden nada, para no quitarle nada a nadie.
 */
export const FLOORS_BY_RANK = [4, 4, 5, 6, 6] as const;
export const LEVEL_RANK: Partial<Record<RoomType, Partial<Record<number, number>>>> = {
  capilla: { 3: 1 },
  mapas: { 3: 1 },
  armeria: { 3: 1 },
  forja: { 3: 1 },
  veteranos: { 3: 2 },
  torre: { 3: 2 },
  tesoro: { 4: 3 },
  dormitorio: { 4: 3 },
  cocina: { 4: 3 },
  bodega: { 4: 3 },
  armas: { 4: 4 },
  tiro: { 4: 4 },
  biblioteca: { 4: 4 },
  // Las salas nuevas se abren con un rango (construirlas es su nivel 1).
  sastreria: { 1: 1, 3: 2 },
  alquimia: { 1: 2, 3: 3 },
  pintor: { 1: 1, 3: 2 },
  almacen: { 3: 2 },
  // El Roble: hierro, plata y oro (además, tras la deuda: ver `roble.ts`).
  roble: { 1: 1, 2: 2, 3: 3 },
};
/** Rango que pide un nivel de sala (0: ninguno). */
export const levelRank = (t: RoomType, level: number) => LEVEL_RANK[t]?.[level] ?? 0;
/** Plantas sobre la baja que se pueden ocupar con ese rango. */
export const floorsFor = (rank: number) =>
  FLOORS_BY_RANK[Math.max(0, Math.min(rank, FLOORS_BY_RANK.length - 1))]!;
/** Primer rango que abre la planta `f` sobre la baja. */
export const floorRank = (f: number) => FLOORS_BY_RANK.findIndex((n) => n >= f);

export function rankIndex(rep: number): number {
  let i = 0;
  RANKS.forEach((r, k) => {
    if (rep >= r.at) i = k;
  });
  return i;
}

/**
 * El rango para lo que crece con él y se ajustó con cinco (asaltos, incidentes, botín…): de Platino
 * para arriba, como en Platino.
 */
const RANGO_TOPE = 4;
export const rangoTope = (rep: number) => Math.min(RANGO_TOPE, rankIndex(rep));
/**
 * El rango con sus tercios, para los encargos: cada escalón los hace más duros y mejor pagados
 * (`perHero`, en `generate.ts`).
 */
export const rangoEncargos = (rep: number) => gradoDe(rep) / 3;

export const BOARD_SIZE = (tab: number, mapas = 0) => 3 + Math.min(2, tab) + mapas;
/** Cada cuántos días llega un candidato nuevo. */
export const CANDIDATE_EVERY = 2;
export const MAX_CANDIDATES = 3;

export const XP_PER_LEVEL = 100;
export const XP: Record<Outcome, number> = {
  'Éxito brillante': 50,
  Éxito: 40,
  'Éxito parcial': 25,
  Fracaso: 15,
  Desastre: 15,
};
export const PAY: Record<Outcome, number> = {
  'Éxito brillante': 1.25,
  Éxito: 1,
  'Éxito parcial': 0.35,
  Fracaso: 0,
  Desastre: 0,
};
/** La fama de un encargo: si sale bien, según su peligro (0 a 3); si no, siempre la misma. */
const REP: Record<Outcome, number | readonly [number, number, number, number]> = {
  'Éxito brillante': [4, 4, 6, 8],
  Éxito: [3, 3, 4, 6],
  'Éxito parcial': 1,
  Fracaso: -3,
  Desastre: -6,
};
export function famaEncargo(outcome: Outcome, danger: Danger): number {
  const r = REP[outcome];
  return typeof r === 'number' ? r : r[danger];
}
/**
 * Probabilidad base de herida por héroe según el resultado (un guerrero en el grupo la reduce a la
 * mitad a sus compañeros, `WARRIOR_GUARD`).
 */
export const INJURY: Record<Outcome, number> = {
  'Éxito brillante': 0.04,
  Éxito: 0.1,
  'Éxito parcial': 0.25,
  Fracaso: 0.45,
  Desastre: 0.7,
};
/**
 * La vida que quitan los encargos sin pelea: a todos, un rasguño según el resultado; al que se
 * hiere (`INJURY`), además, una herida de `WOUND_HP` (entre los dos, al azar). Las dos, por el
 * peligro (`DANGER_HP`). Nadie llega a 0 así: la baja la decide `CASUALTY`.
 */
export const SCRATCH_HP: Record<Outcome, number> = {
  'Éxito brillante': 0,
  Éxito: 0.02,
  'Éxito parcial': 0.04,
  Fracaso: 0.06,
  Desastre: 0.1,
};
export const WOUND_HP = [0.3, 0.65] as const;
export const DANGER_HP = [0.7, 0.9, 1.1, 1.3] as const;
/** Quien cae en una pelea y no es la baja: grave, con esta vida (entre los dos). */
export const DOWNED_HP = [0.04, 0.15] as const;
/**
 * Muerte por sobredaño (CB5): en las peleas del motor (jefes, expediciones y asaltos) solo puede
 * morir quien cae, con la probabilidad del sitio por un factor que crece con el sobredaño (cuánto
 * por debajo de 0 le dejó el golpe que le tumbó, en partes de su vida entera): cada `OVER_REF` por
 * debajo, una vez la del sitio, hasta `OVER_MAX` veces. Poco por debajo, casi nunca; muy por
 * debajo, bastante. Cubrirse a tiempo o la Guardia evitan los golpes que matan.
 *
 * Las del sitio (`RAID_FALL_DEATH`, `EXP_FALL_DEATH`, `FIGHT_DEATH`) están calibradas para que haya las
 * mismas bajas que con la regla de antes en las mismas peleas (`npm run combate -- --modo bajas`);
 * la de la expedición, luego, con la partida simulada (ver `EXP_FALL_DEATH`).
 * Los encargos sueltos siguen con su tirada y `CASUALTY` hasta que pelee el motor (T4.2, CB1).
 */
export const OVER_REF = 0.15;
export const OVER_MAX = 4;
export const overFactor = (over: number) => Math.min(OVER_MAX, Math.max(0, over) / OVER_REF);
/**
 * Probabilidad de morir de quien cae: la del sitio (`base`) por su sobredaño. Sin sobredaño que
 * medir (cayó por un suceso, o una pelea de antes de apuntarlo), `plain` (la regla de antes).
 */
export const deathOdds = (base: number, over: number | undefined, plain = base) =>
  over === undefined ? plain : Math.min(1, base * overFactor(over));
/**
 * En casa (asaltos) quien cae se salva casi siempre: muere así de raro con un sobredaño de
 * `OVER_REF` (`RAID_FALL_DEATH`). Antes, `RAID_DEATH` a todo el que caía (y aún sin sobredaño).
 * Recalibrada con la ficha (T2.2) para las mismas bajas que sin Beta en la rejilla de
 * `npm run combate -- --modo bajas`.
 */
export const RAID_DEATH = 0.01;
export const RAID_FALL_DEATH = 0.033;
/**
 * Contra un jefe (las peleas del motor de los encargos), según el peligro: cada uno que cae, con
 * un sobredaño de `OVER_REF`. Antes, la baja salía de `CASUALTY` por el resultado (perder a
 * peligro 3: 90 %, aunque nadie cayera). Hoy todos los jefes van a peligro 3 (el único medido);
 * las demás, en la misma proporción que `CASUALTY` en un fracaso. Recalibrada con la ficha y los
 * jefes v2 (T2.2) para las mismas bajas que sin Beta en la rejilla de `--modo bajas`.
 */
export const FIGHT_DEATH = [0, 0.025, 0.355, 0.457] as const;
/**
 * Los encargos con el motor (T4.2: CB1 y U2; solo con Beta). Un encargo son pruebas del camino
 * (los desafíos de Trampas, Arcano y Supervivencia, con su tirada de siempre) más la pelea (el de
 * Combate, con la fuerza que pide; ver `core/poder.ts`). Sin desafío de Combate solo hay pelea si
 * algo sale mal («les pillaron»). Las pruebas preparan la pelea:
 *
 * - Trampas: bien, pegan primero; mal, una trampa (`trampaHp` de vida, el Bloqueo para su parte) o
 *   la alarma (un enemigo más y `alarma` más de fuerza), mitad y mitad.
 * - Supervivencia: mal, llegan cansados (`cansadoHp` de vida menos).
 * - Arcano: bien, descubren el giro (no endurece la pelea); mal, el enemigo empieza protegido
 *   (`arcanoDef` de defensa), salvo que alguien lleve Amparo.
 * - Emboscada del viaje (`emboscada`, por peligro): el explorador y la Alerta, cada uno a su vez,
 *   la ven venir la mitad de las veces (`SCOUT_AMBUSH`); si no, el enemigo pega primero.
 *
 * El resultado: si pierden, fracaso (desastre si además les pillaron en una emboscada, como en la
 * tirada; parcial si lo suyo no era la pelea y la prueba principal salió); si ganan (o no hay
 * pelea), éxito si salen todas las pruebas y parcial si no; brillante, si además las pruebas eran fáciles (como
 * en la tirada: de media, más del 80 %) y, si hubo pelea, nadie cae y acaban con más de
 * `brillanteHp` de vida de media (0: basta con que nadie caiga). La baja, solo de quien cae (CB5):
 * `QUEST_DEATH` por el peligro, por lo brutal del golpe (`deathOdds`).
 *
 * Recalibrado con dos filas (#360) y el motor en los encargos (#361) para que, con Beta, `npm run
 * sim -- --beta` dé misiones, oro y bajas parecidos a los de antes (`docs/combate-cifras.md`,
 * «Recalibrado con Beta»): las trampas, el cansancio, Arcano, la alarma, les pillan y la
 * emboscada del viaje, a menos de lo que se puso a ojo (la emboscada por peligro, a una cuarta parte).
 */
export const PRUEBA = {
  trampaHp: 0.1,
  cansadoHp: 0.05,
  arcanoDef: 2,
  pillados: 0.4,
  alarma: 0.15,
  emboscada: [0.005, 0.015, 0.03, 0.05],
  brillanteHp: 0,
} as const;
export const QUEST_DEATH = [0.03, 0.1, 0.25, 0.4] as const;
/**
 * El tablón pone la pelea de los encargos (el desafío de Combate, con Beta) a esta parte del poder
 * de casa (`homeFight`). Con 0,92 «a su medida» se ganaba algo más de la mitad, como contra los
 * jefes (T2.2), pero el juego quedaba mucho más duro que con la tirada (perder la pelea es
 * fracaso): a 0,57, el sim con Beta vuelve a las cifras de antes y «a su medida» sale bien el
 * 65–75 % (`npm run combate -- --motor 2 --tabla encargo-tablon`). R3b (usuario, punto medio): a
 * 0,76 la pelea normal se gana un 89–95 % con «Auto» (`npm run ritmo`) y el encargo «a su medida»
 * sale bien un 55–66 %, con un 6–8 % de fracaso por perder la pelea.
 */
export const PELEA_MEDIDA = 0.76;
/**
 * Con Beta, la fuerza de un jefe de historia: escala con el nivel del grupo y con nada más (usuario,
 * 25 dic), así que equiparse, las habilidades y el árbol sí marcan diferencia. Por nivel, la que
 * cuatro héroes con el equipo de su nivel y sin árbol ganan unas ocho de cada diez con «Auto»
 * (`tools/jefes-medida.ts`); entre medias, en línea recta.
 */
export const JEFE_NIVEL: readonly (readonly [nv: number, fuerza: number])[] = [
  [1, 21],
  [3, 27],
  [5, 38],
  [8, 51],
  [11, 76],
  [15, 88],
];
/** Lo que aguanta cada uno sobre esa fuerza (los que traen más de lo suyo, menos). */
export const JEFE_PESO: Readonly<Record<string, number>> = {
  bestia: 0.92,
  archivero: 1.08,
  ahogado: 0.805,
  sierpe: 0.99,
  jabali: 0.935,
  reina: 0.82,
  dragona: 1.11,
};
/**
 * El nivel mínimo de cada jefe: con héroes de menos, no baja de ahí (algo por debajo del nivel con
 * que se suele llegar a su historia, `npm run sim`).
 */
export const JEFE_NIVEL_MIN: Readonly<Record<string, number>> = {
  bestia: 2,
  archivero: 5,
  ahogado: 8,
  sierpe: 9,
  jabali: 10,
  reina: 11,
  dragona: 12,
};
/**
 * Y para cuántos está pensada la pelea, vayan los que vayan (usuario, 27 dic): los tres primeros
 * jefes, en su historia, para tres (el cuarto la hace más fácil); los últimos (`JEFES_DE_CUATRO`)
 * y todas las revanchas, para cuatro (ir con menos cuesta más). Un encargo sin sitio para cuatro
 * (los de antes) es siempre de tres.
 */
export const JEFE_GRUPO = { 3: 0.66, 4: 0.85 } as const;
export const JEFES_DE_CUATRO: readonly string[] = ['sierpe', 'jabali', 'reina', 'dragona'];
/** Con Beta, las plazas del encargo de un jefe de historia (antes, al azar: a veces una sola). */
export const JEFE_PLAZAS = 4;
/**
 * De lo que pierden en la pelea de un encargo, la parte que se traen a casa (el resto se pasa al
 * recobrar el aliento, como `EXP_FIGHT_WEAR`). Quien cae vuelve grave igual. (Recalibrado: de
 * 0,5 a 0,25.)
 */
export const QUEST_FIGHT_WEAR = 0.25;
/** Lo que pierde de fama el gremio si se llevan algo o si es un saqueo (asalto por grados). */
export const RAID_SOME_REP = 1;
export const RAID_SACK_REP = 3;
export const MORALE: Record<Outcome, number> = {
  'Éxito brillante': 10,
  Éxito: 6,
  'Éxito parcial': 0,
  Fracaso: -8,
  Desastre: -15,
};
/** Monedas por punto de dificultad de un encargo (antes de peligro y duración). */
export const REWARD_PER_POINT = 5;
/** Probabilidad de que un fracaso acabe en desastre, por nivel de peligro. */
export const DISASTER = [0.05, 0.3, 0.6, 0.9] as const;
/**
 * Probabilidad de una baja (muerte o desaparición; con un clérigo, quizá solo una herida grave)
 * según el resultado y el peligro (A8): en lo difícil se pierde gente de vez en cuando (una baja
 * cada 15–20 encargos); en lo fácil, casi nunca. Como lo difícil rara vez sale del todo mal, buena
 * parte de esas bajas llegan en un éxito parcial. Medido con `npm run sim`.
 */
export const CASUALTY: Record<Outcome, readonly [number, number, number, number]> = {
  'Éxito brillante': [0, 0, 0, 0],
  Éxito: [0, 0, 0, 0],
  'Éxito parcial': [0, 0, 0.35, 0.6],
  Fracaso: [0, 0.05, 0.7, 0.9],
  Desastre: [0.5, 0.8, 1, 1],
};
/** Un clérigo salva a veces a quien iba a caer (se queda en herida grave con secuela). */
export const CLERIC_SAVE = 0.4;
/** Un cobarde, a veces, huye a tiempo y se salva. */
export const COWARD_FLEE = 0.4;
/** De las bajas, parte son desaparecidos (pueden volver; ver `returnChance`); el resto, muertos. */
export const LOST_SHARE = 0.7;
/** El giro oculto sube así la dificultad del primer desafío. */
export const TWIST_DIFF = 3;
/** Parte del oro que se queda un codicioso. */
export const GREED = 0.1;

// ---------- Clases ----------
/** Explorador: días que ahorra en viajes largos (desde SCOUT_MIN días) y cuánto reduce el desastre. */
export const SCOUT_MIN = 3;
export const SCOUT_DAYS = 1;
export const SCOUT_AMBUSH = 0.5;
/** Pícaro: oro extra cuando se cobra; además trae el objeto aunque el éxito sea parcial. */
export const ROGUE_GOLD = 0.1;
/** Guerrero: multiplica el riesgo de herida de sus compañeros. */
export const WARRIOR_GUARD = 0.5;
/** Clérigo: multiplica las pérdidas de moral del grupo (y a veces evita una baja, `CLERIC_SAVE`). */
export const CLERIC_SOLACE = 0.5;

// ---------- Moral ----------
/** Cansancio: moral que cuesta cada día fuera, sea cual sea el resultado. */
export const TRIP_FATIGUE = 4;
/** Moral que se recupera cada noche descansando en el gremio, según la taberna. */
export const restMorale = (tab: number) => 2 + tab;
/** Atractivo del salón por su nivel: dos por nivel y, en el salón de banquetes (5), dos más. */
export const salonAppeal = (level: number) => level * 2 + (level >= 5 ? 2 : 0);
/** Hasta dónde llega la moral solo descansando: una taberna mejor anima más. */
export const restCap = (tab: number) => 55 + 6 * tab;
/** Capilla: moral extra por noche y probabilidad de que vuelva un desaparecido. */
export const chapelRest = (cap: number) => 2 * cap;
export const RETURN_CHANCE = [0.5, 0.7, 0.85, 0.95] as const;
export const returnChance = (cap: number) =>
  RETURN_CHANCE[Math.min(cap, RETURN_CHANCE.length - 1)]!;

/**
 * El arcón (lo que no lleva puesto nadie), por separado el equipo y los tesoros: lo que cabe sin
 * armería en uso y lo que suma cada hueco de la armería según su nivel (índice = nivel). Más
 * ancha, más cabe (el usuario, 8 de diciembre: así el tamaño de la armería cuenta). Lo que no
 * cabe se vende al anochecer, lo que menos vale primero (`core/arcon.ts`).
 */
export const ARCON_BASE = { equipo: 10, tesoro: 8 } as const;
export const ARCON_STORE = {
  equipo: [0, 10, 15, 20, 25],
  tesoro: [0, 6, 10, 14, 18],
} as const;

/** Armería: lo que suma a cada héroe según su nivel. */
export const ARMORY: readonly Partial<Record<SkillId, number>>[] = [
  {},
  { Combate: 1 },
  { Combate: 1, Trampas: 1, Supervivencia: 1 },
  { Combate: 2, Trampas: 1, Supervivencia: 1 },
];

/** Probabilidad por noche de que alguien harto se vaya, y de que alguien desanimado pida aumento. */
export const DESERT_CHANCE = 0.35;
export const RAISE_CHANCE = 0.3;
export const RAISE_AMOUNT = 3;
export const RAISE_MORALE = 25;

// ---------- Veteranos y modo libre ----------
/**
 * Subida de sueldo al subir de nivel: los veteranos (desde `VET_LEVEL`) piden más (3 por nivel;
 * antes 5 y luego 4). Con 4 y cachés de 30 y 60, un héroe pasaba de 64 a la semana a nivel 7 a 354
 * a nivel 12 (×5,5) y la nómina se multiplicaba por cinco del día 35 al 60 (`npm run auditoria`;
 * usuario, 27 de noviembre: «suavizar»). Ahora: 108 a nivel 8, 274 a nivel 12 y 400 a nivel 15.
 */
export const levelRaise = (lvl: number) => (lvl < VET_LEVEL ? 2 * lvl : 3 * lvl);
/**
 * Modo libre: hay otros gremios pujando por los encargos y la comarca paga menos que en los
 * apuros de la deuda. Es lo mismo en todos los rangos (antes bajaba con el rango hasta la mitad
 * y, en oro y leyenda, los sueldos de los veteranos se comían la caja): `npm run oro`.
 */
export const FREE_PAY = 0.5;
/**
 * Y sube con el rango del gremio, por cada uno (con sus tercios): los veteranos cobran más de lo que
 * traían (usuario, 29 dic: «los sueldos son un estrés»; aprender en el árbol y templar también cuesta
 * oro). En Leyenda I, un 60 % más que en Cobre (al principio, un 78 %: sobraba; usuario, 30 dic).
 */
export const PAGA_RANGO = 0.1;
export const pagaLibre = (escalon: number) => FREE_PAY * (1 + PAGA_RANGO * Math.max(0, escalon));

/** Los grandes encargos (`core/grandes.ts`), por rango (de Cobre a Leyenda) cuando hace falta. */
export const GRANDE = {
  /** Con qué probabilidad es grande cada encargo que llega. */
  sale: [0, 0, 0.08, 0.14, 0.18, 0.22, 0.26],
  /** Los que puede haber a la vez en el tablón. */
  aLaVez: 2,
  /** Si se conoce algún enemigo con nombre, cuántos son contra uno. */
  rival: 0.65,
  /** Los demás: cuánto más duros y cuánto mejor pagados que uno corriente. */
  dureza: 1.12,
  paga: 1.8,
  /** Lo que paga uno contra un guardián, de menos a más. */
  oro: [
    [200, 300],
    [225, 350],
    [300, 475],
    [450, 725],
    [600, 1000],
    [800, 1250],
    [1000, 1550],
  ],
  /** Lo que pide un guardián, en partes del poder de los cuatro mejores de casa. */
  guardian: [0.75, 0.92],
  /** Contra un jefe, algo más; en su versión fuerte (rara vez, desde Platino), bastante más. */
  jefePaga: 1.15,
  fuerte: 0.25,
  fuertePaga: 1.7,
} as const;
/** El encargo humilde: desde qué rango y con qué escalón se mide (Cobre II). */
export const HUMILDE = { desde: 2, escalon: 1 / 3 } as const;
/** Caché: al hacerse veterano y maestro piden un plus fijo de sueldo. */
export const CACHE: Readonly<Record<number, number>> = { [VET_LEVEL]: 20, [MASTER_LEVEL]: 40 };
/**
 * Caché sin pagar: pierde esta moral al negárselo y, mientras no se le pague (se puede después,
 * desde su ficha), su tope de moral queda así de bajo.
 */
export const CACHE_OWED_MORALE = 15;
/** En modo libre se pagan salarios cada SALARY_EVERY días; dos impagos seguidos, quiebra. */
export const SALARY_EVERY = 7;
export const UNPAID_LIMIT = 2;
export const UNPAID_MORALE = -20;
export const REFUSE_MORALE = -10;
/** Rencor al negar un aumento: tope de moral de menos y días que dura. */
export const REFUSE_GRUDGE = { cap: 15, days: 7 } as const;
/** Lo que baja cada noche la moral de quien está por encima de su tope (rencor o sin su cuarto). */
export const OVER_CAP_DROP = 2;

// ---------- Asaltos ----------
/** Desde qué día pueden llegar asaltos y a partir de qué notoriedad empiezan a fijarse. */
export const RAID_FROM = 12;
export const RAID_NOTORIETY = 80;
/** Tope de probabilidad diaria de que una banda se fije en el gremio. */
export const RAID_MAX_CHANCE = 0.25;
/** Probabilidad base de chivatazo al programarse un asalto. */
export const RAID_BASE = 0.45;
/** Lo que suma cada héroe de guardia a la defensa. */
export const GUARD_BONUS = 3;
/** Como mucho, tantos de guardia en el recibidor. */
export const MAX_GUARDS = 2;
/**
 * Sitios de guardia en la puerta por el nivel del recibidor (decidido con el usuario, 25 de
 * noviembre: mejorar la puerta deja poner más); en la cámara, siempre `MAX_GUARDS`.
 */
export const DOOR_GUARDS = [2, 2, 3, 4, 4] as const;

// ---------- Cámara del tesoro ----------
/**
 * Oro que cabe por hueco de la cámara, según su nivel (el 0 es lo que se esconde sin cámara).
 * Ampliada con la auditoría del oro (usuario, 27 de noviembre): antes 300, 1.500, 4.000, 10.000 y
 * 20.000, y en el modo libre se perdían ~14.500 monedas por partida por no caber.
 */
export const VAULT_STORE = [400, 2500, 7000, 18000, 40000] as const;
/** A partir de esta parte del tope, el juego avisa de que la cámara está casi llena. */
export const VAULT_WARN = 0.85;
/** Segundos que tardan los bandidos en abrir la cerradura, según el nivel de la cámara. */
export const LOCK_TIME = [2, 6, 10, 15, 20] as const;
/** Segundos que aguanta la puerta, según el nivel del recibidor. */
export const DOOR_TIME = [2, 5, 8, 12] as const;

// ---------- Asalto por salas (segundos de la pelea que se ve) ----------
/** Andar de una sala a otra: por hueco de distancia, por planta de escalera y del patio a la puerta. */
export const RAID_CELL = 1.6;
export const RAID_FLOOR = 1.6;
export const RAID_YARD = 2.5;
/** Lo que tardan los bandidos en llegar al patio y en perderse de vista al huir. */
export const RAID_ARRIVE = 3;
export const RAID_EXIT = 2;
/** Lo que tardan en despertarse y salir corriendo los que duermen (con perro, menos). */
export const RAID_WAKE = 4;
export const RAID_WAKE_DOG = 1.5;
/** Con gente de guardia, dan la voz de alarma en cuanto ven las antorchas por el camino. */
export const RAID_ALARM = 1;
export const RAID_SPOT = 4;
/**
 * La pelea: cada uno con su vida y sus golpes, con las cuentas de la pelea contra jefes
 * (`core/combat.ts`). Paso de la simulación (s). Los héroes, su vida de siempre (`heroUnit`);
 * los de guardia, vestidos y armados, aguantan más (multiplica).
 */
export const RAID_STEP = 0.1;
export const GUARD_HP = 1.5;
/** Vida de los trabajadores y de cada bandido. */
export const WORKER_HP = 20;
export const BANDIT_HP = 38;
/**
 * La vida de los bandidos crece con la fuerza de la banda (usuario, 28 de noviembre): por encima
 * de `BANDIT_HP_FROM`, una parte más por cada `BANDIT_HP_PER` de fuerza. Para no pasarse (no
 * siempre están todos para defender), sus golpes bajan lo mismo (`assault.ts`): el asalto dura
 * más, da tiempo a hacer algo y se gana algo más que antes (usuario, 28 de noviembre; calibrado
 * con `npm run sim`, asaltos ganados por tramo).
 */
export const BANDIT_HP_FROM = 10;
export const BANDIT_HP_PER = 40;
export const banditHpK = (strength: number) =>
  1 + Math.max(0, strength - BANDIT_HP_FROM) / BANDIT_HP_PER;
/**
 * Daño de cada golpe de un bandido (usuario, 28 de noviembre): casi fijo, `BANDIT_HIT` al
 * principio y un pelo más con la fuerza de la banda (como mucho `BANDIT_HIT_MAX`). Una banda fuerte
 * es peligrosa porque son más y aguantan más, no porque cada golpe sea enorme: el asalto dura y da
 * tiempo a hacer algo.
 */
export const BANDIT_HIT = 7;
export const BANDIT_HIT_MAX = 8;
export const banditHit = (strength: number) =>
  Math.min(BANDIT_HIT_MAX, BANDIT_HIT * (1 + Math.max(0, strength - BANDIT_HP_FROM) / 300));
/** Segundos entre golpes de un bandido. */
export const BANDIT_EVERY = 1.4;
/**
 * Cuántos bandidos trae una banda: uno por cada `BANDIT_PER` de fuerza, entre 2 y `BANDIT_MAX`
 * (el redondeo, al azar en cada asalto: `banditCount`).
 */
export const BANDIT_PER = 6;
export const BANDIT_MAX = 9;
/**
 * Con Beta (usuario, 25 de diciembre: «más fuertes, no más enemigos»), como mucho estos: si por su
 * fuerza vendrían más, los que vienen se reparten la vida, el golpe y los sacos de los que faltan.
 */
export const BANDIT_TOPE = 6;
/** Hasta esta amenaza vienen las bandas flojas; desde la segunda, las duras (en medio, cualquiera). */
export const BANDA_CALMA = 40;
export const BANDA_REVUELTA = 80;
/** El rango (Oro) desde el que las bandas traen degolladores. */
export const RANGO_DEGOLLADOR = 3;
/**
 * El temple de cada banda (T1.1, el escalón de los bandidos): su vida y su golpe, entre
 * 1 − `BANDIT_SPREAD` y 1 + `BANDIT_SPREAD` de lo que da su fuerza, al azar en cada asalto. Antes
 * todas las bandas de una fuerza eran iguales y el aguante caía de golpe (sin guardias, fuerza 36:
 * 98 %; 44: 18 %); así baja poco a poco. Medido con `npm run combate` (`asalto-aguante`).
 */
export const BANDIT_SPREAD = 0.25;
/**
 * Perillas de los bandidos en la v2 (ficha de combate, CB2): lo que multiplica su vida y su golpe,
 * y su defensa (desde la v2 quita una parte de cada golpe). De momento, como en la v1: el asalto
 * de referencia queda casi donde estaba (`npm run combate`); la recalibración es T2.2. Golpe ×1,06
 * desde el ritmo nuevo en el asalto (24 dic) y ×0,96 desde las dos líneas (25 dic: los nuestros ya no
 * rematan a los arqueros de detrás): así aguanta lo mismo que antes (±3 de fuerza). Vida ×0,93 y
 * golpe ×0,90 desde que los especiales avisan también aquí (28 dic): sin esto, se perdía más.
 */
export const BANDIT_V2 = { hp: 0.93, hit: 0.9, def: 1 };
/**
 * Lo que suben la vida y el golpe de los bandidos (v2) desde que en el asalto cuentan también el
 * crítico del arma, las maestrías, las mejoras y el segundo especial (usuario, 29 dic): casi nada
 * al principio y más con las bandas fuertes, cuando los héroes ya tienen todo eso. Así se repele lo
 * mismo que antes (`tools/asalto-ficha.ts`).
 */
export const BANDIT_FICHA = { base: 1.02, desde: 27, por: 0.015, tope: 1.3 };
export const banditFichaK = (strength: number) =>
  Math.min(
    BANDIT_FICHA.tope,
    BANDIT_FICHA.base + BANDIT_FICHA.por * Math.max(0, strength - BANDIT_FICHA.desde),
  );
/**
 * El cabecilla (el primero de la banda): más vida y un golpe fuerte a todos los de su sala, con
 * aviso (como el jefe); el primero, a estos segundos de pelea.
 */
export const LEADER_HP = 1.8;
export const LEADER_SPECIAL = 5;
/** Oro que carga cada bandido: unos fijos más la fuerza de la banda. */
export const BANDIT_CARRY = 40;
/** Lo que se tarda en cargar los sacos. */
export const LOAD_TIME = 1.5;
/** Lo que suma la empalizada a quien pelea en el patio, por nivel. */
export const PALISADE_FIGHT = 0.15;
/** Si en tanto tiempo no ha acabado, los bandidos se van con lo que tengan. */
export const RAID_MAX_T = 150;

// ---------- Trabajadores ----------
/** Puestos de trabajo por cada hueco de una sala que produce. */
export const JOB_SLOTS = 2;
/** En su oficio se rinde la mitad más. */
export const TRADE_BONUS = 1.5;
/** Lo que rinde un héroe echando una mano (menos que cualquier trabajador con maña). */
export const HERO_WORK = 2;
/**
 * Enfermería (`core/infirmary.ts`): sin nadie trabajando, sus catres curan como una cama
 * (`HEAL_IN_BED` día por noche). Con mano, curan además lo del nivel (`healRate` − 1) y
 * `NURSE_MAX`, en proporción a la mano que hay frente a la que pide (`NURSE_FULL` por hueco: un
 * enfermero de Maña 4 llena una de un hueco). El clérigo que echa una mano rinde `CLERIC_NURSE`
 * veces lo de un héroe. Catres: uno por hueco de ancho y uno más (`COTS_EXTRA`).
 * `NURSE_WORK`: la mano que la interfaz llama «suficiente» para el aviso.
 */
export const NURSE_WORK = 3;
export const NURSE_FULL = 6;
export const NURSE_MAX = 1;
export const CLERIC_NURSE = 2;
export const COTS_EXTRA = 1;
export const HEAL_IN_BED = 1;
/**
 * La vida (`core/health.ts`): por debajo de `HP_LIGHT`, herido leve; de `HP_GRAVE`, grave (en
 * cama). `HP_DAY`: lo que se recupera por día en casa a ritmo ×1 (su cama). `LIGHT_WORK_MIN`: lo
 * que rinde trabajando el herido leve al borde de grave. Con Beta, `HP_DAY_BETA`: el doble, porque
 * las peleas del motor (encargos y expediciones) traen más heridas a casa que la tirada.
 */
export const HP_LIGHT = 0.5;
/** Quien está de guardia va solo a un catre libre por debajo de esta vida (si no, sigue en su puesto). */
export const GUARD_COT = 0.7;
export const HP_GRAVE = 0.2;
export const HP_DAY = 0.1;
export const HP_DAY_BETA = 0.2;
export const LIGHT_WORK_MIN = 0.5;
/** Noches de trabajo por cada punto de Maña que ya se tiene para subir otro. */
export const SKILL_XP = 5;
/** Probabilidad base de que alguien pida trabajo cada día (desde que se paga la deuda) y cuántos esperan. */
export const SEEKER_CHANCE = 0.2;
export const MAX_SEEKERS = 3;
/** Con un anuncio en la barra: cada noche, probabilidad de que venga alguien del oficio pedido. */
export const AD_CHANCE = 0.5;

// ---------- Salón y visitantes ----------
/**
 * Visitantes que quiere venir: unos fijos, más con la reputación y con el Atractivo. Subidos con la
 * auditoría del oro (usuario, 27 de noviembre: «que venga más gente»): antes 3, 1/25 y 0,7, con
 * las plazas llenándose 1,5 veces y 2 + 0,8 por trabajo atendidos; el salón daba un 4,6 % del oro.
 */
export const VISIT_BASE = 4;
export const VISIT_PER_REP = 1 / 25;
export const VISIT_PER_APPEAL = 0.9;
/** Cuántas veces se llena cada plaza del salón en un día. */
export const SEAT_TURNS = 2;
/** Visitantes que se atienden sin nadie en el salón, y cuántos más por punto de trabajo. */
export const SERVE_BASE = 3;
export const SERVE_PER_WORK = 1;
/**
 * Propinas: el visitante bien atendido (con cena y jarra) deja a veces algo de más, según quién
 * sea (`VISITORS[k].tip`: probabilidad y tramo). Un salón mejor anima: la probabilidad va por
 * `TIP_BASE + TIP_PER_LEVEL` × nivel del salón, y si se ha atendido a todos, por `TIP_ALL`.
 */
export const TIP_BASE = 0.7;
export const TIP_PER_LEVEL = 0.1;
export const TIP_ALL = 1.2;
/**
 * Los caminos dan miedo (amenaza alta, ver `core/events.ts`): unos días (`FEAR_DAYS`, entre los
 * dos) viene a la taberna esta parte de la gente.
 */
export const FEAR_VISITS = 0.6;
export const FEAR_DAYS = [2, 3] as const;
/**
 * La caravana asaltada (amenaza alta): el encargo de recuperar lo robado paga esto de más, da esta
 * fama de más si sale bien y dura estos días en el tablón.
 */
export const CARAVAN_PAY = 1.5;
export const CARAVAN_REP = 3;
export const CARAVAN_EXPIRES = 4;
/** Atractivo mínimo para que vengan nobles. */
export const NOBLE_APPEAL = 8;
/** Días que dura el peligro tras la visita de un espía y cuánto sube el riesgo de asalto. */
export const SPY_DAYS = 5;
export const SPY_RISK = 0.06;
/** Peleas en el salón: una base, más con mucha gente y con la mesa de naipes. */
export const BRAWL_BASE = 0.03;
export const BRAWL_PER_VISITOR = 0.008;
export const BRAWL_NAIPES = 0.08;

// ---------- Comida y cerveza ----------
/** Raciones que hace la cocina y jarras que saca la bodega por punto de trabajo, cada día. */
export const COOK_PER_WORK = 2;
export const BREW_PER_WORK = 1;
/** La bodega bajo tierra, fresca, saca más cerveza. */
export const CELLAR_COOL = 1.25;
/**
 * Lo que se guarda por hueco, según el nivel (índice = nivel): la cocina y la bodega crecen más con
 * cada nivel (usuario, 27 de noviembre); la despensa, 30 por hueco y nivel. Más ancha, más guarda.
 */
export const KITCHEN_STORE: readonly number[] = [0, 20, 40, 70, 110];
export const PANTRY_STORE = 30;
export const CELLAR_STORE: readonly number[] = [0, 30, 60, 105, 165];
/**
 * La cola de la cocina y la bodega (lo hecho que espera sobre la sala a que se recoja): por hueco,
 * según el nivel (índice = nivel); de dos tercios de día al empezar a algo más de un día al máximo.
 * Llena, paran hasta que se recoja (usuario, 27 de noviembre). Más ancha, más cola.
 */
export const COOK_QUEUE: readonly number[] = [0, 8, 12, 18, 26];
export const BREW_QUEUE: readonly number[] = [0, 4, 6, 9, 13];

/** Lo de una tabla por nivel (las de arriba): pasado el último nivel, el último. */
export const byLevel = (table: readonly number[], level: number) =>
  table[Math.max(0, Math.min(level, table.length - 1))];
/** La burbuja de la cocina o la bodega sale con la cola a esta parte. */
export const QUEUE_SHOW = 0.9;
/** La bolsa de la caja sale sobre el salón desde estas monedas (en la ficha, siempre). */
export const TILL_SHOW = 100;
/** Lo que paga cada visitante por su jarra. */
export const BEER_COIN = 1;
/** Moral que pierde quien se acuesta sin cenar. */
export const HUNGER_MORALE = 8;
/** Raciones y jarras al empezar. */
export const START_FOOD = 12;
export const START_BEER = 10;

// ---------- Entrenamiento ----------
/** Progreso que da un día en una sala de entrenamiento de nivel 1 (algo más con cada nivel). */
export const TRAIN_RATE = 1;
/** Progreso que cuesta subir un punto: unos fijos más el valor que ya se tiene. */
export const TRAIN_COST_BASE = 2;
/** Hasta dónde se puede entrenar un atributo según el nivel de la sala. */
export const TRAIN_CAP = [0, 5, 7, 9, 11] as const;
/**
 * Y hasta dónde según el héroe: esto más `TRAIN_PER_LEVEL` por nivel (un novato no pasa de 5;
 * con cada nivel, dos más: el héroe de nivel N llega a lo de la sala de nivel N). Manda el menor
 * de los dos topes.
 */
export const TRAIN_HERO_BASE = 3;
export const TRAIN_PER_LEVEL = 2;
/** El atributo principal de su clase (Fuerza del guerrero…) llega a tanto más. */
export const TRAIN_MAIN_BONUS = 2;
/** Tope de un atributo (el punto de subir de nivel llega hasta aquí, aunque no se entrene). */
export const ATTR_MAX = 15;

/**
 * Talleres (ver `core/crafting.ts`). Trabajo de un día de referencia: un herrero de Maña 4 en su
 * oficio y en una forja de nivel 1 (las horas de las recetas cuentan con ese ritmo).
 */
export const CRAFT_STD_WORK = 6;
/** Trabajos a la vez en un taller, por nivel de la sala. */
export const CRAFT_SLOTS = [0, 1, 1, 2, 2] as const;
/**
 * Sitios de un taller por nivel (usuario, 27 de noviembre): lo que trabaja, lo que espera en cola
 * (pagado; empieza solo al quedar un puesto libre, también con el juego cerrado) y lo acabado sin
 * recoger. Cada hueco de ancho de más, un sitio más.
 */
export const CRAFT_PLACES = [0, 1, 2, 3, 4] as const;
/** Probabilidad de que salga bueno, por nivel de la sala; más con un buen herrero. */
/**
 * Calidad de lo que sale de un taller según su nivel (índice): probabilidad de común, bueno y raro.
 * El nivel de la sala da la calidad; el tamaño, los puestos (más manos, más deprisa).
 */
export const CRAFT_QUALITY: readonly (readonly [number, number, number])[] = [
  [1, 0, 0],
  [0.7, 0.25, 0.05],
  [0.45, 0.38, 0.17],
  [0.25, 0.45, 0.3],
  [0.15, 0.45, 0.4],
];
/** Cada punto de maña del mejor artesano por encima de 4 pasa esto de común a raro. */
export const CRAFT_GOOD_PER_SKILL = 0.03;
/** Desmontar: horas que tarda y probabilidad de sacar la receta, por nivel de la sala. */
export const UNDO_HOURS = 4;
/**
 * Pociones (alquimia): lo que cuesta prepararlas (oro y hierbas) y las horas, como una receta de
 * serie. Las guardadas tienen tope por el nivel de la alquimia (la mejor de la casa); con un
 * buen alquimista o la sala a más nivel, a veces salen dos (la probabilidad de lo «raro»).
 */
export const POTION_GOLD = 10;
export const POTION_HERBS = 2;
export const POTION_HOURS = 6;
export const POTION_CAP = [0, 4, 6, 8, 10] as const;
export const UNDO_CHANCE = [0, 0.5, 0.6, 0.7, 0.8] as const;
/** Vestir a un héroe en la sastrería: lo que cuesta, lo que tarda y la moral que da estrenar. */
export const DRESS_GOLD = 15;
export const DRESS_HOURS = 4;
export const DRESS_MORALE = 8;
/**
 * Vestir empieza cuando el héroe llega a la sastrería (lo dice la escena); solo con el juego
 * cerrado (sin escena que lo diga) se le da por llegado a las tantas horas de juego.
 */
export const DRESS_WALK = 2;
/**
 * Pintar una sala (ver `core/paint.ts`): lo que cuesta y las horas de jornada que tarda por cada
 * hueco que mide (a ritmo de un pintor de Maña 4 en un taller de nivel 1), y, con el juego
 * cerrado (sin escena que diga que ha llegado), las horas que tarda en llegar.
 */
export const PAINT_GOLD = 20;
export const PAINT_HOURS = 3;
export const PAINT_WALK = 2;
/** Pintores trabajando a la vez, por nivel del taller. */
export const PAINT_SLOTS = [0, 1, 1, 2] as const;
/**
 * Materiales (ver `core/materials.ts`): los que caben de cada básico sin almacén, los que guarda
 * el almacén por hueco y nivel, lo que se saca vendiendo cada uno que no cabe y los que trae un
 * encargo según cómo salga.
 */
export const MAT_LOOSE = 10;
export const STORE_CAP = [0, 15, 30, 50] as const;
export const MAT_SELL = 3;
/**
 * Lo que paga el almacén al vender a mano (`sellMats`): los básicos, los raros (hierbas y madera
 * buena) y el cristal. Lo que se vende solo por no caber sigue a `MAT_SELL`.
 */
export const MAT_PRICE = {
  hierro: 10,
  cuero: 10,
  tela: 10,
  hierbas: 25,
  madera: 25,
  cristal: 40,
} as const;
/** Las expediciones se abren con el primer veterano de verdad (el primer héroe a este nivel). */
export const EXPEDITION_LEVEL = VET_LEVEL;
/**
 * Expediciones (`core/expedition.ts`; decidido con el usuario, bloque 8 de `docs/decisiones.md`).
 * Corren por horas de juego (`EXP_HOURS` al día); la lejanía son los días de ida y la vuelta va
 * el doble de deprisa. Sucesos al azar: `EXP_EVENTS` al día de media, más `EXP_EVENTS_FAR` por
 * cada día de lejanía (de vuelta, la mitad). Acampan a `EXP_CAMP` (hora del día).
 */
export const EXP_HOURS = 24;
export const EXP_CAMP = 17;
/**
 * De noche (de `EXP_CAMP` al alba, lo que el visor enseña como campamento) solo pasan cosas de
 * campamento (usuario, 26 de noviembre): por hora, `EXP_CAMP_RAID` de que ataquen el campamento
 * (una pelea que se ve en el visor, con ventaja: `EXP_CAMP_RAID_MULT`) y `EXP_NIGHT_LINE` de una línea tranquila. Los sucesos del
 * día se reparten en las horas de marcha.
 */
export const EXP_CAMP_RAID = 0.012;
/** Lo fuerte que es el ataque al campamento (pelean junto al fuego y con guardia). */
export const EXP_CAMP_RAID_MULT = 0.7;
export const EXP_NIGHT_LINE = 0.08;
export const EXP_EVENTS = 2;
export const EXP_EVENTS_FAR = 0.2;
/**
 * Peleas: la fuerza del grupo (la media de Combate de los que están en pie, más `EXP_GROUP` por
 * cada uno de más) contra `EXP_FIGHT + EXP_FIGHT_FAR` × lejanía.
 */
export const EXP_GROUP = 1.5;
export const EXP_FIGHT = 7;
export const EXP_FIGHT_FAR = 1.4;
/**
 * La vida en las expediciones (con la vida que se guarda, `core/health.ts`): las peleas dejan a
 * cada uno con la que le quede (quien cae, grave; si ya iba grave, en el suelo, a 0); si pierden,
 * uno más pierde `EXP_LOSS_HP`; un suceso que sale mal quita `EXP_EVENT_HP`. De noche, al
 * acampar, los que están en pie recuperan `EXP_CAMP_HEAL`; el clérigo (a veces) `EXP_CLERIC_HP`
 * al que está peor; una poción, `EXP_POTION_HP`. Con heridos andan más despacio: cada hora, por
 * cada leve `EXP_SLOW_LIGHT` y por cada grave `EXP_SLOW_GRAVE` de no avanzar (hasta
 * `EXP_SLOW_MAX`).
 */
export const EXP_LOSS_HP = 0.15;
/**
 * De lo que pierden en una pelea, la parte que se queda (el resto son golpes y rasguños que se
 * pasan al recobrar el aliento). Quien cae ya iba grave: con `EXP_GRAVE_FALL`, al suelo.
 */
export const EXP_FIGHT_WEAR = 0.5;
export const EXP_GRAVE_FALL = 1;
export const EXP_EVENT_HP = 0.2;
export const EXP_CAMP_HEAL = 0.1;
export const EXP_CLERIC_HP = 0.15;
export const EXP_POTION_HP = 0.35;
export const EXP_SLOW_LIGHT = 0.08;
export const EXP_SLOW_GRAVE = 0.2;
export const EXP_SLOW_MAX = 0.6;
/** Partidas de antes (heridas contadas): vida que quita cada una, y las que tumbaban. */
export const EXP_HURT_HP_LOSS = 0.3;
export const EXP_HURT_DOWN = 3;
/**
 * Quien cayó al suelo (vida 0) y vuelve a casa: probabilidad de que no salga adelante (con
 * clérigo, `CLERIC_SAVE`). Si cayó por un golpe en una pelea, por su sobredaño (CB5): con uno de
 * `OVER_REF`, `EXP_FALL_DEATH`; sin golpe que medir (un suceso), `EXP_DOWN_DEATH`, como antes.
 * `EXP_FALL_DEATH` va calibrada con la partida simulada (T1.1b, decisión del usuario): con Beta,
 * en expedición mueren un ~60 % de los héroes que hoy (`npm run sim` frente a `-- --beta`).
 * Repasada con la ficha y la unificación (T2.2: la suerte y el Bloqueo tumban a menos): 0,8 → 1,1.
 */
export const EXP_DOWN_DEATH = 0.3;
export const EXP_FALL_DEATH = 1.1;
/** Si caen todos, vuelve esta parte de la mochila (el resto se queda allí). */
export const EXP_WIPE_KEEP = 1 / 3;
/** El clérigo cura al que está peor por la noche con esta probabilidad. */
export const EXP_CLERIC_HEAL = 0.5;
/**
 * Botín: monedas de un hallazgo (más por día de lejanía) y materiales (más cada `EXP_MAT_FAR` días).
 * Medido con `npm run auditoria` (usuario, 27 de noviembre: «que paguen»): antes, 4–12 y 0,35, unas
 * 2 monedas por héroe y día de viaje; ahora de 10 (lejanía 2) a 20–24 (lejanía 6–8) por héroe y
 * día, algo por debajo de un encargo de rango alto (~30), que no trae materiales ni récords.
 */
export const EXP_GOLD = [35, 95] as const;
export const EXP_GOLD_FAR = 0.7;
export const EXP_MAT_FAR = 2;
/** El cristal, desde estos días de lejanía. */
export const EXP_CRYSTAL_FROM = 3;
/**
 * El tiempo de cada rumbo (bloque 5; EX15): desde esta lejanía (días), el del rumbo (antes, el de
 * casa, sin efecto). La nieve gasta más raciones (por héroe y noche); la niebla trae más
 * emboscadas (se suma a la probabilidad de pelea); la lluvia, el viento y la tormenta les paran a
 * ratos (probabilidad por hora de no avanzar).
 */
export const EXP_WEATHER_FROM = 1;
/**
 * Los rumbos se abren por turnos (decidido con el usuario, 25 de noviembre): el bosque, de entrada;
 * cada uno de los demás, al volver de una expedición que llegó a tantos días de lejanía en el
 * anterior (el récord de ese rumbo).
 */
export const EXP_UNLOCK = {
  sierra: { after: 'bosque', dias: 5 },
  marismas: { after: 'sierra', dias: 6 },
  ruinas: { after: 'marismas', dias: 7 },
} as const;
export const EXP_SNOW_EAT = 0.5;
export const EXP_FOG_AMBUSH = 0.08;
export const EXP_RAIN_SLOW = 0.25;
/**
 * Pociones (bloque 5): las hace la alquimia (`GameState.potions`) y se llevan como las raciones;
 * por la noche, una cura una herida del que está peor; las que sobran vuelven a la alquimia. Un
 * hallazgo por el camino es, a veces (`EXP_POTION_FIND`), una poción.
 */
export const EXP_POTION_FIND = 0.08;
/** Tras una pelea, quien queda por debajo de esto (grave o casi) bebe una poción al momento. */
export const EXP_POTION_AFTER = 0.25;
/** Experiencia por día fuera, y lo que sube por cada día de la lejanía más alta. */
export const EXP_XP_DAY = 12;
export const EXP_XP_FAR = 0.1;
/** Moral: lo que pierde cada uno por noche sin ración y lo que gana al volver con la mochila llena. */
export const EXP_HUNGER = 10;
export const EXP_HOME_MORALE = 6;
/** Avisos al adentrarse: cada tantos días de lejanía (peligro y botín, poco a poco). */
export const EXP_STEP = 2;
/** De los sucesos, la parte que son decisiones (de vuelta, la mitad). */
export const EXP_CHOICES = 0.25;
/** El nido de murciélagos: el botín al ganar (la otra cueva da 2 sin pelear) y si hay algún objeto. */
export const EXP_NIDO_LOOT = 3;
export const EXP_NIDO_OBJETO = 0.4;
/** Cuántos se les pueden unir por el camino, y cuánto baja la suerte de cruzarse con otro por cada uno que ya va. */
export const EXP_UNIDOS = 2;
export const EXP_OTRO_UNIDO = 0.35;
/** En la de varios, si nadie vota: se atreven con lo que tenga al menos esta probabilidad de salir bien, según su actitud. */
export const EXP_SE_ATREVEN = { arriesga: 0, medias: 0.75, cauto: 0.85 } as const;
/** Los cautos esquivan a un jefe o a un guardián si no tienen al menos esta probabilidad de ganar. */
export const EXP_CAUTO_PELEA = 0.6;
/**
 * Las peleas van con el motor común (`core/combat.ts`): lo que pide la pelea en la escala de los
 * desafíos (la suma del grupo), por este ajuste (medido para que gane lo mismo que la tirada de
 * antes). Cada uno entra con la vida que le queda.
 */
export const EXP_FOE = 0.85;
/** Cuánto más o menos fuerte sale cada enemigo (± esta parte). */
export const EXP_FOE_SPREAD = 0.35;
/**
 * Los tres guardianes de cada rumbo (usuario, 24 de diciembre; `data/rivales.ts`): en qué lejanía
 * (días) sale cada uno, de `from` a `to` (repartido por la ventana, y seguro al llegar a `to`), uno
 * tras otro; y lo fuerte que pelea (`mult`, sobre la pelea de esa lejanía). El 1.º, como siempre;
 * el 2.º pesa al aparecer lo que el 2.º de antes (×1,75) el día 6; el 3.º, lo mismo que el 2.º al
 * aparecer, para el final de partida: a nivel 15 con equipo, se le gana lo que al 2.º a nivel 10
 * (un 20–50 %; `npm run combate -- --tabla expedicion-guardianes`).
 * Esperan `EXP_GUARDIAN_WAIT` horas (unos 3 minutos con el juego abierto) a que se mire.
 */
export const EXP_GUARDIANS = [
  { from: 4, to: 6, mult: 1.6 },
  { from: 9, to: 10, mult: 1.375 },
  { from: 15, to: 17, mult: 1.1 },
] as const;
export const EXP_GUARDIAN_WAIT = EXP_HOURS;
/**
 * Pasado el 3.º, si siguen: cada `EXP_GUARDIAN_VUELTA` días vuelve uno de los tres (por orden),
 * más fuerte (`EXP_GUARDIAN_VUELTA_MULT` por vuelta, sobre su `mult`), con un esbirro más por
 * vuelta (hasta `EXP_GUARDIAN_VUELTA_MAX`) y más grande en el visor (`GUARDIAN_VUELTA_CRECE`).
 */
export const EXP_GUARDIAN_VUELTA = 4;
export const EXP_GUARDIAN_VUELTA_MULT = 0.1;
export const EXP_GUARDIAN_VUELTA_MAX = 4;
export const GUARDIAN_VUELTA_CRECE = 0.15;
/**
 * El cielo se cierra al llegar un guardián (solo se ve; escampa al acabar): siempre con el 3.º (y
 * sus vueltas) y, con los otros, con esta probabilidad.
 */
export const EXP_GUARDIAN_TORMENTA = 0.25;
/**
 * Un jefe a la vista (B11): cuando la pelea es contra el enemigo grande del rumbo (el último de
 * `expediciones.enemigos.<rumbo>`), con esta probabilidad lo ven de lejos y esperan al jugador (de
 * ida). Pelea por `EXP_BOSS_MULT`. Escapar sale mal según la opción: uno pierde `EXP_ESCAPE_HP`.
 */
export const EXP_BOSS_SEEN = 0.7;
/**
 * Qué parte de las peleas del camino son contra uno de los grandes del rumbo (puede haber varios,
 * `big` en `data/rivales.ts`; usuario, 29 de noviembre): la de antes, con uno entre cuatro.
 */
export const EXP_BIG_SHARE = 0.25;
export const EXP_BOSS_MULT = 1.3;
export const EXP_ESCAPE_HP = 0.35;
/**
 * Qué se juega (T4.3, con Beta): las peleas importantes de las expediciones avisan y esperan
 * `EXP_FIGHT_WAIT` horas a que digas («Jugar» o «Auto-resolver»; si no, pelean solos). Son el
 * guardián, los grandes (`big`: si no los ven venir, les salen al paso) y las emboscadas grandes:
 * una pelea del camino contra los que van en grupo (`Rival.emboscada`, cuántos salen) lo es con
 * `EXP_EMBOSCADA` de probabilidad, por `EXP_EMBOSCADA_MULT` de fuerza y con `EXP_EMBOSCADA_LOOT`
 * de botín si ganan. Con el ajuste «Avisar de todas», también avisan las demás.
 */
export const EXP_FIGHT_WAIT = 2;
export const EXP_EMBOSCADA = 0.12;
export const EXP_EMBOSCADA_MULT = 1.15;
export const EXP_EMBOSCADA_LOOT = 1.5;
/** Fardos perdidos que quedan en el mapa a la vez (los más viejos se pierden). */
export const EXP_BUNDLES_MAX = 6;
/**
 * Mejorar un objeto en su taller: hasta `TEMPER_MAX`; cada paso cuesta `TEMPER_GOLD` y
 * `TEMPER_HOURS` por el nivel al que llega, y tantos de su material como ese nivel.
 */
export const TEMPER_MAX = 3;
/** La obra maestra (bloque 5): un paso más, a +4, que pide además `TEMPER_CRYSTAL` de cristal. */
export const TEMPER_MASTER = 4;
export const TEMPER_CRYSTAL = 1;
export const TEMPER_GOLD = 15;
export const TEMPER_HOURS = 4;
export const MAT_PER_OUTCOME: Record<Outcome, number> = {
  'Éxito brillante': 3,
  Éxito: 2,
  'Éxito parcial': 1,
  Fracaso: 0,
  Desastre: 0,
};
/**
 * Lo mismo con una tarea nueva (trabajar o entrenar): cuenta desde que llega a la sala o, si
 * nadie lo dice, a las tantas horas de juego como mucho.
 */
export const JOB_WALK = 2;
/** Segundos de reloj que se le dan a quien va a un incidente para llegar (si nadie lo dice). */
export const INCIDENT_WALK = 30;
/**
 * El ladrón de la cámara pelea con quien llega: su vida (más por rango) y lo que aguanta antes de
 * escaparse con el oro (s).
 */
export const THIEF_HP = 20;
export const THIEF_HP_RANK = 10;
export const THIEF_ESCAPE = 8;
/**
 * La siesta del de guardia (partes del día): después de comer cabecea en su taburete y el ladrón
 * que huye se le cuela. Con dos de guardia se turnan: siempre hay uno despierto.
 */
export const GUARD_NAP = [0.48, 0.58] as const;
/** El recaudador en la puerta: segundos de más que le entretiene el de guardia. */
export const GUARD_HOLD = 20;
/**
 * Las ratas: el gato llega a los tantos segundos y caza una cada tantos, pero como mucho
 * `CAT_MAX` (ayuda; rematar le toca al jugador).
 */
export const CAT_FIRST = 6;
export const CAT_EVERY = 10;
export const CAT_MAX = 3;
/** Probabilidad de que un encargo con éxito brillante traiga los planos de una receta. */
export const RECIPE_FIND = 0.2;

/** Informes que guarda el correo (los más nuevos). */
export const REPORTS_KEEP = 50;
/** Encargos que guarda el historial (un resumen corto de cada uno). */
export const QUEST_LOG_KEEP = 200;

/**
 * El tablón, medido con los héroes de casa: cuánto más difícil que «a su medida» (k) y con qué
 * peso sale (w). El rango pone el techo de la medida.
 */
export const BOARD_TIERS: readonly { k: number; w: number }[] = [
  { k: 0.75, w: 0.35 },
  { k: 1, w: 0.4 },
  { k: 1.3, w: 0.25 },
];

/** Quien está de guardia no duerme: pierde esta moral cada noche (sin bajar de `GUARD_FLOOR`). */
export const GUARD_DROP = 3;
export const GUARD_FLOOR = 15;
/** Por debajo de esta moral, quien está de guardia sale «Cansado» en la lista (toca rotarlo). */
export const GUARD_TIRED = 55;
/** Noches en casa sin salir de aventura antes de aburrirse; luego, moral que pierde cada noche. */
export const BORED_AFTER = 7;
export const BORED_DROP = 2;
export const BORED_FLOOR = 30;
/** Noches sin nadie fuera antes de que la comarca olvide al gremio: la fama baja un tanto al día. */
export const QUIET_AFTER = 4;
export const QUIET_FAME = 0.01;

/**
 * Precio de venta del equipo por rareza (común, bueno, raro, épico, legendario): un tramo de
 * monedas y lo que suele dar un objeto de esa rareza (suma de sus bonos, su efecto y su temple).
 * Dentro del tramo, más cuanto más da. No depende del rango ni de dónde salió.
 */
export const PRICE_TIERS: readonly { lo: number; hi: number; min: number; max: number }[] = [
  { lo: 10, hi: 20, min: 1, max: 3 },
  { lo: 25, hi: 40, min: 2, max: 4 },
  { lo: 50, hi: 90, min: 2, max: 5 },
  { lo: 100, hi: 160, min: 3, max: 6 },
  { lo: 200, hi: 350, min: 4, max: 8 },
];
/** Lo menos que dan por un arma de las nuevas (Beta). */
export const ARMA_MIN = 15;
/** Las armas valen un poco más; los complementos, un poco menos. */
export const PRICE_KIND: Partial<Record<string, number>> = { arma: 1.1, complemento: 0.9 };

// ---------- La noche: sucesos (fase 7) y el forastero de la tormenta ----------

/**
 * Parte del día en que se tira el suceso de la noche (un poco después de acostarse, para que la
 * escena ya esté a oscuras). Con el juego cerrado, se tira al pasar el día.
 */
export const NIGHT_ROLL = 0.74;
/**
 * Cuántas noches pasa algo (N2): aparte del forastero, que se tira solo, se tira «¿pasa algo esta
 * noche?» y, si sale, se elige uno de los posibles por su peso. La tirada va algo por encima de
 * una de cada dos porque a veces no queda ninguno posible (todos en su «cada cuánto»): contadas
 * todas las noches, pasa algo en una de cada dos, y en unas dos de cada tres con niebla o tormenta
 * (`npm run sim`).
 */
export const NIGHT_ODDS = 0.55;
export const NIGHT_ODDS_ROUGH = 0.72;
/**
 * Mini-cabezadas de los de guardia de noche: cada `NIGHT_NAP_CYCLE` segundos de reloj, cada uno
 * cabecea una parte (`napShare`); el segundo, desfasado `NIGHT_NAP_TURN` del primero (se turnan,
 * pero queda un rato en que cabecean los dos).
 *
 * La parte, según el guardia: `NIGHT_NAP_SHARE` con moral `NIGHT_NAP_MORALE` y nivel
 * `NIGHT_NAP_LVL`; cada punto de moral por debajo suma `NIGHT_NAP_PER_MORALE` (y por encima
 * resta) y cada nivel de más resta `NIGHT_NAP_PER_LVL` (hasta `NIGHT_NAP_LVL_TOP`). Entre
 * `NIGHT_NAP_MIN` y `NIGHT_NAP_MAX`: de un 25 % (nivel 6 y moral 85) a un 70 % (agotado, con la
 * moral por los suelos tras muchas noches seguidas: ver `GUARD_DROP`).
 */
export const NIGHT_NAP_CYCLE = 24;
export const NIGHT_NAP_SHARE = 0.45;
export const NIGHT_NAP_MORALE = 60;
export const NIGHT_NAP_LVL = 3;
export const NIGHT_NAP_PER_MORALE = 0.005;
export const NIGHT_NAP_PER_LVL = 0.025;
export const NIGHT_NAP_LVL_TOP = 8;
export const NIGHT_NAP_MIN = 0.2;
export const NIGHT_NAP_MAX = 0.75;
export const NIGHT_NAP_TURN = 0.35;
/**
 * El ladrón nocturno: segundos de reloj que tarda en hacerse con el oro (lo que hay para mandar a
 * alguien), lo que tarda luego en llegar a la puerta al escaparse, la parte de la caja que se
 * lleva, su tope (por cada rango, más) y cada cuántos días puede volver.
 */
export const NIGHT_THIEF_SECS = 22;
/**
 * Lo que tarda en cruzar el patio y la casa hasta su sala: el aviso y su plazo empiezan al
 * llegar (lo dice la escena, acción `thiefIn`); sin escena, a estos segundos de reloj.
 */
export const NIGHT_THIEF_WALK = 40;
export const NIGHT_THIEF_RUN = 9;
export const NIGHT_THIEF_SHARE = 0.08;
export const NIGHT_THIEF_TOP = 25;
export const NIGHT_THIEF_EVERY = 3;
/**
 * El ladrón de la cámara (incidente de día): se lleva la misma parte que el nocturno, con un tope
 * más alto (por cada rango, uno más). Antes no tenía tope: con 19.000 en caja, 1.500 de golpe.
 */
export const DAY_THIEF_TOP = 60;
/** Oro mínimo para que un ladrón se moleste en entrar. */
export const NIGHT_THIEF_MIN = 30;
/** Desde qué día viene (no antes del primer pago: aún se está aprendiendo a jugar). */
export const NIGHT_THIEF_FROM = 8;
/**
 * El mensajero tardío: segundos de reloj que espera en la puerta, lo que paga de más su encargo,
 * los días que dura en el tablón (sale al amanecer o se pierde al acabar el día siguiente) y cada
 * cuántos días puede volver.
 */
export const MESSENGER_WAIT = 30;
export const MESSENGER_PAY = 1.5;
export const MESSENGER_EXPIRES = 2;
export const MESSENGER_EVERY = 2;
/** El forastero de la tormenta: probabilidad en cada noche de tormenta (con algún caído). */
export const STRANGER_CHANCE = 0.65;
/** Días que pasan, como poco, entre una visita y la siguiente. */
export const STRANGER_EVERY = 10;
/** Parte del día siguiente en que se va si no se le ha dicho nada (mediodía). */
export const STRANGER_LEAVE = 0.35;
/**
 * Lo que pide por traer de vuelta a un caído de nivel `lvl`: oro, raciones (para el camino),
 * jarras (para el rito) y tela (el sudario). Sube con el nivel.
 */
export const strangerPrice = (lvl: number) => ({
  gold: 50 + 50 * lvl,
  food: 2 + lvl,
  beer: 2 + lvl,
  tela: 1 + Math.floor(lvl / 3),
});
/** El revivido: días en cama, moral con la que vuelve, y tope de moral menos `VEIL_CAP` unos días. */
export const VEIL_BED = 4;
export const VEIL_MORALE = 30;
export const VEIL_CAP = 25;
export const VEIL_DAYS = 10;
/**
 * La pesadilla: un héroe herido o con la moral baja (`MORALE_LOW`) da vueltas en la cama.
 * Días entre una y otra.
 */
export const NIGHTMARE_EVERY = 3;
/** El trago de la bodega: jarras que cuesta (herido o no) y moral que sube. */
export const NIGHTMARE_BEER = 1;
export const NIGHTMARE_EASE = 12;
/** Si nadie le lleva nada: moral que pierde al amanecer. */
export const NIGHTMARE_LOSS = 8;
/** El gato cazador: días entre una caza y otra y raciones que se salvan. */
export const CAT_NIGHT_EVERY = 4;
export const CAT_NIGHT_FOOD = 2;

/**
 * El Roble, la sala del árbol (`core/roble.ts`, `docs/sala-arbol.md`): hasta qué nivel de nodo
 * investiga cada nivel de la sala (cada uno, una planta más). Coste y rango: `ROBLE_COST` y
 * `LEVEL_RANK`; su sitio, `ROBLE_COL`.
 */
export const ROBLE_TOPE = [0, 8, 12, 15] as const;
/**
 * Lo que cuesta investigar un nodo según su nivel (usuario, 23 dic: «como la tabla»): el primer
 * umbral que lo cubre da oro, días de jornada (con un cronista de Maña 4 en la planta baja) y
 * materiales. Las maestrías, a mitad de oro y materiales. El oro, casi el doble desde el 30 dic (usuario:
 * «subir bastante»); lo primero, algo menos, que es cuando aprieta la caja.
 */
export const ROBLE_PRECIO: readonly {
  hasta: number;
  oro: number;
  dias: number;
  hierbas: number;
  cristal: number;
}[] = [
  { hasta: 5, oro: 200, dias: 1, hierbas: 0, cristal: 0 },
  { hasta: 8, oro: 600, dias: 2, hierbas: 3, cristal: 0 },
  { hasta: 10, oro: 1100, dias: 2, hierbas: 5, cristal: 0 },
  { hasta: 12, oro: 2000, dias: 3, hierbas: 0, cristal: 2 },
  { hasta: Infinity, oro: 4000, dias: 4, hierbas: 0, cristal: 4 },
];
export const ROBLE_MAESTRIA = 0.5;
/** Investigaciones en espera, aparte de la que está en marcha (una sola a la vez). */
export const ROBLE_COLA = 5;
/** Ritmo: cada punto de Maña del cronista sobre 4, cada planta de más y el héroe que ayuda. */
export const ROBLE_MANA = 0.1;
export const ROBLE_PLANTA = 0.25;
export const ROBLE_AYUDA = 0.05;
/** Recordatorio de una historia parada: tras cuántos días en el tablón y cada cuántos después. */
export const RECUERDA_TRAS = 4;
export const RECUERDA_CADA = 5;
/** Historias de cliente en marcha a la vez: con una parada, llega otra (usuario, 25 dic). */
export const HISTORIAS_A_LA_VEZ = 2;
/** Maña del cronista (6: un 20 % más de ritmo) y días que tarda en volver su historia si sale mal. */
export const CRONISTA_MANA = 6;
export const CRONISTA_VUELVE = 2;
/** Lo que se devuelve al quitar lo que ya se estaba investigando (lo que espera, entero). */
export const ROBLE_DEVUELVE = 0.5;

/** Desde lo que paga un encargo, el codicioso rinde más (moral al volver y, en la pelea, golpe). */
export const PAGA_ALTA = 200;

/**
 * El Palomar, la torre de lo online (`core/palomar.ts`, usuario): repararla y sus dos mejoras; se puede
 * al tener estos héroes al nivel máximo. Mover la torre es gratis.
 */
export const PALOMAR_COSTE = [2500, 1000, 1000] as const;
/** Lo que se anima el héroe que ha ido de visita a la taberna de un amigo (una vez al día). */
export const VISITA_MORAL = 5;
/** Lo que se le puede dejar de propina. */
export const VISITA_PROPINAS = [10, 25, 50] as const;
/**
 * Mandar una ronda a la taberna de un amigo (`core/regalo.ts`): las jarras del barril y lo que se anima
 * allí cada héroe que esté en casa. Se sirve una por día de juego.
 */
export const RONDA_JARRAS = 10;
export const RONDA_MORAL = 3;
/**
 * Lo demás que se regala (`core/regalo.ts`): el lote de cada material (unas 100–120 monedas de las del
 * almacén) y la mejor calidad de una pieza (épica: las legendarias se quedan en casa).
 */
export const REGALO_LOTE = { hierro: 10, cuero: 10, tela: 10, hierbas: 5, madera: 5, cristal: 3 };
export const REGALO_CALIDAD = 3;
export const PALOMAR_HEROES = 4;
