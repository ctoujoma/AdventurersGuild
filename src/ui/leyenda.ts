/**
 * Lo visto de las notas de la pelea (en este navegador, `jarro:combate-visto`, como los ajustes):
 * hoy solo la pista de la cámara (R1).
 */

const KEY = 'jarro:combate-visto';

/** Las notas que ya ha visto. */
export function leccionesVistas(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

/** Apunta una nota como vista. */
export function verLeccion(k: string): void {
  const s = leccionesVistas();
  if (s.has(k)) return;
  s.add(k);
  try {
    localStorage.setItem(KEY, JSON.stringify([...s]));
  } catch {
    /* sin almacenamiento: se vuelve a ver la próxima vez */
  }
}
