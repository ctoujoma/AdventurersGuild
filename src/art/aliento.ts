/**
 * El aliento de los dragones (usuario, 30 de noviembre): un efecto para el visor y para las
 * peleas de las historias, en dos paletas: fuego (la sierpe roja y la de ceniza) y hielo (las
 * blancas). Sale de la boca y se abre en cono hacia donde apunta (`tx`, `ty`): fogonazo al
 * arrancar, un chorro blanco por dentro y del color del dragón por fuera que ondula, chispas o
 * copos que caen, humo o vaho que se queda y una mancha en el suelo donde pega. Todo sale del
 * tiempo (`a`, de 0 a 1) y de una semilla, sin estado: se puede pintar cualquier instante.
 */
export type Aliento = 'fuego' | 'hielo';

/** Un punto del aliento: dónde y de qué color (`#rrggbb`). */
export interface Mota {
  x: number;
  y: number;
  c: string;
}

/** De lo más caliente (dentro, recién salido) a lo que se apaga. */
const COLORES: Record<
  Aliento,
  { core: string[]; edge: string[]; trail: string[]; spark: string[] }
> = {
  fuego: {
    core: ['#ffffff', '#fff6c8', '#fee761'],
    edge: ['#feae34', '#f77622', '#e43b44', '#a22633'],
    trail: ['#5a4848', '#3e3438', '#2a2428'],
    spark: ['#fee761', '#feae34', '#f77622'],
  },
  hielo: {
    core: ['#ffffff', '#e8fbff', '#bdf4ff'],
    edge: ['#8be9ff', '#2ce8f5', '#3a9bd6', '#2a6aa8'],
    trail: ['#c0cbdc', '#a7b7cc', '#8b9bb4'],
    spark: ['#ffffff', '#e0f4fa', '#bdf4ff'],
  },
};

/** Azar fijo de un número (0–1). */
function hash(n: number): number {
  const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** Hasta cuándo sale aliento de la boca (lo que queda, se apaga). */
const EMIT_0 = 0.7;
/** Lo que tarda una mota en llegar al final del chorro. */
const TRAVEL_0 = 0.26;
/** Medio ángulo del cono (radianes): ~14° a cada lado. */
const HALF = 0.25;

export interface AlientoOpts {
  kind: Aliento;
  /** La boca. */
  x: number;
  y: number;
  /** Hacia dónde apunta (el final del eje del cono). */
  tx: number;
  ty: number;
  /** Si barre: de `tx` a `tx2` mientras sale (los dragones de las historias, sobre el grupo). */
  tx2?: number;
  /** La fila del suelo (donde caen las chispas y queda la mancha). */
  floor: number;
  a: number;
  seed: number;
  /** Cuántas motas (más, más denso). */
  n?: number;
  /** Lo que tarda una mota en llegar al final (de `a`); en el visor, el golpe es más rápido. */
  travel?: number;
  /** Hasta cuándo sale de la boca (de `a`); lo que queda, se apaga. */
  emit?: number;
}

/**
 * Las motas del aliento en el instante `a`, de atrás adelante (el humo primero; el núcleo
 * blanco, lo último, encima).
 */
export function alientoMotas(o: AlientoOpts): Mota[] {
  const { kind, x, y, floor, a, seed } = o;
  const TRAVEL = o.travel ?? TRAVEL_0;
  const EMIT = o.emit ?? EMIT_0;
  if (a < 0 || a >= 1) return [];
  const col = COLORES[kind];
  const ice = kind === 'hielo';
  // Barriendo: la punta va de `tx` a `tx2`, despacio al principio y al final.
  const sw = clamp01(a / EMIT);
  const tx = o.tx2 === undefined ? o.tx : o.tx + (o.tx2 - o.tx) * sw * sw * (3 - 2 * sw);
  const dx = tx - x;
  const dy = o.ty - y;
  const L = Math.max(8, Math.hypot(dx, dy));
  // El eje del cono y su perpendicular.
  const ux = dx / L;
  const uy = dy / L;
  const vx = -uy;
  const vy = ux;
  const at = (s: number, off: number) => ({ x: x + ux * s + vx * off, y: y + uy * s + vy * off });
  const back: Mota[] = [];
  const mid: Mota[] = [];
  const front: Mota[] = [];
  const put = (list: Mota[], px: number, py: number, c: string) => {
    if (py > floor) return;
    list.push({ x: Math.round(px), y: Math.round(py), c });
  };
  // Lo que alcanza ya el chorro (al principio crece desde la boca) y cuánto queda de él (al
  // final se corta por la boca y lo último se va).
  const n = o.n ?? 70;
  for (let i = 0; i < n; i++) {
    const h1 = hash(seed * 7.1 + i * 3.7);
    const h2 = hash(seed * 3.3 + i * 5.9 + 1);
    const h3 = hash(seed * 1.7 + i * 9.1 + 2);
    // Nace a su tiempo mientras sale aliento y viaja por el eje.
    const born = (i / n) * EMIT + (h1 - 0.5) * 0.02;
    const u = (a - born) / TRAVEL;
    if (u < 0) continue;
    // Más rápido al salir y frena al final (se abre en abanico, no sigue en línea).
    const s = L * (u < 1 ? 1 - (1 - u) * (1 - u) * 0.85 - 0.15 * (1 - u) : 1 + (u - 1) * 0.12);
    // Ancho del cono en esa distancia; la mota, más al centro que a los bordes (triangular).
    const w = 1 + s * Math.tan(HALF);
    const side = h2 + h3 - 1;
    const wob = Math.sin(s * 0.35 + a * 26 + i) * 0.18;
    const off = (side + wob) * w;
    const edge = Math.abs(side);
    const p = at(s, off);
    if (u < 1) {
      // Joven y cerca del eje: blanco; luego, el color del dragón de dentro afuera.
      const heat = u * 0.75 + edge * 0.6;
      const c =
        heat < 0.28
          ? col.core[Math.min(2, Math.floor(heat * 10))]!
          : col.edge[Math.min(3, Math.floor((heat - 0.28) * 4.4))]!;
      (heat < 0.4 ? front : mid).push({ x: Math.round(p.x), y: Math.round(p.y), c });
      // Las de dentro, más gordas (el chorro se ve lleno, no a puntitos).
      if (heat < 0.5) put(front, p.x + ux, p.y + uy, c);
      if (heat < 0.3) put(front, p.x + vx, p.y + vy, c);
    } else if (u < 1.9) {
      // Se apaga: humo que sube y se va (fuego) o vaho que baja y se posa (hielo).
      const q = (u - 1) / 0.9;
      if (h1 > 0.45 || hash(i * 13 + Math.floor(q * 6)) < q * 0.8) continue;
      const lift = ice ? q * 6 : -q * (8 + h3 * 10);
      const drift = (h2 - 0.5) * 6 * q;
      put(back, p.x + drift, p.y + lift, col.trail[Math.min(2, Math.floor(q * 3))]!);
    }
  }
  // El cuerpo del chorro, relleno: cada píxel del cono, con un ruido que titila en manchas de
  // dos (lenguas), más ralo hacia los bordes y la punta; el color, de blanco en el eje y junto a
  // la boca al del dragón por fuera. Ondula hacia delante.
  const reach = L * Math.min(1, 1 - (1 - clamp01(a / TRAVEL)) ** 2);
  const cut = a > EMIT ? L * clamp01((a - EMIT) / TRAVEL) : 0;
  const tick = Math.floor(a * 36);
  for (let d = cut; d <= reach; d += 1) {
    const w = 1 + d * Math.tan(HALF);
    const fade = cut > 0 ? clamp01((d - cut) / 6) : 1;
    const wave = Math.sin(d * 0.28 - a * 46) * d * 0.06;
    for (let off = -w; off <= w; off += 1) {
      const r = Math.abs(off) / w;
      const nz = hash(Math.floor(d / 2) * 13.1 + Math.floor((off + 40) / 2) * 7.3 + tick * 3.7);
      const tip = d / Math.max(1, reach);
      if (nz < r * r * 0.85 + tip * tip * 0.35 + (1 - fade) * 0.8) continue;
      const heat = r * 0.75 + (d / L) * 0.4 + (nz - 0.5) * 0.2;
      const c =
        heat < 0.12
          ? col.core[0]!
          : heat < 0.22
            ? col.core[1]!
            : heat < 0.32
              ? col.core[2]!
              : col.edge[Math.min(3, Math.floor((heat - 0.32) * 5.5))]!;
      const p = at(d, off + wave);
      put(heat < 0.32 ? front : mid, p.x, p.y, c);
    }
  }
  // Fogonazo en la boca al arrancar, y un brillo mientras sale.
  if (a < 0.08) {
    const r = a < 0.04 ? 3 : 2;
    for (let j = -r; j <= r; j++)
      for (let k = -r; k <= r; k++)
        if (j * j + k * k <= r * r)
          put(front, x + j, y + k, j * j + k * k < 2 ? col.core[0]! : col.core[2]!);
    for (let d = r + 1; d <= r + 3; d++) {
      put(front, x - vx * d, y - vy * d, col.core[2]!);
      put(front, x + vx * d, y + vy * d, col.core[2]!);
    }
  } else if (a < EMIT) {
    put(front, x, y, col.core[0]!);
    put(front, x + ux, y + uy, col.core[1]!);
  }
  // Chispas (fuego) o copos (hielo) que se sueltan del chorro y caen.
  const sparks = 18;
  for (let i = 0; i < sparks; i++) {
    const h1 = hash(seed * 5.3 + i * 11.3 + 3);
    const h2 = hash(seed * 2.9 + i * 7.7 + 4);
    const born = 0.08 + (i / sparks) * EMIT;
    const t = (a - born) / (ice ? 0.5 : 0.35);
    if (t < 0 || t >= 1) continue;
    const s0 = L * (0.35 + h1 * 0.6);
    const p0 = at(s0, (h2 - 0.5) * 2 * s0 * Math.tan(HALF));
    // Siguen un poco hacia delante y caen (los copos, despacio y meciéndose).
    const px = p0.x + ux * t * 6 + (ice ? Math.sin(t * 9 + i) * 2 : 0);
    const py = Math.min(floor, p0.y + uy * t * 6 + (ice ? t * 10 : -4 * t + 22 * t * t));
    if (t > 0.7 && hash(i * 3 + Math.floor(t * 8)) < (t - 0.7) / 0.3) continue;
    put(mid, px, py, col.spark[Math.min(2, Math.floor(t * 3))]!);
  }
  // Donde pega en el suelo: lenguas de fuego que se apagan (o escarcha que brilla y se funde).
  const hit = Math.abs(o.ty - floor) < 12 ? { x: tx, y: floor } : null;
  const g = (a - TRAVEL * 0.8) / (1 - TRAVEL * 0.8);
  if (hit && g >= 0 && g < 1) {
    const span = Math.round(6 + Math.min(1, g * 3) * L * Math.tan(HALF) * 0.9);
    for (let j = -span; j <= span; j++) {
      const hj = hash(seed + j * 17.3);
      const fade = g > 0.55 ? (g - 0.55) / 0.45 : 0;
      if (hj < fade || Math.abs(j) > span * (0.5 + hj * 0.5)) continue;
      const gx = hit.x + j;
      if (ice) {
        // Escarcha: el suelo blanco y algún cristal que asoma.
        put(back, gx, floor, j % 3 ? col.core[2]! : col.edge[0]!);
        if (hj > 0.82) put(back, gx, floor - 1, col.core[0]!);
      } else {
        // Quemado en el suelo y lenguas que suben y bailan mientras dura el chorro.
        put(back, gx, floor, col.trail[2]!);
        if (a < EMIT + 0.1 && hj > 0.4) {
          const tall = Math.round((1 + hj * 4) * (0.6 + 0.4 * Math.sin(a * 40 + j)) * (1 - fade));
          for (let k = 1; k <= tall; k++) put(mid, gx, floor - k, col.edge[Math.min(3, k - 1)]!);
        }
      }
    }
  }
  return [...back, ...mid, ...front];
}
