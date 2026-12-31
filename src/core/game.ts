/**
 * La partida: estado inicial, acciones del jugador (reducer puro) y avance de día.
 * `reduce(state, action)` nunca muta el estado que recibe: copia y devuelve uno nuevo.
 */
import { faltanHilos, pasaAHilos } from './hilos';
import { chapas, hermanos, responde, secuela } from './gestas';
import { earn, spill, vaultNews } from './vault';
import { pastDusk, stepQueues, takeQueue, takeTill } from './collect';
import { dormIssue, sleepPlan, isVet } from './beds';
import { guardIssue, guardsAt, postFull, postIssue, postOf, type Post } from './guards';
import { FLAVOR } from '../data/stories';
import { keepsake } from '../data/items';
import {
  botinGuarida,
  descansa,
  descubreGuarida,
  premioRevancha,
  avisaRevancha,
  preparaVisita,
  vuelvenJefes,
} from './guaridas';
import { checkRank, elegirPremio, fadeFame } from './ranks';
import {
  actOnIncident,
  arriveIncident,
  thiefIn,
  failIncidents,
  incidentIssue,
  stepIncidents,
  type IncidentAct,
} from './incidents';
import {
  AWAY_RAID,
  DORM_REST,
  BOARD_SIZE,
  CANDIDATE_EVERY,
  DAYS,
  DAY_SECONDS,
  RECIPE_FIND,
  DELIVERIES,
  DUSK,
  DEBT,
  KEEPSAKE_VALUE,
  BORED_AFTER,
  BORED_DROP,
  BORED_FLOOR,
  DESERT_CHANCE,
  GUARD_DROP,
  GUARD_FLOOR,
  QUIET_AFTER,
  GARDEN_W,
  MAX_UP,
  MAX_CANDIDATES,
  MAT_PRICE,
  RAISE_AMOUNT,
  RAISE_CHANCE,
  RAISE_MORALE,
  CACHE,
  CACHE_OWED_MORALE,
  VET_LEVEL,
  gradoDe,
  gradoMsg,
  REFUSE_MORALE,
  SALARY_EVERY,
  TRAINING_XP,
  XP_PER_LEVEL,
  VET_CAP,
  VET_SNUB_CAP,
  OVER_CAP_DROP,
  REFUSE_GRUDGE,
  VET_SNUB_REST,
  VET_REST,
  VEIL_CAP,
  WORK_END,
  UNPAID_LIMIT,
  UNPAID_MORALE,
  SCHEDULE,
  START,
  START_BEER,
  REPORTS_KEEP,
  QUEST_LOG_KEEP,
  START_FOOD,
  chapelRest,
  rankIndex,
  restCap,
  restMorale,
  returnChance,
  HP_GRAVE,
  HP_LIGHT,
} from './balance';
import { tripDays } from './classes';
import {
  DECOR,
  FACADE,
  DEFAULT_NAME,
  isDefaultName,
  DOG_PRICE,
  FEAST_MORALE,
  FEAST_PRICE,
  NOBLE_REP_EVERY,
  RAVEN_EVERY,
  TAPESTRY_EVERY,
  RAVEN_PRICE,
  TINTS,
  GARMENTS,
  ROOFS,
  SIGNS,
  WALLS,
  decorSlots,
  isFeastDay,
  type DecorId,
  type FacadeId,
  type TintId,
  type FacadeLook,
  type GardenLook,
  GARDEN_EDGES,
  GARDEN_GROUNDS,
  GARDEN_PIECES,
  type Dress,
} from '../data/custom';
import { dejaPropina, recogePropina, vuelveDeVisita } from './visita';
import { parten, recogen, sueltan, type SeVa, type Viaje } from './compartida';
import { abreRegalo, mandaRegalo } from './regalo';
import type { Regalo } from '../../puente/visitas';
import { daCopa, type Premio } from './temporada';
import type { RoomType } from '../data/rooms';
import { arrival, bump, checkFeats, consta, emptyStats, type Amistad } from './feats';
import { beatenBy, defeated } from './bestiary';
import { checkGoals, guardaGanadas, tickGoals } from './goals';
import { stepRumors, takeRumor } from './rumors';
import {
  advanceTutorial,
  easyQuest,
  finishTutorial,
  startObras,
  skipTime,
  startStep,
  type TutorialSkip,
  tutorialFrozen,
  tutorialOn,
  tutorialStep,
} from './tutorial';
import { stepRaids } from './raids';
import {
  admit,
  cotIssue,
  cotsIn,
  cotsOf,
  healOf,
  infirmaryPlan,
  leaveCot,
  lieIn,
} from './infirmary';
import { hpFromBedDays, hpOf, needsCare, regenPerDay } from './health';
import { dawnNight, nightDue, nightRng, rollNight } from './night';
import { acceptMessenger, dismissMessenger, messengerGone, stepMessenger } from './messenger';
import { easeIssue, easeNightmare } from './nightmare';
import { dismiss, revive, reviveIssue, stepStranger, strangerGone } from './stranger';
import { advanceChain, bossOf, fightRoster, offerChain } from './chains';
import { advanceCronista, esDelCronista, faltaCronista, offerCronista } from './cronista';
import { recuerdaHistorias } from './recordatorio';
import { choose, maybeEvent, scaredClients, stepThreat } from './events';
import { generateHero } from './generate';
import {
  cuentaEnTablon,
  encargo,
  escenaGuardian,
  nuevoEncargo,
  ponHumilde,
  rivalKey,
  rivalMsg,
} from './grandes';
import {
  type Compartida,
  SAVE_VERSION,
  type AssaultOutcome,
  type DawnEvent,
  type Glow,
  type Mission,
  type Facilities,
  type GameOver,
  type GameState,
  type Hero,
  type Heading,
  type Custom,
  type Quest,
  type QuestLogEntry,
  type Report,
} from './model';
import { MORALE_LOW, MORALE_QUIT, type TraitId } from './party';
import { limpiaKit, type Kit } from './clases';
import { alcanza } from './arboles';
import {
  adelanta,
  encola,
  nightRoble,
  nivelRoble,
  ponRoble,
  porQueNo,
  quita,
  robleDe,
  stepRoble,
} from './roble';
import {
  PINTA_DESDE,
  abrePalomar,
  costePalomar,
  esPaloma,
  escaleraPalomar,
  nivelPalomar,
  palomarDe,
  palomarVeto,
  puedeMoverPalomar,
} from './palomar';
import { outcomeMsg, resolveMission } from './resolve';
import {
  applyPlan,
  beds,
  facOf,
  facilityCost,
  planBuild,
  planDemolish,
  planDig,
  planExtend,
  planFacility,
  planMove,
  planShrink,
  planStash,
  planPlot,
  planWing,
  planStair,
  planUnstair,
  planUpgrade,
  copiaBorrador,
  drafting,
  laxly,
  problem,
  stepWorks,
  uncleBuilding,
  type ExtendDir,
  type Plan,
  roomBeds,
} from './rooms';
import { Rng } from './rng';
import { resolveAt } from './journey';
import { fightDue, questFight, questFightRecord, resolverRng } from './questFight';
import { planFights, questPlan, rollPlan } from './pruebas';
import { missionCombat, type Order } from './combat';
import { replayCombat } from './motor';
import { engineNuevo, isBeta } from './motor/beta';
import { stepLarder } from './larder';
import { stepTraining } from './training';
import { customOf } from './custom';
import { arrivePaint, cancelPaint, nightPaints, startPaint, stepPaints } from './paint';
import {
  canCraft,
  canPotion,
  startPotion,
  arrive,
  canDress,
  canTemper,
  startTemper,
  knownRecipes,
  learnRecipe,
  startDress,
  canSubir,
  canUndo,
  cancelCraft,
  collectCraft,
  nightCrafts,
  startCraft,
  startSubir,
  startUndo,
  stepCrafts,
} from './crafting';
import { recipeIds, type RecipeId } from '../data/recipes';
import { placeMsg } from '../data/places';
import type { Trade } from '../data/workers';
import { matOf, type Material } from './materials';
import { brawlChance, noisyBeds, visitorList, visitorsOf } from './salon';
import {
  addSeeker,
  adTrades,
  assign,
  arrivedAt,
  newShift,
  settleWalks,
  bardPlaying,
  canAssign,
  canHireWorker,
  freeRoomFor,
  stepWorkers,
  tidyJobs,
  villageCrew,
} from './workers';
import { SLOTS, gearList, priceOf, slotOf, type Slot } from './gear';
import { malArmados, manosLibres, noPuede, ordenaArmas } from './equipar';
import { stepArcon } from './arcon';
import { AVISOS } from './novedades';
import {
  HOUR,
  callBack,
  keepOn,
  canExpedition,
  expeditionsOpen,
  chooseOption,
  muteExpedition,
  drinkPotion,
  gameTime,
  sendExpedition,
  stepExpeditions,
} from './expedition';
import { msg, t } from '../textos';

export type Action =
  /** Talleres: crear de una receta, desmontar un objeto del arcón o cancelar un trabajo. */
  | { type: 'craft'; room: string; recipe: RecipeId }
  /** Preparar una poción en la alquimia. */
  | { type: 'potion'; room: string }
  | { type: 'undoItem'; room: string; itemId: string }
  /** Mejorar un objeto del arcón en su taller (+1 a su habilidad principal, hasta +3). */
  | { type: 'temper'; room: string; itemId: string; heroId?: string }
  /** Subir un arma de calidad (Beta): con otra igual (`con`) o con materiales caros. */
  | { type: 'subir'; room: string; itemId: string; con?: string; heroId?: string }
  | { type: 'cancelCraft'; id: string }
  /** Pintar una sala de un color (null: los de la casa), con el pintor del taller. */
  | { type: 'paint'; room: string; tint: TintId | null }
  | { type: 'cancelPaint'; id: string }
  /**
   * El Roble: ponerlo en su sitio (con Beta, en las partidas que no lo tienen), investigar un nodo,
   * quitar o adelantar en la cola y quién ayuda. Se arregla y se mejora en obras (`upgrade`).
   */
  | { type: 'ponRoble' }
  | { type: 'robleInvestiga'; id: string }
  | { type: 'robleQuita'; i: number }
  | { type: 'robleAdelanta'; i: number }
  | { type: 'robleAyuda'; heroId: string | null }
  /** El Palomar: repararlo o mejorarlo, moverlo a otra escalera (en obras, gratis) y los postigos. */
  | { type: 'palomarMejora' }
  | { type: 'palomarMueve'; at: number }
  | { type: 'palomarPostigos'; cerrados: boolean }
  /** Pintar su paloma (una letra por zona, `core/palomar.ts`). */
  | { type: 'palomarPinta'; paloma: string }
  /**
   * Visitar la taberna de un amigo (`core/visita.ts`): el héroe vuelve animado, y lo que se le deja sale de
   * la bolsa. En la propia: recoger una propina e invitar a una jarra.
   */
  | { type: 'visitaVuelve'; hero: string }
  | { type: 'visitaDeja'; n: number }
  | { type: 'visitaRecoge'; n: number }
  /** Han venido `llegan` amigos o se ha ido a ver a `van`, y lo que consta en el navegador de antes. */
  | { type: 'amistad'; llegan?: number; van?: number; consta?: Amistad }
  | { type: 'visitaInvita' }
  /** Un regalo para un amigo que ya va de camino (`item`, la pieza), y abrir el que mandan. */
  | { type: 'regaloManda'; r: Regalo; item?: string }
  | { type: 'regaloAbre'; r: Regalo }
  /**
   * Una expedición con amigos (`core/compartida.ts`): los suyos salen de casa (a esperar a que contesten), se ponen
   * en camino, vuelven con las manos vacías (no ha salido, o ya no existe) o vuelven con su parte.
   */
  | { type: 'compartidaSale'; c: Compartida }
  /** (`con`: los que van al final.) */
  | { type: 'compartidaVa'; id: string; con: string }
  | { type: 'compartidaSuelta'; id: string }
  | { type: 'compartidaRecoge'; id: string; viaje: Viaje; puesto: number; de: number; van: SeVa[] }
  /** Sastrería: vestir a un héroe (tinte y prenda). */
  | { type: 'dressAt'; room: string; heroId: string; dress: Dress }
  /** La escena: un héroe ha llegado andando a una sala (la sastrería empieza a coser). */
  | { type: 'arrived'; heroId: string; room: string }
  /** El ladrón nocturno llega a su sala (lo dice la escena): empieza su plazo. */
  | { type: 'thiefIn'; id: string }
  | { type: 'hire'; id: string }
  /** El que se unió en una expedición: contratarlo, que espere en la barra o que se vaya. */
  | { type: 'joiner'; id: string; op: 'hire' | 'bar' | 'bye' }
  /** Rechazar a quien espera en la barra (héroe o trabajador): se va y deja sitio a otro. */
  | { type: 'reject'; id: string }
  | { type: 'fire'; id: string }
  | { type: 'hireWorker'; id: string }
  /** Poner en la barra un anuncio pidiendo un oficio (o quitarlo, con `null`). */
  | { type: 'ad'; trade: Trade | null }
  | { type: 'fireWorker'; id: string }
  /** Hacer algo con un incidente: mandar a alguien, pagar, tocar o elegir. */
  | { type: 'incident'; id: string; act: IncidentAct }
  /** Poner a trabajar a un trabajador o a un héroe en una sala (null: deja de trabajar). */
  | { type: 'assign'; who: string; room: string | null }
  /** `unguard`: los de guardia del grupo dejan la guardia para ir (y vuelven a ella al volver). */
  /** `filas`: la formación de esta salida (T4.4; sin ella, la de serie). */
  | { type: 'send'; questId: string; heroIds: string[]; unguard?: boolean }
  /** Expediciones: salir hacia un rumbo con raciones, o mandar volver a una. */
  | {
      type: 'expedition';
      heading: Heading;
      heroIds: string[];
      rations: number;
      unguard?: boolean;
      potions?: number;
    }
  | { type: 'expBack'; id: string }
  /** Que sigan explorando (deshace el «que vuelvan» del jugador). */
  | { type: 'expOn'; id: string }
  /** El suceso que espera en una expedición: elegir una opción; o silenciarla. */
  /** `orders`: la pelea jugada en directo («Jugar», T4.3). */
  | { type: 'expChoose'; id: string; option: string; orders?: Order[] }
  | { type: 'expMute'; id: string; on: boolean }
  /** La pelea de esa semilla, vista entera en el visor: la tira la pinta acabada. */
  | { type: 'peleaVista'; seed: string }
  /** Darle una poción a un héroe: de las de su expedición (`expId`) o de la alquimia. */
  | { type: 'drink'; heroId: string; expId?: string }
  | { type: 'upgrade'; fac: keyof Facilities }
  | { type: 'upgradeRoom'; id: string }
  | { type: 'build'; room: RoomType; col: number; floor: number }
  | { type: 'extend'; id: string; dir: ExtendDir }
  | { type: 'move'; id: string; col: number; floor: number }
  | { type: 'demolish'; id: string }
  /** Guardar una sala en el cajón del borrador de obras (se saca con `move`). */
  | { type: 'stash'; id: string }
  /** Encoger una sala un hueco por ese lado (`up`: quitar la planta de arriba). */
  | { type: 'shrink'; id: string; dir: ExtendDir }
  | { type: 'dig'; col: number; floor: number }
  | { type: 'buyPlot' }
  | { type: 'buyWing' }
  | { type: 'addStair'; at: number; floor: number }
  | { type: 'removeStair'; at: number; floor: number }
  /** Varias obras seguidas (las del modo plano): se hacen todas o ninguna. */
  | { type: 'works'; steps: Action[] }
  | { type: 'sell'; itemId: string }
  /** Vender varias cosas del arcón de una vez. */
  | { type: 'sellMany'; itemIds: string[] }
  /** Poner o quitar el candado a algo del arcón. */
  | { type: 'lockItem'; itemId: string; on: boolean }
  /** Vender materiales del almacén (a `MAT_PRICE` cada uno). */
  | { type: 'sellMats'; mat: Material; n: number }
  | { type: 'read'; reportId: string }
  /** Marca leído todo el correo. */
  | { type: 'readAll' }
  | { type: 'answer'; id: string; yes: boolean }
  /** Pagar después el caché que se le negó. */
  | { type: 'payOwed'; id: string }
  /** Pagar a Merlo lo que queda de la deuda (abre el modo libre). */
  | { type: 'payDebt' }
  /** Merlo espera (`short`): pagar ya con lo que hay, verlo con el anuncio o rendirse. */
  | { type: 'payShort' }
  | { type: 'adPay' }
  | { type: 'giveUp' }
  | { type: 'equip'; heroId: string; itemId: string }
  | { type: 'unequip'; heroId: string; slot?: Slot }
  /** Con Beta: vuelve a coger su arma de serie (`core/equipar.ts`). */
  | { type: 'suArma'; heroId: string }
  /** Con Beta: las armas que ya no tocan a su clase, al arcón. */
  | { type: 'ordenaArmas' }
  | { type: 'sellTrophy'; id: string }
  | { type: 'copa'; premio: Premio }
  | { type: 'tip'; id: string }
  /** Nota leída en la guía del gremio: solo la marca (no entrega nada). */
  | { type: 'tipRead'; id: string }
  /** Volver a recibir las notas; `calladas`, las atrasadas, que ya no saltan. */
  | { type: 'tipsOn'; calladas: string[] }
  /** No recordar más una historia a medias. */
  | { type: 'callaHistoria'; id: string }
  | { type: 'newsSeen'; id: string }
  | { type: 'ackOpening' }
  | { type: 'nameAsked' }
  | { type: 'guard'; id: string; on: boolean; post?: Post }
  /** Cambiar a alguien de dormitorio (héroes) o de cuarto del servicio (trabajadores). */
  | { type: 'dorm'; who: string; room: string }
  /**
   * Catre de la enfermería: pone a `who` en uno de `room` (si está lleno, en el de `out`, que se
   * levanta o, si `who` venía de otro catre, se cambia a ese); sin `room`, le da el alta.
   */
  | { type: 'cot'; who: string; room?: string; out?: string }
  /**
   * Recoger lo que flota sobre una sala (`core/collect.ts`): la bolsa de la caja, lo de una
   * cocina o bodega (`id`: la sala) o lo acabado en un taller (`id`: el trabajo).
   */
  | { type: 'collect'; what: 'caja' | 'sala' | 'taller'; id?: string }
  | { type: 'choose'; index: number }
  /** Preparar la visita a un jefe vencido (`id`, su historia; `core/guaridas.ts`). */
  | { type: 'visitar'; id: string }
  /** Quitar un encargo del tablón (las historias y los rescates, no). */
  | { type: 'descartar'; id: string }
  /** La pieza que se queda del premio de un rango nuevo (`core/ranks.ts`). */
  | { type: 'premioRango'; index: number }
  | { type: 'custom'; patch: Partial<Pick<Custom, 'name' | 'color' | 'symbol'>> }
  | { type: 'buyDog' }
  /** Tinte y prenda de un héroe (de momento, solo en el modo prueba). */
  | { type: 'dress'; heroId: string; dress: Dress }
  /** Tejado, paredes, rótulo o jardineras de la fachada. */
  | { type: 'facadeLook'; patch: FacadeLook }
  | { type: 'gardenLook'; patch: GardenLook }
  /** Tema de color de las telas de una sala (`null`: los de la casa). */
  | { type: 'tint'; id: string; tint: TintId | null }
  | { type: 'decor'; id: DecorId; on: boolean }
  | { type: 'facade'; id: FacadeId }
  | { type: 'buyRaven' }
  | { type: 'feast' }
  /** El reloj del día avanza hasta `to` segundos (y la caja entrega lo que toque). */
  | { type: 'tick'; to: number }
  | { type: 'rumor' }
  /** Guarda (o, con null, olvida) el borrador de obras para luego. */
  | { type: 'worksDraft'; steps: Action[] | null }
  /** Tutorial de obras: el borrador del modo obras (null al cerrarlo). */
  | { type: 'tutorialWorks'; steps: Action[] | null }
  /** Un grupo ante su jefe: se resuelve ya (la interfaz enseña la pelea si se quiere ver). */
  /** `filas`: la formación con que se jugó (la de la hoja, retocada en la pausa del principio; T4.4). */
  | { type: 'boss'; id: string; orders?: Order[] }
  /** El asalto de esta noche, jugado en directo: lo usa el anochecer. */
  | { type: 'raidFought'; result: AssaultOutcome }
  | { type: 'renameHero'; id: string; name: string }
  /** Lo que lleva a la pelea (T4.5): ataque, respuesta y tácticas (`null`: volver a las de serie). */
  | { type: 'heroKit'; id: string; kit: Kit | null }
  /** La gesta que esperaba (`core/gestas.ts`): el rasgo que deja por ella (null: se queda como está). */
  | { type: 'gesta'; id: string; rasgo: TraitId; quita: TraitId | null }
  | { type: 'tutorial'; op: 'carta' | 'ok' | 'saltar' | 'listo' | TutorialSkip }
  /** El forastero de la tormenta: traer de vuelta a ese caído (null: decirle que no). */
  | { type: 'stranger'; heroId: string | null }
  /** El mensajero tardío: aceptar su encargo o despedirle. */
  | { type: 'messenger'; accept: boolean }
  /** Llevarle un trago de la bodega al de la pesadilla (`core/nightmare.ts`). */
  | { type: 'nightmare' }
  /** Saltar al anochecer. */
  | { type: 'dusk' }
  | { type: 'endDay' };

// ---------- Consultas ----------

const has = (h: Hero, id: string) => h.traits.some((t) => t.id === id);

/** Héroes que siguen en el gremio (ocupan cama aunque estén fuera). */
export const roster = (s: GameState) =>
  s.heroes.filter((h) => h.status !== 'muerto' && h.status !== 'desaparecido');
export const salaries = (s: GameState) =>
  roster(s).reduce((a, h) => a + h.salary, 0) + s.workers.reduce((a, w) => a + w.salary, 0);

export { customOf };
/** Próximo pago: cuota de la deuda más salarios, o solo salarios en modo libre. */
export const nextPayment = (s: GameState) =>
  s.mode === 'libre'
    ? { day: (Math.floor(s.day / SALARY_EVERY) + 1) * SALARY_EVERY, amount: 0 }
    : (SCHEDULE.find((p) => p.day > s.day) ?? null);

/** Lo que pide un héroe con petición pendiente. */
export const requestAmount = (h: Hero) =>
  h.request === 'cache' ? (CACHE[h.cacheAt ?? h.lvl] ?? CACHE[VET_LEVEL]!) : RAISE_AMOUNT;
export const upgradeCost = (s: GameState, k: keyof Facilities) => facilityCost(s, k);

export function canHire(s: GameState, id: string): string | null {
  const c = s.candidates.find((x) => x.id === id) ?? s.joiners?.find((x) => x.id === id);
  if (!c) return t('partida.error.candidato');
  if (roster(s).length >= beds(s.building)) return t('partida.error.sin_sitio');
  if (s.gold < c.fee) return t('partida.error.prima', { n: c.fee - s.gold });
  return null;
}

export function canSend(
  s: GameState,
  questId: string,
  heroIds: readonly string[],
  unguard = false,
): string | null {
  const q = s.quests.find((x) => x.id === questId);
  if (!q) return t('partida.error.encargo');
  if (!heroIds.length) return t('partida.error.sin_heroes');
  if (heroIds.length > q.slots) return t('partida.error.plazas', { n: q.slots });
  const party = heroIds.map((id) => s.heroes.find((h) => h.id === id));
  if (party.some((h) => !h || h.status !== 'ok')) return t('partida.error.no_disponible');
  const guard = !unguard && party.find((h) => h!.guard);
  if (guard) return t('partida.error.de_guardia', { heroe: guard.name });
  const proud = party.find((h) => h!.traits.some((t) => t.id === 'arrogante' && !t.hidden));
  if (proud && party.some((h) => h!.lvl < proud.lvl))
    return t('partida.error.arrogante', { heroe: proud.name });
  return null;
}

/** En el recibidor (y en la cámara) caben dos de guardia. */
export const guardsFull = (s: GameState, post: Post = 'puerta') => postFull(s, post);

/** Equipo del arcón que se puede poner (los tesoros solo se venden). */
export const gearInStock = (s: GameState) =>
  s.inventory.filter((i) => i.kind && i.kind !== 'tesoro');

export function canEquip(s: GameState, heroId: string, itemId: string): string | null {
  const h = s.heroes.find((x) => x.id === heroId);
  const it = s.inventory.find((x) => x.id === itemId);
  if (!h || !it) return t('partida.error.objeto');
  if (!it.kind || it.kind === 'tesoro' || !slotOf(it)) return t('partida.error.no_se_equipa');
  if (h.status !== 'ok' && h.status !== 'herido')
    return t('partida.error.fuera', { heroe: h.name });
  const no = noPuede(h, it);
  return no && t(`partida.error.arma_${no}`, { heroe: h.name });
}

export function canUpgrade(s: GameState, k: keyof Facilities): string | null {
  const plan = planFacility(s, k);
  return 'error' in plan ? plan.error : null;
}

/** Obra pedida por el jugador: el plan dice si se puede y cómo queda el edificio. */
function planOf(s: GameState, a: Action): Plan | null {
  switch (a.type) {
    case 'upgrade':
      return planFacility(s, a.fac);
    case 'upgradeRoom':
      return planUpgrade(s, a.id);
    case 'build':
      return planBuild(s, a.room, a.col, a.floor);
    case 'extend':
      return planExtend(s, a.id, a.dir);
    case 'move':
      return planMove(s, a.id, a.col, a.floor);
    case 'demolish':
      return planDemolish(s, a.id);
    case 'stash':
      return planStash(s, a.id);
    case 'shrink':
      return planShrink(s, a.id, a.dir);
    case 'dig':
      return planDig(s, a.col, a.floor);
    case 'buyPlot':
      return planPlot(s);
    case 'buyWing':
      return planWing(s);
    case 'addStair':
      return planStair(s, a.at, a.floor);
    case 'removeStair':
      return planUnstair(s, a.at, a.floor);
    default:
      return null;
  }
}

/** Por qué no se puede hacer una obra (o null si se puede). */
export function canWork(s: GameState, a: Action): string | null {
  const plan = planOf(s, a);
  return plan && 'error' in plan ? plan.error : null;
}

/** Hace una obra sobre una copia del estado, o dice por qué no se puede. */
export function tryWork(s: GameState, a: Action): GameState | { error: string } {
  // El Palomar no es una sala: moverlo no toca el edificio (y es gratis).
  if (a.type === 'palomarMueve')
    return puedeMoverPalomar(s, a.at)
      ? { ...s, palomar: { ...palomarDe(s), at: a.at } }
      : { error: t('palomar.veto.ahi') };
  const plan = planOf(s, a);
  if (!plan) return { error: t('partida.error.no_es_obra') };
  if ('error' in plan) return plan;
  const next = structuredClone(s);
  applyPlan(next, plan);
  tidyJobs(next);
  return next;
}

/**
 * Las obras de una lista (el plano), una tras otra; la primera que falla lo para todo. Por el
 * camino la casa puede quedar a medias (salas sin paso): eso solo se mira al final,
 * con `planIssue`, y el reducer no deja pagar hasta que cuadre.
 */
export function tryWorks(s: GameState, steps: readonly Action[]): GameState | { error: string } {
  const { cur, error } = repasa(s, steps);
  return error ? { error } : cur;
}

/** Un punto del borrador: la partida con lo hecho hasta ahí, y lo que lleva apuntado (`drafting`). */
interface Punto {
  cur: GameState;
  borrador: ReturnType<typeof copiaBorrador>;
}
/**
 * El último borrador, paso a paso: al apuntar una obra (o deshacerla) solo se hace lo que cambia. Se
 * pregunta varias veces por toque, y con una taberna grande y muchas obras eran todas cada vez.
 */
let hecho: { s: GameState; steps: Action[]; puntos: Punto[] } | null = null;

/** Hace las obras de una lista; si una falla, se queda en la anterior y dice por qué. */
function repasa(s: GameState, steps: readonly Action[]): Punto & { error?: string } {
  if (hecho?.s !== s) hecho = { s, steps: [], puntos: [] };
  const h = hecho;
  let n = 0;
  while (n < steps.length && n < h.steps.length && h.steps[n] === steps[n]) n++;
  // (Lo guardado de más vale si se repite: solo se tira al ir por otro camino.)
  if (n < steps.length) {
    h.steps.length = n;
    h.puntos.length = n;
  }
  let p: Punto = n ? h.puntos[n - 1]! : { cur: s, borrador: null };
  for (const a of steps.slice(n)) {
    const antes = p;
    const hace = () => {
      const next = tryWork(antes.cur, a);
      return 'error' in next ? next : { cur: next, borrador: copiaBorrador() };
    };
    const next = drafting(s.building, hace, antes.borrador);
    if ('error' in next) return { ...antes, error: next.error };
    p = next;
    h.steps.push(a);
    h.puntos.push(p);
  }
  return p;
}

/**
 * `fn` sobre el borrador de `steps`, en su mismo contexto: así lo que ya se pagó en él no se vuelve
 * a cobrar ni se devuelve como si fuera de antes (las casillas de mover y encoger, con su precio
 * de verdad). Si un paso ya no vale, se queda en el anterior.
 */
export function inDraft<T>(s: GameState, steps: readonly Action[], fn: (view: GameState) => T): T {
  const { cur, borrador } = repasa(s, steps);
  return drafting(s.building, () => fn(cur), borrador);
}

/** Lo que impide pagar el borrador tal como está (salas sin paso, una que falta o el oro). */
export const planIssue = (s: GameState) =>
  problem(s.building) ?? (s.gold < 0 ? t('partida.error.faltan', { n: -s.gold }) : null);

/** Una obra que solo se puede hacer en el plano (deja la casa a medias hasta otra obra). */
export const needsPlan = (s: GameState, a: Action) =>
  !!canWork(s, a) && !laxly(() => canWork(s, a));

// ---------- Partida nueva ----------

export function newGame(seed: string, opts: { tutorial?: boolean } = {}): GameState {
  const rng = new Rng(seed);
  const s: GameState = {
    version: SAVE_VERSION,
    seed,
    rng: 0,
    uid: 1,
    askName: false,
    ...(isBeta() ? { hilos: true } : {}),
    // Lo que trae cada aviso de novedades se aprende jugando: en una partida nueva, ya vistos.
    seenNews: AVISOS.map((a) => a.id),
    day: 1,
    gold: START.gold,
    rep: 0,
    paid: 0,
    clock: 0,
    till: 0,
    food: START_FOOD,
    beer: START_BEER,
    building: uncleBuilding(),
    fac: facOf(uncleBuilding()),
    heroes: [],
    candidates: [],
    workers: [],
    seekers: [],
    quests: [],
    missions: [],
    reports: [],
    inventory: [],
    trophies: [],
    fallen: [
      { name: msg('partida.inicio.aldric'), epitaph: msg('partida.inicio.aldric_epitafio') },
      { name: msg('partida.inicio.fausto'), epitaph: msg('partida.inicio.fausto_epitafio') },
    ],
    dawn: [
      { t: msg('partida.inicio.herencia'), k: 'warn' },
      {
        t: msg('partida.inicio.pagos', { cuotas: SCHEDULE.map((p) => p.amount).join(', ') }),
        k: 'bad',
      },
      { t: msg('partida.inicio.tablon') },
      { t: msg('partida.inicio.candidatos') },
      { t: msg('partida.inicio.plazo', { dias: DAYS }), k: 'good' },
    ],
    mode: 'deuda',
    // Desde cobre: el primer rango que se gane se anuncia (ver `checkRank`).
    rankSeen: 0,
    grado: 0,
    famaCurva: true,
    stats: emptyStats(),
    feats: {},
    flavor: msg('partida.inicio.ambiente'),
    over: null,
  };
  // Un guerrero veterano de tu tío y alguien más; candidatos y encargos para empezar.
  for (let i = 0; i < START.heroes; i++) {
    const h = hero(s, rng, i === 0 ? 'guerrero' : undefined);
    h.history.push(msg(i === 0 ? 'partida.inicio.veterano' : 'partida.inicio.se_queda'));
    s.heroes.push(h);
  }
  for (let i = 0; i < START.candidates; i++) s.candidates.push(hero(s, rng));
  // Los tres del pueblo, cada uno en lo suyo.
  for (const w of villageCrew(s)) {
    w.room = freeRoomFor(s, w.trade)?.id;
    s.workers.push(w);
  }
  for (let i = 0; i < START.quests; i++) s.quests.push(encargo(s, rng));
  if (opts.tutorial) {
    s.quests[0] = easyQuest(s.quests[0]!, rng, s.heroes);
    s.tutorial = { step: 0, quest: s.quests[0].id };
    // La carta del tío sustituye a la del día 1.
    s.dawn = [];
  }
  // Los abalorios del tío, en el arcón: para vender si no se llega a un pago.
  s.inventory.push(keepsake(`i${s.uid++}`, KEEPSAKE_VALUE));
  s.keepsake = true;
  checkGoals(s, rng, []);
  s.rng = rng.save();
  s.arbol = alcanza(s.arbol, s.heroes);
  return s;
}

function hero(s: GameState, rng: Rng, cls?: Hero['cls']): Hero {
  return generateHero(rng, `h${s.uid++}`, {
    rank: rankIndex(s.rep),
    tab: s.fac.tab,
    cls,
    usedNames: [...s.heroes, ...s.candidates].map((h) => h.name),
  });
}

// ---------- Acciones ----------

/** Si se puede quitar del tablón: las historias y los rescates, no (se perderían). */
export const descartable = (q: Quest): boolean => !q.chain && !q.rescue;

/** Suma uno a un contador, en una copia (lo que se cuenta de jugar con amigos). */
const suma = (s: GameState, k: Parameters<typeof bump>[1]): GameState => {
  const n = { ...s };
  bump(n, k);
  return n;
};

export function reduce(state: GameState, action: Action): GameState {
  const hecho = reduceAction(state, action);
  // Una acción rechazada devuelve el mismo estado, sin tocar.
  const next = hecho === state ? state : conAlcanzado(hecho);
  if (next === state || !tutorialOn(next)) return next;
  // Tutorial: lo hecho cuenta para el paso en curso, y se pasa al siguiente si toca.
  const t = structuredClone(next);
  if (action.type === 'renameHero') t.tutorial!.named = true;
  const before = t.tutorial!.step;
  const msgs = advanceTutorial(t);
  if (t.tutorial!.step === before && !msgs.length && action.type !== 'renameHero') return next;
  if (msgs.length)
    t.incidentNews = [
      ...(t.incidentNews ?? []),
      ...msgs.map((m) => ({ t: m, k: 'good' as const })),
    ];
  return t;
}

/**
 * El árbol (4d-1b): el nivel más alto de cada clase en el gremio sube al contratar o al subir de
 * nivel, y no baja. En un solo sitio para no perder ninguna vía de entrada de héroes.
 */
function conAlcanzado(s: GameState): GameState {
  const arbol = alcanza(s.arbol, s.heroes);
  return abrePalomar(arbol === s.arbol ? s : { ...s, arbol });
}

function reduceAction(state: GameState, action: Action): GameState {
  if (state.over && action.type !== 'read' && action.type !== 'tip') return state;
  const plan = planOf(state, action);
  if (plan) {
    if ('error' in plan) return state;
    const s = structuredClone(state);
    applyPlan(s, plan);
    tidyJobs(s);
    return s;
  }
  switch (action.type) {
    case 'works': {
      const next = tryWorks(state, action.steps);
      if ('error' in next || planIssue(next)) return state;
      // Pagadas, el borrador guardado (si lo había) ya no hace falta.
      // (Copiada: la del borrador se guarda, ver `repasa`.)
      if (next === state && !next.worksDraft) return state;
      const s = structuredClone(next);
      delete s.worksDraft;
      return s;
    }
    case 'hire': {
      if (canHire(state, action.id)) return state;
      const s = structuredClone(state);
      const c = s.candidates.find((x) => x.id === action.id)!;
      s.gold -= c.fee;
      s.candidates = s.candidates.filter((x) => x !== c);
      c.history.push(msg('partida.historial.contratado', { dia: s.day, sexo: c.sex }));
      s.heroes.push(c);
      return s;
    }
    case 'joiner': {
      const c = state.joiners?.find((x) => x.id === action.id);
      if (!c || (action.op === 'hire' && canHire(state, c.id))) return state;
      const s = structuredClone(state);
      s.joiners = s.joiners!.filter((x) => x.id !== c.id);
      if (!s.joiners.length) delete s.joiners;
      const h = structuredClone(c);
      if (action.op === 'hire') {
        s.gold -= h.fee;
        h.history.push(msg('partida.historial.contratado', { dia: s.day, sexo: h.sex }));
        s.heroes.push(h);
      } else if (action.op === 'bar') {
        // Como al amanecer: con la barra llena, se va el que lleva más tiempo esperando.
        if (s.candidates.length >= MAX_CANDIDATES) s.candidates.shift();
        s.candidates.push(h);
      }
      return s;
    }
    case 'reject': {
      // Un héroe que pide entrar o un trabajador que pide trabajo: se va de la barra.
      if (state.candidates.some((x) => x.id === action.id))
        return { ...state, candidates: state.candidates.filter((x) => x.id !== action.id) };
      if (state.seekers.some((x) => x.id === action.id))
        return { ...state, seekers: state.seekers.filter((x) => x.id !== action.id) };
      return state;
    }
    case 'fire': {
      const h = state.heroes.find((x) => x.id === action.id);
      if (!h || h.status !== 'ok') return state;
      const s = structuredClone(state);
      // Lo que llevaba es del gremio: vuelve al arcón.
      s.inventory.push(...structuredClone(gearList(h)));
      s.heroes = s.heroes.filter((x) => x.id !== action.id);
      return s;
    }
    case 'hireWorker': {
      if (canHireWorker(state, action.id)) return state;
      const s = structuredClone(state);
      const w = s.seekers.find((x) => x.id === action.id)!;
      s.gold -= w.fee;
      s.seekers = s.seekers.filter((x) => x !== w);
      s.workers.push(w);
      // Ya se tiene lo que pedía el anuncio: se quita.
      if (s.ad?.trade === w.trade) delete s.ad;
      // Va andando desde la barra: empieza a contar cuando llega.
      const room = freeRoomFor(s, w.trade)?.id;
      if (room) assign(s, w.id, room);
      return s;
    }
    case 'ad': {
      if (action.trade === null) {
        if (!state.ad) return state;
        const s = { ...state };
        delete s.ad;
        return s;
      }
      if (state.mode !== 'libre' || !adTrades(state).includes(action.trade)) return state;
      return { ...state, ad: { trade: action.trade, day: state.day } };
    }
    case 'fireWorker': {
      if (!state.workers.some((w) => w.id === action.id)) return state;
      return { ...state, workers: state.workers.filter((w) => w.id !== action.id) };
    }
    case 'assign': {
      if (canAssign(state, action.who, action.room)) return state;
      const s = structuredClone(state);
      assign(s, action.who, action.room);
      return s;
    }
    case 'equip': {
      if (canEquip(state, action.heroId, action.itemId)) return state;
      const s = structuredClone(state);
      const h = s.heroes.find((x) => x.id === action.heroId)!;
      const it = s.inventory.find((x) => x.id === action.itemId)!;
      s.inventory = s.inventory.filter((x) => x !== it);
      const slot = slotOf(it)!;
      const was = h.worn?.[slot];
      if (was) s.inventory.push(was);
      h.worn = { ...h.worn, [slot]: it };
      if (slot === 'arma') delete h.sinArma;
      manosLibres(s, h);
      return s;
    }
    case 'suArma': {
      const h = state.heroes.find((x) => x.id === action.heroId);
      if (!isBeta() || !h?.sinArma || (h.status !== 'ok' && h.status !== 'herido')) return state;
      const s = structuredClone(state);
      const x = s.heroes.find((y) => y.id === action.heroId)!;
      delete x.sinArma;
      manosLibres(s, x);
      return s;
    }
    case 'ordenaArmas': {
      const hilos = faltanHilos(state);
      if (!hilos && !malArmados(state).length) return state;
      const s = structuredClone(state);
      if (hilos) pasaAHilos(s);
      ordenaArmas(s);
      return s;
    }
    case 'unequip': {
      const h = state.heroes.find((x) => x.id === action.heroId);
      if (!h || (h.status !== 'ok' && h.status !== 'herido')) return state;
      // Sin ranura, se quita todo; con ranura, solo lo de esa.
      const slots = action.slot ? [action.slot] : SLOTS;
      // Con Beta, sin otra puesta se le quita la suya: a puñetazos.
      const suya = isBeta() && action.slot === 'arma' && !h.worn?.arma && !h.sinArma;
      if (!suya && !slots.some((k) => h.worn?.[k])) return state;
      const s = structuredClone(state);
      const x = s.heroes.find((y) => y.id === action.heroId)!;
      const worn = { ...x.worn };
      for (const k of slots) {
        if (worn[k]) s.inventory.push(worn[k]);
        delete worn[k];
      }
      if (Object.keys(worn).length) x.worn = worn;
      else delete x.worn;
      if (suya) x.sinArma = true;
      // (La suya puede ser de dos manos: el escudo, fuera.)
      manosLibres(s, x);
      return s;
    }
    case 'copa':
      return daCopa(state, action.premio);
    case 'sellTrophy': {
      const t = state.trophies.find((x) => x.id === action.id);
      // (Los grandes de los jefes no se venden.)
      if (!t || t.jefe) return state;
      const s = structuredClone(state);
      earn(s, t.value);
      s.trophies = s.trophies.filter((x) => x.id !== t.id);
      return s;
    }
    case 'send': {
      if (canSend(state, action.questId, action.heroIds, action.unguard)) return state;
      const s = structuredClone(state);
      const q = s.quests.find((x) => x.id === action.questId)!;
      const party = action.heroIds.map((id) => s.heroes.find((x) => x.id === id)!);
      const days = tripDays(q, party, s.fac.establo);
      for (const h of party) {
        // Deja la guardia para ir; al volver, la retoma si sigue habiendo sitio en su puesto.
        if (h.guard) {
          delete h.guard;
          h.guardBefore = true;
        }
        h.status = 'mision';
        h.days = days;
        if (h.job) h.jobBefore = h.job;
        delete h.job;
      }
      const m: Mission = {
        id: `m${s.uid++}`,
        quest: { ...q, days, fresh: false },
        heroIds: [...action.heroIds],
        daysLeft: days,
      };
      // Con Beta (T4.2), las pruebas del camino se tiran al salir: lo decide la pelea del motor.
      if (engineNuevo() >= 2 && !bossOf(q)) m.plan = rollPlan(s, m);
      s.missions.push(m);
      s.quests = s.quests.filter((x) => x.id !== q.id);
      if (!(s.explored ??= []).includes(q.place)) s.explored.push(q.place);
      // Para repetir el grupo: el último que salió y, en una historia, el de su último paso.
      s.lastParty = [...action.heroIds];
      const chain = q.chain && s.chains?.find((c) => c.id === q.chain!.id);
      if (chain) chain.party = [...action.heroIds];
      return s;
    }
    case 'expedition': {
      const { heading, heroIds, rations, unguard, potions = 0 } = action;
      if (canExpedition(state, heading, heroIds, rations, unguard, potions)) return state;
      const s = structuredClone(state);
      sendExpedition(s, heading, heroIds, rations, potions);
      return s;
    }
    case 'expBack': {
      const s = structuredClone(state);
      return callBack(s, action.id) ? s : state;
    }
    case 'expOn': {
      const s = structuredClone(state);
      return keepOn(s, action.id) ? s : state;
    }
    case 'expChoose': {
      const s = structuredClone(state);
      return chooseOption(s, action.id, action.option, action.orders) ? s : state;
    }
    case 'drink': {
      const s = structuredClone(state);
      return drinkPotion(s, action.heroId, action.expId) ? s : state;
    }
    case 'peleaVista': {
      const hit = (s: GameState) =>
        s.expeditions?.flatMap((e) =>
          e.log.filter((l) => !l.vista && l.fight?.sim?.setup.seed === action.seed),
        ) ?? [];
      if (!hit(state).length) return state;
      const s = structuredClone(state);
      for (const l of hit(s)) l.vista = true;
      return s;
    }
    case 'expMute': {
      const s = structuredClone(state);
      return muteExpedition(s, action.id, action.on) ? s : state;
    }
    case 'sell':
    case 'sellMany': {
      const ids = new Set(action.type === 'sell' ? [action.itemId] : action.itemIds);
      // Con Merlo esperando se puede vender hasta lo que lleva candado: si no se le paga, se acaba.
      const sold = state.inventory.filter((i) => ids.has(i.id) && (!i.candado || !!state.short));
      if (!sold.length) return state;
      const s = structuredClone(state);
      const gold = sold.reduce((a, it) => a + priceOf(it), 0);
      // Con Merlo esperando, lo vendido va a pagarle: no se pierde por el tope de la cámara (lo
      // que sobre, al pagar).
      if (s.short) s.gold += gold;
      else earn(s, gold);
      const gone = new Set(sold.map((i) => i.id));
      s.inventory = s.inventory.filter((i) => !gone.has(i.id));
      return s;
    }
    case 'lockItem': {
      const it = state.inventory.find((i) => i.id === action.itemId);
      if (!it || !!it.candado === action.on) return state;
      const s = structuredClone(state);
      const mine = s.inventory.find((i) => i.id === action.itemId)!;
      if (action.on) mine.candado = true;
      else delete mine.candado;
      return s;
    }
    case 'sellMats': {
      const n = Math.min(Math.floor(action.n), matOf(state, action.mat));
      if (n <= 0) return state;
      const s = structuredClone(state);
      s.mats = { ...s.mats, [action.mat]: matOf(s, action.mat) - n };
      const oro = n * MAT_PRICE[action.mat];
      if (s.short) s.gold += oro;
      else earn(s, oro);
      return s;
    }
    case 'read': {
      const r = state.reports.find((x) => x.id === action.reportId);
      if (!r || r.read) return state;
      const s = structuredClone(state);
      s.reports.find((x) => x.id === action.reportId)!.read = true;
      return s;
    }
    case 'readAll': {
      if (state.reports.every((r) => r.read)) return state;
      return { ...state, reports: state.reports.map((r) => (r.read ? r : { ...r, read: true })) };
    }
    case 'answer': {
      const h = state.heroes.find((x) => x.id === action.id);
      if (!h?.request) return state;
      const s = structuredClone(state);
      const x = s.heroes.find((y) => y.id === action.id)!;
      const amount = requestAmount(x);
      const cache = x.request === 'cache';
      delete x.request;
      if (action.yes) {
        x.salary += amount;
        // Pagarle lo que pide le quita el rencor de antes.
        delete x.grudge;
        x.morale = Math.min(100, x.morale + RAISE_MORALE);
        x.history.push(msg('partida.historial.pagado', { dia: s.day, cache }));
      } else if (cache) {
        // El caché negado no se olvida: le falta esa moral hasta que se le pague.
        x.owed = (x.owed ?? 0) + amount;
        x.morale = Math.max(0, x.morale - CACHE_OWED_MORALE);
        x.history.push(msg('partida.historial.negado', { dia: s.day, cache }));
      } else {
        x.morale = Math.max(0, x.morale + REFUSE_MORALE);
        // Y se lo guarda: durante unos días no se anima del todo (se suma a lo que ya tuviera).
        const g = REFUSE_GRUDGE;
        const old = x.grudge && x.grudge.until > s.day ? x.grudge : null;
        x.grudge = {
          cap: Math.min(40, (old?.cap ?? 0) + g.cap),
          until: Math.max(old?.until ?? 0, s.day + g.days),
        };
        x.history.push(msg('partida.historial.negado', { dia: s.day, cache }));
      }
      return s;
    }
    case 'payDebt': {
      if (canPayDebt(state)) return state;
      const s = structuredClone(state);
      const left = debtLeft(s);
      s.gold -= left;
      s.paid += left;
      // El cobro de Merlo, como un día de pago (sin salarios: esos van cada 7 días).
      s.payday = { day: s.day, debt: left, wages: 0 };
      const rng = new Rng(s.rng);
      const news: DawnEvent[] = [];
      freeGuild(s, rng, news, roster(s).length);
      s.rng = rng.save();
      s.incidentNews = news.map((n) => ({ t: n.t, k: n.k ?? 'good' }));
      return s;
    }
    case 'payShort': {
      if (!state.short || shortBy(state) > 0) return state;
      const s = structuredClone(state);
      settleShort(s);
      return s;
    }
    case 'adPay': {
      // Uno por pago: cubre lo que falta y se paga.
      if (!state.short) return state;
      const s = structuredClone(state);
      s.gold += shortBy(s);
      settleShort(s);
      return s;
    }
    case 'giveUp': {
      if (!state.short) return state;
      const { day, debt, wages } = state.short;
      return { ...state, short: undefined, over: payDefeat(state, day, debt, wages) };
    }
    case 'payOwed': {
      const h = state.heroes.find((x) => x.id === action.id);
      if (!h?.owed) return state;
      const s = structuredClone(state);
      const x = s.heroes.find((y) => y.id === action.id)!;
      x.salary += h.owed;
      delete x.owed;
      delete x.grudge;
      x.morale = Math.min(100, x.morale + CACHE_OWED_MORALE);
      x.history.push(msg('partida.historial.pagado', { dia: s.day, cache: true }));
      return s;
    }
    case 'custom': {
      const patch = { ...action.patch };
      if (patch.name !== undefined) patch.name = patch.name.trim().slice(0, 24) || DEFAULT_NAME;
      const named = patch.name !== undefined && !isDefaultName(patch.name);
      return {
        ...state,
        askName: named ? false : state.askName,
        custom: { ...customOf(state), ...patch },
      };
    }
    case 'buyDog': {
      const c = customOf(state);
      if (c.dog || state.gold < DOG_PRICE) return state;
      return { ...state, gold: state.gold - DOG_PRICE, custom: { ...c, dog: true } };
    }
    case 'dress': {
      const d = action.dress;
      if (d.dye && !TINTS[d.dye]) return state;
      if (d.garment && !GARMENTS[d.garment]) return state;
      if (!state.heroes.some((h) => h.id === action.heroId)) return state;
      return {
        ...state,
        heroes: state.heroes.map((h) => (h.id === action.heroId ? { ...h, dress: { ...d } } : h)),
      };
    }
    case 'facadeLook': {
      const p = action.patch;
      const ok =
        (p.roof === undefined || p.roof in ROOFS) &&
        (p.walls === undefined || p.walls in WALLS) &&
        (p.sign === undefined || p.sign in SIGNS);
      if (!ok) return state;
      const c = customOf(state);
      return { ...state, custom: { ...c, look: { ...c.look, ...p } } };
    }
    case 'gardenLook': {
      // Sin anexo no hay jardín que adornar.
      if (!state.building.wing) return state;
      const p = action.patch;
      const ok =
        (p.ground === undefined || p.ground in GARDEN_GROUNDS) &&
        (p.edge === undefined || p.edge in GARDEN_EDGES) &&
        (p.slots === undefined ||
          (p.slots.length <= GARDEN_W && p.slots.every((x) => x === null || x in GARDEN_PIECES))) &&
        (p.cloister === undefined ||
          typeof p.cloister === 'boolean' ||
          (typeof p.cloister === 'object' &&
            Object.entries(p.cloister).every(
              ([k, n]) =>
                (k === 'edificio' || k === 'anexo') &&
                Number.isInteger(n) &&
                n >= 0 &&
                n <= MAX_UP + 1,
            )));
      if (!ok) return state;
      const c = customOf(state);
      return { ...state, custom: { ...c, garden: { ...c.garden, ...p } } };
    }
    case 'tint': {
      if (!state.building.rooms.some((r) => r.id === action.id)) return state;
      if (action.tint && !TINTS[action.tint]) return state;
      const c = customOf(state);
      const colors = { ...c.colors };
      if (action.tint) colors[action.id] = action.tint;
      else delete colors[action.id];
      return { ...state, custom: { ...c, colors } };
    }
    case 'decor': {
      const c = customOf(state);
      const list = c.decor ?? [];
      if (list.includes(action.id) === action.on) return state;
      if (!action.on)
        return { ...state, custom: { ...c, decor: list.filter((x) => x !== action.id) } };
      const price = DECOR[action.id].price;
      if (state.gold < price || list.length >= decorSlots(state.fac.tab)) return state;
      return { ...state, gold: state.gold - price, custom: { ...c, decor: [...list, action.id] } };
    }
    case 'facade': {
      const c = customOf(state);
      const list = c.facade ?? [];
      const price = FACADE[action.id].price;
      if (list.includes(action.id) || state.gold < price) return state;
      return { ...state, gold: state.gold - price, custom: { ...c, facade: [...list, action.id] } };
    }
    case 'buyRaven': {
      const c = customOf(state);
      if (c.raven || state.gold < RAVEN_PRICE) return state;
      return { ...state, gold: state.gold - RAVEN_PRICE, custom: { ...c, raven: true } };
    }
    case 'feast': {
      const c = customOf(state);
      if (!isFeastDay(state.day) || c.feast === state.day || state.gold < FEAST_PRICE) return state;
      return { ...state, gold: state.gold - FEAST_PRICE, custom: { ...c, feast: state.day } };
    }
    case 'visitar': {
      const s = structuredClone(state);
      return preparaVisita(s, action.id) ? s : state;
    }
    case 'descartar': {
      const q = state.quests.find((x) => x.id === action.id);
      if (!q || !descartable(q)) return state;
      return { ...state, quests: state.quests.filter((x) => x !== q) };
    }
    case 'premioRango': {
      if (!state.premios?.[0]?.piezas[action.index]) return state;
      const s = structuredClone(state);
      elegirPremio(s, action.index);
      return s;
    }
    case 'choose': {
      if (!state.event) return state;
      const s = structuredClone(state);
      const rng = new Rng(s.rng);
      choose(s, rng, action.index);
      s.rng = rng.save();
      return s;
    }
    case 'dorm': {
      if (dormIssue(state, action.who, action.room)) return state;
      const s = structuredClone(state);
      const p =
        s.heroes.find((h) => h.id === action.who) ?? s.workers.find((w) => w.id === action.who)!;
      p.dorm = action.room;
      return s;
    }
    case 'collect': {
      const s = structuredClone(state);
      if (action.what === 'caja') {
        if (!takeTill(s)) return state;
        bump(s, 'tills');
      } else if (action.what === 'sala') {
        const got = takeQueue(s, action.id ?? '');
        if (!got) return state;
        bump(s, 'gathered', got.n);
      } else {
        // Lo que sale de un taller se cuenta al momento (como los incidentes).
        const news = collectCraft(s, action.id ?? '');
        if (!news.length) return state;
        s.incidentNews = news.map((n) => ({ ...n, k: n.k ?? 'good' }));
      }
      return s;
    }
    case 'cot': {
      const h = state.heroes.find((x) => x.id === action.who);
      if (!h) return state;
      const up = (x: Hero) => backToJob(s, x, []);
      const s = structuredClone(state);
      const me = s.heroes.find((x) => x.id === action.who)!;
      if (!action.room) {
        if (!(me.status === 'herido' && me.cot)) return state;
        leaveCot(me, up, true);
        return s;
      }
      if (cotIssue(state, action.who, action.room)) return state;
      const room = s.building.rooms.find((r) => r.id === action.room)!;
      const from = me.status === 'herido' ? me.cot : undefined;
      if (cotsOf(s, room.id).length >= cotsIn(room)) {
        const out = s.heroes.find((x) => x.id === action.out && x.cot === room.id);
        if (!out) return state;
        if (from) out.cot = from;
        else leaveCot(out, up, true);
      }
      lieIn(me, room.id);
      return s;
    }
    case 'guard': {
      const h = state.heroes.find((x) => x.id === action.id);
      const post = action.post ?? 'puerta';
      if (!h || h.status !== 'ok') return state;
      if (action.on ? h.guard && postOf(h) === post : !h.guard) return state;
      if (action.on && guardIssue(state, h, post)) return state;
      const s = structuredClone(state);
      const g = s.heroes.find((x) => x.id === action.id)!;
      g.guard = action.on || undefined;
      if (action.on && post !== 'puerta') g.post = post;
      else delete g.post;
      // De guardia no se puede estar a la vez en la cocina.
      if (action.on) delete g.job;
      return s;
    }
    case 'ackOpening': {
      if (!state.opening || state.opening.seen) return state;
      return { ...state, askName: true, opening: { ...state.opening, seen: true } };
    }
    case 'nameAsked':
      return state.askName ? { ...state, askName: false } : state;
    case 'tipRead':
      if (state.tips?.includes(action.id)) return state;
      return { ...state, tips: [...(state.tips ?? []), action.id] };
    case 'tipsOn':
      if (!state.tips?.includes('*')) return state;
      return {
        ...state,
        tips: state.tips.filter((id) => id !== '*'),
        tipsCalladas: [...new Set([...(state.tipsCalladas ?? []), ...action.calladas])],
      };
    case 'tip': {
      if (state.tips?.includes(action.id)) return state;
      const next = { ...state, tips: [...(state.tips ?? []), action.id] };
      // Fausto guardaba la carta del cronista: sale al cerrar su nota (si no se lee, al amanecer).
      if (action.id !== 'cronista' || !faltaCronista(next)) return next;
      const s = structuredClone(next);
      const rng = new Rng(s.rng);
      offerCronista(s, rng, []);
      s.rng = rng.save();
      return s;
    }
    case 'callaHistoria': {
      if (!state.chains?.some((c) => c.id === action.id && !c.callada)) return state;
      return {
        ...state,
        chains: state.chains.map((c) => (c.id === action.id ? { ...c, callada: true } : c)),
      };
    }
    case 'newsSeen': {
      if (state.seenNews?.includes(action.id)) return state;
      return { ...state, seenNews: [...(state.seenNews ?? []), action.id] };
    }
    case 'tick': {
      // Mientras dura el tutorial el reloj está parado (salvo en sus pasos libres): solo avanza
      // con los saltos. Con Merlo esperando en la puerta, también.
      if (tutorialFrozen(state) || state.short) return state;
      let next = tick(state, action.to);
      if (next === state) return state;
      // La noche: el suceso que toque (una vez por noche) y el forastero que se va a mediodía.
      const nightNews: DawnEvent[] = [];
      const leaves = !!next.messenger && !next.messenger.gone && messengerGone(next);
      if (nightDue(next, state.clock ?? 0, next.clock ?? 0) || strangerGone(next) || leaves) {
        next = structuredClone(next);
        const rng = new Rng(next.rng);
        if (nightDue(next, state.clock ?? 0, next.clock ?? 0))
          nightNews.push(...rollNight(next, nightRng(next)));
        const gone = stepStranger(next);
        if (gone) nightNews.push(gone);
        stepMessenger(next);
        next.rng = rng.save();
      }
      // Quien se ha levantado de la cama en este rato (se cura hora a hora en `tick`).
      const cured = next.heroes
        .filter(
          (h) =>
            h.status === 'ok' && state.heroes.some((x) => x.id === h.id && x.status === 'herido'),
        )
        .map((h) => ({
          t: msg('partida.noche.curado', { heroe: h.name, sexo: h.sex }),
          k: 'good' as const,
        }));
      const part = Math.min(1, (next.clock ?? 0) / DAY_SECONDS);
      const crafted = [
        ...cured,
        ...(next.crafts?.length ? stepCrafts(next, part) : []),
        ...(next.paints?.length ? stepPaints(next, part) : []),
        ...(next.roble?.cola.length ? stepRoble(next, part) : []),
      ];
      // Los incidentes solo corren con el juego abierto (la simulación de fuera no pasa por aquí).
      // En el tutorial no hay sueltos: los suyos llegan preparados.
      const tut = tutorialOn(state);
      const news = tut ? [] : stepIncidents(next, state.clock ?? 0, next.clock ?? 0);
      if (!tut) stepRumors(next, state.clock ?? 0, next.clock ?? 0);
      // Los grupos que acaban lo suyo mandan su informe.
      const ms: { next: GameState; news: DawnEvent[] } = next.over
        ? { next, news: [] }
        : tickMissions(next);
      // Las expediciones, hora a hora.
      const ex = expeditionsDue(ms.next) ? stepHome(structuredClone(ms.next)) : null;
      if (ex) ms.next = ex.s;
      // Los objetivos también se cobran en cuanto se cumplen.
      const g = ms.next.over ? { next: ms.next, news: [] } : tickGoals(ms.next);
      const all = [
        ...news,
        ...[...nightNews, ...crafted, ...ms.news, ...(ex?.news ?? []), ...g.news].map((n) => ({
          t: n.t,
          k: n.k ?? ('good' as const),
          ...('glow' in n && n.glow ? { glow: n.glow as Glow } : {}),
          ...('exp' in n && n.exp ? { exp: n.exp as string } : {}),
        })),
      ];
      g.next.incidentNews = all.length ? all : undefined;
      return g.next;
    }
    case 'gesta': {
      const s = structuredClone(state);
      const h = s.heroes.find((x) => x.id === action.id);
      return h && responde(s, h, action.rasgo, action.quita) ? s : state;
    }
    case 'heroKit': {
      const h = state.heroes.find((x) => x.id === action.id);
      if (!h) return state;
      const kit = action.kit ? limpiaKit(h, action.kit, state.arbol) : undefined;
      return {
        ...state,
        heroes: state.heroes.map((x) => {
          if (x.id !== action.id) return x;
          const y = { ...x, kit };
          if (!kit) delete y.kit;
          return y;
        }),
      };
    }
    case 'renameHero': {
      const name = action.name.trim().slice(0, 24);
      if (!name || !state.heroes.some((h) => h.id === action.id)) return state;
      // En el tutorial, dejar el nombre como estaba también vale.
      if (tutorialOn(state) && state.heroes.some((h) => h.id === action.id && h.name === name))
        return { ...state, tutorial: { ...state.tutorial!, named: true } };
      return {
        ...state,
        heroes: state.heroes.map((h) => (h.id === action.id ? { ...h, name } : h)),
      };
    }
    case 'tutorial': {
      if (!tutorialOn(state)) return state;
      const s = structuredClone(state);
      if (action.op === 'saltar') {
        finishTutorial(s);
        return s;
      }
      if (action.op === 'carta') {
        s.tutorial!.letter = true;
        return s;
      }
      if (action.op === 'ok') {
        // Solo se pasa con el botón en las notas que no piden hacer nada.
        if (tutorialStep(state)?.button !== 'seguir') return state;
        const msgs = advanceTutorial(s, true);
        if (msgs.length) s.incidentNews = msgs.map((m) => ({ t: m, k: 'good' as const }));
        return s;
      }
      if (action.op === 'listo') {
        // Acaba el respiro de antes del paso: empieza (llegan las ratas, el rumor…).
        if (!s.tutorial!.wait) return state;
        const msgs = startStep(s);
        if (msgs.length) s.incidentNews = msgs.map((m) => ({ t: m, k: 'good' as const }));
        return s;
      }
      // Saltar el tiempo: hasta que vuelva el grupo, una noche o hasta el pago.
      const t = skipTime(s, action.op, (x) => endDay(x));
      return t === s ? state : t;
    }
    case 'raidFought': {
      // Se juega la noche de antes de `raid.day` (el `endDay` de esa noche lo resuelve).
      if (!state.raid || state.raid.day > state.day + 1) return state;
      return { ...state, raidLive: { day: state.day, result: action.result } };
    }
    case 'boss': {
      // Ante el jefe: el jugador dice (verla o que se las apañen); se resuelve ya.
      const m0 = state.missions.find((m) => m.id === action.id);
      if (!m0?.waiting) return state;
      const s = structuredClone(state);
      const rng = new Rng(s.rng);
      const news: DawnEvent[] = [];
      const m1 = s.missions.find((m) => m.id === action.id)!;
      settleMission(s, m1, rng, news, action.orders);
      s.rng = rng.save();
      s.bossWait = null;
      s.incidentNews = news.map((n) => ({ t: n.t, k: n.k ?? 'good' }));
      return s;
    }
    case 'tutorialWorks': {
      if (state.tutorial?.track !== 'obras' || !tutorialOn(state)) return state;
      const d = action.steps ? tryWorks(state, action.steps) : null;
      const plan = d && !('error' in d) ? d.building : action.steps ? state.building : null;
      return { ...state, tutorial: { ...state.tutorial, plan } };
    }
    case 'craft': {
      if (canCraft(state, action.room, action.recipe)) return state;
      const s = structuredClone(state);
      startCraft(s, action.room, action.recipe);
      return s;
    }
    case 'potion': {
      if (canPotion(state, action.room)) return state;
      const s = structuredClone(state);
      startPotion(s, action.room);
      return s;
    }
    case 'temper': {
      if (canTemper(state, action.room, action.itemId, action.heroId)) return state;
      const s = structuredClone(state);
      startTemper(s, action.room, action.itemId, action.heroId);
      return s;
    }
    case 'subir': {
      if (canSubir(state, action.room, action.itemId, action.con, action.heroId)) return state;
      const s = structuredClone(state);
      startSubir(s, action.room, action.itemId, action.con, action.heroId);
      return s;
    }
    case 'undoItem': {
      if (canUndo(state, action.room, action.itemId)) return state;
      const s = structuredClone(state);
      startUndo(s, action.room, action.itemId);
      return s;
    }
    case 'dressAt': {
      if (canDress(state, action.room, action.heroId, action.dress)) return state;
      const s = structuredClone(state);
      startDress(s, action.room, action.heroId, action.dress);
      return s;
    }
    case 'thiefIn': {
      const s = { ...state };
      return thiefIn(s, action.id, state.clock ?? 0) ? s : state;
    }
    case 'arrived': {
      const s = { ...state };
      // Quien llega a su sala: se viste, empieza a contar su tarea o arregla el incidente.
      const dressed = arrive(s, action.heroId, action.room);
      const shift = arrivedAt(s, action.heroId, action.room);
      // El pintor que llega a la sala que va a pintar (también se avisa con su id).
      const painter = arrivePaint(s, action.heroId, action.room);
      const n = arriveIncident(s, action.heroId, action.room);
      if (n) s.incidentNews = [n];
      // Con el ladrón no se arregla aún: empieza la pelea (cambia la lista).
      return dressed || shift || painter || n || s.incidents !== state.incidents ? s : state;
    }
    case 'paint': {
      const s = structuredClone(state);
      return startPaint(s, action.room, action.tint) ? s : state;
    }
    case 'ponRoble': {
      if (!isBeta()) return state;
      const building = ponRoble(state.building);
      return building === state.building ? state : { ...state, building };
    }
    case 'robleInvestiga': {
      if (porQueNo(state, action.id)) return state;
      const s = structuredClone(state);
      encola(s, action.id);
      return s;
    }
    case 'robleQuita': {
      const s = structuredClone(state);
      return quita(s, action.i) ? s : state;
    }
    case 'robleAdelanta': {
      const s = structuredClone(state);
      return adelanta(s, action.i) ? s : state;
    }
    case 'robleAyuda': {
      if (!nivelRoble(state)) return state;
      const h = action.heroId ? state.heroes.find((x) => x.id === action.heroId) : null;
      if (action.heroId && h?.status !== 'ok') return state;
      return { ...state, roble: { ...robleDe(state), ayuda: action.heroId ?? undefined } };
    }
    case 'palomarMejora': {
      if (palomarVeto(state)) return state;
      const p = palomarDe(state);
      // Al repararla se queda donde está, aunque luego haya una escalera más alta.
      const at = escaleraPalomar(state.building, p.at) ?? undefined;
      return {
        ...state,
        gold: state.gold - costePalomar(state)!,
        palomar: { ...p, at, abierto: true, nivel: p.nivel + 1 },
      };
    }
    case 'palomarMueve': {
      const s = tryWork(state, action);
      return 'error' in s ? state : s;
    }
    case 'palomarPinta':
      return nivelPalomar(state) >= PINTA_DESDE && esPaloma(action.paloma)
        ? { ...state, palomar: { ...palomarDe(state), paloma: action.paloma } }
        : state;
    case 'visitaVuelve':
      return vuelveDeVisita(state, action.hero);
    case 'amistad': {
      const { llegan = 0, van = 0 } = action;
      const s = llegan > 0 || van > 0 ? { ...state } : state;
      if (llegan > 0) bump(s, 'recibidas', llegan);
      if (van > 0) bump(s, 'visitas', van);
      const stats = consta(s, action.consta ?? {});
      return stats ? { ...s, stats } : s;
    }
    case 'visitaDeja':
      return dejaPropina(state, action.n);
    case 'visitaRecoge':
      return recogePropina(state, action.n);
    case 'visitaInvita':
      return state.beer < 1 ? state : { ...state, beer: state.beer - 1 };
    case 'regaloManda':
      return suma(mandaRegalo(state, action.r, action.item), 'regalos');
    case 'regaloAbre':
      return abreRegalo(state, action.r);
    case 'compartidaSale': {
      const s = structuredClone(state);
      parten(s, action.c);
      return s;
    }
    case 'compartidaVa':
      return {
        ...state,
        compartidas: state.compartidas?.map((c) =>
          c.id === action.id ? { ...c, va: true, con: action.con } : c,
        ),
      };
    case 'compartidaSuelta':
    case 'compartidaRecoge': {
      if (!state.compartidas?.some((c) => c.id === action.id)) return state;
      const s = structuredClone(state);
      const news: DawnEvent[] = [];
      const home =
        action.type === 'compartidaSuelta'
          ? sueltan(s, action.id)
          : recogen(s, action.id, action.viaje, action.puesto, action.de, news, action.van);
      if (action.type === 'compartidaRecoge') bump(s, 'juntos');
      alTajo(s, home, news);
      if (news.length) s.incidentNews = news.map((n) => ({ ...n, k: n.k ?? 'good' }));
      return s;
    }
    case 'palomarPostigos': {
      const { cerrado, ...p } = palomarDe(state);
      if (!p.nivel || !!cerrado === action.cerrados) return state;
      return { ...state, palomar: action.cerrados ? { ...p, cerrado: true } : p };
    }
    case 'cancelPaint': {
      if (!state.paints?.some((p) => p.id === action.id)) return state;
      const s = structuredClone(state);
      cancelPaint(s, action.id);
      return s;
    }
    case 'cancelCraft': {
      if (!state.crafts?.some((c) => c.id === action.id)) return state;
      const s = structuredClone(state);
      cancelCraft(s, action.id);
      return s;
    }
    case 'worksDraft': {
      if (!action.steps?.length) {
        if (!state.worksDraft) return state;
        const s = { ...state };
        delete s.worksDraft;
        return s;
      }
      return { ...state, worksDraft: structuredClone(action.steps) };
    }
    case 'rumor': {
      if (!state.rumor) return state;
      const s = structuredClone(state);
      const n = takeRumor(s);
      s.incidentNews = n ? [n] : undefined;
      return s;
    }
    case 'incident': {
      if (incidentIssue(state, action.id, action.act)) return state;
      const s = structuredClone(state);
      const n = actOnIncident(s, action.id, action.act);
      s.incidentNews = n ? [n] : undefined;
      return s;
    }
    case 'stranger': {
      if (!state.stranger) return state;
      if (action.heroId && reviveIssue(state, action.heroId)) return state;
      const s = structuredClone(state);
      const said = action.heroId ? revive(s, action.heroId) : dismiss(s);
      s.incidentNews = [{ t: said.t, k: said.k ?? 'info' }];
      return s;
    }
    case 'messenger': {
      if (!state.messenger || state.messenger.gone) return state;
      const s = structuredClone(state);
      if (!action.accept) {
        dismissMessenger(s);
        return s;
      }
      const n = acceptMessenger(s);
      s.incidentNews = n ? [n] : undefined;
      return s;
    }
    case 'nightmare': {
      if (easeIssue(state)) return state;
      const s = structuredClone(state);
      const said = easeNightmare(s);
      s.incidentNews = [{ t: said.t, k: said.k ?? 'info' }];
      return s;
    }
    case 'dusk':
      return tick(state, DUSK * DAY_SECONDS);
    case 'endDay':
      return endDay(state);
    default:
      return state;
  }
}

// ---------- Avance de día ----------

/**
 * Vuelve a lo que hacía antes de salir o de caer herido (la guardia o su sala), si sigue
 * habiendo sitio; si no, descansa, y se cuenta en el amanecer para que se le pueda recolocar.
 */
function backToJob(s: GameState, h: Hero, events: DawnEvent[]): void {
  if (h.guardBefore) {
    delete h.guardBefore;
    const post = postOf(h);
    if (!postIssue(s, post)) {
      h.guard = true;
      delete h.jobBefore;
      return;
    }
    delete h.post;
    events.push({
      t: msg('partida.aviso.sin_guardia', { heroe: h.name, puesto: post }),
    });
  }
  if (!h.jobBefore) return;
  const why = canAssign(s, h.id, h.jobBefore);
  const room = s.building.rooms.find((r) => r.id === h.jobBefore);
  if (!why) {
    assign(s, h.id, h.jobBefore);
    // Hoy no estaba (fuera o en cama): no cuenta; mañana, el día entero.
    h.walk = 1;
  } else if (room)
    events.push({
      t: msg('partida.aviso.sin_sala', {
        heroe: h.name,
        sala: msg(`salas.salas.${room.type}.nombre`),
        motivo: why,
      }),
    });
  delete h.jobBefore;
}

/** Si alguna expedición tiene horas por contar. */
const expeditionsDue = (s: GameState) =>
  !!s.expeditions?.some((e) => Math.floor((gameTime(s) - e.from) / HOUR) > e.hours);

/**
 * Pone al día las expediciones (hasta ahora o hasta el final del día, `at`) y devuelve a su puesto
 * a los que vuelven sanos. Muta `s`.
 */
/**
 * Se abren las expediciones (bloque 5; EX24): con el primer veterano, la carta al amanecer (si no
 * hay otro tutorial en marcha; si lo hay, espera). La firma el veterano de más nivel.
 */
function openExpeditions(s: GameState, events: DawnEvent[]): void {
  if (s.expOpened || !expeditionsOpen(s) || tutorialOn(s)) return;
  const vet = s.heroes
    .filter((h) => h.status !== 'muerto' && h.status !== 'desaparecido')
    .sort((a, b) => b.lvl - a.lvl)[0];
  if (!vet) return;
  s.expOpened = s.day;
  s.reports.unshift({
    id: `r${s.uid++}`,
    day: s.day,
    title: msg('expediciones.veterano.titulo'),
    heroIds: [vet.id],
    who: vet.name,
    outcome: 'Éxito',
    heading: msg('expediciones.veterano.cabecera'),
    body: [
      msg('expediciones.veterano.carta', { heroe: vet.name, sexo: vet.sex }),
      msg('expediciones.veterano.carta2'),
    ],
    chips: [{ t: msg('expediciones.veterano.chip'), k: 'good' }],
    read: false,
    vet: true,
  });
  events.push({ t: msg('expediciones.veterano.aviso', { heroe: vet.name }), k: 'good', big: true });
}

function stepHome(s: GameState, at?: number): { s: GameState; news: DawnEvent[] } {
  const { news, home } = stepExpeditions(s, at ?? gameTime(s));
  alTajo(s, home, news);
  return { s, news };
}

/** Los que acaban de volver, a lo que hacían antes de salir. */
function alTajo(s: GameState, home: readonly string[], news: DawnEvent[]): void {
  for (const id of home) {
    const h = s.heroes.find((x) => x.id === id);
    if (h && h.status === 'ok' && (h.jobBefore || h.guardBefore)) backToJob(s, h, news);
  }
}

/**
 * Si un grupo ya ha acabado lo suyo: con `part` la parte del día de ahora (0 al amanecer, ya
 * descontado el día que pasa). Ver `resolveAt` en `journey.ts`.
 */
function settleDue(m: Mission, part: number): boolean {
  const days = Math.max(1, m.quest.days);
  const at = resolveAt(m);
  return (days - m.daysLeft + part) / days >= at - 1e-9;
}

/** Apunta el encargo resuelto en el historial (el más nuevo primero, con tope). */
function logQuest(s: GameState, m: Mission, r: Report): void {
  const entry: QuestLogEntry = {
    id: m.id,
    title: m.quest.title,
    place: m.quest.place,
    sent: Math.max(1, r.day - (Math.max(1, m.quest.days) - m.daysLeft)),
    day: r.day,
    who: r.who,
    outcome: r.outcome,
    report: r.id,
  };
  s.questLog = [entry, ...(s.questLog ?? []).filter((e) => e.id !== m.id)].slice(0, QUEST_LOG_KEEP);
}

/**
 * Resuelve un encargo al acabar lo suyo: llega el informe (el oro, la fama y el botín, con él)
 * y el grupo emprende la vuelta con cómo ha quedado cada uno. Los muertos y perdidos, ya no
 * vuelven. Muta `s`.
 */
function settleMission(
  s: GameState,
  m: Mission,
  rng: Rng,
  events: DawnEvent[],
  orders?: Order[],
): Report {
  const boss = bossOf(m.quest);
  const roster = boss ? fightRoster(s.heroes.filter((h) => m.heroIds.includes(h.id))) : null;
  // Contra un jefe, decide la pelea: la del jugador (con sus órdenes) o la que se apañan solos.
  const setup = boss ? missionCombat(s, m, boss) : null;
  // (Con el motor de su versión: el mismo con que se jugó en directo.)
  const fought = setup ? replayCombat(setup, orders) : null;
  // Sin jefe, la tirada va con su propio dado: así da lo mismo que cuando se jugó su pelea al
  // empezar (`core/questFight.ts`). Con Beta (T4.2), la pelea del motor, si la hay (jugada al
  // empezar o, con el juego cerrado, ahora).
  const plan = boss ? undefined : questPlan(m);
  if (plan && planFights(m.quest, plan) && !m.fight) m.fight = questFight(s, m);
  const own = plan && m.fight ? replayCombat(m.fight.setup) : null;
  const r = resolveMission(s, m, boss ? rng : resolverRng(m), fought ?? own ?? undefined);
  s.reports.unshift(r);
  if (boss && roster) {
    // La pelea contra el jefe queda en el informe para verla ahora o más tarde.
    for (const x of roster) x.fate = s.heroes.find((h) => h.id === x.id)?.status ?? 'muerto';
    r.fight = {
      boss,
      place: m.quest.place,
      won: r.outcome !== 'Fracaso' && r.outcome !== 'Desastre',
      heroes: roster,
      sim: setup ? { setup, orders: orders ?? [] } : undefined,
      ...escenaGuardian(m.quest, s.clock),
    };
    if (setup && !orders) r.fight.sim!.auto = true;
    // Vista en directo con el motor nuevo (Beta): a qué hora (el visor la repite a esa hora, J5).
    if (setup && orders && (setup.engine ?? 1) >= 2) r.fight.clock = s.clock ?? 0;
    if (r.fight.won) {
      bump(s, 'bosses');
      defeated(s, rivalKey(m.quest, boss));
      descansa(s, m.quest);
      if (m.quest.guarida) {
        botinGuarida(s, rng, m.quest, r);
        premioRevancha(s, m.quest, r);
      }
    } else beatenBy(s, rivalKey(m.quest, boss));
  }
  // La pelea de un encargo sin jefe (jugada al empezar): también se puede ver desde el informe.
  if (!boss && m.fight)
    r.fight = questFightRecord(
      m,
      fightRoster(s.heroes.filter((h) => m.heroIds.includes(h.id))).map((x) => ({
        ...x,
        fate: s.heroes.find((h) => h.id === x.id)?.status ?? 'muerto',
      })),
    );
  if (esDelCronista(m.quest)) advanceCronista(s, rng, m.quest, r, events);
  else if (m.quest.chain) advanceChain(s, rng, m.quest, r, events);
  if (m.quest.chain) descubreGuarida(s, m.quest, r);
  // Un éxito brillante a veces trae los planos de algo que no se sabía hacer.
  if (
    r.outcome === 'Éxito brillante' &&
    knownRecipes(s).length < recipeIds().length &&
    rng.chance(RECIPE_FIND)
  ) {
    const id = learnRecipe(s, rng)!;
    r.body.push(msg('partida.aviso.planos', { receta: msg(`recetas.recetas.${id}.many`) }));
    r.chips.push({
      t: msg('partida.aviso.chip_receta', { receta: msg(`recetas.recetas.${id}.nombre`) }),
      k: 'good',
    });
  }
  const fates: NonNullable<Mission['done']>['fates'] = {};
  for (const id of m.heroIds) {
    const h = s.heroes.find((x) => x.id === id);
    if (!h || (h.status !== 'ok' && h.status !== 'herido')) continue;
    fates[id] = { status: h.status, days: h.days };
    h.status = 'mision';
    h.days = m.daysLeft;
  }
  m.waiting = undefined;
  m.done = { report: r.id, outcome: r.outcome, fates };
  logQuest(s, m, r);
  const bad = r.outcome === 'Fracaso' || r.outcome === 'Desastre';
  events.push({
    t: msg('partida.aviso.llega', {
      grupo: r.who,
      lugar: placeMsg(m.quest.place),
      resultado: outcomeMsg(r.outcome),
    }),
    k: bad ? 'bad' : 'good',
  });
  return r;
}

/**
 * Con el juego abierto: resuelve los grupos que acaban de terminar lo suyo; los que llegan ante
 * su jefe se paran a esperar al jugador (si no dice nada, se resuelve en la noche). Copia si
 * hace falta.
 */
export function tickMissions(s: GameState): { next: GameState; news: DawnEvent[] } {
  const part = Math.min(1, (s.clock ?? 0) / DAY_SECONDS);
  if (!s.missions.some((m) => (!m.done && !m.waiting && settleDue(m, part)) || fightDue(m, part)))
    return { next: s, news: [] };
  const next = structuredClone(s);
  const rng = new Rng(next.rng);
  const news: DawnEvent[] = [];
  // Las peleas que empiezan: se juegan ya, para que la tira las enseñe tal cual.
  for (const m of next.missions) if (fightDue(m, part)) m.fight = questFight(next, m);
  for (const m of next.missions) {
    if (m.done || m.waiting || !settleDue(m, part)) continue;
    const boss = bossOf(m.quest);
    if (boss) {
      m.waiting = true;
      next.bossWait = m.id;
      news.push({
        t: msg('partida.aviso.jefe', {
          titulo: m.quest.title,
          jefe: rivalMsg(m.quest, boss),
        }),
        k: 'warn',
      });
    } else settleMission(next, m, rng, news);
  }
  next.rng = rng.save();
  return { next, news };
}

/** Vuelve un grupo de rescate: si ha ido bien, traen a quien estaba perdido. */
function rescue(s: GameState, id: string, r: Report, events: DawnEvent[]): void {
  const h = s.heroes.find((x) => x.id === id);
  if (!h || h.status !== 'desaparecido') return;
  if (r.outcome === 'Fracaso' || r.outcome === 'Desastre') {
    r.body.push(msg('partida.rescate.nada', { heroe: h.name }));
    return;
  }
  h.status = 'herido';
  h.days = 0;
  h.hp = hpFromBedDays(2);
  h.morale = Math.min(100, h.morale + 10);
  h.history.push(msg('partida.rescate.historial', { dia: s.day, grupo: r.who }));
  r.heading = msg('partida.rescate.titulo');
  r.body.push(msg('partida.rescate.cueva', { heroe: h.name }));
  r.chips.push({ t: msg('partida.rescate.chip', { heroe: h.name }), k: 'good' });
  events.push({ t: msg('partida.rescate.aviso', { grupo: r.who, heroe: h.name }), k: 'good' });
}

/** Lo que deja la taberna el día `day`: los visitantes atendidos, la decoración y la fiesta. */
export function dayIncome(s: GameState, day: number): number {
  const c = customOf(s);
  const decor = c.decor ?? [];
  const bard = s.fac.tab > 0 && bardPlaying(s);
  // La fiesta montada ese día dobla la caja.
  const feast = c.feast === day;
  return (
    (visitorsOf(s, day).coins +
      (bard && decor.includes('tarima') ? 8 : 0) +
      (decor.includes('naipes') ? 6 : 0) +
      (decor.includes('barril') ? 2 : 0)) *
    (feast ? 2 : 1)
  );
}

/** Parte del día que ha pasado (0 por la mañana, 1 de noche). */
export const dayPart = (s: GameState) => Math.min(1, (s.clock ?? 0) / DAY_SECONDS);

/** La taberna solo se cierra al anochecer. */
export const canClose = (s: GameState) => dayPart(s) >= DUSK;

/** Avanza el reloj y entrega la caja que toque a esa hora (en entregas iguales). */
/** Segundos de reloj que quedan de noche (0 si aún es de día o ya ha acabado el día). */
export function nightLeft(s: GameState): number {
  const clock = s.clock ?? 0;
  return clock >= WORK_END * DAY_SECONDS ? Math.max(0, DAY_SECONDS - clock) : 0;
}

export function tick(state: GameState, to: number): GameState {
  const clock = Math.min(DAY_SECONDS, Math.max(state.clock ?? 0, to));
  if (clock === (state.clock ?? 0)) return state;
  // Los heridos se curan hora a hora (la parte del día que pasa), cada uno a su ritmo.
  const s = healFor({ ...state, clock }, (clock - (state.clock ?? 0)) / DAY_SECONDS).s;
  const n = Math.min(DELIVERIES, Math.floor((clock / (DUSK * DAY_SECONDS)) * DELIVERIES));
  const due = Math.floor((dayIncome(s, s.day) * n) / DELIVERIES);
  // Lo que entregan los visitantes se junta en la bolsa de la barra (se recoge tocándola).
  if (due > (s.till ?? 0)) s.till = due;
  // La cocina y la bodega llenan su cola (llena, paran).
  stepQueues(s, clock / DAY_SECONDS);
  // Al anochecer, la caja se recoge sola (la cocina y la bodega, al cerrar el día).
  if (pastDusk(s)) takeTill(s);
  return s;
}

/**
 * Cura la parte del día `part` (0–1) a quien está en casa sin la vida entera: cada uno recupera
 * `HP_DAY` por día a su ritmo (×1 en su cama; en un catre de la enfermería, el suyo: `healOf`).
 * El grave que pasa del 20 % se levanta y vuelve a su puesto; el que pasa del 50 % vuelve a la
 * guardia si la hacía. Si nadie cambia de estado, solo copia a los heridos; si no, el estado.
 */
export function healFor(
  state: GameState,
  part: number,
): { s: GameState; cured: Hero[]; news: DawnEvent[] } {
  if (part <= 0 || !state.heroes.some(needsCare)) return { s: state, cured: [], news: [] };
  // Primero, los catres en orden: se acuesta a los heridos que quepan.
  const news0: DawnEvent[] = [];
  // Se mira antes con una copia ligera: casi nunca cambia nada, y copiar la partida entera en cada
  // paso del reloj, en una larga, se notaba.
  const probe = { ...state, heroes: state.heroes.map((h) => ({ ...h })) };
  if (admit(probe, () => {})) {
    const sorted = structuredClone(state);
    admit(sorted, (h) => backToJob(sorted, h, news0));
    state = sorted;
  }
  const plan = infirmaryPlan(state);
  const next = new Map(
    state.heroes
      .filter(needsCare)
      .map(
        (h) => [h.id, Math.min(1, hpOf(h) + regenPerDay(healOf(state, h, plan)) * part)] as const,
      ),
  );
  // Se levanta (del catre, con la vida entera; de su cama, al 20 %) o vuelve a estar sano con la
  // guardia pendiente.
  const turns = (h: Hero, hp: number) =>
    (h.status === 'herido' && hp >= (plan.has(h.id) ? 1 : HP_GRAVE)) ||
    (h.status === 'ok' && !!h.guardBefore && hpOf(h) < HP_LIGHT && hp >= HP_LIGHT);
  if (!state.heroes.some((h) => next.has(h.id) && turns(h, next.get(h.id)!)))
    return {
      s: {
        ...state,
        heroes: state.heroes.map((h) => (next.has(h.id) ? { ...h, hp: next.get(h.id)! } : h)),
      },
      cured: [],
      news: news0,
    };
  const s = structuredClone(state);
  const cured: Hero[] = [];
  const news: DawnEvent[] = [...news0];
  for (const h of s.heroes) {
    const hp = next.get(h.id);
    if (hp === undefined) continue;
    const turn = turns(h, hp);
    h.hp = hp;
    if (!turn) continue;
    if (h.status === 'herido') {
      h.status = 'ok';
      h.days = 0;
      if (h.cot) bump(s, 'healed');
      delete h.cot;
      cured.push(h);
    }
    // La guardia, solo con el 50 %: hasta entonces se queda pendiente.
    if (hp < HP_LIGHT && h.guardBefore) {
      const keep = h.guardBefore;
      delete h.guardBefore;
      if (h.jobBefore) backToJob(s, h, news);
      h.guardBefore = keep;
    } else if (h.jobBefore || h.guardBefore) backToJob(s, h, news);
  }
  return { s, cured, news };
}

/** Pasa la noche y amanece. `away`: con el juego cerrado (menos asaltos; ver `away.ts`). */
/** «Juana lleva muchas noches de guardia y se duerme: relévala» (o varios). */
export function tiredLine(hs: readonly Pick<Hero, 'name' | 'sex'>[]): string {
  return t('partida.aviso.cansados', {
    quien: hs.map((h) => h.name),
    n: hs.length,
    sexo: hs.every((h) => h.sex === 'f') ? 'f' : 'm',
  });
}

/** La deuda saldada: el gremio es tuyo y empieza el modo libre (al último pago o por adelantado). */
function freeGuild(s: GameState, rng: Rng, events: DawnEvent[], alive: number): void {
  s.mode = 'libre';
  s.opening = { ...arrival(s, alive), seen: false };
  // Tras la carta de la apertura, el cuaderno enseña a hacer obra (`core/tutorialObras.ts`).
  startObras(s);
  // Con las obras llega también gente a pedir trabajo (y el dormitorio del servicio).
  for (let i = 0; i < 2; i++) addSeeker(s, rng, events);
  events.push({
    t: msg('partida.pago.libre', {
      taberna: customOf(s).name,
      rango: gradoMsg(gradoDe(s.rep)),
      n: alive,
      oro: s.gold,
    }),
    k: 'good',
    big: true,
  });
}

/** Lo que falta para el pago que espera Merlo (0 si ya llega o no espera). */
export const shortBy = (s: GameState) =>
  s.short ? Math.max(0, s.short.debt + s.short.wages - s.gold) : 0;

/** La derrota por no pagar a Merlo. */
function payDefeat(s: GameState, dia: number, cuota: number, salarios: number): GameOver {
  return {
    kind: 'derrota',
    text: msg('partida.pago.derrota', {
      dia,
      total: cuota + salarios,
      cuota,
      salarios,
      oro: s.gold,
    }),
    score: 0,
  };
}

/** Se paga lo que esperaba Merlo (ya hay oro): como un día de pago, con la deuda saldada si toca. */
function settleShort(s: GameState): void {
  const due = s.short!;
  s.short = undefined;
  s.gold -= due.debt + due.wages;
  s.paid += due.debt;
  s.payday = { ...due };
  const news: DawnEvent[] = [];
  if (s.mode !== 'libre' && s.paid >= DEBT) {
    const rng = new Rng(s.rng);
    freeGuild(s, rng, news, roster(s).length);
    s.rng = rng.save();
  }
  // Lo vendido de más por encima del tope de la cámara se pierde, como siempre.
  const kept = spill(s);
  s.gold = kept.gold;
  s.spilt = kept.spilt;
  if (news.length) s.incidentNews = news.map((n) => ({ t: n.t, k: n.k ?? 'good' }));
}

/**
 * Para las simulaciones (`tools/`): con Merlo esperando, vende del arcón lo que más vale hasta
 * llegar y paga; si no llega, el anuncio (con `ad`) y si no, se rinde.
 */
export function settleAuto(state: GameState, ad: boolean): GameState {
  if (!state.short) return state;
  let s = state;
  for (const it of [...s.inventory].sort((a, b) => priceOf(b) - priceOf(a))) {
    if (!shortBy(s)) break;
    s = reduce(s, { type: 'sell', itemId: it.id });
  }
  if (!shortBy(s)) return reduce(s, { type: 'payShort' });
  if (ad) return reduce(s, { type: 'adPay' });
  return reduce(s, { type: 'giveUp' });
}

/** Lo que queda de la deuda con Merlo (0 en el modo libre). */
export const debtLeft = (s: GameState) => (s.mode === 'libre' ? 0 : Math.max(0, DEBT - s.paid));

/**
 * Pagar a Merlo todo lo que queda de una vez (usuario, 28 de noviembre): si se tiene el oro, el
 * gremio es tuyo ya, sin esperar al día 28. Null si se puede; si no, el porqué.
 */
export function canPayDebt(s: GameState): string | null {
  const left = debtLeft(s);
  if (!left || s.over) return t('paneles.gremio.adelanto.no_hay');
  if (tutorialOn(s)) return t('paneles.gremio.adelanto.tutorial');
  if (s.gold < left) return t('paneles.gremio.adelanto.falta', { n: left - s.gold });
  return null;
}

export function endDay(state: GameState, away = false): GameState {
  if (state.over || state.short) return state;
  const s = structuredClone(state);
  // Al caer la noche, el incidente que quede sin resolver sale mal (va a la carta).
  const pending: DawnEvent[] = [];
  failIncidents(s, pending);
  const rng = new Rng(s.rng);
  const events: DawnEvent[] = [...pending];
  s.incidentNews = undefined;
  // Los talleres cuentan lo que quedaba del día (con la gente de hoy, antes de que cambie).
  events.push(...nightCrafts(s, rng, away));
  events.push(...nightPaints(s, away));
  events.push(...nightRoble(s));
  // El rumor que no se ha tocado se pierde con la noche.
  s.rumor = undefined;
  // El forastero de una noche anterior ya se fue a mediodía; el suceso de esta noche, si no se
  // ha tirado con el reloj (juego cerrado), se tira ahora y se cuenta al amanecer.
  if (s.stranger && s.stranger.day < s.day) s.stranger = null;
  // Lo que ya pasó esta noche con el juego abierto (`tellDawn`), lo que pasa ahora si no se ha
  // tirado y cómo acaba lo que quede (el ladrón y el mensajero sin tocar, según quién esté de
  // guardia y despierto; la pesadilla; el gato), todo a la carta del amanecer.
  events.push(...(s.nightLines ?? []));
  delete s.nightLines;
  events.push(...rollNight(s, nightRng(s)));
  failIncidents(s, events);
  events.push(...dawnNight(s));
  // Las expediciones, hasta el final del día (con el juego cerrado, todo de una vez).
  events.push(...stepHome(s, s.day * DAY_SECONDS).news);
  s.day++;
  openExpeditions(s, events);
  stepWorks(s, events);
  tidyJobs(s);

  // La amenaza regional puede llevarse los ingresos del día (caravana asaltada).
  const c0 = customOf(s);
  const decor = c0.decor ?? [];
  const feast = c0.feast === s.day - 1;
  const income = dayIncome(s, s.day - 1);
  const visits = visitorsOf(s, s.day - 1);
  // Noches sin nadie fuera (con el juego cerrado o en el tutorial no cuentan).
  if (s.missions.length) s.quiet = 0;
  else if (!away && !tutorialOn(s)) s.quiet = (s.quiet ?? 0) + 1;
  stepThreat(s, rng, events, (s.quiet ?? 0) > QUIET_AFTER);
  // Lo que la caja ya entregó y se recogió durante el día no se cobra otra vez.
  s.gold += income - (s.tillTaken ?? 0);
  s.clock = 0;
  s.till = 0;
  delete s.tillTaken;
  if (income > 0) {
    events.push({
      t: msg('partida.noche.caja', {
        vinieron: visits.total
          ? msg('partida.noche.vinieron', {
              quien: visitorList(visits),
              faltan: visits.served < visits.total,
              atendidos: visits.served,
            })
          : '',
        sin_comer: visits.fed < visits.served ? visits.served - visits.fed : 0,
        n: income,
        propinas: visits.tips,
        miedo: visits.fear,
        fiesta: feast,
      }),
      k: 'good',
    });
  }
  if (feast)
    for (const h of s.heroes)
      if (h.status === 'ok') h.morale = Math.min(100, h.morale + FEAST_MORALE);
  // Tapices y cuervo: la fama del gremio se extiende.
  if (decor.includes('tapices') && s.day % TAPESTRY_EVERY === 0) s.rep += 1;
  if (c0.raven && s.day % RAVEN_EVERY === 0) {
    s.rep += 1;
    events.push({ t: msg('partida.noche.cuervo') });
  }
  // Lo que traen los visitantes: algo de fama de los nobles (de higos a brevas: la fama sale de
  // los encargos), ojos de los espías y alguna pelea.
  if (visits.kinds.noble && s.day % NOBLE_REP_EVERY === 0) {
    s.rep += 1;
    events.push({
      t: msg('partida.noche.nobles', { n: visits.kinds.noble }),
      k: 'good',
    });
  }
  if (visits.kinds.espia) {
    const guard = s.heroes.find((h) => h.status === 'ok' && h.guard);
    if (guard) {
      s.rep += 1;
      events.push({
        t: msg('partida.noche.espia', { heroe: guard.name }),
        k: 'good',
      });
    } else s.scout = s.day - 1;
  }
  if (rng.chance(brawlChance(s, visits))) {
    const home = s.heroes.filter((h) => h.status === 'ok');
    const guard = guardsAt(s, 'puerta')[0];
    if (guard)
      events.push({
        t: msg('partida.noche.pelea_guardia', {
          naipes: decor.includes('naipes'),
          heroe: guard.name,
        }),
      });
    else if (home.length) {
      const h = rng.pick(home);
      h.morale = Math.max(0, h.morale - 6);
      events.push({
        t: msg('partida.noche.pelea_heroe', { naipes: decor.includes('naipes'), heroe: h.name }),
        k: 'warn',
      });
    } else {
      const broken = Math.min(s.gold, rng.int(6, 16));
      s.gold -= broken;
      events.push({
        t: msg('partida.noche.pelea_sola', { n: broken }),
        k: 'bad',
      });
    }
  }
  if (isFeastDay(s.day)) events.push({ t: msg('partida.noche.fiesta') });

  // Regresos.
  for (const m of s.missions) {
    m.daysLeft--;
    for (const id of m.heroIds) {
      const h = s.heroes.find((x) => x.id === id);
      if (h) h.days = m.daysLeft;
    }
  }
  s.lastFight = null;
  s.bossWait = null;
  // Lo que acabó lo suyo hoy (con el juego cerrado no pasa por el reloj) se resuelve ahora.
  for (const m of s.missions)
    if (!m.done && settleDue(m, 0)) {
      const r = settleMission(s, m, rng, events);
      // Solo los jefes llaman a verla al amanecer.
      if (r.fight && !r.fight.quest) s.lastFight = r.id;
    }
  for (const m of s.missions.filter((x) => x.daysLeft <= 0)) {
    const d = m.done!;
    const home: string[] = [];
    for (const [id, f] of Object.entries(d.fates)) {
      const h = s.heroes.find((x) => x.id === id);
      if (!h || h.status !== 'mision') continue;
      h.status = f.status;
      h.days = f.days;
      home.push(h.name);
      // Vuelve a lo que hacía antes de salir, si sigue habiendo sitio (si no, descansa).
      // (Los heridos, al curarse.)
      if ((h.jobBefore || h.guardBefore) && h.status === 'ok') backToJob(s, h, events);
    }
    if (m.quest.rescue) {
      const r = s.reports.find((x) => x.id === d.report);
      if (r) rescue(s, m.quest.rescue, r, events);
    }
    const bad = d.outcome === 'Fracaso' || d.outcome === 'Desastre';
    // Con brillo: un éxito brillante, un jefe vencido o un botín raro que vuelve a casa.
    const fight = s.reports.find((x) => x.id === d.report)?.fight;
    const big =
      !bad &&
      home.length > 0 &&
      (d.outcome === 'Éxito brillante' ||
        (!!fight?.won && !fight.quest) ||
        (m.quest.item?.rarity ?? 0) >= 2);
    events.push({
      t: home.length
        ? msg('partida.noche.vuelven', { n: home.length, quien: home, titulo: m.quest.title })
        : msg('partida.noche.no_vuelve', { titulo: m.quest.title }),
      k: bad ? 'bad' : 'good',
      ...(big ? { big } : {}),
    });
  }
  s.missions = s.missions.filter((x) => x.daysLeft > 0);

  // Curación (lo que quede del día si se acuesta antes: el resto ya se curó hora a hora) y
  // desaparecidos.
  const rest = healFor(s, Math.max(0, 1 - (state.clock ?? 0) / DAY_SECONDS));
  if (rest.s !== s) Object.assign(s, rest.s);
  for (const h of rest.cured)
    events.push({ t: msg('partida.noche.curado', { heroe: h.name, sexo: h.sex }) });
  events.push(...rest.news);
  for (const h of s.heroes) {
    if (h.status === 'desaparecido') {
      // Mientras haya un grupo buscándole, no se le da por perdido.
      if (s.missions.some((m) => m.quest.rescue === h.id)) continue;
      h.days--;
      if (h.days > 0) continue;
      if (rng.chance(returnChance(s.fac.cap))) {
        h.status = 'herido';
        h.days = 0;
        h.hp = hpFromBedDays(2);
        h.morale = Math.max(0, h.morale - 10);
        h.history.push(msg('partida.historial.volvio', { dia: s.day }));
        const toughened = !h.traits.some((t) => t.id === 'curtido');
        if (toughened && engineNuevo() >= 2) secuela(s, h, 'curtido');
        else if (toughened) h.traits.push({ id: 'curtido' });
        events.push({
          t: msg('partida.noche.vuelve_perdido', {
            heroe: h.name,
            curtido: toughened,
            sexo: h.sex,
          }),
          k: 'good',
          big: true,
        });
      } else {
        h.status = 'muerto';
        s.fallen.unshift({
          id: h.id,
          name: h.nick ? msg('general.apodado', { nombre: h.name, apodo: h.nick }) : h.name,
          epitaph: msg('partida.noche.capa_epitafio', { sexo: h.sex, dia: s.day }),
        });
        events.push({ t: msg('partida.noche.capa', { heroe: h.name }), k: 'bad' });
        if (s.stats) s.stats.lastDeath = s.day;
        delete h.worn;
      }
    }
  }

  // Los hermanos de armas de quien ha muerto o se ha ido (Beta).
  if (engineNuevo() >= 2) for (const c of chapas(s, hermanos(s))) events.push({ t: c.t, k: 'bad' });

  // Patio de entrenamiento: quien descansa en casa aprende un poco, pero de nivel se sube
  // peleando (encargos y asaltos): se queda a un punto.
  if (s.fac.patio > 0)
    for (const h of s.heroes) {
      if (h.status !== 'ok' || h.xp >= XP_PER_LEVEL - 1) continue;
      h.xp = Math.min(XP_PER_LEVEL - 1, h.xp + (TRAINING_XP[s.fac.patio] ?? 0));
    }

  // Salas de entrenamiento: quien entrena suma el día y quizá sube un punto.
  stepTraining(s, events);

  // Comida y cerveza: lo que tomaron los visitantes, lo que han hecho las salas y la cena.
  stepLarder(s, visits, events);
  // El arcón: lo que no cabe (equipo o tesoros) se vende, lo que menos vale primero.
  stepArcon(s, events);
  const decorMorale =
    (decor.includes('tarima') ? 2 : 0) +
    (decor.includes('barril') ? 1 : 0) +
    (decor.includes('chimenea') ? 1 : 0) -
    (noisyBeds(s.building) ? 1 : 0);

  // Moral: se descansa en la taberna; quien está harto se va, quien está desanimado pide más.
  const deserters: Hero[] = [];
  // Los veteranos quieren dormir en su ala: con cama allí, más moral; sin ella, se quejan.
  const plan = sleepPlan(s);
  const wing = (h: Hero) =>
    s.building.rooms.find((r) => r.id === plan.get(h.id))?.type === 'veteranos';
  // Con el juego cerrado (o en el tutorial) no se aburre nadie ni se agota de guardia.
  const strain = !away && !tutorialOn(s);
  const bored: string[] = [];
  for (const h of s.heroes) {
    if (h.status === 'mision') h.idle = 0;
    if (h.status !== 'ok') continue;
    if (strain && !h.guard) h.idle = (h.idle ?? 0) + 1;
    // Los de guardia no se acuestan: cuentan como si tuvieran su cama en el ala.
    const housedVet = isVet(h) && (h.guard || wing(h));
    const snub = isVet(h) && !housedVet;
    const vet = housedVet ? s.fac.vet : 0;
    if (!snub) delete h.vetSnub;
    else if (!h.vetSnub) {
      h.vetSnub = true;
      events.push({
        t: msg(
          s.building.rooms.some((r) => r.type === 'veteranos' && roomBeds(r) > 0)
            ? 'partida.noche.veterano_sin_cama'
            : 'partida.noche.veterano_sin_ala',
          { heroe: h.name, sexo: h.sex },
        ),
        k: 'warn',
      });
    }
    if (h.grudge && h.grudge.until <= s.day) delete h.grudge;
    if (h.veil && h.veil <= s.day) delete h.veil;
    const cap =
      restCap(s.fac.tab) +
      (has(h, 'bebedor') && s.fac.tab >= 2 ? 10 : 0) +
      VET_CAP[vet]! -
      (snub ? VET_SNUB_CAP : 0) -
      (h.grudge?.cap ?? 0) -
      (h.owed ? CACHE_OWED_MORALE : 0) -
      (h.veil ? VEIL_CAP : 0);
    const gain =
      restMorale(s.fac.tab) +
      chapelRest(s.fac.cap) +
      decorMorale +
      VET_REST[vet]! +
      (DORM_REST[s.fac.dorm] ?? 0) -
      (snub ? VET_SNUB_REST : 0);
    if (strain && h.guard) {
      // De guardia no se duerme: no descansa y va perdiendo moral (hay que ir rotando).
      const was = h.morale;
      h.morale = Math.max(Math.min(was, GUARD_FLOOR), was - GUARD_DROP);
    } else if (h.guard) {
      // Con el juego cerrado (o en el tutorial), de guardia ni se agota ni descansa: se queda
      // como estaba (antes descansaba como los demás y volvía arriba del todo).
    } else if (strain && (h.idle ?? 0) > BORED_AFTER) {
      // Muchos días sin salir de aventura: se aburre.
      if (h.idle === BORED_AFTER + 1) bored.push(h.name);
      h.morale = Math.max(Math.min(h.morale, BORED_FLOOR), h.morale - BORED_DROP);
    } else if (h.morale < cap) h.morale = Math.min(cap, h.morale + gain);
    // Sin su cuarto, con rencor o con el caché sin pagar, aunque ya estuviera animado, se le va bajando hasta el tope.
    else if (snub || h.grudge || h.owed || h.veil)
      h.morale = Math.max(cap, h.morale - OVER_CAP_DROP);
    if (h.morale < MORALE_QUIT && !has(h, 'leal') && vet < 2 && rng.chance(DESERT_CHANCE)) {
      deserters.push(h);
      continue;
    }
    if (h.morale < MORALE_LOW && !h.request && rng.chance(RAISE_CHANCE)) {
      h.request = 'raise';
      events.push({
        t: msg('partida.noche.aumento', { heroe: h.name, n: RAISE_AMOUNT }),
        k: 'warn',
      });
    }
  }
  // Agotado de guardia (la moral, por debajo de `MORALE_LOW`): de noche se duerme mucho más
  // (`napShare`). No va en la carta del amanecer: queda en la campanita y se le ve en la escena.
  if (bored.length)
    events.push({
      t: msg('partida.noche.aburridos', { quien: bored, n: bored.length }),
      k: 'warn',
    });
  if (deserters.length) {
    s.heroes = s.heroes.filter((h) => !deserters.includes(h));
    for (const h of deserters)
      events.push({
        t: msg('partida.noche.deserta', {
          heroe: h.name,
          sexo: h.sex,
          objetos: gearList(h).map((i) => msg('general.minus', { x: i.name })),
          lleva: gearList(h).length > 0,
        }),
        k: 'bad',
      });
  }

  // Asaltos: chivatazos y, si toca esta noche, la pelea en el patio.
  s.lastRaid = null;
  const raidReport = stepRaids(s, rng, events, away ? AWAY_RAID : 1);
  if (raidReport) s.reports.unshift(raidReport);

  // Rescates que ya no hacen falta (volvió o cayó).
  s.quests = s.quests.filter(
    (q) => !q.rescue || s.heroes.some((h) => h.id === q.rescue && h.status === 'desaparecido'),
  );

  // Tablón: caducan los viejos y llegan nuevos.
  for (const q of s.quests) {
    q.expires--;
    q.fresh = false;
  }
  const gone = s.quests.filter((q) => q.expires <= 0 && !q.guarida);
  if (gone.length)
    events.push({ t: msg('partida.noche.caduca', { titulos: gone.map((q) => q.title) }) });
  s.quests = s.quests.filter((q) => q.expires > 0);
  let fresh = 0;
  while (
    s.quests.filter(cuentaEnTablon).length <
    BOARD_SIZE(s.fac.tab, s.fac.mapas) + (s.fac.torre >= 2 ? 1 : 0) - scaredClients(s)
  ) {
    s.quests.push(nuevoEncargo(s, rng));
    fresh++;
  }
  if (ponHumilde(s, rng)) fresh++;
  if (fresh) events.push({ t: msg('partida.noche.nuevos', { n: fresh }) });

  // Candidatos: entre los visitantes viene algún aventurero (más cuanta más gente).
  if (rng.chance(Math.min(0.9, (0.5 + visits.total / 10) / CANDIDATE_EVERY))) {
    const c = hero(s, rng);
    if (s.candidates.length >= MAX_CANDIDATES) {
      const left = s.candidates.shift()!;
      events.push({ t: msg('partida.noche.se_cansa', { heroe: left.name }) });
    }
    s.candidates.push(c);
    events.push({ t: msg('partida.noche.candidato', { heroe: c.name }) });
  }

  // Trabajadores: cogen maña y, desde que se paga la deuda, viene gente a pedir trabajo.
  stepWorkers(s, rng, events, visits.total);

  // Cadenas de misiones: carta del siguiente cliente cuando toca.
  offerChain(s, rng, events);
  // Con Beta y El Roble arreglado, la historia del cronista.
  offerCronista(s, rng, events);
  recuerdaHistorias(s, events);
  vuelvenJefes(s, events);
  avisaRevancha(s, events);

  // Día de pago (si la deuda se pagó antes, ya no hay cuotas).
  const pay = s.mode !== 'libre' ? SCHEDULE.find((p) => p.day === s.day) : undefined;
  if (pay) {
    const wages = salaries(s);
    const total = wages + pay.amount;
    if (s.gold >= total) {
      s.gold -= total;
      s.paid += pay.amount;
      s.payday = { day: s.day, debt: pay.amount, wages };
      events.push({
        t: msg('partida.pago.deuda', { salarios: wages, cuota: pay.amount }),
        k: 'warn',
      });
    } else {
      // No llega: Merlo espera (vender del arcón o el anuncio, que siempre está; o rendirse).
      s.short = { day: s.day, debt: pay.amount, wages };
      events.push({ t: msg('partida.pago.espera', { total, falta: total - s.gold }), k: 'bad' });
    }
  }

  // Modo libre: cada semana, salarios. Dos impagos seguidos y el gremio quiebra.
  if (s.mode === 'libre' && s.day % SALARY_EVERY === 0) {
    const wages = salaries(s);
    if (s.gold >= wages) {
      s.gold -= wages;
      s.unpaid = 0;
      if (wages) s.payday = { day: s.day, debt: 0, wages };
      if (wages) events.push({ t: msg('partida.pago.salarios', { n: wages }), k: 'warn' });
    } else {
      s.unpaid = (s.unpaid ?? 0) + 1;
      for (const h of roster(s)) h.morale = Math.max(0, h.morale + UNPAID_MORALE);
      if (s.unpaid >= UNPAID_LIMIT)
        s.over = {
          kind: 'derrota',
          text: msg('partida.pago.quiebra', { dia: s.day, taberna: customOf(s).name }),
          score: arrival(s, roster(s).length).score,
        };
      else
        events.push({
          t: msg('partida.pago.impago', { n: wages }),
          k: 'bad',
        });
    }
  }

  // Fin de «La deuda»: en cuanto está pagada (con el último pago, el día 28), el gremio es tuyo
  // y empieza la aventura; si se acaba el plazo sin pagarla, se pierde.
  if (!s.over && s.mode !== 'libre' && (s.paid >= DEBT || s.day > DAYS)) {
    const alive = roster(s).length;
    if (s.paid >= DEBT) freeGuild(s, rng, events, alive);
    else s.over = { kind: 'derrota', text: msg('partida.pago.plazo'), score: 0 };
  }

  if (!s.over) {
    checkFeats(s, rng, events);
    checkGoals(s, rng, events);
    guardaGanadas(s, events);
    // Los sucesos al azar esperan a que acabe el tutorial.
    if (!tutorialOn(s)) maybeEvent(s, rng);
  }

  // Lo que no cabe en la cámara del tesoro se pierde.
  const kept = spill(s);
  s.gold = kept.gold;
  s.spilt = kept.spilt;
  vaultNews(s, events);
  // Sin encargos, la fama se olvida (solo jugando); si ha subido el rango, se cuenta.
  if (!away) fadeFame(s, events);
  checkRank(s, events, rng);

  // Mañana cada uno cuenta en su sala desde que llega (con el juego cerrado no hay escena que lo
  // diga: se le da por llegado al empezar la jornada).
  newShift(s);
  if (away) settleWalks(s);
  // El correo guarda los últimos informes (si no, la partida crece sin fin).
  if (s.reports.length > REPORTS_KEEP) s.reports = s.reports.slice(0, REPORTS_KEEP);
  s.flavor = msg(`relatos.ambiente.${rng.int(0, FLAVOR.length - 1)}`);
  s.dawn = events;
  s.rng = rng.save();
  return s;
}
