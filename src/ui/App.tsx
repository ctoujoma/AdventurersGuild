import { createPortal } from 'preact/compat';
import { goldCap } from '../core/vault';
import { setBeta } from '../core/motor/beta';
import { malArmados, sueltaEscudo } from '../core/equipar';
import { armasViejas } from '../core/hilos';
import { pendingFight, setAvisarPeleas } from '../core/expedition';
import { FIGHT_EVENTS } from '../data/expEvents';
import { easeIssue, nightmareNow } from '../core/nightmare';
import { CraftMark } from './CraftMark';
import { CollectMark, collectFx } from './CollectMark';
import { BestiaryPanel } from './panels/BestiaryPanel';
import { BufferImage } from './BufferImage';
import { queuesShowing, tillReady, tillShows } from '../core/collect';
import { itemIcon, potionIcon } from '../art/items';
import { flyCoins } from './coinFlight';
import { SHEETS, coverOf } from './cover';
import { hideLoader } from './loader';
import { useMapAhead } from './mapAhead';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useBackButton } from '../platform/back';
import { sinAbrir, visitas } from '../platform/visitas';
import { AvisoVisita, conVisitas, esVisita, idVisita, nombreDe } from './Envios';
import { nombreRegalo } from './Regalo';
import { haloDe } from './halo';
import {
  BarraVisita,
  BotonesVisita,
  Etiqueta,
  FichaVisita,
  HojaDeVisita,
  VeloVisita,
  textoVuelta,
  useCasaAbierta,
  useVisita,
  type HojaVisita,
} from './Visita';
import { useGrupoFuera } from './Practicar';
import { VISITANTE } from './retrato';
import { Vigia } from '../platform/vigia';
import { Held } from './held';
import { HoldHelp } from './HoldHelp';
import { setFpsCap } from '../platform/frames';
import { haptic, setHaptics } from '../platform/haptics';
import { loadHushed, saveHushed } from '../platform/hushed';
import { tardes } from '../platform/tardes';
import { useAvisosPalomar } from './avisosPalomar';
import { audio, type Mood, type Sting } from '../audio/audio';
import { catchUp, waitText } from '../core/away';
import { dawnIn } from './when';
import { IncidentHelpers, IncidentMark } from './IncidentMark';
import { RumorMark } from './RumorMark';
import { rumorRoom } from '../core/rumors';
import { messengerRoom } from '../core/messenger';
import { MessengerCard, MessengerMark } from './MessengerCard';
import {
  canClose,
  canHire,
  customOf,
  descartable,
  newGame,
  reduce,
  tryWorks,
  type Action,
} from '../core/game';
import { hasUnlock } from '../core/goals';
import type { UnlockId } from '../data/unlocks';
import { bandaDe } from '../core/bandas';
import { assaultSetup, newAssault, raidRoute, raidSeed } from '../core/assault';
import { peleaMontada, type Montaje } from '../core/campo';
import { fuerzaPosible, nuevaBanda } from '../core/raids';
import { Rng } from '../core/rng';
import { canHireWorker } from '../core/workers';
import { DAY_SECONDS, DELIVERIES, DUSK, NIGHT_RUSH, RONDA_MORAL, WORK_END } from '../core/balance';
import { comoPartida } from '../core/compartida';
import { brindan } from '../core/regalo';
import { DECOR, FACADE, isDefaultName, PET_LINES } from '../data/custom';
import { RUMORS, VISITORS, type VisitorKind } from '../data/visitors';
import type {
  BossFight as BossFightRecord,
  Facilities,
  GameState,
  Heading,
  Quest,
} from '../core/model';
import { FACILITY_INFO } from '../data/labels';
import { loadRecords, mergeRecords, saveRecords } from '../platform/records';
import { loadGame, saveGame, webStorage } from '../platform/storage';
import { addMinute, sendReport } from '../platform/telemetry';
import type { Point } from '../world/scene';
import { cheat, testFight } from '../core/cheats';
import { BossCall, BossFight, BossWait } from './BossFight';
import { bossOf, fightRoster } from '../core/chains';
import { visitable, visitaDe } from '../core/guaridas';
import { escenaGuardian } from '../core/grandes';
import { missionCombat } from '../core/combat';
import { Dawn } from './Dawn';
import { DayBar } from './DayBar';
import { GameOver } from './GameOver';
import { HeroCard } from './HeroCard';
import { Hud } from './Hud';
import { PayDay } from './PayDay';
import {
  finishedWorks,
  gatherAlerts,
  pruneHushed,
  shownAlerts,
  type Go,
  type Hushed,
  type Notice,
} from './alerts';
import { Icon } from './icons';
import { Letter } from './Letter';
import { EventCard } from './EventCard';
import { PremioRango } from './PremioRango';
import { StrangerCard } from './StrangerCard';
import { MESSENGER_ID, STRANGER_ID } from '../world/scene';
import { Opening } from './Opening';
import { NameTavern } from './NameTavern';
import { NewsSlides } from './NewsSlides';
import { Entreno } from './Entreno';
import { GuideCards } from './GuideCards';
import { leccionesVistas, verLeccion } from './leyenda';
import { LECCION_ENTRENO, peleaEntreno, tocaEntreno } from '../core/entreno';
import { GuiaGremio } from './GuiaGremio';
import { GuiaLink, guiaPunto } from './GuiaLink';
import { cartaPorAbrir, encargoDeCarta, esRecordatorio, historiaDe } from '../core/cartas';
import { faltaCronista, esDelCronista } from '../core/cronista';
import { AVISO_ENTRENO, pendingNews, seenWith } from '../core/novedades';
import { loadNewsSeenHere, saveNewsSeenHere } from '../platform/news';
import { ENLACES, enlaceDeSala, type Enlace, type GuideId } from '../data/guides';
import { Panel } from './Panel';
import { HistoryButton, LibroPanel } from './panels/LibroPanel';
import { MapPanel } from './panels/MapPanel';
import { SaveMenu } from './SaveMenu';
import { UpdateBar } from './UpdateBar';
import { SettingsMenu } from './SettingsMenu';
import { CampoPruebas } from './CampoPruebas';
import { DueloApp, type Pide } from '../duelo/DueloApp';
import { RetoLlega } from '../duelo/Amigos';
import { amigos, type Reto } from '../platform/amigos';
import { entregaGaceta, pideGaceta, porLeer } from '../platform/gaceta';
import { mandaTablon, miraGaceta, miraPremio } from '../platform/tablon';
import { vuelveA } from '../core/crafting';
import { apuntaOro } from '../core/cuenta';
import { apuntaHechos } from '../core/gaceta';
import { apuntaTemporada, conTrucos, mesDe } from '../core/temporada';
import { useGaceta } from '../duelo/Gaceta';
import { PerfMeter } from './PerfMeter';
import type { WeatherKind } from '../world/weather';
import {
  applyLook,
  loadSettings,
  nextPace,
  paceMax,
  type Pace,
  saveSettings,
  type Settings,
} from '../platform/settings';
import { Splash } from './Splash';
import { Title } from './Title';
import { PRIMER_RETO, nextTip } from './tips';
import { canDrag, planDrop, planTask, type Drop, type Task } from './drop';
import { UncleNote } from './UncleNote';
import { TripSheet } from './TripSheet';
import { ExpeditionSheet } from './ExpeditionSheet';
import { ExpeditionView } from './ExpeditionView';
import {
  HojaInvita,
  HojaMesa,
  HojaTarde,
  VisorJuntos,
  esperaTuya,
  useJuntos,
  type Abre,
} from './Juntos';
import { compartidas } from '../platform/compartidas';
import { NextStep } from './NextStep';
import { RoomCard } from './RoomCard';
import { miraEncargos, nextSteps } from './nextStep';
import { outlookSabido, useOutlooks } from './outlooks';
import { ExpIntro } from './ExpIntro';
import { expOf } from './expedition';
import { GLOW_SFX, type GlowLevel } from './glow';
import { TutorialNote } from './TutorialNote';
import { TutorialFocus } from './TutorialFocus';
import { tutorialFocus } from './tutorialFocus';
import { IntroLetter } from './IntroLetter';
import { PayShort } from './PayShort';
import { FakeAd } from './FakeAd';
import { realAd } from '../platform/ads';
import {
  letterDue,
  obrasOn,
  tutorialFrozen,
  tutorialOn,
  tutorialStep,
  tutorialWait,
  type TutorialSkip,
} from '../core/tutorial';
import { GremioPanel } from './panels/GremioPanel';
import { HeroesPanel, type HeroFilter } from './panels/HeroesPanel';
import { HistoryPanel } from './panels/HistoryPanel';
import { TablonPanel } from './panels/TablonPanel';
import { priceOf } from '../core/gear';
import { TabernaPanel } from './panels/TabernaPanel';
import type { PiezasProps } from './panels/PiezasArcon';
import { ArconPanel, type ArconTab } from './panels/ArconPanel';
import { QuestSheet } from './QuestSheet';
import { SceneView, type GameScene } from './SceneView';
import { RaidHud, RaidTira } from './RaidCrew';
import { RaidCrewViejo } from './RaidCrewViejo';
import { BossFightViejo } from './BossFightViejo';
import { ExpFightReplayViejo } from './ExpFightReplayViejo';
import { RoomPanel, type RoomLink } from './panels/RoomPanel';
import { ObrasPanel } from './panels/ObrasPanel';
import { WorksBar, WorksDrawer } from './WorksBar';
import { MINI } from './miniaturas';
import { RoomMenu } from './RoomMenu';
import { ANADE, PalomarPanel, type Pestana } from './PalomarPanel';
import { AvisoAmistad, invitacion } from './AmistadPalomar';
import { conAmigos, useNidos } from './nidos';
import { RobleVentana } from './RobleVentana';
import { CRONISTA_ID } from './crew';
import { entradaDeSala, type RobleEntrada } from './robleVista';
import type { Ranura } from './HeroHabilidades';
import { flyToStash } from './flyCard';
import { roomRect } from '../world/rooms/layout';
import { useWorks } from './works';
import { nivelPalomar, palomarDe, palomarOnline } from '../core/palomar';
import { nivelRoble, robleDe, salaRoble } from '../core/roble';
import type { Estancia } from '../world/rooms/palomar/estancias';
import { TORRE_ENTERA } from '../world/rooms/RoomScene';
import { LOCKED, hasRoble, worksOpen } from '../core/rooms';
import { ROOMS } from '../data/rooms';
import { AwayList } from './AwayList';
import { ExpAskMark } from './ExpAskMark';
import { useWide } from './useWide';
import { TabBar, type TabId } from './TabBar';
import type { BellView } from './AlertBell';
import { listNames } from './text';
import { sceneModel } from './view';
import { placeMsg } from '../data/places';
import { list, t, tx } from '../textos';
import { itemName } from '../data/items';
import { applyUiStyle } from './pixelui';

/** El mapa es la pestaña «Mapa»; el arcón, Héroes › Equipo; el correo, la campana. */
type PanelId =
  | 'tablon'
  | 'heroes'
  | 'gremio'
  | 'fuera'
  | 'libro'
  | 'bestiario'
  | 'casa'
  | 'sala'
  | 'historial'
  | 'palomar';

interface Bubble {
  text: string;
  x: number;
  y: number;
  /** Si se sabe, el punto del mundo al que se refiere: el bocadillo lo sigue. */
  wx?: number;
  wy?: number;
  key: number;
}

/** Lo que se mira en la torre con cada pestaña de El Palomar. */
const enLaTorre = (p: Pestana) =>
  p === 'sala' ? 'palomar' : `palomar:${p === 'envios' ? 'polea' : p}`;
const freshGame = () => newGame(Date.now().toString(36), { tutorial: true });

/** Bocadillo de texto anclado a un punto de la escena: se mueve con la cámara. */
function SpeechBubble({ bubble, scene }: { bubble: Bubble; scene: { current: GameScene | null } }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (bubble.wx === undefined || bubble.wy === undefined) return;
    let raf = 0;
    const follow = () => {
      const el = ref.current;
      const s = scene.current;
      if (el && s) {
        const p = s.screenOf(bubble.wx!, bubble.wy!);
        el.style.left = `${p.x}px`;
        el.style.top = `${p.y}px`;
      }
      raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(raf);
  }, [bubble]);
  return (
    <div
      ref={ref}
      key={bubble.key}
      class="bubble"
      style={{ left: `${bubble.x}px`, top: `${bubble.y}px` }}
      role="status"
    >
      {bubble.text}
    </div>
  );
}

/** Respiro antes de que una carta se abra sola (ms): que no salte al cerrar otra cosa. */
const CARTA_MS = 900;
/** Segundos de respiro antes del tutorial de obras tras poner nombre a la taberna. */
const NAME_BREATH = 18;
/** Lo que dura la despedida de una expedición en la escena (ms). */
const BYE_MS = 4200;
/** Lo que la paloma lleva un regalo: hasta perderse de vista, saliendo de donde esté (ms). */
const CARGA_MS = 11_000;

/** Lo que suena con cada gesto de una visita. */
const SUENA = { saluda: 'select', brinda: 'glint', rie: 'cheer' } as const;

const NADIE: readonly string[] = [];
/** El «?» de cada pestaña de Héroes. */
const GUIA_HEROES: Record<HeroFilter, Enlace> = {
  todos: 'moral',
  candidatos: 'barra',
  trabajadores: 'tareas',
  equipo: 'equipo',
};

/** La partida de después, con el oro de hoy, lo de la temporada y lo sonado (la gaceta) apuntados. */
const apunta = (antes: GameState, despues: GameState): GameState =>
  apuntaHechos(
    antes,
    apuntaTemporada(antes, apuntaOro(antes, despues), mesDe(Date.now())),
    Date.now(),
  );
const NINGUNO: readonly Quest[] = [];

export function App() {
  const [saved] = useState(loadGame);
  const [game, setGame] = useState<GameState>(() => saved ?? freshGame());
  /** Lo que ve la escena: durante el amanecer sigue mostrando la noche anterior. */
  const [sceneGame, setSceneGame] = useState(game);
  const [panel, setPanel] = useState<PanelId | null>(null);
  /** La campana abierta (avisos o informes) y de dónde se llegó al historial. */
  const [bell, setBell] = useState<BellView | null>(null);
  const [histFrom, setHistFrom] = useState<'tablon' | 'libro'>('tablon');
  /** La pestaña del jardín abierta en Adornos: panel bajo y la cámara en el jardín. */
  const [gardenView, setGardenView] = useState(false);
  /** Grupo fuera cuya ficha «Encargo en curso» está abierta. */
  const [tripId, setTripId] = useState<string | null>(null);
  /** Expediciones: la hoja de preparar una (`'nueva'`) o el visor de una fuera (su id). */
  const [expId, setExpId] = useState<string | null>(null);
  /** La sala tocada en la escena: su tarjeta al lado (I6); y si la ficha abre con «Mejorar». */
  const wide = useWide();
  const [cardRoom, setCardRoom] = useState<string | null>(null);
  /** Cómo se abre la ficha de sala desde su tarjeta: con la ventana de mejorar o en el taller. */
  const [askUp, setAskUp] = useState<'mejorar' | 'crear' | null>(null);
  useEffect(() => {
    if (panel) setCardRoom(null);
    if (panel !== 'sala') setAskUp(null);
  }, [panel]);
  /** El rumbo con el que abre la hoja de una expedición nueva (desde su ficha del mapa, M5). */
  const [expStart, setExpStart] = useState<Heading | undefined>(undefined);
  /** El mapa enseña «Más allá» (los rumbos) en vez de la comarca: cambia el título del panel. */
  const [mapWorld, setMapWorld] = useState(false);
  useEffect(() => {
    if (panel !== 'fuera') setMapWorld(false);
  }, [panel]);
  // I8: todo botón vibra un poco al pulsarlo en el móvil (si la vibración está puesta).
  useEffect(() => {
    const tap = (e: PointerEvent) => {
      const b = (e.target as Element | null)?.closest?.('button, [role="button"]');
      if (b && !(b as HTMLButtonElement).disabled) haptic('select');
    };
    window.addEventListener('pointerdown', tap, { passive: true });
    return () => window.removeEventListener('pointerdown', tap);
  }, []);
  /** La despedida de una expedición en la escena (EX13), hasta que sale el último del grupo. */
  const [bye, setBye] = useState<string | null>(null);
  /** Su grupo ya ha salido: el visor se abre en cuanto no haya nada delante (ni sea de noche). */
  const [visorListo, setVisorListo] = useState<string | null>(null);
  /** El tutorial corto de las expediciones (tras la carta del veterano o al abrir el mapa). */
  const [expIntro, setExpIntro] = useState(false);
  /** Informes de expediciones que acaban de volver: su «La mochila» sale sola en cuanto se pueda. */
  const [bagQueue, setBagQueue] = useState<string[]>([]);
  /**
   * Los que vuelven de un encargo con la mañana: esperan fuera (sin verse) mientras su informe
   * sale en el centro (`open`, el que está abierto); al cerrarlo, entran por el patio.
   */
  const [homecoming, setHomecoming] = useState<{
    ids: string[];
    reports: string[];
    open: string | null;
  } | null>(null);
  const byeTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [arconTab, setArconTab] = useState<ArconTab>('equipo');
  /** Sala tocada en la vista de salas (su ficha). */
  const [roomId, setRoomId] = useState<string | null>(null);
  // Partida nueva: el día 1 se abre con la carta del tío (también si se cerró el juego sin leerla).
  const [dawnOpen, setDawnOpen] = useState(!saved || letterDue(saved));
  /** Con el juego abierto, el amanecer no tapa la pantalla: queda un botón para ver el parte. */
  const [dawnChip, setDawnChip] = useState<number | null>(null);
  /** La carta del amanecer se ha abierto desde ese botón (lo de la escena ya pasó). */
  const fromChip = useRef(false);
  /** La noche está pasando en la escena (entre «Cerrar» y el resumen del amanecer). */
  const [passing, setPassing] = useState(false);
  /** Días que pasaron con el juego cerrado (la carta del amanecer cuenta «Mientras no estabas»). */
  const [awayDays, setAwayDays] = useState(0);
  /** Hay un asalto en el patio (se puede saltar). */
  const [raiding, setRaiding] = useState(false);
  /** El asalto de esta noche se juega en directo (se puede mover a la gente). */
  const [raidLive, setRaidLive] = useState(false);
  const raidLiveRef = useRef(false);
  raidLiveRef.current = raidLive;
  /** Pelea contra un jefe de esta noche: el aviso (id del informe) y la pelea abierta. */
  const [bossCall, setBossCall] = useState<string | null>(null);
  /** Al empezar con el tutorial: unos segundos para ver la taberna (la cámara entra) antes del cuaderno. */
  const [introHold, setIntroHold] = useState(false);
  /** La guía abierta desde un aviso de novedades («Ver la guía»). */
  const [newsGuide, setNewsGuide] = useState<GuideId | null>(null);
  /** Avisos ya vistos en este dispositivo (con otra partida): tampoco salen. */
  const [newsHere, setNewsHere] = useState(loadNewsSeenHere);
  /** Grupo ante su jefe cuyo aviso está a la vista (con el juego abierto). */
  const [bossWait, setBossWait] = useState<string | null>(null);
  const [watching, setWatching] = useState<{
    fight: BossFightRecord;
    dawn: boolean;
    /** Se juega: al acabar, las órdenes van al núcleo (el grupo que espera ante el jefe). */
    play?: string;
    /** Pelea de prueba (el campo de pruebas): se juega y no da ni quita nada. */
    prueba?: boolean;
    /** Se juega la pelea que espera en una expedición («Jugar», T4.3): su id. */
    playExp?: string;
    /** Les pilla por sorpresa: sin colocarse, y si se cierra a medias se resuelve sola. */
    sorpresa?: boolean;
    /** La han buscado ellos: se colocan siempre. */
    buscada?: boolean;
    /** Es de una expedición con un amigo: quiénes peleaban (`comoPartida`). */
    casa?: GameState;
    /** El entrenamiento (`Entreno.tsx`): al acabarlo o saltarlo, sigue lo que iba a pasar. */
    entreno?: { luego?: () => void };
  } | null>(null);
  /** La expedición con un amigo que se prepara, a la que se une o que se mira. */
  const [juntos, setJuntos] = useState<Abre | null>(null);
  /** Lo que han contado las expediciones con amigos y aún no se ha dicho. */
  const [espera, setEspera] = useState<{ texto: string; go?: Go }[]>([]);
  const [card, setCard] = useState<string | null>(null);
  /** La ventana de El Roble (con Beta), con la clase y el nodo que enseña. */
  const [roble, setRoble] = useState<RobleEntrada | null>(null);
  /** Al volver de El Roble a la ficha: abre en «Habilidades», en esa ranura. */
  const [cardHabs, setCardHabs] = useState<{ heroId: string; ranura?: Ranura } | null>(null);
  /** La oferta del forastero de la tormenta, abierta (ver `strangerKey`). */
  const [strangerOpen, setStrangerOpen] = useState(false);
  /** El mensajero tardío: su tarjeta, al tocarle a él o su aviso (no para «Pasar la noche»). */
  const [messengerOpen, setMessengerOpen] = useState(false);
  const [questId, setQuestId] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; key: number; go?: Go } | null>(null);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [hover, setHover] = useState<{ label: string; at: Point } | null>(null);
  /** Llevando a alguien con el dedo: qué pasaría si se suelta ahí. */
  const [dragTip, setDragTip] = useState<{ text: string; ok: boolean; at: Point } | null>(null);
  const lastDrop = useRef<Drop | null>(null);
  // Dónde se soltó la sala que se guarda en el cajón (para que vuele desde ahí).
  const stashDrop = useRef<{ x: number; y: number } | null>(null);
  const [focusFac, setFocusFac] = useState<keyof Facilities | null>(null);
  /** U1: el gremio abierto en sus salas (la hoja de dentro, con «← El gremio»). */
  const [ficha, setFicha] = useState<string | undefined>();
  const [gremioSalas, setGremioSalas] = useState(false);
  const [heroFilter, setHeroFilter] = useState<HeroFilter>('todos');
  /** Trabajador tocado en la escena: Tareas lo abre elegido. */
  const [crewFocus, setCrewFocus] = useState<string | null>(null);
  useEffect(() => {
    if (panel !== 'heroes') setCrewFocus(null);
  }, [panel]);
  /** El cobro del día de pago a la vista, y lo que viene después (el jefe o la carta). */
  const [paying, setPaying] = useState(false);
  const payThen = useRef<(() => void) | null>(null);
  /** El anuncio simulado, a la vista (ver `platform/ads.ts`). */
  const [adOn, setAdOn] = useState(false);
  /**
   * Lo que llega solo (el cobro, el aviso de un jefe, un suceso…) no corta lo que el jugador
   * tiene abierto: si hay un panel, una ficha o una carta delante, espera a que lo cierre.
   */
  const busyRef = useRef(false);
  const [held] = useState(() => new Held());
  const whenFree = (fn: () => void) => held.when(busyRef.current, fn);
  /** Nada delante: ni paneles, ni cartas, ni notas. */
  const libreRef = useRef(false);
  /** La taberna va lenta desde hace un rato (`platform/vigia.ts`). */
  const [lento, setLento] = useState(false);
  const vigilarRef = useRef(false);
  const [vigia] = useState(() => new Vigia(() => setLento(true)));
  /** Salas cuya obra acaba de terminar: la campanita lo dice durante ese día. */
  const [worksDone, setWorksDone] = useState<string[]>([]);
  const prevGame = useRef(game);
  useEffect(() => {
    const before = prevGame.current;
    prevGame.current = game;
    const done = finishedWorks(before, game);
    if (game.day !== before.day) setWorksDone(done);
    else if (done.length) setWorksDone((d) => [...d, ...done.filter((id) => !d.includes(id))]);
  }, [game]);
  const [hint, setHint] = useState(false);
  /** Splash del desarrollador, título y juego. Con #debug se entra directo a la partida. */
  const [screen, setScreen] = useState<'splash' | 'title' | 'game'>(() =>
    location.hash.includes('debug') ? 'game' : 'splash',
  );
  const [hasGame, setHasGame] = useState(!!saved);
  const [saveMenu, setSaveMenu] = useState(false);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  // El tiempo corre solo salvo con los días a la antigua (modo prueba).
  const realTime = !settings.classicTime;
  // Acelerar el reloj: mientras dura «La deuda» y en el modo prueba (más adelante, quizá de pago).
  // El reloj se acelera siempre: hasta ×4, y ×8 con el modo prueba (`paceMax`).
  const canRush = true;
  const clockSpeed = Math.min(settings.pace, paceMax(settings.tester)) as Pace;
  // Las piezas que se ganan; en el modo prueba, todas.
  const has = (id: UnlockId) => settings.tester || hasUnlock(game, id);
  const [settingsOpen, setSettingsOpen] = useState(false);
  /** La guía del gremio (`ui/GuiaGremio.tsx`). */
  const [guiaOpen, setGuiaOpen] = useState(false);
  /** La guía, abierta en un punto desde el «?» de una pantalla: encima de todo y sin cerrar nada. */
  const [punto, setPunto] = useState<Enlace | null>(null);
  const guiaAtras = useRef<() => void>(() => {});
  const [, repinta] = useState(0);
  /** El Campo de pruebas (con Beta): su pantalla, abierta desde el menú principal o Ajustes. */
  const [campoOpen, setCampoOpen] = useState(false);
  /** Las pruebas del multijugador (con Beta): el duelo en directo, desde el menú principal. */
  const [dueloOpen, setDueloOpen] = useState(false);
  /** Lo que se le pide al duelo desde El Palomar (retar a alguien, un código, uno rápido). */
  const [pide, setPide] = useState<Pide | null>(null);
  /** El amigo que se mira en El Palomar (al tocar su nido), o que se está añadiendo a otro. */
  const [nido, setNido] = useState('');
  /** La pestaña de El Palomar: la planta que se mira. */
  const [planta, setPlanta] = useState<Pestana>('nidos');
  /** El reto de un amigo que se ha aceptado desde la taberna. */
  const [reto, setReto] = useState<Reto | null>(null);
  const conPartida = hasGame || screen === 'game';
  const deLaCasa = conPartida ? customOf(game).name : '';
  // Lo de jugar con otros empieza con El Palomar reparado (y los postigos abiertos).
  const online = settings.beta && conPartida && palomarOnline(game);
  /** Se espera a quien se ha retado, con la torre a la vista: los que no han contestado. */
  const [recado, setRecado] = useState<string[] | null>(null);
  /** El regalo que lleva su paloma, mientras se va. */
  const [carga, setCarga] = useState<{ que: 'barril' | 'paquete' } | null>(null);
  useEffect(() => {
    if (!carga) return;
    const id = setTimeout(() => setCarga(null), CARGA_MS);
    return () => clearTimeout(id);
  }, [carga]);
  const scene = useRef<GameScene | null>(null);
  const gameRef = useRef(game);
  /** De visita en la taberna de un amigo (la suya, parada). */
  const visitaA = useVisita(scene, settings.calm, (id, v) => {
    setHojaVisita(null);
    setFichaVisita('');
    scene.current?.setTime(clockRef.current / DAY_SECONDS);
    scene.current?.home();
    if (v && visitas.ida(v.amigo.id)) dispatch({ type: 'amistad', van: 1 });
    const h = gameRef.current.heroes.find((x) => x.id === id);
    if (!v || !h || !visitas.anima()) return;
    dispatch({ type: 'visitaVuelve', hero: id });
    toast(textoVuelta(h, v));
  });
  const fuera = !!visitaA.paso;
  const fueraRef = useRef(fuera);
  fueraRef.current = fuera;
  const [hojaVisita, setHojaVisita] = useState<HojaVisita>(null);
  /** Lo que se ha tocado allí (ver `FichaVisita`), y el amigo que ha venido a la suya. */
  const [fichaVisita, setFichaVisita] = useState('');
  const [miraVisita, setMiraVisita] = useState('');
  const propinaVa = useRef(0);
  useCasaAbierta(online, conPartida, gameRef);
  useGrupoFuera(online, gameRef);
  useEffect(() => {
    visitas.onDejado = (que, bien) => {
      const amigo = visitas.visita?.amigo.nombre ?? '';
      const n = propinaVa.current;
      if (bien && que === 'propina') dispatch({ type: 'visitaDeja', n });
      audio.play(!bien ? 'thud' : que === 'propina' ? 'coin' : 'select');
      setHojaVisita(null);
      toast(t(`visitas.${que}.${bien ? 'hecho' : 'no'}`, { amigo, n }));
    };
    visitas.onRegalo = ({ a, r, item }, bien, por) => {
      const amigo = amigos.lista.find((x) => x.id === a)?.nombre ?? '';
      if (bien) dispatch({ type: 'regaloManda', r, item });
      audio.play(bien ? 'coin' : 'thud');
      toast(t(`visitas.regalo.${bien ? 'hecho' : (por ?? 'fallo')}`, { amigo }));
      // Que se vea salir a la paloma con él.
      if (!bien || settings.calm || panel !== 'palomar') return;
      openPanel(null);
      scene.current?.focus('palomar:nidos');
      setCarga({ que: r.k === 'ronda' ? 'barril' : 'paquete' });
    };
    visitas.onVienen = (llegan) => dispatch({ type: 'amistad', llegan, consta: visitas.consta() });
    visitas.onLlega = (x) => {
      audio.play('open', 0.5);
      setMiraVisita(idVisita(x));
    };
    visitas.onGesto = (x, que) => {
      if (fueraRef.current) return;
      audio.play(SUENA[que], 0.4);
      // Si no se le ve hacerlo, se cuenta.
      if (scene.current?.gesto(idVisita(x), que) === false)
        toast(t(`visitas.llega.${que}`, { amigo: nombreDe(x) }));
    };
    visitas.onBrindis = (de, mio) => {
      if (mio) {
        if (!fueraRef.current) return;
        toast(t('visitas.te_invita', { amigo: visitas.visita?.amigo.nombre ?? '' }));
        scene.current?.cheer('barra', [VISITANTE]);
        return;
      }
      dispatch({ type: 'visitaInvita' });
      const x = visitas.dentro.find((d) => d.id === de);
      if (!x || fueraRef.current) return;
      setMiraVisita('');
      toast(t('visitas.llega.invitado', { heroe: x.heroe.nombre }));
      scene.current?.cheer('barra', [idVisita(x)]);
    };
  });
  // (De camino, su paloma lleva el recado; sin pintar, Migas.)
  const deCamino = visitaA.paso === 'paloma' || visitaA.paso === 'velo';
  const nidos = useNidos(
    online,
    recado ?? (deCamino || carga ? [palomarDe(game).paloma ? 'mia' : 'migas'] : NADIE),
    recado || deCamino ? undefined : carga?.que,
  );
  useJuntos({
    game,
    gameRef,
    mira: juntos && 'id' in juntos ? juntos.id : null,
    dispatch: (a) => dispatch(a),
    // De cada expedición, lo último: si está en un combate (o en la portada), se dice al salir.
    toast: (texto, go) =>
      setEspera((xs) => [
        ...xs.filter((x) => !go || JSON.stringify(x.go) !== JSON.stringify(go)),
        { texto, go },
      ]),
  });
  const conTablon = online && nivelPalomar(game) > 1;
  // Lo hecho con amigos antes de que lo contara la partida.
  useEffect(() => {
    if (conPartida) dispatch({ type: 'amistad', consta: visitas.consta() });
  }, [conPartida]);
  useGaceta();
  /** Hay gaceta sin leer (la tiene Carbón, en la posta). */
  const gaceta = conTablon && !!customOf(game).raven && porLeer();
  const cesta = conTablon && visitas.porVer > 0;
  const barrilArriba = cesta && visitas.libro.some((x) => sinAbrir(x) && x.r.k === 'ronda');
  useEffect(() => {
    if (conTablon) entregaGaceta();
  }, [game.day]);
  useEffect(
    () => (online ? amigos.enciende(deLaCasa.slice(0, 20)) : undefined),
    [online, deLaCasa],
  );
  // Cómo le ven sus amigos: su paloma y el escudo de la taberna.
  const { color, symbol } = customOf(game);
  const { paloma = '' } = palomarDe(game);
  useEffect(() => {
    if (online) amigos.ponCara(paloma, [color, symbol]);
  }, [online, paloma, color, symbol]);
  // Abierto con el enlace de alguien: su código se guarda hasta que se pueda usar.
  useEffect(() => {
    const mira = () => {
      const c = invitacion();
      if (c) amigos.ponInvita({ codigo: c });
    };
    mira();
    addEventListener('hashchange', mira);
    return () => removeEventListener('hashchange', mira);
  }, []);
  /** Modo prueba: el tiempo forzado (solo en esta sesión). */
  const [forcedWeather, setForcedWeather] = useState<WeatherKind | null>(null);
  const [records, setRecords] = useState(loadRecords);
  /** Mejor llegada antes de esta partida, para comparar en la apertura. */
  const [prevBest] = useState(() => loadRecords().bestArrival);
  // Ajustes: volúmenes, velocidad de la escena y aspecto; se guardan al cambiar.
  useEffect(() => {
    audio.setLevels(settings);
    applyLook(settings);
    applyUiStyle(settings.style);
    setHaptics(settings.vibrate);
    setFpsCap(settings.fps);
    setBeta(settings.beta);
    setAvisarPeleas(settings.avisaPeleas);
    if (scene.current) {
      scene.current.speed = settings.speed;
      scene.current.ligero = settings.ligero;
      scene.current.moodLight = settings.moodLight;
      scene.current.weatherMode = settings.weather;
      scene.current.calm = settings.calm;
    }
    saveSettings(settings);
  }, [settings]);
  gameRef.current = game;

  useEffect(() => {
    if (!dawnOpen && !paying && !passing) setSceneGame(game);
  }, [game, dawnOpen, paying, passing]);

  // Con Beta, El Roble está en su sitio (en ruinas) en toda partida: al empezar, al cargar y al
  // encender Beta (`ponRoble`). Sin Beta se queda lo que hubiera, quieto (ver `core/roble.ts`).
  useEffect(() => {
    if (settings.beta && !hasRoble(game.building)) dispatch({ type: 'ponRoble' });
  }, [settings.beta, game.building]);

  // Las armas (con Beta): las de antes pasan a su hilo, y lo que llevaban y no toca a su clase, al arcón, con un aviso.
  useEffect(() => {
    if (!settings.beta) return;
    const xs = malArmados(game);
    const viejas = armasViejas(game);
    if (!xs.length && !viejas && game.hilos) return;
    dispatch({ type: 'ordenaArmas' });
    // Un solo aviso: el segundo taparía al primero.
    const avisos = [
      viejas ? t('ficha.arma.convertidas', { n: viejas }) : '',
      xs.length
        ? t('ficha.arma.al_arcon', {
            n: xs.reduce((n, x) => n + x.items.length, 0),
            quienes: list(xs.map((x) => x.heroe.name.split(' ')[0]!)),
          })
        : '',
    ].filter(Boolean);
    if (avisos.length) toast(avisos.join(' '));
  }, [settings.beta, game.heroes]);

  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock);
    if (!saved) saveGame(game);
    return () => window.removeEventListener('pointerdown', unlock);
    // Solo al arrancar.
  }, []);

  useEffect(() => {
    if (!hint) return;
    const t = setTimeout(() => setHint(false), 8000);
    return () => clearTimeout(t);
  }, [hint]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), notice.go ? 9000 : 5000);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    if (!bubble) return;
    const t = setTimeout(() => setBubble(null), 3800);
    return () => clearTimeout(t);
  }, [bubble]);

  const commit = (next: GameState) => {
    gameRef.current = next;
    setGame(next);
    // Con la hora: al volver, el tiempo que corre solo sabe cuánto ha estado cerrado.
    saveGame({ ...next, lastSeen: Date.now() });
    setRecords((r) => {
      const m = mergeRecords(r, next);
      if (m !== r) saveRecords(m);
      return m;
    });
  };
  /** Los remates que esperan al amanecer. */
  const stingQueue = useRef<Sting[]>([]);

  const dispatch = (a: Action): GameState => {
    const before = gameRef.current;
    const next = apunta(before, reduce(before, a));
    if (next !== before) {
      commit(next);
      // Lo que pasa de noche suena al amanecer (ver `dawnAfter`); de día, al momento.
      const st = stingsOf(before, next);
      if (st.length) {
        if (a.type === 'endDay' || a.type === 'raidFought' || a.type === 'tutorial')
          stingQueue.current.push(...st);
        else audio.sting(...st);
      }
    }
    // Lo que pasa con los incidentes (empieza uno, se arregla o sale mal) se avisa al momento.
    const news = next.incidentNews;
    if (news?.length && news !== before.incidentNews) {
      const last = news.at(-1)!;
      // Si una expedición pide respuesta, el aviso lleva a su visor.
      const exp = news.find((n) => n.exp && next.expeditions?.some((e) => e.id === n.exp))?.exp;
      toast(news.map((n) => tx(n.t)).join(' '), exp ? { exp } : undefined);
      // Un hallazgo raro o legendario de una expedición suena con su brillo (EX18).
      const glow = Math.max(0, ...news.map((n) => n.glow ?? 0)) as GlowLevel;
      if (glow) audio.play(GLOW_SFX[glow]);
      else audio.play(last.k === 'good' ? 'cheer' : last.k === 'bad' ? 'thud' : 'creak', 0.6);
      haptic(last.k === 'bad' ? 'thud' : 'select');
    }
    // Vuelve una expedición con el juego abierto (EX20): la cámara les ve entrar por el patio y
    // luego, ronda en la barra (si no se está mirando otra cosa).
    const back: { id: string; heroIds: string[] }[] = [
      ...(before.expeditions ?? []).filter((e) => !next.expeditions?.some((x) => x.id === e.id)),
      ...(before.compartidas ?? []).filter(
        (c) => a.type === 'compartidaRecoge' && c.id === a.id && next !== before,
      ),
    ];
    // Su mochila sale sola, como aviso grande (espera a que no haya nada abierto). (El informe de
    // un encargo, al volver el grupo con la mañana: ver `homeFrom`.)
    if (back.length) {
      const fresh = next.reports
        .filter((r) => r.exp?.bag && !before.reports.some((x) => x.id === r.id))
        .map((r) => r.id);
      if (fresh.length) setBagQueue((q) => [...q, ...fresh]);
    }
    if (back.length && !panel && !bye && !reportId && (!expId || back.some((e) => e.id === expId)))
      welcome(
        back
          .flatMap((e) => e.heroIds)
          .filter((id) => next.heroes.some((h) => h.id === id && h.status !== 'muerto')),
      );
    // Un grupo ha llegado ante su jefe con el juego abierto: el aviso, al momento.
    if (next.bossWait && next.bossWait !== before.bossWait) setBossWait(next.bossWait);
    return next;
  };

  // Gancho para pruebas automáticas (solo con #debug en la URL).
  useEffect(() => {
    if (location.hash !== '#debug') return;
    (window as unknown as { __game: unknown }).__game = {
      get: () => gameRef.current,
      dispatch,
      set: (s: GameState) => commit(s),
      /** Ir a algo, como al tocar un aviso (`{ trip: id }` abre la ficha de un encargo en curso). */
      go: (g: Go) => goTo(g),
      /** Mandar una expedición como el botón de la hoja (con su despedida en la escena). */
      expedition: (heading: Heading, ids: string[], rations: number) =>
        sendExpedition(heading, ids, rations, false),
      /** Ver una pelea guardada (las capturas de `tools/shots/combate-cara.mjs`). */
      watch: (fight: BossFightRecord) => setWatching({ fight, dawn: false }),
    };
  });

  const toast = (text: string, go?: Go) => setNotice({ text, key: Date.now(), go });
  // El salón, donde flota la bolsa de la caja.
  const salonId = game.building.rooms.find((r) => r.type === 'salon')?.id;

  /** Los de una expedición que vuelve: la cámara les sigue al entrar y, al llegar, ronda. */
  const welcome = (ids: string[]) => {
    if (!ids.length || settings.calm) return;
    setTimeout(() => {
      scene.current?.focus('patio');
      scene.current?.follow(ids[0]!);
    }, 300);
    setTimeout(() => {
      scene.current?.follow(null);
      scene.current?.cheer('barra', ids);
    }, 300 + BYE_MS);
  };

  // Fuera de Adornos se acaba la vista previa del jardín.
  useEffect(() => {
    if (panel !== 'casa') setGardenView(false);
  }, [panel]);

  // Lo que tapan los paneles y las fichas, para que la cámara encuadre lo que enfoca en lo que
  // queda libre (por encima de la hoja en vertical; a su lado en horizontal). Se mide al abrir,
  // cerrar o cambiar de alto cualquiera de ellos.
  const stageRef = useRef<HTMLDivElement>(null);
  const measureCover = useRef<() => void>(() => {});
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const c = coverOf(stage);
        // La barra de obras: hasta dónde sube (la nota del tutorial de obras va encima).
        const bar = stage.querySelector<HTMLElement>('.worksbar')?.getBoundingClientRect();
        document.documentElement.style.setProperty(
          '--works-top',
          `${bar ? Math.round(innerHeight - bar.top) : 0}px`,
        );
        // Esa nota también tapa: lo señalado se encuadra por encima de ella. Igual la que propone un
        // reto y la espera de los recados: hablan de lo que se ve en la torre.
        const note = document.querySelector<HTMLElement>(
          '.notebook.is-docked, .notebook.is-reto, .duelo-recado',
        );
        if (note) {
          const n = note.getBoundingClientRect();
          const st = stage.getBoundingClientRect();
          // De pie, encima de la barra (tapa por abajo); tumbado, en una columna a la derecha.
          if (note.classList.contains('is-docked') && n.left > st.left + st.width * 0.3)
            c.right = Math.max(c.right, Math.round(st.right - n.left));
          else c.bottom = Math.max(c.bottom, Math.round(st.bottom - n.top));
        }
        scene.current?.setCover(c);
      });
    };
    measureCover.current = measure;
    const ro = new ResizeObserver(measure);
    const watch = () => {
      ro.disconnect();
      ro.observe(stage);
      for (const el of stage.querySelectorAll<HTMLElement>(SHEETS)) ro.observe(el);
      measure();
    };
    const mo = new MutationObserver(watch);
    mo.observe(stage, { childList: true });
    watch();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
    };
  }, [screen]);

  /** Al entrenamiento del combate; `luego`, lo que sigue al acabarlo o saltarlo. */
  const entrena = (luego?: () => void) => {
    setGuiaOpen(false);
    setSettingsOpen(false);
    audio.play('horn');
    const entreno = luego ? { luego } : {};
    setWatching({ fight: peleaEntreno().fight, dawn: false, prueba: true, entreno });
  };
  /** La primera pelea que se va a jugar: antes, el entrenamiento. False si ya está visto (o no toca). */
  const antesEntrena = (luego: () => void): boolean => {
    if (!settings.beta || !tocaEntreno(leccionesVistas())) return false;
    entrena(luego);
    return true;
  };

  /**
   * Ante el jefe: «Ver la pelea» la juega (el resultado sale de la pelea, con las órdenes del
   * jugador); «Que se las apañen» la resuelve ya, sola.
   */
  const facBoss = (id: string, watch: boolean) => {
    setBossWait(null);
    if (watch && antesEntrena(() => facBoss(id, watch))) return;
    const s = gameRef.current;
    const m = s.missions.find((x) => x.id === id);
    const boss = m && bossOf(m.quest);
    if (watch && m && boss) {
      audio.play('horn');
      const party = s.heroes.filter((h) => m.heroIds.includes(h.id));
      setWatching({
        fight: {
          boss,
          place: m.quest.place,
          won: false,
          heroes: fightRoster(party),
          sim: { setup: missionCombat(s, m, boss), orders: [] },
          ...escenaGuardian(m.quest, s.clock),
        },
        dawn: false,
        play: id,
      });
      return;
    }
    dispatch({ type: 'boss', id });
  };

  /** Reloj del día en la interfaz (el del estado se guarda cada pocos segundos). */
  const clockRef = useRef(game.clock ?? 0);
  const [clock, setClock] = useState(clockRef.current);
  /** Mueve el reloj: la escena lo sigue y la partida se entera al cruzar una entrega o cada 5 s. */
  const moveClock = (next: number, before: number) => {
    clockRef.current = next;
    setClock(next);
    scene.current?.setTime(next / DAY_SECONDS);
    audio.setHour(next / DAY_SECONDS);
    const open = DUSK * DAY_SECONDS;
    const delivery = (x: number) => Math.floor((Math.min(x, open) / open) * DELIVERIES);
    // Con un incidente a la vista, cada segundo (el de guardia reacciona y la pelea acaba a su
    // hora); si no, cada 5.
    const every = gameRef.current.incidents?.some((i) => !i.entering) ? 1 : 5;
    if (
      Math.floor(next / every) === Math.floor(before / every) &&
      delivery(next) === delivery(before) &&
      next < DAY_SECONDS
    )
      return;
    const gold = gameRef.current.gold;
    const after = dispatch({ type: 'tick', to: next });
    if (after.gold > gold) {
      scene.current?.pay();
      audio.play('coin', 0.25);
      // Las monedas vuelan de la caja al oro de arriba; cada una que llega, tintinea.
      const p = scene.current?.payPoint();
      const stage = document.querySelector('.stage');
      if (p && stage) {
        const r = stage.getBoundingClientRect();
        const n = Math.min(8, Math.max(3, Math.ceil((after.gold - gold) / 5)));
        flyCoins({ x: r.left + p.x, y: r.top + p.y }, n, () => audio.play('coin', 0.09));
      }
    }
  };
  /**
   * Tiempo que corre solo (en prueba): al volver tras `seconds` reales fuera, se simula lo que
   * ha pasado (`catchUp`) y, si han pasado días, la carta del amanecer lo cuenta.
   */
  const comeBack = (seconds: number) => {
    // Mientras dura el tutorial, el tiempo no corre ni con la taberna cerrada.
    // (Ni de visita en otra.)
    if (!realTime || passing || fueraRef.current || tutorialOn(gameRef.current)) return;
    dispatch({ type: 'tick', to: clockRef.current });
    // A medio asalto en directo no se pone al día: la pelea se queda en pausa y sigue al volver
    // (si no, la noche pasaría dos veces).
    if (raidLiveRef.current) return;
    const away = catchUp(gameRef.current, seconds);
    if (!away.seconds) return;
    commit(apunta(gameRef.current, away.state));
    clockRef.current = away.state.clock ?? 0;
    setClock(clockRef.current);
    scene.current?.setTime(clockRef.current / DAY_SECONDS);
    if (away.days.length) {
      // La carta del amanecer va encima de lo que hubiera abierto (no lo cierra).
      setAwayDays(away.days.length);
      setDawnOpen(true);
    } else
      toast(
        away.waiting
          ? tx(waitText(away.state, away.waiting))
          : t('pantallas.app.la_taberna_ha_seguido'),
      );
  };
  const comeBackRef = useRef(comeBack);
  comeBackRef.current = comeBack;
  // En la pantalla de título no se pone al día: ya lo hará «Continuar» con la hora guardada.
  const inGame = useRef(false);
  inGame.current = screen === 'game';
  // Si se entra directo a la partida (con #debug), se pone al día al arrancar.
  useEffect(() => {
    const seen = gameRef.current.lastSeen;
    if (screen === 'game' && seen) comeBackRef.current((Date.now() - seen) / 1000);
    // Solo al arrancar.
  }, []);
  // Minutos jugados (con la partida a la vista) y envío a los desarrolladores cada 2.
  const shareRef = useRef(settings.share);
  shareRef.current = settings.share;
  useEffect(() => {
    if (screen !== 'game') return;
    if (shareRef.current) sendReport(gameRef.current);
    const id = setInterval(() => {
      if (document.hidden) return;
      const m = addMinute();
      if (shareRef.current && m % 2 === 0) sendReport(gameRef.current);
    }, 60_000);
    return () => clearInterval(id);
  }, [screen]);
  // El tablón (con la posta de El Palomar): cada rato, y al dejar el juego.
  useEffect(() => {
    if (screen !== 'game' || !conTablon) return;
    // (La copa del mes pasado, con la pantalla libre: su aviso sale una vez.)
    const premio = () =>
      libreRef.current &&
      void miraPremio().then((p) => {
        if (!p) return;
        const copa = dispatch({ type: 'copa', premio: p }).trophies.at(-1);
        if (copa?.temporada === p.mes)
          toast(t('tablon.copa.aviso', { copa: tx(copa.name) }), { arcon: 'trofeos' });
      });
    // La gaceta se pide con tiempo, si toca; la deja Carbón al amanecer.
    const trae = () => {
      const s = gameRef.current;
      if (customOf(s).raven) void pideGaceta(() => miraGaceta(s));
    };
    const pronto = setTimeout(trae, 5000);
    const id = setInterval(() => {
      void mandaTablon(gameRef.current);
      trae();
    }, 60_000);
    const mira = setInterval(premio, 5000);
    const alSalir = () => document.hidden && void mandaTablon(gameRef.current, true);
    document.addEventListener('visibilitychange', alSalir);
    return () => {
      clearTimeout(pronto);
      clearInterval(id);
      clearInterval(mira);
      document.removeEventListener('visibilitychange', alSalir);
    };
  }, [screen, conTablon]);
  // Con la pestaña oculta o el juego cerrado, se guarda la hora; al volver, se pone al día.
  const hiddenAt = useRef<number | null>(null);
  useEffect(() => {
    const onHide = () => {
      if (hiddenAt.current === null) hiddenAt.current = Date.now();
      saveGame({ ...gameRef.current, lastSeen: Date.now() });
    };
    const onVisible = () => {
      if (document.hidden) return onHide();
      const t = hiddenAt.current;
      hiddenAt.current = null;
      if (t !== null && inGame.current) comeBackRef.current((Date.now() - t) / 1000);
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pagehide', onHide);
    };
  }, []);
  const say = (text: string, at: Point) =>
    setBubble({ text, x: at.x, y: at.y, wx: at.wx, wy: at.wy, key: Date.now() });

  // Obras en la vista de salas: elegir sitio en la escena y el modo plano (que se ve en la escena).
  const works = useWorks({
    game,
    dispatch,
    toast,
    // Solo si no se ve: al hacer o pagar obras la cámara no se va de lo que se está mirando.
    focus: (id) => scene.current?.focus(id, true),
    raise: (ids) => {
      const s = scene.current;
      s?.raise(ids);
    },
    price: (id, cost) => {
      const s = scene.current;
      s?.priceTag(id, cost);
    },
    fly: (rooms) => {
      const s = scene.current;
      // Soltada a mano en el cajón, sale de donde se soltó (la cámara ya se habrá movido).
      const drop = stashDrop.current;
      stashDrop.current = null;
      for (const r of rooms) {
        const at = drop ? { x: drop.x - 44, y: drop.y - 36, w: 88, h: 72 } : s?.roomOnScreen(r.id);
        if (at) flyToStash(at, ROOMS[r.type].name, MINI[r.type]);
      }
    },
    carry: (r, x, y) => {
      const s = scene.current;
      if (!s) return;
      if (!r) return s.carry(null);
      const rect = roomRect(works.view.building, r);
      s.carry(r.id, rect.w, rect.h, x, y);
    },
    targetAt: (x, y) => scene.current?.targetAtPage(x, y) ?? null,
  });
  // La pantalla de carga la quita el logo; sin él (con #debug), al empezar.
  useEffect(() => {
    if (screen !== 'splash') hideLoader();
  }, [screen]);
  // El mapa se dibuja de una vez durante la pantalla de carga (que no se para por ello); si luego cambia,
  // poco a poco mientras se juega.
  const [ready, setReady] = useState(screen !== 'splash');
  useMapAhead(game, ready ? 8 : Infinity, () => {
    if (!ready) scene.current?.calienta();
    setReady(true);
  });
  const draft = works.planning ? works.view : null;
  // Con un borrador guardado, la escena pinta su corte en un rato libre: al abrir obras ya está
  // hecho (pintarlo al tocar el martillo congelaba el móvil más de un segundo).
  useEffect(() => {
    const steps = game.worksDraft as Action[] | undefined;
    if (!steps?.length || works.planning) return;
    const run = () => {
      const d = tryWorks(gameRef.current, steps);
      if (!('error' in d)) scene.current?.prewarm(sceneModel(d));
    };
    if (typeof requestIdleCallback !== 'function') {
      const id = setTimeout(run, 1500);
      return () => clearTimeout(id);
    }
    const id = requestIdleCallback(run, { timeout: 5000 });
    return () => cancelIdleCallback(id);
  }, [game.worksDraft, works.planning]);
  // Con el menú de Héroes abierto, se resaltan todos en la taberna para verlos bien; con una sala
  // elegida (su tarjeta o su ficha), los suyos.
  const spotHeroes: boolean | string =
    panel === 'heroes' ||
    (!works.planning && ((!panel && cardRoom) || (panel === 'sala' && roomId) || false));
  // Sin amanecer ni pagos en curso, la escena va con la partida ya (no un render después, que al
  // pagar obras rehacía el edificio dos veces: primero con el de antes).
  const shownGame = !dawnOpen && !paying && !passing ? game : sceneGame;
  const model = useMemo(
    () =>
      conVisitas(
        conAmigos(sceneModel(draft ?? shownGame, spotHeroes), {
          ...nidos,
          gaceta,
          cesta,
          barril: barrilArriba,
        }),
        online ? visitas.dentro : [],
      ),
    [shownGame, draft, spotHeroes, nidos, gaceta, cesta, barrilArriba, online, visitas.dentro],
  );
  useEffect(() => {
    const s = scene.current;
    if (!s) return;
    s.working = works.planning;
    s.setTargets(
      works.active
        ? works.targets.map((t) => ({
            id: t.id,
            rect: t.rect,
            label:
              t.blocked || t.action.type === 'gardenLook'
                ? t.label
                : `${t.label} · ${Math.abs(t.cost)}`,
            blocked: !!t.blocked,
            info: !!t.info,
            remove: t.cost < 0,
          }))
        : null,
      null,
      // Los huecos de siempre del modo obras (los de ampliar y los de mudanza) no mueven la cámara.
      !works.pick || works.pick.kind === 'move',
      works.pick,
    );
    // En obras, cualquier sala que se pueda mover se coge dejando el dedo quieto encima.
    const movable =
      works.planning && !works.pick
        ? works.view.building.rooms.filter((r) => !ROOMS[r.type].fixed).map((r) => r.id)
        : [];
    s.setGrabbable(works.planning && !works.pick ? works.selected : null, movable);
  }, [works.active?.kind, works.targets, works.pick, works.selected, works.planning]);
  // Mover El Palomar: a la vista, la primera escalera que vale y, al elegirla, la torre en su sitio.
  const torreEn = works.planning ? palomarDe(works.view).at : undefined;
  useEffect(() => {
    if (works.pick?.kind !== 'palomar') return;
    const id = setTimeout(() => scene.current?.showTarget('obra:0'), 60);
    return () => clearTimeout(id);
  }, [works.pick]);
  useEffect(() => {
    if (!works.planning || !works.steps.some((x) => x.type === 'palomarMueve')) return;
    const id = setTimeout(() => scene.current?.focus('palomar'), 60);
    return () => clearTimeout(id);
  }, [torreEn]);
  // El camino de los bandidos, a la vista al mirar la cámara o la puerta (en obras, al elegirlas:
  // siempre a la vista se recalculaba con cada obra y se pintaba animado todo el rato).
  const routeId = works.planning ? works.selected : panel === 'sala' ? roomId : null;
  const routeRoom = routeId ? (draft ?? game).building.rooms.find((r) => r.id === routeId) : null;
  const showRoute = routeRoom?.type === 'tesoro' || routeRoom?.type === 'recibidor';
  const routeBuilding = (draft ?? game).building;
  useEffect(() => {
    const s = scene.current;
    s?.setRoute(showRoute ? raidRoute(routeBuilding) : null);
  }, [showRoute, routeBuilding]);
  /** Las obras se eligen en la escena (si el navegador la ha podido pintar). */
  const roomsLive = !!scene.current;

  /** El bestiario, por una ficha (la banda del chivatazo) o por el principio. */
  const abreFicha = (key?: string) => {
    setFicha(key);
    openPanel('bestiario');
  };
  const openPanel = (p: PanelId | null) => {
    if (p === panel) return;
    audio.play(p ? 'open' : 'close');
    setPanel(p);
    if (p === 'gremio') setGremioSalas(works.planning);
    // La primera vez que se abre el mapa con las expediciones abiertas, su tutorial corto.
    const g = gameRef.current;
    if (p === 'fuera' && g.expOpened && !g.tips?.includes('expediciones')) setExpIntro(true);
    setCard(null);
    setQuestId(null);
    setReportId(null);
    setBubble(null);
  };

  /** La vista a una planta de El Palomar (en PC, a la torre entera: sus ventanas van a los lados). */
  const miraTorre = (p: Pestana) => {
    const { nivel, cerrado } = palomarDe(gameRef.current);
    scene.current?.focus(wide && nivel > 0 && !cerrado ? TORRE_ENTERA : enLaTorre(p));
  };
  /** Abre el panel de El Palomar por una planta (o un amigo), con la vista en ella. */
  const openPalomar = (p: Pestana = 'nidos', hoja = '') => {
    setNido(hoja);
    setCardRoom(null);
    setPlanta(p);
    openPanel('palomar');
    miraTorre(p);
  };
  // En PC, la torre entera entre las ventanas; al cerrarlas, el zoom de antes.
  const enPalomar = panel === 'palomar';
  useEffect(() => {
    if (!enPalomar) return;
    miraTorre(planta);
    return () => scene.current?.sueltaTorre();
  }, [enPalomar, wide]);
  // Un reto en camino: se aparta el panel y se mira a los nidos; luego, a donde se estaba.
  const enEspera = !!recado;
  useEffect(() => {
    if (!enEspera) return;
    const id = setTimeout(() => scene.current?.focus(enLaTorre('nidos')), 60);
    return () => {
      clearTimeout(id);
      setTimeout(() => miraTorre(planta), 60);
    };
  }, [enEspera]);
  const actPalomar = (a: Action) => {
    const antes = nivelPalomar(gameRef.current);
    const n = nivelPalomar(dispatch(a));
    if (a.type === 'palomarPostigos') {
      audio.play(a.cerrados ? 'close' : 'open');
      setTimeout(() => miraTorre('sala'), 60);
    }
    if (n <= antes) return;
    audio.play('build');
    toast(t(`palomar.hecho.n${n as 1 | 2 | 3}`));
    const nueva = (['nidos', 'posta', 'mesa'] as const)[n - 1]!;
    setPlanta(nueva);
    // (La torre ya está más alta: con ella puesta.)
    setTimeout(() => miraTorre(nueva), 60);
  };
  const duelo = (p: Pide | null) => {
    visitaA.corta();
    // (Empezado, ya no se ofrece más.)
    if (p?.que === 'primero') dispatch({ type: 'tip', id: PRIMER_RETO });
    setPide(p);
    setDueloOpen(true);
  };

  /** Abre El Roble (tapa lo demás; la ficha de la que se viene se cierra y se vuelve a ella). */
  const openRoble = (x?: RobleEntrada) => {
    if (!settings.beta) return;
    audio.play('open');
    setCardRoom(null);
    setCard(null);
    setRoble(x ?? entradaDeSala(gameRef.current));
  };
  const closeRoble = () => {
    audio.play('close');
    setRoble(null);
  };
  /** «Atrás» en El Roble: a la ficha del héroe, a «Habilidades», en la ranura donde estaba. */
  const backFromRoble = () => {
    const v = roble?.vuelve;
    closeRoble();
    if (!v) return;
    setCardHabs({ heroId: v.heroId, ...(v.ranura ? { ranura: v.ranura as Ranura } : {}) });
    setCard(v.heroId);
  };

  /** Dónde está un héroe en la pantalla (el pecho), si se le ve en la escena. */
  const dondeSeVe = (id: string): { x: number; y: number } | undefined => {
    const s = scene.current;
    const p = s?.heroPosition(id);
    const marco = stageRef.current?.getBoundingClientRect();
    if (!s || !p || !marco) return undefined;
    const q = s.screenOf(p.x, p.y + 14);
    const dentro = q.x > 8 && q.y > 8 && q.x < marco.width - 8 && q.y < marco.height - 8;
    return dentro ? { x: marco.left + q.x, y: marco.top + q.y } : undefined;
  };
  /** Tocar la taberna con un panel abierto lo cierra (en el tutorial no: sus pasos los piden). */
  const cierraPanel = (): boolean => {
    if (!panel || works.planning || tutorialOn(gameRef.current)) return false;
    openPanel(null);
    return true;
  };
  const onHotspot = (id: string, label?: string) => {
    setHint(false);
    if (fuera) {
      // En la de otro solo se mira.
      const [que, act, sala] = id.split(':');
      const room = que === 'sala' ? act : que === 'cosa' ? sala : undefined;
      if (que !== 'palomar' && !room) return;
      audio.play('open', 0.4);
      setHojaVisita(null);
      setFichaVisita(room ? `sala:${room}` : 'palomar');
      visitas.va(room ?? 'palomar');
      return;
    }
    if (id.startsWith('bicho:')) {
      // Un animal de la casa o un bicho de una sala rota: hace lo suyo en la escena y dice algo.
      const lines = PET_LINES[id.slice(6).split(':')[0] as keyof typeof PET_LINES];
      if (lines && !works.planning) toast(lines[Math.floor(Math.random() * lines.length)]!);
      return;
    }
    if (id === 'cronista') {
      // El cronista de El Roble: como un trabajador, Tareas con él elegido (en obras, nada).
      if (!works.planning && settings.beta && robleDe(gameRef.current).cronista) {
        audio.play('open', 0.6);
        setCrewFocus(CRONISTA_ID);
        setHeroFilter('trabajadores');
        openPanel('heroes');
      }
      return;
    }
    if (id.startsWith('cosa:')) {
      // Algo de una sala: en obras elige la sala; si no, abre lo suyo.
      const [, act, room] = id.split(':');
      if (works.planning) {
        if (room) works.select(room);
        return;
      }
      // Quien está fuera (la nota del tablón o su cama hecha): se lee lo que dice.
      if (act === 'fuera') {
        if (label) toast(label.replace(/\n/g, ' · '));
        return;
      }
      if (act === 'tablon') openPanel('tablon');
      else if (act === 'mapa') openPanel('fuera');
      else if (act === 'candidatos' || act === 'equipo') roomLink(act);
      return;
    }
    if (id.startsWith('obra:')) {
      works.choose(id);
      return;
    }
    if (id.startsWith('palomar:')) {
      // En obras, a moverla; si no, su panel, por la planta que se ha tocado.
      if (works.planning) return works.startPick({ kind: 'palomar' });
      if (tutorialOn(gameRef.current)) return;
      const [, p, amigo] = id.split(':');
      if (p === 'polea') return openPalomar('envios');
      return openPalomar(p === 'tejado' || amigo ? 'nidos' : (p as Estancia), amigo);
    }
    if (id.startsWith('sala:')) {
      // En el modo obras, tocar una sala la elige (menú de obras junto a ella).
      if (works.planning) {
        works.select(id.slice(5));
        return;
      }
      // Con la ficha de una sala abierta, tocar otra pasa a la suya.
      if (panel === 'sala') {
        if (id.slice(5) === roomId) return;
        audio.play('open', 0.5);
        setAskUp(null);
        setRoomId(id.slice(5));
        scene.current?.focus(id.slice(5));
        return;
      }
      if (cierraPanel()) return;
      // Con el tutorial, la ficha entera (sus pasos la piden); si no, la tarjeta junto a la sala (I6).
      if (tutorialOn(gameRef.current)) {
        setRoomId(id.slice(5));
        openPanel('sala');
      } else if (settings.beta && id.slice(5) === salaRoble(gameRef.current)?.id) {
        // El Roble arreglado abre su ventana; en ruinas, su tarjeta (arreglarlo o mirar el árbol).
        if (nivelRoble(gameRef.current) > 0) openRoble();
        else setCardRoom(id.slice(5));
      } else setCardRoom(id.slice(5));
    }
  };

  const sellTrophy = (id: string) => {
    const trophy = game.trophies.find((x) => x.id === id);
    dispatch({ type: 'sellTrophy', id });
    audio.play('coin');
    if (trophy)
      toast(
        t('pantallas.app.vendido_por_monedas_la', { nombre: tx(trophy.name), valor: trophy.value }),
      );
  };

  const hire = (id: string) => {
    const why = canHire(game, id);
    if (why) return toast(why);
    const c = game.candidates.find((x) => x.id === id)!;
    dispatch({ type: 'hire', id });
    audio.play('coin');
    toast(t('pantallas.app.se_une_al_gremio', { nombre: c.name }));
    setTimeout(() => scene.current?.focusHero(id), 60);
  };

  const fire = (id: string) => {
    const h = game.heroes.find((x) => x.id === id)!;
    dispatch({ type: 'fire', id });
    audio.play('close');
    setCard(null);
    toast(t('pantallas.app.recoge_sus_cosas_y', { nombre: h.name }));
  };

  /** Manda un grupo: la nota sale del tablón y los héroes cruzan la puerta. */
  const send = (qid: string, ids: string[], unguard = false, stay = false) => {
    const q = game.quests.find((x) => x.id === qid);
    if (!q) return;
    const before = gameRef.current;
    const next = dispatch({ type: 'send', questId: qid, heroIds: ids, unguard });
    if (next === before) return;
    const days = next.missions.at(-1)?.daysLeft ?? q.days;
    const names = listNames(ids.map((id) => game.heroes.find((h) => h.id === id)?.name ?? ''));
    audio.play('depart');
    setQuestId(null);
    // I7: desde la bandeja del tablón, el tablón sigue abierto (para mandar a otro grupo).
    if (!stay) {
      setPanel(null);
      scene.current?.focus('puerta');
    }
    toast(
      t('pantallas.app.hacia_vuelta', {
        names,
        n: ids.length,
        lugar: placeMsg(q.place),
        dawn_in: dawnIn(days),
      }),
    );
  };

  /** Acaba la despedida (sola o con su botón de saltarla) y deja listo el visor de la expedición. */
  const endBye = (id: string) => {
    for (const x of byeTimers.current) clearTimeout(x);
    byeTimers.current = [];
    scene.current?.farewellEnd();
    setBye(null);
    setVisorListo(id);
  };

  /**
   * Sale una expedición (EX13): la cámara va a la puerta, los de casa les despiden, suena el
   * cuerno y la cámara les sigue por el patio; cuando ha salido el último (o con el botón), su visor.
   */
  const sendExpedition = (
    heading: Heading,
    ids: string[],
    rations: number,
    unguard: boolean,
    potions = 0,
  ) => {
    const before = gameRef.current;
    const next = dispatch({
      type: 'expedition',
      heading,
      heroIds: ids,
      rations,
      unguard,
      potions,
    });
    if (next === before) return;
    audio.play('depart');
    setPanel(null);
    setExpId(null);
    const id = next.expeditions?.at(-1)?.id ?? null;
    const s = scene.current;
    if (!s || !id || settings.calm) {
      setExpId(id);
      s?.focus('puerta');
      return;
    }
    // El visor se abre cuando el último del grupo ha salido de la escena (o con el botón; y, por si
    // alguno no llega a salir, pasado un rato de la escena: `BYE_MAX` en `RoomScene`).
    s.farewell(
      next.heroes.filter((h) => h.status === 'ok').map((h) => h.id),
      ids,
      () => endBye(id),
    );
    setBye(id);
    byeTimers.current = [setTimeout(() => audio.play('horn', 0.7), 700)];
  };

  const upgrade = (k: keyof Facilities) => {
    const before = gameRef.current;
    if (dispatch({ type: 'upgrade', fac: k }) === before) return;
    setPanel(null);
    scene.current?.focus(FACILITY_INFO[k].room);
  };

  const upgradeRoom = (id: string) => {
    const before = gameRef.current;
    if (dispatch({ type: 'upgradeRoom', id }) === before) return;
    setPanel(null);
    scene.current?.focus(id);
  };

  const hireWorker = (id: string) => {
    const w = game.seekers.find((x) => x.id === id);
    const why = canHireWorker(game, id);
    if (why) return toast(why);
    dispatch({ type: 'hireWorker', id });
    audio.play('coin');
    if (w) toast(t('pantallas.app.se_queda_a_trabajar', { nombre: w.name }));
  };

  /** Cambiar la tarea de alguien (trabajar, entrenar, guardia, descansar) desde una lista o ficha. */
  const setTask = (who: string, task: Task) => {
    const d = planTask(gameRef.current, who, task);
    if (!d.ok) return toast(d.text);
    for (const a of d.actions) dispatch(a);
    audio.play(task ? 'select' : 'deselect');
  };

  const roomLink = (to: RoomLink) => {
    if (to === 'candidatos' || to === 'trabajadores') setHeroFilter(to);
    const arcon = to === 'equipo' || to === 'tesoros' || to === 'trofeos';
    if (arcon) {
      setHeroFilter('equipo');
      setArconTab(to);
    }
    openPanel(to === 'candidatos' || to === 'trabajadores' || arcon ? 'heroes' : to);
  };

  // Vender pregunta antes (qué y por cuánto); al confirmar, se vende (y `hecho`, si algo espera).
  const [selling, setSelling] = useState<{ ids: string[]; hecho?: () => void } | null>(null);
  const sell = (ids: string[], hecho?: () => void) => {
    audio.play('open', 0.5);
    setSelling({ ids, ...(hecho ? { hecho } : {}) });
  };
  const sellIts = selling ? game.inventory.filter((i) => selling.ids.includes(i.id)) : [];
  const sellGold = sellIts.reduce((a, it) => a + priceOf(it), 0);
  /** Lo que no cabría en la cámara: se dice antes de vender. */
  const sellLost = Math.max(0, game.gold + sellGold - Math.max(game.gold, goldCap(game)));
  const sellAsk =
    sellIts.length === 1
      ? t('pantallas.app.vender_pregunta', { objeto: tx(sellIts[0]!.name), oro: sellGold })
      : t('pantallas.app.vender_varias', { n: sellIts.length, oro: sellGold });
  const sellNow = () => {
    dispatch({ type: 'sellMany', itemIds: sellIts.map((it) => it.id) });
    audio.play('coin');
    toast(
      sellIts.length === 1
        ? t('pantallas.app.vendido', { objeto: tx(sellIts[0]!.name), oro: sellGold })
        : t('pantallas.app.vendidas', { n: sellIts.length, oro: sellGold }),
    );
    selling?.hecho?.();
    setSelling(null);
  };
  /** Lo que se hace con las piezas del arcón: en Héroes › Equipo y en la ficha de la armería. */
  const piezas: Omit<PiezasProps, 'game'> = {
    onEquip: (heroId, itemId) => {
      const h = game.heroes.find((x) => x.id === heroId);
      const it = game.inventory.find((x) => x.id === itemId);
      const fuera = h && it && sueltaEscudo(h, it);
      dispatch({ type: 'equip', heroId, itemId });
      audio.play('select');
      if (h && it)
        toast(
          [
            t('pantallas.app.se_equipa', { nombre: h.name, nombre2: tx(it.name) }),
            ...(fuera
              ? [
                  t('ficha.arma.escudo_fuera', {
                    nombre: h.name.split(' ')[0]!,
                    escudo: itemName(fuera),
                  }),
                ]
              : []),
          ].join(' '),
        );
    },
    onUnequip: (heroId, slot) => {
      dispatch({ type: 'unequip', heroId, slot });
      audio.play('deselect');
    },
    onSell: sell,
    onLock: (itemId, on) => {
      dispatch({ type: 'lockItem', itemId, on });
      audio.play(on ? 'select' : 'deselect');
    },
    onHero: (id) => {
      audio.play('open');
      setCard(id);
    },
  };
  /** Abre las obras con una sala elegida (lista para ampliar). */
  const obrasDe = (room?: { id: string }) => {
    if (!worksOpen(works.view)) return toast(LOCKED);
    openPanel(null);
    if (!works.planning) works.startPlan();
    if (room) works.select(room.id);
  };

  /** Pagado lo que esperaba Merlo: el cobro de siempre y, al cerrarlo, lo que venía después. */
  const paidShort = (a: Action) => {
    const next = dispatch(a);
    if (next.short) return;
    audio.play('coin');
    setPaying(true);
  };
  /** El anuncio que cubre lo que falta: el de verdad si lo hay (la app), si no, el simulado. */
  const watchAd = () => {
    const real = realAd();
    if (!real) return setAdOn(true);
    void real.then((seen) => seen && paidShort({ type: 'adPay' }));
  };

  // Escape y el botón «atrás» del móvil cierran lo que esté encima (ajustes, partidas,
  // informe, encargo, ficha, panel).
  const overlayOpen =
    !!watching ||
    !!bell ||
    settingsOpen ||
    guiaOpen ||
    !!punto ||
    saveMenu ||
    !!reportId ||
    !!questId ||
    !!card ||
    !!tripId ||
    !!expId ||
    !!roble ||
    !!panel ||
    fuera ||
    !!works.pick;
  /**
   * El Campo de pruebas (con Beta; `ui/CampoPruebas.tsx`): peleas de prueba en directo, con la
   * pantalla nueva, sin tocar la partida. El asalto, en la taberna, con la gente de casa (copias, a
   * su nivel o al elegido); al acabar no amanece ni se apunta nada.
   */
  const pruebaAsalto = (lvl: number | null) => {
    const s = gameRef.current;
    if (screen !== 'game' || !scene.current || raidLiveRef.current) return;
    setCampoOpen(false);
    setSettingsOpen(false);
    const copia = structuredClone(s);
    for (const h of copia.heroes) {
      if (lvl !== null) h.lvl = lvl;
      delete h.hp;
    }
    const rng = new Rng(`prueba-asalto-${Date.now()}`);
    const fight = newAssault(
      assaultSetup(
        copia,
        fuerzaPosible(copia),
        rng,
        undefined,
        bandaDe(copia.raid?.band ?? nuevaBanda(copia, rng)),
      ),
      rng,
    );
    clearScreen();
    setPassing(true);
    setRaiding(true);
    setRaidLive(true);
    raidLiveRef.current = true;
    audio.play('horn');
    scene.current.raidNight(
      { plan: fight.plan() },
      () => {
        setRaidLive(false);
        raidLiveRef.current = false;
        setRaiding(false);
        setPassing(false);
      },
      fight,
    );
  };
  /** Una pelea montada en el Campo de pruebas: al cerrarla se vuelve al campo. */
  const pruebaMontada = (m: Montaje) => {
    const s = hasGame || screen === 'game' ? gameRef.current : null;
    const fight = peleaMontada(m, s);
    audio.play('horn');
    setWatching({ fight, dawn: false, prueba: true });
  };
  /** Abre en directo la pelea que espera en esa expedición (con Beta); false si no hay. */
  const juegaExp = (s: GameState, id: string, sorpresa = false): boolean => {
    const p = s.expeditions?.find((x) => x.id === id)?.pending;
    if (!settings.beta || !p || !FIGHT_EVENTS.includes(p.kind)) return false;
    const fight = pendingFight(s, id);
    if (!fight) return false;
    if (antesEntrena(() => juegaExp(gameRef.current, id, sorpresa))) return true;
    audio.play('horn');
    setWatching({ fight, dawn: false, playExp: id, sorpresa, buscada: p.tras === 'oso' });
    return true;
  };
  // Una emboscada con su visor delante se juega al momento; si no se miraba, avisa y espera.
  const mirando = useRef<string | null>(null);
  useEffect(() => {
    const e = game.expeditions?.find((x) => x.id === expId);
    const antes = mirando.current;
    // (Con algo encima del visor no se está mirando.)
    mirando.current =
      e && !e.pending && !watching && !card && !settingsOpen && !guiaOpen && !punto ? e.id : null;
    if (e?.pending?.kind === 'emboscada' && antes === e.id) juegaExp(game, e.id, true);
  }, [game, expId, watching, card, settingsOpen, guiaOpen, punto]);
  const closeWatch = () => {
    if (watching?.entreno) {
      verLeccion(LECCION_ENTRENO);
      setWatching(null);
      watching.entreno.luego?.();
      return;
    }
    if (watching?.dawn) setDawnChip(gameRef.current.day);
    // Vista (o jugada) entera: la tira de la expedición ya la pinta acabada.
    const seed = watching?.fight.sim?.setup.seed;
    if (seed) dispatch({ type: 'peleaVista', seed });
    // Una pelea por sorpresa que se deja a medias: la acaban solos.
    const id = watching?.sorpresa ? watching.playExp : undefined;
    if (id && gameRef.current.expeditions?.find((x) => x.id === id)?.pending)
      dispatch({ type: 'expChoose', id, option: 'solos' });
    setWatching(null);
  };
  const closeTop = () => {
    if (punto) setPunto(null);
    else if (watching) closeWatch();
    else if (bell) setBell(null);
    else if (guiaOpen) {
      guiaAtras.current();
      // La guía da el paso por dentro: sin repintar, el «atrás» del móvil se quedaría sin su entrada.
      repinta((n) => n + 1);
    } else if (settingsOpen) setSettingsOpen(false);
    else if (saveMenu) setSaveMenu(false);
    else if (juntos && !card) setJuntos(null);
    else if (reportId) setReportId(null);
    else if (questId) setQuestId(null);
    else if (roble?.vuelve) backFromRoble();
    else if (roble) closeRoble();
    else if (card) setCard(null);
    // Las hojas del mapa, antes que el mapa.
    else if (tripId) setTripId(null);
    else if (expId) setExpId(null);
    // La ficha del bestiario, antes que su lista.
    else if (panel === 'bestiario' && ficha) setFicha(undefined);
    else if (panel) openPanel(null);
    else if (hojaVisita) setHojaVisita(null);
    else if (fichaVisita) setFichaVisita('');
    else if (fuera) visitaA.vuelve();
    else if (works.pick) works.cancelPick();
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTop();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  // Con la guía encima, Escape la cierra a ella: antes que lo de debajo, que también lo escucha.
  useEffect(() => {
    if (!punto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      setPunto(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [punto]);
  // En el tutorial, sin «?»: Fausto ya lleva de la mano.
  guiaPunto.abre = tutorialOn(game)
    ? null
    : (a) => {
        audio.play('open');
        setPunto(a);
      };
  guiaPunto.abierta = !!punto;
  useBackButton(overlayOpen, closeTop);

  // Música según lo que pasa: la pelea, un asalto anunciado, el visor de una expedición (de viaje,
  // o de combate si pelean ahora o se ve una pelea suya), el modo libre o la taberna.
  const viewing = expId ? game.expeditions?.find((x) => x.id === expId) : undefined;
  const fightingNow = !!viewing?.log.some((l) => l.k === 'pelea' && l.h === viewing.hours);
  const mood: Mood = raiding
    ? 'asalto'
    : watching
      ? expOf(watching.fight)
        ? 'combate'
        : 'asalto'
      : game.raid?.warned
        ? 'tension'
        : viewing
          ? fightingNow
            ? 'combate'
            : 'expedicion'
          : game.mode === 'libre'
            ? 'libre'
            : 'taberna';
  useEffect(() => audio.setMood(mood), [mood]);

  /** Deja la pantalla libre: solo para lo que de verdad debe cortar (asalto, cobro, fin de partida). */
  const clearScreen = () => {
    setPanel(null);
    setCard(null);
    setRoble(null);
    setQuestId(null);
    setReportId(null);
    setTripId(null);
    setExpId(null);
    setBell(null);
  };

  /** Cae la noche (o, en el tutorial, se salta el tiempo hasta lo siguiente que pase). */
  const endDay = (skip?: TutorialSkip) => {
    if (passing) return;
    if (!skip) {
      dispatch({ type: 'tick', to: clockRef.current });
      if (!canClose(gameRef.current)) return;
    }
    setHint(false);
    setBubble(null);
    const before = gameRef.current;
    // Asalto esta noche con la escena a la vista: se juega en directo y, al acabar, amanece.
    // El núcleo lo resuelve en el `endDay` que deja `day` en `raid.day`, o sea, la noche de antes.
    const due = before.raid && before.raid.day <= before.day + 1;
    const live = !skip && due && scene.current && !before.over;
    // La noche normal cae con lo abierto delante (la escena oscurece detrás); solo el asalto
    // (hay que verlo) y los saltos del tutorial (los pide el jugador) dejan la pantalla libre.
    if (live && antesEntrena(() => endDay())) return;
    if (skip || live) clearScreen();
    if (live) {
      const rng = new Rng(raidSeed(before));
      const fight = newAssault(assaultSetup(before, before.raid!.strength, rng), rng);
      setPassing(true);
      setRaiding(true);
      setRaidLive(true);
      raidLiveRef.current = true;
      audio.play('horn');
      scene.current!.raidNight(
        { plan: fight.plan() },
        () => {
          setRaidLive(false);
          raidLiveRef.current = false;
          dispatch({ type: 'raidFought', result: fight.result ?? fight.run() });
          const next = dispatch({ type: 'endDay' });
          homeFrom(before, next);
          dawnAfter(before, next, skip)();
        },
        fight,
      );
      return;
    }
    const next = dispatch(skip ? { type: 'tutorial', op: skip } : { type: 'endDay' });
    if (next === before) return;
    homeFrom(before, next);
    // Asalto que se repite (sin directo) o fin de partida: eso sí corta.
    if (next.lastRaid || next.over) clearScreen();
    const sunrise = dawnAfter(before, next, skip);
    if (!scene.current) return sunrise();
    setPassing(true);
    if (next.lastRaid) {
      setRaiding(true);
      audio.play('horn');
      scene.current.raidNight(next.lastRaid, sunrise);
    } else {
      audio.play('night');
      scene.current.nightfall(sunrise);
    }
  };

  /**
   * Los que vuelven esta noche de un encargo: esperan fuera hasta que, con la mañana, se lea su
   * informe (sale solo en el centro); al cerrarlo, entran por el patio.
   */
  const homeFrom = (before: GameState, next: GameState) => {
    const gone = before.missions.filter((m) => !next.missions.some((x) => x.id === m.id));
    if (!gone.length) return;
    const fresh = next.reports.filter((r) => !before.reports.some((x) => x.id === r.id));
    const reports = gone.flatMap(
      (m) =>
        m.done?.report ??
        fresh.find((r) => r.heroIds.some((id) => m.heroIds.includes(id)))?.id ??
        [],
    );
    const ids = gone
      .flatMap((m) => m.heroIds)
      .filter((id) =>
        next.heroes.some((h) => h.id === id && (h.status === 'ok' || h.status === 'herido')),
      );
    scene.current?.keepOut(ids);
    setHomecoming({ ids, reports, open: null });
  };

  /** Lo que pasa al amanecer, tras la noche (con su asalto o sin él). */
  const dawnAfter = (before: GameState, next: GameState, skip?: TutorialSkip) => {
    const party = next.lastRaid?.won || (next.mode === 'libre' && before.mode !== 'libre');
    const sunrise = () => {
      setPassing(false);
      setRaiding(false);
      audio.play('dawn');
      // Lo de la noche, tras el gallo: un asalto perdido o lo que les pasó a los héroes. Con
      // brindis, solo si cayó alguien (lo demás ya lo celebra la fiesta).
      const queued = stingQueue.current;
      stingQueue.current = [];
      if (next.lastRaid && !next.lastRaid.won) queued.push('derrota');
      const sting = party ? queued.filter((k) => k === 'caido') : queued;
      if (sting.length) setTimeout(() => audio.sting(...sting), 900);
      // Si esta noche un grupo ha dado con un jefe, primero el aviso (verlo o no).
      const open = () => {
        if (next.lastFight) setBossCall(next.lastFight);
        // En el tutorial (saltos de días) o al acabar, la carta entera; jugando, sin tapar nada.
        else if (skip || next.over) setDawnOpen(true);
        else quietDawn(next);
      };
      // El día de pago, antes de todo, el cobro (o Merlo esperando, si no se llega).
      const payday = (next.payday?.day === next.day || !!next.short) && !next.over;
      const show = () => {
        // Si se ha tenido algo abierto hasta el día siguiente, eso ya pasó (queda en el correo).
        if (gameRef.current.day !== next.day) return;
        if (payday) {
          payThen.current = open;
          // Sin llegar, sale `PayShort` (por el estado); el cobro, al pagar.
          if (!next.short) setPaying(true);
        } else open();
      };
      // El cobro (cada 7 días, un momento importante) corta como el asalto: deja la pantalla libre
      // y sale ya. El aviso del jefe tapa la pantalla: espera a que se cierre lo abierto.
      if (payday) {
        clearScreen();
        show();
      } else if (next.lastFight && !next.over) whenFree(show);
      else show();
      // Asalto repelido o deuda saldada: suena el brindis.
      if (party) setTimeout(() => audio.fanfare(), 60);
    };
    return sunrise;
  };

  /**
   * Amanece con el juego abierto: lo de la escena pasa ya (lo que hicieron las salas, la ronda
   * de los que vuelven) y el parte queda en un botón, sin tapar la pantalla.
   */
  const quietDawn = (next: GameState) => {
    setDawnChip(next.day);
    const made = next.yields;
    if (made?.length) setTimeout(() => scene.current?.yields(made), 400);
    const wins = next.reports.filter(
      (r) => r.day === next.day && r.outcome.startsWith('Éxito') && r.outcome !== 'Éxito parcial',
    );
    if (wins.length)
      setTimeout(() => {
        scene.current?.cheer(
          'barra',
          wins.flatMap((r) => r.heroIds),
        );
        toast(t('pantallas.app.ronda_para_todos_lo', { quienes: wins.map((r) => tx(r.who)) }));
      }, 1200);
  };

  const closeDawn = (then?: PanelId) => {
    if (fromChip.current) {
      // Abierta desde el botón: lo de la escena ya pasó al amanecer.
      fromChip.current = false;
      setDawnOpen(false);
      if (then) openPanel(then);
      return;
    }
    setAwayDays(0);
    const returned = sceneGame.missions.some((m) => !game.missions.some((x) => x.id === m.id));
    // Si algún grupo vuelve con éxito, ronda en la barra cuando cruzan la puerta.
    const wins = game.reports.filter(
      (r) => r.day === game.day && r.outcome.startsWith('Éxito') && r.outcome !== 'Éxito parcial',
    );
    setDawnOpen(false);
    if (game.day === 1) setHint(true);
    // Lo que hicieron las salas anoche sube flotando sobre ellas.
    const made = game.yields;
    if (made?.length)
      setTimeout(() => {
        const s = scene.current;
        s?.yields(made);
      }, 400);
    if (then) openPanel(then);
    else if (returned) setTimeout(() => scene.current?.focus('patio'), 30);
    if (wins.length)
      setTimeout(() => {
        scene.current?.cheer(
          'barra',
          wins.flatMap((r) => r.heroIds),
        );
        if (!then) scene.current?.focus('barra');
        toast(t('pantallas.app.ronda_para_todos_lo', { quienes: wins.map((r) => tx(r.who)) }));
      }, 5600);
  };

  const openReport = (id: string) => {
    dispatch({ type: 'read', reportId: id });
    audio.play('open');
    setReportId(id);
  };

  const loadSave = (s: GameState) => {
    commit(s);
    setSceneGame(s);
    setHasGame(true);
    setSaveMenu(false);
    setPanel(null);
    setCard(null);
    // Una partida con la carta del tío sin leer empieza por ella.
    setDawnOpen(letterDue(s));
    setScreen('game');
    audio.play('open');
    toast(t('pantallas.app.partida_cargada_dia_monedas', { dia: s.day, oro: s.gold }));
  };

  /** De la pantalla de título a la partida. */
  const sigue = () => {
    audio.play('open');
    setScreen('game');
    const seen = gameRef.current.lastSeen;
    if (seen) comeBack((Date.now() - seen) / 1000);
  };

  const toTitle = () => {
    setPanel(null);
    setCard(null);
    setScreen('title');
  };

  const restart = () => {
    setHasGame(true);
    setScreen('game');
    webStorage.clear();
    const s = freshGame();
    commit(s);
    setSceneGame(s);
    setPanel(null);
    setCard(null);
    setDawnOpen(true);
    scene.current?.focus('sala');
  };

  const cardHero =
    game.heroes.find((h) => h.id === card) ?? game.candidates.find((h) => h.id === card) ?? null;
  // Lo de volver a «Habilidades» vale una vez: al cerrar esa ficha se olvida.
  useEffect(() => {
    if (cardHabs && card !== cardHabs.heroId) setCardHabs(null);
  }, [card]);
  const cardIsCandidate = !!cardHero && game.candidates.includes(cardHero);
  const openQuest = game.quests.find((q) => q.id === questId) ?? null;
  // La visita a una guarida solo existe con su hoja abierta: si se cierra sin mandar a nadie, se
  // quita (si no, quedaba en el tablón y en el mapa, repetida con la propia guarida).
  const visitaSuelta = game.quests.find((q) => q.guarida && q.id !== questId)?.id;
  useEffect(() => {
    if (visitaSuelta) dispatch({ type: 'descartar', id: visitaSuelta });
  }, [visitaSuelta]);
  const openTrip = game.missions.find((m) => m.id === tripId) ?? null;
  const openExp = game.expeditions?.find((x) => x.id === expId) ?? null;
  const juntosM = juntos && 'id' in juntos ? compartidas.una(juntos.id) : undefined;
  const juntosVa = juntosM?.vista.va && !!juntosM.viaje;
  useEffect(() => {
    if (!juntos || !('id' in juntos)) return;
    // Preparándola, han salido: a verla.
    if (juntos.que === 'une' && juntosVa) setJuntos({ que: 've', id: juntos.id });
    // Ha vuelto, o la han retirado.
    if (juntosM || juntos.que === 'tarde') return;
    // (Si ha salido sin él, o la han cancelado: qué ha sido de ella.)
    if (tardes.una('juntos', juntos.id)) return setJuntos({ que: 'tarde', id: juntos.id });
    if (juntos.que === 'une') toast(t('compartida.aviso.cerrada'));
    setJuntos(null);
  }, [juntos, juntosM, juntosVa]);
  const tapado = screen !== 'game' || raidLive || !!watching || dueloOpen || fuera;
  useEffect(() => {
    const [x, ...resto] = espera;
    if (!x || tapado || notice) return;
    setEspera(resto);
    // (La expedición de la que hablaba puede haber acabado.)
    if (x.go && 'juntos' in x.go && 'id' in x.go.juntos && !compartidas.una(x.go.juntos.id)) return;
    audio.play('open', 0.5);
    toast(x.texto, x.go);
  }, [espera, tapado, notice]);
  // Lo que tapa la taberna entera por fuera de ella (lo de dentro lo mide `coverOf`): casi no se pinta.
  const oculta = (dueloOpen && !recado) || campoOpen || (!!watching && settings.beta);
  useEffect(() => {
    if (scene.current) scene.current.oculta = oculta;
  }, [oculta]);
  // M9: la expedición que espera respuesta, con su globo sobre la puerta (el recibidor).
  const suya = game.expeditions?.find((x) => !!x.pending);
  // (O una con amigos en la que aún no ha votado.)
  const deJuntos = suya
    ? undefined
    : compartidas.de(game).find((m) => m.vista.va && !!m.viaje?.e.pending && esperaTuya(m));
  const askExp = suya ?? deJuntos?.viaje?.e ?? null;
  const doorId = game.building.rooms.find((r) => r.type === 'recibidor')?.id;
  const waitMission = bossWait
    ? (game.missions.find((m) => m.id === bossWait && m.waiting) ?? null)
    : null;
  const report = game.reports.find((r) => r.id === reportId) ?? null;
  const cartaQuest = report ? encargoDeCarta(game, report) : undefined;
  // Los incidentes a la vista (el nocturno que aún cruza el patio no tiene aviso todavía).
  const incs = (game.incidents ?? []).filter((i) => !i.entering);
  const callReport = bossCall ? game.reports.find((r) => r.id === bossCall) : undefined;
  const unread = game.reports.filter((r) => !r.read).length;
  // Todo lo que hay fuera de casa: encargos en camino, desaparecidos y expediciones (M1).
  const away =
    game.missions.length +
    game.heroes.filter((h) => h.status === 'desaparecido').length +
    (game.expeditions?.length ?? 0) +
    (game.compartidas?.length ?? 0);
  // Alguien fuera espera respuesta: la chapa de la pestaña pasa a «!» dorado.
  const awayWaits =
    game.missions.some((m) => m.waiting) ||
    (game.expeditions ?? []).some((e) => !!e.pending) ||
    compartidas.de(game).some((m) => m.vista.va && esperaTuya(m));
  // El jugador está con algo suyo abierto: lo que llega solo espera (ver `whenFree`).
  const busy =
    !!game.short ||
    !!panel ||
    !!card ||
    !!roble ||
    !!questId ||
    !!reportId ||
    !!tripId ||
    !!bell ||
    strangerOpen ||
    messengerOpen ||
    settingsOpen ||
    guiaOpen ||
    !!punto ||
    saveMenu ||
    dueloOpen ||
    fuera ||
    !!juntos ||
    !!watching;
  busyRef.current = busy;
  // El que se unió en una expedición: al volver (tras su informe y con nada más abierto), se le
  // pregunta si se queda; el reloj espera.
  const joiner =
    screen === 'game' &&
    !game.over &&
    !busy &&
    !bye &&
    !visorListo &&
    !expIntro &&
    !expId &&
    !dawnOpen &&
    !paying &&
    !passing &&
    !homecoming &&
    !bagQueue.length
      ? (game.joiners?.[0] ?? null)
      : null;
  // Vuelven de un encargo: con la mañana y nada delante, la cámara al patio y su informe en el
  // centro (el reloj espera); al cerrarlo, el siguiente y, al acabar, entran y se les sigue.
  useEffect(() => {
    const h = homecoming;
    if (
      !h ||
      h.open ||
      passing ||
      busy ||
      bye ||
      visorListo ||
      expIntro ||
      expId ||
      dawnOpen ||
      bossCall
    )
      return;
    if (paying || game.short) return;
    const id = setTimeout(() => {
      const next = h.reports.find((r) =>
        gameRef.current.reports.some((x) => x.id === r && !x.read),
      );
      if (next) {
        if (!settings.calm) scene.current?.focus('patio');
        openReport(next);
        setHomecoming({ ...h, open: next });
        return;
      }
      setHomecoming(null);
      scene.current?.letIn(h.ids);
      welcome(h.ids);
    }, 900);
    return () => clearTimeout(id);
  }, [homecoming, passing, busy, bye, visorListo, expIntro, expId, dawnOpen, bossCall, paying]);
  useEffect(() => {
    if (homecoming?.open && reportId !== homecoming.open)
      setHomecoming({ ...homecoming, open: null });
  }, [reportId]);
  // Si se tiene algo abierto mucho rato, no se les deja fuera: entran y el informe, luego.
  useEffect(() => {
    const h = homecoming;
    if (!h || h.open || passing) return;
    const id = setTimeout(() => {
      setHomecoming(null);
      scene.current?.letIn(h.ids);
      setBagQueue((q) => [...q, ...h.reports]);
    }, 30000);
    return () => clearTimeout(id);
  }, [homecoming, passing]);
  // La mochila de la expedición que ha vuelto (tras verles entrar): en el centro, cuando no haya
  // nada abierto; el reloj espera a que se cierre.
  useEffect(() => {
    if (!bagQueue.length || busy || bye || visorListo || expIntro || expId || dawnOpen) return;
    const [first, ...rest] = bagQueue;
    const bag = gameRef.current.reports.find((r) => r.id === first)?.exp;
    const id = setTimeout(
      () => {
        setBagQueue(rest);
        if (first && gameRef.current.reports.some((r) => r.id === first && !r.read))
          openReport(first);
      },
      bag ? BYE_MS : 900,
    );
    return () => clearTimeout(id);
  }, [bagQueue, busy, bye, visorListo, expIntro, expId, dawnOpen]);
  useEffect(() => {
    if (!busy) held.free();
  }, [busy]);
  const calm =
    screen === 'game' &&
    !dawnOpen &&
    !paying &&
    !passing &&
    !(game.opening && !game.opening.seen) &&
    // Con Merlo esperando en la puerta, nada más.
    !game.short &&
    // El tutorial de obras se lee dentro del modo obras.
    (obrasOn(game) || (!works.pick && !works.planning));
  // El visor de la expedición que acaba de salir: si mientras tanto se ha abierto otra cosa o ha
  // caído la noche, espera a que se cierre o a que amanezca.
  useEffect(() => {
    if (!visorListo || !calm || busy || works.planning || game.over) return;
    setVisorListo(null);
    if (!expId && game.expeditions?.some((e) => e.id === visorListo)) setExpId(visorListo);
  }, [visorListo, calm, busy, works.planning, expId, game]);
  // El suceso del amanecer también espera a que se cierre lo abierto (no lo tapa).
  /** U1: el panel abierto debajo de una hoja (su nombre, para «←»); sin panel, la hoja va sola. */
  const underTitle: string | undefined =
    panel === 'tablon'
      ? t('pantallas.app.tablon')
      : panel === 'heroes'
        ? t('pantallas.app.heroes_y_personal')
        : panel === 'fuera'
          ? t(mapWorld ? 'pantallas.app.mas_alla' : 'pantallas.app.la_comarca')
          : panel === 'historial'
            ? t('pantallas.app.historial_de_encargos')
            : panel === 'sala' && roomId
              ? ROOMS[works.view.building.rooms.find((r) => r.id === roomId)?.type ?? 'salon'].name
              : panel === 'gremio'
                ? t('pantallas.app.el_gremio')
                : undefined;
  const eventHeld = !!game.event && busy;
  // El premio de un rango nuevo va primero; con él delante, nada más se abre.
  const premio =
    calm && !game.over && !busy && !works.planning ? (game.premios?.[0] ?? null) : null;
  const pendingEvent = calm && !game.over && !busy && !premio ? (game.event ?? null) : null;
  // El tutorial guiado va antes que las notas sueltas del tío (y las sustituye mientras dura).
  // La lección sigue a la vista con paneles abiertos: señala lo que hay que tocar dentro.
  // En el respiro de antes de un paso no hay nota ni foco: se mira y se trastea a gusto.
  // Poner nombre a la taberna (al pagar la deuda) va antes que el tutorial de obras: mientras
  // está a la vista no hay nota ni cuenta atrás, y tras ponerlo hay un respiro más largo.
  const naming =
    calm && !game.over && !!game.askName && isDefaultName(customOf(game).name) && !eventHeld;
  const askedName = useRef(false);
  if (naming) askedName.current = true;
  // Aviso de novedades: con la taberna tranquila y nada más delante (ni obras ni tutorial).
  const news =
    calm && !busy && !pendingEvent && !premio && !naming && !works.planning && !newsGuide
      ? pendingNews(game, newsHere)
      : null;
  /** Un aviso, visto: con él, los más nuevos que ya cuenta (no se repite lo mismo). */
  const leeAviso = (id: string) => {
    // Ya le han invitado a entrenar: no le salta luego antes de pelear.
    if (id === AVISO_ENTRENO) verLeccion(LECCION_ENTRENO);
    const ids = seenWith(id);
    for (const x of ids) {
      dispatch({ type: 'newsSeen', id: x });
      saveNewsSeenHere(x);
    }
    setNewsHere((h) => [...h, ...ids]);
  };
  const breath = tutorialWait(game);
  const wait =
    calm && !pendingEvent && !premio && !introHold && !naming
      ? breath && askedName.current && obrasOn(game)
        ? Math.max(breath, NAME_BREATH)
        : breath
      : 0;
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => dispatch({ type: 'tutorial', op: 'listo' }), wait * 1000);
    return () => clearTimeout(t);
  }, [wait, game.tutorial?.step]);
  const lesson =
    calm && !pendingEvent && !premio && !introHold && !naming && !game.tutorial?.wait
      ? tutorialStep(game)
      : null;
  // El tutorial de obras: su nota, abajo, encima de la barra; y cuenta como lo que tapa.
  const docked = !!lesson && obrasOn(game) && works.planning;
  useEffect(() => {
    measureCover.current();
  }, [docked, lesson?.id]);
  const lessonFocus = lesson
    ? tutorialFocus(game, panel, {
        planning: works.planning,
        view: works.view,
        selected: works.selected,
        moving: works.pick?.kind === 'move' ? works.pick.id : null,
        targets: works.targets,
      })
    : null;
  /** Altura de lo que señala el tutorial: la nota se pone en la otra mitad. */
  const [spotY, setSpotY] = useState<number | null>(null);
  /** Lo que tapa lo que señala el tutorial hay que cerrarlo antes (la nota lo dice). */
  const [spotClose, setSpotClose] = useState(false);
  const tip = calm && !premio && !game.event && !busy && !tutorialOn(game) ? nextTip(game) : null;
  libreRef.current =
    calm && !busy && !game.event && !premio && !naming && !news && !newsGuide && !tip && !lesson;
  // Va lento desde hace un rato: se propone el modo rendimiento, una vez y con todo tranquilo.
  const proponible =
    libreRef.current && !tutorialOn(game) && !settings.ligero && !settings.ligeroVisto;
  vigilarRef.current = proponible && !lento;
  const proponLigero = proponible && lento;
  // Las cartas (historias, fray Ovidio, el veterano) se abren solas, de una en una y las últimas de
  // la fila: con la taberna tranquila y sin nada más que contar ni que atender. Al abrirse queda
  // leída; la siguiente, al cerrarla.
  const carta =
    calm &&
    !busy &&
    !game.over &&
    !game.event &&
    !premio &&
    !naming &&
    !news &&
    !newsGuide &&
    !tip &&
    !proponLigero &&
    !tutorialOn(game) &&
    !bye &&
    !visorListo &&
    !expIntro &&
    !expId &&
    !bossCall &&
    !homecoming &&
    !bagQueue.length &&
    !joiner &&
    !campoOpen &&
    !dueloOpen &&
    !incs.length
      ? cartaPorAbrir(game)?.id
      : undefined;
  useEffect(() => {
    if (!carta) return;
    const id = setTimeout(() => openReport(carta), CARTA_MS);
    return () => clearTimeout(id);
  }, [carta]);
  // La nota del tío mira hacia lo que explica.
  useEffect(() => {
    if (tip?.focus) scene.current?.focus(tip.focus);
  }, [tip?.id]);
  useEffect(() => measureCover.current(), [!!tip?.reto, enEspera]);
  useEffect(() => {
    const at = lesson?.focus?.(gameRef.current);
    if (at && lesson?.zoom) scene.current?.closeUp(at);
    else if (at) scene.current?.focus(at);
  }, [lesson?.id]);
  // Tutorial de obras: la casilla que hay que tocar (el solar, el «+»…), a la vista.
  const lessonSpot = lessonFocus?.targets.find((x) => x.startsWith('obra:'));
  useEffect(() => {
    if (lessonSpot) scene.current?.showTarget(lessonSpot);
  }, [lesson?.id, lessonSpot]);

  // El reloj del día: corre con el juego abierto, también con un panel delante, y se para en
  // los momentos que piden atención (evento, nota, asalto, amanecer…) y con la pestaña oculta.
  // «Pasar la noche»: de noche, el reloj corre a x16 hasta el amanecer (se apaga con el día nuevo).
  const [nightRush, setNightRush] = useState(false);
  useEffect(() => setNightRush(false), [game.day]);
  // El forastero de la tormenta: al llegar se para «Pasar la noche» (su oferta es una decisión
  // del jugador) y la cámara va al salón; si no se le contesta, la oferta sigue en la campanita
  // hasta que se va, al día siguiente a mediodía.
  const knocking = !!game.messenger && !game.messenger.gone;
  useEffect(() => {
    if (!knocking) setMessengerOpen(false);
  }, [knocking]);
  const strangerKey = game.stranger ? game.stranger.day : null;
  const strangerWas = useRef(strangerKey);
  useEffect(() => {
    if (strangerKey !== null && strangerKey !== strangerWas.current) {
      setNightRush(false);
      const salon = game.building.rooms.find((r) => r.type === 'salon');
      if (salon) scene.current?.focus(salon.id);
    }
    if (strangerKey === null) setStrangerOpen(false);
    strangerWas.current = strangerKey;
  }, [strangerKey]);
  const isNight = clock >= WORK_END * DAY_SECONDS;
  // Con el tiempo que corre solo, acelerar el día solo se puede mientras dura «La deuda» (y en el
  // modo prueba): luego el reloj es el de verdad. La noche se puede pasar siempre.
  // Con una decisión a la vista (el mensajero que llama, un robo u otro incidente, un rumor, el
  // forastero, una expedición que pregunta, un grupo ante su jefe), el reloj acelerado
  // baja a x½ hasta contestar: a x8 no daría tiempo a pensarlo.
  // Qué espera respuesta (lo primero que haya), para que la barra lo diga y lleve a ello.
  // Con alguien ya de camino no hay nada que contestar: el reloj sigue a su ritmo hasta que llegue.
  const firstInc = incs.find((i) => !i.coming);
  // Una expedición pregunta qué hacer (salvo silenciada: entonces eligen ellos).
  const expAsk = (game.expeditions ?? []).find((e) => !!e.pending && !e.mute);
  const decision: { what: string; go: () => void } | null =
    strangerOpen && !!game.stranger
      ? { what: 'forastero', go: () => setStrangerOpen(true) }
      : knocking
        ? {
            what: 'puerta',
            go: () => {
              const r = messengerRoom(gameRef.current);
              if (r) scene.current?.focus(r);
              setMessengerOpen(true);
            },
          }
        : firstInc
          ? { what: 'incidente', go: () => scene.current?.focus(firstInc.room) }
          : game.rumor
            ? {
                what: 'rumor',
                go: () => {
                  const r = rumorRoom(gameRef.current);
                  if (r) scene.current?.focus(r);
                },
              }
            : expAsk
              ? {
                  what: 'expedicion',
                  go: () => {
                    audio.play('open');
                    setExpId(expAsk.id);
                  },
                }
              : !!waitMission && !!bossOf(waitMission.quest) && !busy
                ? { what: 'jefe', go: () => goTo({ trip: waitMission.id }) }
                : null;
  const deciding = !!decision;
  const runPace = nightRush && isNight ? NIGHT_RUSH : realTime && !canRush ? 1 : clockSpeed;
  const clockPace = deciding && runPace > 1 ? 0.5 : runPace;
  const paceRef = useRef(clockPace);
  paceRef.current = clockPace;
  // Con un informe abierto (el de un encargo o la mochila de una expedición), el reloj espera.
  const ticking =
    calm &&
    !game.over &&
    !reportId &&
    !pendingEvent &&
    !premio &&
    !tip &&
    !tutorialFrozen(game) &&
    !works.planning &&
    !works.pick &&
    !watching &&
    !bossCall &&
    !joiner &&
    !settingsOpen &&
    !guiaOpen &&
    !punto &&
    !dueloOpen &&
    !fuera &&
    !saveMenu;
  useEffect(() => {
    clockRef.current = game.clock ?? 0;
    setClock(clockRef.current);
    scene.current?.setTime(clockRef.current / DAY_SECONDS);
  }, [game.day, game.seed]);
  // La escena va al ritmo del reloj: a x2, x4 u x8 la gente también anda (y trabaja) más deprisa
  // (y a x½, más despacio).
  const pace = ticking ? clockPace : 1;
  useEffect(() => {
    if (scene.current) scene.current.pace = pace;
  }, [pace]);
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => {
      if (document.hidden) return;
      const before = clockRef.current;
      const next = Math.min(DAY_SECONDS, before + 0.25 * paceRef.current);
      if (next === before) return;
      moveClock(next, before);
    }, 250);
    return () => clearInterval(id);
  }, [ticking]);
  // Tiempo que corre solo: al acabar el día la noche cae sola, aunque haya un panel o una ficha
  // abiertos (siguen abiertos, salvo si hay asalto); solo el modo obras la hace esperar.
  useEffect(() => {
    if (!realTime || !ticking || passing || clock < DAY_SECONDS) return;
    if (works.planning) return;
    endDay();
  }, [clock, ticking, passing, works.planning, realTime]);
  // Lo que se abre desde una pestaña (el libro y los adornos, del gremio; el historial, de donde
  // se llegó) la deja encendida. Con todo cerrado, ninguna: se ve la taberna.
  const tab: TabId | null =
    panel === 'tablon' || panel === 'heroes' || panel === 'gremio'
      ? panel
      : panel === 'fuera'
        ? 'mapa'
        : panel === 'libro' || panel === 'casa' || panel === 'bestiario'
          ? 'gremio'
          : panel === 'historial'
            ? histFrom === 'libro'
              ? 'gremio'
              : 'tablon'
            : null;
  const openHistory = (from: 'tablon' | 'libro') => {
    setHistFrom(from);
    openPanel('historial');
  };

  const shown = passing ? sceneGame : game;
  const dePalomar = useAvisosPalomar(game, online);
  const allAlerts = useMemo(
    () => gatherAlerts(shown, worksDone, dePalomar),
    [shown, worksDone, dePalomar],
  );
  // Los descartados, por partida. Se olvidan cuando el aviso deja de estar.
  const [hushed, setHushed] = useState<Hushed>(() => loadHushed(game.seed));
  useEffect(() => setHushed(loadHushed(game.seed)), [game.seed]);
  useEffect(() => {
    if (passing) return;
    const next = pruneHushed(hushed, allAlerts);
    if (next !== hushed) setHushed(next);
  }, [allAlerts]);
  useEffect(() => saveHushed(game.seed, hushed), [hushed]);
  const alerts = useMemo(
    () => shownAlerts(allAlerts, hushed, shown.day),
    [allAlerts, hushed, shown.day],
  );
  // «¿Qué hago ahora?» (I5): el consejo del momento; silenciado, solo si se pide con el «?».
  // Cómo saldrían los encargos se cuenta de fondo, a ratos cortos, para que nada se pare.
  const contados = useOutlooks(shown, !passing && miraEncargos(shown) ? shown.quests : NINGUNO, {
    rato: 8,
    alFinal: true,
  });
  const steps = useMemo(() => nextSteps(shown, outlookSabido), [shown, contados]);
  const [peekTips, setPeekTips] = useState(false);
  const hush = (ids: string[]) =>
    setHushed((h) => ({ ...h, ...Object.fromEntries(ids.map((id) => [id, shown.day])) }));
  /** Tocar un aviso (o un consejo) lleva a donde se arregla. */
  const goAlert = (n: Notice) => goTo(n.go);
  /** Prepara la visita a un jefe en su guarida y abre su hoja. */
  const visita = (id: string) => {
    const q = visitaDe(dispatch({ type: 'visitar', id }), id);
    if (!q) return;
    audio.play('open');
    setQuestId(q.id);
  };
  /** La última pelea de una expedición con un amigo. */
  const veJuntos = (id: string) => {
    const viaje = compartidas.una(id)?.viaje;
    const fight = viaje?.e.log.filter((l) => l.fight).at(-1)?.fight;
    if (viaje && fight) setWatching({ fight, dawn: false, casa: comoPartida(viaje, 0) });
  };
  const goTo = (g: Go) => {
    if ('room' in g) {
      setRoomId(g.room);
      openPanel('sala');
      scene.current?.focus(g.room);
      setWorksDone((d) => d.filter((id) => id !== g.room));
    } else if ('barra' in g) {
      openPanel('heroes');
      setHeroFilter('candidatos');
    } else if ('crew' in g) {
      openPanel('heroes');
      setHeroFilter('trabajadores');
      setCrewFocus(g.crew);
    } else if ('trip' in g) {
      audio.play('open');
      setTripId(g.trip);
    } else if ('exp' in g) {
      audio.play('open');
      setExpId(g.exp);
    } else if ('juntos' in g) {
      audio.play('open');
      const m = 'id' in g.juntos ? compartidas.una(g.juntos.id) : undefined;
      if ('id' in g.juntos && !m) {
        // Un aviso de antes: ya no está.
        const { id } = g.juntos;
        if (tardes.una('juntos', id)) setJuntos({ que: 'tarde', id });
        else if (g.juntos.que !== 'tarde') toast(t('compartida.aviso.cerrada'));
        return;
      }
      setJuntos(m ? { que: m.vista.va ? 've' : 'une', id: m.id } : g.juntos);
      if (g.pelea && m?.viaje) veJuntos(m.id);
    } else if ('amigo' in g) openPalomar('nidos', g.amigo);
    else if ('quest' in g) {
      openPanel('tablon');
      setQuestId(g.quest);
    } else if ('stranger' in g) {
      audio.play('open');
      setStrangerOpen(true);
    } else if ('arcon' in g) roomLink(g.arcon);
    else if ('build' in g) {
      openPanel(null);
      works.startPlan();
      works.startPick({ kind: 'build', type: g.build });
    } else openPanel(g.panel);
  };

  const dayBar = (
    <DayBar
      part={clock / DAY_SECONDS}
      frozen={tutorialFrozen(game)}
      real={realTime}
      rush={canRush}
      canClose={clock >= DUSK * DAY_SECONDS}
      night={passing}
      pace={clockSpeed}
      rushing={nightRush}
      held={decision && clockPace < runPace ? decision.what : undefined}
      onHeld={() => {
        audio.play('click', 0.5);
        decision?.go();
      }}
      onRushNight={() => {
        audio.play('select', 0.5);
        setNightRush(!nightRush);
        // Con algo por contestar la noche no corre: se dice y se lleva a ello.
        if (!nightRush && decision) {
          toast(t('barra.daybar.antes_contesta', { que: decision.what }));
          decision.go();
        }
      }}
      onPace={() => {
        // Con «Pasar la noche» puesto el reloj va a su ritmo: tocar el reloj lo quita, para
        // que la velocidad elegida se note.
        if (nightRush && isNight) setNightRush(false);
        setSettings({ ...settings, pace: nextPace(clockSpeed, paceMax(settings.tester)) });
      }}
      onDusk={() => moveClock(Math.max(clockRef.current, DUSK * DAY_SECONDS), clockRef.current)}
      onEndDay={() => endDay()}
    />
  );
  const tabBar = visitaA.otra ? (
    <BotonesVisita
      x={visitaA}
      hoja={hojaVisita}
      onHoja={(h) => {
        setFichaVisita('');
        setHojaVisita(h);
      }}
      onHeroe={() => {
        setHojaVisita(null);
        setFichaVisita(`heroe:${VISITANTE}`);
        scene.current?.focusHero(VISITANTE);
      }}
      onGesto={(que) => {
        audio.play(SUENA[que], 0.5);
        visitas.gesto(que);
        if (scene.current?.gesto(VISITANTE, que) === false) scene.current.focusHero(VISITANTE);
      }}
    />
  ) : (
    <TabBar
      hidden={works.planning}
      tab={tab}
      // En el tablón, las historias recién llegadas; y «!» mientras espera el cronista de El Roble.
      badges={{ mapa: away, tablon: game.quests.filter((q) => q.chain && q.fresh).length }}
      urgent={{
        mapa: awayWaits,
        tablon: faltaCronista(game) && game.quests.some(esDelCronista),
      }}
      locked={tutorialOn(game) ? { mapa: t('tutorial.candado') } : undefined}
      onLocked={(why) => {
        audio.play('thud', 0.4);
        toast(why);
      }}
      onTab={(t) => {
        const p = t === 'mapa' ? 'fuera' : t;
        // Tocar la pestaña abierta vuelve a la taberna.
        if (panel === p) return openPanel(null);
        if (t === 'heroes') setHeroFilter('todos');
        if (t === 'gremio') setFocusFac(null);
        openPanel(p);
      }}
    />
  );

  return (
    // U17: en el título solo la taberna de fondo (sin barra, reloj ni pestañas).
    <div class={`game ${screen !== 'game' ? 'on-title' : ''} ${fuera ? 'en-visita' : ''}`}>
      {visitaA.otra ? (
        <BarraVisita x={visitaA} />
      ) : (
        <Hud
          onGo={goTo}
          game={passing ? sceneGame : game}
          onSettings={() => setSettingsOpen(true)}
          onGuia={() => setGuiaOpen(true)}
          onSaves={() => setSaveMenu(true)}
          onTitle={toTitle}
          reports={game.reports}
          onReport={openReport}
          onReadAll={() => {
            audio.play('select');
            dispatch({ type: 'readAll' });
          }}
          onHistory={() => openHistory('tablon')}
          bell={bell}
          onBell={setBell}
          alerts={alerts}
          onAlert={goAlert}
          onHush={hush}
          hushedCount={allAlerts.length - alerts.length}
          onUnhush={() => setHushed({})}
          quiet={passing || paying || dawnOpen || !!bossCall || !!watching || screen !== 'game'}
        />
      )}
      <div class="stage" ref={stageRef}>
        {raidLive && settings.beta && (
          <RaidHud
            game={game}
            scene={scene}
            wide={wide}
            auto={settings.auto}
            onAuto={(on) => setSettings((x) => ({ ...x, auto: on }))}
          />
        )}
        <SceneView
          model={visitaA.modelo ?? model}
          casa={visitaA.otra ? visitaA.v?.amigo.id : undefined}
          onReady={(s) => {
            scene.current = s;
            s.setTime(clockRef.current / DAY_SECONDS);
            s.speed = settings.speed;
            s.pace = pace;
            s.ligero = settings.ligero;
            s.moodLight = settings.moodLight;
            s.weatherMode = settings.weather;
            s.calm = settings.calm;
            s.forceWeather = forcedWeather;
            s.onTick = (now) => vigia.fotograma(now, vigilarRef.current);
          }}
          onHotspot={onHotspot}
          onEmpty={cierraPanel}
          onHero={(id, at) => {
            setHint(false);
            setBubble(null);
            if (fuera) {
              audio.play('open', 0.4);
              setHojaVisita(null);
              setFichaVisita(`heroe:${id}`);
              return;
            }
            if (esVisita(id)) {
              audio.play('open', 0.4);
              setMiraVisita(id);
              return;
            }
            // El forastero de la tormenta: su oferta.
            if (id === STRANGER_ID) {
              audio.play('open', 0.6);
              setStrangerOpen(true);
              return;
            }
            if (id === MESSENGER_ID) {
              if (knocking) {
                audio.play('open', 0.6);
                setMessengerOpen(true);
              }
              return;
            }
            // El de la pesadilla: se le lleva un trago de la bodega (si queda).
            const nm = gameRef.current.nightmare;
            if (nm && nm.hero === id && !nm.eased && nightmareNow(gameRef.current)) {
              const why = easeIssue(gameRef.current);
              if (why) {
                audio.play('click', 0.5);
                say(why, at);
                return;
              }
              audio.play('splash', 0.5);
              dispatch({ type: 'nightmare' });
              return;
            }
            // Los visitantes cuentan lo que se oye por ahí.
            if (id.startsWith('vis-')) {
              const i = Number(id.split('-')[2]);
              const kind = model.visitors?.kinds[i] ?? 'campesino';
              audio.play('click', 0.5);
              say(
                kind === 'espia'
                  ? t('pantallas.app.forastero_callado_y_la')
                  : t('pantallas.app.visitante_dice', {
                      quien: VISITORS[kind as VisitorKind].name,
                      rumor: RUMORS[(game.day * 7 + i) % RUMORS.length],
                    }),
                at,
              );
              return;
            }
            // Un trabajador no tiene ficha: se abre Tareas con él elegido.
            const w = game.workers.find((x) => x.id === id);
            if (w) {
              audio.play('open', 0.6);
              setCrewFocus(w.id);
              setHeroFilter('trabajadores');
              openPanel('heroes');
              return;
            }
            audio.play('open', 0.6);
            setCard(id);
          }}
          onHover={(label, at) => setHover(label && at ? { label, at } : null)}
          canDrag={(id) => !works.planning && !fuera && canDrag(gameRef.current, id)}
          onDragOver={(id, room, at) => {
            setBubble(null);
            setHint(false);
            const d = room ? planDrop(gameRef.current, id, room) : null;
            setDragTip({
              text: d?.text ?? t('pantallas.app.sueltalo_en_una_sala'),
              ok: !!d?.ok,
              at,
            });
            lastDrop.current = d;
            return d;
          }}
          onArrive={(id, room) => {
            // (En la taberna de otro hay gente con los mismos ids que la tuya.)
            if (fueraRef.current) return;
            // Solo importa si algo espera a que llegue: vestirle, su tarea nueva o un incidente.
            const g = gameRef.current;
            const waits =
              g.crafts?.some((c) => c.wait && c.dress?.hero === id) ||
              g.paints?.some((p) => p.wait && p.painter === id && p.room === room) ||
              [...g.heroes, ...g.workers].some((x) => x.id === id && x.walk !== undefined) ||
              g.incidents?.some((i) => i.coming?.who === id);
            if (waits) dispatch({ type: 'arrived', heroId: id, room });
          }}
          onThiefIn={(id) => {
            // Llega a su sala: con el reloj al día, empieza su plazo (y sale su aviso).
            if (!gameRef.current.incidents?.some((i) => i.id === id && i.entering)) return;
            dispatch({ type: 'tick', to: clockRef.current });
            dispatch({ type: 'thiefIn', id });
          }}
          onRoomDrag={(id) => works.startPick({ kind: 'move', id })}
          onRoomDrop={(at) => {
            const pick = works.pick;
            works.cancelPick();
            // Soltada sobre el cajón, se guarda; en otro sitio sin casilla, vuelve a la suya.
            const box = at && document.elementFromPoint(at.x, at.y)?.closest('.works-to-stash');
            if (box && pick?.kind === 'move') {
              stashDrop.current = at;
              works.work({ type: 'stash', id: pick.id });
              stashDrop.current = null;
            } else if (at) toast(t('pantallas.app.ahi_no_cabe_sueltala'));
          }}
          onDrop={(id, room) => {
            setDragTip(null);
            const d = room ? planDrop(gameRef.current, id, room) : null;
            // En el tutorial, lo que no se deja hacer se explica también al soltar (la escena
            // suelta sin sala lo que no vale: se mira lo último que se dijo al arrastrar).
            const last = lastDrop.current;
            lastDrop.current = null;
            if (!d?.ok) {
              if (last && !last.ok && tutorialOn(gameRef.current)) toast(last.text);
              return;
            }
            for (const a of d.actions) dispatch(a);
            // Un incidente arreglado ya se avisa solo (con lo que ha pasado).
            if (!d.actions.some((a) => a.type === 'incident')) toast(d.text);
            haptic('select');
          }}
        />
        {online && !fuera && (
          <AvisoVisita
            game={game}
            scene={scene}
            mira={miraVisita}
            quieto={!calm || busy || works.planning}
            onMira={setMiraVisita}
          />
        )}
        {fuera && (
          <div class="visita">
            {visitaA.otra && visitaA.v && (
              <>
                <Etiqueta
                  scene={scene}
                  id={VISITANTE}
                  nombre={amigos.nombre}
                  de={visitaA.v.heroe.nombre}
                  escudo={amigos.escudo}
                  color={haloDe(amigos.escudo)}
                />
                {fichaVisita && !hojaVisita && (
                  <FichaVisita
                    game={game}
                    x={visitaA}
                    que={fichaVisita}
                    onClose={() => setFichaVisita('')}
                  />
                )}
                {hojaVisita && (
                  <HojaDeVisita
                    key={hojaVisita}
                    game={game}
                    x={visitaA}
                    hoja={hojaVisita}
                    onDeja={(n) => (propinaVa.current = n)}
                    onClose={() => setHojaVisita(null)}
                  />
                )}
              </>
            )}
            <VeloVisita x={visitaA} />
          </div>
        )}
        {dragTip && (
          <span
            class={`droptip ${dragTip.ok ? 'ok' : 'bad'}`}
            style={{
              left: `${Math.max(124, Math.min(window.innerWidth - 124, dragTip.at.x))}px`,
              top: `${Math.max(110, dragTip.at.y)}px`,
            }}
          >
            {dragTip.text}
          </span>
        )}
        {/* Con el menú de obras abierto, su nombre ya está en el menú. */}
        {hover && !bubble && !dragTip && !(works.planning && works.selected) && (
          <span class="hovertip" style={{ left: `${hover.at.x}px`, top: `${hover.at.y}px` }}>
            {hover.label.split('\n').map((line, i) => (i ? <small key={i}>{line}</small> : line))}
          </span>
        )}
        {bubble && <SpeechBubble bubble={bubble} scene={scene} />}
        {!passing && !dawnOpen && !paying && !expId && !juntos && askExp && doorId && (
          <ExpAskMark
            key={askExp.id}
            exp={askExp}
            room={doorId}
            scene={scene}
            onOpen={() =>
              goTo(deJuntos ? { juntos: { que: 've', id: deJuntos.id } } : { exp: askExp.id })
            }
          />
        )}
        {!passing &&
          !dawnOpen &&
          !paying &&
          incs.map((inc) => (
            <IncidentHelpers key={`h-${inc.id}`} game={game} inc={inc} scene={scene} />
          ))}
        {!passing &&
          !dawnOpen &&
          !paying &&
          incs.map((inc) => (
            <IncidentMark
              key={inc.id}
              game={game}
              inc={inc}
              clock={clock}
              speed={clockPace}
              scene={scene}
              onAct={(act) => {
                if (act.by === 'tocar') audio.play('squeak', 0.5);
                dispatch({ type: 'incident', id: inc.id, act });
              }}
              onAsk={(text, room) => {
                toast(text);
                scene.current?.focus(room);
              }}
            />
          ))}
        {!passing &&
          !dawnOpen &&
          !paying &&
          (model.crafts ?? []).map((c, i, all) => {
            const slot = all.slice(0, i).filter((x) => x.room === c.room).length;
            const aside = incs.some((x) => x.room === c.room);
            if (!c.ready)
              return <CraftMark key={c.id} craft={c} slot={slot} scene={scene} aside={aside} />;
            const type = game.building.rooms.find((r) => r.id === c.room)?.type;
            return (
              <CollectMark
                key={c.id}
                room={c.room}
                scene={scene}
                slot={slot}
                aside={aside}
                label={t('recoger.taller', {
                  taller: t(type ? `recetas.taller.${type}` : 'talleres.el_taller'),
                })}
                onTake={(el) => {
                  haptic('select');
                  // Si era de alguien, vuela hasta él (si se le ve); si no, a la pestaña de Héroes.
                  const trabajo = game.crafts?.find((x) => x.id === c.id);
                  const dueno = trabajo && vuelveA(game, trabajo);
                  const en = dueno && dondeSeVe(dueno.id);
                  collectFx(el, en ?? '[data-tut="tab-heroes"]', 'objeto');
                  dispatch({ type: 'collect', what: 'taller', id: c.id });
                }}
              >
                <BufferImage
                  buf={c.potion ? potionIcon() : itemIcon(c.modelo ?? c.icon, c.rarity)}
                  scale={2}
                />
              </CollectMark>
            );
          })}
        {!passing && !dawnOpen && !paying && tillShows(game) && salonId && (
          <CollectMark
            room={salonId}
            scene={scene}
            count={`+${tillReady(game)}`}
            label={t('recoger.caja', { n: tillReady(game) })}
            onTake={(el) => {
              const n = tillReady(gameRef.current);
              haptic('select');
              collectFx(el, '[data-gold]', 'oro', n, `+${n}`);
              dispatch({ type: 'collect', what: 'caja' });
              toast(t('recoger.caja_hecho', { n }));
            }}
          >
            <Icon name="coin" size={24} />
          </CollectMark>
        )}
        {!passing &&
          !dawnOpen &&
          !paying &&
          queuesShowing(game).map((y) => (
            <CollectMark
              key={`y-${y.room}`}
              room={y.room}
              scene={scene}
              count={y.full ? '!' : `+${y.n}`}
              full={y.full}
              label={t('recoger.sala', { que: y.kind, n: y.n })}
              onTake={(el) => {
                if (y.full) {
                  audio.play('thud', 0.5);
                  toast(t('recoger.lleno', { que: y.kind }));
                  return;
                }
                haptic('select');
                collectFx(
                  el,
                  y.kind === 'food' ? '[data-food]' : '[data-beer]',
                  y.kind === 'food' ? 'pan' : 'jarra',
                  y.n,
                  `+${y.n}`,
                );
                dispatch({ type: 'collect', what: 'sala', id: y.room });
                toast(t('recoger.sala_hecho', { que: y.kind, n: y.n }));
              }}
            >
              <Icon name={y.kind === 'food' ? 'pan' : 'jarra'} size={24} />
            </CollectMark>
          ))}
        {!passing && !dawnOpen && knocking && messengerRoom(game) && (
          <MessengerMark
            messenger={game.messenger!}
            room={messengerRoom(game)!}
            clock={clock}
            speed={clockPace}
            scene={scene}
            onOpen={() => {
              audio.play('open', 0.6);
              setMessengerOpen(true);
            }}
          />
        )}
        {!passing && !dawnOpen && game.rumor && rumorRoom(game) && (
          <RumorMark
            key={game.rumor.id}
            rumor={game.rumor}
            room={rumorRoom(game)!}
            clock={clock}
            speed={clockPace}
            scene={scene}
            onTake={() => {
              audio.play('coin', 0.6);
              dispatch({ type: 'rumor' });
            }}
          />
        )}
        {/* F6: con una nota del tío o del tutorial, ningún otro cartel. */}
        {hint && !notice && !tip && !lesson && !recado && (
          <div class="hint-toast" role="status">
            {t('pantallas.app.arrastra_para_mirar_toca')}
          </div>
        )}
        {notice &&
          (notice.go ? (
            <button
              key={notice.key}
              class="hint-toast notice is-go"
              role="status"
              onClick={() => {
                goTo(notice.go!);
                setNotice(null);
              }}
            >
              {notice.text} <Icon name="avance" size={10} />
            </button>
          ) : (
            <div key={notice.key} class="hint-toast notice" role="status">
              {notice.text}
            </div>
          ))}
        {/* U4: en el móvil, con un panel abierto la escena casi no se ve: sin sus botones. */}
        {(wide || !panel) && (
          <div class="stage-tools">
            {/* En pantallas táctiles se acerca pellizcando: sin − ni +. */}
            <button
              class="btn-icon tool-zoom"
              aria-label={t('pantallas.app.alejar')}
              onClick={() => scene.current?.zoomBy(-1)}
            >
              <Icon name="minus" size={16} />
            </button>
            <button
              class="btn-icon tool-zoom"
              aria-label={t('pantallas.app.acercar')}
              onClick={() => scene.current?.zoomBy(1)}
            >
              <Icon name="plus" size={16} />
            </button>
            <button
              class="btn-icon"
              aria-label={t('pantallas.app.volver_a_la_sala')}
              data-help={t('pantallas.app.vuelve_a_la_sala')}
              onClick={() => scene.current?.home()}
            >
              <Icon name="home" size={16} />
            </button>
            {!settings.tips && !works.planning && (
              <button
                class={`btn-icon ${peekTips ? 'is-on' : ''}`}
                aria-label={t('consejos.pedir')}
                data-help={t('consejos.pedir')}
                onClick={() => setPeekTips(!peekTips)}
              >
                <b class="tool-ask" aria-hidden="true">
                  ?
                </b>
              </button>
            )}
            {works.planning && <GuiaLink a="obras" />}
            {/* En obras manda la cinta (su X cierra): el martillo solo para entrar. */}
            {roomsLive && !works.planning && (
              <button
                class="btn-icon"
                aria-label={t('pantallas.app.modo_obras')}
                data-tut="martillo"
                data-help={t('pantallas.app.modo_obras_marca_los')}
                onClick={() => {
                  if (!worksOpen(works.view)) toast(LOCKED);
                  else {
                    openPanel(null);
                    works.startPlan();
                  }
                }}
              >
                <Icon name="martillo" size={16} />
              </button>
            )}
          </div>
        )}
        {!panel && works.planning && works.selected && !works.pick && scene.current && (
          <RoomMenu
            scene={scene.current}
            game={works.view}
            roomId={works.selected}
            onUpgrade={(id) => works.work({ type: 'upgradeRoom', id })}
            onMove={(id) => works.startPick({ kind: 'move', id })}
            onDemolish={(id) => works.work({ type: 'demolish', id })}
            onStash={(id) => works.work({ type: 'stash', id })}
            onShrink={(id) => works.startPick({ kind: 'shrink', id })}
            onInfo={(id) => {
              setRoomId(id);
              openPanel('sala');
            }}
            onClose={() => works.select(null)}
            bare={obrasOn(game)}
          />
        )}
        {!panel && works.planning && (
          <WorksBar works={works} bare={obrasOn(game)} onMore={() => openPanel('gremio')} />
        )}
        {!panel && works.planning && <WorksDrawer works={works} bare={obrasOn(game)} />}
        {!panel && !works.planning && cardRoom && scene.current && (
          <RoomCard
            scene={scene.current}
            game={game}
            roomId={cardRoom}
            onAct={(a) => {
              audio.play('coin', 0.6);
              dispatch(a);
            }}
            onOpen={(id, as) => {
              setCardRoom(null);
              setAskUp(as ?? null);
              setRoomId(id);
              openPanel('sala');
            }}
            onClose={() => setCardRoom(null)}
            {...(settings.beta ? { onRoble: () => openRoble() } : {})}
          />
        )}
        {/* Con una nota de Fausto abierta, sin consejo debajo (se montaban). */}
        {!panel &&
          !game.over &&
          !works.pick &&
          !works.planning &&
          !passing &&
          !cardRoom &&
          !tip &&
          !recado &&
          !lesson && (
            <NextStep
              steps={steps}
              muted={!settings.tips}
              peek={peekTips}
              onGo={(st) => {
                setPeekTips(false);
                goTo(st.go);
              }}
              onMute={() => {
                setSettings({ ...settings, tips: false });
                toast(t('consejos.silenciados'));
              }}
              onUnmute={() => {
                setPeekTips(false);
                setSettings({ ...settings, tips: true });
              }}
              onClosePeek={() => setPeekTips(false)}
            />
          )}
        {!wide &&
          !panel &&
          !game.over &&
          !works.pick &&
          !works.planning &&
          // En el asalto en directo con la cara nueva, el aviso de la cámara va ahí.
          !(raidLive && settings.beta) &&
          dayBar}
        {panel === 'tablon' && (
          <Panel
            title={t('pantallas.app.tablon_de_encargos')}
            guia="tablon"
            onClose={() => openPanel(null)}
            variant="cork"
            luego
          >
            <HistoryButton game={game} onClick={() => openHistory('tablon')} />
            <TablonPanel
              game={game}
              quests={game.quests.filter((q) => !q.guarida)}
              seeAll={game.fac.mapas >= 2}
              onOpen={(id) => {
                audio.play('open');
                setQuestId(id);
              }}
              onSend={(id, ids) => send(id, ids, false, true)}
              onHero={(id) => setCard(id)}
            />
          </Panel>
        )}
        {panel === 'heroes' && (
          <Panel
            title={t('pantallas.app.heroes_y_personal')}
            guia={GUIA_HEROES[heroFilter]}
            onClose={() => openPanel(null)}
          >
            <HeroesPanel
              game={game}
              focus={crewFocus}
              onRoble={() => openRoble()}
              filter={heroFilter}
              setFilter={setHeroFilter}
              onOpen={(id) => setCard(id)}
              onHire={hire}
              onHireWorker={hireWorker}
              onAd={(trade) => {
                dispatch({ type: 'ad', trade });
                audio.play(trade ? 'select' : 'close');
              }}
              onReject={(id) => {
                audio.play('close');
                dispatch({ type: 'reject', id });
              }}
              onFireWorker={(id) => {
                const w = game.workers.find((x) => x.id === id);
                dispatch({ type: 'fireWorker', id });
                audio.play('close');
                if (w) toast(t('pantallas.app.recoge_sus_cosas_y_2', { nombre: w.name }));
              }}
              onTask={setTask}
              onBeds={(type) => {
                obrasDe(game.building.rooms.find((r) => r.type === type));
              }}
              equipo={
                <ArconPanel
                  game={game}
                  tab={arconTab}
                  onTab={setArconTab}
                  onSellTrophy={sellTrophy}
                  {...piezas}
                />
              }
            />
          </Panel>
        )}
        {panel === 'palomar' && settings.beta && !recado && (
          <PalomarPanel
            scene={scene}
            game={game}
            pestana={planta}
            hoja={nido}
            onPestana={(p) => {
              audio.play('select', 0.5);
              setPlanta(p);
              // (Desde un amigo abierto, tocar un cartel lo cierra.)
              setNido('');
              miraTorre(p);
            }}
            onHoja={(h) => {
              audio.play('select', 0.5);
              setNido(h);
            }}
            onAct={actPalomar}
            onDuelo={duelo}
            onJuntos={(juntos) => goTo({ juntos })}
            onVisita={(amigo, h) => {
              openPanel(null);
              scene.current?.focus('palomar:nidos');
              visitaA.empieza(amigo, h);
            }}
            onAbre={(x) => {
              visitas.abreRegalo(x);
              dispatch({ type: 'regaloAbre', r: x.r });
              if (x.r.k !== 'ronda') {
                audio.play('coin');
                toast(t(`visitas.regalo.a_${x.r.k}`, { que: nombreRegalo(x.r) }));
                return;
              }
              const van = brindan(game).map((h) => h.id);
              openPanel(null);
              scene.current?.focus('barra');
              scene.current?.cheer('barra', van);
              toast(
                t('visitas.regalo.brindis', {
                  amigo: nombreDe(x),
                  n: van.length,
                  moral: RONDA_MORAL,
                }),
              );
            }}
            onClose={() => openPanel(null)}
          />
        )}
        {panel === 'sala' && roomId && (
          <Panel
            title={
              ROOMS[works.view.building.rooms.find((r) => r.id === roomId)?.type ?? 'salon'].name
            }
            half
            guia={
              works.planning
                ? 'obrasSala'
                : enlaceDeSala(
                    game.building.rooms.find((r) => r.id === roomId)?.type ?? 'salon',
                    !!settings.beta,
                  )
            }
            onClose={() => openPanel(null)}
          >
            <RoomPanel
              key={roomId}
              game={works.view}
              roomId={roomId}
              askUpgrade={askUp === 'mejorar'}
              startTab={askUp === 'crear' ? 'crear' : undefined}
              onUpgrade={(id) =>
                works.planning
                  ? works.work({ type: 'upgradeRoom', id }) && openPanel(null)
                  : upgradeRoom(id)
              }
              onLink={roomLink}
              onGrow={() => obrasDe({ id: roomId })}
              piezas={works.planning ? undefined : piezas}
              onTask={works.planning ? undefined : setTask}
              onOpen={(id) => setCard(id)}
              onTint={
                works.planning || !settings.tester
                  ? undefined
                  : (id, tint) => dispatch({ type: 'tint', id, tint })
              }
              onAct={works.planning ? undefined : dispatch}
              onRoble={works.planning || !settings.beta ? undefined : () => openRoble()}
              onPreview={works.planning ? undefined : (id, t) => scene.current?.previewTint(id, t)}
              onDecor={
                works.planning
                  ? undefined
                  : (id, on) => {
                      dispatch({ type: 'decor', id, on });
                      audio.play(on ? 'build' : 'close');
                      if (on) toast(t('pantallas.app.ya_luce_en_el', { nombre: DECOR[id].name }));
                    }
              }
              onFeast={() => {
                dispatch({ type: 'feast' });
                audio.fanfare();
                toast(t('pantallas.app.fiesta_montada_banderines_musica'));
              }}
            />
          </Panel>
        )}
        {panel === 'gremio' && (
          <Panel
            guia={gremioSalas ? 'casa' : 'objetivos'}
            title={gremioSalas ? t('pantallas.app.las_salas') : t('pantallas.app.el_gremio')}
            back={
              gremioSalas
                ? { label: t('pantallas.app.el_gremio'), onBack: () => setGremioSalas(false) }
                : undefined
            }
            onClose={() => openPanel(null)}
          >
            <GremioPanel
              salas={gremioSalas}
              onSalas={setGremioSalas}
              game={works.view}
              focus={focusFac}
              onUpgrade={(k) =>
                works.planning ? works.work({ type: 'upgrade', fac: k }) : upgrade(k)
              }
              obras={
                roomsLive ? (
                  <ObrasPanel
                    game={works.view}
                    planning={works.planning}
                    onRoom={(id) => {
                      setRoomId(id);
                      openPanel('sala');
                      scene.current?.focus(id);
                    }}
                    onPlan={() => {
                      works.startPlan();
                      openPanel(null);
                    }}
                  />
                ) : undefined
              }
              onLibro={() => openPanel('libro')}
              onGuia={() => setGuiaOpen(true)}
              onBestiario={abreFicha}
              onTaberna={() => openPanel('casa')}
              onPayDebt={() => {
                // Merlo cobra (con su sello) y, al cerrar, la carta de «El gremio es tuyo».
                dispatch({ type: 'payDebt' });
                clearScreen();
                payThen.current = null;
                setPaying(true);
                setTimeout(() => audio.fanfare(), 60);
              }}
              adornosLocked={tutorialOn(game) ? t('tutorial.candado') : undefined}
              onLocked={(why) => {
                audio.play('thud', 0.4);
                toast(why);
              }}
            />
          </Panel>
        )}
        {panel === 'casa' && (
          <Panel
            title={t('pantallas.app.adornos')}
            low={gardenView}
            back={{ label: t('pantallas.app.el_gremio'), onBack: () => openPanel('gremio') }}
            onClose={() => openPanel(null)}
          >
            <TabernaPanel
              game={game}
              has={has}
              onCustom={(patch) => {
                dispatch({ type: 'custom', patch });
                audio.play('click');
              }}
              onDog={() => {
                dispatch({ type: 'buyDog' });
                audio.play('coin');
                toast(t('pantallas.app.tizon_ya_duerme_junto'));
              }}
              onLook={(patch) => dispatch({ type: 'facadeLook', patch })}
              onGarden={(patch) => dispatch({ type: 'gardenLook', patch })}
              onGardenWorks={() => {
                openPanel(null);
                works.startPlan();
                works.startPick({ kind: 'garden', piece: 'fuente' });
              }}
              onGardenView={(on) => {
                setGardenView(on);
                // El panel baja: el jardín, en lo que queda libre por encima (ver `setCover`).
                if (on) scene.current?.focus('jardin');
              }}
              onFacade={(id) => {
                dispatch({ type: 'facade', id });
                audio.play('build');
                toast(t('pantallas.app.ya_se_ven_desde', { nombre: FACADE[id].name }));
              }}
              onRaven={() => {
                dispatch({ type: 'buyRaven' });
                audio.play('coin');
                toast(t('pantallas.app.carbon_se_posa_en'));
              }}
            />
          </Panel>
        )}
        {panel === 'libro' && (
          <Panel
            title={t('pantallas.app.libro_de_hazanas')}
            guia="objetivos"
            back={{ label: t('pantallas.app.el_gremio'), onBack: () => openPanel('gremio') }}
            onClose={() => openPanel(null)}
            luego
          >
            <LibroPanel game={game} records={records} onHistory={() => openHistory('libro')} />
          </Panel>
        )}
        {panel === 'bestiario' && (
          <Panel
            title={t('bestiario.titulo')}
            guia="tipos"
            back={{ label: t('pantallas.app.el_gremio'), onBack: () => openPanel('gremio') }}
            onClose={() => openPanel(null)}
            luego
          >
            <BestiaryPanel game={game} calm={settings.calm} pick={ficha} onPick={setFicha} />
          </Panel>
        )}
        {panel === 'historial' && (
          <Panel
            title={t('pantallas.app.historial_de_encargos')}
            back={{
              label: histFrom === 'libro' ? t('pantallas.app.libro') : t('pantallas.app.tablon'),
              onBack: () => openPanel(histFrom),
            }}
            onClose={() => openPanel(null)}
            luego
          >
            <HistoryPanel
              game={game}
              onTrip={(id) => {
                audio.play('open');
                setTripId(id);
              }}
              onReport={openReport}
            />
          </Panel>
        )}
        {panel === 'fuera' && (
          <Panel
            title={t(mapWorld ? 'pantallas.app.mas_alla' : 'pantallas.app.la_comarca')}
            guia="expediciones"
            full
            onClose={() => openPanel(null)}
          >
            <MapPanel
              game={game}
              onWorld={setMapWorld}
              onHero={(id) => setCard(id)}
              onTrip={(id) => {
                audio.play('open');
                setTripId(id);
              }}
              onJuntos={(id) => goTo({ juntos: { que: 've', id } })}
              onExpedition={(id, heading) => {
                audio.play('open');
                setExpStart(heading);
                setExpId(id ?? 'nueva');
              }}
              onQuest={(id) => {
                audio.play('open');
                setQuestId(id);
              }}
              onVisita={visita}
              onBanda={abreFicha}
            />
          </Panel>
        )}
        {openQuest && (
          <QuestSheet
            key={openQuest.id}
            game={game}
            quest={openQuest}
            onClose={() => setQuestId(null)}
            from={underTitle}
            onCloseAll={underTitle ? () => openPanel(null) : undefined}
            onQuitar={
              descartable(openQuest) && !openQuest.guarida
                ? () => {
                    audio.play('close');
                    setQuestId(null);
                    dispatch({ type: 'descartar', id: openQuest.id });
                  }
                : undefined
            }
            onSend={(ids, unguard) => send(openQuest.id, ids, unguard, false)}
          />
        )}
        {expIntro && (
          <ExpIntro
            onDone={(toMap) => {
              setExpIntro(false);
              dispatch({ type: 'tip', id: 'expediciones' });
              if (toMap && panel !== 'fuera') openPanel('fuera');
            }}
          />
        )}
        {bye && !busy && (
          <button class="exp-bye" onClick={() => endBye(bye)}>
            {t('expediciones.salida.saltar')}
          </button>
        )}
        {expId === 'nueva' && (
          <ExpeditionSheet
            game={game}
            start={expStart}
            onClose={() => setExpId(null)}
            onSend={sendExpedition}
            onDrink={(heroId) => {
              audio.play('glint');
              dispatch({ type: 'drink', heroId });
            }}
          />
        )}
        {openExp && (
          <ExpeditionView
            key={openExp.id}
            game={game}
            exp={openExp}
            reloj={clockPace}
            onClose={() => setExpId(null)}
            onHero={(id) => setCard(id)}
            onBack={() => {
              audio.play('select');
              dispatch({ type: 'expBack', id: openExp.id });
            }}
            onOn={() => {
              audio.play('select');
              dispatch({ type: 'expOn', id: openExp.id });
            }}
            onChoose={(option) => {
              audio.play('select');
              const before = gameRef.current;
              // «Jugar» (con Beta, T4.3): la pelea que espera, en directo; al acabar, sus órdenes
              // van al núcleo y se resuelve con ellas.
              if (option === 'pelear' && juegaExp(before, openExp.id)) return;
              const next = dispatch({ type: 'expChoose', id: openExp.id, option });
              // Lo elegido acaba en una pelea que no se esperaban: se juega al momento.
              const sale = next.expeditions?.find((x) => x.id === openExp.id)?.pending;
              if (sale?.sorpresa && juegaExp(next, openExp.id, true)) return;
              // Si eligen pelear, la pelea se ve ya (la última del diario, si es de ahora).
              const e = next.expeditions?.find((x) => x.id === openExp.id);
              const last = e?.log.at(-1)?.fight ?? e?.log.at(-2)?.fight;
              const fresh = next !== before && last && e && e.log.at(-1)!.h === e.hours;
              // «Que peleen solos»: sin abrirla (queda en el diario con «Ver la pelea»).
              if (fresh && last && option !== 'solos') setWatching({ fight: last, dawn: false });
            }}
            onMute={(on) => dispatch({ type: 'expMute', id: openExp.id, on })}
            onDrink={(heroId) => {
              audio.play('glint');
              dispatch({ type: 'drink', heroId, expId: openExp.id });
            }}
            onWatch={(fight) => {
              audio.play('open');
              setWatching({ fight, dawn: false });
            }}
          />
        )}
        {settings.beta && juntos && (
          <>
            {juntos.que === 've' && juntosM?.viaje && (
              <VisorJuntos
                key={juntosM.id}
                m={juntosM}
                game={game}
                onHero={(id) => setCard(id)}
                onClose={() => setJuntos(null)}
                onWatch={(fight, casa) => {
                  audio.play('open');
                  setWatching({ fight, dawn: false, casa });
                }}
              />
            )}
            {juntos.que === 'prepara' && (
              <HojaInvita
                game={game}
                {...(juntos.amigo ? { amigo: juntos.amigo } : {})}
                onClose={() => setJuntos(null)}
                onAbierta={(id) => setJuntos({ que: 'une', id })}
                onFallo={() => {
                  audio.play('thud');
                  toast(t('compartida.aviso.fallo'));
                  setJuntos(null);
                }}
              />
            )}
            {juntos.que === 'tarde' && (
              <HojaTarde
                key={juntos.id}
                game={game}
                id={juntos.id}
                onOtra={(amigo) => setJuntos({ que: 'prepara', amigo })}
                onClose={() => setJuntos(null)}
              />
            )}
            {juntos.que === 'une' && juntosM && !juntosM.vista.va && (
              <HojaMesa
                key={juntosM.id}
                game={game}
                m={juntosM}
                onSale={(c) => dispatch({ type: 'compartidaSale', c })}
                onClose={() => setJuntos(null)}
              />
            )}
          </>
        )}
        {openTrip && (
          <TripSheet
            key={openTrip.id}
            game={game}
            mission={openTrip}
            onClose={() => setTripId(null)}
            onHero={(id) => setCard(id)}
            onReport={(id) => {
              setTripId(null);
              setReportId(id);
            }}
            onBoss={(watch) => {
              setTripId(null);
              facBoss(openTrip.id, watch);
            }}
          />
        )}
        {report && (
          <Letter
            report={report}
            heroes={game.heroes}
            seal={customOf(game)}
            onClose={() => {
              setReportId(null);
              if (report.vet && !gameRef.current.tips?.includes('expediciones')) setExpIntro(true);
            }}
            onQuest={cartaQuest ? () => goTo({ quest: cartaQuest.id }) : undefined}
            onVisita={
              report.guarida && visitable(game, report.guarida)
                ? () => {
                    setReportId(null);
                    visita(report.guarida!);
                  }
                : undefined
            }
            onCalla={
              cartaQuest && esRecordatorio(report)
                ? () => {
                    dispatch({ type: 'callaHistoria', id: historiaDe(report)!.id });
                    toast(t('pantallas.letter.callada'));
                  }
                : undefined
            }
            onWatch={
              report.fight ? () => setWatching({ fight: report.fight!, dawn: false }) : undefined
            }
            onWatchFight={(fight) => {
              audio.play('open');
              setWatching({ fight, dawn: false });
            }}
          />
        )}
        {roble && settings.beta && (
          <RobleVentana
            // Otra entrada, otra ventana (la clase y el nodo elegidos son de esta).
            key={`${roble.cls}.${roble.nodo ?? ''}.${roble.vuelve?.heroId ?? ''}`}
            game={game}
            entrada={roble}
            onAct={(a) => {
              const before = gameRef.current;
              if (dispatch(a) === before) return;
              audio.play(
                a.type === 'robleInvestiga'
                  ? 'coin'
                  : a.type === 'robleQuita'
                    ? 'deselect'
                    : 'select',
              );
            }}
            onVolver={backFromRoble}
            onSala={() => {
              const sala = salaRoble(gameRef.current);
              setRoble(null);
              if (sala) goTo({ room: sala.id });
            }}
            onIr={(g) => {
              setRoble(null);
              goTo(g);
            }}
            onClose={closeRoble}
          />
        )}
        {cardHero && (
          <HeroCard
            key={cardHero.id}
            game={game}
            hero={cardHero}
            candidate={cardIsCandidate}
            onClose={() => setCard(null)}
            from={underTitle}
            onCloseAll={underTitle ? () => openPanel(null) : undefined}
            onHire={() => hire(cardHero.id)}
            onReject={() => {
              audio.play('close');
              dispatch({ type: 'reject', id: cardHero.id });
              setCard(null);
            }}
            onFire={() => fire(cardHero.id)}
            onAnswer={(yes) => dispatch({ type: 'answer', id: cardHero.id, yes })}
            onPayOwed={() => dispatch({ type: 'payOwed', id: cardHero.id })}
            onDrink={() => dispatch({ type: 'drink', heroId: cardHero.id })}
            onTask={works.planning ? undefined : (task) => setTask(cardHero.id, task)}
            onRename={(name) => dispatch({ type: 'renameHero', id: cardHero.id, name })}
            onKit={(kit) => dispatch({ type: 'heroKit', id: cardHero.id, kit })}
            onGesta={(rasgo, quita) => dispatch({ type: 'gesta', id: cardHero.id, rasgo, quita })}
            {...(settings.beta
              ? {
                  onArbol: ({ ranura, ...x }) =>
                    openRoble({
                      cls: cardHero.cls,
                      ...x,
                      vuelve: { heroId: cardHero.id, ranura },
                    }),
                }
              : {})}
            {...(cardHabs?.heroId === cardHero.id ? { habs: cardHabs } : {})}
            onDressAt={(room, dress) => {
              dispatch({ type: 'dressAt', room, heroId: cardHero.id, dress });
              audio.play('select');
            }}
            onDress={
              settings.tester
                ? (dress) => dispatch({ type: 'dress', heroId: cardHero.id, dress })
                : undefined
            }
            onFollow={(on) => scene.current?.follow(on ? cardHero.id : null)}
            onEquip={(itemId) => {
              const it = game.inventory.find((x) => x.id === itemId);
              const fuera = it && sueltaEscudo(cardHero, it);
              dispatch({ type: 'equip', heroId: cardHero.id, itemId });
              audio.play('select');
              if (fuera)
                toast(
                  t('ficha.arma.escudo_fuera', {
                    nombre: cardHero.name.split(' ')[0]!,
                    escudo: itemName(fuera),
                  }),
                );
            }}
            onSuArma={() => {
              dispatch({ type: 'suArma', heroId: cardHero.id });
              audio.play('select');
            }}
            onUnequip={(slot) => {
              dispatch({ type: 'unequip', heroId: cardHero.id, slot });
              audio.play('deselect');
            }}
            onLocate={() => {
              setCard(null);
              setPanel(null);
              if (!scene.current?.focusHero(cardHero.id))
                say(
                  cardHero.status === 'mision'
                    ? t('pantallas.app.esta_de_mision_vuelve', {
                        nombre: cardHero.name,
                        dawn_in: dawnIn(cardHero.days),
                      })
                    : t('pantallas.app.no_esta_en_la', { nombre: cardHero.name }),
                  { x: 160, y: 120 },
                );
            }}
          />
        )}
        {game.short && screen === 'game' && !passing && !game.over && (
          <PayShort
            game={game}
            onSell={(id) => {
              dispatch({ type: 'sell', itemId: id });
              audio.play('coin');
            }}
            onPay={() => paidShort({ type: 'payShort' })}
            onAd={watchAd}
            onGiveUp={() => {
              payThen.current = null;
              dispatch({ type: 'giveUp' });
              audio.play('thud');
            }}
          />
        )}
        {adOn && (
          <FakeAd
            onDone={() => {
              setAdOn(false);
              paidShort({ type: 'adPay' });
            }}
          />
        )}
        {paying && screen === 'game' && game.payday && (
          <PayDay
            game={game}
            onClose={() => {
              setPaying(false);
              audio.play('close');
              payThen.current?.();
              payThen.current = null;
            }}
          />
        )}
        {dawnOpen && screen === 'game' && letterDue(game) && (
          <IntroLetter
            onOpen={() => {
              audio.play('open');
              dispatch({ type: 'tutorial', op: 'carta' });
              closeDawn();
              // Entrada: de fuera, a la izquierda, hasta el salón; luego el cuaderno.
              const salon = game.building.rooms.find((r) => r.type === 'salon');
              if (salon) scene.current?.travelIn(salon.id);
              setIntroHold(true);
              setTimeout(() => setIntroHold(false), 3500);
            }}
          />
        )}
        {dawnOpen && screen === 'game' && !letterDue(game) && (
          <Dawn
            day={game.day}
            away={awayDays || undefined}
            name={customOf(game).name}
            flavor={tx(game.flavor)}
            events={game.dawn}
            unread={unread}
            all={settings.dawnAll || settings.calm}
            onAlways={() => {
              setSettings((s) => ({ ...s, dawnAll: true }));
              toast(t('pantallas.app.hecho_la_carta_del'));
            }}
            onClose={() => closeDawn()}
            onMail={() => {
              closeDawn();
              setBell('informes');
            }}
            {...(gaceta
              ? {
                  onGaceta: () => {
                    closeDawn();
                    openPalomar('posta');
                  },
                }
              : {})}
          />
        )}
        {/* Con algo abierto, el botón del parte espera (no tapa el panel). */}
        {screen === 'game' && dawnChip === game.day && !dawnOpen && !passing && !busy && (
          <button
            class={`dawn-chip ${game.dawn.some((e) => e.k === 'bad') ? 'is-bad' : ''}`}
            aria-label={t('pantallas.app.amanece_el_dia_ver', { dia: game.day })}
            onClick={() => {
              audio.play('open');
              fromChip.current = true;
              setDawnChip(null);
              setDawnOpen(true);
            }}
          >
            <Icon name="letter" size={14} />
            <span>
              {t('pantallas.app.dia', { dia: game.day })} <b>{t('pantallas.app.ver_el_parte')}</b>
              {game.dawn.length > 0 && <small> ({game.dawn.length})</small>}
            </span>
          </button>
        )}
        {screen === 'game' &&
          !dawnOpen &&
          !paying &&
          !passing &&
          !busy &&
          game.opening &&
          !game.opening.seen && (
            <Opening
              arrival={game.opening}
              rooms={roomsLive}
              best={prevBest}
              onOpen={() => {
                audio.play('dawn');
                dispatch({ type: 'ackOpening' });
                scene.current?.cheer('barra');
                toast(t('pantallas.app.abre_sus_puertas_al', { nombre: customOf(game).name }));
              }}
            />
          )}
        {pendingEvent === null && naming && (
          <NameTavern
            onName={(name) => {
              dispatch({ type: 'custom', patch: { name } });
              audio.play('coin');
              toast(t('pantallas.app.letrero_nuevo_en_la'));
            }}
            onLater={() => dispatch({ type: 'nameAsked' })}
          />
        )}
        {news && (
          <NewsSlides
            // Uno nuevo por aviso: si quedan varios por ver, el siguiente empieza en su primera
            // diapositiva (con la del anterior, más allá de las suyas, se rompía y no se cerraba).
            key={news}
            id={news}
            onEntrena={() => {
              leeAviso(news);
              entrena();
            }}
            onClose={(guide) => {
              audio.play('close');
              leeAviso(news);
              if (guide) setNewsGuide(guide);
            }}
          />
        )}
        {newsGuide && (
          <GuideCards
            guide={newsGuide}
            onClose={() => setNewsGuide(null)}
            onEntrena={() => {
              setNewsGuide(null);
              entrena();
            }}
          />
        )}
        {game.over && !dawnOpen && screen === 'game' && <GameOver game={game} onNew={restart} />}
      </div>
      {/* En el modo obras, la cinta manda: sin pestañas, más escena. */}
      {!wide ? (
        raidLive && settings.beta ? (
          // El asalto en directo: sus mandos, en una fila baja en lugar de las pestañas.
          <RaidTira
            scene={scene}
            auto={settings.auto}
            onAuto={(on) => setSettings((x) => ({ ...x, auto: on }))}
          />
        ) : (
          tabBar
        )
      ) : (
        // (En el asalto, los mandos van en la escena: la columna no hace falta.)
        !(raidLive && settings.beta) &&
        !works.planning && (
          // En PC (U6), la columna de la izquierda entera: pestañas con su nombre, quién está
          // fuera y, abajo del todo, el reloj (que así no tapa el sótano).
          <aside class="side">
            {tabBar}
            {!visitaA.otra && <AwayList game={game} onGo={goTo} />}
            {!game.over && !visitaA.otra && !works.pick && dayBar}
          </aside>
        )
      )}
      {raiding && !(raidLive && settings.beta) && (
        <div class="raid-banner" role="status">
          <b>{t('pantallas.app.asalto_a_la_taberna')}</b>
          <button class="btn btn-wood" onClick={() => scene.current?.skipRaid()}>
            {raidLive ? t('pantallas.app.que_se_las_apanen') : t('pantallas.app.saltar')}
          </button>
        </div>
      )}
      {raidLive && !settings.beta && <RaidCrewViejo game={game} scene={scene} />}
      {bossCall && callReport?.fight && (
        <BossCall
          fight={callReport.fight}
          who={tx(callReport.who)}
          onWatch={() => {
            setBossCall(null);
            audio.play('horn');
            setWatching({ fight: callReport.fight!, dawn: true });
          }}
          onLater={() => {
            setBossCall(null);
            setDawnChip(game.day);
          }}
        />
      )}
      {waitMission && bossOf(waitMission.quest) && !busy && (
        <BossWait
          boss={bossOf(waitMission.quest)!}
          quest={waitMission.quest}
          place={waitMission.quest.place}
          who={listNames(
            waitMission.heroIds.map((id) => game.heroes.find((h) => h.id === id)?.name ?? '?'),
          )}
          many={waitMission.heroIds.length > 1}
          onWatch={() => facBoss(waitMission.id, true)}
          onAuto={() => facBoss(waitMission.id, false)}
          onLater={() => setBossWait(null)}
        />
      )}
      {watching &&
        (expOf(watching.fight) || watching.fight.quest) &&
        !watching.play &&
        !watching.playExp &&
        !watching.prueba &&
        !settings.beta && (
          <ExpFightReplayViejo game={game} fight={watching.fight} onClose={closeWatch} />
        )}
      {watching?.entreno && <Entreno onSal={closeWatch} />}
      {watching &&
        !watching.entreno &&
        // Con Beta, «Ver la pelea» de una expedición o de un encargo va también a la pelea de los
        // jefes (la de en directo, como repetición): con las líneas, los gestos y lo demás nuevo.
        (settings.beta ||
          !(
            (expOf(watching.fight) || watching.fight.quest) &&
            !watching.play &&
            !watching.playExp &&
            !watching.prueba
          )) && (
          <FightPick
            onGesta={(id, rasgo, quita) => dispatch({ type: 'gesta', id, rasgo, quita })}
            beta={settings.beta}
            fight={
              // Las de expedición guardadas sin `exp` (de antes): se saca de dónde fue.
              watching.fight.exp || !expOf(watching.fight)
                ? watching.fight
                : { ...watching.fight, exp: expOf(watching.fight)! }
            }
            game={watching.casa ?? game}
            onClose={closeWatch}
            sorpresa={watching.sorpresa}
            buscada={watching.buscada}
            auto={settings.auto}
            onAuto={(on) => setSettings((x) => ({ ...x, auto: on }))}
            onResult={
              watching.play
                ? (orders) => dispatch({ type: 'boss', id: watching.play!, orders })
                : watching.playExp
                  ? (orders) =>
                      dispatch({
                        type: 'expChoose',
                        id: watching.playExp!,
                        option: 'pelear',
                        orders,
                      })
                  : watching.prueba
                    ? () => {}
                    : undefined
            }
          />
        )}
      {joiner && (
        // La ficha de candidato (números y rasgos, el oculto sin saberse), que pide respuesta.
        <HeroCard
          key={joiner.id}
          game={game}
          hero={joiner}
          candidate
          joined
          onClose={() => {}}
          onHire={() => {
            const why = canHire(game, joiner.id);
            if (why) return toast(why);
            dispatch({ type: 'joiner', id: joiner.id, op: 'hire' });
            audio.play('coin');
            toast(t('pantallas.app.se_une_al_gremio', { nombre: joiner.name }));
            setTimeout(() => scene.current?.focusHero(joiner.id), 60);
          }}
          onBar={() => {
            dispatch({ type: 'joiner', id: joiner.id, op: 'bar' });
            audio.play('close');
          }}
          onReject={() => {
            dispatch({ type: 'joiner', id: joiner.id, op: 'bye' });
            audio.play('close');
          }}
          onFire={() => {}}
          onLocate={() => {}}
          onAnswer={() => {}}
          onPayOwed={() => {}}
          onEquip={() => {}}
          onUnequip={() => {}}
        />
      )}
      {strangerOpen && game.stranger && !game.over && (
        <StrangerCard
          game={game}
          onAnswer={(id) => {
            dispatch({ type: 'stranger', heroId: id });
            audio.play(id ? 'cheer' : 'close');
            setStrangerOpen(false);
          }}
          onClose={() => setStrangerOpen(false)}
        />
      )}
      {messengerOpen && knocking && !game.over && (
        <MessengerCard
          game={game}
          onAnswer={(accept) => {
            dispatch({ type: 'messenger', accept });
            audio.play(accept ? 'coin' : 'close');
            setMessengerOpen(false);
          }}
          onClose={() => setMessengerOpen(false)}
        />
      )}
      {premio && (
        <PremioRango
          key={premio.piezas[0]?.id}
          game={game}
          premio={premio}
          onElige={(i) => {
            const it = premio.piezas[i]!;
            dispatch({ type: 'premioRango', index: i });
            audio.play('cheer');
            toast(t('rangos.premio.al_arcon', { objeto: it.name }));
          }}
        />
      )}
      {pendingEvent && (
        <EventCard
          game={game}
          event={pendingEvent}
          onChoose={(i) => {
            const next = dispatch({ type: 'choose', index: i });
            audio.play(i === 0 ? 'coin' : 'close');
            if (next.lastChoice) toast(tx(next.lastChoice));
          }}
        />
      )}
      {lesson && lessonFocus && (
        <TutorialFocus
          focus={lessonFocus}
          scene={scene}
          onSpot={(y, closing) => {
            setSpotY(y);
            setSpotClose(closing);
          }}
        />
      )}
      {lesson && (
        <TutorialNote
          game={game}
          step={lesson}
          ready={
            !lessonFocus?.note || lessonFocus.targets[0] !== '.gremio-goals' || panel === 'gremio'
          }
          up={!docked && !lessonFocus?.note && spotY !== null && spotY > innerHeight * 0.5}
          docked={docked}
          closing={!!lessonFocus && spotClose}
          onOk={() => {
            audio.play('close');
            dispatch({ type: 'tutorial', op: 'ok' });
          }}
          onSkipTime={(to) => endDay(to)}
          onSkipAll={() => {
            dispatch({ type: 'tutorial', op: 'saltar' });
            toast(t('guias.ui.recuerda'));
          }}
        />
      )}
      {tip && (
        <UncleNote
          tip={tip}
          onOk={() => {
            audio.play('close');
            dispatch({ type: 'tip', id: tip.id });
          }}
          onReto={() => duelo({ que: 'primero' })}
          onOff={() => dispatch({ type: 'tip', id: '*' })}
        />
      )}
      {campoOpen && settings.beta && !watching && (
        <CampoPruebas
          guardado={hasGame || screen === 'game'}
          asalto={screen === 'game' && !!scene.current && !raidLive}
          auto={settings.auto}
          onAuto={(on) => setSettings((x) => ({ ...x, auto: on }))}
          onPelea={pruebaMontada}
          onAsalto={pruebaAsalto}
          onClose={() => setCampoOpen(false)}
        />
      )}
      {/* A medio asalto o viendo una pelea, espera a que acabe. */}
      {settings.beta && !dueloOpen && !raidLive && !watching && (
        <RetoLlega
          flota
          onAcepta={(r) => {
            setReto(r);
            duelo(null);
          }}
        />
      )}
      {screen === 'game' &&
        panel !== 'palomar' &&
        !works.planning &&
        !dueloOpen &&
        !fuera &&
        !raidLive &&
        !watching && (
          <AvisoAmistad
            online={online}
            beta={settings.beta}
            onVer={() => openPalomar('nidos', ANADE)}
            onDuelo={duelo}
            game={game}
            onJuntos={juntos ? null : (x) => goTo({ juntos: x })}
          />
        )}
      {dueloOpen && settings.beta && (
        <div class="duelo-pantalla">
          <DueloApp
            nombre={deLaCasa}
            casa={conPartida ? game : undefined}
            juego={conPartida ? game : null}
            onSalir={() => {
              setDueloOpen(false);
              // Tras el primer reto (jugado), a los nidos: con los amigos es igual.
              if (pide?.que === 'primero' && !recado) {
                openPalomar('nidos');
                toast(t('palomar.primero.luego', { n: amigos.lista.length }));
              }
              setReto(null);
              setPide(null);
            }}
            reto={reto}
            pide={pide}
            onRecado={online && screen === 'game' ? setRecado : undefined}
          />
        </div>
      )}
      {screen === 'title' && !watching?.prueba && !campoOpen && !dueloOpen && (
        <Title
          saved={hasGame ? game : null}
          onContinue={sigue}
          onNew={restart}
          onSaves={() => setSaveMenu(true)}
          onSettings={() => setSettingsOpen(true)}
          onCampo={() => setCampoOpen(true)}
          onDuelo={settings.tester ? () => duelo(null) : undefined}
          onAmigos={
            online
              ? () => {
                  sigue();
                  openPalomar();
                }
              : undefined
          }
          onRapido={online ? () => duelo({ que: 'rapido' }) : undefined}
          beta={settings.beta}
          onBeta={() => setSettings({ ...settings, beta: !settings.beta })}
        />
      )}
      {screen === 'splash' && <Splash ready={ready} onDone={() => setScreen('title')} />}
      {settings.tester && settings.perf && <PerfMeter scene={scene} />}
      {proponLigero && (
        <div class="card-backdrop confirm-backdrop">
          <article
            class="herocard confirm-card"
            role="alertdialog"
            aria-label={t('pantallas.ligero.titulo')}
          >
            <h3>{t('pantallas.ligero.titulo')}</h3>
            <p>{t('pantallas.ligero.texto')}</p>
            <p class="row-sub">{t('pantallas.ligero.donde')}</p>
            <div class="herocard-actions">
              <button
                class="btn btn-gold"
                onClick={() => setSettings((x) => ({ ...x, ligero: true, ligeroVisto: true }))}
              >
                {t('pantallas.ligero.activar')}
              </button>
              <button
                class="btn btn-wood"
                onClick={() => setSettings((x) => ({ ...x, ligeroVisto: true }))}
              >
                {t('pantallas.ligero.ahora_no')}
              </button>
            </div>
          </article>
        </div>
      )}
      {selling && sellIts.length > 0 && (
        <div class="card-backdrop confirm-backdrop" onClick={() => setSelling(null)}>
          <article
            class="herocard confirm-card"
            role="alertdialog"
            aria-label={sellAsk}
            onClick={(e) => e.stopPropagation()}
          >
            <p>{sellAsk}</p>
            {sellLost > 0 && <p>{t('pantallas.app.vender_no_cabe', { oro: sellLost })}</p>}
            <div class="herocard-actions">
              <button class="btn btn-gold" onClick={sellNow}>
                <Icon name="coin" size={12} /> {t('pantallas.app.vender_si', { oro: sellGold })}
              </button>
              <button class="btn btn-wood" onClick={() => setSelling(null)}>
                {t('pantallas.app.vender_no')}
              </button>
            </div>
          </article>
        </div>
      )}
      {settingsOpen && (
        <SettingsMenu
          settings={settings}
          onChange={setSettings}
          onClose={() => setSettingsOpen(false)}
          onCheat={(kind) => {
            const r = cheat(gameRef.current, kind);
            if (r.state !== gameRef.current) {
              commit(conTrucos(r.state, mesDe(Date.now())));
              setSceneGame(r.state);
              // Los trucos de noche adelantan el reloj: el de la pantalla (y la escena) también,
              // o el ladrón entra de día y su pelea, que va por la hora de la partida, no empieza.
              const c = r.state.clock ?? 0;
              if (c !== clockRef.current) {
                clockRef.current = c;
                setClock(c);
                scene.current?.setTime(c / DAY_SECONDS);
                audio.setHour(c / DAY_SECONDS);
              }
            }
            audio.play('coin');
            return r.note;
          }}
          weather={forcedWeather}
          onLightning={() => scene.current?.lightning()}
          onWeather={(k) => {
            setForcedWeather(k);
            if (scene.current) scene.current.forceWeather = k;
          }}
          onGuia={() => {
            setSettingsOpen(false);
            setGuiaOpen(true);
          }}
          onCampo={() => {
            setSettingsOpen(false);
            setCampoOpen(true);
          }}
          onBoss={(boss, won) => {
            const fight = testFight(gameRef.current, boss, won);
            if (!fight) return toast(t('pantallas.app.no_hay_nadie_en'));
            setSettingsOpen(false);
            setWatching({ fight, dawn: false });
          }}
        />
      )}
      {punto &&
        createPortal(
          <div class="guia-punto">
            <GuideCards
              key={punto}
              guide={ENLACES[punto][0]}
              start={ENLACES[punto][1]}
              onClose={() => setPunto(null)}
            />
          </div>,
          document.body,
        )}
      {guiaOpen && (
        <GuiaGremio
          game={hasGame || screen === 'game' ? game : null}
          leidos={newsHere}
          onAviso={leeAviso}
          onAct={dispatch}
          onClose={() => setGuiaOpen(false)}
          onEntrena={() => entrena()}
          atras={guiaAtras}
        />
      )}
      {saveMenu && (
        <SaveMenu
          game={hasGame ? game : null}
          onLoad={loadSave}
          onClose={() => setSaveMenu(false)}
        />
      )}
      <HoldHelp />
      <UpdateBar
        onBeforeReload={() => hasGame && saveGame({ ...gameRef.current, lastSeen: Date.now() })}
      />
    </div>
  );
}

/** La pelea a pantalla completa: la cara nueva (T1.2) con Beta; sin ella, la de antes. */
function FightPick({
  beta,
  auto,
  onAuto,
  ...p
}: { beta: boolean } & Parameters<typeof BossFight>[0]) {
  return beta ? <BossFight {...p} auto={auto} onAuto={onAuto} /> : <BossFightViejo {...p} />;
}

/**
 * Los remates de música de un cambio (ver `audio.sting`): cae un héroe, sube de nivel, vuelve
 * una expedición o sale bien un encargo.
 */
function stingsOf(before: GameState, next: GameState): Sting[] {
  const out: Sting[] = [];
  const was = new Map(before.heroes.map((h) => [h.id, h]));
  for (const h of next.heroes) {
    const b = was.get(h.id);
    if (!b) continue;
    if (h.status === 'muerto' && b.status !== 'muerto') out.push('caido');
    else if (h.lvl > b.lvl) out.push('nivel');
  }
  if (before.expeditions?.some((e) => !next.expeditions?.some((x) => x.id === e.id)))
    out.push('vuelta');
  if (
    next.reports.some(
      (r) =>
        r.outcome.startsWith('Éxito') &&
        r.outcome !== 'Éxito parcial' &&
        !before.reports.some((x) => x.id === r.id),
    )
  )
    out.push('encargo');
  return out;
}
