import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BOSSES, type BossKind } from '../data/bosses';
import { tx } from '../textos';
import {
  AGUANTE,
  avisosDe,
  grupoMano,
  grupoPrueba,
  juzgar,
  peleaMontada,
  peleaPrueba,
  type Montaje,
} from './campo';
import { FOES, type FoeId } from '../data/enemigos';
import { engineFor } from './motor';
import { Combat } from './combat';
import { CAMBIA } from './filas';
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

  it('un montaje: el grupo a mano, la hora, el tiempo, el guardián y el aguante', () => {
    const m: Montaje = {
      pelea: { kind: 'expedicion', heading: 'marismas', foe: 1, guardian: true, dist: 8 },
      grupo: 'mano',
      mano: [
        { cls: 'explorador', lvl: 9, ataque: 'trampa' },
        { cls: 'guerrero', lvl: 3 },
      ],
      lvl: null,
      hora: 23,
      tiempo: 'niebla',
      semilla: 'misma',
      aguante: 'heroes',
    };
    const f = peleaMontada(m, null);
    expect(f.hora).toBe(23);
    expect(f.exp!.weather).toBe('niebla');
    expect(f.exp!.guardian).toBe(true);
    const hs = f.sim!.setup.units.filter((u) => u.side === 'h');
    expect(hs).toHaveLength(2);
    const sin = peleaMontada({ ...m, aguante: 'nadie' }, null);
    const h0 = sin.sim!.setup.units.find((u) => u.side === 'h')!;
    expect(hs[0]!.max).toBe(h0.max * AGUANTE);
    // La misma semilla, la misma pelea.
    expect(JSON.stringify(peleaMontada(m, null).sim)).toBe(JSON.stringify(f.sim));
    const c = engineFor(f.sim!.setup).combat(f.sim!.setup, [], true);
    expect(c.run().steps).toBeGreaterThan(0);
  });
});

describe('el Muñeco', () => {
  it('juzga la reacción como el motor: color, antes, a tiempo y tarde', () => {
    const carga = { family: 'rojo' as const, warn: 2.5 };
    expect(juzgar('interponerse', carga, 1).v).toBe('a_tiempo');
    expect(juzgar('interponerse', carga, 1).margen).toBeCloseTo(1.5);
    expect(juzgar('interponerse', carga, -0.3).v).toBe('antes');
    expect(juzgar('interponerse', carga, 2.7).v).toBe('tarde');
    expect(juzgar('muro', carga, 1).v).toBe('color');
  });

  it('saca los movimientos que avisan de cada enemigo, también los de sus fases', () => {
    for (const id of Object.keys(FOES) as FoeId[])
      for (const m of avisosDe(id)) expect(m.warn).toBeGreaterThan(0);
    expect(avisosDe('bestia').map((m) => m.name ?? m.id)).toContain('zarpazo');
  });
});

describe('el cobarde en las dos líneas (R1)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  it('el grupo de serie y el de a mano, sin rasgos', () => {
    const m = grupoMano([
      { cls: 'mago', lvl: 5 },
      { cls: 'clerigo', lvl: 5 },
      { cls: 'picaro', lvl: 5 },
    ]);
    expect(m.every((h) => h.traits.length === 0)).toBe(true);
    expect(grupoPrueba(null, 5).every((h) => h.traits.length === 0)).toBe(true);
  });

  it('quien va a por un cobarde no cambia de puesto cada vez que este sale y vuelve', () => {
    const s = newGame('cobardes');
    s.heroes = grupoMano([
      { cls: 'mago', lvl: 5 },
      { cls: 'clerigo', lvl: 5 },
      { cls: 'picaro', lvl: 5 },
    ]).map((h) => ({ ...h, traits: [{ id: 'cobarde' as const }] }));
    const m: Montaje = {
      pelea: { kind: 'expedicion', heading: 'ruinas', foe: 2, many: 5, dist: 6 },
      grupo: 'guardado',
      mano: [],
      lvl: null,
      hora: null,
      tiempo: null,
      semilla: 'cobardes',
      aguante: 'nadie',
    };
    const c = new Combat(peleaMontada(m, s).sim!.setup, [], true);
    while (!c.result && c.t < 120) c.tick();
    const viajes = new Map<string, number>();
    for (const e of c.events)
      if (e.kind === 'trip' && e.stay) viajes.set(e.from, (viajes.get(e.from) ?? 0) + 1);
    // Antes: más de 30 viajes por rata (iba y venía con el cobarde). Ahora, uno o pocos más
    // (cuando cae su blanco o, de vez en cuando, cambia: `CAMBIA`).
    for (const n of viajes.values()) expect(n).toBeLessThan(6 + c.t / CAMBIA[0]);
  });
});
