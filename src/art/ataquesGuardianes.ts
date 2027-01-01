/**
 * Más ataques para los guardianes que ya están en el juego (a prueba: aún no los usa nadie). Salen
 * de los fotogramas de su hoja, también de los que no se usaban, doblados de una pieza
 * (`cuadros.ts`) y con efectos de sus colores (`efectos.ts`): así se ven del mismo dibujante.
 *
 * Las coordenadas de cada pose son las del calco (de arriba abajo, sin crecer); `p` las pasa al
 * lienzo, que es mayor que el calco para que quepan los efectos.
 */
import { Cuadro, dentro, hasta, por } from './cuadros';
import {
  chorro,
  circulo,
  ecos,
  estacas,
  haz,
  ola,
  onda,
  orbe,
  polvo,
  rafaga,
  rayas,
  salta,
  tajo,
} from './efectos';
import { guardianHoja } from './expFoes';
import type { Ataque, FoeArt, FoePose, FoeSeq } from './foes';
import { calavera } from './nuevos/partes';
import { azar, tono, type Pt, type Rampa } from './pinceles';
import { alpha, bayer, PixelBuffer } from './pixel';
import { Talla } from './talla';

interface Toma {
  /** Lo que se mueve el dibujo entero, en píxeles del lienzo. */
  x?: number;
  y?: number;
  detras?: (b: PixelBuffer) => void;
  delante?: (b: PixelBuffer) => void;
  tinte?: (c: number) => number;
}

/** El taller de un guardián: sus fotogramas y un lienzo con sitio a los lados y por arriba. */
class Hoja {
  readonly art: FoeArt;
  readonly k: number;
  readonly W: number;
  readonly H: number;
  /** La última fila que pisan los pies. */
  readonly suelo: number;
  private readonly cuadros: readonly PixelBuffer[];

  constructor(
    key: string,
    private readonly izq: number,
    der: number,
    private readonly arriba: number,
  ) {
    const h = guardianHoja(key);
    this.art = h.art;
    this.k = h.k;
    this.cuadros = h.cuadros;
    const { w, h: alto } = h.art.poses.idle;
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

  toma(q: Cuadro, o: Toma = {}): PixelBuffer {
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

/** La sombra de quien salta: un óvalo en el suelo, más chico cuanto más alto. */
const sombra = (b: PixelBuffer, x: number, suelo: number, rx: number) => {
  for (let v = -1; v <= 1; v++)
    for (let d = -Math.round(rx); d <= rx; d++)
      if (Math.abs(d) < rx * (v ? 0.72 : 1) - (v < 0 ? 2 : 0)) b.set(x + d, suelo + v, '#2a2734');
};

const AULLIDO: Rampa = ['#4a5a94', '#7c8ec4', '#b4c4ea', '#f0f6ff'];
const GARRA: Rampa = ['#5a6ca4', '#a4b4e0', '#f0f6ff', '#ffffff'];
const TIERRA: Rampa = ['#3c3430', '#6a5c50', '#9a8a76', '#c8baa2'];

/** El Viejo Colmillo: aúlla, salta encima y da zarpazos. */
function colmillo(): FoeArt {
  const B = new Hoja('bosque', 16, 64, 50);
  // Solo la cabeza y el cuello: las patas de delante, quietas.
  const cuello = por(
    hasta([33, 16], [44, 12]),
    dentro(
      [
        [28, -8],
        [72, -8],
        [72, 27],
        [48, 27],
        [43, 22],
        [28, 20],
      ],
      2,
    ),
  );
  /** Con la cabeza alzada `a` radianes. */
  const alza = (i: number, a: number) => B.c(i).gira([36, 15], -a, cuello);
  const aulla = (u: number, a: number) =>
    B.toma(alza(2, a), {
      delante: (b) => ecos(b, B.p(52, 4), -0.1, u, 60, AULLIDO, 4, 0.66),
    });
  const agacha = (i: number, u: number) => B.c(i).estira([30, 41], 1 + u * 0.07, 1 - u * 0.2);
  return B.con([
    {
      que: 'Aullido',
      windup: [B.toma(B.c(9)), B.toma(agacha(9, 0.5)), B.toma(alza(0, 0.4)), B.toma(alza(2, 0.7))],
      strike: [
        aulla(0.4, 0.8),
        aulla(0.7, 0.9),
        aulla(0.95, 0.85),
        aulla(1.15, 0.8),
        B.toma(alza(0, 0.35)),
      ],
    },
    {
      que: 'Salto',
      windup: [B.toma(B.c(9)), B.toma(agacha(9, 0.6), { x: -4 }), B.toma(agacha(9, 1), { x: -7 })],
      strike: [
        B.toma(B.c(5).gira([30, 24], -0.34), {
          x: 8,
          y: -18,
          detras: (b) => {
            sombra(b, B.p(30, 0)[0] + 8, B.suelo, 20);
            polvo(b, B.p(12, 0)[0], B.suelo, 0.3, 14, TIERRA, { dir: -1 });
          },
        }),
        B.toma(B.c(4).gira([30, 24], 0.3), {
          x: 24,
          y: -16,
          detras: (b) => sombra(b, B.p(30, 0)[0] + 24, B.suelo, 20),
        }),
        B.toma(B.c(4).estira([40, 41], 1.04, 0.92), {
          x: 34,
          detras: (b) => onda(b, B.p(54, 0)[0] + 30, B.suelo, 0.3, 26, TIERRA),
          delante: (b) => polvo(b, B.p(58, 0)[0] + 22, B.suelo, 0.25, 22, TIERRA),
        }),
        B.toma(B.c(9), {
          x: 30,
          delante: (b) => polvo(b, B.p(58, 0)[0] + 22, B.suelo, 0.6, 26, TIERRA),
        }),
        B.toma(B.c(14), { x: 14 }),
      ],
    },
    {
      que: 'Zarpazo',
      windup: [
        B.toma(B.c(7)),
        B.toma(B.c(8), { x: -3 }),
        B.toma(B.c(8).gira([12, 41], -0.08), { x: -5 }),
      ],
      strike: [
        B.toma(B.c(3), {
          x: 9,
          delante: (b) => {
            for (const [i, r] of [30, 24, 18].entries())
              tajo(b, [B.p(56, 0)[0] + 2 - i * 2, B.p(0, 22)[1] + i], r, 4, -1.5, 1.1, GARRA);
          },
        }),
        B.toma(B.c(4), {
          x: 9,
          delante: (b) => {
            for (const [i, r] of [31, 25, 19].entries())
              tajo(b, [B.p(56, 0)[0] + 2 - i * 2, B.p(0, 22)[1] + i], r, 4, -1.2, 1.3, GARRA, 0.5);
            polvo(b, B.p(66, 0)[0], B.suelo, 0.3, 14, TIERRA, { n: 5, r: 3 });
          },
        }),
        B.toma(B.c(3), { x: 4, detras: (b) => rayas(b, 20, 50, 60, 14, TIERRA) }),
      ],
    },
  ]);
}

const BRASA: Rampa = ['#7a2410', '#c84818', '#f08a28', '#ffd468'];
const CARBON: Rampa = ['#1c1216', '#3a2a30', '#5c464c', '#8a6e70'];
const MARFIL: Rampa = ['#8a7a5c', '#c8b88c', '#f0e6c4', '#ffffff'];
const BARRO: Rampa = ['#3a281c', '#5c4028', '#7e5c3a', '#a88458'];

/** Brasas que suben desde el lomo y caen por delante, cada una con su estela; al caer, prenden. */
function lluvia(b: PixelBuffer, o: Pt, suelo: number, u: number): void {
  for (let i = 0; i < 24; i++) {
    const q = u * 1.7 - azar(i * 3) * 0.65;
    if (q <= 0) continue;
    const lejos = 26 + azar(i * 7) * 74;
    const en = (v: number): Pt => [
      o[0] + lejos * v,
      o[1] - 34 * Math.sin(Math.PI * Math.min(1, v * 0.86)) + (suelo - o[1]) * v * v,
    ];
    if (q < 1) {
      for (let j = 4; j >= 0; j--) {
        const [x, y] = en(Math.max(0, q - j * 0.035));
        b.rect(
          Math.round(x),
          Math.round(y),
          j < 2 ? 2 : 1,
          j < 2 ? 2 : 1,
          BRASA[3 - Math.min(3, j)]!,
        );
      }
    } else {
      const [x] = en(1);
      const h = Math.round(9 * Math.max(0, 1.5 - q) + 2);
      for (let j = 0; j < h; j++)
        b.rect(
          Math.round(x) - 1 + (j % 2),
          suelo - j,
          j > h * 0.6 ? 1 : 3,
          1,
          BRASA[Math.min(3, j)]!,
        );
    }
  }
}

/** Pellas de barro que vuelan en parábola y se aplastan. */
function pellas(b: PixelBuffer, o: Pt, suelo: number, u: number): void {
  for (let i = 0; i < 6; i++) {
    const q = u * 1.25 - i * 0.05;
    if (q <= 0) continue;
    const lejos = 20 + i * 8;
    if (q < 1) {
      const x = o[0] + lejos * q;
      const y =
        o[1] -
        (20 + (i % 3) * 7) * Math.sin(Math.PI * Math.min(1, q * 0.9)) +
        (suelo - o[1]) * q * q;
      // Cada pella, tres grumos pegados y un reguero de gotas.
      const grumos = [0, 1, 2].map((j): [number, number, number] => [
        x + (azar(i * 5 + j) - 0.5) * 5,
        y + (azar(i * 9 + j) - 0.5) * 4,
        1.6 + azar(i * 3 + j) * 1.4,
      ]);
      for (const [gx, gy, r] of grumos) b.ellipse(gx, gy, r + 1, r + 1, () => '#1c120c');
      for (const [gx, gy, r] of grumos)
        b.ellipse(gx, gy, r, r, (X, Y) => BARRO[X + Y < gx + gy - r * 0.5 ? 2 : 1]!);
      b.set(grumos[0]![0] - 1, grumos[0]![1] - 1, BARRO[3]!);
      for (let j = 1; j < 4; j++) b.set(x - 2 - j * 2.4, y + j * 1.2 - 1 + (i % 2), BARRO[j % 2]!);
    } else if (q < 1.6)
      salta(b, [o[0] + lejos, suelo], (q - 1) * 1.4 + 0.12, BARRO, {
        n: 7,
        lejos: 8,
        alto: 9,
        semilla: i,
      });
  }
}

/**
 * Los dos jabalíes grandes: el de ceniza, con brasas; el Viejo Jabalí, con barro y piedra. Pisotón,
 * colmillada de abajo arriba y una sacudida que riega el suelo.
 */
function jabali(key: 'jabali_ceniza' | 'bosque_2'): FoeArt {
  const arde = key === 'jabali_ceniza';
  const B = new Hoja(key, 14, 54, 26);
  const suelta: Rampa = arde ? BRASA : BARRO;
  const nube: Rampa = arde ? CARBON : TIERRA;
  const pies: Pt = [40, 52];
  const puas: readonly [number, number, number][] = [
    [0, 18, -0.15],
    [12, 27, 0.1],
    [24, 20, 0.2],
    [35, 13, 0.3],
  ];
  const [fx] = B.p(66, 0);
  const pisa = (u: number, alza: number) => (b: PixelBuffer) => {
    estacas(
      b,
      puas.map(([x, h, l]) => [fx + 14 + x, h * alza, l]),
      B.suelo + 1,
      1,
      arde
        ? ['#3a1410', '#7a2410', '#c84818', '#f08a28']
        : ['#3c3430', '#5c5048', '#8a7a68', '#b4a48c'],
      0.26,
    );
    onda(b, fx, B.suelo, u, 44, nube, [-1, 1], 9);
  };
  return B.con([
    {
      que: 'Pisotón',
      windup: [
        B.toma(B.c(12)),
        B.toma(B.c(11), { x: -8 }),
        B.toma(B.c(15), { x: -6 }),
        B.toma(B.c(15).gira([40, 50], -0.12), { x: -8 }),
      ],
      strike: [
        B.toma(B.c(16).estira(pies, 1.03, 0.94), {
          x: 22,
          detras: pisa(0.2, 0.6),
          delante: (b) =>
            salta(b, [fx + 12, B.suelo - 2], 0.3, suelta, { n: 14, lejos: 26, alto: 26 }),
        }),
        B.toma(B.c(16), {
          x: 22,
          detras: pisa(0.45, 1),
          delante: (b) =>
            salta(b, [fx + 12, B.suelo - 2], 0.6, suelta, { n: 14, lejos: 30, alto: 30 }),
        }),
        B.toma(B.c(17), { x: 20, detras: pisa(0.75, 0.9) }),
        B.toma(B.c(0), { x: 8, detras: pisa(0.95, 0.45) }),
      ],
    },
    {
      que: 'Colmillada',
      windup: [
        B.toma(B.c(17), { x: 14 }),
        B.toma(B.c(17).estira(pies, 1.05, 0.9), { x: 8 }),
        B.toma(B.c(17).estira(pies, 1.07, 0.84), { x: 4 }),
      ],
      strike: [
        B.toma(B.c(12).gira([30, 52], -0.1), {
          x: 14,
          delante: (b) => tajo(b, B.p(70, 24), 30, 8, 1.5, -0.35, arde ? BRASA : MARFIL),
        }),
        B.toma(B.c(8), {
          x: 16,
          delante: (b) => {
            tajo(b, B.p(72, 20), 33, 9, 1.2, -1.45, arde ? BRASA : MARFIL);
            salta(b, B.p(92, 40), 0.4, suelta, { n: 9, lejos: 14, alto: 20 });
          },
        }),
        B.toma(B.c(8), {
          x: 14,
          delante: (b) => tajo(b, B.p(72, 20), 34, 8, 0.6, -1.7, arde ? BRASA : MARFIL, 0.6),
        }),
        B.toma(B.c(9), { x: 16 }),
      ],
    },
    arde
      ? {
          // Se sacude y el lomo suelta una lluvia de brasas que cae por delante.
          que: 'Lluvia de brasas',
          windup: [0, 1, 2, 3].map((i) =>
            B.toma(B.c(5).inclina(52, i % 2 ? 0.03 : -0.03), {
              x: -6,
              delante: (b) =>
                salta(b, B.p(54, 12), 0.15 + i * 0.05, BRASA, {
                  n: 4 + i * 4,
                  lejos: 30,
                  alto: 14,
                }),
            }),
          ),
          strike: [0, 1, 2, 3, 4].map((i) =>
            B.toma(B.c(i < 4 ? 14 : 0).inclina(52, i < 4 ? (i % 2 ? 0.08 : -0.08) : 0), {
              x: 2,
              delante: (b) => lluvia(b, B.p(44, 8), B.suelo, i / 4),
            }),
          ),
        }
      : {
          // Hoza y lanza el barro con el hocico.
          que: 'Barro',
          windup: [
            B.toma(B.c(16), { x: 16 }),
            B.toma(B.c(16).estira(pies, 1.03, 0.94), { x: 20 }),
            B.toma(B.c(17).estira(pies, 1.04, 0.9), {
              x: 16,
              delante: (b) => salta(b, B.p(76, 50), 0.3, BARRO, { n: 8, lejos: 9, alto: 10 }),
            }),
          ],
          strike: [0, 1, 2, 3, 4].map((i) =>
            B.toma(B.c([12, 11, 11, 12, 0][i]!), {
              x: [14, 4, 2, 6, 4][i],
              delante: (b) => pellas(b, B.p(82, 40), B.suelo, 0.12 + i * 0.22),
            }),
          ),
        },
  ]);
}

const HIELO: Rampa = ['#3c6ca4', '#7cb4dc', '#c0e4f8', '#ffffff'];
const LLAMA: Rampa = ['#8a2410', '#dc5c1c', '#f8a838', '#fff0a8'];

/**
 * La Sierpe Blanca y la Dragona de Ceniza, que son el mismo dragón: vendaval con las alas, coletazo
 * dando media vuelta y picado desde el aire.
 */
function dragon(key: 'sierra' | 'ruinas'): FoeArt {
  const arde = key === 'ruinas';
  const B = new Hoja(key, 26, 66, 30);
  const c: Rampa = arde ? LLAMA : HIELO;
  const pincho: Rampa = arde
    ? ['#2a1a1a', '#7a2410', '#dc5c1c', '#f8b848']
    : ['#2c5488', '#6ca4d4', '#b0dcf4', '#f4fcff'];
  const pies: Pt = [45, 68];
  // El ala del 18 y el 8: la que se ve, desde el hombro.
  const ala = por(hasta([43, 42], [34, 34]), hasta([0, 52], [0, 42]));
  const viento = (u: number, t: number) => (b: PixelBuffer) =>
    rafaga(b, B.p(50, 46), 0.06, 96, u, t, c, 0.42, 90);
  // La cola, en los de media vuelta (antes de darla): nace en (22, 52) y sube hacia atrás.
  const cola = (v: readonly Pt[]) => por(hasta([33, 48], [22, 44]), dentro(v, 3));
  const colas: Readonly<Record<number, ReturnType<typeof cola>>> = {
    20: cola([
      [8, 14],
      [26, 14],
      [29, 34],
      [38, 40],
      [38, 62],
      [16, 58],
      [6, 42],
    ]),
    21: cola([
      [4, 20],
      [19, 23],
      [24, 36],
      [36, 42],
      [36, 62],
      [14, 58],
      [4, 42],
    ]),
  };
  /** De espaldas: la cola queda hacia el héroe. */
  const vuelto = (i: number, a = 0) => (a ? B.c(i).gira([30, 46], a, colas[i]) : B.c(i)).espejo(45);
  return B.con([
    {
      que: 'Vendaval',
      windup: [
        B.toma(B.c(18)),
        B.toma(B.c(19).lleva([0, 2])),
        B.toma(B.c(19).gira([45, 60], -0.1), { x: -4 }),
        B.toma(B.c(19).gira([45, 60], -0.14), { x: -6 }),
      ],
      strike: [0, 1, 2, 3, 4, 5].map((i) =>
        B.toma(
          i % 2
            ? B.c(18).gira([43, 42], 0.5, ala)
            : B.c(18).gira([43, 42], -0.75, ala).inclina(68, 0.05),
          { x: i % 2 ? 2 : 6, delante: viento([0.45, 0.75, 1, 1, 1, 0.8][i]!, i * 0.23) },
        ),
      ),
    },
    {
      que: 'Coletazo',
      windup: [
        B.toma(B.c(28)),
        B.toma(vuelto(21), { x: 2 }),
        B.toma(vuelto(20), { x: 0 }),
        B.toma(vuelto(20, 0.25), { x: -4 }),
      ],
      strike: [
        B.toma(vuelto(20, -0.5), {
          x: 10,
          delante: (b) => tajo(b, B.p(72, 44), 44, 10, -1.5, -0.1, c),
        }),
        B.toma(vuelto(21, -1.25), {
          x: 16,
          detras: (b) => onda(b, B.p(106, 0)[0], B.suelo, 0.25, 30, arde ? CARBON : HIELO),
          delante: (b) => {
            tajo(b, B.p(72, 44), 45, 11, -1.2, 0.75, c);
            salta(b, [B.p(108, 0)[0], B.suelo - 2], 0.35, c, { n: 14, lejos: 22, alto: 24 });
          },
        }),
        B.toma(vuelto(21, -1.3), {
          x: 16,
          detras: (b) => onda(b, B.p(106, 0)[0], B.suelo, 0.6, 34, arde ? CARBON : HIELO),
          delante: (b) => tajo(b, B.p(72, 44), 45, 9, -0.6, 0.85, c, 0.7),
        }),
        B.toma(vuelto(21, -0.4), { x: 8 }),
        B.toma(B.c(28), { x: 4 }),
      ],
    },
    {
      que: 'Picado',
      windup: [
        B.toma(B.c(18).estira(pies, 1.05, 0.88)),
        B.toma(B.c(19), { y: -4, detras: (b) => sombra(b, B.p(46, 0)[0], B.suelo, 22) }),
        B.toma(B.c(18).gira([43, 42], 0.4, ala), {
          y: -16,
          x: 4,
          detras: (b) => sombra(b, B.p(50, 0)[0], B.suelo, 19),
        }),
        B.toma(B.c(19), { y: -26, x: 10, detras: (b) => sombra(b, B.p(56, 0)[0], B.suelo, 16) }),
      ],
      strike: [
        B.toma(B.c(20).gira([48, 40], 0.3), {
          y: -18,
          x: 22,
          detras: (b) => {
            sombra(b, B.p(74, 0)[0], B.suelo, 20);
            rayas(b, B.p(40, 0)[0], 6, 50, 26, c, 3, 9);
          },
        }),
        B.toma(B.c(21), {
          x: 30,
          detras: (b) => {
            onda(b, B.p(96, 0)[0], B.suelo, 0.2, 40, arde ? CARBON : HIELO, [-1, 1], 9);
            estacas(
              b,
              [
                [B.p(104, 0)[0], 16, 0.2],
                [B.p(116, 0)[0], 12, 0.3],
              ],
              B.suelo + 1,
              1,
              pincho,
              0.24,
            );
          },
          delante: (b) =>
            salta(b, [B.p(98, 0)[0], B.suelo - 2], 0.3, c, { n: 18, lejos: 30, alto: 30 }),
        }),
        ...[0.55, 0.9].map((u, i) =>
          B.toma(B.c(21), {
            x: 30,
            detras: (b) => {
              onda(b, B.p(96, 0)[0], B.suelo, u, 44, arde ? CARBON : HIELO, [-1, 1], 9);
              estacas(
                b,
                [
                  [B.p(104, 0)[0], 30 - i * 8, 0.16],
                  [B.p(116, 0)[0], 22 - i * 7, 0.3],
                  [B.p(126, 0)[0], 14 - i * 5, 0.4],
                ],
                B.suelo + 1,
                1,
                pincho,
                0.24,
              );
            },
          }),
        ),
        B.toma(B.c(13), { x: 12 }),
      ],
    },
  ]);
}

/** Carámbanos que salen disparados de `o` en abanico, con la punta por delante. */
function agujas(b: PixelBuffer, o: Pt, u: number, largo: number, c: Rampa, n = 11): void {
  for (let i = 0; i < n; i++) {
    const a = -0.62 + (i / (n - 1)) * 0.95;
    const d = largo * (u * (0.75 + azar(i * 3) * 0.4));
    if (d < 4) continue;
    const l = 8 + azar(i * 5) * 5;
    const [x, y] = [
      o[0] + Math.cos(a) * d + (azar(i) - 0.5) * 8,
      o[1] + Math.sin(a) * d + d * d * 0.0016 + (azar(i * 9) - 0.5) * 6,
    ];
    const [ux, uy] = [Math.cos(a + d * 0.002), Math.sin(a + d * 0.002)];
    const [nx, ny] = [-uy, ux];
    for (let j = 0; j < l; j += 0.5) {
      const g = j < l * 0.3 ? (j / (l * 0.3)) * 1.4 : 1.4 * (1 - (j - l * 0.3) / (l * 0.7));
      for (const k of [-1, 0, 1]) {
        if (Math.abs(k) > g + 0.2) continue;
        b.set(x + ux * (j - l) + nx * k, y + uy * (j - l) + ny * k, c[k < 0 ? 3 : k ? 1 : 2]!);
      }
    }
    b.set(x, y, c[3]!);
  }
}

/** La Corona Blanca: púas del suelo, la melena que dispara carámbanos y un zarpazo. */
function corona(): FoeArt {
  const B = new Hoja('corona_blanca', 10, 72, 24);
  const pies: Pt = [62, 55];
  const FRIO: Rampa = ['#1f4a78', '#3c8cc4', '#a8dcf4', '#ffffff'];
  const puas = (u: number, alza: number) => (b: PixelBuffer) => {
    estacas(
      b,
      [
        [98, 17, 0.1],
        [110, 30, 0.14],
        [123, 36, 0.1],
        [136, 27, 0.2],
        [147, 17, 0.3],
      ].map(([x, h, l]) => [B.p(x!, 0)[0], h! * alza, l!] as const),
      B.suelo + 1,
      u,
      ['#1f4a78', '#3c8cc4', '#a8dcf4', '#f4fcff'],
      0.2,
    );
    if (u < 1 || alza < 1) return;
    salta(b, [B.p(120, 0)[0], B.suelo - 20], 0.4, FRIO, { n: 12, lejos: 30, alto: 18 });
  };
  const eriza = (u: number) => (b: PixelBuffer) => {
    for (let i = 0; i < 5 + u * 9; i++) {
      const [x, y] = B.p(84 + azar(i * 3 + u * 7) * 16, 14 + azar(i * 5 + u * 3) * 16);
      b.set(x, y, FRIO[3]!);
      if (i % 3) continue;
      for (const k of [-1, 1]) {
        b.set(x + k, y, FRIO[2]!);
        b.set(x, y + k, FRIO[2]!);
      }
    }
  };
  return B.con([
    {
      que: 'Púas de hielo',
      windup: [
        B.toma(B.c(13)),
        B.toma(B.c(11), { x: -3 }),
        B.toma(B.c(11).gira([62, 55], -0.06), { x: -5 }),
        B.toma(B.c(11).gira([62, 55], -0.1), { x: -7 }),
      ],
      strike: [
        B.toma(B.c(9).estira(pies, 1.04, 0.93), {
          x: 8,
          detras: (b) => onda(b, B.p(92, 0)[0], B.suelo, 0.2, 40, FRIO, [1], 8),
          delante: puas(0.45, 1),
        }),
        B.toma(B.c(9), { x: 8, delante: puas(0.8, 1) }),
        B.toma(B.c(9), { x: 7, delante: puas(1, 1) }),
        B.toma(B.c(12), { x: 4, delante: puas(1, 0.8) }),
        B.toma(B.c(1), { delante: puas(1, 0.4) }),
      ],
    },
    {
      que: 'Melena',
      windup: [
        B.toma(B.c(5)),
        B.toma(B.c(5).estira(pies, 1.03, 0.95), { x: -3, delante: eriza(0.2) }),
        B.toma(B.c(5).estira(pies, 1.05, 0.91), { x: -6, delante: eriza(0.6) }),
        B.toma(B.c(5).estira(pies, 1.06, 0.89), { x: -7, delante: eriza(1) }),
      ],
      strike: [0.18, 0.45, 0.75, 1.05].map((u, i) =>
        B.toma(i < 2 ? B.c(12).estira(pies, 1.02, 0.97) : B.c(12), {
          x: [6, 5, 3, 1][i],
          delante: (b) => agujas(b, B.p(90, 26), u, 88, FRIO, 13),
        }),
      ),
    },
    {
      que: 'Zarpazo',
      windup: [
        B.toma(B.c(13)),
        B.toma(B.c(6), { x: -4 }),
        B.toma(B.c(6).gira([60, 55], -0.12), { x: -7 }),
      ],
      strike: [
        B.toma(B.c(6).gira([60, 55], 0.14), {
          x: 12,
          delante: (b) => {
            for (const [i, r] of [34, 27, 20].entries())
              tajo(b, B.p(88 - i * 2, 30 + i), r, 5, -1.3, 0.9, FRIO);
          },
        }),
        B.toma(B.c(15), {
          x: 10,
          delante: (b) => {
            for (const [i, r] of [35, 28, 21].entries())
              tajo(b, B.p(86 - i * 2, 30 + i), r, 5, -0.9, 1.25, FRIO, 0.4);
            polvo(b, B.p(106, 0)[0], B.suelo, 0.3, 16, ['#5c84a8', '#94bcd8', '#d0e8f6'], {
              n: 6,
              r: 3,
            });
          },
        }),
        B.toma(B.c(9), { x: 8 }),
        B.toma(B.c(1), { x: 3 }),
      ],
    },
  ]);
}

/**
 * Un bloque arrancado del suelo: la cara de delante, las de los lados y el canto de arriba, cada una
 * con la luz de hacia dónde mira, y alguna grieta.
 */
function bloque(b: PixelBuffer, o: Pt, r: number, a: number, c: Rampa): void {
  const q = new PixelBuffer(b.w, b.h);
  const esquina = (i: number, k: number, x: number, y: number): Pt => {
    const g = a + ((i + (azar(i * 7 + 2) - 0.5) * 0.5) / 7) * Math.PI * 2;
    const d = r * k * (0.86 + azar(i * 5 + 3) * 0.3);
    return [o[0] + x + Math.cos(g) * d * 1.14, o[1] + y + Math.sin(g) * d * 0.9];
  };
  const fuera = Array.from({ length: 7 }, (_, i) => esquina(i, 1, 0, 0));
  const cara = Array.from({ length: 7 }, (_, i) => esquina(i, 0.58, r * 0.12, r * 0.14));
  fuera.forEach((p, i) => {
    const j = (i + 1) % 7;
    const m = [(p[0] + fuera[j]![0]) / 2 - o[0], (p[1] + fuera[j]![1]) / 2 - o[1]] as const;
    const l = Math.hypot(m[0], m[1]) || 1;
    const k = 0.5 + ((-m[0] * 0.5 - m[1] * 0.86) / l) * 0.46;
    q.poly([p, fuera[j]!, cara[j]!, cara[i]!], (x, y) => tono(c, k, x, y, 0.16));
  });
  q.poly(cara, (x, y) => tono(c, 0.56 - ((y - o[1]) / r) * 0.16, x, y, 0.2));
  q.line(cara[1]![0], cara[1]![1], o[0] + r * 0.1, o[1] + r * 0.2, c[0]!);
  q.line(o[0] + r * 0.1, o[1] + r * 0.2, cara[4]![0], cara[4]![1], c[0]!);
  b.blit(q.outlined(() => '#14121c').crop(1, 1, b.w, b.h), 0, 0);
}

/** El Gigante de las Nieves y el Viejo Gólem: pisotón, barrido a ras de suelo y un peñasco. */
function gigante(key: 'guardian_nieves' | 'viejo_golem'): FoeArt {
  const nieve = key === 'guardian_nieves';
  const B = new Hoja(key, 22, 94, 30);
  const c: Rampa = nieve ? HIELO : ['#4c443c', '#7c7264', '#aca08c', '#dcd2bc'];
  const roca: Rampa = nieve
    ? ['#3a6a9c', '#6ca4cc', '#a8d4ec', '#e8f8ff']
    : ['#3c3630', '#665c50', '#948876', '#c4b8a2'];
  const pies: Pt = [32, 47];
  const suelta = (x: number, u: number) => (b: PixelBuffer) => {
    salta(b, [x, B.suelo - 3], u, roca, { n: 16, lejos: 28, alto: 30, tam: 2 });
    polvo(b, x, B.suelo, u, 26, c, { n: 9, r: 5 });
  };
  const [pisa] = B.p(50, 0);
  const puas = (u: number, k: number) => (b: PixelBuffer) => {
    onda(b, pisa, B.suelo, u, 60, c, [-1, 1], 10);
    estacas(
      b,
      [
        [pisa + 16, 22 * k, 0.1],
        [pisa + 30, 32 * k, 0.15],
        [pisa + 45, 22 * k, 0.25],
        [pisa + 57, 13 * k, 0.35],
      ],
      B.suelo + 1,
      1,
      roca,
      0.24,
    );
  };
  // Sin garrote, con las manos libres; y el garrote, tirado a su lado mientras coge el bloque.
  const pardo = (q: number) => (q & 255) > ((q >> 16) & 255) + 4;
  const coge = B.filtra(4, (x, y, q) => !(y > 35 && (x >= 36 || (x >= 32 && pardo(q)))));
  const alza = B.filtra(2, (x, y) => !(y < 11 && (x < 29 || x > 46)) && !(y < 6));
  const garrote = B.filtra(4, (x, y) => y > 35 && x >= 33);
  const tirado = (b: PixelBuffer) => B.pon(b, garrote, -58, 0);
  /** El barrido: el arco, aplastado para que se vea pasar a ras de suelo. */
  const barre = (a0: number, a1: number, u: number) => (b: PixelBuffer) => {
    const q = new PixelBuffer(b.w, b.h * 3);
    const [x, y] = B.p(34, 0);
    tajo(
      q,
      [x, b.h],
      58,
      17,
      a0,
      a1,
      nieve ? HIELO : ['#6a5c50', '#a8987e', '#dccfb4', '#ffffff'],
      u,
    );
    void y;
    for (let j = 0; j < b.h; j++)
      for (let i = 0; i < b.w; i++) {
        const p = q.get(i, Math.round(b.h + (j - (B.suelo - 14)) * 3.4));
        if (alpha(p)) b.data[j * b.w + i] = p;
      }
  };
  return B.con([
    {
      que: 'Pisotón',
      windup: [
        B.toma(B.c(1)),
        B.toma(B.c(7).gira(pies, 0.06), { x: -2 }),
        B.toma(B.c(7), { x: -4, y: -1 }),
        B.toma(B.c(7).gira(pies, -0.07), { x: -6, y: -2 }),
      ],
      strike: [
        B.toma(B.c(12).estira(pies, 1.07, 0.9), {
          x: 8,
          detras: puas(0.15, 0.55),
          delante: suelta(pisa + 8, 0.25),
        }),
        B.toma(B.c(12).estira(pies, 1.03, 0.95), {
          x: 8,
          detras: puas(0.4, 1),
          delante: suelta(pisa + 14, 0.5),
        }),
        B.toma(B.c(12), { x: 7, detras: puas(0.7, 0.9) }),
        B.toma(B.c(0), { x: 3, detras: puas(0.95, 0.45) }),
      ],
    },
    {
      que: 'Barrido',
      windup: [
        B.toma(B.c(9), { x: -6 }),
        B.toma(B.c(9).gira([32, 46], -0.07), { x: -10 }),
        B.toma(B.c(9).gira([32, 46], -0.12), { x: -13 }),
      ],
      strike: [
        B.toma(B.c(9).gira([32, 46], 0.05), { x: -2, delante: barre(2.9, 1.5, 0) }),
        B.toma(B.c(4), { x: 8, delante: barre(2.6, 0.1, 0) }),
        B.toma(B.c(5), {
          x: 9,
          delante: (b) => {
            barre(1.6, -0.5, 0.6)(b);
            polvo(b, B.p(64, 0)[0], B.suelo, 0.35, 26, c, { dir: 1, n: 8, r: 5 });
          },
        }),
        B.toma(B.c(1), { x: 4 }),
      ],
    },
    {
      que: 'Peñasco',
      windup: [
        B.toma(coge, {
          x: 2,
          detras: tirado,
          delante: (b) => bloque(b, [B.p(48, 0)[0], B.suelo - 2], 13, 0.3, roca),
        }),
        B.toma(coge.estira(pies, 0.98, 1.05), {
          x: 1,
          detras: tirado,
          delante: (b) => {
            bloque(b, [B.p(47, 0)[0], B.suelo - 11], 14, 0.1, roca);
            salta(b, [B.p(47, 0)[0], B.suelo - 2], 0.3, roca, { n: 9, lejos: 16, alto: 12 });
          },
        }),
        B.toma(alza, {
          x: -2,
          detras: tirado,
          delante: (b) => bloque(b, B.p(37, -3), 15, 0, roca),
        }),
        B.toma(alza.gira(pies, -0.1), {
          x: -5,
          detras: tirado,
          delante: (b) => bloque(b, B.p(31, -3), 15, -0.1, roca),
        }),
      ],
      strike: [
        B.toma(alza.gira(pies, 0.2), {
          x: 6,
          detras: tirado,
          delante: (b) => bloque(b, B.p(62, 2), 15, 0.4, roca),
        }),
        B.toma(coge, {
          x: 8,
          detras: tirado,
          delante: (b) => {
            rayas(b, B.p(74, 0)[0], 26, 50, 22, c, 2, 6);
            bloque(b, B.p(84, 18), 15, 1, roca);
          },
        }),
        B.toma(coge, {
          x: 7,
          detras: (b) => {
            tirado(b);
            onda(b, B.p(98, 0)[0], B.suelo, 0.25, 26, c, [-1, 1], 9);
          },
          delante: (b) => {
            bloque(b, [B.p(98, 0)[0], B.suelo - 9], 15, 1.7, roca);
            suelta(B.p(98, 0)[0], 0.25)(b);
          },
        }),
        B.toma(coge, {
          x: 5,
          detras: tirado,
          delante: (b) => {
            for (const [x, r] of [
              [88, 6],
              [98, 8],
              [107, 5],
            ] as const)
              bloque(b, [B.p(x, 0)[0], B.suelo - r * 0.5], r, x, roca);
            suelta(B.p(98, 0)[0], 0.6)(b);
          },
        }),
        B.toma(B.c(1), { x: 2, delante: suelta(B.p(98, 0)[0], 0.85) }),
      ],
    },
  ]);
}

const AGUA: Rampa = ['#12303c', '#1f5560', '#3f8a8a', '#8cc8bc', '#e4f8ec'];
const CIENO: Rampa = ['#24401c', '#3f6e28', '#6ea83a', '#b4dc6a', '#eefcb8'];

/** El Ahogado Colosal: una ola con el garrote, el garrote por los aires y un vómito de ciénaga. */
function colosal(): FoeArt {
  const B = new Hoja('ahogado_colosal', 4, 52, 22);
  const pies: Pt = [46, 62];
  const garrote = B.suelto(15, 62, 10);
  /** El garrote girando: su centro, en el lienzo, y la vuelta que lleva. */
  const vuela = (x: number, y: number, a: number) => (b: PixelBuffer) => {
    const [cx, cy] = B.p(69, 20);
    B.pon(b, garrote.gira([69, 20], a), x - cx, y - cy);
    tajo(b, [x, y], 21, 5, a + 0.4, a + 2.4, ['#4a3a34', '#8a6a58', '#d4b8a0'], 0.5);
    tajo(b, [x, y], 21, 5, a + 3.5, a + 5.5, ['#4a3a34', '#8a6a58', '#d4b8a0'], 0.5);
  };
  const [mx, my] = B.p(66, 29);
  const vomita = (u: number, t: number) => (b: PixelBuffer) => {
    chorro(b, [mx, my], 0.34, 88, u, t, CIENO, 0.15);
    if (u < 0.9) return;
    for (let i = 0; i < 9; i++) {
      const x = mx + 50 + i * 4.4 + azar(i + t) * 3;
      b.rect(Math.round(x), B.suelo - 1 - (i % 2), 4, 2 + (i % 2), CIENO[1 + (i % 3)]!);
    }
  };
  return B.con([
    {
      que: 'Ola',
      windup: [
        B.toma(B.c(5)),
        B.toma(B.c(6)),
        B.toma(B.c(6).gira(pies, -0.07), { x: -3 }),
        B.toma(B.c(6).gira(pies, -0.11), { x: -5 }),
      ],
      strike: [
        B.toma(B.c(8), {
          x: 4,
          delante: (b) => {
            tajo(b, B.p(58, 36), 52, 13, -1.9, 0.3, ['#6a5048', '#a88870', '#e4ccb4']);
            salta(b, [B.p(90, 0)[0], B.suelo - 2], 0.25, AGUA, { n: 16, lejos: 22, alto: 30 });
          },
        }),
        ...[0, 1, 2].map((i) =>
          B.toma(B.c(i < 2 ? 8 : 9), {
            x: 4 - i,
            delante: (b) =>
              ola(
                b,
                B.p([96, 110, 124][i]!, 0)[0],
                B.suelo,
                [34, 40, 34][i]!,
                46,
                i,
                AGUA,
                [0, 0, 0.35][i],
              ),
          }),
        ),
        B.toma(B.c(10), {
          delante: (b) => ola(b, B.p(132, 0)[0], B.suelo, 20, 44, 3, AGUA, 0.72),
        }),
      ],
    },
    {
      que: 'Garrote al vuelo',
      windup: [
        B.toma(B.c(5)),
        B.toma(B.c(5).gira(pies, -0.1), { x: -4 }),
        B.toma(B.c(6).gira(pies, -0.12), { x: -6 }),
      ],
      strike: [
        B.toma(B.c(13).gira(pies, 0.14), { x: 8, delante: vuela(B.p(84, 0)[0], B.H - 52, 0.4) }),
        B.toma(B.c(13).gira(pies, 0.1), { x: 9, delante: vuela(B.p(112, 0)[0], B.H - 42, 2.2) }),
        B.toma(B.c(13), { x: 7, delante: vuela(B.p(126, 0)[0], B.H - 32, 4.2) }),
        B.toma(B.c(13), { x: 5, delante: vuela(B.p(106, 0)[0], B.H - 44, 6.6) }),
        B.toma(B.c(13).gira(pies, -0.05), { x: 3, delante: vuela(B.p(82, 0)[0], B.H - 48, 8.6) }),
        B.toma(B.c(10)),
      ],
    },
    {
      que: 'Vómito',
      windup: [
        B.toma(B.c(0)),
        B.toma(B.c(11), { x: 4 }),
        B.toma(B.c(11).gira(pies, -0.05), {
          x: 2,
          delante: (b) => salta(b, B.p(40, 22), 0.2, CIENO, { n: 7, lejos: 9, alto: 8 }),
        }),
        B.toma(B.c(11).gira(pies, -0.09), {
          x: 0,
          delante: (b) => salta(b, B.p(38, 22), 0.35, CIENO, { n: 10, lejos: 12, alto: 11 }),
        }),
      ],
      strike: [
        B.toma(B.c(9).gira(pies, 0.05), { x: 2, delante: vomita(0.4, 0) }),
        B.toma(B.c(9).gira(pies, 0.07), { x: 3, delante: vomita(0.8, 1) }),
        B.toma(B.c(9).gira(pies, 0.05), { x: 2, delante: vomita(1, 2) }),
        B.toma(B.c(9).gira(pies, 0.07), { x: 3, delante: vomita(1, 3) }),
        B.toma(B.c(9), { x: 1, delante: vomita(1, 4) }),
      ],
    },
  ]);
}

/** Una cadena de eslabones entre dos puntos, que cuelga `cae` píxeles en medio. */
function cadena(b: PixelBuffer, a: Pt, z: Pt, cae: number, c: Rampa): void {
  const l = Math.hypot(z[0] - a[0], z[1] - a[1]);
  const n = Math.max(2, Math.round(l / 3));
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const [x, y] = [
      Math.round(a[0] + (z[0] - a[0]) * u),
      Math.round(a[1] + (z[1] - a[1]) * u + Math.sin(Math.PI * u) * cae),
    ];
    if (i % 2) b.rect(x - 1, y, 3, 1, c[1]!);
    else {
      b.rect(x - 1, y - 1, 3, 3, c[0]!);
      b.set(x, y, c[2]!);
    }
  }
}

/** El Rey Ahogado: lanza el ancla con su cadena, sube la marea y da molinetes. */
function rey(): FoeArt {
  const B = new Hoja('marismas_2', 8, 74, 24);
  const HIERRO: Rampa = ['#14141e', '#4a5266', '#8c98ae', '#d8e0ec'];
  const pies: Pt = [52, 60];
  // El ancla, aparte del brazo (fotograma 11).
  const ancla = B.filtra(11, (x, y) => x > 75 && y > 13 && y < 36);
  const manco = B.filtra(11, (x, y) => !(x > 75 && y > 13 && y < 36));
  const lanza = (x: number, y: number, cae: number) => (b: PixelBuffer) => {
    const m = B.p(74, 24);
    cadena(b, m, [m[0] + x, m[1] + y], cae, HIERRO);
    B.pon(b, ancla, x, y);
  };
  /** Columnas de agua que revientan del suelo, una detrás de otra. */
  const marea = (u: number) => (b: PixelBuffer) => {
    for (let i = 0; i < 4; i++) {
      const q = u * 1.9 - i * 0.28;
      if (q <= 0 || q >= 1.25) continue;
      const x = B.p(88 + i * 21, 0)[0];
      const h = (38 + (i % 2) * 14) * Math.sin(Math.PI * Math.min(1, q * 0.8 + 0.06));
      if (h < 3) continue;
      const g = 5 + (1 - q) * 2.5;
      // Un surtidor: ancho de pie, fino a media altura y con la copa abierta, que se vuelca.
      for (let j = 0; j < h + 4; j++) {
        const v = j / h;
        const copa = Math.max(0, 1 - ((v - 0.9) / 0.15) ** 2);
        const pie = Math.max(0, 1 - v * 5);
        const w =
          v > 1.02
            ? g * 1.1 * Math.sqrt(Math.max(0, 1 - ((v - 1.02) / 0.1) ** 2))
            : g *
              (0.7 +
                pie * 0.9 +
                copa * (0.45 + 0.35 * azar(j + i * 7)) +
                0.14 * Math.sin(j * 0.6 - u * 22 + i));
        for (let k = -Math.ceil(w); k <= w; k++) {
          if (Math.abs(k) > w) continue;
          if (bayer(Math.round(x + k), B.suelo - j) < q * 1.1 - 0.62 + v * 0.2) continue;
          const d = k / w;
          const espuma = copa > 0.25 && Math.abs(d) > 0.45 - v * 0.1 + azar(j * 3 + k) * 0.4;
          const veta = Math.sin(k * 1.7 + Math.sin(j * 0.45 - u * 24) * 1.3) > 0.55;
          b.set(
            x + k,
            B.suelo - j,
            AGUA[espuma || v > 1 ? 4 : d < -0.66 || veta ? 3 : d < 0.25 ? 2 : 1]!,
          );
        }
      }
      salta(b, [x, B.suelo - h], 0.2 + q * 0.5, AGUA.slice(2), {
        n: 20,
        lejos: 20,
        alto: 12,
        cae: 60,
        semilla: i * 9,
      });
    }
  };
  const gira =
    (a0: number, a1: number, u = 0) =>
    (b: PixelBuffer) => {
      const q = new PixelBuffer(b.w, b.h * 2);
      const [x, y] = B.p(54, 38);
      tajo(q, [x, b.h], 56, 15, a0, a1, HIERRO, u);
      for (let j = 0; j < b.h; j++)
        for (let i = 0; i < b.w; i++) {
          const p = q.get(i, Math.round(b.h + (j - y) * 2.6));
          if (alpha(p)) b.data[j * b.w + i] = p;
        }
    };
  return B.con([
    {
      que: 'Ancla lanzada',
      windup: [
        B.toma(B.c(5)),
        B.toma(B.c(6)),
        B.toma(B.c(6).gira(pies, -0.07), { x: -3 }),
        B.toma(B.c(6).gira(pies, -0.11), { x: -5 }),
      ],
      strike: [
        B.toma(manco, {
          x: 10,
          delante: (b) => {
            lanza(28, -4, 2)(b);
            rayas(b, 92, 30, 52, 20, HIERRO, 4, 5);
          },
        }),
        B.toma(manco, { x: 12, delante: lanza(58, 2, 4) }),
        B.toma(manco, {
          x: 12,
          delante: (b) => {
            lanza(66, 14, 8)(b);
            salta(b, [B.p(152, 0)[0], B.suelo - 12], 0.35, HIERRO, { n: 12, lejos: 16, alto: 18 });
          },
        }),
        B.toma(manco.gira(pies, -0.06), { x: 4, delante: lanza(34, 10, 6) }),
        B.toma(B.c(12), { x: 4 }),
      ],
    },
    {
      que: 'Marea',
      windup: [
        B.toma(B.c(5)),
        B.toma(B.c(6)),
        B.toma(B.c(6).estira(pies, 0.98, 1.04)),
        B.toma(B.c(6).estira(pies, 0.97, 1.06), { y: -1 }),
      ],
      strike: [0.16, 0.34, 0.55, 0.78, 0.98].map((u, i) =>
        B.toma(B.c(i < 4 ? 8 : 9), {
          x: 4,
          detras: marea(u),
          delante: i
            ? undefined
            : (b) => {
                onda(b, B.p(70, 0)[0], B.suelo, 0.25, 30, AGUA, [-1, 1], 8);
                salta(b, [B.p(70, 0)[0], B.suelo - 2], 0.3, AGUA, { n: 12, lejos: 18, alto: 18 });
              },
        }),
      ),
    },
    {
      que: 'Molinete',
      windup: [
        B.toma(B.c(5)),
        B.toma(B.c(5).gira(pies, -0.06), { x: -4 }),
        B.toma(B.c(5).gira(pies, -0.1), { x: -7 }),
      ],
      strike: [
        B.toma(B.c(7), { x: 2, detras: gira(-3.1, -0.9), delante: gira(0.05, 1.4) }),
        B.toma(B.c(7).espejo(56), { x: 10, detras: gira(-1.2, 0), delante: gira(1.4, 3.1) }),
        B.toma(B.c(7), { x: 20, detras: gira(-3, -0.4), delante: gira(0.05, 1.8) }),
        B.toma(B.c(7).espejo(56), { x: 28, detras: gira(-1.4, 0), delante: gira(1.2, 3.1) }),
        B.toma(B.c(7), { x: 34, delante: gira(-0.5, 1.6, 0.5) }),
        B.toma(B.c(13), { x: 18 }),
      ],
    },
  ]);
}

/**
 * Lo que brota del suelo y se enrosca (raíces, costillas): cada una `[x, alto, hacia dónde]`; `u`,
 * cuánto ha salido. `pua`, de qué color son las espinas, si las lleva.
 */
function brotan(
  b: PixelBuffer,
  l: readonly (readonly [number, number, number])[],
  suelo: number,
  u: number,
  r: Rampa,
  o: { g?: number; riza?: number; pua?: Rampa } = {},
): void {
  const { g = 4.6, riza = 2.9, pua } = o;
  l.forEach(([x, alto, lado], i) => {
    const q = Math.max(0, Math.min(1, u * 1.5 - i * (0.5 / l.length)));
    if (q < 0.1) return;
    const s = new Talla(b.w, b.h);
    const n = Math.max(3, Math.round(16 * q));
    const paso = (alto * 1.35) / 16;
    const pts: Pt[] = [[x, suelo + 2]];
    for (let j = 0; j < n; j++) {
      const a = -Math.PI / 2 + lado * (j / 15) ** 1.7 * riza - lado * 0.12;
      const p = pts[j]!;
      pts.push([p[0] + Math.cos(a) * paso, p[1] + Math.sin(a) * paso]);
    }
    if (pua)
      for (let j = 3; j < n - 1; j += 3) {
        const [p, z] = [pts[j]!, pts[j + 1]!];
        const k = (j % 2 ? 1 : -1) * (g * 0.5 + 3);
        const d = Math.hypot(z[0] - p[0], z[1] - p[1]) || 1;
        const [nx, ny] = [-(z[1] - p[1]) / d, (z[0] - p[0]) / d];
        s.trazo([p, [p[0] + nx * k, p[1] + ny * k - 1]], [1.9, 0.6], pua, { luz: 0.1 });
      }
    s.trazo(pts, (v) => g * (1 - v * 0.78) + 0.7, r, { luz: i % 2 ? -0.08 : 0.04 });
    b.blit(s.borra((_, y) => y > suelo + 1).revela(), 0, 0);
  });
}

const VERDE: Rampa = ['#1a3c2c', '#2f6e44', '#5aa050', '#a8d872', '#f0ffc0'];
const RAIZ: Rampa = ['#1e1210', '#3e251e', '#61392b', '#8a5a40', '#b4835c'];

/** La Reina del Juncal: raíces del suelo, un enjambre y fuegos fatuos. */
function juncal(): FoeArt {
  const B = new Hoja('marismas', 4, 76, 18);
  const pies: Pt = [52, 67];
  const brilla =
    (x: number, y: number, r: number, t = 0) =>
    (b: PixelBuffer) =>
      orbe(b, B.p(x, y), r, t, VERDE);
  const raices =
    (u: number, k = 1) =>
    (b: PixelBuffer) =>
      brotan(
        b,
        [
          [94, 34 * k, 1],
          [106, 46 * k, -0.9],
          [120, 52 * k, 1],
          [133, 42 * k, -1],
          [145, 30 * k, 1],
        ].map(([x, h, l]) => [B.p(x!, 0)[0], h!, l!] as const),
        B.suelo,
        u,
        RAIZ,
        { pua: VERDE },
      );
  const enjambre = (u: number, t: number) => (b: PixelBuffer) => {
    const [cx, cy] = B.p(88 + 48 * u, 27 + 6 * u);
    const ancho = 5 + 19 * Math.min(1, u * 1.3);
    for (let i = 0; i < 120; i++) {
      const a = azar(i * 3) * Math.PI * 2 + t * (i % 2 ? 1.3 : -1.1);
      const d = Math.sqrt(azar(i * 7)) * ancho;
      const x = Math.round(
        cx + Math.cos(a) * d * 1.25 - (azar(i * 5) > 0.7 ? 14 * (1 - u * 0.4) : 0),
      );
      const y = Math.round(cy + Math.sin(a) * d * 0.85 + Math.sin(t * 4 + i) * 1.5);
      b.rect(x, y, 2, 1, i % 5 ? '#14141c' : '#2c3a2a');
      b.set(x + (i % 2), y - 1, (i + Math.round(t * 2)) % 2 ? '#d4ecd8' : '#7ea894');
      if (i % 4 === 0) b.set(x + 2, y, VERDE[3]!);
    }
  };
  const fatuos = (u: number, t: number) => (b: PixelBuffer) => {
    for (let i = 2; i >= 0; i--) {
      const q = u * 1.3 - i * 0.2;
      if (q <= 0) continue;
      const en = (v: number) => B.p(96 + 50 * v, 26 + Math.sin(v * 6 + i * 2) * 9 + i * 4);
      if (q >= 1) {
        const [x, y] = en(1);
        ecos(b, [x - 6, y], 0, Math.min(1.1, q), 15, VERDE, 2, 3.1);
        salta(b, [x, y], q - 0.75, VERDE, { n: 12, lejos: 22, alto: 14, semilla: i * 11 });
        continue;
      }
      for (let j = 5; j > 0; j--) {
        const [x, y] = en(Math.max(0, q - j * 0.05));
        b.ellipse(x, y - j, 4.4 - j * 0.6, 4.4 - j * 0.6, (X, Y) =>
          bayer(X, Y) < j * 0.14 ? b.get(X, Y) : VERDE[j > 3 ? 1 : 2]!,
        );
      }
      orbe(b, en(q), 5, t + i, VERDE);
    }
  };
  return B.con([
    {
      que: 'Raíces',
      windup: [
        B.toma(B.c(6)),
        B.toma(B.c(7), { delante: brilla(44, 5, 4) }),
        B.toma(B.c(7).estira(pies, 0.99, 1.03), { delante: brilla(44, 3, 5.5, 1) }),
        B.toma(B.c(7).estira(pies, 0.98, 1.05), { delante: brilla(44, 2, 7, 2) }),
      ],
      strike: [
        B.toma(B.c(15).estira(pies, 1.03, 0.95), {
          x: 5,
          delante: (b) => {
            raices(0.3)(b);
            salta(b, [B.p(78, 0)[0], B.suelo - 2], 0.3, RAIZ, { n: 10, lejos: 14, alto: 14 });
          },
        }),
        B.toma(B.c(15).estira(pies, 1.02, 0.97), { x: 5, delante: raices(0.65) }),
        B.toma(B.c(15), { x: 4, delante: raices(1) }),
        B.toma(B.c(15), { x: 4, delante: raices(1, 0.97) }),
        B.toma(B.c(0), { x: 2, delante: raices(0.5) }),
      ],
    },
    {
      que: 'Enjambre',
      windup: [
        B.toma(B.c(6), { delante: enjambre(-0.1, 0) }),
        B.toma(B.c(6).gira(pies, -0.05), { x: -2, delante: enjambre(-0.06, 0.6) }),
        B.toma(B.c(6).gira(pies, -0.08), { x: -4, delante: enjambre(0, 1.2) }),
      ],
      strike: [0.15, 0.45, 0.78, 1, 1].map((u, i) =>
        B.toma(B.c(i < 4 ? 8 : 6), { x: [6, 7, 6, 4, 1][i], delante: enjambre(u, 1.8 + i * 0.7) }),
      ),
    },
    {
      que: 'Fuegos fatuos',
      windup: [
        B.toma(B.c(6), { delante: brilla(78, 12, 4) }),
        B.toma(B.c(7), { delante: brilla(44, 5, 5, 1) }),
        B.toma(B.c(7).gira(pies, -0.05), { x: -3, delante: brilla(41, 5, 6.5, 2) }),
      ],
      strike: [0.16, 0.42, 0.68, 0.9, 1.1].map((u, i) =>
        B.toma(B.c(i < 3 ? 8 : 9), { x: [6, 6, 5, 3, 1][i], delante: fatuos(u, i) }),
      ),
    },
  ]);
}

const HUESO: Rampa = ['#3a3444', '#6c6678', '#a8a2ac', '#dcd8d0', '#fbf7ea'];
const MAGIA: Rampa = ['#5c1c66', '#a8349c', '#e070cc', '#f8b8ec', '#ffffff'];

/** La Reina de la Cripta: una jaula de costillas, una calavera que muerde y una maldición. */
function reina(): FoeArt {
  const B = new Hoja('reina_cripta', 4, 72, 18);
  const pies: Pt = [46, 68];
  const brilla =
    (x: number, y: number, r: number, t = 0) =>
    (b: PixelBuffer) =>
      orbe(b, B.p(x, y), r, t, MAGIA);
  const jaula =
    (u: number, k = 1) =>
    (b: PixelBuffer) => {
      const c = B.p(122, 0)[0];
      brotan(
        b,
        [
          [c - 24, 50 * k, 0.9],
          [c + 24, 50 * k, -0.9],
          [c - 15, 42 * k, 0.9],
          [c + 15, 42 * k, -0.9],
        ],
        B.suelo,
        u,
        HUESO,
        { g: 5, riza: 1.95 },
      );
    };
  // Con el rayo de la hoja, no: aquí lo que sale es la calavera.
  const suelta = B.filtra(10, (x, y) => !(x > 73 && y > 12 && y < 46));
  const muerde = (u: number, t: number) => (b: PixelBuffer) => {
    const [x, y] = B.p(84 + 56 * u, 30 + Math.sin(u * 5) * 3);
    const s = new Talla(b.w, b.h);
    for (let i = 7; i >= 0; i--) {
      const [fx, fy] = [
        x - 4 - i * 5.4 * Math.min(1, u * 2 + 0.3),
        y + Math.sin(i * 1.1 - t * 2) * (1 + i * 0.5),
      ];
      const r = 11 - i * 1.15;
      b.ellipse(fx, fy, r, r * 0.86, (X, Y, d) =>
        bayer(X, Y) < i * 0.1 + d * 0.3 ? b.get(X, Y) : MAGIA[d < 0.4 ? 3 : d < 0.75 ? 2 : 1]!,
      );
    }
    calavera(s, (a, c) => [x + a, y + c - 2], 9, ['#7c3a80', '#c07cbc', '#ecc0e4', '#ffffff'], {
      boca: t % 2 ? 1 : 0.35,
    });
    b.blit(s.revela(), 0, 0);
  };
  const [cx] = B.p(124, 0);
  const maldice = (u: number, t: number) => (b: PixelBuffer) => {
    circulo(b, cx, B.suelo - 2, 24, t, MAGIA);
    if (u <= 0) return;
    haz(b, [cx, 2], [cx, B.suelo - 2], 15 * u, t, MAGIA);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + t;
      const y = B.suelo - 4 - ((azar(i * 3) + t * 0.27) % 1) * 62;
      b.rect(Math.round(cx + Math.cos(a) * 21), Math.round(y), 1, 4, MAGIA[2 + (i % 3)]!);
    }
  };
  return B.con([
    {
      que: 'Jaula de huesos',
      windup: [
        B.toma(B.c(6)),
        B.toma(B.c(7), { delante: brilla(67, 6, 4.5) }),
        B.toma(B.c(7).estira(pies, 0.99, 1.03), { delante: brilla(67, 4, 6, 1) }),
        B.toma(B.c(7).estira(pies, 0.98, 1.05), { delante: brilla(67, 3, 7.5, 2) }),
      ],
      strike: [
        B.toma(B.c(14).estira(pies, 1.03, 0.95), {
          x: 5,
          detras: jaula(0.3),
          delante: (b) => salta(b, [cx, B.suelo - 2], 0.3, HUESO, { n: 12, lejos: 26, alto: 14 }),
        }),
        B.toma(B.c(14).estira(pies, 1.02, 0.97), { x: 5, detras: jaula(0.65) }),
        B.toma(B.c(14), { x: 4, detras: jaula(1) }),
        B.toma(B.c(14), { x: 4, detras: jaula(1, 0.96) }),
        B.toma(B.c(0), { x: 2, detras: jaula(0.5) }),
      ],
    },
    {
      que: 'Calavera',
      windup: [
        B.toma(B.c(6), { delante: brilla(66, 15, 4.5) }),
        B.toma(B.c(7), { delante: brilla(67, 6, 6, 1) }),
        B.toma(B.c(7).gira(pies, -0.06), { x: -3, delante: brilla(64, 7, 8, 2) }),
      ],
      strike: [
        ...[0.05, 0.38, 0.72, 1].map((u, i) =>
          B.toma(suelta, { x: [5, 6, 5, 3][i], delante: muerde(u, i) }),
        ),
        B.toma(B.c(11), {
          x: 1,
          delante: (b) => {
            ecos(b, B.p(140, 30), 0, 0.9, 24, MAGIA, 3, 3.1);
            salta(b, B.p(140, 32), 0.45, MAGIA, { n: 22, lejos: 34, alto: 26 });
          },
        }),
      ],
    },
    {
      que: 'Maldición',
      windup: [
        B.toma(B.c(6), { detras: maldice(0, 0) }),
        B.toma(B.c(7), { detras: maldice(0, 0.8), delante: brilla(67, 6, 5) }),
        B.toma(B.c(7).estira(pies, 0.98, 1.04), {
          detras: maldice(0, 1.6),
          delante: brilla(67, 4, 7, 1),
        }),
      ],
      strike: [0.35, 0.8, 1, 0.9, 0.4].map((u, i) =>
        B.toma(B.c([11, 11, 14, 14, 0][i]!), {
          x: [4, 4, 3, 2, 0][i],
          detras: maldice(u, 2.4 + i * 0.8),
        }),
      ),
    },
  ]);
}

const una = (f: () => FoeArt) => {
  let a: FoeArt | undefined;
  return () => (a ??= f());
};

/** Los guardianes del juego con sus ataques de más, por su clave (`data/rivales.ts`). */
export const GUARDIANES_JUEGO: Readonly<Record<string, () => FoeArt>> = {
  bosque_2: una(() => jabali('bosque_2')),
  bosque: una(colmillo),
  jabali_ceniza: una(() => jabali('jabali_ceniza')),
  sierra: una(() => dragon('sierra')),
  guardian_nieves: una(() => gigante('guardian_nieves')),
  corona_blanca: una(corona),
  ahogado_colosal: una(colosal),
  marismas_2: una(rey),
  marismas: una(juncal),
  ruinas: una(() => dragon('ruinas')),
  reina_cripta: una(reina),
  viejo_golem: una(() => gigante('viejo_golem')),
};
