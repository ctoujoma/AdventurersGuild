/**
 * El Espejo Hambriento (ruinas y encargos: «algo que vive en los espejos»): un espejo de pie con
 * garras de león y, dentro, algo que sonríe. La cara crece hasta llenar el cristal (el aviso) y saca
 * un garfio de sombra. Al morir se hace añicos y queda el marco, vacío.
 */
import type { PixelBuffer } from '../pixel';
import {
  Encogido,
  arte,
  azar,
  bulto,
  girado,
  modela,
  pieza,
  porColor,
  rama,
  tono,
  type Pt,
} from '../pinceles';
import { aEscala, PI, curva, ovalo, vuelta } from './comun';

const W = 94;
const H = 53;
const X0 = 33;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.84;
const MARCO = [
  ['#241408', '#553614', '#94651e', '#d09c34', '#f8dc7c'],
  ['#14161e', '#30343f', '#5c626e', '#949aa4', '#d8dce0'],
] as const;
const VIDRIO = [
  ['#120c2c', '#241c54', '#3c3484', '#6a64b8', '#b4b4f0'],
  ['#0a1c20', '#123c3e', '#1e6460', '#449c8c', '#a4e8cc'],
] as const;

interface Pose {
  t?: number;
  dx?: number;
  a?: number;
  /** La cara: lo grande que es (1), y lo que abre la boca. */
  cara?: number;
  boca?: number;
  /** El garfio de sombra: lo que sale. */
  sale?: number;
  grieta?: number;
  roto?: boolean;
  /** Tumbado: lo plano que se ve (1, de frente). */
  plano?: number;
}

function espejo(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const suelo = H - 2;
  const t = p.t ?? 0;
  const X = X0 + (p.dx ?? 0);
  const [M, V] = [MARCO[k]!, VIDRIO[k]!];
  const a = p.a ?? 0;
  const pl = p.plano ?? 1;
  const g = girado([X, suelo - 4 - (1 - pl) * 2], a);
  const c = g(0, -21);
  // Las garras de león, y el travesaño.
  const zarpa = (x: number, luz: number) =>
    pieza(b, (q) => {
      const z = p.roto ? g(x * 1.1, 3) : ([X + x * 1.2, suelo - 2.4] as Pt);
      rama(q, curva(g(x * 0.45, -6), g(x * 1.15, -7), [z[0], z[1] - 1], 6), 4, 3, M, luz);
      modela(q, [bulto(z[0] + 1.4, z[1], 4, 2.4)], M, { luz: luz + 0.1 });
      for (const i of [0, 2, 4]) q.set(z[0] + i, z[1] + 1.4, M[0]);
    });
  zarpa(8, -0.16);
  zarpa(-8, 0.04);
  // El marco: un aro torneado, con su copete.
  pieza(b, (q) => {
    ovalo(q, c, 13.6 * pl, 18.8, a, (u, v, d, x, y) => {
      const w = Math.atan2(v, u);
      const canto = (d - 0.74) / 0.26;
      return tono(
        M,
        0.62 -
          Math.cos(w - 0.9) * 0.24 +
          Math.sin(canto * PI) * 0.16 +
          (Math.sin(w * 13) > 0.45 ? -0.16 : 0),
        x,
        y,
        0.3,
      );
    });
    const cp = g(0, -40);
    modela(
      q,
      [
        bulto(...g(-5 * pl, -38.5), 4, 2.6, a - 0.5),
        bulto(...g(5 * pl, -38.5), 4, 2.6, a + 0.5),
        bulto(cp[0], cp[1], 3.4, 4),
      ],
      M,
      { luz: 0.14 },
    );
  });
  const joya = g(0, -40);
  b.ellipse(joya[0], joya[1], 1.6, 2, V[3]);
  b.set(joya[0] - 1, joya[1] - 1, '#ffffff');
  // El cristal.
  const s = p.cara ?? 1;
  const boca = p.boca ?? 0.25;
  ovalo(b, c, 10 * pl, 14.8, a, (u, v, d, x, y) => {
    if (p.roto) {
      // Solo quedan dientes de cristal agarrados al marco.
      const w = Math.atan2(v, u);
      const pico = 0.66 + azar(Math.floor((w + PI) * 2.2) * 7) * 0.3;
      return d > pico ? V[(x + y) % 3 ? 3 : 4]! : '#0d0a14';
    }
    const [cu, cv] = [(u * 10) / s, (v * 14.8) / s];
    // La cara: dos ojos en uve y una sonrisa de sierra.
    const ex = Math.abs(cu - 1.2);
    if (ex > 1.2 && ex < 5.2 && cv > -4.6 - ex * 0.55 && cv < -1 - ex * 0.42) return '#fbfff4';
    const my = cv - 3.4 + (cu - 1.2) ** 2 * 0.09;
    if (Math.abs(cu - 1.2) < 6.4 && my > 0 && my < 1.6 + boca * 5) {
      const diente = Math.abs(((cu + 20) % 2.4) - 1.2);
      return my < 1.7 - diente || my > 0.6 + boca * 5 + diente * 0.8 ? '#fbfff4' : '#08040c';
    }
    if (d > 0.9) return V[0]!;
    // Los brillos en diagonal, que pasan.
    const br = (u * 10 + v * 14.8 * 0.6 + t * 3.2 + 40) % 20;
    return tono(
      V,
      0.34 - v * 0.16 + (br < 2.4 || (br > 4 && br < 5) ? 0.42 : 0) + Math.cos(d * 6 - t) * 0.05,
      x,
      y,
      0.6,
    );
  });
  if (p.grieta) {
    const o = g(3, -24);
    for (let i = 0; i < 6; i++) {
      const w = i * 1.05 + 0.3;
      const l = 5 + azar(i * 3) * 6;
      const m: Pt = [o[0] + Math.cos(w) * l * 0.5, o[1] + Math.sin(w) * l * 0.5];
      b.line(Math.round(o[0]), Math.round(o[1]), Math.round(m[0]), Math.round(m[1]), '#ffffff');
      b.line(
        Math.round(m[0]),
        Math.round(m[1]),
        Math.round(m[0] + Math.cos(w + 0.5) * l * 0.4),
        Math.round(m[1] + Math.sin(w + 0.5) * l * 0.4),
        V[4],
      );
    }
  }
  if (p.sale) {
    // Un brazo de sombra que acaba en tres garfios.
    const o = g(4, -20);
    const z: Pt = [o[0] + 34 * p.sale, o[1] + 1 + 6 * p.sale];
    pieza(b, (q) => {
      rama(q, curva(o, [o[0] + 16 * p.sale!, o[1] - 13 * p.sale!], z, 12), 11, 5, V, -0.2);
      for (const [dy, l] of [
        [-0.75, 19],
        [0.95, 13],
      ] as const) {
        const m: Pt = [z[0] + Math.cos(dy) * l * 0.6, z[1] + Math.sin(dy) * l * 0.6 - 2];
        rama(q, [z, m, [m[0] + 5, m[1] + l * 0.25], [m[0] + 3, m[1] + l * 0.75]], 5, 1, V, 0.36);
      }
    });
  }
  return b;
}

/** Los añicos, en el suelo (o saltando, si `u` < 1). */
function anicos(b: PixelBuffer, u: number, k: number): PixelBuffer {
  const V = VIDRIO[k]!;
  for (let i = 0; i < 15; i++) {
    const x = X0 + 2 + (azar(i * 3) - 0.35) * 46 * (0.45 + u * 0.55);
    const y = H - 4 - (1 - u) * azar(i * 5) * 34;
    const s = 1.6 + azar(i * 7) * 2;
    pieza(b, (q) =>
      q.poly(
        [
          [x - s, y + 1.6],
          [x - s * 0.3, y - s],
          [x + s, y + 1],
        ],
        V[2 + (i % 3)]!,
      ),
    );
  }
  return b;
}

export const espejoArt = porColor(2, (k) => {
  const a = (p: Pose) => espejo(p, k);
  return arte(
    'muerto',
    'espejo',
    {
      idle: vuelta(12, (t) =>
        a({
          t,
          a: Math.sin(t) * 0.025,
          cara: 1.08 + 0.08 * Math.sin(t),
          boca: 0.2 + 0.15 * Math.sin(t + 1),
        }),
      ),
      windup: [
        a({ t: 1, a: -0.05, cara: 1.05, boca: 0.4 }),
        a({ t: 1.6, dx: -1, a: -0.12, cara: 1.35, boca: 0.7 }),
        a({ t: 2.2, dx: -2, a: -0.17, cara: 1.6, boca: 1 }),
        a({ t: 2.6, dx: -2, a: -0.18, cara: 1.7, boca: 1.1 }),
      ],
      strike: [
        a({ t: 3, dx: 1, a: 0.06, cara: 1.3, boca: 1, sale: 0.55 }),
        a({ t: 3.4, dx: 3, a: 0.14, cara: 1.2, boca: 1, sale: 1 }),
        a({ t: 3.8, dx: 3, a: 0.12, cara: 1.1, boca: 0.8, sale: 0.95 }),
        a({ t: 4.2, dx: 1, a: 0.04, boca: 0.4, sale: 0.4 }),
      ],
      hurt: [
        a({ t: 1, dx: -3, a: -0.2, cara: 0.6, boca: 0.8, grieta: 1 }),
        a({ t: 1.6, dx: -3, a: 0.1, cara: 0.7, boca: 0.6, grieta: 1 }),
        a({ t: 2.2, dx: -1, a: -0.03, cara: 0.8 }),
      ],
      down: [
        a({ t: 1, dx: -3, a: -0.2, cara: 0.6, boca: 0.8, grieta: 1 }),
        a({ t: 1.6, dx: -2, a: 0.12, cara: 1.7, boca: 1.4, grieta: 1 }),
        anicos(a({ dx: 1, a: -0.5, roto: true, plano: 0.9 }), 0.35, k),
        anicos(a({ dx: 9, a: -1.1, roto: true, plano: 0.6 }), 0.75, k),
        anicos(a({ dx: 13, a: -1.5, roto: true, plano: 0.36 }), 1, k),
      ],
    },
    aEscala(K, { foot: X0, chest: 22, span: 30 }),
  );
});
