import { useEffect, useState } from 'preact/hooks';
import { FAKE_AD_SECONDS } from '../platform/ads';
import { Icon } from './icons';
import { t } from '../textos';

/**
 * El anuncio simulado (hasta que la app tenga los de verdad, ver `platform/ads.ts`): una cuenta
 * atrás y «Seguir». Ocupa la pantalla como lo haría uno real.
 */
export function FakeAd({ onDone }: { onDone: () => void }) {
  const [left, setLeft] = useState(FAKE_AD_SECONDS);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  return (
    <div class="fake-ad" role="dialog" aria-label={t('pantallas.anuncio.etiqueta')}>
      <span class="fake-ad-tag">{t('pantallas.anuncio.etiqueta')}</span>
      <div class="fake-ad-box">
        <Icon name="coin" size={40} />
        <b>{t('pantallas.anuncio.simulado')}</b>
        <p>{t('pantallas.anuncio.nota')}</p>
      </div>
      {left > 0 ? (
        <span class="fake-ad-left">{t('pantallas.anuncio.queda', { n: left })}</span>
      ) : (
        <button class="btn btn-gold" onClick={onDone}>
          {t('pantallas.anuncio.seguir')}
        </button>
      )}
    </div>
  );
}
