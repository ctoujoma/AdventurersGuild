import { describe, expect, it } from 'vitest';
import { BICHOS_NUEVOS } from './bichosNuevos';
import { GUARDIANES_NUEVOS } from './guardianesNuevos';
import { BICHOS_2, GUARDIANES_2 } from './nuevos';
import { FOE_POSES, type FoeArt, type FoeSeq } from './foes';
import { alpha, type PixelBuffer } from './pixel';

const TODOS: [string, (k?: number) => FoeArt, number, boolean][] = [
  ...Object.entries(GUARDIANES_NUEVOS).map(([n, f]): [string, () => FoeArt, number, boolean] => [
    n,
    f,
    1,
    true,
  ]),
  ...Object.entries(BICHOS_NUEVOS).map(
    ([n, [f, k]]): [string, (k?: number) => FoeArt, number, boolean] => [n, f, k, false],
  ),
  ...[GUARDIANES_2, BICHOS_2].flatMap((r) =>
    Object.entries(r).map(([n, [f, k]]): [string, (k?: number) => FoeArt, number, boolean] => [
      n,
      f,
      k,
      r === GUARDIANES_2,
    ]),
  ),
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

describe('los enemigos nuevos, a prueba', () => {
  it.each(TODOS)('%s: poses, pasos y colores, en un lienzo común', (_, arte, n) => {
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

  it.each(TODOS)('%s: ningún fotograma se corta por los lados ni por arriba', (n, arte) => {
    const a = arte();
    const mal: string[] = [];
    for (const s of PASOS)
      a.seq![s]!.forEach((b, i) => {
        const c = caja(b);
        if (c.x0 < 1 || c.x1 > b.w - 2 || c.y0 < 1) mal.push(`${n} ${s} ${i} ${JSON.stringify(c)}`);
      });
    expect(mal).toEqual([]);
  });

  it.each(TODOS)(
    '%s: a su tamaño, y al morir acaba en el suelo y más bajo',
    (n, arte, __, jefe) => {
      const a = arte();
      const h = a.poses.idle.h;
      const quieto = caja(a.poses.idle);
      expect(quieto.alto).toBeGreaterThanOrEqual(jefe ? 55 : 20);
      expect(quieto.alto).toBeLessThanOrEqual(jefe ? 80 : 62);
      expect(!!a.big).toBe(jefe);
      const muerto = caja(a.seq!.down!.at(-1)!);
      expect(h - 1 - muerto.y1).toBeLessThanOrEqual(2);
      // (El Mímico se queda con la tapa abierta.)
      if (n !== 'mimico') expect(muerto.alto).toBeLessThan(quieto.alto);
      for (const b of a.seq!.idle!)
        if (a.vuela) expect(h - 1 - caja(b).y1).toBeGreaterThanOrEqual(1);
        else expect(h - 1 - caja(b).y1).toBeLessThanOrEqual(6);
    },
  );
});
