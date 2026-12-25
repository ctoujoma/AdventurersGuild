import { useEffect, useRef, useState } from 'preact/hooks';
import { audio } from '../audio/audio';
import type { BossFight, GameState } from '../core/model';
import { ESCRITORIO, type Encuadre, encuadre } from '../world/visor/encuadre';
import { Visor } from '../world/visor/escena';
import { WIN_AFTER, fightSpan } from '../world/visor/gente';
import { replayNow } from './expedition';
import { fightFacts } from './fightFacts';
import { Icon } from './icons';
import { Portrait } from './Portrait';
import { t, tx } from '../textos';
import { fighterLook } from './view';

interface Props {
  game: GameState;
  fight: BossFight;
  onClose: () => void;
}

/** Pantalla apaisada: el encuadre ancho del escritorio; vertical (móvil de pie): el cuadro. */
const WIDE = '(min-aspect-ratio: 1/1)';

/**
 * De pie, el cuadro del móvil (156 de ancho) estirado hacia arriba hasta llenar el alto que hay
 * (más cielo y más suelo), entre el cuadro de siempre (140) y 260.
 */
function tallFrame(): Encuadre {
  const w = Math.max(1, innerWidth - 48);
  const h = Math.max(1, innerHeight - 150);
  const tall = Math.round(Math.min(260, Math.max(140, (156 * h) / w)));
  return encuadre(156, tall, 0.42, 0.58, 0.76);
}

/**
 * «Ver la pelea» de una expedición (usuario, 26 de noviembre): la misma escena que el visor en
 * directo (el paraje, la hora, el tiempo y los enemigos con su dibujo), y al acabar, cómo fue.
 * Sustituye, para las expediciones, a la pantalla de las peleas de los encargos. En una ventana
 * flotante centrada, la pelea tan grande como quepa (usuario, 27 de noviembre).
 */
/** La versión de antes (de `main`), para Beta apagada (`core/motor/beta.ts`); se borra al cerrar el rework. */
export function ExpFightReplayViejo({ game, fight: f, onClose }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [done, setDone] = useState(false);
  // Acelerar (usuario, 28 de noviembre): el reloj de la escena corre ×1, ×2 o ×4.
  const [speed, setSpeed] = useState(1);
  const speedRef = useRef(1);
  speedRef.current = speed;
  // F2: pausa (el reloj de la escena se para; el dibujo se queda donde está).
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const skipRef = useRef(false);
  const desk = typeof matchMedia !== 'undefined' && matchMedia(WIDE).matches;
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    const m = replayNow(game, f);
    if (!c || !ctx || !m) return;
    const enc = desk ? ESCRITORIO : tallFrame();
    c.width = enc.w;
    c.height = enc.h;
    c.style.setProperty('--replay-ar', `${enc.w} / ${enc.h}`);
    c.style.setProperty('--replay-arn', String(enc.w / enc.h));
    // Al empezar, todos en pie (quién cayó se cuenta al final).
    const now = { ...m, crew: m.crew.map((h) => ({ ...h, fate: 'ok' as const })) };
    // La pelea entera, tal cual fue (`world/visor/replay.ts`), y si ganan, como en directo: el
    // grupo lo celebra; luego, el cartel.
    const span = fightSpan(now);
    const end = span + (f.won ? WIN_AFTER : 0.6);
    const after = { ...now, mode: 'walk' as const };
    const visor = new Visor(enc);
    setDone(false);
    setPaused(false);
    audio.play('horn', 0.5);
    let raf = 0;
    let last = -1;
    let prev = performance.now();
    // El reloj de la escena (s): avanza a la velocidad elegida.
    let time = 0;
    skipRef.current = false;
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (ms - prev) / 1000) || 0;
      time += pausedRef.current ? 0 : dt * speedRef.current;
      prev = ms;
      // Al final: la escena salta a cuando acaba la pelea (la celebración se ve igual).
      if (skipRef.current) {
        skipRef.current = false;
        setPaused(false);
        time = Math.max(time, span);
      }
      const tick = Math.floor(time * 12);
      if (tick === last) return;
      last = tick;
      if (time >= end) {
        cancelAnimationFrame(raf);
        setDone(true);
        audio.play(f.won ? 'cheer' : 'thud', 0.6);
        if (!f.won) audio.sting('derrota');
        return;
      }
      visor.draw(ctx, time < span || !f.won ? now : after, time);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [run]);
  const facts = done ? fightFacts(f) : {};
  const nameOf = (id: string) => f.heroes.find((h) => h.id === id)?.name.split(' ')[0] ?? '';
  return (
    <div class="card-backdrop replay-backdrop" onClick={onClose}>
      <article
        class={`replay-win ${desk ? 'is-wide' : 'is-tall'}`}
        onClick={(e) => e.stopPropagation()}
        aria-label={t('expediciones.repeticion.titulo')}
      >
        {/* F2: lugar encima y el título debajo; para salir, «Seguir» o tocar fuera (sin X). */}
        <header class="replay-head">
          <span class="eyebrow">{tx(f.where)}</span>
          <h3>{tx(f.foe)}</h3>
        </header>
        <div class="replay-stage">
          <canvas ref={canvas} class="replay-canvas pixel" role="img" aria-label={tx(f.foe)} />
          {paused && !done && (
            <span class="replay-paused" aria-hidden="true">
              {t('expediciones.repeticion.en_pausa')}
            </span>
          )}
          {done && (
            <div class={`exp-replay-end ${f.won ? 'is-won' : 'is-lost'}`} role="status">
              <b class="replay-end-head">
                {f.won ? t('expediciones.repeticion.ganan') : t('expediciones.repeticion.pierden')}
              </b>
              <ul class="replay-crew">
                {f.heroes.map((h) => (
                  <li key={h.id} class={`is-${h.fate}`}>
                    <Portrait
                      look={fighterLook(game, h)}
                      marks={{
                        eyepatch: h.eyepatch,
                        scar: h.scar,
                        injured: h.fate === 'herido',
                      }}
                      scale={1}
                      alive={false}
                    />
                    <span>{h.name.split(' ')[0]}</span>
                    <small>{t('expediciones.repeticion.queda', { estado: h.fate })}</small>
                  </li>
                ))}
              </ul>
              {facts.best && (
                <p class="replay-fact">
                  {t('expediciones.repeticion.mejor_golpe', {
                    quien: nameOf(facts.best.id),
                    n: facts.best.amount,
                    critico: facts.best.crit ? 'si' : 'no',
                  })}
                </p>
              )}
              {facts.top && facts.top.id !== facts.best?.id && (
                <p class="replay-fact">
                  {t('expediciones.repeticion.mas_quito', { quien: nameOf(facts.top.id) })}
                </p>
              )}
            </div>
          )}
        </div>
        {/* F2: mientras dura, los mandos (pausa · velocidad · al final); al acabar, otra vez o seguir. */}
        <div class="exp-replay-acts">
          {!done ? (
            <>
              <button
                class="btn btn-wood"
                aria-pressed={paused}
                aria-label={
                  paused ? t('expediciones.repeticion.seguir') : t('expediciones.repeticion.pausa')
                }
                onClick={() => setPaused((p) => !p)}
              >
                <Icon name={paused ? 'avance' : 'pausa'} size={14} />
              </button>
              <button
                class="btn btn-wood"
                aria-pressed={speed > 1}
                onClick={() => setSpeed((v) => (v >= 4 ? 1 : v * 2))}
              >
                <Icon name="avance" size={10} />{' '}
                {t('expediciones.repeticion.velocidad', { n: speed })}
              </button>
              <button class="btn btn-wood" onClick={() => (skipRef.current = true)}>
                {t('expediciones.repeticion.saltar')}
              </button>
            </>
          ) : (
            <>
              <button class="btn btn-wood" onClick={() => setRun((r) => r + 1)}>
                <Icon name="espadas" size={14} /> {t('expediciones.repeticion.otra_vez')}
              </button>
              <button class="btn btn-gold" onClick={onClose}>
                {t('expediciones.repeticion.seguir')}
              </button>
            </>
          )}
        </div>
      </article>
    </div>
  );
}
