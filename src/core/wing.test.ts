import { describe, expect, it } from 'vitest';
import {
  GARDEN_W,
  MAX_COLS,
  RANKS,
  WING_COL,
  WING_COST,
  WING_MAX,
  WING_PLOT_COST,
  WING_RANK,
  WING_START,
} from './balance';
import { canWork, newGame, reduce, type Action } from './game';
import { parseSave } from '../platform/storage';
import type { Building, GameState, Room } from './model';
import {
  LOCKED,
  clearBajoJardin,
  inGarden,
  inWing,
  laxly,
  onLot,
  problem,
  spanOf,
  uncleBuilding,
} from './rooms';

/** Deuda pagada, oro de sobra, rango para el anexo y el edificio ya a todo lo ancho. */
function wide(seed = 'anexo'): GameState {
  let s = newGame(seed);
  s.mode = 'libre';
  s.gold = 99999;
  s.rep = RANKS[WING_RANK]!.at;
  while (s.building.cols < MAX_COLS) s = reduce(s, { type: 'buyPlot' });
  return s;
}

function ok(s: GameState, a: Action): GameState {
  expect(canWork(s, a)).toBeNull();
  return reduce(s, a);
}

const sala = (col: number, floor: number, w = 1): Room => ({
  id: 'x',
  type: 'despensa',
  col,
  floor,
  w,
  h: 1,
  level: 1,
  spent: 0,
});

/** La planta baja del edificio llega hasta el jardín (despensas del hueco 4 al 6). */
function toGarden(s: GameState): GameState {
  for (let c = s.building.cols - 3; c < s.building.cols; c++)
    s = ok(s, { type: 'build', room: 'despensa', col: c, floor: 0 });
  return s;
}

describe('el patio trasero (anexo)', () => {
  it('las partidas de antes no tienen anexo ni jardín', () => {
    const b = uncleBuilding();
    expect(b.wing).toBeUndefined();
    expect(spanOf(b)).toBe(b.cols);
    expect(inGarden(b, b.cols)).toBe(false);
    expect(onLot(b, b.cols)).toBe(false);
  });

  it('se compra con las obras abiertas, el edificio a todo lo ancho y el rango', () => {
    const fresh = newGame('anexo');
    expect(canWork(fresh, { type: 'buyWing' })).toBe(LOCKED);
    const narrow = { ...wide(), building: uncleBuilding() };
    expect(canWork(narrow, { type: 'buyWing' })).toMatch(/solares/);
    const low = { ...wide(), rep: 0 };
    expect(canWork(low, { type: 'buyWing' })).toMatch(RANKS[WING_RANK]!.name);
    expect(canWork(wide(), { type: 'buyPlot' })).toMatch(/patio trasero/);

    const s = wide();
    const t = ok(s, { type: 'buyWing' });
    expect(t.building.wing).toBe(WING_START);
    expect(t.gold).toBe(s.gold - WING_COST);
    expect(spanOf(t.building)).toBe(WING_COL + WING_START);
    expect(canWork(t, { type: 'buyWing' })).toMatch(/Ya tienes/);
  });

  it('deja un jardín de GARDEN_W huecos en el que no se construye', () => {
    const s = toGarden(ok(wide(), { type: 'buyWing' }));
    const b = s.building;
    for (let c = MAX_COLS; c < WING_COL; c++) {
      expect(inGarden(b, c)).toBe(true);
      expect(canWork(s, { type: 'build', room: 'despensa', col: c, floor: 0 })).toMatch(/jardín/);
    }
    expect(WING_COL - MAX_COLS).toBe(GARDEN_W);
    expect(inWing(b, WING_COL)).toBe(true);
    // Ni una sala ancha que cruce el jardín.
    const bridge = { ...b, rooms: [...b.rooms, sala(MAX_COLS - 1, 0, 3)] };
    expect(problem(bridge)).toMatch(/jardín|solar/);
  });

  it('al anexo se llega cruzando el jardín por la planta baja', () => {
    const bought = ok(wide(), { type: 'buyWing' });
    // Sin planta baja hasta el jardín, la sala del anexo se quedaría sin paso.
    expect(canWork(bought, { type: 'build', room: 'armas', col: WING_COL, floor: 0 })).toMatch(
      /sin paso/,
    );
    let s = ok(toGarden(bought), { type: 'build', room: 'armas', col: WING_COL, floor: 0 });
    // Arriba, con su escalera, como en el edificio.
    expect(canWork(s, { type: 'build', room: 'tiro', col: WING_COL, floor: 1 })).toMatch(
      /sin paso/,
    );
    s = ok(s, { type: 'addStair', at: WING_COL + 1, floor: 0 });
    s = ok(s, { type: 'build', room: 'tiro', col: WING_COL + 1, floor: 0 });
    s = ok(s, { type: 'build', room: 'biblioteca', col: WING_COL, floor: 1 });
    expect(problem(s.building)).toBeNull();
  });

  it('una escalera al borde sin rellano en la planta baja tapa la salida al jardín', () => {
    let s = toGarden(ok(wide(), { type: 'buyWing' }));
    s = ok(s, { type: 'build', room: 'armas', col: WING_COL, floor: 0 });
    // Un tramo de la planta 1 a la 2 en el borde del anexo: hace columna y no tiene rellano abajo.
    const b = { ...s.building, stairs: [...s.building.stairs, { at: WING_COL, floor: 1 }] };
    expect(problem(b)).toMatch(/sin paso|escalera/);
  });

  /** Con anexo y excavado bajo el jardín (planta -2) hasta el hueco de más allá del anexo. */
  const END = WING_COL + WING_START;
  function deep(): GameState {
    let s = toGarden(ok(wide(), { type: 'buyWing' }));
    s = ok(s, { type: 'dig', col: 1, floor: -2 });
    for (let col = 2; col <= END; col++) s = ok(s, { type: 'dig', col, floor: -2 });
    return s;
  }
  const holds = (b: Building, ...r: Room[]) =>
    laxly(() => problem({ ...b, rooms: [...b.rooms, ...r] }));

  it('bajo tierra se excava seguido, también bajo el jardín y el anexo', () => {
    const s = deep();
    expect(canWork(s, { type: 'dig', col: END + 1, floor: -2 })).toMatch(/no se puede excavar/);
    expect(canWork(s, { type: 'dig', col: -1, floor: -1 })).toBeNull();
    expect(canWork(s, { type: 'dig', col: -2, floor: -1 })).toMatch(/no se puede excavar/);
    // Una sala de 3 bajo el jardín, otra a caballo con el anexo y la del final.
    const b = s.building;
    expect(holds(b, sala(MAX_COLS, -2, GARDEN_W))).toBeNull();
    expect(holds(b, sala(WING_COL - 1, -2, 2))).toBeNull();
    expect(holds(b, sala(END, -2))).toBeNull();
    // Arriba, el jardín sigue siendo jardín.
    expect(holds(b, sala(MAX_COLS, 0))).toMatch(/jardín/);
  });

  it('justo debajo del jardín no se excava ni se construye, tampoco antes de comprarlo', () => {
    let s = toGarden(ok(wide(), { type: 'buyWing' }));
    for (let col = 4; col < MAX_COLS; col++) s = ok(s, { type: 'dig', col, floor: -1 });
    expect(canWork(s, { type: 'dig', col: MAX_COLS, floor: -1 })).toMatch(/debajo del jardín/);
    const b = { ...s.building, dug: [...s.building.dug, `${MAX_COLS},-1`] };
    expect(holds(b, sala(MAX_COLS, -1))).toMatch(/debajo del jardín/);
    expect(canWork(wide(), { type: 'dig', col: MAX_COLS, floor: -1 })).toMatch(/debajo del/);
    // En la casa sin acabar de ensanchar, el hueco de la derecha es de un solar: sí.
    let small = newGame('estrecha');
    small.mode = 'libre';
    small.gold = 9999;
    small = ok(small, { type: 'dig', col: small.building.cols, floor: -1 });
    expect(canWork(small, { type: 'dig', col: small.building.cols + 1, floor: -1 })).toMatch(
      /excavar/,
    );
  });

  it('al cargar, lo que hubiera justo debajo del jardín se quita', () => {
    const s = deep();
    expect(clearBajoJardin(s.building)).toBe(false);
    const n = s.building.rooms.length;
    const dug = s.building.dug.length;
    for (let c = MAX_COLS; c < WING_COL; c++) s.building.dug.push(`${c},-1`);
    s.building.rooms.push(sala(MAX_COLS + 1, -1, 2));
    const back = parseSave(JSON.stringify(s))!;
    expect(back.building.dug).toHaveLength(dug);
    expect(back.building.rooms).toHaveLength(n);
  });

  it('crece con sus propios solares hasta WING_MAX', () => {
    let s = ok(wide(), { type: 'buyWing' });
    for (let i = WING_START; i < WING_MAX; i++) {
      const before = s.gold;
      s = ok(s, { type: 'buyPlot' });
      expect(s.gold).toBe(before - WING_PLOT_COST[i - WING_START]!);
      expect(s.building.cols).toBe(MAX_COLS);
    }
    expect(s.building.wing).toBe(WING_MAX);
    expect(canWork(s, { type: 'buyPlot' })).toMatch(/No quedan/);
  });

  it('el jardín se adorna solo con anexo y con piezas que existen', () => {
    const plain = wide();
    expect(reduce(plain, { type: 'gardenLook', patch: { ground: 'grava' } })).toBe(plain);
    const s = ok(plain, { type: 'buyWing' });
    const t = reduce(s, {
      type: 'gardenLook',
      patch: { ground: 'losas', slots: ['fuente', null, 'arbol'], cloister: true },
    });
    expect(t.custom?.garden).toEqual({
      ground: 'losas',
      slots: ['fuente', null, 'arbol'],
      cloister: true,
    });
    const u = reduce(t, { type: 'gardenLook', patch: { edge: 'seto' } });
    expect(u.custom?.garden?.ground).toBe('losas');
    expect(u.custom?.garden?.edge).toBe('seto');
    // Piezas que no existen o más huecos de los que tiene el jardín: no se hace nada.
    const bad = { slots: ['dragon'] } as unknown as { slots: null[] };
    expect(reduce(t, { type: 'gardenLook', patch: bad })).toBe(t);
    const many = { slots: Array<null>(GARDEN_W + 1).fill(null) };
    expect(reduce(t, { type: 'gardenLook', patch: many })).toBe(t);
  });
});
