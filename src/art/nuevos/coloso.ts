/**
 * El Coloso de Lava, guardián de la sierra: un volcán que aprendió a andar. Basalto por fuera, lava por
 * dentro y un cráter en la chepa. Tres ataques: el mazazo (alza los dos puños y los deja caer), la
 * erupción (se encoge y el cráter revienta en bombas) y el peñasco (arranca un trozo de monte y lo
 * tira). Al morir se enfría y se desmorona en un montón de rocas.
 */
import type { PixelBuffer } from '../pixel';
import { arte, azar, bulto, codo, girado, mezcla, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, posa, roca } from '../talla';
import { estacas, onda, orbe, polvo, salta } from '../efectos';
import { PI, vuelta } from './comun';

const W = 206;
const H = 120;
const X0 = 82;
const suelo = H - 2;
const C = {
  roca: ['#0e0c13', '#1e1a23', '#322c36', '#4d454e', '#6f6669', '#968b85', '#c2b7a8'],
  lava: ['#6a1508', '#c0340a', '#f87018', '#ffb438', '#ffec90', '#fffde8'],
  fria: ['#0e0c13', '#17141b', '#221d26', '#2e2831'],
} as const;
const HUMO = ['#2c2830', '#4a444c', '#706a70', '#9a9494'];
const BRASA = ['#b8300a', '#f87018', '#ffc048', '#fff6c0'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  torso: number;
  cab: Pt;
  /** Los puños, desde los pies: lo que van por delante y lo altos que están. */
  m1: Pt;
  m2: Pt;
  /** El cráter: 1, humea; 3, revienta. */
  fuego: number;
  boca: number;
  ojo: number;
  /** El peñasco: dónde (delante, altura) y cómo de grande. */
  piedra: readonly [number, number, number];
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  torso: 0.12,
  cab: [0, 0],
  m1: [15, 13],
  m2: [39, 14],
  fuego: 1,
  boca: 0.1,
  ojo: 1,
  piedra: [0, 0, 0],
};

/** Las grietas del cuerpo, por donde asoma la lava. */
const GRIETAS: readonly (readonly Pt[])[] = [
  [
    [4, -37],
    [7, -30],
    [1, -24],
    [5, -16],
    [1, -9],
  ],
  [
    [7, -30],
    [15, -28],
    [20, -22],
  ],
  [
    [1, -24],
    [-9, -23],
    [-15, -15],
  ],
  [
    [5, -16],
    [13, -12],
    [16, -6],
  ],
  [
    [-9, -23],
    [-14, -31],
  ],
];

function bicho(p: Pose): Talla {
  const s = new Talla(W, H);
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 25 + p.baja];
  const g = girado(P, p.torso);
  const piedra = roca(7, 0.15, P);
  const late = Math.sin(p.t * 2);
  const arde = (pts: readonly Pt[], w: number, luz = 0) =>
    s.trazo(pts, [w, w * 0.5], C.lava.slice(1), {
      luz: luz + 0.06 + late * 0.1,
      sombra: 0,
      trama: 0.5,
    });

  const pierna = (x: number, pie: number, luz: number) => {
    const a = g(x, 2);
    const z: Pt = [X + pie, suelo];
    s.masa(
      [
        bulto(z[0] + 2, z[1] - 4.4, 13, 5.6),
        ...tramo([mezcla(a[0], z[0], 0.6), mezcla(a[1], z[1], 0.5)], [z[0], z[1] - 7], 9, 10),
      ],
      C.roca,
      {
        luz: luz - 0.04,
        tex: piedra,
      },
    );
    s.masa([bulto(a[0], a[1] + 1, 12, 11)], C.roca, { luz, tex: piedra });
    arde(
      [
        [a[0] - 7, a[1] + 11],
        [a[0], a[1] + 13],
        [a[0] + 8, a[1] + 11.4],
      ],
      2.6,
      luz,
    );
    for (const q of [-5, 3, 10])
      s.masa([bulto(z[0] + q, z[1] - 2.2, 3.6, 2.6)], C.roca, { luz: luz + 0.08, sombra: 0.6 });
  };
  const brazo = (h: Pt, m: Pt, luz: number) => {
    const z: Pt = [X + m[0], suelo - m[1]];
    const c = codo(h, z, 24, 23, m[1] > 50 ? 1 : 1);
    const a = Math.atan2(z[1] - c[1], z[0] - c[0]);
    const gz = girado(z, a);
    s.masa([...tramo(h, [mezcla(h[0], c[0], 0.86), mezcla(h[1], c[1], 0.86)], 9.6, 7.4)], C.roca, {
      luz: luz - 0.04,
      tex: piedra,
    });
    s.masa([bulto(c[0], c[1], 6, 6)], C.lava.slice(1), { luz: luz - 0.1 + late * 0.06 });
    s.masa([...tramo([mezcla(c[0], z[0], 0.26), mezcla(c[1], z[1], 0.26)], z, 8, 11.4)], C.roca, {
      luz,
      tex: piedra,
    });
    s.masa([bulto(z[0], z[1], 12.4, 11.6, a)], C.roca, {
      luz: luz + 0.02,
      tex: piedra,
      une: junta(gz(-9, 0), 6),
    });
    for (const y of [-7, -0.4, 6])
      s.masa([bulto(...gz(9.4, y), 4.4, 3.7, a)], C.roca, { luz: luz + 0.08, sombra: 0.7 });
    arde([gz(-20, -3), gz(-13, 1), gz(-7, -3), gz(-1, 1)], 2.2, luz);
  };
  const penasco = () => {
    const [x, y, n] = p.piedra;
    if (n < 1) return;
    const o: Pt = [X + x, suelo - y];
    s.masa(
      [
        bulto(o[0], o[1], n, n * 0.86),
        bulto(o[0] + n * 0.4, o[1] - n * 0.3, n * 0.66, n * 0.6),
        bulto(o[0] - n * 0.4, o[1] + n * 0.2, n * 0.66, n * 0.6),
      ],
      C.roca,
      {
        luz: 0.08,
        tex: roca(5, 0.17, o),
      },
    );
    arde(
      [
        [o[0] - n * 0.6, o[1] - 2],
        [o[0], o[1] + 2],
        [o[0] + n * 0.5, o[1] - 3],
      ],
      2,
    );
  };

  const H1 = g(-8, -30);
  const H2 = g(18, -31);
  brazo(H2, p.m2, -0.2);
  pierna(13, 17, -0.16);

  // El cráter, en la chepa, con lo que le hierve dentro.
  const o = g(-14, -46);
  const f = p.fuego;
  for (const [x, l, i] of [
    [-5, 6, 0],
    [4, 6, 1],
    [-1, 9, 2],
  ] as const)
    s.llama(
      o[0] + x,
      o[1] + 1,
      l * f * (0.85 + 0.25 * Math.sin(p.t * 2 + i * 2)),
      p.t + i,
      C.lava.slice(1),
    );
  s.masa([bulto(o[0], o[1] + 1.4, 9, 3.4, p.torso)], C.lava, { luz: 0.3 + late * 0.1, sombra: 0 });
  // Columnas de basalto, entre la chepa y el cogote.
  for (const [x, l, w, luz] of [
    [14, 9, 6.4, -0.12],
    [8, 15, 7, -0.04],
    [2, 12, 7, 0.04],
  ] as const)
    s.trazo([g(x, -34), g(x - 2, -37 - l)], [w, w - 0.6], C.roca, { luz, sombra: 0.9 });
  // El tronco.
  s.masa(
    [
      bulto(...g(0, -3), 17, 11),
      bulto(...g(2, -14), 20, 13),
      bulto(...g(3, -28), 25, 15),
      bulto(...g(-12, -35), 16, 11, p.torso - 0.2),
    ],
    C.roca,
    { tex: piedra },
  );
  s.tela(
    [g(-26, -36), g(-23, -45.4), g(-17, -43.6), g(-11, -43), g(-5, -45.6), g(0, -38)],
    C.roca,
    (x, y) => 0.6 - (y - o[1]) * 0.03 + piedra(x, y),
    {
      une: junta(g(-12, -37), 13),
    },
  );
  // Lo que se le derrama.
  for (const [x, l] of [
    [-19, 13],
    [-9, 9],
  ] as const)
    arde([g(x, -44), g(x - 1, -44 + l * 0.5), g(x + 0.6, -44 + l)], 3.4, 0.12);
  for (const c of GRIETAS)
    arde(
      c.map(([x, y]) => g(x, y)),
      2.9,
    );
  s.masa([bulto(...g(5, -27), 4.4, 4)], C.lava.slice(2), { luz: 0.16 + late * 0.12, sombra: 0.3 });
  pierna(-12, -16, 0);

  // La cabeza, hundida entre los hombros.
  const gh = girado(g(27 + p.cab[0], -33 + p.cab[1]), p.torso * 0.4);
  const ab = p.boca;
  s.masa([bulto(...gh(1, 6 + ab * 4), 8, 4.6), bulto(...gh(5, 5.4 + ab * 4.6), 5.4, 3.8)], C.roca, {
    luz: -0.06,
    tex: piedra,
  });
  if (ab > 0.2)
    s.masa([bulto(...gh(4, 3.4 + ab * 2), 6.4, 1.6 + ab * 2.4)], C.lava.slice(1), {
      luz: 0.2,
      sombra: 0,
    });
  s.masa([bulto(...gh(0, -1.4), 9.4, 7.4), bulto(...gh(6, 0), 5.4, 4.4)], C.roca, {
    luz: 0.07,
    tex: piedra,
  });
  s.masa([bulto(...gh(4, -2.4), 6.4, 2.4, p.torso * 0.4 + 0.12)], C.roca, {
    luz: 0.16,
    sombra: 0.9,
  });
  if (p.ojo > 0.5)
    for (const x of [2.4, 7.6]) {
      s.masa([bulto(...gh(x, 0.4), 2, 1.5)], C.lava.slice(2), { luz: 0.3, sombra: 0 });
      s.punto(...gh(x, 0.2), C.lava[5]);
    }
  else
    for (const x of [2.4, 7.6])
      s.punto(...gh(x, 0.4), C.roca[0]).punto(...gh(x + 1, 0.4), C.roca[0]);

  // El hombro y el brazo de cerca.
  if (p.piedra[1] > 60) penasco();
  s.masa([bulto(H1[0], H1[1], 13.4, 12.4)], C.roca, { luz: 0.05, tex: piedra });
  brazo(H1, p.m1, 0.04);
  s.masa([bulto(H1[0] - 1, H1[1] - 3, 12, 9)], C.roca, {
    luz: 0.1,
    tex: piedra,
    une: junta([H1[0], H1[1] + 4], 6),
  });
  if (p.piedra[1] <= 60) penasco();
  return s;
}

/** El montón de rocas. `u`: 1, recién caído y aún ardiendo; 0, frío. */
function ruina(u: number): PixelBuffer {
  const s = new Talla(W, H);
  const X = X0 + 4;
  const y = suelo;
  const canto = (x: number, yy: number, n: number, m: number, luz: number, i: number) => {
    const sube = u * azar(i + 4) * 10;
    s.masa(
      [
        bulto(X + x, y - yy - sube, n, m, azar(i) - 0.5),
        bulto(X + x + n * 0.3, y - yy - sube - m * 0.3, n * 0.7, m * 0.7),
      ],
      C.roca,
      {
        luz: luz + azar(i + 9) * 0.1 - 0.05,
        tex: roca(6, 0.16, [X + x, y - yy]),
      },
    );
    if (i % 2 === 0)
      s.trazo(
        [
          [X + x - n * 0.6, y - yy - sube],
          [X + x, y - yy - sube + 2],
          [X + x + n * 0.5, y - yy - sube - 1],
        ],
        [2.4, 1.2],
        u > 0.08 ? C.lava.slice(u > 0.5 ? 1 : 0, u > 0.5 ? 6 : 4) : C.fria,
        {
          luz: u > 0.08 ? 0.05 : -0.1,
          sombra: 0,
        },
      );
  };
  canto(-30, 8, 13, 9, -0.14, 1);
  canto(26, 9, 14, 10, -0.14, 2);
  canto(-4, 20, 15, 11, -0.08, 3);
  canto(-20, 13, 14, 11, 0, 4);
  canto(12, 14, 15, 12, 0.02, 5);
  canto(-40, 5, 9, 6, 0.02, 6);
  canto(42, 5, 10, 6, 0.02, 7);
  canto(-8, 8, 13, 9, 0.06, 8);
  // La cabeza, con los ojos ya apagados.
  const gh = girado([X + 29, y - 8 - u * 8], 0.34);
  s.masa(
    [bulto(...gh(1, 5), 7.6, 4), bulto(...gh(0, -1.4), 9.4, 7.4), bulto(...gh(6, 0), 5.4, 4.4)],
    C.roca,
    { luz: 0.07, tex: roca(7, 0.15, gh(0, 0)) },
  );
  s.trazo([gh(-5, -6), gh(-11, -12)], [6, 1.4], C.roca, { luz: 0.1 });
  s.masa([bulto(...gh(4, -2.4), 6.4, 2.4, 0.4)], C.roca, { luz: 0.16, sombra: 0.9 });
  for (const x of [2.4, 7.6])
    s.masa([bulto(...gh(x, 0.6), 2, 1.5)], u > 0.5 ? C.lava : C.fria, {
      luz: u > 0.5 ? 0.2 : -0.2,
      sombra: 0,
    });
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

const { m, d, con } = posa(bicho, QUIETO);
const ALZA = m({
  dx: -6,
  baja: 1,
  torso: -0.2,
  cab: [-2, -1],
  m1: [-4, 92],
  m2: [24, 94],
  boca: 0.7,
  fuego: 1.4,
});
const GOLPE = m({
  dx: 11,
  baja: 5,
  torso: 0.46,
  cab: [2, 3],
  m1: [47, 12],
  m2: [62, 13],
  boca: 0.9,
  fuego: 1.2,
});
const ENCOGE = m({
  dx: -3,
  baja: 7,
  torso: 0.4,
  cab: [-2, 4],
  m1: [10, 12],
  m2: [36, 12],
  boca: 0,
  fuego: 0.5,
});
const REVIENTA = m({
  dx: 2,
  baja: -1,
  torso: -0.02,
  cab: [-1, -2],
  m1: [6, 20],
  m2: [43, 24],
  boca: 1,
  fuego: 2.6,
});
const ARRANCA = m({
  dx: -2,
  baja: 7,
  torso: 0.44,
  cab: [0, 3],
  m1: [34, 11],
  m2: [46, 14],
  piedra: [45, 10, 10],
});
const LEVANTA = m({
  dx: -5,
  baja: 1,
  torso: -0.16,
  m1: [-2, 88],
  m2: [26, 88],
  boca: 0.6,
  piedra: [14, 97, 15],
});
const LANZA = m({
  dx: 8,
  baja: 3,
  torso: 0.36,
  cab: [1, 2],
  m1: [43, 52],
  m2: [54, 46],
  boca: 0.9,
});
const DUELE = m({
  dx: -7,
  baja: 1,
  torso: -0.14,
  cab: [-4, -2],
  m1: [4, 24],
  m2: [34, 34],
  boca: 0.8,
  ojo: 0,
  fuego: 1.8,
});
const CEDE = m({
  dx: -2,
  baja: 12,
  torso: 0.3,
  cab: [0, 5],
  m1: [20, 11],
  m2: [44, 12],
  ojo: 0,
  boca: 0.4,
  fuego: 0.5,
});

const humo = (b: PixelBuffer, i: number, n: number, y = 74) =>
  polvo(b, X0 - 24, suelo - y - (i % n) * 2, 0.2 + ((i % n) / n) * 0.7, 14, HUMO, {
    n: 4,
    r: 4,
    semilla: 2,
  });

export const colosoArt = porColor(1, () =>
  arte(
    'grande',
    'coloso',
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            torso: 0.12 + Math.sin(t) * 0.02,
            baja: 0.6 + Math.sin(t) * 0.9,
            cab: [0, Math.sin(t - 0.8) * 0.8],
            m2: [39, 14 + Math.sin(t) * 0.8],
            fuego: 1 + Math.sin(t * 2) * 0.12,
          }),
        ),
      ),
      windup: hacia(QUIETO, ALZA, 5).map((p, i) => d({ ...p, t: i * 0.8 })),
      strike: [
        d(entre(ALZA, GOLPE, 0.5)),
        con(GOLPE, (b) => {
          onda(b, X0 + 74, suelo, 0.3, 44, BRASA, [-1, 1], 10);
          salta(b, [X0 + 72, suelo - 6], 0.4, BRASA, { n: 22, lejos: 34, alto: 32, tam: 2 });
          polvo(b, X0 + 70, suelo, 0.3, 60, HUMO, { n: 12 });
        }),
        con(m({ t: 1 }, GOLPE), (b) => {
          onda(b, X0 + 74, suelo, 0.7, 48, BRASA, [-1, 1], 8);
          salta(b, [X0 + 72, suelo - 6], 0.7, BRASA, { n: 18, lejos: 40, alto: 34, tam: 2 });
          polvo(b, X0 + 70, suelo, 0.65, 70, HUMO, { n: 12 });
        }),
        d(entre(GOLPE, QUIETO, 0.55)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map((p, i) =>
        con(
          p,
          (b) =>
            i < 2 &&
            salta(b, [X0 + 6, suelo - 54], 0.3 + i * 0.35, BRASA, {
              n: 12,
              lejos: 20,
              alto: 18,
              tam: 2,
            }),
        ),
      ),
      down: [
        d(DUELE),
        d(CEDE),
        ...[1, 0.55, 0.2].map((u, i) => {
          const b = ruina(u);
          polvo(b, X0 + 4, suelo, 0.25 + i * 0.25, 90, HUMO, { n: 14, semilla: i });
          if (i < 2)
            salta(b, [X0 + 4, suelo - 26], 0.4 + i * 0.3, BRASA, {
              n: 16,
              lejos: 40,
              alto: 26,
              tam: 2,
            });
          return b;
        }),
        ruina(0),
      ],
    },
    {
      foot: X0,
      chest: 46,
      span: 76,
      big: true,
      ataques: [
        {
          que: 'Erupción',
          windup: [...hacia(QUIETO, ENCOGE, 3), m({ baja: 8, fuego: 0.8 }, ENCOGE)].map((p, i) =>
            con({ ...p, t: i }, (b) => humo(b, i, 4, 62)),
          ),
          strike: [
            con(REVIENTA, (b) => {
              for (let i = 0; i < 5; i++)
                orbe(
                  b,
                  [X0 - 22 + i * 9, suelo - 84 - Math.sin((i / 4) * PI) * 18],
                  3 + (i % 2),
                  i,
                  BRASA,
                );
              salta(b, [X0 - 14, suelo - 78], 0.3, BRASA, { n: 20, lejos: 24, alto: 30, tam: 2 });
            }),
            con(m({ t: 1 }, REVIENTA), (b) => {
              for (const [x, y, r] of [
                [34, 92, 4],
                [54, 80, 5],
                [72, 94, 4],
                [90, 74, 5],
              ] as const) {
                orbe(b, [X0 + x, suelo - y], r, x, BRASA);
                for (let j = 1; j < 4; j++)
                  orbe(b, [X0 + x - j * 4, suelo - y - j * 5], r - j, j, HUMO);
              }
            }),
            con(m({ t: 2, fuego: 1.8 }, REVIENTA), (b) => {
              estacas(
                b,
                [
                  [56, 13, -0.3],
                  [72, 21, 0.1],
                  [88, 26, 0.16],
                  [102, 14, 0.4],
                ].map(([x, a, l]) => [X0 + x!, a!, l!] as const),
                suelo,
                1,
                BRASA,
                0.24,
              );
              for (const x of [56, 74, 92])
                salta(b, [X0 + x, suelo - 8], 0.45, BRASA, {
                  n: 9,
                  lejos: 14,
                  alto: 22,
                  tam: 2,
                  semilla: x,
                });
            }),
            con(entre(REVIENTA, QUIETO, 0.5), (b) => {
              estacas(
                b,
                [
                  [56, 13, -0.3],
                  [72, 21, 0.1],
                  [88, 26, 0.16],
                  [102, 14, 0.4],
                ].map(([x, a, l]) => [X0 + x!, a!, l!] as const),
                suelo,
                0.45,
                BRASA,
                0.24,
              );
              polvo(b, X0 + 76, suelo, 0.6, 56, HUMO, { n: 10 });
            }),
          ],
        },
        {
          que: 'Peñasco',
          windup: [
            d(entre(QUIETO, ARRANCA, 0.6)),
            con(ARRANCA, (b) => polvo(b, X0 + 44, suelo, 0.35, 30, HUMO, { n: 7 })),
            d({ ...entre(ARRANCA, LEVANTA, 0.5), piedra: [37, 54, 13] }),
            d(LEVANTA),
            d(m({ t: 1, torso: -0.24 }, LEVANTA)),
          ],
          strike: [
            d({ ...entre(LEVANTA, LANZA, 0.6), piedra: [56, 84, 15] }),
            d({ ...LANZA, piedra: [84, 56, 15] }),
            con(m({ t: 1 }, LANZA), (b) => {
              onda(b, X0 + 100, suelo, 0.35, 30, BRASA, [-1, 1], 9);
              salta(b, [X0 + 100, suelo - 8], 0.45, [...C.roca.slice(2, 6), ...BRASA], {
                n: 26,
                lejos: 30,
                alto: 34,
                tam: 3,
              });
              polvo(b, X0 + 100, suelo, 0.35, 44, HUMO, { n: 10 });
            }),
            d(entre(LANZA, QUIETO, 0.6)),
          ],
        },
      ],
    },
  ),
);
