/**
 * Los hilos: los modelos de cada arma («Hilos» en `docs/combate-rumbo.md`; solo con Beta). Un hilo
 * tiene su nombre y su carácter; el mismo puede salir de varias calidades (cambian el marco y las
 * cifras, no el nombre). Cada uno es una receta. Para añadir uno: su línea aquí y sus textos en
 * `recetas.recetas.<id>`. Las legendarias van aparte: únicas, con su ventaja, solo en el botín.
 */
import type { ArmaId } from '../core/armas';
import type { Item, ItemPerk } from '../core/model';
import type { Mats } from '../core/materials';

export type ArmaReal = Exclude<ArmaId, 'punos'>;
/** A qué va lo que no es golpe: todo a golpe, o la mitad a vida, crítico o Mente. */
export type Caracter = 'golpe' | 'vida' | 'critico' | 'mente';

export interface Hilo {
  arma: ArmaReal;
  da: Caracter;
  gold: number;
  hours: number;
  /** Sin materiales: el primero de su arma, que se sabe desde el principio. */
  mats?: Mats;
}

const hilos = <K extends string>(x: Record<K, Hilo>) => x;

export const HILOS = hilos({
  espada_soldado: { arma: 'espada', da: 'golpe', gold: 25, hours: 8 },
  espada_guardia: { arma: 'espada', da: 'vida', gold: 30, hours: 10, mats: { hierro: 2 } },
  espada_ropera: {
    arma: 'espada',
    da: 'critico',
    gold: 30,
    hours: 10,
    mats: { hierro: 1, cuero: 1 },
  },
  punal_contrabandista: { arma: 'punal', da: 'golpe', gold: 25, hours: 6 },
  punal_estilete: { arma: 'punal', da: 'critico', gold: 30, hours: 8, mats: { hierro: 2 } },
  punal_monte: { arma: 'punal', da: 'vida', gold: 25, hours: 8, mats: { hierro: 1, cuero: 1 } },
  hacha_guerra: { arma: 'hacha', da: 'golpe', gold: 30, hours: 10 },
  hacha_lenador: {
    arma: 'hacha',
    da: 'vida',
    gold: 35,
    hours: 10,
    mats: { madera: 2, hierro: 1 },
  },
  hacha_verdugo: { arma: 'hacha', da: 'critico', gold: 40, hours: 12, mats: { hierro: 3 } },
  maza_guerra: { arma: 'maza', da: 'golpe', gold: 30, hours: 10 },
  maza_sacristan: { arma: 'maza', da: 'mente', gold: 35, hours: 10, mats: { hierro: 3 } },
  maza_peregrino: {
    arma: 'maza',
    da: 'vida',
    gold: 35,
    hours: 10,
    mats: { hierro: 2, cuero: 1 },
  },
  arco_largo: { arma: 'arco', da: 'golpe', gold: 25, hours: 8 },
  arco_caza: { arma: 'arco', da: 'critico', gold: 35, hours: 10, mats: { madera: 2, cuero: 1 } },
  arco_montaraz: { arma: 'arco', da: 'vida', gold: 35, hours: 10, mats: { madera: 1, cuero: 2 } },
  baculo_fresno: { arma: 'baculo', da: 'golpe', gold: 30, hours: 10 },
  baculo_cristal: {
    arma: 'baculo',
    da: 'mente',
    gold: 40,
    hours: 14,
    mats: { cristal: 1, madera: 2 },
  },
  baculo_avellano: { arma: 'baculo', da: 'vida', gold: 35, hours: 10, mats: { madera: 3 } },
  varita_serbal: { arma: 'varita', da: 'golpe', gold: 30, hours: 10 },
  varita_cristal: {
    arma: 'varita',
    da: 'mente',
    gold: 40,
    hours: 14,
    mats: { cristal: 1, madera: 1 },
  },
  varita_hueso: {
    arma: 'varita',
    da: 'critico',
    gold: 40,
    hours: 12,
    mats: { madera: 1, hierbas: 2 },
  },
});

export type HiloId = keyof typeof HILOS;
export const HILO_IDS = Object.keys(HILOS) as HiloId[];
export const hilosDe = (a: ArmaReal) => HILO_IDS.filter((id) => HILOS[id].arma === a);

/** Las armas, en el orden en que se enseñan. */
export const ARMAS_REALES: readonly ArmaReal[] = [
  'espada',
  'punal',
  'hacha',
  'maza',
  'arco',
  'baculo',
  'varita',
];

const leyendas = <K extends string>(x: Record<K, { arma: ArmaReal; perk: ItemPerk }>) => x;

/** Las legendarias; su nombre, en `objetos.equipo.<id>`. */
export const LEYENDAS = leyendas({
  hoja_de_vadoverde: { arma: 'espada', perk: 'luck' },
  mandoble_de_hierronegro: { arma: 'espada', perk: 'guard' },
  la_ultima_palabra: { arma: 'punal', perk: 'ambush' },
  colmillo_de_vibora: { arma: 'punal', perk: 'luck' },
  partecumbres: { arma: 'hacha', perk: 'guard' },
  hacha_de_guerra_runica: { arma: 'hacha', perk: 'luck' },
  amen: { arma: 'maza', perk: 'ward' },
  la_penitente: { arma: 'maza', perk: 'guard' },
  arco_de_la_luna_vieja: { arma: 'arco', perk: 'ambush' },
  arco_de_los_dos_vientos: { arma: 'arco', perk: 'luck' },
  baculo_del_primer_invierno: { arma: 'baculo', perk: 'ward' },
  baculo_de_ceniza: { arma: 'baculo', perk: 'luck' },
  varita_de_la_abuela_tormenta: { arma: 'varita', perk: 'ward' },
  cetro_de_la_reina: { arma: 'varita', perk: 'guard' },
});
export type LeyendaId = keyof typeof LEYENDAS;
export const LEYENDA_IDS = Object.keys(LEYENDAS) as LeyendaId[];

/** Los puntos de un arma: los de golpe y los de su carácter. */
export function puntos(da: Caracter, rarity: number): { golpe: number; suyo: number } {
  const n = rarity + 1;
  if (da === 'golpe') return { golpe: n, suyo: 0 };
  return { golpe: Math.floor(n / 2), suyo: Math.ceil(n / 2) };
}

/** Los de una legendaria: con crítico, que es cuando sale su efecto entero (`vfx-leyendas.ts`). */
export const PUNTOS_LEYENDA = { golpe: 3, critico: 2 } as const;

/**
 * Lo que da un arma en la pelea (`core/ficha.ts`), en puntos: la mejora del taller (+N), a
 * turnos entre golpe y lo suyo (el crítico, la mitad cada vez: que no salgan demasiados). Una sin hilo (sin Beta, o una de antes sin convertir), por sus bonos.
 */
export function puntosArma(it: Pick<Item, 'hilo' | 'leyenda' | 'rarity' | 'bonus' | 'plus'>): {
  golpe: number;
  vida: number;
  critico: number;
  mente: number;
} {
  const da = it.leyenda ? 'critico' : it.hilo ? HILOS[it.hilo].da : 'golpe';
  const plus = it.plus ?? 0;
  const suyas = da === 'golpe' ? 0 : Math.floor(plus / 2);
  const out = { golpe: plus - suyas, vida: 0, critico: 0, mente: 0 };
  out[da] += da === 'critico' ? suyas / 2 : suyas;
  if (it.leyenda) {
    out.golpe += PUNTOS_LEYENDA.golpe;
    out.critico += PUNTOS_LEYENDA.critico;
    return out;
  }
  if (it.hilo) {
    const p = puntos(da, it.rarity ?? 0);
    out.golpe += p.golpe;
    out[da] += p.suyo;
    return out;
  }
  for (const [k, n] of Object.entries(it.bonus ?? {}))
    if (k === 'Supervivencia') out.vida += n / 2;
    else out.golpe += n;
  return out;
}
