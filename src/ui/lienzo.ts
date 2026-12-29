/**
 * El lienzo del visor en una pelea a pantalla completa (T3.4): el encuadre del tamaño del hueco a
 * aumento entero (`encuadreHueco`), centrado y pegado abajo (lo que sobra, menos de un píxel de
 * escena, se corta por arriba y por los lados). Se recalcula al cambiar el hueco (`ResizeObserver`).
 */
import { rgba, type PixelBuffer } from '../art/pixel';
import { encuadreHueco, type Encuadre } from '../world/visor/encuadre';

/** Pone el lienzo a su tamaño (sus píxeles, los del encuadre; en pantalla, `k` veces). */
export function ponLienzo(
  c: HTMLCanvasElement,
  e: Encuadre,
  k: number,
  W: number,
  H: number,
): void {
  if (c.width !== e.w) c.width = e.w;
  if (c.height !== e.h) c.height = e.h;
  c.classList.add('is-entero');
  c.style.width = `${e.w * k}px`;
  c.style.height = `${e.h * k}px`;
  c.style.left = `${Math.floor((W - e.w * k) / 2)}px`;
  c.style.top = `${Math.floor(H - e.h * k)}px`;
}

/**
 * Sigue el hueco del lienzo (su padre): llama a `on` con el encuadre nuevo cada vez que cambia
 * (y una vez al empezar). El aumento lo elige `k` para cada tamaño del hueco (`aumentoQueCabe`).
 * Devuelve cómo dejar de seguirlo y cómo volver a mirarlo (p. ej. al entrar uno nuevo en la
 * pelea: puede que ya no quepa y la cámara se aleje).
 */
export function sigueHueco(
  c: HTMLCanvasElement,
  k: (W: number, H: number) => number,
  wide: () => boolean,
  on: (e: Encuadre, k: number) => void,
): { deja: () => void; mira: () => void } {
  const box = c.parentElement!;
  let key = '';
  const fit = () => {
    const W = box.clientWidth;
    const H = box.clientHeight;
    if (!W || !H) return;
    const kk = k(W, H);
    const e = encuadreHueco(W, H, kk, wide());
    ponLienzo(c, e, kk, W, H);
    const nk = `${e.w}x${e.h}:${e.hor}:${e.feet}:${kk}`;
    if (nk === key) return;
    key = nk;
    on(e, kk);
  };
  fit();
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
  ro?.observe(box);
  return { deja: () => ro?.disconnect(), mira: fit };
}

/**
 * La cámara de una pelea (T3.4, usuario): el mayor aumento entero de `ks` (de mayor a menor) con
 * el que cabe todo (`cabe`, con el encuadre de ese aumento); si no cabe con ninguno, el menor.
 */
export function aumentoQueCabe(
  ks: readonly number[],
  W: number,
  H: number,
  wide: boolean,
  cabe: (e: Encuadre) => boolean,
): number {
  for (const k of ks) if (cabe(encuadreHueco(W, H, k, wide))) return k;
  return ks[ks.length - 1]!;
}

/** Un lienzo de mentira sobre los píxeles de la escena: para pintar la telegrafía en el suelo. */
export function pxCtx(b: PixelBuffer): CanvasRenderingContext2D {
  let col = 0;
  const g = {
    set fillStyle(v: string) {
      col = rgba(v);
    },
    get fillStyle() {
      return '';
    },
    fillRect(x: number, y: number, w: number, h: number) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) b.set(x + i, y + j, col);
    },
  };
  return g as unknown as CanvasRenderingContext2D;
}
