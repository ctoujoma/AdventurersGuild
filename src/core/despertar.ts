/**
 * El despertar de las legendarias (usuario, 28 dic; página «Despertar de las legendarias» y
 * medidas en `docs/combate-rumbo.md`): a +5 (`TOPE_LEYENDA`), un poder propio. Las armas, cuando un
 * golpe normal entra crítico por azar (su dibujo ya lo contaba); las demás piezas, cada una lo suyo.
 * Todas las que se lleven puestas cuentan. Lo aplica `core/fight.ts`; solo con Beta.
 */
import type { LeyendaId } from '../data/hilos';
import type { ReliquiaId } from '../data/piezas';
import { TEMPER_MASTER } from './balance';
import { SLOTS, type Gear } from './gear';
import type { Item } from './model';

export type DespiertaId = LeyendaId | ReliquiaId;

/** Hasta dónde llega una legendaria (fundiendo otra igual): ahí despierta. */
export const TOPE_LEYENDA = TEMPER_MASTER + 1;

export interface Poder {
  /** La parte: del golpe, de su vida, del ritmo… (lo que dice su texto, `objetos.despertar`). */
  n?: number;
  /** Lo mismo cuando solo hay un enemigo. */
  solo?: number;
  /** Lo que dura (s, en el reloj de la pelea). */
  s?: number;
}

/**
 * Las cifras: la mitad de lo que se probó primero, para poder llevar varias a la vez (medido: un
 * arma, unos +4 puntos de victorias; tres, unos +10; un grupo entero con sus nueve piezas, +20 a +25).
 */
export const DESPIERTA = {
  /** Lo que le quita a la espera del siguiente golpe. */
  hoja_de_vadoverde: { n: 0.25 },
  mandoble_de_hierronegro: { s: 4.5 },
  /** Otro golpe, si a quien da le queda menos de media vida. */
  la_ultima_palabra: { n: 0.5 },
  colmillo_de_vibora: { n: 2.5, s: 6 },
  partecumbres: { n: 0.175 },
  /** Probabilidad de que el siguiente también sea crítico. */
  hacha_de_guerra_runica: { n: 0.5 },
  amen: { n: 0.175 },
  la_penitente: { s: 0.3 },
  arco_de_la_luna_vieja: { s: 1 },
  arco_de_los_dos_vientos: { n: 0.25, solo: 0.15 },
  baculo_del_primer_invierno: { s: 0.4 },
  baculo_de_ceniza: { n: 2.5, s: 4 },
  varita_de_la_abuela_tormenta: { n: 0.4, solo: 0.2 },
  cetro_de_la_reina: { s: 1 },
  /** Esquiva de más (y, al esquivar, su siguiente golpe es crítico). */
  capa_elfica: { n: 0.03 },
  /** Uno de cada dos golpes de cerca que recibe. */
  capa_de_piel_de_ceniza: { n: 2, s: 4 },
  coraza_de_escamas_de_sierpe: { n: 0.075 },
  escudo_de_escama_blanca: { n: 0.075 },
  botas_de_siete_leguas: { n: 0.3 },
  corona_del_rey_ahogado: { n: 0.025 },
} as const satisfies Readonly<Record<DespiertaId, Poder>>;

/** Lo que cuenta cada una en el poder de quien la lleva (`poderFicha`): esta parte de más. */
export const PODER_DESPIERTA = 0.04;

/** La legendaria que es, si puede despertar. */
export const suDespertar = (
  it: Pick<Item, 'rarity' | 'leyenda' | 'pieza'>,
): DespiertaId | undefined => {
  const id = it.leyenda ?? it.pieza;
  return it.rarity === 4 && id && id in DESPIERTA ? (id as DespiertaId) : undefined;
};

/** Si ya ha despertado (+5). */
export const despierto = (
  it: Pick<Item, 'rarity' | 'leyenda' | 'pieza' | 'plus'>,
): DespiertaId | undefined => ((it.plus ?? 0) >= TOPE_LEYENDA ? suDespertar(it) : undefined);

/** Las despiertas de lo que lleva puesto. */
export const despiertas = (worn: Gear | undefined): DespiertaId[] =>
  SLOTS.flatMap((s) => {
    const it = worn?.[s];
    const id = it && despierto(it);
    return id ? [id] : [];
  });
