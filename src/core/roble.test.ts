/** El Roble: arreglarlo, la cola, el precio por umbral, el ritmo del cronista y las noticias. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DAY_SECONDS, ROBLE_COST, RANKS } from './balance';
import { problem } from './rooms';
import { endDay, newGame, reduce, tryWorks } from './game';
import type { GameState } from './model';
import { setBeta } from './motor/beta';
import {
  plantaDe,
  porQueNo,
  precioDe,
  quedan,
  ritmo,
  robleDe,
  robleScene,
  ponRoble,
  stepRoble,
} from './roble';
import { tx } from '../textos';

/** Partida con la deuda pagada, rango de oro, mucho oro, guerreros de nivel 12 y El Roble a `nivel`. */
function partida(nivel = 1, cronista = true): GameState {
  const s = newGame('roble');
  s.mode = 'libre';
  s.rep = RANKS[3]!.at;
  s.gold = 20000;
  s.mats = { ...s.mats, hierbas: 20, cristal: 10 };
  s.arbol = { investigado: {}, pergaminos: [], alcanzado: { guerrero: 12 } };
  s.building = ponRoble(s.building);
  s.building.rooms.find((r) => r.type === 'roble')!.level = nivel;
  s.roble = {
    cola: [],
    hecho: 0,
    at: 0,
    ...(cronista ? { cronista: { name: 'Rosendo', sex: 'm' as const, seed: 'c', skill: 4 } } : {}),
  };
  return s;
}

beforeEach(() => setBeta(true));
afterEach(() => setBeta(false));

describe('El Roble', () => {
  it('sin Beta no se toca ni se pone', () => {
    setBeta(false);
    const s = partida();
    expect(reduce(s, { type: 'robleInvestiga', id: 'provocar' })).toBe(s);
    const sala = s.building.rooms.find((r) => r.type === 'roble')!;
    expect(reduce(s, { type: 'works', steps: [{ type: 'upgradeRoom', id: sala.id }] })).toBe(s);
    const g = newGame('sin-beta');
    expect(reduce(g, { type: 'ponRoble' })).toBe(g);
  });

  it('se pone en su sitio, en ruinas, y el edificio sigue cuadrando', () => {
    const g = reduce(newGame('roble-pone'), { type: 'ponRoble' });
    const sala = g.building.rooms.find((r) => r.type === 'roble')!;
    expect(sala).toMatchObject({ col: 17, floor: 0, w: 3, h: 3, level: 0 });
    expect(problem(g.building)).toBeNull();
    // Una vez: la segunda no cambia nada.
    expect(reduce(g, { type: 'ponRoble' })).toBe(g);
  });

  it('se arregla en obras tras la deuda, con el rango y pagando', () => {
    const s = reduce(newGame('roble-obra'), { type: 'ponRoble' });
    s.gold = 5000;
    const id = s.building.rooms.find((r) => r.type === 'roble')!.id;
    const up = (x: GameState) => reduce(x, { type: 'works', steps: [{ type: 'upgradeRoom', id }] });
    expect(up(s)).toBe(s); // con la deuda sin pagar, no
    s.mode = 'libre';
    s.rep = RANKS[1]!.at;
    const a = up(s);
    expect(a.gold).toBe(5000 - ROBLE_COST[1]!);
    expect(a.building.rooms.find((r) => r.id === id)?.level).toBe(1);
    expect(problem(a.building)).toBeNull();
    // El nivel 2 pide rango de plata.
    expect(up(a)).toBe(a);
  });

  it('su solar es solo suyo y no se mueve ni se encoge', () => {
    const s = reduce(newGame('roble-solar'), { type: 'ponRoble' });
    s.mode = 'libre';
    s.gold = 5000;
    const id = s.building.rooms.find((r) => r.type === 'roble')!.id;
    const w = (a: Parameters<typeof reduce>[1]) =>
      reduce(s, { type: 'works', steps: [a] as never });
    expect(w({ type: 'build', room: 'cocina', col: 17, floor: 1 } as never)).toBe(s);
    expect(w({ type: 'move', id, col: 0, floor: 1 } as never)).toBe(s);
    expect(w({ type: 'shrink', id, dir: 'left' } as never)).toBe(s);
    expect(w({ type: 'demolish', id } as never)).toBe(s);
  });

  it('el precio va por umbral; la maestría, a mitad', () => {
    expect(precioDe({ nivel: 5, k: 'especial' })).toEqual({ gold: 200, need: 1, mats: {} });
    expect(precioDe({ nivel: 8, k: 'especial' })).toEqual({
      gold: 600,
      need: 2,
      mats: { hierbas: 3 },
    });
    expect(precioDe({ nivel: 12, k: 'maestria' })).toEqual({
      gold: 1000,
      need: 3,
      mats: { cristal: 1 },
    });
    expect(plantaDe({ nivel: 8 })).toBe(1);
    expect(plantaDe({ nivel: 12 })).toBe(2);
    expect(plantaDe({ nivel: 15 })).toBe(3);
  });

  it('cada planta abre umbrales más altos', () => {
    const s = partida(1);
    expect(porQueNo(s, 'escudazo')).toBeNull(); // nivel 8
    expect(porQueNo(s, 'desviar')).toMatch(/nivel 2/); // nivel 12
    expect(porQueNo(partida(2), 'desviar')).toBeNull();
  });

  it('pide que el gremio vea el nodo', () => {
    const s = partida();
    s.arbol = { investigado: {}, pergaminos: [], alcanzado: { guerrero: 5 } };
    expect(porQueNo(s, 'provocar')).toBeNull();
    expect(porQueNo(s, 'escudazo')).not.toBeNull();
  });

  it('se paga al ponerlo en cola; lo que espera se devuelve entero, lo empezado a mitad', () => {
    let s = partida();
    s = reduce(s, { type: 'robleInvestiga', id: 'provocar' });
    s = reduce(s, { type: 'robleInvestiga', id: 'escudazo' });
    expect(s.gold).toBe(20000 - 200 - 600);
    expect(s.mats?.hierbas).toBe(17);
    expect(porQueNo(s, 'provocar')).not.toBeNull(); // ya en cola
    const q = reduce(s, { type: 'robleQuita', i: 1 });
    expect(q.gold).toBe(20000 - 200);
    expect(q.mats?.hierbas).toBe(20);
    // A media jornada, lo empezado devuelve la mitad.
    const mid = reduce(s, { type: 'tick', to: DAY_SECONDS * 0.3 } as never);
    expect(robleDe(mid).hecho).toBeGreaterThan(0);
    const q0 = reduce(mid, { type: 'robleQuita', i: 0 });
    expect(q0.gold).toBe(mid.gold + 100);
  });

  it('una sola a la vez: acaba en su tiempo y pasa a la siguiente', () => {
    let s = partida();
    s = reduce(s, { type: 'robleInvestiga', id: 'provocar' }); // 1 día
    s = reduce(s, { type: 'robleInvestiga', id: 'muro' }); // 1 día
    expect(quedan(s)).toBeCloseTo(1);
    s = endDay(s);
    expect(s.arbol?.investigado.guerrero).toEqual(['provocar']);
    expect(robleDe(s).cola.map((x) => x.id)).toEqual(['muro']);
    s = endDay(s);
    expect(s.arbol?.investigado.guerrero).toEqual(['provocar', 'muro']);
    expect(robleScene(s).orbes.find((o) => o.cls === 'guerrero')?.n).toBe(2);
  });

  it('sin cronista no avanza; la Maña, la planta y el héroe que ayuda aceleran', () => {
    expect(ritmo(partida(1, false))).toBe(0);
    // Sin cronista no se puede ni poner en cola: no avanzaría nada.
    expect(porQueNo(partida(1, false), 'provocar')).toMatch(/cronista/);
    const s = partida(1);
    const sala = s.building.rooms.find((r) => r.type === 'roble')!;
    expect(ritmo(s)).toBeCloseTo(1);
    s.roble!.cronista!.skill = 6;
    expect(ritmo(s)).toBeCloseTo(1.2);
    sala.level = 3;
    expect(ritmo(s)).toBeCloseTo(1.2 * 1.5);
    const h = s.heroes[0]!;
    s.roble!.ayuda = h.id;
    h.status = 'ok';
    expect(ritmo(s)).toBeCloseTo(1.2 * 1.5 * 1.05);
    h.status = 'mision';
    expect(ritmo(s)).toBeCloseTo(1.2 * 1.5);
  });

  it('avisa con el nombre de la habilidad y la escena sabe cuál es nuevo', () => {
    const s = reduce(partida(), { type: 'robleInvestiga', id: 'escudazo' });
    s.roble!.hecho = 2;
    const news = stepRoble(s, 0.5);
    expect(news).toHaveLength(1);
    const txt = tx(news[0]!.t);
    expect(txt).toContain('Embestida (guerrero)');
    expect(txt).not.toMatch(/\{|roble\.|peleas\./);
    expect(robleScene(s).nuevo).toEqual({ cls: 'guerrero', i: 0 });
  });

  it('con El Roble puesto, cada sala nueva sale con su id', () => {
    const s = partida();
    s.building.cols = 6;
    const d = tryWorks(s, [
      { type: 'build', room: 'veteranos', col: 4, floor: 0 },
      { type: 'build', room: 'despensa', col: 5, floor: 0 },
    ]);
    if ('error' in d) throw new Error(d.error);
    expect(d.building.rooms.slice(-2).map((r) => r.id)).toEqual(['r1', 'r2']);
  });
});
