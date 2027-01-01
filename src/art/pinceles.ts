/**
 * Pinceles de los enemigos dibujados por código (`bichos.ts`, `nuevos.ts`): color por luz, volumen,
 * piezas con su contorno y el montaje de un `FoeArt` a partir de sus pasos.
 */
import type { Ataque, FoeArt, FoePose, FoeSeq } from './foes';
import { PixelBuffer, alpha, bayer, rgba } from './pixel';

export type Pt = readonly [number, number];
export type Rampa = readonly string[];

/** Los pasos de una acción, de la que salen `poses` y `seq`. */
export type Pasos = Record<FoeSeq, PixelBuffer[]>;

export const BORDE = '#0b0814';

export const mezcla = (a: number, b: number, u: number) => a + (b - a) * u;

/** Azar fijo de 0 a 1. */
export function azar(n: number): number {
  const v = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return v - Math.floor(v);
}

// ---------- Pinceles ----------

/**
 * De qué rampa y escalón es cada color usado (para oscurecerlo sin salirse de su paleta). Un color
 * puede estar en varias: vale la última con la que se ha pintado.
 */
const ESCALON = new Map<number, readonly [Rampa, number]>();
let ultima: Rampa | undefined;
export function apunta(r: Rampa): void {
  if (r === ultima) return;
  ultima = r;
  r.forEach((c, i) => ESCALON.set(rgba(c), [r, i]));
}

/** Mezcla dos colores (enteros de `rgba`). */
export function funde2(a: number, z: number, u: number): number {
  const m = (s: number) => Math.round(mezcla((a >> s) & 255, (z >> s) & 255, u)) << s;
  return ((255 << 24) | m(16) | m(8) | m(0)) >>> 0;
}

/** El mismo color `n` escalones más oscuro en su rampa (si no es de ninguna, hacia el borde). */
export function sombrea(c: number, n: number): number {
  const e = ESCALON.get(c);
  if (!e) return funde2(c, rgba(BORDE), Math.min(0.8, n * 0.24));
  const i = e[1] - n;
  return i >= 0 ? rgba(e[0][i]!) : funde2(rgba(e[0][0]!), rgba(BORDE), Math.min(0.75, -i * 0.3));
}

/** El color de la rampa (de oscuro a claro) para una luz de 0 a 1, con un poco de trama. */
export function tono(r: Rampa, luz: number, x: number, y: number, trama = 0.5): string {
  apunta(r);
  const v = luz * (r.length - 1) + (bayer(x, y) - 0.5) * trama;
  return r[Math.max(0, Math.min(r.length - 1, Math.round(v)))]!;
}

/** Una bola (elipse girada `ang` radianes) con volumen: la luz, de arriba a la izquierda. */
export function bola(
  b: PixelBuffer,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  ang: number,
  r: Rampa,
  luz = 0,
): void {
  const m = Math.ceil(Math.max(rx, ry)) + 1;
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  for (let y = Math.floor(cy - m); y <= cy + m; y++)
    for (let x = Math.floor(cx - m); x <= cx + m; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const u = (dx * c + dy * s) / rx;
      const v = (-dx * s + dy * c) / ry;
      const d = u * u + v * v;
      if (d > 1) continue;
      const nx = dx / m;
      const ny = dy / m;
      b.set(x, y, tono(r, 0.62 - 0.55 * ny - 0.22 * nx - 0.28 * d + luz, x, y));
    }
}

/**
 * Un lienzo encogido: se dibuja en sus medidas de siempre (`w`×`h`) y sale a escala `k` (0–1), con el
 * suelo (la última fila) en su sitio. Encoge las formas, no los píxeles: los contornos siguen siendo
 * de uno, porque se ponen después.
 */
export class Encogido extends PixelBuffer {
  /** Mientras vale, las coordenadas ya son las del lienzo pequeño. */
  private crudo = false;

  constructor(
    readonly w0: number,
    readonly h0: number,
    readonly k: number,
  ) {
    super(Math.ceil(w0 * k), Math.ceil(h0 * k));
  }

  /** Otro igual, vacío. */
  hoja(): Encogido {
    return new Encogido(this.w0, this.h0, this.k);
  }

  /** Un dibujo ya a escala `k`, para pintarle encima con las medidas de siempre (`w0`×`h0`). */
  static sobre(b: PixelBuffer, w0: number, h0: number, k: number): Encogido {
    const e = new Encogido(w0, h0, k);
    e.data.set(b.data);
    return e;
  }

  private px = (x: number) => x * this.k;
  private py = (y: number) => (y - (this.h0 - 1)) * this.k + this.h - 1;
  private pt = ([x, y]: Pt): Pt => [this.px(x), this.py(y)];
  /** Una función de color, con las coordenadas de siempre (también si mira lo que ya hay pintado). */
  private de =
    <T>(f: (x: number, y: number, d: number) => T) =>
    (x: number, y: number, d: number) => {
      this.crudo = false;
      const c = f(x / this.k, (y - this.h + 1) / this.k + this.h0 - 1, d);
      this.crudo = true;
      return c;
    };

  /** Hace algo ya a escala; `false` si ya lo estaba. */
  a(pinta: (e: { pt: (p: Pt) => Pt; de: Encogido['de']; k: number }) => void): boolean {
    if (this.crudo) return false;
    this.crudo = true;
    pinta({ pt: this.pt, de: this.de, k: this.k });
    this.crudo = false;
    return true;
  }

  override get(x: number, y: number): number {
    if (this.crudo) return super.get(x, y);
    return super.get(Math.floor(this.px(x) + 1e-6), Math.floor(this.py(y) + 1e-6));
  }

  override set(x: number, y: number, c: string | number): void {
    if (this.crudo) return super.set(x, y, c);
    super.set(Math.floor(this.px(x | 0)), Math.floor(this.py(y | 0)), c);
  }

  override rect(x: number, y: number, w: number, h: number, c: string | number): void {
    if (this.crudo) return super.rect(x, y, w, h, c);
    const n = (v: number) => (v ? Math.max(1, Math.round(v * this.k)) : 0);
    super.rect(Math.floor(this.px(x | 0)), Math.floor(this.py(y | 0)), n(w), n(h), c);
  }

  /** Otro dibujo encima, tal cual es (ya a escala): solo se encoge el sitio. */
  override blit(src: PixelBuffer, dx: number, dy: number, flip = false): void {
    super.blit(src, Math.round(dx * this.k), Math.round(dy * this.k), flip);
  }

  override outlined(colorFor: (vecino: number) => string | number): PixelBuffer {
    let o: PixelBuffer | undefined;
    this.a(() => (o = super.outlined(colorFor)));
    return o ?? super.outlined(colorFor);
  }

  override line(x0: number, y0: number, x1: number, y1: number, c: string | number): void {
    const f = ([x, y]: Pt) => [Math.floor(x), Math.floor(y)] as const;
    if (!this.a(({ pt }) => super.line(...f(pt([x0, y0])), ...f(pt([x1, y1])), c)))
      super.line(x0, y0, x1, y1, c);
  }

  override ellipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    c: string | number | ((x: number, y: number, t: number) => string | number),
  ): void {
    if (
      !this.a(({ pt, de, k }) =>
        super.ellipse(...pt([cx, cy]), rx * k, ry * k, typeof c === 'function' ? de(c) : c),
      )
    )
      super.ellipse(cx, cy, rx, ry, c);
  }

  override poly(
    pts: readonly (readonly [number, number])[],
    c: string | number | ((x: number, y: number) => string | number),
  ): void {
    if (
      !this.a(({ pt, de }) => {
        const f = typeof c === 'function' ? de(c) : c;
        super.poly(pts.map(pt), typeof f === 'function' ? (x, y) => f(x, y, 0) : f);
      })
    )
      super.poly(pts, c);
  }
}

/** Otro lienzo como `b`, vacío (a su escala, si es un `Encogido`). */
export const otro = (b: PixelBuffer): PixelBuffer =>
  b instanceof Encogido ? b.hoja() : new PixelBuffer(b.w, b.h);

/** Como `pieza`, con el contorno negro entero, también por dentro (los bichos ya aprobados). */
export function recorte(b: PixelBuffer, pinta: (p: PixelBuffer) => void, borde = BORDE): void {
  const p = new PixelBuffer(b.w, b.h);
  pinta(p);
  b.blit(p.outlined(() => borde).crop(1, 1, b.w, b.h), 0, 0);
}

/**
 * Pinta una pieza encima de `b`. Por fuera lleva el contorno oscuro; donde cae sobre otra, en vez de
 * una línea negra, lo de debajo se oscurece con su propio color: apenas por donde le da la luz
 * (arriba a la izquierda) y más por el otro lado, como la sombra que le echa encima. Así no se ve
 * hecho de recortes.
 */
export function pieza(b: PixelBuffer, pinta: (p: PixelBuffer) => void, borde = BORDE): void {
  const p = otro(b);
  pinta(p);
  const { w, h } = b;
  const d = p.data;
  const hay = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && alpha(d[y * w + x]!) > 0;
  const negro = rgba(borde);
  const nuevo = b.data.slice();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (alpha(d[i]!)) {
        nuevo[i] = d[i]!;
        continue;
      }
      const debajo = b.data[i]!;
      // La pieza, a la izquierda o arriba de este píxel: está en su sombra.
      const sombra = hay(x - 1, y) || hay(x, y - 1);
      if (sombra || hay(x + 1, y) || hay(x, y + 1))
        nuevo[i] = !alpha(debajo)
          ? negro
          : debajo === negro
            ? debajo
            : sombrea(debajo, sombra ? 2 : 1);
      else if (
        alpha(debajo) &&
        debajo !== negro &&
        (hay(x - 1, y - 1) || hay(x - 2, y) || hay(x, y - 2))
      )
        nuevo[i] = sombrea(debajo, 1);
    }
  b.data.set(nuevo);
}

/**
 * El acabado de un dibujo hecho por piezas: el contorno negro que ha quedado por dentro (entre dos
 * piezas) pasa a un tono oscuro de lo que tiene al lado, y el de fuera se tiñe un poco de su color.
 */
export function suelda(b: PixelBuffer): PixelBuffer {
  const { w, h } = b;
  const negro = rgba(BORDE);
  const o = b.data.slice();
  const en = (x: number, y: number) =>
    x < 0 || y < 0 || x >= w || y >= h ? 0 : b.data[y * w + x]!;
  const luz = (c: number) => (c & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + ((c >> 16) & 255) * 0.11;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (en(x, y) !== negro) continue;
      let fuera = false;
      let c = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const v = en(x + i, y + j);
          if (!alpha(v)) fuera ||= i === 0 || j === 0;
          else if (v !== negro && (!c || luz(v) < luz(c))) c = v;
        }
      if (!c) continue;
      o[y * w + x] = fuera ? funde2(negro, sombrea(c, 3), 0.4) : sombrea(c, 2);
    }
  b.data.set(o);
  return b;
}

/** Una plantilla de letras con su paleta; `vuelta`: del revés (patas arriba). */
export function plantilla(
  b: PixelBuffer,
  filas: readonly string[],
  pal: Readonly<Record<string, string>>,
  x: number,
  y: number,
  vuelta = false,
): void {
  filas.forEach((f, j) => {
    const yy = y + (vuelta ? filas.length - 1 - j : j);
    for (let i = 0; i < f.length; i++) {
      const c = pal[f[i]!];
      if (c) b.set(x + i, yy, c);
    }
  });
}

/** Borra en tramado la parte `u` (0–1) de sus píxeles (como los calcados al deshacerse). */
export function deshecho(img: PixelBuffer, u: number): PixelBuffer {
  const o = img.clone();
  for (let y = 0; y < o.h; y++)
    for (let x = 0; x < o.w; x++) if (bayer(x, y) < u) o.data[y * o.w + x] = 0;
  return o;
}

/** El `FoeArt` a partir de los pasos: las poses sueltas salen de ellos. */
export function arte(
  kind: FoeArt['kind'],
  what: string,
  pasos: Pasos,
  {
    contorno,
    ataques,
    ...o
  }: {
    foot: number;
    chest: number;
    span: number;
    vuela?: number;
    big?: boolean;
    /** Con las líneas negras entre piezas tal cual (`recorte`), sin el acabado. */
    contorno?: 'negro';
    ataques?: readonly Ataque[];
  },
): FoeArt {
  // Lo encogido ya está pintado: desde aquí es un lienzo corriente. (Un mismo fotograma puede salir
  // en varios pasos: se acaba una vez.)
  const hechos = new Map<PixelBuffer, PixelBuffer>();
  const acaba = (b: PixelBuffer) => {
    if (contorno) return b;
    let q = hechos.get(b);
    if (!q) hechos.set(b, (q = suelda(b.clone())));
    return q;
  };
  const liso = (l: readonly PixelBuffer[]) => l.map(acaba);
  const p: Pasos = {
    idle: liso(pasos.idle),
    windup: liso(pasos.windup),
    strike: liso(pasos.strike),
    hurt: liso(pasos.hurt),
    down: liso(pasos.down),
  };
  const q = p.idle;
  const de = (l: PixelBuffer[], u: number) => l[Math.floor((l.length - 1) * u)]!;
  const poses: Record<FoePose, PixelBuffer> = {
    idle: q[0]!,
    idle2: de(q, 0.5),
    walk1: de(q, 0.25),
    walk2: de(q, 0.75),
    windup: de(p.windup, 1),
    strike: de(p.strike, 0.34),
    hurt: p.hurt[0]!,
    down: de(p.down, 1),
  };
  return {
    kind,
    what,
    poses,
    big: false,
    seq: p,
    ...o,
    ...(ataques
      ? {
          ataques: ataques.map((a) => ({
            que: a.que,
            windup: liso(a.windup),
            strike: liso(a.strike),
          })),
        }
      : {}),
  };
}

/** Uno de cada color, hecho la primera vez que se pide. */
export function porColor(n: number, hace: (k: number) => FoeArt): (k?: number) => FoeArt {
  const hechos: (FoeArt | undefined)[] = [];
  return (k = 0) => {
    const i = ((Math.floor(k) % n) + n) % n;
    return (hechos[i] ??= hace(i));
  };
}

// ---------- Volumen ----------

/** Un bulto (elipse girada `a` radianes); `h`: cuánto sale hacia fuera, frente a lo suyo (1). */
export interface Bulto {
  x: number;
  y: number;
  rx: number;
  ry: number;
  a?: number;
  h?: number;
}

export const bulto = (x: number, y: number, rx: number, ry = rx, a = 0, h = 1): Bulto => ({
  x,
  y,
  rx,
  ry,
  a,
  h,
});

/** Bultos en fila de `a` a `z`, de grueso `r0` a `r1`: un cuello, una pata, una cola. */
export function tramo(a: Pt, z: Pt, r0: number, r1 = r0): Bulto[] {
  const n = Math.max(1, Math.ceil(Math.hypot(z[0] - a[0], z[1] - a[1]) / 1.2));
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n;
    return bulto(mezcla(a[0], z[0], u), mezcla(a[1], z[1], u), mezcla(r0, r1, u));
  });
}

/**
 * Funde varios bultos en un solo cuerpo y lo ilumina como si fuera de barro (la luz, de arriba a la
 * izquierda): las juntas quedan suaves, no como bolas pegadas. `tex`: lo que aclara u oscurece cada
 * píxel (pelo, musgo, verrugas).
 */
export function modela(
  b: PixelBuffer,
  bs: readonly Bulto[],
  r: Rampa,
  o: { luz?: number; tex?: (x: number, y: number) => number; trama?: number } = {},
): void {
  if (
    b instanceof Encogido &&
    b.a(({ pt, de, k }) => {
      const tex = o.tex && de(o.tex);
      modela(
        b,
        bs.map((m) => {
          const [x, y] = pt([m.x, m.y]);
          return { ...m, x, y, rx: m.rx * k, ry: m.ry * k };
        }),
        r,
        { ...o, tex: tex && ((x, y) => tex(x, y, 0)) },
      );
    })
  )
    return;
  const { w, h } = b;
  let z = new Float32Array(w * h);
  for (const m of bs) {
    const R = Math.max(m.rx, m.ry) + 1;
    const [c, s] = [Math.cos(m.a ?? 0), Math.sin(m.a ?? 0)];
    const g = Math.min(m.rx, m.ry) * (m.h ?? 1);
    for (let y = Math.max(0, Math.floor(m.y - R)); y <= Math.min(h - 1, m.y + R); y++)
      for (let x = Math.max(0, Math.floor(m.x - R)); x <= Math.min(w - 1, m.x + R); x++) {
        const [dx, dy] = [x + 0.5 - m.x, y + 0.5 - m.y];
        const d = ((dx * c + dy * s) / m.rx) ** 2 + ((dy * c - dx * s) / m.ry) ** 2;
        if (d < 1) z[y * w + x] = Math.max(z[y * w + x]!, Math.sqrt(1 - d) * g + 0.01);
      }
  }
  const dentro = z;
  const en = (f: Float32Array, x: number, y: number) =>
    x < 0 || y < 0 || x >= w || y >= h ? 0 : f[y * w + x]!;
  for (let k = 0; k < 2; k++) {
    const q = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!dentro[y * w + x]) continue;
        let t = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) t += en(z, x + i, y + j);
        q[y * w + x] = t / 9;
      }
    z = q;
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!dentro[y * w + x]) continue;
      const gx = (en(z, x + 1, y) - en(z, x - 1, y)) / 2;
      const gy = (en(z, x, y + 1) - en(z, x, y - 1)) / 2;
      const l = (gx * 0.42 + gy * 0.72 + 0.62) / Math.hypot(gx, gy, 1.1);
      const v = 0.1 + 0.82 * Math.max(0, l) + (o.luz ?? 0) + (o.tex?.(x, y) ?? 0);
      b.set(x, y, tono(r, Math.max(0, Math.min(1, v)), x, y, o.trama ?? 0.45));
    }
}

/** La articulación entre `a` y `z` (dos huesos de `l1` y `l2`); `s`: hacia qué lado dobla. */
export function codo(a: Pt, z: Pt, l1: number, l2: number, s: number): Pt {
  const d = Math.min(l1 + l2 - 0.01, Math.max(0.5, Math.hypot(z[0] - a[0], z[1] - a[1])));
  const k = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const t = Math.atan2(z[1] - a[1], z[0] - a[0]) + s * Math.acos(k);
  return [a[0] + Math.cos(t) * l1, a[1] + Math.sin(t) * l1];
}

/** Pasa de lo suyo (con el origen en `o` y girado `a`) al lienzo. */
export const girado =
  (o: Pt, a: number, k = 1) =>
  (x: number, y: number): Pt => [
    o[0] + (x * Math.cos(a) - y * Math.sin(a)) * k,
    o[1] + (x * Math.sin(a) + y * Math.cos(a)) * k,
  ];

/** Una rama por sus puntos, de grueso `g0` a `g1`, con el lomo claro y el envés oscuro. */
export function rama(
  b: PixelBuffer,
  pts: readonly Pt[],
  g0: number,
  g1: number,
  r: Rampa,
  luz = 0,
): void {
  if (
    b instanceof Encogido &&
    b.a(({ pt, k }) => rama(b, pts.map(pt), Math.max(1, g0 * k), Math.max(1, g1 * k), r, luz))
  )
    return;
  const total = pts.length - 1;
  for (let i = 0; i < total; i++) {
    const [a, z] = [pts[i]!, pts[i + 1]!];
    const n = Math.max(1, Math.ceil(Math.hypot(z[0] - a[0], z[1] - a[1]) * 2));
    for (let k = 0; k <= n; k++) {
      const u = (i + k / n) / total;
      const g = mezcla(g0, g1, u) / 2;
      const [x, y] = [mezcla(a[0], z[0], k / n), mezcla(a[1], z[1], k / n)];
      for (let j = Math.floor(y - g + 0.5); j <= Math.max(y - g + 0.5, y + g - 0.5); j++)
        for (let q = Math.floor(x - g + 0.5); q <= Math.max(x - g + 0.5, x + g - 0.5); q++) {
          const v = 0.55 + luz - ((q - x + (j - y)) / Math.max(1, g * 2)) * 0.45 + u * 0.15;
          b.set(q, j, tono(r, Math.max(0, Math.min(1, v)), q, j, 0.3));
        }
    }
  }
}

/** Una llamita de `alto` píxeles que ondea con `t`: `c`, del borde al corazón. */
export function llama(
  b: PixelBuffer,
  x: number,
  y: number,
  alto: number,
  t: number,
  c: Rampa,
): void {
  if (
    b instanceof Encogido &&
    b.a(({ pt, k }) => llama(b, ...pt([x, y]), Math.round(alto * k), t, c))
  )
    return;
  for (let j = 0; j < alto; j++) {
    const u = j / alto;
    const g = Math.max(0.5, (alto / 3.4) * Math.sin(Math.PI * Math.min(1, 0.32 + u * 0.68)));
    const cx = x + Math.sin(t + u * 3) * u * (alto / 7);
    for (let i = Math.round(cx - g); i <= Math.round(cx + g - 0.5); i++) {
      const e = Math.abs(i - cx) / (g + 0.5) + u * 0.55;
      const n = Math.max(0, Math.min(c.length - 1, Math.floor((1.15 - e) * c.length)));
      b.set(i, Math.round(y - j), c[n]!);
    }
  }
}

/** Se deshace en `n` pasos de trama, soltando motas que suben entre `x0` y `x1` desde `y`. */
export function deshace(
  img: PixelBuffer,
  n: number,
  x0: number,
  x1: number,
  y: number,
  motas: readonly string[],
): PixelBuffer[] {
  return Array.from({ length: n }, (_, i) => {
    const u = (i + 1) / n;
    const o = deshecho(img, u);
    if (u < 1)
      for (let j = 0; j < 14; j++) {
        const x = mezcla(x0, x1, azar(j * 5 + 1));
        o.set(
          x + Math.sin(u * 5 + j) * 2,
          y - azar(j * 9 + 2) * 6 - u * (6 + azar(j) * 20),
          motas[j % motas.length]!,
        );
      }
    return o;
  });
}
