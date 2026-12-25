import { describe, expect, it } from 'vitest';
import { RESPUESTAS, type RespuestaId } from '../../core/clases';
import { PixelBuffer } from '../../art/pixel';
import { duraDe, espejo, type Sitio } from './gestos';
import { REACCIONES } from './reacciones';
import { drawReaccion, luzReaccion } from './vfx-reacciones';
import type { Puesto } from './galeria';
import type { Spr } from './vfx-util';

/** Un muñeco macizo de `w`×`h` con los pies en `x`. */
const spr = (x: number, w = 20, h = 30, left = false): Spr => {
  const img = new PixelBuffer(w, h);
  img.data.fill(0xff808080);
  return { img, x, feet: 100, fx: Math.floor(w / 2), fy: h - 1, left };
};
const ids = Object.keys(RESPUESTAS) as RespuestaId[];
const D: Sitio = { x0: 60, dist: 80, al: 24 };
const puesto = (grande = false): Puesto => ({
  heroe: spr(60),
  enemigo: grande ? spr(140, 90, 70, true) : spr(140, 20, 30, true),
  segundo: spr(84),
  grupo: [spr(60), spr(84)],
  otro: spr(160, 20, 30, true),
  floor: 100,
  dir: 1,
  color: 'rojo',
});

describe('las reacciones en la pelea (4c, con Beta)', () => {
  it('cada reacción tiene la suya, de su color', () => {
    expect(Object.keys(REACCIONES).sort()).toEqual([...ids].sort());
    for (const id of ids) {
      expect(REACCIONES[id].color).toBe(RESPUESTAS[id].color);
      expect(duraDe(REACCIONES[id])).toBeLessThanOrEqual(1.4);
    }
  });

  it('todas pintan algo al parar, con uno pequeño y con un jefe, y acaban', () => {
    for (const id of ids)
      for (const grande of [false, true]) {
        const g = REACCIONES[id];
        let pintados = 0;
        for (let u = 0; u < duraDe(g); u += 0.05) {
          const b = new PixelBuffer(220, 120);
          b.data.fill(0xff405060);
          for (const f of g.fx(puesto(grande), u, D)) {
            if (f.k !== 'reaccion') continue;
            drawReaccion(b, f);
            const l = luzReaccion(f);
            if (l) expect(Number.isFinite(l.k + l.x + l.y + l.r), id).toBe(true);
          }
          if (Math.abs(u - g.pega - 0.1) < 0.06)
            pintados += b.data.filter((c) => c !== 0xff405060).length;
        }
        expect(pintados, id).toBeGreaterThan(20);
      }
  });

  it('hacia la izquierda es la misma, dada la vuelta', () => {
    const c = 110;
    for (const id of ids)
      for (const u of [0.1, 0.35, 0.7]) {
        const pinta = (vuelta: boolean) => {
          const b = new PixelBuffer(2 * c + 1, 120);
          b.data.fill(0xff405060);
          for (const f of REACCIONES[id].fx(puesto(), u, D)) {
            const g = vuelta ? espejo(f, c) : f;
            if (g.k === 'reaccion') drawReaccion(b, g);
          }
          return b;
        };
        const [a, z] = [pinta(false), pinta(true)];
        let mal = 0;
        for (let y = 0; y < a.h; y++)
          for (let x = 0; x < a.w; x++) if (z.get(a.w - 1 - x, y) !== a.get(x, y)) mal++;
        // (Un píxel puede caer al otro lado de un redondeo.)
        expect(mal, `${id} ${u}`).toBeLessThanOrEqual(3);
      }
  });
});
