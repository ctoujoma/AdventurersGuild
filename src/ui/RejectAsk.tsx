/**
 * Quitar algo preguntando antes. Con `name`, echar a quien espera en la barra (héroe o trabajador): una X junto a «Contratar» que pregunta
 * antes. El diálogo va al cuerpo de la página (una ficha con `transform` lo recortaría).
 */
import { useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { help } from './HoldHelp';
import { Icon } from './icons';
import { t } from '../textos';

type Props = { onReject: () => void } & (
  | { name: string }
  /** Con sus propias palabras (un encargo del tablón): un botón con texto en vez de la X. */
  | { pregunta: string; boton: string; si: string; clase?: string }
);

export function RejectAsk(p: Props) {
  const { onReject } = p;
  const [ask, setAsk] = useState(false);
  const q = 'name' in p ? t('paneles.crewlist.descartar_pregunta', { nombre: p.name }) : p.pregunta;
  const label = 'name' in p ? t('paneles.crewlist.descartar_a', { nombre: p.name }) : p.boton;
  const open = (e: MouseEvent) => {
    e.stopPropagation();
    setAsk(true);
  };
  return (
    <>
      {'name' in p ? (
        <button class="btn-icon reject-x" aria-label={label} {...help(label)} onClick={open}>
          <Icon name="close" size={14} />
        </button>
      ) : (
        <button class={p.clase ?? 'linklike qs-quitar'} onClick={open}>
          {label}
        </button>
      )}
      {ask &&
        createPortal(
          <div class="card-backdrop confirm-backdrop" onClick={() => setAsk(false)}>
            <article
              class="herocard confirm-card"
              role="alertdialog"
              aria-label={q}
              onClick={(e) => e.stopPropagation()}
            >
              <p>{q}</p>
              <div class="herocard-actions">
                <button
                  class="btn btn-red"
                  onClick={() => {
                    setAsk(false);
                    onReject();
                  }}
                >
                  {'name' in p ? t('ficha.herocard.rechazar') : p.si}
                </button>
                <button class="btn btn-wood" onClick={() => setAsk(false)}>
                  {t('ficha.herocard.no')}
                </button>
              </div>
            </article>
          </div>,
          document.body,
        )}
    </>
  );
}
