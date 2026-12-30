import { isBeta } from '../core/motor/beta';
import { ENLACES, GUIDES_BETA, type Enlace } from '../data/guides';
import { t } from '../textos';

/** Lo pone la `App`: abre la guía encima de lo que haya. Sin él (el tutorial), no hay enlaces. */
export const guiaPunto: { abre: ((a: Enlace) => void) | null; abierta: boolean } = {
  abre: null,
  abierta: false,
};

/**
 * El «?» de una pantalla: abre la guía del gremio justo en lo suyo, encima; al cerrarla se vuelve a
 * donde se estaba. `texto`: un botón «Ver guía», dentro de una explicación más corta.
 */
export function GuiaLink({
  a,
  class: cls = '',
  texto,
}: {
  a: Enlace;
  class?: string;
  texto?: boolean;
}) {
  const [guia, tarjeta] = ENLACES[a];
  if (!guiaPunto.abre || (GUIDES_BETA.includes(guia) && !isBeta())) return null;
  const label = t('guias.ui.ir', { paso: t(`guias.${guia}.${tarjeta}.titulo`) });
  return (
    <button
      type="button"
      class={texto ? 'btn btn-wood guia-link-texto' : `btn-icon guia-link ${cls}`}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        guiaPunto.abre?.(a);
      }}
    >
      {texto ? t('guias.ui.ir_texto') : <b aria-hidden="true">?</b>}
    </button>
  );
}
