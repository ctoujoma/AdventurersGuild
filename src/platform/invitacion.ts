/**
 * La invitación a un duelo que va en el enlace: quién invita y su código de amistad, delante del de la sala
 * (`#Ana=BCDFGHJK=MNPQR`). Así, si la sala ya no está o quien la abre aún no tiene la torre, queda de quién era. Un
 * juego de antes lee solo lo que va tras el último `=`: la sala, como siempre.
 */
import { LETRAS, leeFijo } from '../../puente/codigo';

/** Lo largo que puede ser un nombre. */
const LARGO = 20;

export interface Invitacion {
  /** El código fijo de quien invita, para pedirle amistad (vacío si no tiene). */
  codigo: string;
  /** Quién invita, si se sabe. */
  nombre?: string;
  /** Era para un duelo. */
  duelo?: true;
  /** Ya se le ha dicho: 1, sin tener la torre; 2, teniéndola. */
  vista?: 1 | 2;
}

/** Un nombre como venga: sin nada invisible, sin lo que separa las partes, y corto. */
const limpia = (x: unknown): string =>
  (typeof x === 'string' ? x : '')
    .slice(0, LARGO)
    .replace(/[\p{C}#=]/gu, '')
    .trim();

/** Lo que va detrás de `#`: la sala y, si se sabe, quién invita. */
export function escribeInvitacion(sala: string, nombre: string, codigo = ''): string {
  const n = limpia(nombre);
  return n ? `${encodeURIComponent(n)}=${codigo}=${sala}` : sala;
}

const FORMA = new RegExp(`(?:^|#)([^=#]+)=([${LETRAS}]{8})?=[${LETRAS}]{5}$`);

/** Quién invita, del enlace o de lo que va detrás de `#`; null si no lo dice. */
export function leeInvitacion(texto: string): Invitacion | null {
  const m = FORMA.exec(suelta(texto.trim()));
  const nombre = limpia(m?.[1]);
  return nombre ? { codigo: m![2] ?? '', nombre, duelo: true } : null;
}

/** Lo guardado (antes era solo el código). */
export function repasaInvitacion(x: unknown): Invitacion | null {
  if (typeof x === 'string') x = { codigo: x };
  const g = (x ?? {}) as Partial<Record<keyof Invitacion, unknown>>;
  const codigo = (typeof g.codigo === 'string' && leeFijo(g.codigo)) || '';
  const nombre = limpia(g.nombre);
  if (!codigo && !nombre) return null;
  return {
    codigo,
    ...(nombre ? { nombre } : {}),
    ...(g.duelo === true ? { duelo: true } : {}),
    ...(g.vista === 1 || g.vista === 2 ? { vista: g.vista } : {}),
  };
}

/** Sin los `%20` y demás; tal cual si viene cortado. */
export function suelta(x: string): string {
  try {
    return decodeURIComponent(x);
  } catch {
    return x;
  }
}
