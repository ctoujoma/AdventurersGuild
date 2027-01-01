import { beforeAll, describe, expect, it } from 'vitest';
import { setBeta } from '../../../core/motor/beta';
import { ESCRITORIO } from '../encuadre';
import { Visor } from '../escena';
import { BANCO } from '.';
import { MODELOS, UNICOS, iconoNuevo } from './equipo-dibujos';
import { ANTES, cargaDe, duraTotal, pintaMuestra } from './escena';

describe('el banco de muestras (propuesto, sin enganchar)', () => {
  let visor: Visor;
  beforeAll(() => {
    setBeta(true);
    visor = new Visor(ESCRITORIO);
    return () => setBeta(false);
  });

  it('cada muestra pinta entera, y en la acción pasa algo', () => {
    for (const [id, m] of Object.entries(BANCO)) {
      const quieto = pintaMuestra(visor, m, 0).data.slice();
      const medio = ANTES + cargaDe(m) + m.dura * 0.5;
      let cambia = 0;
      const b = pintaMuestra(visor, m, medio).data;
      for (let i = 0; i < b.length; i++) if (b[i] !== quieto[i]) cambia++;
      expect(cambia, id).toBeGreaterThan(40);
      for (const s of [ANTES, medio + 0.1, duraTotal(m)])
        expect(() => pintaMuestra(visor, m, s), id).not.toThrow();
    }
  });

  it('los dibujos del equipo son rejillas de 14 × 14 con su icono', () => {
    const todas = {
      ...MODELOS,
      ...Object.fromEntries(Object.entries(UNICOS).map(([id, u]) => [id, u.rows])),
    };
    for (const [id, rows] of Object.entries(todas)) {
      expect(rows, id).toHaveLength(14);
      for (const r of rows) expect(r, id).toHaveLength(14);
      expect(
        iconoNuevo(id).data.some((c) => c !== 0),
        id,
      ).toBe(true);
    }
  });
});
