/**
 * En la ficha del héroe (con Beta): lo que lleva a la pelea en una línea («Muralla · Provocar ·
 * Muro de escudos») y el botón del panel «Habilidades» (R3 4d: lo demás, en el panel, para no
 * llenar la ficha).
 */
import type { ArbolState } from '../core/arboles';
import { kitDe } from '../core/clases';
import type { Hero } from '../core/model';
import { t } from '../textos';

export function HeroKit({
  hero: h,
  arbol,
  onOpen,
}: {
  hero: Hero;
  arbol?: ArbolState;
  onOpen: () => void;
}) {
  const kit = kitDe(h.cls, h.lvl, h.kit, arbol);
  const partes = [
    ...(kit.rama ? [t(`peleas.ramas.${kit.rama}.nombre`)] : []),
    t(`peleas.habilidades.${kit.ataque}.nombre`),
    ...(kit.ataque2 ? [t(`peleas.habilidades.${kit.ataque2}.nombre`)] : []),
    t(`peleas.respuestas.${kit.respuesta}.nombre`),
  ];
  return (
    <section class="herokit" aria-label={t('peleas.kit.titulo')}>
      <h4 class="ficha-sec">{t('peleas.kit.titulo')}</h4>
      <p class="herokit-linea">
        <span>{partes.join(' · ')}</span>
        <button type="button" class="btn btn-wood btn-sm" onClick={onOpen}>
          {t('ficha.habilidades.boton')}
        </button>
      </p>
    </section>
  );
}
