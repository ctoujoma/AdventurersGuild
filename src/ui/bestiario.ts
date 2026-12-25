/** De cada entrada del bestiario (`core/bestiary.ts`), con quién se pelea: sus fichas y sus tipos. */
import { ganaA, type TipoArma } from '../core/armas';
import type { Heading } from '../core/model';
import { foeDef, FOES, tipoDe } from '../data/enemigos';
import { allRivals, expRival, type Guardian } from '../data/rivales';

/** Las fichas de pelea de una entrada (`data/enemigos.ts`): una o, en las bandas, sus tipos. */
export function fichasDe(key: string): string[] {
  const [kind, a, b] = key.split(':');
  if (kind === 'banda') return ['maton', 'arquero', 'ganzua', 'cabecilla'];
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

/** Sus tipos en el triángulo, sin repetir, y el que gana a cada uno. */
export function tiposDe(key: string): { tipo: TipoArma; gana: TipoArma }[] {
  const tipos = new Set(fichasDe(key).flatMap((f) => tipoDe(f) ?? []));
  return [...tipos].map((tipo) => ({ tipo, gana: ganaA(tipo) }));
}

/** A quién ataca más (las bandas, cada uno a lo suyo: nada). */
export function presaDe(key: string): 'debil' | 'lejos' | 'azar' | 'delante' | undefined {
  const fs = fichasDe(key);
  return fs.length === 1 ? foeDef(fs[0])?.prefer : undefined;
}
