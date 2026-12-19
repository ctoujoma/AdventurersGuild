import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { bufferCanvas } from '../art/canvas';
import type { FoeArt } from '../art/foes';
import { generateLook, type HeroLook } from '../art/heroes/look';
import { audio, type Sfx } from '../audio/audio';
import { haptic } from '../platform/haptics';
import { STEP, type CombatEvent, type CombatSetup, type Order } from '../core/combat';
import { filaFija, type Fila, type Formacion, type Linea } from '../core/filas';
import { engineFor, type CombatRun } from '../core/motor';
import { isBeta } from '../core/motor/beta';
import { alive } from '../core/fight';
import { phaseMarks } from '../data/enemigos';
import type { BossFight as Fight, GameState } from '../core/model';
import { BOSSES, type BossKind } from '../data/bosses';
import { placeName } from '../data/places';
import {
  choiceRings,
  drawAro,
  drawTele,
  planIntents,
  type Body,
  type FoeIntent,
} from '../world/intenciones';
import { CRIT_SOUND } from '../world/fightLook';
import { AUMENTO, type Encuadre } from '../world/visor/encuadre';
import { Visor } from '../world/visor/escena';
import { coloca, conFilas, foeFrame, type Caja } from '../world/visor/gente';
import type { MarchNow } from '../world/visor/marcha';
import { Guion, stubScript, type Script } from '../world/visor/replay';
import type { PixelBuffer } from '../art/pixel';
import { FightCrew, crewCard, type CrewCard } from './FightCrew';
import { FightControls, FoeBar, type FoeChip } from './FightHud';
import { NOTA_CAMARA, NOTA_PAUSA, NotaFausto, notaVista, useFightHelp } from './FightHelp';
import { verLeccion } from './leyenda';
import { avisoFila, filaMasCerca, mover, type EnFila } from './formacion';
import { Icon } from './icons';
import { Portrait } from './Portrait';
import { FightResult, reportOf, resultOf } from './FightResult';
import {
  actsOf,
  autoNow,
  byStep,
  brokenNow,
  intentView,
  phaseView,
  targetedBy,
} from './intenciones';
import { IntentOverlay, type BadgeAt, type FlagAt } from './IntentOverlay';
import { FAMILY_HEX } from '../art/intenciones';
import { MOVES } from '../core/movimientos';
import { aCola, type ActView } from './intenciones';
import { Impact, type BlowKind } from './impact';
import { FIGHT_WIDE, useMedia } from './useWide';
import { ORDEN_DURA, ordenPrimerGolpe, ordenTexto } from './fichaCombate';
import { artesExp, atrasDe, bossNow, dollOf, nombreDe, recorteCara } from './jefeVisor';
import type { MinionKind } from '../data/rivales';
import { aumentoQueCabe, pxCtx, sigueHueco } from './lienzo';
import { list, t, tx } from '../textos';

interface Props {
  fight: Fight;
  /** La partida: de su informe salen la experiencia y el botín del resultado. */
  game: GameState;
  onClose: () => void;
  /**
   * La pelea se juega (con `fight.sim` y sin órdenes guardadas): el jugador da órdenes y, al
   * acabar, se le pasan para que el núcleo la resuelva igual.
   */
  onResult?: (orders: Order[], filas?: Formacion) => void;
  /** El interruptor «Auto» (T3.3, ajuste `auto`): sin pausas ni cámara lenta; se recuerda. */
  auto?: boolean;
  onAuto?: (on: boolean) => void;
}

/** Un texto (dentro de la pelea, `t` es el reloj de la escena). */
const say = (key: string) => t(key);

/** Tocar a un héroe: la pelea va a esta velocidad mientras está elegido (CB6). */
const SLOW = 0.3;

/** La pelea, el cartel del final (tras la cámara lenta) y la pantalla de resultado. */
type Phase = 'fight' | 'banner' | 'result';
/** Lo que dura el cartel del final antes del resultado (s de reloj). */
const BANNER = 1.3;
/** La entrada (s): el grupo llega andando, el jefe espera a la vista y ruge. */
const ENTRADA = 2.6;
/**
 * Lo que va la escena por detrás de la simulación (s): así se ve la carga antes del golpe (el golpe
 * entra a un tercio del gesto, `gente.ts`).
 */
const LAG = 0.4;
/** Píxeles de suelo por segundo al andar (`WALK_SPEED` del visor). */
const PASO = 16;
/**
 * Con las dos líneas (T4.4): un paso de la pelea en px de la escena (escritorio y móvil; maquetas
 * de la distribución) y los aumentos de la cámara: el mayor con el que caben todos con su hueco
 * (R5: sin tope por bando, así que se aleja lo que haga falta).
 */
const filasDe = (wide: boolean) => ({ paso: wide ? 19 : 11, movil: !wide });
const aumentos = (wide: boolean, filas: boolean): readonly number[] =>
  !filas
    ? wide
      ? AUMENTO.jefe
      : AUMENTO.movil
    : wide
      ? [...AUMENTO.jefe, 2, 1]
      : [...AUMENTO.movil, 1];
/** Lo que se ve la pelea tras el último golpe antes del cartel (s de escena, al menos). */
const TRAS = 1.6;
/**
 * La pausa al empezar una pelea en directo (T4.4, R7; maquetas de F4, lámina b): lo que dura la
 * cuenta (s de reloj) antes de empezar sola, tal como estén.
 */
const PAUSA = 30;
/** El zoom a mano (T4.4, láminas c1 y c2): hasta este múltiplo del aumento de la cámara automática. */
const ZOOM_MAX = 3;
/** Lo que hay que mover el dedo (px) para que sea arrastrar y no tocar. */
const UMBRAL = 6;
/** La fila de una línea del motor. */
const filaDe = (row: Linea | undefined): Fila => (row === 1 ? 'detras' : 'delante');

/** La pausa del principio, para las cartas: la línea de cada uno ahora y al empezar. */
interface PausaCartas {
  rows: ReadonlyMap<string, Linea>;
  antes: ReadonlyMap<string, Linea>;
}

/** Los retratos, hechos una vez (la barra se repinta diez veces por segundo). */
const looks = new Map<string, HeroLook>();
const lookFor = (h: Fight['heroes'][number]) => {
  let l = looks.get(h.seed);
  if (!l) looks.set(h.seed, (l = generateLook(h.seed, h.cls, h.sex)));
  return l;
};

/** La barra del grupo: cada héroe con su retrato y a por quién va (y, al empezar, su orden). */
function crewOf(
  c: CombatRun,
  fight: Fight,
  orden?: Map<string, { n: number; s: number }>,
  pausa?: PausaCartas,
): CrewCard[] {
  const verOrden = !pausa && !!orden && c.t < ORDEN_DURA;
  // Con el motor nuevo (T3.3): los dos botones, el blanco de cada intención y la marca «Auto».
  const foes = c.foes();
  const aimed = c.choices ? targetedBy(foes) : null;
  const ai = c.choices ? autoNow(c.events, c.t, byStep(STEP), (id) => !!c.touched?.(id)) : null;
  return c.heroes().map((u) => {
    const h = fight.heroes.find((x) => x.id === u.id);
    const o = verOrden ? orden.get(u.id) : undefined;
    const ch = c.choices?.(u.id);
    const aim = aimed?.get(u.id);
    // En la pausa del principio (T4.4, L6): la chapa dice su fila; la que cambia, en verde.
    const row = pausa?.rows.get(u.id);
    const cambia = !!pausa && row !== pausa.antes.get(u.id);
    return crewCard(u, {
      ...(o ? { orden: ordenTexto(o), primero: o.n === 1 } : {}),
      ...(pausa
        ? {
            orden: cambia
              ? t('peleas.formacion.cambia', { fila: filaDe(row) })
              : t(`peleas.formacion.${filaDe(row)}`),
            cambia,
          }
        : {}),
      ...(ch ? { acts: actsOf(u, ch, foes, !!ai?.has(u.id)) } : {}),
      ...(aim ? { aimed: { color: aim.color, icon: aim.icon, secs: aim.secs } } : {}),
      name: u.name.split(' ')[0]!,
      look: h ? lookFor(h) : undefined,
      marks: h ? { eyepatch: h.eyepatch, scar: h.scar, gear: h.gear } : undefined,
      note:
        u.target === 'jefe'
          ? t('paneles.bossfight.al_jefe')
          : u.target
            ? t('paneles.bossfight.al_esbirro')
            : '',
    });
  });
}

/** Los enemigos de la barra de arriba: el jefe en grande y sus esbirros en pequeño. */
function foesOf(c: CombatRun, name: string, minion?: MinionKind): FoeChip[] {
  const broken = brokenNow(c.events, c.t, byStep(STEP));
  const nameOf = (id: string) => {
    const x = c.unit(id);
    return x ? (x.kind === 'jefe' ? name : x.name.split(' ')[0]!) : id;
  };
  return c.foes().map((u) => ({
    id: u.id,
    name: u.kind === 'jefe' ? name : nombreDe(u, minion),
    hp: Math.max(0, u.hp) / u.max,
    now: Math.max(0, u.hp),
    max: Math.round(u.max),
    down: !alive(u),
    big: u.kind === 'jefe',
    intent: intentView(u, nameOf, broken.get(u.id)),
    phase: phaseView(u),
  }));
}

/** El sonido de un suceso, cuando la escena lo enseña (J7: desde los sucesos del motor). */
function soundOf(e: CombatEvent, isHero: (id: string) => boolean): [Sfx, number] | null {
  switch (e.kind) {
    case 'hit':
      if (isHero(e.from))
        return e.crit || e.counter ? [CRIT_SOUND.name, CRIT_SOUND.volume] : ['hit', 0.45];
      return ['hit', 0.6];
    case 'miss':
      return ['whoosh', 0.3];
    case 'intent':
      return isHero(e.from) ? null : ['swing', 0.4];
    case 'unleash':
      return e.move === 'barrido'
        ? ['boom', 0.6]
        : e.move === 'conjuro'
          ? ['zap', 0.6]
          : e.move === 'invocar'
            ? ['shimmer', 0.7]
            : e.move === 'barrera'
              ? ['glint', 0.7]
              : e.move === 'carga'
                ? ['whoosh', 0.7]
                : null;
    case 'answer':
      return ['thud', 0.9];
    case 'down':
      return ['thud', 0.7];
    case 'heal':
    case 'raise':
      return ['holy', 0.5];
    case 'phase':
      return ['roar', 0.9];
    case 'summon':
      return ['shimmer', 0.6];
    default:
      return null;
  }
}

/**
 * La pelea contra el jefe (con Beta), a pantalla completa con la cara común (T1.2): arriba los
 * enemigos con su vida y los mandos; en medio, el visor de las expediciones (T3.4, CB11: el bioma
 * del lugar del jefe, a su hora, con el grupo y los enemigos peleando); abajo las tarjetas del grupo.
 * La manda la simulación y la escena va unas décimas detrás (se ve la carga antes del golpe); si se
 * juega, el jugador toca o arrastra para elegir blancos y usa los dos botones de cada héroe (T3.3).
 * Cada golpe pesa (`impact.ts`) y el que la acaba va a cámara lenta; luego, el cartel y el resultado.
 */
export function BossFight({ fight, game, onClose, onResult, auto = false, onAuto }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const skipRef = useRef(() => {});
  const combatRef = useRef<CombatRun | null>(null);
  /** La escena: el visor, los muñecos de cada unidad y el aumento del lienzo. */
  const sceneRef = useRef<{
    visor: Visor | null;
    k: number;
    guion: Guion | null;
  }>({ visor: null, k: 1, guion: null });
  /** Las órdenes que dio el jugador en directo (para «Ver otra vez»). */
  const liveOrders = useRef<Order[] | null>(null);
  const seconds = useRef(0);
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<Phase>('fight');
  const [foes, setFoes] = useState<FoeChip[]>([]);
  const [party, setParty] = useState<CrewCard[]>([]);
  /** El rótulo al pasar un jefe de fase (T3.3). */
  const [rotulo, setRotulo] = useState<string | null>(null);
  /** El cartel de la entrada (el nombre, el lugar y las fases). */
  const [cartel, setCartel] = useState(false);
  /** Los que llevan Alerta, mientras sale su cartel al empezar (T2.3). */
  const [alerta, setAlerta] = useState<string[] | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [won, setWon] = useState(fight.won);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const wide = useMedia(FIGHT_WIDE);
  // T4.4: la pausa del principio (colocar a cada uno en su fila y marcar a quién ataca primero).
  /** Los segundos que le quedan a la pausa del principio (null: no hay pausa ahora). */
  const [colocar, setColocar] = useState<number | null>(null);
  /** La nota de Fausto de la pausa (la primera vez) y la pista de la cámara (la primera pelea). */
  const [notaPausa, setNotaPausa] = useState(false);
  const [pista, setPista] = useState(false);
  /** Los nombres de las dos líneas en el suelo (px del escenario), durante la pausa. */
  const [lineas, setLineas] = useState<{ fila: Fila; x: number; y: number }[]>([]);
  /** El héroe que se arrastra a otra fila (px del escenario) y la fila sobre la que está. */
  const [arrastre, setArrastre] = useState<{
    id: string;
    x: number;
    y: number;
    over?: Fila;
  } | null>(null);
  /** El aviso de lo que cambia al pasarlo a otra fila. */
  const [aviso, setAviso] = useState<{
    titulo?: string;
    texto: string;
    mal?: boolean;
    x: number;
    y: number;
  } | null>(null);
  const pausa = useRef({ on: false, done: true, left: PAUSA, hold: false });
  /** La formación con que se juega (la de la hoja, retocada en la pausa): para «Ver otra vez». */
  const vivoSetup = useRef<CombatSetup | null>(null);
  const listoRef = useRef(() => {});
  const recolocaRef = useRef<(id: string, fila: Fila) => void>(() => {});
  /** Las dos líneas de los héroes en la escena (px): su x media y sus huecos. */
  const lineasRef = useRef<{ x: [number, number]; huecos: { x: number; y: number }[][] } | null>(
    null,
  );
  /** La fila sobre la que se arrastra (para iluminar sus huecos). */
  const overRef = useRef<Fila | undefined>(undefined);
  // La cámara a mano (T4.4, L7–L9): el zoom sobre el de la automática y lo movido (px).
  const cam = useRef({ z: 1, x: 0, y: 0 });
  /** El aumento a mano (×N), o null con la cámara automática. */
  const [camN, setCamN] = useState<number | null>(null);
  // Tocar a un héroe (CB6): cámara lenta mientras está elegido, salvo con «Auto».
  const slow = !!chosen && !auto;
  const ctl = useRef({ speed, paused, auto, chosen, slow, wide });
  const boss = BOSSES[fight.boss];
  // Pelea de expedición: su enemigo y dónde, en vez del jefe y su lugar.
  const foeName = fight.foe ? tx(fight.foe) : boss.name;
  const sim = fight.sim;
  // En directo solo la primera vez («Ver otra vez» la repite con las órdenes que se dieron).
  const live = !!sim && !!onResult && run === 0;
  const scene = useMemo(() => bossNow(game, fight, !!onResult), [fight]);
  const night = (scene.hour ?? 23) >= 20 || (scene.hour ?? 23) < 5.5;
  const where = fight.where
    ? tx(fight.where)
    : t(night ? 'paneles.bossfight.de_noche' : 'paneles.bossfight.de_dia', {
        lugar: placeName(fight.place),
      });
  // Con «Auto» se sigue pudiendo tocar a un héroe (usuario, 12 de diciembre).
  const playing = live;
  ctl.current = { speed, paused, auto, chosen, slow, wide };
  // La nota de la primera vez de cada intención y la leyenda «i» (T3.3): las dos paran la pelea.
  const help = useFightHelp({
    lessons: live && !auto,
    heroes: () => combatRef.current?.heroes() ?? [],
    nameOf: (id) => {
      const u = combatRef.current?.unit(id);
      return !u ? id : u.kind === 'jefe' ? foeName : u.name.split(' ')[0]!;
    },
    tip: live ? t('peleas.elegido.ayuda') : undefined,
  });
  /** Los muñecos de la escena (uno por enemigo de la pelea) y quién va detrás. */
  const dolls = useRef<{ arts: FoeArt[]; atras: boolean[] }>({ arts: [], atras: [] });

  useEffect(() => {
    setPhase('fight');
    setChosen(null);
    setPaused(false);
    setRotulo(null);
    setCartel(!fight.foe);
    const overlay = stage.current
      ? new IntentOverlay(stage.current, () => !ctl.current.wide)
      : null;
    let rotuloOff = 0;
    const c = canvas.current!;
    const ctx = c.getContext('2d')!;
    const impact = new Impact();
    let muted = false;
    // La pelea de verdad: la que se juega (sin órdenes), la del informe (con las suyas) o la que
    // se acaba de jugar (con las que se dieron), con el motor de su versión.
    const isLive = !!sim && !!onResult && run === 0;
    const engine = sim ? engineFor(sim.setup) : null;
    const again = liveOrders.current;
    // «Ver otra vez» repite la que se jugó, con la formación con que se jugó (T4.4).
    if (isLive) vivoSetup.current = sim.setup;
    let setup = again && vivoSetup.current ? vivoSetup.current : sim?.setup;
    let combat =
      setup && engine
        ? isLive
          ? engine.combat(setup, [], false)
          : again
            ? engine.combat(setup, again, false)
            : engine.combat(setup, sim!.orders, !!sim!.auto)
        : null;
    combatRef.current = combat;
    const step = engine?.STEP ?? STEP;
    const kind: BossKind | undefined = fight.foe ? undefined : fight.boss;
    // Un muñeco por enemigo (el jefe, primero; los que invoque nuevos, al final).
    const d = { arts: [] as FoeArt[], atras: [] as boolean[] };
    dolls.current = d;
    // De una pelea de expedición (el campo de pruebas), los dibujos de su enemigo y sus esbirros.
    const exp = fight.exp ? artesExp(game, fight) : null;
    const addDoll = (u: Parameters<typeof dollOf>[1] & Parameters<typeof atrasDe>[0]) => {
      d.arts.push(exp ? exp(u) : dollOf(fight.boss, u));
      d.atras.push(atrasDe(u));
    };
    const heroIds = fight.heroes.map((h) => h.id);
    let guion: Guion | null = null;
    let stub: Script | null = null;
    if (combat) {
      for (const u of combat.foes()) addDoll(u);
      guion = new Guion(
        step,
        heroIds,
        combat.foes(),
        combat.foes().length,
        heroIds.map((id) => combat!.unit(id)?.row),
      );
    } else {
      // Las peleas de antes (sin la de verdad guardada): un guion de relleno con su final.
      addDoll({ id: 'jefe', kind: 'jefe' });
      for (let i = 0; i < boss.minions; i++) addDoll({ id: `esbirro-${i}`, kind: 'esbirro' });
      stub = stubScript(heroIds.length, d.arts.length, fight.won, 0.95);
    }
    sceneRef.current = { visor: null, k: 1, guion };
    // Con el motor nuevo (Beta, T2.3): el orden del primer golpe y quién pega al instante (Alerta).
    let first = combat && engine && engine.version >= 2 ? ordenPrimerGolpe(combat.heroes()) : null;
    const alertas = first?.alerta.map((id) => combat!.unit(id)!.name.split(' ')[0]!) ?? [];
    setAlerta(null);
    // El lienzo: a aumento entero, el mayor con el que caben todos en su sitio (cámara de jefe:
    // ×5, ×4 o ×3 en escritorio; ×3 o ×2 en el móvil). Al entrar uno nuevo, se vuelve a mirar.
    const cabe = (e: Encuadre) =>
      coloca(
        e,
        {
          ...scene,
          foes: d.arts,
          vivo: {
            script: guion?.script ?? stub!,
            at: 0,
            entrada: ENTRADA,
            atras: d.atras,
            filas: { ...filasDe(ctl.current.wide), huecos: !pausa.current.done },
          },
        },
        d.arts,
        heroIds.length,
      ).cabe;
    const hueco = sigueHueco(
      c,
      (W, H) =>
        aumentoQueCabe(
          aumentos(ctl.current.wide, !!guion && conFilas(guion.script)),
          W,
          H,
          ctl.current.wide,
          cabe,
        ),
      () => ctl.current.wide,
      (enc, k) => {
        sceneRef.current.visor = new Visor(enc);
        sceneRef.current.k = k;
      },
    );
    let seenSim = 0;
    let seenScene = 0;
    let reported = false;
    // La pausa del principio (T4.4): solo en directo, con el motor nuevo y las dos líneas.
    const pausable =
      isLive && !!combat && !!guion && (engine?.version ?? 1) >= 2 && conFilas(guion.script);
    pausa.current = { on: false, done: !pausable, left: PAUSA, hold: false };
    const antes = new Map((combat?.heroes() ?? []).map((u) => [u.id, u.row ?? 0] as const));
    const pausaCartas = (): PausaCartas | undefined =>
      pausa.current.done || !combat
        ? undefined
        : { rows: new Map(combat.heroes().map((u) => [u.id, u.row ?? 0] as const)), antes };
    /** La formación con que se juega (de la pausa), para que el núcleo la resuelva igual. */
    const formacion = (): Formacion | undefined =>
      pausable && setup
        ? Object.fromEntries(
            setup.units.filter((u) => u.side === 'h').map((u) => [u.id, filaDe(u.row)]),
          )
        : undefined;
    /** Pasa a uno a otra fila en la pausa: se vuelve a armar la pelea (aún no ha empezado). */
    recolocaRef.current = (id, fila) => {
      if (!combat || !engine || !guion || !setup || pausa.current.done) return;
      const row: Linea = fila === 'delante' ? 0 : 1;
      setup = { ...setup, units: setup.units.map((u) => (u.id === id ? { ...u, row } : u)) };
      vivoSetup.current = setup;
      const prev = combat;
      combat = engine.combat(setup, [], false);
      // Los blancos que ya se marcaron en la pausa.
      for (const o of prev.orders) {
        combat.order(o as Parameters<CombatRun['order']>[0]);
      }
      combatRef.current = combat;
      const tr = guion.script.heroes[heroIds.indexOf(id)];
      if (tr) tr.row = row;
      first = ordenPrimerGolpe(combat.heroes());
      setParty(crewOf(combat, fight, first.orden, pausaCartas()));
    };
    let pistaVista = false;
    const empiezaPausa = () => {
      const p = pausa.current;
      p.on = true;
      setColocar(PAUSA);
      if (!notaVista(NOTA_PAUSA)) {
        p.hold = true;
        setNotaPausa(true);
      }
    };
    /** «¡Listo!» (o se acabó la cuenta): empieza la pelea tal como estén. */
    const listo = () => {
      const p = pausa.current;
      if (p.done) return;
      p.done = true;
      p.on = false;
      p.hold = false;
      setColocar(null);
      setNotaPausa(false);
      setArrastre(null);
      setAviso(null);
      setLineas([]);
      overRef.current = undefined;
      lineasRef.current = null;
      // Sin los huecos de la pausa, la cámara puede acercarse.
      hueco.mira();
      if (combat) setParty(crewOf(combat, fight, first?.orden));
    };
    listoRef.current = listo;
    /** Cuándo acaba la pelea (s de pelea) y cuándo sale el cartel. */
    let T = stub ? stub.T : Infinity;
    /** El paso del golpe fuerte del jefe (los golpes de ese paso, suyos, tiemblan). */
    let bigStep = -1;
    const isHero = (id: string) => heroIds.includes(id);
    /** La simulación, hasta `upTo` (s de pelea): sus sucesos van al guion. */
    const advance = (upTo: number) => {
      if (!combat || !guion) return;
      while (!combat.result && combat.t < upTo) {
        combat.tick();
        for (; seenSim < combat.events.length; seenSim++) {
          const e = combat.events[seenSim]!;
          // Uno nuevo que invoca: su muñeco.
          if (e.kind === 'summon' && e.nuevo) {
            const u = combat.unit(e.to);
            if (u) {
              addDoll(u);
              hueco.mira();
            }
          }
          guion.feed(e);
          if (e.kind === 'summon' && e.nuevo) guion.rowOf(e.to, combat.unit(e.to)?.row);
        }
        guion.poll(combat.units, combat.t);
      }
      if (combat.result && !reported) {
        reported = true;
        T = combat.result.steps * step;
        guion.end(combat.result.won, T);
        setWon(combat.result.won);
        setChosen(null);
        overlay?.clear();
        seconds.current = T;
        if (isLive) {
          liveOrders.current = [...combat.orders];
          onResult!(combat.orders, formacion());
        }
      }
    };
    /** Lo que la escena enseña ya (s de pelea): sonidos, rótulos y el peso de cada golpe. */
    const show = (at: number) => {
      if (!combat) return;
      for (; seenScene < combat.events.length; seenScene++) {
        const e = combat.events[seenScene]!;
        if (e.step * step > at) break;
        if (muted) continue;
        const snd = soundOf(e, isHero);
        if (snd) audio.play(snd[0], snd[1]);
        if (e.kind === 'special') bigStep = e.step;
        else if (e.kind === 'phase') {
          // El rótulo de la fase nueva (T3.3), un par de segundos.
          const name = phaseMarks(combat.unit(e.from)?.foe)[e.phase - 1]?.name;
          if (name) {
            setRotulo(say(`peleas.fases.${name}`));
            clearTimeout(rotuloOff);
            rotuloOff = window.setTimeout(() => setRotulo(null), 2200);
          }
        } else if (e.kind === 'hit') {
          const kind: BlowKind = e.crit
            ? 'critico'
            : e.step === bigStep && !isHero(e.from)
              ? 'fuerte'
              : 'golpe';
          impact.blow(kind);
        }
      }
    };
    // Para las capturas (`tools/shots/`): la pelea, a mano desde la consola.
    if (location.hash === '#debug')
      Object.assign(window as unknown as Record<string, unknown>, {
        __combat: combat,
        __impact: impact,
        __escena: sceneRef.current,
      });
    /** Dónde está cada uno en la escena (sus píxeles), por su id. */
    const bodyOf = (id: string): Body | null => {
      const v = sceneRef.current.visor;
      if (!v) return null;
      const hi = heroIds.indexOf(id);
      const j = hi < 0 ? guion?.foeOf(id) : undefined;
      const box: Caja | null | undefined =
        hi >= 0 ? v.cajas.heroes[hi] : j !== undefined ? v.cajas.foes[j] : null;
      // Uno que se queda fuera del cuadro (ni con la cámara lejos): sus marcas, solo en la barra.
      if (!box || box.x < 0 || box.x >= c.width) return null;
      return { id, x: box.x, feet: box.feet, top: box.top, half: box.half };
    };
    /**
     * T3.3 en el visor: en el suelo (bajo la gente, al píxel y siempre rojo), la telegrafía de las
     * dos intenciones más próximas y los aros del héroe elegido y de sus blancos.
     */
    let plan: ReturnType<typeof planIntents> | null = null;
    let fi: FoeIntent[] = [];
    const suelo = (b: PixelBuffer, at: number) => {
      plan = null;
      // En la pausa del principio: los huecos de las dos líneas (el de la que se arrastra, dorado).
      const L = lineasRef.current;
      const v = sceneRef.current.visor;
      if (L && v && !pausa.current.done) {
        const g = pxCtx(b);
        const rows = guion?.script.heroes.map((tr) => tr.row ?? 0) ?? [];
        L.huecos.forEach((hs, row) => {
          const lit = overRef.current === filaDe(row as Linea);
          const llenos = rows.filter((r) => r === row).length;
          // Los ocupados, enteros (bajo cada uno); los libres, a trazos.
          hs.forEach((h, k) =>
            drawAro(g, h.x, v.e.feet + h.y, 6, lit ? '#feae34' : '#8b9bb4', k >= llenos),
          );
        });
      }
      if (!combat?.choices || reported || at < 0) return;
      const heroes = combat
        .heroes()
        .filter(alive)
        .map((u) => bodyOf(u.id))
        .filter((x): x is Body => !!x);
      fi = [];
      for (const u of combat.foes()) {
        const bd = u.intent && alive(u) ? bodyOf(u.id) : null;
        if (bd) fi.push({ body: bd, intent: u.intent! });
      }
      plan = planIntents(fi, heroes);
      const g = pxCtx(b);
      drawTele(g, plan.tele, at);
      const who = ctl.current.chosen;
      const ch = who ? combat.choices(who) : null;
      if (who && ch) {
        const me = bodyOf(who);
        if (me) drawAro(g, me.x, me.feet, 7, '#feae34', false);
        const run = combat;
        const rings = choiceRings(ch, (id) => run.unit(id)?.intent);
        rings.ids.forEach((id, k) => {
          const bd = bodyOf(id);
          if (bd && id !== who)
            drawAro(g, bd.x, bd.feet, Math.max(6, bd.half + 1), rings.color, k > 0);
        });
      }
    };
    /** La cámara de ahora (el zoom a mano por el del golpe; lo movido más el temblor). */
    let camNow = { z: 1, x: 0, y: 0 };
    /**
     * De la escena (sus px) al escenario (px de la pantalla, desde su esquina): con el aumento del
     * lienzo y la cámara (el lienzo se escala desde su `transform-origin`, 50 % 72 %).
     */
    const pantalla = (x: number, y: number) => {
      const k = sceneRef.current.k;
      const Ox = c.offsetWidth * 0.5;
      const Oy = c.offsetHeight * 0.72;
      return {
        x: c.offsetLeft + Ox + camNow.x + camNow.z * (x * k - Ox),
        y: c.offsetTop + Oy + camNow.y + camNow.z * (y * k - Oy),
      };
    };
    /** Encima, en HTML: los iconos con su cuenta, la diana sobre el blanco y «¡Parada!». */
    const marks = () => {
      if (!overlay || !combat) return;
      if (!plan || reported) return overlay.clear();
      const nameOf = (id: string) => combat?.unit(id)?.name.split(' ')[0] ?? id;
      const badges: BadgeAt[] = [];
      for (const f of plan.shown) {
        const u = combat.unit(f.body.id)!;
        const view = intentView(u, nameOf);
        if (view) badges.push({ key: u.id, ...pantalla(f.body.x, f.body.top - 3), view });
      }
      const flags: FlagAt[] = [];
      for (const h of plan.aimed) {
        const by = fi.find((f) => f.intent.to[0] === h.id);
        const fam = by ? MOVES[by.intent.move].family : 'uno';
        flags.push({
          key: `d${h.id}`,
          kind: 'diana',
          ...pantalla(h.x, h.top - 1),
          color: FAMILY_HEX[fam],
          icon: 'debil',
        });
      }
      for (const [id, br] of brokenNow(combat.events, combat.t, byStep(step))) {
        const bd = bodyOf(id);
        if (!bd) continue;
        flags.push({
          key: `r${id}`,
          kind: 'roto',
          ...pantalla(bd.x, bd.top - 4),
          color: FAMILY_HEX[MOVES[br.move].family],
          text: say(`peleas.respuesta.${br.how}`),
        });
      }
      overlay.update(badges, flags);
    };
    let raf = 0;
    let last = performance.now();
    /** Por dónde va la escena (s de pelea; antes de 0, la entrada). */
    let at = fight.foe ? -0.6 : -ENTRADA;
    let wall = 0;
    let ui = 0;
    let bannerLeft = -1;
    let shown = '';
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const real = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      impact.speed = ctl.current.speed * (ctl.current.slow ? SLOW : 1);
      // La primera vez de una intención, en directo y sin «Auto»: la pelea se para con su nota.
      // (También en las repeticiones: apunta las intenciones vistas, para el Bestiario.)
      if (combat?.choices && !combat.result && at >= 0) help.check(combat.foes());
      const dt = ctl.current.paused || help.hold.current ? 0 : impact.step(real);
      at += dt;
      wall += ctl.current.paused || help.hold.current ? 0 : real;
      // La pausa del principio (T4.4): todos en su sitio y la escena quieta hasta «¡Listo!».
      const pz = pausa.current;
      if (!pz.done && at >= 0) {
        at = 0;
        if (!pz.on) empiezaPausa();
        if (!pz.hold && !help.hold.current) pz.left -= real;
        if (pz.left <= 0) listo();
      }
      // La pista de la cámara, la primera pelea (al empezar de verdad).
      if (pz.done && at >= 0 && !pistaVista) {
        pistaVista = true;
        if (!notaVista(NOTA_CAMARA)) setPista(true);
      }
      // El jefe ruge al llegar el grupo (y se quita el cartel de la entrada al empezar).
      if (kind && at >= -1.5 && at - dt < -1.5 && !muted) audio.play('roar', 0.8);
      if (at >= 0 && at - dt < 0) setCartel(false);
      // La simulación va por delante de la escena (`LAG`); antes de la pausa del principio, quieta.
      advance(pausa.current.done ? at + LAG : Math.min(0, at + LAG));
      show(at);
      // El último golpe, a cámara lenta; luego el cartel y el resultado.
      if (at >= T && !impact.ended) impact.finale(null);
      if (impact.settled && at >= T + TRAS && bannerLeft < 0) {
        bannerLeft = BANNER;
        setPhase('banner');
      } else if (bannerLeft > 0 && !ctl.current.paused) {
        bannerLeft -= real;
        if (bannerLeft <= 0) {
          bannerLeft = 0;
          setPhase('result');
        }
      }
      // La escena.
      // El acercamiento y el temblor (y la cámara a mano, T4.4), sobre el lienzo.
      const sh = impact.shake;
      const cm = cam.current;
      camNow = { z: impact.zoom * cm.z, x: sh.x + cm.x, y: sh.y + cm.y };
      const css =
        camNow.z > 1.001 || camNow.x || camNow.y
          ? `translate(${camNow.x.toFixed(1)}px, ${camNow.y.toFixed(1)}px) scale(${camNow.z.toFixed(3)})`
          : '';
      if (css !== shown) c.style.transform = shown = css;
      const v = sceneRef.current.visor;
      if (v) {
        const script = guion?.script ?? stub!;
        const won = combat?.result?.won ?? fight.won;
        const m: MarchNow = {
          ...scene,
          foes: d.arts,
          vivo: {
            script,
            at,
            entrada: ENTRADA,
            jefe: kind,
            atras: d.atras,
            filas: { ...filasDe(ctl.current.wide), huecos: !pausa.current.done },
            ...(at >= T ? { fin: { won, at: T } } : {}),
          },
          suelo: (b) => suelo(b, at),
        };
        // En la pausa, dónde caen las dos líneas (para soltar a cada uno en la suya).
        if (!pausa.current.done && pausa.current.on) {
          const fil = coloca(v.e, m, d.arts, heroIds.length).filas;
          if (fil) {
            const media = (hs: { x: number }[]) => hs.reduce((a, h) => a + h.x, 0) / hs.length;
            lineasRef.current = {
              x: [media(fil.huecos[0]!), media(fil.huecos[1]!)],
              huecos: fil.huecos,
            };
          }
        }
        v.draw(ctx, m, wall, { travel: Math.min(0, at) * PASO });
        marks();
      }
      // Las barras, unas diez veces por segundo.
      if ((ui += real) > 0.1) {
        ui = 0;
        if (combat) {
          setParty(crewOf(combat, fight, first?.orden, pausaCartas()));
          // La pausa: la cuenta y los nombres de las dos líneas, bajo sus huecos.
          if (pausa.current.on) {
            setColocar(Math.max(0, Math.ceil(pausa.current.left)));
            const L = lineasRef.current;
            const v2 = sceneRef.current.visor;
            if (L && v2)
              setLineas(
                L.huecos.map((hs, row) => ({
                  fila: filaDe(row as Linea),
                  // Las dos, juntas en medio de las dos líneas (cada una hacia la suya).
                  ...pantalla(
                    (L.x[0] + L.x[1]) / 2,
                    v2.e.feet + Math.max(...hs.map((h) => h.y)) + 5,
                  ),
                })),
              );
          }
          // El cartel de Alerta, solo los primeros segundos de pelea (y solo si alguien la lleva).
          setAlerta(
            alertas.length && pausa.current.done && at >= -0.5 && combat.t < 2.5 ? alertas : null,
          );
          setFoes(foesOf(combat, foeName, fight.foe ? undefined : boss.minion));
        } else
          setFoes([
            {
              id: 'jefe',
              name: foeName,
              hp: at >= T ? 0 : 1 - Math.max(0, at) / T,
              down: false,
              big: true,
            },
          ]);
      }
    };
    raf = requestAnimationFrame(frame);
    // Saltar: se adelanta la pelea en silencio hasta el desenlace (sin más órdenes) y al resultado.
    skipRef.current = () => {
      help.close();
      muted = true;
      advance(Infinity);
      at = Math.max(at, T + TRAS);
      show(at);
      muted = false;
      impact.skip();
      setPaused(false);
      setCartel(false);
      bannerLeft = 0;
      setPhase('result');
    };
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(rotuloOff);
      overlay?.clear();
      hueco.deja();
    };
  }, [fight, run]);

  /** De la pantalla a la escena (píxeles del encuadre; sin el acercamiento del final). */
  const toScene = (clientX: number, clientY: number) => {
    const c = canvas.current;
    if (!c) return null;
    const r = c.getBoundingClientRect();
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null;
    return {
      x: ((clientX - r.left) / r.width) * c.width,
      y: ((clientY - r.top) / r.height) * c.height,
    };
  };

  /** Lo que hay en un punto de la escena (con margen): un enemigo o un héroe en pie. */
  const who = (clientX: number, clientY: number, side: 'e' | 'h'): string | null => {
    const combat = combatRef.current;
    const v = sceneRef.current.visor;
    const g = sceneRef.current.guion;
    const p = toScene(clientX, clientY);
    if (!combat || !v || !g || !p) return null;
    const inBox = (b: Caja | null | undefined, m: number) =>
      !!b &&
      p.x >= b.x - b.half - m &&
      p.x <= b.x + b.half + m &&
      p.y >= b.top - m &&
      p.y <= b.feet + 2;
    if (side === 'h') {
      // El más cercano de los que caen bajo el dedo (en la pausa van muy juntos).
      let best: string | null = null;
      let bd = Infinity;
      for (const [i, h] of fight.heroes.entries()) {
        const u = combat.unit(h.id);
        const b = v.cajas.heroes[i];
        if (!u || !alive(u) || !b || !inBox(b, 3)) continue;
        const d = Math.abs(p.x - b.x) + Math.abs(p.y - (b.feet + b.top) / 2);
        if (d < bd) {
          bd = d;
          best = h.id;
        }
      }
      return best;
    }
    // Los esbirros primero (son más pequeños y van delante del jefe).
    const list = combat.foes().filter(alive);
    list.sort((a, b2) => (a.kind === 'jefe' ? 1 : 0) - (b2.kind === 'jefe' ? 1 : 0));
    for (const f of list) {
      const j = g.foeOf(f.id);
      if (j !== undefined && inBox(v.cajas.foes[j], 2)) return f.id;
    }
    return null;
  };
  const foeAt = (x: number, y: number) => who(x, y, 'e');
  const heroAt = (x: number, y: number) => who(x, y, 'h');

  /** La ficha de un enemigo: su propio dibujo (quieto), la cabeza. */
  const thumb = useMemo(
    () => (id: string, cv: HTMLCanvasElement) => {
      const j = sceneRef.current.guion?.foeOf(id) ?? (id === 'jefe' ? 0 : undefined);
      const art = j !== undefined ? dolls.current.arts[j] : undefined;
      if (!art) return;
      const img = foeFrame(art, 'idle', 0, 0);
      const r = recorteCara(img, art.big);
      if (!r) return;
      const { x, y, w, h } = r;
      if (cv.width !== w) cv.width = w;
      if (cv.height !== h) cv.height = h;
      const g = cv.getContext('2d')!;
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, w, h);
      // (Mira a la izquierda, hacia el grupo.)
      g.save();
      g.scale(-1, 1);
      g.drawImage(bufferCanvas(img), x, y, w, h, -w, 0, w, h);
      g.restore();
    },
    [],
  );

  const order = (o: Parameters<CombatRun['order']>[0]) => {
    if (!playing) return false;
    const ok = combatRef.current?.order(o) ?? false;
    if (ok) {
      haptic('select');
      setParty(crewOf(combatRef.current!, fight));
    }
    return ok;
  };

  /** Uno de los dos botones (T3.3): contra lo que toca (el sugerido) y se suelta al héroe. */
  const act = (id: string, a: ActView) => {
    const to = a.to ? { to: a.to } : {};
    // T4.5: si recarga, ya está en cola o es la pausa del principio, en cola (o fuera de ella).
    if (aCola(a, colocar !== null)) {
      order({ who: id, kind: 'cola', act: a.kind, ...to });
      return;
    }
    const ok =
      a.kind === 'ataque'
        ? order({ who: id, kind: 'skill', ...to })
        : order({ who: id, kind: 'respond', ...to });
    if (ok) {
      if (a.now) {
        audio.play('coin', 0.6);
        haptic('thud');
      }
      setChosen(null);
    }
  };

  // ---------- La cámara a mano (T4.4; láminas c1 y c2, L7–L9) ----------

  /** Deja la cámara dentro del lienzo (con zoom, no se ve nada de fuera de la escena). */
  const encaja = (z: number, x: number, y: number) => {
    const c = canvas.current;
    const st = stage.current;
    if (!c || !st || z <= 1) return { z: 1, x: 0, y: 0 };
    const lim = (pos: number, size: number, box: number, o: number, v: number) => {
      const lo = box - pos - o - z * (size - o);
      const hi = z * o - pos - o;
      return lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));
    };
    return {
      z,
      x: lim(c.offsetLeft, c.offsetWidth, st.clientWidth, c.offsetWidth * 0.5, x),
      y: lim(c.offsetTop, c.offsetHeight, st.clientHeight, c.offsetHeight * 0.72, y),
    };
  };
  const ponCam = (next: { z: number; x: number; y: number }) => {
    cam.current = encaja(next.z, next.x, next.y);
    const k = sceneRef.current.k;
    setCamN(cam.current.z > 1 ? Math.round(k * cam.current.z) : null);
  };
  /** Zoom a `n` (el aumento entero, ×N) sin mover lo que hay bajo (`px`, `py`) del escenario. */
  const zoomA = (n: number, px: number, py: number) => {
    const c = canvas.current;
    if (!c) return;
    const k = sceneRef.current.k;
    const z1 = cam.current.z;
    const z2 = Math.max(1, Math.min(ZOOM_MAX, Math.round(n) / k));
    if (z2 === z1) return;
    const ox = c.offsetLeft + c.offsetWidth * 0.5;
    const oy = c.offsetTop + c.offsetHeight * 0.72;
    ponCam({
      z: z2,
      x: px - ox - (z2 / z1) * (px - ox - cam.current.x),
      y: py - oy - (z2 / z1) * (py - oy - cam.current.y),
    });
    // Ya lo ha descubierto: fuera la pista.
    if (z2 > 1) cierraPista();
  };
  const camaraAuto = () => {
    audio.play('select', 0.5);
    ponCam({ z: 1, x: 0, y: 0 });
  };
  const cierraPista = () => {
    verLeccion(NOTA_CAMARA);
    setPista(false);
  };
  // La rueda del ratón (y el pellizco del panel táctil, que llega como rueda con Ctrl): zoom, sin
  // mover la página.
  useEffect(() => {
    const st = stage.current;
    if (!st) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      if (phase !== 'fight') return;
      const r = st.getBoundingClientRect();
      const k = sceneRef.current.k;
      const n = Math.round(k * cam.current.z) + (e.deltaY < 0 ? 1 : -1);
      zoomA(n, e.clientX - r.left, e.clientY - r.top);
    };
    // Safari: el gesto de pellizcar la página.
    const gesture = (e: Event) => e.preventDefault();
    st.addEventListener('wheel', wheel, { passive: false });
    st.addEventListener('gesturestart', gesture);
    return () => {
      st.removeEventListener('wheel', wheel);
      st.removeEventListener('gesturestart', gesture);
    };
  }, [phase]);
  // Al acabar la pelea (o al repetirla), la cámara vuelve a la automática.
  useEffect(() => {
    cam.current = { z: 1, x: 0, y: 0 };
    setCamN(null);
  }, [run, phase === 'result']);

  /** Los dedos en el lienzo (para el pellizco) y el gesto en curso. */
  const dedos = useRef(new Map<number, { x: number; y: number }>());
  const gesto = useRef<
    | { kind: 'pinch'; d0: number; n0: number }
    | { kind: 'fila'; id: string; x0: number; y0: number; moved: boolean }
    | { kind: 'suelo'; x0: number; y0: number; cx: number; cy: number; moved: boolean }
    | null
  >(null);
  const enEscenario = (clientX: number, clientY: number) => {
    const r = stage.current!.getBoundingClientRect();
    return { x: clientX - r.left, y: clientY - r.top };
  };
  /** Lo que hace falta de uno para moverlo de fila (su ritmo y si pega cuerpo a cuerpo). */
  const enFilaDe = (id: string): EnFila | null => {
    const u = combatRef.current?.unit(id);
    if (!u) return null;
    const h = game.heroes.find((x) => x.id === id);
    return {
      id,
      nombre: u.name.split(' ')[0]!,
      cerca: !u.ranged,
      every: u.every,
      // El cobarde (los del campo de pruebas no están en la partida: el que no avanza nunca).
      fijo: h ? filaFija(h) : (u.kind === 'guerrero' || u.kind === 'picaro') && !u.forward,
    };
  };
  /** La fila bajo un punto de la pantalla (la de la línea más cercana). */
  const filaBajo = (clientX: number, clientY: number): Fila | undefined => {
    const L = lineasRef.current;
    const c = canvas.current;
    if (!L || !c) return undefined;
    const r = c.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * c.width;
    if (clientY < r.top || clientY > r.bottom) return undefined;
    return filaMasCerca(x, L.x[0], L.x[1]);
  };
  const filasAhora = (): Record<string, Fila> =>
    Object.fromEntries(
      (combatRef.current?.heroes() ?? []).map((u) => [u.id, filaDe(u.row)] as const),
    );
  /** Suelta a uno en una fila (en la pausa): si se puede, se mueve y avisa de lo que cambia. */
  const suelta = (id: string, fila: Fila | undefined, at: { x: number; y: number }) => {
    const q = enFilaDe(id);
    if (!q || !fila) return;
    const res = mover(filasAhora(), q, fila);
    if ('why' in res) {
      audio.play('deselect');
      setAviso({ texto: res.why, mal: true, ...at });
      return;
    }
    if (filasAhora()[id] === fila) return;
    recolocaRef.current(id, fila);
    audio.play('select');
    haptic('select');
    setAviso({ ...avisoFila(q, fila), ...at });
  };

  const colocando = colocar !== null;

  // Arrastrar un héroe hasta un enemigo: ese es su blanco.
  const drag = useRef<string | null>(null);
  useEffect(() => {
    if (!playing) return;
    const up = (e: PointerEvent) => {
      const who = drag.current;
      drag.current = null;
      if (!who) return;
      const to = foeAt(e.clientX, e.clientY);
      if (to) {
        order({ who, kind: 'target', to });
        setChosen(null);
      }
    };
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  });

  const report = reportOf(game, fight);
  const data = useMemo(() => {
    const c = combatRef.current;
    const r = c?.result;
    if (phase !== 'result' || !c || !r) return null;
    return resultOf({
      fight,
      events: c.events,
      units: c.units,
      won: r.won,
      downed: r.downed,
      hp: r.hp,
      seconds: seconds.current,
      foe: foeName,
      eyebrow: report ? tx(report.title) : where,
      game,
    });
  }, [phase, game, run]);

  const controls =
    sim && phase === 'fight' && colocando ? (
      // La pausa del principio (T4.4, L5): la cuenta y «¡Listo!» en lugar de los mandos.
      <div class="fctl fpausa" role="group" aria-label={t('peleas.pausa.titulo')}>
        <span
          class="fpausa-cuenta"
          role="timer"
          aria-label={t('peleas.pausa.cuenta_aria', { s: colocar })}
        >
          <Icon name="reloj" size={14} />
          <b>{t('peleas.pausa.cuenta', { s: colocar })}</b>
          <i class="fpausa-barra" aria-hidden="true">
            <s style={{ width: `${Math.round((colocar / PAUSA) * 100)}%` }} />
          </i>
        </span>
        <button class="btn btn-gold fpausa-listo" onClick={() => listoRef.current()}>
          {t('peleas.pausa.listo')}
        </button>
      </div>
    ) : (
      sim &&
      phase === 'fight' && (
        <FightControls
          replay={!live}
          speed={speed}
          onSpeed={setSpeed}
          paused={paused}
          onPause={!live ? () => setPaused((p) => !p) : undefined}
          auto={auto}
          onAuto={onAuto ? () => onAuto(!auto) : undefined}
          onSkip={() => skipRef.current()}
          onLegend={help.open}
        />
      )
    );
  const arrastrado = arrastre ? party.find((h) => h.id === arrastre.id) : undefined;
  const banner = fight.foe
    ? t(won ? 'paneles.bossfight.expedicion_gana' : 'paneles.bossfight.expedicion_pierde')
    : won
      ? boss.win
      : boss.lose;
  const fases = fight.foe ? [] : phaseMarks(fight.boss);

  return (
    <div
      class={`fight bossfight is-visor is-${phase}`}
      role="dialog"
      aria-label={t('paneles.bossfight.pelea_contra', { short: fight.foe ? foeName : boss.short })}
    >
      <FoeBar foes={foes} thumb={thumb} eyebrow={where}>
        {wide && controls}
      </FoeBar>
      <div class="fight-stage" ref={stage}>
        <canvas
          ref={canvas}
          class={`fight-canvas pixel ${chosen ? 'is-aiming' : ''}`}
          role="img"
          aria-label={foeName}
          onPointerDown={(e) => {
            const d = dedos.current;
            d.set(e.pointerId, { x: e.clientX, y: e.clientY });
            (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
            // Dos dedos: zoom (T4.4).
            if (d.size === 2) {
              const [a, b] = [...d.values()];
              gesto.current = {
                kind: 'pinch',
                d0: Math.hypot(a!.x - b!.x, a!.y - b!.y) || 1,
                n0: sceneRef.current.k * cam.current.z,
              };
              setArrastre(null);
              return;
            }
            if (d.size > 2) return;
            const hero = playing ? heroAt(e.clientX, e.clientY) : null;
            // En la pausa del principio, arrastrar a un héroe lo cambia de fila (tocarlo, lo elige).
            if (colocando && hero) {
              gesto.current = {
                kind: 'fila',
                id: hero,
                x0: e.clientX,
                y0: e.clientY,
                moved: false,
              };
              return;
            }
            if (playing) {
              // Tocar a un héroe en la escena lo elige (cámara lenta); con uno elegido, tocar a un
              // enemigo le manda a por él, y tocar fuera lo suelta (T3.3).
              if (hero) return setChosen(chosen === hero ? null : hero);
              const to = chosen ? foeAt(e.clientX, e.clientY) : null;
              if (chosen && to) {
                order({ who: chosen, kind: 'target', to });
                setChosen(null);
                return;
              }
            }
            // El suelo: con zoom, se arrastra para mover la cámara.
            gesto.current = {
              kind: 'suelo',
              x0: e.clientX,
              y0: e.clientY,
              cx: cam.current.x,
              cy: cam.current.y,
              moved: false,
            };
          }}
          onPointerMove={(e) => {
            const d = dedos.current;
            if (d.has(e.pointerId)) d.set(e.pointerId, { x: e.clientX, y: e.clientY });
            const g = gesto.current;
            if (!g) return;
            if (g.kind === 'pinch') {
              if (d.size < 2) return;
              const [a, b] = [...d.values()];
              const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
              const mid = enEscenario((a!.x + b!.x) / 2, (a!.y + b!.y) / 2);
              zoomA(g.n0 * (dist / g.d0), mid.x, mid.y);
              return;
            }
            if (!g.moved && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < UMBRAL) return;
            g.moved = true;
            if (g.kind === 'suelo') {
              if (cam.current.z > 1)
                ponCam({
                  z: cam.current.z,
                  x: g.cx + e.clientX - g.x0,
                  y: g.cy + e.clientY - g.y0,
                });
              return;
            }
            const over = filaBajo(e.clientX, e.clientY);
            overRef.current = over;
            const at = enEscenario(e.clientX, e.clientY);
            setArrastre({ id: g.id, ...at, ...(over ? { over } : {}) });
            const q = enFilaDe(g.id);
            if (q && over && over !== filasAhora()[g.id])
              setAviso({ ...avisoFila(q, over), ...at });
            else setAviso(null);
          }}
          onPointerUp={(e) => {
            dedos.current.delete(e.pointerId);
            const g = gesto.current;
            if (g?.kind === 'pinch') {
              if (dedos.current.size === 0) gesto.current = null;
              return;
            }
            gesto.current = null;
            if (g?.kind === 'fila') {
              setArrastre(null);
              overRef.current = undefined;
              if (g.moved)
                suelta(g.id, filaBajo(e.clientX, e.clientY), enEscenario(e.clientX, e.clientY));
              else setChosen(chosen === g.id ? null : g.id);
            } else if (g?.kind === 'suelo' && !g.moved && playing) setChosen(null);
          }}
          onPointerCancel={(e) => {
            dedos.current.delete(e.pointerId);
            gesto.current = null;
            overRef.current = undefined;
            setArrastre(null);
          }}
        />
        {cartel && phase === 'fight' && (
          <div class="fight-cartel" role="status">
            <b>{foeName}</b>
            <small>{where}</small>
            {fases.length > 0 && (
              <small>
                {t('paneles.bossfight.fases', {
                  fases: list(fases.map((f) => say(`peleas.fases.${f.name}`))),
                })}
              </small>
            )}
          </div>
        )}
        {phase === 'banner' && (
          <p class={`fight-banner ${won ? 'is-won' : 'is-lost'}`} role="status">
            {banner}
          </p>
        )}
        {slow && playing && !colocando && phase === 'fight' && (
          <>
            <span class="fight-slow" aria-hidden="true" />
            <span class="fight-slow-tag" aria-hidden="true">
              {t('peleas.elegido.lenta')}
            </span>
          </>
        )}
        {rotulo && phase === 'fight' && (
          <p class="fight-rotulo" role="status">
            {rotulo}
          </p>
        )}
        {alerta && phase === 'fight' && (
          <p class="fight-alerta" role="status">
            <b>{t('ficha.combate.alerta_titulo')}</b>
            <small>
              {t('ficha.combate.alerta', { nombres: list(alerta), varios: alerta.length > 1 })}
            </small>
          </p>
        )}
        {(paused || colocando) && phase === 'fight' && (
          <span class="fight-paused" aria-hidden="true">
            {t('expediciones.repeticion.en_pausa')}
          </span>
        )}
        {/* La pausa del principio (T4.4, lámina b): el cartel, las dos líneas y el arrastre. */}
        {colocando && phase === 'fight' && !notaPausa && (
          <div class="fight-cartel fpausa-cartel" role="status">
            <b>{t('peleas.pausa.titulo')}</b>
            <small>{t('peleas.pausa.texto', { s: colocar })}</small>
          </div>
        )}
        {colocando &&
          phase === 'fight' &&
          lineas.map((l) => (
            <span
              key={l.fila}
              class={`fila-chip is-${l.fila} ${arrastre?.over === l.fila ? 'is-over' : ''}`}
              style={{ left: `${l.x}px`, top: `${l.y}px` }}
              aria-hidden="true"
            >
              {t(`peleas.formacion.${l.fila}`)}
            </span>
          ))}
        {colocando && arrastre && arrastrado && (
          <span
            class="fila-ghost"
            style={{ left: `${arrastre.x}px`, top: `${arrastre.y}px` }}
            aria-hidden="true"
          >
            {arrastrado.look && (
              <Portrait look={arrastrado.look} marks={arrastrado.marks} scale={1} alive={false} />
            )}
            <b>{arrastrado.name}</b>
          </span>
        )}
        {colocando && aviso && (
          <p
            class={`fila-aviso ${aviso.mal ? 'is-bad' : ''}`}
            style={{
              left: `clamp(min(150px, 40%), ${aviso.x}px, calc(100% - min(150px, 40%)))`,
              top: `${aviso.y}px`,
            }}
            role="status"
          >
            {aviso.titulo && <b>{aviso.titulo}</b>}
            <span>{aviso.texto}</span>
          </p>
        )}
        {/* La cámara a mano (T4.4, lámina c2): el aumento y el botón para volver. */}
        {camN !== null && phase === 'fight' && (
          <div class="fcam">
            <span class="fcam-n">{t('peleas.camara.a_mano', { n: camN })}</span>
            <button
              class="btn btn-wood fcam-auto"
              aria-label={t('peleas.camara.automatica_aria')}
              onClick={camaraAuto}
            >
              <Icon name="mover" size={12} />
              {t('peleas.camara.automatica')}
            </button>
          </div>
        )}
        {notaPausa && phase === 'fight' && (
          <NotaFausto
            titulo={t('peleas.pausa.nota_titulo')}
            texto={t('peleas.pausa.nota')}
            onOk={() => {
              verLeccion(NOTA_PAUSA);
              pausa.current.hold = false;
              setNotaPausa(false);
            }}
          />
        )}
        {pista && !colocando && phase === 'fight' && (
          <NotaFausto
            pista
            titulo={t('peleas.camara.pista_titulo')}
            texto={t(
              matchMedia('(pointer: coarse)').matches
                ? 'peleas.camara.pista_dedos'
                : 'peleas.camara.pista_raton',
            )}
            onOk={cierraPista}
          />
        )}
      </div>
      {sim && phase === 'fight' && (
        <div class="fight-bottom">
          {!wide && controls}
          <FightCrew
            crew={party}
            label={t('paneles.bossfight.el_grupo')}
            playing={playing}
            chosen={chosen}
            tag={!live ? t('paneles.pelea.repeticion') : undefined}
            onSkill={(id) => order({ who: id, kind: 'skill' })}
            onAct={act}
            onPick={(id) => setChosen(chosen === id ? null : id)}
            onPress={(id) => (drag.current = id)}
            colocando={colocando}
          />
        </div>
      )}
      {phase === 'fight' && help.view}
      {data && <FightResult data={data} onAgain={() => setRun((r) => r + 1)} onClose={onClose} />}
      {!sim && (
        // Las peleas de antes (sin la de verdad guardada): quién estaba y cómo acabó.
        <footer class="bossfight-foot">
          {phase === 'result' ? (
            <>
              <p class="bossfight-party">
                {fight.heroes.map((h) => (
                  <span key={h.id} class={h.fate !== 'ok' ? `fate-${h.fate}` : ''}>
                    {h.name}
                    {h.fate === 'herido' ? ` (${h.sex === 'f' ? 'herida' : 'herido'})` : ''}
                  </span>
                ))}
              </p>
              <p class={`bossfight-result ${won ? 'won' : 'lost'}`}>{banner}</p>
              <button class="btn btn-gold" onClick={onClose}>
                {t('paneles.bossfight.continuar')}
              </button>
            </>
          ) : (
            <button class="btn btn-wood bossfight-skip" onClick={() => skipRef.current()}>
              {t('paneles.bossfight.saltar')}
            </button>
          )}
        </footer>
      )}
    </div>
  );
}

interface CallProps {
  fight: Fight;
  who: string;
  /** Con el juego abierto: acaba de pasar (si no, fue esta noche). */
  live?: boolean;
  onWatch: () => void;
  onLater: () => void;
}

/** Aviso del amanecer: esta noche un grupo ha dado con el jefe. Verlo o dejarlo para luego. */
export function BossCall({ fight, who, live, onWatch, onLater }: CallProps) {
  const boss = BOSSES[fight.boss];
  return (
    <div class="card-backdrop">
      <article
        class="herocard eventcard bosscall"
        role="dialog"
        aria-label={t('paneles.bossfight.pelea_contra_un_jefe')}
      >
        <div class="qs-scroll">
          <span class="eyebrow">
            {t('paneles.bossfight.cuando_donde', { ahora: live, lugar: placeName(fight.place) })}
          </span>
          <p class="event-text">
            {t('paneles.bossfight.con', {
              quien: who,
              varios: fight.heroes.length > 1,
              short: boss.short,
            })}
          </p>
          <div class="event-options">
            <button class="btn btn-gold" onClick={onWatch}>
              <span>{t('paneles.bossfight.verlo_ahora')}</span>
              <small>{t('paneles.bossfight.la_pelea_desde_el')}</small>
            </button>
            <button class="btn btn-wood" onClick={onLater}>
              <span>{t('paneles.bossfight.ahora_no')}</span>
              <small>{t('paneles.bossfight.queda_en_el_informe')}</small>
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

interface WaitProps {
  boss: BossKind;
  place: string;
  who: string;
  many: boolean;
  onWatch: () => void;
  onAuto: () => void;
  onLater: () => void;
}

/** Con el juego abierto: un grupo ha llegado ante su jefe y espera a que el jugador diga. */
export function BossWait({ boss, place, who, many, onWatch, onAuto, onLater }: WaitProps) {
  const b = BOSSES[boss];
  return (
    <div class="card-backdrop">
      <article
        class="herocard eventcard bosscall"
        role="dialog"
        aria-label={t('paneles.bossfight.un_grupo_ante_su')}
      >
        <div class="qs-scroll">
          <span class="eyebrow">
            {t('paneles.bossfight.ahora_mismo_en', { lugar: placeName(place) })}
          </span>
          <p class="event-text">
            {t('paneles.bossfight.con_esperan_a_que', {
              quien: who,
              varios: many,
              short: b.short,
            })}
          </p>
          <div class="event-options">
            {/* Con Beta (T4.3, L11), las mismas palabras en todos los avisos. */}
            <button class="btn btn-gold" onClick={onWatch}>
              <span>
                {t(isBeta() ? 'paneles.bossfight.jugar' : 'paneles.bossfight.ver_la_pelea')}
              </span>
              <small>{t('paneles.bossfight.desde_el_principio')}</small>
            </button>
            <button class="btn btn-wood" onClick={onAuto}>
              <span>
                {t(
                  isBeta()
                    ? 'paneles.bossfight.auto_resolver'
                    : 'paneles.bossfight.que_se_las_apanen',
                )}
              </span>
              <small>{t('paneles.bossfight.se_resuelve_sola_y')}</small>
            </button>
            <button class="btn btn-wood" onClick={onLater}>
              <span>{t('paneles.bossfight.luego')}</span>
              <small>{t('paneles.bossfight.esperan_hasta_la_noche')}</small>
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
