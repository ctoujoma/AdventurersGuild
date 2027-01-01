/**
 * El Jinete de huargo (bosque): un trasgo de los de siempre, con un cráneo por casco, a lomos de un
 * lobo que le viene grande. El huargo se agacha y él echa atrás la lanza (el aviso); luego cargan. Al
 * morir el lobo rueda y el trasgo sale por las orejas.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pelo, posa } from '../talla';
import { polvo, rayas, salta } from '../efectos';
import { aEscala, PI, ese, vuelta } from './comun';
import { garras } from './partes';

const W = 156;
const H = 88;
const K = 0.85;
const X0 = 60;
const suelo = H - 2;
const LOBO = [
  ['#14151d', '#282c38', '#434a58', '#667080', '#929ca6', '#c6ced0'],
  ['#1c100e', '#3a211a', '#5f3a28', '#8a5c3c', '#b48a60', '#dcbc90'],
] as const;
const C = {
  verde: ['#10300e', '#2a641c', '#4c962a', '#74c43c', '#b0e868'],
  chaleco: ['#240d0b', '#522014', '#843e22', '#b46a3a'],
  calzon: ['#0e2624', '#1e4640', '#34685c', '#548c78'],
  cuero: ['#1e120c', '#40261a', '#6a432a', '#966840'],
  hueso: ['#4c4038', '#8d7c66', '#c6b694', '#ece3c6', '#ffffff'],
  hierro: ['#20242e', '#48505e', '#7e8a98', '#c0ccd4', '#ffffff'],
  trapo: ['#3a0c14', '#7c1c22', '#b83a30', '#e46a48'],
  una: ['#1a1620', '#4a4450', '#948c90', '#d8d2c8'],
} as const;
const POLVO = ['#4c4438', '#7a6c54', '#a89878', '#d2c4a0'];
const LUZ = ['#8a7c68', '#d0c8b0', '#f8f4e4', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  alto: number;
  torso: number;
  cab: readonly [number, number, number];
  boca: number;
  ojo: number;
  patas: readonly [Pt, Pt, Pt, Pt];
  /** El trasgo: cuánto se echa adelante, la zarpa de la lanza (desde el hombro) y el ángulo de esta. */
  echa: number;
  mano: Pt;
  lanza: number;
  jinete: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 0,
  torso: 0,
  cab: [0, 0, 0],
  boca: 0.15,
  ojo: 1,
  patas: [
    [-20, 0],
    [-12, 0],
    [13, 0],
    [21, 0],
  ],
  echa: 0.06,
  mano: [6, 4],
  lanza: -0.5,
  jinete: 1,
};

/** El trasgo sentado: `o`, la silla. */
function trasgo(s: Talla, o: Pt, p: Pose, monta = true): void {
  const g = girado(o, p.echa);
  const h = g(0.4, -8);
  const M: Pt = [h[0] + p.mano[0], h[1] + p.mano[1]];
  const [ca, sa] = [Math.cos(p.lanza), Math.sin(p.lanza)];
  const en = (u: number, v = 0): Pt => [M[0] + u * ca - v * sa, M[1] + u * sa + v * ca];
  const lanza = () => {
    s.trazo([en(-17), en(30)], [1.9, 1.9], C.cuero, { luz: 0.14 });
    const v = Math.sin(p.t * 2) * 1.3;
    s.tela(
      [
        en(23, 0.6),
        [en(20)[0] - 7, en(20)[1] + 4 + v],
        [en(17)[0] - 4, en(17)[1] + 5],
        [en(15)[0] - 8, en(15)[1] + 8 + v],
        en(15, 0.6),
      ],
      C.trapo,
      (x) => 0.72 - Math.abs(Math.sin(x * 0.6 + p.t * 2)) * 0.3,
    );
    s.tela([en(29, -2.4), en(40), en(29, 2.4), en(27, 0)], C.hierro, (x, y) =>
      (x - M[0]) * -sa + (y - M[1]) * ca < 0 ? 0.86 : 0.46,
    );
  };
  // El brazo de lejos.
  s.masa([...tramo(g(2, -7), [g(2, -7)[0] + 5, g(2, -7)[1] + 4], 2.1, 1.8)], C.verde, {
    luz: -0.2,
  });
  s.masa([bulto(...g(-0.2, -1), 4, 3.6), bulto(...g(0, -6), 4.2, 4.2)], C.chaleco, { luz: 0.04 });
  s.trazo([g(-3.6, -2.4), g(3.6, -2)], [1.8, 1.8], C.cuero, { luz: -0.1, sombra: 0.4 });
  if (monta) {
    const k = g(4, 2.6);
    s.masa(
      [...tramo(g(-0.6, 0), k, 3.2, 2.5), ...tramo(k, [k[0] - 1.4, k[1] + 5.6], 2.3, 1.9)],
      C.calzon,
      { luz: 0.02 },
    );
    s.masa([bulto(k[0] - 0.6, k[1] + 7.2, 2.9, 1.8)], C.cuero, { luz: 0.05 });
  }
  // La cabeza: la oreja larga, la nariz y el cráneo de lobo por casco.
  const gh = girado(g(2, -14.5), p.echa * 0.4 - 0.04);
  s.trazo([gh(1, -0.4), gh(6, -3.4), gh(8, -5.4)], [2.6, 0.7], C.verde, { luz: -0.2 });
  s.masa([bulto(...gh(0, 0), 5.6, 5), bulto(...gh(2.6, 1.8), 4, 3)], C.verde, { luz: 0.06 });
  s.masa([bulto(...gh(6.2, 1.6), 1.9, 1.4)], C.verde, { luz: 0.1, sombra: 0.5 });
  s.trazo([gh(1.4, 4), gh(5.4, 3.6)], [1.2, 1.2], ['#1a0812'], { sombra: 0 });
  s.punto(...gh(2.6, 3.4), '#ffffff').punto(...gh(4.6, 3.4), '#ffffff');
  if (p.ojo > 0.5)
    s.punto(...gh(3, 0), '#fff08a')
      .punto(...gh(4, 0.2), '#e8a020')
      .punto(...gh(2, 0), C.verde[0]);
  else s.punto(...gh(3, 0.2), C.verde[0]).punto(...gh(4, 0.2), C.verde[0]);
  s.masa([bulto(...gh(-0.8, -3.8), 5.6, 3), bulto(...gh(4.4, -3), 3.6, 1.8)], C.hueso, {
    luz: 0.06,
    sombra: 0.9,
  });
  s.punto(...gh(3.4, -3.6), C.hueso[0]).punto(...gh(2.4, -3.8), C.hueso[0]);
  s.trazo([gh(6.4, -2), gh(6.6, 0)], [1.2, 0.6], C.hueso, { luz: 0.3, sombra: 0 });
  s.trazo([gh(-2, -0.4), gh(-8, -2.6), gh(-11, -5)], (u) => 3.8 * (1 - u) + 0.7, C.verde, {
    luz: 0.08,
    une: junta(gh(-2, 0), 2.6),
  });
  lanza();
  // El brazo de cerca, con el puño en el asta.
  const c = codo(h, M, 4.6, 4.8, 1);
  s.masa([...tramo(h, c, 2.5, 2), ...tramo(c, M, 2, 1.9)], C.verde, { luz: 0.05 });
  s.masa([bulto(M[0], M[1], 2.2, 2)], C.verde, { luz: 0.12 });
}

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const r = LOBO[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 23 - p.alto];
  const g = girado(P, p.torso);
  const lana = pelo(0.25, 0.1, P, 4.4, 1.6);
  const mechon = (o: Pt, a: number, l: number, luz: number, w = 3.6) =>
    s.trazo(
      [
        o,
        [o[0] + Math.cos(a) * l * 0.6, o[1] + Math.sin(a) * l * 0.6],
        [o[0] + Math.cos(a + 0.25) * l, o[1] + Math.sin(a + 0.25) * l],
      ],
      [w, 0.7],
      r,
      { luz, sombra: 0.5 },
    );

  const pata = (i: number, luz: number) => {
    const del = i > 1;
    const cerca = i === 0 || i === 2;
    const a = g(del ? 11 + (cerca ? 0 : 2) : -13 + (cerca ? 0 : 2), del ? 2 : 1);
    const [x, al] = p.patas[i]!;
    const z: Pt = [X + x, suelo - al - 1.6];
    if (del) {
      const c = codo(a, z, 11, 11, 1);
      s.masa([bulto(a[0], a[1], 5.6, 6.4), ...tramo(a, c, 4.8, 3), ...tramo(c, z, 2.8, 2.2)], r, {
        luz,
        tex: lana,
        une: junta([a[0], a[1] - 3], 6),
      });
    } else {
      const t: Pt = [z[0] - 4.4, z[1] - 7.4];
      const c = codo(a, t, 9.6, 9, -1);
      s.masa(
        [
          bulto(a[0], a[1], 6.4, 7),
          ...tramo(a, c, 6.2, 3.6),
          ...tramo(c, t, 3, 2.2),
          ...tramo(t, z, 2.2, 2),
        ],
        r,
        { luz, tex: lana, une: junta([a[0], a[1] - 3], 7) },
      );
    }
    s.masa([bulto(z[0] + 1.6, z[1] + 0.2, 3.6, 2)], r, { luz: luz + 0.06, sombra: 0.5 });
    garras(s, [z[0] + 3, z[1]], 0.15, 3.6, C.una, { n: 2, abre: 0.5, g: 1.8, luz: luz + 0.1 });
  };

  pata(1, -0.18);
  pata(3, -0.18);
  // La cola, peluda.
  const c0 = g(-18, -3);
  const ola = Math.sin(p.t) * 2;
  s.masa(
    [
      ...tramo(c0, [c0[0] - 9, c0[1] + 4 + ola * 0.4], 3.4, 4.6),
      ...tramo([c0[0] - 9, c0[1] + 4 + ola * 0.4], [c0[0] - 19, c0[1] + 4 + ola], 4.4, 1.4),
    ],
    r,
    { luz: -0.08, tex: lana },
  );
  s.masa(
    [
      bulto(...g(-13, -2), 8.4, 7.6),
      bulto(...g(-4, -2), 8, 6.6),
      bulto(...g(5, -1), 9.6, 8.4),
      bulto(...g(11, -2), 8.4, 8.4),
    ],
    r,
    { tex: lana },
  );
  for (const [x, y, a, l] of [
    [-16, 2, 2.2, 6],
    [-6, 4, 1.9, 6],
    [0, 5.4, 1.8, 6],
    [6, 6.4, 1.7, 7],
  ] as const)
    mechon(g(x, y), a, l, -0.1);
  pata(0, 0);

  // La silla, y el jinete encima.
  s.masa([bulto(...g(-3, -8), 7.4, 2.8, p.torso)], C.trapo, { luz: -0.02 });
  s.trazo([g(-4, -6), g(-3, 6)], [2, 2], C.cuero, { luz: 0, sombra: 0.5 });
  if (p.jinete > 0.5) trasgo(s, g(-3, -10.4), p);

  // El cuello con su melena, y la cabeza.
  const gh = girado(g(21 + p.cab[0], -10 + p.cab[1]), p.cab[2] + p.torso * 0.4);
  s.masa([...tramo(g(10, -5), gh(-4, 2), 8.4, 6)], r, {
    luz: 0.02,
    tex: lana,
    une: junta(g(9, -3), 8),
  });
  for (const [x, y, a, l] of [
    [-8, -4, 3.6, 8],
    [-10, 1, 3.1, 8],
    [-8, 7, 2.3, 7],
    [-4, 8, 1.8, 7],
  ] as const)
    mechon(gh(x, y), a + Math.sin(p.t + y) * 0.06, l, 0, 4.4);
  for (const [x, l] of [
    [1.4, -0.16],
    [-2.6, 0.06],
  ] as const)
    s.tela([gh(x - 2, -3), gh(x - 2.6, -11), gh(x + 2.6, -4)], r, 0.56, { luz: l });
  const ab = p.boca;
  const gj = girado(gh(-0.4, 2.4), p.cab[2] + p.torso * 0.4 + ab * 0.6);
  if (ab > 0.2)
    s.tela([gh(-1, 1), gh(12, 2), gj(11, 1.4), gj(0, 2)], ['#2a0812', '#6e1c28', '#b04448'], 0.4, {
      sombra: 0,
    });
  s.masa([...tramo(gj(0, 1.8), gj(10.4, 1.6), 2.6, 1.6)], r, { luz: -0.1 });
  s.masa(
    [
      bulto(...gh(-1, -0.4), 6, 5.4),
      bulto(...gh(5.6, 0.6), 5.6, 3.2),
      bulto(...gh(10, 1), 3.2, 2.4),
    ],
    r,
    { luz: 0.07, tex: lana, une: junta(gh(-5, 1), 5) },
  );
  for (const x of [5, 7.6, 10]) {
    s.trazo([gh(x, 2.4), gh(x + 0.2, 5)], [1.5, 0.6], C.hueso, { luz: 0.3, sombra: 0 });
    if (ab > 0.2)
      s.trazo([gj(x - 0.6, 1), gj(x - 0.4, -1.2)], [1.5, 0.6], C.hueso, { luz: 0.3, sombra: 0 });
  }
  s.masa([bulto(...gh(12.4, -0.4), 1.5, 1.3)], ['#08060c', '#1a161e'], { sombra: 0 });
  if (p.ojo > 0.5)
    s.punto(...gh(2.8, -1.4), '#ffe36a')
      .punto(...gh(3.8, -1.2), '#ff9a2a')
      .punto(...gh(1.8, -1.6), r[0]);
  else s.punto(...gh(2.8, -1.2), r[0]).punto(...gh(3.8, -1.2), r[0]);
  pata(2, 0.03);
  return s;
}

/** El huargo de lado y el trasgo volando por delante (`u`: 1, en el aire; 0, de morros). */
function caido(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const r = LOBO[k]!;
  const y = suelo;
  const X = X0 - 2;
  const lana = pelo(0.1, 0.1, [X, y], 4.4, 1.6);
  s.trazo(
    ese([X - 20, y - 5], [X - 28, y - 3], [X - 34, y - 2], [X - 41, y - 3], 8),
    (v) => 7 * Math.sin(0.5 + v * 2.2) + 0.8,
    r,
    { tex: lana, luz: -0.06 },
  );
  for (const [x, l] of [
    [-14, -0.16],
    [12, -0.14],
  ] as const)
    s.masa([...tramo([X + x, y - 9], [X + x + 13, y - 11], 3.8, 2.2)], r, { luz: l });
  s.masa([bulto(X - 14, y - 7, 10, 7), bulto(X - 3, y - 7, 10, 7), bulto(X + 8, y - 8, 11, 8)], r, {
    tex: lana,
  });
  s.masa([bulto(X - 3, y - 12, 7, 2.8)], C.trapo, { luz: 0 });
  for (const x of [-15, 8]) {
    s.masa([...tramo([X + x, y - 4], [X + x + 15, y - 2], 4, 2.2)], r, { luz: 0.04, tex: lana });
    garras(s, [X + x + 16, y - 2], 0.1, 3.4, C.una, { n: 2, abre: 0.5, g: 1.8 });
  }
  const gh = girado([X + 25, y - 6], 0.12);
  s.masa([...tramo([X + 14, y - 8], gh(-3, 1), 8, 5.4)], r, {
    tex: lana,
    une: junta([X + 13, y - 8], 7),
  });
  s.tela([gh(-4, -3), gh(-10, -7), gh(-1, -4.6)], r, 0.56);
  s.masa([...tramo(gh(0, 3), gh(10, 3.4), 2, 1.4)], r, { luz: -0.08 });
  s.masa(
    [bulto(...gh(-1, 0), 6, 5), bulto(...gh(5.6, 0.8), 5.6, 3), bulto(...gh(10, 1.2), 3, 2.2)],
    r,
    { luz: 0.06 },
  );
  s.punto(...gh(2.6, -1), r[0]).punto(...gh(3.6, -1), r[0]);
  // El trasgo.
  const g = girado([X + 50 - u * 14, y - 5 - Math.sin(u * 2.4) * 30], PI / 2 - u * 1.2);
  s.masa([...tramo(g(-1, 3), g(-3, 9), 3, 2.2)], C.calzon);
  s.masa([bulto(...g(-3.4, 11), 2.6, 2)], C.cuero);
  s.masa([bulto(...g(0, 1), 4, 3.8), bulto(...g(0, -3), 4.2, 4)], C.chaleco);
  s.masa([...tramo(g(0, -5), g(7, -8 + u * 3), 2.2, 1.8)], C.verde, { luz: 0.05 });
  const gc = girado(g(1, -11), PI / 2 - u * 1.2 + 0.2);
  s.trazo([gc(-2, -0.4), gc(-7, -3), gc(-10, -4)], (v) => 3.6 * (1 - v) + 0.7, C.verde);
  s.masa(
    [bulto(...gc(0, 0), 5.2, 4.8), bulto(...gc(3, 1.6), 3.6, 2.8), bulto(...gc(6, 1.4), 1.8, 1.4)],
    C.verde,
    { luz: 0.08 },
  );
  s.punto(...gc(3, 0), C.verde[0]).punto(...gc(4, 0), C.verde[0]);
  const cas = girado([X + 62 - u * 26, y - 3 - Math.sin(u * 2.6) * 36], 0.3 + u * 2);
  s.masa([bulto(...cas(0, 0), 5, 3), bulto(...cas(4, 0.8), 3.2, 1.8)], C.hueso, { luz: 0.06 });
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const jineteArt = porColor(2, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const AGACHA = m({
    dx: -8,
    alto: -5,
    torso: 0.06,
    cab: [0, 6, 0.1],
    boca: 0.5,
    patas: [
      [-25, 0],
      [-17, 0],
      [16, 0],
      [24, 0],
    ],
    echa: -0.2,
    mano: [-3, 3],
    lanza: -0.06,
  });
  const SALTA = m({
    dx: 12,
    alto: 7,
    torso: -0.16,
    cab: [3, 1, 0],
    boca: 1,
    patas: [
      [-32, 6],
      [-27, 2],
      [21, 14],
      [28, 17],
    ],
    echa: 0.4,
    mano: [6, 5],
    lanza: 0.04,
  });
  const CLAVA = m({
    dx: 20,
    alto: 0,
    torso: 0.06,
    cab: [3, 3, 0.05],
    boca: 0.9,
    patas: [
      [-27, 4],
      [-20, 0],
      [17, 0],
      [26, 3],
    ],
    echa: 0.5,
    mano: [8, 4],
    lanza: 0.1,
  });
  const DUELE = m({
    dx: -6,
    alto: 1,
    torso: -0.16,
    cab: [-4, -4, -0.5],
    boca: 0.9,
    ojo: 0,
    echa: -0.5,
    mano: [6, -3],
    lanza: -1.1,
  });
  return arte(
    'trasgo',
    `jinete${k}`,
    {
      idle: vuelta(8, (t) =>
        d(
          m({
            t,
            alto: -Math.sin(t) * 0.7,
            cab: [0, Math.sin(t - 0.6) * 0.8, 0],
            echa: 0.06 + Math.sin(t) * 0.03,
            lanza: -0.5 + Math.sin(t) * 0.02,
          }),
        ),
      ),
      windup: hacia(QUIETO, AGACHA, 4).map((p, i) => d({ ...p, t: i })),
      strike: [
        con(SALTA, (b) => {
          rayas(b, X0 - 12, suelo - 48, suelo - 10, 24, LUZ, 3, 6);
          polvo(b, X0 - 18, suelo, 0.3, 26, POLVO, { n: 7, dir: -1 });
        }),
        con(CLAVA, (b) => {
          rayas(b, X0 + 2, suelo - 46, suelo - 8, 30, LUZ, 5, 6);
          salta(b, [X0 + 84, suelo - 27], 0.35, LUZ, { lejos: 10, alto: 10, n: 12 });
          polvo(b, X0 - 8, suelo, 0.5, 34, POLVO, { n: 8, dir: -1 });
        }),
        con(m({ t: 1 }, CLAVA), (b) => polvo(b, X0 - 4, suelo, 0.8, 38, POLVO, { n: 8, dir: -1 })),
        d(entre(CLAVA, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        caido(k, 1),
        (() => {
          const b = caido(k, 0.5);
          polvo(b, X0, suelo, 0.3, 60, POLVO, { n: 10 });
          return b;
        })(),
        (() => {
          const b = caido(k, 0);
          polvo(b, X0 + 46, suelo, 0.4, 20, POLVO, { n: 6 });
          return b;
        })(),
        caido(k, 0),
      ],
    },
    aEscala(K, { foot: X0, chest: 30, span: 50 }),
  );
});
