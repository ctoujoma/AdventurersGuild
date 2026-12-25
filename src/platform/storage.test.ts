import { describe, expect, it } from 'vitest';
import { SAVE_VERSION } from '../core/model';
import { KEEPSAKE_VALUE, START_BEER, START_FOOD } from '../core/balance';
import { endDay, newGame } from '../core/game';
import type { GameState } from '../core/model';
import { loadGame, saveGame, type SaveStorage } from './storage';

function memory(): SaveStorage & { data: string | null } {
  return {
    data: null,
    read() {
      return this.data;
    },
    write(d) {
      this.data = d;
    },
    clear() {
      this.data = null;
    },
  };
}

describe('guardado', () => {
  it('guarda y carga la misma partida, que sigue igual', () => {
    const mem = memory();
    const s = endDay(newGame('guardar'));
    saveGame(s, mem);
    const loaded = loadGame(mem)!;
    expect(loaded).toEqual(s);
    expect(endDay(loaded)).toEqual(endDay(s));
  });

  it('una partida de antes de la despensa empieza con la comida y la cerveza de siempre', () => {
    const mem = memory();
    const old: Partial<GameState> = newGame('sin-despensa');
    delete old.food;
    delete old.beer;
    mem.write(JSON.stringify(old));
    expect(loadGame(mem)).toMatchObject({ food: START_FOOD, beer: START_BEER });
  });

  it('una partida de antes de los abalorios se los encuentra en el arcón, una sola vez', () => {
    const mem = memory();
    const old: Partial<GameState> = { ...newGame('sin-abalorios'), inventory: [] };
    delete old.keepsake;
    mem.write(JSON.stringify(old));
    const s = loadGame(mem)!;
    const n = (x: GameState) => x.inventory.filter((i) => i.value === KEEPSAKE_VALUE).length;
    expect(n(s)).toBe(1);
    saveGame(s, mem);
    expect(n(loadGame(mem)!)).toBe(1);
    // Ya en el modo libre, no.
    mem.write(JSON.stringify({ ...old, mode: 'libre' }));
    expect(n(loadGame(mem)!)).toBe(0);
  });

  it('saca las instalaciones del edificio guardado', () => {
    const mem = memory();
    const s = newGame('antigua');
    for (const r of s.building.rooms)
      if (r.type === 'dormitorio' || r.type === 'enfermeria') r.level = 2;
    mem.write(JSON.stringify({ ...s, fac: { dorm: 1, enf: 0, tab: 1 } }));
    expect(loadGame(mem)!.fac).toMatchObject({
      dorm: 2,
      enf: 2,
      tab: 1,
      mapas: 0,
      arm: 0,
      cap: 0,
      forja: 0,
    });
  });

  it('ignora las partidas de antes de las salas', () => {
    const mem = memory();
    mem.write(JSON.stringify({ ...newGame('sin-salas'), building: undefined }));
    expect(loadGame(mem)).toBeNull();
  });

  it('ignora partidas rotas o de otra versión', () => {
    const mem = memory();
    mem.data = '{roto';
    expect(loadGame(mem)).toBeNull();
    mem.data = JSON.stringify({ ...newGame('v'), version: 0 });
    expect(loadGame(mem)).toBeNull();
  });

  it('una partida de tres rarezas pasa a cinco: el bueno a raro y el legendario a 4', () => {
    const mem = memory();
    const old = newGame('tres-rarezas') as GameState & { version: number };
    const it = (id: string, rarity: number) => ({ id, name: id, desc: '', value: 1, rarity });
    old.version = 4;
    old.inventory = [it('a', 0), it('b', 1), it('c', 2)] as GameState['inventory'];
    const h = old.heroes[0]!;
    h.worn = { arma: it('d', 2) as never };
    old.reports = [
      { id: 'r', fight: { heroes: [{ gear: { icon: 'espada', rarity: 1 } }] } } as never,
    ];
    old.goals = {
      active: [{ reward: { gold: 1, item: 1 } }] as never,
      done: {},
      log: [],
    };
    mem.write(JSON.stringify(old));
    const s = loadGame(mem)!;
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.inventory.map((x) => x.rarity)).toEqual([0, 2, 4]);
    expect(s.heroes[0]!.worn?.arma?.rarity).toBe(4);
    expect(
      (s.reports[0] as never as { fight: { heroes: { gear: { rarity: number } }[] } }).fight
        .heroes[0]!.gear.rarity,
    ).toBe(2);
    expect(s.goals!.active[0]!.reward.item).toBe(2);
  });

  it('una partida de la 6 pasa a la escalera nueva: quien era veterano lo sigue siendo', () => {
    const mem = memory();
    const old = newGame('escalera-vieja') as GameState & { version: number };
    old.version = 6;
    old.heroes[0]!.lvl = 5;
    old.heroes[1]!.lvl = 2;
    mem.write(JSON.stringify(old));
    const s = loadGame(mem)!;
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.heroes[0]!.vet).toBe(true);
    expect(s.heroes[1]!.vet).toBeUndefined();
  });

  it('las salas con el id repetido estrenan uno, y un borrador con el id malo se descarta', () => {
    const mem = memory();
    const old = newGame('ids-repetidos');
    const [a, b, c] = old.building.rooms;
    a!.id = b!.id = c!.id = 'rNaN';
    old.building.stash = [{ ...structuredClone(a!), id: 'rNaN' }];
    old.worksDraft = [{ type: 'upgrade', id: 'rNaN' } as { type: string }];
    mem.write(JSON.stringify(old));
    const s = loadGame(mem)!;
    const ids = [...s.building.rooms, ...s.building.stash!].map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(s.building.rooms[0]!.id).toBe('rNaN');
    expect(s.worksDraft).toBeUndefined();
  });
});
