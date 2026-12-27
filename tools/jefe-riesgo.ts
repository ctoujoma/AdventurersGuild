/**
 * `npm run riesgo-jefe` (sin guion: `node tools/textos/esbuild.mjs tools/jefe-riesgo.ts jr [n] [semilla] [versión]`):
 * peleas de jefe de historia con grupos de todo tipo (de uno a cuatro héroes, su nivel, su vida y un
 * arma al azar de las suyas) y, de cada una, lo que sabría el tablón antes de salir. Una línea JSON
 * por pelea, para ajustar `JEFE_RIESGO` (`core/poder.ts`). No se usa en el juego.
 */
import { newGame } from '../src/core/game';
import { setBeta } from '../src/core/motor/beta';
import { Rng } from '../src/core/rng';
import { generateHero } from '../src/core/generate';
import { ARBOLES, puede, type ArbolState, type RamaId } from '../src/core/arboles';
import { equip, MAIN_ATTR, questEstimate } from '../src/core/resolve';
import { ARMAS, ARMAS_DE, armaDe, armaDeObjeto, leVale, ventaja } from '../src/core/armas';
import { ATTR_MAX } from '../src/core/balance';
import { gearValueFor, slotOf, type Gear } from '../src/core/gear';
import { catalogo } from '../src/core/hilos';
import { jefeFuerza, jefePara, missionCombat } from '../src/core/combat';
import { chainQuest } from '../src/core/chains';
import { poderFicha } from '../src/core/poder';
import { replayCombat } from '../src/core/motor';
import { CHAINS, CRONISTA } from '../src/data/chains';
import { tipoDe } from '../src/data/enemigos';
import type { ClassId } from '../src/core/party';
import type { GameState, Hero, Item, Mission } from '../src/core/model';

declare const process: { argv: string[] };
const N = Number(process.argv[2]) || 200;
const SEM = process.argv[3] ?? 'a';
/** La versión del jefe (`core/revanchas.ts`): 0, la de su historia; 1, «(II)»… */
const VEZ = Number(process.argv[4]) || 0;
setBeta(true);
const BASE = newGame('riesgo');
const CLASES = Object.keys(ARMAS_DE) as ClassId[];
const CAT = catalogo();
const rng = new Rng(`riesgo-${SEM}`);

/** Lo que lleva investigado el gremio: nada, sin maestrías o todo. */
const ARBOL = [0, 1, 2].map((q): ArbolState => ({
  pergaminos: [],
  investigado: Object.fromEntries(
    CLASES.map((c) => [
      c,
      ARBOLES[c].filter((x) => q === 2 || (q === 1 && x.k !== 'maestria')).map((x) => x.id),
    ]),
  ),
}));

/** La mitad de los grupos, mejor preparados: son los que llegan a «Pan comido». */
let bien = 0;
function heroe(i: string, nv: number, st: ArbolState): Hero {
  const cls = rng.pick(CLASES);
  const h = generateHero(new Rng(`h-${i}`), i, { rank: 1, tab: 1, cls });
  const m = MAIN_ATTR[cls];
  h.attrs[m] = Math.min(ATTR_MAX, h.attrs[m] + Math.max(0, nv - h.lvl));
  h.lvl = nv;
  h.hp = rng.chance(VEZ || bien ? 0.8 : 0.4) ? 1 : rng.range(0.35, 1);
  const arma = rng.pick(ARMAS_DE[cls]);
  // Equipo, de nada a lo mejor de su nivel.
  const tope = VEZ ? rng.int(1, 4) : rng.int(-1, (nv >= 10 ? 2 : nv >= 5 ? 1 : 0) + bien);
  const worn: Gear = {};
  CAT.forEach((g, k) => {
    const it: Item = { id: `k-${i}-${k}`, ...g };
    const slot = slotOf(it);
    if (!slot || (g.rarity ?? 0) > tope || !leVale(cls, it)) return;
    const a = armaDeObjeto(it);
    if (a && a !== arma) return;
    if (!worn[slot] || gearValueFor(it, cls) > gearValueFor(worn[slot]!, cls)) worn[slot] = it;
  });
  h.worn = worn;
  // Su rama y sus habilidades, al azar entre las que puede llevar.
  const rama = rng.pick([...new Set(ARBOLES[cls].flatMap((x) => (x.rama ? [x.rama] : [])))]);
  const q = { cls, lvl: nv, ...(nv >= 5 ? { rama: rama as RamaId } : {}) };
  const tiene = ARBOLES[cls].filter((x) => puede(x, q, st));
  h.kit = {
    ...(nv >= 5 ? { rama: rama as RamaId } : {}),
    ataque: rng.pick(tiene.flatMap((x) => (x.k === 'especial' ? [x.ataque] : []))),
    respuesta: rng.pick(tiene.flatMap((x) => (x.k === 'reaccion' ? [x.respuesta] : []))),
  };
  return h;
}

for (let k = 0; k < N; k++) {
  bien = k % 2;
  const def = rng.pick([...CHAINS, CRONISTA].filter((c) => c.steps.some((x) => x.boss)));
  const step = def.steps.findIndex((x) => x.boss);
  const boss = def.steps[step]!.boss!;
  // (Con versión, los niveles de quien llega a Platino, y casi siempre en grupo.)
  const nv = VEZ ? rng.int(11, 15) : rng.int(1, 15);
  const n = VEZ ? rng.int(3, 4) : rng.int(1, 4);
  const st = VEZ ? ARBOL[rng.int(1, 2)]! : rng.pick(ARBOL);
  const heroes = Array.from({ length: n }, (_, i) =>
    heroe(`${SEM}-${k}-${i}`, Math.max(1, Math.min(15, nv + rng.int(-3, 3))), st),
  );
  const s = { ...BASE, heroes, arbol: st } as GameState;
  const quest = chainQuest(s, new Rng(`q-${SEM}-${k}`), def, step, 0);
  if (VEZ) quest.revancha = VEZ;
  const m = {
    id: `m-${SEM}-${k}`,
    quest,
    heroIds: heroes.map((h) => h.id),
    daysLeft: 1,
  } as Mission;
  const armed = equip(heroes, s.fac);
  const setup = missionCombat(s, m, boss);
  const r = replayCombat(setup);
  const pods = armed.map((h) => poderFicha(h, { fac: s.fac }, 1));
  const v = armed.map((h) => {
    const a = ARMAS[armaDe(h, h.worn?.arma).arma].tipo;
    const x = ventaja(a, tipoDe(boss));
    return x > 1 ? 1 : x < 1 ? -1 : 0;
  });
  console.log(
    JSON.stringify({
      boss,
      n,
      slots: quest.slots,
      lvl: armed.map((h) => h.lvl),
      vez: VEZ,
      pods,
      v,
      fuerza: jefeFuerza(
        boss,
        armed.map((h) => h.lvl),
        jefePara(boss, quest),
      ),
      won: r.won,
      p: questEstimate(quest, heroes, s.fac).total,
      hp: heroes.map((h) => h.hp),
      cls: heroes.map((h) => h.cls),
    }),
  );
}
