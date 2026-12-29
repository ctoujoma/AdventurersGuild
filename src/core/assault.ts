/**
 * El asalto sala a sala, como en un refugio: los bandidos llegan al patio, pelean con los de
 * guardia, rompen la puerta y van hacia la cámara del tesoro peleando con quien encuentren. Los
 * que duermen se despiertan y acuden corriendo; la puerta y la cerradura les dan tiempo. Si
 * abren la cámara, cada bandido carga lo que puede, y lo que llevan se recupera si caen antes de
 * perderse por el camino.
 *
 * Cada uno con su vida y sus golpes, con el motor común de las peleas (`core/fight.ts`):
 * habilidad por clase y críticos; aquí, cada uno tiene delante a los que están en su sala. El
 * cabecilla (el primero de la banda) avisa de su golpe fuerte a los de su sala, como el jefe. Se decide aquí, paso a paso y con una semilla; con el juego
 * abierto se juega en directo (`Assault`, con órdenes del jugador) y, si no, solo. La escena
 * enseña la lista de pasos que sale (RaidPlan).
 */
import type { ClassId } from './party';
import { hpOf } from './health';
import { guardSlots, guardsAt, pegaDeLejos } from './guards';
import { GIRA, SALTO, cuerpoACuerpo } from './filas';
import {
  BANDIT_CARRY,
  BANDIT_EVERY,
  BANDIT_HP,
  BANDIT_MAX,
  BANDIT_PER,
  BANDIT_SPREAD,
  BANDIT_TOPE,
  BANDIT_V2,
  GUARD_BONUS,
  GUARD_HP,
  LEADER_HP,
  LEADER_SPECIAL,
  LOAD_TIME,
  MAX_GUARDS,
  PALISADE_FIGHT,
  RAID_ALARM,
  RANGO_DEGOLLADOR,
  RAID_ARRIVE,
  RAID_CELL,
  RAID_EXIT,
  RAID_FLOOR,
  RAID_MAX_T,
  RAID_SPOT,
  RAID_STEP,
  RAID_WAKE,
  RAID_WAKE_DOG,
  RAID_YARD,
  WORKER_HP,
  banditHit,
  banditHpK,
  rangoTope,
} from './balance';
import {
  ABILITIES,
  Fight,
  alive,
  overOf,
  type AbilityId,
  type FightEvent,
  type FightOrder,
  type FightUnit,
  type HeroChoices,
  type OrderInput,
} from './fight';
import { heroUnit } from './ficha';
import { PAUSA_GOLPE, RITMO, VIDA } from './combat';
import { foeDef, type FoeId } from '../data/enemigos';
import { BANDAS, bandaDe, banditType } from './bandas';
import { ATAQUES, AVISO } from './clases';
import type { Intent, MoveId } from './movimientos';
import type {
  AssaultOutcome,
  Building,
  GameState,
  RaidEntry,
  RaidGrade,
  RaidHouse,
  RaidPlan,
} from './model';
import { engineNuevo } from './motor/beta';
import { Assault as AssaultV1, type RaidOrder as V1Order } from './motor/v1/assault';
import { ENGINE } from './motor/version';
import { equip } from './resolve';
import { Rng } from './rng';
import { shafts, stairLinks } from './rooms';
import { doorTime, lockTime } from './vault';
import { staffBeds } from './workers';

/** Lo que tarda a pie en llegar a la Trampa el que va a por los de detrás (s). */
const CRUZA = 0.5;

/** El patio delante de la puerta y el camino por el que llegan (y se van) los bandidos. */
export const YARD = 'patio';
export const OUT = 'fuera';

interface Edge {
  to: string;
  dur: number;
}
/** Por dónde se anda: cada sala con sus vecinas y lo que se tarda en llegar a cada una. */
export type RaidGraph = Map<string, Edge[]>;

/**
 * Las salas como un plano de caminos: de una sala a la de al lado, por las escaleras (que unen
 * todas las salas que las tocan, en cualquier planta) y del recibidor al patio.
 */
export function raidGraph(b: Building): RaidGraph {
  const g: RaidGraph = new Map();
  const link = (a: string, c: string, dur: number) => {
    for (const [x, y] of [
      [a, c],
      [c, a],
    ] as const) {
      const list = g.get(x) ?? [];
      const old = list.find((e) => e.to === y);
      if (old) old.dur = Math.min(old.dur, dur);
      else list.push({ to: y, dur });
      g.set(x, list);
    }
  };
  // La torre no tiene suelo por el que andar: nadie entra ni pelea allí.
  const rooms = b.rooms.filter((r) => r.type !== 'torre');
  const mid = (r: { col: number; w: number }) => r.col + r.w / 2;
  for (const a of rooms) {
    g.set(a.id, g.get(a.id) ?? []);
    for (const c of rooms)
      if (a.floor === c.floor && a.col + a.w === c.col)
        link(a.id, c.id, (mid(c) - mid(a)) * RAID_CELL);
  }
  // Por cada escalera, las salas que dan a sus rellanos, si los tramos las unen.
  for (const x of shafts(b)) {
    const by = rooms.filter((r) => r.col === x || r.col + r.w === x);
    for (let i = 0; i < by.length; i++)
      for (let j = i + 1; j < by.length; j++) {
        const a = by[i]!;
        const c = by[j]!;
        if (a.floor === c.floor) continue;
        // Se entra por el suelo de cada sala (en las altas, la planta de abajo).
        if (!stairLinks(b, x, a.floor, c.floor)) continue;
        const climb = Math.abs(a.floor - c.floor);
        const walk = (Math.abs(mid(a) - x) + Math.abs(mid(c) - x)) * RAID_CELL;
        link(a.id, c.id, walk + climb * RAID_FLOOR);
      }
  }
  const door = b.rooms.find((r) => r.type === 'recibidor');
  if (door) link(YARD, door.id, RAID_YARD);
  link(OUT, YARD, RAID_ARRIVE);
  return g;
}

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

/** Camino de un sitio a otro, con los dos extremos (null si no se llega). */
export function pathIn(g: RaidGraph, from: string, to: string): string[] | null {
  const { next } = hops(g);
  const out = [from];
  let at = from;
  while (at !== to) {
    const n = next.get(at)?.get(to);
    if (!n || out.length > g.size + 1) return null;
    out.push(n);
    at = n;
  }
  return out;
}

/** Por dónde irían los bandidos: del recibidor a la cámara del tesoro (ids de sala). */
export function raidRoute(b: Building, g = raidGraph(b)): string[] {
  const vault = b.rooms.find((r) => r.type === 'tesoro');
  const door = b.rooms.find((r) => r.type === 'recibidor');
  const path = vault ? pathIn(g, YARD, vault.id) : null;
  return path ? path.slice(1) : door ? [door.id] : [];
}

/** Segundos que tardarían los bandidos en andar de la puerta a la cámara (sin pelear). */
export function routeTime(b: Building, g = raidGraph(b)): number {
  const route = raidRoute(b, g);
  let t = 0;
  for (let i = 1; i < route.length; i++)
    t += g.get(route[i - 1]!)?.find((e) => e.to === route[i])?.dur ?? 0;
  return Math.round(t);
}

/** Quien defiende la casa esta noche: dónde está, su vida y cómo pega. */
export interface Defender {
  id: string;
  /** Daño de cada golpe (antes de la defensa del otro). */
  power: number;
  /** Vida. */
  hp: number;
  /** La vida entera (los heridos entran con menos: `hp`); sin esto, `hp`. */
  full?: number;
  /** Sala en la que está al empezar (los de guardia, en el recibidor). */
  at: string;
  guard?: boolean;
  /** De guardia en la cámara: despierto y sin moverse de ella (la última defensa). */
  vault?: boolean;
  /** De guardia en el balcón: empieza allí y tira al patio desde arriba. */
  balcon?: boolean;
  /** Los trabajadores no corren a pelear: solo se defienden si llegan a su sala. */
  worker?: boolean;
  /** Segundo en que se despierta y sale corriendo. */
  wake: number;
  /**
   * Defensa, segundos entre golpes, habilidad de su clase y si pega de lejos. La habilidad, la de
   * salida de su clase (la que conoce la v1, que no se toca); la que lleva desde T4.5, en `fx`.
   */
  def?: number;
  every?: number;
  ability?: AbilityV1;
  ranged?: boolean;
  /**
   * Desde la v2, lo de su ficha de combate (`core/ficha.ts`): esquiva, crítico, efectos, Mente,
   * suerte, el gafe del grupo y la iniciativa (`cool`: su primer golpe).
   */
  fx?: Pick<
    FightUnit,
    | 'dodge'
    | 'crit'
    | 'shield'
    | 'brace'
    | 'mind'
    | 'luck'
    | 'miss'
    | 'cool'
    | 'response'
    | 'splash'
    | 'care'
    | 'sure'
    | 'ability'
    | 'tactics'
    | 'golpe'
    | 'tipo'
    | 'conArma'
    | 'despierta'
    | 'rasgos'
    | 'hermano'
  >;
}

/** Los ataques de salida (los que conoce la v1). */
type AbilityV1 = 'provocar' | 'punalada' | 'bola' | 'curar' | 'andanada';

/** El ataque de salida de la clase de un ataque (para la v1). */
const SALIDA_V1: Record<ClassId, AbilityV1> = {
  guerrero: 'provocar',
  picaro: 'punalada',
  mago: 'bola',
  clerigo: 'curar',
  explorador: 'andanada',
};
const salida = (a: AbilityId): AbilityV1 => SALIDA_V1[ABILITIES[a].cls];

export interface Bandit {
  id: string;
  /** Daño de cada golpe y vida. */
  power: number;
  hp: number;
  /** El cabecilla: avisa de su golpe fuerte a los de su sala. */
  leader?: boolean;
  /**
   * Su ficha (desde la v2, T3.1; `data/enemigos.ts`): el tipo de bandido (matón, arquero, ganzúa o
   * cabecilla), con sus movimientos.
   */
  foe?: FoeId;
}

export interface AssaultSetup {
  graph: RaidGraph;
  route: string[];
  defenders: Defender[];
  bandits: Bandit[];
  /** Oro que carga cada bandido y el que hay en la cámara. */
  carry: number;
  gold: number;
  door: number;
  lock: number;
  /** Lo que tardan en llegar al patio (los de guardia los ven venir de lejos). */
  arrive: number;
  /** Lo que suma la empalizada a quien pelea en el patio (parte de su fuerza). */
  yard: number;
  /** Las salas pequeñas (de un hueco): dentro pelean `POR_FILA` delante y otros tantos detrás. */
  peques?: string[];
  /**
   * Versión del motor con que se juega (`engineNuevo()`: con Beta, la en uso; si no, la 1, con la
   * copia congelada `motor/v1/assault.ts`). Sin ella, la 1.
   */
  engine?: number;
  /** Qué banda es (desde la v2; `core/bandas.ts`). */
  banda?: number;
}

/** En una sala pequeña, cuántos de cada bando pelean en cada línea; el resto espera en la puerta. */
export const POR_FILA = 3;

/** Lo que sale: quién cayó (los héroes, heridos), quién peleó, el oro y el grado. */
export type AssaultResult = AssaultOutcome;

/**
 * El grado de un asalto, de los bandidos que llegaron a la cámara y cargaron (`looted`) y los que
 * salieron con lo suyo (`away`): si no sale ninguno, repelido; si sale más de la mitad, saqueo; si
 * no, se llevaron algo.
 */
export function raidGrade(looted: number, away: number): RaidGrade {
  if (away <= 0) return 'repelido';
  return 2 * away > looted ? 'saqueo' : 'algo';
}

/** El grado de un asalto ya jugado (los de antes de los grados: repelido si no escapó nadie). */
export const gradeOf = (r: { grade?: RaidGrade; won?: boolean; escaped?: number }): RaidGrade =>
  r.grade ?? ((r.won ?? r.escaped === 0) ? 'repelido' : 'saqueo');

/**
 * Cuántos bandidos trae una banda de esa fuerza. `roll` (0–1, al azar en cada asalto) reparte el
 * redondeo: con fuerza 39 vienen 6 o 7, más veces 7. Sin él, lo redondeado.
 */
export const banditCount = (strength: number, roll = 0.5) =>
  Math.max(2, Math.min(BANDIT_MAX, Math.floor(strength / BANDIT_PER + roll)));

/** El cabecilla de la banda (el de antes, por su golpe fuerte; desde T3.1, por su ficha). */
export const isLeader = (u: FightUnit) => u.special !== undefined || u.foe === 'cabecilla';

/** Lo que multiplica la prisa con la cerradura la mejor ganzúa en pie de la banda (1, ninguna). */
const lockpick = (pack: readonly Fighter[]) =>
  pack.reduce((a, b) => Math.max(a, foeDef(b.foe)?.fx?.cerradura ?? 1), 1);

/** Fuerza de una banda que viniera esta noche (la anunciada, si hay chivatazo). */
export function likelyStrength(s: GameState, notoriety: number): number {
  return s.raid?.strength ?? 8 + rangoTope(s.rep) * 5 + Math.floor(notoriety / 15);
}

/** La semilla del asalto de esta noche: la escena en directo y el núcleo arman el mismo. */
export const raidSeed = (s: GameState) => `asalto-${s.seed}-${s.day}`;

/** Lo de la ficha (v2) que pasa del héroe a su defensor. */
const fxOf = (u: FightUnit): NonNullable<Defender['fx']> => ({
  dodge: u.dodge,
  crit: u.crit,
  mind: u.mind,
  cool: u.cool,
  ...(u.shield ? { shield: u.shield } : {}),
  ...(u.brace ? { brace: u.brace } : {}),
  ...(u.luck ? { luck: u.luck } : {}),
  ...(u.miss ? { miss: u.miss } : {}),
  // Desde T3.2: su respuesta y sus pasivas; desde T4.5, su ataque y sus tácticas.
  ...(u.response ? { response: u.response } : {}),
  ...(u.ability ? { ability: u.ability } : {}),
  ...(u.tactics ? { tactics: u.tactics } : {}),
  ...(u.splash ? { splash: u.splash } : {}),
  ...(u.care ? { care: u.care } : {}),
  ...(u.sure ? { sure: u.sure } : {}),
  // Su arma: el golpe normal, el triángulo y lo que va con ella.
  ...(u.golpe !== undefined ? { golpe: u.golpe } : {}),
  ...(u.tipo ? { tipo: u.tipo } : {}),
  ...(u.lento ? { lento: u.lento } : {}),
  ...(u.conArma ? { conArma: u.conArma } : {}),
  ...(u.despierta ? { despierta: u.despierta } : {}),
  // Sus rasgos (el paciente llega con el especial cargado).
  ...(u.rasgos ? { rasgos: u.rasgos } : {}),
  ...(u.hermano ? { hermano: u.hermano } : {}),
});

/** Prepara el asalto con lo que hay en casa esta noche. */
export function assaultSetup(
  s: GameState,
  strength: number,
  rng: Rng,
  graph = raidGraph(s.building),
  /** Qué banda es (desde la v2): la anunciada, si no se dice otra. */
  banda = bandaDe(s.raid?.band),
): AssaultSetup {
  const route = raidRoute(s.building, graph);
  const rooms = s.building.rooms;
  const door = rooms.find((r) => r.type === 'recibidor')?.id ?? YARD;
  const byFloor = (a: { floor: number; col: number }, b: { floor: number; col: number }) =>
    b.floor - a.floor || a.col - b.col;
  const beds = rooms.filter((r) => r.type === 'dormitorio' || r.type === 'veteranos').sort(byFloor);
  const staffRooms = rooms.filter((r) => r.type === 'servicio').sort(byFloor);
  const salon = rooms.find((r) => r.type === 'salon')?.id ?? door;
  const dog = !!s.custom?.dog;

  const home = s.heroes.filter((h) => h.status === 'ok');
  const armed = equip(home, s.fac);
  const guards = new Set(home.filter((h) => h.guard && !h.post).slice(0, guardSlots(s, 'puerta')));
  const vaultRoom = rooms.find((r) => r.type === 'tesoro')?.id;
  const keepers = new Set(
    vaultRoom ? home.filter((h) => h.guard && h.post === 'tesoro').slice(0, MAX_GUARDS) : [],
  );
  // El del balcón (Beta): si ya no pega de lejos o ya no hay balcón, como uno más de la puerta.
  const arriba = engineNuevo() >= 2 ? guardsAt(s, 'balcon')[0] : undefined;
  const balcon = arriba && guardSlots(s, 'balcon') && pegaDeLejos(arriba) ? arriba : undefined;
  for (const h of home) if (h.guard && h.post === 'balcon') guards.add(h);
  const sleepers = home.filter((h) => !guards.has(h) && !keepers.has(h));
  // Los de guardia dan la voz de alarma; si no, despierta el jaleo (o el perro, antes).
  const wake = guards.size ? RAID_ALARM : dog ? RAID_WAKE_DOG : RAID_WAKE;
  const defenders: Defender[] = home.map((h, i) => {
    const vault = keepers.has(h);
    const guard = guards.has(h);
    const armedUp = guard || vault;
    const k = sleepers.indexOf(h);
    const bed = beds[Math.floor((k * beds.length) / Math.max(1, sleepers.length))];
    // Las mismas cuentas que contra los jefes; los de guardia, vestidos y armados.
    const u = heroUnit(
      { ...armed[i]!, id: h.id, name: h.name },
      { fac: s.fac, party: armed, arbol: s.arbol },
    );
    const sleepy = armedUp ? 0 : wake + rng.next() * (wake < RAID_WAKE ? 1 : 2);
    // Alerta (v2, efecto `ambush`): no le pillan dormido, despierta al momento.
    const alert = u.dodge !== undefined && u.cool === 0;
    return {
      id: h.id,
      power: u.atk + (armedUp ? GUARD_BONUS : 0),
      // Entra con la vida que le queda (la que se guarda entre peleas).
      hp: Math.max(1, Math.round(u.max * (armedUp ? GUARD_HP : 1) * hpOf(h))),
      full: Math.round(u.max * (armedUp ? GUARD_HP : 1)),
      def: u.def,
      every: u.every,
      ...(u.ability ? { ability: salida(u.ability) } : {}),
      ranged: u.ranged,
      ...(u.dodge !== undefined ? { fx: fxOf(u) } : {}),
      at: h === balcon ? YARD : guard ? door : vault ? vaultRoom! : (bed?.id ?? salon),
      guard,
      ...(vault ? { vault } : {}),
      ...(h === balcon ? { balcon: true } : {}),
      wake: armedUp || alert ? 0 : sleepy,
    };
  });
  // Los trabajadores con cama en el servicio duermen en casa; los del pueblo no están de noche.
  const inside = s.workers.slice(0, staffBeds(s.building));
  inside.forEach((w, k) => {
    const room = staffRooms[Math.floor((k * staffRooms.length) / Math.max(1, inside.length))];
    if (!room) return;
    defenders.push({
      id: w.id,
      power: 2 + w.skill / 3,
      hp: WORKER_HP,
      every: 1.6,
      at: room.id,
      worker: true,
      wake: Infinity,
    });
  });
  // Desde la v2, cada banda es distinta (rampa, no escalón): cuántos son (el redondeo, al azar) y
  // su temple, que sube o baja su vida y su golpe (`BANDIT_SPREAD`). Así, con la misma fuerza, unas
  // noches se aguanta y otras no, y el aguante baja poco a poco con la fuerza. En la v1, todas
  // iguales (y sin tirar dados de más).
  const engine = engineNuevo();
  const v2 = engine >= 2;
  const vendrian = v2 ? banditCount(strength, rng.next()) : banditCount(strength);
  // Desde la v2, no más de `BANDIT_TOPE`: cada uno vale por los que faltan (`reparto`).
  const n = v2 ? Math.min(BANDIT_TOPE, vendrian) : vendrian;
  const reparto = vendrian / n;
  const temple = v2 ? 1 + BANDIT_SPREAD * (2 * rng.next() - 1) : 1;
  const k = v2 ? BANDIT_V2 : { hp: 1, hit: 1 };
  const dureza = v2 ? (BANDAS[banda]?.dureza ?? 1) : 1;
  const oro = rangoTope(s.rep) >= RANGO_DEGOLLADOR;
  const bandits = Array.from({ length: n }, (_, i): Bandit => {
    // Desde la v2, cada uno con su tipo, según la banda: el primero, el cabecilla.
    const foe = v2 ? banditType(i, banda, oro) : undefined;
    const fd = foeDef(foe);
    return {
      id: `b${i}`,
      power: banditHit(strength) * temple * dureza * k.hit * reparto * (fd?.golpe ?? 1),
      hp: Math.round(
        BANDIT_HP *
          banditHpK(strength) *
          temple *
          dureza *
          k.hp *
          reparto *
          (i ? 1 : LEADER_HP) *
          (fd?.vida ?? 1),
      ),
      ...(i ? {} : { leader: true }),
      ...(foe ? { foe } : {}),
    };
  });
  return {
    graph,
    route,
    defenders,
    bandits,
    carry: Math.round((BANDIT_CARRY + strength) * reparto),
    gold: s.gold,
    door: doorTime(s),
    lock: lockTime(s),
    arrive: RAID_ARRIVE + (guards.size ? RAID_SPOT : 0),
    yard: PALISADE_FIGHT * s.fac.empal,
    // Solo desde la v2: los montajes de la v1 quedan como antes.
    ...(v2
      ? {
          engine,
          banda,
          peques: rooms.filter((r) => r.w === 1 && r.type !== 'torre').map((r) => r.id),
        }
      : {}),
  };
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
  /** Está en el balcón: tira al patio y solo le alcanza quien pega de lejos. */
  balcon?: boolean;
  /** No cabe en la sala: espera en la puerta (ni pega ni le pegan). */
  espera?: boolean;
  /** Cuándo llegó a su sala (el orden en que se entra). */
  llego?: number;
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
    llego: 0,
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
      ...(d.balcon ? { balcon: true } : {}),
      guard: !!d.guard,
      worker: !!d.worker,
      ranged: !!d.ranged,
      ability: d.ability,
      charge:
        (d.fx?.ability ?? d.ability) && !d.fx?.rasgos?.includes('paciente')
          ? ABILITIES[(d.fx?.ability ?? d.ability)!].every * 0.6
          : 0,
      ...d.fx,
    })),
    ...setup.bandits.map((b, i): Fighter => ({
      ...base,
      id: b.id,
      side: 'e',
      hp: b.hp,
      max: b.hp,
      atk: b.power,
      // (Este asalto es el de la v2: el de la v1 está en `motor/v1/assault.ts`.)
      def: BANDIT_V2.def + (foeDef(b.foe)?.defensa ?? 0),
      every: BANDIT_EVERY * (foeDef(b.foe)?.ritmo ?? 1),
      cool: BANDIT_EVERY * (0.5 + 0.15 * (i % 3)),
      node: OUT,
      wake: 0,
      awake: true,
      guard: false,
      worker: false,
      ranged: !!foeDef(b.foe)?.lejos,
      // Con ficha (T3.1), sus movimientos; los montajes de antes, el golpe fuerte del cabecilla.
      ...(b.foe ? { foe: b.foe } : b.leader ? { special: LEADER_SPECIAL } : {}),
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
  /** Los bandidos que cargaron en la cámara, y los que han salido con lo suyo. */
  private looters = new Set<string>();
  private away = 0;
  /** Los de guardia en la cámara (ids). */
  private keepers: Set<string>;
  /** Las salas donde no caben todos, y el turno de llegada. */
  private peques: Set<string>;
  private llegadas = 0;
  /** Los degolladores en el aire: cuándo caen, sobre quién y con cuánto (o en la Trampa). */
  private saltos = new Map<
    string,
    { cae: number; to: string; raw: number; i: Intent; cepo: boolean }
  >();
  /** Los que van a pie hacia los de detrás con una Trampa en medio: cuándo la pisan. */
  private cruzan = new Map<string, number>();
  /** Los que han caído en la Trampa: se quedan en el frente. */
  private cazados = new Set<string>();
  /** Los colados: desde cuándo y quién de los nuestros se ha girado a por él. */
  private colados = new Map<string, { t: number; quien?: string }>();

  constructor(
    private setup: AssaultSetup,
    seed: string | Rng,
    orders: readonly RaidOrder[] = [],
  ) {
    super(
      fighters(setup),
      typeof seed === 'string' ? new Rng(seed) : seed,
      orders,
      false,
      // El ritmo de las demás peleas (usuario, 24 dic; por confirmar tras jugarlo): el reloj de
      // la pelea va `RITMO` veces más lento (los viajes y la puerta, en segundos de verdad), la vida
      // de todos ×`VIDA` y el golpe normal más espaciado (`PAUSA_GOLPE`).
      RAID_STEP / RITMO,
    );
    this.ritmo = RITMO;
    this.vida = VIDA;
    for (const u of this.units) {
      u.max = Math.round(u.max * VIDA);
      u.hp = Math.round(u.hp * VIDA);
    }
    ({ next: this.next, dist: this.dist } = hops(setup.graph));
    this.door = setup.door;
    this.doorOpen = !setup.route.length;
    this.lock = setup.lock;
    this.left = setup.gold;
    this.keepers = new Set(setup.defenders.filter((d) => d.vault).map((d) => d.id));
    this.peques = new Set(setup.peques);
    for (const u of this.units) this.start[u.id] = u.node;
    // Llegan por el camino; los de guardia salen al patio a recibirlos.
    const bands = this.bands();
    for (const b of bands) {
      b.to = YARD;
      b.until = setup.arrive;
    }
    this.note({ kind: 'move', ids: bands.map((b) => b.id), to: YARD, dur: setup.arrive });
    const guards = this.defs().filter((d) => d.guard && !d.balcon);
    if (guards.length && setup.route.length) this.move(guards, YARD);
  }

  /**
   * Los especiales avisan antes de salir, como en las demás peleas (28 dic). La Trampa,
   * no: se pone al momento, que aquí saltan pronto y llegaría tarde.
   */
  protected override avisoDe(id: AbilityId): number {
    const { aviso: a, espera } = ATAQUES[id];
    return a && !espera ? AVISO[a] : 0;
  }

  /** El golpe normal, como en las demás peleas (`PAUSA_GOLPE`). */
  protected override pace(u: Fighter): number {
    return u.every * PAUSA_GOLPE * (u.lento ?? 1);
  }

  /** Segundos de asalto. */
  get t(): number {
    return Math.round(this.step * RAID_STEP * 100) / 100;
  }

  /** Quien empezó en el balcón. */
  private get balcon(): string | undefined {
    return this.setup.defenders.find((d) => d.balcon)?.id;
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
      ...(this.balcon ? { balcon: this.balcon } : {}),
      engine: ENGINE,
      ...(this.setup.banda !== undefined ? { banda: this.setup.banda } : {}),
      tipos: Object.fromEntries(this.bands().flatMap((b) => (b.foe ? [[b.id, b.foe]] : []))),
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
        u.llego = ++this.llegadas;
      }
    // Se pierden de vista con lo que llevan.
    for (const b of bands)
      if (alive(b) && !b.to && b.node === OUT && this.phase === 'out') this.escape(b);
    // Se despiertan con el jaleo (o al tenerlos delante).
    for (const d of defs) {
      if (d.awake || d.down) continue;
      if (t >= d.wake || bands.some((b) => this.here(b, d.node))) this.rouse(d);
    }
    this.turnos();
    this.seGiran();
    this.brawl();
    this.vuelven();
    if (!bands.some(alive)) return this.finish();
    this.advance(t);
    this.chase(t);
    this.step++;
  }

  // ---------- La pelea, por salas ----------

  /** Los enemigos que tiene delante (en su sala y sin ir de camino). */
  protected foesOf(u: Fighter): Fighter[] {
    if (u.to || !alive(u) || (u.side === 'h' && !u.awake)) return [];
    if (u.espera) return [];
    // Al del balcón, solo quien pega de lejos.
    return this.units.filter(
      (f) =>
        f.side !== u.side && this.here(f, u.node) && !f.espera && (!f.balcon || !cuerpoACuerpo(u)),
    );
  }

  protected alliesOf(u: Fighter): Fighter[] {
    return this.units.filter((f) => f.side === u.side && this.here(f, u.node) && !f.espera);
  }

  /**
   * Por turnos, en las salas pequeñas: de cada bando pelean los `POR_FILA` primeros en llegar de
   * cada línea (delante, el cuerpo a cuerpo; detrás, los de lejos) y los demás esperan en la puerta.
   * Al caer (o irse) uno, entra el siguiente de los suyos.
   */
  private turnos(): void {
    const dentro = new Map<string, number>();
    const cola = this.units.filter((u) => alive(u)).sort((a, b) => (a.llego ?? 0) - (b.llego ?? 0));
    for (const u of cola) {
      let espera = false;
      if (!u.to && u.awake && this.peques.has(u.node)) {
        const k = `${u.node}:${u.side}:${cuerpoACuerpo(u)}`;
        const n = dentro.get(k) ?? 0;
        // (Sin enemigos delante no hay cola: están todos dentro.)
        const pelea = this.units.some((f) => f.side !== u.side && this.here(f, u.node) && f.awake);
        espera = pelea && n >= POR_FILA;
        if (!espera) dentro.set(k, n + 1);
      }
      if (espera === !!u.espera) continue;
      u.espera = espera || undefined;
      // El que espera (o el cabecilla que entra) avisa de nuevo cuando le toque.
      if (espera) this.postpone(u);
      this.note({ kind: 'turno', id: u.id, espera });
    }
  }

  /** Los de casa pegan al que tenga menos vida de los que tienen delante. */
  protected heroPick(_u: Fighter, foes: Fighter[]): Fighter {
    // (Al que se ha colado, el que se gira: `seGiran`.)
    const resto = foes.filter((f) => !f.colado);
    return (resto.length ? resto : foes).reduce((a, b) => (b.hp < a.hp ? b : a));
  }

  /** La empalizada ayuda a los de casa que pelean en el patio. */
  /** En el asalto no se levanta a nadie (Levantar, 4d): el caído sale de la sala. */
  protected override levantable(): undefined {
    return undefined;
  }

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
        if (!alive(u) || u.espera) continue;
        if (u.side === 'h') u.fought = true;
        if (u.side === 'e' && this.enElAire(u)) continue;
        // Mientras acecha, ni se acerca ni pega.
        if (this.acechando(u)) u.cool = Math.max(u.cool, 0.5);
        else if (u.side === 'e') this.cruza(u);
        this.act(u);
      }
    }
  }

  // ---------- El degollador y la Trampa (26 dic; como en `Combat`, por salas) ----------

  /** Los de la segunda línea de su sala (provocado, ninguno: va a por el que le provoca). */
  protected override presas(u: Fighter): Fighter[] {
    const foes = this.foesOf(u);
    if (u.colado || foes.some((f) => f.taunt)) return [];
    return this.visibles(u, foes).filter((f) => !cuerpoACuerpo(f));
  }

  /** Espera detrás a saltar (mientras tenga a quién y no le haya cazado la Trampa). */
  private acechando(u: Fighter): boolean {
    return !!foeDef(u.foe)?.acecha && !this.cazados.has(u.id) && this.presas(u).length > 0;
  }

  /** Salta: en el aire `SALTO` s y luego cae sobre él; con una Trampa puesta, en ella. */
  protected override cuela(u: Fighter, to: Fighter, raw: number, i: Intent): void {
    const cepo = this.tramperos(u).length > 0;
    this.saltos.set(u.id, { cae: this.t + SALTO, to: to.id, raw, i, cepo });
    this.emit({
      kind: 'trip',
      from: u.id,
      to: to.id,
      go: SALTO,
      back: 0,
      stay: true,
      salto: true,
      ...(cepo ? { cepo } : {}),
    });
  }

  /** En el aire no hace nada; al caer, pega y se queda detrás (o le muerde la Trampa). */
  private enElAire(u: Fighter): boolean {
    const s = this.saltos.get(u.id);
    if (!s) return false;
    if (this.t < s.cae - 1e-6) return true;
    this.saltos.delete(u.id);
    u.cool = Math.max(u.cool, u.every);
    if (s.cepo && this.pisa(u)) {
      this.cazados.add(u.id);
      u.target = undefined;
      return true;
    }
    u.colado = true;
    this.colados.set(u.id, { t: this.t });
    u.target = s.to;
    const to = this.unit(s.to);
    if (to && this.here(to, u.node)) this.pega(u, to, s.raw, s.i);
    return true;
  }

  /** Sin nadie delante, el de cuerpo a cuerpo va a por los de detrás: antes pisa la Trampa. */
  private cruza(u: Fighter): void {
    const cae = this.cruzan.get(u.id);
    if (cae !== undefined) {
      if (this.t < cae - 1e-6) return;
      this.cruzan.delete(u.id);
      this.pisa(u);
      return;
    }
    if (!cuerpoACuerpo(u) || u.colado || (u.stun ?? 0) > 0 || (u.held ?? 0) > 0) return;
    if (!this.tramperos(u).length) return;
    const to = this.targetOf(u);
    if (!to || to.colado || (cuerpoACuerpo(to) && !this.huyendo(to))) return;
    this.cruzan.set(u.id, this.t + CRUZA);
    u.cool = Math.max(u.cool, CRUZA / RITMO);
    this.emit({
      kind: 'trip',
      from: u.id,
      to: to.id,
      go: CRUZA,
      back: 0,
      stay: true,
      cepo: true,
    });
  }

  /** Al rato (`GIRA`), con «Auto», uno de los nuestros se gira a por cada colado. */
  private seGiran(): void {
    for (const [id, c] of this.colados) {
      const foe = this.unit(id);
      if (!foe?.colado || !alive(foe)) {
        this.colados.delete(id);
        continue;
      }
      if (this.t < c.t + GIRA) continue;
      const ya = c.quien ? this.unit(c.quien) : undefined;
      if (ya && this.here(ya, foe.node) && ya.target === id) continue;
      const ocupados = new Set([...this.colados.values()].map((x) => x.quien));
      const peso = (h: Fighter) =>
        (ocupados.has(h.id) ? 8 : 0) +
        (h.ability === 'provocar' || h.ability2 === 'provocar' ? 0 : 1) +
        (cuerpoACuerpo(h) ? 0 : 2);
      const quien = this.foesOf(foe)
        .filter((h) => h.awake && !this.mano(h) && !this.huyendo(h))
        .sort((a, b) => peso(a) - peso(b))[0];
      if (!quien) continue;
      c.quien = quien.id;
      quien.target = id;
    }
  }

  /** «Auto» no gasta la Trampa si no queda ninguno que salte, cargue o llegue andando. */
  protected override cazaria(id: AbilityId): boolean {
    if (!ATAQUES[id].espera) return true;
    return this.bands().some(
      (b) =>
        alive(b) &&
        !b.colado &&
        (cuerpoACuerpo(b) || b.slots?.some((s) => s.use.id === 'salto' || s.use.id === 'carga')),
    );
  }

  /** La Trampa se queda puesta en su sala hasta que uno salte o pase por encima. */
  protected override ponTrampa(u: Fighter, id: AbilityId): boolean {
    u.trampa = u.ability2 === id ? 2 : 1;
    this.emit({ kind: 'trampa', from: u.id });
    return true;
  }

  protected override tramperos(u: Fighter): Fighter[] {
    return super.tramperos(u).filter((h) => h.node === u.node && !h.to);
  }

  /** Cambia de sala: ni colado ni en el aire; si tenía la Trampa puesta, se la lleva lista. */
  private recoge(u: Fighter): void {
    this.saltos.delete(u.id);
    this.cruzan.delete(u.id);
    this.cazados.delete(u.id);
    u.colado = undefined;
    if (u.trampa === 2) u.charge2 = 0;
    else if (u.trampa) u.charge = 0;
    u.trampa = undefined;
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
      u.balcon = undefined;
      this.recoge(u);
      // El cabecilla que se va sin descargar su golpe avisa otra vez en la próxima pelea.
      this.postpone(u);
    }
    this.note({ kind: 'move', ids: us.map((u) => u.id), to, dur });
  }

  /** Si alguien de casa les planta cara en esa sala (el del balcón no les corta el paso). */
  private planta(node: string): boolean {
    return this.defs().some((d) => this.here(d, node) && d.awake && !d.balcon);
  }

  /** Los bandidos van todos juntos; mientras alguien les planta cara, no avanzan. */
  private advance(t: number): void {
    const route = this.setup.route;
    const vault = route.at(-1);
    const pack = this.bands().filter(alive);
    const lead = pack[0]!;
    const busy = !!lead.to || this.planta(lead.node);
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
        // La ganzúa (T3.1) la abre antes.
        this.lock -= RAID_STEP * lockpick(pack);
        if (this.lock <= 1e-6) {
          this.note({ kind: 'open' });
          for (const b of pack) {
            b.gold = Math.min(this.setup.carry, this.left);
            this.left -= b.gold;
            this.looters.add(b.id);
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
   * antes que ellos (sin salir al patio mientras aguante la puerta). Si hay guardia esperando (en
   * el patio o en la cámara), acuden a su lado: se pelea todos juntos y no de uno en uno. A los
   * que manda el jugador, a su sala, y allí se quedan.
   */
  private chase(t: number): void {
    const route = this.setup.route;
    const pack = this.bands().filter(alive);
    const lead = pack[0]!;
    const busy = !!lead.to || this.planta(lead.node);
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
    const yardHeld = this.defs().some((g) => g.guard && !g.balcon && this.here(g, YARD));
    const vault = route.at(-1);
    const vaultHeld =
      !yardHeld &&
      !!vault &&
      this.defs().some((g) => this.keepers.has(g.id) && this.here(g, vault));
    for (const d of this.defs()) {
      if (!alive(d) || !d.awake || d.to) continue;
      const open = (n: string) =>
        n !== OUT && (n !== YARD || this.doorOpen || d.guard || yardHeld || d.node === YARD);
      let goal: string | undefined;
      if (d.hold) goal = d.hold;
      else {
        if (d.worker) continue;
        // El del balcón sigue arriba mientras estén en el patio; si entran, baja con los demás.
        const sitio = lead.to ?? lead.node;
        if (d.balcon && (sitio === YARD || sitio === OUT)) continue;
        if (this.bands().some((b) => this.here(b, d.node))) continue;
        const reach = ahead.filter(([n]) => open(n));
        // Si los de guardia esperan (en el patio o en la cámara) o ya están peleando con alguien,
        // a su lado.
        const brawl = yardHeld
          ? YARD
          : vaultHeld
            ? vault
            : !lead.to && busy && open(lead.node)
              ? lead.node
              : undefined;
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

  /** Los rasgos (`core/rasgos.ts`): es la casa, y la cámara del tesoro. */
  protected override readonly enCasa = true;

  protected override enCamara(u: Fighter): boolean {
    const vault = this.setup.route.at(-1);
    return !!vault && u.node === vault;
  }

  /**
   * Las dos líneas, como en las demás peleas: el cuerpo a cuerpo, las cargas y los agarres solo
   * alcanzan a los de delante (los que pegan de cerca y no huyen); si no queda ninguno, a los de
   * detrás. Los tiros y las áreas, a todos.
   */
  protected override reach(u: Fighter, foes: Fighter[], move: MoveId): Fighter[] {
    if (!cuerpoACuerpo(u) || u.colado) return foes;
    if (!['golpe', 'carga', 'agarre', 'desgarro'].includes(move)) return foes;
    // (El que acecha está detrás; al que se ha colado llega cualquiera.)
    const near = foes.filter(
      (f) => !!f.colado || (cuerpoACuerpo(f) && !this.huyendo(f) && !this.acechando(f)),
    );
    if (near.length) return near;
    const quedan = foes.filter((f) => !this.huyendo(f));
    return quedan.length ? quedan : foes;
  }

  protected override levantado(u: Fighter): void {
    u.down = false;
    this.fell = this.fell.filter((id) => id !== u.id);
  }

  /** Lo que lleva encima: el que carga oro puede escabullirse con él (huir, T3.1). */
  protected override loot(u: Fighter): number {
    return u.gold;
  }

  /** Se escabulle con lo que lleva: deja la pelea y se pierde de vista con el oro. */
  protected override flee(u: Fighter): void {
    u.intent = undefined;
    this.emit({ kind: 'flee', from: u.id });
    this.escape(u);
  }

  /** Se pierde de vista con lo que lleva (lo de la cámara, si llegó a cargar). */
  private escape(b: Fighter): void {
    b.gone = true;
    this.stolen += b.gold;
    if (this.looters.has(b.id)) this.away++;
    this.note({ kind: 'escape', id: b.id, gold: b.gold });
  }

  private finish(): void {
    // Se acabó el tiempo: los que quedan se van con lo que lleven.
    for (const b of this.bands()) if (alive(b)) this.escape(b);
    const bands = this.bands();
    const full = (d: Defender) => d.full ?? d.hp;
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
            return [d.id, u ? Math.max(0, u.hp) / VIDA / (d.full ?? d.hp) : 1];
          }),
      ),
      stolen: this.stolen,
      recovered: this.recovered,
      looted: this.looters.size,
      away: this.away,
      grade: raidGrade(this.looters.size, this.away),
      ...(Object.keys(this.mata).length ? { mata: this.mata } : {}),
      ...(this.ardio ? { fuego: true } : {}),
      over: Object.fromEntries(
        this.setup.defenders
          .filter((d) => !d.worker && this.fell.includes(d.id))
          .map((d) => [d.id, overOf(this.unit(d.id)?.over ?? 0, full(d) * VIDA)] as const),
      ),
    };
  }
}

/**
 * El registro de un asalto. Los informes de antes del registro común traen `steps` (`RaidStep`):
 * se pasan a `RaidEntry` (el golpe, la cura y la caída con el registro común) para verlos igual.
 */
export function raidLog(plan: Pick<RaidPlan, 'log' | 'steps'>): RaidEntry[] {
  if (plan.log) return plan.log;
  // Quién le pegó por última vez a cada uno (los viejos no lo apuntaban al caer).
  const last = new Map<string, string>();
  return (plan.steps ?? []).map((s): RaidEntry => {
    switch (s.k) {
      case 'hit':
        last.set(s.id, s.from);
        return {
          t: s.t,
          kind: 'hit',
          from: s.from,
          to: s.id,
          amount: s.amount,
          dealt: s.amount,
          crit: !!s.crit,
        };
      case 'heal':
        return { t: s.t, kind: 'heal', from: s.from, to: s.id, amount: s.amount, dealt: s.amount };
      case 'skill':
        return { t: s.t, kind: 'skill', from: s.id, skill: s.skill };
      case 'chance':
        return { t: s.t, kind: 'chance', from: s.id };
      // El oro del bandido que cae ya lo dice su saco (`loot`).
      case 'fall':
      case 'down':
        return { t: s.t, kind: 'down', from: last.get(s.id) ?? s.id, to: s.id };
      default: {
        const { k, ...rest } = s;
        return { ...rest, kind: k } as RaidEntry;
      }
    }
  });
}

/** Un asalto en marcha, lo juegue el motor que sea (lo que usan la escena y el anochecer). */
export interface AssaultRun {
  readonly units: Fighter[];
  readonly log: RaidEntry[];
  readonly orders: RaidOrder[];
  readonly step: number;
  readonly t: number;
  readonly result: AssaultResult | null;
  defs(): Fighter[];
  bands(): Fighter[];
  unit(id: string): Fighter | undefined;
  plan(): RaidPlan;
  order(o: RaidOrderInput): boolean;
  tick(): void;
  run(): AssaultResult;
  /** Desde T3.2 (v2): lo que puede hacer ahora cada uno de casa y si se le ha tocado. */
  choices?(id: string): HeroChoices;
  touched?(id: string): boolean;
  /** Desde 4d: si «Auto» sigue encendido (tocar un botón lo apaga). */
  readonly autoOn?: boolean;
  /** Los sucesos de la pelea (v2; a quién pegó cada uno, para la flecha fina del tapado). */
  readonly events?: readonly FightEvent[];
}

/**
 * El asalto de un montaje con el motor de su versión (`setup.engine`): la v1, con su copia
 * congelada (`motor/v1/assault.ts`: con Beta apagada se juega como antes); la en uso, con
 * `Assault`. `rng`: la semilla o el generador del montaje (sigue su misma secuencia).
 */
export function newAssault(
  setup: AssaultSetup,
  rng: Rng | string,
  orders: readonly RaidOrder[] = [],
): AssaultRun {
  // (Las órdenes de la v2 que la v1 no conoce, como `respond`, no le llegan nunca: no valen.)
  if ((setup.engine ?? 1) < 2) return new AssaultV1(setup, rng, orders as readonly V1Order[]);
  return new Assault(setup, rng, orders);
}

/** Juega el asalto entero (con el motor de su versión): sin órdenes o repitiendo las del jugador. */
export function simulate(
  setup: AssaultSetup,
  rng: Rng | string,
  orders: readonly RaidOrder[] = [],
): AssaultResult {
  return newAssault(setup, rng, orders).run();
}

/**
 * De cada diez asaltos como el que podría venir esta noche, cuántos se repelerían (sin que nadie
 * se lleve nada). Sirve para planear la defensa (no cambia la partida). Con mucha gente en casa
 * cada asalto cuesta lo suyo: se juegan de uno en uno (`next`), para que la interfaz los reparta
 * sin quedarse parada (`ui/useDefense.ts`), y `key` dice cuándo saldría lo mismo.
 */
export interface OddsRun {
  /** Con la misma clave, el mismo resultado: todo lo que entra en la cuenta. */
  key: string;
  /** Juega el siguiente asalto; al acabar el último, lo que se aguanta (0–1). */
  next(): number | null;
}

export function holdRun(
  s: GameState,
  strength: number,
  tries = 10,
  /** Las bandas que podrían venir, por turno. */
  bandas: readonly number[] = [bandaDe(s.raid?.band)],
): OddsRun {
  const banda = (i: number) => bandas[i % bandas.length];
  const graph = raidGraph(s.building);
  const seed = (i: number) => new Rng(`aguante-${s.day}-${i}`);
  // El primer montaje lleva todo lo de casa (los demás solo cambian por los dados). Del oro solo
  // importa cuántos bandidos podrían cargar: si no, cada moneda de la caja obligaba a repetirlo.
  const first = assaultSetup(s, strength, seed(0), graph, banda(0));
  const loads = Math.min(first.bandits.length + 1, Math.ceil(first.gold / first.carry));
  const key = JSON.stringify([
    s.day,
    strength,
    tries,
    ...(first.banda === undefined ? [] : [bandas]),
    { ...first, graph: [...graph], gold: loads },
  ]);
  let i = 0;
  let held = 0;
  return {
    key,
    next() {
      const rng = seed(i);
      const r = simulate(assaultSetup(s, strength, rng, graph, banda(i)), rng);
      if (gradeOf(r) === 'repelido') held++;
      return ++i >= tries ? held / tries : null;
    },
  };
}

export function holdOdds(
  s: GameState,
  strength: number,
  tries = 10,
  bandas?: readonly number[],
): number {
  const run = holdRun(s, strength, tries, bandas);
  let out = run.next();
  while (out === null) out = run.next();
  return out;
}
