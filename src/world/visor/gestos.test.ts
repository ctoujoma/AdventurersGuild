import { describe, expect, it } from 'vitest';
import { ATAQUES } from '../../core/clases';
import { PixelBuffer } from '../../art/pixel';
import { GESTOS, duraDe, espejo, espejoSpr, remateFx, type Sitio } from './gestos';
import { GUARDADOS } from './gestos-guardados';
import { luzAt } from './luz';
import { drawFxGlow, drawFxScene, drawFxSuelo } from './vfx';
import { drawEspecial } from './vfx-especiales';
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

  it('con una legendaria, el remate de su arma: tras dar, y solo en los que pegan', () => {
    const sale = (id: string, u: number) =>
      remateFx('partecumbres', GESTOS[id]!, P, GESTOS[id]!.pega + u).length > 0;
    expect(sale('golpe_brutal', 0)).toBe(false);
    expect(sale('golpe_brutal', 0.3)).toBe(true);
    expect(sale('golpe_brutal', 1)).toBe(false);
    expect(sale('rayo', 0.3)).toBe(true);
    for (const id of ['curar', 'barrera', 'provocar', 'trampa', 'atadura'])
      expect(sale(id, 0.3), id).toBe(false);
  });

  it('un especial hacia la izquierda es el mismo, dado la vuelta', () => {
    for (const [id, g] of Object.entries(GESTOS))
      for (const u of [0.3, 0.6, g.pega + 0.1])
        for (const f of g.fx({ ...P, enemigo: spr(64, true), segundo: spr(50) }, u, D)) {
          if (f.k !== 'especial') continue;
          const pinta = (dir: 1 | -1) => {
            const b = new PixelBuffer(2 * f.x + 1, 110);
            b.data.fill(0xff405060);
            drawEspecial(b, { ...f, dir, x0: dir > 0 ? f.x0 : 2 * f.x - f.x0 });
            return b;
          };
          const [a, z] = [pinta(1), pinta(-1)];
          let mal = 0;
          for (let y = 0; y < a.h; y++)
            for (let x = 0; x < a.w; x++) if (z.get(a.w - 1 - x, y) !== a.get(x, y)) mal++;
          expect(mal, `${id} ${u}`).toBe(0);
        }
  });

  it('los guardados se siguen pudiendo usar, y no son los que usa el juego', () => {
    for (const [id, g] of Object.entries(GUARDADOS)) {
      expect(GESTOS[id], id).not.toBe(g);
      const pinta = (u: number) => {
        const b = new PixelBuffer(330, 120);
        for (const draw of [drawFxSuelo, drawFxScene, drawFxGlow])
          draw(b, g.fx(P, u, D), luzAt(13, { rain: 0, fog: 0, cloud: 0 }));
        return b.data.some((c) => c !== 0);
      };
      expect([0.05, 0.2, 0.3, 0.5, 0.8].some(pinta), id).toBe(true);
    }
  });

  it('el espejo, dos veces, deja cada efecto como estaba', () => {
    for (const g of [...Object.values(GESTOS), ...Object.values(GUARDADOS)])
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
