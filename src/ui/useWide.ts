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

/** ¿Se cumple esta consulta? Se pone al día al girar o cambiar el tamaño de la ventana. */
export function useMedia(q: string): boolean {
  const [on, setOn] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const mq = matchMedia(q);
    const up = () => setOn(mq.matches);
    up();
    mq.addEventListener('change', up);
    return () => mq.removeEventListener('change', up);
  }, [q]);
  return on;
}

/** Pantalla apaisada con sitio (las peleas ponen los mandos arriba; si no, sobre las tarjetas). */
export const FIGHT_WIDE = '(orientation: landscape) and (min-width: 700px)';
