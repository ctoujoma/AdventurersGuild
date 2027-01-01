/**
 * El taller de los ataques de más: un lienzo mayor que el del enemigo, con sitio para lo que lanza,
 * y sus fotogramas para doblarlos (`cuadros.ts`) y pintarles efectos por detrás y por delante.
 */
import { Cuadro } from './cuadros';
import type { Ataque, FoeArt, FoePose, FoeSeq } from './foes';
import type { Pt } from './pinceles';
import { alpha, PixelBuffer } from './pixel';

export interface Toma {
  /** Lo que se mueve el dibujo entero, en píxeles del lienzo. */
  x?: number;
  y?: number;
  detras?: (b: PixelBuffer) => void;
  delante?: (b: PixelBuffer) => void;
  tinte?: (c: number) => number;
}

/** El taller de un guardián: sus fotogramas y un lienzo con sitio a los lados y por arriba. */
export class Hoja {
  readonly art: FoeArt;
  readonly k: number;
  readonly W: number;
  readonly H: number;
  /** La última fila que pisan los pies. */
  readonly suelo: number;
  private readonly cuadros: readonly PixelBuffer[];

  constructor(
    { art, cuadros = [], k = 1 }: { art: FoeArt; cuadros?: readonly PixelBuffer[]; k?: number },
    private readonly izq: number,
    der: number,
    private readonly arriba: number,
  ) {
    this.art = art;
    this.k = k;
    this.cuadros = cuadros;
    const { w, h: alto } = art.poses.idle;
    this.W = w + izq + der;
    this.H = alto + arriba;
    this.suelo = this.H - 2;
  }

  /** El fotograma `i` de la hoja. */
  c(i: number): Cuadro {
    return new Cuadro(this.cuadros[i]!, this.k);
  }

  /** El fotograma `i` con solo los píxeles que diga `f` (en coordenadas del calco). */
  filtra(i: number, f: (x: number, y: number, c: number) => boolean): Cuadro {
    const o = this.cuadros[i]!.clone();
    for (let y = 0; y < o.h; y++)
      for (let x = 0; x < o.w; x++)
        if (!f(x / this.k, y / this.k, o.get(x, y))) o.data[y * o.w + x] = 0;
    return new Cuadro(o, this.k);
  }

  /** Solo lo que está pegado al punto (`x`, `y`) del fotograma `i`: un arma que ha salido volando. */
  suelto(i: number, x: number, y: number): Cuadro {
    const b = this.cuadros[i]!;
    const o = new PixelBuffer(b.w, b.h);
    const cola: [number, number][] = [[Math.round(x * this.k), Math.round(y * this.k)]];
    while (cola.length) {
      const [px, py] = cola.pop()!;
      if (!b.inside(px, py) || !alpha(b.get(px, py)) || alpha(o.get(px, py))) continue;
      o.data[py * b.w + px] = b.get(px, py);
      for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) cola.push([px + k, py + j]);
    }
    return new Cuadro(o, this.k);
  }

  /** Pinta otro cuadro encima, movido en píxeles del lienzo. */
  pon(b: PixelBuffer, q: Cuadro, x = 0, y = 0): void {
    q.pinta(b, this.izq + x, this.arriba + y);
  }

  /** Un punto del calco, en el lienzo. */
  p(x: number, y: number): Pt {
    return [this.izq + x * this.k, this.arriba + y * this.k];
  }

  toma(c: Cuadro | PixelBuffer, o: Toma = {}): PixelBuffer {
    const q = c instanceof PixelBuffer ? new Cuadro(c) : c;
    const b = new PixelBuffer(this.W, this.H);
    o.detras?.(b);
    q.pinta(b, this.izq + (o.x ?? 0), this.arriba + (o.y ?? 0), o.tinte);
    o.delante?.(b);
    return b;
  }

  /** El guardián de siempre en el lienzo grande, con estos ataques de más. */
  con(ataques: readonly Ataque[]): FoeArt {
    const { art } = this;
    const pon = (b: PixelBuffer) => {
      const o = new PixelBuffer(this.W, this.H);
      o.blit(b, this.izq, this.H - b.h);
      return o;
    };
    return {
      ...art,
      poses: Object.fromEntries(Object.entries(art.poses).map(([n, b]) => [n, pon(b)])) as Record<
        FoePose,
        PixelBuffer
      >,
      seq: Object.fromEntries(
        Object.entries(art.seq ?? {}).map(([n, l]) => [n, l!.map(pon)]),
      ) as Partial<Record<FoeSeq, PixelBuffer[]>>,
      foot: art.foot + this.izq,
      ...(art.breath && {
        breath: {
          ...art.breath,
          mouths: art.breath.mouths.map((m) => ({ x: m.x + this.izq, y: m.y + this.arriba })),
        },
      }),
      ataques,
    };
  }
}
