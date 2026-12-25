/**
 * `npm run hilos`: qué hilo de cada arma gana más peleas («Hilos», `docs/combate-rumbo.md`), para
 * que ninguno sea siempre el mejor. Un trío (el que se mide, raro; un guerrero y una maga de serie,
 * sin más equipo) contra enemigos de los tres tipos: % de victorias con «Auto». Determinista. No se
 * usa en el juego.
 *
 *   npm run hilos                 todo (400 peleas por hilo)
 *   npm run hilos -- --n 100      menos peleas
 *   npm run hilos -- --clase mago solo una clase (para lanzarlas a la vez)
 */
import { ARMAS_DE, type ArmaId } from '../src/core/armas';
import { heroUnit, packUnits, setupCombat } from '../src/core/combat';
import { generateHero } from '../src/core/generate';
import { deHilo } from '../src/core/hilos';
import { replayCombat } from '../src/core/motor';
import { setBeta } from '../src/core/motor/beta';
import type { Item, Rarity } from '../src/core/model';
import type { ClassId } from '../src/core/party';
import { Rng } from '../src/core/rng';
import { HILOS, hilosDe, type ArmaReal } from '../src/data/hilos';
import type { FoeId } from '../src/data/enemigos';

declare const process: { argv: string[] };
const argv = process.argv.slice(2);
const num = (k: string, d: number) => Number(argv[argv.indexOf(`--${k}`) + 1]) || d;
const N = num('n', 400);
const NV = num('nv', 8);
setBeta(true);

const heroe = (cls: ClassId, arma: ArmaId, i: number, k: number, item?: Item) => ({
  ...generateHero(new Rng(`a-${cls}-${i}`), `h${k}-${i}`, { rank: 2, tab: 2, cls }),
  lvl: NV,
  traits: [],
  worn: item ? { arma: item } : {},
  serie: arma,
});
const FOES: FoeId[] = ['trol', 'lobo_enorme', 'dragona_ceniza'];

/** % de victorias con ese arma; la dificultad va variando para no quedarse en los extremos. */
function gana(cls: ClassId, arma: ArmaId, item?: Item): number {
  let g = 0;
  for (let i = 0; i < N; i++) {
    const us = [
      heroe(cls, arma, i, 0, item),
      heroe('guerrero', 'espada', i, 1),
      heroe('mago', 'baculo', i, 2),
    ];
    const foe = FOES[i % FOES.length]!;
    const dif = 26 + ((i * 7) % 24);
    const c = setupCombat(
      `hilos-${foe}-${i}`,
      'bestia',
      us.map((x) => heroUnit(x)),
      packUnits('bestia', dif, 1, 0, { foe }),
    );
    if (replayCombat(c).won) g++;
  }
  return Math.round((100 * g) / N);
}

const calidades: Rarity[] = [0, 2, 3];
console.log(`Nivel ${NV}, ${N} peleas por casilla.\n`);
console.log('clase       hilo                    común   raro  épico   (con la de serie)');
const solo = argv[argv.indexOf('--clase') + 1];
for (const cls of (Object.keys(ARMAS_DE) as ClassId[]).filter(
  (c) => !argv.includes('--clase') || c === solo,
))
  for (const arma of ARMAS_DE[cls] as ArmaReal[]) {
    const serie = gana(cls, arma);
    for (const id of hilosDe(arma)) {
      const xs = calidades.map((r) => gana(cls, arma, { ...deHilo(id, r), id: 'x' }));
      console.log(
        cls.padEnd(12) +
          `${id} (${HILOS[id].da})`.padEnd(31).slice(0, 31) +
          xs.map((x) => `${x} %`.padStart(7)).join('') +
          `${serie} %`.padStart(9),
      );
    }
  }
