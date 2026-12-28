import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apuntaHechos, sonados, type Hecho } from './gaceta';
import { newGame } from './game';
import type { GameState, Item } from './model';
import { setBeta } from './motor/beta';

beforeEach(() => setBeta(true));
afterEach(() => setBeta(false));

const HOY = 1e12;
const DIA = 86_400_000;
const tras = (a: GameState, f: (s: GameState) => void) => {
  const b = structuredClone(a);
  f(b);
  return apuntaHechos(a, b, HOY);
};
const claves = (s: GameState) => (s.hechos ?? []).map((x) => `${x.k}:${x.q}`);

describe('lo sonado de la partida', () => {
  it('apunta cada hecho con su clave, sin nombres', () => {
    const a = newGame('gaceta');
    a.grado = 2;
    a.day = 9;
    a.chains = [{ id: 'ahogado', step: 2, status: 'activa', twists: 0 }];
    a.expeditions = [{ id: 'e1', from: 0, heroIds: [a.heroes[1]!.id] }] as GameState['expeditions'];
    const b = tras(a, (s) => {
      s.bestiary = { 'jefe:bestia': { n: 1, day: 9 }, lobo: { n: 3, day: 9 } };
      s.stats = { ...s.stats!, raids: (s.stats?.raids ?? 0) + 1 };
      s.lastRaid = { band: { k: 'asaltos.bandas.2.nombre' } } as GameState['lastRaid'];
      s.grado = 3;
      s.heroes[0]!.status = 'muerto';
      s.inventory.push({
        id: 'x',
        name: 'x',
        desc: 'x',
        value: 1,
        kind: 'arma',
        rarity: 4,
      } as Item);
      s.expeditions = [];
      s.chains![0]!.status = 'hecha';
      s.trophies.push({
        ...{ id: 'c', name: 'c', desc: 'c', icon: 'copa_oro', who: '', place: '' },
        ...{ day: 9, value: 1, temporada: '2026-11' },
      });
    });
    expect(claves(b)).toEqual([
      'jefe:bestia',
      'asalto:2',
      'rango:3',
      `caido:${a.heroes[0]!.cls}`,
      'legendario:arma',
      'expedicion:8',
      'historia:ahogado',
      'copa:oro-2026-11',
    ]);
    for (const n of a.heroes) expect(JSON.stringify(b.hechos)).not.toContain(n.name);
  });

  it('ponerse una legendaria, cambiar de partida o jugar sin Beta no es noticia', () => {
    const a = newGame('gaceta');
    const espada = { id: 'x', name: 'x', desc: 'x', value: 1, kind: 'arma', rarity: 4 } as Item;
    a.inventory.push(espada);
    const puesta = tras(a, (s) => {
      s.inventory = s.inventory.filter((x) => x.id !== 'x');
      s.heroes[0]!.worn = { arma: espada };
    });
    expect(puesta.hechos).toBeUndefined();
    const cae = (s: GameState) => void (s.heroes[0]!.status = 'muerto');
    expect(tras(a, (s) => (cae(s), (s.seed = 'otra'))).hechos).toBeUndefined();
    setBeta(false);
    expect(tras(a, cae).hechos).toBeUndefined();
  });

  it('salen los tres más sonados de la semana, de clases distintas', () => {
    const h = (k: Hecho['k'], hace: number, q = ''): Hecho => ({ k, q, t: HOY - hace * DIA });
    const todo = [
      h('expedicion', 0, '9'),
      h('jefe', 3, 'bestia'),
      h('jefe', 1, 'reina'),
      h('copa', 8),
      h('asalto', 0),
      h('rango', 2, '4'),
    ];
    expect(sonados(todo, HOY)).toEqual([h('jefe', 1, 'reina'), h('rango', 2, '4'), h('asalto', 0)]);
  });
});
