/**
 * `npm run combate`: mide el combate con el motor real (fase F0 de `docs/propuesta-combate.md`,
 * decisión CB15). Curvas de victoria por modo (jefe, expedición, asalto, ladrón y la tirada de los
 * encargos), por trío de clases, nivel y equipo, según la fuerza del enemigo, con dos jugadores
 * (la IA sin tocar y uno que sabe) y el «tocando un solo crítico» de la auditoría. Determinista:
 * semillas fijas. Cifras de hoy y cómo leerlas: `docs/combate-cifras.md`. No se usa en el juego.
 *
 *   npm run combate                         todo, en tablas
 *   npm run combate -- --rapido             pocas peleas por punto (para iterar)
 *   npm run combate -- --modo jefe,asalto   solo esos modos (jefe, tablon, expedicion, asalto,
 *                                           ladron, encargo, auditoria, bajas)
 *   npm run combate -- --tabla jefe-nv5 --filtro "sin equipo"   solo esas tablas y filas
 *   npm run combate -- --json salida.json   además, todo en JSON
 *   npm run combate -- --md                 tablas en Markdown (para el PR)
 *   npm run combate -- --resumen            por tabla, dónde se gana la mitad de las veces
 *   npm run combate -- --motor 1            con el motor v1 (el de Beta apagada); sin la opción,
 *                                           el en uso (`ENGINE`, el de Beta)
 *   npm run combate -- --comparar antes.json despues.json [--umbral 3] [--md]
 *   npm run combate -- --modo fichas        la dificultad de cada ficha de enemigo (T3.1)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { generateHero, generateQuest, homeFight, homePower } from '../src/core/generate';
import { Rng } from '../src/core/rng';
import {
  foeUnits,
  heroUnit,
  packUnits,
  setupCombat,
  templeRoll,
  type CombatSetup,
  type Unit,
} from '../src/core/combat';
import { newGame } from '../src/core/game';
import { assaultSetup, simulate } from '../src/core/assault';
import { EXP_FOE_COUNT, battleSetup } from '../src/core/expedition';
import { thiefDuel } from '../src/core/incidents';
import { equip, MAIN_ATTR, resolveMission } from '../src/core/resolve';
import { planFights, rollPlan } from '../src/core/pruebas';
import { questBattle } from '../src/core/questFight';
import { emptyStats } from '../src/core/feats';
import { estimate, type ClassId } from '../src/core/party';
import { leVale } from '../src/core/armas';
import { gearValueFor, slotOf, type Gear } from '../src/core/gear';
import {
  ATTR_MAX,
  CASUALTY,
  EXP_BOSS_MULT,
  EXP_DOWN_DEATH,
  EXP_FALL_DEATH,
  FIGHT_DEATH,
  PELEA_MEDIDA,
  RAID_DEATH,
  RAID_FALL_DEATH,
  RANKS,
  deathOdds,
} from '../src/core/balance';
import { ENGINE, engineFor, engineOf, replayCombat } from '../src/core/motor';
import { sabeV2 } from './jugador';
import { isBeta, setBeta } from '../src/core/motor/beta';
import { catalogo } from '../src/core/hilos';
import { TEMPLATES } from '../src/data/quests';
import { allRivals, expFoes } from '../src/data/rivales';
import { guardianMult } from '../src/core/expedition';
import { BOSSES, type BossKind } from '../src/data/bosses';
import { FOES, type FoeDef } from '../src/data/enemigos';
import type {
  Expedition,
  GameState,
  Heading,
  Hero,
  Item,
  Mission,
  Quest,
  QuestType,
} from '../src/core/model';

declare const process: {
  argv: string[];
  env: Record<string, string | undefined>;
  exit(code: number): never;
};

// ---------- Opciones ----------

const argv = process.argv.slice(2);
const flag = (k: string) => argv.includes(k);
const opt = (k: string) => {
  const i = argv.indexOf(k);
  return i >= 0 ? argv[i + 1] : undefined;
};
const list = (k: string) => opt(k)?.split(',').filter(Boolean);
const MD = flag('--md');
/**
 * Con qué motor se mide: el en uso (`ENGINE`, Beta encendida) o, con `--motor 1`, la v1 (Beta
 * apagada: las peleas se montan con la v1 y el asalto, con su copia congelada).
 */
const MOTOR = Number(opt('--motor') ?? ENGINE);
setBeta(MOTOR >= 2);
/** Algo medido con otro motor (para las bajas, que comparan los dos en las mismas peleas). */
function conMotor<T>(v: number, f: () => T): T {
  const was = isBeta();
  setBeta(v >= 2);
  try {
    return f();
  } finally {
    setBeta(was);
  }
}

const MODOS = [
  'auditoria',
  'jefe',
  'tablon',
  'expedicion',
  'asalto',
  'ladron',
  'encargo',
  'bajas',
  'fichas',
] as const;
type Modo = (typeof MODOS)[number];

/** Una curva: una fila de la tabla (lo que sale en cada punto del eje). */
interface Fila {
  clave: string;
  ys: number[];
}
/** Una tabla: un eje (la fuerza del enemigo) y sus filas. */
interface Tabla {
  id: string;
  modo: Modo;
  titulo: string;
  /** Qué es el eje y qué la cifra (`%`: victorias o aguante; `media`: héroes caídos…). */
  eje: string;
  /** `reparto`: % sin curva (las partes de un todo, como los grados del asalto). */
  unidad: '%' | 'media' | 'esperado' | 'reparto';
  /** Peleas por punto (en la tirada de los encargos, grupos: la probabilidad es exacta). */
  n: number;
  xs: number[];
  filas: Fila[];
}
interface Salida {
  version: 1;
  rapido: boolean;
  /** Con qué motor (sin él, los de antes de la opción: el en uso). */
  motor?: number;
  tablas: Tabla[];
}

// ---------- Héroes y equipo ----------

const CLASES: readonly ClassId[] = ['guerrero', 'picaro', 'mago', 'clerigo', 'explorador'];
const LETRA: Record<ClassId, string> = {
  guerrero: 'G',
  picaro: 'P',
  mago: 'M',
  clerigo: 'C',
  explorador: 'E',
};
/** Las 35 combinaciones de tres de las cinco clases (con repetición). */
const TRIOS: ClassId[][] = [];
for (let a = 0; a < 5; a++)
  for (let b = a; b < 5; b++)
    for (let c = b; c < 5; c++) TRIOS.push([CLASES[a]!, CLASES[b]!, CLASES[c]!]);
const nombre = (t: readonly ClassId[]) => t.map((c) => LETRA[c]).join('+');
/** Tríos de referencia para las tablas que no van por los 35. */
const REF: ClassId[][] = [
  ['guerrero', 'guerrero', 'guerrero'],
  ['guerrero', 'clerigo', 'mago'],
  ['picaro', 'mago', 'clerigo'],
];
const NIVELES = [1, 5, 10];

/**
 * Un héroe recién contratado (rango 1) subido a nivel `lvl` como en el juego: un punto de su
 * atributo principal por nivel (`levelUp`, hasta `tope`). La auditoría del 5 de diciembre subía
 * solo hasta 10 (`TOPE_AUDITORIA`); el juego deja hasta `ATTR_MAX`. `kit`: con el equipo de su
 * nivel puesto.
 */
function hero(cls: ClassId, i: number, lvl: number, kit = false, tope = ATTR_MAX): Hero {
  const h = generateHero(new Rng(`h-${cls}-${i}`), `${cls}-${i}`, { rank: 1, tab: 1, cls });
  const main = MAIN_ATTR[cls];
  h.attrs[main] = Math.min(tope, h.attrs[main] + Math.max(0, lvl - h.lvl));
  h.lvl = lvl;
  if (kit) h.worn = kitOf(cls, lvl);
  return h;
}
/** El tope de la medida de la auditoría (solo en sus tablas, para que salgan sus cifras). */
const TOPE_AUDITORIA = 10;

/** Rareza del equipo que lleva a cada nivel: común hasta el 4, bueno hasta el 9, raro desde el 10. */
const rarezaDe = (lvl: number) => (lvl >= 10 ? 2 : lvl >= 5 ? 1 : 0);
/** El equipo de su nivel: en cada ranura, lo que más le vale a su clase (`gearValueFor`). */
function kitOf(cls: ClassId, lvl: number): Gear {
  const out: Gear = {};
  catalogo().forEach((g, i) => {
    const slot = slotOf(g);
    if (!slot || (g.rarity ?? 0) > rarezaDe(lvl)) return;
    const it: Item = { id: `kit-${i}`, ...g };
    if (!leVale(cls, it)) return;
    const now = out[slot];
    const v = gearValueFor(it, cls);
    const w = now ? gearValueFor(now, cls) : -1;
    if (v > w || (v === w && (it.rarity ?? 0) > (now?.rarity ?? 0))) out[slot] = it;
  });
  return out;
}

const BASE = newGame('combate');
/** Las unidades de un grupo, como en el juego (el gafe y el Amparo valen para todo el grupo). */
const unidades = (hs: readonly Hero[]) => {
  const armed = equip(hs, BASE.fac);
  return armed.map((h) => heroUnit(h, { fac: BASE.fac, party: armed }));
};
const grupo = (t: readonly ClassId[], k: number, lvl: number, kit: boolean, tope = ATTR_MAX) =>
  t.map((c, j) => hero(c, k * 7 + j, lvl, kit, tope));

// ---------- Jugadores ----------

type Jugador = 'ia' | 'sabe' | 'crit1';
const JUGADOR: Record<Jugador, string> = { ia: 'IA', sabe: 'sabe', crit1: '1 crítico' };

/** Sin tocar: la IA lleva a todos. */
const ia = (set: CombatSetup) => replayCombat(set).won;
/**
 * Uno que sabe (el `smart` de `tools/calib.ts`): se cubre, coge los críticos, cura a tiempo,
 * provoca si alguien flojo sufre, bola con varios enemigos y puñalada y andanada en cuanto puede.
 */
function sabe(set: CombatSetup): boolean {
  const c = engineFor(set).combat(set, [], false);
  if (c.choices) return sabeV2(c);
  while (!c.result) {
    const first = c.heroes().find((h) => h.hp > 0);
    if (first) c.order({ who: first.id, kind: 'cover' });
    for (const u of c.heroes()) if (u.critOpen) c.order({ who: u.id, kind: 'crit' });
    for (const u of c.heroes()) {
      if (u.hp <= 0 || u.charge! > 0) continue;
      const hs = c.heroes().filter((h) => h.hp > 0);
      const fs = c.foes().filter((f) => f.hp > 0);
      const low = hs.some((h) => h.hp < h.max * 0.5);
      if (u.ability === 'curar' && low) c.order({ who: u.id, kind: 'skill' });
      else if (u.ability === 'provocar' && hs.some((h) => h !== u && h.hp < h.max * 0.6))
        c.order({ who: u.id, kind: 'skill' });
      else if (u.ability === 'bola' && fs.length >= 2) c.order({ who: u.id, kind: 'skill' });
      else if (u.ability === 'bola' && fs.length === 1 && (u.readyFor ?? 0) > 0)
        c.order({ who: u.id, kind: 'skill' });
      else if (u.ability === 'punalada' || u.ability === 'andanada')
        c.order({ who: u.id, kind: 'skill' });
    }
    c.tick();
  }
  return c.result!.won;
}
/** Toca un solo crítico (el primero que se abre) y luego nada: enseña el fallo de la IA (§1.3). */
function crit1(set: CombatSetup): boolean {
  const c = engineFor(set).combat(set, [], false);
  let done = false;
  while (!c.result) {
    if (!done)
      for (const u of c.heroes())
        if (u.critOpen && !u.critTaken) {
          c.order({ who: u.id, kind: 'crit' });
          done = true;
          break;
        }
    c.tick();
  }
  return c.result!.won;
}
const JUEGA: Record<Jugador, (set: CombatSetup) => boolean> = { ia, sabe, crit1 };

// ---------- Modos ----------

const pct = (a: number, n: number) => Math.round((100 * a) / n);
const rango = (a: number, b: number, paso: number) => {
  const out: number[] = [];
  for (let x = a; x <= b + 1e-9; x += paso) out.push(Math.round(x * 100) / 100);
  return out;
};

/** Jefe de historia: `foeUnits(jefe, dificultad media, desafíos)` contra el grupo, como `missionCombat`. */
function jefe(
  t: readonly ClassId[],
  boss: BossKind,
  diff: number,
  n: number,
  N: number,
  lvl: number,
  kit: boolean,
  j: Jugador,
  tope = ATTR_MAX,
): number {
  let w = 0;
  for (let k = 0; k < N; k++) {
    const hs = unidades(grupo(t, k, lvl, kit, tope));
    const foes = foeUnits(boss, diff, n, templeRoll(`m-${k}`));
    if (JUEGA[j](setupCombat(`m-${k}`, boss, hs, foes))) w++;
  }
  return pct(w, N);
}

/**
 * Rejilla de dificultad (media de los desafíos) de los jefes para cada nivel. Desde T2.2 empieza
 * más abajo (la curva v2 es una rampa ancha y «a su medida» cae ahí); los puntos de antes siguen
 * dentro, para comparar.
 */
const DIF_JEFE: Record<number, number[]> = {
  1: rango(3, 30, 3),
  5: rango(6, 46, 4),
  10: rango(12, 56, 4),
};
/** La rejilla de las bajas de los jefes (la de antes de T2.2, para comparar con las mismas peleas). */
const DIF_BAJAS: Record<number, number[]> = {
  1: rango(6, 30, 3),
  5: rango(14, 46, 4),
  10: rango(20, 56, 4),
};

/**
 * El tablón (principio 2): un encargo de tres desafíos con jefe (el ahogado) «a su medida» del
 * grupo, como `generateQuest`: el principal a `tier × 3 × homePower` y los otros dos a 0,55 y 0,45
 * de él, así que la media de los desafíos es `2 × tier × homePower` (sin el azar de ±2 ni el
 * techo del rango). `tier`: 0,75 fácil, 1 a su medida, 1,3 difícil (`BOARD_TIERS`).
 */
function tablon(
  t: readonly ClassId[],
  tier: number,
  N: number,
  lvl: number,
  kit: boolean,
  j: Jugador,
): number {
  let w = 0;
  for (let k = 0; k < N; k++) {
    const hs = grupo(t, k, lvl, kit);
    const diff = 2 * tier * homePower(hs)!;
    const foes = foeUnits('ahogado', diff, 3, templeRoll(`t-${k}`));
    if (JUEGA[j](setupCombat(`t-${k}`, 'ahogado', unidades(hs), foes))) w++;
  }
  return pct(w, N);
}
/** Lo difícil que es el encargo frente a «a su medida» (el eje del tablón). */
const TIERS = [0.6, 0.75, 0.9, 1, 1.15, 1.3, 1.5];

type Pelea = 'camino' | 'grande' | 'guardian' | 'guardian2' | 'guardian3';
const PELEA: Record<Pelea, string> = {
  camino: 'camino',
  grande: 'grande',
  guardian: 'guardián',
  guardian2: 'guardián 2',
  guardian3: 'guardián 3',
};
const GUARD: Partial<Record<Pelea, number>> = { guardian: 0, guardian2: 1, guardian3: 2 };
const RUMBOS: readonly Heading[] = ['bosque', 'sierra', 'marismas', 'ruinas'];

/**
 * Una pelea de expedición con `battleSetup` (el montaje del juego): a esa lejanía, contra lo que
 * salga en el rumbo. `camino`: los enemigos normales; `grande`: uno de los grandes, si se pelea
 * (`EXP_BOSS_MULT`); los guardianes, con su multiplicador. La suerte del enemigo (`roll`) y cuál
 * sale, con la semilla de cada pelea. Sin rumbo, uno cada vez (todos por igual).
 */
function expedicion(
  t: readonly ClassId[],
  rumbo: Heading | null,
  pelea: Pelea,
  dist: number,
  N: number,
  lvl: number,
  kit: boolean,
): number {
  let w = 0;
  let n = 0;
  for (let k = 0; k < N; k++) {
    const heading = rumbo ?? RUMBOS[k % RUMBOS.length]!;
    const rng = new Rng(`exp-${heading}-${pelea}-${k}`);
    const s = { ...BASE, heroes: grupo(t, k, lvl, kit) } as GameState;
    const e = {
      id: 'e',
      heading,
      heroIds: s.heroes.map((h) => h.id),
      seed: `exp-${k}`,
      hours: k,
    } as Expedition;
    const g = GUARD[pelea];
    const guardian = g !== undefined;
    const foe = guardian ? g : rng.pick(expFoes(heading, pelea === 'grande'));
    const mult = pelea === 'grande' ? EXP_BOSS_MULT : guardian ? guardianMult(g) : 1;
    if (replayCombat(battleSetup(s, e, dist, foe, mult, guardian, rng.next())).won) w++;
    n++;
  }
  return n ? pct(w, n) : NaN;
}
const DIST = rango(1, 14, 1);

/** Asalto a la taberna (la de una partida nueva, día 20): aguante (no escapa nadie) y caídos. */
function asalto(
  clases: readonly ClassId[],
  guards: number,
  post: 'puerta' | 'tesoro' | 'balcon',
  str: number,
  N: number,
  lvl: number,
  kit: boolean,
  semilla: (k: number) => [string, string] = (k) => [`a-${k}`, `as-${k}-${str}`],
  tope = ATTR_MAX,
): { aguanta: number; caidos: number; antes: number; ahora: number; grados: number[] } {
  let held = 0;
  let down = 0;
  // Bajas esperadas (CB5): con la regla de antes (`RAID_DEATH` a cada caído) y con la de ahora.
  let antes = 0;
  let ahora = 0;
  const grados = [0, 0, 0];
  for (let k = 0; k < N; k++) {
    const [g, r] = semilla(k);
    const s = newGame(g);
    s.day = 20;
    s.heroes = clases.map((c, j) => {
      const h = hero(c, k * 5 + j, lvl, kit, tope);
      // (Al del balcón, que tiene que pegar de lejos, se le suma: `guards` son los de la puerta.)
      const arriba = post === 'balcon' && c === 'mago';
      if (j < guards || arriba) {
        h.guard = true;
        if (post === 'tesoro') h.post = 'tesoro';
        if (arriba) h.post = 'balcon';
      }
      return h;
    });
    if (post === 'balcon') s.building.rooms.find((x) => x.type === 'recibidor')!.h = 2;
    const rng = new Rng(r);
    const res = simulate(assaultSetup(s, str, rng), rng);
    if (res.grade ? res.grade === 'repelido' : !res.escaped) held++;
    grados[
      res.grade === 'saqueo' || (!res.grade && res.escaped) ? 2 : res.grade === 'algo' ? 1 : 0
    ]!++;
    down += Object.values(res.hp ?? {}).filter((v) => v <= 0).length;
    // (Los héroes: los trabajadores no mueren.)
    const fell = res.fell.filter((id) => s.heroes.some((h) => h.id === id));
    antes += fell.length * RAID_DEATH;
    for (const id of fell) ahora += deathOdds(RAID_FALL_DEATH, res.over?.[id], RAID_DEATH);
  }
  return {
    aguanta: pct(held, N),
    caidos: Math.round((10 * down) / N) / 10,
    antes: (1000 * antes) / N,
    ahora: (1000 * ahora) / N,
    grados: grados.map((g) => pct(g, N)),
  };
}
const CUATRO: ClassId[] = ['guerrero', 'picaro', 'mago', 'clerigo'];
const FUERZA = rango(12, 72, 4);

/** El ladrón (`thiefDuel`, el de los incidentes): uno contra uno con reloj, según el rango. */
function ladron(cls: ClassId, rank: number, N: number, lvl: number, kit: boolean): number {
  let w = 0;
  for (let k = 0; k < N; k++) {
    const h = hero(cls, k, lvl, kit);
    const s = { ...BASE, rep: RANKS[rank]!.at, heroes: [h] } as GameState;
    if (thiefDuel(s, h.id, `combate-${k}`, 0)?.won) w++;
  }
  return pct(w, N);
}

/**
 * La tirada de un encargo de tres (hoy no pelea el motor: dados por desafío; `questFight` solo
 * busca una pelea que cuadre para enseñarla). Probabilidad exacta (`estimate`, con el equipo) de
 * un encargo de cada tipo: el desafío principal a la dificultad del eje y los dos de más a 0,55 y
 * 0,45 de ella (como `generateQuest`, sin el azar), de media entre los seis tipos y los N grupos.
 * Desde F4 los encargos pelearán con el motor y esto pasará a ser una pelea.
 */
function encargo(
  t: readonly ClassId[],
  diff: number,
  N: number,
  lvl: number,
  kit: boolean,
): number {
  const tipos = Object.keys(TEMPLATES) as QuestType[];
  let p = 0;
  for (let k = 0; k < N; k++) {
    const party = equip(grupo(t, k, lvl, kit), BASE.fac);
    for (const ty of tipos) {
      const tpl = TEMPLATES[ty];
      const cs = [
        { skill: tpl.main, diff },
        { skill: tpl.extra[0]!, diff: Math.round(diff * 0.55) },
        { skill: tpl.extra[1]!, diff: Math.round(diff * 0.45) },
      ];
      p += estimate(cs, party).total;
    }
  }
  return Math.round((100 * p) / (N * tipos.length));
}
/**
 * El tablón de los encargos con el motor (T4.2, con Beta): encargos de tres de cada tipo a la medida
 * del trío (`homePower`, y la pelea con `homeFight` × `PELEA_MEDIDA`; el principal a `veces × 3 ×` eso y los otros
 * dos a 0,55 y 0,45 de él, como `generateQuest` sin su azar), resueltos de verdad: las pruebas del
 * camino (`rollPlan`), la pelea del motor (`questBattle`) y el resultado (`resolveMission`). Cuenta
 * cuántos salen bien (éxito o brillante) y cuántos no salen mal (también el parcial), de media
 * entre los seis tipos y los N grupos. Con `antes`, lo mismo con la tirada de la v1 (Beta apagada:
 * la probabilidad exacta de que salgan todos los desafíos, `estimate`, con su `homePower`).
 */
function encargoTablon(
  t: readonly ClassId[],
  tier: number,
  N: number,
  lvl: number,
  kit: boolean,
  antes: boolean,
): { bien: number; noMal: number } {
  const tipos = Object.keys(TEMPLATES) as QuestType[];
  let bien = 0;
  let noMal = 0;
  let n = 0;
  for (let k = 0; k < N; k++) {
    const hs = grupo(t, k, lvl, kit);
    const hp = conMotor(antes ? 1 : MOTOR, () => homePower(hs, BASE.fac))!;
    const hf = antes ? undefined : homeFight(hs, BASE.fac);
    for (const ty of tipos) {
      const rng = new Rng(`et-${k}-${ty}`);
      const g = generateQuest(rng, `q-${k}-${ty}`, 1, `i-${k}`, false, ty, hp);
      const tpl = TEMPLATES[ty];
      const main = (sk: string) =>
        Math.round(tier * 3 * (sk === 'Combate' && hf !== undefined ? hf * PELEA_MEDIDA : hp));
      const quest: Quest = {
        ...g,
        challenges: [
          { skill: tpl.main, diff: Math.max(4, main(tpl.main)) },
          { skill: tpl.extra[0]!, diff: Math.max(3, Math.round(main(tpl.extra[0]!) * 0.55)) },
          { skill: tpl.extra[1]!, diff: Math.max(3, Math.round(main(tpl.extra[1]!) * 0.45)) },
        ],
        slots: 3,
        days: 1,
        twist: undefined,
        danger: Math.max(0, Math.min(3, Math.round(2 / 1.5 + (tier - 1) * 3))) as Quest['danger'],
      };
      n++;
      if (antes) {
        const p = conMotor(1, () => estimate(quest.challenges, equip(hs, BASE.fac)).total);
        bien += p;
        continue;
      }
      const heroes = structuredClone(hs);
      const m: Mission = {
        id: `m-${nombre(t)}-${lvl}-${kit ? 1 : 0}-${k}-${ty}`,
        quest,
        heroIds: heroes.map((h) => h.id),
        daysLeft: 1,
      };
      const s = {
        ...BASE,
        heroes,
        missions: [m],
        quests: [],
        reports: [],
        inventory: [],
        trophies: [],
        fallen: [],
        explored: [],
        stats: emptyStats(),
      } as GameState;
      m.plan = rollPlan(s, m);
      const fight = planFights(quest, m.plan) ? replayCombat(questBattle(s, m).setup) : undefined;
      const r = resolveMission(s, m, new Rng(`er-${k}-${ty}`), fight);
      if (r.outcome === 'Éxito' || r.outcome === 'Éxito brillante') bien++;
      if (r.outcome !== 'Fracaso' && r.outcome !== 'Desastre') noMal++;
    }
  }
  return { bien: pct(bien, n), noMal: pct(noMal, n) };
}

const DIF_ENCARGO: Record<number, number[]> = {
  1: rango(4, 31, 3),
  5: rango(8, 53, 5),
  10: rango(16, 70, 6),
};

/**
 * La dificultad de una ficha de enemigo (T3.1): dónde se pelea con ella y su ficha «de antes» (lo
 * que hacían todos hasta T3.1: el golpe y, los jefes y los de las expediciones, el golpe a todos).
 * Jefes de historia, con `foeUnits` (3 desafíos); los de las expediciones y los guardianes, con
 * `packUnits` (tantos como se dibujan; sin esbirros); esbirros y bandidos, en grupos de tres.
 */
interface Ficha {
  id: string;
  donde: string;
  /** Sus unidades a esa dificultad (y temple). */
  foes: (diff: number, roll: number) => Unit[];
  antes: FoeDef;
}
function fichas(): Ficha[] {
  const out: Ficha[] = [];
  const golpeATodos = (d: FoeDef, first?: number): FoeDef => ({
    kin: d.kin,
    vida: 1,
    golpe: 1,
    moves: [{ id: 'barrido', ...(first ? { first } : {}) }],
    prefer: 'delante',
  });
  const solo = (d: FoeDef): FoeDef => ({
    kin: d.kin,
    vida: 1,
    golpe: 1,
    moves: [],
    prefer: 'delante',
  });
  const F = FOES as Record<string, FoeDef>;
  for (const b of Object.keys(BOSSES) as BossKind[])
    out.push({
      id: b,
      donde: 'jefe',
      foes: (x, r) => foeUnits(b, x, 3, r),
      antes: { ...golpeATodos(F[b]!), vida: BOSSES[b].minions ? 0.65 : 1 },
    });
  for (const { heading, i, guardian, rival } of allRivals())
    out.push({
      id: rival.foe,
      donde: guardian ? `guardián · ${heading}` : `expedición · ${heading}`,
      foes: (x) =>
        packUnits(rival.engine, x, guardian ? 1 : (EXP_FOE_COUNT[heading][i] ?? 1), 0, rival),
      antes: golpeATodos(F[rival.foe]!),
    });
  for (const id of Object.keys(F)) {
    if (out.some((f) => f.id === id)) continue;
    const bandido = F[id]!.kin === 'gente';
    out.push({
      id,
      donde: bandido ? 'bandido · tres' : 'esbirro · tres',
      foes: (x) => packUnits('bestia', x, 3, 0, { foe: id as keyof typeof FOES }),
      antes: id === 'cabecilla' ? golpeATodos(F[id]!, 5) : solo(F[id]!),
    });
  }
  return out;
}
const FICHAS = fichas();
/** La rejilla de las fichas: la de los jefes de nivel 5. */
const DIF_FICHA = rango(4, 48, 4);

/** Lo que gana un trío de referencia de nivel 5, sin equipo y sin tocar, contra una ficha. */
function ficha(f: Ficha, antes: boolean, diff: number, N: number): number {
  const F = FOES as Record<string, FoeDef>;
  const keep = F[f.id]!;
  if (antes) F[f.id] = f.antes;
  try {
    let w = 0;
    for (const t of REF)
      for (let k = 0; k < N; k++) {
        const seed = `f-${k}`;
        const set = setupCombat(
          seed,
          'bestia',
          unidades(grupo(t, k, 5, false)),
          f.foes(diff, templeRoll(seed)),
        );
        if (ia(set)) w++;
      }
    return pct(w, N * REF.length);
  } finally {
    F[f.id] = keep;
  }
}

// ---------- Las tablas ----------

const RAPIDO = flag('--rapido');
const nOf = (completo: number) =>
  Number(opt('--n') ?? 0) || (RAPIDO ? Math.max(10, Math.round(completo / 5)) : completo);
const EQUIPO = [false, true];
const eqTxt = (kit: boolean) => (kit ? 'con equipo' : 'sin equipo');

interface Def {
  id: string;
  modo: Modo;
  titulo: string;
  eje: string;
  unidad: Tabla['unidad'];
  n: number;
  xs: number[];
  /** Las filas: su clave y cómo sale cada punto. */
  filas: { clave: string; y: (x: number) => number }[];
}

function defs(): Def[] {
  const out: Def[] = [];
  // Auditoría del 5 de diciembre (§1 de la propuesta): las mismas peleas, para comprobar.
  {
    const N = nOf(300);
    out.push({
      id: 'auditoria-trios',
      modo: 'auditoria',
      titulo: 'Auditoría §1.1 · tríos contra el ahogado (3 desafíos), nivel 5, sin equipo, IA',
      eje: 'dificultad',
      unidad: '%',
      n: N,
      xs: [30],
      filas: [
        ...['G+G+G', 'G+C+M', 'G+P+E', 'P+M+C', 'E+E+E', 'M+M+M', 'C+C+C', 'P+P+P', 'G+G+C'].map(
          (k) => {
            const t = k.split('+').map((l) => CLASES.find((c) => LETRA[c] === l)!);
            return {
              clave: k,
              y: (x: number) => jefe(t, 'ahogado', x, 3, N, 5, false, 'ia', TOPE_AUDITORIA),
            };
          },
        ),
      ],
    });
    out.push({
      id: 'auditoria-bestia',
      modo: 'auditoria',
      titulo: 'Auditoría §1.2–1.3 · bestia (2 desafíos) contra G+M de nivel 5, sin equipo',
      eje: 'dificultad',
      unidad: '%',
      n: N,
      xs: rango(14, 30, 2),
      filas: (['ia', 'crit1', 'sabe'] as Jugador[]).map((j) => ({
        clave: `G+M · ${JUGADOR[j]}`,
        y: (x) => jefe(['guerrero', 'mago'], 'bestia', x, 2, N, 5, false, j, TOPE_AUDITORIA),
      })),
    });
    const NA = nOf(40);
    out.push({
      id: 'auditoria-asalto',
      modo: 'auditoria',
      titulo: 'Auditoría §1.6 · asalto, G+P+M+C de nivel 5, sin equipo: aguanta (%)',
      eje: 'fuerza',
      unidad: '%',
      n: NA,
      xs: [12, 20, 28, 36, 44, 52],
      filas: [0, 2].map((g) => ({
        clave: `${g} guardias en la puerta`,
        y: (x) => asalto(CUATRO, g, 'puerta', x, NA, 5, false, undefined, TOPE_AUDITORIA).aguanta,
      })),
    });
    const NB = nOf(60);
    out.push({
      id: 'auditoria-camara',
      modo: 'auditoria',
      titulo: 'Auditoría §1.6 · asalto de fuerza 28, 2 guardias: héroes en el suelo (media)',
      eje: 'fuerza',
      unidad: 'media',
      n: NB,
      xs: [28],
      filas: (['puerta', 'tesoro'] as const).map((p) => ({
        clave: p === 'puerta' ? 'en la puerta' : 'en la cámara',
        y: (x) =>
          asalto(CUATRO, 2, p, x, NB, 5, false, (k) => [`b-${k}`, `bs-${k}`], TOPE_AUDITORIA)
            .caidos,
      })),
    });
  }
  // Jefe de historia: los 35 tríos, cada nivel, con y sin equipo, sin tocar y sabiendo.
  for (const lvl of NIVELES) {
    const N = nOf(100);
    out.push({
      id: `jefe-nv${lvl}`,
      modo: 'jefe',
      titulo: `Jefe · el ahogado (2 esbirros, 3 desafíos), tríos de nivel ${lvl}`,
      eje: 'dificultad',
      unidad: '%',
      n: N,
      xs: DIF_JEFE[lvl]!,
      filas: TRIOS.flatMap((t) =>
        EQUIPO.flatMap((kit) =>
          (['ia', 'sabe'] as Jugador[]).map((j) => ({
            clave: `${nombre(t)} · ${eqTxt(kit)} · ${JUGADOR[j]}`,
            y: (x: number) => jefe(t, 'ahogado', x, 3, N, lvl, kit, j),
          })),
        ),
      ),
    });
  }
  {
    const N = nOf(100);
    const bosses: BossKind[] = ['bestia', 'ahogado', 'sierpe', 'jabali', 'reina', 'dragona'];
    out.push({
      id: 'jefe-jefes',
      modo: 'jefe',
      titulo: 'Jefe · cada jefe (3 desafíos), tríos de referencia de nivel 5, sin equipo',
      eje: 'dificultad',
      unidad: '%',
      n: N,
      xs: DIF_JEFE[5]!,
      filas: bosses.flatMap((b) =>
        REF.flatMap((t) =>
          (['ia', 'crit1', 'sabe'] as Jugador[]).map((j) => ({
            clave: `${b} · ${nombre(t)} · ${JUGADOR[j]}`,
            y: (x: number) => jefe(t, b, x, 3, N, 5, false, j),
          })),
        ),
      ),
    });
  }
  // El tablón: lo que se gana a su medida (y fácil y difícil), de media entre los 35 tríos, por
  // nivel; y cada trío a nivel 5.
  {
    const N = nOf(40);
    out.push({
      id: 'tablon',
      modo: 'tablon',
      titulo:
        'Tablón · jefe (el ahogado, 3 desafíos) a la medida de cada trío: media de los 35 tríos',
      eje: 'veces «a su medida» (0,75 fácil · 1 a su medida · 1,3 difícil)',
      unidad: '%',
      n: N * TRIOS.length,
      xs: TIERS,
      filas: NIVELES.flatMap((lvl) =>
        EQUIPO.flatMap((kit) =>
          (['ia', 'sabe'] as Jugador[]).map((j) => ({
            clave: `nv${lvl} · ${eqTxt(kit)} · ${JUGADOR[j]}`,
            y: (x: number) =>
              Math.round(
                TRIOS.reduce((a, t) => a + tablon(t, x, N, lvl, kit, j), 0) / TRIOS.length,
              ),
          })),
        ),
      ),
    });
    const N5 = nOf(100);
    out.push({
      id: 'tablon-nv5',
      modo: 'tablon',
      titulo: 'Tablón · jefe a la medida de cada trío, tríos de nivel 5, sin equipo, IA',
      eje: 'veces «a su medida»',
      unidad: '%',
      n: N5,
      xs: TIERS,
      filas: TRIOS.map((t) => ({
        clave: nombre(t),
        y: (x: number) => tablon(t, x, N5, 5, false, 'ia'),
      })),
    });
  }
  // Expedición: los 35 tríos en el camino (rumbos mezclados) y, con los de referencia, cada
  // rumbo y cada pelea (grandes y guardianes).
  for (const lvl of NIVELES) {
    const N = nOf(60);
    out.push({
      id: `expedicion-nv${lvl}`,
      modo: 'expedicion',
      titulo: `Expedición · peleas del camino (rumbos mezclados), tríos de nivel ${lvl}, IA`,
      eje: 'lejanía (días)',
      unidad: '%',
      n: N,
      xs: DIST,
      filas: TRIOS.flatMap((t) =>
        EQUIPO.map((kit) => ({
          clave: `${nombre(t)} · ${eqTxt(kit)}`,
          y: (x: number) => expedicion(t, null, 'camino', x, N, lvl, kit),
        })),
      ),
    });
  }
  {
    const N = nOf(60);
    out.push({
      id: 'expedicion-rumbos',
      modo: 'expedicion',
      titulo: 'Expedición · cada rumbo y pelea, tríos de referencia de nivel 5, sin equipo, IA',
      eje: 'lejanía (días)',
      unidad: '%',
      n: N,
      xs: DIST,
      filas: RUMBOS.flatMap((r) =>
        (['camino', 'grande', 'guardian', 'guardian2', 'guardian3'] as Pelea[]).flatMap((p) =>
          REF.map((t) => ({
            clave: `${r} · ${PELEA[p]} · ${nombre(t)}`,
            y: (x: number) => expedicion(t, r, p, x, N, 5, false),
          })),
        ),
      ),
    });
  }
  // Los tres guardianes, en su ventana, con héroes altos y equipados (media de los tríos de
  // referencia): `NV` (por defecto 10 y 15).
  {
    const N = nOf(40);
    const nvs = (process.env.NV ?? '10,15').split(',').map(Number);
    out.push({
      id: 'expedicion-guardianes',
      modo: 'expedicion',
      titulo: 'Expedición · los tres guardianes, tríos de referencia con equipo, IA (media)',
      eje: 'lejanía (días)',
      unidad: '%',
      n: N,
      xs: [4, 5, 6, 9, 10, 12, 15, 16, 17, 20],
      filas: RUMBOS.flatMap((r) =>
        (['guardian', 'guardian2', 'guardian3'] as Pelea[]).flatMap((p) =>
          nvs.map((lvl) => ({
            clave: `${r} · ${PELEA[p]} · nv${lvl}`,
            y: (x: number) =>
              REF.reduce((a, t) => a + expedicion(t, r, p, x, N, lvl, true), 0) / REF.length,
          })),
        ),
      ),
    });
  }
  // Asalto: aguante y caídos según la fuerza de la banda, con 0/1/2 guardias, en la puerta o
  // en la cámara; por nivel y equipo con 0 y 2 en la puerta.
  {
    const N = nOf(40);
    const casos: {
      clave: string;
      g: number;
      p: 'puerta' | 'tesoro' | 'balcon';
      lvl: number;
      kit: boolean;
    }[] = [];
    for (const g of [0, 1, 2])
      casos.push({
        clave: `${g} en la puerta · nv5 · sin equipo`,
        g,
        p: 'puerta',
        lvl: 5,
        kit: false,
      });
    for (const g of [0, 2])
      casos.push({
        clave: `${g} en la puerta y el mago en el balcón · nv5 · sin equipo`,
        g,
        p: 'balcon',
        lvl: 5,
        kit: false,
      });
    for (const g of [1, 2])
      casos.push({
        clave: `${g} en la cámara · nv5 · sin equipo`,
        g,
        p: 'tesoro',
        lvl: 5,
        kit: false,
      });
    for (const lvl of NIVELES)
      for (const kit of EQUIPO)
        for (const g of [0, 2])
          if (lvl !== 5 || kit)
            casos.push({
              clave: `${g} en la puerta · nv${lvl} · ${eqTxt(kit)}`,
              g,
              p: 'puerta',
              lvl,
              kit,
            });
    const memo = new Map<string, ReturnType<typeof asalto>>();
    const run = (c: (typeof casos)[number], x: number) => {
      const key = `${c.clave}|${x}`;
      if (!memo.has(key)) memo.set(key, asalto(CUATRO, c.g, c.p, x, N, c.lvl, c.kit));
      return memo.get(key)!;
    };
    const titulo = 'Asalto · G+P+M+C en la taberna de una partida nueva';
    out.push({
      id: 'asalto-aguante',
      modo: 'asalto',
      titulo: `${titulo}: aguanta (repelido: no se llevan nada, %), según guardias`,
      eje: 'fuerza',
      unidad: '%',
      n: N,
      xs: FUERZA,
      filas: casos.map((c) => ({ clave: c.clave, y: (x) => run(c, x).aguanta })),
    });
    out.push({
      id: 'asalto-caidos',
      modo: 'asalto',
      titulo: `${titulo}: héroes en el suelo (media de 4)`,
      eje: 'fuerza',
      unidad: 'media',
      n: N,
      xs: FUERZA,
      filas: casos.map((c) => ({ clave: c.clave, y: (x) => run(c, x).caidos })),
    });
    // Por grados (T1.1): repelido es `asalto-aguante`; aquí, se llevaron algo y saqueo.
    for (const [g, k, que] of [
      [1, 'algo', 'se llevaron algo'],
      [2, 'saqueo', 'saqueo'],
    ] as const)
      out.push({
        id: `asalto-${k}`,
        modo: 'asalto',
        titulo: `${titulo}: ${que} (%)`,
        eje: 'fuerza',
        unidad: 'reparto',
        n: N,
        xs: FUERZA,
        filas: casos.map((c) => ({ clave: c.clave, y: (x) => run(c, x).grados[g]! })),
      });
  }
  // Bajas (CB5): por cada 1.000 peleas, las esperadas (la suma de las probabilidades, sin el
  // clérigo ni el cobarde, que son iguales con las dos reglas) con la regla de antes y con la de
  // ahora (sobredaño), en las mismas peleas; y, donde hay copia congelada, con la v1.
  {
    const N = nOf(30);
    const NA = nOf(20);
    const filas: Def['filas'] = [];
    const memo = new Map<string, number>();
    const una = (k: string, f: () => number) => {
      if (!memo.has(k)) memo.set(k, f());
      return memo.get(k)!;
    };
    // Jefe (peligro 3, como todos los de las historias): los 35 tríos en la rejilla de su nivel.
    const jefeBajas = (lvl: number, v: 1 | 2, regla: 'antes' | 'ahora') => {
      const key = `jefe|${lvl}|${v}`;
      const [a, b] = [una(`${key}|antes`, () => calc()), memo.get(`${key}|ahora`)!];
      return regla === 'antes' ? a : b;
      function calc(): number {
        let antes = 0;
        let ahora = 0;
        let n = 0;
        for (const t of TRIOS)
          for (const diff of DIF_BAJAS[lvl]!)
            for (let k = 0; k < N; k++) {
              // Cada versión, con su ficha (desde T2.1 la v2 cuenta héroes y enemigos a su manera).
              const hs = conMotor(v, () => unidades(grupo(t, k, lvl, false)));
              const set = conMotor(v, () =>
                setupCombat(
                  `b-${k}`,
                  'ahogado',
                  hs,
                  foeUnits('ahogado', diff, 3, templeRoll(`b-${k}`)),
                ),
              );
              const r = engineOf(v).combat(set, [], true).run();
              const all = r.downed.length >= hs.length;
              const outcome = r.won ? 'Éxito' : all ? 'Desastre' : 'Fracaso';
              antes += CASUALTY[outcome][3];
              let vive = 1;
              for (const id of r.downed) vive *= 1 - deathOdds(FIGHT_DEATH[3], r.over?.[id]);
              ahora += 1 - vive;
              n++;
            }
        memo.set(`${key}|ahora`, (1000 * ahora) / n);
        return (1000 * antes) / n;
      }
    };
    // Expedición: quien cae al suelo (vida 0) muere al volver con `EXP_DOWN_DEATH` (antes) o por
    // su sobredaño (ahora). Para medirlo, cada pelea del camino con los héroes ya graves (15 %).
    const expBajas = (lvl: number, v: 1 | 2, regla: 'antes' | 'ahora') => {
      const key = `exp|${lvl}|${v}`;
      const a = una(`${key}|antes`, () => calc());
      return regla === 'antes' ? a : memo.get(`${key}|ahora`)!;
      function calc(): number {
        let antes = 0;
        let ahora = 0;
        let n = 0;
        for (const t of TRIOS)
          for (const dist of DIST)
            for (let k = 0; k < Math.ceil(N / 3); k++) {
              const heading = RUMBOS[k % RUMBOS.length]!;
              const rng = new Rng(`bajas-${heading}-${k}`);
              const s = { ...BASE, heroes: grupo(t, k, lvl, false) } as GameState;
              for (const h of s.heroes) h.hp = 0.15;
              const e = {
                id: 'e',
                heading,
                heroIds: s.heroes.map((h) => h.id),
                seed: `bajas-${k}`,
                hours: k,
              } as Expedition;
              const foe = rng.pick(expFoes(heading, false));
              const roll = rng.next();
              const set = conMotor(v, () => battleSetup(s, e, dist, foe, 1, false, roll));
              const r = engineOf(v).combat(set, [], true).run();
              antes += r.downed.length * EXP_DOWN_DEATH;
              for (const id of r.downed)
                ahora += deathOdds(EXP_FALL_DEATH, r.over?.[id], EXP_DOWN_DEATH);
              n++;
            }
        memo.set(`${key}|ahora`, (1000 * ahora) / n);
        return (1000 * antes) / n;
      }
    };
    // Asalto (con la v1, su copia congelada): G+P+M+C con 0/1/2 guardias en la puerta y 1/2 en
    // la cámara, en toda la rejilla de fuerza.
    const asaltoBajas = (lvl: number, v: 1 | 2, regla: 'antes' | 'ahora') =>
      una(`asalto|${lvl}|${v}|${regla}`, () => {
        let sum = 0;
        let n = 0;
        for (const [g, p] of [
          [0, 'puerta'],
          [1, 'puerta'],
          [2, 'puerta'],
          [1, 'tesoro'],
          [2, 'tesoro'],
        ] as const)
          for (const str of FUERZA) {
            const r = conMotor(v, () => asalto(CUATRO, g, p, str, NA, lvl, false));
            sum += regla === 'antes' ? r.antes : r.ahora;
            n++;
          }
        return sum / n;
      });
    const r1 = (x: number) => Math.round(x * 10) / 10;
    for (const v of [1, 2] as const)
      for (const regla of v === 1 ? (['antes'] as const) : (['antes', 'ahora'] as const))
        filas.push({
          clave: `jefe · v${v} · ${regla === 'antes' ? 'regla de antes' : 'sobredaño'}`,
          y: (lvl) => r1(jefeBajas(lvl, v, regla)),
        });
    for (const v of [1, 2] as const)
      for (const regla of v === 1 ? (['antes'] as const) : (['antes', 'ahora'] as const))
        filas.push({
          clave: `expedición (cada 1.000 peleas con los héroes graves) · v${v} · ${regla === 'antes' ? 'regla de antes' : 'sobredaño'}`,
          y: (lvl) => r1(expBajas(lvl, v, regla)),
        });
    for (const v of [1, 2] as const)
      for (const regla of v === 1 ? (['antes'] as const) : (['antes', 'ahora'] as const))
        filas.push({
          clave: `asalto · v${v} · ${regla === 'antes' ? 'regla de antes' : 'sobredaño'}`,
          y: (lvl) => r1(asaltoBajas(lvl, v, regla)),
        });
    out.push({
      id: 'bajas',
      modo: 'bajas',
      titulo:
        'Bajas esperadas por cada 1.000 peleas (CB5): regla de antes y sobredaño en las mismas peleas, IA, sin equipo',
      eje: 'nivel',
      unidad: 'media',
      n: N,
      xs: NIVELES,
      filas,
    });
  }
  // Ladrón: cada clase, nivel y equipo, según el rango.
  {
    const N = nOf(200);
    out.push({
      id: 'ladron',
      modo: 'ladron',
      titulo: 'Ladrón · le pilla (%), cada clase sola',
      eje: 'rango',
      unidad: '%',
      n: N,
      xs: RANKS.map((_, i) => i),
      filas: CLASES.flatMap((c) =>
        NIVELES.flatMap((lvl) =>
          EQUIPO.map((kit) => ({
            clave: `${LETRA[c]} · nv${lvl} · ${eqTxt(kit)}`,
            y: (x: number) => ladron(c, x, N, lvl, kit),
          })),
        ),
      ),
    });
  }
  // Las fichas de los enemigos (T3.1): cada una, ahora y con la de antes, solo con el motor nuevo.
  if (MOTOR >= 2) {
    const N = nOf(40);
    out.push({
      id: 'fichas',
      modo: 'fichas',
      titulo:
        'Fichas de enemigo · los 3 tríos de referencia de nivel 5, sin equipo, IA (ahora y con la ficha de antes de T3.1)',
      eje: 'dificultad',
      unidad: '%',
      n: N * REF.length,
      xs: DIF_FICHA,
      filas: FICHAS.flatMap((f) =>
        [false, true].map((antes) => ({
          clave: `${f.id} · ${f.donde} · ${antes ? 'antes' : 'ahora'}`,
          y: (x: number) => ficha(f, antes, x, N),
        })),
      ),
    });
  }
  // Encargo con el motor (T4.2, con Beta): el tablón de los encargos de verdad, frente a la
  // tirada de antes en los mismos encargos.
  if (MOTOR >= 2) {
    const N = nOf(12);
    out.push({
      id: 'encargo-tablon',
      modo: 'encargo',
      titulo:
        'Encargo con el motor · a la medida de cada trío (3 desafíos, los 6 tipos): media de los 35 tríos',
      eje: 'veces «a su medida» (0,75 fácil · 1 a su medida · 1,3 difícil)',
      unidad: '%',
      n: N * TRIOS.length * 6,
      xs: TIERS,
      filas: NIVELES.flatMap((lvl) =>
        EQUIPO.flatMap((kit) =>
          (
            [
              ['sale bien', false, 'bien'],
              ['no sale mal', false, 'noMal'],
              ['tirada de antes', true, 'bien'],
            ] as const
          ).map(([txt, antes, k]) => ({
            clave: `nv${lvl} · ${eqTxt(kit)} · ${txt}`,
            y: (x: number) =>
              Math.round(
                TRIOS.reduce((a, t) => a + encargoTablon(t, x, N, lvl, kit, antes)[k], 0) /
                  TRIOS.length,
              ),
          })),
        ),
      ),
    });
    const N5 = nOf(30);
    out.push({
      id: 'encargo-tablon-nv5',
      modo: 'encargo',
      titulo: 'Encargo con el motor · a la medida de cada trío, nivel 5, sin equipo (sale bien)',
      eje: 'veces «a su medida»',
      unidad: '%',
      n: N5 * 6,
      xs: TIERS,
      filas: TRIOS.map((t) => ({
        clave: nombre(t),
        y: (x: number) => encargoTablon(t, x, N5, 5, false, false).bien,
      })),
    });
  }
  // Encargo: hoy, la tirada (probabilidad exacta, de media).
  for (const lvl of NIVELES) {
    const N = nOf(40);
    out.push({
      id: `encargo-nv${lvl}`,
      modo: 'encargo',
      titulo: `Encargo de tres (la tirada de hoy, media de los 6 tipos), tríos de nivel ${lvl}`,
      eje: 'dificultad principal',
      unidad: 'esperado',
      n: N,
      xs: DIF_ENCARGO[lvl]!,
      filas: TRIOS.flatMap((t) =>
        EQUIPO.map((kit) => ({
          clave: `${nombre(t)} · ${eqTxt(kit)}`,
          y: (x: number) => encargo(t, x, N, lvl, kit),
        })),
      ),
    });
  }
  return out;
}

// ---------- Lectura de una curva ----------

/** Dónde cruza la curva (que baja) esa cifra, interpolando; `<x0` o `>xN` si no la cruza. */
function cruce(xs: number[], ys: number[], p: number): string {
  const pts = xs.map((x, i) => [x, ys[i]!] as const).filter(([, y]) => !Number.isNaN(y));
  if (!pts.length) return '';
  if (pts[0]![1] < p) return `<${pts[0]![0]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]!;
    const [x1, y1] = pts[i]!;
    if (y1 < p) return (x0 + ((y0 - p) * (x1 - x0)) / (y0 - y1)).toFixed(1);
  }
  return `>${pts.at(-1)![0]}`;
}
/** Ancho de la rampa: de dónde baja del 85 % a dónde baja del 20 % (si cruza las dos). */
function rampa(xs: number[], ys: number[]): string {
  const a = Number(cruce(xs, ys, 85));
  const b = Number(cruce(xs, ys, 20));
  return Number.isFinite(a) && Number.isFinite(b) ? (b - a).toFixed(1) : '';
}
const curvaDe = (t: Pick<Tabla, 'unidad' | 'xs'>) =>
  (t.unidad === '%' || t.unidad === 'esperado') && t.xs.length >= 3;

// ---------- Salida ----------

function tablaTxt(head: string[], rows: string[][]): string {
  if (MD) {
    const line = (r: string[]) => `| ${r.join(' | ')} |`;
    return [line(head), line(head.map((_, i) => (i ? '---:' : '---'))), ...rows.map(line)].join(
      '\n',
    );
  }
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i]!.length)));
  const line = (r: string[]) =>
    r.map((c, i) => (i ? c.padStart(w[i]!) : c.padEnd(w[i]!))).join('  ');
  return [line(head), ...rows.map(line)].join('\n');
}
const fmt = (y: number) => (Number.isNaN(y) ? '·' : String(y));

function imprime(t: Tabla): void {
  const curva = curvaDe(t);
  const head = [t.eje, ...t.xs.map(String), ...(curva ? ['85 %', '50 %', '20 %', 'rampa'] : [])];
  const rows = t.filas.map((f) => [
    f.clave,
    ...f.ys.map(fmt),
    ...(curva
      ? [cruce(t.xs, f.ys, 85), cruce(t.xs, f.ys, 50), cruce(t.xs, f.ys, 20), rampa(t.xs, f.ys)]
      : []),
  ]);
  const n =
    t.unidad === 'esperado' ? `${t.n} grupos, probabilidad exacta` : `${t.n} peleas por punto`;
  console.log(`\n${MD ? '### ' : '== '}${t.titulo} [${t.id}; ${n}]${MD ? '' : ' =='}\n`);
  console.log(tablaTxt(head, rows));
}

/**
 * Resumen de una tabla: cada fila agrupada por su primera parte (el trío, la clase…) y, en
 * columnas, el resto de la clave, con dónde cruza el 50 % (y la rampa de la primera columna).
 */
function resume(t: Tabla): void {
  if (!curvaDe(t)) return;
  const parts = t.filas.map((f) => {
    const [g, ...rest] = f.clave.split(' · ');
    return { g: g!, c: rest.join(' · ') || '·', f };
  });
  const cols = [...new Set(parts.map((p) => p.c))];
  const groups = [...new Set(parts.map((p) => p.g))];
  const rows = groups.map((g) => {
    const of = (c: string) => parts.find((p) => p.g === g && p.c === c)?.f;
    const first = of(cols[0]!);
    return [
      g,
      ...cols.map((c) => {
        const f = of(c);
        return f ? cruce(t.xs, f.ys, 50) : '';
      }),
      first ? rampa(t.xs, first.ys) : '',
    ];
  });
  console.log(
    `\n${MD ? '### ' : '== '}${t.titulo} [${t.id}]: ${t.eje} al 50 %${MD ? '' : ' =='}\n`,
  );
  console.log(tablaTxt(['', ...cols, `rampa (${cols[0]})`], rows));
}

/** Las cifras de la auditoría (§1 de la propuesta) contra las de ahora. */
const AUDITORIA: { tabla: string; fila: string; x: number; antes: number; que: string }[] = [
  {
    tabla: 'auditoria-trios',
    fila: 'G+G+G',
    x: 30,
    antes: 72,
    que: 'tres guerreros, ahogado dif 30',
  },
  { tabla: 'auditoria-trios', fila: 'G+G+C', x: 30, antes: 41, que: 'dos guerreros y un clérigo' },
  { tabla: 'auditoria-trios', fila: 'G+P+E', x: 30, antes: 1, que: 'sin dos guerreros (el mejor)' },
  { tabla: 'auditoria-trios', fila: 'P+M+C', x: 30, antes: 0, que: 'sin guerrero' },
  { tabla: 'auditoria-bestia', fila: 'G+M · IA', x: 18, antes: 96, que: 'bestia dif 18' },
  { tabla: 'auditoria-bestia', fila: 'G+M · IA', x: 20, antes: 53, que: 'bestia dif 20' },
  { tabla: 'auditoria-bestia', fila: 'G+M · IA', x: 22, antes: 8, que: 'bestia dif 22' },
  {
    tabla: 'auditoria-bestia',
    fila: 'G+M · 1 crítico',
    x: 20,
    antes: 36,
    que: 'bestia dif 20, tocando 1 crítico',
  },
  {
    tabla: 'auditoria-asalto',
    fila: '0 guardias en la puerta',
    x: 36,
    antes: 98,
    que: 'asalto 36, sin guardias',
  },
  {
    tabla: 'auditoria-asalto',
    fila: '0 guardias en la puerta',
    x: 44,
    antes: 18,
    que: 'asalto 44, sin guardias',
  },
  {
    tabla: 'auditoria-asalto',
    fila: '2 guardias en la puerta',
    x: 44,
    antes: 100,
    que: 'asalto 44, dos guardias',
  },
  {
    tabla: 'auditoria-asalto',
    fila: '2 guardias en la puerta',
    x: 52,
    antes: 3,
    que: 'asalto 52, dos guardias',
  },
  {
    tabla: 'auditoria-camara',
    fila: 'en la puerta',
    x: 28,
    antes: 0.2,
    que: 'caídos, guardias en la puerta',
  },
  {
    tabla: 'auditoria-camara',
    fila: 'en la cámara',
    x: 28,
    antes: 2.1,
    que: 'caídos, guardias en la cámara',
  },
];
function comprueba(tablas: Tabla[]): void {
  const rows: string[][] = [];
  for (const a of AUDITORIA) {
    const t = tablas.find((x) => x.id === a.tabla);
    const f = t?.filas.find((x) => x.clave === a.fila);
    const y = t && f ? f.ys[t.xs.indexOf(a.x)] : undefined;
    if (y === undefined) continue;
    rows.push([a.que, String(a.antes), String(y), y === a.antes ? 'sí' : 'NO']);
  }
  if (!rows.length) return;
  console.log(
    `\n${MD ? '### ' : '== '}Comprobación contra la auditoría del 5 de diciembre${MD ? '' : ' =='}\n`,
  );
  console.log(tablaTxt(['cifra', 'auditoría', 'ahora', 'cuadra'], rows));
  if (RAPIDO || opt('--n'))
    console.log('(con --rapido o --n salen otras peleas: no tienen por qué cuadrar)');
}

/**
 * La dificultad de cada ficha: dónde gana la mitad de las veces el trío de referencia, ahora y con
 * la ficha de antes, y el ajuste que la dejaría como antes (lo que multiplicar su vida y su golpe:
 * menos de 1, la ficha es más difícil que antes). Así se calibra sola una ficha nueva.
 */
function resumenFichas(tablas: Tabla[]): void {
  const t = tablas.find((x) => x.id === 'fichas');
  if (!t) return;
  const rows: string[][] = [];
  for (let i = 0; i + 1 < t.filas.length; i += 2) {
    const [ahora, antes] = [t.filas[i]!, t.filas[i + 1]!];
    const [id, donde] = ahora.clave.split(' · ');
    const a = Number(cruce(t.xs, ahora.ys, 50));
    const b = Number(cruce(t.xs, antes.ys, 50));
    const ok = Number.isFinite(a) && Number.isFinite(b);
    // Jefes: vida y golpe crecen con dificultad + 13 y + 10; los demás, con + 3 y + 0.
    const off = donde === 'jefe' ? 11.5 : 1.5;
    rows.push([
      id!,
      ahora.clave.split(' · ').slice(1, -1).join(' · '),
      cruce(t.xs, antes.ys, 50),
      cruce(t.xs, ahora.ys, 50),
      ok ? (a - b).toFixed(1) : '',
      ok ? ((a + off) / (b + off)).toFixed(2) : '',
    ]);
  }
  console.log(`\n${MD ? '### ' : '== '}Fichas: dificultad al 50 % y ajuste${MD ? '' : ' =='}\n`);
  console.log(tablaTxt(['ficha', 'dónde', 'antes', 'ahora', 'Δ', 'ajuste'], rows));
}

/** Diferencias por fila entre dos salidas en JSON (antes y después de un cambio de reglas). */
function compara(fa: string, fb: string): void {
  const a = JSON.parse(readFileSync(fa, 'utf8')) as Salida;
  const b = JSON.parse(readFileSync(fb, 'utf8')) as Salida;
  const umbral = Number(opt('--umbral') ?? 1);
  let iguales = 0;
  for (const tb of b.tablas) {
    const ta = a.tablas.find((x) => x.id === tb.id);
    if (!ta) {
      console.log(`\nTabla solo en después: ${tb.id}`);
      continue;
    }
    const xs = tb.xs.filter((x) => ta.xs.includes(x));
    const rows: string[][] = [];
    for (const f of tb.filas) {
      const g = ta.filas.find((x) => x.clave === f.clave);
      if (!g) {
        rows.push([`${f.clave} (nueva)`, ...xs.map((x) => fmt(f.ys[tb.xs.indexOf(x)]!))]);
        continue;
      }
      const ds = xs.map((x) => {
        const va = g.ys[ta.xs.indexOf(x)]!;
        const vb = f.ys[tb.xs.indexOf(x)]!;
        return { va, vb, d: Math.round((vb - va) * 10) / 10 };
      });
      if (!ds.some((d) => Math.abs(d.d) >= umbral)) {
        iguales++;
        continue;
      }
      const cells = ds.map(({ va, vb, d }) =>
        Math.abs(d) >= umbral ? `${fmt(va)}→${fmt(vb)}` : fmt(vb),
      );
      const extra = curvaDe(tb)
        ? [
            `${cruce(
              xs,
              ds.map((d) => d.va),
              50,
            )}→${cruce(
              xs,
              ds.map((d) => d.vb),
              50,
            )}`,
          ]
        : [];
      rows.push([f.clave, ...cells, ...extra]);
    }
    for (const g of ta.filas)
      if (!tb.filas.some((f) => f.clave === g.clave)) rows.push([`${g.clave} (quitada)`]);
    if (!rows.length) continue;
    const ojo = ta.n !== tb.n ? ` (ojo: ${ta.n} y ${tb.n} peleas por punto)` : '';
    console.log(`\n${MD ? '### ' : '== '}${tb.titulo} [${tb.id}]${ojo}${MD ? '' : ' =='}\n`);
    const head = [tb.eje, ...xs.map(String), ...(curvaDe(tb) ? ['50 %'] : [])];
    console.log(
      tablaTxt(
        head,
        rows.map((r) => [...r, ...Array(head.length - r.length).fill('')]),
      ),
    );
  }
  for (const ta of a.tablas)
    if (!b.tablas.some((x) => x.id === ta.id)) console.log(`\nTabla solo en antes: ${ta.id}`);
  console.log(`\n${iguales} filas sin cambios de ${umbral} o más.`);
}

/** El JSON con una fila por línea (para que el diff de git se lea). */
function json(s: Salida): string {
  const tablas = s.tablas.map((t) => {
    const { filas, ...rest } = t;
    const head = JSON.stringify(rest).slice(0, -1);
    return `  ${head},"filas":[\n${filas.map((f) => `   ${JSON.stringify(f)}`).join(',\n')}\n  ]}`;
  });
  return `{"version":${s.version},"rapido":${s.rapido},"motor":${s.motor ?? ENGINE},"tablas":[\n${tablas.join(',\n')}\n]}\n`;
}

// ---------- Marcha ----------

if (flag('--comparar')) {
  const i = argv.indexOf('--comparar');
  const [fa, fb] = [argv[i + 1], argv[i + 2]];
  if (!fa || !fb) {
    console.log('Uso: npm run combate -- --comparar antes.json despues.json [--umbral 1] [--md]');
    process.exit(1);
  }
  compara(fa, fb);
} else {
  const modos = (list('--modo') ?? MODOS) as Modo[];
  for (const m of modos)
    if (!MODOS.includes(m)) {
      console.log(`Modo desconocido: ${m} (hay ${MODOS.join(', ')})`);
      process.exit(1);
    }
  const ids = list('--tabla');
  const filtro = opt('--filtro');
  const tablas: Tabla[] = [];
  for (const d of defs()) {
    if (!modos.includes(d.modo) || (ids && !ids.includes(d.id))) continue;
    const filas = d.filas.filter((f) => !filtro || f.clave.includes(filtro));
    const t: Tabla = {
      id: d.id,
      modo: d.modo,
      titulo: d.titulo,
      eje: d.eje,
      unidad: d.unidad,
      n: d.n,
      xs: d.xs,
      filas: filas.map((f) => ({ clave: f.clave, ys: d.xs.map(f.y) })),
    };
    tablas.push(t);
    if (flag('--resumen')) resume(t);
    else imprime(t);
  }
  comprueba(tablas);
  resumenFichas(tablas);
  const out = opt('--json');
  if (out) {
    const s: Salida = { version: 1, rapido: RAPIDO, motor: MOTOR, tablas };
    writeFileSync(out, json(s));
    console.log(`\nJSON en ${out}`);
  }
}
