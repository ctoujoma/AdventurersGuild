/**
 * Los rasgos en la pelea (solo en el motor nuevo, con Beta; catálogo cerrado en `docs/rasgos.md`).
 * Aquí, las cifras; lo que pasa en un momento (huir, levantarse, enfadarse…) lo hace
 * `core/fight.ts` con estas mismas cifras. Los segundos son los que ve el jugador.
 *
 * La unidad lleva sus rasgos (`FightUnit.rasgos`, de `heroUnit`): sin ellos, la pelea va igual que
 * siempre y no gasta tiradas de más, así las guardadas se repiten como fueron.
 */
import type { Quien } from './clases';
import type { ColorR3 } from './movimientos';
import type { Kin } from '../data/enemigos';
import type { TraitId } from './party';

export interface RasgoPelea {
  // Lo que cambia su ficha (se ve en ella).
  vida?: number;
  defensa?: number;
  /** Puntos de esquiva (0,1: 10 %); nunca baja de 0. */
  esquiva?: number;
  /** Lo que multiplica su golpe siempre. */
  golpe?: number;
  // En la pelea.
  /** Reflejo, en puntos: en todo, si su reacción es de un color o según a quién cubre. */
  reflejo?: number;
  color?: Partial<Record<ColorR3, number>>;
  quien?: Partial<Record<Quien, number>>;
  /** Sus golpes normales entran críticos esta parte de las veces. */
  critico?: number;
  /** Falla esto de más sus golpes normales. */
  falla?: number;
  /** Lo que multiplica su golpe contra una familia, y contra los jefes. */
  contra?: Partial<Record<Kin, number>>;
  jefe?: number;
  /** Lo que multiplica lo que le duran los agarres (morado) y los aturdimientos. */
  agarre?: number;
  aturde?: number;
  /** Lo que multiplica lo que le quitan veneno, sangrado y quemaduras; y solo las quemaduras. */
  verde?: number;
  quema?: number;
  /** … y lo que le duran (quitando lo mismo por segundo). */
  verdeDura?: number;
  /** Lo que multiplica las quemaduras que causa. */
  incendia?: number;
  /** Lo que multiplica las curas que recibe, y las curas y protecciones que da. */
  recibe?: number;
  cuida?: number;
  /** Su especial: recarga, aviso y lo que hace. */
  recarga?: number;
  aviso?: number;
  especial?: number;
  /** Lo que tarda en llegar a su sitio (cuerpo a cuerpo). */
  camino?: number;
  /** Lo que pesa al elegir blanco los enemigos (1, lo normal), y para una familia. */
  peso?: number;
  pesoDe?: Partial<Record<Kin, number>>;
  /** Defensa de más en los asaltos a la casa. */
  enCasa?: number;
}

export const RASGOS_PELEA: Readonly<Partial<Record<TraitId, RasgoPelea>>> = {
  // ---- Los de siempre.
  valiente: { color: { rojo: 0.15 }, agarre: 0.7 },
  cobarde: { quien: { el: 0.15, grupo: -0.15 } },
  leal: { quien: { grupo: 0.1 } },
  arrogante: { quien: { grupo: -0.1 } },
  supersticioso: { contra: { muerto: 0.85 } },
  tuerto: { color: { naranja: -0.15 }, critico: 0.05 },
  cojo: { esquiva: -0.2, camino: 1.3 },
  curtido: { verde: 0.7 },
  cortado: { peso: 0.7 },
  // ---- De nacimiento (rondas 1 a 3).
  protector: { quien: { grupo: 0.2 } },
  testarudo: { agarre: 0.6 },
  corpulento: { vida: 10, esquiva: -0.1 },
  piadoso: { recibe: 1.15, contra: { muerto: 1.1 } },
  remolon: { reflejo: -0.1 },
  manazas: { falla: 0.08 },
  enfermizo: { verdeDura: 1.3 },
  impulsivo: { recarga: 0.85, reflejo: -0.1 },
  sanguinario: { defensa: -2 },
  menudo: { esquiva: 0.06, vida: -8 },
  zurdo: { critico: 0.08, golpe: 0.95 },
  duro_oido: { aturde: 0.5, agarre: 0.5, color: { azul: -0.15 } },
  vista_cansada: { color: { naranja: 0.15, rojo: -0.15 } },
  perfeccionista: { especial: 1.2, aviso: 1.2 },
  compasivo: { cuida: 1.15 },
  piromano: { incendia: 1.25, quema: 1.25 },
  envidioso: { quien: { grupo: -0.1 } },
  // ---- Los que se ganan.
  matagigantes: { jefe: 1.1 },
  defensor: { enCasa: 2 },
  domador: { pesoDe: { bestia: 0.7 } },
  cripta: { contra: { muerto: 1.15 }, recibe: 0.9 },
  quemado: { quema: 0.5, vida: -5 },
  mordido: { contra: { bestia: 1.1 }, vida: -5 },
  pesadillas: { reflejo: -0.1 },
};

/** Los que pasan en un momento (`core/fight.ts`): segundos (`s`), partes de la vida y cifras. */
export const MOMENTO = {
  cobarde: { bajo: 0.2, s: 3 },
  codicioso: { golpe: 1.2, oro: 10, paga: 0.8 },
  // A cara o cruz al empezar, para toda la pelea: con el puntillo o con resaca.
  bebedor: { bien: 1.2, resaca: 0.8 },
  leal: { golpe: 1.2 },
  arrogante: { golpe: 1.15 },
  supersticioso: { s: 1 },
  velo: { s: 3, vida: 0.1 },
  protector: { s: 3, defensa: 3 },
  rencoroso: { golpe: 1.25 },
  herrero: { golpe: 1.1, recarga: 0.9 },
  calculador: { critico: 0.1 },
  asmatico: { s: 1 },
  aletargado: { s: 2 },
  /** Al bajar de media vida, cada enemigo que le alcanza va a por él esta parte de las veces. */
  quejica: { bajo: 0.5, peso: 2, cambia: 0.5 },
  solitario: { solo: 1.15, juntos: 0.9 },
  fanfarron: { s: 6, peso: 2.5, defensa: 3 },
  sanguinario: { vida: 0.05 },
  temerario: { bajo: 0.5, golpe: 1.2, defensa: -3 },
  compasivo: { bajo: 0.3, golpe: 0.85 },
  envidioso: { s: 6, golpe: 1.15 },
  superviviente: { bajo: 0.3, s: 5, defensa: 3 },
  hermano: { reflejo: 0.1 },
} as const;

/** Lo que suma (`vida`, `reflejo`…) o multiplica (`agarre`, `recarga`…) una cifra entre sus rasgos. */
type Suma = 'vida' | 'defensa' | 'esquiva' | 'reflejo' | 'critico' | 'falla' | 'enCasa';
type Mult = Exclude<keyof RasgoPelea, Suma | 'color' | 'quien' | 'contra' | 'pesoDe'>;

export const rasgoSuma = (ids: readonly TraitId[] | undefined, k: Suma): number =>
  ids ? ids.reduce((a, id) => a + (RASGOS_PELEA[id]?.[k] ?? 0), 0) : 0;

export const rasgoMult = (ids: readonly TraitId[] | undefined, k: Mult): number =>
  ids ? ids.reduce((a, id) => a * (RASGOS_PELEA[id]?.[k] ?? 1), 1) : 1;

/** Los que mueven algo en la pelea (los demás, a la unidad no le hacen falta). */
export const enPelea = (id: TraitId): boolean =>
  id in RASGOS_PELEA || id in MOMENTO || id === 'gafe' || id === 'afortunado' || id === 'paciente';
