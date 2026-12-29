/**
 * La cara común de las peleas (T1.2, maquetas aprobadas): arriba, los enemigos con su vida (un
 * recorte de su propio dibujo, el nombre, la vida con el trozo recién perdido en blanco y el
 * hueco de la intención, que llega en F3); y los mandos (×1/×2, «Auto», «Saltar»;
 * en las repeticiones, pausa y ×4). Vale igual para el jefe, el visor y el asalto. Las tarjetas de
 * los nuestros, abajo, son `FightCrew`.
 */
import { useEffect, useRef } from 'preact/hooks';
import { FAMILY_HEX } from '../art/intenciones';
import type { TipoArma } from '../core/armas';
import { MOVES, type ColorR3 } from '../core/movimientos';
import { TipoIcon } from './armaVista';
import { Icon } from './icons';
import { PixIcon } from './PixIcon';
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
  /** Su tipo en el triángulo de las armas (Beta): fijo, no depende de quién le pegue. */
  tipo?: TipoArma | undefined;
  /** Acechador: lleva la marca del salto (va a por los de la segunda línea). */
  acecha?: boolean | undefined;
  /** Los jefes: los colores de especial que para y si ahora puede. */
  replica?: { colores: readonly ColorR3[]; lista: boolean } | undefined;
  /** El grande (el jefe): ficha ancha, con las cifras y el hueco de la intención. */
  big?: boolean;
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
      {foes.length > 0 && (
        <ul class="fbar-foes" aria-label={t('paneles.pelea.enemigos')}>
          {foes.map((f) => (
            <li
              key={f.id}
              class={`fchip ${f.down ? 'is-down' : ''} ${f.big ? 'is-big' : ''}`}
              aria-label={t(f.acecha ? 'paneles.pelea.vida_de_acecha' : 'paneles.pelea.vida_de', {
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
              {f.acecha && (
                <span class="fchip-acecha" aria-hidden="true">
                  <PixIcon id="salto" color={FAMILY_HEX[MOVES.salto.family]} size={14} />
                </span>
              )}
              {f.replica && (
                <span class={`fchip-replica ${f.replica.lista ? '' : 'is-off'}`} aria-hidden="true">
                  {f.replica.colores.map((c) => (
                    <i key={c} style={{ background: FAMILY_HEX[c] }} />
                  ))}
                </span>
              )}
              <span class="fchip-body" aria-hidden="true">
                <span class="fchip-name">
                  {/* La chapa de la fase, delante: si el nombre no cabe, se corta él. */}
                  {f.phase?.badge && <span class="fchip-fase">{f.phase.badge}</span>}
                  {f.tipo && <TipoIcon tipo={f.tipo} size={12} />}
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
              {f.big && <i class="fchip-intent" aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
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
}: CtrlProps) {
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
    <div
      class={`fctl ${replay ? 'is-repe' : ''}`}
      role="toolbar"
      aria-label={t('paneles.pelea.mandos')}
    >
      {replay && (
        <span class="fctl-repe" role="status">
          <b>{t('peleas.manda.repeticion')}</b>
          <small>{t('peleas.manda.repeticion_mira')}</small>
        </span>
      )}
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
    </div>
  );
}

/** Quién manda en una pelea en directo, siempre a la vista: «Auto» (tocarlo lo apaga) o tú. */
export function QuienManda({ auto, onManda }: { auto: boolean; onManda?: () => void }) {
  if (!auto)
    return (
      <div class="fmanda" role="status">
        <b>{t('peleas.manda.tu')}</b>
      </div>
    );
  return (
    <button
      class="fmanda is-auto"
      title={t('peleas.auto.texto')}
      disabled={!onManda}
      onClick={onManda}
    >
      <b>
        <i aria-hidden="true" />
        {t('peleas.manda.auto')}
      </b>
      <small>{t('peleas.manda.auto_toca')}</small>
    </button>
  );
}
