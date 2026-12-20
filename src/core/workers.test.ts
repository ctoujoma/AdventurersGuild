import { describe, expect, it } from 'vitest';
import { DAY_SECONDS, HERO_WORK, SKILL_XP } from './balance';
import { serveCap, visitorsOf } from './salon';
import { dailyYield } from './larder';
import { dayIncome, endDay, newGame, reduce, salaries } from './game';
import type { GameState, Room } from './model';
import { Rng } from './rng';
import {
  addSeeker,
  canAssign,
  canHireWorker,
  slotsOf,
  staffBeds,
  stepWorkers,
  tidyJobs,
  workIn,
  workerCap,
  onWay,
  workAt,
  workedIn,
} from './workers';
import { tx } from '../textos';

const roomOf = (s: GameState, type: Room['type']) => s.building.rooms.find((r) => r.type === type)!;
const village = (s: GameState, k: 'cocinera' | 'bardo' | 'mozo') =>
  s.workers.find((w) => w.village === k)!;

/** Partida tras pagar la deuda, con oro de sobra. */
function libre(seed: string): GameState {
  const s = { ...newGame(seed), gold: 2000 };
  s.mode = 'libre';
  s.day = 31;
  return s;
}

describe('trabajadores', () => {
  it('a quien pide trabajo en la barra se le puede decir que se vaya', () => {
    const s = newGame('fuera');
    const w = { ...structuredClone(s.workers[0]!), id: 'sk1', name: 'Pepa', fee: 20 };
    s.seekers = [w];
    const next = reduce(s, { type: 'reject', id: 'sk1' });
    expect(next.seekers).toEqual([]);
    expect(next.workers).toEqual(s.workers);
    expect(reduce(next, { type: 'reject', id: 'sk1' })).toBe(next);
  });

  it('se empieza con los tres del pueblo, cada uno en la sala de su oficio', () => {
    const s = newGame('pueblo');
    expect(s.workers.map((w) => w.village)).toEqual(['cocinera', 'bardo', 'mozo']);
    expect(village(s, 'cocinera').room).toBe(roomOf(s, 'cocina').id);
    expect(village(s, 'bardo').room).toBe(roomOf(s, 'salon').id);
    expect(village(s, 'mozo').room).toBe(roomOf(s, 'bodega').id);
    expect(s.seekers).toEqual([]);
    // Cobran como el resto: sus salarios van con los de los héroes.
    const heroes = s.heroes.reduce((a, h) => a + h.salary, 0);
    expect(salaries(s)).toBe(heroes + 18);
  });

  it('el servicio del salón se nota en la caja y la bodega, en las jarras', () => {
    const s = { ...newGame('caja'), rep: 400 };
    // Con mucha gente, quien atiende la barra decide a cuántos se sirve.
    const idle = reduce(s, { type: 'assign', who: village(s, 'bardo').id, room: null });
    expect(serveCap(idle)).toBeLessThan(serveCap(s));
    expect(visitorsOf(idle, 5).served).toBeLessThan(visitorsOf(s, 5).served);
    expect(dayIncome(idle, 5)).toBeLessThan(dayIncome(s, 5));
    // Sin nadie en la bodega no se saca cerveza.
    const dry = reduce(s, { type: 'fireWorker', id: village(s, 'mozo').id });
    expect(dailyYield(dry).beer).toBe(0);
    expect(dailyYield(s).beer).toBeGreaterThan(0);
  });

  it('los héroes echan una mano, pero rinden menos y solo si están en casa', () => {
    const s = newGame('mano');
    const salon = roomOf(s, 'salon');
    const h = s.heroes[0]!;
    const before = workIn(s, 'salon');
    const asg = reduce(s, { type: 'assign', who: h.id, room: salon.id });
    // Al llegar a la sala cuenta el día entero (aquí, al amanecer).
    const t = reduce(asg, { type: 'arrived', heroId: h.id, room: salon.id });
    expect(workIn(t, 'salon')).toBe(before + HERO_WORK);
    // De guardia o de misión deja el trabajo.
    const g = reduce(t, { type: 'guard', id: h.id, on: true });
    expect(g.heroes[0]!.job).toBeUndefined();
    expect(canAssign(g, h.id, salon.id)).toMatch(/guardia/);
    const q = t.quests[0]!;
    const sent = reduce(t, { type: 'send', questId: q.id, heroIds: [h.id] });
    expect(sent.heroes[0]!.job).toBeUndefined();
  });

  it('quien cambia de sala cuenta desde que llega; quien llega tarde, solo lo que queda de día', () => {
    const s = { ...newGame('llega'), clock: DAY_SECONDS / 2 };
    const salon = roomOf(s, 'salon');
    const h = s.heroes[0]!;
    const before = workIn(s, 'salon');
    const sent = reduce(s, { type: 'assign', who: h.id, room: salon.id });
    const walking = sent.heroes[0]!;
    expect(onWay(sent, walking)).toBe(true);
    // Para los talleres, de camino aún no cuenta; para el día, solo desde que llegue.
    expect(workAt(sent, salon, true)).toBe(workAt(s, salon, true));
    const t = reduce(sent, { type: 'arrived', heroId: h.id, room: salon.id });
    expect(onWay(t, t.heroes[0]!)).toBe(false);
    expect(workIn(t, 'salon')).toBeCloseTo(before + HERO_WORK * workedIn(0.5, 1));
    // A la mañana siguiente, otra vez de camino: cuenta desde que llega.
    expect(endDay(t).heroes[0]!.since).toBeUndefined();
    expect(onWay(endDay(t), endDay(t).heroes[0]!)).toBe(true);
  });

  it('cada mañana, cada uno cuenta desde que llega; sin escena, desde que empieza la jornada', () => {
    const s = newGame('mañana');
    const cook = village(s, 'cocinera');
    const cocina = roomOf(s, 'cocina');
    // De noche al día siguiente: la cocinera va de camino y no cuenta hasta que llega, aunque pase
    // la mañana entera.
    let t = endDay(s);
    expect(
      onWay(
        t,
        t.workers.find((w) => w.id === cook.id)!,
      ),
    ).toBe(true);
    expect(workAt(t, cocina, true)).toBe(0);
    t = reduce(t, { type: 'tick', to: DAY_SECONDS * 0.5 });
    expect(workAt(t, cocina, true)).toBe(0);
    expect(dailyYield(t).food).toBe(0);
    // Llega a media jornada (lo dice la escena): cuenta lo que queda de día.
    t = reduce(t, { type: 'arrived', heroId: cook.id, room: cocina.id });
    expect(workAt(t, cocina, true)).toBeGreaterThan(0);
    expect(dailyYield(t).food).toBeGreaterThan(0);
    expect(dailyYield(t).food).toBeLessThan(dailyYield(s).food);
    // Con el juego cerrado (sin escena que lo diga), llega al empezar la jornada: el día entero.
    const away = endDay(s, true);
    expect(
      onWay(
        away,
        away.workers.find((w) => w.id === cook.id)!,
      ),
    ).toBe(false);
    expect(dailyYield(away).food).toBe(dailyYield(s).food);
  });

  it('cada sala tiene dos puestos por hueco y no admite más', () => {
    let s = newGame('puestos');
    const cocina = roomOf(s, 'cocina');
    expect(slotsOf(cocina)).toBe(2);
    s = reduce(s, { type: 'assign', who: s.heroes[0]!.id, room: cocina.id });
    expect(canAssign(s, s.heroes[1]!.id, cocina.id)).toMatch(/puestos/);
    // Las salas rotas o sin trabajo no tienen puestos.
    expect(canAssign(s, s.heroes[1]!.id, roomOf(s, 'enfermeria').id)).toMatch(/en uso/);
    expect(canAssign(s, s.heroes[1]!.id, roomOf(s, 'capilla').id)).toMatch(/trabajo/);
  });

  it('alguien en la enfermería cura antes a los heridos', () => {
    const start = { ...newGame('enfermera'), gold: 500 };
    const s = reduce(start, { type: 'upgradeRoom', id: roomOf(start, 'enfermeria').id });
    const h = s.heroes[0]!;
    h.status = 'herido';
    h.days = 0;
    h.hp = 0.02;
    const mozo = village(s, 'mozo').id;
    const inf = roomOf(s, 'enfermeria').id;
    const nurse = reduce(reduce(s, { type: 'assign', who: mozo, room: inf }), {
      type: 'arrived',
      heroId: mozo,
      room: inf,
    });
    const hp = (x: GameState) => x.heroes.find((y) => y.id === h.id)!.hp ?? 1;
    expect(hp(endDay(nurse))).toBeGreaterThan(hp(endDay(s)));
  });

  it('hasta el día 30 bastan los del pueblo; después, una cama del servicio para cada uno', () => {
    const s = newGame('camas');
    const rng = new Rng(1);
    addSeeker(s, rng, []);
    expect(canHireWorker(s, s.seekers[0]!.id)).toMatch(/pueblo/);
    const t = libre('camas');
    addSeeker(t, rng, []);
    expect(workerCap(t)).toBe(3);
    expect(canHireWorker(t, t.seekers[0]!.id)).toMatch(/servicio/);
    // Un dormitorio del servicio de un hueco: dos camas por nivel.
    t.building.rooms.push({
      id: 'srv',
      type: 'servicio',
      col: 4,
      floor: 1,
      w: 1,
      h: 1,
      level: 2,
      spent: 0,
    });
    expect(staffBeds(t.building)).toBe(4);
    const seeker = t.seekers[0]!;
    const u = reduce(t, { type: 'hireWorker', id: seeker.id });
    expect(u.workers).toHaveLength(4);
    expect(u.gold).toBe(t.gold - seeker.fee);
    expect(u.seekers).toHaveLength(0);
  });

  it('el anuncio de la barra trae a alguien del oficio pedido y se quita al contratarlo', () => {
    let s = libre('anuncio');
    s.building.rooms.push({
      id: 'srv',
      type: 'servicio',
      col: 4,
      floor: 1,
      w: 1,
      h: 1,
      level: 3,
      spent: 0,
    });
    // Solo con la partida libre y un oficio de las salas que hay.
    expect(
      reduce({ ...s, mode: 'deuda' } as GameState, { type: 'ad', trade: 'cocina' }).ad,
    ).toBeUndefined();
    expect(reduce(s, { type: 'ad', trade: 'pintor' }).ad).toBeUndefined();
    s = reduce(s, { type: 'ad', trade: 'cocina' });
    expect(s.ad).toEqual({ trade: 'cocina', day: s.day });
    // Unas noches: llega alguien de la cocina (sin pasar del tope de la barra).
    const rng = new Rng(7);
    for (let i = 0; i < 12 && !s.seekers.some((w) => w.trade === 'cocina'); i++)
      stepWorkers(s, rng, []);
    const cook = s.seekers.find((w) => w.trade === 'cocina')!;
    expect(cook).toBeDefined();
    // Contratar a otro oficio no lo quita; a uno de la cocina, sí.
    s.seekers.push({ ...structuredClone(cook), id: 'otro', trade: 'salon' });
    s = reduce(s, { type: 'hireWorker', id: 'otro' });
    expect(s.ad?.trade).toBe('cocina');
    s = reduce(s, { type: 'hireWorker', id: cook.id });
    expect(s.ad).toBeUndefined();
    // Y con la X, también.
    s = reduce(s, { type: 'ad', trade: 'bodega' });
    expect(reduce(s, { type: 'ad', trade: null }).ad).toBeUndefined();
  });

  it('quien se queda sin sala tras una obra busca sitio en otra', () => {
    const s = newGame('obra');
    s.building.rooms = s.building.rooms.filter((r) => r.type !== 'cocina');
    tidyJobs(s);
    // La cocinera se va al salón, que tiene puestos libres.
    expect(village(s, 'cocinera').room).toBe(roomOf(s, 'salon').id);
  });

  it('trabajando se coge maña', () => {
    const s = newGame('maña');
    const w = village(s, 'mozo');
    const events: { t: string }[] = [];
    // En su oficio suma dos por noche.
    for (let i = 0; i < (w.skill * SKILL_XP) / 2; i++) stepWorkers(s, new Rng(i), events);
    expect(w.skill).toBe(4);
    expect(events.some((e) => tx(e.t).includes('Maña 4'))).toBe(true);
  });

  it('desde el día 30 viene gente a pedir trabajo', () => {
    const s = libre('piden');
    // Con mucha gente en el salón, alguno acaba pidiendo trabajo.
    for (let i = 0; i < 10 && !s.seekers.length; i++) stepWorkers(s, new Rng(i), [], 12);
    expect(s.seekers).toHaveLength(1);
    const w = s.seekers[0]!;
    expect(w.skill).toBeGreaterThanOrEqual(2);
    expect(w.salary).toBe(3 + w.skill);
  });
});

describe('vuelta al trabajo tras caer herido', () => {
  it('al curarse vuelve a su sala o a la guardia; si ya no hay sitio, se avisa', () => {
    const s = newGame('vuelta');
    const cocina = roomOf(s, 'cocina');
    const [a, b] = s.heroes;
    a!.status = 'herido';
    a!.days = 1;
    a!.jobBefore = cocina.id;
    // La guardia, solo al estar sano (50 %): esta noche lo pasa.
    b!.hp = 0.48;
    b!.guardBefore = true;
    const t = endDay(s);
    expect(t.heroes.find((h) => h.id === a!.id)!.job).toBe(cocina.id);
    expect(t.heroes.find((h) => h.id === b!.id)!.guard).toBe(true);
    // Con la cocina llena (su cocinero y otro héroe), no vuelve y se cuenta.
    const full = newGame('llena');
    const k = roomOf(full, 'cocina');
    const [c, e] = full.heroes;
    expect(full.workers.filter((w) => w.room === k.id).length + 1).toBe(slotsOf(k));
    c!.job = k.id;
    e!.status = 'herido';
    e!.days = 1;
    e!.jobBefore = k.id;
    const u = endDay(full);
    expect(u.heroes.find((h) => h.id === e!.id)!.job).toBeUndefined();
    expect(u.dawn.some((x) => tx(x.t).includes(e!.name) && /no puede volver/.test(tx(x.t)))).toBe(
      true,
    );
  });
});
