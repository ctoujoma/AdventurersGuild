import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PixelBuffer } from '../art/pixel';
import { setBeta } from '../core/motor/beta';
import { fightRoster } from '../core/chains';
import { grupoMano } from '../core/campo';
import { deHilo } from '../core/hilos';
import { HILO_IDS, LEYENDA_IDS } from '../data/hilos';
import { pegaMano, type ConMano } from './enMano';

const pinta = (h: ConMano, deg: number, left = false) => {
  const b = new PixelBuffer(61, 61);
  pegaMano(b, h, 30, 30, deg, left);
  return b;
};
const firma = (b: PixelBuffer) => b.data.join();

describe('el arma en la mano (Beta)', () => {
  beforeEach(() => setBeta(true));
  afterEach(() => setBeta(false));

  it('cada modelo y cada legendaria se ve distinta, en cualquier ángulo', () => {
    const todas: ConMano[] = [
      ...HILO_IDS.map((hilo) => ({ cls: 'guerrero', hilo, rareza: 1 as const })),
      ...LEYENDA_IDS.map((leyenda) => ({ cls: 'guerrero', leyenda })),
    ];
    for (const deg of [-50, 25, 80]) {
      const xs = todas.map((h) => pinta(h, deg));
      for (const b of xs) expect(b.data.filter((c) => c).length).toBeGreaterThan(20);
      expect(new Set(xs.map(firma)).size).toBe(todas.length);
    }
  });

  it('la espada, a 0 grados, apunta hacia arriba; a la izquierda, en espejo', () => {
    const b = pinta({ cls: 'guerrero', hilo: 'espada_soldado' }, 0);
    const ys = [...b.data].flatMap((c, i) => (c ? [Math.floor(i / 61)] : []));
    expect(30 - Math.min(...ys)).toBeGreaterThan((Math.max(...ys) - 30) * 2);
    const z = pinta({ cls: 'guerrero', hilo: 'espada_soldado' }, 40, true);
    const a = pinta({ cls: 'guerrero', hilo: 'espada_soldado' }, 40);
    for (let y = 0; y < 61; y++)
      for (let x = 0; x < 61; x++) expect(z.get(60 - x, y)).toBe(a.get(x, y));
  });

  it('el arco se tensa: la cuerda va atrás y lleva la flecha', () => {
    const arco = (tensa: number) => {
      const b = new PixelBuffer(61, 61);
      pegaMano(b, { cls: 'explorador', arma: 'arco' }, 30, 30, 0, false, undefined, {
        tensa,
        flecha: tensa > 0,
      });
      const xs = [...b.data].flatMap((c, i) => (c ? [i % 61] : []));
      return [Math.min(...xs), Math.max(...xs)] as const;
    };
    expect(arco(1)[0]).toBeLessThan(arco(0)[0]);
    expect(arco(1)[1]).toBeGreaterThanOrEqual(arco(0)[1]);
  });

  it('a la pelea se lleva el modelo y su calidad', () => {
    const [h] = grupoMano([{ cls: 'guerrero', lvl: 5 }]);
    const con = { ...h!, worn: { arma: { id: 'x', ...deHilo('espada_ropera', 2) } } };
    expect(fightRoster([con])[0]).toMatchObject({ hilo: 'espada_ropera', rareza: 2 });
    setBeta(false);
    expect(fightRoster([con])[0]!.hilo).toBeUndefined();
  });
});
