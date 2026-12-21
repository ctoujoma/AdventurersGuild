/**
 * Cada clase en tres capas (T3.2; `docs/propuesta-combate.md` §3.2, CB4, CB7 y CB9; nombres de U5):
 *
 * - **Pasiva** (siempre puesta, da carácter): el guerrero aguanta, el pícaro esquiva, el mago pega
 *   en área, el clérigo cura con más peso y el explorador pelea de lejos. Va en su ficha
 *   (`core/ficha.ts`, `combatStats`).
 * - **Ataque** (el de siempre: `AbilityId`): se lanza a mano; si no tocas a ese héroe, lo lanza la IA.
 * - **Respuesta** (la que hay que jugar): para la intención de un enemigo de su familia (su color en
 *   la interfaz, el del botón que la para; `MoveFamily` en `core/movimientos.ts`). Responder bien
 *   rompe la intención, aturde al enemigo un momento y deja un contraataque crítico (CB7: sustituye
 *   al rombo de crítico y a «¡Cubríos!»).
 *
 * **Abanico (CB9, T4.5):** cada clase tiene 3 ataques y 3 respuestas que se abren con el nivel
 * (`ABRE`), y cada héroe lleva uno de cada (el que elija en la pestaña «Tácticas» de su ficha,
 * `Hero.kit`; sin elegir, el primero). Para añadir otro basta una entrada aquí (y su regla en
 * `core/fight.ts`).
 *
 * **Tácticas (CB9, T4.5):** lo que hace la IA con cada botón cuando no lo tocas, en reglas de una
 * lista (condición y acción, hasta `MAX_REGLAS`), con unas de serie por clase (`TACTICAS`,
 * `reglasDeSerie`). El motor las lee de la unidad (`FightUnit.tactics`, de `heroUnit`) en todas las
 * peleas, también en las que se resuelven solas.
 *
 * Solo en el motor nuevo (v2, con Beta): la v1 no las conoce.
 */
import type { MoveFamily, MoveId } from './movimientos';
import type { ClassId } from './party';

/**
 * Los ataques: los de siempre (uno por clase, el de salida) y, desde T4.5, dos más por clase que se
 * abren con el nivel (`CLASES`; qué hace cada uno, en `useSkill` de `core/fight.ts`).
 */
export type AtaqueId =
  | 'provocar'
  | 'punalada'
  | 'bola'
  | 'curar'
  | 'andanada'
  // T4.5 (con mecánicas que el motor ya tiene: aturdir, veneno, marcar, barrera, área, curar).
  | 'escudazo'
  | 'tajo'
  | 'hoja_veneno'
  | 'golpe_bajo'
  | 'rayo'
  | 'barrera'
  | 'bendicion'
  | 'castigo'
  | 'lluvia'
  | 'trampa'
  // R3, parte 4b: los del pool que faltaban (de momento, solo en el Campo de pruebas: `NUEVOS`).
  | 'golpe_brutal'
  | 'desgarro'
  | 'cuchillo'
  | 'plaga'
  | 'escarcha'
  | 'lanza_luz'
  | 'luz_sagrada'
  | 'atadura'
  | 'disparo_apuntado'
  | 'flecha_fuego'
  | 'grito';

/**
 * Las respuestas (nombres de U5: la del guerrero es Interponerse). Las de T4.5 hacen lo mismo que
 * una de las de salida (`como` en `RESPUESTAS`), con su recarga: así cada clase puede elegir qué
 * familia de intenciones para.
 */
export type RespuestaId =
  | 'interponerse'
  | 'esquivar'
  | 'escudo_arcano'
  | 'purificar'
  | 'tiro_certero'
  | 'muro'
  | 'arremeter'
  | 'zancadilla'
  | 'antidoto'
  | 'parpadeo'
  | 'contrahechizo'
  | 'egida'
  | 'escudo_fe'
  | 'rodar'
  | 'hierbas';

/** Las pasivas. */
export type PasivaId = 'aguanta' | 'esquiva' | 'area' | 'cura' | 'lejos';

/** Lo que tiene cada clase: su pasiva y su abanico de ataques y respuestas, por nivel. */
export interface ClaseDef {
  pasiva: PasivaId;
  ataques: readonly { id: AtaqueId; nivel: number }[];
  respuestas: readonly { id: RespuestaId; nivel: number }[];
}

/** A qué nivel se abren el segundo y el tercero del abanico (T4.5; propuesta, duda al usuario). */
export const ABRE = [1, 4, 8] as const;

const abre = <T extends string>(ids: readonly [T, T, T]) =>
  ids.map((id, i) => ({ id, nivel: ABRE[i]! }));

export const CLASES: Readonly<Record<ClassId, ClaseDef>> = {
  guerrero: {
    pasiva: 'aguanta',
    ataques: abre(['provocar', 'escudazo', 'tajo']),
    respuestas: abre(['interponerse', 'muro', 'arremeter']),
  },
  picaro: {
    pasiva: 'esquiva',
    ataques: abre(['punalada', 'hoja_veneno', 'golpe_bajo']),
    respuestas: abre(['esquivar', 'zancadilla', 'antidoto']),
  },
  mago: {
    pasiva: 'area',
    ataques: abre(['bola', 'rayo', 'barrera']),
    respuestas: abre(['escudo_arcano', 'parpadeo', 'contrahechizo']),
  },
  clerigo: {
    pasiva: 'cura',
    ataques: abre(['curar', 'bendicion', 'castigo']),
    respuestas: abre(['purificar', 'egida', 'escudo_fe']),
  },
  explorador: {
    pasiva: 'lejos',
    ataques: abre(['andanada', 'lluvia', 'trampa']),
    respuestas: abre(['tiro_certero', 'rodar', 'hierbas']),
  },
};

/**
 * Las cifras de las pasivas (perillas):
 *
 * - Aguanta: el guerrero se quita esta parte de cada golpe (se suma al Bloqueo).
 * - Esquiva: el pícaro esquiva esta parte de más.
 * - Área: el golpe del mago salpica a los demás enemigos que tiene delante con esta parte.
 * - Cura: lo que multiplica las curas del clérigo (Curar y levantar a un caído).
 * - De lejos: el explorador pega desde atrás (le pegan menos: `ranged`) y su golpe no falla.
 */
export const PASIVA = {
  aguanta: 0.06,
  esquiva: 0.06,
  area: 0.07,
  cura: 1.05,
};

/** Las cinco respuestas de salida: lo que hace cada respuesta es lo de una de ellas. */
export type RespuestaBase =
  'interponerse' | 'esquivar' | 'escudo_arcano' | 'purificar' | 'tiro_certero';

/**
 * Las respuestas: su recarga (s) y la familia de intenciones que paran (el color). Las que también
 * valen sin intención delante: Esquivar (anula el próximo golpe que le llegue), Purificar (quita el
 * veneno o levanta a un caído, una vez) y Tiro certero (marca a uno).
 *
 * Las de T4.5 (`como`) hacen lo de una de salida; `levanta: false`, como Purificar pero sin levantar
 * a los caídos (solo quita el veneno).
 */
export const RESPUESTAS: Readonly<
  Record<
    RespuestaId,
    { every: number; paran: readonly MoveFamily[]; como?: RespuestaBase; levanta?: false }
  >
> = {
  interponerse: { every: 8, paran: ['uno'] },
  esquivar: { every: 8, paran: ['uno'] },
  escudo_arcano: { every: 10, paran: ['area'] },
  purificar: { every: 12, paran: ['veneno'] },
  tiro_certero: { every: 9, paran: ['corte', 'botin'] },
  // T4.5: el guerrero puede cubrir las áreas o cortar; el pícaro, cortar o el veneno; el mago,
  // esquivar o cortar; el clérigo, las áreas o un golpe a otro; el explorador, esquivar o el veneno.
  muro: { every: 10, paran: ['area'], como: 'escudo_arcano' },
  arremeter: { every: 9, paran: ['corte', 'botin'], como: 'tiro_certero' },
  zancadilla: { every: 9, paran: ['corte', 'botin'], como: 'tiro_certero' },
  antidoto: { every: 12, paran: ['veneno'], como: 'purificar', levanta: false },
  parpadeo: { every: 8, paran: ['uno'], como: 'esquivar' },
  contrahechizo: { every: 9, paran: ['corte'], como: 'tiro_certero' },
  egida: { every: 10, paran: ['area'], como: 'escudo_arcano' },
  escudo_fe: { every: 8, paran: ['uno'], como: 'interponerse' },
  rodar: { every: 8, paran: ['uno'], como: 'esquivar' },
  hierbas: { every: 12, paran: ['veneno'], como: 'purificar', levanta: false },
};

/** Lo que hace una respuesta (la de salida a la que se parece). */
export const baseDe = (r: RespuestaId): RespuestaBase => RESPUESTAS[r].como ?? (r as RespuestaBase);

/** Si una respuesta levanta a los caídos (Purificar; no las que solo quitan el veneno). */
export const levanta = (r: RespuestaId | undefined): boolean =>
  !!r && baseDe(r) === 'purificar' && RESPUESTAS[r].levanta !== false;

/**
 * Los ataques: su recarga (s) y lo que hacen (perillas; las de salida, como siempre en
 * `core/fight.ts`). Las veces son de su golpe (por la Mente).
 *
 * - `escudazo`: golpe ×1,5 a su blanco y lo aturde `stun` s.
 * - `tajo`: golpe ×0,9 a todos los que alcanza su cuerpo a cuerpo (la primera línea).
 * - `hoja_veneno`: golpe ×1 y lo envenena (×1,5 de su golpe en `lasts` s, sin defensa).
 * - `golpe_bajo`: golpe ×2 y lo marca (recibe más, como el Tiro certero).
 * - `rayo`: golpe ×2,6 a uno.
 * - `barrera`: al más tocado de los suyos, una barrera de esta parte de su vida (`lasts` s).
 * - `bendicion`: cura a todos los suyos esta parte de su vida.
 * - `castigo`: golpe ×2 y lo aturde.
 * - `lluvia`: golpe ×0,8 a todos los que tiene delante.
 * - `trampa`: golpe ×0,8 y lo aturde `stun` s.
 *
 * Los de 4b (solo en el Campo, `NUEVOS`):
 *
 * - `golpe_brutal`: golpe ×3,2 a su blanco.
 * - `desgarro`: golpe ×1 y sangra (`dot` en `lasts` s); mientras está fuera de su línea, el doble.
 * - `cuchillo`: golpe ×1,6 al de más atrás (llega a cualquier línea).
 * - `plaga`: veneno a todos los que tiene delante (`dot` en `lasts` s), sin golpe.
 * - `escarcha`: golpe ×0,6 y congelado `stun` s (un crítico o un especial lo rompen antes).
 * - `lanza_luz`: golpe ×2 a uno, a cualquier línea; a los no muertos los ciega `ciega` s (no pegan).
 * - `luz_sagrada`: golpe ×0,5 a todos y fallan más (`DESLUMBRA`) `lasts` s.
 * - `atadura`: sin golpe, inmoviliza `stun` s (también a los jefes).
 * - `disparo_apuntado`: golpe ×2,4 a uno, a cualquier línea, sin fallo.
 * - `flecha_fuego`: golpe ×1 y quema (`dot` en `lasts` s).
 * - `grito`: lo marca (recibe más, como el Golpe bajo), sin golpe.
 */
export const ATAQUES: Readonly<Record<AtaqueId, AtaqueDef>> = {
  provocar: { every: 12, aviso: 'rapido' },
  punalada: { every: 10, aviso: 'rapido' },
  bola: { every: 14, aviso: 'lento' },
  curar: { every: 12, aviso: 'medio' },
  // La Andanada no está en el pool: sin aviso, como siempre, hasta los árboles (4b, pregunta 5).
  andanada: { every: 10 },
  escudazo: { every: 12, power: 1.5, stun: 1.5, aviso: 'rapido' },
  tajo: { every: 14, power: 0.9, aviso: 'medio' },
  hoja_veneno: { every: 12, power: 1, lasts: 6, aviso: 'rapido' },
  golpe_bajo: { every: 12, power: 2, aviso: 'rapido' },
  rayo: { every: 12, power: 2.6, aviso: 'rapido' },
  barrera: { every: 16, power: 0.25, lasts: 6, aviso: 'medio' },
  bendicion: { every: 16, power: 0.12, aviso: 'lento' },
  castigo: { every: 12, power: 2, stun: 1.5, aviso: 'medio' },
  lluvia: { every: 14, power: 0.8, aviso: 'lento' },
  trampa: { every: 12, power: 0.8, stun: 2.5, aviso: 'medio' },
  // R3, parte 4b (cifras aprobadas el 21 de diciembre; se calibran en R3b).
  golpe_brutal: { every: 14, power: 3.2, aviso: 'lento' },
  desgarro: { every: 12, power: 1, dot: 2, lasts: 6, aviso: 'medio' },
  cuchillo: { every: 10, power: 1.6, aviso: 'rapido' },
  plaga: { every: 16, dot: 1, lasts: 6, aviso: 'lento' },
  escarcha: { every: 14, power: 0.6, stun: 3, aviso: 'medio' },
  lanza_luz: { every: 12, power: 2, ciega: 1.5, aviso: 'medio' },
  luz_sagrada: { every: 14, power: 0.5, lasts: 5, aviso: 'medio' },
  atadura: { every: 18, stun: 5, aviso: 'lento' },
  disparo_apuntado: { every: 12, power: 2.4, aviso: 'medio' },
  flecha_fuego: { every: 12, power: 1, dot: 1.5, lasts: 5, aviso: 'medio' },
  grito: { every: 14, aviso: 'rapido' },
};

/**
 * Los especiales nuevos de 4b, con su clase: de momento solo se eligen en el Campo de pruebas
 * (grupo a mano); en la partida, con los árboles (4d).
 */
export const NUEVOS: Readonly<Partial<Record<AtaqueId, ClassId>>> = {
  golpe_brutal: 'guerrero',
  desgarro: 'guerrero',
  cuchillo: 'picaro',
  plaga: 'mago',
  escarcha: 'mago',
  lanza_luz: 'clerigo',
  luz_sagrada: 'clerigo',
  atadura: 'clerigo',
  disparo_apuntado: 'explorador',
  flecha_fuego: 'explorador',
  grito: 'explorador',
};

/** Los especiales nuevos de una clase (los del Campo). */
export const nuevosDe = (cls: ClassId): AtaqueId[] =>
  (Object.keys(NUEVOS) as AtaqueId[]).filter((a) => NUEVOS[a] === cls);

/**
 * Lo que dura el aviso de un especial (s de verdad; regla 6 de R3: entre 1,5 y 3). Desde 4b, los
 * héroes avisan como los enemigos: el especial se carga ese rato (quieto, sin golpes normales) y
 * luego sale.
 */
export const AVISO = { rapido: 1.5, medio: 2.2, lento: 3 } as const;

/** Lo que fallan de más los deslumbrados (la Luz sagrada, 4b). */
export const DESLUMBRA = 0.25;
export type Aviso = keyof typeof AVISO;

/** Las cifras de un ataque (ver arriba). */
export interface AtaqueDef {
  every: number;
  power?: number;
  stun?: number;
  lasts?: number;
  /** Lo que quita en `lasts` s, sin defensa (veces su golpe): veneno, sangre o fuego. */
  dot?: number;
  /** Segundos que deja ciegos (sin pegar) a los no muertos (la Lanza de luz). */
  ciega?: number;
  /** Su aviso (sin él, sale al momento). */
  aviso?: Aviso;
}

/**
 * Lo que hacen al responder (perillas, en `core/fight.ts`):
 *
 * - `stun`: segundos que el enemigo queda aturdido (ni pega ni avanza lo suyo).
 * - `poco`: lo que queda del golpe que se queda el guerrero (Interponerse) o del de área con el
 *   Escudo arcano.
 * - `evade`: segundos que Esquivar espera el próximo golpe (sin intención delante).
 * - `mark` y `markFor`: lo que recibe de más el marcado y cuánto le dura.
 * - `shot`: el Tiro certero pega esto (veces su golpe).
 * - `raise`: con cuánta vida levanta Purificar a un caído (parte de la entera, por la Mente).
 * - `counter`: lo que multiplica el contraataque (más su crítico de la ficha: Destreza y Trampas).
 */
export const RESPUESTA = {
  stun: 1.5,
  poco: 0.3,
  evade: 3,
  mark: 0.25,
  markFor: 6,
  shot: 1.2,
  raise: 0.2,
  counter: 1.8,
};

/** Lo que tiene abierto un héroe de su clase a su nivel. */
export function abanico(
  cls: ClassId,
  lvl: number,
): { ataques: AtaqueId[]; respuestas: RespuestaId[] } {
  const c = CLASES[cls];
  return {
    ataques: c.ataques.filter((a) => a.nivel <= lvl).map((a) => a.id),
    respuestas: c.respuestas.filter((r) => r.nivel <= lvl).map((r) => r.id),
  };
}

/**
 * Lo que lleva un héroe: su pasiva, y el ataque y la respuesta que ha elegido (si los tiene
 * abiertos; si no, los primeros de su clase).
 */
export function kitDe(
  cls: ClassId,
  lvl: number,
  elegido: { ataque?: AtaqueId; respuesta?: RespuestaId } = {},
): { pasiva: PasivaId; ataque: AtaqueId; respuesta: RespuestaId } {
  const a = abanico(cls, lvl);
  const c = CLASES[cls];
  return {
    pasiva: c.pasiva,
    ataque:
      elegido.ataque && (a.ataques.includes(elegido.ataque) || NUEVOS[elegido.ataque] === cls)
        ? elegido.ataque
        : c.ataques[0]!.id,
    respuesta:
      elegido.respuesta && a.respuestas.includes(elegido.respuesta)
        ? elegido.respuesta
        : c.respuestas[0]!.id,
  };
}

/**
 * Una regla de las tácticas: qué botón (`usa`) y cuándo (`si`).
 *
 * - `listo`: en cuanto esté listo.
 * - `aliado_bajo`: si alguno de los suyos baja de `bajo` de su vida.
 * - `intencion`: si un enemigo avisa de algo que este botón para (con `mov`, solo de ese
 *   movimiento: «guárdala para las cargas»). La IA lo hace **a veces y tarde** (`IA_HEROES` en
 *   `core/fight.ts`): jugar a tiempo sale mejor. Con el ataque, si es uno que también para algo
 *   (la Puñalada corta, la Bola rompe la barrera).
 * - `caido`: levantar a uno de los suyos que lleva un rato en el suelo (a veces y tarde).
 *
 * Nuevas de T4.5 (propuestas al usuario; baratas, con lo que el motor ya sabe):
 *
 * - `yo_bajo`: si su vida baja de `bajo`.
 * - `jefe`: si tiene delante a un jefe (y va contra él).
 * - `enemigos`: si tiene delante `n` enemigos o más (para las áreas).
 * - `delante`: si pelea en la primera línea.
 */
export type Condicion =
  | { si: 'listo' }
  | { si: 'aliado_bajo'; bajo: number }
  | { si: 'intencion'; mov?: MoveId }
  | { si: 'caido' }
  | { si: 'yo_bajo'; bajo: number }
  | { si: 'jefe' }
  | { si: 'enemigos'; n: number }
  | { si: 'delante' };

export type CondicionId = Condicion['si'];

export interface Tactica {
  usa: 'ataque' | 'respuesta';
  cuando: Condicion;
}

/** Cuántas reglas puede llevar un héroe (CB9: «tres o cuatro»; L17 a). */
export const MAX_REGLAS = 4;

/** Las condiciones, en el orden del desplegable, y con qué botón tienen sentido. */
export const CONDICIONES: readonly { si: CondicionId; usa: readonly Tactica['usa'][] }[] = [
  { si: 'listo', usa: ['ataque', 'respuesta'] },
  { si: 'aliado_bajo', usa: ['ataque', 'respuesta'] },
  { si: 'intencion', usa: ['ataque', 'respuesta'] },
  { si: 'caido', usa: ['respuesta'] },
  { si: 'yo_bajo', usa: ['ataque', 'respuesta'] },
  { si: 'jefe', usa: ['ataque', 'respuesta'] },
  { si: 'enemigos', usa: ['ataque', 'respuesta'] },
  { si: 'delante', usa: ['ataque', 'respuesta'] },
];

/** Una condición con sus cifras de serie (al elegirla en el desplegable). */
export function condicionDeSerie(si: CondicionId): Condicion {
  switch (si) {
    case 'aliado_bajo':
      return { si, bajo: 0.5 };
    case 'yo_bajo':
      return { si, bajo: 0.3 };
    case 'enemigos':
      return { si, n: 3 };
    default:
      return { si } as Condicion;
  }
}

/** Si dos listas de reglas son la misma (para saber si son las de serie). */
export const mismasReglas = (a: readonly Tactica[], b: readonly Tactica[]): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** Las tácticas de serie de cada clase (lo que hacía la IA antes, más las respuestas). */
export const TACTICAS: Readonly<Record<ClassId, readonly Tactica[]>> = {
  guerrero: [
    { usa: 'ataque', cuando: { si: 'listo' } },
    { usa: 'respuesta', cuando: { si: 'intencion' } },
  ],
  picaro: [
    { usa: 'ataque', cuando: { si: 'listo' } },
    { usa: 'respuesta', cuando: { si: 'intencion' } },
  ],
  mago: [
    { usa: 'ataque', cuando: { si: 'listo' } },
    { usa: 'respuesta', cuando: { si: 'intencion' } },
  ],
  clerigo: [
    { usa: 'ataque', cuando: { si: 'aliado_bajo', bajo: 0.6 } },
    { usa: 'respuesta', cuando: { si: 'intencion' } },
    { usa: 'respuesta', cuando: { si: 'caido' } },
  ],
  explorador: [
    { usa: 'ataque', cuando: { si: 'listo' } },
    { usa: 'respuesta', cuando: { si: 'intencion' } },
  ],
};

/** La clase de una respuesta (para las tácticas de serie). */
export const claseDe = (r: RespuestaId): ClassId =>
  (Object.keys(CLASES) as ClassId[]).find((c) => CLASES[c].respuestas.some((x) => x.id === r))!;

/** La clase de un ataque. */
export const claseDeAtaque = (a: AtaqueId): ClassId =>
  NUEVOS[a] ??
  (Object.keys(CLASES) as ClassId[]).find((c) => CLASES[c].ataques.some((x) => x.id === a))!;

/**
 * Lo que un héroe guarda de lo suyo para la pelea (CB9, T4.5): el ataque y la respuesta que lleva
 * (del abanico abierto) y sus tácticas (sin ellas, las de serie de su clase).
 */
export interface Kit {
  ataque?: AtaqueId;
  respuesta?: RespuestaId;
  tacticas?: readonly Tactica[];
}

/** Los ataques que cuidan de los suyos: de serie, solo cuando alguno baja (como Curar). */
const CUIDA: readonly AtaqueId[] = ['curar', 'bendicion', 'barrera'];

/**
 * Las tácticas de serie de un héroe: las de su clase, con la regla del ataque según el que lleve
 * (los que cuidan, cuando alguno de los suyos baja; los demás, en cuanto estén listos). Con el de
 * salida, las de `TACTICAS` tal cual.
 */
export function reglasDeSerie(
  cls: ClassId,
  ataque: AtaqueId = CLASES[cls].ataques[0]!.id,
): Tactica[] {
  const cuando: Condicion = CUIDA.includes(ataque)
    ? { si: 'aliado_bajo', bajo: 0.6 }
    : { si: 'listo' };
  return TACTICAS[cls].map((x) => (x.usa === 'ataque' ? { usa: 'ataque', cuando } : x));
}

/** Las tácticas con que pelea un héroe (con lo que lleva): las suyas o las de serie. */
export function tacticasDe(cls: ClassId, lvl: number, kit?: Kit): Tactica[] {
  return kit?.tacticas
    ? limpiaTacticas(kit.tacticas)
    : reglasDeSerie(cls, kitDe(cls, lvl, kit).ataque);
}

/**
 * Las tácticas, limpias: hasta `MAX_REGLAS`, y solo condiciones con sentido para su botón (lo que
 * llega de la interfaz o de una partida vieja).
 */
export function limpiaTacticas(ts: readonly Tactica[]): Tactica[] {
  return ts
    .filter((x) => CONDICIONES.some((c) => c.si === x.cuando.si && c.usa.includes(x.usa)))
    .slice(0, MAX_REGLAS)
    .map((x) => ({ usa: x.usa, cuando: { ...x.cuando } }));
}

/**
 * Lo que guarda un héroe, limpio (la acción `heroKit`): el ataque y la respuesta, si son de su
 * abanico (aunque aún no los tenga abiertos no se guardan); las tácticas, limpias. Sin nada,
 * `undefined` (lo de serie).
 */
export function limpiaKit(h: { cls: ClassId; lvl: number }, kit: Kit): Kit | undefined {
  const a = abanico(h.cls, h.lvl);
  const out: Kit = {
    ...(kit.ataque && a.ataques.includes(kit.ataque) ? { ataque: kit.ataque } : {}),
    ...(kit.respuesta && a.respuestas.includes(kit.respuesta) ? { respuesta: kit.respuesta } : {}),
    ...(kit.tacticas ? { tacticas: limpiaTacticas(kit.tacticas) } : {}),
  };
  return Object.keys(out).length ? out : undefined;
}
