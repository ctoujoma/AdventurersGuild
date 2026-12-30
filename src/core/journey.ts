/**
 * El viaje de un grupo fuera, por partes y con sus sucesos, para la ficha «Encargo en curso» y
 * la tira animada. Sale fijo de una semilla (el mismo al cerrar y abrir) y no cambia la partida:
 * lo que de verdad pasa llega con el informe al volver.
 *
 * El tiempo del viaje va de 0 (sale) a 1 (vuelve, al acabar el último día): cada día es 1/días.
 */
import { AMENAZA_BICHO, BICHOS, FAMILIA_BICHO, TEXTO_BICHO, type BichoId } from '../data/bichos';
import type { BossKind } from '../data/bosses';
import {
  ARRIVE,
  CAMP,
  FIGHT,
  FOE_BY_TYPE,
  FOE_WORDS,
  LEAVE,
  LEGS,
  ROAD,
  WORK,
  type FoeKind,
  type LegId,
} from '../data/journey';
import { PLACE_INFO, placeMsg, type Terrain } from '../data/places';
import { outcomeLabel } from '../data/labels';
import { DAY_SECONDS, DUSK } from './balance';
import { bossOf, fightRoster } from './chains';
import { rivalMsg } from './grandes';
import type { BossFight, GameState, Mission, Outcome, QuestType } from './model';
import { Rng } from './rng';
import { planFights, questPlan } from './pruebas';
import { idText, msg, t, tr, tx, type Msg, type Txt } from '../textos';

export type { FoeKind, LegId };
export { LEGS };

export type JourneyKind =
  'camino' | 'llegada' | 'faena' | 'pelea' | 'jefe' | 'aviso' | 'noche' | 'vuelta';

/** Un suceso del viaje: en qué parte, en qué punto de ella (0–1) y en qué punto del total. */
export interface JourneyEvent {
  leg: LegId;
  at: number;
  t: number;
  kind: JourneyKind;
  text: string;
  /** El héroe que sale en la frase, si sale alguno. */
  heroId?: string;
}

/** Todo lo que la tira necesita, fijo para un grupo fuera. */
export interface Journey {
  /** Semilla para el paisaje y los detalles de la tira. */
  seed: string;
  type: QuestType;
  terrain: Terrain;
  place: string;
  days: number;
  boss?: BossKind;
  /** Si es un guardián de las expediciones (un gran encargo), su clave. */
  guardian?: string;
  /** Contra qué se pelea (la familia de enemigos que dibuja la tira). */
  foe: FoeKind;
  /** Cuál de ellos es (`data/bichos.ts`) y cuántos salen. */
  bicho: BichoId;
  cuantos: number;
  /**
   * Hay agua de por medio (el sitio es río, costa o pantano, o el texto habla de ahogados, pozos,
   * barcos…): los muertos que no descansan son ahogados en vez de esqueletos, y los bandidos,
   * contrabandistas en vez de saqueadores (usuario, 29 de noviembre).
   */
  wet?: boolean;
  /** Cuándo se pelea (del total, 0–1): la tira pone ahí a los enemigos. Sin pelea, nada. */
  fight?: { from: number; to: number };
  /** Uno de más (con Beta: la alarma de una prueba de Trampas que salió mal; ya va en `cuantos`). */
  more?: number;
  events: JourneyEvent[];
}

/** Dónde va ahora: el viaje y el momento. */
export interface JourneyNow {
  journey: Journey;
  /** Del total (0–1). */
  t: number;
  leg: LegId;
  /** De la parte de ahora (0–1). */
  legT: number;
  night: boolean;
  /** Si ahora están peleando (la tira pone a los enemigos y las poses de pelea; con jefe, no). */
  fighting: boolean;
  /** Parados ante el jefe, esperando a que el jugador diga. */
  waiting: boolean;
  /** Ya resuelto: cómo fue (la vuelta lo enseña; con jefe, caído o en retirada). */
  outcome?: Outcome;
  /** Quién va, con su aspecto (como en la pelea contra un jefe) y su estado. */
  crew: BossFight['heroes'];
  /** Lo que ya ha pasado, por orden. */
  past: JourneyEvent[];
  /** La pelea de verdad (ya jugada al empezar, `Mission.fight`): la tira la repite tal cual. */
  sim?: Mission['fight'];
  /** Cuánto lleva la pelea (0–1, de su principio a su final en el viaje). */
  fightU?: number;
}

/**
 * Cuándo se sabe cómo ha ido (del total): al acabar lo suyo. Ahí se resuelve el encargo y llega
 * el informe; la vuelta ya enseña cómo viene cada uno.
 */
export const RESOLVE_T = LEGS[2].from + (LEGS[2].to - LEGS[2].from) * 0.95;

/** Cuándo llega un grupo ante su jefe (del total): ahí se para hasta que el jugador diga. */
export const BOSS_T = LEGS[2].from + (LEGS[2].to - LEGS[2].from) * 0.6;

/**
 * Cuándo se resuelve un grupo (del total): con jefe, al llegar a él (y espera al jugador); con
 * pelea, al acabarla (así la tira enseña cómo acaba de verdad); si no, al acabar lo suyo.
 */
export function resolveAt(m: Mission): number {
  const j = journey(m);
  return j.boss ? BOSS_T : j.fight ? j.fight.to : RESOLVE_T;
}

const legOf = (t: number) => LEGS.find((l) => t < l.to) ?? LEGS[LEGS.length - 1]!;
const legAt = (leg: LegId, at: number) => {
  const l = LEGS.find((x) => x.id === leg)!;
  return l.from + (l.to - l.from) * at;
};

/** Lo que dice que hay agua en un encargo (muertos: ahogados; bandidos: contrabandistas). */
const WET =
  /ahogad|r[ií]o\b|lago|laguna|pantano|ci[eé]naga|marism|pozo|puerto|barco|naufrag|muelle|agua/i;

/** Si el encargo tiene agua de por medio: por el sitio o por lo que dice su texto. */
export function wetOf(q: Mission['quest'], terrain: Terrain): boolean {
  if (terrain === 'rio' || terrain === 'costa' || terrain === 'pantano') return true;
  return WET.test(`${idText(q.title)} ${idText(q.text)}`);
}

/** La frase de la plantilla (los rumores y los recados del mensajero la llevan dentro). */
const plantilla = (x: Txt): Msg | undefined => {
  if (typeof x === 'string') return undefined;
  const dentro = x.p?.texto;
  return x.k.startsWith('encargos.plantillas.')
    ? x
    : typeof dentro === 'object'
      ? plantilla(dentro as Msg)
      : undefined;
};

/** El enemigo que nombra el encargo, si lo nombra, y si su texto sale de una plantilla. */
function nombrado(q: Mission['quest']): { bicho?: BichoId; hecho: boolean } {
  const base = `encargos.plantillas.${q.type}.`;
  const de = [plantilla(q.text), plantilla(q.title)].filter((m) => m?.k.startsWith(base));
  if (!de.length) return { hecho: false };
  for (const m of de) {
    const amenaza = m!.p?.amenaza;
    if (typeof amenaza !== 'object') continue;
    // Solo si la frase la dice (todas la llevan de hueco).
    if (
      !idText(m)
        .toLowerCase()
        .includes(idText(amenaza as Msg).toLowerCase())
    )
      continue;
    const i = Number((amenaza as Msg).k.split('.').pop());
    const b = AMENAZA_BICHO[q.type][i];
    if (b) return { bicho: b, hecho: true };
  }
  return { bicho: TEXTO_BICHO[q.type]?.[de[0]!.k.slice(base.length)], hecho: true };
}

/** Contra qué familia se pelea en un encargo: lo que diga su texto o, si no, lo propio del tipo. */
export function foeOf(q: Mission['quest']): FoeKind {
  const { bicho, hecho } = nombrado(q);
  if (bicho) return BICHOS[bicho].kind;
  // Sin plantilla: por las palabras, sin contar el nombre del sitio («la ermita»).
  const text = `${idText(q.title)} ${idText(q.text)}`.replaceAll(idText(placeMsg(q.place)), '');
  return (hecho ? undefined : FOE_WORDS.find(([re]) => re.test(text))?.[1]) ?? FOE_BY_TYPE[q.type];
}

/**
 * El enemigo de un encargo (`data/bichos.ts`): el que nombra o, si solo se sabe la familia, lo suyo
 * en ese sitio. Siempre el mismo para el mismo encargo (la hoja lo puede enseñar antes de salir).
 */
export function bichoOf(q: Mission['quest']): BichoId {
  const { bicho } = nombrado(q);
  // (Los bandidos, con agua de por medio, son contrabandistas.)
  if (bicho && bicho !== 'saqueadores') return bicho;
  const f = FAMILIA_BICHO[foeOf(q)];
  // («Si no se lo han comido las ratas», en una historia.)
  if (f === FAMILIA_BICHO.alimana && /\bratas?\b/i.test(idText(q.text))) return 'ratas';
  const list = (wetOf(q, PLACE_INFO[q.place]?.terrain ?? 'campo') && f.agua) || f.seco;
  return new Rng(`bicho-${q.id}`).pick(list);
}

/** Los tipos en que siempre hay pelea; en los demás, según el peligro. */
const FIGHTY = new Set(['Cazar', 'Limpiar', 'Escoltar']);

/** El viaje de un grupo, siempre igual para el mismo grupo. */
export function journey(m: Mission): Journey {
  const q = m.quest;
  const seed = `viaje-${m.id}-${q.id}`;
  const rng = new Rng(seed);
  const terrain = PLACE_INFO[q.place]?.terrain ?? 'campo';
  const boss = bossOf(q);
  const days = Math.max(1, q.days);
  const bicho = bichoOf(q);
  const foe = BICHOS[bicho].kind;
  const plan = questPlan(m);
  const events: JourneyEvent[] = [];
  /** Una frase de una lista (por su clave); `{heroe}` queda como `{id}` para la ficha. */
  const say = (leg: LegId, at: number, kind: JourneyKind, pool: readonly string[]) => {
    const key = rng.pick(pool);
    let heroId: string | undefined;
    if (tr(key).includes('{heroe}')) heroId = rng.pick(m.heroIds);
    const text = t(key, {
      lugar: placeMsg(q.place),
      enemigos: msg(`viaje.enemigos.${bicho}`),
      heroe: heroId ? `{${heroId}}` : '',
    });
    events.push({ leg, at, t: legAt(leg, at), kind, text, heroId });
  };
  const keys = (base: string, list: readonly unknown[]) => list.map((_, i) => `${base}.${i}`);

  // Por el camino, sin repetir frase.
  const road = keys(`viaje.camino.${terrain}`, ROAD[terrain]);
  const take = () => road.splice(rng.int(0, road.length - 1), 1);
  say('ida', 0.25 + rng.next() * 0.2, 'camino', take());
  if (days > 1 || rng.chance(0.5)) say('ida', 0.65 + rng.next() * 0.2, 'camino', take());
  say('llegada', 0.3, 'llegada', keys('viaje.llegar', ARRIVE));
  const work = keys(`viaje.trabajo.${q.type}`, WORK[q.type]);
  say('faena', 0.15, 'faena', [work[0]!]);
  let fight: Journey['fight'];
  if (boss) {
    events.push({
      leg: 'faena',
      at: 0.6,
      t: legAt('faena', 0.6),
      kind: 'jefe',
      text: t('viaje.aparece', { jefe: rivalMsg(q, boss) }),
    });
    fight = { from: legAt('faena', 0.6), to: legAt('faena', 0.95) };
  } else if (plan ? planFights(q, plan) : FIGHTY.has(q.type) || rng.chance(0.25 + 0.2 * q.danger)) {
    const at = 0.45 + rng.next() * 0.15;
    say('faena', at, 'pelea', keys('viaje.pelea', FIGHT));
    fight = { from: legAt('faena', at), to: legAt('faena', at + 0.3) };
  } else say('faena', 0.6, 'faena', [work[1]!]);
  // Con Beta, las pruebas del camino (T4.2), antes de la pelea: cómo salió cada una.
  if (plan && !boss)
    q.challenges.forEach((c, i) => {
      const r = plan.tests[i];
      if (!r) return;
      const at = 0.25 + 0.06 * i;
      events.push({
        leg: 'faena',
        at,
        t: legAt('faena', at),
        kind: 'faena',
        text: t(`viaje.prueba.${c.skill}.${r.ok ? 'bien' : 'mal'}`),
      });
    });
  if (plan?.ambush && !boss) {
    const seen = plan.ambush.seen;
    events.push({
      leg: 'faena',
      at: 0.4,
      t: legAt('faena', 0.4),
      kind: 'faena',
      text: t(seen ? 'viaje.emboscada.vista' : 'viaje.emboscada.pillados', {
        heroe: seen ? `{${seen}}` : '',
      }),
      ...(seen ? { heroId: seen } : {}),
    });
  }
  say('vuelta', 0.1, 'vuelta', keys('viaje.volver', LEAVE));
  if (road.length) say('vuelta', 0.55 + rng.next() * 0.2, 'camino', road);

  // Las noches fuera (las de antes de la última, que es la de volver).
  for (let d = 1; d < days; d++) {
    const t = (d - 1 + DUSK) / days;
    const l = legOf(t);
    say(l.id, (t - l.from) / (l.to - l.from), 'noche', keys('viaje.acampar', CAMP));
  }
  events.sort((a, b) => a.t - b.t);
  const wet = (foe === 'muerto' || foe === 'bandido') && wetOf(q, terrain);
  // Con la pelea ya jugada, los que pelearon (también las de antes de `data/bichos.ts`).
  const cuantos =
    m.fight?.setup.units.filter((u) => u.side === 'e').length ??
    new Rng(`foes-${seed}`).int(...BICHOS[bicho].n) + (plan?.trap === 'alarma' ? 1 : 0);
  return {
    seed,
    type: q.type,
    terrain,
    place: q.place,
    days,
    boss,
    ...(q.grande?.guardian ? { guardian: q.grande.guardian } : {}),
    foe,
    bicho,
    cuantos,
    ...(wet ? { wet } : {}),
    fight,
    ...(plan?.trap === 'alarma' ? { more: 1 } : {}),
    events,
  };
}

/** Del total del viaje, cuánto lleva ahora (0–1). */
export function journeyT(s: GameState, m: Mission): number {
  const days = Math.max(1, m.quest.days);
  const part = Math.min(1, (s.clock ?? 0) / DAY_SECONDS);
  return Math.max(0, Math.min(1, (days - m.daysLeft + part) / days));
}

/** El viaje de un grupo en este momento de la partida. */
export function journeyNow(s: GameState, m: Mission): JourneyNow {
  const j = journey(m);
  // Ante el jefe, el viaje se para hasta que se resuelva.
  const t = m.waiting ? Math.min(BOSS_T, journeyT(s, m)) : journeyT(s, m);
  const l = legOf(t);
  const heroes = m.heroIds.map((id) => s.heroes.find((h) => h.id === id)).filter((h) => !!h);
  const crew = fightRoster(heroes);
  const past = j.events.filter((e) => e.t <= t);
  if (m.done) {
    // Ya se sabe: cada uno, como vuelve (los que no vuelven, como quedaron).
    for (const c of crew)
      c.fate = m.done.fates[c.id]?.status ?? heroes.find((h) => h.id === c.id)!.status;
    const bad = m.done.outcome === 'Fracaso' || m.done.outcome === 'Desastre';
    past.push({
      leg: 'faena',
      at: 0.95,
      t: Math.min(t, resolveAt(m)),
      kind: 'aviso',
      text: tx(msg('viaje.aviso', { resultado: outcomeLabel(m.done.outcome), malo: bad })),
    });
    past.sort((a, b) => a.t - b.t);
  }
  return {
    journey: j,
    t,
    leg: l.id,
    legT: Math.max(0, Math.min(1, (t - l.from) / (l.to - l.from))),
    night: (s.clock ?? 0) >= DUSK * DAY_SECONDS,
    fighting: !m.waiting && !j.boss && !!j.fight && t >= j.fight.from && t < j.fight.to,
    ...(m.fight ? { sim: m.fight } : {}),
    ...(j.fight && !j.boss
      ? { fightU: Math.max(0, Math.min(1, (t - j.fight.from) / (j.fight.to - j.fight.from))) }
      : {}),
    waiting: !!m.waiting,
    outcome: m.done?.outcome,
    crew,
    past,
  };
}

/** La frase de un suceso con el nombre del héroe en su sitio. */
export function eventText(s: GameState, e: JourneyEvent): string {
  if (!e.heroId) return e.text;
  const name = s.heroes.find((h) => h.id === e.heroId)?.name ?? t('general.alguien');
  return e.text.replace(`{${e.heroId}}`, name);
}
