/**
 * «Qué ven de ti», en Noticias: todo lo que se comparte con los amigos, junto. Las cifras del tablón, las
 * noticias de la gaceta (cada una se acepta aparte) y, plegado, lo que se guarda y cómo borrarlo. Mostrarse
 * al mundo va en la Comarca, donde se ve (`duelo/Tablon.tsx`).
 */
import { useState } from 'preact/hooks';
import { customOf } from '../core/custom';
import type { GameState } from '../core/model';
import { amigos } from '../platform/amigos';
import {
  borraTablon,
  callaGaceta,
  guardaPreferencias,
  mandaTablon,
  preferencias,
} from '../platform/tablon';
import { t } from '../textos';
import { Bloque, Plegado } from './Bloque';

export function QueVen({
  game,
  onCambia,
}: {
  game: GameState;
  /** Ha cambiado lo que se manda: el tablón se vuelve a mirar. */
  onCambia: () => void;
}) {
  const [dice, setDice] = useState<'borrado' | 'mal' | null>(null);
  const [seguro, setSeguro] = useState(false);
  const { sale, cuenta } = preferencias();
  const gaceta = !!customOf(game).raven;
  if (!sale && !amigos.lista.length) return null;
  const muestra = (mas: { cuenta?: true }) => {
    setDice(null);
    guardaPreferencias({ ...preferencias(), sale: true, ...mas });
    if (mas.cuenta) void mandaTablon(game, true);
    onCambia();
  };
  const quita = (como: Promise<unknown>, bien: 'borrado' | null) =>
    void como.then(
      () => {
        setDice(bien);
        onCambia();
      },
      () => setDice('mal'),
    );
  return (
    <Bloque icono="candado" titulo={t('tablon.ven.titulo')}>
      <div class="palomar-lado">
        <span class="palomar-que">
          <b>{t('tablon.ven.cifras')}</b>
          <small>{t(sale ? 'tablon.ven.cifras_si' : 'tablon.ven.cifras_no')}</small>
        </span>
        {!sale && (
          <button
            class="btn btn-gold"
            aria-label={t('tablon.privado.sal')}
            onClick={() => muestra({})}
          >
            {t('tablon.ven.muestra')}
          </button>
        )}
      </div>
      {(gaceta || cuenta) && (
        <>
          <hr />
          <div class="palomar-lado">
            <span class="palomar-que">
              <b>{t('tablon.ven.noticias')}</b>
              <small>{t(cuenta ? 'tablon.ven.noticias_si' : 'tablon.ven.noticias_no')}</small>
            </span>
            {cuenta ? (
              <button
                class="btn btn-wood"
                aria-label={t('gaceta.tuyo.deja')}
                onClick={() => quita(callaGaceta(), null)}
              >
                {t('tablon.ven.deja')}
              </button>
            ) : (
              <button
                class={`btn ${sale ? 'btn-gold' : 'btn-wood'}`}
                aria-label={t('gaceta.tuyo.si')}
                onClick={() => muestra({ cuenta: true })}
              >
                {t('tablon.ven.cuenta')}
              </button>
            )}
          </div>
        </>
      )}
      <Plegado titulo={t('tablon.privado.resumen')}>
        <small>{t('tablon.privado.que')}</small>
        {gaceta && <small>{t('gaceta.tuyo.que')}</small>}
        {sale && (
          <button
            class="linklike"
            onBlur={() => setSeguro(false)}
            onClick={() => {
              setSeguro(!seguro);
              if (seguro) quita(borraTablon(), 'borrado');
            }}
          >
            {t(seguro ? 'tablon.privado.borra_seguro' : 'tablon.privado.borra')}
          </button>
        )}
      </Plegado>
      {dice && (
        <small role="status">{t(dice === 'mal' ? 'tablon.fallo' : 'tablon.privado.borrado')}</small>
      )}
    </Bloque>
  );
}
