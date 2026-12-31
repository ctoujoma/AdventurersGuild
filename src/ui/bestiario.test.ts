import { describe, expect, it } from 'vitest';
import { ventaja } from '../core/armas';
import { allRivals, type Guardian } from '../data/rivales';
import { BOSSES } from '../data/bosses';
import { PixelBuffer } from '../art/pixel';
import { aRas, escalaLista, fichasDe, tiposDe } from './bestiario';

const claves = [
  ...Object.keys(BOSSES).map((k) => `jefe:${k}`),
  ...allRivals().map((r) =>
    r.guardian ? `guardian:${(r.rival as Guardian).key}` : `exp:${r.heading}:${r.i}`,
  ),
  'banda:0',
];

describe('las fichas del bestiario', () => {
  it('todos los enemigos tienen la suya, su tipo y uno que le gana', () => {
    for (const k of claves) {
      expect(fichasDe(k).length, k).toBeGreaterThan(0);
      expect(tiposDe(k).length, k).toBeGreaterThan(0);
      for (const x of tiposDe(k)) expect(ventaja(x.gana, x.tipo), k).toBeGreaterThan(1);
    }
  });

  it('cada guardián, la suya', () => {
    expect(fichasDe('guardian:bosque_2')).toEqual(['viejo_jabali']);
    expect(fichasDe('guardian:bosque')).toEqual(['viejo_colmillo']);
    expect(fichasDe('guardian:corona_blanca')).toEqual(['dragona']);
  });
});

describe('los dibujos del bestiario', () => {
  it('se recortan todos igual, sin tocar el aire de abajo', () => {
    const [a, b] = [new PixelBuffer(10, 8), new PixelBuffer(10, 8)];
    a.set(3, 2, '#fff');
    b.set(6, 4, '#fff');
    const r = aRas([a, b]);
    expect(r.map((x) => [x.w, x.h])).toEqual([
      [4, 6],
      [4, 6],
    ]);
    expect(r[0]!.get(0, 0)).toBe(a.get(3, 2));
    expect(r[1]!.get(3, 2)).toBe(b.get(6, 4));
  });

  it('en la lista, todos a la misma escala y en píxeles enteros de la pantalla', () => {
    for (const dpr of [1, 1.5, 2, 2.625, 3, 3.5]) {
      const px = escalaLista(dpr) * dpr;
      expect(px).toBeCloseTo(Math.round(px * 1000) / 1000);
      if (escalaLista(dpr) > 1) expect(px).toBeCloseTo(Math.round(px));
    }
    expect(escalaLista(3)).toBeCloseTo(4 / 3);
  });
});
