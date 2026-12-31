import type { ComponentChildren } from 'preact';
import type { Enlace } from '../data/guides';
import { GuiaLink } from './GuiaLink';
import { Icon } from './icons';
import { t } from '../textos';

/**
 * U1: la barra de madera de las hojas (ficha de héroe, hoja del encargo): «←» si se abrió
 * desde un panel (vuelve a él), el título y la X (cierra todo y deja ver la taberna). La misma
 * que la de los paneles (`Panel.tsx`).
 */
export function SheetBar({
  title,
  back,
  onClose,
  closeLabel,
  guia,
}: {
  /** El título; puede ser un botón (el nombre del héroe, que se cambia al tocarlo). */
  title: ComponentChildren;
  back?: { label: string; onBack: () => void };
  /** Sin ella, no hay X (una hoja que pide respuesta). */
  onClose?: () => void;
  /** A qué punto de la guía lleva su «?». */
  guia?: Enlace;
  closeLabel: string;
}) {
  return (
    <header class="panel-head sheet-bar">
      {back && (
        <button
          class="btn-icon panel-back"
          aria-label={t('barra.panel.volver', { a: back.label })}
          title={t('barra.panel.volver', { a: back.label })}
          onClick={back.onBack}
        >
          <span aria-hidden="true">←</span>
        </button>
      )}
      <h2>{title}</h2>
      {guia && <GuiaLink a={guia} />}
      {onClose && (
        <button class="btn-icon" data-tut="cerrar" aria-label={closeLabel} onClick={onClose}>
          <Icon name="close" size={14} />
        </button>
      )}
    </header>
  );
}
