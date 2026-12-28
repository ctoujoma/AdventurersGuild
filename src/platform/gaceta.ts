/**
 * La gaceta de El Palomar (`docs/palomar.md`): un número al día de reloj como mucho, con lo más sonado de
 * cada amigo y quién ha brindado por lo tuyo. Las noticias van en la ficha del tablón (`tablon.ts`; en el
 * puente, `puente/tablon.ts`), así que llegan aunque el amigo no esté. Se piden con tiempo y las trae Carbón
 * al amanecer; sin noticias, no viene. Los números viven solo en este navegador.
 */
import { MAX_BRINDIS, lazo, type DeAmigo, type Noticia } from '../../puente/tablon';
import {
  DURA_HECHO,
  HECHOS,
  porSonado,
  sonados,
  type ClaseHecho,
  type Hecho,
} from '../core/gaceta';
import type { GameState } from '../core/model';
import { amigos } from './amigos';

const GUARDA = 'jarro:gaceta';
const RACHA = 'jarro:racha';
const DIA = 86_400_000;
/** Cada cuánto se prueba si hay noticias (ms), los números que se guardan y las líneas de cada uno. */
const CADA = 10 * 60_000;
export const MAX_NUMEROS = 30;
export const MAX_LINEAS = 12;
/** Los duelos seguidos sin perder que ya son noticia. */
const RACHA_SONADA = 3;

export interface Linea extends Hecho {
  /** De quién es: el amigo de la noticia o el que ha brindado, y cómo se llamaba entonces. */
  de: string;
  nombre: string;
  /** Es lo tuyo, y él ha brindado. */
  mio?: true;
  /** Has brindado por ella, y cuántos lo han hecho (contigo), que se sepa. */
  salud?: true;
  n?: number;
}
export interface Numero {
  n: number;
  t: number;
  lineas: Linea[];
  leido?: true;
}

const oyentes = new Set<() => void>();
/** Avisa al llegar, leer, brindar o cambiar lo que se cuenta; devuelve cómo dejar de oír. */
export function oyeGaceta(f: () => void): () => void {
  oyentes.add(f);
  return () => void oyentes.delete(f);
}

export function avisaGaceta(): void {
  for (const f of [...oyentes]) f();
}

const esLinea = (x: Partial<Linea> | null): x is Linea =>
  !!x && HECHOS.includes(x.k as ClaseHecho) && typeof x.q === 'string' && !!x.de && !!x.nombre;

/** Los números guardados, el último primero. */
export function numeros(): Numero[] {
  try {
    const g = JSON.parse(localStorage.getItem(GUARDA) ?? 'null') as Numero[] | null;
    return (Array.isArray(g) ? g : [])
      .filter((x) => Number.isFinite(x?.t) && Array.isArray(x.lineas))
      .map((x) => ({ ...x, lineas: x.lineas.filter(esLinea) }));
  } catch {
    return [];
  }
}
function guarda(xs: Numero[]): void {
  try {
    localStorage.setItem(GUARDA, JSON.stringify(xs.slice(0, MAX_NUMEROS)));
  } catch {
    // Sin sitio donde guardar: nada.
  }
  avisaGaceta();
}

export const porLeer = (): boolean => !!numeros()[0] && !numeros()[0]!.leido;

export function lee(): void {
  const xs = numeros();
  if (xs.some((x) => !x.leido)) guarda(xs.map((x) => ({ ...x, leido: true })));
}

const clave = (x: Noticia & { de: string; mio?: true }) =>
  [x.de, x.mio ? 'mio' : '', x.k, x.q, x.t].join('|');

/** Brinda por una noticia: su dueño lo leerá en la suya. */
export function brinda(cual: Linea): void {
  guarda(
    numeros().map((n) => ({
      ...n,
      lineas: n.lineas.map((x) =>
        clave(x) === clave(cual) && !x.salud ? { ...x, salud: true, n: (x.n ?? 0) + 1 } : x,
      ),
    })),
  );
}

const misma = (x: Noticia) => [x.k, x.q, x.t].join('|');

/** Pone al día los brindis: los de cada noticia y, por las tuyas, quiénes (con lo que se acaba de traer). */
let mios = new Map<string, string[]>();
export function cuentaBrindis(suyos: readonly DeAmigo[]): void {
  const van = new Map<string, number>();
  mios = new Map();
  for (const a of suyos) {
    const nombre = amigos.lista.find((x) => x.id === a.id)?.nombre;
    if (!nombre) continue;
    for (const x of a.hechos ?? []) {
      const k = clave({ ...x, de: a.id });
      // (A primeros de mes viene dos veces: del que empieza y del que acaba.)
      van.set(k, Math.max(van.get(k) ?? 0, x.n ?? 0));
    }
    for (const x of a.brindis ?? [])
      mios.set(misma(x), [...new Set([...(mios.get(misma(x)) ?? []), nombre])]);
  }
  guarda(
    numeros().map((n) => ({
      ...n,
      lineas: n.lineas.map((x) => {
        const hay = x.mio ? undefined : van.get(clave(x));
        return hay === undefined ? x : { ...x, n: Math.max(hay, x.salud ? 1 : 0) };
      }),
    })),
  );
}
/** Quiénes han brindado por esa noticia tuya. */
export const brindanPor = (x: Noticia): readonly string[] => mios.get(misma(x)) ?? [];

// ---------- Traerla ----------

let enCamino: Linea[] | null = null;
let probada = 0;

/** Lo que aún no ha salido en ningún número, de lo que ha contado cada amigo. */
export function noticiasDe(suyos: readonly DeAmigo[], ahora: number): Linea[] {
  const vistas = new Set(numeros().flatMap((n) => n.lineas.map(clave)));
  const out: Linea[] = [];
  for (const a of suyos) {
    const nombre = amigos.lista.find((x) => x.id === a.id)?.nombre;
    if (!nombre) continue;
    const pon = (x: Noticia, mio?: true) => {
      const l = { ...x, de: a.id, nombre, ...(mio ? { mio } : {}) } as Linea;
      if (!esLinea(l) || l.t < ahora - DURA_HECHO || vistas.has(clave(l))) return;
      vistas.add(clave(l));
      out.push(l);
    };
    for (const x of a.hechos ?? []) pon(x);
    for (const x of a.brindis ?? []) pon(x, true);
  }
  // Los brindis no quitan sitio: van en una línea aparte. Lo que no cabe, mañana.
  const suyas = out.filter((x) => !x.mio).sort(porSonado);
  return [...suyas.slice(0, MAX_LINEAS), ...out.filter((x) => x.mio)];
}

/** Mira si hay noticias, si ya toca número. Al amanecer se entrega (`entregaGaceta`). */
export async function pideGaceta(mira: () => Promise<DeAmigo[]>): Promise<void> {
  const ahora = Date.now();
  const ultimo = numeros()[0];
  if (enCamino || !amigos.lista.length || ahora - probada < CADA) return;
  if (ultimo && ahora - ultimo.t < DIA) return;
  probada = ahora;
  try {
    const lineas = noticiasDe(await mira(), ahora);
    if (lineas.length) enCamino = lineas;
  } catch {
    // Sin red: más tarde.
  }
}

/** Amanece: si hay número, lo deja Carbón. */
export function entregaGaceta(): boolean {
  if (!enCamino) return false;
  const xs = numeros();
  guarda([{ n: (xs[0]?.n ?? 0) + 1, t: Date.now(), lineas: enCamino }, ...xs]);
  enCamino = null;
  return true;
}

// ---------- Lo tuyo ----------

interface Racha {
  n: number;
  t: number;
}
function racha(): Racha {
  try {
    const r = JSON.parse(localStorage.getItem(RACHA) ?? 'null') as Partial<Racha> | null;
    return { n: Number(r?.n) || 0, t: Number(r?.t) || 0 };
  } catch {
    return { n: 0, t: 0 };
  }
}
/** Ha acabado un duelo con alguien. */
export function sumaRacha(perdido: boolean, t: number): void {
  try {
    const n = perdido ? 0 : racha().n + 1;
    localStorage.setItem(RACHA, JSON.stringify({ n, t } satisfies Racha));
  } catch {
    // Sin sitio donde guardar: nada.
  }
}

/** Lo tuyo que leen ahora tus amigos. */
export function misNoticias(s: GameState): Hecho[] {
  const r = racha();
  const duelos: Hecho[] = r.n >= RACHA_SONADA ? [{ k: 'duelos', q: String(r.n), t: r.t }] : [];
  return sonados([...(s.hechos ?? []), ...duelos], Date.now());
}

/** Lo que cuenta esta taberna a sus amigos, y por qué ha brindado (solo si lo ha aceptado). */
export async function loMio(
  s: GameState,
  yo: string,
): Promise<{ hechos: Hecho[]; brindis: (Noticia & { a: string })[] }> {
  const ahora = Date.now();
  const brindo = numeros()
    .flatMap((n) => n.lineas)
    .filter((x) => x.salud && x.t > ahora - DURA_HECHO)
    .slice(0, MAX_BRINDIS);
  return {
    hechos: misNoticias(s),
    brindis: await Promise.all(
      brindo.map(async ({ k, q, t, de }) => ({ k, q, t, a: await lazo(yo, de) })),
    ),
  };
}
