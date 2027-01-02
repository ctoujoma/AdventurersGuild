import { useEffect, useRef } from 'preact/hooks';
import type { Expedition, GameState } from '../core/model';
import { ESCRITORIO } from '../world/visor/encuadre';
import { Visor } from '../world/visor/escena';
import { sucesoFocus } from '../world/visor/sucesos';
import { marchNow } from './expedition';

/** Lo que se ve: 40 × 48 a ×2 (lo que cabe en un retrato) u 80 × 96 a ×1 (lo grande). */
const SMALL = { w: 40, h: 48 };
const BIG = { w: 80, h: 96 };

/**
 * Lo que pide la decisión, recortado del visor (el mercader, el santuario, el oso, el jefe…), con
 * su luz y su tiempo, en el marco de un retrato. Se mueve despacio (respira, humea, brilla).
 */
export function EventScene({
  game,
  exp,
  label,
}: {
  game: GameState;
  exp: Expedition;
  label: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef({ game, exp });
  now.current = { game, exp };
  const p = exp.pending;
  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx || !p) return;
    const visor = new Visor(ESCRITORIO);
    const start = performance.now();
    const paint = () => {
      const ahora = marchNow(now.current.game, now.current.exp);
      // Dentro de una cueva, sin el grupo: así el recorte coge la luz de la boca.
      const m = ahora.lugar === 'gruta' ? { ...ahora, crew: [] } : ahora;
      const at = sucesoFocus(ESCRITORIO, m);
      if (!at) return;
      const box = at.big ? BIG : SMALL;
      if (cv.width !== box.w) cv.width = box.w;
      if (cv.height !== box.h) cv.height = box.h;
      const b = visor.frame(m, (performance.now() - start) / 1000);
      const x0 = Math.round(Math.max(0, Math.min(b.w - box.w, at.x - box.w / 2)));
      const y0 = Math.round(Math.max(0, Math.min(b.h - box.h, at.y - box.h / 2)));
      const img = ctx.createImageData(box.w, box.h);
      const out = new Uint32Array(img.data.buffer);
      for (let y = 0; y < box.h; y++) {
        const from = (y0 + y) * b.w + x0;
        out.set(b.data.subarray(from, from + box.w), y * box.w);
      }
      ctx.putImageData(img, 0, 0);
    };
    paint();
    const still =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) return;
    const id = window.setInterval(paint, 250);
    return () => clearInterval(id);
  }, [exp.id, p?.kind, p?.h]);
  return (
    <span class="portrait-frame frame-scene">
      <canvas ref={canvas} class="event-scene pixel" role="img" aria-label={label} />
    </span>
  );
}
