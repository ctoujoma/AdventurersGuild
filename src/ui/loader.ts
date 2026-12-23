import { tl } from '../textos';

/**
 * La pantalla de carga (en `index.html`, para que salga antes que el juego): montar la escena de una
 * taberna grande tiene varios segundos ocupado a un móvil modesto, y sin ella se veía en negro.
 */

/** Cuántos consejos se turnan y lo que dura cada uno, en segundos (con `consejo` en `index.html`). */
const TIPS = 5;
const EACH = 6;

/**
 * Pone unos consejos al azar en la pantalla de carga: se turnan solos, sin gastar procesador. Acaba
 * cuando ha llegado su letra.
 */
export async function showTips(): Promise<void> {
  const box = document.querySelector('#carga .consejos');
  if (!box) return;
  const all = [...tl('carga.consejos')];
  for (let i = 0; i < TIPS && all.length; i++) {
    const p = document.createElement('p');
    p.textContent = all.splice(Math.floor(Math.random() * all.length), 1)[0]!;
    p.style.animationDelay = `${i * EACH}s`;
    box.append(p);
  }
  await document.fonts.load(getComputedStyle(box).font).catch(() => []);
}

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
