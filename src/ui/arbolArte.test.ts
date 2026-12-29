/** El plano del árbol (nada se pisa y todo cabe) y el dibujo de las fichas. */
import { describe, expect, it } from 'vitest';
import { rgba } from '../art/pixel';
import { ARBOLES, ramasDe } from '../core/arboles';
import type { ClassId } from '../core/party';
import { ESCALA, pintaArbol, pintaFicha, plano } from './arbolArte';

const ramas = (Object.keys(ARBOLES) as ClassId[]).flatMap((c) =>
  ramasDe(c).map((r) => ({ r, nodos: ARBOLES[c].filter((n) => !n.rama || n.rama === r) })),
);

describe('el árbol de una rama', () => {
  it('están todos los nodos, dentro del dibujo y sin pisarse las fichas', () => {
    for (const { r, nodos } of ramas)
      for (const w of [160, 190, 250]) {
        const p = plano(nodos, w, 8);
        expect(p.sitios.map((s) => s.n.id).sort(), r).toEqual(nodos.map((n) => n.id).sort());
        for (const s of p.sitios) {
          expect(Math.abs(s.x) + 13, `${r} ${s.n.id}`).toBeLessThanOrEqual(w / 2);
          expect(s.up + 13).toBeLessThan(p.alto);
          for (const o of p.sitios)
            if (o !== s)
              expect(Math.hypot(o.x - s.x, o.up - s.up), `${s.n.id} ${o.n.id}`).toBeGreaterThan(26);
        }
      }
  });

  it('las vigas de las plantas 2 y 3, y el letrero, siempre por encima de la suya', () => {
    const { nodos } = ramas[0]!;
    for (const visto of [1, 5, 8, 9, 10, 12, 15]) {
      const p = plano(nodos, 180, visto);
      expect(p.vigas.map((v) => [v.planta, v.tope])).toEqual([
        [2, 12],
        [3, 15],
      ]);
      for (const v of p.vigas)
        expect(Math.abs(p.aqui - v.up) * ESCALA, `visto ${visto}`).toBeGreaterThanOrEqual(20);
    }
  });

  it('lo investigado cambia el dibujo, en los dos acabados', () => {
    const { nodos } = ramas[0]!;
    const p = plano(nodos, 160, 10);
    for (const piel of ['vivo', 'codice'] as const) {
      const a = pintaArbol(p, piel, () => 'nada', 10, true);
      const b = pintaArbol(p, piel, (n) => (n.id === 'muro' ? 'hecho' : 'nada'), 10, true);
      expect(a.data).not.toEqual(b.data);
    }
  });
});

describe('las fichas', () => {
  const pinta = (tinte: 'hecho' | 'puede' | 'no', savia?: number) =>
    pintaFicha(
      {
        forma: 'E',
        tinte,
        color: '#e43b44',
        banda: true,
        ...(savia === undefined ? {} : { savia }),
      },
      'vivo',
    );
  it('la banda lleva el color de su familia, apagado si no se puede', () => {
    expect(pinta('puede').get(26, 40)).toBe(rgba('#e43b44'));
    expect(pinta('no').get(26, 40)).not.toBe(rgba('#e43b44'));
  });
  it('la savia la llena de abajo arriba', () => {
    const cambia = (k: number) =>
      pinta('puede', k).data.filter((c, i) => c !== pinta('puede', 0).data[i]).length;
    expect(cambia(0.3)).toBeGreaterThan(0);
    expect(cambia(0.9)).toBeGreaterThan(cambia(0.3));
  });
});
