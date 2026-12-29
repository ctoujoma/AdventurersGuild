/** El Palomar: en ruinas desde el principio, se repara con cuatro héroes de nivel 15 y sigue a una escalera. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { exportSave, parseSave } from '../platform/storage';
import { LEVEL_MAX, PALOMAR_COSTE } from './balance';
import { newGame, reduce, tryWorks } from './game';
import { generateHero } from './generate';
import type { GameState } from './model';
import { setBeta } from './motor/beta';
import {
  PALOMAR_MAX,
  costePalomar,
  escaleraPalomar,
  nivelPalomar,
  palomarAbierto,
  palomarDe,
  palomarOnline,
  palomarScene,
  palomarVeto,
} from './palomar';
import { Rng } from './rng';

beforeEach(() => setBeta(true));
afterEach(() => setBeta(false));

/** Una partida libre con `n` héroes al nivel máximo y oro de sobra. */
function con(n: number, gold = 9000): GameState {
  const s = { ...newGame('palomar'), gold, mode: 'libre' as const };
  const rng = new Rng('palomar');
  s.heroes = Array.from({ length: n }, (_, i) => ({
    ...generateHero(rng, `h${i}`, { rank: 0, tab: 1 }),
    lvl: LEVEL_MAX,
    status: 'ok' as const,
  }));
  return s;
}
const mejora = (s: GameState) => reduce(s, { type: 'palomarMejora' });

describe('El Palomar: reparar y mejorar', () => {
  it('pide cuatro héroes de nivel 15 y el oro; sin ellos no se gasta nada', () => {
    expect(palomarVeto(con(3))).toContain('3');
    expect(mejora(con(3)).gold).toBe(9000);
    expect(palomarVeto(con(4, 100))).toContain(String(PALOMAR_COSTE[0] - 100));
    expect(palomarVeto(con(4))).toBeNull();
  });

  it('sube de nivel hasta el último, cobrando cada uno', () => {
    let s = con(4);
    for (let i = 1; i <= PALOMAR_MAX; i++) {
      s = mejora(s);
      expect(nivelPalomar(s)).toBe(i);
    }
    expect(s.gold).toBe(9000 - PALOMAR_COSTE.reduce((a, b) => a + b, 0));
    expect(costePalomar(s)).toBeNull();
    expect(mejora(s)).toBe(s);
  });

  it('la paloma se pinta gratis desde el nivel 2, con los colores que hay, y se guarda', () => {
    const pinta = (s: GameState, paloma: string) => reduce(s, { type: 'palomarPinta', paloma });
    const uno = mejora(con(4));
    expect(pinta(uno, 'brav').palomar?.paloma).toBeUndefined();
    const s = pinta(mejora(uno), 'brav');
    expect(s.palomar?.paloma).toBe('brav');
    expect(s.gold).toBe(mejora(uno).gold);
    for (const mala of ['', 'bra', 'bravo', 'brax', 'BRAV'])
      expect(pinta(s, mala).palomar?.paloma).toBe('brav');
    expect(palomarScene(s).paloma).toBe('brav');
    expect(palomarDe(mejora(s)).paloma).toBe('brav');
    expect(palomarDe(parseSave(exportSave(s))!).paloma).toBe('brav');
  });

  it('una vez que se tuvieron los cuatro, queda abierto', () => {
    // (Cualquier acción lo apunta.)
    const s = reduce(con(4), { type: 'gardenLook', patch: {} });
    const menos = { ...reduce(s, { type: 'tip', id: 'x' }), heroes: s.heroes.slice(1) };
    expect(palomarAbierto(menos)).toBe(true);
    expect(nivelPalomar(mejora(menos))).toBe(1);
  });

  it('sin Beta no se repara ni cuenta', () => {
    const s = mejora(con(4));
    setBeta(false);
    expect(nivelPalomar(s)).toBe(0);
    expect(palomarOnline(s)).toBe(false);
    expect(mejora(con(4)).palomar).toBeUndefined();
  });

  it('los postigos lo desconectan sin perder el nivel', () => {
    const s = mejora(con(4));
    expect(palomarOnline(s)).toBe(true);
    const c = reduce(s, { type: 'palomarPostigos', cerrados: true });
    expect(palomarOnline(c)).toBe(false);
    expect(nivelPalomar(c)).toBe(1);
    expect(palomarOnline(reduce(c, { type: 'palomarPostigos', cerrados: false }))).toBe(true);
  });

  it('se guarda y se carga', () => {
    const s = mejora(con(4));
    expect(parseSave(exportSave(s))?.palomar).toEqual(s.palomar);
  });
});

describe('El Palomar: detrás de qué escalera', () => {
  const b = newGame('sitio').building;
  const con2 = { ...b, stairs: [...b.stairs, { at: 3, floor: 0 }] };

  it('la más alta; si empatan, la de la izquierda; y nunca pegada al vigía si hay otra', () => {
    const plano = { ...b, stairs: [1, 3].map((at) => ({ at, floor: 0 })), rooms: [] };
    expect(escaleraPalomar(plano)).toBe(1);
    const alta = { ...plano, stairs: [...plano.stairs, { at: 3, floor: 1 }] };
    expect(escaleraPalomar(alta)).toBe(3);
    const vigia = { ...b.rooms[0]!, type: 'torre' as const, col: 3, w: 1 };
    expect(escaleraPalomar({ ...alta, rooms: [vigia] })).toBe(1);
    expect(escaleraPalomar({ ...plano, stairs: [] })).toBeNull();
  });

  it('se mueve en obras, gratis; si quitan su escalera, vuelve sola a la que toque', () => {
    const s = { ...con(4), building: con2 };
    // (Sola va a la 3: la 1 tiene al vigía al lado.)
    expect(escaleraPalomar(con2)).toBe(3);
    const m = tryWorks(s, [{ type: 'palomarMueve', at: 1 }]);
    if ('error' in m) throw new Error(m.error);
    expect(m.gold).toBe(s.gold);
    expect(escaleraPalomar(m.building, m.palomar?.at)).toBe(1);
    const sin1 = { ...b, stairs: [{ at: 3, floor: 0 }] };
    expect(escaleraPalomar(sin1, m.palomar?.at)).toBe(3);
    expect(tryWorks(s, [{ type: 'palomarMueve', at: 2 }])).toHaveProperty('error');
  });

  it('al repararla se queda donde está', () => {
    const s = mejora({ ...con(4), building: con2 });
    expect(s.palomar?.at).toBe(escaleraPalomar(con2));
  });
});
