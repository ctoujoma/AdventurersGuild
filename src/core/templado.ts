/**
 * El templado de las armas nuevas (Beta; `docs/combate-rumbo.md`, «Armas»): hasta dónde se mejora
 * cada calidad, lo que cuesta subirla a la siguiente y lo que devuelve desmontarla.
 *
 * La regla del oro: vender da siempre más que desmontar y vender los materiales (lo comprueba
 * `templado.test.ts`, con todas las armas y mejoras).
 */
import type { ArmaReal } from '../data/hilos';
import { armaDeObjeto } from './armas';
import { TEMPER_GOLD, TEMPER_HOURS, TEMPER_MASTER } from './balance';
import { deHilo, esNueva } from './hilos';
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
const esMadera = (it: Item) => DE_MADERA.includes(armaDeObjeto(it) as ArmaReal);

/** Tantas piezas de su material: la madera vale más del doble que el hierro, así que la mitad. */
const suMaterial = (it: Item, n: number): Mats =>
  esMadera(it) ? { madera: Math.ceil(n / 2) } : { hierro: n };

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
  if (it.leyenda)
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
  if (!it.hilo || r > 3) return null;
  const hours = TEMPER_HOURS * (r + 1);
  return {
    queda: { ...deHilo(it.hilo, r as Rarity), id: it.id, plus },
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
        (it.hilo ? x.hilo === it.hilo : !!it.leyenda && x.leyenda === it.leyenda),
    )
    .sort(porValor);

/** Lo que devuelve desmontarla, por calidad. */
const DEVUELVE = {
  hierro: [1, 2, 4, 5, 5],
  madera: [0, 1, 2, 2, 2],
  cristal: [0, 0, 0, 1, 5],
} as const;

/** El material que se saca al desmontarla: más cuanto mejor es, y parte de lo de sus mejoras. */
export function devuelveDe(it: Item): Mats {
  const r = it.rarity ?? 0;
  // Las de antes pueden pasar de su tope: esas mejoras de más no cuentan (tampoco en su precio).
  const plus = Math.min(it.plus ?? 0, it.leyenda ? TOPE_LEYENDA : topeDe(it));
  const madera = esMadera(it);
  const m: Material = madera ? (r ? 'madera' : 'cuero') : 'hierro';
  const n = madera
    ? r
      ? DEVUELVE.madera[r]! + Math.floor(plus / 3)
      : 1
    : DEVUELVE.hierro[r]! + Math.floor(plus / 2);
  const cristal = DEVUELVE.cristal[r]! + (r === 3 && plus >= TEMPER_MASTER ? 1 : 0);
  return { [m]: n, ...(cristal ? { cristal } : {}) };
}
