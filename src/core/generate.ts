/**
 * Generadores con semilla: candidatos y encargos escalados por el rango del gremio.
 */
import { TREASURES } from '../data/items';
import { botin } from './hilos';
import { CLIENT_IDS, SHADY_IDS, TEMPLATES, TWISTS } from '../data/quests';
import { PLACES, placeMsg } from '../data/places';
import { msg } from '../textos';
import { FIRST_NAMES, QUOTES, SURNAMES } from '../data/names';
import { BOARD_TIERS, pagaLibre, PELEA_MEDIDA, REWARD_PER_POINT } from './balance';
import type { Danger, Facilities, Hero, Item, Quest, QuestType, Sex } from './model';
import { ARMAS_DE } from './armas';
import { engineNuevo, isBeta } from './motor/beta';
import { poderFicha } from './poder';
import { equip } from './resolve';
import { skill } from './party';
import type { AttrId, Attrs, Challenge, ClassId, SkillId, Trait, TraitId } from './party';
import type { Rng } from './rng';

export const CLASSES: readonly ClassId[] = ['guerrero', 'picaro', 'mago', 'clerigo', 'explorador'];
const QUEST_TYPES = Object.keys(TEMPLATES) as QuestType[];

/** Atributo principal y secundario de cada clase. */
const FOCUS: Record<ClassId, [AttrId, AttrId]> = {
  guerrero: ['F', 'D'],
  picaro: ['D', 'M'],
  mago: ['M', 'D'],
  clerigo: ['M', 'F'],
  explorador: ['D', 'F'],
};

/** Rasgos con los que se puede llegar (las secuelas se ganan en misiones). */
const BORN_TRAITS: readonly TraitId[] = [
  'valiente',
  'cobarde',
  'codicioso',
  'afortunado',
  'gafe',
  'bebedor',
  'leal',
  'arrogante',
  'supersticioso',
];
/** Con Beta, además (`docs/rasgos.md`): 36 en total, 9 buenos, 9 malos y 18 mixtos. */
const BORN_BETA: readonly TraitId[] = [
  ...BORN_TRAITS,
  'paciente',
  'protector',
  'rencoroso',
  'herrero',
  'testarudo',
  'corpulento',
  'piadoso',
  'calculador',
  'remolon',
  'manazas',
  'asmatico',
  'enfermizo',
  'aletargado',
  'quejica',
  'impulsivo',
  'solitario',
  'fanfarron',
  'sanguinario',
  'menudo',
  'zurdo',
  'duro_oido',
  'vista_cansada',
  'perfeccionista',
  'temerario',
  'compasivo',
  'piromano',
  'envidioso',
];
/** Los que se contradicen: no nacen juntos. */
const CLASHES: readonly [TraitId, TraitId][] = [
  ['valiente', 'cobarde'],
  ['temerario', 'cobarde'],
  ['fanfarron', 'cobarde'],
  ['protector', 'cobarde'],
  ['corpulento', 'menudo'],
  ['paciente', 'impulsivo'],
  ['paciente', 'aletargado'],
  ['protector', 'arrogante'],
  ['protector', 'envidioso'],
  ['compasivo', 'sanguinario'],
  ['leal', 'solitario'],
];

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/**
 * Dos rasgos: uno a la vista y otro oculto. «Hijo de herrero» (maza) y
 * «Pirómano» (mago y explorador, los que queman), solo quien puede aprovecharlo. */
function pickTraits(rng: Rng, cls: ClassId): Trait[] {
  const born = isBeta()
    ? BORN_BETA.filter(
        (id) =>
          (id !== 'herrero' || ARMAS_DE[cls].includes('maza')) &&
          (id !== 'piromano' || cls === 'mago' || cls === 'explorador'),
      )
    : BORN_TRAITS;
  const a = rng.pick(born);
  let b = rng.pick(born);
  while (b === a || CLASHES.some(([x, y]) => (x === a && y === b) || (x === b && y === a)))
    b = rng.pick(born);
  return [{ id: a }, { id: b, hidden: true }];
}

export interface HeroOptions {
  rank: number;
  /** Nivel de la taberna: mejores candidatos. */
  tab: number;
  cls?: ClassId;
  usedNames?: readonly string[];
}

export function generateHero(rng: Rng, id: string, opts: HeroOptions): Hero {
  const cls = opts.cls ?? rng.pick(CLASSES);
  const sex: Sex = rng.chance(0.5) ? 'm' : 'f';
  let name = '';
  for (let tries = 0; tries < 20; tries++) {
    name = rng.pick(FIRST_NAMES[sex]);
    if (rng.chance(0.45)) name += ` ${rng.pick(SURNAMES)}`;
    if (!opts.usedNames?.some((n) => n.split(' ')[0] === name.split(' ')[0])) break;
  }
  const maxExtra = Math.min(3, opts.rank + (opts.tab >= 2 ? 1 : 0) + (opts.tab >= 4 ? 1 : 0));
  const lvl = 1 + (maxExtra > 0 ? rng.int(0, maxExtra) : 0);
  const [main, second] = FOCUS[cls];
  const bonus = opts.tab >= 3 ? 1 : 0;
  const attrs: Attrs = { F: rng.int(2, 4), D: rng.int(2, 4), M: rng.int(2, 4) };
  attrs[main] += rng.int(3, 4) + bonus + (lvl - 1);
  attrs[second] += rng.int(1, 2);
  for (const k of ['F', 'D', 'M'] as const) attrs[k] = clamp(attrs[k], 1, 10);
  const quality = attrs.F + attrs.D + attrs.M;
  return {
    id,
    seed: `${id}-${name}`,
    name,
    sex,
    cls,
    lvl,
    xp: 0,
    attrs,
    traits: pickTraits(rng, cls),
    morale: rng.int(60, 75),
    salary: 6 + lvl * 4 + Math.max(0, quality - 15),
    fee: 15 + lvl * 15 + Math.max(0, quality - 14) * 3,
    status: 'ok',
    days: 0,
    quote: msg(`nombres.citas.${cls}.${rng.int(0, QUOTES[cls].length - 1)}`),
    history: [],
  };
}

/** Fuerza típica de un héroe en su habilidad fuerte, según el rango (el techo del tablón). */
const perHero = (rank: number) => 4.4 + rank * 1.7;
/** El rango entero para lo demás del encargo (huecos, recorte de la paga, botín): hasta Platino. */
const rangoEntero = (rank: number) => Math.min(4, Math.floor(rank));

const SKILLS: readonly SkillId[] = ['Combate', 'Trampas', 'Arcano', 'Supervivencia'];
/** Las habilidades que no son la pelea (con Beta, Combate deja de serlo: U1). */
const OFICIOS: readonly SkillId[] = ['Trampas', 'Arcano', 'Supervivencia'];

/**
 * Fuerza típica de los héroes del gremio, en la misma escala que `perHero`: la media de sus
 * cuatro habilidades, de los cuatro mejores (los que irían). Sin contar el equipo: lo que se
 * lleva puesto es ventaja del jugador. Undefined si no hay nadie (el tablón, por el rango).
 *
 * Con Beta (T4.2, decisión del usuario): contando el equipo (lo que lleva puesto y la armería,
 * `fac`) y solo los oficios (las pruebas del camino); la pelea va aparte, con su ficha
 * (`homeFight`). Mezclar la ficha aquí ponía las pruebas muy duras a nivel 1 (la ficha de un
 * novato vale más que sus habilidades): «a su medida» salía bien un 35 %, y así, un 50 %.
 */
export function homePower(
  heroes: readonly Hero[],
  fac?: Pick<Facilities, 'arm'>,
): number | undefined {
  const mine = heroes.filter((h) => h.status !== 'muerto' && h.status !== 'desaparecido');
  if (!mine.length) return undefined;
  const beta = engineNuevo() >= 2;
  const each = (beta ? equip(mine, fac as Facilities | undefined) : mine)
    .map((h) =>
      beta
        ? OFICIOS.reduce((a, k) => a + skill(h, k), 0) / OFICIOS.length
        : SKILLS.reduce((a, k) => a + skill(h, k), 0) / SKILLS.length,
    )
    .sort((a, b) => b - a)
    .slice(0, 4);
  return each.reduce((a, b) => a + b, 0) / each.length;
}

/**
 * Con Beta (T4.2), la fuerza típica de los héroes del gremio en la pelea: el poder de su ficha
 * (`poderFicha`, sanos, con su equipo y la armería) de los cuatro más fuertes. Con ella sale el
 * desafío de Combate del tablón (la pelea), en la misma escala que lo que pide. Sin Beta, nada.
 */
export function homeFight(
  heroes: readonly Hero[],
  fac?: Pick<Facilities, 'arm'>,
): number | undefined {
  if (engineNuevo() < 2) return undefined;
  const mine = heroes.filter((h) => h.status !== 'muerto' && h.status !== 'desaparecido');
  if (!mine.length) return undefined;
  const each = equip(mine, fac as Facilities | undefined)
    .map((h) => poderFicha(h, { fac }, 1))
    .sort((a, b) => b - a)
    .slice(0, 4);
  return each.reduce((a, b) => a + b, 0) / each.length;
}

/** `free`: en modo libre los encargos de rango alto pagan sin el recorte de «La deuda». */
/**
 * Título y texto de un encargo: o un título genérico con cualquier texto del tipo, o una
 * historia concreta cuyo título y texto van juntos.
 */
export function pickStory(rng: Rng, type: QuestType): readonly [string, string] {
  const tpl = TEMPLATES[type];
  const base = `encargos.plantillas.${type}`;
  const pairs = tpl.stories ?? [];
  const i = rng.int(0, tpl.titles.length + pairs.length - 1);
  if (i < tpl.titles.length)
    return [`${base}.titulos.${i}`, `${base}.textos.${rng.int(0, tpl.texts.length - 1)}`];
  const j = i - tpl.titles.length;
  return [`${base}.historias.${j}.0`, `${base}.historias.${j}.1`];
}

export function generateQuest(
  rng: Rng,
  id: string,
  /** El rango con sus tercios (`rangoEncargos`): cada escalón, más duros y mejor pagados. */
  escalon: number,
  uidItem: string,
  free = false,
  forceType?: QuestType,
  /**
   * Fuerza de los héroes de casa (`homePower`): el tablón se mide con ellos (fácil, a su medida o
   * difícil) y el rango pone el techo. Sin ella, solo el rango.
   */
  power?: number,
  /**
   * Con Beta (T4.2), su fuerza en la pelea (`homeFight`): el desafío de Combate (la pelea) se mide
   * con ella, con el mismo azar. La paga, el peligro y lo demás, como sin ella.
   */
  fightPower?: number,
  /** Con Beta, las clases del gremio: la mitad de las armas del botín son de las suyas. */
  clases?: readonly ClassId[],
): Quest {
  const rank = rangoEntero(escalon);
  const type = forceType ?? rng.pick(QUEST_TYPES);
  const tpl = TEMPLATES[type];
  const shady = rng.chance(0.12);
  const client = shady ? rng.pick(SHADY_IDS) : rng.pick(CLIENT_IDS);
  const place = rng.pick(PLACES);
  const threat = `encargos.plantillas.${type}.amenazas.${rng.int(0, tpl.threats.length - 1)}`;
  const vars = { lugar: placeMsg(place), amenaza: msg(threat) };

  const slots = rng.weighted<number>([
    [1, 3],
    [2, 4],
    [3, 2 + rank],
    [4, rank],
  ]);
  // A la medida de casa, sin pasar de lo que da el rango; y de todo: fácil, justo o difícil.
  const base = power === undefined ? perHero(escalon) : Math.min(power, perHero(escalon));
  const tier = power === undefined ? 1 : rng.weighted<number>(BOARD_TIERS.map((t) => [t.k, t.w]));
  const jitter = rng.int(-2, 2);
  const mainDiff = Math.round(base * tier * slots + jitter);
  // La pelea, a la medida de su fuerza en la pelea (con Beta; mismo azar, mismo techo del rango).
  const fightBase =
    power && fightPower !== undefined ? ((fightPower * base) / power) * PELEA_MEDIDA : base;
  const fightMain = Math.round(fightBase * tier * slots + jitter);
  const mainOf = (sk: SkillId) => (sk === 'Combate' ? fightMain : mainDiff);
  const challenges: Challenge[] = [{ skill: tpl.main, diff: Math.max(4, mainOf(tpl.main)) }];
  /** Lo que se paga (en la escala de siempre: la pelea no cambia la paga). */
  let sum = Math.max(4, mainDiff);
  const extras = slots >= 3 ? 2 : slots === 2 ? 1 : rng.chance(0.3) ? 1 : 0;
  const pool = [...tpl.extra];
  for (let i = 0; i < extras && pool.length; i++) {
    const skill = pool.splice(rng.int(0, pool.length - 1), 1)[0] as SkillId;
    const k = 0.55 - i * 0.1;
    const r = rng.int(-1, 2);
    challenges.push({ skill, diff: Math.max(3, Math.round(mainOf(skill) * k + r)) });
    sum += Math.max(3, Math.round(mainDiff * k + r));
  }

  const tough = mainDiff / (base * slots);
  let danger = clamp(
    Math.round((slots - 1) / 1.5 + (tough - 1) * 3 + rng.int(-1, 1) * 0.5),
    0,
    3,
  ) as Danger;
  if (danger === 3 && rank < 2 && !shady) danger = 2;
  const days = clamp(1 + Math.floor((slots - 1) / 2) + rng.int(0, 1), 1, 4);
  const reward =
    Math.round(
      (sum *
        REWARD_PER_POINT *
        (free ? pagaLibre(escalon) : 1 - 0.08 * rank) *
        (1 + 0.22 * danger) *
        (0.85 + 0.12 * days)) /
        5,
    ) * 5;

  let item: Item | undefined;
  if (rng.chance(0.15 + danger * 0.08)) {
    // Equipo (más raro cuanto más peligro y rango) o un tesoro para vender.
    if (rng.chance(0.6)) {
      const rarity = rng.weighted<number>([
        [0, 1],
        [1, 0.15 + danger * 0.05 + rank * 0.02],
        [2, 0.2 + danger * 0.08 + rank * 0.04],
        [3, 0.02 + danger * 0.03 + rank * 0.02],
        [4, 0.01 + danger * 0.02 + rank * 0.02],
      ]);
      const base = botin(rng, rarity, clases);
      item = { id: uidItem, ...base, value: Math.round(base.value * (1 + rank * 0.2)) };
    } else {
      const base = rng.pick(TREASURES);
      item = { id: uidItem, ...base, value: Math.round(base.value * (1 + rank * 0.4)) };
    }
  }
  const twist = rng.chance(shady ? 0.6 : 0.12)
    ? msg(`encargos.giros.${rng.int(0, TWISTS.length - 1)}`)
    : undefined;
  const [title, text] = pickStory(rng, type);

  return {
    id,
    title: msg(title, vars),
    client,
    type,
    text: msg(text, vars),
    place,
    challenges,
    slots,
    days,
    reward: shady ? Math.round((reward * 1.3) / 5) * 5 : reward,
    danger: shady && danger < 2 ? 2 : danger,
    dangerHidden: shady || undefined,
    expires: rng.int(2, 5),
    item,
    twist,
    fresh: true,
  };
}
