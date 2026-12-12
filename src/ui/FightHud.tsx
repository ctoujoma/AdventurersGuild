/**
 * La cara común de las peleas (T1.2, maquetas aprobadas): arriba, los enemigos con su vida (un
 * recorte de su propio dibujo, el nombre, la vida con el trozo recién perdido en blanco y el
 * hueco de la intención, que llega en F3); y los mandos (×1/×2, «Auto», «Saltar»;
 * en las repeticiones, pausa y ×4). Vale igual para el jefe, el visor y el asalto. Las tarjetas de
 * los nuestros, abajo, son `FightCrew`.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './icons';
import type { IntentView } from './intenciones';
import { IntentRing } from './PixIcon';
import { t } from '../textos';

/** Un enemigo en la barra de arriba. */
export interface FoeChip {
  id: string;
  name: string;
  /** Vida (0–1). */
  hp: number;
  /** Vida y máximo en cifras (si se saben). */
  now?: number;
  max?: number;
  down: boolean;
  /** Lo que lleva o hace (el saco del bandido…). */
  tag?: string;
  /** El grande (el jefe): ficha ancha, con las cifras y el hueco de la intención. */
  big?: boolean;
  /**
   * Con Beta (T3.3): su intención (en el grande, icono, nombre y a por quién; en los pequeños,
   * solo el icono con los segundos) y las marcas de sus fases en la vida (con la chapa de la que va).
   */
  intent?: IntentView;
  phase?: { marks: number[]; badge?: string };
}

interface BarProps {
  foes: FoeChip[];
  /** Pinta el recorte del dibujo de un enemigo en su lienzo (se llama a menudo mientras vive). */
  thumb?: (id: string, cv: HTMLCanvasElement) => void;
  /** Antetítulo y título (dónde y qué pelea), a la izquierda; o un cartel (el asalto). */
  eyebrow?: string;
  title?: string;
  banner?: string;
  /** A la derecha (los mandos, en escritorio). */
  children?: preact.ComponentChildren;
}

/** La barra de arriba: dónde, los enemigos y, a la derecha, lo que se le pase (los mandos). */
export function FoeBar({ foes, thumb, eyebrow, title, banner, children }: BarProps) {
  const canvases = useRef(new Map<string, HTMLCanvasElement>());
  const live = useRef(foes);
  live.current = foes;
  useEffect(() => {
    if (!thumb) return;
    const paint = () => {
      for (const f of live.current) {
        const cv = canvases.current.get(f.id);
        // El caído se queda con su último recorte (en gris).
        if (cv && (!f.down || !cv.dataset.painted)) {
          thumb(f.id, cv);
          cv.dataset.painted = '1';
        }
      }
    };
    paint();
    const id = window.setInterval(paint, 250);
    return () => clearInterval(id);
  }, [thumb]);
  return (
    <header class="fbar">
      {(eyebrow || title) && (
        <div class="fbar-where">
          {eyebrow && <span class="eyebrow">{eyebrow}</span>}
          {title && <b>{title}</b>}
        </div>
      )}
      {banner && <b class="fbar-banner">{banner}</b>}
      <ul class="fbar-foes" aria-label={t('paneles.pelea.enemigos')}>
        {foes.map((f) => (
          <li
            key={f.id}
            class={`fchip ${f.down ? 'is-down' : ''} ${f.big ? 'is-big' : ''}`}
            aria-label={t('paneles.pelea.vida_de', {
              nombre: f.name,
              pct: Math.round(f.hp * 100),
            })}
          >
            {thumb && (
              <canvas
                class="fchip-face pixel"
                aria-hidden="true"
                ref={(el) => {
                  if (el) canvases.current.set(f.id, el);
                  else canvases.current.delete(f.id);
                }}
              />
            )}
            <span class="fchip-body" aria-hidden="true">
              <span class="fchip-name">
                {/* La chapa de la fase, delante: si el nombre no cabe, se corta él. */}
                {f.phase?.badge && <span class="fchip-fase">{f.phase.badge}</span>}
                {f.name}
                {f.tag && <small> · {f.tag}</small>}
              </span>
              <span class="fchip-row">
                <Life hp={f.hp} foe marks={f.phase?.marks} />
                {f.big && f.now !== undefined && f.max !== undefined && (
                  <span class="fchip-num">
                    {t('paneles.pelea.cifra', { n: Math.ceil(f.now), max: f.max })}
                  </span>
                )}
              </span>
            </span>
            {f.intent && !f.down ? (
              f.big ? (
                <span
                  class={`fintent ${f.intent.broken ? 'is-broken' : ''} ${f.intent.plain ? 'is-plain' : ''}`}
                  style={{ '--c': f.intent.color }}
                >
                  <IntentRing
                    icon={f.intent.icon}
                    color={f.intent.color}
                    frac={f.intent.frac}
                    secs={f.intent.plain ? undefined : f.intent.secs}
                    broken={!!f.intent.broken}
                    plain={f.intent.plain}
                  />
                  <span>
                    <b>{f.intent.name}</b>
                    {f.intent.sub && <small>{f.intent.sub}</small>}
                  </span>
                </span>
              ) : (
                <span class="fintent-mini" title={`${f.intent.name} · ${f.intent.sub}`}>
                  <IntentRing
                    icon={f.intent.icon}
                    color={f.intent.color}
                    frac={f.intent.frac}
                    secs={f.intent.plain ? undefined : f.intent.secs}
                    broken={!!f.intent.broken}
                    plain={f.intent.plain}
                    size={28}
                  />
                </span>
              )
            ) : (
              // El hueco de la intención (sin fichas de enemigo: las peleas de antes).
              f.big && <i class="fchip-intent" aria-hidden="true" />
            )}
          </li>
        ))}
      </ul>
      {children}
    </header>
  );
}

/**
 * Una barra de vida con el trozo recién perdido en blanco (se va apagando detrás). `marks`: las
 * fases de un jefe (partes de la vida), marcadas desde el principio (T3.3).
 */
export function Life({
  hp,
  foe,
  low,
  marks,
}: {
  hp: number;
  foe?: boolean;
  low?: boolean;
  marks?: number[];
}) {
  const w = `${Math.max(0, Math.min(1, hp)) * 100}%`;
  return (
    <span class={`fvida ${foe ? 'is-foe' : ''} ${low ? 'is-low' : ''}`}>
      <s style={{ width: w }} />
      <i style={{ width: w }} />
      {marks?.map((m) => (
        <b key={m} class="fvida-fase" style={{ left: `${m * 100}%` }} />
      ))}
    </span>
  );
}

interface CtrlProps {
  /** Repetición (pausa, ×4 y «Saltar») o pelea en directo («Auto» y «Saltar»). */
  replay: boolean;
  speed: number;
  onSpeed: (n: number) => void;
  paused?: boolean;
  onPause?: () => void;
  /** En directo: el interruptor «Auto» (encendido o no). */
  auto?: boolean;
  onAuto?: () => void;
  onSkip: () => void;
  /** La ayuda de gestos (en directo). */
  help?: string;
}

/**
 * Los mandos (usuario, 7 de diciembre): en directo, ×1/×2, «Auto» (T3.3; antes, «Que se las
 * apañen») y «Saltar» al lado; en las repeticiones, pausa, ×1/×2/×4 y «Saltar». En escritorio,
 * Espacio pausa, 1/2 (y 4) cambian la velocidad y S salta.
 */
export function FightControls({
  replay,
  speed,
  onSpeed,
  paused,
  onPause,
  auto,
  onAuto,
  onSkip,
  help,
}: CtrlProps) {
  const [ask, setAsk] = useState(false);
  const speeds = replay ? [1, 2, 4] : [1, 2];
  const keys = useRef({ onSpeed, onPause, onSkip, speeds });
  keys.current = { onSpeed, onPause, onSkip, speeds };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      const k = keys.current;
      if (e.code === 'Space' && k.onPause) {
        e.preventDefault();
        k.onPause();
      } else if (e.key === 's' || e.key === 'S') k.onSkip();
      else {
        const n = Number(e.key);
        if (k.speeds.includes(n)) k.onSpeed(n);
      }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);
  return (
    <div class="fctl" role="toolbar" aria-label={t('paneles.pelea.mandos')}>
      {replay && onPause && (
        <button
          class="btn btn-wood fctl-ico"
          aria-pressed={!!paused}
          aria-label={paused ? t('paneles.pelea.seguir') : t('paneles.pelea.pausa')}
          title={t('paneles.pelea.atajo_pausa')}
          onClick={onPause}
        >
          <Icon name={paused ? 'avance' : 'pausa'} size={12} />
        </button>
      )}
      <span class="fctl-seg">
        {speeds.map((n) => (
          <button
            key={n}
            class="btn btn-wood"
            aria-pressed={speed === n}
            title={t('paneles.pelea.atajo_velocidad', { n })}
            onClick={() => onSpeed(n)}
          >
            {t('paneles.pelea.velocidad', { n })}
          </button>
        ))}
      </span>
      {!replay && onAuto && (
        // «Auto» (usuario, 12 de diciembre): la pelea se juega sola con las tácticas, sin pausas
        // ni cámara lenta; tocar a un héroe sigue valiendo. Se recuerda (ajuste `auto`).
        <button
          class="btn btn-wood fctl-auto"
          aria-pressed={!!auto}
          title={t('peleas.auto.texto')}
          onClick={onAuto}
        >
          {t('peleas.auto.nombre')}
        </button>
      )}
      <button class="btn btn-wood" title={t('paneles.pelea.atajo_saltar')} onClick={onSkip}>
        {t('paneles.pelea.saltar')}
      </button>
      {help && (
        <span class="fctl-help">
          <button
            class="btn btn-wood fctl-ico"
            aria-expanded={ask}
            aria-label={t('paneles.pelea.ayuda')}
            onClick={() => setAsk(!ask)}
          >
            ?
          </button>
          {ask && (
            <p class="fctl-tip" role="note" onClick={() => setAsk(false)}>
              {help}
            </p>
          )}
        </span>
      )}
    </div>
  );
}
