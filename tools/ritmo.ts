/**
 * `npm run ritmo`: cuánto dura una pelea con Beta (R2 de `docs/combate-rumbo.md`). Por tipo de pelea
 * (encargo del tablón a la medida, expedición por distancia y jefe), nivel y equipo de su nivel: el
 * % de victorias con «Auto» (la IA) y los segundos de media. Trío G+C+M. Determinista. No se usa en
 * el juego.
 *
 *   npm run ritmo                 todo
 *   npm run ritmo -- --n 30       peleas por punto (60 por defecto)
 *   npm run ritmo -- --variado    cada héroe, con un arma al azar de las suyas (el grupo típico, no
 *                                 el mejor armado: con el triángulo fuerte, así se miden los jefes)
 */
import { generateHero, generateQuest, homeFight, homePower } from '../src/core/generate';
import { Rng } from '../src/core/rng';
import { heroUnit, jefeMedida, questFoes, setupCombat } from '../src/core/combat';
import { newGame } from '../src/core/game';
import { battleSetup } from '../src/core/expedition';
import { equip, MAIN_ATTR } from '../src/core/resolve';
import { planFights, rollPlan } from '../src/core/pruebas';
import { questBattle } from '../src/core/questFight';
import { emptyStats } from '../src/core/feats';
import type { ClassId } from '../src/core/party';
import { ARMAS_DE, armaDeObjeto, leVale, type ArmaId } from '../src/core/armas';
import { gearValueFor, slotOf, type Gear } from '../src/core/gear';
import { ATTR_MAX, EXP_BOSS_MULT, PELEA_MEDIDA } from '../src/core/balance';
import { replayCombat } from '../src/core/motor';
import { setBeta } from '../src/core/motor/beta';
import { catalogo } from '../src/core/hilos';
import { TEMPLATES } from '../src/data/quests';
import { expFoes } from '../src/data/rivales';
import type { BossKind } from '../src/data/bosses';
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

declare const process: { argv: string[] };
const argv = process.argv.slice(2);
const N = Number(argv[argv.indexOf('--n') + 1]) || 60;
const VARIADO = argv.includes('--variado');

setBeta(true);
const BASE = newGame('combate');
const STEP = 0.1;
const TRIO: ClassId[] = ['guerrero', 'clerigo', 'mago'];
const NIVELES = [1, 5, 10, 15];

const rarezaDe = (l: number) => (l >= 10 ? 2 : l >= 5 ? 1 : 0);
function kitOf(cls: ClassId, lvl: number, arma?: ArmaId): Gear {
  const out: Gear = {};
  catalogo().forEach((g, i) => {
    const slot = slotOf(g);
    if (!slot || (g.rarity ?? 0) > rarezaDe(lvl)) return;
    const it: Item = { id: `kit-${i}`, ...g };
    if (!leVale(cls, it)) return;
    const a = armaDeObjeto(it);
    if (arma && a && a !== arma) return;
    const now = out[slot];
    if (!now || gearValueFor(it, cls) > gearValueFor(now, cls)) out[slot] = it;
  });
  return out;
}
function hero(cls: ClassId, i: number, lvl: number): Hero {
  const h = generateHero(new Rng(`h-${cls}-${i}`), `${cls}-${i}`, { rank: 1, tab: 1, cls });
  const m = MAIN_ATTR[cls];
  h.attrs[m] = Math.min(ATTR_MAX, h.attrs[m] + Math.max(0, lvl - h.lvl));
  h.lvl = lvl;
  const suyas = ARMAS_DE[cls];
  h.worn = kitOf(cls, lvl, VARIADO ? new Rng(`arma-${cls}-${i}`).pick(suyas) : undefined);
  return h;
}
const grupo = (k: number, lvl: number) => TRIO.map((c, j) => hero(c, k * 7 + j, lvl));

/** Victorias y segundos de un punto. */
class Punto {
  w = 0;
  n = 0;
  t = 0;
  add(won: boolean, steps: number) {
    this.n++;
    if (won) this.w++;
    this.t += steps * STEP;
  }
  toString() {
    return this.n ? `${Math.round((100 * this.w) / this.n)}% ${Math.round(this.t / this.n)}s` : '—';
  }
}

/** Encargos del tablón a la medida (`tier` 1: normal), como `encargoTablon` de `tools/combate.ts`. */
function encargo(lvl: number, tier: number): Punto {
  const p = new Punto();
  const tipos = Object.keys(TEMPLATES) as QuestType[];
  for (let k = 0; k < N; k++) {
    const hs = grupo(k, lvl);
    const hp = homePower(hs, BASE.fac)!;
    const hf = homeFight(hs, BASE.fac);
    for (const ty of tipos) {
      const g = generateQuest(new Rng(`et-${k}-${ty}`), `q-${k}-${ty}`, 1, `i-${k}`, false, ty, hp);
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
      };
      const heroes = structuredClone(hs);
      const m: Mission = {
        id: `m-${lvl}-${k}-${ty}`,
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
      if (!planFights(quest, m.plan)) continue;
      const r = replayCombat(questBattle(s, m).setup);
      p.add(r.won, r.steps);
    }
  }
  return p;
}

const RUMBOS: readonly Heading[] = ['bosque', 'sierra', 'marismas', 'ruinas'];
/** Una pelea de expedición a `dist` (`grande`: la gorda del rumbo). */
function expedicion(lvl: number, dist: number, grande = false): Punto {
  const p = new Punto();
  for (let k = 0; k < N; k++) {
    const heading = RUMBOS[k % RUMBOS.length]!;
    const rng = new Rng(`exp-${heading}-${k}`);
    const s = { ...BASE, heroes: grupo(k, lvl) } as GameState;
    const e = {
      id: 'e',
      heading,
      heroIds: s.heroes.map((h) => h.id),
      seed: `exp-${k}`,
      hours: k,
    } as Expedition;
    const foe = rng.pick(expFoes(heading, grande));
    const r = replayCombat(
      battleSetup(s, e, dist, foe, grande ? EXP_BOSS_MULT : 1, false, rng.next()),
    );
    p.add(r.won, r.steps);
  }
  return p;
}

const perHero = (r: number) => 4.4 + r * 1.7;
/** Un jefe de historia en un encargo de tres huecos de su rango (como `generateQuest`, sin azar). */
function jefe(b: BossKind, rank: number, lvl: number): Punto {
  const m = perHero(rank) * 3;
  const cs = [m, m * 0.55, m * 0.45];
  const p = new Punto();
  for (let k = 0; k < N; k++) {
    const hs = equip(grupo(k, lvl), BASE.fac);
    const us = hs.map((h) => heroUnit(h, { fac: BASE.fac, party: hs }));
    const seed = `m-${b}-${k}`;
    // R4: a la medida del grupo (como `missionCombat`).
    const medida = jefeMedida(b, hs, BASE.fac);
    const r = replayCombat(
      setupCombat(
        seed,
        b,
        us,
        questFoes(
          b,
          cs.map((d) => ({ diff: d })),
          seed,
          medida,
        ),
      ),
    );
    p.add(r.won, r.steps);
  }
  return p;
}

const fila = (nombre: string, f: (lvl: number) => Punto) =>
  console.log(
    `${nombre.padEnd(22)} | ${NIVELES.map((l) => f(l).toString().padEnd(9)).join(' | ')}`,
  );

console.log(`Trío G+C+M con el equipo de su nivel, ${N} peleas por punto. «gana% segundos».\n`);
console.log(`${'pelea'.padEnd(22)} | ${NIVELES.map((l) => `nv${l}`.padEnd(9)).join(' | ')}`);
if (!process.argv.includes('--jefes')) {
  fila('encargo normal', (l) => encargo(l, 1));
  fila('encargo difícil (×1,5)', (l) => encargo(l, 1.5));
  for (const d of [2, 6, 10, 14]) fila(`expedición dist ${d}`, (l) => expedicion(l, d));
  fila('expedición gorda d10', (l) => expedicion(l, 10, true));
}
const SOLO = argv.includes('--solo') ? argv[argv.indexOf('--solo') + 1]!.split(',') : null;
const JEFES: [BossKind, number][] = [
  ['bestia', 0],
  ['ahogado', 2],
  ['sierpe', 3],
  ['jabali', 3],
  ['reina', 4],
  ['dragona', 4],
];
for (const [b, r] of JEFES.filter(([b]) => !SOLO || SOLO.includes(b)))
  fila(`jefe ${b} (rango ${r})`, (l) => jefe(b, r, l));
