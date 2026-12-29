/**
 * Los guardianes de los grandes encargos: lo que promete `fightChance` y lo que se gana con «Auto» (con
 * esto se ajusta `GUARDIAN_PESO`). Y lo que pagan los encargos por rango.
 *
 *   node tools/textos/esbuild.mjs tools/grandes.ts grandes <peleas> [guardianes | pagas]
 */
import { setupCombat } from '../src/core/combat';
import { heroUnit } from '../src/core/ficha';
import { encargo, grandeEncargo, ponHumilde } from '../src/core/grandes';
import { RANKS } from '../src/core/balance';
import { newGame } from '../src/core/game';
import { replayCombat } from '../src/core/motor';
import { guardianUnits, poderDePelea, poderGrupo } from '../src/core/poder';
import { Rng } from '../src/core/rng';
import { GUARDIANES_SUELTOS, guardianDe } from '../src/data/rivales';
import { arbolDe, BASE, grupo } from './grupo-jefes';

declare const process: { argv: string[] };
const N = Number(process.argv[2]) || 100;
const cual = process.argv[3];

function gana(key: string, r: number): number {
  const g = guardianDe(key)!.rival;
  let w = 0;
  for (let k = 0; k < N; k++) {
    const nv = [6, 9, 12, 15][k % 4]!;
    const st = arbolDe(nv >= 12 ? 'todo' : 'arbol');
    const hs = grupo(k, nv, st, true, 4);
    const us = hs.map((h) => heroUnit(h, { fac: BASE.fac, party: hs, arbol: st }));
    const pide = poderGrupo(hs, BASE.fac, st) / r;
    const foes = guardianUnits(g, pide, new Rng(`r${k}`).next());
    if (replayCombat(setupCombat(`g-${key}-${k}`, g.engine, us, foes)).won) w++;
  }
  return w / N;
}

if (cual === 'pagas') {
  for (const [r, def] of RANKS.entries()) {
    const s = newGame(`pagas-${r}`);
    s.mode = 'libre';
    s.rep = def.at;
    s.heroes = grupo(1, [2, 4, 6, 8, 11, 13, 15][r]!, arbolDe('arbol'), true, 4);
    s.bestiary = Object.fromEntries(
      GUARDIANES_SUELTOS.map((k) => [`guardian:${k}`, { n: 1, day: 1 }]),
    );
    s.chains = ['hondogris', 'sierpe'].map((id) => ({ id, step: 2, status: 'hecha', twists: 0 }));
    const rng = new Rng(`p-${r}`);
    const de = (f: () => number) => {
      const v = Array.from({ length: 1500 }, f).sort((a, b) => a - b);
      return `${v[150]} / ${v[750]} / ${v[1350]} (máx ${v.at(-1)})`;
    };
    const humilde = () => {
      s.quests = [];
      return ponHumilde(s, rng) ? s.quests[0]!.reward : 0;
    };
    console.log(
      `${def.id}: corriente ${de(() => encargo(s, rng).reward)}; grande ${de(() => grandeEncargo(s, rng).reward)}; humilde ${de(humilde)}`,
    );
  }
} else
  for (const key of cual ? cual.split(',') : GUARDIANES_SUELTOS) {
    const linea = [0.5, 0.7, 0.85, 0.93].map(
      (p) => `${Math.round(100 * p)} → ${Math.round(100 * gana(key, poderDePelea(p)))}`,
    );
    console.log(`${key}: se promete → se gana (%): ${linea.join(', ')}`);
  }
