/**
 * Una pelea contra el grupo de un amigo, guardada para que la vea al volver: los dos equipos, la semilla y qué
 * botón se pulsó en cada paso. Con eso sale igual (`core/duelo.ts`), así que también se comprueba que acabó como
 * dicen; si el juego ha cambiado entre medias y ya no sale, se queda en el resultado.
 */
import {
  Duelo,
  equipoValido,
  ordenValida,
  type Bando,
  type Equipo,
  type OrdenDuelo,
} from '../core/duelo';
import { alive } from '../core/fight';

export interface Pelea {
  semilla: string;
  a: Equipo;
  b: Equipo;
  real: boolean;
  /** Las órdenes, en su orden: en qué paso, de quién y cuál. */
  o: [paso: number, de: Bando, orden: OrdenDuelo][];
  /** Cómo quedó: en qué paso y la huella del final. */
  fin: [paso: number, huella: number];
}

/** Las que caben en una pelea entera, de sobra. */
const MAX_ORDENES = 4000;

export function leePelea(texto: string): Pelea | null {
  try {
    const p = JSON.parse(texto) as Partial<Pelea> | null;
    const [a, b] = [equipoValido(p?.a), equipoValido(p?.b)];
    if (!p || !a || !b || typeof p.semilla !== 'string' || p.semilla.length > 80) return null;
    if (!Array.isArray(p.o) || p.o.length > MAX_ORDENES || !Array.isArray(p.fin)) return null;
    const o = p.o.map(([paso, de, x]): Pelea['o'][number] => {
      const orden = ordenValida(x);
      if (!Number.isInteger(paso) || (de !== 'a' && de !== 'b') || !orden) throw new Error();
      return [paso, de, orden];
    });
    return {
      semilla: p.semilla,
      a,
      b,
      real: p.real === true,
      o,
      fin: [Number(p.fin[0]), Number(p.fin[1])],
    };
  } catch {
    return null;
  }
}

/** La juega entera, sin verla: si acaba como dice, el duelo acabado; si no, null. */
export function repasa({ semilla, a, b, real, o, fin }: Pelea): Duelo | null {
  const d = new Duelo(semilla, a, b, real);
  for (let i = 0; !d.fin && d.step <= fin[0];) {
    for (; i < o.length && o[i]![0] <= d.step; i++) d.ordena(o[i]![1], o[i]![2]);
    if (!d.fin) d.tick();
  }
  return d.fin && d.step === fin[0] && d.huella() === fin[1] ? d : null;
}

/** Cuántos quedaron en pie de los que ganaron (0, un empate). */
export const enPie = (d: Duelo): number =>
  d.fin?.gana ? d.bando(d.fin.gana).filter(alive).length : 0;
