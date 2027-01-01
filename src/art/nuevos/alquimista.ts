/**
 * La Rata alquimista (ruinas): una rata de pie, con gafas de latón, delantal y una mochila de frascos
 * que borbotea. Levanta un frasco, lo agita y se enciende (el aviso); luego lo tira y revienta en una
 * nube. Al morir cae de espaldas encima de la mochila y se le rompe todo.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, mezcla, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pelo, posa, serpentina } from '../talla';
import { polvo, salta } from '../efectos';
import { aEscala, PI, curva, ese, vuelta } from './comun';
import { garras } from './partes';

const W = 156;
const H = 66;
const K = 0.84;
const X0 = 50;
const suelo = H - 2;
const PELO = [
  ['#1a1210', '#3a2820', '#604434', '#8a664c', '#b8946c', '#e4c8a0'],
  ['#14151c', '#2a2c38', '#484c5a', '#6e7482', '#9ca2ac', '#d0d4d4'],
  ['#4a4048', '#7c7074', '#aca09c', '#d4ccc0', '#f2eee0', '#ffffff'],
] as const;
const JUGO = [
  ['#1c5414', '#44ac20', '#a4f048', '#f4ffc0'],
  ['#6a2008', '#d85c10', '#ffb030', '#fff4b0'],
  ['#4c1060', '#a034b8', '#ec80f0', '#ffe4ff'],
] as const;
const C = {
  rosa: ['#5c2c34', '#a05c5c', '#dc9488', '#ffccb8'],
  cuero: ['#1e120c', '#40261a', '#6a432a', '#9a6a40', '#c89a64'],
  bata: ['#1c2430', '#344458', '#546c80', '#8098a4', '#b4c4c4'],
  laton: ['#4a2e0c', '#946420', '#d8a43c', '#ffe48c'],
  vidrio: ['#2c4850', '#6c9ca0', '#b0dcd8', '#f0ffff'],
  una: ['#2a2020', '#6c5c54', '#b8a894', '#f0e8d4'],
} as const;
const HUMO = ['#3a3c40', '#686c70', '#9ca0a0', '#ccd0cc'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  torso: number;
  cab: readonly [number, number, number];
  ojo: number;
  mc: Pt;
  ml: Pt;
  /** El frasco de la mano: 0, no lo tiene; 1, encendido. */
  frasco: number;
  pies: readonly [number, number];
  cola: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  torso: 0.3,
  cab: [0, 0, 0],
  ojo: 1,
  mc: [11, 9],
  ml: [14, 3],
  frasco: 0.4,
  pies: [-5, 7],
  cola: 0,
};

/** Un frasco de cuello corto, con su jugo; `o`, el centro de la panza y `a`, la inclinación. */
function frasco(s: Talla, o: Pt, a: number, n: number, k: number, brilla: number, t: number): void {
  const g = girado(o, a);
  s.trazo([g(0, -n * 0.8), g(0, -n * 1.9)], [n * 0.95, n * 0.85], C.vidrio, { luz: 0.02 });
  s.trazo([g(0, -n * 1.8), g(0, -n * 2.3)], [n * 0.9, n * 0.8], C.cuero, { luz: 0.2 });
  s.masa([bulto(...o, n, n)], C.vidrio, { luz: 0.04 });
  s.masa([bulto(...g(0, n * 0.16), n * 0.78, n * 0.7)], JUGO[k]!, {
    luz: 0.05 + brilla * 0.35,
    sombra: 0,
  });
  s.punto(o[0] - n * 0.5, o[1] - n * 0.5, '#ffffff');
  if (brilla > 0.3)
    for (const i of [0, 1])
      s.punto(
        o[0] + Math.sin(t * 2 + i * 2) * n * 0.4,
        o[1] - Math.cos(t * 1.4 + i) * n * 0.3,
        JUGO[k]![3],
      );
}

function cabeza(
  s: Talla,
  gh: (x: number, y: number) => Pt,
  k: number,
  ojo: number,
  boca = 0,
): void {
  const r = PELO[k]!;
  const oreja = (x: number, y: number, luz: number) => {
    s.masa([bulto(...gh(x, y), 4.8, 5)], r, { luz });
    s.masa([bulto(...gh(x + 0.5, y + 0.4), 3.1, 3.4)], C.rosa, { luz: luz - 0.04, sombra: 0 });
  };
  oreja(2, -7, -0.14);
  if (boca > 0.1) s.masa([...tramo(gh(2, 4), gh(8, 4.4 + boca * 3), 2.4, 1.4)], r, { luz: -0.12 });
  s.masa(
    [
      bulto(...gh(-1, -0.4), 6, 5.4),
      bulto(...gh(4, 1), 5, 3.8),
      ...tramo(gh(6, 1.4), gh(12, 2.6), 3, 1.6),
    ],
    r,
    { luz: 0.06, tex: pelo(0.3, 0.09, gh(0, 0), 4, 1.5) },
  );
  s.masa([bulto(...gh(13.4, 2.4), 1.7, 1.5)], C.rosa, { luz: 0.1 });
  s.trazo([gh(10.4, 4), gh(10.6, 6.4)], [1.7, 1.3], ['#fff8dc', '#ffffff'], { sombra: 0 });
  for (const [x, y] of [
    [7, 6.6],
    [5, 7.4],
  ] as const)
    s.trazo([gh(10, 3.6), gh(x, y)], [0.9, 0.7], [r[4]], { sombra: 0 });
  // Las gafas: la correa y la lente, del color de sus jugos.
  s.trazo([gh(-6.4, -2), gh(2, -1)], [2, 2], C.cuero, { luz: 0.06, sombra: 0.5 });
  s.masa([bulto(...gh(3.4, -1), 3.4, 3.3)], C.laton, { luz: 0.1, sombra: 0.7 });
  if (ojo > 0.5) {
    s.masa([bulto(...gh(3.6, -0.9), 2.1, 2)], JUGO[k]!, { luz: 0.26, sombra: 0 });
    s.punto(...gh(2.8, -1.8), '#ffffff');
  } else {
    s.masa([bulto(...gh(3.6, -0.9), 2.1, 2)], C.vidrio, { luz: -0.3, sombra: 0 });
    s.trazo([gh(2, -2.4), gh(5, 0.8)], [0.9, 0.9], [C.vidrio[3]], { sombra: 0 });
  }
  oreja(-3.4, -6.4, 0.05);
}

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const r = PELO[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 15 + p.baja];
  const g = girado(P, p.torso);
  const lana = pelo(0.5, 0.09, P, 4, 1.5);

  // La cola, pelada.
  const c0 = g(-4, 2);
  s.masa(
    serpentina(
      ese(
        c0,
        [c0[0] - 14, suelo + 5],
        [c0[0] - 26, suelo + 3],
        [X - 37, suelo - 13 + Math.sin(p.t) * 2 + p.cola],
        18,
      ),
      (u) => 2.6 * (1 - u) + 0.9,
    ),
    C.rosa,
    { luz: -0.04, tex: (x) => ((Math.floor(x - X) + 90) % 3 === 0 ? -0.12 : 0) },
  );
  const pierna = (i: number, luz: number) => {
    const a = g(i ? 2 : -1, 1);
    const z: Pt = [X + p.pies[i]!, suelo - 1.4];
    const t: Pt = [z[0] - 4, z[1] - 4.4];
    const c = codo(a, t, 6.4, 6.4, -1);
    s.masa([bulto(a[0], a[1], 4.8, 5), ...tramo(a, c, 4.8, 3), ...tramo(c, t, 2.6, 1.7)], r, {
      luz,
      tex: lana,
      une: junta(a, 5),
    });
    s.trazo([t, z, [z[0] + 4, z[1] + 0.2]], [2.8, 2.4], C.rosa, { luz });
    garras(s, [z[0] + 4, z[1]], 0.1, 2.8, C.una, { n: 2, abre: 0.5, g: 1.6, luz, gancho: 0 });
  };
  const brazo = (h: Pt, q: Pt, luz: number) => {
    const z: Pt = [h[0] + q[0], h[1] + q[1]];
    const c = codo(h, z, 6.6, 6.6, 1);
    s.masa([...tramo(c, z, 2, 1.7)], r, { luz, tex: lana });
    const m: Pt = [mezcla(c[0], z[0], 0.4), mezcla(c[1], z[1], 0.4)];
    s.masa([...tramo(h, c, 3.6, 3), ...tramo(c, m, 3, 3.3)], C.bata, { luz, une: junta(h, 4) });
    const a = Math.atan2(z[1] - c[1], z[0] - c[0]);
    s.masa([bulto(z[0], z[1], 2.1, 1.9)], C.rosa, { luz });
    garras(s, z, a, 4, C.una, { n: 3, abre: 0.5, g: 1.6, luz, gancho: 0.6 });
  };

  // La mochila: una caja de cuero con tres frascos y un serpentín que humea.
  const gm = girado(g(-9, -10), p.torso * 0.7);
  const tubo = curva(gm(-3, -8), gm(-5, -19), gm(3, -16), 8);
  s.trazo(tubo, [2.6, 2.6], C.laton, { luz: 0.04 });
  frasco(s, gm(3, -9.6), p.torso * 0.5, 3.6, (k + 1) % 3, 0.2, p.t);
  frasco(s, gm(-4.6, -9), p.torso * 0.5 - 0.2, 4.2, k, 0.5, p.t + 1);
  s.tela([gm(-9, -7), gm(6, -7.6), gm(6, 9), gm(-8, 9)], C.cuero, (x, y) => {
    const o = gm(0, 0);
    return 0.56 - (x - o[0]) * 0.02 - (y - o[1]) * 0.012;
  });
  s.trazo([gm(-8.6, -2), gm(6, -2.4)], [2, 2], C.laton, { luz: -0.04, sombra: 0.5 });
  s.trazo([gm(-8.2, 5), gm(6, 4.8)], [2, 2], C.laton, { luz: -0.1, sombra: 0.5 });
  frasco(s, gm(-8.4, 3), 0.1, 2.8, (k + 2) % 3, 0.2, p.t + 2);

  brazo(g(4, -12), p.ml, -0.18);
  pierna(1, -0.17);
  s.masa(
    [bulto(...g(0, 0), 6.6, 5.8), bulto(...g(0.6, -6), 6.6, 6), bulto(...g(1, -11), 6, 5.2)],
    C.bata,
    { tex: (x, y) => ((Math.floor((x - X) * 0.9 + (y - P[1]) * 0.1) + 80) % 6 === 0 ? -0.1 : 0) },
  );
  pierna(0, 0.02);
  // El delantal, con su bolsillo.
  const v = Math.sin(p.t) * 0.7;
  s.tela(
    [
      g(1, -11),
      g(6.4, -10),
      g(8, -2),
      [g(8, 2)[0] + v, g(8, 2)[1] + 6],
      [g(0, 2)[0] + v, g(0, 2)[1] + 7.6],
      g(-1, -2),
    ],
    C.cuero,
    (x) => 0.8 - (x - P[0]) * 0.025,
    { luz: 0.02 },
  );
  s.trazo([g(0, -3), g(7.6, -3)], [1.6, 1.6], C.cuero, { luz: -0.16, sombra: 0.4 });
  s.trazo([g(-5, -12), g(1, -7), g(-4, 0)], [2, 2], C.cuero, { luz: 0.04, sombra: 0.5 });

  const gh = girado(g(6 + p.cab[0], -20 + p.cab[1]), p.cab[2]);
  s.masa([...tramo(g(2, -13), gh(-3, 2), 5, 4.2)], r, { tex: lana, une: junta(gh(-3, 2), 4) });
  s.trazo(curva(g(-4, -14), g(3, -12), g(7.4, -14), 6), [3.4, 2.8], C.bata, { luz: 0.1 });
  cabeza(s, gh, k, p.ojo);
  if (p.frasco > 0.05) {
    const h = g(-1.6, -12);
    frasco(
      s,
      [h[0] + p.mc[0] + 1, h[1] + p.mc[1] - 4],
      p.frasco > 0.6 ? Math.sin(p.t * 3) * 0.3 : 0.1,
      4,
      k,
      p.frasco,
      p.t,
    );
  }
  brazo(g(-1.6, -12), p.mc, 0.06);
  return s;
}

function caido(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const r = PELO[k]!;
  const y = suelo;
  const X = X0 - 2;
  const lana = pelo(0, 0.09, [X, y], 4, 1.5);
  // Los jugos, derramados, y los cristales.
  const j = JUGO[k]!;
  s.masa([bulto(X - 10, y - 0.6, 10 + u * 10, 1.9), bulto(X - 2, y - 0.6, 12 + u * 6, 1.6)], j, {
    luz: 0.1,
  });
  s.masa([bulto(X + 20, y - 0.4, 6 + u * 4, 1.4)], JUGO[(k + 1) % 3]!, { luz: 0.1 });
  s.masa(
    serpentina(
      ese([X + 9, y - 4], [X + 20, y - 1], [X + 30, y - 7], [X + 42, y - 1.4], 14),
      [2.5, 0.9],
    ),
    C.rosa,
  );
  s.tela(
    [
      [X - 17, y - 9],
      [X + 2, y - 7],
      [X + 3, y],
      [X - 15, y],
    ],
    C.cuero,
    0.46,
  );
  s.trazo(
    [
      [X - 16, y - 5],
      [X + 2, y - 4],
    ],
    [2, 2],
    C.laton,
    { sombra: 0.5 },
  );
  for (const [x, a] of [
    [-19, -0.6],
    [-23, 0.5],
    [-20, 0.1],
  ] as const)
    s.tela(
      [
        [X + x, y],
        [X + x + 2 + a * 3, y - 5],
        [X + x + 4, y],
      ],
      C.vidrio,
      0.66 + a * 0.3,
    );
  for (const [x, l] of [
    [13, -0.14],
    [10, 0.04],
  ] as const) {
    const c: Pt = [X + x + 4, y - 15 + l * 14];
    s.masa(
      [...tramo([X + 7, y - 8], c, 4.4, 2.6), ...tramo(c, [c[0] + 4, c[1] - 1], 2.4, 1.8)],
      r,
      {
        luz: l,
        tex: lana,
      },
    );
    s.trazo(
      [
        [c[0] + 4, c[1] - 1],
        [c[0] + 7, c[1] - 6],
      ],
      [2.6, 2.2],
      C.rosa,
      { luz: l },
    );
  }
  s.masa(
    [bulto(X + 5, y - 8, 7, 6), bulto(X - 2, y - 10, 7, 5.6), bulto(X - 8, y - 10, 5.6, 5)],
    C.bata,
    {},
  );
  s.tela(
    [
      [X - 6, y - 14.6],
      [X + 9, y - 13],
      [X + 12, y - 8],
      [X - 4, y - 9],
    ],
    C.cuero,
    0.7,
    { luz: 0.04 },
  );
  const gh = girado([X - 16, y - 9], -2.7);
  // La cabeza, colgando hacia atrás: de cara arriba.
  const gc = (x: number, yy: number): Pt => gh(x, -yy);
  s.masa([...tramo([X - 10, y - 10], gc(-2, 0), 4.6, 4)], r, { tex: lana });
  cabeza(s, gc, k, 0, 0.6);
  s.masa([...tramo([X - 4, y - 11], [X + 1, y - 5], 3, 2.6)], C.bata, { luz: 0.06 });
  s.masa([...tramo([X + 1, y - 5], [X + 6, y - 2], 2, 1.7)], r, { luz: 0.06 });
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const alquimistaArt = porColor(3, (k) => {
  const j = JUGO[k]!;
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const AGITA = m({
    dx: -5,
    baja: 1,
    torso: 0.06,
    cab: [-1, 0, -0.16],
    mc: [-2, -12],
    ml: [13, -2],
    frasco: 1,
    pies: [-8, 8],
  });
  const TIRA = m({
    dx: 6,
    baja: 2,
    torso: 0.62,
    cab: [1, 2, 0],
    mc: [13, 1],
    ml: [6, 9],
    frasco: 0,
    pies: [-12, 11],
    cola: -6,
  });
  const DUELE = m({
    dx: -6,
    torso: 0,
    cab: [-3, 1, -0.4],
    ojo: 0,
    mc: [8, 0],
    ml: [12, -4],
    frasco: 0,
  });
  /** El frasco por el aire, y la nube donde cae. */
  const vuela = (b: PixelBuffer, u: number, t: number) => {
    const x = mezcla(X0 + 22, X0 + 66, u);
    const y = suelo - 36 - Math.sin(u * PI * 0.72) * 14 + u * u * 32;
    const s = new Talla(W, H, K);
    frasco(s, [x, y], t * 2.4, 4, k, 1, t);
    b.blit(s.revela(), 0, 0);
  };
  const nube = (b: PixelBuffer, u: number) => {
    polvo(b, X0 + 64, suelo, u, 30, j, { n: 12, r: 7 });
    polvo(b, X0 + 62, suelo - 8, u, 18, j, { n: 7, r: 5, semilla: 5 });
    salta(b, [X0 + 64, suelo - 4], u, [...C.vidrio], { lejos: 18, alto: 20, n: 12 });
  };
  return arte(
    'alimana',
    `alquimista${k}`,
    {
      idle: vuelta(10, (t) =>
        con(
          m({
            t,
            baja: 0.3 + Math.sin(t) * 0.6,
            cab: [Math.sin(t * 2) * 0.5, 0, Math.sin(t * 2) * 0.05],
            mc: [11, 9 + Math.sin(t) * 0.6],
          }),
          (b) => {
            for (let i = 0; i < 3; i++) {
              const u = (t / (PI * 2) + i / 3) % 1;
              const x = X0 - 9 + Math.sin(u * 5 + i) * 2 - u * 5;
              b.ellipse(x, suelo - 41 - u * 12, 1.9 + u * 1.4, 1.7 + u, HUMO[u < 0.5 ? 2 : 1]!);
            }
          },
        ),
      ),
      windup: hacia(QUIETO, AGITA, 4).map((p, i) =>
        d({ ...p, t: i * 1.3, frasco: 0.5 + i * 0.17 }),
      ),
      strike: [
        con(TIRA, (b) => vuela(b, 0.15, 1)),
        con(m({ t: 1 }, TIRA), (b) => vuela(b, 0.62, 2)),
        con(m({ t: 2, dx: 4 }, TIRA), (b) => nube(b, 0.25)),
        con(entre(TIRA, QUIETO, 0.5), (b) => nube(b, 0.55)),
        con(entre(TIRA, QUIETO, 0.8), (b) => nube(b, 0.85)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map((p) =>
        d({ ...p, frasco: 0 }),
      ),
      down: [
        d(DUELE),
        d(
          m({ dx: -5, baja: 4, torso: -0.5, cab: [-3, 2, -0.6], mc: [9, -6], ml: [12, -8] }, DUELE),
        ),
        ...[0.25, 0.6, 1].map((u, i) => {
          const b = caido(k, u);
          if (i < 2) {
            polvo(b, X0 - 12, suelo, 0.25 + i * 0.35, 34, j, { n: 9 });
            salta(b, [X0 - 14, suelo - 8], 0.3 + i * 0.3, [...C.vidrio], {
              lejos: 18,
              alto: 16,
              n: 12,
            });
          }
          return b;
        }),
        caido(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 22, span: 32 }),
  );
});
