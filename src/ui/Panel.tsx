import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { Icon } from './icons';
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
  children: ComponentChildren;
}

/** Panel que sube sobre la escena: marco de madera y fondo de pergamino o corcho. */
export function Panel({ title, onClose, variant = 'paper', full, low, children }: Props) {
  // Al cerrar, baja antes de desaparecer.
  const [leaving, setLeaving] = useState(false);
  // I3: en el móvil, arrastrada hacia arriba se abre entera (dos topes: media y entera).
  const [tall, setTall] = useState(false);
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
        onDown={() => (tall ? setTall(false) : close())}
        onUp={full ? undefined : () => setTall(true)}
      />
      <header class="panel-head">
        <h2>{title}</h2>
        <button
          class="btn-icon"
          data-tut="cerrar"
          aria-label={t('barra.panel.cerrar')}
          onClick={close}
        >
          <Icon name="close" size={14} />
        </button>
      </header>
      <div class="panel-body">{children}</div>
    </section>
  );
}
