import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { audio } from '../audio/audio';
import { bufferCanvas } from '../art/canvas';
import { alive } from '../core/fight';
import type { BossFight, GameState } from '../core/model';
import { AUMENTO } from '../world/visor/encuadre';
import { Visor } from '../world/visor/escena';
import { WIN_AFTER, coloca, fightSpan, foeFrame, foesOf } from '../world/visor/gente';
import type { MarchNow } from '../world/visor/marcha';
import { replayNow } from './expedition';
import { FightCrew, crewCard, type CrewCard } from './FightCrew';
import { FightControls, FoeBar, type FoeChip } from './FightHud';
import { FightResult, reportOf, resultOf } from './FightResult';
import { timelineOf, unitsAt, type Timeline } from './fightTimeline';
import { Impact, bandas, type BlowKind } from './impact';
import { FIGHT_WIDE, useMedia } from './useWide';
import { aumentoQueCabe, pxCtx, sigueHueco } from './lienzo';
import { nombreDe, recorteCara } from './jefeVisor';
import type { PixelBuffer } from '../art/pixel';
import { drawTele, planIntents, type Body, type FoeIntent } from '../world/intenciones';
import { t, tx } from '../textos';
import { fighterLook } from './view';

interface Props {
  game: GameState;
  fight: BossFight;
  onClose: () => void;
}

/** La pelea, el cartel del final (tras la cámara lenta) y la pantalla de resultado. */
type Phase = 'fight' | 'banner' | 'result';

/**
 * «Ver la pelea» de una expedición o de un encargo sin jefe (usuario, 26 de noviembre): la misma
 * escena que el visor en directo (el paraje, la hora, el tiempo y los enemigos con su dibujo), a
 * pantalla completa con la cara común de las peleas (T1.2): arriba los enemigos con su vida y los
 * mandos de la repetición (pausa, ×1/×2/×4 y «Saltar»); abajo las tarjetas, que aquí no se tocan
 * (las habilidades las lanzó su IA). Cada golpe pesa (`impact.ts`) y, al acabar, el resultado.
 */
export function ExpFightReplay({ game, fight: f, onClose }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  /** Las bandas negras de la cámara lenta del golpe final. */
  const franjas = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<Phase>('fight');
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [foes, setFoes] = useState<FoeChip[]>([]);
  const [crew, setCrew] = useState<CrewCard[]>([]);
  const wide = useMedia(FIGHT_WIDE);
  const ctl = useRef({ speed, paused, wide });
  ctl.current = { speed, paused, wide };
  const skipRef = useRef(false);
  const now = useMemo<MarchNow | null>(() => replayNow(game, f), [f]);
  const tl = useMemo<Timeline | null>(() => (f.sim ? timelineOf(f.sim.setup) : null), [f]);
  const foeName = tx(f.foe);
  // El dibujo de cada enemigo del motor: los del enemigo (o la manada) y detrás sus esbirros.
  const arts = useMemo(() => {
    const out = new Map<string, ReturnType<typeof foesOf>[number]>();
    if (!now || !tl) return out;
    const all = foesOf({ ...now, mode: 'fight' });
    const units = tl.start.filter((u) => u.side === 'e');
    const minions = units.filter((u) => u.kind === 'esbirro');
    const main = Math.max(1, all.length - minions.length);
    let i = 0;
    let j = 0;
    for (const u of units) {
      const art = u.kind === 'esbirro' ? all[main + j++] : all[Math.min(i++, main - 1)];
      if (art) out.set(u.id, art);
    }
    return out;
  }, [now, tl]);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || !now) return;
    // Al empezar, todos en pie (quién cayó se cuenta al final).
    const start = { ...now, crew: now.crew.map((h) => ({ ...h, fate: 'ok' as const })) };
    // La pelea entera, tal cual fue (`world/visor/replay.ts`), y si ganan, como en directo: el
    // grupo lo celebra; luego, el resultado.
    const span = fightSpan(start);
    const end = span + (f.won ? WIN_AFTER : 0.6);
    // Cuándo acaba la pelea de verdad (el último golpe), en segundos de escena.
    const over = tl ? tl.result.steps * tl.STEP : span;
    const after = { ...start, mode: 'walk' as const };
    let last = -1;
    // A aumento entero, del tamaño del hueco (T3.4); al cambiar el hueco, otro visor a su medida.
    let visor: Visor | null = null;
    // El mayor aumento con el que caben todos en su sitio (la manada entera, también).
    const todos = foesOf(start);
    const hueco = sigueHueco(
      c,
      (W, H) =>
        aumentoQueCabe(
          ctl.current.wide ? AUMENTO.ancho : AUMENTO.movil,
          W,
          H,
          ctl.current.wide,
          (e) => coloca(e, start, todos, start.crew.length).cabe,
        ),
      () => ctl.current.wide,
      (enc) => {
        visor = new Visor(enc);
        last = -1;
      },
    );
    // Los avisos (R1): solo la telegrafía en el suelo, mientras el enemigo prepara su golpe. Solo
    // de los enemigos que tienen su muñeco (uno a uno).
    const foeIds = tl ? tl.start.filter((u) => u.side === 'e').map((u) => u.id) : [];
    const foeIx = foeIds.length === todos.length ? new Map(foeIds.map((id, i) => [id, i])) : null;
    const heroIx = new Map(f.heroes.map((h, i) => [h.id, i]));
    const bodyOf = (id: string): Body | null => {
      const hi = heroIx.get(id);
      const j = hi === undefined ? foeIx?.get(id) : undefined;
      const box =
        hi !== undefined ? visor?.cajas.heroes[hi] : j !== undefined ? visor?.cajas.foes[j] : null;
      // Uno que se queda fuera del cuadro (ni con la cámara lejos): sus marcas, solo en la barra.
      if (!box || box.x < 0 || box.x >= c.width) return null;
      return { id, x: box.x, feet: box.feet, top: box.top, half: box.half };
    };
    const suelo = (b: PixelBuffer) => {
      if (!tl || time >= over) return;
      const us = unitsAt(tl, time);
      const heroes = us
        .filter((u) => u.side === 'h' && alive(u))
        .map((u) => bodyOf(u.id))
        .filter((x): x is Body => !!x);
      const fi: FoeIntent[] = [];
      for (const u of us) {
        const bd = u.side === 'e' && u.intent && alive(u) ? bodyOf(u.id) : null;
        if (bd) fi.push({ body: bd, intent: u.intent! });
      }
      drawTele(pxCtx(b), planIntents(fi, heroes).tele, time);
    };
    const impact = new Impact();
    setPhase('fight');
    setPaused(false);
    audio.play('horn', 0.5);
    let raf = 0;
    let prev = performance.now();
    // El reloj de la escena (s): avanza a la velocidad elegida (y se para en cada golpe).
    let time = 0;
    let seen = 0;
    let bigStep = -1;
    let ui = 0;
    let shown = '';
    skipRef.current = false;
    const heroIds = new Set(f.heroes.map((h) => h.id));
    const bars = () => {
      if (!tl) return;
      const us = unitsAt(tl, time);
      setFoes(
        us
          .filter((u) => u.side === 'e')
          .map((u) => ({
            id: u.id,
            name: u.kind === 'esbirro' ? nombreDe(u) : foeName,
            hp: Math.max(0, u.hp) / u.max,
            down: !alive(u),
          })),
      );
      setCrew(
        us
          .filter((u) => u.side === 'h')
          .map((u) => {
            const h = f.heroes.find((x) => x.id === u.id);
            return crewCard(u, {
              name: (h?.name ?? u.name).split(' ')[0]!,
              look: h ? fighterLook(game, h) : undefined,
              marks: h ? { eyepatch: h.eyepatch, scar: h.scar, gear: h.gear } : undefined,
            });
          }),
      );
    };
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      const real = Math.min(0.1, (ms - prev) / 1000) || 0;
      prev = ms;
      impact.speed = ctl.current.speed;
      time += ctl.current.paused ? 0 : impact.step(real);
      // Saltar: la escena salta a cuando acaba la pelea y al resultado.
      if (skipRef.current) {
        skipRef.current = false;
        impact.skip();
        setPaused(false);
        time = end;
      }
      // Los golpes que ya han pasado: pausa, temblor y, el último, la cámara lenta.
      if (tl) {
        for (; seen < tl.events.length && tl.events[seen]!.step * tl.STEP <= time; seen++) {
          const e = tl.events[seen]!;
          if (e.kind === 'special') bigStep = e.step;
          else if (e.kind === 'hit' && time < end) {
            const kind: BlowKind = e.crit
              ? 'critico'
              : e.step === bigStep && !heroIds.has(e.from)
                ? 'fuerte'
                : 'golpe';
            impact.blow(kind);
          }
        }
        if ((ui += real) > 0.1) {
          ui = 0;
          bars();
        }
      }
      if (time >= over && !impact.ended && time < end) impact.finale(null);
      if (impact.settled && time < end) setPhase((p) => (p === 'fight' ? 'banner' : p));
      // El acercamiento y el temblor, sobre el lienzo.
      const z = impact.zoom;
      const sh = impact.shake;
      const css =
        z > 1.001 || sh.x || sh.y
          ? `translate(${sh.x.toFixed(1)}px, ${sh.y.toFixed(1)}px) scale(${z.toFixed(3)})`
          : '';
      if (css !== shown) c.style.transform = shown = css;
      bandas(franjas.current, impact);
      const tick = Math.floor(time * 12);
      if (tick === last) return;
      last = tick;
      if (time >= end) {
        cancelAnimationFrame(raf);
        bars();
        setPhase('result');
        audio.play(f.won ? 'cheer' : 'thud', 0.6);
        if (!f.won) audio.sting('derrota');
        return;
      }
      // `fightU`: por dónde va la pelea, para el visor nuevo cuando cambia el hueco (al salir el
      // cartel del final se va la barra de abajo): si no, la empezaba de cero (los enemigos
      // reaparecían y caían todos a la vez).
      visor?.draw(
        ctx,
        time < span || !f.won ? { ...start, suelo, fightU: Math.min(1, time / span) } : after,
        time,
      );
    };
    bars();
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      hueco.deja();
    };
  }, [run]);

  /** La ficha de un enemigo: su propio dibujo (quieto), la cabeza (o entero, si es pequeño). */
  const thumb = useMemo(
    () => (id: string, cv: HTMLCanvasElement) => {
      const art = arts.get(id);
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
      g.drawImage(bufferCanvas(img), x, y, w, h, 0, 0, w, h);
    },
    [arts],
  );

  const data = useMemo(() => {
    if (phase !== 'result' || !tl) return null;
    const r = tl.result;
    const report = reportOf(game, f);
    return resultOf({
      fight: f,
      events: tl.events,
      units: tl.end,
      won: r.won,
      downed: r.downed,
      hp: r.hp,
      seconds: r.steps * tl.STEP,
      foe: foeName,
      eyebrow: report ? tx(report.title) : tx(f.where),
      game,
    });
  }, [phase, game]);

  const controls = phase === 'fight' && (
    <FightControls
      replay
      speed={speed}
      onSpeed={setSpeed}
      paused={paused}
      onPause={() => setPaused((p) => !p)}
      onSkip={() => (skipRef.current = true)}
    />
  );
  return (
    <div
      class={`fight is-visor is-${phase}`}
      role="dialog"
      aria-label={t('expediciones.repeticion.titulo')}
    >
      <FoeBar foes={foes} thumb={thumb} eyebrow={tx(f.where)} title={foeName}>
        {wide && controls}
      </FoeBar>
      <div class="fight-stage" ref={stage}>
        <canvas ref={canvas} class="fight-canvas pixel" role="img" aria-label={foeName} />
        <div class="fight-bandas" ref={franjas} aria-hidden="true" />
        {phase === 'banner' && (
          <p class={`fight-banner ${f.won ? 'is-won' : 'is-lost'}`} role="status">
            {f.won ? t('expediciones.repeticion.ganan') : t('expediciones.repeticion.pierden')}
          </p>
        )}
        {paused && phase === 'fight' && (
          <span class="fight-paused" aria-hidden="true">
            {t('expediciones.repeticion.en_pausa')}
          </span>
        )}
      </div>
      {phase === 'fight' && (
        <div class="fight-bottom">
          {!wide && controls}
          {crew.length > 0 && (
            <FightCrew
              crew={crew}
              label={t('paneles.bossfight.el_grupo')}
              playing={false}
              tag={t('paneles.pelea.repeticion')}
              onSkill={() => {}}
            />
          )}
        </div>
      )}
      {phase === 'result' &&
        (data ? (
          <FightResult data={data} onAgain={() => setRun((r) => r + 1)} onClose={onClose} />
        ) : (
          // Peleas guardadas sin la de verdad (de antes): solo seguir.
          <div class="fres fres-old">
            <h2 class="fres-title">
              {f.won ? t('expediciones.repeticion.ganan') : t('expediciones.repeticion.pierden')}
            </h2>
            <div class="fres-acts">
              <button class="btn btn-wood" onClick={() => setRun((r) => r + 1)}>
                {t('paneles.resultado.ver_otra_vez')}
              </button>
              <button class="btn btn-gold" onClick={onClose}>
                {t('paneles.resultado.seguir')}
              </button>
            </div>
          </div>
        ))}
    </div>
  );
}
