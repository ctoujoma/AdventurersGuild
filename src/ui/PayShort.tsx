import { useState } from 'preact/hooks';
import { priceOf } from '../core/gear';
import { shortBy } from '../core/game';
import type { GameState, Item } from '../core/model';
import { itemName } from '../data/items';
import { Counter } from './Counter';
import { Icon } from './icons';
import { ItemImage, itemProps } from './ItemImage';
import { Portrait } from './Portrait';
import { MERLO, Typed, VOICE } from './Speaker';
import { Why, apagado } from './Why';
import { t, tx } from '../textos';

interface Props {
  game: GameState;
  onSell: (id: string) => void;
  onPay: () => void;
  onAd: () => void;
  onGiveUp: () => void;
}

/** Lo que más vale, primero (los abalorios del tío suelen ir arriba). */
const byPrice = (a: Item, b: Item) => priceOf(b) - priceOf(a);

/**
 * El día de pago sin oro bastante: Merlo espera en la puerta (el día no sigue). Se vende del
 * arcón a su precio hasta llegar, o se ve el anuncio (uno por pago), o se rinde uno.
 */
export function PayShort({ game, onSell, onPay, onAd, onGiveUp }: Props) {
  const due = game.short!;
  const total = due.debt + due.wages;
  const missing = shortBy(game);
  const [sure, setSure] = useState(false);
  const items = [...game.inventory].sort(byPrice);
  return (
    <div class="payday payshort" role="dialog" aria-label={t('pantallas.payshort.no_llegas')}>
      <div class="payday-dim" />
      <section class="payday-card">
        <header class="payday-head">
          <span class="payday-day">{t('pantallas.payday.dia', { dia: due.day })}</span>
          <h2>{t('pantallas.payshort.no_llegas')}</h2>
        </header>

        <div class="payshort-merlo">
          <Portrait look={MERLO} scale={2} label={t('pantallas.payday.merlo_el_prestamista')} />
          <Typed
            key={missing ? 'espera' : 'listo'}
            class="payday-says"
            text={missing ? t('pantallas.payshort.dice') : t('pantallas.payshort.dice_listo')}
            voice={VOICE.merlo}
          />
        </div>

        <ul class="payday-bill">
          {due.debt > 0 && (
            <li>
              <span>{t('pantallas.payday.cuota_de_la_deuda')}</span>
              <b>{due.debt}</b>
            </li>
          )}
          <li>
            <span>{t('pantallas.payday.salarios')}</span>
            <b>{due.wages}</b>
          </li>
          <li class="payday-total">
            <span>{t('pantallas.payday.total')}</span>
            <b>
              <Icon name="coin" size={12} /> {total}
            </b>
          </li>
          <li>
            <span>{t('pantallas.payshort.en_caja')}</span>
            <b>
              <Icon name="coin" size={12} /> <Counter value={game.gold} />
            </b>
          </li>
          <li class={`payshort-left ${missing ? 'is-short' : 'is-ok'}`}>
            <b>
              {missing
                ? t('pantallas.payshort.te_faltan', { n: missing })
                : t('pantallas.payshort.ya_llega')}
            </b>
          </li>
        </ul>

        <div class="payshort-sell">
          <b class="payshort-sub">{t('pantallas.payshort.vender')}</b>
          {items.length ? (
            <>
              <small>{t('pantallas.payshort.vender_nota')}</small>
              <div class="payshort-items">
                {items.map((it) => (
                  <article key={it.id} class="payshort-item" title={tx(it.desc)}>
                    <span class="payshort-icon" aria-hidden="true">
                      {it.kind && it.kind !== 'tesoro' ? (
                        <ItemImage {...itemProps(it)} scale={1} />
                      ) : (
                        <Icon name="cofre" size={16} />
                      )}
                    </span>
                    <span class="payshort-name">{itemName(it)}</span>
                    <button
                      class="btn btn-wood"
                      aria-label={t('paneles.arcon.vender_por_monedas', {
                        nombre: itemName(it),
                        valor: priceOf(it),
                      })}
                      onClick={() => onSell(it.id)}
                    >
                      <Icon name="coin" size={12} /> {priceOf(it)}
                    </button>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <small>{t('pantallas.payshort.arcon_vacio')}</small>
          )}
        </div>

        {sure ? (
          <div class="payshort-sure">
            <p>{t('pantallas.payshort.seguro')}</p>
            <div class="payshort-actions">
              <button class="btn btn-red" onClick={onGiveUp}>
                {t('pantallas.payshort.si_se_la_queda')}
              </button>
              <button class="btn btn-wood" onClick={() => setSure(false)}>
                {t('pantallas.payshort.volver')}
              </button>
            </div>
          </div>
        ) : (
          <div class="payshort-actions">
            <span class="payshort-pay">
              <button
                class="btn btn-gold"
                {...apagado(missing > 0 && t('pantallas.payshort.te_faltan', { n: missing }))}
                onClick={onPay}
              >
                <Icon name="coin" size={12} /> {t('pantallas.payshort.pagar', { n: total })}
              </button>
              <Why why={missing > 0 && t('pantallas.payshort.te_faltan', { n: missing })} />
            </span>
            {missing > 0 && (
              <span class="payshort-ad">
                <button class="btn btn-wood" onClick={onAd}>
                  <Icon name="avance" size={12} /> {t('pantallas.payshort.anuncio')}
                </button>
                <small>{t('pantallas.payshort.anuncio_nota')}</small>
              </span>
            )}
            {missing > 0 && (
              <button class="notebook-skip" onClick={() => setSure(true)}>
                {t('pantallas.payshort.rendirse')}
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
