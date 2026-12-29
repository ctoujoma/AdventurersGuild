import { afterEach, describe, expect, it } from 'vitest';
import { newGame, reduce } from '../core/game';
import { setBeta } from '../core/motor/beta';
import { PRIMER_RETO, TIPS, faltaPrimerReto, nextTip, tipsAtrasadas, tipsLista } from './tips';

afterEach(() => setBeta(false));

describe('notas del tío', () => {
  it('salen una vez cada una y se pueden apagar', () => {
    let s = newGame('tutorial');
    expect(nextTip(s)?.id).toBe('tablon');
    s = reduce(s, { type: 'tip', id: 'tablon' });
    expect(nextTip(s)?.id).not.toBe('tablon');
    s = reduce(s, { type: 'tip', id: '*' });
    expect(nextTip(s)).toBeNull();
  });

  it('el día 30 el tío explica las obras una a una', () => {
    let s = newGame('obras');
    s.tips = TIPS.slice(
      0,
      TIPS.findIndex((t) => t.id === 'obras'),
    ).map((t) => t.id);
    s.mode = 'libre';
    s.day = 31;
    s.opening = {
      day: 31,
      heroes: 0,
      gold: 0,
      rep: 0,
      trophies: 0,
      facilities: 0,
      fallen: 0,
      score: 0,
      seen: true,
    };
    expect(nextTip(s)?.id).toBe('obras');
    s = reduce(s, { type: 'tip', id: 'obras' });
    // Al día siguiente, el modo plano; y al otro, excavar.
    expect(nextTip(s)).toBeNull();
    s.day = 32;
    expect(nextTip(s)?.id).toBe('plano');
    s = reduce(s, { type: 'tip', id: 'plano' });
    s.day = 33;
    expect(nextTip(s)?.id).toBe('excavar');
    s = reduce(s, { type: 'tip', id: 'excavar' });
    // Y después, el dormitorio del servicio para los que piden trabajo.
    s.day = 34;
    expect(nextTip(s)?.id).toBe('servicio');
  });

  it('el tío presenta a los tres del pueblo', () => {
    const s = newGame('trabajo');
    s.tips = TIPS.slice(
      0,
      TIPS.findIndex((t) => t.id === 'trabajo'),
    ).map((t) => t.id);
    s.day = 3;
    expect(nextTip(s)?.id).toBe('trabajo');
    // Y unos días después, cómo llegan los visitantes.
    const t = reduce(s, { type: 'tip', id: 'trabajo' });
    expect(nextTip(t)).toBeNull();
    expect(nextTip({ ...t, day: 5 })?.id).toBe('visitas');
    // Y lo de la comida: al día siguiente, o antes si esa noche no hay cena para todos.
    const v = reduce(t, { type: 'tip', id: 'visitas' });
    expect(nextTip({ ...v, day: 6 })?.id).toBe('comida');
    const cook = v.workers.find((w) => w.village === 'cocinera')!;
    const hungry = reduce({ ...v, food: 0 }, { type: 'assign', who: cook.id, room: null });
    expect(nextTip(hungry)?.id).toBe('comida');
  });

  it('el primer reto, una vez y con El Palomar abierto, aunque sea de antes', () => {
    setBeta(true);
    const s = newGame('reto');
    s.tips = TIPS.map((x) => x.id).filter((id) => id !== PRIMER_RETO);
    expect(nextTip(s)).toBeNull();
    s.palomar = { nivel: 3 };
    expect(nextTip(s)?.id).toBe(PRIMER_RETO);
    expect(nextTip({ ...s, palomar: { nivel: 3, cerrado: true } })).toBeNull();
    // Sin las notas del tío, se ofrece en los nidos.
    const sinNotas = { ...s, tips: ['*'] };
    expect(nextTip(sinNotas)).toBeNull();
    expect(faltaPrimerReto(sinNotas)).toBe(true);
    const hecho = reduce(sinNotas, { type: 'tip', id: PRIMER_RETO });
    expect(faltaPrimerReto(hecho)).toBe(false);
    // Sin Beta, nada.
    setBeta(false);
    expect(faltaPrimerReto(s)).toBe(false);
  });
});

describe('las notas en la guía del gremio', () => {
  /** Una partida con las notas apagadas el primer día, ya por el quinto. */
  const apagada = () => {
    let s = newGame('guia');
    s = reduce(s, { type: 'tip', id: 'tablon' });
    s = reduce(s, { type: 'tip', id: '*' });
    s.day = 5;
    return s;
  };
  const de = (s: ReturnType<typeof apagada>, id: string) =>
    tipsLista(s).find((n) => n.tip.id === id)?.estado;

  it('dice cuáles se han leído, cuáles se pasaron y cuáles faltan', () => {
    const s = apagada();
    expect(de(s, 'tablon')).toBe('leida');
    expect(de(s, 'noche')).toBe('sin_leer'); // Su momento ya pasó.
    expect(de(s, 'trabajo')).toBe('sin_leer'); // Habría salido estando apagadas.
    expect(de(s, 'obras')).toBe('por_salir');
  });

  it('al volver a recibirlas, las atrasadas no saltan y las que faltan sí', () => {
    let s = apagada();
    const calladas = tipsAtrasadas(s);
    expect(calladas).toContain('trabajo');
    s = reduce(s, { type: 'tipsOn', calladas });
    expect(s.tips).not.toContain('*');
    expect(nextTip(s)).toBeNull();
    expect(de(s, 'trabajo')).toBe('sin_leer');
    s.heroes[0]!.morale = 0;
    expect(nextTip(s)?.id).toBe('moral');
  });

  it('leer una solo la marca: ni enciende las notas ni toca nada más', () => {
    const s = apagada();
    const n = reduce(s, { type: 'tipRead', id: 'trabajo' });
    expect(n).toEqual({ ...s, tips: [...s.tips!, 'trabajo'] });
    expect(de(n, 'trabajo')).toBe('leida');
    expect(reduce(n, { type: 'tipRead', id: 'trabajo' })).toBe(n);
    // La del cronista entrega su carta al cerrarla en la taberna; aquí, no.
    expect(reduce(s, { type: 'tipRead', id: 'cronista' }).reports).toBe(s.reports);
  });

  it('las de Beta solo salen con Beta', () => {
    expect(de(apagada(), 'cronista')).toBeUndefined();
    setBeta(true);
    expect(de(apagada(), 'cronista')).toBeDefined();
  });
});
