/**
 * Los jefes de historia a la medida del grupo, según cuánto árbol de El Roble tenga: % de victorias
 * con «Auto», segundos y caídos. Grupos de cuatro al azar (clase, arma de su rama, rama y habilidades),
 * con el equipo de su nivel. `node tools/textos/esbuild.mjs tools/jefes-medida.ts jm <n> <niveles> <por> [jefes]`
 * (`por`: lo que se multiplica la medida del jefe). Una línea por punto: jefe, nivel, árbol, por,
 * victorias, segundos, caídos y ganadas por quien «sabe». No se usa en el juego.
 */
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
import { heroUnit, jefeMedida, questFoes, setupCombat } from '../src/core/combat';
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
const [n, nvs, pors, js] = process.argv.slice(2);
const N = Number(n) || 60;
const RANGO: Record<BossKind, number> = {
  bestia: 0,
  ahogado: 2,
  sierpe: 3,
  jabali: 3,
  reina: 4,
  dragona: 4,
  archivero: 3,
};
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
for (const b of (js ? js.split(',') : Object.keys(RANGO)) as BossKind[])
  for (const nv of (nvs ?? '5,10,15').split(',').map(Number))
    for (const a of ['nada', 'medio', 'arbol', 'todo'] as const) {
      const st = arbolDe(a);
      for (const por of (pors ?? '1').split(',').map(Number)) {
        let w = 0;
        let t = 0;
        let caen = 0;
        let sabe = 0;
        for (let k = 0; k < N; k++) {
          const r = new Rng(`g-${k}`);
          const cs = [...CLASES];
          cs.splice(r.int(0, cs.length - 1), 1);
          const hs = equip(
            cs.map((c, i) => heroe(`${k}-${i}`, c, nv, st)),
            BASE.fac,
          );
          const us = hs.map((h) => heroUnit(h, { fac: BASE.fac, party: hs, arbol: st }));
          const m = (4.4 + RANGO[b] * 1.7) * 4;
          const seed = `m-${b}-${k}`;
          const foes = questFoes(
            b,
            [m, m * 0.55, m * 0.45].map((diff) => ({ diff })),
            seed,
            jefeMedida(b, hs, BASE.fac)! * por,
          );
          const set = setupCombat(seed, b, us, foes);
          const res = replayCombat(set);
          if (res.won) w++;
          t += res.steps * 0.1;
          caen += res.downed.length;
          if (sabeV2(engineFor(set).combat(set, [], false))) sabe++;
        }
        const p = (x: number) => Math.round((100 * x) / N);
        console.log(
          [b, nv, a, por, p(w), Math.round(t / N), (caen / N).toFixed(1), p(sabe)].join('\t'),
        );
      }
    }
