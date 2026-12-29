import { describe, expect, it } from 'vitest';
import { PixelBuffer } from '../../art/pixel';
import { iluminar, lucesDe } from './luces';
import type { Spr } from './vfx-util';

/** Un muñeco gris de 8 × 12 pegado en (20, 30) y su copia en la pantalla. */
function escena(): { b: PixelBuffer; s: Spr } {
  const img = new PixelBuffer(8, 12);
  img.data.fill(0xff404040);
  const b = new PixelBuffer(60, 40);
  b.data.fill(0xff202020);
  const s: Spr = { img, x: 20, feet: 30, fx: 4, fy: 11 };
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 8; x++) b.data[(19 + y) * 60 + 16 + x] = 0xff404040;
  return { b, s };
}

describe('la luz de los efectos', () => {
  it('sin efectos que brillen, no cambia nada', () => {
    const { b, s } = escena();
    const antes = b.data.slice();
    iluminar(b, [s], lucesDe([{ k: 'dust', x: 10, y: 30, a: 0.5, w: 6 }]), 30, 1);
    expect(b.data).toEqual(antes);
  });

  it('el orbe enciende el canto que lo mira, no el de detrás', () => {
    const { b, s } = escena();
    // El orbe, a la izquierda del muñeco y a su altura.
    iluminar(b, [s], lucesDe([{ k: 'bolt', what: 'orbe', x0: 0, x1: 40, y: 24, a: 0.3 }]), 30, 1);
    const at = (x: number, y: number) => b.data[y * 60 + x]! & 255;
    expect(at(16, 24)).toBeGreaterThan(0x40);
    expect(at(23, 24)).toBeLessThan(at(16, 24));
  });
});
