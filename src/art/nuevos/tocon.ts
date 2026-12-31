/**
 * El Tocón Rey, guardián del bosque: lo que quedó de un árbol enorme, con las astillas por corona y
 * una cara en el hueco. Levanta los dos brazos de rama (el aviso) y los deja caer. Al morir pierde
 * los brazos, se le apagan los ojos y vuelve a ser un tocón… al que le sale un brote.
 */
import { PixelBuffer } from '../pixel';
import {
  arte,
  azar,
  bulto,
  girado,
  mezcla,
  modela,
  pieza,
  porColor,
  rama,
  tono,
  type Pt,
} from '../pinceles';
import { PI, cristal, curva, vuelta } from './comun';

const W = 130;
const H = 89;
const X0 = 56;
const C = {
  corteza: ['#17100d', '#2c1f17', '#483424', '#694d34', '#8d6c48', '#b59366'],
  dentro: ['#5a3a20', '#94653a', '#c99a5c', '#ecc98c'],
  musgo: ['#1b2f1c', '#31522a', '#52803a', '#86b050'],
  hoja: ['#2c4a1c', '#4f7a2a', '#86ac3c', '#c4d860'],
  seta: ['#7a2c14', '#c85a24', '#f09a4a', '#ffd898'],
  luz: ['#7a2a08', '#e87a18', '#ffc040', '#fff4b0'],
} as const;

interface Pose {
  t?: number;
  dx?: number;
  gira?: number;
  /** El alto del tronco (1). */
  k?: number;
  /** Los brazos: el codo y la punta de cada uno (cerca y lejos), respecto al hombro. */
  cerca?: readonly [Pt, Pt];
  lejos?: readonly [Pt, Pt];
  ojo?: number;
  boca?: number;
  golpe?: number;
  /** Los brazos, caídos en el suelo. */
  sin?: boolean;
  brote?: number;
}

/** Las astillas de la corona: lo que sube el borde según el ancho (-1 a 1). */
const PICOS = [
  [-0.86, 9],
  [-0.46, 17],
  [-0.05, 11],
  [0.34, 20],
  [0.78, 12],
] as const;
const astilla = (n: number) =>
  Math.max(0, ...PICOS.map(([c, h]) => h * (1 - Math.abs(n - c) / 0.24)));

function tocon(p: Pose): PixelBuffer {
  const b = new PixelBuffer(W, H);
  const t = p.t ?? 0;
  const suelo = H - 2;
  const X = X0 + (p.dx ?? 0);
  const k = p.k ?? 1;
  const a = p.gira ?? 0;
  const alto = 44 * k;
  const g = girado([X, suelo - 5], a);
  // Una maza de raíz: un nudo de madera con pinchos (nada de manos).
  const maza = (z: Pt, an: number, luz: number) => {
    pieza(b, (q) => {
      for (const d of [-1.9, -1.1, -0.35, 0.4, 1.15, 1.95])
        cristal(
          q,
          [z[0] + Math.cos(an + d) * 4, z[1] + Math.sin(an + d) * 4],
          [z[0] + Math.cos(an + d) * 11.5, z[1] + Math.sin(an + d) * 11.5],
          2.2,
          C.dentro,
          luz - 0.1,
        );
      modela(q, [bulto(z[0], z[1], 7.4, 6.4, an)], C.corteza, {
        luz: luz - 0.02,
        tex: (x, y) => (Math.hypot(x - z[0] + 1, y - z[1]) % 3 < 1 ? -0.2 : 0.04),
      });
    });
  };
  // Un brazo: dos raíces trenzadas, con su codo, y la maza al final.
  const brazo = (h: Pt, [co, fin]: readonly [Pt, Pt], lejos: boolean) => {
    const luz = lejos ? -0.26 : -0.08;
    const c: Pt = [h[0] + co[0], h[1] + co[1]];
    const z: Pt = [h[0] + fin[0], Math.min(suelo - 9, h[1] + fin[1])];
    const an = Math.atan2(z[1] - c[1], z[0] - c[0]);
    const eje = [
      ...curva(h, [mezcla(h[0], c[0], 0.6), mezcla(h[1], c[1], 0.5) - 2], c, 6),
      ...curva(c, c, z, 6).slice(1),
    ];
    const hebra = (s: number, g0: number, g1: number, l: number) =>
      pieza(b, (q) =>
        rama(
          q,
          eje.map(([x, y], i): Pt => {
            const o = Math.sin(i * 1.15 + s * 1.57) * 2.6;
            const [m, n] = [eje[Math.max(0, i - 1)]!, eje[Math.min(eje.length - 1, i + 1)]!];
            const w = Math.atan2(n[1] - m[1], n[0] - m[0]);
            return [x - Math.sin(w) * o, y + Math.cos(w) * o];
          }),
          g0,
          g1,
          C.corteza,
          l,
        ),
      );
    hebra(-1, 6.4, 3.6, luz - 0.14);
    hebra(1, 6.6, 4, luz + 0.06);
    pieza(b, (q) => cristal(q, c, [c[0] - 5, c[1] - 9], 2.2, C.corteza, luz));
    maza(z, an, luz);
    for (let i = 0; i < 9; i++) {
      const u = azar(i * 7 + (lejos ? 3 : 0));
      const x = mezcla(h[0], c[0], u) + (azar(i * 3) - 0.5) * 8 - 2;
      const y = mezcla(h[1], c[1], u) + 1 + Math.sin(t + i) * 0.7;
      b.rect(Math.round(x), Math.round(y), 2, 2, C.hoja[lejos ? i % 2 : 1 + (i % 3)]!);
      b.set(x + 1, y, C.hoja[lejos ? 1 : 3]);
    }
  };
  const hombro = (s: number) => g(s * 13, -(alto - 6));
  if (!p.sin)
    brazo(
      hombro(1),
      p.lejos ?? [
        [14, 9],
        [17 + Math.sin(t), 31],
      ],
      true,
    );
  // Las raíces de detrás.
  const raiz = (x: number, l: number, luz: number) =>
    pieza(b, (q) => {
      const o = g(x * 0.5, -5);
      const z: Pt = [X + x + l, suelo - 1];
      rama(q, curva(o, [X + x + l * 0.35, suelo - 11], z, 6), 8, 2, C.corteza, luz);
    });
  raiz(12, 14, -0.2);
  raiz(-14, -12, -0.16);

  // El tronco: cada píxel, de vuelta al tocón derecho.
  const [ca, sa] = [Math.cos(a), Math.sin(a)];
  pieza(b, (q) => {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const [dx, dy] = [x + 0.5 - X, y + 0.5 - (suelo - 5)];
        const u = dx * ca + dy * sa;
        const v = (dx * sa - dy * ca) / alto; // 0 abajo, 1 arriba
        if (v < -0.06) continue;
        const r =
          16.5 +
          6 * Math.max(0, 0.42 - v) ** 2 * 5 +
          Math.sin(v * 9) * 0.8 +
          (v > 0.8 ? (v - 0.8) * 9 : 0);
        const n = u / r;
        if (Math.abs(n) > 1) continue;
        const sube = astilla(n) * Math.sqrt(k);
        const lomo = 3 * Math.sqrt(1 - n * n);
        if (v > 1 + (sube - lomo * 0.4) / alto) continue;
        if (v > 1 - (lomo - 2) / alto) {
          // La madera rota de las astillas, clara, con sus vetas.
          q.set(
            x,
            y,
            tono(
              C.dentro,
              0.72 - n * 0.3 - (Math.floor(u + 40) % 3 === 0 ? 0.3 : 0) + (v - 1) * 0.5,
              x,
              y,
              0.4,
            ),
          );
          continue;
        }
        const surco = azar(
          Math.floor((u + Math.sin(v * 7 + Math.floor(u / 5)) * 1.6 + 60) / 2.2) * 7,
        );
        const corte = azar(Math.floor((u + 60) / 4) * 13 + Math.floor(v * 7) * 5) > 0.86;
        q.set(
          x,
          y,
          tono(
            C.corteza,
            0.6 - n * 0.34 - n * n * 0.16 + (surco - 0.5) * 0.42 - (corte ? 0.2 : 0),
            x,
            y,
            0.35,
          ),
        );
      }
  });
  raiz(-9, -15, 0.05);
  raiz(4, 17, 0.02);
  raiz(-3, 4, 0.08);

  // La cara, en el hueco: dos ojos en uve y una boca de astillas.
  const cy = -alto * 0.62;
  const boca = p.boca ?? 0.2;
  const hueco = (pts: readonly Pt[]) => {
    b.poly(
      pts.map(([x, y]) => g(x, y)),
      '#0d0809',
    );
  };
  hueco([
    [-7, cy - 7],
    [2, cy - 2.6],
    [1, cy + 1.6],
    [-5, cy + 1],
  ]);
  hueco([
    [15, cy - 7],
    [7, cy - 2.6],
    [8, cy + 1.6],
    [13, cy + 0.6],
  ]);
  const on = p.ojo ?? 1;
  if (on > 0)
    for (const x of [-1.6, 10.6]) {
      const [ex, ey] = g(x, cy - 0.8);
      b.ellipse(ex, ey, 2.4, 1.9 * on, C.luz[1]);
      b.ellipse(ex, ey, 1.4, 1.3 * on, C.luz[2]);
      if (on > 0.6) b.set(ex, ey, C.luz[3]);
    }
  // Las cejas de corteza.
  pieza(b, (q) => {
    rama(q, [g(-9, cy - 9), g(2.6, cy - 4)], 3.4, 2.6, C.corteza, 0.14);
    rama(q, [g(16, cy - 9), g(6.4, cy - 4)], 3.4, 2.6, C.corteza, -0.02);
  });
  const by = cy + 7;
  const ab = 3 + boca * 9;
  hueco([
    [-7, by],
    [0, by + 1.4],
    [8, by + 1.4],
    [14, by - 0.6],
    [12, by + ab * 0.8],
    [4, by + ab],
    [-4, by + ab * 0.85],
  ]);
  if (boca > 0.5) {
    const [mx, my] = g(4, by + ab * 0.62);
    b.ellipse(mx, my, 5, ab * 0.24, C.luz[0]);
    b.ellipse(mx, my, 3, ab * 0.13, C.luz[1]);
  }
  for (const [x, s] of [
    [-4.4, 1],
    [0.6, 1],
    [5.6, 1],
    [10.4, 1],
    [-1.6, -1],
    [3.4, -1],
    [8.4, -1],
  ] as const) {
    const y = s > 0 ? by + 0.8 : by + ab * 0.94;
    b.poly(
      [g(x - 1.7, y), g(x + 1.7, y), g(x + 0.2, y + s * (2 + boca * 2.4))],
      (_x, Y) => C.dentro[(Y & 1) === 0 ? 3 : 2]!,
    );
  }

  // Musgo en el borde y por el costado, y setas de yesca.
  for (let i = 0; i < 110; i++) {
    const n = -0.98 + azar(i * 3) * 1.5;
    const baja = azar(i * 5) ** 2 * (n < -0.4 ? 24 : 7);
    const [x, y] = g(n * 18, -(alto - 1 - baja));
    b.setIfFilled(
      Math.round(x),
      Math.round(y),
      C.musgo[Math.min(3, Math.floor(azar(i * 11) * 4))]!,
    );
  }
  for (const [x, y, r] of [
    [-18, 0.34, 5.6],
    [-17.4, 0.48, 4.2],
    [16, 0.3, 4],
  ] as const)
    pieza(b, (q) => {
      const [sx, sy] = g(x, -alto * y);
      q.ellipse(sx, sy, r, 2.3, (X2, Y2, d) =>
        Y2 > sy + 0.5 ? C.seta[0] : tono(C.seta, 0.75 - d * 0.3 - (X2 - sx) * 0.04, X2, Y2),
      );
    });
  if (p.brote) {
    const o = g(-1, -alto + 1);
    const l = 11 * p.brote;
    pieza(b, (q) => {
      rama(q, [o, [o[0] + 1, o[1] - l]], 1.6, 1.2, C.hoja, 0.1);
      q.poly(
        [
          [o[0] + 1, o[1] - l + 2],
          [o[0] - 7 * p.brote!, o[1] - l - 3],
          [o[0] - 1, o[1] - l - 4],
        ],
        C.hoja[3],
      );
      q.poly(
        [
          [o[0] + 1, o[1] - l + 2],
          [o[0] + 8 * p.brote!, o[1] - l - 4],
          [o[0] + 3, o[1] - l - 5],
        ],
        C.hoja[2],
      );
    });
  }
  if (p.sin) {
    // Los brazos, en el suelo.
    pieza(b, (q) =>
      rama(
        q,
        curva([X + 22, suelo - 3], [X + 34, suelo - 10], [X + 47, suelo - 5], 6),
        6,
        4,
        C.corteza,
        -0.1,
      ),
    );
    maza([X + 51, suelo - 9], 0.2, -0.1);
    pieza(b, (q) =>
      rama(
        q,
        curva([X - 20, suelo - 3], [X - 29, suelo - 9], [X - 37, suelo - 3], 6),
        6,
        2.4,
        C.corteza,
        0,
      ),
    );
  } else
    brazo(
      hombro(-1),
      p.cerca ?? [
        [-12, 13],
        [-8 + Math.sin(t + 1), 34],
      ],
      false,
    );
  if (p.golpe !== undefined)
    // La tierra que salta, y raíces que asoman.
    for (let i = 0; i < 26; i++) {
      const u = p.golpe;
      const x = X + 40 + (azar(i * 3) - 0.5) * (22 + u * 30);
      const y = suelo - 1 - Math.sin(Math.min(1, u) * PI * 0.8 + 0.2) * azar(i * 7) * 20;
      if (x > W - 4) continue;
      b.rect(
        Math.round(x),
        Math.round(y),
        i % 3 ? 2 : 3,
        2,
        i % 4 ? C.corteza[2 + (i % 3)]! : C.musgo[2],
      );
    }
  return b;
}

const ARRIBA: Pick<Pose, 'cerca' | 'lejos'> = {
  cerca: [
    [-13, -9],
    [-4, -25],
  ],
  lejos: [
    [9, -12],
    [16, -27],
  ],
};
const ABAJO: Pick<Pose, 'cerca' | 'lejos'> = {
  cerca: [
    [14, 3],
    [35, 26],
  ],
  lejos: [
    [16, 2],
    [30, 22],
  ],
};

export const toconArt = porColor(1, () => {
  const a = tocon;
  const fin: Pose = { sin: true, k: 0.6, ojo: 0, boca: 0 };
  return arte(
    'grande',
    'tocon',
    {
      idle: vuelta(12, (t, i) =>
        a({
          t,
          k: 1 - (Math.sin(t) > 0.2 ? 0.02 : 0),
          gira: Math.sin(t) * 0.018,
          ojo: i === 8 ? 0.15 : 1,
          boca: 0.2 + 0.12 * Math.sin(t),
        }),
      ),
      windup: [
        a({
          t: 1,
          dx: -1,
          gira: -0.05,
          boca: 0.4,
          cerca: [
            [-15, 5],
            [-17, 18],
          ],
          lejos: [
            [13, -2],
            [24, 10],
          ],
        }),
        a({
          t: 1.5,
          dx: -3,
          gira: -0.09,
          boca: 0.7,
          cerca: [
            [-16, -5],
            [-14, -18],
          ],
          lejos: [
            [12, -9],
            [21, -18],
          ],
        }),
        a({ t: 2, dx: -4, gira: -0.13, boca: 1, ...ARRIBA }),
        a({ t: 2.4, dx: -4, gira: -0.14, k: 1.03, boca: 1, ...ARRIBA }),
      ],
      strike: [
        a({
          t: 3,
          dx: 3,
          gira: 0.08,
          boca: 0.9,
          cerca: [
            [13, -8],
            [32, -4],
          ],
          lejos: [
            [16, -7],
            [31, -3],
          ],
        }),
        a({ t: 3.4, dx: 6, gira: 0.17, k: 0.95, boca: 0.8, ...ABAJO, golpe: 0.3 }),
        a({ t: 3.8, dx: 6, gira: 0.16, k: 0.96, boca: 0.5, ...ABAJO, golpe: 0.75 }),
        a({
          t: 4.2,
          dx: 3,
          gira: 0.07,
          boca: 0.3,
          cerca: [
            [2, 13],
            [16, 30],
          ],
          lejos: [
            [16, 6],
            [24, 28],
          ],
          golpe: 1.1,
        }),
      ],
      hurt: [
        a({
          t: 1,
          dx: -4,
          gira: -0.13,
          ojo: 0.15,
          boca: 0.8,
          cerca: [
            [-15, 6],
            [-20, 24],
          ],
        }),
        a({
          t: 1.5,
          dx: -5,
          gira: -0.08,
          ojo: 0.15,
          boca: 0.5,
          cerca: [
            [-14, 9],
            [-16, 29],
          ],
        }),
        a({ t: 2, dx: -3, gira: 0.03, ojo: 0.6, boca: 0.3 }),
        a({ t: 2.5, dx: -1 }),
      ],
      down: [
        a({
          t: 1,
          dx: -4,
          gira: -0.13,
          ojo: 0.15,
          boca: 0.8,
          cerca: [
            [-15, 6],
            [-20, 24],
          ],
        }),
        a({
          t: 1.5,
          dx: -3,
          gira: 0.09,
          ojo: 0.5,
          boca: 1,
          k: 0.96,
          cerca: [
            [-14, 9],
            [-14, 31],
          ],
          lejos: [
            [14, 9],
            [18, 31],
          ],
        }),
        a({ ...fin, t: 2, k: 0.82, ojo: 0.3, boca: 0.5 }),
        a({ ...fin, t: 3 }),
        a({ ...fin, t: 3, brote: 0.5 }),
        a({ ...fin, t: 3, brote: 1 }),
      ],
    },
    { foot: X0, chest: 32, span: 52, big: true },
  );
});
