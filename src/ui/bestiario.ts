/** De cada entrada del bestiario (`core/bestiary.ts`), con quién se pelea: sus fichas y sus tipos. */
import type { PixelBuffer } from '../art/pixel';
import { ganaA, type TipoArma } from '../core/armas';
import { BANDAS } from '../core/bandas';
import type { Heading } from '../core/model';
import { foeDef, FOES, tipoDe, type FoeId } from '../data/enemigos';
import { allRivals, expRival, type Guardian } from '../data/rivales';

/** Las fichas de pelea de una entrada (`data/enemigos.ts`): una o, en las bandas, sus tipos. */
export function fichasDe(key: string): string[] {
  const [kind, a, b] = key.split(':');
  if (kind === 'banda') return [...new Set(BANDAS[Number(a)]?.gente ?? [])];
  let foe: string | undefined;
  if (kind === 'jefe') foe = a && a in FOES ? a : undefined;
  if (kind === 'exp') foe = expRival(a as Heading, Number(b)).foe;
  // Los guardianes, por su clave (no por su rumbo ni su puesto).
  if (kind === 'guardian')
    foe = allRivals().find((r) => r.guardian && (r.rival as Guardian).key === a)?.rival.foe;
  if (!foe) return [];
  return [...new Set(foeDef(foe)?.banda ?? [foe])];
}

/** El acechador que va con ellos en las expediciones, si lo hay (su salto sale en su página). */
export function acechaDe(key: string): string[] {
  const [kind, a, b] = key.split(':');
  const x = kind === 'exp' ? expRival(a as Heading, Number(b)).acecha : undefined;
  return x ? [x] : [];
}

/** De una banda, quién viene y cuántos de cada (con la banda entera); de los demás, nada. */
export function genteDe(key: string): { foe: FoeId; n: number }[] {
  const [kind, a] = key.split(':');
  const gente = kind === 'banda' ? (BANDAS[Number(a)]?.gente ?? []) : [];
  return [...new Set(gente)].map((foe) => ({ foe, n: gente.filter((x) => x === foe).length }));
}

/** Sus tipos en el triángulo, sin repetir, y el que gana a cada uno. */
export function tiposDe(key: string): { tipo: TipoArma; gana: TipoArma }[] {
  const gente = genteDe(key);
  let tipos = new Set(fichasDe(key).flatMap((f) => tipoDe(f) ?? []));
  if (gente.length) {
    // De una banda, el de la mayoría (los dos, si van a la par): qué arma conviene llevar.
    const de = (x: TipoArma) => gente.reduce((n, g) => n + (tipoDe(g.foe) === x ? g.n : 0), 0);
    const mas = Math.max(...[...tipos].map(de));
    tipos = new Set([...tipos].filter((x) => de(x) === mas));
  }
  return [...tipos].map((tipo) => ({ tipo, gana: ganaA(tipo) }));
}

/** A quién ataca más (las bandas, cada uno a lo suyo: nada). */
export function presaDe(key: string): 'debil' | 'lejos' | 'azar' | 'delante' | undefined {
  const fs = fichasDe(key);
  return fs.length === 1 ? foeDef(fs[0])?.prefer : undefined;
}

/**
 * Los fotogramas, recortados todos igual a lo que ocupan: sin el aire de los lados y de arriba (los
 * lienzos son mucho más anchos que el bicho). El de abajo se queda: es la altura a la que vuelan.
 */
export function aRas(frames: readonly PixelBuffer[]): readonly PixelBuffer[] {
  const { w, h } = frames[0]!;
  if (frames.some((b) => b.w !== w || b.h !== h)) return frames;
  let [x0, x1, y0] = [w, -1, h];
  for (const b of frames)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (b.data[y * w + x]) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
        }
  return x1 < 0 ? frames : frames.map((b) => b.crop(x0, y0, x1 - x0 + 1, h - y0));
}

/**
 * La escala de la lista, la misma para todos (así se ve cuál es más grande): la mayor, sin pasar de
 * `tope`, que cae en píxeles enteros de la pantalla (`dpr`: los que tiene cada píxel de la página).
 */
export const escalaLista = (dpr: number, tope = 1.34): number =>
  Math.max(1, Math.floor(tope * dpr) / dpr);
