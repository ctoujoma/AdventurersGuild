/**
 * El templado de las armas y piezas nuevas (Beta; `docs/combate-rumbo.md`, «Armas»): hasta dónde se mejora
 * cada calidad, lo que cuesta subirla a la siguiente y lo que devuelve desmontarla.
 *
 * La regla del oro: vender da siempre más que desmontar y vender los materiales (lo comprueba
 * `templado.test.ts`, con todas las armas y mejoras).
 */
import type { ArmaReal } from '../data/hilos';
import { armaDeObjeto } from './armas';
import { TEMPER_GOLD, TEMPER_HOURS, TEMPER_MASTER } from './balance';
import { deHilo, dePieza, esNueva } from './hilos';
import { esModelo } from '../data/piezas';
import type { Material, Mats } from './materials';
import type { Item, Rarity } from './model';
import { isBeta } from './motor/beta';

/** Si a este objeto le tocan estas reglas. */
export const seTempla = (it: Item): boolean => isBeta() && esNueva(it);

/** Lo más que se mejora con materiales: común +1, buena +2, rara +3, épica y legendaria +4. */
export const topeDe = (it: Pick<Item, 'rarity'>): number =>
  Math.min(TEMPER_MASTER, (it.rarity ?? 0) + 1);

/** Lo que llega a tener una legendaria al fundirle otra igual. */
export const TOPE_LEYENDA = TEMPER_MASTER + 1;

const DE_MADERA: readonly ArmaReal[] = ['arco', 'baculo', 'varita'];
/** De qué es: lo que se le pone al subirla y lo que da al desmontarla. */
const materialDe = (it: Item): Material => {
  if (DE_MADERA.includes(armaDeObjeto(it) as ArmaReal)) return 'madera';
  switch (it.icon) {
    case 'escudo':
    case 'botas':
      return 'cuero';
    case 'capa':
      return 'tela';
    case 'amuleto':
      return 'hierbas';
    default:
      return 'hierro';
  }
};
/** La madera y las hierbas valen más del doble que lo demás. */
const esCaro = (m: Material) => m === 'madera' || m === 'hierbas';

/** Tantas unidades de su material (del caro, la mitad). */
const suMaterial = (it: Item, n: number): Mats => {
  const m = materialDe(it);
  return { [m]: esCaro(m) ? Math.ceil(n / 2) : n };
};

export interface CosteSubir {
  gold: number;
  hours: number;
  mats: Mats;
}

/** A qué sube un arma en su tope y lo que cuesta con otra igual (`con`) y sin ella (`sin`). */
export interface Subida {
  /** Cómo queda (sin perder mejoras). */
  queda: Item;
  con: CosteSubir;
  /** Las legendarias no tienen otra vía. */
  sin: CosteSubir | null;
}

/** El cristal que pide subir sin repetida, por la calidad a la que se llega. */
const CRISTAL_SUBIR = [0, 1, 2, 4] as const;

/** Lo que le toca al subir (null si aún no está en su tope o ya no sube más). */
export function subidaDe(it: Item): Subida | null {
  const plus = it.plus ?? 0;
  if (!seTempla(it) || plus < topeDe(it)) return null;
  if (it.rarity === 4)
    return plus >= TOPE_LEYENDA
      ? null
      : {
          queda: { ...it, plus: TOPE_LEYENDA },
          con: {
            gold: TEMPER_GOLD * TOPE_LEYENDA,
            hours: TEMPER_HOURS * TOPE_LEYENDA,
            mats: { cristal: 2 },
          },
          sin: null,
        };
  const r = (it.rarity ?? 0) + 1;
  const modelo = it.pieza && esModelo(it.pieza) ? it.pieza : null;
  if (r > 3 || !(it.hilo || modelo)) return null;
  const base = it.hilo ? deHilo(it.hilo, r as Rarity) : dePieza(modelo!, r as Rarity);
  const hours = TEMPER_HOURS * (r + 1);
  return {
    queda: { ...base, id: it.id, plus },
    con: { gold: TEMPER_GOLD * r, hours, mats: suMaterial(it, 2 * r) },
    sin: {
      gold: 2 * TEMPER_GOLD * r,
      hours,
      mats: { ...suMaterial(it, 2 * r + 2), cristal: CRISTAL_SUBIR[r]! },
    },
  };
}

const porValor = (a: Item, b: Item) =>
  (a.rarity ?? 0) - (b.rarity ?? 0) || (a.plus ?? 0) - (b.plus ?? 0);

/**
 * Las otras del arcón del mismo modelo que se pueden gastar, de la que menos vale a la que más.
 * Nunca una mejor que la que sube: se perdería sin querer.
 */
export const repetidasDe = (it: Item, arcon: readonly Item[]): Item[] =>
  arcon
    .filter(
      (x) =>
        x.id !== it.id &&
        porValor(x, it) <= 0 &&
        esNueva(it) &&
        x.hilo === it.hilo &&
        x.leyenda === it.leyenda &&
        x.pieza === it.pieza,
    )
    .sort(porValor);

/** Lo que devuelve desmontarla, por calidad. */
const DEVUELVE = {
  normal: [1, 2, 4, 5, 5],
  madera: [0, 1, 2, 2, 2],
  // Los amuletos valen algo menos que las armas.
  hierbas: [0, 0, 1, 2, 2],
  cristal: [0, 0, 0, 1, 5],
} as const;

/** El material que se saca al desmontarla: más cuanto mejor es, y parte de lo de sus mejoras. */
export function devuelveDe(it: Item): Mats {
  const r = it.rarity ?? 0;
  // Las de antes pueden pasar de su tope: esas mejoras de más no cuentan (tampoco en su precio).
  const plus = Math.min(it.plus ?? 0, it.rarity === 4 ? TOPE_LEYENDA : topeDe(it));
  const suyo = materialDe(it);
  // Lo caro, menos; y si no llega a una unidad entera, solo el cuero de las correas.
  const entero = suyo === 'madera' || suyo === 'hierbas' ? DEVUELVE[suyo][r]! : DEVUELVE.normal[r]!;
  const m: Material = entero ? suyo : 'cuero';
  const n = entero ? entero + Math.floor(plus / (esCaro(suyo) ? 3 : 2)) : r + 1;
  const cristal = DEVUELVE.cristal[r]! + (r === 3 && plus >= TEMPER_MASTER ? 1 : 0);
  return { [m]: n, ...(cristal ? { cristal } : {}) };
}
