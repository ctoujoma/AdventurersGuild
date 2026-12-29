import { describe, expect, it } from 'vitest';
import { VISITA_MORAL } from './balance';
import { newGame, reduce } from './game';
import type { GameState } from './model';
import { cabePropina, paraVisitar } from './visita';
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
});
