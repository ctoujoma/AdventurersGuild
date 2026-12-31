/**
 * El Pez Farolero (marismas): un pez abisal que ha aprendido a andar, con patas de rana, la boca más
 * grande que el cuerpo y un farolillo por cebo. El cebo parpadea y se apaga (el aviso)… y muerde. Al
 * morir boquea de lado y el farol se funde.
 */
import type { PixelBuffer } from '../pixel';
import {
  Encogido,
  arte,
  azar,
  bulto,
  codo,
  girado,
  modela,
  pieza,
  porColor,
  rama,
  tono,
  tramo,
  type Pt,
} from '../pinceles';
import { aEscala, PI, curva, vuelta } from './comun';

const W = 93;
const H = 58;
const X0 = 37;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.88;
const PIEL = [
  ['#0c1c24', '#183844', '#2c5c68', '#508c8c', '#90c4b4'],
  ['#1c1028', '#382050', '#5c3c7c', '#8c68a8', '#c4a4d4'],
] as const;
const LUZ = [
  ['#3c6410', '#a4e030', '#f0ff90', '#ffffff'],
  ['#702c08', '#ff9828', '#ffe080', '#ffffff'],
] as const;
const PANZA = ['#7c7458', '#b8b088', '#e8e0b8'] as const;
const DIENTE = ['#b8b098', '#f0ecd4', '#ffffff'] as const;

interface Pose {
  t?: number;
  dx?: number;
  baja?: number;
  a?: number;
  boca?: number;
  farol?: number;
  /** El cebo: dónde cuelga, desde la frente. */
  cebo?: Pt;
  ojo?: number;
  pies?: readonly [number, number];
  chispa?: number;
}

function pescador(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const [R, L] = [PIEL[k]!, LUZ[k]!];
  const suelo = H - 2;
  const t = p.t ?? 0;
  const X = X0 + (p.dx ?? 0);
  const cy = suelo - 19 + (p.baja ?? 0);
  const a = p.a ?? 0;
  const g = girado([X, cy], a);
  const bo = p.boca ?? 0.4;
  const f = p.farol ?? 1;
  const mota = (x: number, y: number) =>
    azar(Math.floor(x / 2) * 7 + Math.floor(y / 2) * 13) > 0.86 ? 0.16 : 0;
  // La cola de abanico.
  const cola = (luz: number) =>
    pieza(b, (q) => {
      const o = g(-12, 0);
      const w = Math.sin(t) * 0.24 + a;
      for (let i = -3; i <= 3; i++) {
        const an = PI + w + i * 0.27;
        q.poly(
          [
            o,
            [o[0] + Math.cos(an - 0.15) * 14, o[1] + Math.sin(an - 0.15) * 14],
            [o[0] + Math.cos(an) * 17, o[1] + Math.sin(an) * 17],
            [o[0] + Math.cos(an + 0.15) * 14, o[1] + Math.sin(an + 0.15) * 14],
          ],
          (x, y) => tono(R, 0.4 + luz + (i % 2 ? 0.16 : 0) - i * 0.05, x, y, 0.3),
        );
      }
    });
  cola(0);
  // Las patas de rana.
  const pata = (x: number, px: number, lejos: boolean) =>
    pieza(b, (q) => {
      const h = g(x, 9);
      const z: Pt = [X + px, suelo - 1.4];
      const c = codo(h, z, 6, 7, 1);
      const luz = lejos ? -0.24 : 0.02;
      modela(q, [...tramo(h, c, 3.6, 2.4), ...tramo(c, z, 2.2, 1.8)], R, { luz });
      q.poly(
        [
          [z[0] - 2, z[1] - 1],
          [z[0] + 4, z[1] - 1],
          [z[0] + 9, z[1] + 0.4],
          [z[0] + 8, z[1] + 1.6],
          [z[0] - 3, z[1] + 1.6],
        ],
        R[lejos ? 1 : 3],
      );
    });
  const pies = p.pies ?? [-3, 7];
  pata(6, pies[1], true);
  // El cuerpo, un saco redondo.
  pieza(b, (q) => {
    q.poly(
      [g(-8, -9), g(-10, -17), g(-5, -14), g(-3, -19), g(1, -14), g(5, -17), g(6, -10)],
      (x, y) => tono(R, 0.5 + ((x + y) % 4 === 0 ? 0.2 : 0), x, y, 0.3),
    );
  });
  // La quijada de abajo, que lo adelanta todo.
  const j = girado(g(-2, 4), a + bo * 0.5);
  const u = girado(g(-2, -1), a - bo * 0.34);
  if (bo > 0.1) {
    pieza(b, (q) =>
      q.poly([g(-4, -4), u(17, 3), g(11, 3), j(19, -3), g(-3, 8)], (x, y) =>
        tono(['#14060c', '#4c1020', '#8c2438'], 0.2 + (x - X) * 0.018, x, y, 0.5),
      ),
    );
  }
  pieza(b, (q) => {
    modela(q, [bulto(...g(-3, 3), 11.6, 9.4, a), ...tramo(j(2, 5), j(16, 4), 6, 4)], R, {
      luz: -0.06,
      tex: mota,
    });
    for (let i = -8; i < 17; i++)
      for (let v = 0; v < 4; v++)
        q.setIfFilled(
          ...(j(i, 8.6 - v + Math.max(0, i - 8) * -0.2) as [number, number]),
          PANZA[v < 1 ? 0 : v < 3 ? 1 : 2]!,
        );
  });
  const colmillo = (o: Pt, w: number, l: number, c: number) =>
    pieza(b, (q) =>
      q.poly(
        [
          [o[0] - Math.sin(w) * 1.5, o[1] + Math.cos(w) * 1.5],
          [o[0] + Math.sin(w) * 1.5, o[1] - Math.cos(w) * 1.5],
          [o[0] + Math.cos(w) * l, o[1] + Math.sin(w) * l],
        ],
        DIENTE[c],
      ),
    );
  for (const [x, l] of [
    [6, 5],
    [10, 7],
    [14, 6],
    [18, 8],
  ] as const)
    colmillo(j(x, 1), a + bo * 0.5 - PI / 2 + 0.12, l, 2);
  // La cabeza de arriba.
  pieza(b, (q) =>
    modela(q, [bulto(...g(-4, -3), 11, 9.4, a), ...tramo(u(2, -4), u(13, -2.4), 7, 3.6)], R, {
      luz: 0.06,
      tex: mota,
    }),
  );
  for (const [x, l] of [
    [7, 5],
    [11, 6],
    [15, 5],
  ] as const)
    colmillo(u(x, 1), a - bo * 0.34 + PI / 2 - 0.1, l, 1);
  // El ojo, redondo y saltón.
  const e = u(5, -7);
  const ojo = p.ojo ?? 1;
  pieza(b, (q) => q.ellipse(e[0], e[1], 4.4, 4.2, ojo > 0.2 ? '#f4f0d0' : R[2]));
  if (ojo > 0.2) {
    b.ellipse(e[0] + 1.4, e[1], 1.8, 2 * ojo, '#100814');
    b.set(e[0] + 1, e[1] - 1, '#ffffff');
  } else
    b.line(Math.round(e[0]) - 3, Math.round(e[1]), Math.round(e[0]) + 3, Math.round(e[1]), R[0]);
  // La aleta y las agallas.
  for (const x of [-6, -9])
    b.line(
      ...(g(x, -3).map(Math.round) as [number, number]),
      ...(g(x - 1, 3).map(Math.round) as [number, number]),
      R[0],
    );
  pieza(b, (q) =>
    q.poly(
      [g(-8, 2), g(-17, 6 + Math.sin(t * 2) * 2), g(-15, 10 + Math.sin(t * 2) * 2), g(-7, 8)],
      (x, y) => tono(R, 0.6 - (y - cy) * 0.03, x, y, 0.4),
    ),
  );
  pata(-5, pies[0], false);
  // La caña y el farol.
  const o = u(-1, -11);
  const ce = p.cebo ?? [23 + Math.sin(t) * 1.6, -3 + Math.sin(t + 1) * 1.6];
  const z: Pt = [o[0] + ce[0], o[1] + ce[1]];
  pieza(b, (q) =>
    rama(
      q,
      curva(o, [(o[0] + z[0]) / 2, Math.min(o[1], z[1]) - 15], [z[0], z[1] - 4], 12),
      3,
      1.4,
      R,
      0.16,
    ),
  );
  if (f > 0.3) {
    // El halo, a puntos.
    for (let i = 0; i < 16; i++) {
      const w = (i / 16) * PI * 2 + t * 0.5;
      if (i % 2) b.set(z[0] + Math.cos(w) * (7 + f), z[1] + Math.sin(w) * (7 + f), L[1]);
    }
  }
  pieza(b, (q) =>
    q.ellipse(z[0], z[1], 3.8, 4.2, (_x, _y, d) =>
      f > 0.3 ? L[d < 0.25 ? 3 : d < 0.66 ? 2 : 1]! : R[d < 0.4 ? 3 : 2]!,
    ),
  );
  if (p.chispa !== undefined)
    for (let i = 0; i < 8; i++) {
      const w = -PI * 0.6 + (i / 7) * PI * 1.2;
      const r = 4 + p.chispa * 7;
      const [x, y] = [X + 27 + Math.cos(w) * r, cy + 1 + Math.sin(w) * r];
      b.line(
        Math.round(x),
        Math.round(y),
        Math.round(x + Math.cos(w) * 3),
        Math.round(y + Math.sin(w) * 3),
        i % 2 ? '#ffffff' : L[2],
      );
    }
  return b;
}

/** De lado, boqueando. */
function varado(k: number, u: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const [R, L] = [PIEL[k]!, LUZ[k]!];
  const suelo = H - 2;
  const X = X0;
  const cy = suelo - 7 - (1 - u) * 5;
  pieza(b, (q) => {
    for (let i = -2; i <= 2; i++) {
      const an = PI + 0.1 + i * 0.3;
      q.poly(
        [
          [X - 12, cy],
          [X - 12 + Math.cos(an - 0.16) * 13, Math.min(suelo, cy + Math.sin(an - 0.16) * 10)],
          [X - 12 + Math.cos(an + 0.16) * 13, Math.min(suelo, cy + Math.sin(an + 0.16) * 10)],
        ],
        R[i % 2 ? 2 : 3]!,
      );
    }
  });
  for (const [x, d] of [
    [-4, -5],
    [3, 2],
  ] as const)
    pieza(b, (q) => {
      rama(
        q,
        [
          [X + x, cy - 6],
          [X + x + d, cy - 13],
          [X + x + d + 4, cy - 16],
        ],
        4,
        2.6,
        R,
        0,
      );
      q.poly(
        [
          [X + x + d + 2, cy - 15],
          [X + x + d + 6, cy - 21],
          [X + x + d + 9, cy - 19],
          [X + x + d + 6, cy - 14],
        ],
        R[3],
      );
    });
  pieza(b, (q) =>
    q.poly(
      [
        [X + 4, cy - 4],
        [X + 19, cy - 7],
        [X + 14, cy],
        [X + 18, cy + 5],
        [X + 4, cy + 5],
      ],
      '#4c1020',
    ),
  );
  pieza(b, (q) => {
    modela(
      q,
      [bulto(X - 2, cy, 13, 7.4), ...tramo([X + 5, cy + 4.6], [X + 17, cy + 5], 2.8, 2)],
      R,
      { luz: 0 },
    );
    for (let i = -10; i < 6; i++)
      for (let v = 0; v < 4; v++)
        q.setIfFilled(X + i, Math.round(cy - 6.6 + v), PANZA[v < 1 ? 2 : 1]);
    modela(q, tramo([X + 5, cy - 4], [X + 17, cy - 8], 3.4, 2.4), R, { luz: 0.06 });
  });
  for (const [x, y, s] of [
    [10, -4, 1],
    [14, -5, 1],
    [11, 3.4, -1],
    [15, 3.4, -1],
  ] as const)
    pieza(b, (q) =>
      q.poly(
        [
          [X + x - 1.4, cy + y],
          [X + x + 1.4, cy + y],
          [X + x, cy + y + s * 4],
        ],
        DIENTE[1],
      ),
    );
  const e: Pt = [X + 6, cy + 1];
  pieza(b, (q) => q.ellipse(e[0], e[1], 3.6, 3.4, '#f4f0d0'));
  for (const d of [-1, 0, 1]) {
    b.set(e[0] + d, e[1] + d, '#100814');
    b.set(e[0] - d, e[1] + d, '#100814');
  }
  const z: Pt = [X + 32, suelo - 3 - (1 - u) * 9];
  pieza(b, (q) =>
    rama(q, curva([X + 6, cy - 5], [X + 22, cy - 17], [z[0] - 2, z[1] - 2], 10), 2.6, 1.4, R, 0.1),
  );
  pieza(b, (q) =>
    q.ellipse(z[0], z[1], 3.6, 3.4, (_x, _y, d) =>
      u < 0.5 ? L[d < 0.4 ? 2 : 1]! : R[d < 0.4 ? 3 : 2]!,
    ),
  );
  return b;
}

export const pescadorArt = porColor(2, (k) => {
  const a = (p: Pose) => pescador(p, k);
  return arte(
    'alimana',
    'pescador',
    {
      idle: vuelta(12, (t, i) =>
        a({
          t,
          baja: Math.sin(t) > 0.2 ? 1 : 0,
          boca: 0.4 + 0.08 * Math.sin(t),
          ojo: i === 7 ? 0 : 1,
        }),
      ),
      windup: [
        a({ t: 1, dx: -1, baja: 1, boca: 0.3, farol: 0, cebo: [22, -4] }),
        a({ t: 1.6, dx: -3, baja: 3, boca: 0.6, a: -0.08, cebo: [18, -9] }),
        a({
          t: 2.2,
          dx: -5,
          baja: 3,
          boca: 1.1,
          a: -0.16,
          farol: 0,
          cebo: [9, -12],
          pies: [1, 11],
        }),
        a({
          t: 2.6,
          dx: -6,
          baja: 3,
          boca: 1.3,
          a: -0.18,
          farol: 0,
          cebo: [6, -12],
          pies: [2, 12],
        }),
      ],
      strike: [
        a({ t: 3, dx: 6, baja: -4, boca: 1.3, a: 0.02, farol: 0, cebo: [2, -11], pies: [-10, 0] }),
        a({
          t: 3.4,
          dx: 14,
          baja: -1,
          boca: 0.02,
          a: 0.1,
          cebo: [6, -11],
          pies: [-10, 2],
          chispa: 0.3,
        }),
        a({ t: 3.8, dx: 13, baja: 1, boca: 0.08, a: 0.06, cebo: [14, -9], chispa: 0.9 }),
        a({ t: 4.2, dx: 6, baja: 1, boca: 0.25, cebo: [21, -5] }),
      ],
      hurt: [
        a({ t: 1, dx: -4, baja: 0, boca: 1, a: -0.24, ojo: 0, farol: 0, cebo: [14, -11] }),
        a({ t: 1.6, dx: -5, baja: 3, boca: 0.5, a: 0.04, ojo: 0, farol: 0, cebo: [24, 0] }),
        a({ t: 2.2, dx: -2, baja: 1, boca: 0.3 }),
      ],
      down: [
        a({ t: 1, dx: -4, baja: 0, boca: 1, a: -0.24, ojo: 0, farol: 0, cebo: [14, -11] }),
        a({ t: 1.6, dx: -4, baja: 5, boca: 0.7, a: 0.16, ojo: 0, cebo: [22, 2], pies: [-9, 14] }),
        varado(k, 0),
        varado(k, 0.7),
        varado(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 18, span: 34 }),
  );
});
