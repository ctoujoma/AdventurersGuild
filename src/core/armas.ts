/**
 * Las armas de los héroes (rumbo nuevo del combate, «Armas» en `docs/combate-rumbo.md`; solo con
 * Beta: la v1 no las conoce). El arma decide el golpe normal (alcance, ritmo, golpe y atributo) y la
 * línea; la clase, qué armas puede llevar. Nadie va sin arma al llegar: cada uno trae una básica de
 * serie, sin bonos (no es un objeto: ni se vende ni ocupa sitio). Si se la quitan, a puñetazos.
 *
 * - **Triángulo:** pesadas > ligeras > mágicas > pesadas, solo en el golpe normal y en los dos
 *   sentidos (`ventaja`). El tipo de cada enemigo, en su ficha (`tipoDe`, `data/enemigos.ts`).
 * - **«Va con» (`VA_CON`):** con su arma, la habilidad hace un 20 % más o recarga un 20 % antes; sin
 *   ella funciona igual.
 */
import type { AtaqueId, RespuestaId } from './clases';
import type { Item } from './model';
import type { ClassId } from './party';
import { hashString } from './rng';

export type ArmaId = 'espada' | 'punal' | 'hacha' | 'maza' | 'arco' | 'baculo' | 'varita' | 'punos';
export type TipoArma = 'pesada' | 'ligera' | 'magica';

export interface ArmaDef {
  /** Sin tipo (los puños), ni ventaja ni desventaja. */
  tipo?: TipoArma;
  /** De lejos: va a la segunda línea y pega desde allí. */
  lejos?: boolean;
  /** Ocupa las dos manos: con ella, el escudo no cuenta. */
  dos?: boolean;
  /** Segundos entre golpes con Destreza 5 (en el reloj de la ficha: ×1,84 en la pelea). */
  every: number;
  /** Lo que multiplica el golpe normal (los especiales, no). */
  golpe: number;
  /** Con qué se pega: pesos de Fuerza, Destreza y Mente; con varios, el que más dé. */
  attr: readonly (readonly [number, number, number])[];
}

/** En la pelea, un golpe cada 2,3 s la espada y el arco; 1,8 el puñal; 2,7 las pesadas; 3,1 el báculo; 2 la varita. */
export const ARMAS: Readonly<Record<ArmaId, ArmaDef>> = {
  espada: { tipo: 'ligera', every: 1.25, golpe: 1, attr: [[1, 0, 0]] },
  punal: { tipo: 'ligera', every: 0.98, golpe: 0.75, attr: [[0.5, 0.3, 0]] },
  hacha: { tipo: 'pesada', every: 1.47, golpe: 1.2, attr: [[1, 0, 0]] },
  // Con la Fuerza o, si da más, a medias con la Mente (el clérigo).
  maza: {
    tipo: 'pesada',
    every: 1.47,
    golpe: 1.2,
    attr: [
      [1, 0, 0],
      [0.5, 0, 0.5],
    ],
  },
  arco: { tipo: 'ligera', lejos: true, dos: true, every: 1.25, golpe: 0.9, attr: [[0.5, 0.3, 0]] },
  baculo: { tipo: 'magica', lejos: true, dos: true, every: 1.68, golpe: 1.2, attr: [[0, 0, 1]] },
  varita: { tipo: 'magica', lejos: true, every: 1.09, golpe: 0.75, attr: [[0, 0, 1]] },
  punos: { every: 1.25, golpe: 0.5, attr: [[1, 0, 0]] },
};

/** Las armas de cada clase (solo estas; la primera, la de siempre). */
export const ARMAS_DE: Readonly<Record<ClassId, readonly ArmaId[]>> = {
  guerrero: ['espada', 'hacha', 'maza'],
  picaro: ['punal', 'espada'],
  mago: ['baculo', 'varita'],
  clerigo: ['maza', 'baculo'],
  explorador: ['arco'],
};

/** De serie: guerrero y pícaro, la suya de siempre; quien tiene dos estilos, uno al azar. */
const SERIE: Readonly<Record<ClassId, readonly ArmaId[]>> = {
  ...ARMAS_DE,
  guerrero: ['espada'],
  picaro: ['punal'],
};

/** Lo que hace falta de un héroe para saber con qué pega. */
export interface ConArma {
  id?: string;
  cls: ClassId;
  /** Su arma de serie, si se quiere otra que la suya (el Campo de pruebas y las pruebas). */
  serie?: ArmaId;
  /** Se la han quitado: sin otra puesta, a puñetazos. */
  sinArma?: boolean;
}

/** El arma básica con que llegó (sale de su id: siempre la misma, también en las partidas de antes). */
export function serieDe(h: ConArma): ArmaId {
  if (h.serie) return h.serie;
  const xs = SERIE[h.cls];
  return xs.length < 2 || !h.id ? xs[0]! : xs[hashString(`arma-${h.id}`) % xs.length]!;
}

/** Los báculos que hasta ahora eran varitas (los guardados no llevan `arma`; se saben por su nombre). */
const BACULOS = [
  'objetos.equipo.vara_de_avellano.nombre',
  'objetos.equipo.baculo_de_ceniza.nombre',
];

/** Qué arma es un objeto (nada, si no es un arma). */
export function armaDeObjeto(it: Pick<Item, 'arma' | 'icon' | 'name'> | undefined): ArmaId | null {
  if (!it) return null;
  if (it.arma) return it.arma;
  if (it.icon === 'espada' || it.icon === 'hacha') return it.icon;
  if (it.icon !== 'varita') return null;
  return typeof it.name !== 'string' && BACULOS.includes(it.name.k) ? 'baculo' : 'varita';
}

/** Si esa clase puede llevar ese objeto (lo que no es un arma, siempre). */
export function leVale(cls: ClassId, it: Pick<Item, 'arma' | 'icon' | 'name'>): boolean {
  const a = armaDeObjeto(it);
  return !a || ARMAS_DE[cls].includes(a);
}

/** Con qué pega: el arma que lleva puesta si es de las suyas; si no, la de serie (o los puños). */
export function armaDe(
  h: ConArma,
  puesta?: Pick<Item, 'arma' | 'icon' | 'name'>,
): { arma: ArmaId; puesta: boolean } {
  const a = armaDeObjeto(puesta);
  if (a && ARMAS_DE[h.cls].includes(a)) return { arma: a, puesta: true };
  return { arma: h.sinArma ? 'punos' : serieDe(h), puesta: false };
}

// ---------- El triángulo ----------

const GANA: Readonly<Record<TipoArma, TipoArma>> = {
  pesada: 'ligera',
  ligera: 'magica',
  magica: 'pesada',
};
/** Lo que multiplica el golpe normal a favor y en contra (por revisar al medir el equilibrio). */
export const VENTAJA = { favor: 1.2, contra: 0.9 } as const;
/** Lo mismo en tantos por ciento, para contarlo. */
export const VENTAJA_PCT = {
  favor: Math.round(100 * (VENTAJA.favor - 1)),
  contra: Math.round(100 * (1 - VENTAJA.contra)),
};

/** El tipo que gana a ese. */
export const ganaA = (x: TipoArma): TipoArma =>
  (Object.keys(GANA) as TipoArma[]).find((k) => GANA[k] === x)!;

export function ventaja(de: TipoArma | undefined, a: TipoArma | undefined): number {
  if (!de || !a) return 1;
  return GANA[de] === a ? VENTAJA.favor : GANA[a] === de ? VENTAJA.contra : 1;
}

// ---------- «Va con» ----------

/** Con su arma: lo que hace (`cifra`) o lo que recarga. */
export const CON_ARMA = { cifra: 1.2, recarga: 0.8 } as const;

export interface VaCon {
  con: readonly (ArmaId | 'escudo')[];
  da: 'cifra' | 'recarga';
}

const cifra = (...con: VaCon['con'][number][]): VaCon => ({ con, da: 'cifra' });
const recarga = (...con: VaCon['con'][number][]): VaCon => ({ con, da: 'recarga' });

/** Carta a carta (aprobado el 24 de diciembre); las que no están no van con ninguna. */
export const VA_CON: Readonly<Partial<Record<AtaqueId | RespuestaId, VaCon>>> = {
  golpe_brutal: cifra('hacha', 'maza'),
  tajo: cifra('espada'),
  desgarro: cifra('hacha'),
  provocar: recarga('escudo'),
  arremeter: recarga('espada'),
  interponerse: recarga('escudo'),
  desviar: recarga('escudo'),
  muro: recarga('escudo'),
  // (La Embestida ya aturde más con escudo: `stunEscudo`.)
  punalada: cifra('punal'),
  hoja_veneno: cifra('punal'),
  cuchillo: recarga('punal'),
  golpe_bajo: recarga('espada'),
  danza: cifra('espada'),
  al_vuelo: recarga('punal'),
  rayo: cifra('varita'),
  escarcha: recarga('varita'),
  parpadeo: recarga('varita'),
  contrahechizo: recarga('varita'),
  bola: cifra('baculo'),
  plaga: cifra('baculo'),
  barrera: recarga('baculo'),
  escudo_arcano: recarga('baculo'),
  disipar: recarga('baculo'),
  muro_llamas: recarga('baculo'),
  castigo: cifra('maza'),
  silencio: recarga('maza'),
  curar: recarga('baculo'),
  bendicion: recarga('baculo'),
  lanza_luz: cifra('baculo'),
  luz_sagrada: recarga('baculo'),
  atadura: recarga('baculo'),
  levantar: recarga('baculo'),
  liberar: recarga('baculo'),
  escudo_fe: recarga('escudo'),
  disparo_apuntado: cifra('arco'),
  lluvia: cifra('arco'),
  flecha_fuego: cifra('arco'),
  tiro_certero: recarga('arco'),
};

/** Si esa habilidad va con lo que lleva. */
export function vaCon(id: AtaqueId | RespuestaId, arma: ArmaId, escudo: boolean): boolean {
  const v = VA_CON[id];
  return !!v && v.con.some((c) => (c === 'escudo' ? escudo : c === arma));
}
