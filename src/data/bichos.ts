/**
 * Los enemigos de los encargos corrientes: cada amenaza de `encargos.yaml` lleva aquí el suyo, para
 * que salga en la pelea lo que dice el texto (usuario, 30 de diciembre). Antes se buscaban palabras
 * sueltas y un «celoso» daba osos.
 */
import type { QuestType } from '../core/model';
import type { BossKind } from './bosses';
import type { FoeId } from './enemigos';
import type { FoeKind } from './journey';

export type BichoId =
  | 'lobos'
  | 'lobo_grande'
  | 'jabali'
  | 'oso'
  | 'osos'
  | 'oso_pardo'
  | 'lobo_enorme'
  | 'huargos'
  | 'trol'
  | 'culebra'
  | 'rata'
  | 'ratas'
  | 'aranas'
  | 'limos'
  | 'murcielagos'
  | 'avispas'
  | 'trasgos'
  | 'saqueadores'
  | 'contrabandistas'
  | 'esqueletos'
  | 'ahogados'
  | 'espectro';

export interface Bicho {
  /** Su familia (`FoeKind`). */
  kind: FoeKind;
  /** Con qué golpes pelea en el motor: los de su sitio en las expediciones (`data/rivales.ts`). */
  engine: BossKind;
  /** Su ficha de pelea (`data/enemigos.ts`). */
  foe: FoeId;
  /** Cuántos salen: de … a … */
  n: readonly [number, number];
}

const bicho = (
  kind: FoeKind,
  engine: BossKind,
  foe: FoeId,
  min: number,
  max: number = min,
): Bicho => ({ kind, engine, foe, n: [min, max] });

export const BICHOS: Readonly<Record<BichoId, Bicho>> = {
  lobos: bicho('bestia', 'bestia', 'lobos', 2, 3),
  // (Uno normal: el enorme se parece demasiado al jefe de Hondogrís.)
  lobo_grande: bicho('bestia', 'bestia', 'lobos', 1),
  jabali: bicho('bestia', 'jabali', 'jabali_monte', 1),
  oso: bicho('bestia', 'bestia', 'oso', 1),
  // (Dos: con más, en el móvil se salen de la escena.)
  osos: bicho('bestia', 'bestia', 'oso', 2),
  oso_pardo: bicho('bestia', 'bestia', 'oso_pardo', 1),
  lobo_enorme: bicho('bestia', 'bestia', 'lobo_enorme', 1),
  huargos: bicho('bestia', 'bestia', 'lobos_grises', 2),
  trol: bicho('grande', 'jabali', 'trol', 1),
  culebra: bicho('alimana', 'sierpe', 'culebra', 1),
  rata: bicho('alimana', 'bestia', 'ratas', 1),
  ratas: bicho('alimana', 'bestia', 'ratas', 3),
  // Sin ficha propia (no salen en las expediciones): pelean como la culebra, como siempre.
  aranas: bicho('alimana', 'sierpe', 'culebra', 3),
  limos: bicho('alimana', 'sierpe', 'culebra', 3),
  murcielagos: bicho('alimana', 'bestia', 'murcielagos', 3),
  avispas: bicho('alimana', 'sierpe', 'avispas', 3),
  trasgos: bicho('trasgo', 'bestia', 'trasgos', 2, 3),
  saqueadores: bicho('bandido', 'bestia', 'saqueadores', 2, 3),
  contrabandistas: bicho('bandido', 'bestia', 'contrabandistas', 2, 3),
  esqueletos: bicho('muerto', 'ahogado', 'esqueletos', 2, 3),
  ahogados: bicho('muerto', 'ahogado', 'ahogado_suelto', 2, 3),
  // Sin dibujo todavía: con el de los esqueletos.
  espectro: bicho('muerto', 'ahogado', 'esqueletos', 2, 3),
};

/**
 * El de cada amenaza, en el orden de `encargos.plantillas.<tipo>.amenazas`. `null`: no es alguien
 * (unas trampas, gases…); si aun así se pelea, sale lo propio del tipo.
 */
export const AMENAZA_BICHO: Readonly<Record<QuestType, readonly (BichoId | null)[]>> = {
  Cazar: [
    'lobo_enorme',
    'oso',
    'jabali',
    'lobos',
    'lobo_grande',
    'trol',
    'oso_pardo',
    'huargos',
    'culebra',
  ],
  Escoltar: [
    'saqueadores',
    'saqueadores',
    'saqueadores',
    'trasgos',
    'saqueadores',
    'trasgos',
    'saqueadores',
    'saqueadores',
  ],
  Explorar: [
    'aranas',
    'limos',
    'espectro',
    'esqueletos',
    'murcielagos',
    'saqueadores',
    null,
    'esqueletos',
  ],
  Recuperar: [
    'saqueadores',
    null,
    'lobos',
    null,
    'saqueadores',
    'osos',
    'contrabandistas',
    'ratas',
  ],
  Investigar: [
    'espectro',
    'saqueadores',
    'espectro',
    'espectro',
    'saqueadores',
    'trasgos',
    'saqueadores',
    'espectro',
  ],
  Limpiar: ['rata', 'limos', 'trasgos', 'limos', 'avispas', 'esqueletos', 'murcielagos', 'trasgos'],
};

/** Los textos que dicen contra qué se pelea sin nombrar la amenaza (por su clave en la plantilla). */
export const TEXTO_BICHO: Readonly<Partial<Record<QuestType, Readonly<Record<string, BichoId>>>>> =
  {
    // «Huellas del tamaño de un escudo».
    Cazar: { 'textos.4': 'oso' },
    // «Tiene un huésped muerto».
    Investigar: { 'textos.1': 'espectro' },
    Limpiar: {
      // «Son ratas, pero grandes. Muy grandes. Bueno, una.»
      'historias.0.1': 'rata',
      // «El difunto guardaba cosas de alquimia».
      'historias.1.1': 'limos',
      // «Los muertos del cementerio no se están quietos».
      'historias.4.1': 'esqueletos',
    },
  };

/**
 * Lo propio de cada familia cuando solo se sabe esa: `agua`, si hay agua de por medio (ahogados y
 * contrabandistas). De las alimañas, unas u otras (por la semilla del viaje).
 */
export const FAMILIA_BICHO: Readonly<
  Record<FoeKind, { seco: readonly BichoId[]; agua?: readonly BichoId[] }>
> = {
  bestia: { seco: ['lobos'] },
  trasgo: { seco: ['trasgos'] },
  grande: { seco: ['trol'] },
  bandido: { seco: ['saqueadores'], agua: ['contrabandistas'] },
  muerto: { seco: ['esqueletos'], agua: ['ahogados'] },
  alimana: { seco: ['ratas', 'aranas', 'limos'] },
};
