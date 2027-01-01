/** Las pruebas de los enemigos dibujados por código, para repartirlas en varios ficheros. */
import { describe, expect, it } from 'vitest';
import { FOE_POSES, type FoeArt, type FoeSeq } from './foes';
import { alpha, type PixelBuffer } from './pixel';

/** Nombre, dibujo, cuántos colores y si es guardián. */
export type Caso = readonly [string, (k?: number) => FoeArt, number, boolean];

export const casos = (
  r: Readonly<Record<string, readonly [(k?: number) => FoeArt, number]>>,
  jefe: boolean,
): Caso[] => Object.entries(r).map(([n, [f, k]]) => [n, f, k, jefe]);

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

export function prueba(que: string, todos: readonly Caso[]): void {
  describe(que, () => {
    it.each(todos)(
      /* no es texto del juego */ '%s: poses, pasos y colores, en un lienzo común',
      (_, arte, n) => {
        for (let k = 0; k < n; k++) {
          const a = arte(k);
          for (const p of FOE_POSES) expect(a.poses[p]).toBeDefined();
          const { w, h } = a.poses.idle;
          for (const s of PASOS) {
            expect(a.seq![s]!.length).toBeGreaterThan(1);
            for (const b of a.seq![s]!) expect([b.w, b.h]).toEqual([w, h]);
          }
          for (const q of a.ataques ?? []) {
            expect(q.que).toMatch(/^[a-z]+(-[a-z]+)*$/);
            expect(q.windup.length).toBeGreaterThan(1);
            expect(q.strike.length).toBeGreaterThan(1);
            for (const b of [...q.windup, ...q.strike]) expect([b.w, b.h]).toEqual([w, h]);
          }
          expect(arte(k)).toBe(a);
          if (k) expect(a.poses.idle.data).not.toEqual(arte(0).poses.idle.data);
        }
      },
    );

    it.each(todos)(
      /* no es texto del juego */ '%s: ningún fotograma se corta por los lados ni por arriba',
      (n, arte) => {
        const a = arte();
        const mal: string[] = [];
        const mira = (paso: string, l: readonly PixelBuffer[], lejos = false) =>
          l.forEach((b, i) => {
            const c = caja(b);
            // Lo que se lanza en los otros ataques puede salirse por delante.
            if (c.x0 < 1 || (!lejos && c.x1 > b.w - 2) || c.y0 < 1)
              mal.push(`${n} ${paso} ${i} ${b.w}×${b.h} ${JSON.stringify(c)}`);
          });
        for (const s of PASOS) mira(s, a.seq![s]!);
        for (const q of a.ataques ?? []) {
          mira(`${q.que}, aviso`, q.windup);
          mira(q.que, q.strike, true);
        }
        expect(mal).toEqual([]);
      },
    );

    it.each(todos)(
      /* no es texto del juego */ '%s: a su tamaño, y al morir acaba en el suelo y más bajo',
      (n, arte, _, jefe) => {
        const a = arte();
        const h = a.poses.idle.h;
        const quieto = caja(a.poses.idle);
        expect(quieto.alto).toBeGreaterThanOrEqual(jefe ? 52 : 18);
        expect(quieto.alto).toBeLessThanOrEqual(jefe ? 86 : 54);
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
}
