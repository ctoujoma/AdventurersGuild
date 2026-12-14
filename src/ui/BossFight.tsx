import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { bufferCanvas } from '../art/canvas';
import type { FoeArt } from '../art/foes';
import { generateLook, type HeroLook } from '../art/heroes/look';
import { audio, type Sfx } from '../audio/audio';
import { haptic } from '../platform/haptics';
import { STEP, type CombatEvent, type Order } from '../core/combat';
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
import { useFightHelp } from './FightHelp';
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
import type { ActView } from './intenciones';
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
  onResult?: (orders: Order[]) => void;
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
): CrewCard[] {
  const verOrden = !!orden && c.t < ORDEN_DURA;
  // Con el motor nuevo (T3.3): los dos botones, el blanco de cada intención y la marca «Auto».
  const foes = c.foes();
  const aimed = c.choices ? targetedBy(foes) : null;
  const ai = c.choices ? autoNow(c.events, c.t, byStep(STEP), (id) => !!c.touched?.(id)) : null;
  return c.heroes().map((u) => {
    const h = fight.heroes.find((x) => x.id === u.id);
    const o = verOrden ? orden.get(u.id) : undefined;
    const ch = c.choices?.(u.id);
    const aim = aimed?.get(u.id);
    return crewCard(u, {
      ...(o ? { orden: ordenTexto(o), primero: o.n === 1 } : {}),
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
    const combat =
      sim && engine
        ? isLive
          ? engine.combat(sim.setup, [], false)
          : again
            ? engine.combat(sim.setup, again, false)
            : engine.combat(sim.setup, sim.orders, !!sim.auto)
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
        heroIds.map((id) => combat.unit(id)?.row),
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
      combat && engine && engine.version >= 2 ? ordenPrimerGolpe(combat.heroes()) : null;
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
          onResult!(combat.orders);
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
        const rings = choiceRings(ch, (id) => combat.unit(id)?.intent);
        rings.ids.forEach((id, k) => {
          const bd = bodyOf(id);
          if (bd && id !== who)
            drawAro(g, bd.x, bd.feet, Math.max(6, bd.half + 1), rings.color, k > 0);
        });
      }
    };
    /** Encima, en HTML: los iconos con su cuenta, la diana sobre el blanco y «¡Parada!». */
    const marks = () => {
      if (!overlay || !combat) return;
      if (!plan || reported) return overlay.clear();
      const k = sceneRef.current.k;
      const ox = c.offsetLeft;
      const oy = c.offsetTop;
      const nameOf = (id: string) => combat.unit(id)?.name.split(' ')[0] ?? id;
      const badges: BadgeAt[] = [];
      for (const f of plan.shown) {
        const u = combat.unit(f.body.id)!;
        const view = intentView(u, nameOf);
        if (view)
          badges.push({ key: u.id, x: ox + f.body.x * k, y: oy + (f.body.top - 3) * k, view });
      }
      const flags: FlagAt[] = [];
      for (const h of plan.aimed) {
        const by = fi.find((f) => f.intent.to[0] === h.id);
        const fam = by ? MOVES[by.intent.move].family : 'uno';
        flags.push({
          key: `d${h.id}`,
          kind: 'diana',
          x: ox + h.x * k,
          y: oy + (h.top - 1) * k,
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
          x: ox + bd.x * k,
          y: oy + (bd.top - 4) * k,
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
      // El jefe ruge al llegar el grupo (y se quita el cartel de la entrada al empezar).
      if (kind && at >= -1.5 && at - dt < -1.5 && !muted) audio.play('roar', 0.8);
      if (at >= 0 && at - dt < 0) setCartel(false);
      // La simulación va por delante de la escena (`LAG`).
      advance(at + LAG);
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
            filas: filasDe(ctl.current.wide),
            ...(at >= T ? { fin: { won, at: T } } : {}),
          },
          suelo: (b) => suelo(b, at),
        };
        v.draw(ctx, m, wall, { travel: Math.min(0, at) * PASO });
        marks();
      }
      // El acercamiento y el temblor, sobre el lienzo.
      const z = impact.zoom;
      const sh = impact.shake;
      const css =
        z > 1.001 || sh.x || sh.y
          ? `translate(${sh.x.toFixed(1)}px, ${sh.y.toFixed(1)}px) scale(${z.toFixed(3)})`
          : '';
      if (css !== shown) c.style.transform = shown = css;
      // Las barras, unas diez veces por segundo.
      if ((ui += real) > 0.1) {
        ui = 0;
        if (combat) {
          setParty(crewOf(combat, fight, first?.orden));
          // El cartel de Alerta, solo los primeros segundos de pelea (y solo si alguien la lleva).
          setAlerta(alertas.length && at >= -0.5 && combat.t < 2.5 ? alertas : null);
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
      for (const [i, h] of fight.heroes.entries()) {
        const u = combat.unit(h.id);
        if (u && alive(u) && inBox(v.cajas.heroes[i], 3)) return h.id;
      }
      return null;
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

  const controls = sim && phase === 'fight' && (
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
            if (!playing) return;
            // Tocar a un héroe en la escena lo elige (cámara lenta); con uno elegido, tocar a un
            // enemigo le manda a por él, y tocar fuera lo suelta (T3.3).
            const hero = heroAt(e.clientX, e.clientY);
            if (hero) return setChosen(chosen === hero ? null : hero);
            if (!chosen) return;
            const to = foeAt(e.clientX, e.clientY);
            if (to) order({ who: chosen, kind: 'target', to });
            setChosen(null);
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
        {slow && playing && phase === 'fight' && (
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
        {paused && phase === 'fight' && (
          <span class="fight-paused" aria-hidden="true">
            {t('expediciones.repeticion.en_pausa')}
          </span>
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
