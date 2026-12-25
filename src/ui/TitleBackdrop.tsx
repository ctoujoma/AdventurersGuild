import { useEffect, useRef } from 'preact/hooks';
import { encuadre } from '../world/visor/encuadre';
import { Visor } from '../world/visor/escena';
import type { MarchNow } from '../world/visor/marcha';

/**
 * El fondo del título (U17): un paisaje de la comarca de noche, sin la taberna (así no parece que
 * la partida ya está cargada). Lo pinta el visor de las expediciones, sin nadie: una hoguera sola
 * en el camino, las estrellas, la luna y las nubes que pasan. Se pinta a la medida de la pantalla, a
 * escala entera (unos 220 píxeles de alto), y a unos 12 fotogramas por segundo.
 */
const NIGHT: MarchNow = {
  seed: 'titulo',
  terrain: 'campo',
  crew: [],
  mode: 'camp',
  night: true,
  home: false,
  foe: 'bandido',
  wild: 0.12,
  hour: 22,
  weather: 'claro',
  day: 9,
};

export function TitleBackdrop() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const scale = Math.max(2, Math.round(innerHeight / 220));
    const enc = encuadre(
      Math.ceil(innerWidth / scale),
      Math.ceil(innerHeight / scale),
      0.62,
      0.78,
      0.86,
    );
    c.width = enc.w;
    c.height = enc.h;
    const visor = new Visor(enc);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = -1;
    const start = performance.now();
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      const tick = Math.floor((ms - start) / 83);
      if (tick === last) return;
      last = tick;
      const time = still ? 0 : (ms - start) / 1000;
      visor.draw(ctx, NIGHT, time, { travel: 0 });
      if (still) cancelAnimationFrame(raf);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <>
      <canvas ref={canvas} class="title-backdrop" aria-hidden="true" />
      <span class="title-veil" aria-hidden="true" />
    </>
  );
}
