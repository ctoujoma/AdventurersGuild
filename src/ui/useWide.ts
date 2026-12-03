import { useEffect, useState } from 'preact/hooks';

/**
 * La pantalla de PC (U6): horizontal y con sitio de sobra. Es la misma consulta que las reglas
 * `@media` de la barra lateral ancha en `styles.css` (si se cambia una, se cambia la otra).
 */
export const PC = '(orientation: landscape) and (min-width: 1100px) and (min-height: 600px)';

const matches = () => typeof matchMedia !== 'undefined' && matchMedia(PC).matches;

/** ¿Pantalla de PC? Se pone al día al girar o cambiar el tamaño de la ventana. */
export function useWide(): boolean {
  const [wide, setWide] = useState(matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const mq = matchMedia(PC);
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
}
