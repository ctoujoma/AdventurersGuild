import { useRef, useState } from 'preact/hooks';
import { isBeta } from '../core/motor/beta';
import { GUIDE_IDS, GUIDES, type GuideCard, type GuideId } from '../data/guides';
import { t } from '../textos';
import { QueParaQue } from './FightHelp';
import { Icon } from './icons';
import { olvidarLecciones } from './leyenda';

interface Props {
  onClose: () => void;
  /** Abrir directamente esta guía (desde un aviso de novedades). */
  start?: GuideId;
}

/**
 * Ajustes › «Repetir tutoriales»: tarjetas que se pasan con los botones o deslizando, cada una
 * con su captura, un marco que late y una flecha sobre lo que hay que tocar, y el texto abajo.
 * Con una sola guía se abre directa; con varias, se elige primero. Con Beta, además, «Combate»
 * (T3.3): la leyenda «Qué para qué» y volver a enseñar las notas de la primera vez en las peleas.
 */
export function GuideCards({ onClose, start }: Props) {
  const [guide, setGuide] = useState<GuideId | null>(
    start ?? (GUIDE_IDS.length === 1 ? GUIDE_IDS[0]! : null),
  );
  const [combate, setCombate] = useState(false);
  const [again, setAgain] = useState(false);
  const [i, setI] = useState(0);
  const cards = guide ? GUIDES[guide] : [];
  const c = cards[i];
  const go = (n: number) => setI(Math.max(0, Math.min(cards.length - 1, n)));
  const name = guide ? t(`guias.${guide}.nombre`) : combate ? t('guias.combate.nombre') : '';
  const title = c ? t(`guias.${guide}.${c.key}.titulo`) : '';
  return (
    <div class="card-backdrop guide-backdrop" onClick={onClose}>
      <article
        class="guide"
        role="dialog"
        aria-label={t('guias.ui.titulo', { guia: name })}
        onClick={(e) => e.stopPropagation()}
      >
        <header class="guide-head">
          <b>{name ? t('guias.ui.titulo', { guia: name }) : t('guias.ui.elige')}</b>
          <button class="btn-icon" aria-label={t('guias.ui.cerrar')} onClick={onClose}>
            <Icon name="close" size={14} />
          </button>
        </header>
        {!guide && !combate && (
          <div class="guide-pick">
            {GUIDE_IDS.map((g) => (
              <button key={g} class="btn btn-wood" onClick={() => (setGuide(g), setI(0))}>
                {t(`guias.${g}.nombre`)}
              </button>
            ))}
            {isBeta() && (
              <button class="btn btn-wood" onClick={() => setCombate(true)}>
                {t('guias.combate.nombre')}
              </button>
            )}
          </div>
        )}
        {combate && (
          <>
            <p class="guide-text">{t('guias.combate.texto')}</p>
            <div class="guide-combate">
              <b class="guide-combate-head">{t('peleas.leyenda.titulo')}</b>
              <p>{t('peleas.leyenda.regla')}</p>
              <QueParaQue />
            </div>
            <p class="guide-text">{again ? t('guias.combate.hecho') : t('guias.combate.notas')}</p>
            <footer class="guide-foot">
              <button
                class="btn btn-wood"
                disabled={again}
                onClick={() => {
                  olvidarLecciones();
                  setAgain(true);
                }}
              >
                {t('guias.combate.repetir')}
              </button>
              <button class="btn btn-gold" onClick={onClose}>
                {t('guias.ui.hecho')}
              </button>
            </footer>
          </>
        )}
        {c && (
          <>
            <GuideShot
              card={c}
              alt={t('guias.ui.captura', { paso: title })}
              onSwipe={(d) => go(i + d)}
            />
            <h4 class="guide-title">
              <small>{t('guias.ui.paso', { n: i + 1, de: cards.length })}</small> {title}
            </h4>
            <p class="guide-text">{t(`guias.${guide}.${c.key}.texto`)}</p>
            <footer class="guide-foot">
              <button class="btn btn-wood" disabled={i === 0} onClick={() => go(i - 1)}>
                {t('guias.ui.antes')}
              </button>
              <span class="guide-dots" aria-hidden="true">
                {cards.map((_, k) => (
                  <i key={k} class={k === i ? 'on' : ''} />
                ))}
              </span>
              <button
                class="btn btn-gold"
                onClick={() => (i === cards.length - 1 ? onClose() : go(i + 1))}
              >
                {i === cards.length - 1 ? t('guias.ui.hecho') : t('guias.ui.sigue')}
              </button>
            </footer>
          </>
        )}
      </article>
    </div>
  );
}

/**
 * Una captura con el marco que late y la flecha sobre lo que hay que tocar; se desliza para
 * pasar (`onSwipe(+1)` a la siguiente). La usan la guía y los avisos de novedades.
 */
export function GuideShot({
  card: c,
  alt,
  onSwipe,
}: {
  card: GuideCard;
  alt: string;
  onSwipe: (d: 1 | -1) => void;
}) {
  const x0 = useRef<number | null>(null);
  // La flecha, encima del marco si cabe; si no, debajo apuntando hacia arriba.
  const above = c.box[1] > 16;
  const boxed = c.box[2] > 0;
  return (
    <div
      class="guide-shot"
      onPointerDown={(e) => (x0.current = e.clientX)}
      onPointerUp={(e) => {
        if (x0.current === null) return;
        const d = e.clientX - x0.current;
        x0.current = null;
        if (d < -30) onSwipe(1);
        else if (d > 30) onSwipe(-1);
      }}
    >
      <img src={c.img} alt={alt} draggable={false} />
      {boxed && (
        <div
          class="guide-box"
          style={{
            left: `${c.box[0]}%`,
            top: `${c.box[1]}%`,
            width: `${c.box[2]}%`,
            height: `${c.box[3]}%`,
          }}
        />
      )}
      {boxed && (
        <svg
          class={`guide-arrow ${above ? 'is-above' : 'is-below'}`}
          viewBox="0 0 16 16"
          aria-hidden="true"
          style={{
            left: `calc(${c.box[0] + c.box[2] / 2}% - 18px)`,
            top: above ? `calc(${c.box[1]}% - 40px)` : `calc(${c.box[1] + c.box[3]}% + 4px)`,
          }}
        >
          <path d="M7 1h2v9h4l-5 5-5-5h4z" />
        </svg>
      )}
    </div>
  );
}
