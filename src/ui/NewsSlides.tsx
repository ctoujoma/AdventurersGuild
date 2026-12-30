import { useState } from 'preact/hooks';
import { NEWS_DECKS } from '../data/novedades';
import type { GuideId } from '../data/guides';
import { t } from '../textos';
import { GuideShot } from './GuideCards';
import { Icon } from './icons';

interface Props {
  /** El aviso (`core/novedades.ts`). */
  id: string;
  /** Se cierra (visto); con `guide`, además, abrir esa guía. */
  onClose: (guide?: GuideId) => void;
  /** Se cierra (visto) y se va a entrenar (`Entreno.tsx`), si el aviso invita. */
  onEntrena: () => void;
}

/**
 * Aviso de novedades: diapositivas con imagen y texto que se pasan con los botones o
 * deslizando, como la guía. Al final, «Ver la guía» (si la hay) y «¡Entendido!».
 */
export function NewsSlides({ id, onClose, onEntrena }: Props) {
  const deck = NEWS_DECKS[id];
  const [at, setI] = useState(0);
  if (!deck) return null;
  // Nunca más allá de las suyas (si el aviso cambia con la ventana abierta).
  const i = Math.min(at, deck.slides.length - 1);
  const s = deck.slides[i]!;
  const last = i === deck.slides.length - 1;
  const go = (n: number) => setI(Math.max(0, Math.min(deck.slides.length - 1, n)));
  const title = t(`novedades.${id}.${s.key}.titulo`);
  const name = t('novedades.ui.titulo', { nombre: t(`novedades.${id}.nombre`) });
  return (
    <div class="card-backdrop guide-backdrop" onClick={() => onClose()}>
      <article
        class="guide news"
        role="dialog"
        aria-label={name}
        onClick={(e) => e.stopPropagation()}
      >
        <header class="guide-head">
          <b>{name}</b>
          <button class="btn-icon" aria-label={t('novedades.ui.cerrar')} onClick={() => onClose()}>
            <Icon name="close" size={14} />
          </button>
        </header>
        <GuideShot card={s.card} alt={title} onSwipe={(d) => go(i + d)} />
        <h4 class="guide-title">
          {deck.slides.length > 1 && (
            <small>{t('guias.ui.paso', { n: i + 1, de: deck.slides.length })}</small>
          )}{' '}
          {title}
        </h4>
        <p class="guide-text">{t(`novedades.${id}.${s.key}.texto`)}</p>
        <footer class="guide-foot">
          {last && deck.entreno ? (
            <button class="btn btn-wood" onClick={() => onClose()}>
              {t('novedades.ui.ahora_no')}
            </button>
          ) : last && deck.guide ? (
            <button class="btn btn-wood" onClick={() => onClose(deck.guide)}>
              {t('novedades.ui.ver_guia')}
            </button>
          ) : (
            <button class="btn btn-wood" disabled={i === 0} onClick={() => go(i - 1)}>
              {t('guias.ui.antes')}
            </button>
          )}
          <span class="guide-dots" aria-hidden="true">
            {deck.slides.map((_, k) => (
              <i key={k} class={k === i ? 'on' : ''} />
            ))}
          </span>
          <button
            class="btn btn-gold"
            onClick={() => (!last ? go(i + 1) : deck.entreno ? onEntrena() : onClose())}
          >
            {!last
              ? t('guias.ui.sigue')
              : t(deck.entreno ? 'guias.ui.entrenar' : 'novedades.ui.entendido')}
          </button>
        </footer>
      </article>
    </div>
  );
}
