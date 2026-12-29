/** El color de cada amigo que está de visita (su contorno y su nombre): el de su escudo, bien vivo. */
import { P } from '../art/palette';
import type { CrestColor } from '../data/custom';

const DE_ESCUDO: Record<CrestColor, string> = {
  vino: P.hot,
  mar: P.cyan,
  bosque: P.lime,
  oro: P.orange,
  // (El azul noche no resalta sobre nada: un violeta, que en la paleta no hay tan vivo.)
  noche: '#c77dff',
};
const COLORES: readonly string[] = [...Object.values(DE_ESCUDO), P.lemon, P.sky, P.white];

const suyo = (escudo?: readonly [string, string]): string =>
  DE_ESCUDO[escudo?.[0] as CrestColor] ?? P.lemon;

/** El de uno solo (el tuyo, en la taberna de otro). */
export const haloDe = suyo;

/**
 * Los de quienes están a la vez, sin repetir: si el suyo ya lo lleva otro, el primero libre. `antes`: los
 * que ya tenían, para que nadie cambie de color porque se vaya otro.
 */
export function halosDe(
  gente: readonly { id: string; escudo?: readonly [string, string] }[],
  antes: ReadonlyMap<string, string> = new Map(),
): Map<string, string> {
  const out = new Map(gente.flatMap((x) => (antes.has(x.id) ? [[x.id, antes.get(x.id)!]] : [])));
  for (const x of gente) {
    if (out.has(x.id)) continue;
    const usados = new Set(out.values());
    const color = suyo(x.escudo);
    out.set(x.id, usados.has(color) ? (COLORES.find((c) => !usados.has(c)) ?? color) : color);
  }
  return out;
}
