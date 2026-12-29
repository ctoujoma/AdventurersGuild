/**
 * Lo que se le ve a cada héroe en el duelo: lo que lleva puesto, el modelo de su arma (o su
 * legendaria), el parche y la cicatriz. Viaja con su nombre y su cara (`Quien`, en `core/duelo.ts`) y
 * es solo para dibujarlo: la pelea no lo mira. Por eso, de lo que manda el otro se quita lo que no se
 * conozca (otra versión del juego) en vez de rechazar el equipo.
 */
import { HILOS, LEYENDAS, type HiloId, type LeyendaId } from '../data/hilos';
import { PIEZAS } from '../data/piezas';
import { fightRoster } from './chains';
import { SLOTS, slotOf } from './gear';
import { ARMAS, type ArmaId } from './armas';
import type { HeroeDuelo } from './duelo';
import type { BossFight, Hero, ItemIcon, Marca, Rarity } from './model';

type Peleador = BossFight['heroes'][number];

export type Aspecto = Pick<
  Peleador,
  'eyepatch' | 'scar' | 'arma' | 'leyenda' | 'hilo' | 'rareza'
> & {
  gear?: Marca[];
};

/** Lo que más se manda de un héroe: una pieza por ranura. */
const PIEZAS_MAX = 3;

/** El de un héroe de la partida, como en las demás peleas. */
export function aspectoDe(h: Hero): Aspecto | undefined {
  const { eyepatch, scar, arma, leyenda, hilo, rareza, gear } = fightRoster([h])[0]!;
  return aspectoValido({ eyepatch, scar, arma, leyenda, hilo, rareza, gear: [gear ?? []].flat() });
}

const es = <K extends string>(o: Readonly<Record<K, unknown>>, k: unknown): k is K =>
  typeof k === 'string' && Object.hasOwn(o, k);
const calidad = (x: unknown): x is Rarity => ([0, 1, 2, 3, 4] as unknown[]).includes(x);

function marcaValida(x: unknown): Marca | null {
  const m = x as Partial<Marca> | null;
  if (!m || typeof m.icon !== 'string' || !calidad(m.rarity)) return null;
  if (!SLOTS.includes(slotOf({ icon: m.icon })!)) return null;
  const { unique, modelo } = m;
  // (El nombre de una legendaria busca su dibujo: que no sea el de algo que tiene todo objeto.)
  const nombre = typeof unique === 'string' && unique.length <= 60 && !(unique in {});
  const conocido = es(PIEZAS, modelo) || es(HILOS, modelo) || es(LEYENDAS, modelo);
  return {
    icon: m.icon,
    rarity: m.rarity,
    ...(nombre ? { unique } : {}),
    ...(conocido ? { modelo } : {}),
  };
}

/** Lo que se conoce de lo que llega (o nada). */
export function aspectoValido(x: unknown): Aspecto | undefined {
  const a = x as Record<keyof Aspecto, unknown> | null | undefined;
  if (!a || typeof a !== 'object') return undefined;
  const gear = Array.isArray(a.gear)
    ? a.gear.slice(0, PIEZAS_MAX).flatMap((m) => marcaValida(m) ?? [])
    : [];
  const out: Aspecto = {
    ...(a.eyepatch === true ? { eyepatch: true } : {}),
    ...(a.scar === true ? { scar: true } : {}),
    ...(es<ArmaId>(ARMAS, a.arma) ? { arma: a.arma } : {}),
    ...(es<LeyendaId>(LEYENDAS, a.leyenda)
      ? { leyenda: a.leyenda }
      : es<HiloId>(HILOS, a.hilo)
        ? { hilo: a.hilo, rareza: calidad(a.rareza) ? a.rareza : 0 }
        : {}),
    ...(gear.length ? { gear } : {}),
  };
  return Object.keys(out).length ? out : undefined;
}

const esArma = (icon: ItemIcon) => slotOf({ icon }) === 'arma';

/**
 * Con qué sale: lo suyo y el arma con que pelea (`arma`). Igualados se elige otra: la de casa (y su
 * dibujo) solo se le ve si es de ese tipo.
 */
export function aspectoCon(a: Aspecto | undefined, arma: ArmaId): Aspecto {
  if (!a) return {};
  if (a.arma === arma) return a;
  const { eyepatch, scar, gear } = a;
  const sin = gear?.filter((m) => !esArma(m.icon));
  return { eyepatch, scar, arma, ...(sin?.length ? { gear: sin } : {}) };
}

/** Como en las demás peleas (`BossFight.heroes`): para la escena y las tarjetas. */
export function peleadorDe(h: HeroeDuelo): Peleador {
  const { id, name, seed, cls, sex, serie } = h;
  return { id, name, seed, cls, sex, ...aspectoCon(h.aspecto, serie), arma: serie, fate: 'ok' };
}
