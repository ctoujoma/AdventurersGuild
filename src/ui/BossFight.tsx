import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { GuiaLink, guiaPunto } from './GuiaLink';
import type { TraitId } from '../core/party';
import { bossStill } from '../art/bossCalco';
import { bufferCanvas } from '../art/canvas';
import { trim } from '../art/foes';
import type { FoeArt } from '../art/foes';
import { audio } from '../audio/audio';
import { haptic } from '../platform/haptics';
import { RITMO, STEP, type Order } from '../core/combat';
import { engineFor, type CombatRun } from '../core/motor';
import { isBeta } from '../core/motor/beta';
import { alive } from '../core/fight';
import { foeDef, phaseMarks, tipoDe } from '../data/enemigos';
import type { BossFight as Fight, GameState, Quest } from '../core/model';
import { BOSSES, type BossKind } from '../data/bosses';
import { placeName } from '../data/places';
import {
  choiceRings,
  colorHeroe,
  pintaCapa,
  ultimoGolpe,
  type AroCapa,
  type FlechaCapa,
  drawTele,
  planIntents,
  type Body,
  RECIEN,
  type FoeIntent,
} from '../world/intenciones';
import { drawWord } from '../world/fightLook';
import { AUMENTO, type Encuadre } from '../world/visor/encuadre';
import { Visor } from '../world/visor/escena';
import { coloca, conFilas, foeFrame, type Caja } from '../world/visor/gente';
import type { MarchNow, Vivo } from '../world/visor/marcha';
import { Guion, stubScript, type Script } from '../world/visor/replay';
import type { PixelBuffer } from '../art/pixel';
import { FightCrew, crewCard, type CrewCard } from './FightCrew';
import { FightControls, FoeBar, type FoeChip, QuienManda } from './FightHud';
import { NOTA_CAMARA, NotaFausto, notaVista } from './FightHelp';
import { verLeccion } from './leyenda';
import { Icon } from './icons';
import { FightResult, reportOf, resultOf } from './FightResult';
import { actsOf, autoNow, byStep, phaseView } from './intenciones';
import { aCola, yaEnCola, type ActView } from './intenciones';
import { Impact, bandas } from './impact';
import { FIGHT_WIDE, useMedia } from './useWide';
import { ORDEN_DURA, ordenPrimerGolpe, ordenTexto } from './fichaCombate';
import {
  artesExp,
  atrasDe,
  bossNow,
  mandaDe,
  dollOf,
  caraJefe,
  fichaBarra,
  guardianQuieto,
  recorteCara,
} from './jefeVisor';
import { guardianDe, type MinionKind } from '../data/rivales';
import { rivalMsg } from '../core/grandes';
import { sonidoPelea } from './sonPelea';
import { aumentoQueCabe, pxCtx, sigueHueco } from './lienzo';
import { list, t, tx } from '../textos';
import { BufferImage } from './BufferImage';
import { fighterLook } from './view';
import {
  avisosDe,
  enemigosDe,
  mandoDe,
  mandosHeroe,
  MandosEscena,
  type Mandos,
  type PonMandos,
  type Sitio,
} from './MandosEscena';
import { colorEspecial } from './BotonHeroe';
import { frameGate } from '../platform/frames';

/**
 * Quien enseña a pelear (`Entreno.tsx`): frena la escena, deja pasar solo las órdenes de su paso y mira la
 * pelea en cada cuadro. Solo en directo y sin nadie al otro lado (nunca en un duelo).
 */
export interface Tutor {
  /** A qué ritmo va la escena ahora (1, el suyo; 0, parada). */
  ritmo: (real: number) => number;
  vale: (o: Parameters<CombatRun['order']>[0]) => boolean;
  /** Una orden dada (y aceptada por la pelea). */
  hecha: (o: Parameters<CombatRun['order']>[0]) => void;
  /** En cada cuadro; `sitio`: dónde está uno en la ventana (px), con el radio de su aro. */
  cuadro: (
    c: CombatRun,
    real: number,
    sitio: (id: string) => { x: number; y: number; r: number } | null,
  ) => void;
}

interface Props {
  fight: Fight;
  /** La partida: de su informe salen la experiencia y el botín del resultado. */
  game: GameState;
  onClose: () => void;
  /**
   * La pelea se juega (con `fight.sim` y sin órdenes guardadas): el jugador da órdenes y, al
   * acabar, se le pasan para que el núcleo la resuelva igual.
   */
  onResult?: (orders: Order[]) => void;
  /** Les pillan por sorpresa: sin la pausa del principio para colocarse. */
  sorpresa?: boolean;
  /** La han buscado ellos (el oso): se colocan aunque el enemigo sea uno solo. */
  buscada?: boolean;
  /** El interruptor «Auto» (T3.3, ajuste `auto`): sin pausas ni cámara lenta; se recuerda. */
  auto?: boolean;
  onAuto?: (on: boolean) => void;
  /** La gesta de un héroe con cuatro rasgos, contestada en el resultado (`core/gestas.ts`). */
  onGesta?: (id: string, rasgo: TraitId, quita: TraitId | null) => void;
  /** El entrenamiento: quien va parando la pelea para explicarla. */
  tutor?: Tutor;
}

/** Un texto (dentro de la pelea, `t` es el reloj de la escena). */
const say = (key: string) => t(key);

/** Tocar a un héroe: la pelea va a esta velocidad mientras está elegido (CB6). */
const SLOW = 0.3;
/** Lo que dura (s de verdad) la cámara lenta al empezar un aviso que se puede parar (R4), con «Auto». */
const PARA_LENTO = 1.2;
/**
 * El freno a mano (usuario, 27 dic): solo ante lo que prepara un jefe y se puede parar; a qué ritmo,
 * cuánto (s de verdad, o hasta que se responda) y lo que se acerca la cámara.
 */
const FRENO = { ritmo: 0.12, dura: 2, cerca: 1.1 };
/** Mantener pulsado un héroe este rato (ms) abre su ficha (y la pelea espera). */
const MANTENER = 350;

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

/** La barra del grupo: cada héroe con su retrato y a por quién va (y, al empezar, su orden). */
function crewOf(
  game: GameState,
  c: CombatRun,
  fight: Fight,
  orden?: Map<string, { n: number; s: number }>,
  pausa = false,
): CrewCard[] {
  const verOrden = !pausa && !!orden && c.t < ORDEN_DURA;
  // Con el motor nuevo (T3.3): los dos botones y la marca «Auto».
  const foes = c.foes();
  const ai = c.choices ? autoNow(c.events, c.t, byStep(STEP), (id) => !!c.touched?.(id)) : null;
  return c.heroes().map((u) => {
    const h = fight.heroes.find((x) => x.id === u.id);
    const o = verOrden ? orden.get(u.id) : undefined;
    const ch = c.choices?.(u.id);
    return crewCard(u, {
      ...(o ? { orden: ordenTexto(o), primero: o.n === 1 } : {}),
      ...(ch ? { acts: actsOf(u, ch, foes, !!ai?.has(u.id)) } : {}),
      name: u.name.split(' ')[0]!,
      look: h ? fighterLook(game, h) : undefined,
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

/** Los enemigos de la barra de arriba: el jefe en grande; sus esbirros y las manadas, en pequeño. */
function foesOf(c: CombatRun, name: string, minion?: MinionKind): FoeChip[] {
  const foes = c.foes();
  const jefes = foes.filter((u) => u.kind === 'jefe').length;
  return foes.map((u) => ({
    id: u.id,
    ...fichaBarra(u, jefes, name, minion),
    hp: Math.max(0, u.hp) / u.max,
    now: Math.max(0, u.hp),
    max: Math.round(u.max),
    down: !alive(u),
    tipo: tipoDe(u.foe),
    acecha: foeDef(u.foe)?.acecha,
    replica: u.replica && {
      colores: u.replica.colores,
      lista: !u.replicaCarga && !u.replicaA && !u.intent && !u.stun && !u.held,
    },
    phase: phaseView(u),
  }));
}

/**
 * La pelea contra el jefe (con Beta), a pantalla completa con la cara común (T1.2): arriba los
 * enemigos con su vida y los mandos; en medio, el visor de las expediciones (T3.4, CB11: el bioma
 * del lugar del jefe, a su hora, con el grupo y los enemigos peleando); abajo las tarjetas del grupo.
 * La manda la simulación y la escena va unas décimas detrás (se ve la carga antes del golpe); si se
 * juega, el jugador toca o arrastra para elegir blancos y usa los dos botones de cada héroe (T3.3).
 * Cada golpe pesa (`impact.ts`) y el que la acaba va a cámara lenta; luego, el cartel y el resultado.
 */
/** La flecha (4d): cuánto hay que mover el dedo para que salga, y a cuánto se engancha (px). */
const ARRASTRA_PX = 8;
const ENGANCHA = 14;
/** Lo que dura la palabra «tapado» la primera vez (s de escena). */
const TAPADO_S = 2.5;

export function BossFight({
  fight,
  game,
  onClose,
  onResult,
  sorpresa = false,
  buscada = false,
  auto = false,
  onGesta,
  onAuto,
  tutor,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  /** La capa de las flechas (4d), a la resolución de la pantalla, encima del lienzo. */
  const capa = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  /** Las bandas negras de la cámara lenta del golpe final. */
  const franjas = useRef<HTMLDivElement>(null);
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
  /** A quién se acaba de mandar a por alguien, y cuándo (ms): su flecha se queda a la vista. */
  const mandados = useRef(new Map<string, number>());
  /**
   * La flecha (4d): mientras se arrastra desde un héroe (su carta o él en la escena), dónde va el
   * dedo (píxeles de la escena) y el enemigo al que se engancha.
   */
  const apunta = useRef<{ who: string; x: number; y: number; to: string | null } | null>(null);
  const [won, setWon] = useState(fight.won);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const wide = useMedia(FIGHT_WIDE);
  // T4.4: la pausa del principio (colocar a cada uno en su fila y marcar a quién ataca primero).
  /** Los segundos que le quedan a la pausa del principio (null: no hay pausa ahora). */
  const [colocar, setColocar] = useState<number | null>(null);
  /** La pista de la cámara (la primera pelea). */
  const [pista, setPista] = useState(false);
  const pausa = useRef({ on: false, done: true, left: PAUSA, hold: false });
  const listoRef = useRef(() => {});
  // La cámara a mano (T4.4, L7–L9): el zoom sobre el de la automática y lo movido (px).
  const cam = useRef({ z: 1, x: 0, y: 0 });
  /** El aumento a mano (×N), o null con la cámara automática. */
  const [camN, setCamN] = useState<number | null>(null);
  // Tocar a un héroe (CB6): cámara lenta mientras está elegido, salvo con «Auto».
  const slow = !!chosen && !auto;
  /** La ficha del héroe que se mantiene pulsado: mientras, la pelea espera. */
  const [ficha, setFicha] = useState<string | null>(null);
  /** Los mandos en la escena (27 dic): qué enseñan, cómo se colocan y el último toque. */
  const [mandos, setMandos] = useState<Mandos | null>(null);
  const pon = useRef<PonMandos | null>(null);
  const [eco, setEco] = useState<{ n: number; id: string; color: string } | null>(null);
  const sueltaFreno = useRef(() => {});
  const ctl = useRef({
    speed,
    paused,
    auto,
    chosen,
    slow,
    wide,
    ficha,
    colocando: colocar !== null,
  });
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
  ctl.current = { speed, paused, auto, chosen, slow, wide, ficha, colocando: colocar !== null };
  /** Los muñecos de la escena (uno por enemigo de la pelea) y quién va detrás. */
  const dolls = useRef<{ arts: FoeArt[]; atras: boolean[] }>({ arts: [], atras: [] });

  useEffect(() => {
    setPhase('fight');
    setChosen(null);
    setFicha(null);
    setMandos(null);
    setPaused(false);
    setRotulo(null);
    setCartel(!fight.foe);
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
    const setup = sim?.setup;
    const combat =
      setup && engine
        ? isLive
          ? engine.combat(setup, [], false)
          : again
            ? engine.combat(setup, again, false)
            : engine.combat(setup, sim!.orders, !!sim!.auto)
        : null;
    combatRef.current = combat;
    // «Auto» apagado (4d): especiales y reacciones solo a mano; va en las órdenes de la pelea.
    if (isLive && combat && !ctl.current.auto) combat.order({ kind: 'auto', who: '', on: false });
    const step = engine?.STEP ?? STEP;
    const kind: BossKind | undefined = fight.foe ? undefined : fight.boss;
    // Un muñeco por enemigo (el jefe, primero; los que invoque nuevos, al final).
    const d = { arts: [] as FoeArt[], atras: [] as boolean[] };
    dolls.current = d;
    // De una pelea de expedición (el campo de pruebas), los dibujos de su enemigo y sus esbirros.
    const exp = fight.exp || fight.quest ? artesExp(game, fight) : null;
    const addDoll = (u: Parameters<typeof dollOf>[1] & Parameters<typeof atrasDe>[0]) => {
      d.arts.push(exp ? exp(u) : dollOf(fight.boss, u, !!fight.sim?.setup.revancha));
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
    const first =
      combat && engine && engine.version >= 2
        ? ordenPrimerGolpe(combat.heroes().map((u) => ({ id: u.id, cool: u.cool * RITMO })))
        : null;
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
            filas: filasDe(ctl.current.wide),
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
    // La pausa del principio (T4.4; R1): solo en directo, con el motor nuevo y las dos líneas, y
    // si hay a quién elegir (más de un enemigo: un jefe con sus esbirros, una manada).
    const pausable =
      isLive &&
      !sorpresa &&
      !!combat &&
      !!guion &&
      (engine?.version ?? 1) >= 2 &&
      conFilas(guion.script) &&
      (buscada || combat.foes().length > 1);
    pausa.current = { on: false, done: !pausable, left: PAUSA, hold: false };
    let pistaVista = false;
    const empiezaPausa = () => {
      pausa.current.on = true;
      setColocar(PAUSA);
    };
    /** «¡Listo!» (o se acabó la cuenta): empieza la pelea tal como estén. */
    const listo = () => {
      const p = pausa.current;
      if (p.done) return;
      p.done = true;
      p.on = false;
      p.hold = false;
      setColocar(null);
      if (combat) setParty(crewOf(game, combat, fight, first?.orden));
    };
    listoRef.current = listo;
    /** Cuándo acaba la pelea (s de pelea) y cuándo sale el cartel. */
    let T = stub ? stub.T : Infinity;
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
        seconds.current = T;
        if (isLive) {
          liveOrders.current = [...combat.orders];
          onResult!(combat.orders);
        }
      }
    };
    const suena = sonidoPelea(impact, (id) => heroIds.includes(id));
    /** Lo que la escena enseña ya (s de pelea): sonidos, rótulos y el peso de cada golpe. */
    const show = (at: number) => {
      if (!combat) return;
      for (; seenScene < combat.events.length; seenScene++) {
        const e = combat.events[seenScene]!;
        if (e.step * step > at) break;
        if (muted) continue;
        suena(e);
        if (e.kind === 'phase') {
          // El rótulo de la fase nueva (T3.3), un par de segundos.
          const name = phaseMarks(combat.unit(e.from)?.foe)[e.phase - 1]?.name;
          if (name) {
            setRotulo(say(`peleas.fases.${name}`));
            clearTimeout(rotuloOff);
            rotuloOff = window.setTimeout(() => setRotulo(null), 2200);
          }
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
    /** Hasta cuándo sale la palabra «tapado» (la primera vez de la pelea), y dónde va. */
    let tapadoHasta = -1;
    let palabra: { x: number; y: number; color: string } | null = null;
    /** Las flechas (4d): se pintan encima de todo, como en la maqueta (los aros, en el suelo). */
    let flechas: FlechaCapa[] = [];
    /** Los aros de elegir, lisos en la misma capa (x, pies, radio, color, a trazos). */
    let aros: AroCapa[] = [];
    let fi: FoeIntent[] = [];
    const suelo = (b: PixelBuffer, at: number) => {
      plan = null;
      palabra = null;
      flechas = [];
      aros = [];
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
      // La flecha mientras se arrastra (4d): del héroe al dedo, o al enemigo al que se engancha.
      const ap = apunta.current;
      if (ap) {
        const me = bodyOf(ap.who);
        const col = colorHeroe(heroIds.indexOf(ap.who));
        const to = ap.to ? bodyOf(ap.to) : null;
        if (me) {
          aros.push([me.x, me.feet, 7, col, false]);
          if (to) {
            aros.push([to.x, to.feet, Math.max(8, to.half + 3), col, false]);
            flechas.push([me.x, me.feet, to.x, to.feet, col, false]);
          } else flechas.push([me.x, me.feet, ap.x, ap.y, col, false]);
        }
      }
      const who = ap ? null : ctl.current.chosen;
      // A quién va cada uno al que se acaba de mandar (en la pausa del principio, todos los elegidos).
      const ahora = performance.now();
      for (const [id, desde] of mandados.current) {
        if (id === who || id === ap?.who) continue;
        if (!ctl.current.colocando && ahora - desde > RECIEN) {
          mandados.current.delete(id);
          continue;
        }
        const va = combat.choices(id)?.blanco;
        const me = va && bodyOf(id);
        const bl = va && bodyOf(va.id);
        if (!me || !bl) continue;
        const col = colorHeroe(heroIds.indexOf(id));
        aros.push([me.x, me.feet, 7, col, false]);
        aros.push([bl.x, bl.feet, Math.max(8, bl.half + 3), col, va.tapado]);
        flechas.push([me.x, me.feet, bl.x, bl.feet, col, va.tapado]);
      }
      const ch = who ? combat.choices(who) : null;
      if (who && ch) {
        const me = bodyOf(who);
        const col = colorHeroe(heroIds.indexOf(who));
        if (me) aros.push([me.x, me.feet, 7, col, false]);
        // Su blanco (la marca no se queda: solo con el héroe elegido). Tapado: a trazos, con la
        // palabra la primera vez, y una flecha fina al que pega mientras tanto.
        const bl = ch.blanco ? bodyOf(ch.blanco.id) : null;
        if (me && bl && ch.blanco) {
          aros.push([bl.x, bl.feet, Math.max(8, bl.half + 3), col, ch.blanco.tapado]);
          if (!ch.blanco.tapado) flechas.push([me.x, me.feet, bl.x, bl.feet, col, false]);
          else {
            const pega = ultimoGolpe(combat.events, who);
            const pb = pega && pega !== ch.blanco.id ? bodyOf(pega) : null;
            if (pb) flechas.push([me.x, me.feet, pb.x, pb.feet, col, true]);
            if (tapadoHasta < 0) tapadoHasta = at + TAPADO_S;
            // Bajo su aro (encima, los grandes se salen del cuadro).
            const ry = Math.max(2, Math.round(Math.max(8, bl.half + 3) * 0.34));
            // (Se escribe encima de todo, tras pintar la escena: que no la tape nada delante.)
            if (at < tapadoHasta) palabra = { x: bl.x, y: bl.feet + ry + 3, color: col };
          }
        }
        const run = combat;
        const rings = choiceRings(ch, (id) => run.unit(id)?.intent);
        rings.ids.forEach((id, k) => {
          const bd = bodyOf(id);
          if (bd && id !== who)
            aros.push([bd.x, bd.feet, Math.max(6, bd.half + 1), rings.color, k > 0]);
        });
      }
    };
    /** El elegido o el que se arrastra: su contorno late. */
    const resaltado = (): Pick<Vivo, 'resalta'> => {
      const id = apunta.current?.who ?? ctl.current.chosen;
      return id && isLive ? { resalta: { id, color: colorHeroe(heroIds.indexOf(id)) } } : {};
    };
    /** La cámara de ahora (el zoom a mano por el del golpe; lo movido más el temblor). */
    let camNow = { z: 1, x: 0, y: 0 };
    let raf = 0;
    let last = performance.now();
    /** Por dónde va la escena (s de pelea; antes de 0, la entrada). */
    let at = fight.foe ? -0.6 : -ENTRADA;
    let wall = 0;
    let ui = 0;
    let bannerLeft = -1;
    let shown = '';
    // R4: al empezar cada aviso que algún héroe puede parar, un momento a cámara lenta (hasta
    // `lentoHasta`, en s de verdad), también con «Auto» (si no lo tocas, para él).
    let lentoHasta = -1;
    const avisados = new WeakSet<object>();
    /** El freno a mano: hasta cuándo y ante qué; y lo que se ha acercado la cámara. */
    let frenoHasta = -1;
    let frenoDe: object | null = null;
    let cerca = 1;
    sueltaFreno.current = () => {
      frenoHasta = -1;
    };
    const prepara = new Map<string, number>();
    const due = frameGate();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!due(now)) return;
      const real = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      // Elegido un héroe, o al empezar un aviso que alguien puede parar (R4), a cámara lenta.
      const lento = ctl.current.slow || (wall < lentoHasta && !muted);
      const freno = wall < frenoHasta && !muted && !ctl.current.auto;
      // Con la ficha de un héroe abierta, la pelea espera.
      const quieta = ctl.current.paused || !!ctl.current.ficha;
      impact.speed = freno ? FRENO.ritmo : ctl.current.speed * (lento ? SLOW : 1);
      const dt = quieta ? 0 : impact.step(real * (isLive && tutor ? tutor.ritmo(real) : 1));
      at += dt;
      wall += quieta ? 0 : real;
      cerca += ((freno ? FRENO.cerca : 1) - cerca) * Math.min(1, real * 9);
      // La pausa del principio (T4.4): todos en su sitio y la escena quieta hasta «¡Listo!».
      const pz = pausa.current;
      if (!pz.done && at >= 0) {
        at = 0;
        if (!pz.on) empiezaPausa();
        // (Mientras se lee la guía, la cuenta espera.)
        if (!pz.hold && !tutor && !guiaPunto.abierta) pz.left -= real;
        if (pz.left <= 0) listo();
      }
      // La pista de la cámara, la primera pelea (al empezar de verdad).
      if (pz.done && at >= 0 && !pistaVista) {
        pistaVista = true;
        if (!tutor && !notaVista(NOTA_CAMARA)) setPista(true);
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
        // Perdida: con el cartel, el remate de la derrota.
        if (!(combat?.result?.won ?? fight.won)) audio.sting('derrota');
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
      camNow = {
        z: impact.zoom * cm.z * (cerca < 1.002 ? 1 : cerca),
        x: sh.x + cm.x,
        y: sh.y + cm.y,
      };
      const css =
        camNow.z > 1.001 || camNow.x || camNow.y
          ? `translate(${camNow.x.toFixed(1)}px, ${camNow.y.toFixed(1)}px) scale(${camNow.z.toFixed(3)})`
          : '';
      if (css !== shown) c.style.transform = shown = css;
      bandas(franjas.current, impact);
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
            ...mandaDe(fight),
            atras: d.atras,
            filas: filasDe(ctl.current.wide),
            ...resaltado(),
            ...(at >= T ? { fin: { won, at: T } } : {}),
          },
          suelo: (b) => suelo(b, at),
        };
        v.draw(ctx, m, wall, { travel: Math.min(0, at) * PASO });
        if (capa.current) pintaCapa(c, capa.current, c.width, flechas, aros);
        // Los mandos, en su sitio (la caja del lienzo ya lleva el acercamiento y el temblor).
        if (pon.current && stage.current) {
          const r = c.getBoundingClientRect();
          const s = stage.current.getBoundingClientRect();
          const e = r.width / c.width;
          const de = (id: string): Sitio | null => {
            const b = bodyOf(id);
            return (
              b && {
                x: r.left - s.left + b.x * e,
                top: r.top - s.top + b.top * e,
                feet: r.top - s.top + b.feet * e,
              }
            );
          };
          pon.current({ w: s.width, h: s.height, de }, real);
        }
        if (palabra) drawWord(ctx, t('peleas.blanco.tapado'), palabra.x, palabra.y, palabra.color);
      }
      if (isLive && tutor && combat)
        tutor.cuadro(combat, real, (id) => {
          const b = bodyOf(id);
          const r = c.getBoundingClientRect();
          const e = r.width / c.width;
          return (
            b && {
              x: Math.round(r.left + b.x * e),
              y: Math.round(r.top + ((b.top + b.feet) / 2) * e),
              r: 40,
            }
          );
        });
      // Las barras, unas diez veces por segundo.
      if ((ui += real) > 0.1) {
        ui = 0;
        if (combat) {
          // (Solo en directo: en una repetición no hay nada que tocar.)
          if (isLive && pausa.current.done && at >= 0 && !combat.result)
            for (const h of combat.units) {
              if (h.side !== 'h' || !alive(h)) continue;
              const rs = combat.choices?.(h.id).respuesta;
              const it = rs?.ready && rs.para[0] ? combat.unit(rs.para[0])?.intent : undefined;
              if (it && !avisados.has(it)) {
                avisados.add(it);
                // (En una manada, el motor llama «jefe» a cada uno: aquí, solo el que está solo.)
                const jefe =
                  combat.unit(rs!.para[0]!)?.kind === 'jefe' &&
                  combat.foes().filter((u) => u.kind === 'jefe').length === 1;
                if (ctl.current.auto) lentoHasta = wall + PARA_LENTO;
                else {
                  audio.play('select', 0.9);
                  haptic('select');
                  if (jefe) {
                    frenoHasta = wall + FRENO.dura;
                    frenoDe = it;
                  }
                }
              }
            }
          // Parado (o soltado) lo que preparaba: se acabó el freno.
          if (frenoDe && !combat.foes().some((u) => alive(u) && u.intent === frenoDe)) {
            frenoHasta = -1;
            frenoDe = null;
          }
          if (combat.choices) {
            const enemigos = combat.foes();
            const fichas = new Map(
              foesOf(combat, foeName, fight.foe ? undefined : boss.minion).map((f) => [f.id, f]),
            );
            const heroes = combat
              .heroes()
              .map((u) => mandosHeroe(u, combat.choices!(u.id), enemigos, prepara));
            setMandos(
              pausa.current.done && at >= 0 && !combat.result
                ? {
                    heroes,
                    enemigos: enemigosDe(enemigos, (u) => fichas.get(u.id)!),
                    avisos: avisosDe(enemigos, heroes),
                  }
                : null,
            );
          }
          setParty(crewOf(game, combat, fight, first?.orden, !pausa.current.done));
          // La pausa: la cuenta.
          if (pausa.current.on) setColocar(Math.max(0, Math.ceil(pausa.current.left)));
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
      muted = true;
      advance(Infinity);
      at = Math.max(at, T + TRAS);
      show(at);
      muted = false;
      impact.skip();
      setPaused(false);
      setCartel(false);
      // Sin haber llegado al cartel, el remate suena aquí.
      if (bannerLeft < 0 && !(combat?.result?.won ?? fight.won)) audio.sting('derrota');
      bannerLeft = 0;
      setPhase('result');
    };
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(rotuloOff);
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
  /** El enemigo al que se engancha la flecha: el más cercano al dedo, si está a mano (4d). */
  const foeNear = (clientX: number, clientY: number): string | null => {
    const combat = combatRef.current;
    const v = sceneRef.current.visor;
    const g = sceneRef.current.guion;
    const p = toScene(clientX, clientY);
    if (!combat || !v || !g || !p) return null;
    let best: string | null = null;
    let bd = Infinity;
    for (const f of combat.foes().filter(alive)) {
      const j = g.foeOf(f.id);
      const b = j !== undefined ? v.cajas.foes[j] : null;
      if (!b) continue;
      const cy = (b.top + b.feet) / 2;
      const dx = Math.max(0, Math.abs(p.x - b.x) - b.half);
      const dy = Math.max(0, Math.abs(p.y - cy) - (b.feet - b.top) / 2);
      const d = Math.hypot(dx, dy);
      if (d <= ENGANCHA && d < bd) {
        bd = d;
        best = f.id;
      }
    }
    return best;
  };
  const heroAt = (x: number, y: number) => who(x, y, 'h');

  /** La ficha de un enemigo: su propio dibujo (quieto), la cabeza. */
  const thumb = useMemo(
    () => (id: string, cv: HTMLCanvasElement) => {
      const j = sceneRef.current.guion?.foeOf(id) ?? (id === 'jefe' ? 0 : undefined);
      const art = j !== undefined ? dolls.current.arts[j] : undefined;
      if (!art) return;
      const img = foeFrame(art, 'idle', 0, 0);
      const r =
        id === 'jefe' && !fight.exp && !fight.quest
          ? caraJefe(fight.boss, img)
          : (art.cara ?? recorteCara(img, art.big));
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
    if (!playing || tutor?.vale(o) === false) return false;
    const ok = combatRef.current?.order(o) ?? false;
    // Tocar cualquier botón apaga «Auto» entero (4d).
    if (ok && auto && combatRef.current?.autoOn === false) onAuto?.(false);
    if (ok) {
      if (o.kind === 'target') mandados.current.set(o.who, performance.now());
      tutor?.hecha(o);
      haptic('select');
      setParty(crewOf(game, combatRef.current!, fight));
    }
    return ok;
  };

  /** Enciende o apaga «Auto» (con su botón o con el cartel de quién manda). */
  const cambiaAuto = onAuto
    ? () => {
        const o = { kind: 'auto', who: '', on: !auto } as const;
        if (playing && tutor?.vale(o) === false) return;
        if (playing) combatRef.current?.order(o);
        onAuto(!auto);
      }
    : undefined;

  /** Uno de los dos botones (T3.3): contra lo que toca (el sugerido) y se suelta al héroe. */
  const act = (id: string, a: ActView) => {
    const to = a.to ? { to: a.to } : {};
    // T4.5: si recarga o es la pausa del principio, en cola (en la pausa, otro toque la quita).
    if (aCola(a, colocar !== null)) {
      if (colocar === null && yaEnCola(combatRef.current?.unit(id), a)) return;
      order({ who: id, kind: 'cola', act: a.kind, ...to });
      return;
    }
    const ok =
      a.kind !== 'respuesta'
        ? order({ who: id, kind: 'skill', r: a.kind === 'ataque2' ? 2 : 1, ...to })
        : order({ who: id, kind: 'respond', ...to });
    if (ok) {
      if (a.now) {
        audio.play('coin', 0.6);
        haptic('thud');
      }
      sueltaFreno.current();
      setEco({
        n: Date.now(),
        id,
        color: a.now ? (a.color ?? colorEspecial(a.id)) : colorEspecial(a.id),
      });
      setChosen(null);
    }
  };
  /** Con los mandos en la escena, tocar a un héroe: para lo que avisan o lanza su especial. */
  const toca = (id: string) => {
    const h = mandos?.heroes.find((x) => x.id === id);
    const a = h && !h.down ? mandoDe(h) : undefined;
    if (a && !(h!.lanza && !a.now)) act(id, a);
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
    | { kind: 'suelo'; x0: number; y0: number; cx: number; cy: number; moved: boolean }
    | null
  >(null);
  const enEscenario = (clientX: number, clientY: number) => {
    const r = stage.current!.getBoundingClientRect();
    return { x: clientX - r.left, y: clientY - r.top };
  };
  const colocando = colocar !== null;
  /**
   * Los mandos van en la escena (27 dic); las tarjetas de abajo, con todos sus detalles, en las
   * pausas y en las peleas del motor de antes.
   */
  const conMandos = useMemo(() => !!sim && engineFor(sim.setup).version >= 2, [sim]);
  const tarjetas = !conMandos || colocando || paused;
  const enEscena = !!mandos && !colocando && !paused && phase === 'fight';

  // Arrastrar un héroe hasta un enemigo: ese es su blanco.
  // Desde 4d, con la flecha: sale al arrastrar (desde su carta o desde él en la escena), sigue al
  // dedo y se engancha al enemigo más cercano; al soltar encima, ese es su blanco; en el vacío, nada.
  const drag = useRef<string | null>(null);
  /** Desde la escena: dónde empezó (si no se mueve, es tocarlo: elegirlo o soltarlo). */
  const dragIni = useRef<{ x: number; y: number } | null>(null);
  /** Mantenerlo pulsado (sin moverlo) abre su ficha. */
  const mantiene = useRef(0);
  const pulsa = (id: string, e: PointerEvent) => {
    drag.current = id;
    dragIni.current = { x: e.clientX, y: e.clientY };
    clearTimeout(mantiene.current);
    if (!enEscena) return;
    mantiene.current = window.setTimeout(() => {
      if (drag.current !== id || apunta.current) return;
      haptic('select');
      setFicha(id);
    }, MANTENER);
  };
  useEffect(() => {
    if (!playing) return;
    const move = (e: PointerEvent) => {
      const who = drag.current;
      if (!who || ficha) return;
      const ini = dragIni.current;
      if (ini && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) < ARRASTRA_PX) return;
      clearTimeout(mantiene.current);
      const p = toScene(e.clientX, e.clientY);
      apunta.current = p ? { who, x: p.x, y: p.y, to: foeNear(e.clientX, e.clientY) } : null;
    };
    const up = (e: PointerEvent) => {
      const who = drag.current;
      const ini = dragIni.current;
      const ap = apunta.current;
      drag.current = null;
      dragIni.current = null;
      apunta.current = null;
      clearTimeout(mantiene.current);
      if (ficha) {
        setFicha(null);
        return;
      }
      if (!who || (e.type === 'pointercancel' && enEscena)) return;
      if (ini && !ap) {
        if (enEscena) {
          toca(who);
          return;
        }
        // Tocarlo en la escena: lo elige (cámara lenta) o lo suelta (T3.3).
        setChosen((c) => (c === who ? null : who));
        return;
      }
      const to = ap?.to ?? foeAt(e.clientX, e.clientY);
      if (to) {
        order({ who, kind: 'target', to });
        setChosen(null);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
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
        {!tutor && <GuiaLink a="combate" />}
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
          onAuto={cambiaAuto}
          onSkip={() => skipRef.current()}
        />
      )
    );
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
              return;
            }
            if (d.size > 2) return;
            const hero = playing ? heroAt(e.clientX, e.clientY) : null;
            if (playing) {
              // Tocar a un héroe en la escena lo elige (cámara lenta); con uno elegido, tocar a un
              // enemigo le manda a por él, y tocar fuera lo suelta (T3.3).
              if (hero) {
                // Tocarlo lo elige; arrastrarlo saca la flecha (4d).
                pulsa(hero, e);
                return;
              }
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
            if (cam.current.z > 1)
              ponCam({
                z: cam.current.z,
                x: g.cx + e.clientX - g.x0,
                y: g.cy + e.clientY - g.y0,
              });
          }}
          onPointerUp={(e) => {
            dedos.current.delete(e.pointerId);
            const g = gesto.current;
            if (g?.kind === 'pinch') {
              if (dedos.current.size === 0) gesto.current = null;
              return;
            }
            gesto.current = null;
            if (g?.kind === 'suelo' && !g.moved && playing) setChosen(null);
          }}
          onPointerCancel={(e) => {
            dedos.current.delete(e.pointerId);
            gesto.current = null;
          }}
        />
        <canvas ref={capa} class="fight-flechas" aria-hidden="true" />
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
        {enEscena && (
          <MandosEscena
            {...mandos}
            label={t('paneles.bossfight.el_grupo')}
            playing={playing}
            pon={pon}
            onPress={pulsa}
            onToca={toca}
            ficha={ficha}
            eco={eco}
            teclas
          />
        )}
        <div class="fight-bandas" ref={franjas} aria-hidden="true" />
        {live && phase === 'fight' && !ficha && <QuienManda auto={auto} onManda={cambiaAuto} />}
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
        {/* La pausa del principio (T4.4, lámina b; R1): el cartel. */}
        {colocando && phase === 'fight' && (
          <div class="fight-cartel fpausa-cartel" role="status">
            <b>{t('peleas.pausa.titulo')}</b>
            <small>{t('peleas.pausa.texto', { s: colocar })}</small>
          </div>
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
          {tarjetas && (
            <FightCrew
              crew={party}
              label={t('paneles.bossfight.el_grupo')}
              playing={playing}
              chosen={chosen}
              onSkill={(id) => order({ who: id, kind: 'skill' })}
              onAct={act}
              onPick={(id) => setChosen(chosen === id ? null : id)}
              onPress={(id) => (drag.current = id)}
              colocando={colocando}
            />
          )}
        </div>
      )}
      {data && (
        <FightResult
          data={data}
          onAgain={() => setRun((r) => r + 1)}
          onClose={onClose}
          {...(onGesta ? { onGesta } : {})}
        />
      )}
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

/** El jefe con el que han dado, en su aviso (el mismo dibujo que en la pelea), sin aire alrededor. */
function BossPicture({ boss, buf: otro }: { boss: BossKind; buf?: PixelBuffer }) {
  const buf = useMemo(() => trim(otro ?? bossStill(boss)), [boss, otro]);
  // A escala entera: los pequeños, más grandes; los enormes, que no se coman la tarjeta.
  const scale = Math.max(1, Math.min(3, Math.floor(Math.min(240 / buf.w, 150 / buf.h))));
  return (
    <div class="bosscall-art">
      <BufferImage buf={buf} scale={scale} label={otro ? '' : BOSSES[boss].name} />
    </div>
  );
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
          <BossPicture boss={fight.boss} />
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
  quest: Quest;
  place: string;
  who: string;
  many: boolean;
  onWatch: () => void;
  onAuto: () => void;
  onLater: () => void;
}

/** Con el juego abierto: un grupo ha llegado ante su jefe y espera a que el jugador diga. */
export function BossWait({ boss, quest, place, who, many, onWatch, onAuto, onLater }: WaitProps) {
  const g = guardianDe(quest.grande?.guardian ?? '');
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
          <BossPicture boss={boss} buf={g ? guardianQuieto(g.heading, g.n) : undefined} />
          <p class="event-text">
            {t('paneles.bossfight.con_esperan_a_que', {
              quien: who,
              varios: many,
              short: tx(rivalMsg(quest, boss)),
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
