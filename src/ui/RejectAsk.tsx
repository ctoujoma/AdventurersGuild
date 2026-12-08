/**
 * Echar a quien espera en la barra (héroe o trabajador): una X junto a «Contratar» que pregunta
 * antes. El diálogo va al cuerpo de la página (una ficha con `transform` lo recortaría).
 */
import { useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { help } from './HoldHelp';
import { Icon } from './icons';
import { t } from '../textos';

export function RejectAsk({ name, onReject }: { name: string; onReject: () => void }) {
  const [ask, setAsk] = useState(false);
  const q = t('paneles.crewlist.descartar_pregunta', { nombre: name });
  return (
    <>
      <button
        class="btn-icon reject-x"
        aria-label={t('paneles.crewlist.descartar_a', { nombre: name })}
        {...help(t('paneles.crewlist.descartar_a', { nombre: name }))}
        onClick={(e) => {
          e.stopPropagation();
          setAsk(true);
        }}
      >
        <Icon name="close" size={14} />
      </button>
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
                  {t('ficha.herocard.rechazar')}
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
