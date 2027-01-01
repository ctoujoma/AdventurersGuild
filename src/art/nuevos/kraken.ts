/**
 * El Kraken del Cieno, guardián de las marismas: asoma de su charca lo justo, y ya es demasiado. Tres
 * ataques: el latigazo (alza un tentáculo y lo deja caer a lo largo), el abrazo (los mete en el agua y
 * salen alrededor de quien ataca) y la tinta (se hincha y la escupe). Al morir se desinfla sobre el
 * barro.
 */
import type { PixelBuffer } from '../pixel';
import { arte, azar, bulto, girado, porColor, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, posa, type Trato } from '../talla';
import { chorro, onda, orbe, polvo, salta, tajo } from '../efectos';
import { aparta, curva, ese, vuelta } from './comun';

const W = 214;
const H = 118;
const X0 = 74;
const suelo = H - 2;
const C = {
  piel: ['#160a1e', '#301440', '#54245e', '#803c78', '#ac5c88', '#d68c9c', '#f8c8b8'],
  vientre: ['#4c2440', '#8c5068', '#c88c90', '#f0c4b0', '#fff0dc'],
  ojo: ['#5a3808', '#b07c10', '#f0c830', '#fff49c', '#ffffff'],
  pico: ['#0c080c', '#241a1e', '#4a3a36', '#86705c'],
  agua: ['#12302c', '#1e4c42', '#34705c', '#5c9c7c', '#a0ccA0', '#e4f8d8'],
  percebe: ['#4a4a44', '#8c8c7c', '#ccccb4', '#f8f8e4'],
  alga: ['#10281c', '#1e4a28', '#387038', '#64a04c'],
} as const;
const AGUA = ['#1e4c42', '#34705c', '#5c9c7c', '#a8d4b0', '#f0fce8'];
const TINTA = ['#08060c', '#140e1e', '#241a34', '#3c2c54', '#6c5488'];

/** Un tentáculo: de dónde sale, los dos tirones y la punta (desde la base del cuerpo, y hacia arriba). */
type Tent = readonly [number, Pt, Pt, Pt];
interface Pose {
  t: number;
  dx: number;
  baja: number;
  gira: number;
  /** El manto: más ancho (1) o más estirado (-1). */
  hincha: number;
  ojo: number;
  boca: number;
  /** De atrás adelante: dos de detrás, dos de los lados y dos de delante. */
  ten: readonly [Tent, Tent, Tent, Tent, Tent, Tent];
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  gira: -0.06,
  hincha: 0,
  ojo: 1,
  boca: 0.1,
  ten: [
    [-20, [-34, 8], [-52, 40], [-34, 58]],
    [26, [44, 14], [40, 48], [60, 54]],
    [-24, [-46, 0], [-62, 14], [-52, 30]],
    [34, [58, -2], [70, 22], [60, 34]],
    [-8, [-20, -4], [-34, 2], [-46, 1]],
    [20, [36, -6], [50, 2], [70, 1]],
  ],
};

/** Un tentáculo por sus puntos: la piel, el vientre claro y las ventosas. */
function tentaculo(
  s: Talla,
  pts: readonly Pt[],
  g: number,
  luz: number,
  lado = 1,
  une?: Trato['une'],
): void {
  const w = (u: number) => g * (1 - u) ** 0.75 + 1.8;
  s.trazo(pts, w, C.piel, {
    luz,
    une,
    tex: (x, y) => (azar(Math.floor(x / 3) * 13 + Math.floor(y / 3) * 7) > 0.84 ? 0.12 : 0),
  });
  s.trazo(
    aparta(pts, (u) => lado * w(u) * 0.3),
    (u) => w(u) * 0.42,
    C.vientre,
    { luz: luz - 0.06, sombra: 0.2 },
  );
  const vs = aparta(pts, (u) => lado * w(u) * 0.34);
  for (let i = 2; i < vs.length - 2; i += 2) {
    const r = w(i / vs.length) * 0.19;
    if (r > 0.7)
      s.masa([bulto(vs[i]![0], vs[i]![1], r + 0.5, r + 0.4)], C.vientre, {
        luz: luz + 0.24,
        sombra: 0.5,
      });
  }
}

/** La charca en que está metido. */
function charca(s: Talla, X: number, t: number, delante: boolean): void {
  s.forma(
    [X - 62, suelo - 7, X + 74, suelo + 1],
    C.agua,
    (x, y) => {
      const d = Math.hypot((x - X - 6) / 66, (y - suelo + 1.6) / 5.4);
      if (d > 1 || (delante && y < suelo - 2.4 + Math.sin(x * 0.3 + t) * 0.6)) return undefined;
      const o = Math.sin(x * 0.22 + y * 1.4 + t) + Math.sin(x * 0.09 - t);
      return d > 0.88 ? 0.86 : 0.34 + (o > 1.1 ? 0.36 : o > 0.5 ? 0.14 : 0);
    },
    { sombra: 0 },
  );
}

function bicho(p: Pose): Talla {
  const s = new Talla(W, H);
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 4 + p.baja];
  const g = girado(P, p.gira);
  const ten = (i: number, luz: number, w: number, lado: number) => {
    const [x, a, b, z] = p.ten[i]!;
    const o = Math.sin(p.t + i * 1.3) * 2;
    const q = Math.cos(p.t + i * 1.3) * 2;
    const en = ([u, v]: Pt): Pt => [P[0] + u, suelo - 3 - v];
    tentaculo(
      s,
      ese(
        en([x, 0]),
        en(a),
        en([b[0] + o * 0.6, b[1] + q * 0.6]),
        en([z[0] + o, Math.max(0, z[1] + q)]),
        24,
      ),
      w,
      luz,
      lado,
    );
  };
  charca(s, X0, p.t, false);
  ten(0, -0.2, 10, 1);
  ten(1, -0.2, 10, -1);
  ten(2, -0.1, 11, 1);
  ten(3, -0.1, 11, -1);

  // El manto.
  const h = p.hincha;
  const late = Math.sin(p.t) * 0.5;
  const manchas = (x: number, y: number) => {
    const [u, v] = [x - P[0], y - P[1]];
    const q = Math.sin(u * 0.34 + v * 0.12) + Math.sin(v * 0.3 - u * 0.1);
    return q > 1.25 ? 0.15 : q < -1.4 ? -0.1 : 0;
  };
  s.masa(
    [
      bulto(...g(3, -11), 25 + h * 2, 13),
      bulto(...g(1, -24), 21 + h * 3 + late, 17 + h * 2),
      bulto(...g(-9, -46 - h * 2), 19 + h * 6 + late, 28 + h * 3, -0.4 + p.gira),
      bulto(...g(-7, -36 - h), 20 + h * 5 + late, 20 + h * 2),
    ],
    C.piel,
    { tex: manchas },
  );
  // El sifón, los percebes y las algas.
  s.trazo([g(-14, -18), g(-22, -15), g(-27, -18)], [8, 7], C.piel, {
    luz: -0.04,
    une: junta(g(-13, -18), 5),
  });
  s.masa([bulto(...g(-27.4, -18.4), 2.4, 3)], ['#0c0614', '#1e1028'], { sombra: 0 });
  for (const [x, y, r] of [
    [-12, -52, 3.4],
    [-6, -56, 2.6],
    [-15, -45, 2.4],
    [6, -50, 2.4],
  ] as const) {
    s.masa([bulto(...g(x, y), r, r * 0.9)], C.percebe, { luz: 0.02 });
    s.punto(...g(x, y - 0.4), C.percebe[0]).punto(...g(x + 1, y - 0.4), C.percebe[0]);
  }
  for (const [x, y, l] of [
    [-18, -58, 15],
    [-2, -60, 11],
  ] as const) {
    const o = g(x, y);
    s.trazo(
      curva(o, [o[0] - 4, o[1] + l * 0.5], [o[0] - 1 + Math.sin(p.t + x) * 2, o[1] + l], 7),
      [3, 0.9],
      C.alga,
      { luz: 0.08, sombra: 0.6 },
    );
  }
  // La cara: el ojo lejano, el pico y el ojo grande bajo su ceño.
  const ojo = (x: number, y: number, r: number, luz: number) => {
    const o = g(x, y);
    s.masa([bulto(o[0], o[1], r + 3, r + 2.6)], C.piel, { luz: luz - 0.14, sombra: 0.6 });
    if (p.ojo > 0.5) {
      s.masa([bulto(o[0] + 0.6, o[1] + 0.4, r, r * 0.88)], C.ojo, { luz: luz + 0.12, sombra: 0.9 });
      s.masa([bulto(o[0] + 1.8, o[1] + 0.6, r * 0.62, r * 0.26, -0.1)], ['#080408', '#180c18'], {
        luz: -0.2,
        sombra: 0,
      });
      s.punto(o[0] - r * 0.3, o[1] - r * 0.4, '#ffffff').punto(
        o[0] - r * 0.3 + 1,
        o[1] - r * 0.4,
        '#ffffff',
      );
    } else
      s.trazo(
        [
          [o[0] - r, o[1]],
          [o[0], o[1] + 2],
          [o[0] + r, o[1]],
        ],
        [1.8, 1.8],
        ['#0c0614'],
        { sombra: 0 },
      );
    s.trazo(
      curva(
        [o[0] - r - 2.6, o[1] - r * 0.3],
        [o[0], o[1] - r * 1.5],
        [o[0] + r + 2.4, o[1] - r * 0.1],
        8,
      ),
      (u) => 5.4 * Math.sin(0.5 + u * 2.2),
      C.piel,
      { luz: luz + 0.12, sombra: 0.9 },
    );
  };
  ojo(21, -24, 4, -0.08);
  const ab = p.boca;
  if (ab > 0.2)
    s.masa([bulto(...g(17, -9), 8, 4 + ab * 3)], ['#1a0814', '#3c1428', '#6c2c40'], {
      luz: -0.16,
      sombra: 0.4,
    });
  s.trazo(
    curva(g(11, -12 - ab * 2), g(21, -15 - ab * 3), g(25, -7 - ab * 1.5), 8),
    (u) => 7 * (1 - u) ** 0.7 + 1,
    C.pico,
    { luz: 0.12 },
  );
  s.trazo(
    curva(g(12, -5 + ab * 2), g(19, -3 + ab * 3), g(23, -6.4 + ab * 2), 7),
    (u) => 5 * (1 - u) ** 0.7 + 1,
    C.pico,
    { luz: 0 },
  );
  ojo(7, -25, 6.2, 0.02);
  ten(4, 0.02, 12, 1);
  ten(5, 0.03, 12.4, -1);
  charca(s, X0, p.t, true);
  return s;
}

/** Desinflado. */
function deshecho(u: number): PixelBuffer {
  const s = new Talla(W, H);
  const X = X0;
  const y = suelo;
  s.forma(
    [X - 62, y - 7, X + 74, y + 1],
    C.agua,
    (x, yy) => {
      const d = Math.hypot((x - X - 6) / 66, (yy - y + 1.6) / 5.4);
      return d > 1 ? undefined : d > 0.88 ? 0.7 : 0.3;
    },
    { sombra: 0 },
  );
  const t = (x0: number, pts: readonly [Pt, Pt, Pt], w: number, luz: number, lado: number) =>
    tentaculo(
      s,
      ese(
        [X + x0, y - 7],
        ...(pts.map(([a, b]): Pt => [X + a, y - 2 - b - u * b * 0.6]) as [Pt, Pt, Pt]),
        22,
      ),
      w,
      luz,
      lado,
    );
  t(
    -18,
    [
      [-34, 14],
      [-50, 12],
      [-60, 0],
    ],
    9,
    -0.18,
    1,
  );
  t(
    24,
    [
      [40, 16],
      [54, 12],
      [66, 0],
    ],
    9,
    -0.18,
    -1,
  );
  s.masa(
    [
      bulto(X + 2, y - 9 - u * 5, 26, 9.4 + u * 4),
      bulto(X - 12, y - 11 - u * 8, 18, 10 + u * 5),
      bulto(X - 26, y - 7 - u * 6, 12, 7 + u * 4),
    ],
    C.piel,
    {
      tex: (x, yy) => (Math.sin((x - X) * 0.34 + yy * 0.12) + Math.sin(yy * 0.5) > 1.2 ? 0.14 : 0),
    },
  );
  for (const [x, yy, r] of [
    [-18, 17, 3],
    [-10, 19, 2.4],
  ] as const)
    s.masa([bulto(X + x, y - yy - u * 10, r, r * 0.9)], C.percebe);
  for (const [x, r] of [
    [9, 5.4],
    [21, 4],
  ] as const) {
    s.masa([bulto(X + x, y - 11 - u * 6, r + 2, r)], C.piel, { luz: -0.1, sombra: 0.6 });
    s.trazo(
      [
        [X + x - r, y - 11 - u * 6],
        [X + x, y - 9 - u * 6],
        [X + x + r, y - 11 - u * 6],
      ],
      [1.8, 1.8],
      ['#0c0614'],
      { sombra: 0 },
    );
  }
  t(
    -6,
    [
      [-16, 4],
      [-30, 8],
      [-44, 0],
    ],
    11,
    0.02,
    1,
  );
  t(
    16,
    [
      [30, 6],
      [44, 9],
      [62, 0],
    ],
    11,
    0.02,
    -1,
  );
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

const { m, d, con } = posa(bicho, QUIETO);
const cambia = (b: Pose, c: Readonly<Record<number, Tent>>): Pose['ten'] =>
  b.ten.map((v, i) => c[i] ?? v) as unknown as Pose['ten'];
const ALZA = m({
  dx: -4,
  gira: -0.16,
  hincha: 0.3,
  boca: 0.6,
  ten: cambia(QUIETO, {
    5: [20, [34, 44], [2, 86], [-22, 92]],
    3: [34, [54, 10], [66, 40], [50, 50]],
  }),
});
const CAE = m({
  dx: 7,
  gira: 0.14,
  hincha: -0.2,
  boca: 0.9,
  ten: cambia(QUIETO, {
    5: [22, [40, 50], [72, 38], [104, 1]],
    3: [34, [56, 0], [70, 12], [66, 24]],
  }),
});
const HUNDE = m({
  dx: -2,
  baja: 5,
  gira: -0.02,
  hincha: 0.4,
  boca: 0,
  ten: [
    [-20, [-30, 6], [-38, 14], [-44, 0]],
    [26, [36, 14], [44, 12], [50, 0]],
    [-24, [-40, 0], [-50, 8], [-54, 0]],
    [34, [48, 4], [58, 8], [60, 0]],
    [-8, [-20, 2], [-30, 6], [-36, 0]],
    [20, [32, 4], [42, 8], [48, 0]],
  ],
});
const HINCHA = m({ dx: -5, gira: -0.24, hincha: 1, boca: 0 });
const ESCUPE = m({ dx: 5, gira: 0.16, hincha: -0.5, boca: 1 });
const DUELE = m({
  dx: -6,
  gira: -0.24,
  hincha: -0.3,
  boca: 0.9,
  ojo: 0,
  ten: cambia(QUIETO, {
    0: [-20, [-34, 14], [-44, 52], [-20, 66]],
    1: [26, [46, 22], [34, 58], [50, 66]],
    5: [20, [36, 6], [44, 22], [58, 20]],
  }),
});
const CEDE = m({
  dx: -2,
  baja: 8,
  gira: 0.14,
  hincha: -0.5,
  boca: 0.5,
  ojo: 0,
  ten: cambia(QUIETO, {
    0: [-20, [-32, 10], [-50, 28], [-52, 14]],
    1: [26, [42, 14], [56, 28], [64, 14]],
    2: [-24, [-46, 0], [-56, 8], [-60, 2]],
    3: [34, [56, 0], [66, 8], [70, 2]],
  }),
});

/** Los tentáculos que salen alrededor del blanco: `u`, lo fuera que están; `c`, lo que aprietan. */
function abraza(b: PixelBuffer, u: number, c: number, t: number): void {
  const s = new Talla(W, H);
  const X = X0 + 92;
  const uno = (x: number, lado: number, alto: number, luz: number) => {
    const o: Pt = [X + x, suelo];
    const k = alto * u;
    tentaculo(
      s,
      ese(
        o,
        [o[0] + lado * 5, suelo - k * 0.5],
        [o[0] + lado * (4 - c * 10), suelo - k * 1.05],
        [
          o[0] - lado * (2 + c * (22 + Math.abs(x) * 0.4)),
          suelo - k * (0.94 - c * 0.3) + Math.sin(t + x) * 1.4,
        ],
        20,
      ),
      10,
      luz,
      lado,
    );
  };
  uno(14, 1, 58, -0.16);
  uno(-20, -1, 50, -0.08);
  uno(27, 1, 42, 0.04);
  uno(-6, -1, 36, 0.06);
  b.blit(s.borra((_, y) => y > suelo - 1).revela(), 0, 0);
  salta(b, [X, suelo - 2], 0.3 + c * 0.3, AGUA, { n: 20, lejos: 34, alto: 26, tam: 2 });
}

export const krakenArt = porColor(1, () =>
  arte(
    'grande',
    'kraken',
    {
      idle: vuelta(12, (t) =>
        d(m({ t, baja: Math.sin(t) * 1.2, gira: -0.06 + Math.sin(t) * 0.02 })),
      ),
      windup: hacia(QUIETO, ALZA, 5).map((p, i) => d({ ...p, t: i * 0.7 })),
      strike: [
        con(entre(ALZA, CAE, 0.5), (b) => tajo(b, [X0 + 24, suelo - 20], 74, 9, -2, -0.9, AGUA)),
        con(CAE, (b) => {
          onda(b, X0 + 96, suelo, 0.3, 40, AGUA, [-1, 1], 12);
          salta(b, [X0 + 96, suelo - 4], 0.4, AGUA, { n: 30, lejos: 34, alto: 42, tam: 2 });
        }),
        con(m({ t: 1 }, CAE), (b) => {
          onda(b, X0 + 96, suelo, 0.7, 44, AGUA, [-1, 1], 9);
          salta(b, [X0 + 96, suelo - 4], 0.75, AGUA, { n: 22, lejos: 40, alto: 42, tam: 2 });
        }),
        d(entre(CAE, QUIETO, 0.55)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(CEDE),
        ...[1, 0.5, 0.15].map((u, i) => {
          const b = deshecho(u);
          salta(b, [X0, suelo - 6], 0.35 + i * 0.3, AGUA, {
            n: 24 - i * 6,
            lejos: 60,
            alto: 26,
            tam: 2,
            semilla: i,
          });
          return b;
        }),
        deshecho(0),
      ],
    },
    {
      foot: X0,
      chest: 34,
      span: 78,
      big: true,
      ataques: [
        {
          que: 'Abrazo',
          windup: [...hacia(QUIETO, HUNDE, 4), m({ t: 1, baja: 6 }, HUNDE)].map((p, i) =>
            con({ ...p, t: i }, (b) => {
              if (i > 1)
                for (const x of [78, 90, 104])
                  orbe(
                    b,
                    [X0 + x, suelo - 2 - ((i * 3 + x) % 5)],
                    1.4 + (i - 2) * 0.5,
                    x + i,
                    AGUA,
                  );
            }),
          ),
          strike: [
            con(m({ t: 1 }, HUNDE), (b) => abraza(b, 0.55, 0, 1)),
            con(m({ t: 2 }, HUNDE), (b) => abraza(b, 1, 0.1, 2)),
            con(m({ t: 3, baja: 3, boca: 0.8 }, HUNDE), (b) => abraza(b, 1, 1, 3)),
            con(entre(HUNDE, QUIETO, 0.4), (b) => abraza(b, 0.6, 0.7, 4)),
            d(entre(HUNDE, QUIETO, 0.8)),
          ],
        },
        {
          que: 'Tinta',
          windup: hacia(QUIETO, HINCHA, 5).map((p, i) => d({ ...p, t: i * 0.8 })),
          strike: [
            ...[0.5, 0.85, 1].map((u, i) =>
              con(m({ t: i, hincha: -0.5 - i * 0.1 }, ESCUPE), (b) => {
                chorro(b, [X0 + 34, suelo - 16], -0.06, 84, u, i * 2, TINTA, 0.26);
                salta(b, [X0 + 34 + u * 76, suelo - 18], 0.4 + i * 0.15, TINTA, {
                  n: 14,
                  lejos: 18,
                  alto: 18,
                  tam: 2,
                  semilla: i,
                });
              }),
            ),
            con(entre(ESCUPE, QUIETO, 0.5), (b) =>
              polvo(b, X0 + 88, suelo - 8, 0.45, 50, TINTA, { n: 12, r: 7 }),
            ),
          ],
        },
      ],
    },
  ),
);
