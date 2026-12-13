import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BOSSES, type BossKind } from '../data/bosses';
import { tx } from '../textos';
import { grupoPrueba, peleaPrueba } from './campo';
import { engineFor } from './motor';
import { newGame } from './game';
import { setBeta } from './motor/beta';
import type { Heading } from './model';

describe('el campo de pruebas', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('el grupo es una copia: de serie o el del guardado, al nivel elegido', () => {
    const serie = grupoPrueba(null, 6);
    expect(serie.map((h) => h.cls)).toEqual(['guerrero', 'mago', 'clerigo', 'picaro']);
    expect(serie.every((h) => h.lvl === 6 && h.status === 'ok')).toBe(true);
    // Subir de nivel sube su atributo principal (como al subir de verdad).
    expect(grupoPrueba(null, 9)[0]!.attrs.F).toBe(grupoPrueba(null, 1)[0]!.attrs.F + 8);
    const s = newGame('guardado');
    s.heroes[0]!.lvl = 9;
    s.heroes[0]!.status = 'mision';
    s.heroes[0]!.hp = 0.3;
    const antes = JSON.stringify(s);
    const suyo = grupoPrueba(s, null);
    expect(suyo[0]!.id).toBe(s.heroes[0]!.id);
    expect(suyo[0]!.lvl).toBe(9);
    expect(suyo[0]!.hp).toBeUndefined();
    suyo[0]!.lvl = 1;
    expect(JSON.stringify(s)).toBe(antes);
  });

  it('cada jefe y cada rumbo: una pelea del motor nuevo que se acaba', () => {
    const heroes = grupoPrueba(null, 5);
    const pruebas = [
      ...(Object.keys(BOSSES) as BossKind[]).map((boss) => ({ kind: 'jefe' as const, boss })),
      ...(['bosque', 'sierra', 'marismas', 'ruinas'] as Heading[]).map((heading) => ({
        kind: 'expedicion' as const,
        heading,
        foe: 0,
      })),
    ];
    for (const p of pruebas) {
      const f = peleaPrueba(p, heroes, null, `prueba-${JSON.stringify(p)}`);
      const { version, combat } = engineFor(f.sim!.setup);
      expect(version).toBe(2);
      const c = combat(f.sim!.setup, [], true);
      expect(c.run().steps).toBeGreaterThan(0);
      if (p.kind === 'expedicion') expect(tx(f.foe!)).not.toBe('');
      else expect(f.place).not.toBe('');
    }
  });
});
