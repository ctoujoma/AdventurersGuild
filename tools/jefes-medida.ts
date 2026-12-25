/**
 * Los jefes de historia (`jefeFuerza`, por el nivel del grupo): cuánto se ganan con «Auto» sin equipo,
 * equipados, con el árbol, con todo, y con menos gente. Grupos de clases, armas, ramas y habilidades
 * al azar, con el equipo de su nivel.
 * `node tools/textos/esbuild.mjs tools/jefes-medida.ts jm <peleas> [jefes] [niveles]`. No se usa en el juego.
 */
import { JEFE_PESO } from '../src/core/balance';
import { newGame } from '../src/core/game';
import { setBeta } from '../src/core/motor/beta';
import { Rng } from '../src/core/rng';
import { generateHero } from '../src/core/generate';
import { equip, MAIN_ATTR } from '../src/core/resolve';
import { ARMAS_DE, armaDeObjeto, leVale, type ArmaId } from '../src/core/armas';
import { ARBOLES, puede, type ArbolState, type RamaId } from '../src/core/arboles';
import { ATTR_MAX } from '../src/core/balance';
import { gearValueFor, slotOf, type Gear } from '../src/core/gear';
import { catalogo } from '../src/core/hilos';
import { heroUnit, jefeFuerza, questFoes, setupCombat } from '../src/core/combat';
import { engineFor, replayCombat } from '../src/core/motor';
import { sabeV2 } from './jugador';
import type { BossKind } from '../src/data/bosses';
import type { ClassId } from '../src/core/party';
import type { Hero, Item } from '../src/core/model';

declare const process: { argv: string[] };
setBeta(true);
const BASE = newGame('jefes');
const CAT = catalogo();
const CLASES = Object.keys(ARMAS_DE) as ClassId[];
const [n, js, nvs] = process.argv.slice(2);
const N = Number(n) || 60;
type Arbol = 'nada' | 'medio' | 'arbol' | 'todo';
const arbolDe = (a: Arbol): ArbolState => ({
  pergaminos: [],
  investigado: Object.fromEntries(
    CLASES.map((c) => [
      c,
      ARBOLES[c]
        .filter(
          (x) =>
            a !== 'nada' && (a === 'todo' || x.k !== 'maestria') && (a !== 'medio' || x.nivel <= 5),
        )
        .map((x) => x.id),
    ]),
  ),
});
function heroe(id: string, cls: ClassId, nv: number, st: ArbolState): Hero {
  const r = new Rng(`h-${id}`);
  const h = generateHero(r, id, { rank: 1, tab: 1, cls });
  const m = MAIN_ATTR[cls];
  h.attrs[m] = Math.min(ATTR_MAX, h.attrs[m] + Math.max(0, nv - h.lvl));
  h.lvl = nv;
  const k = new Rng(`k-${id}`);
  const rama = k.pick([
    ...new Set(ARBOLES[cls].flatMap((x) => (x.rama ? [x.rama] : []))),
  ]) as RamaId;
  const suyas = [
    ...new Set(
      ARBOLES[cls].flatMap((x) =>
        x.k === 'maestria' && x.rama === rama ? [x.arma as ArmaId] : [],
      ),
    ),
  ];
  const arma = k.pick(suyas.length ? suyas : ARMAS_DE[cls]);
  const q = { cls, lvl: nv, ...(nv >= 5 ? { rama } : {}) };
  const tiene = ARBOLES[cls].filter((x) => puede(x, q, st));
  const es = tiene.flatMap((x) => (x.k === 'especial' ? [x.ataque] : []));
  const rs = tiene.flatMap((x) => (x.k === 'reaccion' ? [x.respuesta] : []));
  const a1 = k.pick(es);
  const otros = es.filter((x) => x !== a1);
  h.kit = {
    ...(nv >= 5 ? { rama } : {}),
    ataque: a1,
    respuesta: k.pick(rs),
    ...(nv >= 15 && otros.length ? { ataque2: k.pick(otros) } : {}),
  };
  const worn: Gear = {};
  CAT.forEach((g, i) => {
    const it: Item = { id: `g-${id}-${i}`, ...g };
    const slot = slotOf(it);
    if (!slot || (g.rarity ?? 0) > (nv >= 10 ? 2 : nv >= 5 ? 1 : 0) || !leVale(cls, it)) return;
    const a = armaDeObjeto(it);
    if (a && a !== arma) return;
    if (!worn[slot] || gearValueFor(it, cls) > gearValueFor(worn[slot]!, cls)) worn[slot] = it;
  });
  h.worn = worn;
  return h;
}

const grupo = (k: number, nv: number, st: ArbolState, eq: boolean, cuantos: number) => {
  const r = new Rng(`g-${k}`);
  const cs = [...CLASES];
  while (cs.length > cuantos) cs.splice(r.int(0, cs.length - 1), 1);
  const hs = cs.map((c, i) => heroe(`${k}-${i}`, c, nv, st));
  if (!eq) for (const h of hs) h.worn = {};
  return equip(hs, BASE.fac);
};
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
    const set = setupCombat(seed, b, us, questFoes(b, [{ diff: 0 }], seed, fuerza));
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
      const x = mide(b, jefeFuerza(b, Array(n).fill(nv))!, nv, a, eq, n);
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
