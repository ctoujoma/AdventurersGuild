import {
  BORED_AFTER,
  BORED_DROP,
  BORED_FLOOR,
  DAY_SECONDS,
  DUSK,
  GUARD_DROP,
  GUARD_FLOOR,
  QUIET_AFTER,
  RANKS,
} from './balance';
import { describe, expect, it } from 'vitest';
import { DEBT, KEEPSAKE_VALUE, SCHEDULE, capacity } from './balance';
import {
  canPayDebt,
  canSend,
  endDay,
  shortBy,
  newGame,
  reduce,
  roster,
  salaries,
  canClose,
  dayIncome,
  dayPart,
} from './game';
import { generateHero, generateQuest } from './generate';
import type { GameState, Hero } from './model';
import { questEstimate, resolveMission } from './resolve';
import { Rng } from './rng';
import { tx } from '../textos';

const ready = (s: GameState) => s.heroes.filter((h) => h.status === 'ok');

/** Un héroe imbatible (o inútil) para forzar resultados. */
function champion(h: Hero, v: number): Hero {
  return { ...h, attrs: { F: v, D: v, M: v }, lvl: v === 10 ? 10 : 1, traits: [] };
}

describe('partida nueva', () => {
  it('es determinista por semilla y serializable', () => {
    const a = newGame('semilla');
    expect(newGame('semilla')).toEqual(a);
    expect(JSON.parse(JSON.stringify(a))).toEqual(a);
    expect(newGame('otra')).not.toEqual(a);
  });

  it('empieza con héroes, candidatos y encargos', () => {
    const s = newGame('x');
    expect(s.heroes.length).toBe(2);
    expect(s.heroes[0]!.cls).toBe('guerrero');
    expect(s.candidates.length).toBe(3);
    expect(s.quests.length).toBeGreaterThanOrEqual(4);
    expect(s.day).toBe(1);
    expect(s.dawn.length).toBeGreaterThan(0);
  });
});

describe('generadores', () => {
  it('generan héroes válidos', () => {
    const rng = new Rng('h');
    for (let i = 0; i < 300; i++) {
      const h = generateHero(rng, `h${i}`, { rank: i % 5, tab: i % 4 });
      for (const v of Object.values(h.attrs)) expect(v).toBeGreaterThanOrEqual(1);
      for (const v of Object.values(h.attrs)) expect(v).toBeLessThanOrEqual(10);
      expect(h.traits).toHaveLength(2);
      expect(h.traits.filter((t) => t.hidden)).toHaveLength(1);
      expect(h.traits[0]!.id).not.toBe(h.traits[1]!.id);
      expect(h.fee).toBeGreaterThan(0);
      expect(h.salary).toBeGreaterThan(0);
    }
  });

  it('generan encargos válidos', () => {
    const rng = new Rng('q');
    for (let i = 0; i < 300; i++) {
      const q = generateQuest(rng, `q${i}`, i % 5, `i${i}`);
      expect(q.slots).toBeGreaterThanOrEqual(1);
      expect(q.slots).toBeLessThanOrEqual(4);
      expect(q.challenges.length).toBeGreaterThanOrEqual(1);
      expect(q.challenges.length).toBeLessThanOrEqual(3);
      for (const c of q.challenges) expect(c.diff).toBeGreaterThan(0);
      expect(q.reward).toBeGreaterThan(0);
      expect(q.days).toBeGreaterThanOrEqual(1);
      expect(tx(q.title)).not.toMatch(/[{}]/);
      expect(tx(q.text)).not.toMatch(/[{}]/);
    }
  });
});

describe('acciones', () => {
  it('no mutan el estado recibido', () => {
    const s = newGame('pura');
    const before = JSON.stringify(s);
    const c = s.candidates[0]!;
    reduce({ ...s, gold: 999 }, { type: 'hire', id: c.id });
    reduce(s, { type: 'endDay' });
    reduce(s, { type: 'send', questId: s.quests[0]!.id, heroIds: [s.heroes[0]!.id] });
    expect(JSON.stringify(s)).toBe(before);
  });

  it('contratar cobra la prima y respeta las camas', () => {
    let s = { ...newGame('fichar'), gold: 5000 };
    const c = s.candidates[0]!;
    s = reduce(s, { type: 'hire', id: c.id });
    expect(s.gold).toBe(5000 - c.fee);
    expect(s.heroes.some((h) => h.id === c.id)).toBe(true);
    expect(s.candidates.some((h) => h.id === c.id)).toBe(false);
    // Llenar hasta la capacidad: el siguiente no entra.
    while (s.candidates.length && roster(s).length < capacity(s.fac.dorm))
      s = reduce(s, { type: 'hire', id: s.candidates[0]!.id });
    if (s.candidates.length) {
      const after = reduce(s, { type: 'hire', id: s.candidates[0]!.id });
      expect(after).toBe(s);
    }
  });

  it('sin dinero no se contrata', () => {
    const s = { ...newGame('pobre'), gold: 0 };
    expect(reduce(s, { type: 'hire', id: s.candidates[0]!.id })).toBe(s);
  });

  it('enviar saca la nota del tablón y manda al grupo', () => {
    let s = newGame('enviar');
    const q = s.quests.find((x) => x.slots >= 1)!;
    const h = ready(s)[0]!;
    s = reduce(s, { type: 'send', questId: q.id, heroIds: [h.id] });
    expect(s.quests.some((x) => x.id === q.id)).toBe(false);
    expect(s.heroes.find((x) => x.id === h.id)!.status).toBe('mision');
    expect(s.missions).toHaveLength(1);
    // Ya no está disponible para otro encargo.
    expect(canSend(s, s.quests[0]!.id, [h.id])).not.toBeNull();
  });

  it('a uno de guardia se le puede quitar de guardia y llevar; al volver, la retoma', () => {
    let s = newGame('guardia-fuera');
    const q = s.quests[0]!;
    const h = ready(s)[0]!;
    s = reduce(s, { type: 'guard', id: h.id, on: true });
    expect(canSend(s, q.id, [h.id])).toMatch(/de guardia/);
    expect(reduce(s, { type: 'send', questId: q.id, heroIds: [h.id] })).toBe(s);
    expect(canSend(s, q.id, [h.id], true)).toBeNull();
    s = reduce(s, { type: 'send', questId: q.id, heroIds: [h.id], unguard: true });
    const out = s.heroes.find((x) => x.id === h.id)!;
    expect(out.status).toBe('mision');
    expect(out.guard).toBeUndefined();
    // Con todos sanos al volver, retoma la guardia.
    for (let d = 0; d < 20 && s.missions.length; d++) s = endDay(s);
    const back = s.heroes.find((x) => x.id === h.id)!;
    if (back.status === 'ok') expect(back.guard).toBe(true);
  });

  it('un arrogante no va con héroes de menor nivel', () => {
    const s = newGame('orgullo');
    const [a, b] = s.heroes;
    a!.traits = [{ id: 'arrogante' }];
    a!.lvl = 3;
    b!.lvl = 1;
    const q = { ...s.quests[0]!, slots: 2 };
    s.quests[0] = q;
    expect(canSend(s, q.id, [a!.id, b!.id])).toMatch(/no va con/);
  });

  it('mejorar cuesta oro y sube el nivel', () => {
    const s = { ...newGame('obra'), gold: 1000 };
    const up = reduce(s, { type: 'upgrade', fac: 'enf' });
    expect(up.fac.enf).toBe(s.fac.enf + 1);
    expect(up.gold).toBeLessThan(1000);
  });
});

describe('resolución', () => {
  it('un grupo imbatible triunfa y uno inútil fracasa', () => {
    const s = newGame('dados');
    const q = { ...s.quests[0]!, twist: undefined, danger: 0 as const };
    const strong = structuredClone(s);
    strong.heroes = strong.heroes.map((h) => champion(h, 10));
    const r1 = resolveMission(
      strong,
      { id: 'm', quest: q, heroIds: strong.heroes.map((h) => h.id), daysLeft: 0 },
      new Rng(1),
    );
    expect(r1.outcome).toMatch(/Éxito/);
    expect(strong.gold).toBeGreaterThan(s.gold);

    const weak = structuredClone(s);
    weak.heroes = weak.heroes.map((h) => champion(h, 1));
    const hard = { ...q, challenges: [{ skill: 'Combate' as const, diff: 40 }] };
    let fails = 0;
    for (let i = 0; i < 20; i++) {
      const w = structuredClone(weak);
      const r = resolveMission(
        w,
        { id: 'm', quest: hard, heroIds: w.heroes.map((h) => h.id), daysLeft: 0 },
        new Rng(i),
      );
      if (r.outcome === 'Fracaso' || r.outcome === 'Desastre') fails++;
    }
    expect(fails).toBeGreaterThanOrEqual(16);
  });

  it('el informe tiene texto sin huecos y descubre rasgos ocultos', () => {
    const s = newGame('informe');
    const h = s.heroes[1]!;
    const r = resolveMission(
      s,
      { id: 'm', quest: s.quests[0]!, heroIds: [h.id], daysLeft: 0 },
      new Rng(7),
    );
    expect(r.body.length).toBeGreaterThan(2);
    for (const p of r.body) expect(tx(p)).not.toMatch(/[{}]/);
    if (h.status !== 'muerto' && h.status !== 'desaparecido')
      expect(h.traits.every((t) => !t.hidden)).toBe(true);
  });

  it('un mago descubre el giro oculto en la estimación', () => {
    const s = newGame('giro');
    const q = { ...s.quests[0]!, twist: 'Trampa' };
    const mage = { cls: 'mago' as const, lvl: 1, attrs: { F: 3, D: 3, M: 8 }, traits: [] };
    const plain = { ...mage, cls: 'guerrero' as const };
    expect(questEstimate(q, [mage]).reveal).toBe(true);
    expect(questEstimate(q, [plain]).reveal).toBe(false);
    expect(questEstimate(q, [mage]).rows[0]!.diff).toBe(q.challenges[0]!.diff + 3);
  });
});

describe('avance de día', () => {
  it('los grupos vuelven con informe cuando acaba la misión', () => {
    let s = newGame('vuelta');
    const q = s.quests[0]!;
    const h = ready(s)[0]!;
    s = reduce(s, { type: 'send', questId: q.id, heroIds: [h.id] });
    for (let d = 0; d < q.days; d++) s = endDay(s);
    expect(s.missions).toHaveLength(0);
    // (Puede llegar también alguna carta: se cuentan los informes de encargo.)
    const mine = s.reports.filter((r) => r.heroIds.length);
    expect(mine).toHaveLength(1);
    expect(mine[0]!.heroIds).toEqual([h.id]);
    expect(s.heroes.find((x) => x.id === h.id)!.status).not.toBe('mision');
    // Queda en el historial, con su informe y el día en que salió.
    expect(s.questLog).toHaveLength(1);
    const e = s.questLog![0]!;
    expect(e).toMatchObject({ title: q.title, place: q.place, report: mine[0]!.id, sent: 1 });
    expect(e.outcome).toBe(mine[0]!.outcome);
  });

  it('rellena el tablón y es determinista', () => {
    const a = endDay(newGame('d'));
    expect(endDay(newGame('d'))).toEqual(a);
    expect(a.day).toBe(2);
    expect(a.quests.length).toBeGreaterThanOrEqual(4);
    expect(a.dawn.length).toBeGreaterThan(0);
  });

  it('cobra salarios y deuda el día de pago', () => {
    let s = { ...newGame('pago'), gold: 5000 };
    const first = SCHEDULE[0]!;
    while (s.day < first.day - 1) s = endDay(s);
    const wages = salaries(s);
    const gold = s.gold;
    s = endDay(s);
    expect(s.paid).toBe(first.amount);
    // Queda apuntado para el cobro del amanecer.
    expect(s.payday).toMatchObject({ day: first.day, debt: first.amount });
    expect(s.payday!.wages).toBeGreaterThan(0);
    // La taberna cobra antes de pagar; puede volver alguien con oro, así que basta con la cota.
    expect(s.gold).toBeLessThanOrEqual(gold + 200 - wages - first.amount + 400);
    expect(s.over).toBeNull();
  });

  it('sin dinero el día de pago, Merlo espera aunque el arcón esté vacío (queda el anuncio)', () => {
    let s: GameState = { ...newGame('ruina'), gold: 0, inventory: [] };
    s.fac = { ...s.fac, tab: 0 };
    while (!s.short) s = endDay({ ...s, gold: 0, inventory: [] });
    expect(s.over).toBeNull();
    expect(s.day).toBe(SCHEDULE[0]!.day);
    // Rendirse es la derrota, y ya no se puede jugar.
    s = reduce(s, { type: 'giveUp' });
    expect(s.over!.kind).toBe('derrota');
    expect(endDay(s)).toBe(s);
  });

  /** El primer día de pago sin oro: Merlo espera (con los abalorios en el arcón). */
  const broke = (seed: string) => {
    let s = newGame(seed);
    while (s.day < SCHEDULE[0]!.day - 1) s = endDay(s);
    s = endDay({ ...s, gold: 0 });
    return s;
  };

  it('toda partida empieza con los abalorios de Fausto en el arcón', () => {
    const s = newGame('abalorios');
    const it = s.inventory.find((i) => i.value === KEEPSAKE_VALUE && i.kind === 'tesoro');
    expect(it).toBeDefined();
    expect(s.keepsake).toBe(true);
  });

  it('sin llegar al pago, Merlo espera: el día no sigue hasta pagar', () => {
    const s = broke('espera');
    expect(s.over).toBeNull();
    expect(s.short).toMatchObject({ day: SCHEDULE[0]!.day, debt: SCHEDULE[0]!.amount });
    expect(shortBy(s)).toBeGreaterThan(0);
    // Ni el reloj ni la noche corren.
    expect(endDay(s)).toBe(s);
    expect(reduce(s, { type: 'tick', to: 100 })).toBe(s);
    // Sin llegar, pagar no hace nada.
    expect(reduce(s, { type: 'payShort' })).toBe(s);
  });

  it('vendiendo del arcón a su precio se llega y se paga como siempre', () => {
    let s = broke('vender');
    const total = s.short!.debt + s.short!.wages;
    // Lo justo para que los abalorios basten.
    s = { ...s, gold: Math.max(0, total - KEEPSAKE_VALUE) };
    const it = s.inventory.find((i) => i.value === KEEPSAKE_VALUE)!;
    s = reduce(s, { type: 'sell', itemId: it.id });
    expect(shortBy(s)).toBe(0);
    const before = s.gold;
    s = reduce(s, { type: 'payShort' });
    expect(s.short).toBeUndefined();
    expect(s.paid).toBe(SCHEDULE[0]!.amount);
    expect(s.payday).toMatchObject({ day: SCHEDULE[0]!.day });
    expect(s.gold).toBe(before - total);
    // Y el día sigue.
    expect(endDay(s).day).toBe(s.day + 1);
  });

  it('el anuncio cubre lo que falta y paga, uno en cada pago', () => {
    let s = broke('anuncio');
    s = reduce(s, { type: 'adPay' });
    expect(s.short).toBeUndefined();
    expect(s.gold).toBe(0);
    expect(s.paid).toBe(SCHEDULE[0]!.amount);
    // En el siguiente pago sin oro vuelve a estar.
    const again = reduce({ ...s, short: s.payday, gold: 0 }, { type: 'adPay' });
    expect(again.short).toBeUndefined();
    expect(again.paid).toBe(2 * SCHEDULE[0]!.amount);
  });

  it('rendirse ante Merlo es la derrota', () => {
    const s = reduce(broke('rendirse'), { type: 'giveUp' });
    expect(s.short).toBeUndefined();
    expect(s.over?.kind).toBe('derrota');
  });

  it('el último pago cubierto con lo vendido salda la deuda y abre el gremio', () => {
    let s = newGame('ultimo');
    while (s.day < SCHEDULE.at(-1)!.day - 1 && !s.over) s = endDay({ ...s, gold: s.gold + 1000 });
    s = endDay({ ...s, gold: 0 });
    expect(s.short).toBeDefined();
    s = reduce({ ...s, gold: s.short!.debt + s.short!.wages }, { type: 'payShort' });
    expect(s.paid).toBe(DEBT);
    expect(s.mode).toBe('libre');
  });

  it('pagando todo, el gremio es tuyo y empieza el modo libre', () => {
    let s = newGame('victoria');
    while (s.mode !== 'libre' && !s.over) s = endDay({ ...s, gold: s.gold + 1000 });
    expect(s.over).toBeNull();
    // Con el último pago la deuda queda saldada y el gremio es tuyo ese mismo día.
    expect(s.day).toBe(SCHEDULE.at(-1)!.day);
    expect(s.paid).toBe(DEBT);
    expect(s.opening?.seen).toBe(false);
    expect(s.opening!.score).toBeGreaterThan(0);
    // La noticia de la deuda saldada, con brillo en la carta.
    expect(s.dawn.find((e) => /deuda de tu tío está pagada/.test(tx(e.t)))?.big).toBe(true);
    expect(s.goals?.active.length).toBe(3);
    s = reduce(s, { type: 'ackOpening' });
    expect(s.opening?.seen).toBe(true);
    // Y la partida sigue: los salarios se pagan cada semana.
    for (let i = 0; i < 10; i++) s = endDay({ ...s, gold: s.gold + 500 });
    expect(s.over).toBeNull();
  });

  it('pagar a Merlo por adelantado abre ya el modo libre', () => {
    let s = { ...newGame('adelanto'), gold: 5000 };
    while (s.day < 10) s = endDay({ ...s, gold: 5000 });
    s = { ...s, tutorial: undefined, gold: 300 };
    // Sin el oro de lo que queda, no.
    expect(canPayDebt(s)).toMatch(/faltan/);
    expect(reduce(s, { type: 'payDebt' })).toBe(s);
    s = { ...s, gold: 2000 };
    const left = DEBT - s.paid;
    expect(left).toBeGreaterThan(0);
    s = reduce(s, { type: 'payDebt' });
    expect(s.mode).toBe('libre');
    expect(s.paid).toBe(DEBT);
    expect(s.gold).toBe(2000 - left);
    expect(s.payday).toMatchObject({ day: s.day, debt: left, wages: 0 });
    expect(s.opening?.seen).toBe(false);
    // Ya no hay cuotas: el día 14 solo se pagan salarios.
    expect(canPayDebt(s)).not.toBeNull();
    while (s.day < 14) s = endDay({ ...s, gold: s.gold + 500 });
    expect(s.paid).toBe(DEBT);
    expect(s.payday?.debt ?? 0).toBe(0);
    expect(s.over).toBeNull();
  });

  it('el grupo que vuelve con un éxito brillante trae brillo a la carta; uno normal, no', () => {
    const back = (outcome: 'Éxito brillante' | 'Éxito') => {
      const s = newGame(`brillo-${outcome}`);
      const h = s.heroes[0]!;
      const q = { ...s.quests[0]!, item: undefined };
      h.status = 'mision';
      // Solo hace falta el informe para ver si hubo jefe (aquí no).
      s.reports.unshift({ id: 'rb' } as GameState['reports'][number]);
      s.missions.push({
        id: 'mb',
        quest: q,
        heroIds: [h.id],
        daysLeft: 1,
        done: { report: 'rb', outcome, fates: { [h.id]: { status: 'ok', days: 0 } } },
      });
      return endDay(s).dawn.find((e) => tx(e.t).includes(tx(q.title)));
    };
    expect(back('Éxito brillante')?.big).toBe(true);
    expect(back('Éxito')?.big).toBeUndefined();
  });

  it('en modo libre, dos semanas sin pagar salarios es la quiebra', () => {
    let s = newGame('quiebra');
    while (s.mode !== 'libre' && !s.over) s = endDay({ ...s, gold: s.gold + 1000 });
    for (let i = 0; i < 20 && !s.over; i++) s = endDay({ ...s, gold: 0 });
    expect(s.over?.kind).toBe('derrota');
  });
});

describe('el día vivo', () => {
  /** Partida con la taberna abierta para que haya caja. */
  const open = (seed: string) => {
    const s = newGame(seed);
    s.building.rooms.find((r) => r.type === 'salon')!.level = 3;
    s.fac.tab = 3;
    // Objetivos que no se cumplen, para que no sumen a la caja.
    const far = { id: 'encargos', text: '', base: 0, target: 999, reward: {} };
    s.goals = { active: [far, far, far], done: {}, log: [] };
    return s;
  };

  it('la caja se junta en la bolsa durante el día, se recoge a mano o sola al anochecer', () => {
    const plain = endDay(open('caja'));
    let s = open('caja');
    const income = dayIncome(s, s.day);
    expect(income).toBeGreaterThan(0);
    const gold0 = s.gold;
    s = reduce(s, { type: 'tick', to: 10 });
    expect(s.gold).toBe(gold0);
    s = reduce(s, { type: 'tick', to: (DUSK * DAY_SECONDS) / 2 });
    // En la bolsa de la barra, hasta que se toca.
    expect(s.gold).toBe(gold0);
    expect(s.till).toBe(Math.floor(income / 2));
    s = reduce(s, { type: 'collect', what: 'caja' });
    expect(s.gold).toBe(gold0 + Math.floor(income / 2));
    s = reduce(s, { type: 'dusk' });
    expect(s.gold).toBe(gold0 + income);
    expect(s.till).toBe(income);
    const closed = endDay(s);
    expect(closed.gold).toBe(plain.gold);
    expect(closed.clock).toBe(0);
    expect(closed.till).toBe(0);
  });

  it('solo se cierra al anochecer y el reloj no pasa de la noche ni va hacia atrás', () => {
    let s = open('reloj');
    expect(canClose(s)).toBe(false);
    s = reduce(s, { type: 'tick', to: DUSK * DAY_SECONDS - 1 });
    expect(canClose(s)).toBe(false);
    s = reduce(s, { type: 'dusk' });
    expect(canClose(s)).toBe(true);
    expect(dayPart(s)).toBe(DUSK);
    s = reduce(s, { type: 'tick', to: 99999 });
    expect(s.clock).toBe(DAY_SECONDS);
    expect(reduce(s, { type: 'tick', to: 5 })).toBe(s);
  });
});

describe('correo', () => {
  it('«Leído todo» marca todo y el correo guarda los últimos 50', () => {
    let s = newGame('correo');
    const base = { title: 'x', who: 'y', body: [], chips: [], outcome: 'Éxito' } as never;
    s.reports = Array.from({ length: 60 }, (_, i) => ({
      ...(base as object),
      id: `r${i}`,
      day: 60 - i,
      read: i % 2 === 0,
    })) as GameState['reports'];
    s = reduce(s, { type: 'readAll' });
    expect(s.reports.every((r) => r.read)).toBe(true);
    expect(reduce(s, { type: 'readAll' })).toBe(s);
    s = endDay(s);
    expect(s.reports.length).toBe(50);
    expect(s.reports[0]!.id).toBe('r0');
  });
});

describe('hay que salir de aventura', () => {
  const home = (seed: string) => {
    const s = newGame(seed);
    const h = s.heroes.find((x) => x.status === 'ok')!;
    s.gold = 100000; // Que no falte para los pagos (sin sueldo, también baja la moral).
    return { s, h };
  };
  const after = (s: GameState, id: string) => s.heroes.find((x) => x.id === id)!;

  it('de guardia no se duerme: pierde moral cada noche y no baja de un mínimo (sin carta)', () => {
    const { s, h } = home('guardia');
    h.guard = true;
    h.morale = 37;
    let n = endDay(s);
    expect(after(n, h.id).morale).toBe(37 - GUARD_DROP);
    // El aviso de agotado va solo en la campanita, no en la carta del amanecer.
    expect(n.dawn.some((e) => /noches de guardia y se duerme/.test(tx(e.t)))).toBe(false);
    // Cerca del mínimo: se queda en él (sin la cena ni los pagos, que también restan).
    n = endDay({ ...s, heroes: s.heroes.map((x) => ({ ...x, morale: GUARD_FLOOR + 1 })) });
    expect(after(n, h.id).morale).toBe(GUARD_FLOOR);
    expect(after(endDay(n), h.id).morale).toBe(GUARD_FLOOR);
    // La guardia no cuenta para el aburrimiento.
    expect(after(n, h.id).idle ?? 0).toBe(0);
    // Con el juego cerrado, ni se agota ni descansa: se queda como estaba (antes volvía arriba).
    const shut = endDay({ ...s, heroes: s.heroes.map((x) => ({ ...x, morale: 50 })) }, true);
    expect(after(shut, h.id).morale).toBe(50);
    expect(after(endDay(shut, true), h.id).morale).toBe(50);
  });

  it('una semana sin salir: se aburre y la moral baja hasta un suelo', () => {
    const { s, h } = home('aburrido');
    // Sin pesadillas (con la moral tan baja podría tenerlas y perder algo más).
    s.nights = { rolled: 0, last: { pesadilla: 9999 } };
    h.idle = BORED_AFTER;
    h.morale = 60;
    let n = endDay(s);
    expect(after(n, h.id).morale).toBe(60 - BORED_DROP);
    expect(n.dawn.some((e) => /se aburre/.test(tx(e.t)))).toBe(true);
    n = endDay({ ...n, heroes: n.heroes.map((x) => ({ ...x, morale: BORED_FLOOR + 1 })) });
    expect(after(n, h.id).morale).toBe(BORED_FLOOR);
    expect(after(endDay(n), h.id).morale).toBe(BORED_FLOOR);
    // Al salir de encargo se le pasa.
    n.heroes = n.heroes.map((x) => (x.id === h.id ? { ...x, status: 'mision', days: 2 } : x));
    expect(after(endDay(n), h.id).idle).toBe(0);
  });

  it('sin encargos, la fama baja (como mucho al rango de abajo) y se avisa al perder y al recuperar', () => {
    const s = newGame('olvido');
    s.rep = RANKS[4]!.at + 1;
    s.rankSeen = 4;
    s.quiet = QUIET_AFTER;
    let n = endDay(s);
    expect(n.rep).toBeLessThan(RANKS[4]!.at);
    expect(n.rankLost).toBe(4);
    expect(n.dawn.some((e) => /se empieza a olvidar/.test(tx(e.t)))).toBe(true);
    expect(n.dawn.some((e) => /baja a oro/.test(tx(e.t)))).toBe(true);
    // Como mucho, al principio del rango de abajo.
    n = endDay(endDay({ ...n, rep: RANKS[3]!.at + 1 }));
    expect(n.rep).toBe(RANKS[3]!.at);
    // Con el juego cerrado no baja.
    const shut = endDay({ ...s, rep: 650 }, true);
    expect(shut.rep).toBeGreaterThanOrEqual(650);
    // Al recuperarlo, se cuenta.
    n = endDay({ ...n, rep: RANKS[4]!.at + 20, quiet: 0 });
    expect(n.rankLost).toBeUndefined();
    expect(n.dawn.some((e) => /vuelve a ser de platino/.test(tx(e.t)))).toBe(true);
  });
});
