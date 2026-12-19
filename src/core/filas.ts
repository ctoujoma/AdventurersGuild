/**
 * Las dos líneas de cada bando (CB8, T4.4; maquetas aprobadas en
 * `docs/maquetas/combate-distribucion/`): delante reciben el cuerpo a cuerpo y las cargas; detrás,
 * solo los tiros y las áreas. Quien pega cuerpo a cuerpo **sale, pega y vuelve** (a `CORRE` pasos
 * por segundo): entre golpe y golpe pasa lo mayor entre su ritmo y lo que tarda en ir, pegar y
 * volver (R1). Mientras está fuera de su línea, le alcanzan las cargas y el cuerpo a cuerpo. La
 * carga va al doble de deprisa y vuelve a paso normal (R6).
 *
 * Las cifras van en **pasos** (la pelea no depende de la pantalla); el visor los pasa a píxeles
 * (`world/visor/gente.ts`). Solo en el motor nuevo (v2, con Beta): la v1 no conoce las líneas.
 *
 * Los muertos se quedan donde caen; si se vacía la línea de delante de un bando, solo avanzan los
 * que prefieren ir delante (R3): los héroes guerrero y pícaro, y los enemigos de cuerpo a cuerpo. El
 * cobarde se queda siempre detrás (U7).
 */
import { foeDef } from '../data/enemigos';
import type { ClassId, Member } from './party';

/** La línea de cada uno: 0, delante; 1, detrás. */
export type Linea = 0 | 1;

/** Dónde quiere ir un héroe (el dato de la formación; la interfaz para elegirla es aparte). */
export type Fila = 'delante' | 'detras';

/** El hueco entre los cuerpos de las dos primeras líneas (tierra de nadie), en pasos (R2). */
export const HUECO = 1.5;
/** De la primera a la segunda línea (centro a centro), en pasos. */
export const ENTRE = 1.5;
/** A cuánto corren al ir y volver (pasos por segundo). */
export const CORRE = 5;
/** Lo que dura el golpe, ya delante del blanco (s). */
export const GOLPE = 0.35;
/** La carga va así de más deprisa a la ida (R6); vuelve a `CORRE`. */
export const CARGA = 2;
/** Cuántos caben en una línea en la escena (de momento; R5: no hay tope por bando). */
export const POR_LINEA = 4;

/** La fila de serie de cada clase (R7): guerrero y pícaro delante; maga, explorador y clérigo, detrás. */
export const FILA_DE_SERIE: Readonly<Record<ClassId, Fila>> = {
  guerrero: 'delante',
  picaro: 'delante',
  mago: 'detras',
  explorador: 'detras',
  clerigo: 'detras',
};

/** Prefieren ir delante (avanzan si se vacía la línea de delante): guerrero y pícaro. */
const ADELANTE: readonly ClassId[] = ['guerrero', 'picaro'];

const cobarde = (h: Pick<Member, 'traits'>) => h.traits.some((t) => t.id === 'cobarde');

/**
 * La fila de un héroe: la que tenga guardada (`fila`) o la de serie de su clase; el cobarde,
 * siempre detrás.
 */
export function filaDe(h: Pick<Member, 'cls' | 'traits'> & { fila?: Fila }): Fila {
  return cobarde(h) ? 'detras' : (h.fila ?? FILA_DE_SERIE[h.cls]);
}

/** Lo que lleva un héroe a la pelea: su línea y si avanza al vaciarse la de delante. */
export function lineaHeroe(h: Pick<Member, 'cls' | 'traits'> & { fila?: Fila }): {
  row: Linea;
  forward: boolean;
} {
  return {
    row: filaDe(h) === 'delante' ? 0 : 1,
    forward: ADELANTE.includes(h.cls) && !cobarde(h),
  };
}

/** Pega cuerpo a cuerpo (sale, pega y vuelve): ni de lejos ni de los que van detrás (la Reina). */
export const cuerpoACuerpo = (u: { ranged?: boolean; foe?: string }): boolean =>
  !u.ranged && !foeDef(u.foe)?.detras;

/**
 * Las líneas de los enemigos (en su orden): los de cuerpo a cuerpo, delante (si son más de
 * `POR_LINEA`, la mitad detrás); los de lejos y los que lanzan conjuros (la Reina), detrás.
 */
export function lineasEnemigos(
  foes: readonly { ranged?: boolean; foe?: string }[],
): { row: Linea; forward: boolean }[] {
  const cerca = foes.filter(cuerpoACuerpo).length;
  const delante = cerca > POR_LINEA ? Math.ceil(cerca / 2) : cerca;
  let k = 0;
  return foes.map((f) => {
    if (!cuerpoACuerpo(f)) return { row: 1, forward: false };
    return { row: k++ < delante ? 0 : 1, forward: true };
  });
}

/**
 * Lo que tarda en llegar (s) quien sale de la línea `de` a por uno de la línea `a` del otro bando
 * (0 si está fuera de la suya, en el hueco): el hueco y lo que haya entre líneas, a `CORRE`.
 */
export const ida = (de: Linea, a: Linea, carga = false): number =>
  (HUECO + ENTRE * (de + a)) / (CORRE * (carga ? CARGA : 1));

/** Entre golpe y golpe de uno que sale, pega y vuelve (R1): lo mayor entre su ritmo y el viaje. */
export const ritmoConViaje = (every: number, idaS: number): number =>
  Math.max(every, 2 * idaS + GOLPE);

// ---------- La formación de una salida (T4.4, interfaz; maquetas de F4, L1 b) ----------

/**
 * La formación de una salida: la fila de cada héroe (por id). Es de cada salida (L1 b): se elige en
 * la hoja (o en la pausa del principio de la pelea) y no se guarda en el héroe; la siguiente vuelve
 * a la de serie. Sin ella (o sin alguno), la de serie de su clase.
 */
export type Formacion = Readonly<Record<string, Fila>>;

/** El cobarde va siempre detrás (U7): su fila no se cambia. */
export const filaFija = (h: Pick<Member, 'traits'>): boolean => cobarde(h);

/** La formación de serie de un grupo (por clase; el cobarde, detrás). */
export function formacionDeSerie(
  heroes: readonly (Pick<Member, 'cls' | 'traits'> & { id: string })[],
): Record<string, Fila> {
  return Object.fromEntries(heroes.map((h) => [h.id, filaDe({ cls: h.cls, traits: h.traits })]));
}

/** El héroe con la fila de la formación de su salida (si la trae), para armar su pelea. */
export function conFila<T extends { id: string }>(
  h: T,
  f: Formacion | undefined,
): T & { fila?: Fila } {
  const fila = f?.[h.id];
  return fila ? { ...h, fila } : h;
}

/** Si la formación es la de serie (para no guardarla ni enseñarla como cambiada). */
export function esDeSerie(
  heroes: readonly (Pick<Member, 'cls' | 'traits'> & { id: string })[],
  f: Formacion | undefined,
): boolean {
  return (
    !f ||
    heroes.every(
      (h) =>
        filaDe({ cls: h.cls, traits: h.traits, fila: f[h.id] }) ===
        filaDe({ cls: h.cls, traits: h.traits }),
    )
  );
}

/**
 * Cuántos golpes menos da (0–1) quien pega cuerpo a cuerpo desde detrás (sale, pega y vuelve) que a
 * su ritmo (`every`, s entre golpe y golpe): la cuenta de R1 (guerrero −16 %, pícaro −35 %). Para
 * el aviso de la hoja y de la pausa.
 */
export const menosGolpesDetras = (every: number): number =>
  1 - every / ritmoConViaje(every, ida(1, 0));

/** La formación, solo con los del grupo y filas válidas (lo que llega de la interfaz). */
export function soloDelGrupo(f: Formacion, ids: readonly string[]): Record<string, Fila> {
  const out: Record<string, Fila> = {};
  for (const id of ids) {
    const v = f[id];
    if (v === 'delante' || v === 'detras') out[id] = v;
  }
  return out;
}
