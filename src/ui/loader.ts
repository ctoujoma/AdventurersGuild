/**
 * La pantalla de carga (en `index.html`, para que salga antes que el juego): montar la escena de una
 * taberna grande tiene varios segundos ocupado a un móvil modesto, y sin ella se veía en negro.
 */

/** Llama a `run` cuando la pantalla de carga ya se ha pintado (o al poco, si la pestaña no se ve). */
export function afterLoaderPaint(run: () => void): void {
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    run();
  };
  requestAnimationFrame(() => setTimeout(go));
  setTimeout(go, 300);
}

export function hideLoader(): void {
  document.getElementById('carga')?.remove();
}
