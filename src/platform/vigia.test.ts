import { describe, expect, it } from 'vitest';
import { RATO, Vigia } from './vigia';

/** Pinta `s` segundos a `fps` y devuelve por dónde va el reloj. */
function pinta(v: Vigia, desde: number, s: number, fps: number, cuenta = true): number {
  const paso = 1000 / fps;
  let t = desde;
  for (; t < desde + s * 1000; t += paso) v.fotograma(t, cuenta);
  return t;
}

describe('aviso de que va lento', () => {
  const nuevo = () => {
    let avisos = 0;
    return { v: new Vigia(() => avisos++), avisos: () => avisos };
  };

  it('avisa si va lento un buen rato, y no antes', () => {
    const { v, avisos } = nuevo();
    const t = pinta(v, 1000, RATO - 2, 12);
    expect(avisos()).toBe(0);
    pinta(v, t, 5, 12);
    expect(avisos()).toBe(1);
  });

  it('a 30 o a 60 no avisa nunca, ni por tirones sueltos', () => {
    const { v, avisos } = nuevo();
    let t = pinta(v, 1000, 60, 60);
    t = pinta(v, t, 60, 30);
    for (let i = 0; i < 20; i++) t = pinta(v, pinta(v, t, 2, 10), 4, 60);
    expect(avisos()).toBe(0);
  });

  it('con un panel encima o la escena parada no cuenta', () => {
    const { v, avisos } = nuevo();
    let t = pinta(v, 1000, 60, 8, false);
    for (let i = 0; i < 40; i++) v.fotograma((t += 2000), true);
    expect(avisos()).toBe(0);
  });

  it('va lento a ratos entre paneles: los segundos malos se van sumando', () => {
    const { v, avisos } = nuevo();
    let t = 1000;
    for (let i = 0; i < 6; i++) t = pinta(v, pinta(v, t, 5, 12), 3, 12, false);
    expect(avisos()).toBe(1);
  });
});
