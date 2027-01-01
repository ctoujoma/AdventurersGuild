/**
 * El Espantapájaros (bosque; encargos: «una maldición vieja»): la calabaza encendida, el palo por
 * pierna y una hoz atada a cada manga. Gira sobre el palo con las hoces en alto (el aviso) y siega.
 * Al morir se deshace en paja y la calabaza rueda, apagada.
 */
import { arte, azar, bulto, girado, porColor, type Pt } from '../pinceles';
import type { PixelBuffer } from '../pixel';
import { Talla, posa } from '../talla';
import { salta, tajo } from '../efectos';
import { PI, aEscala, curva, vuelta } from './comun';

const W = 124;
const H = 75;
const X0 = 61;
const suelo = H - 2;
/** La escala a la que sale, para que ande cerca de los demás corrientes. */
const K = 0.84;
const ROPA = [
  ['#15101c', '#2a1f34', '#443352', '#66507a', '#8c74a0', '#b49cc4'],
  ['#0f1a18', '#1c302a', '#2e4c3e', '#486e56', '#6c9676', '#a0c0a0'],
] as const;
const CAL = [
  ['#42120a', '#7c2a0c', '#b84c12', '#e67a1e', '#fba73c', '#ffd88a'],
  ['#262c18', '#47532a', '#6f7f42', '#9aab62', '#c6d08e', '#f0eed0'],
] as const;
const C = {
  paja: ['#4e3412', '#84601e', '#bc9434', '#e6c45a', '#fcec9c'],
  palo: ['#1e140e', '#3e2a1a', '#64462c', '#8e6840', '#b89464'],
  hoz: ['#1c1e28', '#3e4250', '#70788a', '#a8b2c0', '#e0e8ee', '#ffffff'],
} as const;
const FILO = ['#70788a', '#c8d2dc', '#ffffff', '#ffffff'];
const CARA = [
  'Y..........Y',
  'YYY......YYY',
  '.YWW....WWY.',
  '..Y......Y..',
  '............',
  'Y..YY..YY..Y',
  'YYYWWYYWWYYY',
  '.Y.YYWWYY.Y.',
  '....Y..Y....',
];

interface Pose {
  t: number;
  dx: number;
  dy: number;
  a: number;
  /** Las mangas (ángulo desde el hombro) y las hoces (ángulo propio). */
  cerca: readonly [number, number];
  lejos: readonly [number, number];
  cab: number;
  fuego: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  dy: 0,
  a: 0,
  cerca: [2.55, 1.9],
  lejos: [0.3, 0.2],
  cab: 0,
  fuego: 1,
};

/** Un manojo de paja que sale de `o` hacia `a`. */
function mata(s: Talla, o: Pt, a: number, n: number, l: number, semilla: number, abre = 1.5): void {
  for (let i = 0; i < n; i++) {
    const w = a + (i / (n - 1) - 0.5) * abre;
    const d = l * (0.65 + azar(i * 3 + semilla) * 0.6);
    s.trazo(
      [
        o,
        [o[0] + Math.cos(w) * d * 0.6, o[1] + Math.sin(w) * d * 0.6],
        [o[0] + Math.cos(w) * d, o[1] + Math.sin(w) * d + d * 0.12],
      ],
      [2.2, 0.8],
      C.paja,
      {
        luz: (azar(i * 7 + semilla) - 0.4) * 0.5,
        sombra: 0.4,
      },
    );
  }
}

function hoz(s: Talla, o: Pt, a: number, luz: number): void {
  const g = girado(o, a);
  s.trazo([g(-5, 0), g(7, 0)], [2.8, 2.6], C.palo, { luz: 0.1 + luz });
  // La hoja: una media luna, ancha en medio, con el filo por dentro.
  const arco = (r: number) =>
    Array.from({ length: 13 }, (_, i): Pt => {
      const w = -PI * 0.52 + (i / 12) * PI * 1.12;
      return g(8.5 + Math.cos(w) * r, 9 + Math.sin(w) * r);
    });
  s.trazo(arco(9.4), (u) => 0.9 + 4.6 * Math.sin(PI * Math.min(1, 0.1 + u * 0.92)) ** 0.8, C.hoz, {
    luz: luz * 0.8 + 0.06,
  });
  s.trazo(arco(8), (u) => 1.5 * Math.sin(PI * Math.min(1, 0.06 + u * 0.92)), C.hoz, {
    luz: 0.5 + luz * 0.6,
    sombra: 0,
  });
  s.masa([bulto(...g(7, 0.4), 1.9, 2.1)], C.hoz, { luz: -0.14 + luz });
}

function calabaza(s: Talla, o: Pt, a: number, k: number, fuego: number): void {
  const R = CAL[k]!;
  const g = girado(o, a);
  s.trazo([g(0, -6), g(-0.6, -10.5), g(-4, -12.5)], [4, 2.4], C.palo, { luz: 0.1 });
  s.forma([o[0] - 14, o[1] - 13, o[0] + 14, o[1] + 13], R, (x, y) => {
    const [dx, dy] = [x - o[0], y - o[1]];
    const u = (dx * Math.cos(a) + dy * Math.sin(a)) / 10.8;
    const v = (-dx * Math.sin(a) + dy * Math.cos(a)) / 9;
    // Los gajos: el borde se hunde un poco entre uno y otro.
    const d = u * u + v * v;
    if (d > 1 - 0.05 * Math.abs(Math.cos(u * 4.6))) return undefined;
    const gajo = Math.abs(
      Math.cos(
        Math.asin(Math.max(-1, Math.min(1, u / Math.sqrt(Math.max(0.05, 1 - v * v * 0.9))))) * 3.1 +
          0.5,
      ),
    );
    return (
      0.72 -
      (dx / 10.8) * 0.2 -
      (dy / 9) * 0.3 -
      (gajo < 0.24 ? 0.2 : 0) +
      (gajo > 0.9 ? 0.06 : 0) -
      d * 0.12
    );
  });
  // La cara, recortada: encendida por dentro, o negra.
  const c = s.en(g(1.5, 0.6));
  s.estampa((q) => {
    CARA.forEach((f, j) => {
      for (let i = 0; i < f.length; i++) {
        if (f[i] === '.') continue;
        const col =
          fuego > 0.6
            ? f[i] === 'W'
              ? '#fffbd0'
              : '#ffd23c'
            : fuego > 0.15
              ? f[i] === 'W'
                ? '#ffb020'
                : '#c85a10'
              : '#1e0806';
        q.set(c[0] - 6 + i, c[1] - 4 + j, col);
      }
    });
  }, 1.1);
}

function sombrero(s: Talla, o: Pt, a: number, k: number): void {
  const g = girado(o, a);
  s.masa(
    [
      bulto(...g(0, -9), 7, 4.4, a),
      bulto(...g(-1.4, -13), 5, 4, a),
      bulto(...g(-5, -16.6), 3, 2.6, a),
      bulto(...g(-8, -17.4), 1.8, 1.6, a),
    ],
    C.paja,
    {
      luz: -0.04,
      tex: (x, y) => (Math.floor((x + y * 0.5) * 0.9) % 3 === 0 ? -0.13 : 0),
    },
  );
  s.trazo([g(-5.5, -9.6), g(0, -8.8), g(5.8, -9.8)], [2.4, 2.4], ROPA[k]!, {
    luz: 0.1,
    sombra: 0.5,
  });
  s.trazo(
    [g(-15, -4.4), g(-7, -7.4), g(6, -7.8), g(15, -6)],
    (u) => 1.4 + 3 * Math.sin(PI * (0.06 + u * 0.88)),
    C.paja,
    {
      luz: 0.12,
      tex: (x, y) => (Math.floor(x * 0.8 - y * 0.4) % 3 === 0 ? -0.12 : 0),
    },
  );
}

function espanta(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const R = ROPA[k]!;
  const g = girado([X0 + p.dx, suelo - p.dy], p.a);
  const h = (x: number, y: number): Pt => g(x + Math.sin(p.t) * 0.5, y);
  const pliega = (x: number, y: number) =>
    Math.sin((x - X0 - p.dx) * 0.85 + y * 0.12) > 0.7 ? -0.16 : 0;
  s.trazo([h(0, -26), g(0, -0.5)], [4, 2.8], C.palo, {
    luz: 0.06,
    tex: (_x, y) => (Math.floor(y) % 5 === 0 ? -0.12 : 0),
  });
  const manga = (x: number, [w, wh]: readonly [number, number], luz: number) => {
    const o = h(x, -27.5);
    const z: Pt = [o[0] + Math.cos(w) * 14, o[1] + Math.sin(w) * 14];
    const v: Pt = [o[0] + Math.cos(w) * 19, o[1] + Math.sin(w) * 19];
    hoz(s, v, wh, luz);
    mata(s, z, w, 8, 7.5, x * 3 + 20, 1.1);
    s.trazo(curva(o, [(o[0] + z[0]) / 2, (o[1] + z[1]) / 2 + 2], z, 6), [7.6, 10.4], R, {
      luz,
      tex: (a, b) => (Math.sin((a * Math.cos(w) + b * Math.sin(w)) * 1.1) > 0.75 ? -0.14 : 0),
      une: { x: o[0], y: o[1], r: 6 },
    });
    // El puño, roto en picos.
    for (const d of [-3.6, 0, 3.6]) {
      const c: Pt = [z[0] - Math.sin(w) * d, z[1] + Math.cos(w) * d];
      s.trazo([c, [c[0] + Math.cos(w) * 4, c[1] + Math.sin(w) * 4]], [3.8, 0.8], R, {
        luz: luz - 0.06,
        sombra: 0.5,
      });
    }
  };
  manga(5.5, [p.lejos[0] + Math.sin(p.t) * 0.06, p.lejos[1]], -0.2);

  // El gabán, con el bajo hecho jirones y la paja que asoma.
  mata(s, h(0, -12), PI / 2, 13, 9, 40, 1.7);
  s.masa([bulto(...h(0, -25), 8.6, 7.6), bulto(...h(-0.4, -17), 8.8, 7)], R, {
    luz: 0.02,
    tex: pliega,
  });
  for (let i = -4; i <= 4; i++) {
    const o = h(i * 2.1, -13.5);
    const l = 5 + azar(i * 5 + 60) * 6;
    s.trazo(
      [
        o,
        [o[0] + Math.sin(p.t + i) * 0.4, o[1] + l * 0.6],
        [o[0] + Math.sin(p.t + i) * 0.9 - p.dx * 0.1, o[1] + l],
      ],
      [4, 1.2],
      R,
      { luz: -0.02 - i * 0.02, une: { x: o[0], y: o[1], r: 4 }, sombra: 0.5 },
    );
  }
  // La raja de delante, con los botones, y el remiendo.
  s.trazo([h(3.4, -31), h(4, -22), h(3.4, -12)], [1, 1], R, { luz: -0.5, sombra: 0 });
  const rem = h(-4.5, -19.5);
  s.forma(
    [rem[0] - 3, rem[1] - 3, rem[0] + 3, rem[1] + 3],
    CAL[k]!,
    (x, y) =>
      Math.abs(x - rem[0]) < 2.9 && Math.abs(y - rem[1]) < 2.9
        ? (Math.floor(x) + Math.floor(y)) % 2
          ? 0.3
          : 0.56
        : undefined,
    { sombra: 0.7, motas: true, trama: 0 },
  );
  for (const y of [-26, -21, -16]) s.punto(...h(5.6, y), C.paja[4]);
  // El cuello de paja, la cabeza y el sombrero.
  mata(s, h(1, -31.5), PI * 0.5, 13, 7, 10, 2.9);
  const c = h(1.5, -38.5);
  const ca = p.a + p.cab + Math.sin(p.t - 0.7) * 0.05;
  calabaza(s, c, ca, k, p.fuego);
  sombrero(s, c, ca - 0.1, k);
  manga(-4.5, [p.cerca[0] + Math.sin(p.t + 1) * 0.06, p.cerca[1]], 0.05);
  return s;
}

/** El montón: paja, trapo y la calabaza que rueda. */
function monton(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const R = ROPA[k]!;
  const X = X0 - 2;
  s.trazo(
    [
      [X - 5, suelo - 2],
      [X - 13, suelo - 19],
    ],
    [3, 4],
    C.palo,
  );
  hoz(s, [X - 27, suelo - 3 - (1 - u) * 8], -0.62 - (1 - u), 0);
  mata(s, [X - 8, suelo - 1], PI * 1.4, 16, 14, 3);
  mata(s, [X + 9, suelo - 1], PI * 1.65, 16, 13, 31);
  s.masa([bulto(X - 3, suelo - 4, 15, 5.5 + (1 - u) * 5), bulto(X + 8, suelo - 3, 9, 4)], R, {
    luz: 0.05,
    tex: (x, y) => (Math.sin(x * 0.8 + y * 0.3) > 0.7 ? -0.16 : 0),
  });
  mata(s, [X - 2, suelo - 6], PI * 1.5, 12, 7, 70);
  const c: Pt = [X + 15 + u * 15, suelo - 8.4 - (1 - u) * 15];
  s.trazo(
    [
      [X + 4 + u * 3, suelo - 2],
      [X + 14, suelo - 4 - (1 - u) * 3],
      [X + 24, suelo - 1.4],
    ],
    [2.6, 2.6],
    C.paja,
    { luz: 0.02 },
  );
  calabaza(s, c, u * 1.9, k, 0);
  const b = s.revela();
  if (u < 1)
    salta(b, [(X - 2) * K, b.h - 12], 0.25 + u * 0.4, C.paja.slice(1), {
      n: 16,
      lejos: 26,
      alto: 30,
    });
  return b;
}

export const espantapajarosArt = porColor(2, (k) => {
  const { m, d, con } = posa<Pose>((p) => espanta(p, k), QUIETO);
  const duele = m({
    t: 1,
    dx: -3,
    a: -0.24,
    cab: -0.3,
    fuego: 0.3,
    cerca: [2.9, 2.5],
    lejos: [0.5, -0.4],
  });
  const o = (p: Pose): Pt => [(X0 + p.dx) * K, (suelo - 25) * K + 1];
  return arte(
    'muerto',
    'espantapajaros',
    {
      idle: vuelta(12, (t, i) => d(m({ t, a: Math.sin(t) * 0.035, fuego: i === 5 ? 0.3 : 1 }))),
      windup: [
        m({ t: 1, dx: -1, a: -0.06, cerca: [3.1, 2.6], lejos: [-0.2, -0.4] }),
        m({ t: 1.6, dx: -3, a: -0.12, cerca: [3.8, 3.6], lejos: [-0.8, -1.1], cab: -0.1 }),
        m({ t: 2.2, dx: -4, dy: 2, a: -0.17, cerca: [4.2, 4.2], lejos: [-1.1, -1.6], cab: -0.15 }),
        m({
          t: 2.6,
          dx: -4,
          dy: 2,
          a: -0.18,
          cerca: [4.25, 4.3],
          lejos: [-1.15, -1.65],
          cab: -0.16,
        }),
      ].map(d),
      strike: [
        con(m({ t: 3, dx: 3, dy: 3, a: 0.06, cerca: [5.6, 5.6], lejos: [-0.5, -0.6] }), (b) =>
          tajo(b, o(QUIETO), 32, 8, -2.4, -0.5, FILO),
        ),
        con(m({ t: 3.4, dx: 7, a: 0.2, cerca: [0.4, 0.5], lejos: [0.3, 0.4], cab: 0.1 }), (b) =>
          tajo(b, o(m({ dx: 6 })), 33, 9, -1.3, 0.95, FILO, 0.2),
        ),
        d(m({ t: 3.8, dx: 7, a: 0.18, cerca: [0.55, 0.3], lejos: [0.4, 0.2], cab: 0.1 })),
        d(m({ t: 4.2, dx: 3, a: 0.06, cerca: [1, 0.2], lejos: [0.3, 0.2] })),
      ],
      hurt: [
        duele,
        m({ t: 1.6, dx: -3, a: 0.14, cab: 0.2, fuego: 0.3, cerca: [2.7, 2.6], lejos: [0.6, -0.2] }),
        m({ t: 2.2, dx: -1, a: -0.05, cab: -0.05 }),
      ].map(d),
      down: [
        d(duele),
        d(
          m({
            t: 1.6,
            dx: -3,
            a: 0.22,
            cab: 0.4,
            fuego: 0.3,
            cerca: [2.5, 2.8],
            lejos: [0.8, -0.3],
          }),
        ),
        monton(k, 0.15),
        monton(k, 0.65),
        monton(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 26, span: 24 }),
  );
});
