/**
 * La Babosa Ácida (encargos: «babosas ácidas», «algo que se arrastra»; marismas y ruinas): un manto
 * lleno de verrugas que chorrea. Se yergue con el buche hinchado (el aviso) y escupe. Al morir se
 * deshace en su propio charco.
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
  tono,
  tramo,
  type Pt,
} from '../pinceles';
import { aEscala, PI, curva, vuelta } from './comun';

const W = 91;
const H = 43;
const X0 = 35;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.9;
const PIEL = [
  ['#1c2412', '#3a4c1a', '#62802a', '#96b83c', '#d0e870'],
  ['#24101e', '#4e1e40', '#8a3462', '#c85c84', '#f4a4b0'],
  ['#10202c', '#1c4254', '#2e7480', '#58aca4', '#a8e4cc'],
] as const;
const VIENTRE = ['#4a4020', '#887838', '#c8b860', '#f0ecac'] as const;
const ACIDO = [
  ['#3c6c10', '#7cd018', '#d0ff48', '#fbffd8'],
  ['#8c3a08', '#f08818', '#ffd040', '#fffbd0'],
  ['#5a1c7a', '#b04ce0', '#eca0ff', '#fff0ff'],
] as const;

interface Pose {
  t?: number;
  dx?: number;
  /** Lo que se yergue (0–1) y lo que hincha el buche. */
  alza?: number;
  buche?: number;
  estira?: number;
  cuerno?: number;
  boca?: number;
  /** El salivazo: por dónde va (0–1). */
  tiro?: number;
  /** Deshecha (0–1). */
  charco?: number;
}

function babosa(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const [R, A] = [PIEL[k]!, ACIDO[k]!];
  const suelo = H - 2;
  const t = p.t ?? 0;
  const X = X0 + (p.dx ?? 0);
  const ch = p.charco ?? 0;
  const vivo = 1 - ch * 0.82;
  const al = p.alza ?? 0;
  const es = (p.estira ?? 0) + ch * 6;
  // El rastro.
  const charco = (rx: number, luz: number) => {
    b.ellipse(X - 1, suelo - 0.6, rx, 1.8 + ch, A[0]);
    b.ellipse(X - 3, suelo - 1, rx * 0.86, 1 + ch * 0.6, A[1]);
    for (let i = 0; i < 6; i++)
      b.set(X - rx * 0.7 + i * rx * 0.27 + luz, suelo - 1 - (i % 2), A[2]);
  };
  charco(25 + ch * 6, 0);
  const lomo = Math.sin(t) * 0.7;
  const cab: Pt = [X + 14 + es - al * 8, suelo - (9 + al * 17) * vivo - 1];
  // El pie: una falda clara que ondea.
  pieza(b, (q) => {
    for (let x = -22 - es * 0.4; x <= 16 + es - al * 7; x++) {
      const h = 3 + Math.sin(x * 0.7 - t * 2) * 0.9;
      for (let j = 0; j < h; j++) q.set(X + x, suelo - j, VIENTRE[j < 1 ? 1 : 2]!);
    }
  });
  const buche = p.buche ?? 0;
  pieza(b, (q) => {
    modela(
      q,
      [
        ...tramo([X - 22 - es * 0.4, suelo - 3], [X - 10, suelo - 7 * vivo], 2, 6 * vivo + 1),
        bulto(X - 4, suelo - 8.6 * vivo, 13 + es * 0.4, 8 * vivo + lomo * vivo),
        ...tramo([X + 3, suelo - 7 * vivo], cab, 7 * vivo + 1, 5.4 * vivo + 1),
        bulto(cab[0], cab[1], 6 * vivo + 1.4, 5.4 * vivo + 1),
      ],
      R,
      {
        luz: 0.04,
        tex: (x, y) => (azar(Math.floor(x / 2) * 7 + Math.floor(y / 2) * 3) > 0.86 ? -0.16 : 0),
      },
    );
    // El buche, claro, que se hincha.
    if (al > 0.25 || buche)
      modela(
        q,
        [bulto(cab[0] + 1 - al * 2, cab[1] + 8, 4 + buche * 3.6, 5 + buche * 2.4)],
        buche > 0.5 ? A : VIENTRE,
        { luz: 0.12 },
      );
  });
  // El manto: una silla con el borde ondulado y verrugas que brillan.
  pieza(
    b,
    (q) => {
      for (let i = -15; i <= 9; i += 0.5) {
        const u = (i + 3) / 12;
        if (Math.abs(u) > 1) continue;
        const y0 = suelo - (8.6 * vivo + (8.6 * vivo + lomo * vivo) * Math.sqrt(1 - u * u)) - 0.8;
        const y1 = y0 + (3 + 7 * (1 - u * u)) * vivo + Math.sin(i * 1.2) * 1.1;
        for (let y = y0; y < y1; y += 0.5)
          q.set(X + i, y, tono(R, 0.7 - ((y - y0) / 12) * 0.5 - u * 0.12 - 0.14, X + i, y));
      }
    },
    R[0],
  );
  if (ch < 0.9)
    for (const [x, y, r] of [
      [-11, 11, 1.7],
      [-6, 14.6, 2.2],
      [0, 13.4, 1.8],
      [4, 9.6, 1.5],
      [-3, 10, 1.4],
    ] as const) {
      const [vx, vy] = [X + x, suelo - y * vivo];
      const br = Math.sin(t * 2 + x) * 0.3;
      b.ellipse(vx, vy, r + 0.6 + br, r + 0.4 + br, A[0]);
      b.ellipse(vx, vy, r + br, r - 0.2 + br, A[1]);
      b.set(vx - 1, vy - 1, A[3]);
    }
  // Gotas que resbalan.
  for (let i = 0; i < 3; i++) {
    const y = ((t / (PI * 2)) * 10 + i * 4) % 10;
    b.rect(Math.round(X - 13 + i * 8), Math.round(suelo - (8 - y * 0.8) * vivo), 1, 2, A[2]);
  }
  // Los cuernos con los ojos, y la boca.
  const cu = (p.cuerno ?? 1) * (1 - ch);
  if (ch > 0.9) return charcoSolo(k);
  if (cu > 0.05)
    for (const [x, d, l] of [
      [2.6, 4, -0.16],
      [-1, 0, 0.08],
    ] as const) {
      const z: Pt = [cab[0] + x + d * 0.8 + 1 + Math.sin(t + x) * 0.9, cab[1] - 4 - 8 * cu];
      pieza(b, (q) => {
        rama(q, curva([cab[0] + x, cab[1] - 2], [cab[0] + x, cab[1] - 7 * cu], z, 5), 3, 2, R, l);
        q.ellipse(z[0], z[1], 2.6, 2.5, '#f8f4dc');
      });
      b.rect(Math.round(z[0]), Math.round(z[1]) - 1, 2, 2, '#160c14');
    }
  const bo = p.boca ?? 0;
  if (ch < 0.5) {
    if (bo > 0.2) {
      pieza(b, (q) => q.ellipse(cab[0] + 5, cab[1] + 1, 2 + bo, 1.4 + bo * 2.4, A[0]), R[0]);
      b.ellipse(cab[0] + 5.4, cab[1] + 1, 1.2, bo * 1.8, A[1]);
    } else
      b.line(
        Math.round(cab[0] + 2),
        Math.round(cab[1] + 2),
        Math.round(cab[0] + 6),
        Math.round(cab[1] + 1),
        R[0],
      );
  }
  if (p.tiro !== undefined) {
    const u = p.tiro;
    if (u < 1) {
      const [x, y] = [cab[0] + 8 + u * 22, cab[1] + 1 - Math.sin(u * PI) * 3 + u * u * 9];
      pieza(b, (q) => q.ellipse(x, y, 5, 4, (_x, _y, d) => A[d < 0.4 ? 2 : 1]!), A[0]);
      b.rect(Math.round(x) - 2, Math.round(y) - 2, 2, 1, A[3]);
      for (let i = 1; i < 4; i++)
        b.rect(Math.round(x - 4 - i * 3), Math.round(y - i * 0.8), 2, 2, A[i % 2 ? 1 : 2]!);
    } else {
      const c = X + 38;
      b.ellipse(c, suelo - 0.6, 9, 1.8, A[1]);
      for (let i = 0; i < 9; i++)
        b.rect(
          Math.round(c + (i - 4) * 2.4 * u),
          Math.round(suelo - 3 - Math.sin((i / 8) * PI) * 9 * (1.8 - u)),
          i % 2 ? 2 : 1,
          2,
          A[1 + (i % 3)]!,
        );
    }
  }
  return b;
}

/** Lo que queda: un charco con burbujas y los dos ojos flotando. */
function charcoSolo(k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const [R, A] = [PIEL[k]!, ACIDO[k]!];
  const suelo = H - 2;
  const X = X0 - 2;
  pieza(b, (q) => {
    for (let x = -30; x <= 32; x++) {
      const u = x / 32;
      const h = 1 + 4.4 * Math.sqrt(Math.max(0, 1 - u * u)) * (0.7 + 0.3 * Math.sin(x * 0.33 + 1));
      for (let j = 0; j < h; j++)
        q.set(X + x, suelo - j, j > h - 1.6 ? A[2]! : j > h - 3 ? A[1]! : A[0]!);
    }
    modela(q, [bulto(X - 8, suelo - 4, 8, 3.6), bulto(X + 5, suelo - 3.4, 6, 2.8)], R, {
      luz: 0.1,
    });
  });
  for (const [x, y, r] of [
    [-18, 5, 2.2],
    [14, 6, 2.6],
    [1, 8, 1.8],
    [23, 3, 1.6],
  ] as const) {
    pieza(b, (q) => q.ellipse(X + x, suelo - y, r, r, A[1]), A[0]);
    b.set(X + x - 1, suelo - y - 1, A[3]);
  }
  for (const [x, y] of [
    [8, 5],
    [17, 2],
  ] as const) {
    pieza(b, (q) => q.ellipse(X + x, suelo - y, 2.6, 2.5, '#f8f4dc'));
    b.rect(X + x, suelo - y - 1, 2, 2, '#160c14');
  }
  return b;
}

export const babosaArt = porColor(3, (k) => {
  const a = (p: Pose) => babosa(p, k);
  return arte(
    'alimana',
    'babosa',
    {
      idle: vuelta(12, (t) => a({ t, alza: 0.12 + 0.06 * Math.sin(t), estira: Math.sin(t) * 1.6 })),
      windup: [
        a({ t: 1, dx: -1, alza: 0.3, buche: 0.2 }),
        a({ t: 1.6, dx: -2, alza: 0.7, buche: 0.6, cuerno: 0.8 }),
        a({ t: 2.2, dx: -3, alza: 1, buche: 1, cuerno: 0.6 }),
        a({ t: 2.6, dx: -3, alza: 1.02, buche: 1.15, cuerno: 0.55 }),
      ],
      strike: [
        a({ t: 3, dx: 2, alza: 0.75, buche: 0.5, boca: 1, tiro: 0.1 }),
        a({ t: 3.4, dx: 3, alza: 0.5, estira: 2, boca: 1, tiro: 0.6 }),
        a({ t: 3.8, dx: 2, alza: 0.35, estira: 1, boca: 0.4, tiro: 1 }),
        a({ t: 4.2, dx: 1, alza: 0.2, tiro: 1.5 }),
      ],
      hurt: [
        a({ t: 1, dx: -4, alza: 0.1, estira: -5, cuerno: 0.15, boca: 0.5 }),
        a({ t: 1.6, dx: -4, alza: 0.05, estira: -4, cuerno: 0.2 }),
        a({ t: 2.2, dx: -2, alza: 0.1, estira: -1, cuerno: 0.7 }),
      ],
      down: [
        a({ t: 1, dx: -4, alza: 0.1, estira: -5, cuerno: 0.15, boca: 0.5 }),
        a({ t: 1.6, dx: -3, alza: 0.4, buche: 0.6, cuerno: 0.5, boca: 0.8 }),
        a({ t: 2, dx: -3, charco: 0.4 }),
        a({ t: 2.4, dx: -3, charco: 0.75 }),
        a({ t: 2.8, dx: -3, charco: 1 }),
      ],
    },
    aEscala(K, { foot: X0, chest: 13, span: 44 }),
  );
});
