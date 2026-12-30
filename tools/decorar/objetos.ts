/**
 * Los objetos del prototipo de decorar (docs/propuesta-decoracion.md): su dibujo, dónde van y de dónde
 * saldrían. Aún no están en el juego: los usa la página de `tools/decorar`.
 */
import { P } from '../../src/art/palette';
import { PixelBuffer } from '../../src/art/pixel';
import * as Prop from '../../src/world/props';
import type { Glow } from '../../src/world/rooms/salas/kit';

/** Los cuatro sitios de una sala; la alfombra, tumbada en el suelo. */
export type Sitio = 'pared' | 'techo' | 'fondo' | 'delante' | 'alfombra';

export interface Objeto {
  nombre: string;
  sitio: Sitio;
  /** De dónde sale: su precio o lo que hay que hacer. */
  de: string;
  dibujo: () => PixelBuffer;
  luz?: Glow;
  /** Se ve igual del derecho que del revés: no se ofrece girarlo. */
  simetrico?: boolean;
}

const { piece } = Prop;

/** Marco dorado con lo que se pinte dentro. */
function cuadro(w: number, h: number, dentro: (b: PixelBuffer) => void): PixelBuffer {
  return piece(w, h, (b) => {
    b.rect(0, 0, w, h, P.amber);
    b.hline(0, 0, w, P.gold);
    b.vline(0, 0, h, P.gold);
    b.rect(2, 2, w - 4, h - 4, P.rust);
    for (const [x, y] of [
      [0, 0],
      [w - 2, 0],
      [0, h - 2],
      [w - 2, h - 2],
    ] as const) {
      b.rect(x, y, 2, 2, P.gold);
      b.set(x, y, P.lemon);
    }
    const c = new PixelBuffer(w - 6, h - 6);
    dentro(c);
    b.blit(c, 3, 3);
  });
}

const paisaje = () =>
  cuadro(30, 21, (b) => {
    b.rect(0, 0, 24, 6, P.sky);
    b.rect(0, 5, 24, 3, P.mist);
    b.ellipse(18, 3, 2, 2, P.lemon);
    b.hline(3, 2, 5, P.white);
    b.hline(5, 1, 3, P.white);
    b.poly(
      [
        [0, 10],
        [6, 3],
        [12, 10],
      ],
      P.steel,
    );
    b.poly(
      [
        [8, 10],
        [15, 4],
        [23, 10],
      ],
      P.slate,
    );
    b.hline(5, 4, 3, P.white);
    b.hline(14, 5, 3, P.white);
    b.set(6, 3, P.white);
    b.rect(0, 9, 24, 6, P.leaf);
    b.rect(0, 12, 24, 3, P.forest);
    for (const x of [2, 5, 19, 21]) {
      b.vline(x, 7, 3, P.deep);
      b.hline(x - 1, 9, 3, P.deep);
    }
    // El río, que baja hacia quien mira.
    b.hline(11, 9, 2, P.cyan);
    b.hline(10, 10, 3, P.sky);
    b.hline(11, 11, 4, P.sky);
    b.hline(10, 12, 6, P.sky);
    b.hline(8, 13, 7, P.ocean);
    b.hline(6, 14, 9, P.ocean);
  });

const retrato = () =>
  cuadro(20, 25, (b) => {
    b.rect(0, 0, 14, 19, P.deep);
    b.rect(2, 2, 10, 13, P.forest);
    // El fundador: barba blanca, sombrero de ala y la jarra en alto.
    b.rect(1, 14, 12, 5, P.wine);
    b.rect(5, 14, 4, 5, P.red);
    b.rect(4, 5, 6, 6, P.skin);
    b.vline(4, 6, 5, P.skinS);
    b.set(5, 7, P.black);
    b.set(8, 7, P.black);
    b.rect(4, 9, 6, 5, P.white);
    b.hline(5, 14, 4, P.mist);
    b.hline(6, 10, 2, P.brick);
    b.hline(2, 4, 10, P.bark);
    b.rect(4, 1, 6, 3, P.umber);
    b.hline(4, 3, 6, P.gold);
    b.rect(10, 11, 3, 4, P.gold);
    b.hline(10, 10, 3, P.white);
    b.set(13, 12, P.amber);
  });

const espejo = () =>
  piece(17, 25, (b) => {
    b.ellipse(8, 13, 8.4, 11, P.amber);
    b.ellipse(8, 12.5, 7.6, 10.4, P.gold);
    b.ellipse(8, 13, 5.8, 8.6, P.steel);
    b.ellipse(8, 13, 5, 7.8, P.fog);
    for (let k = 0; k < 7; k++) {
      b.set(5 + k, 14 - k, P.white);
      b.set(6 + k, 15 - k, P.mist);
      b.set(6 + Math.min(k, 4), 19 - k, P.mist);
    }
    // La concha de arriba.
    b.rect(6, 0, 5, 3, P.gold);
    b.hline(7, 0, 3, P.lemon);
    b.set(8, 1, P.brick);
    b.set(4, 3, P.lemon);
    b.set(12, 3, P.lemon);
  });

const reloj = () =>
  piece(13, 34, (b) => {
    b.poly(
      [
        [0, 5],
        [6, 0],
        [13, 5],
      ],
      P.rust,
    );
    b.rect(1, 4, 11, 27, P.umber);
    b.vline(1, 4, 27, P.oak);
    b.vline(11, 4, 27, P.bark);
    b.ellipse(6, 10, 4.5, 4.5, P.gold);
    b.ellipse(6, 10, 3.6, 3.6, P.white);
    b.vline(6, 8, 3, P.black);
    b.hline(6, 10, 3, P.black);
    b.rect(3, 17, 7, 12, P.ebony);
    b.vline(6, 17, 7, P.amber);
    b.ellipse(6, 25, 2, 2, P.gold);
    b.set(5, 24, P.lemon);
    b.hline(0, 31, 13, P.rust);
    b.hline(2, 32, 9, P.bark);
  });

const jarras = () =>
  piece(32, 15, (b) => {
    const tonos = [P.mist, P.amber, P.sky, P.leaf, P.mist];
    tonos.forEach((c, i) => {
      const x = 2 + i * 6;
      b.rect(x, 4, 4, 6, c);
      b.vline(x, 4, 6, P.white);
      b.set(x + 4, 5, c);
      b.set(x + 4, 8, c);
      b.hline(x, 3, 4, i % 2 ? P.lemon : P.white);
      b.hline(x, 9, 4, P.steel);
    });
    b.rect(0, 10, 32, 2, P.oak);
    b.hline(0, 10, 32, P.clay);
    b.rect(3, 12, 2, 3, P.umber);
    b.rect(27, 12, 2, 3, P.umber);
  });

/** Los dos escudos, el de casa y el del amigo, en un paño largo. */
const tapiz = () =>
  piece(24, 34, (b) => {
    b.hline(0, 1, 24, P.oak);
    b.hline(0, 0, 24, P.clay);
    b.rect(2, 2, 20, 26, P.wine);
    b.vline(2, 2, 26, P.gold);
    b.vline(21, 2, 26, P.gold);
    for (let i = 0; i < 5; i++) b.vline(2 + i, 28, 1 + i, P.wine);
    for (let i = 0; i < 10; i++) {
      b.vline(2 + i, 28, Math.max(0, 5 - Math.abs(i - 4.5)) | 0, P.wine);
      b.vline(12 + i, 28, Math.max(0, 5 - Math.abs(i - 4.5)) | 0, P.wine);
    }
    const escudo = (x: number, y: number, a: string, c: string) => {
      b.rect(x, y, 8, 7, P.gold);
      b.rect(x + 1, y + 1, 6, 6, a);
      b.rect(x + 1, y + 7, 6, 1, P.gold);
      b.rect(x + 2, y + 7, 4, 1, a);
      b.rect(x + 2, y + 8, 4, 1, P.gold);
      b.rect(x + 3, y + 3, 2, 3, c);
      b.hline(x + 2, y + 4, 4, c);
    };
    escudo(4, 6, P.ocean, P.lemon);
    escudo(12, 14, P.forest, P.white);
    b.rect(5, 18, 4, 1, P.gold);
    b.rect(15, 9, 4, 1, P.gold);
  });

/** La cabeza del dragón, de una revancha. */
const trofeo = () =>
  piece(28, 29, (b) => {
    b.ellipse(13.5, 17, 11, 11.5, P.umber);
    b.ellipse(13.5, 16.5, 9.6, 10, P.oak);
    for (const s of [-1, 1]) {
      const m = (x: number) => Math.round(13.5 + s * x - 0.5);
      // Los cuernos, hacia atrás, y las aletas de las mejillas.
      b.line(m(3), 7, m(8), 0, P.sand);
      b.line(m(4), 7, m(9), 1, P.tan);
      b.line(m(4), 8, m(9), 2, P.clay);
      b.poly(
        [
          [m(5), 9],
          [m(13), 6],
          [m(11), 11],
          [m(13), 14],
          [m(6), 15],
        ],
        P.orange,
      );
      b.line(m(6), 11, m(12), 8, P.brick);
      b.line(m(6), 13, m(12), 14, P.brick);
    }
    b.poly(
      [
        [8, 8],
        [13.5, 5],
        [20, 8],
        [20, 13],
        [17, 18],
        [17, 24],
        [11, 24],
        [11, 18],
        [8, 13],
      ],
      P.leaf,
    );
    b.vline(13, 6, 14, P.lime);
    b.vline(14, 6, 14, P.lime);
    b.vline(11, 18, 6, P.forest);
    b.vline(16, 18, 6, P.forest);
    b.line(9, 9, 12, 11, P.deep);
    b.line(18, 9, 15, 11, P.deep);
    b.rect(9, 11, 3, 2, P.lemon);
    b.rect(16, 11, 3, 2, P.lemon);
    b.vline(10, 11, 2, P.black);
    b.vline(17, 11, 2, P.black);
    b.set(12, 21, P.black);
    b.set(15, 21, P.black);
    b.hline(11, 24, 7, P.deep);
    for (const x of [11, 13, 15, 17]) b.set(x, 25, P.white);
    b.rect(10, 27, 8, 2, P.gold);
  });

const escudo = () =>
  piece(20, 23, (b) => {
    b.line(0, 2, 19, 21, P.mist);
    b.line(1, 2, 20, 21, P.steel);
    b.line(19, 2, 0, 21, P.mist);
    b.line(18, 2, -1, 21, P.steel);
    b.rect(3, 3, 14, 10, P.gold);
    b.rect(4, 4, 12, 9, P.ocean);
    for (let i = 0; i < 7; i++) {
      b.hline(3 + i, 13 + i, 14 - 2 * i, P.gold);
      if (i < 6) b.hline(4 + i, 13 + i, 12 - 2 * i, P.ocean);
    }
    b.vline(4, 4, 9, P.sky);
    b.rect(7, 7, 5, 7, P.lemon);
    b.rect(8, 9, 3, 4, P.gold);
    b.hline(7, 6, 5, P.white);
    b.vline(13, 8, 4, P.gold);
    b.set(12, 8, P.gold);
    b.set(12, 11, P.gold);
  });

const farolillos = () =>
  piece(
    50,
    21,
    (b) => {
      const col = [
        [P.wine, P.red, P.coral],
        [P.amber, P.gold, P.lemon],
        [P.forest, P.lime, P.lemon],
        [P.ocean, P.sky, P.white],
      ] as const;
      // La cuerda, en dos caídas.
      for (let x = 0; x < 50; x++)
        b.set(x, Math.round(1 + 5 * Math.sin((Math.PI * (x % 25)) / 25)), P.umber);
      col.forEach(([d, m, l], i) => {
        const x = [7, 18, 31, 42][i]!;
        const y = Math.round(3 + 5 * Math.sin((Math.PI * (x % 25)) / 25));
        b.hline(x - 1, y, 3, P.black);
        b.ellipse(x, y + 5, 4, 4, d);
        b.ellipse(x, y + 5, 3.2, 3.6, m);
        b.vline(x, y + 2, 7, l);
        b.set(x - 1, y + 4, l);
        b.hline(x - 1, y + 10, 3, P.black);
        b.vline(x, y + 11, 2, P.gold);
      });
    },
    'none',
  );

const banderines = () =>
  piece(
    64,
    14,
    (b) => {
      const c = [P.red, P.gold, P.sky, P.lime];
      const y = (x: number) => Math.round(1 + 4 * Math.sin((Math.PI * x) / 64));
      for (let x = 0; x < 64; x++) b.set(x, y(x), P.tan);
      for (let i = 0; i < 8; i++) {
        const x = 1 + i * 8;
        for (let k = 0; k < 6; k++)
          b.vline(
            x + k,
            y(x + k) + 1,
            7 - Math.round(Math.abs(k - 2.5) * 2),
            k ? c[i % 4]! : P.white,
          );
      }
    },
    'none',
  );

const hierbas = () =>
  piece(26, 18, (b) => {
    b.hline(0, 3, 26, P.oak);
    b.vline(4, 0, 3, P.umber);
    b.vline(21, 0, 3, P.umber);
    const ramo = (x: number, h: number, d: string, m: string, flor: string) => {
      b.vline(x, 3, 3, P.sand);
      for (let k = 0; k < h; k++) {
        const w = 1 + Math.round(2 * Math.sin((Math.PI * (k + 2)) / (h + 2)));
        b.hline(x - w, 6 + k, w * 2 + 1, k % 2 ? d : m);
        if (k % 3 === 1) b.set(x + (k % 2 ? w : -w), 6 + k, flor);
      }
    };
    ramo(4, 9, P.forest, P.leaf, P.lime);
    ramo(12, 11, P.grape, P.rose, P.coral);
    ramo(20, 8, P.leaf, P.lime, P.lemon);
  });

const jaula = () =>
  piece(
    17,
    29,
    (b) => {
      b.vline(8, 0, 6, P.amber);
      b.ellipse(8, 12, 7.5, 7, P.amber);
      b.ellipse(8, 12, 6.6, 6, P.navy);
      b.rect(1, 12, 15, 12, P.navy);
      for (const x of [1, 4, 8, 12, 15]) b.vline(x, x === 1 || x === 15 ? 10 : 6, 17, P.gold);
      b.hline(1, 13, 15, P.amber);
      b.rect(0, 23, 17, 3, P.amber);
      b.hline(0, 23, 17, P.lemon);
      // El canario en su columpio.
      b.hline(5, 20, 7, P.oak);
      b.rect(6, 16, 4, 4, P.lemon);
      b.rect(5, 14, 3, 3, P.lemon);
      b.set(5, 15, P.black);
      b.set(4, 15, P.orange);
      b.rect(9, 17, 3, 2, P.gold);
      b.set(7, 18, P.white);
    },
    'none',
  );

const estrella = () =>
  piece(
    19,
    25,
    (b) => {
      b.vline(9, 0, 7, P.umber);
      const pts: [number, number][] = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 4 : 9.5;
        pts.push([9.5 + r * Math.cos(a), 15.5 + r * Math.sin(a)]);
      }
      b.poly(pts, P.amber);
      b.poly(
        pts.map(([x, y]) => [9.5 + (x - 9.5) * 0.78, 15.5 + (y - 15.5) * 0.78]),
        P.gold,
      );
      b.ellipse(9, 15, 2.6, 2.6, P.lemon);
      b.vline(9, 10, 3, P.lemon);
      b.set(9, 15, P.white);
    },
    'none',
  );

const busto = () =>
  piece(18, 38, (b) => {
    // El pedestal de mármol y la cabeza con laurel.
    b.rect(2, 22, 14, 3, P.mist);
    b.hline(2, 22, 14, P.white);
    b.rect(4, 25, 10, 10, P.fog);
    b.vline(5, 25, 10, P.mist);
    b.vline(8, 25, 10, P.steel);
    b.vline(11, 25, 10, P.steel);
    b.vline(13, 25, 10, P.steel);
    b.rect(2, 35, 14, 3, P.mist);
    b.hline(2, 37, 14, P.steel);
    b.rect(3, 17, 12, 5, P.mist);
    b.hline(4, 16, 10, P.white);
    b.rect(7, 13, 4, 4, P.fog);
    b.ellipse(8.5, 8, 4.6, 6, P.mist);
    b.vline(5, 5, 7, P.white);
    b.vline(12, 6, 6, P.fog);
    b.set(7, 8, P.steel);
    b.set(10, 8, P.steel);
    b.vline(8, 8, 3, P.white);
    b.hline(7, 12, 3, P.steel);
    for (const x of [4, 6, 11, 13]) b.set(x, 4, P.gold);
    b.hline(5, 3, 8, P.gold);
    b.hline(6, 2, 6, P.amber);
  });

const planta = () =>
  piece(26, 42, (b) => {
    const hoja = (x0: number, y0: number, x1: number, y1: number, c: string, l: string) => {
      b.line(x0, y0, x1, y1, c);
      b.line(x0 + 1, y0, x1 + 1, y1, c);
      b.line(x0, y0 - 1, x1, y1 - 1, l);
      b.set(x1, y1, l);
    };
    b.vline(12, 12, 20, P.umber);
    b.vline(13, 12, 20, P.bark);
    hoja(12, 26, 3, 20, P.forest, P.leaf);
    hoja(13, 25, 22, 18, P.forest, P.leaf);
    hoja(12, 19, 1, 11, P.forest, P.leaf);
    hoja(13, 18, 24, 10, P.leaf, P.lime);
    hoja(12, 14, 5, 3, P.leaf, P.lime);
    hoja(13, 14, 19, 2, P.leaf, P.lime);
    hoja(12, 13, 12, 1, P.lime, P.lemon);
    hoja(12, 22, 6, 13, P.leaf, P.lime);
    hoja(13, 22, 20, 14, P.forest, P.leaf);
    b.rect(5, 31, 16, 3, P.clay);
    b.hline(5, 31, 16, P.tan);
    b.rect(6, 34, 14, 6, P.brick);
    b.vline(7, 34, 6, P.clay);
    b.rect(7, 40, 12, 2, P.rust);
    b.hline(8, 36, 10, P.gold);
  });

const globo = () =>
  piece(22, 31, (b) => {
    b.ellipse(10.5, 11, 10.4, 10.8, P.gold);
    b.ellipse(10.5, 11, 9.4, 9.8, P.ocean);
    b.ellipse(9.5, 10, 7.4, 7.8, P.sky);
    b.rect(5, 5, 6, 4, P.lime);
    b.rect(4, 7, 4, 4, P.leaf);
    b.rect(8, 11, 4, 5, P.leaf);
    b.rect(14, 6, 4, 4, P.leaf);
    b.rect(14, 13, 3, 3, P.sand);
    b.set(6, 4, P.white);
    b.rect(9, 21, 4, 3, P.amber);
    b.rect(10, 24, 2, 3, P.oak);
    b.rect(5, 27, 12, 2, P.oak);
    b.hline(5, 27, 12, P.clay);
    b.rect(4, 29, 3, 2, P.umber);
    b.rect(15, 29, 3, 2, P.umber);
  });

const barrilFlores = () =>
  piece(24, 31, (b) => {
    const f = [P.red, P.lemon, P.rose, P.white, P.coral, P.sky];
    b.ellipse(11.5, 9, 11, 7, P.forest);
    b.ellipse(11.5, 8, 9, 5.5, P.leaf);
    for (let i = 0; i < 12; i++) {
      const x = 2 + ((i * 7) % 20);
      const y = 3 + ((i * 5) % 11);
      b.rect(x, y, 2, 2, f[i % 6]!);
      b.set(x, y, P.white);
    }
    b.rect(3, 15, 18, 15, P.oak);
    for (const x of [6, 10, 14, 18]) b.vline(x, 15, 15, P.umber);
    b.vline(4, 15, 15, P.clay);
    b.hline(3, 17, 18, P.steel);
    b.hline(3, 27, 18, P.steel);
    b.hline(3, 16, 18, P.fog);
  });

const candelabro = () =>
  piece(
    19,
    42,
    (b) => {
      for (const x of [2, 9, 16]) {
        const y = x === 9 ? 1 : 4;
        b.set(x, y, P.gold);
        b.set(x, y + 1, P.lemon);
        b.rect(x - 1, y + 2, 3, 5, P.white);
        b.vline(x + 1, y + 2, 5, P.mist);
        b.hline(x - 2, y + 7, 5, P.gold);
      }
      b.vline(2, 12, 2, P.amber);
      b.vline(16, 12, 2, P.amber);
      b.hline(2, 14, 15, P.amber);
      b.hline(3, 13, 13, P.gold);
      b.vline(9, 9, 29, P.gold);
      b.vline(10, 9, 29, P.amber);
      b.rect(8, 20, 4, 2, P.gold);
      b.rect(8, 30, 4, 2, P.gold);
      b.hline(5, 38, 9, P.amber);
      b.rect(3, 40, 3, 2, P.amber);
      b.rect(13, 40, 3, 2, P.amber);
      b.hline(4, 39, 11, P.gold);
    },
    'none',
  );

const cojines = () =>
  piece(30, 13, (b) => {
    const c = (x: number, y: number, w: number, d: string, m: string, l: string) => {
      b.rect(x + 1, y, w - 2, 7, m);
      b.rect(x, y + 1, w, 5, m);
      b.hline(x + 2, y, w - 4, l);
      b.hline(x + 1, y + 6, w - 2, d);
      b.set(x, y, P.gold);
      b.set(x + w - 1, y, P.gold);
      b.set(x + (w >> 1), y + 3, d);
    };
    c(0, 6, 15, P.wine, P.red, P.coral);
    c(15, 6, 14, P.ocean, P.sky, P.white);
    c(8, 0, 14, P.amber, P.gold, P.lemon);
  });

/** La cesta del gato, con el gato. */
const gato = () =>
  piece(26, 15, (b) => {
    b.ellipse(12.5, 10, 12, 4.8, P.umber);
    b.ellipse(12.5, 9, 10.5, 3.5, P.wine);
    b.ellipse(13, 6.5, 8, 4.5, P.amber);
    b.ellipse(14, 5.5, 6.5, 3.2, P.orange);
    for (const x of [12, 15, 18]) b.vline(x, 3, 4, P.brick);
    b.rect(4, 3, 7, 6, P.orange);
    b.set(4, 2, P.orange);
    b.set(10, 2, P.orange);
    b.set(4, 1, P.amber);
    b.set(10, 1, P.amber);
    b.hline(5, 5, 2, P.black);
    b.hline(8, 5, 2, P.black);
    b.set(7, 6, P.coral);
    b.hline(6, 7, 3, P.white);
    b.rect(0, 10, 26, 4, P.oak);
    for (let x = 1; x < 26; x += 3) b.vline(x, 10, 4, P.umber);
    b.hline(0, 10, 26, P.clay);
  });

// Las alfombras se pintan como el suelo: una fila por cada dos de fondo.
const flecos = (b: PixelBuffer) => {
  for (let y = 1; y < b.h; y += 2) {
    b.set(0, y, P.sand);
    b.set(b.w - 1, y, P.sand);
  }
};
const alfombraRoja = () => {
  const b = new PixelBuffer(66, 14);
  flecos(b);
  b.rect(1, 0, 64, 14, P.plum);
  b.rect(2, 1, 62, 12, P.gold);
  b.rect(3, 2, 60, 10, P.wine);
  b.rect(7, 4, 52, 6, P.red);
  for (let x = 12; x < 56; x += 10) {
    b.hline(x - 2, 6, 5, P.gold);
    b.hline(x - 2, 7, 5, P.gold);
    b.hline(x - 1, 5, 3, P.lemon);
    b.hline(x - 1, 8, 3, P.amber);
  }
  return b;
};
const alfombraRedonda = () => {
  const b = new PixelBuffer(48, 15);
  const c = [P.navy, P.ocean, P.gold, P.ocean, P.sky, P.white];
  c.forEach((t, i) => b.ellipse(23.5, 7, 23.5 - i * 4, 7.4 - i * 1.25, t));
  return b;
};
const pielDeOso = () => {
  const b = new PixelBuffer(54, 15);
  b.ellipse(26, 7, 17, 5.6, P.umber);
  for (const [x, y] of [
    [10, 2],
    [10, 12],
    [40, 2],
    [40, 12],
  ] as const)
    b.ellipse(x, y, 6, 2.4, P.umber);
  b.ellipse(26, 7, 14, 4.2, P.cocoa);
  b.ellipse(26, 7, 10, 2.6, P.oak);
  b.ellipse(47, 7, 6, 3.6, P.cocoa);
  b.set(44, 3, P.umber);
  b.set(44, 11, P.umber);
  b.set(48, 5, P.black);
  b.set(48, 9, P.black);
  b.rect(51, 6, 2, 3, P.ebony);
  return b;
};

const luz = (dy: number, r: number, power: number): Glow => ({
  dy,
  r,
  color: [255, 190, 110],
  power,
  flicker: 0.1,
});

export const OBJETOS = {
  paisaje: { nombre: 'Paisaje de la sierra', sitio: 'pared', de: '60 de oro', dibujo: paisaje },
  jarras: { nombre: 'Estante con jarras', sitio: 'pared', de: '80 de oro', dibujo: jarras },
  escudo: { nombre: 'Escudo del gremio', sitio: 'pared', de: '120 de oro', dibujo: escudo },
  espejo: {
    nombre: 'Espejo dorado',
    sitio: 'pared',
    de: '300 de oro',
    dibujo: espejo,
    simetrico: true,
  },
  reloj: {
    nombre: 'Reloj de péndulo',
    sitio: 'pared',
    de: '500 de oro',
    dibujo: reloj,
    simetrico: true,
  },
  retrato: { nombre: 'Retrato del fundador', sitio: 'pared', de: 'Rango Oro', dibujo: retrato },
  tapiz: {
    nombre: 'Tapiz de dos escudos',
    sitio: 'pared',
    de: 'Expediciones con un amigo',
    dibujo: tapiz,
  },
  trofeo: {
    nombre: 'Cabeza de dragón',
    sitio: 'pared',
    de: 'Vencer al dragón cuando vuelve',
    dibujo: trofeo,
    simetrico: true,
  },
  hierbas: { nombre: 'Manojos de hierbas', sitio: 'techo', de: '40 de oro', dibujo: hierbas },
  banderines: { nombre: 'Banderines', sitio: 'techo', de: '90 de oro', dibujo: banderines },
  farolillos: {
    nombre: 'Farolillos de papel',
    sitio: 'techo',
    de: 'Regalos a amigos',
    dibujo: farolillos,
    luz: luz(8, 55, 0.6),
  },
  estrella: {
    nombre: 'Estrella encendida',
    sitio: 'techo',
    de: 'Rango Platino',
    dibujo: estrella,
    luz: luz(9, 60, 0.8),
    simetrico: true,
  },
  jaula: { nombre: 'Jaula con canario', sitio: 'techo', de: '5 grandes encargos', dibujo: jaula },
  planta: { nombre: 'Planta alta', sitio: 'fondo', de: '70 de oro', dibujo: planta },
  flores: { nombre: 'Barril con flores', sitio: 'fondo', de: '90 de oro', dibujo: barrilFlores },
  globo: { nombre: 'Globo terráqueo', sitio: 'fondo', de: '10 expediciones', dibujo: globo },
  busto: { nombre: 'Busto de mármol', sitio: 'fondo', de: 'Rango Leyenda', dibujo: busto },
  candelabro: {
    nombre: 'Candelabro de pie',
    sitio: 'fondo',
    de: '250 de oro',
    dibujo: candelabro,
    luz: luz(37, 60, 0.8),
    simetrico: true,
  },
  roja: { nombre: 'Alfombra larga', sitio: 'alfombra', de: '80 de oro', dibujo: alfombraRoja },
  redonda: {
    nombre: 'Alfombra redonda',
    sitio: 'alfombra',
    de: '100 de oro',
    dibujo: alfombraRedonda,
    simetrico: true,
  },
  oso: { nombre: 'Piel de oso', sitio: 'alfombra', de: 'Vencer al oso', dibujo: pielDeOso },
  cojines: { nombre: 'Montón de cojines', sitio: 'delante', de: '50 de oro', dibujo: cojines },
  gato: { nombre: 'Cesta del gato', sitio: 'delante', de: '20 días sin bajas', dibujo: gato },
} satisfies Record<string, Objeto>;

export type ObjetoId = keyof typeof OBJETOS;

const hechos = new Map<string, PixelBuffer>();
/** El dibujo de un objeto, hecho una vez (y del revés, si está girado). */
export function dibujoDe(id: ObjetoId, girado = false): PixelBuffer {
  const k = `${id}${girado}`;
  let b = hechos.get(k);
  if (!b) {
    b = OBJETOS[id].dibujo();
    if (girado) {
      const f = new PixelBuffer(b.w, b.h);
      f.blit(b, 0, 0, true);
      b = f;
    }
    hechos.set(k, b);
  }
  return b;
}
