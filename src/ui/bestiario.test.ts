import { describe, expect, it } from 'vitest';
import { ventaja } from '../core/armas';
import { allRivals, type Guardian } from '../data/rivales';
import { BOSSES } from '../data/bosses';
import { fichasDe, tiposDe } from './bestiario';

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
