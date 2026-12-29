/**
 * `npm run rasgos`: cuánto pesa cada rasgo en la pelea (`core/rasgos.ts`, `docs/rasgos.md`). El trío
 * G+C+M de nivel 5 con el equipo de serie, contra jefes y expediciones a su medida (sin rasgos, se
 * gana cerca de la mitad); el rasgo lo lleva cada uno de los tres por turno, los otros van sin nada.
 * Da los puntos de victoria que suma o quita frente a no llevar nada, con «Auto» (la IA) y con las
 * mismas semillas. Determinista. No se usa en el juego.
 *
 *   npm run rasgos                  todos, 200 peleas por enemigo y héroe (unos 10 min)
 *   npm run rasgos -- --n 100       más rápido
 *   npm run rasgos -- --solo zurdo,gafe
 *   npm run rasgos -- --parte 1/4   un cuarto de los rasgos (para lanzar cuatro a la vez)
 */
import { foeUnits, heroUnit, packUnits, setupCombat, type Unit } from '../src/core/combat';
import { generateHero } from '../src/core/generate';
import { replayCombat } from '../src/core/motor';
import { setBeta } from '../src/core/motor/beta';
import type { ClassId, TraitId } from '../src/core/party';
import { Rng } from '../src/core/rng';
import { TRAIT_INFO } from '../src/data/traits';
import { MAIN_ATTR } from '../src/core/resolve';

declare const process: { argv: string[] };
const argv = process.argv.slice(2);
const opt = (k: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : undefined);
const N = Number(opt('--n')) || 200;
const SOLO = opt('--solo')?.split(',');
const [PARTE, DE] = (opt('--parte') ?? '1/1').split('/').map(Number) as [number, number];

setBeta(true);
const TRIO: ClassId[] = ['guerrero', 'clerigo', 'mago'];

function grupo(k: number, quien: number, id?: TraitId, nada = false): Unit[] {
  const hs = TRIO.map((cls, i) => {
    const h = generateHero(new Rng(`h-${cls}-${k}`), `${cls}-${k}`, { rank: 1, tab: 1, cls });
    h.attrs[MAIN_ATTR[cls]] += Math.max(0, 5 - h.lvl);
    h.lvl = 5;
    if (id && i === quien && !nada) {
      const de = { id: `${TRIO[(i + 1) % 3]}-${k}`, name: '' };
      h.traits = [{ id, ...(id === 'hermano' ? { de } : {}) }];
    } else h.traits = [];
    // (El hijo de herrero, con su maza.)
    return id === 'herrero' && i === quien ? { ...h, serie: 'maza' as const } : h;
  });
  return hs.map((h) => heroUnit(h, { party: hs }));
}

/** Los enemigos: uno grande, una manada, no muertos con esbirros y uno que agarra. */
const RIVALES: readonly [string, (d: number) => Unit[]][] = [
  ['bestia', (d) => foeUnits('bestia', d, 3)],
  ['lobos', (d) => packUnits('bestia', d, 3, 0, { foe: 'lobos' })],
  ['reina', (d) => foeUnits('reina', d, 3)],
  ['oso', (d) => packUnits('bestia', d, 1, 0, { foe: 'oso' })],
  ['culebra', (d) => packUnits('sierpe', d, 1, 0, { foe: 'culebra' })],
];

const gana = (
  foes: (d: number) => Unit[],
  d: number,
  n: number,
  quien: number,
  id?: TraitId,
  nada = false,
) => {
  let w = 0;
  for (let k = 0; k < n; k++) {
    const hs = grupo(k % 40, quien, id, nada);
    if (replayCombat(setupCombat(`rz-${k}`, 'bestia', hs, foes(d))).won) w++;
  }
  return (100 * w) / n;
};

/** La dificultad con que se gana la mitad (a tientas, con pocas). */
const medida = (foes: (d: number) => Unit[]) => {
  let lo = 2;
  let hi = 80;
  for (let i = 0; i < 9; i++) {
    const m = (lo + hi) / 2;
    if (gana(foes, m, 60, 0) > 50) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
};

const puntos = RIVALES.map(([name, f]) => ({ name, f, d: medida(f) }));
const base = puntos.map((p) => gana(p.f, p.d, N, 0));
const ids = (Object.keys(TRAIT_INFO) as TraitId[]).filter(
  (id, i) => (!SOLO || SOLO.includes(id)) && i % DE === PARTE - 1,
);
const pt = (x: number) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(1)}`.padStart(7);

console.log(
  `Puntos de victoria frente a no llevar rasgos (${N} peleas por casilla y por héroe).\n`,
);
console.log(`${'rasgo'.padEnd(16)}tono  media ${puntos.map((p) => p.name.padStart(8)).join('')}`);
console.log(
  `${'(sin nada)'.padEnd(22)}      ${base.map((b) => `${b.toFixed(0)}%`.padStart(8)).join('')}`,
);
const filas = ids.map((id) => {
  // El hijo de herrero, sin la maga (no lleva maza).
  const quienes = id === 'herrero' ? [0, 1] : [0, 1, 2];
  const dif = puntos.map(
    (p, i) =>
      quienes.reduce(
        (a, q) =>
          // (El del herrero, frente a la misma maza sin el rasgo.)
          a +
          gana(p.f, p.d, N, q, id) -
          (id === 'herrero' ? gana(p.f, p.d, N, q, id, true) : base[i]!),
        0,
      ) / quienes.length,
  );
  return { id, dif, media: dif.reduce((a, b) => a + b, 0) / dif.length };
});
for (const f of filas.sort((a, b) => b.media - a.media))
  console.log(
    `${f.id.padEnd(16)}${TRAIT_INFO[f.id].tone}${pt(f.media)} ${f.dif.map((x) => ` ${pt(x)}`).join('')}`,
  );
