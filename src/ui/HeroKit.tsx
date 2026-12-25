/**
 * En la ficha del héroe (con Beta): lo que lleva a la pelea en una línea, con sus fichas, y el
 * botón del panel «Habilidades» (R3 4d; la línea de la maqueta elegida, `docs/maquetas/habilidades/`).
 * Toda la línea abre el panel.
 */
import { ARBOLES, ELIGE_RAMA, SEGUNDO_ESPECIAL, type ArbolState } from '../core/arboles';
import { kitDe } from '../core/clases';
import type { Hero } from '../core/model';
import { t } from '../textos';
import { maestriaDe } from '../core/maestrias';
import { enMaestria, enRanura, huecoDe } from './HeroHabilidades';
import { Ficha, estadoDe, nombreNodo } from './nodos';

export function HeroKit({
  hero: h,
  arbol,
  onOpen,
}: {
  hero: Hero;
  arbol?: ArbolState;
  onOpen: () => void;
}) {
  const k = kitDe(h.cls, h.lvl, h.kit, arbol);
  const todos = ARBOLES[h.cls];
  const mae = maestriaDe(h, h.worn?.arma, arbol);
  const ranuras =
    h.lvl >= SEGUNDO_ESPECIAL ? (['e1', 'e2', 'r', 'a'] as const) : (['e1', 'r', 'a'] as const);
  const lleva = (['e1', 'e2', 'r'] as const).flatMap((r) => enRanura(r, k, todos) ?? []);
  const mas = k.rama
    ? todos.filter(
        (n) => n.rama === k.rama && n.k !== 'maestria' && estadoDe(n, h, k, arbol) === 'abierto',
      ).length
    : 0;
  return (
    <section class="herokit" aria-label={t('peleas.kit.titulo')}>
      <h4 class="ficha-sec">{t('peleas.kit.titulo')}</h4>
      <button type="button" class="herokit-linea" onClick={onOpen}>
        <span class="herokit-fichas" aria-hidden="true">
          {ranuras.map((r) => {
            const x = r === 'a' ? enMaestria(mae) : enRanura(r, k, todos);
            const sin = r === 'a' && !!k.rama && !mae.suya;
            return x ? (
              <Ficha key={r} n={x} e="lleva" sola />
            ) : (
              <span key={r} class={sin ? 'is-sin' : ''}>
                <Ficha
                  e="hueco"
                  hueco={r === 'a' ? huecoDe(r, false, mae, k) : { forma: r === 'r' ? 'R' : 'E' }}
                />
              </span>
            );
          })}
        </span>
        <span class="herokit-t">
          <b>{lleva.map(nombreNodo).join(' · ')}</b>
          <small>
            {k.rama
              ? t(`peleas.ramas.${k.rama}.nombre`)
              : t('ficha.habilidades.linea.sin_rama', { n: ELIGE_RAMA })}
            {mas > 0 && ` · ${t('ficha.habilidades.linea.mas', { n: mas })}`}
          </small>
        </span>
        <span class="herokit-b">{t('ficha.habilidades.boton')}</span>
      </button>
    </section>
  );
}
