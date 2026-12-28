/**
 * El cara a cara con cada amigo: los duelos ganados y perdidos, cómo han ido los últimos y lo que ha hecho
 * cada héroe (de ahí salen el MVP y el mejor sanador). Vive solo en este navegador, como la lista de amigos;
 * se apunta siempre y se enseña con la mesa de El Palomar.
 */
import { CLASSES } from '../core/generate';
import type { ClassId } from '../core/party';
import type { Bando, Duelo, HeroeDuelo } from '../core/duelo';
import { sumaRacha } from '../platform/gaceta';

const GUARDA = 'jarro:caraacara';
/** Los héroes que se recuerdan de cada lado, y los rivales (los de hace más se olvidan). */
export const MAX_HEROES = 8;
export const MAX_CARAS = 120;
/** Los duelos de los que se recuerda cómo acabaron. */
export const MAX_ULTIMOS = 10;

export type Como = 'gano' | 'pierdo' | 'empate';

/** Lo que ha hecho un héroe en los duelos de los dos, y lo justo para pintarle la cara. */
export interface Gesta extends Pick<HeroeDuelo, 'name' | 'cls' | 'sex' | 'seed' | 'dress'> {
  /** Duelos en los que ha estado y en los que ha sido el MVP de su grupo. */
  n: number;
  mvp: number;
  /** Vida quitada y curada, y rivales tumbados. */
  quita: number;
  cura: number;
  tumba: number;
  /** El último (`Date.now`). */
  t: number;
}

export interface Cara {
  /** Duelos ganados, perdidos y empatados. */
  g: number;
  p: number;
  e: number;
  /** Cuándo fue el último (`Date.now`). */
  t: number;
  /** Los últimos, del más viejo al más nuevo. */
  ult: Como[];
  /** Los héroes de cada lado. */
  yo: Gesta[];
  el: Gesta[];
}

const nueva = (): Cara => ({ g: 0, p: 0, e: 0, t: 0, ult: [], yo: [], el: [] });

const cifra = (x: unknown) => (Number.isFinite(x) && Number(x) > 0 ? Math.floor(Number(x)) : 0);
const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const COMO: readonly unknown[] = ['gano', 'pierdo', 'empate'] satisfies Como[];

function gesta(x: unknown): Gesta[] {
  const h = x as Partial<Gesta> | null;
  if (typeof h?.seed !== 'string' || !CLASSES.includes(h.cls as ClassId)) return [];
  return [
    {
      name: String(h.name).slice(0, 40),
      cls: h.cls as ClassId,
      sex: h.sex === 'f' ? 'f' : 'm',
      seed: h.seed,
      ...(h.dress && typeof h.dress === 'object' ? { dress: h.dress } : {}),
      n: cifra(h.n),
      mvp: cifra(h.mvp),
      quita: cifra(h.quita),
      cura: cifra(h.cura),
      tumba: cifra(h.tumba),
      t: cifra(h.t),
    },
  ];
}

export function carasACara(): Record<string, Cara> {
  try {
    const g = JSON.parse(localStorage.getItem(GUARDA) ?? 'null') as Record<string, Cara> | null;
    return Object.fromEntries(
      Object.entries(g ?? {}).map(([id, c]) => [
        id,
        {
          g: cifra(c?.g),
          p: cifra(c?.p),
          e: cifra(c?.e),
          t: cifra(c?.t),
          ult: lista(c?.ult)
            .filter((x): x is Como => COMO.includes(x))
            .slice(-MAX_ULTIMOS),
          yo: lista(c?.yo).flatMap(gesta),
          el: lista(c?.el).flatMap(gesta),
        },
      ]),
    );
  } catch {
    return {};
  }
}

/** Lo que ha hecho cada uno de un bando en un duelo. El MVP, quien más vida ha quitado y curado. */
export function gestas(d: Pick<Duelo, 'events' | 'heroesDe'>, b: Bando): Gesta[] {
  const hs = d.heroesDe[b].map(({ id, name, cls, sex, seed, dress }) => ({
    id,
    ...{ name, cls, sex, seed, ...(dress ? { dress } : {}) },
    ...{ n: 1, mvp: 0, quita: 0, cura: 0, tumba: 0, t: 0 },
  }));
  const mios = new Map(hs.map((h) => [h.id, h]));
  for (const e of d.events) {
    if (e.kind !== 'hit' && e.kind !== 'heal' && e.kind !== 'down') continue;
    const h = mios.get(e.from);
    // (Curar, a los suyos; quitar y tumbar, a los otros.)
    if (!h || mios.has(e.to) !== (e.kind === 'heal')) continue;
    if (e.kind === 'hit') h.quita += e.dealt;
    else if (e.kind === 'heal') h.cura += e.dealt;
    else h.tumba++;
  }
  const hace = (h: Gesta) => h.quita + h.cura;
  const mejor = hs.reduce((x, y) => (hace(y) > hace(x) ? y : x), hs[0]!);
  if (mejor && hace(mejor) > 0) mejor.mvp = 1;
  return hs.map(({ id, ...h }) => {
    void id;
    return { ...h, quita: Math.round(h.quita), cura: Math.round(h.cura) };
  });
}

function suma(antes: readonly Gesta[], hoy: readonly Gesta[], t: number): Gesta[] {
  const todos = new Map(antes.map((h) => [h.seed, h]));
  for (const h of hoy) {
    const x = todos.get(h.seed);
    todos.set(h.seed, {
      ...h,
      n: h.n + (x?.n ?? 0),
      mvp: h.mvp + (x?.mvp ?? 0),
      quita: h.quita + (x?.quita ?? 0),
      cura: h.cura + (x?.cura ?? 0),
      tumba: h.tumba + (x?.tumba ?? 0),
      t,
    });
  }
  return [...todos.values()].sort((x, y) => y.t - x.t).slice(0, MAX_HEROES);
}

/** Apunta cómo ha acabado un duelo con `id`, y lo que ha hecho cada uno. */
export function apuntaCara(
  id: string,
  como: Como,
  hizo: { yo: readonly Gesta[]; el: readonly Gesta[] } = { yo: [], el: [] },
  t = Date.now(),
): void {
  sumaRacha(como === 'pierdo', t);
  const todas = carasACara();
  const c = todas[id] ?? nueva();
  todas[id] = {
    g: c.g + Number(como === 'gano'),
    p: c.p + Number(como === 'pierdo'),
    e: c.e + Number(como === 'empate'),
    t,
    ult: [...c.ult, como].slice(-MAX_ULTIMOS),
    yo: suma(c.yo, hizo.yo, t),
    el: suma(c.el, hizo.el, t),
  };
  const quedan = Object.entries(todas)
    .sort(([, x], [, y]) => y.t - x.t)
    .slice(0, MAX_CARAS);
  try {
    localStorage.setItem(GUARDA, JSON.stringify(Object.fromEntries(quedan)));
  } catch {
    // Sin sitio donde guardar: nada.
  }
}

/** Quien más veces ha sido el mejor de su grupo (si empatan, quien más ha hecho). */
export function mvpDe(hs: readonly Gesta[]): Gesta | null {
  const [h] = [...hs].sort((x, y) => y.mvp - x.mvp || y.quita + y.cura - x.quita - x.cura);
  return h?.mvp ? h : null;
}

/** Quien más ha curado. */
export function sanadorDe(hs: readonly Gesta[]): Gesta | null {
  const [h] = [...hs].sort((x, y) => y.cura - x.cura);
  return h?.cura ? h : null;
}

/** Las que lleva seguidas (ganadas, en positivo; perdidas, en negativo). */
export function rachaDe({ ult }: Pick<Cara, 'ult'>): number {
  const como = ult.at(-1);
  if (!como || como === 'empate') return 0;
  const corta = [...ult].reverse().findIndex((x) => x !== como);
  return (corta < 0 ? ult.length : corta) * (como === 'gano' ? 1 : -1);
}
