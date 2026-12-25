/**
 * El salón y sus visitantes: el Atractivo de la casa, cuánta gente viene cada día y de qué tipo,
 * a cuántos se atiende, lo que deja la caja y lo que pasa por tenerlos (fama, espías, peleas).
 * También la vecindad entre salas. TS puro: el reducer, la interfaz y la escena lo comparten.
 */
import { DECOR, FACADE } from '../data/custom';
import type { RoomType } from '../data/rooms';
import type { VisitorKind } from '../data/visitors';
import { VISITORS } from '../data/visitors';
import {
  BEER_COIN,
  BRAWL_BASE,
  BRAWL_NAIPES,
  BRAWL_PER_VISITOR,
  NOBLE_APPEAL,
  RAID_FROM,
  SEAT_TURNS,
  SERVE_BASE,
  SERVE_PER_WORK,
  FEAR_VISITS,
  TIP_ALL,
  TIP_BASE,
  TIP_PER_LEVEL,
  TROPHY_APPEAL,
  TROPHY_SLOTS,
  VISIT_BASE,
  VISIT_PER_APPEAL,
  VISIT_PER_REP,
  salonAppeal,
} from './balance';
import type { Building, GameState, Room } from './model';
import { Rng } from './rng';
import { active, isShaft } from './rooms';
import { workIn } from './workers';
import { type Msg, msg, t } from '../textos';

/** El salón en uso (o null si está roto o en obras). */
export function salonOf(b: Building): Room | null {
  const r = b.rooms.find((x) => x.type === 'salon');
  return r && active(r).level > 0 ? r : null;
}

/** Salas en uso de un tipo pegadas a otra por un lado (en la misma planta, sin escalera en medio). */
export function besides(b: Building, r: Room, type: RoomType): boolean {
  return b.rooms.some((o) => {
    if (o === r || o.type !== type || active(o).level === 0) return false;
    if (o.floor > r.floor + r.h - 1 || o.floor + o.h - 1 < r.floor) return false;
    if (o.col + o.w === r.col) return !isShaft(b, r.col);
    if (o.col === r.col + r.w) return !isShaft(b, o.col);
    return false;
  });
}

/** Lo que gana o pierde una sala por lo que tiene al lado (o debajo). */
export interface Neighbor {
  good: boolean;
  text: string;
}

export function neighborsOf(b: Building, r: Room): Neighbor[] {
  const out: Neighbor[] = [];
  if (active(r).level === 0) return out;
  if (r.type === 'cocina' && besides(b, r, 'salon'))
    out.push({ good: true, text: t('vecinos.cocina_salon') });
  if (r.type === 'salon' && besides(b, r, 'cocina'))
    out.push({ good: true, text: t('vecinos.salon_cocina') });
  if (r.type === 'bodega' && r.floor < 0) out.push({ good: true, text: t('vecinos.bodega_abajo') });
  if (r.type === 'bodega' && r.floor >= 0)
    out.push({ good: false, text: t('vecinos.bodega_arriba') });
  if ((r.type === 'dormitorio' || r.type === 'veteranos') && besides(b, r, 'salon'))
    out.push({ good: false, text: t('vecinos.camas_salon') });
  if (r.type === 'salon' && (besides(b, r, 'dormitorio') || besides(b, r, 'veteranos')))
    out.push({ good: false, text: t('vecinos.salon_camas') });
  return out;
}

/** El ruido del salón llega a los dormitorios de al lado. */
export const noisyBeds = (b: Building) =>
  b.rooms.some(
    (r) =>
      (r.type === 'dormitorio' || r.type === 'veteranos') &&
      active(r).level > 0 &&
      besides(b, r, 'salon'),
  );

/**
 * Los trofeos que pueden ir a la pared del salón. Los grandes de los jefes se quedan guardados hasta
 * que haya decoración por salas (usuario, 25 dic).
 */
export const enPared = (s: Pick<GameState, 'trophies'>) => s.trophies.filter((t) => !t.jefe);

/** Atractivo: el salón (nivel y altura), su decoración, la fachada y los trofeos de la pared. */
export function appeal(s: GameState): number {
  const r = salonOf(s.building);
  if (!r) return 0;
  const c = s.custom;
  return (
    salonAppeal(r.level) +
    (r.h > 1 ? 2 : 0) +
    (c?.decor ?? []).reduce((a, id) => a + DECOR[id].appeal, 0) +
    (c?.facade ?? []).reduce((a, id) => a + FACADE[id].appeal, 0) +
    Math.min(enPared(s).length, TROPHY_SLOTS) * TROPHY_APPEAL
  );
}

/** Plazas del salón: dos taburetes por mesa, más mesas cuanto más ancho (y las de la galería). */
export function seatsOf(b: Building): number {
  const r = salonOf(b);
  if (!r) return 0;
  const was = r.works?.from ?? r;
  return Math.max(1, was.w * 2 - 1) * 2 + gallerySeats(was);
}

/**
 * Plazas de la galería del salón de dos alturas (boceto E1): tres mesas arriba, contra la pared
 * del fondo, si es de tres huecos (en los más estrechos no cabe con su escalera).
 */
export function gallerySeats(r: { w: number; h: number }): number {
  return r.h > 1 && r.w >= 3 ? 6 : 0;
}

/** A cuántos se puede atender hoy: los de la barra y, con la cocina al lado, alguno más. */
export function serveCap(s: GameState): number {
  const r = salonOf(s.building);
  if (!r) return 0;
  return (
    SERVE_BASE + workIn(s, 'salon') * SERVE_PER_WORK + (besides(s.building, r, 'cocina') ? 2 : 0)
  );
}

export interface DayVisitors {
  /** Los que han venido y los que se han podido atender. */
  total: number;
  served: number;
  /** Raciones y jarras que se tomaron los atendidos (de lo que había guardado). */
  fed: number;
  drank: number;
  kinds: Record<VisitorKind, number>;
  /** Lo que dejan en la caja los atendidos: la cena, la cerveza y las propinas. */
  coins: number;
  /** De eso, las propinas de los bien atendidos (con cena y jarra). */
  tips: number;
  /** Los caminos dan miedo: hoy viene menos gente (`roadFear`). */
  fear: boolean;
}

const KINDS = Object.keys(VISITORS) as VisitorKind[];

/**
 * Los visitantes de un día: siempre los mismos para el mismo día y la misma casa (sale de la
 * semilla), así la caja se puede repartir en entregas y la escena enseña la misma gente.
 */
export function visitorsOf(s: GameState, day: number): DayVisitors {
  const kinds: Record<VisitorKind, number> = { campesino: 0, mercader: 0, noble: 0, espia: 0 };
  const seats = seatsOf(s.building);
  const fear = (s.roadFear ?? 0) >= day;
  if (!seats) return { total: 0, served: 0, fed: 0, drank: 0, kinds, coins: 0, tips: 0, fear };
  const rng = new Rng(`${s.seed}:visitas:${day}`);
  const a = appeal(s);
  const want =
    (VISIT_BASE + s.rep * VISIT_PER_REP + a * VISIT_PER_APPEAL + rng.int(-1, 1)) *
    (fear ? FEAR_VISITS : 1);
  const total = Math.max(1, Math.min(Math.round(seats * SEAT_TURNS), Math.round(want)));
  // Quién es cada uno: los nobles piden Atractivo; los mercaderes, fama; el espía, un gremio
  // con algo que robar.
  for (let i = 0; i < total; i++) {
    const r = rng.next();
    if (a >= NOBLE_APPEAL && r < 0.08 + (a - NOBLE_APPEAL) * 0.02) kinds.noble++;
    else if (r < 0.25 + Math.min(0.25, s.rep / 1600)) kinds.mercader++;
    else kinds.campesino++;
  }
  if (day >= RAID_FROM && kinds.campesino > 0 && rng.chance(0.12)) {
    kinds.campesino--;
    kinds.espia++;
  }
  const served = Math.min(total, Math.round(serveCap(s)));
  // Se atiende antes a quien más gasta; sin raciones guardadas, solo beben.
  let left = served;
  let food = Math.max(0, Math.floor(s.food));
  let beer = Math.max(0, Math.floor(s.beer));
  let fed = 0;
  let coins = 0;
  let tips = 0;
  // Propinas: un salón mejor (y que atiende a todos) anima a dejar algo.
  const level = salonOf(s.building)!.level;
  const mood = (TIP_BASE + TIP_PER_LEVEL * level) * (served >= total ? TIP_ALL : 1);
  for (const k of ['noble', 'mercader', 'campesino', 'espia'] as const) {
    const n = Math.min(left, kinds[k]);
    const f = Math.min(n, food);
    const d = Math.min(n, beer);
    coins += f * VISITORS[k].spend;
    food -= f;
    beer -= d;
    fed += f;
    left -= n;
    // Bien atendido: con su cena y su jarra.
    const tip = VISITORS[k].tip;
    for (let i = 0; i < Math.min(f, d); i++)
      if (tip.chance > 0 && rng.chance(Math.min(1, tip.chance * mood)))
        tips += rng.int(tip.min, tip.max);
  }
  const drank = Math.min(served, Math.max(0, Math.floor(s.beer)));
  coins += drank * BEER_COIN + tips;
  return { total, served, fed, drank, kinds, coins, tips, fear };
}

/** Probabilidad de pelea en el salón con esta gente. */
export const brawlChance = (s: GameState, v: DayVisitors) =>
  v.total === 0
    ? 0
    : BRAWL_BASE +
      BRAWL_PER_VISITOR * Math.max(0, v.total - 6) +
      ((s.custom?.decor ?? []).includes('naipes') ? BRAWL_NAIPES : 0);

/** «5 campesinos y 1 mercader» para los resúmenes (un mensaje: se guarda en la carta). */
export function visitorList(v: DayVisitors): Msg {
  return msg('general.lista', {
    xs: KINDS.filter((k) => v.kinds[k] > 0).map((k) =>
      msg(`visitantes.cuantos.${k}`, { n: v.kinds[k] }),
    ),
  });
}
