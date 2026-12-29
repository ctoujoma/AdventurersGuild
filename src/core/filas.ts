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
import { ARMAS, type ArmaId } from './armas';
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

/** Lo que tarda de más entre golpes el clérigo con maza, que va y vuelve. */
export const LENTO = 1.35;
/** … y lo que pega de más cada golpe, para que rinda como con báculo. */
export const GOLPE_LENTO = 1.3;

/** Prefieren ir delante (avanzan si se vacía la línea de delante): guerrero y pícaro. */
const ADELANTE: readonly ClassId[] = ['guerrero', 'picaro'];

const cobarde = (h: Pick<Member, 'traits'>) => h.traits.some((t) => t.id === 'cobarde');

/**
 * La fila de un héroe sin mirar su arma: la que tenga guardada (`fila`) o la de serie de su clase; el
 * cobarde, siempre detrás.
 */
export function filaDe(h: Pick<Member, 'cls' | 'traits'> & { fila?: Fila }): Fila {
  return cobarde(h) ? 'detras' : (h.fila ?? FILA_DE_SERIE[h.cls]);
}

/**
 * Lo que lleva un héroe a la pelea: su línea, si avanza al vaciarse la de delante y si vuelve a su
 * línea tras cada golpe (el clérigo con maza; los demás se quedan en el frente, R1).
 */
export function lineaHeroe(
  h: Pick<Member, 'cls' | 'traits'> & { fila?: Fila },
  arma?: ArmaId,
): {
  row: Linea;
  forward: boolean;
  vuelve?: true;
  lento?: number;
} {
  // Desde «Armas», la línea sale del arma: de lejos, detrás; cuerpo a cuerpo, delante. El clérigo
  // con maza sale de la segunda, pega y vuelve, con menos ritmo. El cobarde, como los demás: huye a
  // tiempo (`MOMENTO.cobarde`), pero ya no va siempre detrás.
  if (arma) {
    if (arma === 'maza' && h.cls === 'clerigo')
      return { row: h.fila === 'delante' ? 0 : 1, forward: false, vuelve: true, lento: LENTO };
    const lejos = !!ARMAS[arma].lejos;
    const row = h.fila ? (h.fila === 'delante' ? 0 : 1) : lejos ? 1 : 0;
    return { row, forward: !lejos };
  }
  return {
    row: filaDe(h) === 'delante' ? 0 : 1,
    forward: ADELANTE.includes(h.cls) && !cobarde(h),
    ...(cobarde(h) ? { vuelve: true as const } : {}),
  };
}

/** Pega cuerpo a cuerpo (sale, pega y vuelve): ni de lejos ni de los que van detrás (la Reina). */
export const cuerpoACuerpo = (u: { ranged?: boolean; foe?: string }): boolean =>
  !u.ranged && !foeDef(u.foe)?.detras;

/** Los acechadores: esperan detrás hasta saltar sobre uno de la segunda línea. */
const acecha = (u: { foe?: string }): boolean => !!foeDef(u.foe)?.acecha;

/** El salto del acechador: lo que está en el aire (s de verdad). */
export const SALTO = 0.6;
/** Bajo tierra (s de verdad): se hunde, corre hasta su blanco y asoma; `fuera`, lo que se queda allí. */
export const TUNEL = { hunde: 0.35, asoma: 0.25, va: 1.4, fuera: 0.9 } as const;
/** Lo que tarda en girarse uno de los nuestros a por el que se ha colado (s de verdad). */
export const GIRA = 2;
/** Cada cuánto cambia de blanco un enemigo, si puede elegir (s de verdad, entre estos dos). */
export const CAMBIA = [7, 13] as const;
/** Lo que tarda en empezar sus especiales cada uno de una manada tras el anterior (s de la pelea). */
export const ESCALON = 1.5;

/**
 * Las líneas de los enemigos (en su orden): los de cuerpo a cuerpo, delante (si son más de
 * `POR_LINEA`, la mitad detrás); los de lejos, los que lanzan conjuros (la Reina) y los acechadores,
 * detrás.
 */
export function lineasEnemigos(
  foes: readonly { ranged?: boolean; foe?: string }[],
): { row: Linea; forward: boolean }[] {
  const cerca = foes.filter((f) => cuerpoACuerpo(f) && !acecha(f)).length;
  const delante = cerca > POR_LINEA ? Math.ceil(cerca / 2) : cerca;
  let k = 0;
  return foes.map((f) => {
    if (!cuerpoACuerpo(f)) return { row: 1, forward: false };
    if (acecha(f)) return { row: 1, forward: true };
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
