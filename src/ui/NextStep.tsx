import { useEffect, useState } from 'preact/hooks';
import { Icon } from './icons';
import type { Step } from './nextStep';
import { t } from '../textos';

interface Props {
  steps: Step[];
  /** Silenciados: solo sale si se pide con el «?» (`peek`). */
  muted: boolean;
  peek: boolean;
  onGo: (s: Step) => void;
  onMute: () => void;
  onUnmute: () => void;
  onClosePeek: () => void;
}

/**
 * La franja de «¿Qué hago ahora?» (I5), encima de la barra del día: un consejo, su botón y, si hay
 * más, el contador para pasar al siguiente. La X la silencia (o, pedida con el «?», la cierra).
 */
export function NextStep({ steps, muted, peek, onGo, onMute, onUnmute, onClosePeek }: Props) {
  const [i, setI] = useState(0);
  const key = steps.map((s) => s.id).join('|');
  useEffect(() => setI(0), [key]);
  if (muted && !peek) return null;
  if (!steps.length) {
    if (!peek) return null;
    return (
      <div class="next-step is-empty" role="status">
        <span class="next-txt">
          <b>{t('consejos.nada')}</b>
          {muted && (
            <button class="linklike next-unmute" onClick={onUnmute}>
              {t('consejos.volver')}
            </button>
          )}
        </span>
        <button class="btn-icon next-x" aria-label={t('consejos.cerrar')} onClick={onClosePeek}>
          <Icon name="close" size={10} />
        </button>
      </div>
    );
  }
  const s = steps[Math.min(i, steps.length - 1)]!;
  return (
    <div class={`next-step ${s.urgent ? 'is-urgent' : ''}`} role="status">
      {steps.length > 1 && (
        <button
          class="next-n"
          aria-label={t('consejos.siguiente')}
          onClick={() => setI((i + 1) % steps.length)}
        >
          {t('consejos.cuantos', { i: (i % steps.length) + 1, n: steps.length })} ›
        </button>
      )}
      <span class="next-ic" aria-hidden="true">
        <Icon name={s.icon} size={18} />
      </span>
      <span class="next-txt">
        <b>{s.title}</b>
        <small>{s.sub}</small>
        {muted && (
          <button class="linklike next-unmute" onClick={onUnmute}>
            {t('consejos.volver')}
          </button>
        )}
      </span>
      <button class="btn btn-gold next-go" onClick={() => onGo(s)}>
        {s.act} ›
      </button>
      <button
        class="btn-icon next-x"
        aria-label={t(muted ? 'consejos.cerrar' : 'consejos.silenciar')}
        onClick={muted ? onClosePeek : onMute}
      >
        <Icon name="close" size={10} />
      </button>
    </div>
  );
}
