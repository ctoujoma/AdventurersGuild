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
 * **Abanico (CB9):** cada clase tiene una lista de ataques y otra de respuestas que se abren con el
 * nivel (`nivel`), y cada héroe lleva uno de cada (el que elija; sin elegir, el primero). De salida,
 * uno de cada por clase; para añadir otro basta una entrada aquí (y su regla en `core/fight.ts`).
 *
 * **Tácticas (CB9):** lo que hace la IA con cada botón cuando no lo tocas, en reglas de una lista
 * (condición y acción), con unas de serie por clase (`TACTICAS`). El editor por héroe es de F4
 * (T4.5); el motor ya las lee de la unidad (`FightUnit.tactics`) o, sin ellas, de su clase.
 *
 * Solo en el motor nuevo (v2, con Beta): la v1 no las conoce.
 */
import type { MoveFamily } from './movimientos';
import type { ClassId } from './party';

/** Los ataques (los de siempre, uno por clase de salida). */
export type AtaqueId = 'provocar' | 'punalada' | 'bola' | 'curar' | 'andanada';

/** Las respuestas (nombres de U5: la del guerrero es Interponerse). */
export type RespuestaId = 'interponerse' | 'esquivar' | 'escudo_arcano' | 'purificar' | 'tiro_certero';

/** Las pasivas. */
export type PasivaId = 'aguanta' | 'esquiva' | 'area' | 'cura' | 'lejos';

/** Lo que tiene cada clase: su pasiva y su abanico de ataques y respuestas, por nivel. */
export interface ClaseDef {
  pasiva: PasivaId;
  ataques: readonly { id: AtaqueId; nivel: number }[];
  respuestas: readonly { id: RespuestaId; nivel: number }[];
}

export const CLASES: Readonly<Record<ClassId, ClaseDef>> = {
  guerrero: {
    pasiva: 'aguanta',
    ataques: [{ id: 'provocar', nivel: 1 }],
    respuestas: [{ id: 'interponerse', nivel: 1 }],
  },
  picaro: {
    pasiva: 'esquiva',
    ataques: [{ id: 'punalada', nivel: 1 }],
    respuestas: [{ id: 'esquivar', nivel: 1 }],
  },
  mago: {
    pasiva: 'area',
    ataques: [{ id: 'bola', nivel: 1 }],
    respuestas: [{ id: 'escudo_arcano', nivel: 1 }],
  },
  clerigo: {
    pasiva: 'cura',
    ataques: [{ id: 'curar', nivel: 1 }],
    respuestas: [{ id: 'purificar', nivel: 1 }],
  },
  explorador: {
    pasiva: 'lejos',
    ataques: [{ id: 'andanada', nivel: 1 }],
    respuestas: [{ id: 'tiro_certero', nivel: 1 }],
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
  esquiva: 0.04,
  area: 0.1,
  cura: 1.1,
};

/**
 * Las respuestas: su recarga (s) y la familia de intenciones que paran (el color). Las que también
 * valen sin intención delante: Esquivar (anula el próximo golpe que le llegue), Purificar (quita el
 * veneno o levanta a un caído, una vez) y Tiro certero (marca a uno).
 */
export const RESPUESTAS: Readonly<Record<RespuestaId, { every: number; paran: readonly MoveFamily[] }>> =
  {
    interponerse: { every: 8, paran: ['uno'] },
    esquivar: { every: 8, paran: ['uno'] },
    escudo_arcano: { every: 10, paran: ['area'] },
    purificar: { every: 12, paran: ['veneno'] },
    tiro_certero: { every: 9, paran: ['corte', 'botin'] },
  };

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
      elegido.ataque && a.ataques.includes(elegido.ataque) ? elegido.ataque : c.ataques[0]!.id,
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
 * - `intencion`: si un enemigo avisa de algo que este botón para. La IA lo hace **a veces y tarde**
 *   (`AI_RESPONDE` y `AI_TARDE` en `core/fight.ts`): jugar a tiempo sale mejor.
 * - `caido`: levantar a uno de los suyos que lleva un rato en el suelo (a veces y tarde).
 */
export type Condicion =
  | { si: 'listo' }
  | { si: 'aliado_bajo'; bajo: number }
  | { si: 'intencion' }
  | { si: 'caido' };

export interface Tactica {
  usa: 'ataque' | 'respuesta';
  cuando: Condicion;
}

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

/** La clase de un ataque o de una respuesta (para las tácticas de serie). */
export const claseDe = (r: RespuestaId): ClassId =>
  (Object.keys(CLASES) as ClassId[]).find((c) =>
    CLASES[c].respuestas.some((x) => x.id === r),
  )!;
