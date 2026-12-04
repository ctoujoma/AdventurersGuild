import { useEffect, useRef } from 'preact/hooks';
import type { JourneyNow } from '../core/journey';
import { STRIP_H, TripStrip, homeFrom } from '../world/tripStrip';
import { t } from '../textos';

/** Ancho de la tira en píxeles del dibujo, más o menos: la escala sale de cuánto cabe. */
const AIM_W = 200;

/**
 * La tira animada del encargo en curso, arriba de la ficha (ver `world/tripStrip.ts`): un canvas
 * a escala entera que ocupa todo el ancho. Recibe `now` y la hora del visor (`visorHour`).
 */
export function QuestStrip({ now, hour }: { now: JourneyNow; hour: number }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const nowRef = useRef(now);
  nowRef.current = now;
  const hourRef = useRef(hour);
  hourRef.current = hour;

  useEffect(() => {
    const el = box.current;
    const c = canvas.current;
    if (!el || !c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const strip = new TripStrip(AIM_W);
    let scale = 1;
    const fit = () => {
      const width = el.clientWidth || AIM_W * 2;
      scale = Math.max(1, Math.round(width / AIM_W));
      const w = Math.ceil(width / scale);
      c.width = w;
      c.height = STRIP_H;
      c.style.width = `${w * scale}px`;
      c.style.height = `${STRIP_H * scale}px`;
      strip.resize(w);
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    // A unos doce fotogramas por segundo, como el visor: es pixel art y así gasta poco.
    let raf = 0;
    let last = -1;
    const start = performance.now();
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      const tick = Math.floor((ms - start) / 83);
      if (tick === last) return;
      last = tick;
      strip.draw(ctx, nowRef.current, hourRef.current, (ms - start) / 1000);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, []);

  const what = now.waiting
    ? t('barra.queststrip.el_grupo_parado_ante')
    : now.fighting
      ? t('barra.queststrip.el_grupo_peleando')
      : now.t >= homeFrom(now).back
        ? homeFrom(now).fast
          ? t('barra.queststrip.el_grupo_en_retirada')
          : t('barra.queststrip.el_grupo_de_vuelta')
        : now.leg === 'ida'
          ? t('barra.queststrip.el_grupo_de_camino')
          : t('barra.queststrip.el_grupo_en_el');
  return (
    <div ref={box} class={`trip-strip ${now.night ? 'is-night' : ''}`} data-strip>
      <canvas ref={canvas} class="trip-strip-canvas pixel" role="img" aria-label={what} />
    </div>
  );
}
