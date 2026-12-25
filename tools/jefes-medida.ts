/**
 * Los jefes de historia con su fuerza fija (`JEFE_FUERZA`): cuánto se ganan con «Auto» a su nivel, por
 * debajo, sin equipo, con tres, por encima y a nivel 15 con el árbol y las maestrías. Grupos de clases,
 * armas, ramas y habilidades al azar, con el equipo de su nivel.
 * `node tools/textos/esbuild.mjs tools/jefes-medida.ts jm <peleas> [jefes] [meta]`; con `meta` (%), busca
 * la fuerza con que su nivel gana eso. No se usa en el juego.
 */
import { JEFE_FUERZA } from '../src/core/balance';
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
import { heroUnit, questFoes, setupCombat } from '../src/core/combat';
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
const [n, js, meta] = process.argv.slice(2);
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
for (const b of (js ? js.split(',') : Object.keys(JEFE_FUERZA)) as BossKind[]) {
  const { nv, fuerza: hoy } = JEFE_FUERZA[b]!;
  let fuerza = hoy;
  if (meta) {
    // Busca la fuerza con que el grupo de su nivel gana `meta` % (`arbol`, sin maestrías).
    let [lo, hi] = [5, 250];
    for (let i = 0; i < 9; i++) {
      fuerza = (lo + hi) / 2;
      if (mide(b, fuerza, nv, 'arbol').p > Number(meta)) lo = fuerza;
      else hi = fuerza;
    }
  }
  const de = (n: string, x: ReturnType<typeof mide>) => `${n} ${x.p}%/${x.s}s`;
  console.log(
    [
      `${b} nv${nv} fuerza ${fuerza.toFixed(0)}`,
      de('-3', mide(b, fuerza, Math.max(1, nv - 3), 'arbol')),
      de('sin equipo', mide(b, fuerza, nv, 'arbol', false)),
      de('tres', mide(b, fuerza, nv, 'arbol', true, 3)),
      de('su nivel', mide(b, fuerza, nv, 'arbol')),
      de('+3', mide(b, fuerza, Math.min(15, nv + 3), 'todo')),
      de('15 sin árbol', mide(b, fuerza, 15, 'nada')),
      de('15 todo', mide(b, fuerza, 15, 'todo')),
    ].join(' | '),
  );
}
