import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useState } from 'preact/hooks';

/** Llama a `fn` cuando ya se ha pintado lo de ahora (y no antes). Devuelve cómo anularlo. */
export function trasPintar(fn: () => void): () => void {
  let wait = 0;
  const frame = requestAnimationFrame(() => {
    wait = window.setTimeout(fn);
  });
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(wait);
  };
}

/**
 * Lo pesado de un panel, un fotograma después: así el marco y las pestañas responden al toque aunque
 * lo de dentro tarde (docs/carga-progresiva.md). Con otra `key` (otra pestaña) vuelve a empezar.
 * Los hijos, como función: hasta que toca, ni se cuentan.
 */
export function Luego({ children }: { children: () => ComponentChildren }) {
  const [ya, setYa] = useState(false);
  useLayoutEffect(() => trasPintar(() => setYa(true)), []);
  return ya ? <>{children()}</> : <div class="luego" aria-busy="true" />;
}

/** Si algo de lo que se ve está aún por entrar (el tutorial espera a que esté para señalarlo). */
export const porEntrar = () => !!document.querySelector('.luego');
