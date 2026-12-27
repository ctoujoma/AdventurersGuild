/**
 * Los jefes de historia (`jefeFuerza`, por el nivel del grupo): cuánto se ganan con «Auto» sin equipo,
 * equipados, con el árbol, con todo, y con menos gente. Grupos de clases, armas, ramas y habilidades
 * al azar, con el equipo de su nivel.
 * `node tools/textos/esbuild.mjs tools/jefes-medida.ts jm <peleas> [jefes] [niveles] [vez]`. No se usa en el juego.
 */
import { JEFE_PESO } from '../src/core/balance';
import {
  conGolpe,
  fuerzaRevancha,
  heroUnit,
  jefeFuerza,
  jefePara,
  questFoes,
  setupCombat,
} from '../src/core/combat';
import { engineFor, replayCombat } from '../src/core/motor';
import { arbolDe, BASE, grupo, type Arbol } from './grupo-jefes';
import { sabeV2 } from './jugador';
import type { BossKind } from '../src/data/bosses';

declare const process: { argv: string[] };
// (Con una vez, 1, 2 o 3, al final: su revancha, con su fuerza y su golpe; `core/revanchas.ts`.)
const [n, js, nvs, vez] = process.argv.slice(2);
const VEZ = Number(vez) || undefined;
const N = Number(n) || 60;
/** % de victorias con «Auto», segundos, caídos y % de quien «sabe». */
function mide(
  b: BossKind,
  fuerza: number,
  nv: number,
  a: Arbol,
  eq = true,
  cuantos = 4,
  sabe = false,
) {
  const st = arbolDe(a);
  let [w, t, caen, sab] = [0, 0, 0, 0];
  for (let k = 0; k < N; k++) {
    const hs = grupo(k, nv, st, eq, cuantos);
    const us = hs.map((h) => heroUnit(h, { fac: BASE.fac, party: hs, arbol: st }));
    const seed = `m-${b}-${k}`;
    const foes = questFoes(b, [{ diff: 0 }], seed, fuerza * fuerzaRevancha(VEZ));
    const set = setupCombat(seed, b, us, VEZ ? conGolpe(b, foes) : foes);
    const res = replayCombat(set);
    if (res.won) w++;
    t += res.steps * 0.1;
    caen += res.downed.length;
    if (sabe && sabeV2(engineFor(set).combat(set, [], false))) sab++;
  }
  const p = (x: number) => Math.round((100 * x) / N);
  return { p: p(w), s: Math.round(t / N), caen: caen / N, sabe: p(sab) };
}
const A_NIVEL = [1, 3, 5, 8, 11, 15];
for (const b of (js ? js.split(',') : Object.keys(JEFE_PESO)) as BossKind[])
  for (const nv of nvs ? nvs.split(',').map(Number) : A_NIVEL) {
    const de = (nombre: string, a: Arbol, eq = true, n = 4) => {
      const x = mide(b, jefeFuerza(b, Array(n).fill(nv), jefePara(b, { slots: 4 }))!, nv, a, eq, n);
      return `${nombre} ${x.p}%/${x.s}s`;
    };
    console.log(
      [
        `${b} nv${nv}`,
        de('sin equipo', 'nada', false),
        de('equipados', 'nada'),
        de('con árbol', 'arbol'),
        de('todo', 'todo'),
        de('tres', 'nada', true, 3),
        de('dos, todo', 'todo', true, 2),
        de('uno, todo', 'todo', true, 1),
      ].join(' | '),
    );
  }
