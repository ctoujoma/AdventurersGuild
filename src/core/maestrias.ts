/**
 * Las maestrías de arma (solo con Beta; usuario, 25 dic, «Maestrías de arma» en
 * `docs/combate-rumbo.md`). Cada rama tiene las de las armas que van con ella (`MAESTRIAS`, en `core/arboles.ts`), con dos
 * nodos por arma que se investigan en El Roble (`core/arboles.ts`):
 *
 * - **Manejo** (nivel 8): el golpe normal pega más y sale más seguido (`MANEJO`). El de un arma que
 *   está en las dos ramas se investiga una vez.
 * - **Efecto propio** (nivel 15): cada tantos golpes, algo más (`EFECTOS`). Si el arma se repite, uno
 *   distinto en cada rama.
 *
 * Se ponen solas: vale la del arma que lleva, si es de su rama. Con otra, pelea como sin maestría.
 */
import type { ArmaReal } from '../data/hilos';
import { armaDe, type ArmaId, type ConArma } from './armas';
import { ARBOLES, puede, type ArbolState, type Nodo, type RamaId } from './arboles';
import type { Gear } from './gear';

/** El manejo: lo que multiplica el golpe normal y los segundos entre golpes. */
export const MANEJO = { golpe: 1.1, ritmo: 0.9 } as const;

export type EfectoId =
  | 'contraataque'
  | 'aturde'
  | 'rompe'
  | 'sangra'
  | 'doble'
  | 'veneno'
  | 'brasa'
  | 'rebote'
  | 'cura'
  | 'deslumbra'
  | 'medido'
  | 'marca';

export interface Efecto {
  /** Salta uno de cada tantos golpes suyos (el contraataque, de los que recibe cuerpo a cuerpo). */
  cada: number;
  /** Lo que pega o cura (veces su golpe normal). */
  golpe?: number;
  /** Lo que dura (s, en el reloj de la pelea). */
  s?: number;
}

/**
 * Medidos para que valgan parecido (nivel 8, 700 peleas por caso): con el manejo, de 8 a 13 puntos
 * más de victorias para el trío.
 */
export const EFECTOS: Readonly<Record<EfectoId, Efecto>> = {
  /** Devuelve el golpe. */
  contraataque: { cada: 3, golpe: 1.3 },
  aturde: { cada: 4, s: 0.6 },
  /** Le deja sin defensa un rato. */
  rompe: { cada: 3, s: 3 },
  /** Sangre, veneno y fuego: sin defensa que los pare. */
  sangra: { cada: 3, golpe: 1.8, s: 4 },
  veneno: { cada: 3, golpe: 4, s: 6 },
  brasa: { cada: 3, golpe: 4, s: 4 },
  /** El segundo puñal. */
  doble: { cada: 3, golpe: 0.6 },
  /** Salta a otro enemigo; si solo hay uno, le da otra vez con la mitad. */
  rebote: { cada: 3, golpe: 1 },
  /** Al más tocado de los suyos. */
  cura: { cada: 4, golpe: 0.35 },
  /** Falla más (como con la Luz sagrada). */
  deslumbra: { cada: 4, s: 3 },
  /** Crítico: el primero y luego uno de cada cuatro. */
  medido: { cada: 4 },
  /** Recibe más de todos (como con el Tiro certero). */
  marca: { cada: 4, s: 3 },
};

/** Lo que hacen las maestrías que tiene un héroe con el arma que lleva. */
export interface Maestria {
  arma: ArmaId;
  /** Su rama tiene maestría de esa arma. */
  suya: boolean;
  /** Los dos nodos de su rama para esa arma, y si ya los tiene. */
  manejo?: { n: Nodo; tiene: boolean };
  efecto?: { n: Nodo & { k: 'maestria' }; tiene: boolean };
}

/** La maestría de un héroe con esa arma (`puesta`; sin decir nada, la suya). */
export function maestriaDe(
  h: ConArma & { lvl: number; kit?: { rama?: RamaId } },
  puesta?: Gear['arma'],
  st?: ArbolState,
): Maestria {
  const { arma } = armaDe(h, puesta);
  const rama = h.kit?.rama;
  const suyos = ARBOLES[h.cls].filter(
    (n): n is Nodo & { k: 'maestria' } =>
      n.k === 'maestria' && !!rama && n.rama === rama && n.arma === arma,
  );
  const q = { cls: h.cls, lvl: h.lvl, ...(rama ? { rama } : {}) };
  // Con todo abierto (el grupo de prueba del Campo y los duelos igualados), sin maestrías, como las mejoras.
  const de = (n: Nodo & { k: 'maestria' }) => ({
    n,
    tiene: !st?.libre && puede(n, q, st),
  });
  const manejo = suyos.find((n) => !n.efecto);
  const efecto = suyos.find((n) => n.efecto);
  return {
    arma,
    suya: suyos.length > 0,
    ...(manejo ? { manejo: de(manejo) } : {}),
    ...(efecto ? { efecto: de(efecto) } : {}),
  };
}

/** Las armas con maestría en una rama. */
export const armasDeRama = (r: RamaId): ArmaReal[] =>
  Object.values(ARBOLES)
    .flat()
    .flatMap((n) => (n.k === 'maestria' && n.rama === r && !n.efecto ? [n.arma] : []));
