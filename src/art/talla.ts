/**
 * La talla: un lienzo con volumen para dibujar un bicho entero sin que se noten las partes. Cada
 * parte deja en cada píxel su rampa y cuánta luz le toca (no el color); al ponerse encima de otra le
 * echa sombra por abajo y por la derecha, y donde se juntan (`une`) las luces se mezclan: el muslo
 * sale del cuerpo sin raya. El color, la trama y el contorno (solo por fuera) se ponen al final, a
 * la vez para todo (`revela`).
 */
import {
  BORDE,
  Encogido,
  azar,
  bulto,
  codo,
  funde2,
  llama,
  mezcla,
  plantilla,
  sombrea,
  tono,
  tramo,
  type Bulto,
  type Pt,
  type Rampa,
} from './pinceles';
import { PixelBuffer, alpha, rgba } from './pixel';

/** Lo que aclara u oscurece cada sitio (pelo, escamas, musgo). */
export type Tex = (x: number, y: number) => number;

/** Por dónde se suelda una parte a lo que ya hay: un sitio y hasta dónde llega. */
export interface Junta {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}
export const junta = ([x, y]: Pt, r: number): Junta => ({ x, y, r });

export interface Trato {
  /** Más o menos luz en toda la parte (lo de detrás, -0.2). */
  luz?: number;
  tex?: Tex;
  une?: Junta | readonly Junta[];
  /** La sombra que echa a lo de debajo (1). */
  sombra?: number;
  trama?: number;
  /** Con motas a propósito: que no se limpien al revelar. */
  motas?: boolean;
}

/** Una parte ya calculada: su caja, lo que cubre y su luz. */
interface Parte {
  x0: number;
  y0: number;
  w: number;
  h: number;
  /** La luz de cada píxel; `NaN`, fuera. */
  l: Float32Array;
}

const suave = (u: number) => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};

export class Talla {
  readonly w: number;
  readonly h: number;
  private readonly luz: Float32Array;
  private readonly trama: Float32Array;
  private readonly motas: Uint8Array;
  private readonly rampa: (Rampa | null)[];
  private readonly fijo: Uint32Array;

  constructor(
    readonly w0: number,
    readonly h0: number,
    /** A qué escala sale (lo que se le pide va siempre en `w0`×`h0`). */
    readonly k = 1,
  ) {
    this.w = Math.ceil(w0 * k);
    this.h = Math.ceil(h0 * k);
    const n = this.w * this.h;
    this.luz = new Float32Array(n);
    this.trama = new Float32Array(n);
    this.motas = new Uint8Array(n);
    this.rampa = new Array<Rampa | null>(n).fill(null);
    this.fijo = new Uint32Array(n);
  }

  /** Una como el lienzo `b` (a su escala, si es un `Encogido`), para pintarla luego encima. */
  static para(b: PixelBuffer): Talla {
    return b instanceof Encogido ? new Talla(b.w0, b.h0, b.k) : new Talla(b.w, b.h);
  }

  private px = (x: number) => x * this.k;
  private py = (y: number) => (y - this.h0 + 1) * this.k + this.h - 1;
  private lx = (x: number) => x / this.k;
  private ly = (y: number) => (y - this.h + 1) / this.k + this.h0 - 1;

  /** El píxel del lienzo en que cae un sitio (para lo que se pinta con `estampa`). */
  en = ([x, y]: Pt): Pt => [Math.floor(this.px(x)), Math.floor(this.py(y))];

  /** Si hay algo pintado ahí. */
  hay(x: number, y: number): boolean {
    return this.lleno(Math.floor(this.px(x)), Math.floor(this.py(y)));
  }
  private lleno(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    const i = y * this.w + x;
    return !!this.rampa[i] || alpha(this.fijo[i]!) > 0;
  }

  private caja(x0: number, y0: number, x1: number, y1: number): Parte {
    const a = Math.max(0, Math.floor(x0) - 1);
    const b = Math.max(0, Math.floor(y0) - 1);
    const w = Math.max(0, Math.min(this.w, Math.ceil(x1) + 2) - a);
    const h = Math.max(0, Math.min(this.h, Math.ceil(y1) + 2) - b);
    return { x0: a, y0: b, w, h, l: new Float32Array(w * h).fill(NaN) };
  }

  /** Pone una parte encima de lo que hay: sombra alrededor, y mezcla donde se une. */
  private pon(p: Parte, r: Rampa, o: Trato): this {
    const js = o.une ? ('x' in o.une ? [o.une] : o.une) : [];
    const pega = (x: number, y: number) => {
      let q = 0;
      for (const j of js)
        q = Math.max(
          q,
          suave(1.15 - Math.hypot(x + 0.5 - this.px(j.x), y + 0.5 - this.py(j.y)) / (j.r * this.k)),
        );
      return q;
    };
    const s = o.sombra ?? 1;
    const cubre = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < p.w && y < p.h && !Number.isNaN(p.l[y * p.w + x]!);
    const baja = (x: number, y: number, n: number) => {
      const i = y * this.w + x;
      if (this.rampa[i]) this.luz[i]! -= n;
      else if (alpha(this.fijo[i]!)) this.fijo[i] = sombrea(this.fijo[i]!, Math.round(n * 6));
    };
    if (s > 0)
      for (let y = -2; y < p.h + 2; y++)
        for (let x = -2; x < p.w + 2; x++) {
          if (cubre(x, y)) continue;
          const [X, Y] = [p.x0 + x, p.y0 + y];
          if (!this.lleno(X, Y)) continue;
          const n =
            cubre(x - 1, y) || cubre(x, y - 1)
              ? 0.27
              : cubre(x + 1, y) || cubre(x, y + 1)
                ? 0.12
                : cubre(x - 1, y - 1) || cubre(x - 2, y) || cubre(x, y - 2)
                  ? 0.13
                  : 0;
          if (n) baja(X, Y, n * s * (1 - pega(X, Y)));
        }
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        let l = p.l[y * p.w + x]!;
        if (Number.isNaN(l)) continue;
        const [X, Y] = [p.x0 + x, p.y0 + y];
        const i = Y * this.w + X;
        l += (o.luz ?? 0) + (o.tex?.(this.lx(X + 0.5), this.ly(Y + 0.5)) ?? 0);
        if (js.length && this.rampa[i] === r) l = mezcla(l, this.luz[i]!, 0.92 * pega(X, Y));
        this.rampa[i] = r;
        this.fijo[i] = 0;
        this.luz[i] = l;
        this.trama[i] = o.trama ?? 0.3;
        this.motas[i] = o.motas ? 1 : 0;
      }
    return this;
  }

  /** Varios bultos fundidos en uno solo, como de barro. */
  masa(bs: readonly Bulto[], r: Rampa, o: Trato = {}): this {
    const L = bs.map((m) => ({
      x: this.px(m.x),
      y: this.py(m.y),
      rx: Math.max(0.6, m.rx * this.k),
      ry: Math.max(0.6, m.ry * this.k),
      a: m.a ?? 0,
      h: m.h ?? 1,
    }));
    const R = (m: (typeof L)[number]) => Math.max(m.rx, m.ry);
    const p = this.caja(
      Math.min(...L.map((m) => m.x - R(m))),
      Math.min(...L.map((m) => m.y - R(m))),
      Math.max(...L.map((m) => m.x + R(m))),
      Math.max(...L.map((m) => m.y + R(m))),
    );
    const { w, h } = p;
    let z = new Float32Array(w * h);
    for (const m of L) {
      const q = R(m) + 1;
      const [c, s] = [Math.cos(m.a), Math.sin(m.a)];
      const g = Math.min(m.rx, m.ry) * m.h;
      const [mx, my] = [m.x - p.x0, m.y - p.y0];
      for (let y = Math.max(0, Math.floor(my - q)); y <= Math.min(h - 1, my + q); y++)
        for (let x = Math.max(0, Math.floor(mx - q)); x <= Math.min(w - 1, mx + q); x++) {
          const [dx, dy] = [x + 0.5 - mx, y + 0.5 - my];
          const d = ((dx * c + dy * s) / m.rx) ** 2 + ((dy * c - dx * s) / m.ry) ** 2;
          if (d >= 1) continue;
          const v = Math.sqrt(1 - d) * g + 0.01;
          const a = z[y * w + x]!;
          // La unión, redondeada: entre dos bultos no queda un pliegue.
          const e = a ? Math.max(0, 2 - Math.abs(a - v)) / 2 : 0;
          z[y * w + x] = Math.max(a, v) + e * e * 0.5;
        }
    }
    const dentro = z;
    const en = (f: Float32Array, x: number, y: number) =>
      x < 0 || y < 0 || x >= w || y >= h ? 0 : f[y * w + x]!;
    for (let n = 0; n < 2; n++) {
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
        p.l[y * w + x] = 0.1 + 0.82 * Math.max(0, l);
      }
    return this.pon(p, r, o);
  }

  /**
   * Un trazo redondo por sus puntos: cuernos, colas, tentáculos, ramas. `g`: el ancho al principio
   * y al final, o según por dónde va (0–1).
   */
  trazo(
    pts: readonly Pt[],
    g: readonly [number, number] | ((u: number) => number),
    r: Rampa,
    o: Trato = {},
  ): this {
    const P = pts.map(([x, y]): Pt => [this.px(x), this.py(y)]);
    const ancho = typeof g === 'function' ? g : (u: number) => mezcla(g[0], g[1], u);
    const largo = [0];
    for (let i = 1; i < P.length; i++)
      largo.push(largo[i - 1]! + Math.hypot(P[i]![0] - P[i - 1]![0], P[i]![1] - P[i - 1]![1]));
    const total = largo[largo.length - 1]! || 1;
    let m = 0;
    for (let i = 0; i <= 8; i++) m = Math.max(m, (ancho(i / 8) * this.k) / 2);
    const p = this.caja(
      Math.min(...P.map((q) => q[0])) - m,
      Math.min(...P.map((q) => q[1])) - m,
      Math.max(...P.map((q) => q[0])) + m,
      Math.max(...P.map((q) => q[1])) + m,
    );
    // Cada tramo mira solo su caja; en cada píxel se queda el que le pille más cerca.
    const n = p.w * p.h;
    const [mejor, DX, DY] = [new Float32Array(n).fill(2), new Float32Array(n), new Float32Array(n)];
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, b] = [P[i]!, P[i + 1]!];
      const [vx, vy] = [b[0] - a[0], b[1] - a[1]];
      const l2 = vx * vx + vy * vy || 1;
      const g = Math.max(m, 0.56) + 1;
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - g) - p.x0);
      const x1 = Math.min(p.w - 1, Math.ceil(Math.max(a[0], b[0]) + g) - p.x0);
      const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - g) - p.y0);
      const y1 = Math.min(p.h - 1, Math.ceil(Math.max(a[1], b[1]) + g) - p.y0);
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const [cx, cy] = [p.x0 + x + 0.5 - a[0], p.y0 + y + 0.5 - a[1]];
          const t = Math.max(0, Math.min(1, (cx * vx + cy * vy) / l2));
          const [ex, ey] = [cx - vx * t, cy - vy * t];
          const q = Math.max(
            0.56,
            (ancho((largo[i]! + (largo[i + 1]! - largo[i]!) * t) / total) * this.k) / 2,
          );
          const d = Math.sqrt(ex * ex + ey * ey) / q;
          const j = y * p.w + x;
          if (d < mejor[j]!) {
            mejor[j] = d;
            DX[j] = ex / q;
            DY[j] = ey / q;
          }
        }
    }
    for (let j = 0; j < n; j++) {
      const d = mejor[j]!;
      if (d > 1) continue;
      const l = (-DX[j]! * 0.5 - DY[j]! * 0.78) * 0.46 + Math.sqrt(1 - d * d) * 0.16 + 0.44;
      p.l[j] = Math.max(0.04, l);
    }
    return this.pon(p, r, o);
  }

  /** Un polígono con la luz que se diga en cada sitio: telas, hojas de metal, caras de roca. */
  tela(pts: readonly Pt[], r: Rampa, luz: number | Tex, o: Trato = {}): this {
    const P = pts.map(([x, y]): Pt => [this.px(x), this.py(y)]);
    const p = this.caja(
      Math.min(...P.map((q) => q[0])),
      Math.min(...P.map((q) => q[1])),
      Math.max(...P.map((q) => q[0])),
      Math.max(...P.map((q) => q[1])),
    );
    for (let y = 0; y < p.h; y++) {
      const cy = p.y0 + y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < P.length; i++) {
        const [a, b] = [P[i]!, P[(i + 1) % P.length]!];
        if ((a[1] <= cy && b[1] > cy) || (b[1] <= cy && a[1] > cy))
          xs.push(a[0] + ((cy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let n = 0; n + 1 < xs.length; n += 2)
        for (let x = Math.round(xs[n]!); x < Math.round(xs[n + 1]!); x++) {
          const q = x - p.x0;
          if (q < 0 || q >= p.w) continue;
          p.l[y * p.w + q] = typeof luz === 'number' ? luz : luz(this.lx(x + 0.5), this.ly(cy));
        }
    }
    return this.pon(p, r, o);
  }

  /** Una parte a medida: la luz de cada sitio (o `undefined`, fuera), en la caja que se diga. */
  forma(
    [x0, y0, x1, y1]: readonly [number, number, number, number],
    r: Rampa,
    f: (x: number, y: number) => number | undefined,
    o: Trato = {},
  ): this {
    const p = this.caja(this.px(x0), this.py(y0), this.px(x1), this.py(y1));
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++)
        p.l[y * p.w + x] = f(this.lx(p.x0 + x + 0.5), this.ly(p.y0 + y + 0.5)) ?? NaN;
    return this.pon(p, r, o);
  }

  /**
   * Un cuerpo torneado (túnicas, troncos, jarrones), de `a` (arriba) a `z` (abajo): `g`, su medio
   * ancho según por dónde va (0 arriba, 1 abajo); `dibujo`, lo que aclara u oscurece por dentro
   * (`u`, de -1 a 1 a lo ancho; `v`, a lo largo), y `fin`, hasta dónde llega cada tira (bajos rotos).
   */
  huso(
    a: Pt,
    z: Pt,
    g: (v: number) => number,
    r: Rampa,
    o: Trato & {
      dibujo?: (u: number, v: number) => number;
      fin?: (u: number) => number;
    } = {},
  ): this {
    const l = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1;
    const [ux, uy] = [(z[0] - a[0]) / l, (z[1] - a[1]) / l];
    let m = 0;
    for (let i = 0; i <= 10; i++) m = Math.max(m, g(i / 10));
    m += l * 0.3;
    return this.forma(
      [
        Math.min(a[0], z[0]) - m,
        Math.min(a[1], z[1]) - m,
        Math.max(a[0], z[0]) + m,
        Math.max(a[1], z[1]) + m,
      ],
      r,
      (x, y) => {
        const [dx, dy] = [x - a[0], y - a[1]];
        const v = (dx * ux + dy * uy) / l;
        if (v < 0 || v > 1.3) return undefined;
        const u = (dx * uy - dy * ux) / Math.max(0.5, g(Math.min(1, v)));
        if (Math.abs(u) > 1 || v > (o.fin?.(u) ?? 1)) return undefined;
        const luz = 0.44 - (u * uy * 0.5 + u * ux * 0.78) * 0.5 + Math.sqrt(1 - u * u) * 0.14;
        return luz + (1 - v) * 0.06 + (o.dibujo?.(u, v) ?? 0);
      },
      o,
    );
  }

  /** Un color tal cual en un píxel (ojos, dientes, brillos). */
  punto(x: number, y: number, c: string | number): this {
    return this.crudo(Math.floor(this.px(x)), Math.floor(this.py(y)), c);
  }
  private crudo(x: number, y: number, c: string | number): this {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    const i = y * this.w + x;
    this.fijo[i] = rgba(c);
    this.rampa[i] = null;
    return this;
  }

  /** Lo que pinte `f` (con los pinceles de siempre), pegado encima con su sombra. */
  estampa(f: (q: PixelBuffer) => void, sombra = 1): this {
    const q = new PixelBuffer(this.w, this.h);
    f(q);
    const { data } = q;
    for (let i = 0; i < data.length; i++) {
      if (!alpha(data[i]!)) continue;
      this.fijo[i] = data[i]!;
      this.rampa[i] = null;
    }
    if (!sombra) return this;
    const en = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < this.w && y < this.h && alpha(data[y * this.w + x]!) > 0;
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        if (alpha(data[i]!) || !this.lleno(x, y)) continue;
        const n = en(x - 1, y) || en(x, y - 1) ? 0.27 : en(x + 1, y) || en(x, y + 1) ? 0.12 : 0;
        if (!n) continue;
        if (this.rampa[i]) this.luz[i]! -= n * sombra;
        else this.fijo[i] = sombrea(this.fijo[i]!, Math.round(n * 6 * sombra));
      }
    return this;
  }

  /** Una llama de `alto` píxeles (ya a su escala), sin sombra ni contorno. */
  llama(x: number, y: number, alto: number, t: number, c: Rampa): this {
    if (alto < 1) return this;
    const [X, Y] = this.en([x, y]);
    return this.estampa((q) => llama(q, X + 0.5, Y, Math.round(alto * this.k), t, c), 0);
  }

  /** Una plantilla de letras con su paleta, con su esquina en (`x`, `y`): caras, calaveras, runas. */
  letras(
    x: number,
    y: number,
    filas: readonly string[],
    pal: Readonly<Record<string, string>>,
    sombra = 0,
  ): this {
    const [X, Y] = this.en([x, y]);
    return this.estampa((q) => plantilla(q, filas, pal, X, Y), sombra);
  }

  /** Oscurece (o aclara, con `n` negativo) lo que haya en un óvalo, más en el centro. */
  sombra(x: number, y: number, rx: number, ry: number, n: number): this {
    const [cx, cy, a, b] = [this.px(x), this.py(y), rx * this.k, ry * this.k];
    for (let j = Math.max(0, Math.floor(cy - b)); j < Math.min(this.h, cy + b); j++)
      for (let i = Math.max(0, Math.floor(cx - a)); i < Math.min(this.w, cx + a); i++) {
        const d = ((i + 0.5 - cx) / a) ** 2 + ((j + 0.5 - cy) / b) ** 2;
        if (d < 1 && this.rampa[j * this.w + i]) this.luz[j * this.w + i]! -= n * (1 - d);
      }
    return this;
  }

  /** Quita lo que haya donde diga `f`. */
  borra(f: (x: number, y: number) => boolean): this {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (f(this.lx(x + 0.5), this.ly(y + 0.5))) {
          this.rampa[y * this.w + x] = null;
          this.fijo[y * this.w + x] = 0;
        }
    return this;
  }

  /**
   * El dibujo acabado: los colores, sin motas sueltas, y el contorno por fuera. Si va a escala, sale en
   * un `Encogido`: lo que se le pinte encima (los efectos) va en las medidas del dibujo.
   */
  revela(contorno = true): PixelBuffer {
    const { w, h } = this;
    const b = new PixelBuffer(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const r = this.rampa[i];
        b.data[i] = r
          ? rgba(tono(r, Math.max(0, Math.min(1, this.luz[i]!)), x, y, this.trama[i]))
          : this.fijo[i]!;
      }
    const d = b.data.slice();
    const en = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]!);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const v = [en(x - 1, y), en(x + 1, y), en(x, y - 1), en(x, y + 1)];
        if (this.rampa[i] && !this.motas[i]) {
          // Una mota suelta (tres vecinos iguales y ninguno como ella) toma el color de alrededor.
          const c = d[i]!;
          if (v.includes(c)) continue;
          const m = v.find((q) => alpha(q) && v.filter((z) => z === q).length >= 3);
          if (m) b.data[i] = m;
        } else if (contorno && !alpha(d[i]!)) {
          const luzDe = (c: number) => (c & 255) + ((c >> 8) & 255) * 2 + ((c >> 16) & 255) * 0.4;
          let c = 0;
          for (const q of v) if (alpha(q) && (!c || luzDe(q) < luzDe(c))) c = q;
          // Por donde da la luz (lo pintado, a la derecha o debajo) el contorno es algo más claro.
          if (c)
            b.data[i] = funde2(
              rgba(BORDE),
              sombrea(c, 3),
              alpha(v[0]!) || alpha(v[2]!) ? 0.35 : 0.6,
            );
        }
      }
    return this.k === 1 ? b : Encogido.sobre(b, this.w0, this.h0, this.k);
  }
}

// ---------- Texturas ----------

/** Pelo: vetas cortas hacia `a` (radianes), pegadas a `o` (si el cuerpo se mueve, van con él). */
export const pelo =
  (a: number, f = 0.12, o: Pt = [0, 0], largo = 6, grueso = 1.8): Tex =>
  (x, y) => {
    const [dx, dy] = [x - o[0], y - o[1]];
    const fila = Math.floor((dy * Math.cos(a) - dx * Math.sin(a)) / grueso);
    const u = (dx * Math.cos(a) + dy * Math.sin(a)) / largo + azar(fila * 3.7 + 11);
    return (azar(Math.floor(u) * 17.3 + fila * 5.1) - 0.5) * 2 * f;
  };

/** Escamas de `n` píxeles, en hileras que se montan. */
export const escamas =
  (n = 4, f = 0.16, o: Pt = [0, 0]): Tex =>
  (x, y) => {
    const v = (y - o[1]) / (n * 0.75) + 500;
    const fila = Math.floor(v);
    const u = (x - o[0]) / n + 500 + (fila % 2) * 0.5;
    const [i, j] = [u - Math.floor(u) - 0.5, v - fila];
    const d = Math.hypot(i, j * 0.8);
    return d > 0.72 ? -f : d < 0.34 ? f * 0.45 : 0;
  };

/** Grietas y planos sueltos de piedra, en celdas de `n` píxeles. */
export const roca =
  (n = 5, f = 0.14, o: Pt = [0, 0]): Tex =>
  (x, y) => {
    const [u, v] = [(x - o[0]) / n + 300, (y - o[1]) / n + 300];
    let [a, b, c] = [9, 9, 0];
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const [p, q] = [Math.floor(u) + i, Math.floor(v) + j];
        const d = Math.hypot(p + azar(p * 7.1 + q * 13.7) - u, q + azar(p * 3.3 + q * 9.1 + 2) - v);
        if (d < a) [b, a, c] = [a, d, azar(p * 5 + q * 11)];
        else if (d < b) b = d;
      }
    return b - a < 0.1 ? -f * 1.5 : (c - 0.5) * 2 * f;
  };

/** Los pliegues de una tela que cae (para `huso`): `n` a lo ancho, que se abren hacia abajo. */
export const pliegues =
  (n = 5, f = 0.16, fase = 0) =>
  (u: number, v: number): number => {
    const q = Math.sin(
      Math.asin(Math.max(-1, Math.min(1, u))) * n + fase + Math.sin(v * 3 + fase) * 0.5,
    );
    const k = Math.min(1, 0.35 + v * 0.9);
    return q > 0.55 ? -f * k : q < -0.7 ? f * 0.55 * k : 0;
  };

// ---------- Cuerpos ----------

/** Los bultos de una extremidad de dos huesos, de `a` a `z`, doblada hacia `s`. */
export function extremidad(
  a: Pt,
  z: Pt,
  [l1, l2]: readonly [number, number],
  s: number,
  [r0, r1, r2]: readonly [number, number, number],
): Bulto[] {
  const c = codo(a, z, l1, l2, s);
  return [...tramo(a, c, r0, r1), ...tramo(c, z, r1 * 0.96, r2)];
}

/** Un aro o un brazal: el trozo de cilindro entre `a` y `z`, de medio ancho `g`, con sus dos filos. */
export function banda(
  s: Talla,
  a: Pt,
  z: Pt,
  g: number,
  r: Rampa,
  o: Trato & { filo?: number } = {},
): Talla {
  const l = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1;
  const [ux, uy] = [(z[0] - a[0]) / l, (z[1] - a[1]) / l];
  const [nx, ny] = [-uy * g, ux * g];
  return s.tela(
    [
      [a[0] + nx, a[1] + ny],
      [z[0] + nx, z[1] + ny],
      [z[0] - nx, z[1] - ny],
      [a[0] - nx, a[1] - ny],
    ],
    r,
    (x, y) => {
      const [dx, dy] = [x - a[0], y - a[1]];
      const v = (-dx * uy + dy * ux) / g;
      const u = dx * ux + dy * uy;
      const canto = u < 1 || u > l - 1 ? (o.filo ?? 0.16) : 0;
      return (
        0.44 +
        (v * uy * 0.5 - v * ux * 0.78) * 0.44 +
        Math.sqrt(Math.max(0, 1 - v * v)) * 0.14 +
        canto
      );
    },
    o,
  );
}

/** Una fila de bultos por una curva, de grueso `r0` a `r1` (o según por dónde va). */
export function serpentina(
  pts: readonly Pt[],
  g: readonly [number, number] | ((u: number) => number),
): Bulto[] {
  const ancho = typeof g === 'function' ? g : (u: number) => mezcla(g[0], g[1], u);
  const n = pts.length - 1;
  return pts.slice(0, -1).flatMap((a, i) => {
    const z = pts[i + 1]!;
    const m = Math.max(1, Math.ceil(Math.hypot(z[0] - a[0], z[1] - a[1]) / 1.4));
    return Array.from({ length: m + (i === n - 1 ? 1 : 0) }, (_, j) => {
      const u = (i + j / m) / n;
      const r = ancho(u);
      return bulto(mezcla(a[0], z[0], j / m), mezcla(a[1], z[1], j / m), r);
    });
  });
}

// ---------- Poses ----------

/** Una pose entre otras dos (`u`, de 0 a 1): mezcla todos sus números, también los de dentro. */
export function entre<T>(a: T, z: T, u: number): T {
  if (typeof a === 'number' && typeof z === 'number') return mezcla(a, z, u) as T;
  if (Array.isArray(a) && Array.isArray(z))
    return a.map((v, i) => entre(v as unknown, (z as unknown[])[i] ?? v, u)) as T;
  if (a && z && typeof a === 'object' && typeof z === 'object') {
    const o: Record<string, unknown> = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(z)])) {
      const [p, q] = [(a as Record<string, unknown>)[k], (z as Record<string, unknown>)[k]];
      o[k] = p === undefined ? q : q === undefined ? p : entre(p, q, u);
    }
    return o as T;
  }
  return u < 0.5 ? a : z;
}

/** `n` pasos de `a` a `z` (sin contar `a`): deprisa al principio y frenando al llegar. */
export const hacia = <T>(a: T, z: T, n: number, f = (u: number) => 1 - (1 - u) ** 2): T[] =>
  Array.from({ length: n }, (_, i) => entre(a, z, f((i + 1) / n)));

/**
 * Para montar los pasos de un enemigo: `m` cambia algo de una pose (la quieta, si no se dice), `d` la
 * dibuja y `con` le pinta además algo encima (el arco del tajo, polvo…).
 */
export const posa = <P extends object>(dibuja: (p: P) => Talla, quieto: P) => {
  const d = (p: P): PixelBuffer => dibuja(p).revela();
  return {
    m: (p: Partial<P>, a: P = quieto): P => ({ ...a, ...p }),
    d,
    con: (p: P, f: (b: PixelBuffer) => void): PixelBuffer => {
      const b = d(p);
      f(b);
      return b;
    },
  };
};
