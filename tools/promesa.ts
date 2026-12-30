/**
 * Lo que promete la hoja de un encargo sin jefe y lo que pasa (`node tools/textos/esbuild.mjs
 * tools/promesa.ts promesa [n] [semilla] [nivel mín] [nivel máx]`): una casa de ocho héroes con su equipo, un
 * encargo de su tablón y un grupo (la mitad, el que sugiere el juego; la otra, al azar). Se tiran las
 * pruebas y se juega la pelea. Una línea JSON por encargo. No se usa en el juego.
 */
import { newGame } from '../src/core/game';
import { setBeta } from '../src/core/motor/beta';
import { Rng } from '../src/core/rng';
import { generateHero, generateQuest, homeFight, homePower } from '../src/core/generate';
import { ARBOLES, puede, type ArbolState, type RamaId } from '../src/core/arboles';
import { MAIN_ATTR, equip, questEstimate } from '../src/core/resolve';
import { ARMAS_DE, armaDeObjeto, leVale } from '../src/core/armas';
import { ATTR_MAX } from '../src/core/balance';
import { gearValueFor, slotOf, type Gear } from '../src/core/gear';
import { catalogo } from '../src/core/hilos';
import { suggestParty } from '../src/core/suggest';
import { fightPide, planFights, rollPlan } from '../src/core/pruebas';
import { fightChance, poderGrupo } from '../src/core/poder';
import { journey } from '../src/core/journey';
import { questBattle } from '../src/core/questFight';
import type { ClassId } from '../src/core/party';
import type { GameState, Hero, Item, Mission } from '../src/core/model';

declare const process: { argv: string[] };
const N = Number(process.argv[2]) || 200;
const SEM = process.argv[3] ?? 'a';
const MIN = Number(process.argv[4]) || 1;
const MAX = Number(process.argv[5]) || 15;
setBeta(true);
const BASE = newGame('promesa');
const CLASES = Object.keys(ARMAS_DE) as ClassId[];
const CAT = catalogo();
const rng = new Rng(`promesa-${SEM}`);

function heroe(i: string, nv: number, st: ArbolState, tope: number): Hero {
  const cls = rng.pick(CLASES);
  const h = generateHero(new Rng(`h-${i}`), i, { rank: 1, tab: 1, cls });
  const a = MAIN_ATTR[cls];
  h.attrs[a] = Math.min(ATTR_MAX, h.attrs[a] + Math.max(0, nv - h.lvl));
  h.lvl = nv;
  h.hp = rng.chance(0.75) ? 1 : rng.range(0.5, 1);
  const arma = rng.pick(ARMAS_DE[cls]);
  const worn: Gear = {};
  CAT.forEach((g, k) => {
    const it: Item = { id: `k-${i}-${k}`, ...g };
    const slot = slotOf(it);
    if (!slot || (g.rarity ?? 0) > tope || !leVale(cls, it)) return;
    const suya = armaDeObjeto(it);
    if (suya && suya !== arma) return;
    if (!worn[slot] || gearValueFor(it, cls) > gearValueFor(worn[slot]!, cls)) worn[slot] = it;
  });
  for (const it of Object.values(worn)) if (it) it.plus = rng.int(0, it.rarity ?? 0);
  h.worn = worn;
  const rama = rng.pick([...new Set(ARBOLES[cls].flatMap((x) => (x.rama ? [x.rama] : [])))]);
  const conRama = nv >= 5 ? { rama: rama as RamaId } : {};
  const tiene = ARBOLES[cls].filter((x) => puede(x, { cls, lvl: nv, ...conRama }, st));
  h.kit = {
    ...conRama,
    ataque: rng.pick(tiene.flatMap((x) => (x.k === 'especial' ? [x.ataque] : []))),
    respuesta: rng.pick(tiene.flatMap((x) => (x.k === 'reaccion' ? [x.respuesta] : []))),
  };
  return h;
}

for (let k = 0; k < N; k++) {
  const nv = rng.int(MIN, MAX);
  const q3 = nv >= 11 ? rng.int(1, 2) : nv >= 6 ? rng.int(0, 1) : 0;
  const st: ArbolState = {
    pergaminos: [],
    investigado: Object.fromEntries(
      CLASES.map((c) => [
        c,
        ARBOLES[c].filter((x) => q3 === 2 || (q3 === 1 && x.k !== 'maestria')).map((x) => x.id),
      ]),
    ),
  };
  const tope = Math.min(4, Math.floor(nv / 4) + rng.int(0, 1));
  const heroes = Array.from({ length: 8 }, (_, i) =>
    heroe(`${SEM}-${k}-${i}`, Math.max(1, Math.min(15, nv + rng.int(-2, 2))), st, tope),
  );
  const s = { ...BASE, heroes, arbol: st } as GameState;
  const quest = generateQuest(
    new Rng(`q-${SEM}-${k}`),
    `q-${k}`,
    Math.min(5, 1 + Math.floor(nv / 3)),
    `i-${k}`,
    false,
    undefined,
    homePower(heroes, s.fac),
    homeFight(heroes, s.fac),
  );
  s.quests = [quest];
  const sug = suggestParty(s, quest.id);
  const ids =
    k % 2 || 'why' in sug
      ? heroes
          .map((h) => [rng.next(), h.id] as const)
          .sort((a, b) => a[0] - b[0])
          .slice(0, quest.slots)
          .map((x) => x[1])
      : sug.ids;
  const van = ids.map((id) => heroes.find((h) => h.id === id)!);
  const est = questEstimate(quest, van, s.fac, st);
  const m = { id: `m-${SEM}-${k}`, quest, heroIds: ids, daysLeft: 1 } as Mission;
  s.missions = [m];
  const plan = (m.plan = rollPlan(s, m));
  const pelea = planFights(quest, plan);
  const pide = fightPide(quest, plan);
  console.log(
    JSON.stringify({
      nv,
      q3,
      tope,
      sug: k % 2 ? 0 : 1,
      n: van.length,
      cls: van.map((h) => h.cls),
      foe: journey(m).foe,
      bicho: journey(m).bicho,
      cuantos: journey(m).cuantos,
      vida: van.reduce((a, h) => a + (h.hp ?? 1), 0) / van.length,
      dif: pide,
      poder: poderGrupo(equip(van, s.fac), s.fac, st),
      p: est.total,
      combate: quest.challenges.some((c) => c.skill === 'Combate'),
      bien: plan.tests.every((t) => !t || t.ok),
      pc: fightChance(poderGrupo(equip(van, s.fac), s.fac, st), pide),
      pelea,
      gana: !pelea || questBattle(s, m).won,
      mal: [
        ...(plan.trap ? [plan.trap] : []),
        ...(plan.ambush && !plan.ambush.seen ? ['emboscada'] : []),
      ],
    }),
  );
}
