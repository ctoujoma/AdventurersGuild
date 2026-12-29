/**
 * Peleas de referencia, por versión del motor: lo que dan jefes, asaltos y el ladrón con semillas
 * fijas, grabado en `fixtures/peleas-v<N>.json` (la pelea, las órdenes y un resumen del registro).
 * Los informes guardan la pelea para repetirla (CB10), así que:
 *
 * - cada versión congelada (`motor/vN/`) repite sus peleas de jefe (las que se guardan) y da
 *   exactamente lo grabado con ella, siempre;
 * - el motor en uso (`ENGINE`) da lo grabado en su fichero: jefes, asaltos y el ladrón.
 *
 * Se graba y se prueba con Beta encendida (las peleas nuevas, con el motor en uso). Los asaltos de
 * las versiones congeladas se juegan con su copia (`motor/v1/assault.ts`, la de Beta apagada).
 *
 * Una versión congelada no se vuelve a grabar. Para cambiar reglas: sube `ENGINE`
 * (`motor/version.ts`), cambia el motor y graba las de la versión nueva:
 * `GRABAR_PELEAS=1 npx vitest run src/core/peleas.test.ts` y luego
 * `npx prettier --write src/core/fixtures/peleas-v<N>.json`.
 */
import { describe, expect, it } from 'vitest';
import type { BossKind } from '../data/bosses';
import {
  Assault,
  YARD,
  assaultSetup,
  newAssault,
  raidLog,
  simulate,
  type AssaultRun,
  type AssaultSetup,
  type RaidOrder,
} from './assault';
import { RANGOS_ANTES, RANKS, WORKER_HP } from './balance';
import {
  Combat,
  heroUnit,
  questFoes,
  runCombat,
  setupCombat,
  type CombatEvent,
  type CombatSetup,
  type HeroChoices,
  type Order,
} from './combat';
import { newGame } from './game';
import {
  ENGINE,
  FROZEN_VERSIONS,
  engineFor,
  engineOf,
  replayCombat,
  type CombatRun,
} from './motor';
import { engineNuevo, setBeta } from './motor/beta';
import * as v1 from './motor/v1/combat';
import { Assault as AssaultV1 } from './motor/v1/assault';
import { parseSave } from '../platform/storage';
import { generateHero } from './generate';
import { thiefDuel } from './incidents';
import {
  SAVE_VERSION,
  type Duel,
  type Facilities,
  type GameState,
  type Hero,
  type RaidEntry,
  type RaidStep,
  type Report,
} from './model';
import type { ClassId } from './party';
import { Rng, hashString } from './rng';

declare const process: { env: Record<string, string | undefined> };

// Las peleas nuevas, con el motor en uso.
setBeta(true);

// ---------- Resumen del registro ----------

/** JSON con las claves ordenadas (el orden en que se escriben no cuenta). */
function canon(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`;
  if (v && typeof v === 'object')
    return `{${Object.entries(v)
      .filter(([, x]) => x !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, x]) => `${JSON.stringify(k)}:${canon(x)}`)
      .join(',')}}`;
  return JSON.stringify(v ?? null);
}

/**
 * Lo que solo sirve al visor no cuenta: a quién va un especial (`to` en `skill`, R3 parte 4) no
 * cambia la pelea.
 */
const sinVisor = (e: unknown): unknown => {
  if (e && typeof e === 'object' && (e as { kind?: string }).kind === 'skill') {
    const rest = { ...(e as Record<string, unknown>) };
    delete rest.to;
    return rest;
  }
  return e;
};

const digest = (log: readonly unknown[]) => ({
  n: log.length,
  hash: hashString(canon(log.map(sinVisor))).toString(16),
});

// ---------- Los registros de antes ----------

/**
 * Los jefes se grabaron con el registro de antes del registro común (`CombatEvent` viejo): el de
 * ahora, pasado al formato viejo, tiene que dar exactamente lo grabado. Los asaltos se graban ya
 * con el de ahora; el formato viejo (`RaidStep`) sirve para ver que los informes viejos se leen.
 */
function oldCombatEvent(e: CombatEvent): unknown {
  const { step } = e;
  switch (e.kind) {
    case 'hit':
      return { step, kind: e.crit ? 'crit' : 'hit', from: e.from, to: e.to, amount: e.amount };
    case 'heal':
      return { step, kind: 'heal', from: e.from, to: e.to, amount: e.amount };
    case 'down':
      return { step, kind: 'down', from: e.from, to: e.to };
    case 'skill':
      return { step, kind: 'skill', from: e.from, skill: e.skill };
    case 'special':
      return { step, kind: 'special', from: e.from, amount: e.covered ? 1 : 0 };
    default:
      return { step, kind: e.kind, from: e.from };
  }
}

const isBandit = (id: string) => /^b\d+$/.test(id);

/** El registro de un asalto como se apuntaba antes (`RaidStep`). */
function oldSteps(log: readonly RaidEntry[]): RaidStep[] {
  const gold = new Map<string, number>();
  return log.flatMap((e): RaidStep[] => {
    const { t } = e;
    switch (e.kind) {
      case 'hit':
        return [
          { t, k: 'hit', from: e.from, id: e.to, amount: e.dealt, crit: e.crit || undefined },
        ];
      case 'heal':
        return [{ t, k: 'heal', from: e.from, id: e.to, amount: e.dealt }];
      case 'skill':
        return [{ t, k: 'skill', id: e.from, skill: e.skill }];
      case 'chance':
        return [{ t, k: 'chance', id: e.from }];
      case 'down':
        return [
          isBandit(e.to)
            ? { t, k: 'down', id: e.to, gold: gold.get(e.to) ?? 0 }
            : { t, k: 'fall', id: e.to },
        ];
      case 'warn':
      case 'cover':
      case 'special':
        return [];
      case 'loot':
        gold.set(e.id, e.gold);
        return [{ t, k: 'loot', id: e.id, gold: e.gold }];
      default: {
        const { kind, ...rest } = e;
        return [{ ...rest, k: kind } as RaidStep];
      }
    }
  });
}

// ---------- Jefes ----------

/**
 * Habilidades a mano: el primero en cuanto la tiene; el segundo solo la primera vez (luego sale
 * sola al rato, `AUTO_SKILL`); los demás, uno de cada tres pasos.
 */
function skills(
  us: readonly { id: string; charge?: number }[],
  step: number,
  order: (who: string) => boolean,
): void {
  us.forEach((u, i) => {
    if (u.charge !== 0) return;
    if (i === 0 || (i > 1 && step % 3 === 0)) order(u.id);
    else if (i === 1 && !once.has(u.id) && order(u.id)) once.add(u.id);
  });
}
const once = new Set<string>();

interface Player {
  target?: boolean;
  skill?: boolean;
  /** Las de la v1 (cubrirse y el rombo de crítico): solo en sus peleas congeladas. */
  cover?: boolean;
  crit?: boolean;
  /** Desde T3.2 (v2): responde a la intención que su respuesta para, un rato después del aviso. */
  respond?: boolean;
}

/**
 * Responde con el primero que puede parar la intención que hay, ocho pasos tras el último aviso
 * (`intent`); y de vez en cuando sin nada que parar (no vale, salvo las que van sin intención).
 */
function respond(
  us: readonly { id: string }[],
  step: number,
  last: number,
  choices: ((id: string) => HeroChoices) | undefined,
  order: (who: string) => boolean,
): void {
  if (!choices) return;
  for (const u of us) {
    const r = choices(u.id).respuesta;
    if (!r?.ready) continue;
    if ((last >= 0 && step - last >= 8 && r.para.length) || step % 61 === 0) {
      order(u.id);
      return;
    }
  }
}

/** Arma una pelea con un motor (`orders`: las de una ya jugada; `auto`: sin jugador). */
type Make = (setup: CombatSetup, orders: readonly Order[], auto: boolean) => CombatRun;

/** El motor en uso, tal cual (`core/combat.ts`). */
const current: Make = (setup, orders, auto) => new Combat(setup, orders, auto);

/** Un jugador de prueba que da órdenes de cada tipo a su ritmo (siempre igual). */
function playCombat(setup: CombatSetup, p: Player, make: Make): CombatRun {
  once.clear();
  const c = make(setup, [], false);
  let k = 0;
  while (!c.result) {
    const hs = c.heroes().filter((u) => u.hp > 0);
    const fs = c.foes().filter((u) => u.hp > 0);
    if (p.target && c.step % 23 === 7 && hs.length && fs.length) {
      c.order({ who: hs[k % hs.length]!.id, kind: 'target', to: fs[(k + 1) % fs.length]!.id });
      k++;
    }
    if (p.skill) skills(hs, c.step, (who) => c.order({ who, kind: 'skill' }));
    if (p.cover && hs[0]) {
      let warn = -1;
      for (const e of c.events) if (e.kind === 'warn') warn = e.step;
      // A tiempo, ocho pasos tras el aviso; y de vez en cuando antes de tiempo (no vale).
      if ((warn >= 0 && c.step - warn === 8) || c.step % 50 === 0)
        c.order({ who: hs[hs.length - 1]!.id, kind: 'cover' });
    }
    if (p.crit)
      for (const u of hs)
        if (u.critOpen && !u.critTaken && c.step % 2 === 0) c.order({ who: u.id, kind: 'crit' });
    if (p.respond) {
      let last = -1;
      for (const e of c.events) if (e.kind === 'intent') last = e.step;
      respond(hs, c.step, last, c.choices?.bind(c), (who) => c.order({ who, kind: 'respond' }));
    }
    c.tick();
  }
  return c;
}

const combatSummary = (c: CombatRun) => ({
  result: c.result && noHp(c.result),
  hp: c.units.map((u) => u.hp),
  events: digest(c.events.map(oldCombatEvent)),
});

interface CombatCase {
  name: string;
  setup: CombatSetup;
  /** auto: sin jugador (como `runCombat` sin órdenes); idle: con jugador que no toca nada. */
  mode: 'auto' | 'idle' | 'player';
  player?: Player;
  expect: ReturnType<typeof combatSummary> & { orders: Order[] };
}

// ---------- Asaltos ----------

interface RaidPlayer {
  move?: boolean;
  target?: boolean;
  skill?: boolean;
  crit?: boolean;
  cover?: boolean;
  respond?: boolean;
}

function playAssault(setup: AssaultSetup, state: number, p: RaidPlayer): AssaultRun {
  once.clear();
  const a = newAssault(setup, new Rng(state));
  while (!a.result) {
    const ds = a.defs().filter((d) => !d.down && !d.worker);
    if (p.move && ds.length) {
      if (a.step === 15) a.order({ kind: 'move', who: ds.at(-1)!.id, to: setup.route[1] ?? YARD });
      if (a.step === 300) a.order({ kind: 'move', who: ds[0]!.id, to: YARD });
      if (a.step === 420) a.order({ kind: 'move', who: ds.at(-1)!.id, to: setup.route.at(-1)! });
    }
    if (p.target && a.step % 17 === 3)
      for (const d of ds) {
        const foes = a
          .bands()
          .filter((b) => !b.down && !b.gone && !b.to && !d.to && b.node === d.node);
        if (foes.length > 1) a.order({ kind: 'target', who: d.id, to: foes.at(-1)!.id });
      }
    if (p.skill) skills(ds, a.step, (who) => a.order({ kind: 'skill', who }));
    if (p.cover && ds[0]) {
      let warn = -1;
      for (const e of a.log) if (e.kind === 'warn') warn = Math.round(e.t / 0.1);
      // A tiempo, ocho pasos tras el aviso del cabecilla.
      if (warn >= 0 && a.step - warn === 8) a.order({ kind: 'cover', who: ds[0].id });
    }
    if (p.crit)
      for (const d of ds)
        if (d.critOpen && !d.critTaken && a.step % 2 === 0) a.order({ kind: 'crit', who: d.id });
    if (p.respond) {
      let last = -1;
      for (const e of a.log) if (e.kind === 'intent') last = Math.round(e.t / 0.1);
      respond(ds, a.step, last, a.choices?.bind(a), (who) => a.order({ kind: 'respond', who }));
    }
    a.tick();
  }
  return a;
}

const assaultSummary = (a: AssaultRun) => {
  const { plan, ...rest } = a.result!;
  return {
    result: noHp(rest),
    end: plan.end,
    start: plan.start,
    hp: plan.hp,
    route: plan.route,
    log: digest(plan.log!),
    left: a.units.map((u) => [u.id, u.hp, u.node]),
  };
};

/** El montaje tal cual se graba: el grafo como lista y la vida infinita como texto. */
type SavedSetup = Omit<AssaultSetup, 'graph'> & {
  graph: [string, { to: string; dur: number }[]][];
};

const saveSetup = (s: AssaultSetup): SavedSetup => ({ ...s, graph: [...s.graph] });
const loadSetup = (s: SavedSetup): AssaultSetup => ({ ...s, graph: new Map(s.graph) });

interface AssaultCase {
  name: string;
  setup: SavedSetup;
  /** Estado del generador al acabar de montar el asalto (sigue la misma secuencia). */
  rng: number;
  player?: RaidPlayer;
  expect: ReturnType<typeof assaultSummary> & { orders: RaidOrder[] };
}

// ---------- El ladrón ----------

interface DuelCase {
  name: string;
  hero: Hero;
  fac: Facilities;
  rep: number;
  seed: string;
  at: number;
  expect: Duel | null;
}

/** Las grabadas llevan la fama con la curva de antes: aquí, la de su mismo rango con la de ahora. */
const famaDe = (rep: number) => RANKS[RANGOS_ANTES.filter((at) => rep >= at).length - 1]!.at;

const duelOf = (d: Omit<DuelCase, 'expect'>) =>
  thiefDuel(
    { heroes: [d.hero], fac: d.fac, rep: famaDe(d.rep) } as unknown as GameState,
    d.hero.id,
    d.seed,
    d.at,
  );

// ---------- Lo grabado ----------

interface Fixtures {
  combats: CombatCase[];
  assaults: AssaultCase[];
  duels: DuelCase[];
}

/** En el fichero, cada montaje va una vez y los casos lo nombran (por su semilla o su nombre). */
interface Saved {
  combatSetups: Record<string, CombatSetup>;
  assaultSetups: Record<string, SavedSetup>;
  combats: (Omit<CombatCase, 'setup'> & { setup: string })[];
  assaults: (Omit<AssaultCase, 'setup'> & { setup: string })[];
  duels: DuelCase[];
}

const keyOf = (name: string) => name.replace(/ \(.*\)$/, '');

function pack(fx: Fixtures): Saved {
  const combatSetups: Saved['combatSetups'] = {};
  const assaultSetups: Saved['assaultSetups'] = {};
  return {
    combatSetups,
    assaultSetups,
    combats: fx.combats.map((c) => {
      combatSetups[c.setup.seed] = c.setup;
      return { ...c, setup: c.setup.seed };
    }),
    assaults: fx.assaults.map((a) => {
      assaultSetups[keyOf(a.name)] = a.setup;
      return { ...a, setup: keyOf(a.name) };
    }),
    duels: fx.duels,
  };
}

const unpack = (s: Saved): Fixtures => ({
  combats: s.combats.map((c) => ({ ...c, setup: s.combatSetups[c.setup]! })),
  assaults: s.assaults.map((a) => ({ ...a, setup: s.assaultSetups[a.setup]! })),
  duels: s.duels,
});

const FIXTURES = new URL('./fixtures/', import.meta.url);
const fileOf = (v: number) => new URL(`peleas-v${v}.json`, FIXTURES);

async function fs(): Promise<{
  readFileSync(p: URL, enc: 'utf8'): string;
  writeFileSync(p: URL, s: string): void;
}> {
  return import(/* @vite-ignore */ ['node', 'fs'].join(':'));
}

const INF = '∞';
const reviver = (_k: string, v: unknown) => (v === INF ? Infinity : v);
const replacer = (_k: string, v: unknown) => (v === Infinity ? INF : v);

// ---------- Cómo se arman (solo para grabar) ----------

function hero(seed: string, cls: ClassId, rank: number): Hero {
  return generateHero(new Rng(seed), `h-${seed}`, { rank, tab: rank + 1, cls });
}

function combatCases(): Omit<CombatCase, 'expect'>[] {
  const parties: [string, ClassId[], number][] = [
    ['pareja', ['guerrero', 'mago'], 0],
    ['trio', ['picaro', 'clerigo', 'explorador'], 1],
    ['cuatro', ['guerrero', 'clerigo', 'mago', 'explorador'], 2],
    ['cinco', ['guerrero', 'picaro', 'mago', 'clerigo', 'explorador'], 3],
    ['solo', ['picaro'], 1],
  ];
  const fights: [BossKind, number, number][] = [
    ['bestia', 12, 2],
    ['ahogado', 16, 2],
    ['reina', 14, 3],
    ['dragona', 22, 3],
    ['sierpe', 9, 1],
  ];
  const players: [string, CombatCase['mode'], Player?][] = [
    ['auto', 'auto'],
    ['idle', 'idle'],
    ['todo', 'player', { target: true, skill: true, respond: true }],
    ['blanco', 'player', { target: true }],
    ['habilidad', 'player', { skill: true }],
    ['responder', 'player', { respond: true }],
  ];
  const out: Omit<CombatCase, 'expect'>[] = [];
  parties.forEach(([pname, classes, rank], i) => {
    const heroes = classes.map((c, j) => heroUnit(hero(`${pname}-${j}`, c, rank)));
    for (let f = 0; f < 2; f++) {
      const [boss, diff, n] = fights[(i + f * 2) % fights.length]!;
      const foes = questFoes(
        boss,
        Array.from({ length: n }, () => ({ diff })),
      );
      const setup = setupCombat(`ref-${pname}-${boss}`, boss, heroes, foes);
      for (const [mname, mode, player] of players)
        out.push({ name: `${pname} contra ${boss} (${mname})`, setup, mode, player });
    }
  });
  return out;
}

function assaultCases(): Omit<AssaultCase, 'expect'>[] {
  const out: Omit<AssaultCase, 'expect'>[] = [];
  const build = (
    name: string,
    strength: number,
    tune: (s: GameState) => void,
    edit?: (a: AssaultSetup) => void,
  ) => {
    const s = newGame(`asalto-${name}`);
    tune(s);
    const rng = new Rng(`ref-${name}`);
    const setup = assaultSetup(s, strength, rng);
    edit?.(setup);
    const players: [string, RaidPlayer?][] = [
      ['solos', undefined],
      ['todo', { move: true, target: true, skill: true, respond: true }],
      ['responder', { respond: true }],
      ['mover', { move: true }],
      ['blanco y habilidad', { target: true, skill: true }],
    ];
    for (const [pname, player] of setup.defenders.length ? players : players.slice(0, 1))
      out.push({ name: `${name} (${pname})`, setup: saveSetup(setup), rng: rng.save(), player });
  };
  const add = (s: GameState, cls: ClassId, rank: number, k: number) => {
    const h = hero(`casa-${s.seed}-${k}`, cls, rank);
    s.heroes.push(h);
    return h;
  };
  build('casa vacia', 20, (s) => {
    s.heroes = [];
    s.gold = 300;
  });
  build('durmiendo', 18, (s) => {
    s.gold = 500;
  });
  build('guardia en la puerta', 14, (s) => {
    for (const h of s.heroes) h.guard = true;
  });
  build('guardia en la camara', 24, (s) => {
    const h = add(s, 'guerrero', 2, 1);
    h.guard = true;
    h.post = 'tesoro';
    s.heroes[0]!.guard = true;
    s.gold = 800;
  });
  build('perro y clases', 30, (s) => {
    s.custom = { ...s.custom!, dog: true };
    add(s, 'clerigo', 2, 1);
    add(s, 'mago', 2, 2);
    add(s, 'picaro', 2, 3);
    s.gold = 1200;
  });
  build('guardia con clerigo y mago', 22, (s) => {
    for (const h of s.heroes) h.guard = undefined;
    const a = add(s, 'clerigo', 2, 1);
    const b = add(s, 'mago', 2, 2);
    a.guard = true;
    b.guard = true;
    s.gold = 900;
  });
  build(
    'banda grande y trabajador',
    36,
    (s) => {
      add(s, 'explorador', 3, 1);
      add(s, 'guerrero', 3, 2);
      s.heroes[1]!.guard = true;
      s.gold = 2000;
    },
    (a) => {
      a.defenders.push({
        id: 'w-ref',
        power: 2 + 5 / 3,
        hp: WORKER_HP,
        every: 1.6,
        at: a.route[1] ?? a.route[0]!,
        worker: true,
        wake: Infinity,
      });
    },
  );
  return out;
}

function duelCases(): Omit<DuelCase, 'expect'>[] {
  const fac = newGame('ladron').fac;
  const classes: ClassId[] = ['guerrero', 'picaro', 'mago', 'clerigo', 'explorador'];
  const out: Omit<DuelCase, 'expect'>[] = [];
  classes.forEach((cls, i) => {
    for (const rep of [0, 120, 600]) {
      const h = hero(`ladron-${cls}-${rep}`, cls, Math.min(3, i));
      out.push({
        name: `${cls} con ${rep} de fama`,
        hero: h,
        fac,
        rep,
        seed: `ref-${i}-${rep}`,
        at: 100 + i,
      });
    }
  });
  return out;
}

// ---------- Jugarlas ----------

function playCombatCase(cc: Omit<CombatCase, 'expect'>, make: Make = current): CombatRun {
  if (cc.mode === 'auto') {
    const c = make(cc.setup, [], true);
    c.run();
    return c;
  }
  if (cc.mode === 'idle') {
    const c = make(cc.setup, [], false);
    c.run();
    return c;
  }
  return playCombat(cc.setup, cc.player!, make);
}

function playAssaultCase(ac: Omit<AssaultCase, 'expect'>): AssaultRun {
  const setup = loadSetup(ac.setup);
  if (!ac.player) {
    const a = newAssault(setup, new Rng(ac.rng));
    a.run();
    return a;
  }
  return playAssault(setup, ac.rng, ac.player);
}

async function record(): Promise<void> {
  const fx: Fixtures = {
    combats: combatCases().map((cc) => {
      const c = playCombatCase(cc);
      return { ...cc, expect: { ...combatSummary(c), orders: c.orders } };
    }),
    assaults: assaultCases().map((ac) => {
      const a = playAssaultCase(ac);
      return { ...ac, expect: { ...assaultSummary(a), orders: a.orders } };
    }),
    duels: duelCases().map((d) => ({ ...d, expect: duelOf(d) })),
  };
  (await fs()).writeFileSync(fileOf(ENGINE), `${JSON.stringify(pack(fx), replacer)}\n`);
}

// ---------- Los tests ----------

const RECORD = !!process.env.GRABAR_PELEAS;
if (RECORD && FROZEN_VERSIONS.includes(ENGINE))
  throw new Error(`El motor v${ENGINE} está congelado: sube ENGINE antes de grabar peleas nuevas.`);
if (RECORD) await record();
const load = async (v: number) =>
  unpack(JSON.parse((await fs()).readFileSync(fileOf(v), 'utf8'), reviver) as Saved);
/** Las del motor en uso. */
const fx = await load(ENGINE);
/** Las de cada versión congelada. */
const frozen = await Promise.all(FROZEN_VERSIONS.map(async (v) => [v, await load(v)] as const));

/** Lo mismo que se grabó, pasado por el JSON (sin `undefined`, con `Infinity`). */
const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v, replacer), reviver) as T;
/**
 * La vida con la que acaba cada héroe (`hp`, para guardarla: `core/health.ts`) sale de la misma
 * pelea; las grabadas no la traen, así que no se compara (la pelea sí, entera).
 */
function noHp<T extends { hp?: unknown }>(r: T): Omit<T, 'hp'> {
  const rest = { ...r };
  delete rest.hp;
  return rest;
}

describe(`peleas de referencia: jefes (motor en uso, v${ENGINE})`, () => {
  it('hay de todo: sin jugador, con jugador quieto y con cada tipo de orden', () => {
    expect(fx.combats.length).toBeGreaterThanOrEqual(60);
    const kinds = new Set(fx.combats.flatMap((c) => c.expect.orders.map((o) => o.kind)));
    expect([...kinds].sort()).toEqual(['respond', 'skill', 'target']);
    expect(fx.combats.some((c) => c.expect.result!.won)).toBe(true);
    expect(fx.combats.some((c) => !c.expect.result!.won)).toBe(true);
  });

  it.each(fx.combats.map((c) => [c.name, c] as const))('%s', (_, cc) => {
    const { orders, ...want } = cc.expect;
    // Jugada en directo, sale igual y da las mismas órdenes.
    const live = playCombatCase(cc);
    expect(plain({ ...combatSummary(live), orders: live.orders })).toEqual(cc.expect);
    if (cc.mode === 'auto') expect(plain(noHp(runCombat(cc.setup)))).toEqual(want.result);
    if (cc.mode !== 'player') return;
    // Repetida con las órdenes guardadas (como un informe), también.
    const again = new Combat(cc.setup, orders, false);
    again.run();
    expect(plain(combatSummary(again))).toEqual(want);
    expect(plain(noHp(runCombat(cc.setup, orders)))).toEqual(want.result);
  });
});

describe('peleas de referencia: asaltos', () => {
  it('hay de todo: sin órdenes y con cada tipo de orden', () => {
    expect(fx.assaults.length).toBeGreaterThanOrEqual(30);
    const kinds = new Set(fx.assaults.flatMap((c) => c.expect.orders.map((o) => o.kind)));
    expect([...kinds].sort()).toEqual(['move', 'respond', 'skill', 'target']);
    expect(fx.assaults.some((c) => c.expect.result.escaped === 0)).toBe(true);
    expect(fx.assaults.some((c) => c.expect.result.stolen > 0)).toBe(true);
  });

  it.each(fx.assaults.map((c) => [c.name, c] as const))('%s', (_, ac) => {
    const { orders, ...want } = ac.expect;
    const live = playAssaultCase(ac);
    expect(plain({ ...assaultSummary(live), orders: live.orders })).toEqual(ac.expect);
    // Repetido con las órdenes guardadas, igual.
    const again = newAssault(loadSetup(ac.setup), new Rng(ac.rng), orders);
    again.run();
    expect(plain(assaultSummary(again))).toEqual(want);
    const r = simulate(loadSetup(ac.setup), new Rng(ac.rng), orders);
    expect(digest(r.plan.log!)).toEqual(want.log);
    // Un informe viejo (con `steps`) se lee igual que el de ahora.
    const old = raidLog({ steps: oldSteps(r.plan.log!) });
    expect(plain(oldSteps(old))).toEqual(plain(oldSteps(r.plan.log!)));
    // (el formato viejo no tenía el aviso del cabecilla)
    const theirs = r.plan.log!.filter((e) => !['warn', 'cover', 'special'].includes(e.kind));
    expect(old.map((e) => e.kind)).toEqual(theirs.map((e) => e.kind));
  });
});

describe('peleas de referencia: el ladrón', () => {
  it('unas las gana y otras no', () => {
    expect(fx.duels.some((d) => d.expect?.won)).toBe(true);
    expect(fx.duels.some((d) => d.expect && !d.expect.won)).toBe(true);
  });

  it.each(fx.duels.map((d) => [d.name, d] as const))('%s', (_, d) => {
    expect(plain(duelOf(d))).toEqual(d.expect);
  });
});

for (const [v, vx] of frozen)
  describe(`peleas de referencia: asaltos (motor v${v}, congelado)`, () => {
    it.each(vx.assaults.map((c) => [c.name, c] as const))('%s', (_, ac) => {
      const { orders, ...want } = ac.expect;
      // Sin versión en el montaje (como los de Beta apagada), con la copia congelada.
      expect(ac.setup.engine ?? 1).toBe(v);
      const live = playAssaultCase(ac);
      expect(live).toBeInstanceOf(AssaultV1);
      expect(plain({ ...assaultSummary(live), orders: live.orders })).toEqual(ac.expect);
      const r = simulate(loadSetup(ac.setup), new Rng(ac.rng), orders);
      expect(digest(r.plan.log!)).toEqual(want.log);
    });
  });

for (const [v, vx] of frozen)
  describe(`peleas de referencia: jefes (motor v${v}, congelado)`, () => {
    const make: Make = (setup, orders, auto) => engineOf(v).combat(setup, orders, auto);

    it.each(vx.combats.map((c) => [c.name, c] as const))('%s', (_, cc) => {
      const { orders, ...want } = cc.expect;
      // Jugada en directo con la copia congelada, sale igual y da las mismas órdenes.
      const live = playCombatCase(cc, make);
      expect(plain({ ...combatSummary(live), orders: live.orders })).toEqual(cc.expect);
      // Repetida como un informe (con sus órdenes; las de sin jugador, solas), también.
      const again = make(cc.setup, orders, cc.mode === 'auto');
      again.run();
      expect(plain(combatSummary(again))).toEqual(want);
    });
  });

for (const [v, vx] of frozen)
  describe(`peleas de referencia: el ladrón (motor v${v}, Beta apagada)`, () => {
    // El duelo no se guarda para repetirlo, pero los nuevos sin Beta se juegan como siempre.
    it.each(vx.duels.map((d) => [d.name, d] as const))('%s', (_, d) => {
      setBeta(false);
      try {
        expect(plain(duelOf(d))).toEqual(d.expect);
      } finally {
        setBeta(true);
      }
    });
  });

describe('versión del motor de las peleas guardadas', () => {
  const v1fx = frozen.find(([v]) => v === 1)![1];
  const played = v1fx.combats.find((c) => c.mode === 'player' && c.expect.orders.length > 3)!;
  const auto = v1fx.combats.find((c) => c.mode === 'auto')!;

  it('una pelea guardada sin versión se repite con la v1 congelada', () => {
    expect(played.setup.engine).toBeUndefined();
    expect(engineOf(undefined)).toBe(engineOf(1));
    expect(engineFor(played.setup)).toBe(engineOf(1));
    expect(engineFor(played.setup).version).toBe(1);
    expect(engineFor(played.setup).combat(played.setup)).toBeInstanceOf(v1.Combat);
    const { orders, result } = played.expect;
    expect(plain(noHp(replayCombat(played.setup, orders)))).toEqual(result);
    expect(plain(noHp(replayCombat(auto.setup)))).toEqual(auto.expect.result);
  });

  it('las peleas nuevas llevan la versión en uso; una sin copia congelada, el motor en uso', () => {
    const setup = setupCombat('nueva', played.setup.boss, [], []);
    expect(setup.engine).toBe(ENGINE);
    expect(engineFor(setup).version).toBe(ENGINE);
    expect(engineOf(ENGINE + 1).combat(played.setup)).toBeInstanceOf(Combat);
  });

  it('con Beta apagada, las peleas nuevas se montan con la v1 (y el asalto, con su copia)', () => {
    setBeta(false);
    try {
      expect(engineNuevo()).toBe(1);
      const setup = setupCombat('nueva', played.setup.boss, [], []);
      expect(setup.engine).toBe(1);
      expect(engineFor(setup).combat(setup)).toBeInstanceOf(v1.Combat);
      const s = newGame('beta-apagada');
      const rng = new Rng('asalto');
      const raid = assaultSetup(s, 20, rng);
      expect(raid.engine).toBeUndefined();
      expect(newAssault(raid, rng)).toBeInstanceOf(AssaultV1);
    } finally {
      setBeta(true);
    }
    const raid = assaultSetup(newGame('beta'), 20, new Rng('asalto'));
    expect(raid.engine).toBe(ENGINE);
    expect(newAssault(raid, new Rng('x'))).toBeInstanceOf(Assault);
  });

  it('una partida vieja (7, sin versión) se convierte y repite sus peleas igual', () => {
    const s = newGame('partida-vieja');
    const fight = (cc: CombatCase): NonNullable<Report['fight']> => ({
      boss: cc.setup.boss,
      place: 'aldea',
      won: cc.expect.result!.won,
      heroes: [],
      sim: {
        setup: cc.setup,
        orders: cc.mode === 'auto' ? [] : cc.expect.orders,
        ...(cc.mode === 'auto' ? { auto: true } : {}),
      },
    });
    const report = (id: string, extra: Partial<Report>): Report => ({
      id,
      day: 1,
      title: id,
      heroIds: [],
      who: '',
      outcome: 'Éxito',
      body: [],
      chips: [],
      read: true,
      ...extra,
    });
    s.reports = [
      report('jefe', { fight: fight(played) }),
      report('expedicion', { exp: { log: [{ h: 1, k: 'pelea', t: '', fight: fight(auto) }] } }),
    ];
    const ac = fx.assaults[0]!;
    const plan = simulate(loadSetup(ac.setup), new Rng(ac.rng), ac.expect.orders).plan;
    delete plan.engine;
    s.lastRaid = {
      day: 1,
      band: '',
      bandits: 0,
      defenders: [],
      won: true,
      hurt: [],
      stolen: 0,
      plan,
    };
    const raw = JSON.stringify({ ...s, version: 7 }, replacer);
    expect(raw).not.toContain('"engine"');

    const got = parseSave(raw)!;
    expect(got.version).toBe(SAVE_VERSION);
    expect(got.lastRaid!.plan!.engine).toBe(1);
    const sims = [got.reports[0]!.fight!.sim!, got.reports[1]!.exp!.log[0]!.fight!.sim!];
    sims.forEach((sim, i) => {
      const cc = [played, auto][i]!;
      expect(sim.setup.engine).toBe(1);
      // Como la repite «Ver la pelea»: el motor de su versión, con sus órdenes.
      const c = engineFor(sim.setup).combat(sim.setup, sim.orders, !!sim.auto);
      c.run();
      const { result, hp, events } = cc.expect;
      expect(plain(combatSummary(c))).toEqual({ result, hp, events });
    });
  });
});
