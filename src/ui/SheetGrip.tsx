import { useRef } from 'preact/hooks';

/** Lo mismo que el CSS: en apaisado ancho (o bajo), paneles y fichas van en columna a la derecha. */
const SIDE =
  '(orientation: landscape) and (min-width: 900px), (orientation: landscape) and (max-height: 520px)';
const side = () => typeof matchMedia === 'function' && matchMedia(SIDE).matches;

/** Cuánto hay que arrastrar (px) o lo deprisa (px/ms) para que cuente. */
const FAR = 90;
const FLICK = 0.6;
const UP = 50;

/**
 * El asa de una hoja que sube desde abajo (I3): una franja en el marco de arriba. Arrastrar
 * hacia abajo la cierra (o, si está entera, la deja a media); hacia arriba, la abre entera (los
 * paneles). La hoja sigue al dedo mientras se arrastra. En la columna de la derecha no hace nada.
 */
export function SheetGrip({ onDown, onUp }: { onDown: () => void; onUp?: () => void }) {
  const at = useRef<{ y: number; t: number; dy: number } | null>(null);
  const sheet = (e: Event) =>
    (e.currentTarget as HTMLElement).closest<HTMLElement>('.panel, .herocard');
  const end = (e: PointerEvent, cancel = false) => {
    const s = at.current;
    at.current = null;
    const el = sheet(e);
    if (!s || !el) return;
    el.classList.remove('is-dragging');
    el.style.removeProperty('--drag');
    if (cancel) return;
    const v = s.dy / Math.max(1, performance.now() - s.t);
    if (s.dy > FAR || (s.dy > 24 && v > FLICK)) onDown();
    else if (onUp && (s.dy < -UP || (s.dy < -24 && v < -FLICK))) onUp();
  };
  return (
    <span
      class="sheet-grip"
      aria-hidden="true"
      onPointerDown={(e) => {
        if (side()) return;
        at.current = { y: e.clientY, t: performance.now(), dy: 0 };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const s = at.current;
        const el = sheet(e);
        if (!s || !el) return;
        s.dy = e.clientY - s.y;
        el.classList.add('is-dragging');
        // Hacia abajo sigue al dedo; hacia arriba, con resistencia.
        el.style.setProperty('--drag', `${s.dy > 0 ? s.dy : s.dy / 4}px`);
      }}
      onPointerUp={(e) => end(e)}
      onPointerCancel={(e) => end(e, true)}
    >
      <i />
    </span>
  );
}
