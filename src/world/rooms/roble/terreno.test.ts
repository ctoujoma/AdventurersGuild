import { describe, expect, it } from 'vitest';
import { MAX_COLS, WING_COL, WING_MAX, WING_START } from '../../../core/balance';
import type { Building } from '../../../core/model';
import { ponRoble } from '../../../core/roble';
import { uncleBuilding } from '../../../core/rooms';
import { CELL_W, roomsLayout, type RoomsLayout } from '../layout';
import { ROBLE_YARD, tuftAllowed, yardTrees, treeHalf, yardBushes } from '../patio';
import { segments } from '../people';
import { PATH, PLOT, terrenoDe } from './terreno';

const con = (over: Partial<Building>): RoomsLayout =>
  roomsLayout(ponRoble({ ...uncleBuilding(), ...over }));

describe('el terreno de camino a El Roble', () => {
  it('sin El Roble no hay nada', () => {
    expect(terrenoDe(roomsLayout(uncleBuilding()))).toBeNull();
  });

  const cols0 = uncleBuilding().cols;
  for (let cols = cols0; cols <= MAX_COLS; cols++)
    it(`una parcela por solar sin comprar (casa de ${cols})`, () => {
      const L = con({ cols });
      const T = terrenoDe(L)!;
      const paso = L.pasos.find((p) => p.tipo === 'terreno')!.rect;
      // (Los dos últimos huecos son el patio de El Roble.)
      expect(T.parcelas).toHaveLength(17 - cols - 2);
      expect(T.x1).toBe(L.roble!.x - ROBLE_YARD);
      T.parcelas.forEach((p, i) => {
        expect(p.x0).toBe(paso.x - 8 + i * CELL_W);
        for (const c of p.cosas) {
          expect(c.x).toBeGreaterThan(paso.x);
          expect(c.x).toBeLessThan(T.x1);
          // Nada en medio del camino, por donde cruza la gente.
          expect(c.z <= PATH.z0 || c.z >= PATH.z1).toBe(true);
          expect(c.z).toBeLessThanOrEqual(PLOT.back);
        }
      });
      expect(T.parcelas.some((p) => p.cosas.some((c) => c.tipo === 'cartel'))).toBe(true);
      // Ni árboles ni arbustos en las parcelas, ni matas en el camino.
      for (const t of yardTrees(L))
        if (t.x + treeHalf(t) > paso.x && t.x - treeHalf(t) < T.x1)
          expect(t.depth).toBeGreaterThan(PLOT.back);
      for (const b of yardBushes(L)) expect(b.x < paso.x || b.x > T.x1).toBe(true);
      for (let x = T.x0 + 10; x < L.roble!.x; x += 31) expect(tuftAllowed(L, x, 28)).toBe(false);
    });

  it('al comprar un solar, las demás parcelas se quedan igual', () => {
    const a = terrenoDe(con({ cols: MAX_COLS - 1 }))!.parcelas.slice(2);
    const b = terrenoDe(con({ cols: MAX_COLS }))!.parcelas.slice(1);
    expect(b).toEqual(a);
  });

  it('con el anexo, una parcela por solar que le falta, con su cartel; entero, solo el camino', () => {
    for (let wing = WING_START; wing <= WING_MAX; wing++) {
      const L = con({ cols: MAX_COLS, wing });
      expect(L.pasos.map((p) => p.tipo)).toEqual(['jardin', 'patio']);
      const T = terrenoDe(L)!;
      expect(T.parcelas).toHaveLength(WING_MAX - wing);
      expect(T.x0).toBeGreaterThanOrEqual(L.garden!.x + L.garden!.w);
      T.parcelas.forEach((p, i) => {
        expect(p.x0).toBe(L.right - 8 + i * CELL_W);
        expect(p.cosas.some((c) => c.tipo === 'cartel')).toBe(!i);
      });
      if (T.parcelas.length) expect(T.parcelas[0]!.cuerdas.length).toBeGreaterThan(0);
      // Los árboles, detrás de lo que se vende.
      for (const t of yardTrees(L))
        if (T.parcelas.length && t.x + treeHalf(t) > L.right && t.x - treeHalf(t) < T.x1)
          expect(t.depth).toBeGreaterThan(PLOT.back);
    }
    // Con el anexo construido hasta el final, el patio empieza en su puerta.
    const b = uncleBuilding();
    const rooms = Array.from({ length: WING_MAX }, (_, i) => ({
      ...b.rooms[0]!,
      id: `a${i}`,
      type: 'armas' as const,
      col: WING_COL + i,
      floor: 0,
      w: 1,
      h: 1,
    }));
    expect(
      terrenoDe(con({ cols: MAX_COLS, wing: WING_MAX, rooms: [...b.rooms, ...rooms] })),
    ).toBeNull();
  });

  it('El Roble se pinta aparte, pero se anda y se enfoca como las demás', () => {
    const L = con({});
    expect(L.rooms.some((r) => r.room.type === 'roble')).toBe(false);
    expect(L.todas.some((r) => r.room.type === 'roble')).toBe(true);
    const paso = L.pasos.at(-1)!.rect;
    const R = L.roble!;
    const walk = segments(L).get(0)!;
    const seg = walk.find(([a, b]) => a <= paso.x + 1 && b >= paso.x + paso.w - 1)!;
    expect(seg[1]).toBeGreaterThan(R.x + R.w / 2);
  });
});
