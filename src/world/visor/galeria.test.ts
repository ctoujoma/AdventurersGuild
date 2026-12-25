import { describe, expect, it } from 'vitest';
import { ESCRITORIO } from './encuadre';
import { Visor } from './escena';
import { COLORES_R3, drawGaleria, GALERIA } from './galeria';
import { lucesDe } from './luces';

describe('la galería de efectos (R3c)', () => {
  it('ya no falta ninguno: todos tienen cómo hacerse', () => {
    expect(GALERIA.filter((g) => !g.make).map((g) => g.id)).toEqual([]);
  });

  it('los cuatro momentos están, y los ids no se repiten', () => {
    const ids = GALERIA.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of [
      'm_aviso',
      'm_golpe',
      'm_parado',
      'm_veneno',
      'm_clavado',
      'm_aturdido',
      'm_sangrado',
    ])
      expect(GALERIA.find((g) => g.id === m)?.momento).toBe(true);
  });

  it('pinta cada efecto en todo su bucle, de día y de noche, sin romperse', () => {
    const visor = new Visor(ESCRITORIO);
    for (const ef of GALERIA)
      for (const hour of [13, 23])
        for (let i = 0; i < 6; i++) {
          const s = (i / 6) * ef.dur;
          const b = drawGaleria(visor, ef, { heading: 'ruinas', hour, color: 'morado' }, s, s);
          expect(b.w).toBe(ESCRITORIO.w);
        }
    // Pinta cientos de escenas: solo, 2,5 s; con todos los tests a la vez, más de los 5 de serie.
  }, 20_000);

  it('el golpe y el parado alumbran con el color de su firma', () => {
    for (const color of COLORES_R3) {
      const [luz] = lucesDe([{ k: 'golpe', x: 10, y: 10, color, a: 0.3, seed: 1 }]);
      expect(luz?.k).toBeGreaterThan(0);
      const [p] = lucesDe([{ k: 'parado', x: 10, y: 10, floor: 20, color, a: 0.3, seed: 1 }]);
      expect(p?.k).toBeGreaterThan(0);
    }
  });
});
