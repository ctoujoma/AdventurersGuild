/** «Rescatar al cronista»: el aviso, la carta, el éxito, el fracaso y, sin Beta, nada. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CHAINS, CRONISTA } from '../data/chains';
import { PLACE_INFO } from '../data/places';
import { TIPS, nextTip } from '../ui/tips';
import { CRONISTA_VUELVE, DAY_SECONDS, RANKS } from './balance';
import { cartaPorAbrir } from './cartas';
import { activeChain, bossOf, offerChain } from './chains';
import { advanceCronista, esDelCronista, faltaCronista, offerCronista } from './cronista';
import { endDay, newGame, reduce } from './game';
import type { DawnEvent, GameState, Outcome, Report } from './model';
import { setBeta } from './motor/beta';
import { ponRoble, ritmo } from './roble';
import { Rng } from './rng';
import { tx } from '../textos';

/** Partida con la deuda pagada y El Roble en su sitio, a `nivel`. */
function partida(nivel = 1): GameState {
  const s = newGame('cronista');
  s.mode = 'libre';
  s.rep = RANKS[1]!.at;
  s.gold = 5000;
  s.building = ponRoble(s.building);
  sala(s).level = nivel;
  return s;
}
const sala = (s: GameState) => s.building.rooms.find((r) => r.type === 'roble')!;
const pasos = (s: GameState) => s.quests.filter(esDelCronista);

const informe = (outcome: Outcome): Report => ({
  id: 'r',
  day: 1,
  title: '',
  heroIds: [],
  who: 'Brom',
  outcome,
  body: [],
  chips: [],
  read: false,
});

/** Con la carta ya recibida. */
function conCarta(): GameState {
  const s = partida();
  offerCronista(s, new Rng('carta'), []);
  return s;
}

/** El grupo vuelve del paso que está en el tablón. */
function vuelve(s: GameState, outcome: Outcome) {
  const q = pasos(s)[0]!;
  s.quests = s.quests.filter((x) => x !== q);
  const r = informe(outcome);
  const events: DawnEvent[] = [];
  advanceCronista(s, new Rng('paso'), q, r, events);
  return { q, r, events };
}

beforeEach(() => setBeta(true));
afterEach(() => setBeta(false));

describe('rescatar al cronista', () => {
  it('al arreglar El Roble, el tío avisa de que hace falta un cronista', () => {
    let s = partida(0);
    s.tips = TIPS.filter((x) => x.id !== 'cronista').map((x) => x.id);
    expect(faltaCronista(s)).toBe(false);
    s = reduce(s, { type: 'works', steps: [{ type: 'upgradeRoom', id: sala(s).id }] });
    expect(sala(s).level).toBe(1);
    expect(nextTip(s)?.id).toBe('cronista');
    // Una vez: leída, no vuelve.
    expect(nextTip(reduce(s, { type: 'tip', id: 'cronista' }))?.id).not.toBe('cronista');
    // Con la obra a medias, todavía no.
    sala(s).works = { kind: 'build', nights: 1 };
    expect(faltaCronista(s)).toBe(false);
  });

  it('la carta la guardaba Fausto: sale al cerrar su nota, y no se repite al amanecer', () => {
    const s = reduce(partida(), { type: 'tip', id: 'cronista' });
    expect(pasos(s)).toHaveLength(1);
    expect(cartaPorAbrir(s) && tx(cartaPorAbrir(s)!.title)).toBe(tx(CRONISTA.name));
    expect(pasos(endDay(s))).toHaveLength(1);
    setBeta(false);
    expect(pasos(reduce(partida(), { type: 'tip', id: 'cronista' }))).toHaveLength(0);
  });

  it('al amanecer llega la carta y el primer paso, una sola vez', () => {
    expect(endDay(partida(0)).chains?.some((c) => c.id === CRONISTA.id) ?? false).toBe(false);
    let s = endDay(partida());
    expect(pasos(s).map((q) => q.chain!.step)).toEqual([0]);
    const carta = s.reports.find((r) => tx(r.title) === tx(CRONISTA.name))!;
    expect(tx(carta.heading)).toMatch(/Carta de Fray Ovidio/);
    expect(tx(carta.body[0]!)).toMatch(/^«Fausto: me dicen/);
    s = endDay(s);
    expect(pasos(s)).toHaveLength(1);
    expect(s.reports.filter((r) => tx(r.title) === tx(CRONISTA.name))).toHaveLength(1);
  });

  it('no espera a otra historia ni la frena', () => {
    const s = partida();
    s.rep = CHAINS[0]!.rep;
    offerCronista(s, new Rng('a'), []);
    expect(activeChain(s)).toBeNull();
    offerChain(s, new Rng('b'), []);
    expect(activeChain(s)?.id).toBe(CHAINS[0]!.id);
    expect(s.quests.filter((q) => q.chain)).toHaveLength(2);
  });

  it('rastro y rescate: si salen bien, el cronista se queda y El Roble investiga', () => {
    const s = conCarta();
    expect(ritmo(s)).toBe(0);
    expect(bossOf(vuelve(s, 'Éxito').q)).toBeUndefined();
    expect(s.roble?.cronista).toBeUndefined();
    const antes = { gold: s.gold, rep: s.rep, items: s.inventory.length };
    const { q, r, events } = vuelve(s, 'Éxito');
    expect(bossOf(q)).toBe('archivero');
    expect(s.roble!.cronista).toMatchObject({ name: 'Fray Ovidio', sex: 'm', skill: 6 });
    expect(ritmo(s)).toBeCloseTo(1.2);
    // Solo el cronista: ni oro, ni fama, ni legendario; y no entra en la nómina.
    expect({ gold: s.gold, rep: s.rep, items: s.inventory.length }).toEqual(antes);
    expect(s.workers.some((w) => w.name === 'Fray Ovidio')).toBe(false);
    expect(tx(r.body.at(-1)!)).toMatch(/ya está en El Roble/);
    expect(events.some((e) => e.big)).toBe(true);
    // Y se acabó: ni aviso ni más cartas.
    expect(faltaCronista(s)).toBe(false);
    expect(pasos(endDay(s))).toHaveLength(0);
  });

  it('si sale mal, el mismo paso vuelve a los pocos días, igual de difícil', () => {
    let s = conCarta();
    vuelve(s, 'Éxito');
    const { r } = vuelve(s, 'Fracaso');
    expect(tx(r.body.at(-1)!)).toContain(`${CRONISTA_VUELVE} días`);
    expect(s.roble?.cronista).toBeUndefined();
    for (let i = 1; i < CRONISTA_VUELVE; i++) {
      s = endDay(s);
      expect(pasos(s), `día ${i}`).toHaveLength(0);
    }
    s = endDay(s);
    expect(pasos(s).map((q) => q.chain!.step)).toEqual([1]);
    vuelve(s, 'Éxito');
    expect(s.roble?.cronista?.name).toBe('Fray Ovidio');
  });

  it('en la partida, el rescate se decide en la pelea contra el Archivero', () => {
    const s = conCarta();
    vuelve(s, 'Éxito');
    const q = pasos(s)[0]!;
    s.quests = s.quests.filter((x) => x !== q);
    const grupo = s.heroes.slice(0, 2);
    for (const h of grupo) Object.assign(h, { status: 'mision', days: 1 });
    s.missions.push({ id: 'm1', quest: q, heroIds: grupo.map((h) => h.id), daysLeft: 1 });
    s.clock = DAY_SECONDS / 2;
    const n = endDay(s);
    const f = n.reports.find((r) => r.fight?.boss === 'archivero')!.fight!;
    expect(!!n.roble?.cronista).toBe(f.won);
    const cs = n.chains!.find((c) => c.id === CRONISTA.id)!;
    expect(cs.status).toBe(f.won ? 'hecha' : 'activa');
    expect(cs.vuelve === undefined).toBe(f.won);
  });

  it('sin Beta no sale nada y la partida no cambia', () => {
    setBeta(false);
    const s = partida();
    const antes = structuredClone(s);
    const rng = new Rng('x');
    const dado = rng.save();
    const events: DawnEvent[] = [];
    offerCronista(s, rng, events);
    expect(s).toEqual(antes);
    expect(rng.save()).toEqual(dado);
    expect(events).toEqual([]);
    expect(faltaCronista(s)).toBe(false);
    expect(pasos(endDay(s))).toHaveLength(0);
  });

  it('sus lugares están en el mapa', () => {
    for (const st of CRONISTA.steps) expect(PLACE_INFO[st.place]).toBeDefined();
  });
});
