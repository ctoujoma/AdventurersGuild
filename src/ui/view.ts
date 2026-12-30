import { messengerSex } from '../core/messenger';
import { isBeta } from '../core/motor/beta';
import { armaDe } from '../core/armas';
import { rangoEscudo } from './rango';
import { palomarScene } from '../core/palomar';
import { robleScene } from '../core/roble';
import { infirmaryPlan, restHours } from '../core/infirmary';
import { nightCatNow } from '../core/nightCat';
import { nightmareNow } from '../core/nightmare';
import { INCIDENTS } from '../data/incidents';
import { awayPlan, isAway, sleepPlan } from '../core/beds';
import { craftState, dressingOf, queuedIds } from '../core/crafting';
import { paintState, painterAt } from '../core/paint';
import { RECIPES } from '../data/recipes';
import { generateLook, type HeroLook, type HeroMarks, type OutfitId } from '../art/heroes/look';
import type { Facilities, GameState, Hero, Item, Worker } from '../core/model';
import { customOf, gearInStock } from '../core/game';
import { postOf, type Post } from '../core/guards';
import { onWay, staffBeds, workerTitle } from '../core/workers';
import { enPared, visitorsOf } from '../core/salon';
import { MORALE_LOW } from '../core/party';
import { trainState } from '../core/training';
import { goldCap } from '../core/vault';
import { MATERIAL_LIST, matCap, matOf, storeLevel } from '../core/materials';
import { CREST_COLORS } from '../data/custom';
import { CLASS_NAMES, restText } from '../data/labels';
import { gearOf } from '../core/resolve';
import type { Member } from '../core/party';
import { artMax } from '../world/rooms/salas';
import type { SceneAway, SceneHero, SceneModel } from '../world/scene';
import { taskLabel } from './crew';
import { gearList, marcasDe, type Gear } from '../core/gear';
import type { GearMark } from '../art/heroes/gear';
import { modeloDe } from './ItemImage';
import type { HiloId } from '../data/hilos';
import { esModelo, type PiezaId } from '../data/piezas';
import { idText, t, tx } from '../textos';

/** Puentes entre el modelo del juego y el arte o la escena. */

/** El dibujo propio de una pieza para la escena (solo con Beta): su modelo o su legendaria. */
const dibujoPropio = (i: Item): { unique?: string; hilo?: HiloId | PiezaId } => {
  if (!isBeta()) return {};
  if (i.leyenda || (i.pieza && !esModelo(i.pieza))) return { unique: idText(i.name) };
  const hilo = i.hilo ?? (i.pieza as PiezaId | undefined);
  return hilo ? { hilo } : {};
};

const looks = new Map<string, HeroLook>();
export function lookOf(h: Hero): HeroLook {
  let l = looks.get(h.seed);
  if (!l) {
    l = generateLook(h.seed, h.cls, h.sex);
    looks.set(h.seed, l);
  }
  // Lo de la sastrería, encima (sin guardarlo en la caché: cambia).
  return h.dress?.dye || h.dress?.garment ? { ...l, ...h.dress } : l;
}

const dressed = new Map<string, HeroLook>();
/**
 * El retrato de quien sale en una pelea guardada (`BossFight.heroes`, sin la ropa): con la de la
 * sastrería que lleva el héroe de casa, como en la taberna y en la escena. Hecho una vez por
 * semilla y ropa (las barras de la pelea se repintan diez veces por segundo).
 */
export function fighterLook(
  game: GameState,
  h: { id: string; seed: string; cls: Hero['cls']; sex: Hero['sex'] },
): HeroLook {
  const dress = game.heroes.find((x) => x.id === h.id)?.dress;
  const key = `${h.seed}:${h.cls}:${dress?.dye ?? ''}:${dress?.garment ?? ''}`;
  let l = dressed.get(key);
  if (!l) {
    const base = generateLook(h.seed, h.cls, h.sex);
    l = dress?.dye || dress?.garment ? { ...base, ...dress } : base;
    dressed.set(key, l);
  }
  return l;
}

/** El traje de cada oficio de taller (los demás, de taberna). */
const TRADE_LOOK: Partial<Record<Worker['trade'], OutfitId>> = {
  forja: 'herrero',
  sastreria: 'sastre',
  alquimia: 'alquimista',
  pintor: 'pintor',
};

/**
 * Los trabajadores visten de taberna (el mozo, sin gorro; el bardo, con gorra); los del taller,
 * de su oficio (el herrero, con su mandil de cuero).
 */
export function workerLook(w: Worker): HeroLook {
  let l = looks.get(`${w.seed}:${w.trade}`);
  if (!l) {
    l = generateLook(w.seed, TRADE_LOOK[w.trade] ?? 'tabernero', w.sex);
    if (w.village === 'bardo') l = { ...l, headgear: 'gorra' };
    if (w.village === 'mozo') l = { ...l, headgear: null };
    looks.set(`${w.seed}:${w.trade}`, l);
  }
  return l;
}

/** Marco del retrato de un héroe: dorado, con el color de su clase. */
export const heroFrame = (h: Pick<Hero, 'cls'>) => `pf-hero pf-${h.cls}`;
/** Marco del retrato de un trabajador: de madera, con el color de su oficio (o del bardo). */
export const workerFrame = (w: Pick<Worker, 'trade' | 'village'>) =>
  `pf-worker pf-${w.village === 'bardo' ? 'bardo' : w.trade}`;

/** Lo que lleva puesto, para el dibujo: una pieza por ranura (los legendarios, por su nombre). */
export const wornMarks = (h: Pick<Hero, 'worn'>): GearMark[] | undefined => {
  const l = marcasDe(h);
  return l.length ? l : undefined;
};

export const marksOf = (h: Hero): HeroMarks => ({
  injured: h.status === 'herido',
  eyepatch: h.traits.some((t) => t.id === 'tuerto'),
  scar: h.traits.some((t) => t.id === 'cortado'),
  gear: wornMarks(h),
  low: (h.status === 'ok' || h.status === 'herido') && h.morale < MORALE_LOW,
});

export const memberOf = (
  h: Pick<Hero, 'cls' | 'lvl' | 'attrs' | 'traits' | 'morale' | 'worn'>,
  fac?: Facilities,
): Member & { worn?: Gear } => ({
  cls: h.cls,
  lvl: h.lvl,
  attrs: h.attrs,
  traits: h.traits,
  morale: h.morale,
  worn: h.worn,
  gear: gearOf(h.worn, fac),
  perks: gearList(h).flatMap((i) => (i.perk ? [i.perk] : [])),
});

/** Los visitantes de hoy en el orden en que llegan (mezclados, siempre igual para el mismo día). */
function visitorOrder(s: GameState): string[] {
  const v = visitorsOf(s, s.day);
  const list = (Object.keys(v.kinds) as (keyof typeof v.kinds)[]).flatMap((k) =>
    Array.from({ length: v.kinds[k] }, () => k as string),
  );
  // Barajado con la semilla del día: el noble no llega siempre el último.
  let h = s.day * 2654435761;
  for (let i = list.length - 1; i > 0; i--) {
    h = (Math.imul(h ^ (h >>> 15), 2246822519) + i) >>> 0;
    const j = h % (i + 1);
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

const fullName = (h: Hero) =>
  h.nick ? t('barra.view.nombre_apodo', { nombre: h.name, apodo: h.nick }) : h.name;

/** Lo que se lee de alguien al pasar el ratón: clase y nivel, y su tarea o si está en cama. */
function heroTitle(s: GameState, h: Hero, candidate = false): string {
  const base = t('barra.view.nivel', { clase: CLASS_NAMES[h.cls][h.sex], nivel: h.lvl });
  if (candidate) return t('barra.view.busca_trabajo', { base });
  if (h.status === 'herido')
    return t('barra.view.en_cama', { base, sexo: h.sex, tiempo: restText(restHours(s, h)) });
  return t('barra.view.tarea', {
    base,
    tarea: taskLabel(s, h.id).toLowerCase(),
    camino: onWay(s, h),
  });
}

/** De un trabajador: su maña y su tarea, con las mismas palabras que Héroes › Tareas. */
function workerHover(s: GameState, w: Worker): string {
  return t('barra.view.mana', {
    mana: w.skill,
    tarea: taskLabel(s, w.id).toLowerCase(),
    camino: onWay(s, w),
  });
}

/** La barra de entrenamiento de un héroe (si entrena); al tope, llena y marcada. */
function trainBar(s: GameState, h: Hero): SceneHero['train'] {
  const t = trainState(s, h);
  if (!t) return undefined;
  return t.capped ? { at: 1, perDay: 0, max: true } : { at: t.frac, perDay: t.perDay };
}

/** Los que están fuera, para la escena: su cama hecha y la nota del tablón. */
function awayOf(s: GameState): SceneAway[] {
  const beds = awayPlan(s);
  return s.heroes.filter(isAway).map((h) => {
    // (Quien se perdió ya no va con su grupo, aunque aún no haya vuelto.)
    const m = h.status === 'mision' ? s.missions.find((x) => x.heroIds.includes(h.id)) : undefined;
    const e =
      h.status === 'mision'
        ? [...(s.expeditions ?? []), ...(s.compartidas ?? [])].find((x) => x.heroIds.includes(h.id))
        : undefined;
    return {
      id: h.id,
      name: h.name,
      look: lookOf(h),
      why: h.status === 'desaparecido' ? 'perdido' : e ? 'expedicion' : 'encargo',
      dorm: beds.get(h.id),
      group: m?.id ?? e?.id,
      task: m
        ? tx(m.quest.title)
        : e
          ? t('expediciones.expeditionview.titulo', { rumbo: e.heading })
          : undefined,
      days: m?.daysLeft,
    };
  });
}

/**
 * `spot`: con el menú de Héroes abierto (`true`), se resalta a todos los héroes que están en casa;
 * con una sala elegida (su id), a los suyos: quien trabaja o entrena en ella, la guarda (la puerta
 * en el recibidor, la cámara en el tesoro), duerme en ella o está en uno de sus catres.
 */
export function sceneModel(s: GameState, spot: boolean | string = false): SceneModel {
  const heroes: SceneHero[] = [];
  const queued = queuedIds(s);
  // Quien va a arreglar un incidente corre a esa sala.
  const goTo = (id: string) => s.incidents?.find((i) => i.coming?.who === id)?.room;
  // Un incidente que espera a que se arrastre a alguien: se resalta a quien puede ir.
  const asks = (s.incidents ?? [])
    .filter((i) => !i.coming && !i.duel && !i.entering)
    .map((i) => INCIDENTS[i.kind].how);
  const callHeroes = asks.some((h) => h === 'heroe' || h === 'alguien') || undefined;
  const callStaff = asks.includes('alguien') || undefined;
  const plan = sleepPlan(s);
  const cots = infirmaryPlan(s);
  const spotRoom = typeof spot === 'string' ? s.building.rooms.find((r) => r.id === spot) : null;
  const inRoom = (id: string, work: string | undefined, guard?: Post) =>
    !!spotRoom &&
    (work === spotRoom.id ||
      plan.get(id) === spotRoom.id ||
      cots.get(id) === spotRoom.id ||
      ((guard === 'puerta' || guard === 'balcon') && spotRoom.type === 'recibidor') ||
      (guard === 'tesoro' && spotRoom.type === 'tesoro'));
  for (const h of s.heroes) {
    if (h.status === 'muerto' || h.status === 'desaparecido') continue;
    // Mientras lo visten, está en la sastrería.
    const work = dressingOf(s, h.id)?.room ?? h.job;
    const mine = h.status !== 'mision' && inRoom(h.id, work, h.guard ? postOf(h) : undefined);
    heroes.push({
      id: h.id,
      name: fullName(h),
      title: heroTitle(s, h),
      status: h.status,
      look: lookOf(h),
      marks: marksOf(h),
      ...(isBeta() ? { arma: armaDe(h, h.worn?.arma).arma } : {}),
      guard: !!h.guard && postOf(h) === 'puerta',
      vault: (h.guard && h.post === 'tesoro') || undefined,
      balcon: (h.guard && postOf(h) === 'balcon') || undefined,
      sentry: h.guard ? { lvl: h.lvl, morale: h.morale } : undefined,
      dorm: plan.get(h.id),
      cot: cots.get(h.id),
      work,
      goTo: goTo(h.id),
      callout:
        (h.status === 'ok' && callHeroes) ||
        (spot === true && h.status !== 'mision') ||
        mine ||
        undefined,
      due: h.walk !== undefined || undefined,
      train: trainBar(s, h),
    });
  }
  // Los trabajadores: los que tienen cama en el servicio duermen en casa; los demás, en el pueblo.
  let beds = staffBeds(s.building);
  for (const w of s.workers) {
    // El pintor que está pintando una sala, en ella (y no en su taller).
    const work = painterAt(s, w.id) ?? w.room;
    heroes.push({
      id: w.id,
      name: workerTitle(w),
      title: workerHover(s, w),
      status: 'ok',
      look: workerLook(w),
      marks: {},
      work,
      goTo: goTo(w.id),
      callout: callStaff || inRoom(w.id, work) || undefined,
      due: w.walk !== undefined || undefined,
      staff: beds-- > 0 ? 'casa' : 'pueblo',
      dorm: plan.get(w.id),
    });
  }
  for (const h of s.candidates)
    heroes.push({
      id: h.id,
      name: fullName(h),
      title: heroTitle(s, h, true),
      status: 'candidato',
      look: lookOf(h),
      marks: marksOf(h),
    });
  // Los trabajadores que buscan casa también esperan en la barra: al contratarlos, van andando.
  for (const w of s.seekers)
    heroes.push({
      id: w.id,
      name: workerTitle(w),
      title: t('barra.view.mana_busca_trabajo', { skill: w.skill }),
      status: 'candidato',
      look: workerLook(w),
      marks: {},
    });
  return {
    building: s.building,
    crest: {
      field: CREST_COLORS[customOf(s).color].field,
      dark: CREST_COLORS[customOf(s).color].dark,
      symbol: customOf(s).symbol,
    },
    rango: rangoEscudo(s),
    dog: customOf(s).dog,
    raven: !!customOf(s).raven,
    decor: customOf(s).decor ?? [],
    facade: customOf(s).facade ?? [],
    name: customOf(s).facade?.includes('letrero') ? customOf(s).name : undefined,
    tints: customOf(s).colors,
    look: customOf(s).look,
    garden: customOf(s).garden,
    roble: isBeta() ? robleScene(s) : undefined,
    palomar: isBeta() ? palomarScene(s) : undefined,
    visitors: { day: s.day, kinds: visitorOrder(s) },
    stranger: !!s.stranger,
    messenger:
      s.messenger && !s.messenger.gone
        ? { day: s.messenger.day, sex: messengerSex(s.messenger.day) }
        : null,
    nightmare: nightmareNow(s)
      ? { hero: s.nightmare!.hero, eased: !!s.nightmare!.eased }
      : undefined,
    nightCat: nightCatNow(s) ? { room: s.nightCat!.room, n: s.nightCat!.n } : undefined,
    gear: gearInStock(s).map((i) => ({
      icon: i.icon ?? 'espada',
      rarity: i.rarity ?? 0,
      ...(i.plus ? { plus: i.plus } : {}),
      ...dibujoPropio(i),
    })),
    trophies: enPared(s).map((t) => t.icon),
    vault: Math.min(1, s.gold / goldCap(s)),
    mats: {
      fill: Object.fromEntries(
        MATERIAL_LIST.flatMap((m) => {
          const cap = matCap(s, m);
          return cap > 0 ? [[m, Math.min(1, matOf(s, m) / cap)]] : [];
        }),
      ),
      store: storeLevel(s) > 0,
    },
    heroes,
    away: awayOf(s),
    incidents: (s.incidents ?? []).map(({ id, kind, room, taps, from, until, duel, entering }) => ({
      id,
      kind,
      room,
      taps,
      from,
      until,
      duel,
      entering,
    })),
    incidentEnds: s.incidentLog,
    clock: { day: s.day, secs: s.clock ?? 0 },
    seed: s.seed,
    // Lo que espera en cola no se ve (ni marca ni gente trabajando en ello) hasta que empieza.
    crafts: (s.crafts ?? [])
      .filter((c) => !queued.has(c.id))
      .map((c) => {
        const st = craftState(s, c);
        return {
          id: c.id,
          room: c.room,
          icon: c.item?.icon ?? (c.recipe ? RECIPES[c.recipe].icon : 'capa'),
          ...(c.item
            ? dibujoPropio(c.item)
            : c.recipe && isBeta()
              ? { hilo: RECIPES[c.recipe].hilo ?? RECIPES[c.recipe].pieza }
              : {}),
          ...(isBeta() ? { modelo: modeloDe(c.item ?? (c.recipe ? RECIPES[c.recipe] : {})) } : {}),
          rarity: c.item?.rarity ?? 0,
          frac: st.frac,
          stalled: st.hoursLeft === null,
          undo: !!c.item && !c.temper && !c.sube,
          potion: c.potion,
          hero: c.dress?.hero,
          walking: st.walking || undefined,
          ready: c.ready,
        };
      }),
    craftEnds: s.craftLog,
    paints: (s.paints ?? []).map((p) => {
      const st = paintState(s, p);
      return {
        id: p.id,
        room: p.room,
        painter: p.painter,
        tint: p.tint,
        frac: st.frac,
        walking: st.walking,
      };
    }),
  };
}

/**
 * Solo para verlo (modo prueba): la misma taberna con cada sala en el último nivel pintado, aunque
 * el juego aún no lo deje construir. No toca la partida.
 */
export const asMasters = (m: SceneModel): SceneModel => ({
  ...m,
  building: {
    ...m.building,
    rooms: m.building.rooms.map((r) =>
      r.level > 0 && r.type !== 'roble' ? { ...r, level: Math.max(r.level, artMax(r.type)) } : r,
    ),
  },
});
