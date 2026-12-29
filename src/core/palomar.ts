/**
 * El Palomar (`docs/palomar.md`): la torre donde vive todo lo que se juega con otros. No es una sala de
 * la cuadrícula: asoma por detrás de la taberna, siempre a la espalda de una escalera, y tiene su propio
 * estado (`GameState.palomar`). Desde el día 1 está en ruinas; se puede reparar cuando se han tenido
 * a la vez cuatro héroes de nivel 15, y repararla enciende lo online. Todo va con Beta: sin Beta no se
 * puede tocar, pero lo hecho se queda.
 */
import { LEVEL_MAX, PALOMAR_COSTE, PALOMAR_HEROES } from './balance';
import type { Building, GameState } from './model';
import { isBeta } from './motor/beta';
import { shafts } from './rooms';
import { t } from '../textos';

export interface PalomarState {
  /** 0, en ruinas; 1, los nidos; 2, con la posta; 3, con la mesa. */
  nivel: number;
  /** Ha tenido los héroes que pide: se puede reparar aunque luego falte alguno. */
  abierto?: true;
  /** La escalera detrás de la que la ha puesto el jugador (si no, la que toque: `escaleraPalomar`). */
  at?: number;
  /** Con los postigos cerrados: desconectado, sin perder nada. */
  cerrado?: true;
  /** Su paloma, si la ha pintado: una letra por zona (`ZONAS`), de `TINTES`. */
  paloma?: string;
  /** El día en que se sirvió la última ronda de un amigo (`core/regalo.ts`). */
  ronda?: number;
}

/** Las zonas de una paloma, en el orden de sus letras, y los colores que hay (los tonos, en `aves.ts`). */
export const ZONAS = ['cuerpo', 'cuello', 'alas', 'lazo'] as const;
export type Zona = (typeof ZONAS)[number];
export const TINTES = ['b', 'g', 'p', 'n', 'c', 'm', 'r', 's', 'o', 'v', 'a', 'u'] as const;
export type Tinte = (typeof TINTES)[number];
/** Desde qué nivel se puede pintar. */
export const PINTA_DESDE = 2;
export const esPaloma = (x: unknown): x is string =>
  typeof x === 'string' &&
  x.length === ZONAS.length &&
  [...x].every((c) => (TINTES as readonly string[]).includes(c));

export const PALOMAR_MAX = PALOMAR_COSTE.length;

const RUINAS: PalomarState = { nivel: 0 };
export const palomarDe = (s: GameState): PalomarState => s.palomar ?? RUINAS;

/** El nivel que cuenta: sin Beta, ninguno. */
export const nivelPalomar = (s: GameState): number => (isBeta() ? palomarDe(s).nivel : 0);

/** ¿Está encendido lo online? Con la torre reparada y los postigos abiertos. */
export const palomarOnline = (s: GameState): boolean =>
  nivelPalomar(s) > 0 && !palomarDe(s).cerrado;

/** Los héroes que ya valen para repararla. */
export const heroesPalomar = (s: GameState): number =>
  s.heroes.filter((h) => h.lvl >= LEVEL_MAX && h.status !== 'muerto').length;

/** Se puede reparar: tiene los héroes o los tuvo. */
export const palomarAbierto = (s: GameState): boolean =>
  !!palomarDe(s).abierto || palomarDe(s).nivel > 0 || heroesPalomar(s) >= PALOMAR_HEROES;

/** Apunta que ya se puede reparar en cuanto se juntan los héroes (con Beta; si no cambia, el mismo). */
export const abrePalomar = (s: GameState): GameState =>
  isBeta() && !palomarDe(s).abierto && heroesPalomar(s) >= PALOMAR_HEROES
    ? { ...s, palomar: { ...palomarDe(s), abierto: true } }
    : s;

/** Lo que cuesta el siguiente nivel (el primero, repararla); null si no hay más. */
export const costePalomar = (s: GameState): number | null =>
  PALOMAR_COSTE[palomarDe(s).nivel] ?? null;

/** Por qué no se puede reparar o mejorar ahora; null si se puede. */
export function palomarVeto(s: GameState): string | null {
  const coste = costePalomar(s);
  if (!isBeta() || coste === null) return t('palomar.veto.al_maximo');
  if (!palomarAbierto(s))
    return t('palomar.veto.heroes', {
      n: PALOMAR_HEROES,
      nivel: LEVEL_MAX,
      llevas: heroesPalomar(s),
    });
  if (s.gold < coste) return t('partida.error.faltan', { n: coste - s.gold });
  return null;
}

/** La planta a la que llega cada escalera (la del último rellano). */
const cima = (b: Building, at: number) =>
  Math.max(...b.stairs.filter((x) => x.at === at).map((x) => x.floor + 1));

/**
 * La escalera detrás de la que va: la que eligió el jugador, mientras siga ahí; si no, la más alta que
 * no tenga al vigía al lado (la de más a la izquierda, si empatan). Sin escaleras, null.
 */
export function escaleraPalomar(b: Building, elegida?: number): number | null {
  const todas = shafts(b);
  if (elegida !== undefined && todas.includes(elegida)) return elegida;
  const vigia = b.rooms.find((r) => r.type === 'torre');
  const pegada = (at: number) => !!vigia && (at === vigia.col || at === vigia.col + vigia.w);
  const orden = [...todas].sort(
    (x, y) => Number(pegada(x)) - Number(pegada(y)) || cima(b, y) - cima(b, x) || x - y,
  );
  return orden[0] ?? null;
}

/** Se puede mover a la escalera `at` (hay que tenerla y no estar ya en ella). */
export const puedeMoverPalomar = (s: GameState, at: number): boolean =>
  isBeta() &&
  shafts(s.building).includes(at) &&
  escaleraPalomar(s.building, palomarDe(s).at) !== at;

/** Un amigo en su nido: quién es y si está jugando ahora. */
export interface AmigoPalomar {
  id: string;
  nombre: string;
  aqui: boolean;
  /** Cómo ha pintado su paloma y el escudo de su taberna (color y símbolo), si se saben. */
  paloma?: string;
  escudo?: readonly [string, string];
  /** Tienen un reto pendiente: hay una carta en su nido. */
  carta?: boolean;
}
/** Los recados en el aire: a quién se ha retado y aún no ha contestado, y quién le reta a él. */
export interface Recados {
  van: readonly string[];
  llega: string | null;
  /** Lo que lleva la suya (o Migas) no es una carta: es un regalo. */
  carga?: 'barril' | 'paquete';
}
/** Lo que la escena sabe de la torre. */
export interface PalomarScene {
  /** 0, en ruinas; de 1 a 3, sus alturas. */
  nivel: number;
  /** La escalera a cuya espalda va (null: no hay ninguna y no se ve). */
  at: number | null;
  /** Con los postigos echados (desconectada). */
  cerrado: boolean;
  /** Los amigos (los pone la interfaz: el núcleo no sabe de lo online) y si hay conexión. */
  amigos?: readonly AmigoPalomar[];
  conectado?: boolean;
  /** Hay algo que recoger de las visitas: la cesta de la polea, llena. */
  cesta?: boolean;
  /** Y dentro hay un barril. */
  barril?: boolean;
  recados?: Recados;
  /** Hay gaceta sin leer: Carbón espera con ella en la posta. */
  gaceta?: boolean;
  /** La suya, si la ha pintado. */
  paloma?: string;
}
export function palomarScene(s: GameState): PalomarScene {
  const p = palomarDe(s);
  return {
    nivel: p.nivel,
    at: escaleraPalomar(s.building, p.at),
    cerrado: !!p.cerrado,
    ...(p.paloma ? { paloma: p.paloma } : {}),
  };
}
