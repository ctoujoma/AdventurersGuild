/**
 * Lo visto de las notas de la pelea (en este navegador, `jarro:combate-visto`, como los ajustes):
 * la pista de la cámara (R1) y el entrenamiento (`core/entreno.ts`).
 */

const KEY = 'jarro:combate-visto';
/** Lo visto desde que se abrió: vale aunque el navegador no deje guardar. */
const ahora = new Set<string>();

/** Las notas que ya ha visto. */
export function leccionesVistas(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    const antes = Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
    return new Set([...antes, ...ahora]);
  } catch {
    return new Set(ahora);
  }
}

/** Apunta una nota como vista. */
export function verLeccion(k: string): void {
  const s = leccionesVistas();
  if (s.has(k)) return;
  s.add(k);
  ahora.add(k);
  try {
    localStorage.setItem(KEY, JSON.stringify([...s]));
  } catch {
    /* sin almacenamiento: se vuelve a ver la próxima vez */
  }
}
