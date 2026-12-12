import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ARENA, arenaBuffer } from '../art/arenas';
import { bufferCanvas } from '../art/canvas';
import { generateLook, type HeroLook } from '../art/heroes/look';
import { audio } from '../audio/audio';
import { haptic } from '../platform/haptics';
import { STEP, type Order } from '../core/combat';
import { engineFor, type CombatRun } from '../core/motor';
import { alive } from '../core/fight';
import { phaseMarks } from '../data/enemigos';
import type { BossFight as Fight, GameState } from '../core/model';
import { BOSSES, type BossKind } from '../data/bosses';
import { PLACE_INFO, placeName } from '../data/places';
import { Battle } from '../world/battle';
import { lightSprite } from '../world/lighting';
import { Particles } from '../world/particles';
import {
  SUMMON_FX,
  choiceRings,
  drawAro,
  drawSummon,
  drawTele,
  planIntents,
  type Body,
  type FoeIntent,
} from '../world/intenciones';
import { FightCrew, crewCard, type CrewCard } from './FightCrew';
import { FightControls, FoeBar, type FoeChip } from './FightHud';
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

/** Arma la pelea a partir de lo guardado en el informe (vale igual para repetirla). */
function battleOf(
  fight: Fight,
  width: number,
  hooks: ConstructorParameters<typeof Battle>[1],
  live: boolean,
): Battle {
  return new Battle(
    {
      won: fight.won,
      bandits: 0,
      defenders: fight.heroes.map((h) => ({
        id: h.id,
        look: generateLook(h.seed, h.cls, h.sex),
        marks: { eyepatch: h.eyepatch, scar: h.scar, gear: h.gear },
        hurt: !live && h.fate !== 'ok',
      })),
      arena: { boss: fight.boss, minions: BOSSES[fight.boss].minions, width },
      live,
    },
    hooks,
  );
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
function foesOf(c: CombatRun, name: string): FoeChip[] {
  const broken = brokenNow(c.events, c.t, byStep(STEP));
  const nameOf = (id: string) => {
    const x = c.unit(id);
    return x ? (x.kind === 'jefe' ? name : x.name.split(' ')[0]!) : id;
  };
  return c.foes().map((u) => ({
    id: u.id,
    name: u.kind === 'jefe' ? name : u.name,
    hp: Math.max(0, u.hp) / u.max,
    now: Math.max(0, u.hp),
    max: Math.round(u.max),
    down: !alive(u),
    big: u.kind === 'jefe',
    intent: intentView(u, nameOf, broken.get(u.id)),
    phase: phaseView(u),
  }));
}

/** El color de la primera fila del fondo (el cielo, para lo que sobra por arriba en vertical). */
function skyOf(terrain: Parameters<typeof arenaBuffer>[0]): string {
  const v = arenaBuffer(terrain).data[4] ?? 0;
  return `rgb(${v & 255}, ${(v >> 8) & 255}, ${(v >> 16) & 255})`;
}

/**
 * La pelea contra el jefe (o una de expedición o de encargo con la arena), a pantalla completa
 * con la cara común (T1.2): arriba los enemigos con su vida y los mandos; en medio la escena, que
 * la llena; abajo las tarjetas del grupo. Con la pelea de verdad (`fight.sim`), la manda la
 * simulación y, si se juega, el jugador elige blancos (arrastrando o tocando), lanza las
 * habilidades y se cubre cuando el jefe avisa. Cada golpe pesa (`impact.ts`) y el que la acaba va
 * a cámara lenta; luego, el cartel y la pantalla de resultado (con «Ver otra vez»).
 */
export function BossFight({ fight, game, onClose, onResult, auto = false, onAuto }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const skipRef = useRef(() => {});
  const combatRef = useRef<CombatRun | null>(null);
  const battleRef = useRef<Battle | null>(null);
  /** La vista: alto (en px del escenario), dónde cae el escenario y el aumento del lienzo. */
  const camRef = useRef({ vh: ARENA.h as number, oy: 0, k: 1, still: true });
  /** Las órdenes que dio el jugador en directo (para «Ver otra vez»). */
  const liveOrders = useRef<Order[] | null>(null);
  const seconds = useRef(0);
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<Phase>('fight');
  const [foes, setFoes] = useState<FoeChip[]>([]);
  const [party, setParty] = useState<CrewCard[]>([]);
  /** El rótulo al pasar un jefe de fase (T3.3). */
  const [rotulo, setRotulo] = useState<string | null>(null);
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
  ctl.current = { speed, paused, auto, chosen, slow, wide };
  const boss = BOSSES[fight.boss];
  const terrain = fight.terrain ?? PLACE_INFO[fight.place]?.terrain ?? 'campo';
  // Pelea de expedición: su enemigo y dónde, en vez del jefe y su lugar.
  const foeName = fight.foe ? tx(fight.foe) : boss.name;
  const where = fight.where
    ? tx(fight.where)
    : t('paneles.bossfight.de_noche', { lugar: placeName(fight.place) });
  const sim = fight.sim;
  // En directo solo la primera vez («Ver otra vez» la repite con las órdenes que se dieron).
  const live = !!sim && !!onResult && run === 0;
  // Con «Auto» se sigue pudiendo tocar a un héroe (usuario, 12 de diciembre).
  const playing = live;
  // En vertical se encuadra más cerca (el escenario recortado por los lados).
  const [viewW] = useState(() => (window.innerWidth < window.innerHeight ? 168 : ARENA.w));

  useEffect(() => {
    setPhase('fight');
    setChosen(null);
    setPaused(false);
    setRotulo(null);
    const overlay = stage.current
      ? new IntentOverlay(stage.current, () => !ctl.current.wide)
      : null;
    /** Las invocaciones de ahora (su efecto): a quién y cuándo (s de escena). */
    const summons: { to: string; from: string; at: number }[] = [];
    let rotuloOff = 0;
    const c = canvas.current!;
    const ctx = c.getContext('2d')!;
    const particles = new Particles();
    const impact = new Impact();
    let muted = false;
    const b = battleOf(
      fight,
      viewW,
      {
        feetAt: () => ARENA.ground,
        burst: (kind, x, y, n) => {
          for (let i = 0; i < n; i++) particles.spawn(kind, x, y);
        },
        coin: () => {},
        sound: (name, vol) => {
          if (!muted) audio.play(name, vol ?? 1);
        },
      },
      !!sim,
    );
    battleRef.current = b;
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
    // Con el motor nuevo (Beta, T2.3): el orden del primer golpe y quién pega al instante (Alerta).
    const first =
      combat && engine && engine.version >= 2 ? ordenPrimerGolpe(combat.heroes()) : null;
    const alertas = first?.alerta.map((id) => combat!.unit(id)!.name.split(' ')[0]!) ?? [];
    setAlerta(null);
    let seen = 0;
    let acc = 0;
    let reported = false;
    /** El paso del golpe fuerte del jefe (los golpes de ese paso, suyos, tiemblan). */
    let bigStep = -1;
    /** Lo que se ve en la escena: lo que pasa en la simulación. */
    const follow = () => {
      if (!combat) return;
      const isHero = (id: string) => combat.unit(id)?.side === 'h';
      const asks = isLive && !ctl.current.auto;
      for (; seen < combat.events.length; seen++) {
        const e = combat.events[seen]!;
        b.event(e, isHero, asks);
        if (e.kind === 'special') bigStep = e.step;
        else if (e.kind === 'summon') summons.push({ to: e.to, from: e.from, at: b.t });
        else if (e.kind === 'phase' && !muted) {
          // El rótulo de la fase nueva (T3.3), un par de segundos.
          const name = phaseMarks(combat.unit(e.from)?.foe)[e.phase - 1]?.name;
          if (name) {
            setRotulo(say(`peleas.fases.${name}`));
            clearTimeout(rotuloOff);
            rotuloOff = window.setTimeout(() => setRotulo(null), 2200);
          }
        } else if (e.kind === 'hit' && !muted) {
          const kind: BlowKind = e.crit
            ? 'critico'
            : e.step === bigStep && !isHero(e.from)
              ? 'fuerte'
              : 'golpe';
          impact.blow(kind);
        }
      }
      for (const u of combat.units) {
        b.setHp(u.id, u.hp / u.max);
        if (u.target) b.aim(u.id, u.target);
      }
      if (combat.result && !reported) {
        reported = true;
        b.end(combat.result.won);
        setWon(combat.result.won);
        setChosen(null);
        overlay?.clear();
        seconds.current = combat.result.steps * engine!.STEP;
        // El golpe que la acaba: a cámara lenta, acercándose al que cae (si lo hay).
        const last = [...combat.events].reverse().find((e) => e.kind === 'down');
        if (!muted) impact.finale(last ? b.where(last.to) : null);
        if (isLive) {
          liveOrders.current = [...combat.orders];
          onResult!(combat.orders);
        }
      }
    };
    // Para las capturas (`tools/shots/`): la pelea, a mano desde la consola.
    if (location.hash === '#debug')
      Object.assign(window as unknown as Record<string, unknown>, {
        __battle: b,
        __combat: combat,
        __impact: impact,
      });
    const light = document.createElement('canvas');
    light.width = viewW;
    light.height = ARENA.h;
    const lctx = light.getContext('2d')!;
    const back = bufferCanvas(arenaBuffer(terrain));
    const sky = skyOf(terrain);
    /**
     * La vista llena el sitio que le toca: el escenario a lo ancho y, a lo alto, recortado (más
     * por arriba) o, si sobra (de pie), con cielo encima. A aumentos enteros (pixel art nítido).
     */
    const fit = () => {
      const cw = c.clientWidth || 1;
      const ch = c.clientHeight || 1;
      const vh = Math.max(60, Math.round((viewW * ch) / cw));
      const k = Math.max(1, Math.round((cw * devicePixelRatio) / viewW));
      if (c.width !== viewW * k || c.height !== vh * k) {
        c.width = viewW * k;
        c.height = vh * k;
      }
      const oy = vh >= ARENA.h ? vh - ARENA.h : -Math.round((ARENA.h - vh) * 0.8);
      camRef.current = { vh, oy, k, still: impact.zoom < 1.001 };
      ctx.imageSmoothingEnabled = false;
    };
    /**
     * T3.3: lo de la intención en la escena. En el suelo (en el lienzo, siempre rojo y al píxel), la
     * telegrafía de las dos más próximas, los aros del héroe elegido y sus blancos y el efecto de
     * invocar; encima (en HTML), los iconos con su cuenta, la diana sobre el blanco y «¡Parada!».
     */
    const intents = (combat: CombatRun) => {
      const body = (id: string): Body | null => {
        const s = b.spot(id);
        return s ? { id, x: s.x + s.w / 2, feet: s.y + s.h, top: s.y, half: s.w / 2 } : null;
      };
      const heroes = combat
        .heroes()
        .map((u) => body(u.id))
        .filter((x): x is Body => !!x);
      const fi: FoeIntent[] = [];
      for (const u of combat.foes()) {
        const bd = u.intent && alive(u) ? body(u.id) : null;
        if (bd) fi.push({ body: bd, intent: u.intent! });
      }
      const plan = planIntents(fi, heroes);
      drawTele(ctx, plan.tele, b.t);
      // El elegido: aro dorado; bajo sus blancos, aros (el que toca, entero).
      const who = ctl.current.chosen;
      const ch = who ? combat.choices!(who) : null;
      if (who && ch) {
        const me = body(who);
        if (me) drawAro(ctx, me.x, me.feet, 7, '#feae34', false);
        const rings = choiceRings(ch, (id) => combat.unit(id)?.intent);
        rings.ids.forEach((id, k) => {
          const bd = body(id);
          if (bd && id !== who)
            drawAro(ctx, bd.x, bd.feet, Math.max(6, bd.half + 1), rings.color, k > 0);
        });
      }
      for (let k = summons.length - 1; k >= 0; k--) {
        const sm = summons[k]!;
        if (b.t - sm.at > SUMMON_FX) summons.splice(k, 1);
        else {
          const bd = body(sm.to) ?? body(sm.from);
          if (bd) drawSummon(ctx, bd.x, bd.feet, b.t - sm.at);
        }
      }
      // Encima, en la pantalla.
      if (!overlay) return;
      const cv = canvas.current!;
      const { vh, oy } = camRef.current;
      const sx = cv.clientWidth / viewW;
      const sy = cv.clientHeight / vh;
      const nameOf = (id: string) => combat.unit(id)?.name.split(' ')[0] ?? id;
      const badges: BadgeAt[] = [];
      for (const f of plan.shown) {
        const u = combat.unit(f.body.id)!;
        const view = intentView(u, nameOf);
        // Por encima de la barra fina de vida (`battle.ts`, a 6 px sobre la cabeza).
        if (view) badges.push({ key: u.id, x: f.body.x * sx, y: (f.body.top - 8 + oy) * sy, view });
      }
      const flags: FlagAt[] = [];
      for (const h of plan.aimed) {
        const by = fi.find((f) => f.intent.to[0] === h.id);
        const fam = by ? MOVES[by.intent.move].family : 'uno';
        flags.push({
          key: `d${h.id}`,
          kind: 'diana',
          x: h.x * sx,
          y: (h.top - 1 + oy) * sy,
          color: FAMILY_HEX[fam],
          icon: 'debil',
        });
      }
      for (const [id, br] of brokenNow(combat.events, combat.t, byStep(STEP))) {
        const bd = body(id);
        if (!bd) continue;
        flags.push({
          key: `r${id}`,
          kind: 'roto',
          x: bd.x * sx,
          y: (bd.top - 4 + oy) * sy,
          color: FAMILY_HEX[MOVES[br.move].family],
          text: say(`peleas.respuesta.${br.how}`),
        });
      }
      overlay.update(badges, flags);
    };
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let ui = 0;
    let bannerLeft = -1;
    const frame = (now: number) => {
      const real = Math.min(0.05, (now - last) / 1000);
      last = now;
      impact.speed = ctl.current.speed * (ctl.current.slow ? SLOW : 1);
      const dt = ctl.current.paused ? 0 : impact.step(real);
      t += dt;
      // Se para justo antes del final para que la escena quede quieta con el desenlace.
      if (b.t + dt < b.duration - 0.05) b.update(dt);
      else if (!combat && bannerLeft < 0) {
        // Las peleas de antes (sin la de verdad guardada): su final de siempre.
        bannerLeft = 0;
        setPhase('result');
      }
      // La simulación arranca cuando el grupo llega a la pelea.
      if (combat && engine && !combat.result && b.t >= b.fightAt) {
        acc += dt;
        while (acc >= engine.STEP && !combat.result) {
          acc -= engine.STEP;
          combat.tick();
        }
      }
      follow();
      particles.update(dt, t);
      // Tras la cámara lenta, el cartel; y luego, el resultado.
      if (reported && impact.settled && bannerLeft < 0) {
        bannerLeft = BANNER;
        setPhase('banner');
      } else if (bannerLeft > 0 && !ctl.current.paused) {
        bannerLeft -= real;
        if (bannerLeft <= 0) {
          bannerLeft = 0;
          setPhase('result');
        }
      }
      fit();
      const { oy, k } = camRef.current;
      const z = impact.zoom;
      const sh = impact.shake;
      const at = impact.at ?? { x: viewW / 2, y: ARENA.ground - 20 };
      const fy = at.y + oy;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.setTransform(
        k * z,
        0,
        0,
        k * z,
        k * (at.x - at.x * z) + sh.x * devicePixelRatio,
        k * ((oy - fy) * z + fy) + sh.y * devicePixelRatio,
      );
      ctx.drawImage(back, Math.round((viewW - ARENA.w) / 2), 0);
      b.draw(ctx, 0, 0);
      particles.draw(ctx, 0, 0, t);
      // Luz de noche: penumbra azulada y, encima, el fuego y la magia de la pelea.
      lctx.globalCompositeOperation = 'copy';
      lctx.fillStyle = 'rgb(150, 160, 210)';
      lctx.fillRect(0, 0, viewW, ARENA.h);
      lctx.globalCompositeOperation = 'lighter';
      for (const l of b.lights())
        lctx.drawImage(lightSprite(l.r, l.color, 0.9), l.x - l.r, l.y - l.r);
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(light, 0, 0);
      // El cielo que sobra por arriba (de pie), con la misma penumbra.
      if (oy > 0) {
        ctx.fillStyle = 'rgb(150, 160, 210)';
        ctx.fillRect(-8, -oy - 8, viewW + 16, oy + 8);
      }
      ctx.globalCompositeOperation = 'source-over';
      if (combat?.choices && !reported) intents(combat);
      b.drawFx(ctx, 0, 0);
      // Las bandas negras de la cámara lenta.
      const band = Math.round(c.height * 0.08 * impact.bands);
      if (band > 0) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, c.width, band);
        ctx.fillRect(0, c.height - band, c.width, band);
      }
      // Las barras, unas diez veces por segundo.
      if ((ui += real) > 0.1) {
        ui = 0;
        if (combat) {
          setParty(crewOf(combat, fight, first?.orden));
          // El cartel de Alerta, solo los primeros segundos de pelea (y solo si alguien la lleva).
          setAlerta(alertas.length && b.t >= b.fightAt - 0.5 && combat.t < 2.5 ? alertas : null);
          setFoes(foesOf(combat, foeName));
        } else setFoes([{ id: 'jefe', name: foeName, hp: b.bossHp ?? 1, down: false, big: true }]);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    // Saltar: se adelanta la pelea en silencio hasta el desenlace (sin más órdenes) y al resultado.
    skipRef.current = () => {
      muted = true;
      if (combat) {
        while (b.t < b.fightAt) b.update(1 / 30);
        while (!combat.result) combat.tick();
        follow();
      }
      while (b.t < b.duration - 0.5) b.update(1 / 30);
      muted = false;
      impact.skip();
      setPaused(false);
      bannerLeft = 0;
      setPhase('result');
    };
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(rotuloOff);
      overlay?.clear();
    };
  }, [fight, run]);

  /** De la pantalla al escenario (sin el acercamiento del final). */
  const toArena = (clientX: number, clientY: number) => {
    const c = canvas.current;
    if (!c) return null;
    const r = c.getBoundingClientRect();
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null;
    const { vh, oy } = camRef.current;
    return {
      x: ((clientX - r.left) / r.width) * viewW,
      y: ((clientY - r.top) / r.height) * vh - oy,
    };
  };

  /** Qué enemigo hay en un punto de la pantalla. */
  const foeAt = (clientX: number, clientY: number): string | null => {
    const b = battleRef.current;
    const combat = combatRef.current;
    const p = toArena(clientX, clientY);
    if (!b || !combat || !p) return null;
    // Los esbirros primero (son más pequeños y van delante del jefe).
    const list = combat.foes().filter((f) => f.hp > 0);
    list.sort((a, b2) => (a.kind === 'jefe' ? 1 : 0) - (b2.kind === 'jefe' ? 1 : 0));
    for (const f of list) {
      const s = b.spot(f.id);
      if (s && p.x >= s.x - 3 && p.x <= s.x + s.w + 3 && p.y >= s.y - 3 && p.y <= s.y + s.h + 3)
        return f.id;
    }
    return null;
  };

  /** El héroe que hay en un punto de la pantalla (con margen): tocarlo lo elige (T3.3). */
  const heroAt = (clientX: number, clientY: number): string | null => {
    const b = battleRef.current;
    const combat = combatRef.current;
    const p = toArena(clientX, clientY);
    if (!b || !combat || !p) return null;
    for (const h of combat.heroes()) {
      if (h.hp <= 0) continue;
      const s = b.spot(h.id);
      if (s && p.x >= s.x - 4 && p.x <= s.x + s.w + 4 && p.y >= s.y - 8 && p.y <= s.y + s.h)
        return h.id;
    }
    return null;
  };

  /** El recorte del dibujo de un enemigo, sacado de la propia escena (para su ficha de arriba). */
  const thumb = useMemo(
    () => (id: string, cv: HTMLCanvasElement) => {
      const c = canvas.current;
      const s = battleRef.current?.spot(id);
      const { oy, k, still } = camRef.current;
      if (!c || !s || !still) return;
      // Del jefe, la cabeza (mira a la izquierda); de un esbirro, de la cabeza al pecho.
      const big = id === 'jefe';
      const w = big ? Math.max(16, s.w * 0.5) : s.w + 8;
      const h = Math.round(w * 0.85);
      const x = big ? s.x : s.x - 4;
      const y = s.y - 2;
      const W = Math.round(w);
      if (cv.width !== W) cv.width = W;
      if (cv.height !== h) cv.height = h;
      const g = cv.getContext('2d')!;
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, W, h);
      g.drawImage(c, x * k, (y + oy) * k, w * k, h * k, 0, 0, W, h);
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

  // La línea de qué hacer con el elegido (T3.3).
  const hint = useMemo(() => {
    const h = chosen ? party.find((x) => x.id === chosen) : null;
    const atk = h?.acts?.find((a) => a.kind === 'ataque');
    const resp = h?.acts?.find((a) => a.kind === 'respuesta');
    if (!h || !resp) return null;
    const foe = resp.now && resp.to ? foes.find((f) => f.id === resp.to) : null;
    return foe
      ? t('peleas.elegido.para', { nombre: h.name, respuesta: resp.name, enemigo: foe.name })
      : t('peleas.elegido.linea', {
          nombre: h.name,
          respuesta: resp.name,
          ataque: atk?.name ?? '',
        });
  }, [chosen, party, foes]);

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
      help={playing ? t('peleas.elegido.ayuda') : undefined}
    />
  );
  const banner = fight.foe
    ? t(won ? 'paneles.bossfight.expedicion_gana' : 'paneles.bossfight.expedicion_pierde')
    : won
      ? boss.win
      : boss.lose;

  return (
    <div
      class={`fight bossfight is-${phase}`}
      role="dialog"
      aria-label={t('paneles.bossfight.pelea_contra', { short: fight.foe ? foeName : boss.short })}
    >
      <FoeBar foes={foes} thumb={sim ? thumb : undefined} eyebrow={where}>
        {wide && controls}
      </FoeBar>
      <div class="fight-stage" ref={stage}>
        <canvas
          ref={canvas}
          class={`fight-canvas ${chosen ? 'is-aiming' : ''}`}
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
            {hint && (
              <p class="fight-hint" role="status">
                {hint}
              </p>
            )}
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
            <button class="btn btn-gold" onClick={onWatch}>
              <span>{t('paneles.bossfight.ver_la_pelea')}</span>
              <small>{t('paneles.bossfight.desde_el_principio')}</small>
            </button>
            <button class="btn btn-wood" onClick={onAuto}>
              <span>{t('paneles.bossfight.que_se_las_apanen')}</span>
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
