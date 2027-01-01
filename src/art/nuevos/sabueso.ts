/**
 * El Sabueso Negro (marismas y ruinas): un perrazo de sombra con las costillas encendidas y la crin en
 * llamas; lo ven los que no van a volver. Se agacha con la llama crecida (el aviso) y salta a morder.
 * Al morir se le apaga el fuego y queda un montón de huesos negros humeando.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, mezcla, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pelo, posa } from '../talla';
import { polvo, rayas, salta, tajo } from '../efectos';
import { ese, vuelta } from './comun';
import { garras } from './partes';

const W = 124;
const H = 70;
const X0 = 51;
const suelo = H - 2;
const C = {
  piel: ['#0a080e', '#17141d', '#282430', '#403a48', '#605868', '#8a8290'],
  una: ['#1a1620', '#4a4450', '#948c90', '#d8d2c8'],
} as const;
const FUEGO = [
  ['#5a1408', '#c83a0c', '#ff8a1c', '#ffd650', '#fffbd0'],
  ['#0a3a38', '#108a70', '#40e0a0', '#b0ffd0', '#ffffff'],
  ['#1a2468', '#2c5cd0', '#5cb0ff', '#c0ecff', '#ffffff'],
] as const;
const HUMO = ['#1c1822', '#342e3c', '#544c5a', '#7a7280'];

interface Pose {
  t: number;
  dx: number;
  /** Lo que salta y lo que se inclina el lomo. */
  alto: number;
  torso: number;
  cab: readonly [number, number, number];
  boca: number;
  fuego: number;
  /** Las cuatro patas, de atrás adelante y de cerca a lejos: cuánto se adelantan y cuánto se alzan. */
  patas: readonly [Pt, Pt, Pt, Pt];
  cola: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 0,
  torso: 0,
  cab: [0, 0, 0],
  boca: 0.15,
  fuego: 1,
  patas: [
    [-17, 0],
    [-10, 0],
    [10, 0],
    [17, 0],
  ],
  cola: 0,
};

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H);
  const r = C.piel;
  const f = FUEGO[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 21 - p.alto];
  const g = girado(P, p.torso);
  const lana = pelo(0.25, 0.08, P, 4, 1.6);

  const pata = (i: number, luz: number) => {
    const del = i > 1;
    const cerca = i === 0 || i === 2;
    const a = g(del ? 9 + (cerca ? 0 : 2) : -12 + (cerca ? 0 : 2), del ? 1 : 0);
    const [x, al] = p.patas[i]!;
    const z: Pt = [X + x, suelo - al - 1.4];
    if (del) {
      const c = codo(a, z, 10, 10.5, 1);
      s.masa([bulto(a[0], a[1], 5, 5.6), ...tramo(a, c, 4, 2.6), ...tramo(c, z, 2.3, 1.7)], r, {
        luz,
        tex: lana,
        une: junta([a[0], a[1] - 2], 5),
      });
    } else {
      const t: Pt = [z[0] - 4, z[1] - 6.6];
      const c = codo(a, t, 9, 8.4, -1);
      s.masa(
        [
          bulto(a[0], a[1], 5.6, 6),
          ...tramo(a, c, 5.4, 3),
          ...tramo(c, t, 2.6, 1.8),
          ...tramo(t, z, 1.8, 1.6),
        ],
        r,
        {
          luz,
          tex: lana,
          une: junta([a[0], a[1] - 2], 6),
        },
      );
    }
    s.masa([bulto(z[0] + 1.4, z[1] + 0.2, 3, 1.7)], r, { luz: luz + 0.06, sombra: 0.5 });
    garras(s, [z[0] + 2.4, z[1]], 0.15, 3.4, C.una, { n: 2, abre: 0.5, g: 1.6, luz: luz + 0.1 });
  };
  const llamas = (pts: readonly Pt[], h: number) =>
    pts.forEach(([x, y], i) =>
      s.llama(
        x,
        y,
        h * p.fuego * (0.8 + 0.35 * Math.sin(p.t * 2 + i * 1.9)),
        p.t + i * 1.3,
        f.slice(1),
      ),
    );

  pata(1, -0.12);
  pata(3, -0.12);
  // La cola, con la punta ardiendo.
  const c0 = g(-16, -4);
  const cola = ese(
    c0,
    [c0[0] - 9, c0[1] + 3],
    [c0[0] - 12, c0[1] - 8 + p.cola],
    [c0[0] - 19, c0[1] - 11 + p.cola + Math.sin(p.t) * 2],
    10,
  );
  s.trazo(cola, [4, 1.6], r, { luz: -0.04 });
  if (p.fuego > 0.15) llamas([cola[10]!, cola[8]!], 9);
  // La crin, detrás del cuello.
  if (p.fuego > 0.15)
    llamas([g(-10, -5), g(-5, -5.6), g(0, -6), g(4, -7), g(8, -8.6), g(12, -10)], 12);
  // El cuerpo: grupa, talle hundido y pecho hondo.
  s.masa(
    [
      bulto(...g(-12, -1.6), 7, 6.4),
      bulto(...g(-5, -2.4), 7, 5),
      bulto(...g(3, -1), 8, 6.8),
      bulto(...g(8, -2), 7, 7),
    ],
    r,
    { tex: lana },
  );
  // Las costillas, encendidas por dentro.
  const brasa = p.fuego;
  for (let i = 0; i < 4; i++) {
    const a = g(-6.4 + i * 2.9, -4.6 + (i % 2) * 0.4);
    const b = g(-8 + i * 2.9, 1.6 + i * 0.6);
    s.trazo(
      [a, [mezcla(a[0], b[0], 0.5) + 1, mezcla(a[1], b[1], 0.5)], b],
      [1.3, 1],
      brasa > 0.5 ? f.slice(1) : C.piel,
      {
        luz: brasa > 0.5 ? 0.1 + Math.sin(p.t * 2 + i) * 0.16 : -0.2,
        sombra: 0,
      },
    );
  }
  pata(0, 0.02);

  // El cuello y la cabeza.
  const gh = girado(g(17 + p.cab[0], -9 + p.cab[1]), p.cab[2] + p.torso * 0.4);
  s.masa([...tramo(g(8, -4), gh(-3, 2), 6.4, 4.4)], r, {
    luz: 0.02,
    tex: lana,
    une: junta(g(7, -3), 6),
  });
  for (const [x, l] of [
    [1, -0.14],
    [-2.4, 0.04],
  ] as const)
    s.tela([gh(x - 1.6, -2.6), gh(x - 4, -10.4), gh(x + 2.2, -3.6)], r, 0.56, { luz: l });
  const ab = p.boca;
  const gj = girado(gh(-0.4, 2), p.cab[2] + p.torso * 0.4 + ab * 0.62);
  if (ab > 0.2) {
    s.tela(
      [gh(-1, 1), gh(11, 2), gj(10, 1.4), gj(0, 2)],
      f.slice(1),
      (x) => 0.7 - Math.abs(x - gh(4, 0)[0]) * 0.05,
      { sombra: 0 },
    );
  }
  s.masa([...tramo(gj(0, 1.6), gj(9.4, 1.6), 2.3, 1.4)], r, { luz: -0.06 });
  s.masa(
    [bulto(...gh(-1, -0.4), 5, 4.5), bulto(...gh(5, 0.4), 5, 2.8), bulto(...gh(9, 0.8), 3, 2.1)],
    r,
    { luz: 0.07, tex: lana, une: junta(gh(-4, 1), 4) },
  );
  for (const x of [4.4, 6.8, 9.2]) {
    s.trazo([gh(x, 2), gh(x + 0.2, 4.2)], [1.4, 0.6], C.una, { luz: 0.3, sombra: 0 });
    if (ab > 0.2)
      s.trazo([gj(x - 0.6, 1), gj(x - 0.4, -1)], [1.4, 0.6], C.una, { luz: 0.3, sombra: 0 });
  }
  s.punto(...gh(11.4, -0.4), '#050408');
  if (p.fuego > 0.3) {
    s.punto(...gh(2.6, -1.2), f[4])
      .punto(...gh(3.6, -1), f[3])
      .punto(...gh(1.6, -1.6), f[2]);
    if (p.fuego > 1.2) s.llama(...gh(1.6, -2), 5 * p.fuego - 3, p.t, f.slice(1));
  }
  pata(2, 0.03);
  return s;
}

/** Los huesos negros, humeando. */
function resto(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H);
  const r = C.piel;
  const f = FUEGO[k]!;
  const y = suelo;
  const X = X0 + 2;
  const lana = pelo(0.1, 0.08, [X, y], 4, 1.6);
  s.trazo(ese([X - 15, y - 4], [X - 22, y - 2], [X - 27, y - 1], [X - 33, y - 3], 8), [4, 1.6], r);
  for (const [x, l] of [
    [-10, -0.12],
    [12, -0.1],
  ] as const)
    s.masa([...tramo([X + x, y - 4], [X + x + 13, y - 1.8], 3.4, 1.7)], r, { luz: l });
  s.masa(
    [
      bulto(X - 11, y - 5.4 - u, 8, 5.4),
      bulto(X - 3, y - 5 - u, 8, 5),
      bulto(X + 6, y - 6 - u, 9, 6),
    ],
    r,
    { tex: lana },
  );
  for (let i = 0; i < 4; i++)
    s.trazo(
      [
        [X - 1 + i * 3, y - 10 - u],
        [X - 3 + i * 3, y - 2.4],
      ],
      [1.3, 1],
      u > 0.3 ? f.slice(0, 3) : r,
      { luz: u > 0.3 ? -0.05 : -0.2, sombra: 0 },
    );
  s.masa([...tramo([X + 8, y - 4], [X + 20, y - 1.6], 3.6, 1.8)], r, { luz: 0.05 });
  s.masa([...tramo([X + 12, y - 7 - u * 2], [X + 20, y - 4.6 - u * 2], 5, 4)], r, {
    luz: 0.03,
    une: junta([X + 11, y - 6], 5),
    tex: lana,
  });
  const gh = girado([X + 23, y - 4.4 - u * 3], 0.1 + u * 0.2);
  s.tela([gh(-4, -2.6), gh(-10, -5.4), gh(-1, -3.6)], r, 0.56);
  s.masa([...tramo(gh(0, 2.8), gh(9, 2.6), 1.6, 1.2)], r, { luz: -0.06 });
  s.masa(
    [bulto(...gh(-1, -0.4), 5, 4), bulto(...gh(5, 0.6), 5, 2.6), bulto(...gh(9, 1), 3, 2)],
    r,
    { luz: 0.07 },
  );
  s.punto(...gh(2.6, -1), u > 0.6 ? f[2] : '#050408').punto(...gh(3.6, -1), '#050408');
  return s.revela();
}

export const sabuesoArt = porColor(3, (k) => {
  const f = FUEGO[k]!;
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const AGACHA = m({
    dx: -7,
    alto: -5,
    torso: 0.1,
    cab: [1, 7, 0.12],
    boca: 0.5,
    fuego: 1.6,
    patas: [
      [-20, 0],
      [-13, 0],
      [15, 0],
      [22, 0],
    ],
    cola: 4,
  });
  const SALTA = m({
    dx: 14,
    alto: 11,
    torso: -0.24,
    cab: [3, 0, -0.05],
    boca: 1,
    fuego: 1.4,
    patas: [
      [-29, 7],
      [-24, 3],
      [18, 16],
      [24, 20],
    ],
    cola: 7,
  });
  const MUERDE = m({
    dx: 22,
    alto: 1,
    torso: 0.14,
    cab: [5, 4, 0.1],
    boca: 0.05,
    fuego: 1.3,
    patas: [
      [-20, 3],
      [-15, 0],
      [15, 0],
      [22, 0],
    ],
    cola: -2,
  });
  const DUELE = m({
    dx: -6,
    alto: -1,
    torso: -0.14,
    cab: [-4, -3, -0.5],
    boca: 0.9,
    fuego: 0.5,
    cola: 9,
  });
  const CEDE = m({
    dx: -3,
    alto: -9,
    torso: 0.1,
    cab: [1, 6, 0.4],
    boca: 0.3,
    fuego: 0.2,
    patas: [
      [-21, 0],
      [-15, 0],
      [13, 0],
      [21, 0],
    ],
    cola: 12,
  });
  return arte(
    'bestia',
    `sabueso${k}`,
    {
      idle: vuelta(8, (t) =>
        d(
          m({
            t,
            alto: -0.4 - Math.sin(t) * 0.7,
            cab: [0, Math.sin(t - 0.6) * 0.8, Math.sin(t - 0.6) * 0.04],
            cola: Math.sin(t + 1) * 2,
          }),
        ),
      ),
      windup: hacia(QUIETO, AGACHA, 4).map((p, i) => d({ ...p, t: i * 1.1 })),
      strike: [
        con(SALTA, (b) => {
          rayas(b, X0 - 8, suelo - 36, suelo - 12, 22, f.slice(1), 3, 6);
          polvo(b, X0 - 14, suelo, 0.3, 22, HUMO, { n: 6, dir: -1 });
        }),
        con(MUERDE, (b) => {
          tajo(b, [X0 + 40, suelo - 20], 19, 6, -1.1, 0.9, f.slice(1));
          salta(b, [X0 + 56, suelo - 16], 0.4, f.slice(1), { lejos: 12, alto: 12, n: 12 });
          rayas(b, X0 + 2, suelo - 30, suelo - 6, 24, f.slice(1), 6, 5);
        }),
        con(m({ t: 1 }, MUERDE), (b) =>
          salta(b, [X0 + 56, suelo - 16], 0.8, f.slice(1), { lejos: 14, alto: 14, n: 10 }),
        ),
        d(entre(MUERDE, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(CEDE),
        ...[1, 0.5, 0.1].map((u, i) => {
          const b = resto(k, u);
          polvo(b, X0 + 2, suelo - 9 - i * 6, 0.25 + i * 0.25, 22, HUMO, {
            n: 6,
            r: 4,
            semilla: i,
          });
          return b;
        }),
        resto(k, 0),
      ],
    },
    { foot: X0, chest: 22, span: 38 },
  );
});
