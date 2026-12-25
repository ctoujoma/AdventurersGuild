/**
 * Los jefes que cambian el cielo a media vida (Beta), al pasar de fase. Solo se ve: la dragona de
 * hielo trae la ventisca; la Reina de la Cripta, oscuridad con nubes; el jabalí y la Dragona de Ceniza,
 * nubes y ceniza en el aire; el Guardián de las Nieves, también la ventisca. Decidido en `tools/fuego.html`.
 */
import type { BossKind } from '../../data/bosses';
import { expRival } from '../../data/rivales';
import { climaTormenta } from './tiempo';
import type { Clima } from './luz';
import type { MarchNow } from './marcha';

export type Invoca = 'ventisca' | 'sombra' | 'ceniza';

const DE: Partial<Record<BossKind | string, Invoca>> = {
  dragona: 'ventisca',
  reina: 'sombra',
  jabali: 'ceniza',
  dragona_ceniza: 'ceniza',
  guardian_nieves: 'ventisca',
};

/** El cielo que trae el jefe (o el guardián) de esta pelea, si trae alguno. */
export function invocaDe(m: MarchNow): Invoca | undefined {
  if (m.vivo) return DE[m.vivo.foe ?? m.vivo.jefe ?? ''];
  const r = m.rival;
  return r?.guardian ? DE[expRival(r.heading, r.idx, r.idx).foe] : undefined;
}

/** El que toca en el segundo `ct` de la pelea: desde que pasa de fase hasta que acaba. */
export function invocado(m: MarchNow, fase: number | undefined, ct: number): Invoca | undefined {
  if (fase === undefined || ct < fase || m.vivo?.fin) return undefined;
  return invocaDe(m);
}

/**
 * Con el guardián que ya llegó con tormenta (`rival.tormenta`), lo que trae se suma a la suya; la
 * ceniza del jabalí, no: deja de llover.
 */
export function conTormenta(i: Invoca, tormenta: Clima): Clima {
  const suyo = climaFase(i);
  if (i === 'ceniza') return suyo;
  const out: Clima = { ...tormenta };
  for (const k of Object.keys(suyo) as (keyof Clima)[]) out[k] = Math.max(out[k] ?? 0, suyo[k]!);
  // (La tormenta ya oscurece: con las dos enteras no se vería a nadie.)
  if (out.sombra) out.sombra *= 0.7;
  return out;
}

/** El tiempo de cada uno. */
export function climaFase(i: Invoca): Clima {
  switch (i) {
    case 'ventisca':
      return climaTormenta('sierra');
    case 'sombra':
      return { rain: 0, fog: 0.25, cloud: 1, wind: 0.25, sombra: 1 };
    case 'ceniza':
      return { rain: 0, fog: 0.3, cloud: 1, wind: 0.25, ash: 0.9, sombra: 0.7, pavesas: 1 };
  }
}
