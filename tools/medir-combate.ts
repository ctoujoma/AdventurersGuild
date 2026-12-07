/**
 * Mide el combate con el motor real (base de `npm run combate`, fase F0 de
 * `docs/propuesta-combate.md`): tríos de clases contra un jefe, victorias según la dificultad (sin
 * tocar y tocando un solo crítico) y aguante de la taberna según la fuerza de la banda. Héroes de
 * `generateHero` subidos a nivel 5, sin equipo. No se usa en el juego.
 *
 *   node tools/textos/esbuild.mjs tools/medir-combate.ts medir
 */
import { generateHero } from '../src/core/generate';
import { Rng } from '../src/core/rng';
import { heroUnit, foeUnits, setupCombat, runCombat, Combat } from '../src/core/combat';
import { newGame } from '../src/core/game';
import { assaultSetup, simulate } from '../src/core/assault';
import type { ClassId } from '../src/core/party';
import type { Hero } from '../src/core/model';
import type { BossKind } from '../src/data/bosses';

function hero(cls: ClassId, i: number, lvl = 5): Hero {
  const h = generateHero(new Rng(`h-${cls}-${i}`), `${cls}-${i}`, { rank: 1, tab: 1, cls });
  const up = lvl - h.lvl;
  const main = ({ guerrero: 'F', picaro: 'D', mago: 'M', clerigo: 'M', explorador: 'D' } as const)[
    cls
  ];
  h.attrs[main] = Math.min(10, h.attrs[main] + Math.max(0, up));
  h.lvl = lvl;
  return h;
}
const unit = (h: Hero) => heroUnit({ ...h, id: h.id, name: h.name });
function rate(
  classes: ClassId[],
  boss: BossKind,
  diff: number,
  n: number,
  N = 300,
  play?: 'crit1',
) {
  let w = 0;
  for (let k = 0; k < N; k++) {
    const hs = classes.map((c, j) => unit(hero(c, k * 7 + j)));
    const set = setupCombat(`m-${k}`, boss, hs, foeUnits(boss, diff, n));
    if (!play) {
      if (runCombat(set).won) w++;
      continue;
    }
    const c = new Combat(set, [], false);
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
    if (c.result!.won) w++;
  }
  return Math.round((100 * w) / N);
}
console.log('== Tríos contra el ahogado (dif 30, 3 desafíos) ==');
const trios: ClassId[][] = [
  ['guerrero', 'guerrero', 'guerrero'],
  ['guerrero', 'clerigo', 'mago'],
  ['guerrero', 'picaro', 'explorador'],
  ['picaro', 'mago', 'clerigo'],
  ['explorador', 'explorador', 'explorador'],
  ['mago', 'mago', 'mago'],
  ['clerigo', 'clerigo', 'clerigo'],
  ['picaro', 'picaro', 'picaro'],
  ['guerrero', 'guerrero', 'clerigo'],
];
for (const t of trios) console.log(t.join('+').padEnd(32), rate(t, 'ahogado', 30, 3) + ' %');
console.log('== Bestia, 2 héroes nivel 5 (guerrero+mago), según dificultad ==');
for (const d of [14, 16, 18, 20, 22, 24, 26, 28, 30])
  console.log(
    'dif',
    d,
    rate(['guerrero', 'mago'], 'bestia', d, 2, 300) + ' %',
    ' | tocando 1 crítico:',
    rate(['guerrero', 'mago'], 'bestia', d, 2, 300, 'crit1') + ' %',
  );
console.log('== Asalto: aguante (nadie escapa) según la fuerza, 4 héroes nivel 5 ==');
for (const guards of [0, 2])
  for (const str of [12, 20, 28, 36, 44, 52]) {
    let held = 0,
      down = 0;
    const N = 40;
    for (let k = 0; k < N; k++) {
      const s = newGame(`a-${k}`);
      s.day = 20;
      s.heroes = (['guerrero', 'picaro', 'mago', 'clerigo'] as ClassId[]).map((c, j) => {
        const h = hero(c, k * 5 + j);
        if (j < guards) h.guard = true;
        return h;
      });
      const rng = new Rng(`as-${k}-${str}`);
      const r = simulate(assaultSetup(s, str, rng), rng) as {
        escaped: number;
        hp?: Record<string, number>;
      };
      if (!r.escaped) held++;
      down += Object.values(r.hp ?? {}).filter((v) => v <= 0).length;
    }
    console.log(
      `guardias ${guards} fuerza ${str}: aguanta ${Math.round((100 * held) / N)} %, héroes en el suelo ${(down / N).toFixed(1)}`,
    );
  }
console.log('== Asalto fuerza 28: 2 guardias en la puerta o en la cámara ==');
for (const post of [undefined, 'tesoro'] as const) {
  let held = 0,
    down = 0;
  const N = 60;
  for (let k = 0; k < N; k++) {
    const s = newGame(`b-${k}`);
    s.day = 20;
    s.heroes = (['guerrero', 'picaro', 'mago', 'clerigo'] as ClassId[]).map((c, j) => {
      const h = hero(c, k * 5 + j);
      if (j < 2) {
        h.guard = true;
        if (post) h.post = post;
      }
      return h;
    });
    const rng = new Rng(`bs-${k}`);
    const r = simulate(assaultSetup(s, 28, rng), rng) as {
      escaped: number;
      hp?: Record<string, number>;
    };
    if (!r.escaped) held++;
    down += Object.values(r.hp ?? {}).filter((v) => v <= 0).length;
  }
  console.log(
    post ?? 'puerta',
    `aguanta ${Math.round((100 * held) / N)} %, en el suelo ${(down / N).toFixed(1)}`,
  );
}
