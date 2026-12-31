import { FAMILY_HEX } from '../art/intenciones';
import { VENTAJA_PCT } from '../core/armas';
import { useRef, useState } from 'preact/hooks';
import { GUIDES, type GuideCard, type GuideId } from '../data/guides';
import { t } from '../textos';
import { Icon } from './icons';

interface Props {
  onClose: () => void;
  guide: GuideId;
  /** La tarjeta por la que se abre (la primera, si no). */
  start?: string;
  /** La del combate acaba en «Entrenar» (`Entreno.tsx`). */
  onEntrena?: () => void;
}

/**
 * Una guía: tarjetas que se pasan con los botones o deslizando, cada una con su captura, un marco
 * que late y una flecha sobre lo que hay que tocar, y el texto abajo. Se abre desde la guía del
 * gremio (`GuiaGremio.tsx`) o desde un aviso de novedades.
 */
export function GuideCards({ guide, start, onClose, onEntrena }: Props) {
  const cards: readonly GuideCard[] = GUIDES[guide];
  const [i, setI] = useState(() =>
    Math.max(
      0,
      cards.findIndex((x) => x.key === start),
    ),
  );
  const c = cards[i]!;
  const go = (n: number) => setI(Math.max(0, Math.min(cards.length - 1, n)));
  const entrena = guide === 'combate' ? onEntrena : undefined;
  const name = t(`guias.${guide}.nombre`);
  const paso = `guias.${c.de ?? guide}.${c.key}`;
  const title = t(`${paso}.titulo`);
  return (
    <div class="card-backdrop guide-backdrop" onClick={onClose}>
      <article
        class="guide"
        role="dialog"
        aria-label={t('guias.ui.titulo', { guia: name })}
        onClick={(e) => e.stopPropagation()}
      >
        <header class="guide-head">
          <b>{t('guias.ui.titulo', { guia: name })}</b>
          <button class="btn-icon" aria-label={t('guias.ui.cerrar')} onClick={onClose}>
            <Icon name="close" size={14} />
          </button>
        </header>
        <GuideShot
          card={c}
          alt={t('guias.ui.captura', { paso: title })}
          onSwipe={(d) => go(i + d)}
        />
        <h4 class="guide-title">
          <small>{t('guias.ui.paso', { n: i + 1, de: cards.length })}</small> {title}
        </h4>
        <p class="guide-text">{t(`${paso}.texto`, VENTAJA_PCT)}</p>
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
            onClick={() => (i < cards.length - 1 ? go(i + 1) : entrena ? entrena() : onClose())}
          >
            {t(
              i < cards.length - 1
                ? 'guias.ui.sigue'
                : entrena
                  ? 'guias.ui.entrenar'
                  : 'guias.ui.hecho',
            )}
          </button>
        </footer>
      </article>
    </div>
  );
}

/** Los seis colores de las reacciones y qué para cada uno (en vez de una captura). */
const Colores = () => (
  <ul class="guide-colores">
    {(['rojo', 'naranja', 'azul', 'verde', 'morado', 'amarillo'] as const).map((c) => (
      <li key={c}>
        <i style={{ background: FAMILY_HEX[c] }} />
        <span>
          <b>{t(`guias.combate.lista.${c}.nombre`)}</b>
          {t(`guias.combate.lista.${c}.que`)}
        </span>
      </li>
    ))}
  </ul>
);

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
      {c.colores ? <Colores /> : <img src={c.img} alt={alt} draggable={false} />}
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
