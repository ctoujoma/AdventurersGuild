/** Lo que gana un héroe con una pieza (`core/provecho.ts`): «▲24%», y el icono de «va con». */
import { armaDeObjeto } from '../core/armas';
import type { Provecho } from '../core/provecho';
import type { Item } from '../core/model';
import { numero, t } from '../textos';
import { armaBuf } from './armaVista';
import { BufferImage } from './BufferImage';

const pct = (x: number) => Math.round(Math.abs(x) * 100);

/** Para quien no lo ve: «le mejora un 24 % en la pelea, y va con sus habilidades». */
export const ganaTexto = (p: Provecho): string =>
  [
    pct(p.gana) ? t('ficha.provecho.gana', { mas: p.gana > 0, n: pct(p.gana) }) : '',
    p.va.length ? t('ficha.provecho.va') : '',
  ]
    .filter(Boolean)
    .join(', ');

/** La chapa: verde si mejora, roja si empeora; nada si se queda igual. */
export const GanaChapa = ({ p }: { p: Provecho }) =>
  pct(p.gana) ? (
    <span class={`gana ${p.gana > 0 ? 'is-mas' : 'is-menos'}`} aria-hidden="true">
      <i />
      {t('ficha.combate.pct_corto', { n: numero(pct(p.gana), 0) })}
    </span>
  ) : null;

/** El arma que va con una habilidad que ya lleva. */
export function VaChapa({ p, it }: { p: Provecho; it: Item }) {
  const a = armaDeObjeto(it);
  return a && p.va.length ? (
    <span class="va-con is-on" title={t('ficha.provecho.va')} aria-hidden="true">
      <BufferImage buf={armaBuf(a)} scale={1} />
    </span>
  ) : null;
}
