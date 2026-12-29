import { describe, expect, it } from 'vitest';
import { coverOf } from './cover';

/** Una escena de 844 × 390 con un solo panel (`cls`) en ese recuadro de la maqueta. */
function stageWith(cls: string, x: number, y: number, w: number, h: number): HTMLElement {
  const stage = { clientWidth: 844, clientHeight: 390 } as Record<string, unknown>;
  const el = {
    offsetLeft: x,
    offsetTop: y,
    offsetWidth: w,
    offsetHeight: h,
    offsetParent: stage,
    classList: { contains: (c: string) => c === cls },
  };
  stage.querySelector = (q: string) => (q === `.${cls}` ? el : null);
  stage.querySelectorAll = () => [el];
  return stage as unknown as HTMLElement;
}

describe('coverOf', () => {
  it('la barra de obras tapa por abajo aunque, centrada, su maqueta llegue al borde derecho', () => {
    // `left: 50%` y `translateX(-50%)`: sin la transformación, va de la mitad al borde.
    expect(coverOf(stageWith('worksbar', 422, 346, 484, 44))).toEqual({
      right: 0,
      bottom: 44,
      works: true,
    });
  });

  it('un panel de lado a lado y subido del todo la tapa entera; a media altura o estrecho, no', () => {
    expect(coverOf(stageWith('panel', 0, 8, 844, 382)).todo).toBe(true);
    expect(coverOf(stageWith('panel', 0, 60, 844, 330)).todo).toBeUndefined();
    expect(coverOf(stageWith('panel', 132, 8, 580, 382)).todo).toBeUndefined();
  });

  it('un panel en columna a la derecha tapa por la derecha', () => {
    expect(coverOf(stageWith('panel', 500, 0, 344, 390))).toEqual({
      right: 344,
      bottom: 0,
      works: false,
    });
  });
});
