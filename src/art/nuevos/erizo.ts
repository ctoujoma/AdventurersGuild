/**
 * El Erizo Zarza (bosque): un hocico gruñón debajo de un zarzal entero, con sus moras y todo. Se hace
 * una bola de pinchos (el aviso) y rueda. Al morir queda patas arriba y suelta las moras.
 */
import type { PixelBuffer } from '../pixel';
import {
  Encogido,
  arte,
  azar,
  bulto,
  modela,
  pieza,
  porColor,
  rama,
  tramo,
  type Pt,
} from '../pinceles';
import { aEscala, PI, cristal, vuelta } from './comun';

const W = 80;
const H = 48;
const X0 = 37;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.86;
const ZARZA = [
  ['#141c12', '#28381c', '#466028', '#74903a', '#b0c45c'],
  ['#241410', '#4c2a1a', '#824a24', '#b87c34', '#ecbc60'],
] as const;
const FRUTO = [
  ['#3c0c2c', '#8c1c4c', '#d84870'],
  ['#5c0c0c', '#c42418', '#ff7c48'],
] as const;
const C = {
  piel: ['#2a1814', '#5c3c2c', '#946a4c', '#c89c74', '#f0d0a4'],
  punta: ['#8a7c58', '#d8cc9c', '#fffbe0'],
} as const;

interface Pose {
  t?: number;
  dx?: number;
  dy?: number;
  /** Hecho una bola (0–1) y lo que lleva girado. */
  bola?: number;
  rueda?: number;
  eriza?: number;
  boca?: number;
  ojo?: number;
  polvo?: number;
}

function erizo(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const [Z, F] = [ZARZA[k]!, FRUTO[k]!];
  const suelo = H - 2;
  const t = p.t ?? 0;
  const X = X0 + (p.dx ?? 0);
  const bo = p.bola ?? 0;
  const e = p.eriza ?? 0;
  const [rx, ry] = [15 - bo * 2, 11.6 + bo * 1.6];
  const cy = suelo - 13 - (bo ? 1 : 0) - (p.dy ?? 0);
  const giro = p.rueda ?? 0;
  if (!bo) {
    // Las patitas, con uñas.
    for (const [x, i] of [
      [-8, 0],
      [-2, 1],
      [6, 2],
      [11, 3],
    ] as const) {
      const y = suelo - 1 - Math.max(0, Math.sin(t + i * 2)) * 1.2;
      pieza(b, (q) => {
        modela(q, tramo([X + x, suelo - 6], [X + x + 1, y - 1], 2.8, 2.2), C.piel, {
          luz: i % 2 ? 0 : -0.2,
        });
        for (const j of [0, 2]) q.set(X + x + 2 + j, y, C.punta[2]);
      });
    }
  }
  // Las púas de detrás, y las del borde: ramas de zarza en corona.
  const puas = (
    n: number,
    r: number,
    l: number,
    luz: number,
    desde: number,
    hasta: number,
    s: number,
  ) => {
    for (let i = 0; i < n; i++) {
      const w = desde + (i / (n - 1)) * (hasta - desde) + giro + (azar(i * 3 + s) - 0.5) * 0.14;
      const o: Pt = [X - 1 + Math.cos(w) * rx * r, cy + Math.sin(w) * ry * r];
      const d = l * (0.8 + azar(i * 7 + s) * 0.5) * (1 + e * 0.35);
      const w2 = w + (bo ? 0 : -0.32);
      const z: Pt = [o[0] + Math.cos(w2) * d, Math.min(suelo, o[1] + Math.sin(w2) * d)];
      pieza(b, (q) => cristal(q, o, z, 2.2, Z, luz));
      b.set(z[0], z[1], C.punta[1]);
    }
  };
  const [d0, d1] = bo > 0.5 ? [0, PI * 2 * 0.95] : [PI * 0.92, PI * 1.86];
  puas(bo > 0.5 ? 17 : 13, 0.86, 9, -0.12, d0, d1, 1);
  pieza(b, (q) =>
    modela(q, [bulto(X - 1, cy, rx, ry), ...(bo > 0.5 ? [] : [bulto(X + 5, cy + 3, 10, 8)])], Z, {
      luz: -0.08,
      tex: (x, y) =>
        (azar(Math.floor((x - giro * 6) / 2) * 7 + Math.floor(y / 2) * 13) - 0.5) * 0.5,
    }),
  );
  puas(bo > 0.5 ? 10 : 9, 0.5, 7, 0.06, d0 + 0.15, d1 + 0.1, 5);
  puas(5, 0.16, 6, 0.14, d0 + 0.3, d1 + 0.3, 9);
  // Las moras y alguna hoja.
  for (const [w, r] of [
    [-2.3, 0.72],
    [-1.3, 0.8],
    [-0.7, 0.45],
    [-2.8, 0.3],
    ...(bo > 0.5
      ? ([
          [0.8, 0.7],
          [1.9, 0.72],
        ] as const)
      : []),
  ] as const) {
    const [x, y] = [X - 1 + Math.cos(w + giro) * rx * r, cy + Math.sin(w + giro) * ry * r];
    pieza(b, (q) =>
      q.ellipse(x, y, 2.6, 2.6, (a, c, d) => (d > 0.6 ? F[0] : F[(a + c) % 2 ? 1 : 2]!)),
    );
    b.set(x - 1, y - 1, '#ffffff');
    b.rect(Math.round(x), Math.round(y) - 4, 2, 1, Z[4]);
  }
  if (bo < 0.5) {
    // El hocico, largo y respingón.
    const h: Pt = [X + 13, cy + 3 + Math.sin(t) * 0.6];
    const ab = p.boca ?? 0;
    pieza(b, (q) =>
      modela(
        q,
        tramo([h[0] + 1, h[1] + 4 + ab * 2], [h[0] + 9, h[1] + 4 + ab * 3], 2.6, 1.2),
        C.piel,
        { luz: -0.14 },
      ),
    );
    if (ab > 0.2)
      for (const i of [4, 7])
        b.poly(
          [
            [h[0] + i - 1, h[1] + 3 + ab * 2],
            [h[0] + i + 1, h[1] + 3 + ab * 2],
            [h[0] + i, h[1] + ab * 2],
          ],
          C.punta[2],
        );
    pieza(b, (q) => {
      modela(
        q,
        [
          bulto(h[0], h[1], 7, 6.4),
          ...tramo([h[0] + 4, h[1] + 1], [h[0] + 12, h[1] - 1], 3.8, 1.8),
        ],
        C.piel,
        { luz: 0.08 },
      );
      q.ellipse(h[0] + 13, h[1] - 1.8, 2, 1.8, '#1a0c10');
    });
    b.set(h[0] + 12, h[1] - 3, '#d8c8c8');
    pieza(b, (q) =>
      q.ellipse(h[0] - 3.4, h[1] - 3, 2.6, 3, (_x, _y, d) => C.piel[d > 0.5 ? 3 : 1]!),
    );
    const ojo = p.ojo ?? 1;
    if (ojo > 0.3) {
      b.poly(
        [
          [h[0] - 0.4, h[1] - 6],
          [h[0] + 7, h[1] - 2.6],
          [h[0] + 5, h[1] + 1.2],
          [h[0], h[1] + 0.2],
        ],
        '#ffe078',
      );
      b.rect(Math.round(h[0]) + 3, Math.round(h[1]) - 3, 2, 4, '#14080c');
      b.line(
        Math.round(h[0]) - 1,
        Math.round(h[1]) - 6,
        Math.round(h[0]) + 6,
        Math.round(h[1]) - 3,
        '#14080c',
      );
    } else
      b.line(
        Math.round(h[0]) + 1,
        Math.round(h[1]) - 1,
        Math.round(h[0]) + 4,
        Math.round(h[1]) - 1,
        '#14080c',
      );
    // El flequillo de pinchos, que hace de ceño.
    for (const [x, y] of [
      [-5, -9],
      [-1, -8.4],
    ] as const)
      pieza(b, (q) =>
        cristal(q, [h[0] + x - 3, h[1] + y + 1], [h[0] + x + 4.4, h[1] + y + 3.4], 1.8, Z, 0.2),
      );
  }
  if (p.polvo !== undefined)
    for (let i = 0; i < 12; i++)
      b.rect(
        Math.round(X - 14 - azar(i * 3) * 14 * p.polvo),
        Math.round(suelo - 1 - azar(i * 5) * 9 * p.polvo),
        2,
        2,
        i % 3 ? '#a89878' : Z[3],
      );
  return b;
}

/** Patas arriba. */
function caido(k: number, u: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const [Z, F] = [ZARZA[k]!, FRUTO[k]!];
  const suelo = H - 2;
  const X = X0 - 3;
  for (let i = 0; i < 12; i++) {
    const w = PI * (-0.04 + (i / 11) * 1.08);
    const o: Pt = [X + Math.cos(w) * 13, suelo - 8 + Math.sin(w) * 6];
    pieza(b, (q) =>
      cristal(
        q,
        o,
        [o[0] + Math.cos(w) * 8, Math.min(suelo, o[1] + Math.sin(w) * 8 + 1)],
        2.2,
        Z,
        0,
      ),
    );
  }
  pieza(b, (q) =>
    modela(q, [bulto(X, suelo - 6.6, 15, 6.6)], Z, {
      luz: -0.06,
      tex: (x, y) => (azar(Math.floor(x / 2) * 7 + Math.floor(y / 2) * 13) - 0.5) * 0.5,
    }),
  );
  pieza(b, (q) => modela(q, [bulto(X + 1, suelo - 10, 11, 4.4)], C.piel, { luz: 0.14 }));
  for (const [x, d] of [
    [-7, -1],
    [-2, -2],
    [4, 1],
    [8, 2],
  ] as const)
    pieza(b, (q) =>
      rama(
        q,
        [
          [X + x, suelo - 12],
          [X + x + d, suelo - 16 - u],
          [X + x + d + 2, suelo - 16 - u],
        ],
        3.4,
        2,
        C.piel,
        0.05,
      ),
    );
  const h: Pt = [X + 15, suelo - 7];
  pieza(b, (q) => {
    modela(q, [bulto(h[0], h[1], 6, 5), ...tramo(h, [h[0] + 11, h[1] + 3.6], 3.6, 1.8)], C.piel, {
      luz: 0.06,
    });
    q.ellipse(h[0] + 12, h[1] + 4, 1.8, 1.6, '#1a0c10');
  });
  for (const [x, y] of [
    [2, -2],
    [3, -1],
    [4, 0],
    [4, -2],
    [2, 0],
  ] as const)
    b.set(h[0] + x, h[1] + y, '#14080c');
  for (const [x, r] of [
    [34, 1],
    [40, 0.7],
    [-24, 0.8],
  ] as const) {
    const y = suelo - 2 - (1 - u) * 9 * r;
    pieza(b, (q) =>
      q.ellipse(X + x * (0.6 + u * 0.4), y, 2.6, 2.4, (a, c, d) =>
        d > 0.6 ? F[0] : F[(a + c) % 2 ? 1 : 2]!,
      ),
    );
  }
  return b;
}

export const erizoArt = porColor(2, (k) => {
  const a = (p: Pose) => erizo(p, k);
  return arte(
    'bestia',
    'erizo',
    {
      idle: vuelta(12, (t, i) =>
        a({ t, dy: Math.sin(t) > 0.2 ? 1 : 0, eriza: 0.1 * Math.sin(t), ojo: i === 6 ? 0 : 1 }),
      ),
      windup: [
        a({ t: 1, dx: -1, eriza: 0.6, boca: 0.8 }),
        a({ t: 1.6, dx: -4, bola: 1, eriza: 0.3, rueda: -0.4 }),
        a({ t: 2, dx: -7, bola: 1, eriza: 0.9, rueda: -0.9, polvo: 0.5 }),
        a({ t: 2.4, dx: -7, bola: 1, eriza: 1, rueda: -1.1, polvo: 0.9 }),
      ],
      strike: [
        a({ t: 3, dx: 3, dy: 3, bola: 1, eriza: 0.8, rueda: 0.6, polvo: 1 }),
        a({ t: 3.4, dx: 14, dy: 4, bola: 1, eriza: 1, rueda: 2 }),
        a({ t: 3.8, dx: 15, bola: 1, eriza: 1, rueda: 2.7, polvo: 0.6 }),
        a({ t: 4.2, dx: 7, bola: 1, eriza: 0.3, rueda: 1 }),
      ],
      hurt: [
        a({ t: 1, dx: -4, dy: 2, eriza: 0.9, boca: 1, ojo: 0 }),
        a({ t: 1.6, dx: -4, eriza: 0.5, boca: 0.6, ojo: 0 }),
        a({ t: 2.2, dx: -2, eriza: 0.2 }),
      ],
      down: [
        a({ t: 1, dx: -4, dy: 2, eriza: 0.9, boca: 1, ojo: 0 }),
        a({ t: 1.6, dx: -4, dy: 5, bola: 1, eriza: 0.2, rueda: 1.6 }),
        caido(k, 0),
        caido(k, 0.6),
        caido(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 14, span: 34 }),
  );
});
