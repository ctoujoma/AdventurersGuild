/**
 * Los tesoros del arcón: los iguales, juntos en una casilla con su número y lo que vale cada uno; al
 * tocar una, vender uno o todos los suyos, y siempre, venderlo todo.
 */
import { useState } from 'preact/hooks';
import { tesoroIcon, tesoroId } from '../../art/tesoros';
import { priceOf } from '../../core/gear';
import type { Item } from '../../core/model';
import { itemName } from '../../data/items';
import { t, tx } from '../../textos';
import { BufferImage } from '../BufferImage';
import { EmptyNote } from '../EmptyNote';
import { help } from '../HoldHelp';
import { Icon } from '../icons';

/** Los tesoros iguales (mismo nombre y valor), juntos; los que más valen, primero. */
export function juntaTesoros(items: readonly Item[]): Item[][] {
  const by = new Map<string, Item[]>();
  for (const it of items) {
    const k = `${itemName(it)}:${priceOf(it)}`;
    by.set(k, [...(by.get(k) ?? []), it]);
  }
  return [...by.values()].sort((a, b) => priceOf(b[0]!) - priceOf(a[0]!));
}

export function TesorosArcon({
  items,
  onSell,
}: {
  items: readonly Item[];
  onSell: (ids: string[]) => void;
}) {
  const [sel, setSel] = useState<string | null>(null);
  if (!items.length) return <EmptyNote text={t('paneles.arcon.vacio_joyas_reliquias_y')} />;
  const piles = juntaTesoros(items);
  const key = (p: Item[]) => `${itemName(p[0]!)}:${priceOf(p[0]!)}`;
  const chosen = piles.find((p) => key(p) === sel);
  const total = items.reduce((a, it) => a + priceOf(it), 0);
  const ids = (l: readonly Item[]) => l.map((it) => it.id);
  return (
    <>
      <div class="item-grid tesoro-grid" role="group" aria-label={t('paneles.arcon.tesoros')}>
        {piles.map((p) => {
          const it = p[0]!;
          return (
            <button
              key={key(p)}
              class={`item-tile tier-0 ${sel === key(p) ? 'is-sel' : ''}`}
              aria-pressed={sel === key(p)}
              aria-label={t('paneles.arcon.tesoro_casilla', {
                nombre: itemName(it),
                n: p.length,
                valor: priceOf(it),
              })}
              {...help(tx(it.desc))}
              onClick={() => setSel(sel === key(p) ? null : key(p))}
            >
              <BufferImage buf={tesoroIcon(tesoroId(it))} scale={3} />
              {p.length > 1 && <b class="item-pila">×{p.length}</b>}
              <span class="item-precio">
                <Icon name="coin" size={10} /> {priceOf(it)}
              </span>
            </button>
          );
        })}
      </div>
      <div class="item-bar sell-bar">
        {chosen && (
          <>
            <b class="sell-name">
              {itemName(chosen[0]!)}
              <small> · {t('paneles.arcon.tienes', { n: chosen.length })}</small>
            </b>
            <p class="sell-desc">{tx(chosen[0]!.desc)}</p>
            <div class="sell-two">
              {[...new Set([1, chosen.length])].map((n) => (
                <button
                  key={n}
                  class="btn btn-wood"
                  onClick={() => onSell(ids(chosen.slice(0, n)))}
                >
                  {t('paneles.arcon.vender_n', { n })} · <Icon name="coin" size={12} />{' '}
                  {n * priceOf(chosen[0]!)}
                </button>
              ))}
            </div>
          </>
        )}
        <button class="btn btn-gold" onClick={() => onSell(ids(items))}>
          {t('paneles.arcon.vender_tesoros', { n: items.length })} · <Icon name="coin" size={12} />{' '}
          {total}
        </button>
      </div>
    </>
  );
}
