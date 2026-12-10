import { describe, expect, it } from 'vitest';
import {
  DAY_SECONDS,
  INCIDENT_REACT,
  NIGHT_ROLL,
  NIGHT_THIEF_RUN,
  NIGHT_THIEF_SHARE,
  NIGHT_THIEF_TOP,
  WORK_END,
} from './balance';
import { endDay, newGame, reduce, tick } from './game';
import { failIncidents, napShare, nappers, stepIncidents, type Sentry } from './incidents';
import type { DawnEvent, GameState } from './model';
import { THIEF_EVENT, startThief, thiefRoom } from './thief';
import { tx } from '../textos';

/** Una partida sin tutorial, de noche, con oro, para que entre el ladrón. */
function night(seed = 'ladron-noche', day = 9): GameState {
  const s = newGame(seed);
  delete s.tutorial;
  s.mode = 'libre';
  s.day = day;
  // La caja del día ya entregada: así el oro solo cambia por el ladrón.
  const t = tick({ ...s, clock: 0 }, NIGHT_ROLL * DAY_SECONDS);
  t.gold = 400;
  return t;
}

/** Pone de guardia (en la puerta o en la cámara) a un héroe en casa. */
function guard(s: GameState, i = 0, post?: 'tesoro') {
  const h = s.heroes.filter((x) => x.status === 'ok')[i]!;
  h.guard = true;
  delete h.job;
  if (post) h.post = post;
  return h;
}

/** Pasa la noche sin tocar nada: lo que se cuenta al amanecer. */
function untouched(s: GameState): DawnEvent[] {
  const ev: DawnEvent[] = [];
  failIncidents(s, ev);
  return ev;
}

describe('el ladrón nocturno', () => {
  it('entra de noche hacia la cámara (si hay) o la caja, y no de día', () => {
    const s = night();
    expect(THIEF_EVENT.when(s)).toBe(true);
    const inc = startThief(s)!;
    expect(inc.kind).toBe('nocturno');
    expect(inc.room).toBe(thiefRoom(s));
    // Sin oro que llevarse, no se molesta.
    expect(THIEF_EVENT.when({ ...night(), gold: 5 })).toBe(false);
    // De día no sale nunca entre los incidentes sueltos.
    const d: GameState = { ...night(), clock: 10, incidents: [] };
    for (let i = 0; i < 200; i++) {
      const t = structuredClone(d);
      t.rng = i * 7919;
      stepIncidents(t, 0, 150);
      expect(t.incidents?.some((x) => x.kind === 'nocturno')).toBeFalsy();
    }
  });

  it('sin guardia se lleva una parte de la caja, con tope', () => {
    const s = night();
    startThief(s);
    const ev = untouched(s);
    expect(s.incidents).toEqual([]);
    expect(s.gold).toBe(400 - Math.min(Math.floor(400 * NIGHT_THIEF_SHARE), NIGHT_THIEF_TOP));
    expect(ev[0]?.k).toBe('bad');
    expect(tx(ev[0]?.t)).toMatch(/Nadie le vio/);
    const rich = night();
    rich.gold = 5000;
    startThief(rich);
    untouched(rich);
    expect(5000 - rich.gold).toBe(NIGHT_THIEF_TOP);
  });

  it('el de guardia despierto le sale al paso; si cabecea, se cuela', () => {
    let caught = 0;
    let slipped = 0;
    for (let d = 9; d < 69; d++) {
      const s = night('guardia', d);
      const g = guard(s);
      const inc = startThief(s)!;
      // Va a la cámara (sin guardia allí): el de la puerta le ve al salir, un poco después.
      const vault = s.building.rooms.find((r) => r.id === inc.room)?.type === 'tesoro';
      const at = vault ? inc.until + NIGHT_THIEF_RUN : inc.until;
      const asleep = nappers([g], at / DAY_SECONDS, s.day).length > 0;
      const thieves = s.stats?.thieves ?? 0;
      const ev = untouched(s);
      const end = s.incidentLog!.at(-1)!;
      if (asleep) {
        expect(end.how).toBe('cuela');
        expect(tx(ev[0]!.t)).toContain('cabeceaba');
        slipped++;
      } else if (end.how === 'bien' || end.how === 'puerta') {
        expect(s.gold).toBe(400);
        expect(s.stats?.thieves ?? 0).toBe(thieves + 1);
        caught++;
      }
    }
    // Ni siempre ni nunca: más o menos la mitad de las veces.
    expect(slipped).toBeGreaterThan(10);
    expect(caught).toBeGreaterThan(18);
    expect(caught).toBeLessThan(42);
  });

  it('de noche, cabezadas en ciclo; con dos se turnan, pero a ratos cabecean los dos', () => {
    const ids: Sentry[] = [
      { id: 'a', lvl: 3, morale: 60 },
      { id: 'b', lvl: 3, morale: 60 },
    ];
    let one = 0;
    let both = 0;
    let none = 0;
    const from = WORK_END * DAY_SECONDS;
    for (let t = from; t < DAY_SECONDS; t += 0.5) {
      const n = nappers(ids, t / DAY_SECONDS, 5).length;
      if (n === 2) both++;
      else if (n === 1) one++;
      else none++;
    }
    expect(one).toBeGreaterThan(both);
    expect(both).toBeGreaterThan(0);
    expect(none).toBeGreaterThan(0);
    // De día, solo la siesta de siempre.
    expect(nappers(ids, 0.3)).toEqual([]);
    // Pura: lo mismo con lo mismo.
    expect(nappers(ids, 0.8, 7)).toEqual(nappers(ids, 0.8, 7));
  });

  it('cabecean según su estado: más con la moral baja, menos con más nivel', () => {
    /** La parte de la noche que cabecea, contada con el reloj (lo que ve la escena). */
    const asleep = (g: Sentry) => {
      let n = 0;
      let all = 0;
      for (let day = 1; day <= 20; day++)
        for (let t = WORK_END * DAY_SECONDS; t < DAY_SECONDS; t += 0.5, all++)
          if (nappers([g], t / DAY_SECONDS, day).length) n++;
      return n / all;
    };
    const normal = asleep({ id: 'n', lvl: 3, morale: 60 });
    const fresh = asleep({ id: 'v', lvl: 6, morale: 85 });
    const worn = asleep({ id: 'a', lvl: 2, morale: 15 });
    // Un guardia normal, como antes (~45 %); de un ~25 % a un ~70 %.
    expect(normal).toBeGreaterThan(0.4);
    expect(normal).toBeLessThan(0.5);
    expect(fresh).toBeGreaterThan(0.2);
    expect(fresh).toBeLessThan(0.3);
    expect(worn).toBeGreaterThan(0.65);
    expect(worn).toBeLessThan(0.75);
    // Más moral, menos cabezadas; más nivel, también.
    expect(napShare({ lvl: 3, morale: 40 })).toBeGreaterThan(napShare({ lvl: 3, morale: 70 }));
    expect(napShare({ lvl: 7, morale: 60 })).toBeLessThan(napShare({ lvl: 1, morale: 60 }));
    // Con topes.
    expect(napShare({ lvl: 30, morale: 100 })).toBeGreaterThanOrEqual(0.2);
    expect(napShare({ lvl: 1, morale: 0 })).toBeLessThanOrEqual(0.75);
  });

  it('tras muchas noches seguidas de guardia se duerme más (la moral baja cada noche)', () => {
    let s = night('relevo', 9);
    const g = guard(s);
    g.morale = 60;
    const id = g.id;
    const before = napShare(g);
    for (let i = 0; i < 12; i++) s = endDay(s);
    const h = s.heroes.find((x) => x.id === id)!;
    expect(h.guard).toBe(true);
    expect(napShare(h)).toBeGreaterThan(before);
  });

  it('el de guardia en la cámara le ve al llegar a ella; si cabecea, al abrir los ojos', () => {
    let seen = 0;
    let woke = 0;
    for (let d = 9; d < 49; d++) {
      const s = night('camara', d);
      const g = guard(s, 0, 'tesoro');
      const inc = startThief(s)!;
      if (s.building.rooms.find((r) => r.id === inc.room)?.type !== 'tesoro') continue;
      // Cruza el patio y la casa: hasta que llega (sin escena, a su hora), nada.
      expect(inc.entering).toBe(true);
      const start = s.clock ?? 0;
      stepIncidents(s, start, inc.from - 1);
      expect(s.incidents![0]!.entering).toBe(true);
      expect(s.incidents![0]!.duel).toBeUndefined();
      stepIncidents(s, inc.from - 1, inc.from);
      expect(s.incidents![0]!.entering).toBeUndefined();
      const arrive = inc.from + INCIDENT_REACT;
      // Desde que llega, segundo a segundo: el primero en que está despierto, al duelo.
      const awake = (at: number) => nappers([g], at / DAY_SECONDS, s.day).length === 0;
      let first: number | null = null;
      for (let at = Math.ceil(arrive); at < inc.until; at++) {
        stepIncidents(s, at - 1, at);
        if (first === null && awake(at)) first = at;
        if (s.incidents![0]!.duel) break;
      }
      const duel = s.incidents![0]!.duel;
      if (first === null) {
        expect(duel).toBeUndefined();
        continue;
      }
      expect(duel?.who).toBe(g.id);
      expect(duel?.at).toBe(first);
      if (first < arrive + 1) seen++;
      else woke++;
    }
    // Unas veces le ve al llegar y otras, al despertar.
    expect(seen).toBeGreaterThan(5);
    expect(woke).toBeGreaterThan(3);
  });

  it('su plazo empieza al llegar a su sala (lo dice la escena), no al entrar por el patio', () => {
    const s = night('llega');
    const inc = startThief(s)!;
    expect(inc.entering).toBe(true);
    expect(inc.from).toBeGreaterThan(s.clock ?? 0);
    const at = (s.clock ?? 0) + 12;
    const t = reduce(reduce(s, { type: 'tick', to: at }), { type: 'thiefIn', id: inc.id });
    const now = t.incidents![0]!;
    expect(now.entering).toBeUndefined();
    expect(now.from).toBe(at);
    expect(now.until).toBe(at + (inc.until - inc.from));
    // Ya ha llegado: otra vez no cambia nada.
    expect(reduce(t, { type: 'thiefIn', id: inc.id })).toBe(t);
  });

  it('arrastrar a un héroe: se despierta, va y pelea con él', () => {
    const s = night('arrastre');
    const inc = startThief(s)!;
    const h = s.heroes.find((x) => x.status === 'ok')!;
    h.lvl = 9;
    h.attrs = { F: 14, D: 14, M: 8 };
    const sent = reduce(s, { type: 'incident', id: inc.id, act: { by: 'who', who: h.id } });
    expect(sent.incidents![0]!.coming?.who).toBe(h.id);
    const met = reduce(sent, { type: 'arrived', heroId: h.id, room: inc.room });
    const duel = met.incidents![0]!.duel!;
    expect(duel.who).toBe(h.id);
    // Sin avisos sueltos: lo que pase, al amanecer.
    const at = (met.clock ?? 0) + duel.end + 1;
    const done = reduce(met, { type: 'tick', to: at });
    expect(done.incidents).toEqual([]);
    expect(done.incidentNews ?? []).toEqual([]);
    expect(done.gold).toBe(400);
    const dawn = endDay(done).dawn;
    expect(dawn.some((e) => tx(e.t).includes(h.name) && /pilló/.test(tx(e.t)))).toBe(true);
  });

  it('con el reloj y sin tocar, se resuelve igual que al pasar el día', () => {
    const a = night('igual', 9);
    guard(a);
    startThief(a);
    const b = structuredClone(a);
    const inc = a.incidents![0]!;
    // Con el reloj: hasta su hora y, si hay duelo, hasta que acaba.
    let t = reduce(a, { type: 'tick', to: inc.until + 0.1 });
    const duel = t.incidents?.[0]?.duel;
    if (duel) t = reduce(t, { type: 'tick', to: duel.at + duel.end + 0.1 });
    expect(t.incidents).toEqual([]);
    untouched(b);
    expect(t.gold).toBe(b.gold);
    expect(t.incidentLog?.at(-1)?.how).toBe(b.incidentLog?.at(-1)?.how);
  });
});
