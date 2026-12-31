import { describe, expect, it } from 'vitest';
import { packUnits } from '../core/combat';
import { BOSSES } from './bosses';
import { lineasEnemigos } from '../core/filas';
import {
  enCueva,
  vienenAt,
  acechanAt,
  expCueva,
  expFoes,
  expRival,
  guardianOf,
  guardiansOf,
  minionsAt,
} from './rivales';

describe('esbirros de cada jefe', () => {
  it('los guardianes y los grandes traen los suyos con la lejanía; los demás, ninguno', () => {
    const colmillo = expRival('bosque', 0, 1);
    expect(colmillo.minion).toBe('lobo');
    expect([3, 6, 9].map((d) => minionsAt(colmillo, d))).toEqual([0, 1, 2]);
    expect(minionsAt(expRival('bosque', 0), 12)).toBe(0);
    expect(expRival('bosque', 3).minion).toBe('lobo');
    expect(expRival('bosque', 0, 0).minion).toBe('jabato');
  });

  it('tres guardianes por rumbo, cada uno con su clave; los crecidos, más grandes', () => {
    for (const h of ['bosque', 'sierra', 'marismas', 'ruinas'] as const)
      expect(guardiansOf(h)).toHaveLength(3);
    expect(guardiansOf('bosque').map((g) => g.key)).toEqual([
      'bosque_2',
      'bosque',
      'jabali_ceniza',
    ]);
    expect(guardianOf('marismas', 0)).toMatchObject({
      foe: 'ahogado_gigante',
      minion: 'sanguijuela',
    });
    expect(guardianOf('ruinas', 2).crece).toBeGreaterThan(1);
    // Las claves de antes siguen (el bestiario de las partidas guardadas).
    const keys = (['bosque', 'sierra', 'marismas', 'ruinas'] as const).flatMap((h) =>
      guardiansOf(h).map((g) => g.key),
    );
    for (const k of ['bosque', 'bosque_2', 'sierra', 'marismas', 'marismas_2', 'ruinas'])
      expect(keys).toContain(k);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('el Rey Ahogado, segundo guardián de las marismas, siempre con dos ahogados', () => {
    const rey = expRival('marismas', 0, 1);
    expect(rey).toMatchObject({ engine: 'ahogado', minion: 'ahogado' });
    expect(minionsAt(rey, 1)).toBe(2);
    expect(BOSSES.ahogado.minion).toBe('ahogado');
    // El ahogado gigante, el grande de las marismas, con ahogados desde lejos.
    expect(expRival('marismas', 4)).toMatchObject({ engine: 'ahogado', minion: 'ahogado' });
    expect(minionsAt(expRival('marismas', 3), 9)).toBe(0);
  });

  it('puede haber varios grandes por rumbo: el trol, en el bosque y en las marismas', () => {
    expect(expFoes('bosque', true)).toEqual([3, 4]);
    expect(expFoes('marismas', true)).toEqual([4, 5]);
    expect(expFoes('bosque', false)).toEqual([0, 1, 2, 5, 6]);
    // Los murciélagos, nunca a pleno sol; en las cuevas, ellos (si los hay en ese rumbo).
    expect(expFoes('bosque', false, true)).toEqual([0, 1, 2, 5]);
    expect(expRival('ruinas', expCueva('ruinas')).foe).toBe('murcielagos');
    expect(expRival('sierra', expCueva('sierra')).foe).toBe('murcielagos');
    expect(expFoes('sierra', false)).not.toContain(expCueva('sierra'));
    // Los que vuelan, más cuanto más lejos; los demás, como siempre.
    const bat = expRival('bosque', expCueva('bosque'));
    expect([1, 3, 6, 9].map((d) => vienenAt(bat, 3, d, acechanAt(bat, d)))).toEqual([2, 3, 4, 5]);
    expect([1, 3, 6, 9].map((d) => acechanAt(bat, d))).toEqual([0, 1, 1, 2]);
    const lobos = expRival('bosque', 0);
    expect([1, 3, 6, 9].map((d) => vienenAt(lobos, 3, d, acechanAt(lobos, d)))).toEqual([
      3, 3, 3, 4,
    ]);
    // El espectro, solo; desde 6 días, con el violeta detrás.
    const esp = expRival('ruinas', 5);
    expect([1, 3, 6, 9].map((d) => vienenAt(esp, 1, d, acechanAt(esp, d)))).toEqual([1, 1, 2, 2]);
    expect(lineasEnemigos([{ foe: 'espectro' }, { foe: esp.acecha, ranged: true }])).toEqual([
      { row: 0, forward: true },
      { row: 1, forward: false },
    ]);
    // Entrando mal en una cueva: murciélagos y, en el bosque y la sierra, lobos (los suyos).
    expect(enCueva('sierra').map((i) => expRival('sierra', i).foe)).toEqual([
      'murcielagos',
      'lobos_grises',
    ]);
    expect(enCueva('ruinas')).toHaveLength(1);
    expect(expRival('bosque', 4).minion).toBe('trasgo');
  });

  it('los esbirros son unidades aparte, más flojas, detrás del jefe', () => {
    const u = packUnits('bestia', 10, 1, 2);
    expect(u.map((x) => x.id)).toEqual(['jefe', 'esbirro-0', 'esbirro-1']);
    expect(u[1]!.kind).toBe('esbirro');
    expect(u[1]!.max).toBeLessThan(u[0]!.max);
    expect(packUnits('bestia', 10, 1, 0)[0]!.max).toBeGreaterThan(u[0]!.max);
  });
});
