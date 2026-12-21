import { describe, expect, it } from 'vitest';
import { ATAQUES } from '../../core/clases';
import { PixelBuffer } from '../../art/pixel';
import { GESTOS, duraDe, espejo, espejoSpr, type Sitio } from './gestos';
import type { Puesto } from './galeria';
import type { Spr } from './vfx-util';

const spr = (x: number, left = false): Spr => ({
  img: new PixelBuffer(20, 30),
  x,
  feet: 100,
  fx: 9,
  fy: 29,
  left,
});
const D: Sitio = { x0: 115, dist: 96 };
const P: Puesto = {
  heroe: spr(115),
  enemigo: spr(211, true),
  segundo: spr(160),
  floor: 100,
  dir: 1,
  color: 'rojo',
};

describe('los gestos de los especiales (R3, parte 4)', () => {
  it('cada especial del motor tiene su gesto (salvo la Andanada, que no está en el pool)', () => {
    const faltan = Object.keys(ATAQUES).filter((id) => !GESTOS[id]);
    expect(faltan).toEqual(['andanada']);
  });

  it('pegan dentro de su acción', () => {
    for (const g of Object.values(GESTOS)) {
      expect(g.pega).toBeGreaterThanOrEqual(0);
      expect(g.pega).toBeLessThan(duraDe(g));
    }
  });

  it('el espejo, dos veces, deja cada efecto como estaba', () => {
    for (const g of Object.values(GESTOS))
      for (const u of [0, 0.2, 0.5, 1, 1.6])
        for (const f of g.fx(P, u, D)) {
          const back = espejo(espejo(f, 130), 130) as unknown as Record<string, unknown>;
          const orig = f as unknown as Record<string, unknown>;
          expect(Object.keys(back).sort()).toEqual(Object.keys(orig).sort());
          for (const k of Object.keys(orig))
            if (k === 'spr') expect((back.spr as Spr).x).toBe((orig.spr as Spr).x);
            else expect(back[k]).toEqual(orig[k]);
        }
  });

  it('el espejo da la vuelta a lo que tiene sentido', () => {
    expect(espejo({ k: 'slash', x: 140, y: 80, dir: 1, a: 0.5, big: false }, 130)).toMatchObject({
      x: 120,
      dir: -1,
    });
    expect(
      espejo({ k: 'granizo', x0: 140, x1: 180, floor: 100, a: 0.5, seed: 1 }, 130),
    ).toMatchObject({ x0: 80, x1: 120 });
    expect(
      espejo({ k: 'brasas', x: 140, y: 97, w: 20, h: 3, a: 0.5, seed: 1, n: 4 }, 130),
    ).toMatchObject({ x: 100 });
    expect(espejoSpr(spr(140), 130)).toMatchObject({ x: 120, left: true });
  });
});
