/**
 * El Mamut de las Lanzas, guardián de la sierra: una montaña de pelo con nieve en el lomo y, clavadas,
 * las lanzas de quienes lo intentaron antes. Tres ataques: el colmillazo (baja la cabeza y barre hacia
 * arriba), el pisotón (se alza de manos y, al caer, el suelo saca carámbanos) y la ventisca (levanta la
 * trompa y sopla nieve). Al morir se le doblan las patas de delante y se echa.
 */
import type { PixelBuffer } from '../pixel';
import { arte, azar, bulto, girado, mezcla, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pelo, posa } from '../talla';
import { estacas, onda, polvo, rafaga, salta, tajo } from '../efectos';
import { ese, vuelta } from './comun';

const W = 204;
const H = 112;
const X0 = 76;
const suelo = H - 2;
const C = {
  pelo: ['#1d0e12', '#37191a', '#582c22', '#7c452b', '#a0633a', '#c18854', '#dfb27e'],
  fleco: ['#180b10', '#2c1417', '#46221e', '#653827', '#874f33', '#a87045'],
  marfil: ['#4c4038', '#8d7c66', '#c6b694', '#ece3c6', '#ffffff'],
  nieve: ['#7c94b0', '#b2c8da', '#e2eff6', '#ffffff'],
  hielo: ['#1f4a72', '#4384ac', '#86c2da', '#ccecf4', '#ffffff'],
  una: ['#241a1c', '#54443f', '#93806f', '#c5b39a'],
  palo: ['#21160f', '#4a321f', '#7a5836', '#a8824f'],
  acero: ['#2b323f', '#5d6a7c', '#9dadbc', '#e6eff4'],
  trapo: ['#2a0c14', '#5e1a22', '#9a3130', '#c9584a'],
} as const;
const NIEVE = ['#7c94b0', '#b2c8da', '#e2eff6', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  /** Lo que se alza de manos (radianes). */
  alza: number;
  cab: readonly [number, number, number];
  /** La trompa, desde la cabeza: los dos tirones de la curva y la punta. */
  tr: readonly [Pt, Pt, Pt];
  /** Las manos, en el aire (0 en el suelo): cuánto, y dónde la de cerca y la de lejos. */
  sube: number;
  mc: Pt;
  ml: Pt;
  ojo: number;
  boca: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  alza: 0,
  cab: [0, 0, 0],
  tr: [
    [18, 12],
    [13, 26],
    [19, 38],
  ],
  sube: 0,
  mc: [30, 16],
  ml: [44, 10],
  ojo: 1,
  boca: 0,
};

function bicho(p: Pose): Talla {
  const s = new Talla(W, H);
  const X = X0 + p.dx;
  const ola = Math.sin(p.t);
  /** El eje: las caderas. */
  const P: Pt = [X - 24, suelo - 28 + p.baja];
  const g = girado(P, -p.alza);
  const lana = pelo(1.35 - p.alza, 0.09, P, 7, 2);

  const pata = (a: Pt, z: Pt, luz: number, mano = false) => {
    const k: Pt = [mezcla(a[0], z[0], 0.5) + (mano ? 1.5 : -2), mezcla(a[1], z[1], 0.52)];
    s.masa(
      [bulto(a[0], a[1], 10.5, 10), ...tramo(a, k, 9.4, 8), ...tramo(k, [z[0], z[1] - 5], 7.6, 7)],
      C.pelo,
      {
        luz: luz - 0.04,
        tex: lana,
        une: junta([a[0], a[1] - 4], 11),
      },
    );
    s.masa([bulto(z[0], z[1] - 3, 8, 4.4)], C.pelo, {
      luz: luz - 0.12,
      une: junta([z[0], z[1] - 7], 6),
    });
    for (const q of [-3, 1, 5])
      s.masa([bulto(z[0] + q, z[1] - 1.4, 2.1, 2)], C.una, { luz: luz + 0.16, sombra: 0.4 });
  };
  const pie = (x: number, paso = 0): Pt => [X + x, suelo - paso];
  const mano = (cerca: boolean): Pt => {
    const f = pie(cerca ? 13 : 25, cerca ? 0 : 1);
    const r = g(...(cerca ? p.mc : p.ml));
    return [mezcla(f[0], r[0], p.sube), mezcla(f[1], r[1], p.sube)];
  };

  // ---- La cabeza (se usa para los dos colmillos, así que va antes).
  const gh = girado(g(50 + p.cab[0], -25 + p.cab[1]), p.cab[2] - p.alza * 0.45);
  const colmillo = (dx: number, dy: number, luz: number) => {
    const pts = ese(
      gh(7 + dx, 9 + dy),
      gh(17 + dx, 31 + dy),
      gh(46 + dx, 27 + dy),
      gh(37 + dx, -4 + dy),
      20,
    );
    s.trazo(pts, (u) => 7.4 * (1 - u) ** 0.6 + 1, C.marfil, { luz });
    // Lo que lleva de hielo.
    for (const [i, l] of [
      [8, 5],
      [10, 7],
      [12, 4],
    ] as const) {
      const [x, y] = pts[i]!;
      s.trazo(
        [
          [x, y + 2],
          [x, y + 2 + l],
        ],
        [2.2, 0.7],
        C.hielo,
        { luz: luz + 0.1, sombra: 0.4 },
      );
    }
  };

  // ---- De atrás adelante.
  s.trazo(
    ese(g(-17, -16), g(-27, -12), g(-26 - ola * 2, 2), g(-24 - ola * 3, 10), 10),
    [4, 1.6],
    C.pelo,
    { luz: -0.12 },
  );
  s.trazo(
    [g(-24 - ola * 3, 8), g(-25 - ola * 3, 14), g(-24.4 - ola * 3.4, 20)],
    [4.6, 0.8],
    C.fleco,
    { luz: 0.12 },
  );
  pata(g(4, -3), pie(-14, 1), -0.2);
  pata(g(40, -6), mano(false), -0.2, true);
  colmillo(6, -3, -0.2);

  // El cuerpo: grupa caída, panza y la joroba de los hombros.
  s.masa(
    [
      bulto(...g(-2, -12), 18, 16.5),
      bulto(...g(14, -15), 21, 17),
      bulto(...g(31, -21), 19, 20),
      bulto(...g(30, -31), 13, 11),
    ],
    C.pelo,
    { tex: lana },
  );
  pata(g(-4, -3), pie(-27), 0);
  pata(g(31, -6), mano(true), 0, true);
  // El faldón de lana, con las puntas heladas.
  const f: Pt[] = [g(-17, -8), g(0, -4), g(22, -5), g(45, -12)];
  const n = 13;
  for (let i = n; i >= 0; i--) {
    const u = i / n;
    const [x, y] = g(mezcla(-15, 43, u), 5 + (i % 2) * 4 + azar(i + 3) * 3 - u * 4);
    f.push([x + Math.sin(p.t + i * 0.9) * 0.9, Math.min(y, suelo - 2)]);
    if (i) {
      const q = g(mezcla(-15, 43, (i - 0.5) / n), -2 - u * 3);
      f.push([q[0], Math.min(q[1], suelo - 4)]);
    }
  }
  s.tela(f, C.fleco, (x, y) => 0.72 - (y - g(0, -8)[1]) * 0.022 + lana(x, y) * 1.3, {
    une: junta(g(14, -8), 20),
    sombra: 0.8,
  });
  for (const i of [2, 5, 9, 11]) {
    const u = i / n;
    const [x, y] = g(mezcla(-15, 43, u), 4 + (i % 2) * 4 - u * 4);
    if (y < suelo - 8)
      s.trazo(
        [
          [x, y],
          [x, y + 6],
        ],
        [2.4, 0.7],
        C.hielo,
        { luz: 0.05, sombra: 0.5 },
      );
  }

  // Las lanzas de los que lo intentaron.
  for (const [x, y, a, l, trapo] of [
    [6, -24, -2.05, 23, 1],
    [14, -28, -1.72, 17, 0],
    [-9, -22, -2.5, 15, 0],
  ] as const) {
    const o = g(x, y);
    const q = a - p.alza + ola * 0.015;
    const z: Pt = [o[0] + Math.cos(q) * l, o[1] + Math.sin(q) * l];
    s.trazo([o, z], [1.9, 1.9], C.palo, { luz: 0.1 });
    if (trapo) {
      const v = Math.sin(p.t * 2) * 1.6;
      s.tela(
        [
          z,
          [z[0] - 10, z[1] + 2 + v],
          [z[0] - 7, z[1] + 5],
          [z[0] - 11, z[1] + 8 + v],
          [z[0] + 2.4, z[1] + 7],
        ],
        C.trapo,
        (px) => 0.7 - Math.abs(Math.sin((px - z[0]) * 0.5 + p.t * 2)) * 0.3,
      );
    }
  }
  // La nieve del lomo.
  s.masa(
    [
      bulto(...g(-10, -25.5), 6, 2.6, -p.alza - 0.4),
      bulto(...g(-3, -28.5), 6.4, 3.4, -p.alza - 0.2),
      bulto(...g(6, -30.5), 5, 2.4, -p.alza),
      bulto(...g(17, -36), 5, 2.4, -p.alza - 0.5),
      bulto(...g(24, -40.5), 6.4, 3.8, -p.alza - 0.3),
      bulto(...g(33, -41.5), 7.4, 3.2, -p.alza + 0.1),
      // Lo que resbala por el costado.
      bulto(...g(-1, -25.5), 2.4, 3.6, -p.alza),
      bulto(...g(22, -36), 2.6, 4.4, -p.alza),
      bulto(...g(31, -37.6), 2, 3.6, -p.alza),
    ],
    C.nieve,
    {
      luz: 0.1,
      sombra: 0.9,
      tex: (x, y) => (azar(Math.floor(x * 0.5) * 7 + Math.floor(y * 0.5) * 3) > 0.8 ? -0.14 : 0),
    },
  );

  // ---- La cabeza: cúpula, cara, trompa, oreja y el colmillo de cerca.
  const ab = p.boca;
  if (ab > 0.1)
    s.masa([bulto(...gh(4, 11 + ab * 3), 6, 4), bulto(...gh(9, 13 + ab * 4), 3.4, 2.6)], C.fleco, {
      luz: -0.1,
    });
  const pts = ese(gh(9, 4), gh(...p.tr[0]), gh(...p.tr[1]), gh(...p.tr[2]), 18);
  s.trazo(pts, (u) => 13 * (1 - u) ** 0.8 + 4.4, C.pelo, {
    luz: -0.02,
    tex: (x, y) => {
      // Los anillos, a lo ancho de la trompa.
      let [q, j] = [1e9, 0];
      pts.forEach((v, i) => {
        const r = Math.hypot(v[0] - x, v[1] - y);
        if (r < q) [q, j] = [r, i];
      });
      return j > 5 && j % 2 ? -0.09 : 0.03;
    },
  });
  s.masa(
    [bulto(...gh(-1, 0), 13, 13.5), bulto(...gh(-3, -11), 8.6, 7.6), bulto(...gh(7, 3), 8, 8.4)],
    C.pelo,
    { luz: 0.05, tex: lana, une: [junta(gh(-10, 2), 7), junta(gh(11, 7), 5)] },
  );
  // El flequillo y la barba, a mechones.
  for (const [x, y, a, l] of [
    [-7, -15, 1.9, 9],
    [-3, -17, 1.6, 10],
    [1, -16, 1.3, 9],
    [-2, 11, 1.7, 9],
    [2, 12, 1.5, 7],
    [-7, 9, 1.8, 9],
  ] as const) {
    const o = gh(x, y);
    const q = a + p.cab[2] * 0.6 + Math.sin(p.t + x) * 0.06;
    s.trazo(
      [
        o,
        [o[0] + Math.cos(q) * l * 0.5 - 1, o[1] + Math.sin(q) * l * 0.5],
        [o[0] + Math.cos(q) * l, o[1] + Math.sin(q) * l],
      ],
      [5, 0.8],
      C.fleco,
      { luz: 0.1, sombra: 0.5 },
    );
  }
  s.masa([bulto(...gh(-3, -18.4), 6, 2.6, p.cab[2])], C.nieve, { luz: 0.16, sombra: 0.5 });
  s.masa([bulto(...gh(-10, 2), 4.6, 7, 0.35 + p.cab[2])], C.pelo, { luz: -0.08, tex: lana });
  colmillo(0, 0, 0.02);
  // El ojo, bajo el ceño.
  s.masa([bulto(...gh(5, -2), 3.4, 2.4)], C.fleco, { luz: -0.25, sombra: 0 });
  if (p.ojo > 0.5) {
    s.punto(...gh(5, -1.6), '#ffcf5a');
    s.punto(...gh(6.2, -1.4), '#ff8a2a');
  } else s.punto(...gh(5.6, -1.4), '#0e0809');
  return s;
}

/** Echado, con la cabeza en el suelo. */
function caido(): PixelBuffer {
  const s = new Talla(W, H);
  const X = X0;
  const y = suelo;
  const lana = pelo(1.2, 0.09, [X, y], 7, 2);
  s.trazo(
    ese([X + 41, y - 15], [X + 56, y - 2], [X + 84, y - 4], [X + 82, y - 25], 18),
    (u) => 7 * (1 - u) ** 0.6 + 1,
    C.marfil,
    { luz: -0.2 },
  );
  for (const [x, l] of [
    [-22, -0.2],
    [26, -0.2],
  ] as const)
    s.masa([bulto(X + x, y - 6, 15, 6)], C.pelo, { luz: l, tex: lana });
  s.masa(
    [
      bulto(X - 26, y - 16, 19, 15.5),
      bulto(X - 8, y - 19, 21, 18.5),
      bulto(X + 10, y - 22, 19, 21),
    ],
    C.pelo,
    { tex: lana },
  );
  for (const [x, yy, a, l] of [
    [-16, -33, -2.05, 23],
    [-8, -36, -1.7, 16],
    [-31, -29, -2.5, 15],
  ] as const)
    s.trazo(
      [
        [X + x, y + yy],
        [X + x + Math.cos(a) * l, y + yy + Math.sin(a) * l],
      ],
      [1.9, 1.9],
      C.palo,
      { luz: 0.1 },
    );
  s.masa(
    [
      bulto(X - 30, y - 31, 9, 3, -0.3),
      bulto(X - 16, y - 36, 9, 3.2, -0.1),
      bulto(X + 4, y - 42, 10, 3.6),
    ],
    C.nieve,
    { luz: 0.16, sombra: 0.7 },
  );
  const f: Pt[] = [
    [X - 44, y - 14],
    [X - 10, y - 11],
    [X + 26, y - 14],
  ];
  for (let i = 14; i >= 0; i--) f.push([X - 44 + i * 5, y - (i % 2 ? 0 : 5)]);
  s.tela(f, C.fleco, (px, py) => 0.66 - (py - y + 14) * 0.02 + lana(px, py), {
    une: junta([X - 8, y - 12], 16),
  });
  for (const x of [-32, 18]) {
    s.masa([...tramo([X + x - 6, y - 7], [X + x + 8, y - 5], 7, 6)], C.pelo, {
      luz: 0.02,
      tex: lana,
    });
    for (const q of [0, 3])
      s.masa([bulto(X + x + 13, y - 2.4 - q, 2, 1.9)], C.una, { luz: 0.15, sombra: 0.4 });
  }
  // La trompa, tendida; la cabeza y el colmillo de cerca.
  s.trazo(
    ese([X + 40, y - 9], [X + 52, y - 4], [X + 60, y - 2], [X + 70, y - 3], 14),
    (u) => 11 * (1 - u) ** 0.8 + 4,
    C.pelo,
    {
      luz: -0.02,
      tex: (x) => (Math.floor(x) % 4 === 0 ? -0.14 : 0),
    },
  );
  s.masa(
    [bulto(X + 31, y - 15, 13, 13), bulto(X + 28, y - 26, 8.6, 7.6), bulto(X + 39, y - 11, 8, 8)],
    C.pelo,
    {
      luz: 0.05,
      tex: lana,
    },
  );
  for (const [x, yy, a, l] of [
    [24, -30, 1.9, 9],
    [28, -32, 1.6, 10],
    [32, -31, 1.3, 9],
  ] as const)
    s.trazo(
      [
        [X + x, y + yy],
        [X + x + Math.cos(a) * l, y + yy + Math.sin(a) * l],
      ],
      [5, 0.8],
      C.fleco,
      { luz: 0.1, sombra: 0.5 },
    );
  s.masa([bulto(X + 28, y - 33, 6, 2.6)], C.nieve, { luz: 0.16, sombra: 0.5 });
  s.masa([bulto(X + 22, y - 13, 4.6, 7, 0.5)], C.pelo, { luz: -0.08, tex: lana });
  s.trazo(
    ese([X + 38, y - 7], [X + 52, y + 2], [X + 78, y + 1], [X + 74, y - 22], 18),
    (u) => 7.4 * (1 - u) ** 0.6 + 1,
    C.marfil,
    { luz: 0.02 },
  );
  for (const q of [0, 1, 2]) s.punto(X + 35 + q, y - 17, '#0e0809');
  return s.revela();
}

const { m, d, con } = posa(bicho, QUIETO);
const BAJA = m({
  dx: -6,
  baja: 3,
  alza: -0.06,
  cab: [1, 10, 0.5],
  tr: [
    [14, 14],
    [6, 22],
    [-2, 24],
  ],
  boca: 0.3,
});
const BARRE = m({
  dx: 13,
  baja: 1,
  alza: 0.14,
  cab: [5, -6, -0.62],
  tr: [
    [20, 8],
    [20, 24],
    [8, 32],
  ],
  boca: 1,
});
const MANOS = m({
  dx: -2,
  baja: -1,
  alza: 0.52,
  cab: [1, -2, 0.1],
  tr: [
    [20, 2],
    [32, -2],
    [28, -16],
  ],
  sube: 1,
  mc: [43, 12],
  ml: [53, 3],
  boca: 1,
});
const PISA = m({
  dx: 6,
  baja: 4,
  alza: -0.1,
  cab: [2, 6, 0.24],
  tr: [
    [18, 12],
    [24, 24],
    [32, 22],
  ],
  boca: 0.8,
});
const INSPIRA = m({
  dx: -5,
  baja: 1,
  alza: 0.14,
  cab: [-3, -4, -0.4],
  tr: [
    [22, 0],
    [24, -20],
    [6, -27],
  ],
  boca: 0.6,
});
const SOPLA = m({
  dx: 5,
  baja: 2,
  alza: 0,
  cab: [4, 3, 0],
  tr: [
    [18, 8],
    [28, 10],
    [42, -3],
  ],
  boca: 0.5,
});
const DUELE = m({
  dx: -7,
  baja: 2,
  alza: 0.1,
  cab: [-3, -3, -0.45],
  tr: [
    [20, 6],
    [26, 18],
    [14, 26],
  ],
  boca: 1,
});
const CEDE = m({
  dx: 2,
  baja: 9,
  alza: -0.24,
  cab: [1, 5, 0.3],
  tr: [
    [16, 12],
    [16, 20],
    [28, 20],
  ],
});

export const mamutArt = porColor(1, () => {
  const golpe = X0 + 34;
  const punta = X0 + 79;
  return arte(
    'grande',
    'mamut',
    {
      idle: vuelta(12, (t) =>
        d(
          m({
            t,
            baja: 0.7 + Math.sin(t) * 0.9,
            cab: [0, Math.sin(t - 0.6) * 1, Math.sin(t - 0.6) * 0.03],
            tr: [
              [18, 12],
              [13 + Math.sin(t) * 2, 26],
              [19 + Math.sin(t - 0.7) * 4, 38 + Math.cos(t) * 1],
            ],
          }),
        ),
      ),
      windup: hacia(QUIETO, BAJA, 4).map(d),
      strike: [
        con(entre(BAJA, BARRE, 0.55), (b) =>
          tajo(b, [X0 + 44, suelo - 40], 50, 11, 1.35, -0.2, NIEVE),
        ),
        con(BARRE, (b) => {
          tajo(b, [X0 + 46, suelo - 44], 54, 12, 1, -1.05, NIEVE, 0.3);
          salta(b, [X0 + 92, suelo - 30], 0.4, [C.hielo[2], C.hielo[3], NIEVE[2]!], {
            lejos: 16,
            alto: 26,
            tam: 2,
          });
          polvo(b, X0 + 30, suelo, 0.3, 34, NIEVE, { n: 8 });
        }),
        con(m({ t: 1 }, BARRE), (b) => {
          tajo(b, [X0 + 46, suelo - 44], 54, 10, 0.2, -1.3, NIEVE, 0.75);
          polvo(b, X0 + 30, suelo, 0.65, 40, NIEVE, { n: 8 });
        }),
        d(entre(BARRE, QUIETO, 0.55)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(entre(DUELE, CEDE, 0.55)),
        d(CEDE),
        con(m({ baja: 15, alza: -0.22, cab: [1, 7, 0.4], ojo: 0 }, CEDE), (b) =>
          polvo(b, X0 + 20, suelo, 0.3, 50, NIEVE, { n: 9, r: 6 }),
        ),
        (() => {
          const b = caido();
          polvo(b, X0 + 4, suelo, 0.45, 84, NIEVE, { n: 14, r: 7 });
          return b;
        })(),
        caido(),
      ],
    },
    {
      foot: X0,
      chest: 44,
      span: 84,
      big: true,
      ataques: [
        {
          que: 'pisoton',
          windup: hacia(QUIETO, MANOS, 4).map(d),
          strike: [
            con(PISA, (b) => {
              onda(b, golpe, suelo, 0.25, 54, NIEVE, [-1, 1], 9);
              estacas(
                b,
                [
                  [X0 + 50, 20, 0.2],
                  [X0 + 66, 27, 0.25],
                  [X0 + 84, 32, 0.3],
                ],
                suelo,
                0.35,
                C.hielo,
              );
              salta(b, [golpe, suelo - 2], 0.3, [NIEVE[1]!, NIEVE[2]!, NIEVE[3]!], {
                lejos: 50,
                alto: 28,
                n: 16,
              });
            }),
            con(m({ t: 1, baja: 5 }, PISA), (b) => {
              estacas(
                b,
                [
                  [X0 + 50, 20, 0.2],
                  [X0 + 66, 27, 0.25],
                  [X0 + 84, 32, 0.3],
                  [X0 + 100, 26, 0.3],
                ],
                suelo,
                1,
                C.hielo,
              );
              onda(b, golpe, suelo, 0.6, 62, NIEVE, [-1], 9);
              polvo(b, golpe, suelo, 0.45, 56, NIEVE, { n: 11, r: 6 });
            }),
            con(PISA, (b) => {
              estacas(
                b,
                [
                  [X0 + 50, 20, 0.2],
                  [X0 + 66, 27, 0.25],
                  [X0 + 84, 32, 0.3],
                  [X0 + 100, 26, 0.3],
                ],
                suelo,
                1,
                C.hielo,
              );
              polvo(b, golpe, suelo, 0.75, 64, NIEVE, { n: 11, r: 6 });
            }),
            con(entre(PISA, QUIETO, 0.6), (b) => {
              estacas(
                b,
                [
                  [X0 + 50, 20, 0.2],
                  [X0 + 66, 27, 0.25],
                  [X0 + 84, 32, 0.3],
                  [X0 + 100, 26, 0.3],
                ],
                suelo,
                0.45,
                C.hielo,
              );
              salta(b, [X0 + 74, suelo - 10], 0.5, [C.hielo[2], C.hielo[3]], {
                lejos: 26,
                alto: 14,
              });
            }),
          ],
        },
        {
          que: 'ventisca',
          windup: hacia(QUIETO, INSPIRA, 4).map(d),
          strike: [0.4, 0.75, 1]
            .map((u, i) =>
              con(m({ t: i * 2, dx: 5 + i }, SOPLA), (b) => {
                rafaga(b, [punta, suelo - 51], 0.3, 46, u, i * 0.31, NIEVE, 0.44);
                salta(b, [punta + 12, suelo - 44], u * 0.8, NIEVE, {
                  lejos: 26,
                  alto: 8,
                  n: 10,
                  semilla: i,
                });
              }),
            )
            .concat(d(entre(SOPLA, QUIETO, 0.55))),
        },
      ],
    },
  );
});
