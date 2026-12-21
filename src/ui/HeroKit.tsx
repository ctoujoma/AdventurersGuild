/**
 * En la ficha del héroe (T3.3, con Beta): sus dos botones de la pelea, el ataque y la respuesta,
 * con el icono y el color de la familia que paran (el mismo que en la pelea y en la leyenda «Qué
 * para qué»), y qué hace cada uno.
 */
import { ATK_FAMILY, ATK_ICON, FAMILY_HEX, RESP_ICON } from '../art/intenciones';
import { RESPUESTAS, kitDe } from '../core/clases';
import type { Hero } from '../core/model';
import { list, t } from '../textos';
import { PixIcon } from './PixIcon';

export function HeroKit({ hero: h }: { hero: Hero }) {
  const kit = kitDe(h.cls, h.lvl, h.kit);
  const paran = [RESPUESTAS[kit.respuesta].color];
  const rc = FAMILY_HEX[paran[0]!];
  const af = ATK_FAMILY[kit.ataque];
  const ac = af ? FAMILY_HEX[af] : '#feae34';
  const fams = (f: readonly string[]) =>
    list(
      f.map((x) => t(`peleas.leyenda.familias.${x}.nombre`).toLowerCase()),
      'y',
    );
  return (
    <section class="herokit" aria-label={t('peleas.kit.titulo')}>
      <h4 class="ficha-sec">{t('peleas.kit.titulo')}</h4>
      <p class="herokit-row" style={{ '--c': ac }}>
        <PixIcon id={ATK_ICON[kit.ataque]} color={ac} size={16} />
        <span>
          <b>{t(`peleas.habilidades.${kit.ataque}.nombre`)}</b>{' '}
          <small>
            {af ? t('peleas.kit.ataque_para', { familias: fams([af]) }) : t('peleas.kit.ataque')}
          </small>
          <i>{t(`peleas.ataques.${kit.ataque}`)}</i>
        </span>
      </p>
      <p class="herokit-row" style={{ '--c': rc }}>
        <PixIcon id={RESP_ICON[kit.respuesta]} color={rc} size={16} />
        <span>
          <b>{t(`peleas.respuestas.${kit.respuesta}.nombre`)}</b>{' '}
          <small>{t('peleas.kit.respuesta', { familias: fams(paran) })}</small>
          <i>{t(`peleas.respuestas.${kit.respuesta}.texto`)}</i>
        </span>
      </p>
    </section>
  );
}
