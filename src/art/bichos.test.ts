import { describe, expect, it } from 'vitest';
import {
  avispaArt,
  espectroArt,
  murcielagoArt,
  orcoArt,
  orcoTrasgoArt,
  orcoTrolArt,
} from './bichos';
import { FOE_POSES, type FoeArt, type FoeSeq } from './foes';
import { alpha, type PixelBuffer } from './pixel';
import { foeFrame } from '../world/visor/gente';

const TODOS: [string, (k?: number) => FoeArt, number][] = [
  ['murcielago', murcielagoArt, 3],
  ['avispa', avispaArt, 3],
  ['espectro', espectroArt, 3],
  ['orco (trol)', orcoTrolArt, 2],
  ['orco (trasgo)', orcoTrasgoArt, 2],
];
const PASOS: FoeSeq[] = ['idle', 'windup', 'strike', 'hurt', 'down'];

/** Lo que ocupa el dibujo dentro de su lienzo. */
function caja(b: PixelBuffer) {
  let [x0, y0, x1, y1] = [b.w, b.h, -1, -1];
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++)
      if (alpha(b.get(x, y))) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  return { x0, x1, y0, y1, alto: y1 - y0 + 1 };
}

describe('los enemigos por código', () => {
  it.each(TODOS)('%s: todas sus poses y pasos, en un lienzo común y sin cortarse', (_, arte, n) => {
    for (let k = 0; k < n; k++) {
      const a = arte(k);
      for (const p of FOE_POSES) expect(a.poses[p]).toBeDefined();
      const { w, h } = a.poses.idle;
      for (const s of PASOS) {
        expect(a.seq![s]!.length).toBeGreaterThan(1);
        for (const b of a.seq![s]!) expect([b.w, b.h]).toEqual([w, h]);
      }
      expect(arte(k)).toBe(a);
      if (k) expect(a.poses.idle.data).not.toEqual(arte(0).poses.idle.data);
    }
  });

  it.each(TODOS.slice(0, 3))(
    '%s: ningún fotograma toca los lados ni el techo del lienzo',
    (_, arte) => {
      const a = arte();
      for (const s of PASOS)
        for (const b of a.seq![s]!) {
          const c = caja(b);
          if (c.x1 < 0) continue; // ya deshecho
          expect(c.x0).toBeGreaterThan(0);
          expect(c.x1).toBeLessThan(b.w - 1);
          expect(c.y0).toBeGreaterThan(0);
        }
    },
  );

  it('los que vuelan dejan aire debajo y, al morir, acaban en el suelo', () => {
    for (const a of [murcielagoArt(), avispaArt()]) {
      const h = a.poses.idle.h;
      for (const b of a.seq!.idle!) expect(h - 1 - caja(b).y1).toBeGreaterThanOrEqual(3);
      const d = a.seq!.down!;
      expect(h - 1 - caja(d[d.length - 1]!).y1).toBeLessThanOrEqual(1);
    }
  });

  it('el orco es algo más alto que un héroe (22 px)', () => {
    for (const arte of [orcoArt, orcoTrolArt, orcoTrasgoArt]) {
      const { alto } = caja(arte().poses.idle);
      expect(alto).toBeGreaterThanOrEqual(25);
      expect(alto).toBeLessThanOrEqual(33);
    }
  });

  it('volando, el visor aletea a su ritmo, quieto y al andar', () => {
    const a = avispaArt();
    expect(foeFrame(a, 'idle', 0, 1 / 15 + 0.001)).toBe(a.seq!.idle![1]);
    expect(foeFrame(a, 'walk1', 0, 1 / 15 + 0.001)).toBe(a.seq!.idle![1]);
    const orco = orcoArt();
    expect(foeFrame(orco, 'walk1', 0, 1)).toBe(orco.poses.walk1);
  });
});
