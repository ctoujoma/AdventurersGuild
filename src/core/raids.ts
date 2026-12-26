/**
 * Asaltos a la taberna: cuanto más famoso y rico es el gremio, más apetece a los bandidos.
 * Se programan con unos días de antelación (a veces llega un chivatazo) y se pelean sala a
 * sala (core/assault.ts). Acaban por grados (`RaidGrade`): repelido (no se llevan nada: tregua y
 * botín), se llevaron algo o saqueo; solo se llevan lo que sacan de la cámara los que llegan a
 * ella. Todo se aplica sobre el estado ya copiado al terminar el día.
 */
import { bandaDe, bandasCon, eligeBanda } from './bandas';
import { isBeta } from './motor/beta';
import { chapas, duelos, trasPelea } from './gestas';
import { bandKey, beatenBy, defeated } from './bestiary';
import { healthOf, hpOf, setHp, woundChip } from './health';
import { DOG_TIPOFF } from '../data/custom';
import {
  BANDS,
  RAID_FIGHT,
  RAID_LOST,
  RAID_OPEN,
  RAID_WON,
  TIPOFFS,
  bandParams,
} from '../data/raids';
import { msg, type Params, type Txt } from '../textos';
import {
  RAID_BASE,
  RAID_FROM,
  RAID_MAX_CHANCE,
  TOWER_DETER,
  RAID_NOTORIETY,
  RAID_XP,
  RAID_SACK_REP,
  RAID_SOME_REP,
  SPY_DAYS,
  SPY_RISK,
  rangoTope,
  DOWNED_HP,
  RAID_DEATH,
  RAID_FALL_DEATH,
  deathOdds,
} from './balance';
import {
  YARD,
  assaultSetup,
  banditCount,
  gradeOf,
  holdOdds,
  holdRun,
  likelyStrength,
  raidLog,
  raidSeed,
  simulate,
} from './assault';
import { THREAT_RAIDS, threatOf } from './events';
import { emptyStats } from './feats';
import type { DawnEvent, Gana, GameState, Report } from './model';
import { levelUp } from './resolve';
import { descubreGafe } from './ficha';
import { applyFight, duelo } from './applyFight';
import { Rng } from './rng';
import { priceOf } from './gear';

/** Fama más riqueza a la vista: lo que atrae a los bandidos. */
export function notoriety(s: GameState): number {
  const treasure = s.inventory.reduce((a, i) => a + priceOf(i), 0);
  const trophies = s.trophies.reduce((a, t) => a + t.value, 0);
  const unrest = threatOf(s) >= THREAT_RAIDS ? REVUELO : 0;
  return Math.round(s.rep + s.gold / 40 + (treasure + trophies) / 12 + unrest);
}
/** Lo que suma la comarca revuelta a lo que se habla del gremio. */
const REVUELO = 40;

/**
 * Lo que cuenta para la fuerza de la banda. Con Beta, sin la amenaza: ya decide qué banda viene
 * (`eligeBanda`), y las dos cosas juntas se pasaban.
 */
const tienta = (s: GameState) =>
  notoriety(s) - (isBeta() && threatOf(s) >= THREAT_RAIDS ? REVUELO : 0);

/** La fuerza del asalto que podría venir esta noche (el anunciado, si lo hay). */
export const fuerzaPosible = (s: GameState) => likelyStrength(s, tienta(s));

/** Las bandas que podrían venir esta noche (la anunciada, si la hay). */
export const bandasPosibles = (s: GameState): number[] =>
  s.raid ? [bandaDe(s.raid.band)] : bandasCon(threatOf(s), ultimaBanda(s));

const ultimaBanda = (s: GameState) => (s.lastRaid ? bandaDe(s.lastRaid.band) : undefined);

/** La banda del asalto que se prepara. */
export const nuevaBanda = (s: GameState, rng: Rng): Txt =>
  isBeta() ? eligeBanda(rng, threatOf(s), ultimaBanda(s)) : rng.pick(BANDS);

/** Probabilidad de que una banda se fije en el gremio esta noche. */
export function raidChance(s: GameState): number {
  if (s.day < RAID_FROM || (s.truce ?? 0) > s.day || s.raid) return 0;
  // Si un espía estudió la casa hace poco, la banda ya sabe por dónde entrar.
  const spied = s.scout !== undefined && s.day - s.scout <= SPY_DAYS ? SPY_RISK : 0;
  const deter = s.fac.torre >= 3 ? TOWER_DETER : 1;
  return Math.max(
    0,
    Math.min(RAID_MAX_CHANCE, ((notoriety(s) - RAID_NOTORIETY) / 600 + spied) * deter),
  );
}

const defendersOf = (s: GameState) => s.heroes.filter((h) => h.status === 'ok');

/** De cada diez asaltos como el que vendría esta noche, cuántos se pararían en seco. */
export const defense = (s: GameState) => holdOdds(s, fuerzaPosible(s), 10, bandasPosibles(s));

/** Lo mismo que `defense`, de asalto en asalto (para la interfaz: `ui/useDefense.ts`). */
export const defenseRun = (s: GameState) => holdRun(s, fuerzaPosible(s), 10, bandasPosibles(s));

/** Chivatazo: más fácil con un explorador en casa o con la sala de mapas. */
function tipoff(s: GameState, rng: Rng, events: DawnEvent[], firstTry: boolean): void {
  const raid = s.raid!;
  const scout = defendersOf(s).find((h) => h.cls === 'explorador');
  const p =
    (firstTry ? RAID_BASE : 0.25) +
    (scout ? 0.2 : 0) +
    (s.fac.mapas >= 1 ? 0.15 : 0) +
    (s.custom?.dog ? DOG_TIPOFF : 0);
  // Desde la torre del vigía se ven venir siempre.
  if (s.fac.torre < 1 && !rng.chance(p)) return;
  raid.warned = true;
  const days = raid.day - s.day;
  const text =
    s.fac.torre >= 1
      ? msg('asaltos.chivatazo_torre', bandParams(raid.band))
      : scout
        ? msg('asaltos.chivatazo_explorador', bandParams(raid.band, { heroe: scout.name }))
        : msg(`asaltos.chivatazos.${rng.int(0, TIPOFFS.length - 1)}`, bandParams(raid.band));
  events.push({ t: msg('asaltos.chivatazo', { texto: text, dias: days }), k: 'bad' });
}

/**
 * Programa asaltos, da chivatazos y resuelve el de esta noche. Devuelve el informe, si hay.
 * `odds` escala la probabilidad de que se fijen en el gremio (menos con el juego cerrado).
 */
export function stepRaids(s: GameState, rng: Rng, events: DawnEvent[], odds = 1): Report | null {
  if (!s.raid) {
    if (!rng.chance(raidChance(s) * odds)) return null;
    const strength = 8 + rangoTope(s.rep) * 5 + Math.floor(tienta(s) / 15) + rng.int(-2, 3);
    s.raid = { day: s.day + rng.int(2, 4), band: nuevaBanda(s, rng), strength, warned: false };
    tipoff(s, rng, events, true);
    return null;
  }
  if (s.day < s.raid.day) {
    if (!s.raid.warned) tipoff(s, rng, events, false);
    return null;
  }
  return resolveRaid(s, rng, events);
}

function resolveRaid(s: GameState, rng: Rng, events: DawnEvent[]): Report {
  const raid = s.raid!;
  s.raid = null;
  const stats = (s.stats ??= emptyStats());
  // Jugado en directo esta noche: lo que pasó. Si no, se juega solo (con su semilla).
  const live = s.raidLive?.result ?? null;
  delete s.raidLive;
  const seed = new Rng(raidSeed(s));
  const fight =
    live ?? simulate(assaultSetup(s, raid.strength, seed, undefined, bandaDe(raid.band)), seed);
  const ds = s.heroes.filter((h) => fight.fought.includes(h.id));
  const fallen = new Set(fight.fell);
  const names: Txt = ds.length
    ? msg('general.lista', { xs: ds.map((h) => h.name) })
    : msg('asaltos.nadie');
  const band = bandParams(raid.band);
  /** Una frase de una lista de asaltos, elegida por posición. */
  const line = (key: string, list: readonly string[], p: Params = band) =>
    msg(`asaltos.${key}.${rng.int(0, list.length - 1)}`, p);
  const body: Txt[] = [line('asalto_empieza', RAID_OPEN)];
  const chips: Report['chips'] = [];
  const chip = (key: string, p: Params, k: 'good' | 'bad' | 'info') =>
    chips.push({ t: msg(`asaltos.${key}`, p), k });
  // Por grados: solo se llevan algo los que llegaron a la cámara y salieron con ello. Los grados
  // salen del motor nuevo (Beta); con la v1, como antes: repelido o saqueo.
  const graded = fight.grade !== undefined;
  const grade = gradeOf(fight);
  const won = grade === 'repelido';
  const sacked = grade === 'saqueo';
  const key = bandKey(raid.band);
  if (key) (won ? defeated : beatenBy)(s, key);
  const hurt = s.heroes.filter((h) => fallen.has(h.id));
  const steps = raidLog(fight.plan);
  const { start, route, balcon } = fight.plan;
  const guards = s.heroes.filter((h) => h.guard && (start[h.id] === route[0] || h.id === balcon));
  const roomName = (id: string) => {
    const r = s.building.rooms.find((x) => x.id === id);
    return r
      ? msg('general.minus', { x: msg(`salas.salas.${r.type}.nombre`) })
      : msg('asaltos.la_casa');
  };

  // Lo que se cuenta: el patio, la puerta, las salas y la cámara.
  if (guards.length)
    body.push(
      msg('asaltos.guardia', {
        linea: line('asalto_pelea', RAID_FIGHT, { heroe: guards[0]!.name }),
        rota: steps.some((x) => x.kind === 'broke'),
        muchos: guards.length > 1,
      }),
    );
  else if (steps.some((x) => x.kind === 'broke')) body.push(msg('asaltos.sin_guardia'));
  const rooms = [
    ...new Set(steps.flatMap((x) => (x.kind === 'fight' && x.at !== YARD ? [x.at] : []))),
  ];
  if (rooms.length)
    body.push(
      msg('asaltos.salas', {
        salas: rooms.map((r) => roomName(r)),
        hay: ds.length > 0,
        grupo: names,
      }),
    );
  if (!ds.length) body.push(msg('asaltos.asalto_vacio'));
  if (steps.some((x) => x.kind === 'open'))
    body.push(
      msg((graded ? !won : fight.stolen > 0) ? 'asaltos.camara_saqueo' : 'asaltos.camara_nada'),
    );
  else if (steps.some((x) => x.kind === 'lock')) body.push(msg('asaltos.cerradura'));

  if (fight.recovered > 0) chip('chip_recuperado', { n: fight.recovered }, 'good');
  // El gafe oculto se descubre tras su primera pelea (con Beta: los grados son del motor nuevo).
  for (const h of descubreGafe(ds, graded ? 2 : 1)) chip('chip_gafe', { heroe: h.name }, 'info');
  if (won) {
    const loot = rng.int(15, 45) + fight.downed * 5;
    const truce = rng.int(8, 12);
    s.gold += loot;
    s.rep += 4;
    s.truce = s.day + truce;
    stats.raids++;
    if (ds.length && !hurt.length) stats.cleanRaids = (stats.cleanRaids ?? 0) + 1;
    body.push(line('asalto_ganado', RAID_WON));
    chip('chip_repelido', {}, 'good');
    chip('chip_botin', { n: loot }, 'good');
    chip('chip_mas_rep', { n: 4 }, 'good');
    chip('chip_tregua', { n: truce }, 'info');
    // Pelear de verdad es lo que hace subir de nivel (el patio, no).
    for (const h of ds) {
      h.morale = Math.min(100, h.morale + 8);
      h.xp += RAID_XP;
      chips.push(...levelUp(s, h));
    }
  } else {
    // Se llevaron algo (unos pocos salieron con lo suyo) o saqueo (salió la mayoría).
    const repLoss = sacked ? RAID_SACK_REP : RAID_SOME_REP;
    s.gold = Math.max(0, s.gold - fight.stolen);
    s.rep = Math.max(0, s.rep - repLoss);
    s.truce = s.day + rng.int(4, 6);
    body.push(sacked ? line('asalto_perdido', RAID_LOST, {}) : msg('asaltos.asalto_algo', band));
    if (graded) chip(sacked ? 'chip_saqueo_grado' : 'chip_algo', {}, 'bad');
    if (fight.stolen > 0) chip('chip_saqueo', { n: fight.stolen }, 'bad');
    chip('chip_menos_rep', { n: repLoss }, 'bad');
    // Los que salen de la cámara con vida se llevan algo del arcón (nunca lo que los héroes
    // llevan puesto): en un saqueo, hasta dos cosas y quizá un trofeo; si no, como mucho una.
    const away = fight.away ?? fight.escaped;
    for (let i = 0; i < Math.min(sacked ? 2 : 1, away) && s.inventory.length; i++) {
      if (i > 0 && !rng.chance(0.5)) break;
      const it = s.inventory.splice(rng.int(0, s.inventory.length - 1), 1)[0]!;
      chip('chip_robado', { objeto: it.name }, 'bad');
    }
    // (Los grandes de los jefes, no: pesan demasiado.)
    const cabe = s.trophies.filter((t) => !t.jefe);
    if (sacked && cabe.length && rng.chance(0.25)) {
      const t = cabe[rng.int(0, cabe.length - 1)]!;
      s.trophies.splice(s.trophies.indexOf(t), 1);
      chip('chip_robado_trofeo', { trofeo: t.name }, 'bad');
    }
    for (const h of ds) h.morale = Math.max(0, h.morale - (sacked ? 10 : 5));
  }
  // La vida que le queda a cada uno; quien cayó, grave (y, muy raro, no lo cuenta: según lo
  // brutal del golpe que le tumbó, CB5).
  const kill = (h: (typeof s.heroes)[number]) => {
    h.status = 'muerto';
    delete h.guard;
    delete h.job;
    delete h.worn;
    s.fallen.unshift({
      id: h.id,
      name: h.nick ? msg('general.apodado', { nombre: h.name, apodo: h.nick }) : h.name,
      epitaph: msg('asaltos.epitafio', { ...band, dia: s.day }),
    });
    stats.lastDeath = s.day;
    chip('chip_caido', { heroe: h.name, sexo: h.sex }, 'bad');
  };
  if (graded) {
    // Con Beta, la regla de todas las peleas (`applyFight`, T4.1 y U7): la vida que deja la pelea
    // (nunca la sube), quien cae grave y, de los que caen, muy raro, alguno no lo cuenta; el
    // cobarde huye a tiempo y el clérigo salva a veces; el leal sufre el doble.
    const party = s.heroes.filter((h) => fallen.has(h.id) || fight.hp?.[h.id] !== undefined);
    const was = new Map(party.map((h) => [h.id, hpOf(h)]));
    const out = applyFight(
      party,
      { downed: fight.fell, hp: fight.hp, over: fight.over },
      { death: RAID_FALL_DEATH, plain: RAID_DEATH, onlyDown: true },
      rng,
    );
    const dead = out.fallen.filter((f) => f.fate === 'muere').map((f) => f.hero);
    for (const f of out.fallen)
      if (f.fate === 'cobarde') body.push(msg('informes.cobarde', { heroe: f.hero.name }));
      else if (f.fate === 'clerigo')
        body.push(msg('informes.salvado', { heroe: f.hero.name, curandero: f.healer!.name }));
    for (const h of party) {
      if (dead.includes(h)) kill(h);
      else if ((out.downed.includes(h) || hpOf(h) < was.get(h.id)!) && healthOf(h) !== 'sano')
        chips.push({ t: woundChip(h), k: 'bad' });
    }
    if (dead.length)
      for (const h of ds) if (!dead.includes(h)) h.morale = Math.max(0, h.morale - duelo(h, s.fac));
  } else
    for (const h of s.heroes) {
      const end = fight.hp?.[h.id];
      if (fallen.has(h.id)) {
        if (rng.chance(deathOdds(RAID_FALL_DEATH, fight.over?.[h.id], RAID_DEATH))) {
          kill(h);
          continue;
        }
        setHp(h, rng.range(DOWNED_HP[0], DOWNED_HP[1]));
      } else if (end !== undefined && end < hpOf(h)) setHp(h, end);
      else continue;
      if (healthOf(h) !== 'sano') chips.push({ t: woundChip(h), k: 'bad' });
    }
  // Los rasgos que se ganan (Beta).
  const gana: Gana[] = [];
  if (graded) {
    const vivos = ds.filter((h) => h.status !== 'muerto');
    gana.push(
      ...trasPelea(
        s,
        vivos,
        ds.length,
        {
          won,
          downed: ds.filter((h) => fallen.has(h.id)).map((h) => h.id),
          mata: fight.mata,
          contra: fight.fuego ? ['fuego'] : [],
        },
        new Rng(`gesta-${s.day}`),
      ),
      ...duelos(
        s,
        vivos,
        ds.filter((h) => h.status === 'muerto'),
      ),
    );
    chips.push(...chapas(s, gana));
  }
  for (const w of s.workers) if (fallen.has(w.id)) chip('chip_golpes', { nombre: w.name }, 'bad');
  for (const h of ds) h.history.push(msg('asaltos.historial', { dia: s.day, banda: raid.band }));

  events.push({
    t: won
      ? msg('asaltos.aviso_ganado', { ...band, grupo: names, muchos: ds.length > 1 })
      : fight.stolen > 0
        ? msg(sacked ? 'asaltos.aviso_robo' : 'asaltos.aviso_algo', { ...band, n: fight.stolen })
        : msg('asaltos.aviso_arcon', band),
    k: won ? 'good' : 'bad',
  });
  s.lastRaid = {
    day: s.day,
    band: raid.band,
    bandits: graded ? fight.downed + fight.escaped : banditCount(raid.strength),
    defenders: ds.map((h) => h.id),
    won,
    ...(graded ? { grade } : {}),
    hurt: hurt.map((h) => h.id),
    stolen: fight.stolen,
    recovered: fight.recovered,
    plan: fight.plan,
  };
  return {
    id: `r${s.uid++}`,
    day: s.day,
    title: msg('asaltos.titulo', band),
    heroIds: ds.map((h) => h.id),
    who: names,
    outcome: won ? 'Éxito' : sacked ? 'Desastre' : 'Fracaso',
    body,
    chips,
    ...(gana.length ? { gana } : {}),
    read: false,
    raid: graded ? { won, grade } : { won },
  };
}

/** Esta noche hay asalto (se resuelve al pasar el día): ningún suceso nocturno esa noche. */
export const raidTonight = (s: GameState) => !!s.raid && s.raid.day <= s.day + 1;
