import { describe, expect, it } from 'vitest';
import { RONDA_JARRAS, RONDA_MORAL, VISITA_MORAL } from './balance';
import { newGame, reduce } from './game';
import type { GameState } from './model';
import { cabePropina, hayRonda, paraVisitar, puedeServir } from './visita';
import { goldCap } from './vault';

const casa = (x: Partial<GameState> = {}): GameState => ({ ...newGame('visita'), gold: 100, ...x });

describe('visitar a un amigo, por el lado de la partida', () => {
  it('va uno que esté en casa y sano; se propone el de más nivel', () => {
    const s = casa();
    const [a, b, ...mas] = s.heroes;
    const heroes = [{ ...a!, status: 'herido' as const, lvl: 9 }, { ...b!, lvl: 3 }, ...mas];
    const van = paraVisitar({ ...s, heroes });
    expect(van.map((h) => h.id)).not.toContain(a!.id);
    expect(van[0]!.id).toBe(b!.id);
  });

  it('vuelve con más moral, sin pasar de 100', () => {
    const s = casa();
    const id = s.heroes[0]!.id;
    const con = (morale: number) =>
      reduce(
        { ...s, heroes: s.heroes.map((h) => (h.id === id ? { ...h, morale } : h)) },
        { type: 'visitaVuelve', hero: id },
      ).heroes[0]!.morale;
    expect(con(40)).toBe(40 + VISITA_MORAL);
    expect(con(99)).toBe(100);
    // (Un veterano puede tener más: no se le quita.)
    expect(con(115)).toBe(115);
  });

  it('la propina sale de su bolsillo: solo las de siempre, y si las tiene', () => {
    expect(reduce(casa(), { type: 'visitaDeja', n: 25 }).gold).toBe(75);
    expect(reduce(casa(), { type: 'visitaDeja', n: 26 }).gold).toBe(100);
    expect(reduce(casa({ gold: 20 }), { type: 'visitaDeja', n: 25 }).gold).toBe(20);
  });

  it('la que le dejan entra en la cámara, si cabe', () => {
    expect(reduce(casa(), { type: 'visitaRecoge', n: 50 }).gold).toBe(150);
    expect(reduce(casa(), { type: 'visitaRecoge', n: 5000 }).gold).toBe(100);
    const llena = casa({ gold: goldCap(casa()) - 5 });
    expect(cabePropina(llena, 10)).toBe(false);
    expect(reduce(llena, { type: 'visitaRecoge', n: 10 }).gold).toBe(llena.gold);
  });

  it('invitar gasta una jarra, si queda', () => {
    expect(reduce(casa({ beer: 3 }), { type: 'visitaInvita' }).beer).toBe(2);
    expect(reduce(casa({ beer: 0 }), { type: 'visitaInvita' }).beer).toBe(0);
  });

  it('el barril de una ronda sale de la bodega cuando ya va de camino', () => {
    expect([hayRonda(casa({ beer: 9 })), hayRonda(casa({ beer: RONDA_JARRAS }))]).toEqual([
      false,
      true,
    ]);
    expect(reduce(casa({ beer: 12 }), { type: 'rondaManda' }).beer).toBe(12 - RONDA_JARRAS);
    expect(reduce(casa({ beer: 4 }), { type: 'rondaManda' }).beer).toBe(0);
  });

  it('la que mandan anima a los que están en casa, una por día de juego', () => {
    const s = casa();
    const [a, b, ...mas] = s.heroes.map((h) => ({ ...h, morale: 50 }));
    const con = {
      ...s,
      heroes: [{ ...a!, status: 'mision' as const }, { ...b!, morale: 99 }, ...mas],
    };
    const una = reduce(con, { type: 'rondaSirve' });
    expect(una.heroes.map((h) => h.morale)).toEqual([50, 100, ...mas.map(() => 50 + RONDA_MORAL)]);
    expect(una.beer).toBe(con.beer);
    expect(puedeServir(una)).toBe(false);
    expect(reduce(una, { type: 'rondaSirve' })).toBe(una);
    expect(puedeServir({ ...una, day: una.day + 1 })).toBe(true);
    expect(puedeServir({ ...con, heroes: [con.heroes[0]!] })).toBe(false);
  });
});
