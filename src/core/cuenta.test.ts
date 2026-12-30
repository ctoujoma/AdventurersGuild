import { describe, expect, it } from 'vitest';
import { apuntaOro, oroDeHoy } from './cuenta';
import { newGame } from './game';
import type { GameState } from './model';

const con = (s: GameState, x: Partial<GameState>) => apuntaOro(s, { ...s, ...x });

describe('el oro de hoy', () => {
  it('suma lo que entra y lo que sale por separado', () => {
    let s: GameState = { ...newGame('cuenta'), gold: 100 };
    s = con(s, { gold: 150 });
    s = con(s, { gold: 120 });
    s = con(s, { gold: 130 });
    expect(oroDeHoy(s)).toEqual({ entra: 60, sale: 30 });
  });

  it('empieza de cero cada día y separa el pago de lo que entra con él', () => {
    let s: GameState = { ...newGame('cuenta'), day: 6, gold: 100 };
    s = con(s, { gold: 150 });
    expect(oroDeHoy({ ...s, day: 7 })).toEqual({ entra: 0, sale: 0 });
    // Entran 40 y se pagan 90: el oro baja 50.
    s = con(s, { day: 7, gold: 100, payday: { day: 7, debt: 60, wages: 30 } });
    expect(oroDeHoy(s)).toEqual({ entra: 40, sale: 90 });
    // El mismo pago no se cuenta otra vez.
    s = con(s, { gold: 95 });
    expect(oroDeHoy(s)).toEqual({ entra: 40, sale: 95 });
  });

  it('tras varios días fuera no inventa la cuenta', () => {
    const s: GameState = { ...newGame('cuenta'), gold: 100 };
    expect(oroDeHoy(con(s, { day: s.day + 3, gold: 400 }))).toEqual({ entra: 0, sale: 0 });
  });
});
