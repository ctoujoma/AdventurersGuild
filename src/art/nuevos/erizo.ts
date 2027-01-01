/**
 * El Erizo Zarza (bosque): un hocico gruñón debajo de un zarzal entero, con sus moras y todo. Se hace
 * una bola de pinchos (el aviso) y rueda. Al morir queda patas arriba y suelta las moras.
 */
import { arte, azar, bulto, porColor, tramo, type Pt, type Rampa } from '../pinceles';
import type { PixelBuffer } from '../pixel';
import { Talla, pelo, posa } from '../talla';
import { polvo, rayas } from '../efectos';
import { PI, vuelta } from './comun';

const W = 74;
const H = 42;
const X0 = 32;
const suelo = H - 2;
const ZARZA = [
  ['#0f1a12', '#1d3018', '#335024', '#54762e', '#84a444', '#c2d470'],
  ['#1e100e', '#3c2016', '#663a1e', '#9a6028', '#cf983e', '#f6d47c'],
] as const;
const FRUTO = [
  ['#2c0822', '#66133e', '#a82a58', '#e8688c'],
  ['#460a0a', '#96180f', '#dc4020', '#ff9c5c'],
] as const;
const C = {
  piel: ['#22130f', '#472c20', '#765038', '#a67c54', '#d2ac7c', '#f2dcb0'],
  punta: ['#8a7c58', '#d8cc9c', '#fffbe0'],
} as const;
const TIERRA = ['#5a4a34', '#8c7854', '#bca67c', '#e0d0a8'];

interface Pose {
  t: number;
  dx: number;
  dy: number;
  /** Hecho una bola, y lo que lleva girado. */
  bola: boolean;
  rueda: number;
  eriza: number;
  boca: number;
  ojo: number;
}
const QUIETO: Pose = { t: 0, dx: 0, dy: 0, bola: false, rueda: 0, eriza: 0, boca: 0, ojo: 1 };

/** Un pincho de zarza: dos caras, una a la luz y otra a la sombra, y la punta clara. */
function pincho(s: Talla, o: Pt, a: number, l: number, g: number, r: Rampa, luz: number): void {
  const z: Pt = [o[0] + Math.cos(a) * l, Math.min(suelo - 0.5, o[1] + Math.sin(a) * l)];
  const [nx, ny] = [-Math.sin(a) * g, Math.cos(a) * g];
  // La cara que mira arriba a la izquierda es la clara.
  const clara = -nx * 0.6 - ny * 0.8 > 0 ? 1 : -1;
  s.tela([[o[0] + nx, o[1] + ny], z, [o[0] - nx, o[1] - ny]], r, 0.36 + luz, { sombra: 0.8 });
  s.tela([[o[0] + nx * clara, o[1] + ny * clara], z, o], r, 0.72 + luz, { sombra: 0 });
  s.punto(z[0] - Math.cos(a) * 0.7, z[1] - Math.sin(a) * 0.7, C.punta[luz < -0.05 ? 0 : 2]);
}

function mora(s: Talla, [x, y]: Pt, r: Rampa, hoja: Rampa): void {
  s.masa([bulto(x, y, 2.5, 2.4)], r, {
    luz: 0.1,
    tex: (a, b) => ((Math.floor(a) + Math.floor(b)) % 2 ? 0.1 : -0.12),
    motas: true,
    trama: 0,
  });
  s.punto(x - 1, y - 1, '#ffe8f0');
  s.punto(x, y - 3, hoja[4]!);
  s.punto(x + 1, y - 3, hoja[3]!);
}

function erizo(p: Pose, k: number): Talla {
  const s = new Talla(W, H);
  const [Z, F] = [ZARZA[k]!, FRUTO[k]!];
  const X = X0 + p.dx;
  const [rx, ry] = p.bola ? [11.5, 11] : [13.5, 10];
  const cy = suelo - (p.bola ? 13 : 11.5) - p.dy;
  const giro = p.rueda;
  const e = p.eriza;
  if (!p.bola)
    for (const [x, i, luz] of [
      [-6, 0, -0.16],
      [7.5, 1, -0.16],
      [-1.5, 2, 0.02],
      [11, 3, 0.02],
    ] as const) {
      const y = suelo - 1 - Math.max(0, Math.sin(p.t + i * 2)) * 1.1;
      s.masa(
        [
          ...tramo([X + x, suelo - 6], [X + x + 0.6, y - 0.6], 2.6, 2),
          bulto(X + x + 2, y, 2.4, 1.4),
        ],
        C.piel,
        { luz },
      );
      for (const j of [2.6, 4.4]) s.punto(X + x + j, y + 0.4, C.punta[2]);
    }
  const [d0, d1] = p.bola ? [0, PI * 2 * 0.94] : [PI * 0.96, PI * 1.84];
  const filas = (n: number, r: number, l: number, luz: number, seed: number, corre = 0) => {
    for (let i = 0; i < n; i++) {
      const w = d0 + corre + (i / (n - 1)) * (d1 - d0) + giro + (azar(i * 3 + seed) - 0.5) * 0.14;
      const o: Pt = [X - 1 + Math.cos(w) * rx * r, cy + Math.sin(w) * ry * r];
      const w2 = w - (p.bola ? 0 : 0.34 - e * 0.3);
      pincho(s, o, w2, l * (0.85 + azar(i * 7 + seed) * 0.35) * (1 + e * 0.3), 2.3, Z, luz);
    }
  };
  filas(p.bola ? 15 : 11, 0.8, 9, -0.14, 1);
  s.masa([bulto(X - 1, cy, rx, ry), ...(p.bola ? [] : [bulto(X + 4, cy + 3, 9, 7)])], Z, {
    luz: -0.16,
    tex: pelo(giro + 2.4, 0.16, [X, cy], 4, 2),
  });
  filas(p.bola ? 11 : 8, 0.62, 8, -0.02, 5, 0.12);
  filas(p.bola ? 8 : 6, 0.34, 7, 0.06, 9, 0.24);
  filas(3, 0.05, 6, 0.1, 13, 0.4);
  // Las moras.
  for (const [w, r] of [
    [-2.35, 0.78],
    [-1.35, 0.92],
    [-2.9, 0.36],
    ...(p.bola
      ? ([
          [0.8, 0.7],
          [1.9, 0.72],
        ] as const)
      : []),
  ] as const)
    mora(s, [X - 1 + Math.cos(w + giro) * rx * r, cy + Math.sin(w + giro) * ry * r], F, Z);
  if (p.bola) return s;

  // ---- La cara: el hocico largo y respingón, y el ceño.
  const h: Pt = [X + 12, cy + 2.4 + Math.sin(p.t) * 0.5];
  const ab = p.boca;
  s.masa(
    tramo([h[0] + 1, h[1] + 4 + ab * 1.6], [h[0] + 9, h[1] + 3.4 + ab * 3], 2.6, 1.3),
    C.piel,
    { luz: -0.16 },
  );
  if (ab > 0.2) {
    for (let x = 3; x < 10; x++)
      for (let y = 0; y < ab * 2.4; y++) s.punto(h[0] + x, h[1] + 2.6 + y, '#5c1620');
    s.punto(h[0] + 8, h[1] + 2.6 + ab * 2, C.punta[2]);
    s.punto(h[0] + 5, h[1] + 2.6 + ab * 2, C.punta[2]);
  }
  s.masa(
    [bulto(h[0], h[1], 6.6, 6), ...tramo([h[0] + 3, h[1] + 1], [h[0] + 11.5, h[1] - 0.6], 3.9, 2)],
    C.piel,
    {
      luz: 0.08,
      tex: pelo(0.1, 0.05, h, 3, 1.4),
    },
  );
  s.masa([bulto(h[0] + 12.6, h[1] - 1.6, 2, 1.8)], ['#0e080c', '#2a1a22', '#5a4450'], {
    luz: 0.1,
    sombra: 0.5,
  });
  s.punto(h[0] + 12, h[1] - 3, '#e8dce0');
  s.masa([bulto(h[0] - 4, h[1] - 1.6, 2.3, 2.8)], C.piel, { luz: 0.16 });
  s.punto(h[0] - 4, h[1] - 1, C.piel[1]);
  if (p.ojo > 0.3)
    s.letras(h[0] - 0.5, h[1] - 4.5, ['NN....', 'WNNN..', 'WWPNN.', 'WWPWN.', '.WWW..'], {
      N: '#160a0c',
      W: '#fff0a8',
      P: '#160a0c',
    });
  else s.letras(h[0] + 0.5, h[1] - 2.5, ['NNNN', '.NN.'], { N: '#160a0c' });
  // El flequillo de pinchos, que hace de ceño.
  for (const [x, y, a] of [
    [-7, -2.6, -1.9],
    [-5, -4.4, -1.45],
    [-2.4, -5.2, -1.05],
  ] as const)
    pincho(s, [h[0] + x, h[1] + y], a - e * 0.3, 7, 2.2, Z, 0.12);
  return s;
}

/** Patas arriba. */
function caido(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H);
  const [Z, F] = [ZARZA[k]!, FRUTO[k]!];
  const X = X0 - 3;
  for (let i = 0; i < 12; i++) {
    const w = PI * (-0.05 + (i / 11) * 1.1);
    pincho(s, [X + Math.cos(w) * 11, suelo - 7.5 + Math.sin(w) * 5], w, 7.5, 2.3, Z, -0.02);
  }
  s.masa([bulto(X, suelo - 5.6, 13, 5.6)], Z, { luz: -0.12, tex: pelo(0.2, 0.16, [X, 0], 4, 2) });
  s.masa([bulto(X + 1, suelo - 8.4, 9.6, 3.8)], C.piel, { luz: 0.14 });
  for (const [x, d] of [
    [-6, -1],
    [-2, -2],
    [3.4, 1],
    [7, 2],
  ] as const)
    s.trazo(
      [
        [X + x, suelo - 9.5],
        [X + x + d, suelo - 13 - u],
        [X + x + d + 2.4, suelo - 13.4 - u],
      ],
      [3.6, 2],
      C.piel,
      { luz: 0.06 },
    );
  const h: Pt = [X + 13, suelo - 5.6];
  s.masa([bulto(h[0], h[1], 5.4, 4.6), ...tramo(h, [h[0] + 9.6, h[1] + 3], 3.4, 1.7)], C.piel, {
    luz: 0.08,
  });
  s.masa([bulto(h[0] + 10.6, h[1] + 3.4, 1.7, 1.5)], ['#0e080c', '#2a1a22', '#5a4450'], {
    sombra: 0.5,
  });
  s.letras(h[0] + 0.5, h[1] - 2.5, ['N.N', '.N.', 'N.N'], { N: '#160a0c' });
  for (const [x, r] of [
    [31, 1],
    [37, 0.7],
    [-24, 0.8],
  ] as const)
    mora(s, [X + x * (0.6 + u * 0.4), suelo - 1.6 - (1 - u) * 9 * r], F, Z);
  return s.revela();
}

export const erizoArt = porColor(2, (k) => {
  const { m, d, con } = posa<Pose>((p) => erizo(p, k), QUIETO);
  const duele = m({ t: 1, dx: -4, dy: 2, eriza: 0.9, boca: 1, ojo: 0 });
  return arte(
    'bestia',
    'erizo',
    {
      idle: vuelta(12, (t, i) =>
        d(m({ t, dy: Math.sin(t) > 0.2 ? 1 : 0, eriza: 0.1 * Math.sin(t), ojo: i === 6 ? 0 : 1 })),
      ),
      windup: [
        d(m({ t: 1, dx: -1, eriza: 0.6, boca: 0.8 })),
        d(m({ t: 1.6, dx: -4, bola: true, eriza: 0.3, rueda: -0.4 })),
        con(m({ t: 2, dx: -6, bola: true, eriza: 0.9, rueda: -0.9 }), (b) =>
          polvo(b, X0 - 12, suelo, 0.35, 8, TIERRA, { n: 5, r: 3, dir: -1 }),
        ),
        con(m({ t: 2.4, dx: -6, bola: true, eriza: 1, rueda: -1.1 }), (b) =>
          polvo(b, X0 - 12, suelo, 0.65, 10, TIERRA, { n: 5, r: 3, dir: -1 }),
        ),
      ],
      strike: [
        con(m({ t: 3, dx: 3, dy: 3, bola: true, eriza: 0.8, rueda: 0.6 }), (b) =>
          polvo(b, X0 - 8, suelo, 0.4, 14, TIERRA, { n: 7, r: 3, dir: -1 }),
        ),
        con(m({ t: 3.4, dx: 14, dy: 4, bola: true, eriza: 1, rueda: 2 }), (b) =>
          rayas(b, X0 - 2, suelo - 26, suelo - 4, 22, ['#8c7854', '#fff4c8'], 3, 5),
        ),
        con(m({ t: 3.8, dx: 15, bola: true, eriza: 1, rueda: 2.7 }), (b) =>
          polvo(b, X0 + 20, suelo, 0.45, 20, TIERRA, { n: 7, r: 3 }),
        ),
        d(m({ t: 4.2, dx: 7, bola: true, eriza: 0.3, rueda: 1 })),
      ],
      hurt: [
        duele,
        m({ t: 1.6, dx: -4, eriza: 0.5, boca: 0.6, ojo: 0 }),
        m({ t: 2.2, dx: -2, eriza: 0.2 }),
      ].map(d),
      down: [
        d(duele),
        d(m({ t: 1.6, dx: -4, dy: 5, bola: true, eriza: 0.2, rueda: 1.6 })),
        caido(k, 0),
        caido(k, 0.6),
        caido(k, 1),
      ],
    },
    { foot: X0, chest: 12, span: 30 },
  );
});
