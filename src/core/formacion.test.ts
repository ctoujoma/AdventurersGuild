import { afterEach, describe, expect, it } from 'vitest';
import { missionCombat } from './combat';
import {
  conFila,
  esDeSerie,
  formacionDeSerie,
  menosGolpesDetras,
  soloDelGrupo,
  type Formacion,
} from './filas';
import { emptyStats } from './feats';
import { newGame, reduce } from './game';
import type { GameState } from './model';
import { setBeta } from './motor/beta';
import type { Trait } from './party';

const COBARDE = { id: 'cobarde' } as Trait;

describe('la formación de una salida (T4.4, interfaz; L1 b)', () => {
  it('las cifras de R1: el guerrero detrás pega un 16 % menos y el pícaro un 35 %', () => {
    expect(Math.round(menosGolpesDetras(1.3) * 100)).toBe(16);
    expect(Math.round(menosGolpesDetras(1.0) * 100)).toBe(35);
  });

  it('la de serie va por clase; el cobarde, detrás', () => {
    const f = formacionDeSerie([
      { id: 'a', cls: 'guerrero', traits: [] },
      { id: 'b', cls: 'mago', traits: [] },
      { id: 'c', cls: 'picaro', traits: [COBARDE] },
    ]);
    expect(f).toEqual({ a: 'delante', b: 'detras', c: 'detras' });
  });

  it('solo los del grupo, con filas válidas; si no trae, la de serie', () => {
    const raro = { a: 'detras', x: 'delante', b: 'arriba' } as unknown as Formacion;
    expect(soloDelGrupo(raro, ['a', 'b'])).toEqual({ a: 'detras' });
    expect(conFila({ id: 'a' }, { a: 'detras' })).toEqual({ id: 'a', fila: 'detras' });
    expect(conFila({ id: 'a' }, undefined)).toEqual({ id: 'a' });
    const g = [{ id: 'a', cls: 'guerrero' as const, traits: [] }];
    expect(esDeSerie(g, { a: 'delante' })).toBe(true);
    expect(esDeSerie(g, { a: 'detras' })).toBe(false);
  });
});

describe('la formación llega a la pelea (con Beta)', () => {
  afterEach(() => setBeta(false));

  /** Un encargo de jefe esperando con dos héroes (guerrero y maga). */
  const conJefe = (seed: string, filas?: Formacion): GameState => {
    let s = newGame(seed);
    const q = s.quests.find((x) => x.chain === undefined) ?? s.quests[0]!;
    s.heroes[0]!.cls = 'guerrero';
    s.heroes[0]!.traits = [];
    const ids = [s.heroes[0]!.id];
    s = reduce(s, { type: 'send', questId: q.id, heroIds: ids, ...(filas ? { filas } : {}) });
    return s;
  };

  it('con Beta, el encargo se lleva la formación de la hoja y la pelea la usa', () => {
    setBeta(true);
    const s0 = newGame('f-encargo');
    const id = s0.heroes[0]!.id;
    const s = conJefe('f-encargo', { [id]: 'detras', otro: 'delante' });
    const m = s.missions.at(-1)!;
    expect(m.filas).toEqual({ [id]: 'detras' });
    // El héroe no se la guarda (L1 b).
    expect(s.heroes.find((h) => h.id === id)!.fila).toBeUndefined();
    const setup = missionCombat(s, m, 'bestia');
    expect(setup.units.find((u) => u.id === id)!.row).toBe(1);
  });

  it('sin Beta, no se guarda (la pelea, como en main)', () => {
    const s0 = newGame('f-sin');
    const id = s0.heroes[0]!.id;
    const s = conJefe('f-sin', { [id]: 'detras' });
    expect(s.missions.at(-1)!.filas).toBeUndefined();
  });

  it('la expedición se lleva la suya', () => {
    setBeta(true);
    let s = newGame('f-exp');
    s.stats = { ...emptyStats(), maxLvl: 8 };
    s.food = 60;
    s.building.rooms.find((r) => r.type === 'mapas')!.level = 3;
    const h = s.heroes[0]!;
    h.lvl = 8;
    h.status = 'ok';
    delete h.guard;
    delete h.job;
    s = reduce(s, {
      type: 'expedition',
      heading: 'bosque',
      heroIds: [h.id],
      rations: 6,
      filas: { [h.id]: 'detras' },
    });
    expect(s.expeditions?.at(-1)?.filas).toEqual({ [h.id]: 'detras' });
  });
});
