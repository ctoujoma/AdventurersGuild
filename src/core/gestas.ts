/**
 * Los rasgos que se ganan (`docs/rasgos.md`, solo con Beta): las gestas (tumbar a un jefe, ganar
 * siendo el último en pie, diez encargos con el mismo…) y las secuelas (caer ante la Reina, ver
 * morir a un compañero…). Como mucho, cuatro rasgos por héroe: con cuatro, una gesta espera a que
 * el jugador diga cuál deja (`responde`) y una secuela quita el ganado más antiguo. Los de
 * nacimiento no se tocan y lo que se pierde queda en el historial.
 */
import type { Kin } from '../data/enemigos';
import { msg } from '../textos';
import type { Gana, GameState, Hero } from './model';
import type { TraitId } from './party';
import type { Rng } from './rng';

/** Los que se ganan (los demás son de nacimiento). */
const GANADOS: ReadonlySet<TraitId> = new Set<TraitId>([
  'tuerto',
  'cojo',
  'cortado',
  'curtido',
  'velo',
  'matagigantes',
  'superviviente',
  'hermano',
  'defensor',
  'domador',
  'cripta',
  'quemado',
  'mordido',
  'pesadillas',
]);
export const esGanado = (id: TraitId) => GANADOS.has(id);

export const RASGOS_MAX = 4;
/** Lo que piden las gestas que se cuentan. */
export const META = { bandidos: 25, bestias: 35, juntos: 10 } as const;
/** De cada caída ante una bestia (o ante quien quema), las veces que deja «Mordido» (o «Quemado»). */
export const MORDISCO = 0.2;

/** Contra quién se peleó: sus familias, la Reina de la Cripta y si alguno quemó a los nuestros. */
export type Contra = Kin | 'reina' | 'fuego';

/** Lo que ha tumbado un héroe en una pelea (sale del motor). */
export interface Tumbados {
  bestia?: number;
  bandido?: number;
  jefe?: number;
}

const tiene = (h: Hero, id: TraitId) => h.traits.some((t) => t.id === id);
const espera = (h: Hero, id: TraitId) => !!h.gestas?.espera?.some((t) => t.id === id);
const nombre = (h: Hero, id: TraitId) => msg(`rasgos.rasgos.${id}.${h.sex}`);

const pierde = (s: Pick<GameState, 'day'>, h: Hero, id: TraitId) => {
  h.traits = h.traits.filter((t) => t.id !== id);
  h.history.push(msg('rasgos.gestas.historial_pierde', { dia: s.day, rasgo: nombre(h, id) }));
};

const gana = (s: Pick<GameState, 'day'>, h: Hero, id: TraitId, de?: Gana['de']) => {
  h.traits.push({ id, ...(de ? { de } : {}) });
  h.history.push(msg('rasgos.gestas.historial_gana', { dia: s.day, rasgo: nombre(h, id) }));
};

/** Una gesta: la gana o, si ya lleva cuatro, espera a que se elija cuál deja. */
function gesta(s: GameState, h: Hero, id: TraitId, de?: Gana['de']): Gana[] {
  if (tiene(h, id) || espera(h, id) || h.gestas?.no?.includes(id)) return [];
  const g: Gana = { id: h.id, rasgo: id, tipo: 'gesta', ...(de ? { de } : {}) };
  if (h.traits.length < RASGOS_MAX) {
    gana(s, h, id, de);
    return [g];
  }
  ((h.gestas ??= {}).espera ??= []).push({ id, ...(de ? { de } : {}) });
  return [{ ...g, elige: true }];
}

/** Una secuela: la gana; si ya llevaba cuatro, pierde el ganado más antiguo. */
export function secuela(
  s: Pick<GameState, 'day'>,
  h: Hero,
  id: TraitId,
  de?: Gana['de'],
): Gana | null {
  if (tiene(h, id)) return null;
  const quita =
    h.traits.length >= RASGOS_MAX ? h.traits.find((t) => GANADOS.has(t.id))?.id : undefined;
  if (quita) pierde(s, h, quita);
  gana(s, h, id, de);
  return {
    id: h.id,
    rasgo: id,
    tipo: 'secuela',
    ...(quita ? { quita } : {}),
    ...(de ? { de } : {}),
  };
}

/** Lo que deja una pelea (`vivos`: los nuestros que pelearon y siguen vivos). */
export function trasPelea(
  s: GameState,
  vivos: readonly Hero[],
  /** Cuántos héroes pelearon (también los que murieron). */
  n: number,
  res: {
    won: boolean;
    downed: readonly string[];
    mata?: Readonly<Record<string, Tumbados>>;
    contra?: readonly Contra[];
  },
  rng: Rng,
): Gana[] {
  const out: Gana[] = [];
  const cae = (h: Hero) => res.downed.includes(h.id);
  const pie = vivos.filter((h) => !cae(h));
  for (const h of vivos) {
    const m = res.mata?.[h.id];
    if (m) {
      const c = (h.gestas ??= {});
      if (m.bestia) c.bestias = (c.bestias ?? 0) + m.bestia;
      if (m.bandido) c.bandidos = (c.bandidos ?? 0) + m.bandido;
      if (m.jefe && res.won) out.push(...gesta(s, h, 'matagigantes'));
      if ((c.bestias ?? 0) >= META.bestias) out.push(...gesta(s, h, 'domador'));
      if ((c.bandidos ?? 0) >= META.bandidos) out.push(...gesta(s, h, 'defensor'));
    }
    if (res.won && n > 1 && pie.length === 1 && pie[0] === h && res.downed.length === n - 1)
      out.push(...gesta(s, h, 'superviviente'));
    if (!cae(h)) continue;
    const deja = (id: TraitId) => {
      const g = secuela(s, h, id);
      if (g) out.push(g);
    };
    if (res.won && res.contra?.includes('reina')) deja('cripta');
    if (res.contra?.includes('bestia') && !tiene(h, 'mordido') && rng.chance(MORDISCO))
      deja('mordido');
    // (Una de las dos: el jabalí de ceniza es bestia y quema.)
    else if (res.contra?.includes('fuego') && !tiene(h, 'quemado') && rng.chance(MORDISCO))
      deja('quemado');
  }
  return out;
}

/** Lo ganado lejos (en una expedición con amigos), apuntado aquí. Dice lo que de verdad ha cambiado. */
export function repite(s: GameState, xs: readonly Gana[]): Gana[] {
  return xs.flatMap((g) => {
    const h = s.heroes.find((x) => x.id === g.id);
    if (!h) return [];
    return g.tipo === 'gesta' ? gesta(s, h, g.rasgo, g.de) : (secuela(s, h, g.rasgo, g.de) ?? []);
  });
}

/** Quienes han visto morir a un compañero (los hermanos de armas, en `hermanos`). */
export function duelos(s: GameState, vivos: readonly Hero[], muertos: readonly Hero[]): Gana[] {
  if (!muertos.length) return [];
  const out = hermanos(s);
  for (const h of vivos) {
    const g = secuela(s, h, 'pesadillas');
    if (g) out.push(g);
  }
  return out;
}

/** Un encargo juntos: a los diez con el mismo, los dos se hacen hermanos de armas (uno por héroe). */
export function juntos(s: GameState, vivos: readonly Hero[]): Gana[] {
  const out: Gana[] = [];
  const cuenta = (a: Hero, b: Hero) => {
    const j = ((a.gestas ??= {}).juntos ??= {});
    return (j[b.id] = (j[b.id] ?? 0) + 1);
  };
  const libre = (h: Hero) => !tiene(h, 'hermano') && !espera(h, 'hermano');
  vivos.forEach((a, i) => {
    for (const b of vivos.slice(i + 1)) {
      const n = cuenta(a, b);
      cuenta(b, a);
      if (n < META.juntos || !libre(a) || !libre(b)) continue;
      out.push(...gesta(s, a, 'hermano', { id: b.id, name: b.name }));
      out.push(...gesta(s, b, 'hermano', { id: a.id, name: a.name }));
    }
  });
  return out;
}

/**
 * Los hermanos de armas al día: si el otro ha muerto, deja Pesadillas (y se dice por quién); si ya
 * no está en el gremio, o ha dejado de serlo, se pierde. (Al amanecer y al morir alguien.)
 */
export function hermanos(s: GameState): Gana[] {
  const out: Gana[] = [];
  const suyo = (h: Hero) => h.traits.find((t) => t.id === 'hermano')?.de;
  const falta = (h: Hero, de: { id: string }): 'muerto' | 'fuera' | null => {
    const o = s.heroes.find((x) => x.id === de.id);
    if (!o) return 'fuera';
    if (o.status === 'muerto') return 'muerto';
    const mio =
      suyo(o)?.id === h.id ||
      o.gestas?.espera?.some((t) => t.id === 'hermano' && t.de?.id === h.id);
    return mio ? null : 'fuera';
  };
  // Primero se mira quién falta (con todos como estaban) y luego se cambia.
  const cambios = s.heroes
    .filter((h) => h.status !== 'muerto')
    .map((h) => {
      const de = suyo(h);
      const pide = h.gestas?.espera?.find((t) => t.id === 'hermano')?.de;
      return { h, de, por: de && falta(h, de), pide: pide && falta(h, pide) };
    });
  for (const { h, de, por, pide } of cambios) {
    if (pide) h.gestas!.espera = h.gestas!.espera!.filter((t) => t.id !== 'hermano');
    if (!de || !por) continue;
    const pesa = h.traits.find((t) => t.id === 'pesadillas');
    pierde(s, h, 'hermano');
    if (por === 'fuera') continue;
    if (pesa) pesa.de = de;
    else gana(s, h, 'pesadillas', de);
    out.push({ id: h.id, rasgo: 'pesadillas', tipo: 'secuela', de });
  }
  return out;
}

/**
 * La gesta que esperaba: con `quita`, entra en lugar de ese rasgo ganado; sin él, se queda como
 * está y esa gesta ya no vuelve (con el hermano de armas, los dos vuelven a contar desde cero).
 */
export function responde(s: GameState, h: Hero, rasgo: TraitId, quita: TraitId | null): boolean {
  const e = h.gestas?.espera?.find((t) => t.id === rasgo);
  if (!e || (quita && !(GANADOS.has(quita) && tiene(h, quita)))) return false;
  const g = h.gestas!;
  g.espera = g.espera!.filter((t) => t !== e);
  if (!g.espera.length) delete g.espera;
  if (quita) {
    pierde(s, h, quita);
    gana(s, h, rasgo, e.de);
  } else if (rasgo === 'hermano') {
    const o = s.heroes.find((x) => x.id === e.de?.id);
    delete g.juntos?.[e.de!.id];
    delete o?.gestas?.juntos?.[h.id];
  } else (g.no ??= []).push(rasgo);
  hermanos(s);
  return true;
}

/** Por dónde va en las gestas que se cuentan y aún no tiene (para la ficha). */
export function caminos(
  h: Hero,
): { rasgo: 'defensor' | 'domador' | 'hermano'; n: number; de: number; con?: string }[] {
  const g = h.gestas;
  if (!g) return [];
  const falta = (id: TraitId) => !tiene(h, id) && !espera(h, id) && !g.no?.includes(id);
  const [con, n] = Object.entries(g.juntos ?? {}).sort((a, b) => b[1] - a[1])[0] ?? [];
  return [
    ...(g.bandidos && falta('defensor')
      ? [{ rasgo: 'defensor' as const, n: g.bandidos, de: META.bandidos }]
      : []),
    ...(g.bestias && falta('domador')
      ? [{ rasgo: 'domador' as const, n: g.bestias, de: META.bestias }]
      : []),
    ...(n && con && falta('hermano')
      ? [{ rasgo: 'hermano' as const, n: Math.min(n, META.juntos), de: META.juntos, con }]
      : []),
  ];
}

/** Las chapas de un informe con lo que se ha ganado. */
export const chapas = (s: GameState, xs: readonly Gana[]) =>
  xs.map((g) => {
    const h = s.heroes.find((x) => x.id === g.id)!;
    return {
      t: msg(`rasgos.gestas.${g.elige ? 'chip_elige' : `chip_${g.tipo}`}`, {
        heroe: h.name,
        rasgo: nombre(h, g.rasgo),
      }),
      k: g.tipo === 'gesta' ? ('good' as const) : ('warn' as const),
    };
  });
