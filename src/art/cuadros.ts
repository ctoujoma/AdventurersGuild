/**
 * Poses nuevas a partir de un fotograma ya hecho (los calcados de una hoja): se dobla, se gira o se
 * aplasta **de una pieza**. Cada píxel se mueve casi como su vecino, así que no hay recortes ni
 * costuras, y se lee de una copia cuatro veces mayor para que los bordes no salgan a dientes.
 *
 * Las coordenadas son las del fotograma, aunque luego se pinte crecido (`k`).
 */
import type { Pt } from './pinceles';
import { alpha, PixelBuffer } from './pixel';

/** Cuánto le toca a cada punto de un movimiento: 0, nada; 1, entero. */
export type Peso = (x: number, y: number) => number;

const suave = (u: number) => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};

/** Nada hasta `a`, entero desde `z`: para doblar un cuello, una cola o un brazo. */
export const hasta = (a: Pt, z: Pt): Peso => {
  const [dx, dy] = [z[0] - a[0], z[1] - a[1]];
  const l = dx * dx + dy * dy || 1;
  return (x, y) => suave(((x - a[0]) * dx + (y - a[1]) * dy) / l);
};

/** Entero a menos de `r0` de `o`; nada a más de `r1`. */
export const cerca =
  (o: Pt, r0: number, r1: number): Peso =>
  (x, y) =>
    1 - suave((Math.hypot(x - o[0], y - o[1]) - r0) / Math.max(0.1, r1 - r0));

/** Lo que cae dentro de un polígono, con `borde` píxeles para pasar de todo a nada por fuera. */
export const dentro =
  (v: readonly Pt[], borde = 4): Peso =>
  (x, y) => {
    let [en, d] = [false, 1e9];
    v.forEach((a, i) => {
      const z = v[(i + 1) % v.length]!;
      if (a[1] > y !== z[1] > y && x < ((z[0] - a[0]) * (y - a[1])) / (z[1] - a[1]) + a[0])
        en = !en;
      const [ex, ey] = [z[0] - a[0], z[1] - a[1]];
      const u = Math.max(
        0,
        Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1)),
      );
      d = Math.min(d, Math.hypot(x - a[0] - ex * u, y - a[1] - ey * u));
    });
    return en ? 1 : 1 - suave(d / borde);
  };

/** Dónde empieza la tabla de un peso y cuánto abarca, en medios píxeles. */
const [T0, TW, TH] = [-64, 640, 512];
const TABLAS = new WeakMap<Peso, Float32Array>();

/** El mismo peso, apuntado de medio en medio píxel: se pregunta miles de veces por los mismos sitios. */
function aprendido(w: Peso): Peso {
  let t = TABLAS.get(w);
  if (!t) TABLAS.set(w, (t = new Float32Array(TW * TH).fill(-1)));
  const l = t;
  return (x, y) => {
    const [i, j] = [Math.round((x - T0) * 2), Math.round((y - T0) * 2)];
    if (!(i >= 0 && j >= 0 && i < TW && j < TH)) return w(x, y);
    const v = l[j * TW + i]!;
    return v >= 0 ? v : (l[j * TW + i] = w(x, y));
  };
}

/** Varios pesos a la vez. */
export const por =
  (...l: readonly Peso[]): Peso =>
  (x, y) =>
    l.reduce((s, f) => s * f(x, y), 1);

/** El doble de grande sin escalones (Scale2x). */
function doble(b: PixelBuffer): PixelBuffer {
  const o = new PixelBuffer(b.w * 2, b.h * 2);
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      const p = b.get(x, y);
      const [n, e, s, w] = [b.get(x, y - 1), b.get(x + 1, y), b.get(x, y + 1), b.get(x - 1, y)];
      const i = y * 2 * o.w + x * 2;
      o.data[i] = w === n && w !== s && n !== e ? n : p;
      o.data[i + 1] = n === e && n !== w && e !== s ? e : p;
      o.data[i + o.w] = s === w && s !== e && w !== n ? w : p;
      o.data[i + o.w + 1] = e === s && e !== n && s !== w ? s : p;
    }
  return o;
}

interface Grande {
  b: PixelBuffer;
  /** Los colores con que se cierra el dibujo por fuera, y el que más. */
  orilla: ReadonlySet<number>;
  cierra: number;
}
const GRANDES = new WeakMap<PixelBuffer, Grande>();
const LADOS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
/** Si un píxel da al vacío. */
const alBorde = (b: PixelBuffer, x: number, y: number) =>
  LADOS.some(([i, j]) => b.inside(x + i, y + j) && !alpha(b.get(x + i, y + j)));

function grande(b: PixelBuffer): Grande {
  let g = GRANDES.get(b);
  if (!g) {
    const n = new Map<number, number>();
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const c = b.get(x, y);
        if (alpha(c) && alBorde(b, x, y)) n.set(c, (n.get(c) ?? 0) + 1);
      }
    const l = [...n].sort((p, q) => q[1] - p[1]);
    const total = l.reduce((s, p) => s + p[1], 0);
    let van = 0;
    const orilla = new Set(l.filter((p) => (van += p[1]) - p[1] < total * 0.82).map((p) => p[0]));
    g = { b: doble(doble(b)), orilla, cierra: l[0]?.[0] ?? 0 };
    GRANDES.set(b, g);
  }
  return g;
}

type Vuelve = (x: number, y: number) => Pt;

/** Quita las migas que deja un doblez fuerte: los trozos sueltos de menos de `n` píxeles. */
function sinMigas(b: PixelBuffer, n = 16): void {
  const visto = new Uint8Array(b.w * b.h);
  for (let i = 0; i < visto.length; i++) {
    if (visto[i] || !alpha(b.data[i]!)) continue;
    const trozo = [i];
    visto[i] = 1;
    for (let k = 0; k < trozo.length; k++) {
      const [x, y] = [trozo[k]! % b.w, Math.floor(trozo[k]! / b.w)];
      for (let j = 0; j < 9; j++) {
        const [X, Y] = [x + (j % 3) - 1, y + Math.floor(j / 3) - 1];
        const q = Y * b.w + X;
        if (!b.inside(X, Y) || visto[q] || !alpha(b.data[q]!)) continue;
        visto[q] = 1;
        trozo.push(q);
      }
    }
    if (trozo.length < n) for (const q of trozo) b.data[q] = 0;
  }
}

/**
 * De dónde viene el punto (`x`, `y`) si lo que se movió depende de dónde estaba (`w`): `f` dice de
 * dónde vendría con ese peso. A tientas y a medios pasos, para que no salte de una parte a otra.
 */
function halla(x: number, y: number, w: Peso | undefined, f: (k: number) => Pt): Pt {
  if (!w) return f(1);
  let k = w(x, y);
  for (let i = 0; i < 12; i++) {
    const s = f(k);
    k += (w(s[0], s[1]) - k) * 0.5;
  }
  return f(k);
}

/** Un fotograma con lo que se le ha ido haciendo; cada paso devuelve otro, sin tocar el de antes. */
export class Cuadro {
  constructor(
    readonly img: PixelBuffer,
    readonly k = 1,
    private readonly pasos: readonly Vuelve[] = [],
  ) {}

  private con(f: Vuelve): Cuadro {
    return new Cuadro(this.img, this.k, [...this.pasos, f]);
  }

  /** Gira `a` radianes alrededor de `o`; con `w`, solo lo que diga (lo de en medio se dobla). */
  gira(o: Pt, a: number, w?: Peso): Cuadro {
    const peso = w && aprendido(w);
    return this.con((x, y) => {
      const [dx, dy] = [x - o[0], y - o[1]];
      return halla(x, y, peso, (k) => {
        const [c, s] = [Math.cos(-a * k), Math.sin(-a * k)];
        return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c];
      });
    });
  }

  /** Mueve `d`; con `w`, solo lo que diga. */
  lleva(d: Pt, w?: Peso): Cuadro {
    const peso = w && aprendido(w);
    return this.con((x, y) => halla(x, y, peso, (k) => [x - d[0] * k, y - d[1] * k]));
  }

  /** Estira o aplasta con `o` quieto (para encogerse, con `o` en los pies). */
  estira(o: Pt, sx: number, sy: number, w?: Peso): Cuadro {
    const peso = w && aprendido(w);
    return this.con((x, y) =>
      halla(x, y, peso, (k) => [
        o[0] + (x - o[0]) / (1 + (sx - 1) * k),
        o[1] + (y - o[1]) / (1 + (sy - 1) * k),
      ]),
    );
  }

  /** Inclina: lo de arriba se va `d` píxeles hacia delante por cada uno que sube sobre `suelo`. */
  inclina(suelo: number, d: number): Cuadro {
    return this.con((x, y) => [x - (suelo - y) * d, y]);
  }

  /** Mirando al otro lado, con `x` en su sitio. */
  espejo(x: number): Cuadro {
    return this.con((u, v) => [2 * x - u, v]);
  }

  /** Lo pinta en `b` con la esquina en (`x`, `y`). `tinte` cambia cada color. */
  pinta(b: PixelBuffer, x: number, y: number, tinte?: (c: number) => number): void {
    const { img, k, pasos } = this;
    if (!pasos.length && !tinte) {
      b.blit(img, Math.round(x), Math.round(y));
      return;
    }
    const g = grande(img);
    const q = new PixelBuffer(b.w, b.h);
    for (let Y = 0; Y < b.h; Y++)
      for (let X = 0; X < b.w; X++) {
        let [u, v] = [(X + 0.5 - x) / k, (Y + 0.5 - y) / k];
        for (let i = pasos.length - 1; i >= 0; i--) [u, v] = pasos[i]!(u, v);
        const c = g.b.get(Math.floor(u * k * 4), Math.floor(v * k * 4));
        if (alpha(c)) q.data[Y * b.w + X] = c;
      }
    if (pasos.length) sinMigas(q);
    // El contorno se rompe un poco al girar: lo que da al vacío, del color con que se cerraba.
    const fin = q.clone();
    if (pasos.length)
      for (let Y = 0; Y < b.h; Y++)
        for (let X = 0; X < b.w; X++) {
          const c = q.get(X, Y);
          if (alpha(c) && !g.orilla.has(c) && alBorde(q, X, Y)) fin.data[Y * b.w + X] = g.cierra;
        }
    if (tinte)
      for (let i = 0; i < fin.data.length; i++)
        if (alpha(fin.data[i]!)) fin.data[i] = tinte(fin.data[i]!);
    b.blit(fin, 0, 0);
  }
}
