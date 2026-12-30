import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { Icon } from './icons';
import type { Enlace } from '../data/guides';
import { GuiaLink } from './GuiaLink';
import { Luego } from './Luego';
import { SheetGrip } from './SheetGrip';
import { t } from '../textos';

interface Props {
  title: string;
  onClose: () => void;
  variant?: 'paper' | 'cork';
  /** Toda la escena, de arriba abajo (el mapa). */
  full?: boolean;
  /** Más bajo, para ver la escena encima (vista previa del jardín). */
  low?: boolean;
  /**
   * U2: a media altura, con la sala encuadrada en la franja de arriba (las fichas de sala). Las
   * pestañas (tablón, héroes, gremio…) suben siempre hasta debajo de la barra.
   */
  half?: boolean;
  /** U1: una hoja dentro de otra: «←» a la izquierda del título vuelve a la de antes. */
  back?: { label: string; onBack: () => void };
  /**
   * Lo de dentro pesa: el marco se pinta ya y lo demás, un fotograma después. (Con pestañas, mejor que
   * el panel use `Luego` debajo de ellas; no en los que toman el alto de lo de dentro, que saltarían.)
   */
  luego?: boolean;
  /** A qué punto de la guía lleva su «?». */
  guia?: Enlace;
  children: ComponentChildren;
}

/** Panel que sube sobre la escena: marco de madera y fondo de pergamino o corcho. */
export function Panel({
  title,
  onClose,
  variant = 'paper',
  full,
  low,
  half,
  back,
  luego,
  guia,
  children,
}: Props) {
  // Al cerrar, baja antes de desaparecer.
  const [leaving, setLeaving] = useState(false);
  // I3: en el móvil, arrastrada hacia arriba se abre entera (dos topes: media y entera).
  const [tall, setTall] = useState(!half && !low && !full);
  const close = () => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(onClose, 150);
  };
  return (
    <section
      class={`panel panel-${variant} ${full ? 'panel-full' : ''} ${low ? 'panel-low' : ''} ${leaving ? 'panel-leave' : ''} ${tall ? 'is-tall' : ''}`}
      aria-label={title}
    >
      <SheetGrip
        onDown={() => (tall && half ? setTall(false) : close())}
        onUp={full ? undefined : () => setTall(true)}
      />
      <header class="panel-head">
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
        <button
          class="btn-icon"
          data-tut="cerrar"
          aria-label={t('barra.panel.cerrar')}
          onClick={close}
        >
          <Icon name="close" size={14} />
        </button>
      </header>
      <div class="panel-body">{luego ? <Luego>{() => children}</Luego> : children}</div>
    </section>
  );
}
