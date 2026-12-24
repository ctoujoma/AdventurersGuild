import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Combat, foeUnits, heroUnit, packUnits, setupCombat, type CombatSetup } from './combat';
import { alive, type Unit } from './fight';
import {
  FILA_DE_SERIE,
  GOLPE,
  cuerpoACuerpo,
  filaDe,
  ida,
  lineaHeroe,
  lineasEnemigos,
  ritmoConViaje,
} from './filas';
import { generateHero } from './generate';
import { setBeta } from './motor/beta';
import type { ClassId, Trait } from './party';
import { Rng } from './rng';

const COBARDE = { id: 'cobarde' } as Trait;

/** Un héroe de esa clase (nivel 5); `fila`, la que tenga guardada; `cobarde`, con ese rasgo. */
const heroe = (
  cls: ClassId,
  i: number,
  more: { fila?: 'delante' | 'detras'; cobarde?: boolean } = {},
) => {
  const h = generateHero(new Rng(`fila-${i}`), `${cls}-${i}`, { rank: 1, tab: 2, cls });
  h.lvl = 5;
  h.traits = h.traits.filter((t) => t.id !== 'cobarde');
  if (more.cobarde) h.traits = [...h.traits, COBARDE];
  return heroUnit(more.fila ? { ...h, fila: more.fila } : h);
};

describe('la fila de cada héroe (T4.4, dato para la formación)', () => {
  it('de serie, guerrero y pícaro delante; maga, explorador y clérigo detrás', () => {
    const t = { traits: [] as Trait[] };
    expect(filaDe({ ...t, cls: 'guerrero' })).toBe('delante');
    expect(filaDe({ ...t, cls: 'picaro' })).toBe('delante');
    for (const cls of ['mago', 'explorador', 'clerigo'] as const)
      expect(filaDe({ ...t, cls })).toBe('detras');
    expect(Object.keys(FILA_DE_SERIE).sort()).toEqual(
      ['clerigo', 'explorador', 'guerrero', 'mago', 'picaro'].sort(),
    );
  });

  it('la guardada manda, salvo el cobarde, que va siempre detrás y no avanza', () => {
    expect(filaDe({ cls: 'mago', traits: [], fila: 'delante' })).toBe('delante');
    expect(filaDe({ cls: 'guerrero', traits: [], fila: 'detras' })).toBe('detras');
    expect(filaDe({ cls: 'guerrero', traits: [COBARDE], fila: 'delante' })).toBe('detras');
    expect(lineaHeroe({ cls: 'guerrero', traits: [COBARDE] })).toEqual({
      row: 1,
      forward: false,
      vuelve: true,
    });
    expect(lineaHeroe({ cls: 'picaro', traits: [] })).toEqual({ row: 0, forward: true });
    expect(lineaHeroe({ cls: 'clerigo', traits: [], fila: 'delante' })).toEqual({
      row: 0,
      forward: false,
    });
  });
});

describe('las cifras de ir y volver (R1, R6)', () => {
  it('delante, 1,5 pasos (0,3 s); detrás, 3 (0,6 s); la carga, al doble', () => {
    expect(ida(0, 0)).toBeCloseTo(0.3);
    expect(ida(1, 0)).toBeCloseTo(0.6);
    expect(ida(0, 0, true)).toBeCloseTo(0.15);
    // Lo mayor entre su ritmo y el viaje: el guerrero delante, igual; detrás, 1,55 s.
    expect(ritmoConViaje(1.3, ida(0, 0))).toBeCloseTo(1.3);
    expect(ritmoConViaje(1.3, ida(1, 0))).toBeCloseTo(2 * 0.6 + GOLPE);
    expect(ritmoConViaje(1.0, ida(0, 0))).toBeCloseTo(1.0);
  });

  it('los enemigos: los de cuerpo a cuerpo delante (más de cuatro, la mitad detrás); los de lejos y la Reina, detrás', () => {
    expect(lineasEnemigos([{}, {}, {}]).map((l) => l.row)).toEqual([0, 0, 0]);
    expect(lineasEnemigos(Array.from({ length: 6 }, () => ({}))).map((l) => l.row)).toEqual([
      0, 0, 0, 1, 1, 1,
    ]);
    expect(lineasEnemigos([{ ranged: true }, {}])).toEqual([
      { row: 1, forward: false },
      { row: 0, forward: true },
    ]);
    expect(cuerpoACuerpo({ foe: 'reina' })).toBe(false);
    expect(cuerpoACuerpo({ foe: 'esbirro_lobo' })).toBe(true);
  });
});

describe('las dos líneas en la pelea (solo con Beta)', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  const reina = (heroes: Unit[], seed = 'r'): CombatSetup =>
    setupCombat(seed, 'reina', heroes, foeUnits('reina', 14, 3));

  it('cada uno lleva su línea: la Reina detrás de sus esqueletos', () => {
    const s = reina([heroe('guerrero', 0), heroe('mago', 1), heroe('clerigo', 2)]);
    const row = (id: string) => s.units.find((u) => u.id === id)!.row;
    expect(s.units.filter((u) => u.side === 'h').map((u) => u.row)).toEqual([0, 1, 1]);
    expect(row('jefe')).toBe(1);
    expect(s.units.filter((u) => u.kind === 'esbirro').every((u) => u.row === 0)).toBe(true);
  });

  it('la flecha (4d): marcar a la Reina, detrás de sus esqueletos, sale «tapado» al guerrero', () => {
    const c = new Combat(reina([heroe('guerrero', 0), heroe('mago', 1)]), [], false);
    const [g, m] = c.heroes();
    expect(c.order({ who: g!.id, kind: 'target', to: 'jefe' })).toBe(true);
    expect(c.order({ who: m!.id, kind: 'target', to: 'jefe' })).toBe(true);
    expect(c.choices(g!.id).blanco).toEqual({ id: 'jefe', tapado: true });
    // El mago tira de lejos: a él no le tapa nadie.
    expect(c.choices(m!.id).blanco).toEqual({ id: 'jefe', tapado: false });
  });

  it('sin Beta, ni líneas ni viajes (la v1 sigue igual)', () => {
    setBeta(false);
    try {
      const s = reina([heroe('guerrero', 0), heroe('mago', 1)]);
      expect(s.engine).toBe(1);
      expect(s.units.every((u) => u.row === undefined)).toBe(true);
    } finally {
      setBeta(true);
    }
  });

  it('el cuerpo a cuerpo enemigo solo alcanza a los de delante o a quien está fuera de su línea', () => {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const c = new Combat(
        reina([heroe('guerrero', 0), heroe('mago', 1), heroe('clerigo', 2)], seed),
      );
      while (!c.result) {
        const n = c.events.length;
        const front = c.heroes().some((h) => alive(h) && h.row === 0);
        const fuera = new Set(
          c
            .heroes()
            .filter((h) => (h.away ?? 0) > 0)
            .map((h) => h.id),
        );
        c.tick();
        for (const e of c.events.slice(n)) {
          if (e.kind !== 'hit' && e.kind !== 'miss') continue;
          const from = c.unit(e.from)!;
          const to = c.unit(e.to)!;
          if (from.side !== 'e' || !cuerpoACuerpo(from) || to.row !== 1) continue;
          // Al de detrás, solo si había salido (o ya no quedaba nadie delante).
          expect(fuera.has(to.id) || (to.away ?? 0) > 0 || !front).toBe(true);
        }
      }
    }
  });

  it('el de cuerpo a cuerpo se acerca una vez y se queda; pega a su ritmo (R1)', () => {
    const golpes = (fila: 'delante' | 'detras') => {
      const c = new Combat(
        setupCombat('g', 'bestia', [heroe('guerrero', 0, { fila })], foeUnits('bestia', 30, 3)),
      );
      const g = c.heroes()[0]!;
      const at: number[] = [];
      while (!c.result && at.length < 6) {
        const n = c.events.length;
        c.tick();
        for (const e of c.events.slice(n))
          if ((e.kind === 'hit' || e.kind === 'miss') && e.from === g.id && e.to === 'jefe')
            at.push(e.step);
      }
      const trips = c.events.filter((e) => e.kind === 'trip' && e.from === g.id);
      // Un solo viaje, sin vuelta, al frente.
      expect(trips).toHaveLength(1);
      expect(trips[0]).toMatchObject({ stay: true, frente: true, back: 0 });
      return { primero: at[0]!, entre: Math.min(...at.slice(1).map((s, i) => s - at[i]!)) / 10 };
    };
    const del = golpes('delante');
    const det = golpes('detras');
    // Ya en el frente, sin viajes: los dos pegan a su ritmo; el de detrás tarda más en llegar.
    expect(det.entre).toBeCloseTo(del.entre, 1);
    expect(det.primero).toBeGreaterThanOrEqual(del.primero);
  });

  it('el cobarde sigue saliendo, pegando y volviendo en cada golpe', () => {
    const c = new Combat(
      setupCombat(
        'g',
        'bestia',
        [heroe('guerrero', 0, { cobarde: true })],
        foeUnits('bestia', 30, 3),
      ),
    );
    const g = c.heroes()[0]!;
    let golpes = 0;
    while (!c.result && golpes < 4) {
      const n = c.events.length;
      c.tick();
      for (const e of c.events.slice(n))
        if ((e.kind === 'hit' || e.kind === 'miss') && e.from === g.id) golpes++;
    }
    const trips = c.events.filter((e) => e.kind === 'trip' && e.from === g.id);
    expect(trips.length).toBeGreaterThanOrEqual(golpes);
    expect(trips.every((e) => e.kind === 'trip' && !e.stay && e.back > 0)).toBe(true);
  });

  it('los de lejos tiran desde su sitio y alcanzan la segunda línea', () => {
    const c = new Combat(reina([heroe('guerrero', 0), heroe('mago', 1)], 'm'));
    const m = c.heroes()[1]!;
    c.run();
    expect(c.events.some((e) => e.kind === 'trip' && e.from === m.id)).toBe(false);
    expect(c.events.some((e) => e.kind === 'hit' && e.from === m.id && e.to === 'jefe')).toBe(true);
  });

  it('si se vacía la línea de delante, avanzan los que prefieren ir delante; el cobarde, no', () => {
    const s = setupCombat(
      'v',
      'bestia',
      [
        heroe('picaro', 0),
        heroe('guerrero', 1, { fila: 'detras' }),
        heroe('guerrero', 2, { cobarde: true }),
        heroe('mago', 3),
      ],
      packUnits('bestia', 6, 3),
    );
    const c = new Combat(s);
    const [p, g, cob, m] = c.heroes();
    c.tick();
    p!.hp = 0;
    c.tick();
    expect(g!.row).toBe(0);
    expect(cob!.row).toBe(1);
    expect(m!.row).toBe(1);
    expect(c.events).toContainEqual(expect.objectContaining({ kind: 'line', from: g!.id, row: 0 }));
  });
});
