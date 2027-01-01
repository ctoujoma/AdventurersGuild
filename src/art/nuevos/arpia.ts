/**
 * La Arpía (sierra): mitad mujer, mitad rapaz, con las alas por brazos. Se cierne batiéndolas, sube
 * con las garras recogidas (el aviso) y cae con ellas por delante. Al morir se desploma entre plumas.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pelo, posa } from '../talla';
import { polvo, rayas, tajo } from '../efectos';
import { aEscala, PI, curva, vuelta } from './comun';
import { alaPluma, garras } from './partes';

const W = 124;
const H = 98;
const K = 0.84;
const X0 = 56;
const suelo = H - 2;
const PLUMA = [
  ['#10161f', '#1d2c3a', '#2f4a58', '#4a7078', '#78a098', '#b2cebc'],
  ['#1c0e14', '#381a20', '#5c2c2a', '#8a4a36', '#b87a50', '#e0b480'],
] as const;
const COBER = [
  ['#2a0f16', '#571d22', '#8c3630', '#c0603e', '#e49a5c', '#f8d08c'],
  ['#14121e', '#282640', '#444266', '#6a688e', '#9a98b6', '#ccccd8'],
] as const;
const C = {
  piel: ['#3a2430', '#6e4a50', '#a87c70', '#d4ac92', '#f2d8b8'],
  pico: ['#3c2410', '#845418', '#cc9428', '#f4cc58', '#fff0b0'],
  una: ['#0e0c12', '#25222c', '#4a4652', '#82808c'],
} as const;
const LUZ = ['#5a6a78', '#b0c0c8', '#f0f6f4', '#ffffff'];
const POLVO = ['#5c5448', '#8c8270', '#bcb29c', '#e0d8c4'];

interface Pose {
  t: number;
  dx: number;
  alto: number;
  gira: number;
  /** El aleteo: -1 abajo, 1 arriba. */
  ala: number;
  /** Las garras, desde la cadera, y lo abiertas. */
  pata: Pt;
  abre: number;
  cab: readonly [number, number, number];
  boca: number;
  ojo: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 5,
  gira: 0.16,
  ala: 0.1,
  pata: [1, 13],
  abre: 0.6,
  cab: [0, 0, 0],
  boca: 0.1,
  ojo: 1,
};

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const pl = PLUMA[k]!;
  const co = COBER[k]!;
  const P: Pt = [X0 + p.dx, suelo - 28 - p.alto];
  const g = girado(P, p.gira);
  const pluma = pelo(1.3, 0.12, P, 3.4, 1.9);

  const ala = (lado: 1 | -1) => {
    const f = p.ala;
    const h = g(lado * 4.4 + 0.6, -5.5);
    const c: Pt = [h[0] + lado * 8.5, h[1] - 3 - f * 8];
    const m: Pt = [h[0] + lado * 19, h[1] - 2 - f * 13];
    const a0 = 0.18 - f * 0.95;
    const a1 = 1.25 - f * 0.2;
    alaPluma(
      s,
      h,
      c,
      m,
      {
        n: 8,
        a0: lado > 0 ? a0 : PI - a0,
        a1: lado > 0 ? a1 : PI - a1,
        l0: 23,
        l1: 13,
        g: 4.4,
        luz: lado > 0 ? -0.16 : 0,
      },
      pl,
      co,
    );
  };
  const pata = (cerca: boolean) => {
    const a = g(cerca ? -2.6 : 2.4, 10);
    const z: Pt = [a[0] + p.pata[0] + (cerca ? 0 : 4), a[1] + p.pata[1] - (cerca ? 0 : 1.5)];
    const r = codo(a, z, 8, 9, -1);
    const luz = cerca ? 0 : -0.18;
    s.trazo([r, z], [2.5, 2.3], C.pico, { luz: luz - 0.05 });
    s.masa(tramo(a, r, 5, 2.8), pl, { luz, tex: pluma, une: junta(a, 4) });
    const q = Math.atan2(z[1] - r[1], z[0] - r[0]);
    garras(s, z, q - 0.25, 5 + p.abre * 2.4, C.una, {
      n: 3,
      abre: 0.3 + p.abre * 0.3,
      g: 2.4,
      luz: luz + 0.25,
      gancho: 0.7,
    });
    garras(s, z, q + PI - 0.9, 4, C.una, { n: 1, g: 2, luz: luz + 0.2, gancho: -0.6 });
  };

  // La cola, el ala de lejos y la pata de lejos.
  for (let i = 0; i < 4; i++) {
    const a = PI / 2 + 0.95 - i * 0.24 + p.gira + Math.sin(p.t + i) * 0.05;
    const o = g(-2, 9);
    s.trazo(
      curva(
        o,
        [o[0] + Math.cos(a) * 9, o[1] + Math.sin(a) * 9],
        [o[0] + Math.cos(a + 0.1) * 18, o[1] + Math.sin(a + 0.1) * 18],
        5,
      ),
      (u) => 4.2 * (u > 0.8 ? 1 - (u - 0.8) * 4 : 0.7 + u * 0.4),
      i % 2 ? co : pl,
      { luz: -0.1 + i * 0.04 },
    );
  }
  ala(1);
  pata(false);
  ala(-1);
  // El cuerpo emplumado, con el pecho más claro.
  s.masa([bulto(...g(0, 9), 5.6, 5), bulto(...g(0, 2), 6, 7), bulto(...g(0.5, -3.5), 7, 6.4)], pl, {
    tex: pluma,
    une: [junta(g(-5, -5), 5), junta(g(5, -5), 5)],
  });
  s.masa([bulto(...g(2.4, -3), 4.6, 5.4), bulto(...g(2.2, 3), 3, 4)], co, {
    luz: 0.06,
    tex: pelo(1.5, 0.16, P, 2.6, 1.8),
    sombra: 0.4,
  });
  pata(true);

  // La cabeza: la cara pálida, el pico corto y una melena de plumas al viento.
  const gh = girado(g(4 + p.cab[0], -16 + p.cab[1]), p.cab[2]);
  s.masa(tramo(g(1.5, -7), gh(-1, 4), 3.6, 3), C.piel, { luz: -0.2 });
  const mecha = (
    x: number,
    y: number,
    a: number,
    l: number,
    r: readonly string[],
    luz: number,
    w = 4.4,
  ) => {
    const o = gh(x, y);
    const q = a + p.cab[2] + Math.sin(p.t + x + y) * 0.1;
    s.trazo(
      curva(
        o,
        [o[0] + Math.cos(q) * l * 0.55, o[1] + Math.sin(q) * l * 0.55 - 1.5],
        [o[0] + Math.cos(q - 0.3) * l, o[1] + Math.sin(q - 0.3) * l],
        6,
      ),
      (u) => w * (1 - u) ** 0.55 + 0.5,
      r,
      { luz, sombra: 0.7 },
    );
  };
  mecha(-4, 4, 2.2, 13, pl, -0.14);
  mecha(-5, 2, 2.6, 17, co, -0.06);
  mecha(-5, -1.5, 3, 18, pl, 0.02);
  mecha(-4, -4.5, 3.5, 16, co, 0.05);
  mecha(-1.5, -6, 3.9, 11, pl, 0.06, 3.8);
  s.masa([bulto(...gh(-3.4, -0.6), 6, 6.6)], co, { luz: 0, tex: pelo(2.6, 0.12, P, 4, 1.7) });
  s.masa([bulto(...gh(1.2, -0.6), 5.8, 6.2), bulto(...gh(2.4, 3), 4.4, 4)], C.piel, {
    luz: 0.2,
    sombra: 0.7,
  });
  // El nacimiento del pelo, en pico sobre la frente.
  s.tela(
    [
      gh(-5, -7),
      gh(1, -8),
      gh(5.6, -5.6),
      gh(2.2, -4.6),
      gh(1, -2.6),
      gh(-1.6, -3.4),
      gh(-3, 2.4),
      gh(-5.6, 3),
    ],
    co,
    0.56,
    { sombra: 0.6 },
  );
  const ab = p.boca * 2.4;
  if (ab > 0.6)
    s.trazo(
      curva(gh(3.6, 3.8), gh(5.6, 4.4 + ab), gh(6.6, 4.8 + ab * 1.3), 4),
      [1.9, 0.8],
      C.pico,
      { luz: -0.16 },
    );
  s.trazo(
    curva(gh(4.2, 1.4), gh(8, 1.2), gh(8, 4.6), 6),
    (u) => 3.2 * (1 - u) ** 0.6 + 0.7,
    C.pico,
    { luz: 0.06 },
  );
  // Los ojos, con la pintura corrida hacia la sien.
  if (p.ojo > 0.5) {
    s.masa([bulto(...gh(1.8, 0), 3.1, 2.3)], ['#1a0c10'], { sombra: 0 });
    s.trazo([gh(-1.4, -1), gh(-3.4, -2.6)], [1.6, 0.8], ['#1a0c10'], { sombra: 0 });
    s.trazo([gh(1.1, 0.3), gh(3.1, 0.7)], [2, 1.9], ['#ffd23c'], { sombra: 0 });
    s.punto(...gh(2.6, 0.5), '#1a0c10');
  } else s.trazo([gh(1, 0.4), gh(3.6, 1)], [1, 1], ['#3a1c20'], { sombra: 0 });
  return s;
}

/** En el suelo, con las alas abiertas. */
function caida(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const pl = PLUMA[k]!;
  const co = COBER[k]!;
  const y = suelo;
  const X = X0 + 4;
  alaPluma(
    s,
    [X + 4, y - 7],
    [X + 14, y - 10 - u * 9],
    [X + 25, y - 7 - u * 12],
    { n: 8, a0: 0.05, a1: 0.9, l0: 15, l1: 7, g: 4.2, luz: -0.14 },
    pl,
    co,
  );
  s.masa(
    [bulto(X - 12, y - 4, 6, 4), bulto(X - 3, y - 6, 8, 5.8), bulto(X + 5, y - 6, 7, 5.4)],
    pl,
    {
      tex: pelo(0.2, 0.12, [X, y], 3.4, 1.9),
    },
  );
  s.masa([bulto(X + 2, y - 8.4, 6, 3.4)], co, {
    luz: 0.05,
    tex: pelo(0, 0.16, [X, y], 2.6, 1.8),
    sombra: 0.4,
  });
  for (const o of [0, 4]) {
    s.trazo(
      [
        [X - 15, y - 4 - o],
        [X - 23, y - 7 - o],
      ],
      [2.4, 2.2],
      C.pico,
      { luz: -0.05 },
    );
    garras(s, [X - 23, y - 7 - o], PI + 0.5, 5, C.una, {
      n: 3,
      abre: 0.5,
      g: 2.2,
      luz: 0.25,
      gancho: 0.6,
    });
  }
  for (const [a, l, r] of [
    [0.3, 12, pl],
    [-0.1, 13, co],
    [-0.5, 10, pl],
  ] as const)
    s.trazo(
      [
        [X + 17, y - 6],
        [X + 17 + Math.cos(a) * l, y - 5 + Math.sin(a) * l],
      ],
      (v) => 3.8 * (1 - v) ** 0.6 + 0.5,
      r,
      { sombra: 0.6 },
    );
  s.masa([bulto(X + 14, y - 5.4, 5.4, 5)], C.piel, { luz: 0.06 });
  s.trazo(
    curva([X + 13, y - 9], [X + 12, y - 14], [X + 8.4, y - 13.6], 6),
    (v) => 3.6 * (1 - v) ** 0.6 + 0.7,
    C.pico,
  );
  s.punto(X + 15, y - 7, C.piel[0]).punto(X + 16, y - 7, C.piel[0]);
  alaPluma(
    s,
    [X + 1, y - 8],
    [X - 9, y - 12 - u * 9],
    [X - 21, y - 9 - u * 12],
    { n: 8, a0: PI - 0.05, a1: PI - 0.9, l0: 16, l1: 7, g: 4.4 },
    pl,
    co,
  );
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

/** Plumas sueltas que bajan meciéndose. */
function sueltas(b: PixelBuffer, k: number, x: number, y: number, u: number): void {
  for (let i = 0; i < 7; i++) {
    const X = x + (((i * 23) % 44) - 22) * (0.5 + u * 0.7) + Math.sin(u * 6 + i) * 2;
    const Y = Math.min(suelo, y + ((i * 13) % 18) + u * 40);
    const c = (i % 2 ? PLUMA : COBER)[k]!;
    b.rect(Math.round(X), Math.round(Y), 2, 1, c[3]!);
    b.set(X + (i % 2 ? 2 : -1), Y - 1, c[4]!);
  }
}

export const arpiaArt = porColor(2, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const SUBE = m({
    dx: -6,
    alto: 20,
    gira: -0.2,
    ala: 1.15,
    pata: [7, 8],
    abre: 0.2,
    cab: [0, 0, -0.1],
    boca: 0.9,
  });
  const CAE = m({
    dx: 17,
    alto: 5,
    gira: -0.5,
    ala: 0.95,
    pata: [17, 9],
    abre: 1,
    cab: [1, 2, 0.1],
    boca: 1,
  });
  const DUELE = m({
    dx: -6,
    alto: 11,
    gira: -0.35,
    ala: -0.5,
    pata: [6, 11],
    abre: 1,
    cab: [-2, 1, -0.5],
    boca: 1,
    ojo: 0,
  });
  return arte(
    'bestia',
    `arpia${k}`,
    {
      idle: vuelta(8, (t) =>
        d(
          m({
            t,
            ala: 0.1 + Math.sin(t) * 0.85,
            alto: 5 - Math.sin(t + 0.9) * 2,
            pata: [1 + Math.sin(t) * 0.6, 13],
          }),
        ),
      ),
      windup: hacia(QUIETO, SUBE, 4).map(d),
      strike: [
        con(entre(SUBE, CAE, 0.6), (b) => rayas(b, X0 - 6, suelo - 54, suelo - 26, 18, LUZ, 2, 5)),
        con(CAE, (b) => {
          tajo(b, [X0 + 24, suelo - 30], 24, 6, -0.9, 0.7, LUZ);
          tajo(b, [X0 + 22, suelo - 25], 22, 5, -0.8, 0.8, LUZ);
        }),
        con(m({ t: 1, ala: 0.4, alto: 7 }, CAE), (b) =>
          tajo(b, [X0 + 24, suelo - 28], 24, 5, -0.5, 0.8, LUZ, 0.6),
        ),
        d(entre(CAE, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map((p, i) =>
        con(p, (b) => sueltas(b, k, X0 - 4, suelo - 60, i * 0.25)),
      ),
      down: [
        d(DUELE),
        con(m({ alto: 4, gira: -0.8, ala: 0.9 }, DUELE), (b) => sueltas(b, k, X0, suelo - 62, 0.2)),
        (() => {
          const b = caida(k, 1);
          polvo(b, X0, suelo, 0.35, 50, POLVO, { n: 9 });
          sueltas(b, k, X0, suelo - 60, 0.45);
          return b;
        })(),
        (() => {
          const b = caida(k, 0.35);
          sueltas(b, k, X0, suelo - 60, 0.8);
          return b;
        })(),
        caida(k, 0),
      ],
    },
    aEscala(K, { foot: X0, chest: 36, span: 30, vuela: 10 }),
  );
});
