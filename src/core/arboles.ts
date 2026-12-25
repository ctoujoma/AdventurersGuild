/**
 * Los árboles de habilidades (R3, parte 4d; `docs/combate-rumbo.md`, partes 3 y 3b y el bloque de
 * 4d): uno por clase, con un **nodo inicial** común (su pasiva, su especial y su reacción de
 * salida) y **dos ramas**, que son las subclases. Un héroe va por una rama a la vez (se elige al
 * nivel 5 y se cambia libre fuera de la pelea) y lleva lo que tenga de ella o del nodo inicial.
 *
 * Cada nodo dice lo que pide (`requisitos`): el nivel del héroe, que la sala lo haya investigado
 * para la clase y, en los secretos, un pergamino (como un plano: quita el «?» y deja investigarlo).
 * Una vía nueva de abrirlos será un requisito más, sin tocar el árbol ni el panel.
 *
 * Niveles (aprobados el 21 de diciembre): 1, el inicial; 5, la rama y sus dos primeros; 8, el
 * segundo especial de la rama; 10, la mejora; 12, las reacciones altas; 15, una segunda ranura de
 * especial (`SEGUNDO_ESPECIAL`) y el nodo del 15.
 *
 * Lo investigado y los pergaminos encontrados se guardan en la partida (`GameState.arbol`); los
 * llena la sala del árbol (`docs/sala-arbol.md`). Sin sala, cada héroe lleva solo el nodo inicial
 * (decidido: sin parches intermedios).
 *
 * **Umbrales (4d-1b):** el nivel de un nodo es su umbral, y puede haber varios por umbral. Tres
 * preguntas: si el gremio lo **ve** (`vista`: un héroe de la clase ha llegado a ese nivel alguna
 * vez, `alcanzado`, y tiene su pergamino si es secreto); si la sala lo puede **investigar**
 * (`investigable`), y si un héroe lo puede **llevar** (`puede`: investigado, de su rama y con
 * **su propio** nivel).
 */
import type { AtaqueId, PasivaId, RespuestaId } from './clases';
import type { ArmaReal } from '../data/hilos';
import type { EfectoId } from './maestrias';
import type { ClassId } from './party';

export type RamaId =
  | 'muralla'
  | 'rompedor'
  | 'sombra'
  | 'ponzona'
  | 'elementos'
  | 'arcano'
  | 'sanador'
  | 'inquisidor'
  | 'arquero'
  | 'trampero';

/** Lo que pide un nodo para llevarlo. */
export type Requisito =
  { k: 'nivel'; n: number } | { k: 'investigado' } | { k: 'pergamino'; id: string };

/** Lo que hay en un nodo: pasiva, especial, reacción, mejora de una habilidad o un hueco. */
export type Pieza =
  | { k: 'pasiva'; pasiva: PasivaId }
  | { k: 'especial'; ataque: AtaqueId }
  | { k: 'reaccion'; respuesta: RespuestaId }
  | { k: 'mejora'; de: AtaqueId | RespuestaId }
  /**
   * Maestría de arma (`core/maestrias.ts`): sin `efecto`, el manejo. `gemelo`: el mismo manejo en la
   * otra rama (se investiga una vez).
   */
  | { k: 'maestria'; arma: ArmaReal; efecto?: EfectoId; gemelo?: string }
  | { k: 'pronto' };

export type Nodo = Pieza & {
  /** Único en todos los árboles (el de la habilidad; `mejora_<id>`, `pronto_<rama>`). */
  id: string;
  cls: ClassId;
  /** Sin rama: el nodo inicial. */
  rama?: RamaId;
  nivel: number;
  requisitos: readonly Requisito[];
};

/** El nivel al que se elige rama y al que se abre la segunda ranura de especial. */
export const ELIGE_RAMA = 5;
export const SEGUNDO_ESPECIAL = 15;

/** Lo que sube una mejora (4d): la cifra de lo que hace, y le quita esta recarga (s). */
export const MEJORA = { cifra: 1.25, recarga: 1 };

/** Lo de la partida: lo investigado por clase (ids de nodo) y los pergaminos encontrados. */
export interface ArbolState {
  investigado: Partial<Record<ClassId, readonly string[]>>;
  pergaminos: readonly { id: string; de: string }[];
  /**
   * El nivel más alto al que ha llegado un héroe de cada clase en el gremio (`alcanza`). No baja:
   * si el héroe se va o muere, lo visto sigue visto.
   */
  alcanzado?: Partial<Record<ClassId, number>>;
  /** Todo abierto, sin rama ni nivel (el Campo de pruebas y el truco de pruebas). */
  libre?: boolean;
  /** Los duelos: el árbol de la partida, pero sin maestrías de arma. */
  sinMaestrias?: true;
}

/** El árbol entero abierto (el Campo de pruebas). */
export const LIBRE: ArbolState = { investigado: {}, pergaminos: [], libre: true };

type Corto =
  | [number, 'E', AtaqueId]
  | [number, 'R', RespuestaId]
  | [number, 'M', AtaqueId | RespuestaId]
  | [number, 'P'];

const RAIZ: Record<ClassId, [PasivaId, AtaqueId, RespuestaId]> = {
  guerrero: ['aguanta', 'golpe_brutal', 'interponerse'],
  picaro: ['esquiva', 'punalada', 'esquivar'],
  mago: ['area', 'bola', 'escudo_arcano'],
  clerigo: ['cura', 'curar', 'purificar'],
  explorador: ['lejos', 'disparo_apuntado', 'tiro_certero'],
};

const RAMAS: Record<ClassId, [RamaId, Corto[]][]> = {
  guerrero: [
    [
      'muralla',
      [
        [5, 'E', 'provocar'],
        [5, 'R', 'muro'],
        [8, 'E', 'escudazo'],
        [10, 'M', 'interponerse'],
        [12, 'R', 'desviar'],
        [12, 'R', 'sudor_frio'],
        [15, 'P'],
      ],
    ],
    [
      'rompedor',
      [
        [5, 'E', 'tajo'],
        [5, 'R', 'romper'],
        [8, 'E', 'desgarro'],
        [10, 'M', 'golpe_brutal'],
        [12, 'R', 'arremeter'],
        [15, 'P'],
      ],
    ],
  ],
  picaro: [
    [
      'sombra',
      [
        [5, 'E', 'golpe_bajo'],
        [5, 'R', 'zancadilla'],
        [8, 'E', 'danza'],
        [10, 'M', 'punalada'],
        [12, 'R', 'escapista'],
        [15, 'P'],
      ],
    ],
    [
      'ponzona',
      [
        [5, 'E', 'hoja_veneno'],
        [5, 'R', 'antidoto'],
        [8, 'E', 'cuchillo'],
        [10, 'M', 'hoja_veneno'],
        [12, 'R', 'al_vuelo'],
        [15, 'P'],
      ],
    ],
  ],
  mago: [
    [
      'elementos',
      [
        [5, 'E', 'rayo'],
        [5, 'R', 'parpadeo'],
        [8, 'E', 'plaga'],
        [10, 'M', 'bola'],
        [12, 'R', 'muro_llamas'],
        [15, 'P'],
      ],
    ],
    [
      'arcano',
      [
        [5, 'E', 'escarcha'],
        [5, 'R', 'contrahechizo'],
        [8, 'E', 'barrera'],
        [10, 'M', 'escudo_arcano'],
        [12, 'R', 'disipar'],
        [15, 'P'],
      ],
    ],
  ],
  clerigo: [
    [
      'sanador',
      [
        [5, 'E', 'bendicion'],
        [5, 'R', 'egida'],
        [8, 'E', 'luz_sagrada'],
        [10, 'M', 'curar'],
        [12, 'R', 'escudo_fe'],
        [15, 'E', 'levantar'],
      ],
    ],
    [
      'inquisidor',
      [
        [5, 'E', 'castigo'],
        [5, 'R', 'liberar'],
        [8, 'E', 'lanza_luz'],
        [8, 'E', 'atadura'],
        [10, 'M', 'castigo'],
        [12, 'R', 'silencio'],
        [15, 'P'],
      ],
    ],
  ],
  explorador: [
    [
      'arquero',
      [
        [5, 'E', 'lluvia'],
        [5, 'R', 'rodar'],
        [8, 'E', 'flecha_fuego'],
        [10, 'M', 'disparo_apuntado'],
        [12, 'R', 'cuerpo_tierra'],
        [15, 'P'],
      ],
    ],
    [
      'trampero',
      [
        [5, 'E', 'trampa'],
        [5, 'R', 'paso_atras'],
        [8, 'E', 'grito'],
        [10, 'M', 'tiro_certero'],
        [12, 'R', 'hierbas'],
        [15, 'P'],
      ],
    ],
  ],
};

/** El nivel del manejo de un arma y el de su efecto propio (usuario, 25 dic). */
export const NIVEL_MAESTRIA = { manejo: 8, efecto: 15 } as const;

/** Las maestrías de cada rama, con el efecto de cada arma (la primera, la que está en las dos). */
const MAESTRIAS: Readonly<Record<RamaId, readonly (readonly [ArmaReal, EfectoId])[]>> = {
  muralla: [
    ['espada', 'contraataque'],
    ['maza', 'aturde'],
  ],
  rompedor: [
    ['espada', 'rompe'],
    ['hacha', 'sangra'],
  ],
  sombra: [
    ['punal', 'doble'],
    ['espada', 'contraataque'],
  ],
  ponzona: [['punal', 'veneno']],
  elementos: [
    ['baculo', 'brasa'],
    ['varita', 'rebote'],
  ],
  arcano: [['baculo', 'cura']],
  sanador: [['baculo', 'cura']],
  inquisidor: [
    ['baculo', 'deslumbra'],
    ['maza', 'aturde'],
  ],
  arquero: [['arco', 'medido']],
  trampero: [['arco', 'marca']],
};

/** Los dos nodos de maestría de cada arma de una rama. */
function maestrias(cls: ClassId, rama: RamaId): Nodo[] {
  const otra = RAMAS[cls].map(([r]) => r).find((r) => r !== rama)!;
  return MAESTRIAS[rama].flatMap(([arma, efecto]): Nodo[] => {
    const base = { cls, rama, k: 'maestria' as const, arma };
    const pide = (n: number): Requisito[] => [{ k: 'nivel', n }, { k: 'investigado' }];
    const { manejo, efecto: alto } = NIVEL_MAESTRIA;
    const doble = MAESTRIAS[otra].some(([a]) => a === arma);
    return [
      {
        ...base,
        id: `manejo_${rama}_${arma}`,
        nivel: manejo,
        requisitos: pide(manejo),
        ...(doble ? { gemelo: `manejo_${otra}_${arma}` } : {}),
      },
      { ...base, id: `maestria_${rama}_${arma}`, nivel: alto, requisitos: pide(alto), efecto },
    ];
  });
}

function nodos(cls: ClassId): Nodo[] {
  const [pasiva, ataque, respuesta] = RAIZ[cls];
  const raiz: Nodo[] = [
    { id: pasiva, cls, nivel: 1, requisitos: [], k: 'pasiva', pasiva },
    { id: ataque, cls, nivel: 1, requisitos: [], k: 'especial', ataque },
    { id: respuesta, cls, nivel: 1, requisitos: [], k: 'reaccion', respuesta },
  ];
  const ramas = RAMAS[cls].flatMap(([rama, xs]) => [
    ...xs.map((x): Nodo => {
      const base = {
        cls,
        rama,
        nivel: x[0],
        requisitos: [{ k: 'nivel', n: x[0] }, { k: 'investigado' }] as Requisito[],
      };
      switch (x[1]) {
        case 'E':
          return { ...base, id: x[2], k: 'especial', ataque: x[2] };
        case 'R':
          return { ...base, id: x[2], k: 'reaccion', respuesta: x[2] };
        case 'M':
          return { ...base, id: `mejora_${x[2]}`, k: 'mejora', de: x[2] };
        case 'P':
          return { ...base, id: `pronto_${rama}`, k: 'pronto' };
      }
    }),
    ...maestrias(cls, rama),
  ]);
  return [...raiz, ...ramas];
}

/** Todos los nodos de cada clase (el inicial primero, luego las ramas en orden). */
export const ARBOLES: Readonly<Record<ClassId, readonly Nodo[]>> = Object.fromEntries(
  (Object.keys(RAIZ) as ClassId[]).map((c) => [c, nodos(c)]),
) as Record<ClassId, Nodo[]>;

/** Las dos ramas de una clase. */
export const ramasDe = (cls: ClassId): RamaId[] => RAMAS[cls].map(([r]) => r);

/** La clase de una rama. */
export const claseDeRama = (r: RamaId): ClassId =>
  (Object.keys(RAMAS) as ClassId[]).find((c) => RAMAS[c].some(([x]) => x === r))!;

/** El nodo inicial: pasiva, especial y reacción de salida. */
export const raizDe = (cls: ClassId) => {
  const [pasiva, ataque, respuesta] = RAIZ[cls];
  return { pasiva, ataque, respuesta };
};

/** El nodo de una habilidad (o de una mejora, con `mejora_<id>`), en cualquier árbol. */
export function nodo(id: string): Nodo | undefined {
  for (const c of Object.keys(ARBOLES) as ClassId[]) {
    const n = ARBOLES[c].find((x) => x.id === id);
    if (n) return n;
  }
  return undefined;
}

/** Quien mira el árbol: su clase, su nivel y su rama. */
export interface Quien {
  cls: ClassId;
  lvl: number;
  rama?: RamaId;
}

/** Lo que le falta a un héroe para llevar un nodo (vacío: lo puede llevar). */
export function falta(n: Nodo, h: Quien, st?: ArbolState): Requisito[] {
  return n.requisitos.filter((r) => {
    switch (r.k) {
      case 'nivel':
        return h.lvl < r.n;
      case 'investigado':
        return !investigado(n, st);
      case 'pergamino':
        return !(st?.pergaminos ?? []).some((p) => p.id === r.id);
    }
  });
}

/** Si un héroe puede llevar un nodo: de su clase, de su rama (o del inicial) y sin nada que falte. */
export function puede(n: Nodo, h: Quien, st?: ArbolState): boolean {
  if (n.cls !== h.cls || n.k === 'pronto') return false;
  if (st?.libre) return true;
  if (n.rama && n.rama !== h.rama) return false;
  return falta(n, h, st).length === 0;
}

/** Si tiene el pergamino de un secreto (sin él, «?»). */
export const visible = (n: Nodo, st?: ArbolState): boolean =>
  n.requisitos.every(
    (r) => r.k !== 'pergamino' || (st?.pergaminos ?? []).some((p) => p.id === r.id),
  );

/** El nivel más alto al que ha llegado un héroe de la clase (0: ninguno). */
export const alcanzadoDe = (cls: ClassId, st?: ArbolState): number => st?.alcanzado?.[cls] ?? 0;

/**
 * Si un héroe de la clase ha llegado al umbral del nodo (si no, «?» con «falta un <clase> de
 * nivel X»). Sin estado de la partida (pruebas), como si sí.
 */
export const llegado = (n: Nodo, st?: ArbolState): boolean =>
  !st || !!st.libre || n.nivel <= 1 || alcanzadoDe(n.cls, st) >= n.nivel;

/** Si el gremio ve el nodo: han llegado a su umbral y, si es secreto, tiene su pergamino. */
export const vista = (n: Nodo, st?: ArbolState): boolean => llegado(n, st) && visible(n, st);

/** Si lo ha investigado la sala para su clase (el manejo, en cualquiera de sus dos ramas). */
export const investigado = (n: Nodo, st?: ArbolState): boolean => {
  const xs = st?.investigado[n.cls] ?? [];
  return xs.includes(n.id) || (n.k === 'maestria' && !!n.gemelo && xs.includes(n.gemelo));
};

/**
 * Si la sala lo puede investigar ya: pide investigarse, el gremio lo ve y aún no está. La sala
 * añade sus propios límites (su planta, la cola, el oro).
 */
export const investigable = (n: Nodo, st?: ArbolState): boolean =>
  n.requisitos.some((r) => r.k === 'investigado') && vista(n, st) && !investigado(n, st);

/** El estado con un nodo más investigado para su clase (el mismo si ya estaba o no existe). */
export function investiga(st: ArbolState, id: string): ArbolState {
  const n = nodo(id);
  if (!n || investigado(n, st)) return st;
  return {
    ...st,
    investigado: { ...st.investigado, [n.cls]: [...(st.investigado[n.cls] ?? []), id] },
  };
}

/** El estado con el nivel de estos héroes apuntado en `alcanzado` (el mismo si nada sube). */
export function alcanza(
  st: ArbolState | undefined,
  heroes: readonly { cls: ClassId; lvl: number }[],
): ArbolState | undefined {
  let out = st;
  for (const h of heroes) {
    if (alcanzadoDe(h.cls, out) >= h.lvl) continue;
    out = {
      ...(out ?? { investigado: {}, pergaminos: [] }),
      alcanzado: { ...out?.alcanzado, [h.cls]: h.lvl },
    };
  }
  return out;
}

/** Las mejoras que tiene un héroe (ids de habilidad mejorada): las de su rama que puede llevar. */
export function mejorasDe(h: Quien, st?: ArbolState): (AtaqueId | RespuestaId)[] {
  // En el Campo (todo abierto), sin mejoras: las cifras de base.
  if (st?.libre) return [];
  return ARBOLES[h.cls].flatMap((n) => (n.k === 'mejora' && puede(n, h, st) ? [n.de] : []));
}

/** La rama de un especial o una reacción (sin rama: del nodo inicial o de ningún árbol). */
export const ramaDe = (id: string): RamaId | undefined => nodo(id)?.rama;
