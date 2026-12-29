/**
 * Lo que valen las legendarias despiertas (`core/despertar.ts`): % de victorias de un grupo de nivel
 * 12 con todo a +4, a +5 sin despertar y con una, varias o todas despiertas.
 *
 *   node tools/textos/esbuild.mjs tools/despertar.ts despertar uno|tres [peleas]
 */
import { newGame } from '../src/core/game';
import { setBeta } from '../src/core/motor/beta';
import { Rng } from '../src/core/rng';
import { generateHero } from '../src/core/generate';
import { MAIN_ATTR, equip } from '../src/core/resolve';
import { ATTR_MAX } from '../src/core/balance';
import { deLeyenda, dePieza } from '../src/core/hilos';
import { LEYENDAS, LEYENDA_IDS } from '../src/data/hilos';
import type { ReliquiaId } from '../src/data/piezas';
import { heroUnit, packUnits, setupCombat } from '../src/core/combat';
import { replayCombat } from '../src/core/motor';
import type { ClassId } from '../src/core/party';
import type { Hero } from '../src/core/model';

declare const process: { argv: string[] };
const [modo, N] = [process.argv[2] ?? 'uno', Number(process.argv[3]) || 600];
setBeta(true);
const { fac } = newGame('despertar');
const ARMAS: Record<ClassId, string[]> = {
  guerrero: ['espada', 'hacha'],
  mago: ['baculo', 'varita'],
  clerigo: ['maza'],
  explorador: ['arco'],
  picaro: ['punal'],
};
const CUERPO: Record<ClassId, ReliquiaId[]> = {
  guerrero: ['coraza_de_escamas_de_sierpe', 'escudo_de_escama_blanca', 'capa_de_piel_de_ceniza'],
  mago: ['capa_de_piel_de_ceniza'],
  clerigo: ['capa_de_piel_de_ceniza', 'capa_elfica'],
  explorador: ['capa_elfica'],
  picaro: ['capa_elfica'],
};
const GRUPOS: ClassId[][] = [
  ['guerrero', 'mago', 'clerigo'],
  ['guerrero', 'picaro', 'mago'],
];
interface Caso {
  /** Cuántos llevan algo despierto, y si es solo el arma o las tres piezas. */
  n: number;
  todo?: boolean;
  plus?: number;
}
const NADA: Caso = { n: 0 };

function grupo(k: number): Hero[] {
  return GRUPOS[k % 2]!.map((cls, j) => {
    const h = generateHero(new Rng(`g-${k}-${j}`), `h${j}`, { rank: 2, tab: 2, cls });
    h.attrs[MAIN_ATTR[cls]] = Math.min(ATTR_MAX, h.attrs[MAIN_ATTR[cls]] + 12 - h.lvl);
    const armas = LEYENDA_IDS.filter((id) => ARMAS[cls].includes(LEYENDAS[id].arma));
    const cuerpo = CUERPO[cls][k % CUERPO[cls].length]!;
    const comp = cls === 'mago' || (k + j) % 2 ? 'corona_del_rey_ahogado' : 'botas_de_siete_leguas';
    const plus = 5;
    return {
      ...h,
      lvl: 12,
      traits: [],
      hp: 1,
      worn: {
        arma: { ...deLeyenda(armas[Math.floor(k / 2) % armas.length]!), id: `a${j}`, plus },
        cuerpo: { ...dePieza(cuerpo, 4), id: `b${j}`, plus },
        complemento: { ...dePieza(comp, 4), id: `c${j}`, plus },
      },
    };
  });
}

function gana(k: number, dif: number, c: Caso): boolean {
  const hs = equip(grupo(k), fac);
  if (c.plus) for (const h of hs) for (const it of Object.values(h.worn!)) it.plus = c.plus;
  const us = hs.map((h, j) => {
    const { despierta = [], ...u } = heroUnit(h, { party: hs });
    const suyas = (j + k) % 3 < c.n ? despierta.filter((id) => c.todo || id in LEYENDAS) : [];
    // (La esquiva de la capa élfica ya va en la ficha: se le quita a quien no la tiene despierta.)
    if (despierta.includes('capa_elfica') && !suyas.includes('capa_elfica')) u.dodge! -= 0.03;
    return { ...u, ...(suyas.length ? { despierta: suyas } : {}) };
  });
  const fuerza = dif * (0.85 + ((k * 7) % 31) / 100);
  const foes =
    modo === 'tres'
      ? packUnits('bestia', fuerza, 3, 0)
      : packUnits('bestia', fuerza, 1, 0, { foe: 'trol' });
  return replayCombat(setupCombat(`d-${k}`, 'bestia', us, foes)).won;
}
const pct = (dif: number, c: Caso, n = N) => {
  let g = 0;
  for (let k = 0; k < n; k++) if (gana(k, dif, c)) g++;
  return (100 * g) / n;
};
// La fuerza con que, a +5 sin despertar, ganan algo más de la mitad.
let [lo, hi] = [5, 200];
for (let i = 0; i < 8; i++) {
  const m = (lo + hi) / 2;
  if (pct(m, NADA, 80) > 55) lo = m;
  else hi = m;
}
const CASOS: [string, Caso][] = [
  ['a +4', { n: 0, plus: 4 }],
  ['+5 sin despertar', NADA],
  ['un arma', { n: 1 }],
  ['dos armas', { n: 2 }],
  ['tres armas', { n: 3 }],
  ['un héroe entero', { n: 1, todo: true }],
  ['las nueve', { n: 3, todo: true }],
];
console.log(`${modo}, fuerza ${lo.toFixed(1)}, ${N} peleas por caso`);
for (const [que, c] of CASOS) console.log(`  ${que.padEnd(18)} ${pct(lo, c).toFixed(1)} %`);
