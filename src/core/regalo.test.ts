import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Regalo } from '../../puente/visitas';
import { arconCap } from './arcon';
import { REGALO_LOTE, RONDA_JARRAS, RONDA_MORAL } from './balance';
import { newGame, reduce } from './game';
import { deHilo, deLeyenda, dePieza } from './hilos';
import { matCap } from './materials';
import type { GameState, Item } from './model';
import { setBeta } from './motor/beta';
import { hayRegalo, piezaDe, piezasRegalo, regaloDe, vetoRegalo } from './regalo';

beforeEach(() => setBeta(true));
afterEach(() => setBeta(false));

const casa = (x: Partial<GameState> = {}): GameState => ({ ...newGame('regalo'), ...x });
const RONDA: Regalo = { k: 'ronda' };
const HIERRO: Regalo = { k: 'mat', m: 'hierro', n: REGALO_LOTE.hierro };
const manda = (s: GameState, r: Regalo, item?: string) =>
  reduce(s, { type: 'regaloManda', r, item });
const abre = (s: GameState, r: Regalo) => reduce(s, { type: 'regaloAbre', r });

describe('el regalo del día, por el lado de la partida', () => {
  it('sale de casa lo que se manda: las jarras, el lote o la pieza', () => {
    expect(hayRegalo(casa({ beer: RONDA_JARRAS - 1 }), RONDA)).toBe(false);
    expect(hayRegalo(casa({ beer: RONDA_JARRAS }), RONDA)).toBe(true);
    expect(manda(casa({ beer: 12 }), RONDA).beer).toBe(12 - RONDA_JARRAS);
    expect(manda(casa({ beer: 4 }), RONDA).beer).toBe(0);
    expect(hayRegalo(casa({ mats: { hierro: 9 } }), HIERRO)).toBe(false);
    expect(manda(casa({ mats: { hierro: 12, tela: 3 } }), HIERRO).mats).toEqual({
      hierro: 2,
      tela: 3,
    });
    const espada: Item = { ...deHilo('espada_guardia', 2), id: 'i1' };
    const capa: Item = { ...dePieza('capa', 1), id: 'i2' };
    const s = casa({ inventory: [espada, capa] });
    expect(manda(s, regaloDe(espada)!, 'i1').inventory).toEqual([capa]);
  });

  it('una pieza viaja en claves y llega igual, con otro id', () => {
    const espada: Item = { ...deHilo('espada_guardia', 3), id: 'i1', plus: 2 };
    const r = regaloDe(espada)!;
    expect(r).toEqual({ k: 'pieza', id: 'espada_guardia', r: 3, mas: 2 });
    const s = casa({ inventory: [] });
    const llega = abre(s, r);
    expect(llega.inventory).toEqual([{ ...espada, id: `i${s.uid}` }]);
    expect(llega.uid).toBe(s.uid + 1);
  });

  it('ni las legendarias, ni los tesoros, ni las de antes', () => {
    const buena: Item = { ...dePieza('botas', 3), id: 'b' };
    const normal: Item = { ...dePieza('botas', 0), id: 'n' };
    const s = casa({
      inventory: [
        normal,
        { ...deLeyenda('colmillo_de_vibora'), id: 'l' },
        { ...dePieza('capa_elfica'), id: 'r' },
        { id: 't', name: 'Copa', desc: '', value: 40, kind: 'tesoro' },
        { id: 'v', name: 'Espada', desc: '', value: 40, kind: 'arma', icon: 'espada', rarity: 1 },
        buena,
      ],
    });
    expect(piezasRegalo(s)).toEqual([buena, normal]);
    // Con candado, no se ofrece.
    s.inventory = s.inventory.map((it) => (it.id === buena.id ? { ...it, candado: true } : it));
    expect(piezasRegalo(s)).toEqual([normal]);
  });

  it('de fuera solo entra lo que existe y dentro del límite', () => {
    const pieza = (id: string, r = 1, mas = 0) => piezaDe({ k: 'pieza', id, r, mas });
    expect(pieza('toString')).toBeNull();
    expect(pieza('capa_elfica', 4)).toBeNull();
    expect(pieza('espada_guardia', 4)).toBeNull();
    // (Una buena se mejora hasta +2.)
    expect(pieza('espada_guardia', 1, 9)!.plus).toBe(2);
    expect(vetoRegalo(casa(), { k: 'mat', m: 'oro', n: 1 })).toBe('raro');
    expect(vetoRegalo(casa(), { ...HIERRO, n: 11 })).toBe('raro');
  });

  it('si no cabe, espera en la cesta: ni se vende ni se pierde', () => {
    const cabe = matCap(casa(), 'hierro');
    const justo = casa({ mats: { hierro: cabe - 10 } });
    expect(abre(justo, HIERRO).mats!.hierro).toBe(cabe);
    const lleno = casa({ mats: { hierro: cabe - 9 } });
    expect(vetoRegalo(lleno, HIERRO)).toBe('sin_almacen');
    expect(abre(lleno, HIERRO)).toBe(lleno);
    const una = regaloDe({ ...dePieza('capa', 1), id: 'x' })!;
    const n = arconCap(casa().building, 'equipo');
    const arcon = casa({
      inventory: Array.from({ length: n }, (_, i) => ({ ...dePieza('capa', 0), id: `c${i}` })),
    });
    expect(vetoRegalo(arcon, una)).toBe('sin_arcon');
    expect(abre(arcon, una)).toBe(arcon);
  });

  it('una ronda anima a los que están en casa, una por día de juego', () => {
    const s = casa();
    const [a, b, ...mas] = s.heroes.map((h) => ({ ...h, morale: 50 }));
    const con = {
      ...s,
      heroes: [{ ...a!, status: 'mision' as const }, { ...b!, morale: 99 }, ...mas],
    };
    const una = abre(con, RONDA);
    expect(una.heroes.map((h) => h.morale)).toEqual([50, 100, ...mas.map(() => 50 + RONDA_MORAL)]);
    expect(una.beer).toBe(con.beer);
    expect(vetoRegalo(una, RONDA)).toBe('otra_manana');
    expect(abre(una, RONDA)).toBe(una);
    expect(vetoRegalo({ ...una, day: una.day + 1 }, RONDA)).toBeNull();
    expect(vetoRegalo({ ...con, heroes: [con.heroes[0]!] }, RONDA)).toBe('sin_nadie');
  });
});
