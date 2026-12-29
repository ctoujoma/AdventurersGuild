/**
 * Cuánto pesa en los asaltos lo que antes no llegaba de la ficha (crítico del arma, maestrías,
 * mejoras, segundo especial, escudo y reflejo), por momentos de la partida: cuánto más fuertes
 * (vida y golpe por igual) tienen que ser los bandidos para repeler lo mismo que antes.
 *
 *   node tools/textos/esbuild.mjs tools/asalto-ficha.ts asalto-ficha [asaltos] [momento]
 */
import { assaultSetup, simulate, type AssaultSetup } from '../src/core/assault';
import { ARBOLES, mejorasDe, type ArbolState } from '../src/core/arboles';
import { ATTR_MAX } from '../src/core/balance';
import { newGame } from '../src/core/game';
import { generateHero } from '../src/core/generate';
import { deHilo, deLeyenda, dePieza } from '../src/core/hilos';
import type { Gear } from '../src/core/gear';
import type { Hero, Item, Rarity } from '../src/core/model';
import { setBeta } from '../src/core/motor/beta';
import type { ClassId } from '../src/core/party';
import { MAIN_ATTR } from '../src/core/resolve';
import { Rng } from '../src/core/rng';
import type { HiloId, LeyendaId } from '../src/data/hilos';

declare const process: { argv: string[] };
const N = Number(process.argv[2]) || 200;
const cual = process.argv[3];
setBeta(true);
const TROPA: ClassId[] = ['guerrero', 'mago', 'clerigo', 'picaro'];
const RAMA = { guerrero: 'rompedor', mago: 'elementos', clerigo: 'sanador', picaro: 'ponzona' };
const HILO: Partial<Record<ClassId, HiloId>> = {
  guerrero: 'espada_guardia',
  mago: 'baculo_fresno',
  clerigo: 'maza_guerra',
  picaro: 'punal_estilete',
};
const LEY: Partial<Record<ClassId, LeyendaId>> = {
  guerrero: 'mandoble_de_hierronegro',
  mago: 'baculo_de_ceniza',
  clerigo: 'amen',
  picaro: 'colmillo_de_vibora',
};
interface Momento {
  lvl: number;
  fuerza: number;
  calidad: Rarity | null;
  plus: number;
}
const MOMENTOS: Record<string, Momento> = {
  nv2: { lvl: 2, fuerza: 13, calidad: null, plus: 0 },
  nv5: { lvl: 5, fuerza: 20, calidad: 1, plus: 1 },
  nv8: { lvl: 8, fuerza: 27, calidad: 2, plus: 2 },
  nv11: { lvl: 11, fuerza: 34, calidad: 3, plus: 3 },
  nv15: { lvl: 15, fuerza: 42, calidad: 4, plus: 5 },
};
/** Todo lo de su nivel, investigado. */
const arbolDe = (lvl: number): ArbolState => ({
  investigado: Object.fromEntries(
    TROPA.map((c) => [c, ARBOLES[c].filter((n) => n.nivel <= lvl).map((n) => n.id)]),
  ),
  pergaminos: [],
  alcanzado: Object.fromEntries(TROPA.map((c) => [c, lvl])),
});

function heroe(cls: ClassId, k: number, m: Momento, arbol: ArbolState): Hero {
  const h = generateHero(new Rng(`af-${cls}-${k}`), `${cls}-${k}`, { rank: 1, tab: 1, cls });
  h.attrs[MAIN_ATTR[cls]] = Math.min(ATTR_MAX, h.attrs[MAIN_ATTR[cls]] + m.lvl - h.lvl);
  h.lvl = m.lvl;
  h.traits = [];
  if (m.lvl >= 5) {
    const rama = RAMA[cls as keyof typeof RAMA] as NonNullable<Hero['kit']>['rama'];
    h.kit = { rama };
    // Lleva algo mejorado, si lo hay.
    const mejor = mejorasDe({ cls, lvl: m.lvl, rama: rama! }, arbol);
    const ataque = ARBOLES[cls].find((n) => n.k === 'especial' && mejor.includes(n.ataque));
    const otro = ARBOLES[cls].find(
      (n) => n.k === 'especial' && n.rama === rama && n !== ataque && n.nivel <= m.lvl,
    );
    if (ataque?.k === 'especial') h.kit.ataque = ataque.ataque;
    if (m.lvl >= 15 && otro?.k === 'especial') h.kit.ataque2 = otro.ataque;
  }
  if (m.calidad !== null) {
    const it = (b: object, s: string) => ({ ...b, id: `${h.id}-${s}`, plus: m.plus }) as Item;
    const cuerpo = cls === 'guerrero' ? 'coraza_de_escamas_de_sierpe' : 'capa_elfica';
    const worn: Gear = {
      arma: it(m.calidad === 4 ? deLeyenda(LEY[cls]!) : deHilo(HILO[cls]!, m.calidad), 'a'),
      cuerpo: it(dePieza(cuerpo, m.calidad), 'c'),
    };
    h.worn = worn;
  }
  return h;
}

/** Lo que se perdía de la ficha. */
const PERDIDO = ['azar', 'efecto', 'mejoras', 'ability2', 'charge2', 'escudo', 'reflejo'] as const;
function repele(m: Momento, mas: number, antes: boolean, k: number): boolean {
  const arbol = arbolDe(m.lvl);
  const s = newGame(`af-${k}`);
  s.day = 20;
  s.arbol = arbol;
  s.heroes = TROPA.map((c, j) => ({ ...heroe(c, k, m, arbol), guard: j < 1 }));
  const rng = new Rng(`af-${k}`);
  const set: AssaultSetup = assaultSetup(s, m.fuerza, rng);
  if (antes) for (const d of set.defenders) for (const x of PERDIDO) delete d.fx?.[x];
  for (const b of set.bandits) {
    b.hp *= mas;
    b.power *= mas;
  }
  return simulate(set, rng).grade === 'repelido';
}
const pct = (m: Momento, mas: number, antes: boolean) => {
  let g = 0;
  for (let k = 0; k < N; k++) if (repele(m, mas, antes, k)) g++;
  return (100 * g) / N;
};
/** Cuánto aguantan: los bandidos con los que repelen la mitad. */
const mitad = (m: Momento, antes: boolean) => {
  let [lo, hi] = [0.3, 5];
  for (let i = 0; i < 8; i++) {
    const x = Math.sqrt(lo * hi);
    if (pct(m, x, antes) > 50) lo = x;
    else hi = x;
  }
  return Math.sqrt(lo * hi);
};
for (const [id, m] of Object.entries(MOMENTOS)) {
  if (cual && cual !== id) continue;
  const [a, b] = [mitad(m, true), mitad(m, false)];
  console.log(
    `${id} fuerza ${m.fuerza}: hoy ${pct(m, 1, true)} → ${pct(m, 1, false)} %; mitad a ×${a.toFixed(2)} → ×${b.toFixed(2)} (×${(b / a).toFixed(2)})`,
  );
}
