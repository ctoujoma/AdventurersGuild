/**
 * Los hechos de la gaceta de El Palomar (`docs/palomar.md`, con Beta): lo sonado que pasa en la taberna,
 * sacado de comparar la partida antes y después de cada cambio, como la temporada. Se apunta siempre en la
 * partida y solo sale de ella si se acepta (`platform/gaceta.ts`). De cada uno, qué es, cuál y cuándo:
 * nunca un nombre ni nada escrito por nadie.
 */
import type { GameState, Item } from './model';
import { isBeta } from './motor/beta';
import { DAY_SECONDS } from './balance';

/** De más a menos sonado. (`duelos` no sale de la partida: lo pone `platform/gaceta.ts`.) */
export const HECHOS = [
  'copa',
  'historia',
  'jefe',
  'rango',
  'legendario',
  'caido',
  'duelos',
  'asalto',
  'expedicion',
] as const;
export type ClaseHecho = (typeof HECHOS)[number];

export interface Hecho {
  k: ClaseHecho;
  /** Cuál: el jefe, la banda, el escalón, la clase… (minúsculas, cifras y guiones). */
  q: string;
  /** Cuándo, de reloj (ms). */
  t: number;
}

/** Lo que dura una noticia (ms) y las que se guardan. */
export const DURA_HECHO = 7 * 86_400_000;
const MAX_HECHOS = 12;
/** De cada taberna salen los tres más sonados. */
export const SONADOS = 3;
/** Por debajo de estos días fuera, una expedición no es noticia. */
const DIAS_FUERA = 4;

const gastado = (s: GameState) => (s.day - 1) * DAY_SECONDS + (s.clock ?? 0);
const legendarias = (s: GameState): Item[] =>
  [...s.inventory, ...s.heroes.flatMap((h) => Object.values(h.worn ?? {}))].filter(
    (x) => !!x && x.rarity === 4 && !!x.kind && x.kind !== 'tesoro',
  );

function nuevos(a: GameState, b: GameState): [ClaseHecho, string][] {
  const out: [ClaseHecho, string][] = [];
  for (const [k, x] of Object.entries(b.bestiary ?? {}))
    if (k.startsWith('jefe:') && x.n > (a.bestiary?.[k]?.n ?? 0)) out.push(['jefe', k.slice(5)]);
  if ((b.stats?.raids ?? 0) > (a.stats?.raids ?? 0)) {
    const banda = b.lastRaid?.band ?? a.raid?.band;
    // (Las partidas viejas traen el nombre escrito: no se manda.)
    const i = typeof banda === 'object' ? /bandas\.(\d+)\./.exec(banda.k)?.[1] : undefined;
    out.push(['asalto', i ?? '']);
  }
  if (a.grado !== undefined && (b.grado ?? 0) > a.grado) out.push(['rango', String(b.grado)]);
  for (const h of b.heroes)
    if (h.status === 'muerto') {
      const antes = a.heroes.find((x) => x.id === h.id);
      if (antes && antes.status !== 'muerto') out.push(['caido', h.cls]);
    }
  const habia = new Set(legendarias(a).map((x) => x.id));
  for (const x of legendarias(b)) if (!habia.has(x.id)) out.push(['legendario', x.kind!]);
  for (const e of a.expeditions ?? []) {
    if (b.expeditions?.some((x) => x.id === e.id)) continue;
    const dias = Math.round((gastado(b) - e.from) / DAY_SECONDS);
    const vuelven = b.heroes.some((h) => e.heroIds.includes(h.id) && h.status !== 'muerto');
    if (vuelven && dias >= DIAS_FUERA) out.push(['expedicion', String(dias)]);
  }
  for (const c of b.chains ?? [])
    if (c.status === 'hecha' && a.chains?.find((x) => x.id === c.id)?.status === 'activa')
      out.push(['historia', c.id]);
  for (const x of b.trophies)
    if (x.temporada && !a.trophies.some((y) => y.id === x.id))
      out.push(['copa', `${x.icon.slice(5)}-${x.temporada}`]);
  return out;
}

/** La partida de después, con lo sonado apuntado. */
export function apuntaHechos(antes: GameState, despues: GameState, ahora: number): GameState {
  if (!isBeta() || antes === despues || antes.seed !== despues.seed) return despues;
  const hay = nuevos(antes, despues);
  if (!hay.length) return despues;
  const hechos = [
    ...(despues.hechos ?? []).filter((x) => x.t > ahora - DURA_HECHO),
    ...hay.map(([k, q]) => ({ k, q, t: ahora })),
  ];
  return { ...despues, hechos: hechos.slice(-MAX_HECHOS) };
}

const peso = (k: ClaseHecho) => HECHOS.indexOf(k);
/** De más a menos sonado y, a igual, lo último primero. */
export const porSonado = (a: Hecho, b: Hecho) => peso(a.k) - peso(b.k) || b.t - a.t;

/** Los más sonados de la semana, de clases distintas. */
export function sonados(hechos: readonly Hecho[], ahora: number): Hecho[] {
  const vistas = new Set<string>();
  return hechos
    .filter((x) => x.t > ahora - DURA_HECHO)
    .sort(porSonado)
    .filter((x) => !vistas.has(x.k) && !!vistas.add(x.k))
    .slice(0, SONADOS);
}
