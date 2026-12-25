/**
 * Las revanchas de los jefes (usuario, 25 de diciembre; `docs/combate-rumbo.md`): el jefe vuelve más
 * fuerte, más grande y con un golpe más, el suyo. Aquí, cuál es el de cada uno y sus cifras; lo que
 * hacen, en `core/combat.ts` (`golpeRevancha`). La maqueta de los siete, en `tools/revanchas.ts`.
 */
import { RANKS, rankIndex, romano } from './balance';
import { isBeta } from './motor/beta';
import type { BossKind } from '../data/bosses';
import type { LeyendaId } from '../data/hilos';
import type { MoveId, MoveUse } from './movimientos';

/** El golpe nuevo de cada jefe. */
export const GOLPE_REVANCHA: Readonly<Record<BossKind, MoveUse>> = {
  bestia: { id: 'espalda' },
  archivero: { id: 'calla' },
  ahogado: { id: 'remolino' },
  sierpe: { id: 'engulle' },
  jabali: { id: 'piara' },
  reina: { id: 'hilos' },
  dragona: { id: 'hielo' },
};

/** El primer rango en que vuelven más fuertes. */
const DESDE = RANKS.findIndex((r) => r.id === 'platino');
/**
 * La vez que toca con esa fama (usuario, 25 dic): cada rango desde Platino sube a todos los jefes de
 * versión. 0, como en su historia; 1, «(II)»; 2, «(III)», en Mitril; 3, «(IV)», en Leyenda.
 */
export const vezDe = (rep: number): number =>
  isBeta() ? Math.max(0, rankIndex(rep) - DESDE + 1) : 0;
/** «II», «III»…: cómo se llama esa versión ('' en la de su historia). */
export const versionDe = (vez = 0): string => (vez ? romano(vez + 1) : '');

/** Las dos legendarias entre las que se elige al ganarle la primera revancha (usuario, 25 dic). */
export const LEYENDAS_REVANCHA: Readonly<Record<BossKind, readonly [LeyendaId, LeyendaId]>> = {
  bestia: ['arco_de_la_luna_vieja', 'partecumbres'],
  archivero: ['la_ultima_palabra', 'amen'],
  ahogado: ['la_penitente', 'arco_de_los_dos_vientos'],
  sierpe: ['colmillo_de_vibora', 'hacha_de_guerra_runica'],
  jabali: ['baculo_de_ceniza', 'mandoble_de_hierronegro'],
  reina: ['varita_de_la_abuela_tormenta', 'hoja_de_vadoverde'],
  dragona: ['baculo_del_primer_invierno', 'cetro_de_la_reina'],
};
/** Con ellas, esta parte del oro y la fama del final de su historia. */
export const PARTE_REVANCHA = 0.5;
/** La historia del Archivero no da ni oro ni fama: se cuenta esto (entre la bestia y el Rey). */
export const HISTORIA_ARCHIVERO = { gold: 380, rep: 16 } as const;
/** Días entre una carta de revancha y la siguiente. */
export const REVANCHA_CADA = 3;

/** Lo que crece su dibujo. */
export const CRECE = 1.2;

/** Lo que multiplica su fuerza, por la vez (`vezDe`: Platino, Mitril y Leyenda). */
export const FUERZA_REVANCHA = [1.3, 1.45, 1.6] as const;

/**
 * Las cifras de cada golpe, en segundos **de verdad** desde que lo suelta. Las fuerzas, en partes de
 * lo que pega el golpe (`power`).
 */
export const REVANCHA = {
  /** Cae detrás, pega, repite más flojo y vuelve de otro salto. */
  espalda: { otra: 0.95, floja: 0.45, vuelve: 1.75 },
  /** El mazazo: la onda llega a cada uno algo después que al anterior y calla `s`. */
  calla: { llega: 0.2, cada: 0.14, s: 4 },
  /** Lo que tienen delante a los de atrás, y cuándo les cae el golpe de los de delante. */
  remolino: { s: 2.6, quieto: 1, golpe: 1.4 },
  /** Muerde al tragado cada tanto (`flojo`, de su golpe) y lo escupe al perder esa parte de su vida. */
  engulle: { cada: 0.8, flojo: 0.08, vida: 0.05, max: 6 },
  /** Tres jabatos: cuándo pasan por los de delante y por los de atrás. */
  piara: { delante: 1, detras: 1.25, cada: 0.3 },
  /** Cuándo pega a los suyos el hechizado, y lo que le dura. */
  hilos: { golpes: [1.05, 2.15], s: 2.9 },
  /** El bloque: su vida (parte de la de ella), cuándo se vuelven los de «Auto» y cuándo se funde solo. */
  hielo: { vida: 0.035, auto: 1.8, max: 8 },
} as const;

/** Los que no hacen nada si solo queda uno en pie: se quedaría sin nadie que le ayude. */
export const PIDE_DOS: ReadonlySet<MoveId> = new Set<MoveId>(['engulle', 'hilos', 'hielo']);
