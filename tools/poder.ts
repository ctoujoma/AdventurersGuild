/**
 * `npm run poder`: si el poder de la ficha (`core/poder.ts`) acierta. Tríos de clases y armas
 * distintas, sin equipo, contra las familias de los encargos, en peleas que piden justo su poder y sin la suerte
 * del enemigo: tendrían que ganar cerca de la mitad (la cuesta
 * es muy empinada: por eso se mira también con un 5 % menos). Por clase y arma, el % de victorias de los tríos en que
 * va. Y la probabilidad que se enseña (`fightChance`) frente a la que sale jugando. Determinista. No
 * se usa en el juego.
 *
 *   npm run poder [-- --n 3000]
 */
import { ARMAS_DE, type ArmaId } from '../src/core/armas';
import { heroUnit, setupCombat } from '../src/core/combat';
import { generateHero } from '../src/core/generate';
import { replayCombat } from '../src/core/motor';
import { setBeta } from '../src/core/motor/beta';
import type { ClassId } from '../src/core/party';
import { CUENTA, fightChance, pideUnits, poderGrupo } from '../src/core/poder';
import { Rng } from '../src/core/rng';
import type { FoeId } from '../src/data/enemigos';

declare const process: { argv: string[] };
const argv = process.argv.slice(2);
const N = Number(argv[argv.indexOf('--n') + 1]) || 3000;
setBeta(true);

const CLASES = Object.keys(ARMAS_DE) as ClassId[];
const FOES: FoeId[] = ['lobos', 'trasgos', 'contrabandistas', 'ahogado_suelto', 'culebra', 'trol'];
const trio = (i: number) => {
  const rng = new Rng(`poder-${i}`);
  return [0, 1, 2].map((k) => {
    const cls = rng.pick(CLASES);
    const h = generateHero(rng, `h${k}`, { rank: 1 + (i % 4), tab: 2, cls });
    return { ...h, lvl: 1 + (i % 10), traits: [], worn: {}, serie: rng.pick(ARMAS_DE[cls]) };
  });
};
const pelea = (i: number, factor: number, roll: number) => {
  const party = trio(i);
  const n = 1 + (i % 3);
  const pide = poderGrupo(party) * factor;
  const foes = pideUnits('bestia', pide * CUENTA[n]!, n, roll, { foe: FOES[i % FOES.length]! });
  return replayCombat(
    setupCombat(
      `poder-${i}`,
      'bestia',
      party.map((h) => heroUnit(h)),
      foes,
    ),
  ).won;
};

const por = new Map<string, [number, number]>();
let g = 0;
for (let i = 0; i < N; i++) {
  const won = pelea(i, 1, 0.5);
  if (won) g++;
  for (const k of new Set(trio(i).map((h) => `${h.cls} ${h.serie as ArmaId}`))) {
    const x = por.get(k) ?? [0, 0];
    por.set(k, [x[0] + (won ? 1 : 0), x[1] + 1]);
  }
}
const pct = (x: number) => `${Math.round(x * 100)} %`;
console.log(`Piden justo su poder (${N} peleas): ganan ${pct(g / N)}`);
let casi = 0;
for (let i = 0; i < N; i++) if (pelea(i, 0.95, 0.5)) casi++;
console.log(`Con un 5 % menos: ganan ${pct(casi / N)}`);
for (const [k, [a, b]] of [...por].sort())
  console.log(`  ${k.padEnd(20)} ${pct(a / b).padStart(5)}`);
console.log('\nPoder / pide    se enseña   jugando');
for (const r of [0.75, 0.9, 1, 1.1, 1.25]) {
  let w = 0;
  const M = Math.round(N / 3);
  for (let i = 0; i < M; i++) if (pelea(i, 1 / r, new Rng(`suerte-${i}`).next())) w++;
  console.log(
    `${r.toFixed(2).padStart(8)} ${pct(fightChance(r, 1)).padStart(14)} ${pct(w / M).padStart(9)}`,
  );
}
