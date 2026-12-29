import { describe, expect, it } from 'vitest';
import {
  FAMA_ESTRENO,
  RANKS,
  famaEncargo,
  floorRank,
  floorsFor,
  gradoAt,
  gradoDe,
  gradoMsg,
  levelRank,
  rangoEncargos,
} from './balance';
import { canWork, newGame, reduce } from './game';
import type { DawnEvent, GameState, Room } from './model';
import { checkRank, estrenaCurva, estrenaGrados, rankUnlocks } from './ranks';
import { Rng } from './rng';
import { raidChance } from './raids';
import { bedsPerCell, problem } from './rooms';
import { tx } from '../textos';

/** La taberna del tío con dos plantas más (hasta la 4) y escaleras hasta ella. */
function tall(): GameState {
  const s = newGame('rangos');
  s.mode = 'libre';
  s.gold = 99999;
  const b = s.building;
  b.rooms = b.rooms.filter((r) => r.type !== 'torre');
  const add = (id: string, type: Room['type'], col: number, floor: number, w: number) =>
    b.rooms.push({ id, type, col, floor, w, h: 1, level: 1, spent: 0 });
  for (const f of [2, 3, 4]) {
    if (f > 2) add(`despensa${f}`, 'despensa', 0, f, 1);
    add(`dormitorio${f}`, 'dormitorio', 1, f, 3);
    if (f < 4) b.stairs.push({ at: 1, floor: f });
  }
  return s;
}

describe('rangos que abren cosas', () => {
  it('cada rango abre plantas o niveles de sala, y lo dice', () => {
    expect(floorsFor(0)).toBe(4);
    expect(floorRank(5)).toBe(2);
    expect(floorRank(6)).toBe(3);
    expect(levelRank('capilla', 3)).toBe(1);
    expect(levelRank('capilla', 2)).toBe(0);
    expect(rankUnlocks(1)).toContain('el nivel 3 de capilla');
    expect(rankUnlocks(2)).toContain('la planta 5');
    expect(rankUnlocks(3)).toEqual(expect.arrayContaining(['la planta 6']));
    expect(rankUnlocks(4).some((t) => t.includes('nivel 4'))).toBe(true);
  });

  it('las plantas de arriba se abren con el rango', () => {
    const s = tall();
    expect(problem(s.building)).toBeNull();
    const up = { type: 'addStair' as const, at: 1, floor: 4 };
    expect(canWork(s, up)).toMatch(/planta 5.*plata/);
    expect(canWork({ ...s, rep: RANKS[2]!.at }, up)).toBeNull();
  });

  it('avisa al subir de rango, pero no a las partidas de antes', () => {
    const s = newGame('aviso');
    const events: DawnEvent[] = [];
    checkRank(s, events, new Rng('r'));
    expect(events).toEqual([]);
    expect(s.rankSeen).toBe(0);
    // Una partida de antes (sin rango apuntado) toma el que tenga sin avisar.
    const old = { ...newGame('vieja'), rep: RANKS[2]!.at, rankSeen: undefined, grado: undefined };
    checkRank(old, events, new Rng('r'));
    expect(events).toEqual([]);
    expect(old.rankSeen).toBe(2);
    s.rep = RANKS[1]!.at;
    checkRank(s, events, new Rng('r'));
    expect(tx(events[0]?.t)).toMatch(/hierro.*nivel 3/);
    // Subir de rango es de lo bueno de verdad: la carta del amanecer lo abre con brillo.
    expect(events[0]?.big).toBe(true);
    checkRank(s, events, new Rng('r'));
    // Con los dos escalones de cobre que se han pasado, sus premios; y nada se cuenta dos veces.
    expect(events).toHaveLength(3);
  });

  it('los niveles nuevos: camas con tope, y la almenara aleja a las bandas', () => {
    expect(bedsPerCell('dormitorio', 3)).toBe(4);
    expect(bedsPerCell('dormitorio', 4)).toBe(4);
    expect(bedsPerCell('veteranos', 3)).toBe(4);
    const s = { ...newGame('torre'), day: 40, rep: 100, gold: 1500 };
    const lit = { ...s, fac: { ...s.fac, torre: 3 } };
    expect(raidChance(lit)).toBeLessThan(raidChance({ ...s, fac: { ...s.fac, torre: 2 } }));
  });
});

describe('escalones', () => {
  it('siete rangos de tres, y Leyenda sin fin', () => {
    expect([0, 11, 12, 25, 34, 35, 719, 720, 6600].map(gradoDe)).toEqual([
      0, 0, 1, 2, 2, 3, 11, 12, 20,
    ]);
    expect(gradoDe(8699)).toBe(20);
    expect(gradoDe(8700)).toBe(21);
    // Desde Hierro, cada escalón pide más que el anterior, también pasada Leyenda III.
    for (let g = 4; g < 30; g++)
      expect(gradoAt(g + 1) - gradoAt(g)).toBeGreaterThan(gradoAt(g) - gradoAt(g - 1));
    for (let g = 0; g < 30; g++) expect(gradoDe(gradoAt(g))).toBe(g);
    expect(tx(gradoMsg(7))).toBe('plata II');
    expect(tx(gradoMsg(21))).toBe('leyenda IV');
    // Al entrar en cada rango, los encargos son los de siempre.
    expect(RANKS.slice(0, 5).map((r) => rangoEncargos(r.at))).toEqual([0, 1, 2, 3, 4]);
  });

  it('cada escalón da su premio una vez, aunque se pierda y se recupere la fama', () => {
    const s = newGame('premios');
    s.mode = 'libre';
    const oro = s.gold;
    const recetas = s.recipes?.length ?? 0;
    const events: DawnEvent[] = [];
    s.rep = 45;
    checkRank(s, events, new Rng('r'));
    expect(s.gold).toBe(oro + 100);
    expect(s.recipes!.length).toBe(recetas + 1);
    expect(s.premios).toHaveLength(1);
    const piezas = s.premios![0]!.piezas;
    expect(new Set(piezas.map((p) => p.id)).size).toBe(3);
    s.rep = 0;
    checkRank(s, events, new Rng('r'));
    s.rep = 45;
    checkRank(s, events, new Rng('r'));
    expect(s.gold).toBe(oro + 100);
    expect(s.premios).toHaveLength(1);
    // Se queda una; las otras se van.
    const n = reduce(s, { type: 'premioRango', index: 1 });
    expect(n.premios).toEqual([]);
    expect(n.inventory.map((i) => i.id)).toContain(piezas[1]!.id);
    expect(n.inventory).toHaveLength(s.inventory.length + 1);
    expect(reduce(n, { type: 'premioRango', index: 0 })).toBe(n);
  });

  it('las partidas de antes: la fama baja una vez, con una carta y una sola pieza', () => {
    const vieja = (rep: number) => ({
      ...newGame('vieja'),
      rep,
      rankSeen: 4,
      grado: undefined,
      famaCurva: undefined,
    });
    const s: GameState = vieja(4000);
    const oro = s.gold;
    estrenaGrados(s);
    expect([s.rep, s.famaAntes, s.grado]).toEqual([FAMA_ESTRENO, 4000, 12]);
    expect(s.premios).toHaveLength(1);
    expect(s.premios![0]!.estreno).toEqual({ antes: 4000 });
    expect(s.gold).toBe(oro);
    s.rep = 5000;
    estrenaGrados(s);
    expect(s.rep).toBe(5000);
    const media: GameState = { ...vieja(120), rankSeen: 2 };
    estrenaGrados(media);
    expect([media.rep, media.famaAntes, media.premios![0]!.rango]).toEqual([
      RANKS[2]!.at,
      undefined,
      2,
    ]);
    const nueva: GameState = { ...vieja(20), rankSeen: 0 };
    estrenaGrados(nueva);
    expect(nueva.premios).toBeUndefined();
  });

  it('la curva nueva: cada partida, al principio de su rango, una vez y sin repetir premios', () => {
    const pasa = (rep: number) => {
      const s: GameState = { ...newGame('curva'), rep, famaCurva: undefined };
      estrenaCurva(s);
      return s.rep;
    };
    expect([20, 40, 99, 150, 299, 640, 1499, 5000].map(pasa)).toEqual([
      20,
      ...[1, 1, 2, 3, 4, 5, 6].map((r) => RANKS[r]!.at),
    ]);
    const s: GameState = { ...newGame('curva'), rep: 520, grado: 14, rankSeen: 4 };
    delete s.famaCurva;
    s.goals = {
      active: [{ id: 'leyenda', text: 'x', base: 0, target: 300, reward: {} }],
      done: {},
      log: [],
    };
    estrenaCurva(s);
    expect(s.goals.active[0]!.target).toBe(RANKS[4]!.at);
    s.rep = gradoAt(14);
    estrenaCurva(s);
    expect(s.rep).toBe(gradoAt(14));
    const events: DawnEvent[] = [];
    checkRank(s, events, new Rng('r'));
    expect(events).toEqual([]);
    expect(newGame('nueva').famaCurva).toBe(true);
  });

  it('un encargo difícil da más fama que uno fácil', () => {
    expect(([0, 1, 2, 3] as const).map((d) => famaEncargo('Éxito', d))).toEqual([3, 3, 4, 6]);
    expect(famaEncargo('Éxito brillante', 3)).toBe(8);
    expect(famaEncargo('Fracaso', 3)).toBe(-3);
  });
});
