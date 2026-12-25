/**
 * Los grupos con que se miden los jefes (`jefes-medida.ts`, `replicas.ts`): clases, armas, ramas y
 * habilidades al azar, con el equipo de su nivel. No se usa en el juego.
 */
import { newGame } from '../src/core/game';
import { Rng } from '../src/core/rng';
import { generateHero } from '../src/core/generate';
import { equip, MAIN_ATTR } from '../src/core/resolve';
import { ARMAS_DE, armaDeObjeto, leVale, type ArmaId } from '../src/core/armas';
import { ARBOLES, puede, type ArbolState, type RamaId } from '../src/core/arboles';
import { ATTR_MAX } from '../src/core/balance';
import { gearValueFor, slotOf, type Gear } from '../src/core/gear';
import { catalogo } from '../src/core/hilos';
import { setBeta } from '../src/core/motor/beta';
import type { ClassId } from '../src/core/party';
import type { Hero, Item } from '../src/core/model';

setBeta(true);
export const BASE = newGame('jefes');
const CAT = catalogo();
const CLASES = Object.keys(ARMAS_DE) as ClassId[];
export type Arbol = 'nada' | 'medio' | 'arbol' | 'todo';
export const arbolDe = (a: Arbol): ArbolState => ({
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

export const grupo = (k: number, nv: number, st: ArbolState, eq: boolean, cuantos: number) => {
  const r = new Rng(`g-${k}`);
  const cs = [...CLASES];
  while (cs.length > cuantos) cs.splice(r.int(0, cs.length - 1), 1);
  const hs = cs.map((c, i) => heroe(`${k}-${i}`, c, nv, st));
  if (!eq) for (const h of hs) h.worn = {};
  return equip(hs, BASE.fac);
};
