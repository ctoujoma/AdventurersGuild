/**
 * El código de sala: cinco letras para decirlas de viva voz. Sin vocales (no salen palabras) ni las
 * que se confunden al oírlas o leerlas (V con B, W, L, I con 1…).
 */
export const LETRAS = 'BCDFGHJKMNPQRSTXYZ';
export const LARGO = 5;
/** El de cada jugador, para pedirle amistad: siempre el mismo, así que más largo (que no se acierte probando). */
export const LARGO_FIJO = 8;

export function nuevoCodigo(largo = LARGO): string {
  // De un octeto se descartan los que harían salir más unas letras que otras.
  const tope = 256 - (256 % LETRAS.length);
  let out = '';
  while (out.length < largo)
    for (const x of crypto.getRandomValues(new Uint8Array(8)))
      if (x < tope && out.length < largo) out += LETRAS[x % LETRAS.length];
  return out;
}

/** El código de lo que escriban o peguen (en minúsculas, con espacios o el enlace); null si no es. */
export function leeCodigo(texto: string, largo = LARGO): string | null {
  const c = texto
    .slice(Math.max(texto.lastIndexOf('#'), texto.lastIndexOf('=')) + 1)
    .replace(/[\s.-]/g, '')
    .toUpperCase();
  return c.length === largo && [...c].every((x) => LETRAS.includes(x)) ? c : null;
}
export const leeFijo = (texto: string): string | null => leeCodigo(texto, LARGO_FIJO);
/** Como se enseña: BCDF-GHJK. */
export const escribeFijo = (c: string): string => `${c.slice(0, 4)}-${c.slice(4)}`;

export async function sha(texto: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return btoa(String.fromCharCode(...new Uint8Array(h).subarray(0, 16)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}
/** Quién es cada uno en el puente: sale de su llave, que solo tiene él. Con esto no se puede ser él. */
export const idDe = sha;
export const esId = (x: unknown): x is string => typeof x === 'string' && /^[\w-]{22}$/.test(x);
/** Un nombre como venga: sin nada invisible y corto. */
export const limpia = (x: unknown): string =>
  (typeof x === 'string' ? x : '').replace(/\p{C}/gu, '').trim().slice(0, 20);
