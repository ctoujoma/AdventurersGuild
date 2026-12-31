import { describe, expect, it } from 'vitest';
import { FEATS } from '../data/feats';
import { GOALS, GOAL_SLOTS } from '../data/goals';
import { ROOMS } from '../data/rooms';
import { FREE } from '../data/unlocks';
import { roomMax } from './balance';
import { endDay, newGame, reduce } from './game';
import {
  checkGoals,
  goalProgress,
  guardaGanadas,
  hasUnlock,
  tintsToShow,
  unlockProgress,
  unlockSource,
} from './goals';
import { bump, checkFeats, statValue } from './feats';
import { setBeta } from './motor/beta';
import { TINT_IDS } from '../data/custom';
import type { GameState } from './model';
import { RANKS } from './balance';
import { Rng } from './rng';
import { tx, type Txt } from '../textos';

const cumplir = (s: GameState, id: string) => {
  const g = s.goals!.active.find((a) => a.id === id)!;
  return g;
};

describe('objetivos', () => {
  it('siempre hay tres, desde el primer día y sin repetir', () => {
    const s = newGame('objetivos');
    expect(s.goals?.active).toHaveLength(GOAL_SLOTS);
    expect(new Set(s.goals!.active.map((g) => g.id)).size).toBe(GOAL_SLOTS);
  });

  it('al cumplir uno se cobra, se apunta y sale otro', () => {
    const s = structuredClone(newGame('cumplir'));
    s.goals!.active[0] = {
      id: 'encargos',
      text: 'Cumple 3 encargos',
      base: 0,
      target: 3,
      reward: { gold: 40 },
    };
    s.stats!.wins = 3;
    const gold = s.gold;
    const out: { t: string }[] = [];
    checkGoals(s, new Rng(1), out);
    expect(s.gold).toBe(gold + 40);
    expect(tx(out[0]?.t)).toMatch(/Objetivo cumplido: Cumple 3 encargos/);
    expect(s.goals!.log[0]).toMatchObject({ day: s.day, text: 'Cumple 3 encargos' });
    expect(s.goals!.done.encargos).toBe(1);
    expect(s.goals!.active).toHaveLength(GOAL_SLOTS);
  });

  it('asalto sin heridos: cuenta al repelerlo sin que nadie caiga, y no sale antes de los asaltos', () => {
    const early = newGame('limpio-pronto');
    expect(early.goals!.active.some((g) => g.id === 'asalto-limpio')).toBe(false);
    const s = structuredClone(newGame('limpio'));
    s.day = 20;
    s.raid = { day: 20, band: 'unos rateros', strength: 8, warned: true };
    const hero = s.heroes.find((h) => h.status === 'ok')!.id;
    const plan = { route: [], start: {}, steps: [], end: 1 };
    const clean = {
      plan,
      fell: [],
      fought: [hero],
      downed: 2,
      escaped: 0,
      stolen: 0,
      recovered: 0,
    };
    const won = endDay(reduce({ ...s, tips: ['*'] }, { type: 'raidFought', result: clean }));
    expect(won.stats!.cleanRaids).toBe(1);
    // Con un herido ya no cuenta.
    const hurt = { ...clean, fell: [hero] };
    const t = endDay(reduce({ ...s, tips: ['*'] }, { type: 'raidFought', result: hurt }));
    expect(t.stats!.cleanRaids ?? 0).toBe(0);
  });

  it('con el juego abierto se cobran en el reloj', () => {
    const s = structuredClone(newGame('reloj'));
    s.goals!.active[0] = { id: 'jarras', text: 'x', base: 0, target: 30, reward: { gold: 30 } };
    s.beer = 40;
    const t = reduce(s, { type: 'tick', to: (s.clock ?? 0) + 1 });
    expect(t.goals!.done.jarras).toBe(1);
    expect(t.incidentNews?.some((n) => tx(n.t).startsWith('Objetivo cumplido'))).toBe(true);
    // Sin nada cumplido, el reloj no copia los objetivos.
    const u = reduce(t, { type: 'tick', to: (t.clock ?? 0) + 1 });
    expect(u.goals).toBe(t.goals);
  });

  it('los de contar piden más cada vez; los de sala, solo con la sala un nivel por debajo', () => {
    const s = structuredClone(newGame('serie'));
    s.goals = { active: [], done: { encargos: 2 }, log: [] };
    // Fuerza que salga el de encargos quitando el resto.
    const rng = new Rng(3);
    for (let i = 0; i < 40 && !s.goals.active.some((g) => g.id === 'encargos'); i++) {
      s.goals.active = [];
      checkGoals(s, rng, []);
    }
    const g = cumplir(s, 'encargos');
    expect(g.target).toBe(3 + 2 * 2);
    expect(g.reward.gold).toBe(80);
    for (const a of s.goals.active)
      if (a.id.includes('-') && GOALS.find((d) => d.id === a.id && 'room' in d)) {
        const d = GOALS.find((x) => x.id === a.id)!;
        if (!('room' in d)) continue;
        // Sin la sala, cuenta como nivel 0 (el almacén sale para construirlo).
        const lv = Math.max(
          0,
          ...s.building.rooms.filter((r) => r.type === d.room).map((r) => r.level),
        );
        expect(lv).toBe(d.level - 1);
      }
  });

  it('con más rango, más oro; los del final de la partida, desde Plata', () => {
    const draw = (rep: number, id: string) => {
      const s = structuredClone(newGame('rango'));
      s.rep = rep;
      const rng = new Rng(5);
      for (let i = 0; i < 200; i++) {
        s.goals = { active: [], done: {}, log: [] };
        checkGoals(s, rng, []);
        const g = s.goals.active.find((x) => x.id === id);
        if (g) return g;
      }
      return null;
    };
    expect(draw(0, 'encargos')!.reward.gold).toBe(40);
    expect(draw(RANKS[3]!.at, 'encargos')!.reward.gold).toBe(160);
    expect(draw(0, 'jefes')).toBeNull();
    expect(draw(RANKS[2]!.at, 'jefes')).not.toBeNull();
  });

  it('hazañas: niveles que suben, un premio por nivel, y las del juego largo llegan muy arriba', () => {
    for (const f of FEATS) {
      expect(f.rewards).toHaveLength(f.tiers.length);
      for (let i = 1; i < f.tiers.length; i++) expect(f.tiers[i]!).toBeGreaterThan(f.tiers[i - 1]!);
      expect(f.rewards.at(-1)!.gold ?? 0).toBeGreaterThanOrEqual(900);
    }
    expect(FEATS.find((f) => f.id === 'encargos')!.tiers.at(-1)).toBe(400);
    expect(FEATS.some((f) => f.stat === 'bosses')).toBe(true);
  });

  it('el progreso no pasa de lo que pide', () => {
    const s = newGame('progreso');
    for (const g of s.goals!.active) {
      const p = goalProgress(s, g);
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThanOrEqual(g.target);
    }
  });

  it('los de sala existen y no pasan del nivel máximo', () => {
    for (const d of GOALS)
      if ('room' in d) {
        expect(ROOMS[d.room]).toBeDefined();
        expect(d.level).toBeLessThanOrEqual(roomMax(d.room));
      }
  });

  it('al amanecer también se cobran', () => {
    const s = structuredClone(newGame('amanecer'));
    s.goals!.active[0] = { id: 'raciones', text: 'x', base: 0, target: 1, reward: { gold: 5 } };
    const t = endDay(s);
    expect(t.goals!.done.raciones).toBe(1);
    expect(t.dawn.some((e) => tx(e.t).startsWith('Objetivo cumplido'))).toBe(true);
    expect(t.goals!.active).toHaveLength(GOAL_SLOTS);
  });

  it('los de taller, sastrería, pintor o entrenar solo salen con la sala en uso', () => {
    const s = structuredClone(newGame('sin talleres'));
    s.day = 10;
    const needy = ['talleres', 'vestir', 'pintar', 'entrenar'];
    for (let i = 0; i < 40; i++) {
      s.goals!.active = [];
      checkGoals(s, new Rng(i), []);
      for (const id of needy) expect(s.goals!.active.map((g) => g.id)).not.toContain(id);
    }
    s.building.rooms.push({
      id: 'p1',
      type: 'pintor',
      col: s.building.cols,
      floor: 0,
      w: 1,
      h: 1,
      level: 1,
      spent: 0,
    });
    let seen = false;
    for (let i = 0; i < 80 && !seen; i++) {
      s.goals!.active = [];
      checkGoals(s, new Rng(i), []);
      seen = s.goals!.active.some((g) => g.id === 'pintar');
    }
    expect(seen).toBe(true);
  });

  it('los contadores nuevos suben con lo que pasa en la taberna', () => {
    const s = structuredClone(newGame('contadores'));
    s.goals!.active[0] = { id: 'ladrones', text: 'x', base: 0, target: 1, reward: { gold: 5 } };
    s.goals!.active[1] = { id: 'sin-bajas', text: 'y', base: 0, target: 15, reward: { gold: 5 } };
    s.goals!.active[2] = { id: 'nivel-5', text: 'z', base: 0, target: 5, reward: { gold: 5 } };
    expect(goalProgress(s, s.goals!.active[0]!)).toBe(0);
    s.stats = { ...s.stats!, thieves: 1 };
    expect(goalProgress(s, s.goals!.active[0]!)).toBe(1);
    s.day = s.stats.lastDeath + 15;
    expect(goalProgress(s, s.goals!.active[1]!)).toBe(15);
    s.heroes[0]!.lvl = 5;
    expect(goalProgress(s, s.goals!.active[2]!)).toBe(5);
    const out: { t: string }[] = [];
    checkGoals(s, new Rng(1), out);
    expect(out.filter((e) => tx(e.t).startsWith('Objetivo cumplido'))).toHaveLength(3);
  });

  it('los de llegar a algo van en serie', () => {
    const s = structuredClone(newGame('en serie'));
    for (let i = 0; i < 30; i++) {
      s.goals!.active = [];
      checkGoals(s, new Rng(i), []);
      const ids = s.goals!.active.map((g) => g.id);
      expect(ids).not.toContain('plata');
      expect(ids).not.toContain('personal-7');
    }
  });
});

describe('cosas que se ven', () => {
  it('las de serie se tienen; las demás, al cobrar su premio', () => {
    const s = structuredClone(newGame('piezas'));
    for (const id of FREE) expect(hasUnlock(s, id)).toBe(true);
    expect(hasUnlock(s, 'roof:pizarra')).toBe(false);
    s.goals!.active[0] = {
      id: 'jarras',
      text: 'x',
      base: 0,
      target: 1,
      reward: { gold: 1, unlock: 'roof:pizarra' },
    };
    s.beer = 5;
    checkGoals(s, new Rng(1), []);
    expect(hasUnlock(s, 'roof:pizarra')).toBe(true);
  });

  it('lo ganado antes de que tuviera premio también se tiene', () => {
    // Una hazaña ya cobrada a la que luego se le añadió una pieza…
    const s = { ...newGame('viejo'), unlocks: [], feats: { sinbajas: 2 } };
    expect(hasUnlock(s, 'tint:nieve')).toBe(true);
    expect(hasUnlock({ ...s, feats: { sinbajas: 1 } }, 'tint:nieve')).toBe(false);
    // …y una sala mejorada sin que saliera su objetivo.
    const up = structuredClone(s);
    const bed = up.building.rooms.find((r) => r.type === 'dormitorio')!;
    bed.level = 1;
    expect(hasUnlock(up, 'tint:mar')).toBe(false);
    bed.level = 2;
    expect(hasUnlock(up, 'tint:mar')).toBe(true);
    // …que al amanecer se apuntan, y así no se pierden.
    const news: { t: Txt }[] = [];
    guardaGanadas(up, news);
    expect(up.unlocks).toEqual(expect.arrayContaining(['tint:nieve', 'tint:mar']));
    expect(news).toHaveLength(1);
    bed.level = 1;
    expect(hasUnlock(up, 'tint:mar')).toBe(true);
    guardaGanadas(up, news);
    expect(news).toHaveLength(1);
  });

  it('el rango que ya se pisó da su color aunque la fama haya bajado', () => {
    const s = { ...structuredClone(newGame('bajon')), rep: 10 };
    expect(hasUnlock({ ...s, rankSeen: 1 }, 'tint:ceniza')).toBe(false);
    expect(hasUnlock({ ...s, rankSeen: 2 }, 'tint:ceniza')).toBe(true);
  });

  it('lo hecho con amigos antes de contarlo sube el contador, y nunca lo baja', () => {
    const a = reduce(structuredClone(newGame('antes')), {
      type: 'amistad',
      llegan: 0,
      consta: { visitas: 1, recibidas: 4, regalos: 2 },
    });
    expect(a.stats).toMatchObject({ visitas: 1, recibidas: 4, regalos: 2 });
    // Llega una más, ya apuntada en el libro: se cuenta una vez.
    const b = reduce(a, { type: 'amistad', llegan: 1, consta: { recibidas: 5 } });
    expect(b.stats!.recibidas).toBe(5);
    // En otro móvil el libro empieza vacío: sigue sumando.
    const c = reduce(b, { type: 'amistad', llegan: 1, consta: { recibidas: 1 } });
    expect(c.stats!.recibidas).toBe(6);
    expect(reduce(c, { type: 'amistad', llegan: 0, consta: { visitas: 0 } })).toBe(c);
  });

  it('dice qué falta para un color y cuánto lleváis', () => {
    const s = structuredClone(newGame('progreso'));
    for (let i = 0; i < 9; i++) bump(s, 'healed');
    expect(unlockProgress(s, 'tint:rosa')).toMatchObject({ v: 9, n: 25 });
    expect(unlockProgress(s, 'tint:rosa')!.text).toContain('25');
    expect(unlockProgress(s, 'tint:mitril')).toMatchObject({ v: s.rep, n: 1650 });
    expect(unlockProgress(s, 'tint:vino')).toBeNull();
    s.rep = 99999;
    expect(unlockProgress(s, 'tint:marfil')).toMatchObject({ v: 3800, n: 3800 });
  });

  it('los colores: primero los que se tienen, y sin Beta no salen los que piden Beta', () => {
    const s = structuredClone(newGame('colores'));
    s.unlocks = ['tint:nieve'];
    const online = ['cielo', 'fiesta', 'blason', 'dragon'];
    const sin = tintsToShow(s);
    expect(sin.slice(0, 4)).toEqual(['vino', 'bosque', 'lino', 'nieve']);
    for (const id of online) expect(sin).not.toContain(id);
    expect(sin).toContain('noche');
    // Ganado con Beta, se queda aunque se apague.
    expect(tintsToShow({ ...s, unlocks: ['tint:cielo'] })).toContain('cielo');
    setBeta(true);
    try {
      expect(tintsToShow(s)).toHaveLength(TINT_IDS.length);
    } finally {
      setBeta(false);
    }
  });

  it('llegar lejos por un rumbo da su color, y cuenta el récord de antes', () => {
    const s = structuredClone(newGame('lejos'));
    s.expBest = { bosque: 19.6, sierra: 19.4 };
    expect(unlockProgress(s, 'tint:hielo')).toMatchObject({ v: 19, n: 20 });
    checkFeats(s, new Rng(1), []);
    // Lo mismo que dice el informe, que redondea.
    expect(hasUnlock(s, 'tint:primavera')).toBe(true);
    expect(hasUnlock(s, 'tint:hielo')).toBe(false);
  });

  it('las hazañas con amigos y de revanchas dan su color, solo con Beta', () => {
    const s = structuredClone(newGame('amigos'));
    for (let i = 0; i < 10; i++) bump(s, 'recibidas');
    for (const boss of ['bestia', 'sierpe', 'dragona', 'reina', 'golem'])
      s.trophies.push({ jefe: { boss, vez: 1 } } as never);
    expect(statValue(s, 'revanchas')).toBe(5);
    checkFeats(s, new Rng(1), []);
    expect(hasUnlock(s, 'tint:fiesta')).toBe(false);
    setBeta(true);
    try {
      checkFeats(s, new Rng(1), []);
    } finally {
      setBeta(false);
    }
    expect(hasUnlock(s, 'tint:fiesta')).toBe(true);
    expect(hasUnlock(s, 'tint:dragon')).toBe(true);
    expect(hasUnlock(s, 'tint:cielo')).toBe(false);
  });

  it('cada pieza que no es de serie sale de algún sitio', () => {
    const all = [
      ...FEATS.flatMap((f) => f.rewards.map((r) => r.unlock)),
      ...GOALS.map((g) => g.reward.unlock),
    ].filter(Boolean);
    expect(new Set(all).size).toBe(all.length);
    for (const id of all) {
      expect(FREE.includes(id!)).toBe(false);
      expect(unlockSource(id!)).toBeTruthy();
    }
  });
});
