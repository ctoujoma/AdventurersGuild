/**
 * `npm run armas`: qué tal pelea cada clase con cada arma («Armas», `docs/combate-rumbo.md`). Un
 * trío (el que se mide, un guerrero con espada y una maga con báculo; nivel 8, sin equipo, con su
 * nodo inicial) contra un enemigo de cada tipo: el % de victorias con «Auto». Determinista. No se
 * usa en el juego.
 *
 *   npm run armas                 todo (150 peleas por casilla)
 *   npm run armas -- --n 40       menos peleas
 */
import { ARMAS, ARMAS_DE, type ArmaId } from '../src/core/armas';
import { heroUnit, packUnits, setupCombat } from '../src/core/combat';
import { combatStats } from '../src/core/ficha';
import { generateHero } from '../src/core/generate';
import { replayCombat } from '../src/core/motor';
import { setBeta } from '../src/core/motor/beta';
import type { ClassId } from '../src/core/party';
import { Rng } from '../src/core/rng';
import { FOES, type FoeId } from '../src/data/enemigos';

declare const process: { argv: string[] };
const argv = process.argv.slice(2);
const N = Number(argv[argv.indexOf('--n') + 1]) || 150;
const NV = 8;
const DIF = Number(argv[argv.indexOf('--dif') + 1]) || 32;
setBeta(true);

const heroe = (cls: ClassId, arma: ArmaId, i: number, k: number) => ({
  ...generateHero(new Rng(`a-${cls}-${i}`), `h${k}-${i}`, { rank: 2, tab: 2, cls }),
  lvl: NV,
  traits: [],
  worn: {},
  ...(arma === 'punos' ? { sinArma: true } : { serie: arma }),
});
const TIPOS: [string, FoeId][] = [
  ['pesada', 'trol'],
  ['ligera', 'lobo_enorme'],
  ['mágica', 'dragona_ceniza'],
];

console.log(`Nivel ${NV}, dificultad ${DIF}, ${N} peleas por casilla.\n`);
console.log('clase       arma      golpe/s   vs pesada  vs ligera  vs mágica  media');
for (const cls of Object.keys(ARMAS_DE) as ClassId[])
  for (const arma of [...ARMAS_DE[cls], 'punos'] as ArmaId[]) {
    let porS = 0;
    const res = TIPOS.map(([, foe]) => {
      if (!FOES[foe]) throw new Error(foe);
      let g = 0;
      for (let i = 0; i < N; i++) {
        const h = heroe(cls, arma, i, 0);
        const f = combatStats(h);
        porS += (f.atk * f.golpe) / (f.every * f.lento * 1.84) / (N * TIPOS.length);
        const us = [h, heroe('guerrero', 'espada', i, 1), heroe('mago', 'baculo', i, 2)];
        const r = replayCombat(
          setupCombat(
            `armas-${foe}-${i}`,
            'bestia',
            us.map((x) => heroUnit(x)),
            packUnits('bestia', DIF, 1, 0, { foe }),
          ),
        );
        if (r.won) g++;
      }
      return Math.round((100 * g) / N);
    });
    const m = Math.round(res.reduce((a, b) => a + b, 0) / res.length);
    console.log(
      cls.padEnd(12) +
        arma.padEnd(10) +
        porS.toFixed(1).padStart(6) +
        res.map((x) => `${x} %`.padStart(11)).join('') +
        `${m} %`.padStart(8) +
        (ARMAS[arma].lejos ? '  de lejos' : ''),
    );
  }
