/**
 * Asalto v1, congelado: no tocar.
 *
 * Copia de la simulación del asalto de `core/assault.ts` tal como era en la v1 (antes de T1.1): la
 * pelea sala a sala (`Assault`) con el motor v1 (`motor/v1/fight.ts`). Con Beta apagada los
 * asaltos se juegan con esta copia y salen exactamente como antes (`core/assault.ts` elige por la
 * versión del montaje, `AssaultSetup.engine`). Los informes guardan el registro entero, así que
 * para verlos no hace falta: es para jugar los nuevos igual que antes. Las peleas de referencia de
 * la v1 (`core/peleas.test.ts`) lo comprueban. Las cifras de entonces van aquí dentro.
 */
import type { AssaultResult, AssaultSetup, RaidGraph } from '../../assault';
import type { RaidEntry, RaidHouse, RaidPlan } from '../../model';
import { Rng } from './rng';
import {
  ABILITIES,
  Fight,
  WARN,
  alive,
  type FightEvent,
  type FightOrder,
  type FightUnit,
  type OrderInput,
} from './fight';

const YARD = 'patio';
const OUT = 'fuera';
const BANDIT_EVERY = 1.4;
const LEADER_SPECIAL = 5;
const LOAD_TIME = 1.5;
const RAID_EXIT = 2;
const RAID_MAX_T = 150;
const RAID_STEP = 0.1;
const ENGINE = 1;

/** Lo que usa del generador (el de `core/rng.ts` tiene lo mismo y sigue la misma secuencia). */
type RngLike = Pick<Rng, 'next' | 'chance' | 'weighted'>;

/** Desde cada sitio, por dónde se va a cada otro (el primer paso) y cuánto se tarda. */
function hops(g: RaidGraph): {
  next: Map<string, Map<string, string>>;
  dist: Map<string, Map<string, number>>;
} {
  const next = new Map<string, Map<string, string>>();
  const dist = new Map<string, Map<string, number>>();
  for (const from of g.keys()) {
    const d = new Map<string, number>([[from, 0]]);
    const first = new Map<string, string>();
    const done = new Set<string>();
    for (;;) {
      let u: string | null = null;
      for (const [k, v] of d) if (!done.has(k) && (u === null || v < d.get(u)!)) u = k;
      if (u === null) break;
      done.add(u);
      for (const e of g.get(u) ?? []) {
        const nd = d.get(u)! + e.dur;
        if (nd < (d.get(e.to) ?? Infinity)) {
          d.set(e.to, nd);
          first.set(e.to, u === from ? e.to : first.get(u)!);
        }
      }
    }
    next.set(from, first);
    dist.set(from, d);
  }
  return { next, dist };
}

/** Uno en el asalto: dónde está, a dónde va y cómo va de vida (los de casa, `h`; bandidos, `e`). */
export interface Fighter extends FightUnit {
  node: string;
  /** En camino hacia una sala vecina (llega en el segundo `until`). */
  to: string | null;
  until: number;
  down: boolean;
  /** Bandido que ya se ha perdido por el camino. */
  gone: boolean;
  gold: number;
  wake: number;
  awake: boolean;
  guard: boolean;
  worker: boolean;
  fought: boolean;
  ranged: boolean;
  /** Sala a la que le ha mandado el jugador: va allí y se queda. */
  hold?: string;
  charge: number;
  readyFor: number;
  taunt: number;
  critOpen: boolean;
  critTaken: boolean;
}

/** Órdenes del jugador durante el asalto (todas las comunes: cubrirse, del golpe del cabecilla). */
export type RaidOrder = FightOrder;
export type RaidOrderInput = OrderInput<RaidOrder>;

/** Los del asalto al empezar: los de casa donde estén y los bandidos fuera. */
function fighters(setup: AssaultSetup): Fighter[] {
  const base = {
    to: null,
    until: 0,
    down: false,
    gone: false,
    gold: 0,
    fought: false,
    charge: 0,
    readyFor: 0,
    taunt: 0,
    critOpen: false,
    critTaken: false,
  };
  return [
    ...setup.defenders.map((d, i): Fighter => ({
      ...base,
      id: d.id,
      side: 'h',
      hp: d.hp,
      max: d.hp,
      atk: d.power,
      def: d.def ?? 1,
      every: d.every ?? 1.3,
      cool: (d.every ?? 1.3) * (0.4 + 0.1 * (i % 4)),
      node: d.at,
      wake: d.wake,
      // Los de la cámara están despiertos y no se mueven de allí (salvo que se les mande).
      awake: !!d.vault,
      ...(d.vault ? { hold: d.at } : {}),
      guard: !!d.guard,
      worker: !!d.worker,
      ranged: !!d.ranged,
      ability: d.ability,
      charge: d.ability ? ABILITIES[d.ability].every * 0.6 : 0,
    })),
    ...setup.bandits.map((b, i): Fighter => ({
      ...base,
      id: b.id,
      side: 'e',
      hp: b.hp,
      max: b.hp,
      atk: b.power,
      def: 1,
      every: BANDIT_EVERY,
      cool: BANDIT_EVERY * (0.5 + 0.15 * (i % 3)),
      node: OUT,
      wake: 0,
      awake: true,
      guard: false,
      worker: false,
      ranged: false,
      ...(b.leader ? { special: LEADER_SPECIAL } : {}),
    })),
  ];
}

/**
 * El asalto en marcha, paso a paso: se le pueden dar órdenes (mover a alguien, elegir a quién
 * pegan, la habilidad, el crítico) y va dejando los pasos para la escena. Sin órdenes, cada uno
 * hace lo suyo. Determinista con la semilla: con las mismas órdenes sale lo mismo.
 */
export class Assault extends Fight<Fighter, RaidOrder, AssaultResult> {
  /** Lo que pasa, para la escena y el informe (la casa y la pelea, con el registro común). */
  readonly log: RaidEntry[] = [];
  private next: Map<string, Map<string, string>>;
  private dist: Map<string, Map<string, number>>;
  private start: Record<string, string> = {};
  private phase: 'in' | 'out' = 'in';
  private door: number;
  private doorOpen: boolean;
  private doorStarted = false;
  private lock: number;
  private lockStarted = false;
  private loadUntil = 0;
  private left: number;
  private stolen = 0;
  private recovered = 0;
  private fights = new Set<string>();
  private fell: string[] = [];

  constructor(
    private setup: AssaultSetup,
    /**
     * La semilla, o el generador del montaje (el de fuera: se comparte, como antes, para que la
     * partida siga la misma secuencia después del asalto).
     */
    seed: string | RngLike,
    orders: readonly RaidOrder[] = [],
  ) {
    super(
      fighters(setup),
      typeof seed === 'string' ? new Rng(seed) : (seed as Rng),
      orders,
      false,
      RAID_STEP,
    );
    ({ next: this.next, dist: this.dist } = hops(setup.graph));
    this.door = setup.door;
    this.doorOpen = !setup.route.length;
    this.lock = setup.lock;
    this.left = setup.gold;
    for (const u of this.units) this.start[u.id] = u.node;
    // Llegan por el camino; los de guardia salen al patio a recibirlos.
    const bands = this.bands();
    for (const b of bands) {
      b.to = YARD;
      b.until = setup.arrive;
    }
    this.note({ kind: 'move', ids: bands.map((b) => b.id), to: YARD, dur: setup.arrive });
    const guards = this.defs().filter((d) => d.guard);
    if (guards.length && setup.route.length) this.move(guards, YARD);
  }

  /** Segundos de asalto. */
  get t(): number {
    return Math.round(this.step * RAID_STEP * 100) / 100;
  }

  defs(): Fighter[] {
    return this.units.filter((u) => u.side === 'h');
  }

  bands(): Fighter[] {
    return this.units.filter((u) => u.side === 'e');
  }

  /** Lo que se ve ahora (y la vida de cada uno): para la escena y el informe. */
  plan(): RaidPlan {
    const hp: Record<string, number> = {};
    for (const u of this.units) hp[u.id] = u.max;
    return {
      route: this.setup.route,
      start: this.start,
      log: this.log,
      end: this.t,
      hp,
      engine: ENGINE,
    };
  }

  tick(): void {
    if (this.result) return;
    this.playOrders();
    const t = this.t;
    if (t >= RAID_MAX_T) return this.finish();
    const defs = this.defs();
    const bands = this.bands();
    for (const u of this.units)
      if (u.to && t >= u.until - 1e-6) {
        u.node = u.to;
        u.to = null;
      }
    // Se pierden de vista con lo que llevan.
    for (const b of bands)
      if (alive(b) && !b.to && b.node === OUT && this.phase === 'out') {
        b.gone = true;
        this.stolen += b.gold;
        this.note({ kind: 'escape', id: b.id, gold: b.gold });
      }
    // Se despiertan con el jaleo (o al tenerlos delante).
    for (const d of defs) {
      if (d.awake || d.down) continue;
      if (t >= d.wake || bands.some((b) => this.here(b, d.node))) this.rouse(d);
    }
    this.brawl();
    if (!bands.some(alive)) return this.finish();
    this.advance(t);
    this.chase(t);
    this.step++;
  }

  // ---------- La pelea, por salas ----------

  /** Los enemigos que tiene delante (en su sala y sin ir de camino). */
  protected foesOf(u: Fighter): Fighter[] {
    if (u.to || !alive(u) || (u.side === 'h' && !u.awake)) return [];
    return this.units.filter((f) => f.side !== u.side && this.here(f, u.node));
  }

  protected alliesOf(u: Fighter): Fighter[] {
    return this.units.filter((f) => f.side === u.side && this.here(f, u.node));
  }

  /** Los de casa pegan al que tenga menos vida de los que tienen delante. */
  protected heroPick(_u: Fighter, foes: Fighter[]): Fighter {
    return foes.reduce((a, b) => (b.hp < a.hp ? b : a));
  }

  /** La empalizada ayuda a los de casa que pelean en el patio. */
  protected override boost(u: Fighter): number {
    return u.side === 'h' && u.node === YARD ? 1 + this.setup.yard : 1;
  }

  protected override downed(from: Fighter, to: Fighter): void {
    to.down = true;
    if (to.side === 'h') this.fell.push(to.id);
    else this.recovered += to.gold;
    super.downed(from, to);
  }

  /** Lo que pasa en la pelea va al registro tal cual (`FightEvent`), con su segundo. */
  protected emit(e: FightEvent): void {
    this.log.push({ ...e, t: this.t });
  }

  /** Lo que pasa por la casa, con su segundo. */
  private note(e: RaidHouse): void {
    this.log.push({ ...e, t: this.t });
  }

  protected override moveTo(u: Fighter, to: string): boolean {
    if (!this.setup.graph.has(to) || to === OUT) return false;
    // Mientras aguanta la puerta, de dentro no se sale al patio (salvo los de guardia).
    if (to === YARD && !this.doorOpen && !u.guard && u.node !== YARD) return false;
    u.hold = to;
    this.rouse(u);
    return true;
  }

  /** En cada sala con gente de los dos bandos: cada uno pega a su ritmo. */
  private brawl(): void {
    const nodes = new Set(this.units.filter((u) => alive(u) && !u.to).map((u) => u.node));
    for (const node of nodes) {
      const ds = this.defs().filter((d) => this.here(d, node) && d.awake);
      const bs = this.bands().filter((b) => this.here(b, node));
      if (!ds.length || !bs.length) {
        this.fights.delete(node);
        continue;
      }
      if (!this.fights.has(node)) {
        this.fights.add(node);
        this.note({ kind: 'fight', at: node });
      }
      for (const u of [...ds, ...bs]) {
        if (!alive(u)) continue;
        if (u.side === 'h') u.fought = true;
        this.act(u);
      }
    }
  }

  // ---------- Por la casa ----------

  private here = (u: Fighter, node: string) => alive(u) && !u.to && u.node === node;

  private rouse(d: Fighter): void {
    if (d.awake) return;
    d.awake = true;
    if (!d.guard) this.note({ kind: 'wake', id: d.id });
  }

  private durOf(a: string, b: string): number {
    return this.setup.graph.get(a)?.find((e) => e.to === b)?.dur ?? 1;
  }

  private move(us: Fighter[], to: string): void {
    const t = this.t;
    const dur = to === OUT ? RAID_EXIT : this.durOf(us[0]!.node, to);
    for (const u of us) {
      u.to = to;
      u.until = t + dur;
      u.target = undefined;
      // El cabecilla que se va sin descargar su golpe avisa otra vez en la próxima pelea.
      if (u.special !== undefined && u.special <= WARN) u.special = WARN + 1;
    }
    this.note({ kind: 'move', ids: us.map((u) => u.id), to, dur });
  }

  /** Los bandidos van todos juntos; mientras alguien les planta cara, no avanzan. */
  private advance(t: number): void {
    const route = this.setup.route;
    const vault = route.at(-1);
    const pack = this.bands().filter(alive);
    const lead = pack[0]!;
    const busy = !!lead.to || this.defs().some((d) => this.here(d, lead.node) && d.awake);
    if (busy) return;
    const node = lead.node;
    if (this.phase === 'in') {
      if (node === YARD || node === OUT) {
        if (node === OUT) return;
        if (this.doorOpen) this.move(pack, route[0]!);
        else {
          if (!this.doorStarted) {
            this.doorStarted = true;
            this.note({ kind: 'door', dur: this.door });
          }
          this.door -= RAID_STEP;
          if (this.door <= 1e-6) {
            this.doorOpen = true;
            this.note({ kind: 'broke' });
          }
        }
      } else if (node !== vault) {
        const i = route.indexOf(node);
        this.move(pack, route[i + 1] ?? vault!);
      } else {
        if (!this.lockStarted) {
          this.lockStarted = true;
          this.note({ kind: 'lock', dur: this.lock });
        }
        this.lock -= RAID_STEP;
        if (this.lock <= 1e-6) {
          this.note({ kind: 'open' });
          for (const b of pack) {
            b.gold = Math.min(this.setup.carry, this.left);
            this.left -= b.gold;
            this.note({ kind: 'loot', id: b.id, gold: b.gold });
          }
          this.loadUntil = t + LOAD_TIME;
          this.phase = 'out';
        }
      }
    } else if (t >= this.loadUntil - 1e-6) {
      if (node === YARD) this.move(pack, OUT);
      else {
        const i = route.indexOf(node);
        this.move(pack, i > 0 ? route[i - 1]! : YARD);
      }
    }
  }

  /**
   * Los despiertos corren a cortarles el paso: a la primera sala de su camino a la que lleguen
   * antes que ellos (sin salir al patio mientras aguante la puerta). A los que manda el jugador,
   * a su sala, y allí se quedan.
   */
  private chase(t: number): void {
    const route = this.setup.route;
    const pack = this.bands().filter(alive);
    const lead = pack[0]!;
    const busy = !!lead.to || this.defs().some((d) => this.here(d, lead.node) && d.awake);
    const ahead: [string, number][] = [];
    {
      let at = lead.to ?? lead.node;
      let eta = lead.to ? lead.until - t : 0;
      ahead.push([at, eta]);
      const seq =
        this.phase === 'in'
          ? at === YARD || at === OUT
            ? route
            : route.slice(route.indexOf(at) + 1)
          : at === YARD || at === OUT
            ? []
            : [...route.slice(0, Math.max(0, route.indexOf(at))).reverse(), YARD];
      for (const n of seq) {
        eta += this.durOf(at, n);
        ahead.push([n, eta]);
        at = n;
      }
    }
    const yardHeld = this.defs().some((g) => g.guard && this.here(g, YARD));
    for (const d of this.defs()) {
      if (!alive(d) || !d.awake || d.to) continue;
      const open = (n: string) =>
        n !== OUT && (n !== YARD || this.doorOpen || d.guard || yardHeld || d.node === YARD);
      let goal: string | undefined;
      if (d.hold) goal = d.hold;
      else {
        if (d.worker) continue;
        if (this.bands().some((b) => this.here(b, d.node))) continue;
        const reach = ahead.filter(([n]) => open(n));
        // Si ya están peleando con alguien (o los de guardia esperan en el patio), a su lado.
        const brawl = yardHeld ? YARD : !lead.to && busy && open(lead.node) ? lead.node : undefined;
        goal =
          brawl ??
          reach.find(([n, eta]) => (this.dist.get(d.node)?.get(n) ?? Infinity) <= eta + 0.5)?.[0] ??
          reach.at(-1)?.[0];
      }
      if (!goal || d.node === goal) continue;
      const step = this.next.get(d.node)?.get(goal);
      if (step && open(step)) this.move([d], step);
    }
  }

  private finish(): void {
    // Se acabó el tiempo: los que quedan se van con lo que lleven.
    for (const b of this.bands())
      if (alive(b)) {
        b.gone = true;
        this.stolen += b.gold;
        this.note({ kind: 'escape', id: b.id, gold: b.gold });
      }
    const bands = this.bands();
    this.result = {
      plan: this.plan(),
      fell: this.fell,
      fought: this.defs()
        .filter((d) => d.fought)
        .map((d) => d.id),
      downed: bands.filter((b) => b.down).length,
      escaped: bands.filter((b) => b.gone).length,
      hp: Object.fromEntries(
        this.setup.defenders
          .filter((d) => !d.worker)
          .map((d) => {
            const u = this.units.find((x) => x.id === d.id);
            return [d.id, u ? Math.max(0, u.hp) / (d.full ?? d.hp) : 1];
          }),
      ),
      stolen: this.stolen,
      recovered: this.recovered,
    };
  }
}
