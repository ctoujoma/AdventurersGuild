/**
 * El Diablillo (ruinas): cabezón, panzudo y con unas alas que apenas lo levantan. Junta una bola de
 * fuego por encima de los cuernos (el aviso) y la tira. Al morir cae de culo, se vence y se le apaga
 * el rabo.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, posa } from '../talla';
import { ecos, orbe, polvo, salta } from '../efectos';
import { aEscala, PI, curva, ese, vuelta } from './comun';
import { alaPiel, garras } from './partes';

const W = 110;
const H = 74;
const K = 0.84;
const X0 = 45;
const suelo = H - 2;
const PIEL = [
  ['#2a0810', '#5c121c', '#96242a', '#cc4636', '#f07a50', '#ffb888'],
  ['#14143a', '#282a68', '#434a9c', '#6a78cc', '#9cacec', '#d4e0ff'],
  ['#14240e', '#2a4618', '#4a7024', '#769c34', '#a8c854', '#dcf094'],
] as const;
const MEMB = [
  ['#1c0814', '#401024', '#701e34', '#a03444'],
  ['#100c28', '#241c50', '#40327c', '#6450a4'],
  ['#1c1a08', '#403c14', '#6c6424', '#9a903c'],
] as const;
const C = {
  cuerno: ['#2c2428', '#60524c', '#a0906e', '#d8ca98', '#faf2cc'],
  diente: ['#c8c0a0', '#fff8e0'],
  boca: ['#240610', '#500c1a'],
} as const;
const FUEGO = [
  ['#a02c08', '#f0681c', '#ffb838', '#fff0a0', '#ffffff'],
  ['#2c40b0', '#4c90f0', '#90d4ff', '#e0f8ff', '#ffffff'],
  ['#3c7010', '#7cc420', '#c0f050', '#f0ffb0', '#ffffff'],
] as const;
const HUMO = ['#3a3038', '#5c5058', '#857a80', '#b0a6a8'];

interface Pose {
  t: number;
  dx: number;
  alto: number;
  torso: number;
  cab: readonly [number, number, number];
  ala: number;
  mc: Pt;
  ml: Pt;
  boca: number;
  ojo: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 9,
  torso: 0.1,
  cab: [0, 0, 0],
  ala: 0.2,
  mc: [8, 7],
  ml: [13, 3],
  boca: 0.3,
  ojo: 1,
};

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const r = PIEL[k]!;
  const P: Pt = [X0 + p.dx, suelo - 11 - p.alto];
  const g = girado(P, p.torso);

  const ala = (lado: 1 | -1) => {
    const f = p.ala;
    const h = g(lado * 3 - 1, -9);
    const c: Pt = [h[0] + lado * 8, h[1] - 6 - f * 7];
    const q: Pt = [h[0] + lado * 14, h[1] - 9 - f * 13];
    alaPiel(
      s,
      h,
      c,
      q,
      [
        [h[0] + lado * (26 - f * 3), h[1] - 8 - f * 15],
        [h[0] + lado * 24, h[1] + 3 - f * 11],
        [h[0] + lado * 15, h[1] + 7 - f * 7],
      ],
      g(lado * 3 - 1, -3),
      r,
      MEMB[k]!,
      lado > 0 ? -0.14 : 0.04,
      3,
    );
  };
  const brazo = (h: Pt, q: Pt, luz: number) => {
    const z: Pt = [h[0] + q[0], h[1] + q[1]];
    const c = codo(h, z, 6, 6, 1);
    const a = Math.atan2(z[1] - c[1], z[0] - c[0]);
    s.masa([...tramo(h, c, 3, 2.3), ...tramo(c, z, 2.3, 2)], r, { luz, une: junta(h, 3) });
    garras(s, z, a, 4.6, C.cuerno, { n: 3, abre: 0.5, g: 2, luz: luz + 0.02, gancho: 0.4 });
  };
  const pata = (x: number, luz: number) => {
    const a = g(x, 3);
    const z: Pt = [a[0] + 1 + Math.sin(p.t + x) * 0.8, a[1] + 8.4];
    const c = codo(a, z, 5, 5.4, -1);
    s.masa([...tramo(a, c, 3.8, 2.6), ...tramo(c, z, 2.2, 1.6)], r, { luz, une: junta(a, 3) });
    s.tela(
      [
        [z[0] - 2, z[1] - 1],
        [z[0] + 1.6, z[1] - 1.2],
        [z[0] + 3.4, z[1] + 2.4],
        [z[0] - 2, z[1] + 2.4],
      ],
      C.cuerno,
      0.24,
      { luz },
    );
  };

  ala(1);
  // El rabo, en flecha.
  const c0 = g(-4, 3);
  const cola = ese(
    c0,
    [c0[0] - 8, c0[1] + 7],
    [c0[0] - 17, c0[1] + 5],
    [c0[0] - 16, c0[1] - 6 + Math.sin(p.t) * 2],
    12,
  );
  s.trazo(cola, [2.6, 1.4], r, { luz: -0.06 });
  const q1 = cola[12]!;
  s.tela(
    [
      [q1[0] - 3, q1[1] + 1],
      [q1[0] - 0.6, q1[1] - 6],
      [q1[0] + 3, q1[1] + 1],
    ],
    r,
    0.7,
  );
  brazo(g(4, -8), p.ml, -0.16);
  pata(3, -0.16);
  ala(-1);
  s.masa(
    [bulto(...g(-0.4, 1), 6, 5.4), bulto(...g(0.6, -2), 5.6, 5), bulto(...g(0, -8), 5, 4.4)],
    r,
    {},
  );
  s.masa([bulto(...g(2, 0), 3.8, 4.4)], r, { luz: 0.2, sombra: 0.2 });
  s.punto(...g(3.4, 1.6), r[1]);
  pata(-2, 0);

  // La cabeza: enorme, con los cuernos y la sonrisa de oreja a oreja.
  const gh = girado(g(2.4 + p.cab[0], -16 + p.cab[1]), p.cab[2]);
  s.trazo(curva(gh(4, -5), gh(8, -11), gh(5, -15), 6), (u) => 4 * (1 - u) ** 0.6 + 0.7, C.cuerno, {
    luz: -0.14,
  });
  s.trazo([gh(6, -1), gh(13, -5)], [3.6, 0.7], r, { luz: -0.16 });
  s.masa(
    [
      bulto(...gh(0, 0), 8.6, 7.4),
      bulto(...gh(2, 3.4), 6.6, 4.6),
      bulto(...gh(5.6, 5.4), 2.6, 2.2),
    ],
    r,
    { luz: 0.04 },
  );
  const ab = p.boca;
  s.forma(
    [gh(0, 0)[0] - 8, gh(0, 0)[1] - 4, gh(0, 0)[0] + 12, gh(0, 0)[1] + 12],
    C.boca,
    (x, y) => {
      const o = gh(0, 0);
      const [dx, dy] = [x - o[0], y - o[1]];
      const [u, v] = [
        dx * Math.cos(p.cab[2]) + dy * Math.sin(p.cab[2]),
        -dx * Math.sin(p.cab[2]) + dy * Math.cos(p.cab[2]),
      ];
      const q = (u - 1.6) / 6.6;
      const arriba = 2.4 - q * q * 2.4;
      return Math.abs(q) < 1 && v > arriba && v < arriba + (1 - q * q) * (1.2 + ab * 4.4)
        ? 0.3
        : undefined;
    },
    { sombra: 0 },
  );
  for (const x of [-3, -0.4, 2.2, 4.8, 7]) {
    const q = (x - 1.6) / 6.6;
    s.punto(...gh(x, 3 - q * q * 2.4), C.diente[1]);
    if (ab > 0.6)
      s.punto(...gh(x + 0.8, 2 - q * q * 2.4 + (1 - q * q) * (1 + ab * 4.2)), C.diente[0]);
  }
  for (const [x, w] of [
    [-1, 2.6],
    [5, 2],
  ] as const) {
    if (p.ojo > 0.5) {
      s.masa([bulto(...gh(x, -1), w, 1.9)], ['#ffb020', '#ffe070', '#fffbd0'], {
        luz: 0.2,
        sombra: 0.6,
      });
      s.punto(...gh(x + 0.8, -0.8), '#1a0408');
    } else s.trazo([gh(x - 1.6, -0.6), gh(x + 1.6, -0.6)], [1, 1], [r[0]], { sombra: 0 });
  }
  s.trazo([gh(-4, -3.6), gh(1.2, -2)], [2, 1.6], r, { luz: -0.12, sombra: 0.5 });
  s.trazo([gh(7.4, -3.2), gh(3.8, -2)], [1.8, 1.4], r, { luz: -0.16, sombra: 0.5 });
  s.trazo(
    curva(gh(-4, -5), gh(-8, -12), gh(-3, -16), 7),
    (u) => 4.6 * (1 - u) ** 0.6 + 0.7,
    C.cuerno,
    { luz: 0.06 },
  );
  s.trazo([gh(-6, 0), gh(-14, -4)], [4.4, 0.7], r, { luz: 0.06, une: junta(gh(-6, 0), 3) });
  s.trazo([gh(-7, 0.2), gh(-11, -2)], [1.6, 0.7], r, { luz: -0.2, sombra: 0 });
  brazo(g(-3.6, -7.4), p.mc, 0.04);
  return s;
}

/** Sentado de culo y luego tumbado, con las alas caídas. */
function caido(k: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const r = PIEL[k]!;
  const y = suelo;
  const X = X0;
  alaPiel(
    s,
    [X + 2, y - 7],
    [X + 10, y - 11],
    [X + 16, y - 12],
    [
      [X + 28, y - 8],
      [X + 27, y - 1],
      [X + 18, y],
    ],
    [X + 4, y - 2],
    r,
    MEMB[k]!,
    -0.1,
    3,
  );
  s.trazo(ese([X + 8, y - 3], [X + 18, y - 1], [X + 24, y + 1], [X + 31, y - 3], 8), [2.6, 1.4], r);
  for (const [x, l] of [
    [10, -0.1],
    [8, 0.04],
  ] as const) {
    s.masa([...tramo([X + 6, y - 4], [X + x + 3, y - 8 + l * 20], 3.6, 2)], r, { luz: l });
    s.tela(
      [
        [X + x + 2, y - 9 + l * 20],
        [X + x + 6, y - 11 + l * 20],
        [X + x + 6, y - 7 + l * 20],
      ],
      C.cuerno,
      0.3,
    );
  }
  s.masa([bulto(X + 3, y - 5, 7, 5), bulto(X - 3, y - 5, 6, 4.6)], r, {});
  s.masa([bulto(X + 3, y - 7.6, 4.4, 2.6)], r, { luz: 0.18, sombra: 0.2 });
  s.trazo(
    curva([X - 16, y - 8], [X - 24, y - 12], [X - 25, y - 6], 6),
    (u) => 4.4 * (1 - u) ** 0.6 + 0.7,
    C.cuerno,
  );
  s.masa([bulto(X - 12, y - 6.6, 7.6, 6.4)], r, { luz: 0.03, une: junta([X - 5, y - 5], 4) });
  for (const x of [-14, -10])
    s.trazo(
      [
        [X + x - 1, y - 9],
        [X + x + 1, y - 9],
      ],
      [1, 1],
      [r[0]],
      { sombra: 0 },
    );
  s.trazo(
    [
      [X - 13, y - 4.4],
      [X - 9, y - 4.8],
      [X - 6, y - 6.4],
    ],
    [1.4, 1.4],
    C.boca,
    { sombra: 0 },
  );
  s.punto(X - 11, y - 4.2, C.diente[1]).punto(X - 8, y - 5, C.diente[1]);
  s.trazo(
    [
      [X - 9, y - 12],
      [X - 5, y - 18],
    ],
    [4, 0.7],
    r,
    { luz: 0.06 },
  );
  alaPiel(
    s,
    [X - 1, y - 6],
    [X - 9, y - 14],
    [X - 2, y - 17],
    [
      [X - 18, y - 15],
      [X - 22, y - 6],
      [X - 15, y],
    ],
    [X, y - 2],
    r,
    MEMB[k]!,
    0.04,
    3,
  );
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const diablilloArt = porColor(3, (k) => {
  const f = FUEGO[k]!;
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const JUNTA = m({
    dx: -5,
    alto: 13,
    torso: -0.12,
    cab: [-1, -1, -0.16],
    ala: 1,
    mc: [-1, -12],
    ml: [7, -12],
    boca: 0.9,
  });
  const TIRA = m({
    dx: 6,
    alto: 7,
    torso: 0.32,
    cab: [2, 1, 0.1],
    ala: 0.4,
    mc: [11, 3],
    ml: [12, -2],
    boca: 1,
  });
  const DUELE = m({
    dx: -6,
    alto: 10,
    torso: -0.34,
    cab: [-2, 0, -0.4],
    ala: -0.2,
    mc: [3, 9],
    ml: [10, 7],
    boca: 0.7,
    ojo: 0,
  });
  return arte(
    'alimana',
    `diablillo${k}`,
    {
      idle: vuelta(6, (t) =>
        d(
          m({
            t,
            ala: 0.2 + Math.sin(t) * 0.75,
            alto: 9 - Math.sin(t + 0.8) * 1.8,
            mc: [8, 7 + Math.sin(t) * 0.8],
          }),
        ),
      ),
      windup: hacia(QUIETO, JUNTA, 4).map((p, i) =>
        con({ ...p, t: i * 2.1 }, (b) =>
          orbe(b, [X0 + 2 - i, suelo - 54 - i], 1.6 + i * 1.5, i, f),
        ),
      ),
      strike: [
        con(entre(JUNTA, TIRA, 0.6), (b) => orbe(b, [X0 + 26, suelo - 46], 6, 1, f)),
        con(TIRA, (b) => {
          orbe(b, [X0 + 47, suelo - 30], 6.4, 2, f);
          for (let i = 1; i < 6; i++)
            orbe(b, [X0 + 47 - i * 4.6, suelo - 30 - i * 3.6], 4.4 - i * 0.7, i + 2, f);
        }),
        con(m({ t: 2, ala: -0.2 }, TIRA), (b) => {
          ecos(b, [X0 + 50, suelo - 20], 0, 0.75, 11, f, 3, PI);
          salta(b, [X0 + 50, suelo - 18], 0.5, f, { lejos: 11, alto: 16, n: 14, tam: 2 });
        }),
        d(entre(TIRA, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(m({ alto: 1, torso: -0.6, ala: 0.9 }, DUELE)),
        ...[0.3, 0.7].map((u) => {
          const b = caido(k);
          polvo(b, X0, suelo, u, 34, HUMO, { n: 8 });
          return b;
        }),
        caido(k),
      ],
    },
    aEscala(K, { foot: X0, chest: 24, span: 24, vuela: 10 }),
  );
});
