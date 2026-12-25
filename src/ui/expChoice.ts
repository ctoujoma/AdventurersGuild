import type { ExpLine } from '../core/model';

const CHOICE = /^expediciones\.sucesos\.(\w+)\.(\w+)\.\w+$/;

/** Si la línea es lo que salió de una decisión: el suceso y la opción que se eligió. */
export function choiceOf(l: ExpLine): { kind: string; option: string } | null {
  if (l.k !== 'eleccion' || typeof l.t === 'string') return null;
  const m = CHOICE.exec(l.t.k);
  return m ? { kind: m[1]!, option: m[2]! } : null;
}
