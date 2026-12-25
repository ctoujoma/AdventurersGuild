import { describe, expect, it } from 'vitest';
import { mesDe as mesPuente } from '../../puente/tablon';
import { newGame } from './game';
import type { GameState } from './model';
import { emptyStats } from './feats';
import { apuntaTemporada, conTrucos, mesDe, temporadaDe } from './temporada';

const MES = '2026-12';
const con = (s: GameState, rep: number, bosses = 0): GameState => ({
  ...s,
  rep,
  stats: { ...emptyStats(), ...s.stats, bosses },
});

describe('lo ganado en la temporada', () => {
  it('suma lo que sube y perder fama no resta', () => {
    const a = con(newGame('t1'), 100);
    const b = apuntaTemporada(a, con(a, 108, 1), MES);
    expect(temporadaDe(b, MES)).toMatchObject({ fama: 8, jefes: 1, asaltos: 0 });
    const c = apuntaTemporada(b, con(b, 90, 1), MES);
    const d = apuntaTemporada(c, con(c, 95, 1), MES);
    expect(temporadaDe(d, MES).fama).toBe(13);
  });

  it('cada mes empieza de cero, y sin ganar nada la partida no cambia', () => {
    const a = con(newGame('t1'), 100);
    const b = apuntaTemporada(a, con(a, 110), MES);
    expect(temporadaDe(b, '2027-01').fama).toBe(0);
    expect(temporadaDe(apuntaTemporada(b, con(b, 112), '2027-01'), '2027-01').fama).toBe(2);
    const igual = { ...b, gold: 5 };
    expect(apuntaTemporada(b, igual, MES)).toBe(igual);
  });

  it('otra partida no cuenta como ganado, y los trucos quedan marcados todo el mes', () => {
    const a = con(newGame('t1'), 0);
    const otra = con(newGame('t2'), 500);
    expect(apuntaTemporada(a, otra, MES)).toBe(otra);
    const t = conTrucos(a, MES);
    expect(temporadaDe(apuntaTemporada(t, con(t, 5), MES), MES)).toMatchObject({
      fama: 5,
      trucos: true,
    });
    expect(temporadaDe(t, '2027-01').trucos).toBeUndefined();
  });

  it('el juego y el puente cuentan los meses igual', () => {
    for (const x of [0, Date.UTC(2026, 11, 31, 23, 59), Date.UTC(2027, 0, 1)])
      expect(mesDe(x)).toBe(mesPuente(x));
  });
});
