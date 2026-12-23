/**
 * Los orbes de El Roble: uno por habilidad investigada, del color de su clase, colgados como frutos.
 *
 * Aquí, en cuentas puras, dónde cuelga cada uno. El sitio depende solo de su clase y su número: uno
 * nuevo no mueve a ninguno. Cada clase va en racimos de tres a cinco (se ve de qué clase es cada
 * rama) y el árbol se llena de abajo arriba, como se investiga: las primeras de cada clase cuelgan
 * en la planta baja y las últimas, en la copa.
 */
import type { ClassId } from '../../../core/party';
import { Rng } from '../../../core/rng';
import { MASSES } from './arbol';

export const ORB_CLASSES: readonly ClassId[] = [
  'guerrero',
  'picaro',
  'mago',
  'clerigo',
  'explorador',
];

/** Los tonos de un orbe: canto, cuerpo, claro y la luz que da. */
export interface OrbTone {
  dark: string;
  base: string;
  light: string;
}
export type OrbSet = Record<ClassId, OrbTone>;

/**
 * Los colores de cada clase, a elegir (hoja `capturas/roble/colores.png`). El combate usa siete
 * colores con significado propio (rojo, naranja, azul, verde, morado, amarillo y negro): los de
 * `frutos`, los de serie, caen entre ellos.
 */
export const ORB_SETS = {
  /** Coral, orquídea, añil, miel y menta. */
  frutos: {
    guerrero: { dark: '#b8362f', base: '#ff7154', light: '#ffc0a0' },
    picaro: { dark: '#93329c', base: '#e76be6', light: '#ffc4fa' },
    mago: { dark: '#3342b8', base: '#6b86ff', light: '#c3d2ff' },
    clerigo: { dark: '#b8701c', base: '#ffc247', light: '#fff0b4' },
    explorador: { dark: '#14805f', base: '#3fdca6', light: '#c0ffe2' },
  },
  /** Los del encargo, puros: rojo, morado, azul, dorado y verde. */
  heraldica: {
    guerrero: { dark: '#8e1f2c', base: '#ee3f48', light: '#ffaba6' },
    picaro: { dark: '#5a2f8a', base: '#a05fe0', light: '#dcbcff' },
    mago: { dark: '#125a9c', base: '#2aa4f0', light: '#b0e6ff' },
    clerigo: { dark: '#a8741a', base: '#f7cf3e', light: '#fff6b8' },
    explorador: { dark: '#2f7a34', base: '#6fd24e', light: '#d2ffac' },
  },
  /** Apagados, como lunas de colores. */
  lunas: {
    guerrero: { dark: '#a0525a', base: '#f29a94', light: '#ffe0d8' },
    picaro: { dark: '#75589e', base: '#c0a2ec', light: '#eee0ff' },
    mago: { dark: '#4a78a8', base: '#94c8f2', light: '#e0f4ff' },
    clerigo: { dark: '#a8895a', base: '#f0d898', light: '#fffbe2' },
    explorador: { dark: '#4f8f7a', base: '#98dcc0', light: '#e0ffee' },
  },
} satisfies Record<string, OrbSet>;

export interface OrbSpot {
  /** Desde el pie del tronco, en píxeles del dibujo del árbol. */
  x: number;
  up: number;
  floor: 0 | 1 | 2 | 3;
  /** En qué racimo de hojas cuelga (para su luz). */
  mass: number;
  /** Los de la copa, algo más pequeños. */
  small: boolean;
}

/** Cuántos de cada clase cuelgan en cada planta (el resto, en la copa). */
const PER_FLOOR = [4, 6, 6] as const;
/**
 * En qué planta va cada uno de una clase: los dos primeros, en la baja (la primera que se arregla);
 * luego van subiendo, y con unos ocho ya hay alguno en la copa. Los siguientes, a la copa.
 */
const ORDER = [0, 0, 1, 1, 0, 2, 2, 3, 1, 2, 3, 1, 0, 2, 3, 1, 3, 2, 1, 3, 2] as const;
/** Los que caben de cada clase. */
export const ORBS_MAX = 40;

const cache: { spots?: Record<ClassId, OrbSpot[]> } = {};

/** Los sitios de cada clase, en orden: el orbe `i` de una clase va siempre en `spots[cls][i]`. */
export function orbSpots(): Record<ClassId, OrbSpot[]> {
  return (cache.spots ??= makeSpots());
}

function makeSpots(): Record<ClassId, OrbSpot[]> {
  const rng = new Rng('orbes');
  const out = Object.fromEntries(ORB_CLASSES.map((c) => [c, [] as OrbSpot[]])) as Record<
    ClassId,
    OrbSpot[]
  >;
  const need = (f: number) => (f < 3 ? PER_FLOOR[f]! : ORBS_MAX - 16);
  for (const floor of [0, 1, 2, 3] as const) {
    const masses = MASSES.flatMap((m, i) => (m.floor === floor && !m.back ? [{ m, i }] : []));
    const area = masses.reduce((a, { m }) => a + m.rx * m.ry, 0);
    const total = need(floor) * ORB_CLASSES.length;
    // Puntos repartidos por las hojas y por debajo de ellas; se aprietan si no caben.
    let pts: OrbSpot[] = [];
    for (let gap = floor === 3 ? 13 : 12; gap > 5; gap -= 0.5) {
      pts = [];
      for (let k = 0; k < 6000 && pts.length < total; k++) {
        let q = rng.next() * area;
        const { m, i } = masses.find((o) => (q -= o.m.rx * o.m.ry) <= 0) ?? masses[0]!;
        const a = rng.next() * Math.PI * 2;
        const d = Math.sqrt(rng.next());
        const x = Math.round(m.x + Math.cos(a) * d * (m.rx - 4));
        // Más hacia la panza (cuelgan) que hacia la cresta.
        const up = Math.round(m.up - 3 + Math.sin(a) * d * (m.ry - 2));
        // En la copa, por encima del tejado (si no, su viga y las tejas los tapan).
        if (floor === 3 && up < 368 - Math.abs(x) * 0.36) continue;
        if (pts.some((p) => Math.hypot(p.x - x, p.up - up) < gap)) continue;
        pts.push({ x, up, floor, mass: i, small: floor === 3 });
      }
      if (pts.length >= total) break;
    }
    // Los racimos: se toma un punto y sus vecinos libres más cercanos, y las clases se turnan,
    // cada una lejos de sus otros racimos.
    const free = [...pts].sort((a, b) => a.x - b.x);
    const left = Object.fromEntries(ORB_CLASSES.map((c) => [c, need(floor)])) as Record<
      ClassId,
      number
    >;
    const seeds = Object.fromEntries(ORB_CLASSES.map((c) => [c, [] as OrbSpot[]])) as Record<
      ClassId,
      OrbSpot[]
    >;
    for (let turn = floor; free.length; turn++) {
      const cls = ORB_CLASSES[(turn * 2) % ORB_CLASSES.length]!;
      if (!left[cls]) {
        if (ORB_CLASSES.every((c) => !left[c])) break;
        continue;
      }
      // El primero de cada clase, lejos de los de las demás: con pocos, se reparten por la planta.
      const mine = seeds[cls].length ? seeds[cls] : Object.values(seeds).flat();
      const far = (p: OrbSpot) =>
        Math.min(200, ...mine.map((s) => Math.hypot(s.x - p.x, s.up - p.up)));
      const seed = mine.length
        ? free.reduce((a, b) => (far(b) > far(a) ? b : a))
        : free[rng.int(0, free.length - 1)]!;
      seeds[cls].push(seed);
      const n = Math.min(left[cls], floor === 3 ? rng.int(3, 5) : rng.int(2, 4));
      const near = [...free]
        .sort(
          (a, b) =>
            Math.hypot(a.x - seed.x, a.up - seed.up) - Math.hypot(b.x - seed.x, b.up - seed.up),
        )
        .slice(0, n);
      for (const p of near) {
        out[cls].push(p);
        free.splice(free.indexOf(p), 1);
      }
      left[cls] -= near.length;
    }
  }
  // De planta en planta (`ORDER`), sin cambiar el orden de cada una.
  for (const cls of ORB_CLASSES) {
    const by = [0, 1, 2, 3].map((f) => out[cls].filter((s) => s.floor === f));
    out[cls] = [...ORDER.map((f) => by[f]!.shift()!), ...by.flat()];
  }
  return out;
}

/** Los orbes que se ven: los primeros de cada clase, con su sitio. */
export function orbsOf(
  list: readonly { cls: ClassId; n: number }[],
): { cls: ClassId; i: number; spot: OrbSpot }[] {
  const all = orbSpots();
  return list.flatMap(({ cls, n }) =>
    (all[cls] ?? []).slice(0, Math.max(0, n)).map((spot, i) => ({ cls, i, spot })),
  );
}
