/**
 * El Necrófago (marismas): un muerto de hambre, encorvado, con los brazos hasta el suelo y el espinazo
 * por fuera. Se encoge y saca la lengua (el aviso), y salta con las dos zarpas por delante. Al morir
 * se le vence el espinazo y queda de bruces.
 */
import type { PixelBuffer } from '../pixel';
import { arte, azar, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, posa, serpentina, type Tex } from '../talla';
import { polvo, rayas, salta, tajo } from '../efectos';
import { curva, ese, vuelta } from './comun';
import { garras } from './partes';

const W = 136;
const H = 64;
const X0 = 46;
const suelo = H - 2;
const PIEL = [
  ['#131b17', '#2a3a2f', '#4a6048', '#748c62', '#a6b886', '#dce2ba'],
  ['#18111e', '#342840', '#574668', '#806e92', '#afa2bb', '#e0d8e0'],
] as const;
const C = {
  hueso: ['#5a4c3e', '#9c8c6e', '#d8cca4', '#fbf4d8'],
  una: ['#1c1614', '#4c4034', '#948468', '#e8dcb4'],
  trapo: ['#2a1e18', '#54402e', '#86684a', '#b4946c'],
  boca: ['#1c0408', '#54101a', '#982c34'],
  lengua: ['#54142c', '#9c2c50', '#dc6484', '#ffb0b8'],
  pelo: ['#0c0a0a', '#1e1a18', '#38312c', '#5a5046'],
} as const;
const OJO = ['#ffe45c', '#ff7a5c'] as const;
const POLVO = ['#3c4430', '#66704c', '#94a070', '#c4cc9c'];
const LUZ = ['#7c8c68', '#ccd8ac', '#f8fce0', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  torso: number;
  cab: readonly [number, number, number];
  boca: number;
  lengua: number;
  ojo: number;
  mc: Pt;
  ml: Pt;
  /** Hacia dónde apuntan las garras de cada mano. */
  ac: number;
  al: number;
  pies: readonly [Pt, Pt];
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  torso: 0.92,
  cab: [0, 0, 0],
  boca: 0.3,
  lengua: 0.3,
  ojo: 1,
  mc: [5, 18],
  ml: [13, 17],
  ac: 1,
  al: 0.9,
  pies: [
    [-7, 0],
    [3, 0],
  ],
};
/** Manchas y pellejo. */
const manchas =
  (o: Pt): Tex =>
  (x, y) =>
    azar(Math.floor((x - o[0]) / 3) * 17 + Math.floor((y - o[1]) / 2.4) * 31) > 0.8 ? -0.14 : 0;

function cabeza(
  s: Talla,
  gh: (x: number, y: number) => Pt,
  a: number,
  k: number,
  p: Pick<Pose, 't' | 'boca' | 'lengua' | 'ojo'>,
): void {
  const r = PIEL[k]!;
  // Cuatro greñas, que cuelgan por detrás.
  for (const [x, y, l] of [
    [-3, -4, 11],
    [-5, -2, 12],
    [-5.4, 0.6, 10],
  ] as const) {
    const o = gh(x, y);
    const v = Math.sin(p.t + x) * 1;
    s.trazo(curva(o, [o[0] - 5, o[1] + 1], [o[0] - 6 + v, o[1] + l], 6), [2.6, 0.8], C.pelo, {
      luz: 0.06,
      sombra: 0.5,
    });
  }
  const ab = p.boca;
  const gj = girado(gh(-1.6, 2), a + ab * 0.7);
  if (ab > 0.15)
    s.tela([gh(-1, 1.4), gh(8, 2.2), gj(8, 1.6), gj(0, 1)], C.boca, 0.5, { sombra: 0 });
  if (p.lengua > 0.05) {
    const o = gj(4, 0.4);
    const l = 4 + p.lengua * 9;
    s.trazo(
      ese(
        o,
        [o[0] + 5, o[1] + 1],
        [o[0] + 4 + l * 0.4, o[1] + l * 0.9],
        [o[0] + 2 + l * 0.6 + Math.sin(p.t) * 1.2, o[1] + l * 0.9],
        8,
      ),
      [2.6, 1.2],
      C.lengua,
      { sombra: 0.4 },
    );
  }
  // La quijada, al aire.
  s.masa([...tramo(gj(-0.4, 1.4), gj(7, 2), 2.5, 1.9)], C.hueso, { luz: -0.12 });
  for (const x of [2.6, 4.6, 6.6, 8.2])
    s.trazo([gj(x, 1.4), gj(x + 0.2, -1)], [1.5, 0.7], C.hueso, { luz: 0.24, sombra: 0 });
  s.masa(
    [bulto(...gh(-0.6, -1.4), 6, 5.2), bulto(...gh(4, 0), 4.6, 3.4), bulto(...gh(7, 0.8), 2.4, 2)],
    r,
    { luz: 0.08, tex: manchas(gh(0, 0)) },
  );
  for (const x of [3.2, 5.4, 7.6])
    s.trazo([gh(x, 2), gh(x + 0.2, 4.6)], [1.6, 0.6], C.hueso, { luz: 0.24, sombra: 0 });
  s.masa([bulto(...gh(3, -1.4), 2.6, 2.1)], [r[0], r[0]], { sombra: 0 });
  if (p.ojo > 0.5) s.punto(...gh(3.2, -1.4), OJO[k]!).punto(...gh(4.2, -1.2), OJO[k]!);
  s.punto(...gh(8, -0.2), r[0]).punto(...gh(7, -0.8), r[0]);
}

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H);
  const r = PIEL[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 17 + p.baja];
  const g = girado(P, p.torso);
  const piel = manchas(P);

  const pierna = (i: number, luz: number) => {
    const a = g(i ? 1.4 : -0.6, 0.6);
    const z: Pt = [X + p.pies[i]![0], suelo - 1.8 + p.pies[i]![1]];
    const t: Pt = [z[0] - 4.6, z[1] - 6];
    const c = codo(a, t, 8.4, 8.4, -1);
    s.masa(
      [
        bulto(a[0], a[1], 4.4, 4.8),
        ...tramo(a, c, 4.2, 2.6),
        ...tramo(c, t, 2.8, 1.8),
        ...tramo(t, z, 2, 1.9),
      ],
      r,
      { luz, tex: piel, une: junta(a, 5) },
    );
    garras(s, z, 0.15, 5.6, C.una, { n: 3, abre: 0.4, g: 2, luz, gancho: 0.1 });
  };
  const brazo = (h: Pt, q: Pt, a: number, luz: number) => {
    const z: Pt = [h[0] + q[0], h[1] + q[1]];
    const c = codo(h, z, 11, 11, 1);
    s.masa(
      [
        bulto(h[0], h[1], 3.9, 3.9),
        ...tramo(h, c, 3.2, 2),
        ...tramo(c, z, 2.3, 2.4),
        bulto(z[0], z[1], 3, 2.7),
      ],
      r,
      { luz: luz + 0.05, tex: piel, une: junta(h, 5) },
    );
    garras(s, z, a, 10.5, C.una, { n: 3, abre: 0.52, g: 2.4, luz: luz + 0.1, gancho: -0.55 });
  };

  brazo(g(3, -11), p.ml, p.al, -0.18);
  pierna(1, -0.18);
  // El espinazo por fuera, y el tronco: la cadera, la cintura hundida y las costillas.
  for (const [x, y, l] of [
    [-3.4, -1.5, 3],
    [-3.6, -5, 3.6],
    [-5.4, -8.6, 4.4],
    [-6.4, -12, 4.4],
    [-5.4, -15.4, 3.6],
  ] as const)
    s.trazo([g(x + 1.4, y), g(x - l * 0.8, y - l * 0.5)], [3.2, 0.8], C.hueso, {
      luz: 0.04,
      sombra: 0.6,
    });
  s.masa(
    [
      bulto(...g(0, 0), 5.4, 5),
      bulto(...g(-0.4, -5), 4.2, 4.6),
      bulto(...g(-0.6, -11), 7, 6.2),
      bulto(...g(-2, -14), 4.8, 4.4),
    ],
    r,
    { tex: piel },
  );
  for (let i = 0; i < 4; i++)
    s.trazo(
      curva(g(-3, -7.4 - i * 2.3), g(3, -5.8 - i * 2.3), g(6, -8.6 - i * 2), 6),
      [1.3, 1],
      [r[0], r[1]],
      { luz: 0.1, sombra: 0 },
    );
  pierna(0, 0.02);
  // Lo que queda de la mortaja.
  const v = Math.sin(p.t) * 0.9;
  const c0 = g(0, 0);
  s.tela(
    [
      g(-5, -1.6),
      g(4.4, -3),
      [c0[0] + 6 + v, c0[1] + 6],
      [c0[0] + 3 + v, c0[1] + 5],
      [c0[0] + 1 + v, c0[1] + 10],
      [c0[0] - 2 + v, c0[1] + 6.4],
      [c0[0] - 6 + v, c0[1] + 9],
    ],
    C.trapo,
    (x, y) => 0.6 - Math.abs(Math.sin(x * 0.8 + y * 0.1)) * 0.34,
  );

  const a = p.cab[2];
  const gh = girado(g(4 + p.cab[0], -21.5 + p.cab[1]), a);
  s.masa(serpentina(curva(g(-1, -14), g(1, -19), gh(-3, 1), 6), [4.4, 3.2]), r, {
    tex: piel,
    une: junta(g(-1, -14), 5),
  });
  cabeza(s, gh, a, k, p);
  brazo(g(-1.4, -11.6), p.mc, p.ac, 0.05);
  return s;
}

function caido(k: number): PixelBuffer {
  const s = new Talla(W, H);
  const r = PIEL[k]!;
  const y = suelo;
  const X = X0 - 2;
  const piel = manchas([X, y]);
  s.masa(
    [
      ...tramo([X - 4, y - 4], [X - 13, y - 5], 4, 2.6),
      ...tramo([X - 13, y - 5], [X - 22, y - 2], 2.4, 1.8),
    ],
    r,
    {
      tex: piel,
    },
  );
  garras(s, [X - 23, y - 2], 2.9, 5, C.una, { n: 3, abre: 0.4, g: 2, gancho: -0.1 });
  for (const [x, l] of [
    [-3, 3],
    [2, 3.6],
    [7, 4.4],
    [12, 4],
  ] as const)
    s.trazo(
      [
        [X + x, y - 7],
        [X + x - 2, y - 9 - l],
      ],
      [3.2, 0.8],
      C.hueso,
      { sombra: 0.6 },
    );
  s.masa(
    [
      bulto(X - 2, y - 4.4, 5.6, 4.4),
      bulto(X + 4, y - 4, 5, 3.8),
      bulto(X + 11, y - 5.4, 7.4, 5.4),
    ],
    r,
    {
      tex: piel,
    },
  );
  for (let i = 0; i < 4; i++)
    s.trazo(
      curva([X + 7 + i * 2.6, y - 9], [X + 9.6 + i * 2.6, y - 5], [X + 7 + i * 2.6, y - 1], 5),
      [1.3, 1],
      [r[0], r[1]],
      { luz: 0.1, sombra: 0 },
    );
  s.tela(
    [
      [X - 7, y - 8],
      [X + 2, y - 8.6],
      [X + 3, y],
      [X - 2, y - 2],
      [X - 9, y],
    ],
    C.trapo,
    (x) => 0.6 - Math.abs(Math.sin(x * 0.8)) * 0.34,
  );
  const gh = girado([X + 24, y - 5], 0.24);
  s.masa([...tramo([X + 16, y - 6], gh(-3, 1), 4, 3)], r, {
    tex: piel,
    une: junta([X + 15, y - 6], 5),
  });
  cabeza(s, gh, 0.24, k, { t: 0, boca: 0.3, lengua: 0.05, ojo: 0 });
  s.trazo(curva(gh(5, 4), [X + 34, y - 1], [X + 41, y - 0.6], 6), [2.4, 1.2], C.lengua);
  s.masa(
    [
      ...tramo([X + 11, y - 5], [X + 19, y - 1.6], 3.2, 2.2),
      ...tramo([X + 19, y - 1.6], [X + 30, y - 1.6], 2.2, 2.4),
    ],
    r,
    {
      luz: 0.06,
      tex: piel,
      une: junta([X + 11, y - 5], 4),
    },
  );
  garras(s, [X + 30, y - 1.6], -0.06, 9, C.una, {
    n: 4,
    abre: 0.22,
    g: 2.4,
    luz: 0.1,
    gancho: 0.1,
  });
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const necrofagoArt = porColor(2, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const ENCOGE = m({
    dx: -8,
    baja: 4,
    torso: 0.78,
    cab: [-1, 2, -0.3],
    boca: 1,
    lengua: 1,
    mc: [-7, 9],
    ml: [-1, 11],
    ac: 2,
    al: 1.7,
  });
  const SALTA = m({
    dx: 15,
    baja: -7,
    torso: 1.2,
    cab: [-1, 1, -0.1],
    boca: 1,
    lengua: 0.5,
    mc: [14, -4],
    ml: [17, 2],
    ac: 0.1,
    al: 0.2,
    pies: [
      [-17, -6],
      [-10, -3],
    ],
  });
  const CAE = m({
    dx: 20,
    baja: 3,
    torso: 1.16,
    cab: [0, 0, 0.1],
    boca: 0.8,
    lengua: 0.3,
    mc: [14, 14],
    ml: [18, 12],
    ac: 0.7,
    al: 0.6,
  });
  const DUELE = m({
    dx: -6,
    baja: 0,
    torso: 0.5,
    cab: [-3, 1, -0.5],
    boca: 1,
    lengua: 0.6,
    ojo: 0,
    mc: [5, 13],
    ml: [12, 9],
  });
  return arte(
    'muerto',
    `necrofago${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            baja: 0.4 + Math.sin(t) * 0.8,
            cab: [Math.sin(t * 2) * 0.5, Math.sin(t - 0.6) * 0.6, Math.sin(t) * 0.07],
            boca: 0.3 + Math.sin(t) * 0.15,
            mc: [5, 18 - Math.sin(t) * 0.8],
            ml: [13, 17 - Math.sin(t) * 0.8],
          }),
        ),
      ),
      windup: hacia(QUIETO, ENCOGE, 4).map((p, i) => d({ ...p, t: i })),
      strike: [
        con(SALTA, (b) => {
          rayas(b, X0 - 6, suelo - 38, suelo - 8, 24, LUZ, 3, 6);
          polvo(b, X0 - 14, suelo, 0.35, 20, POLVO, { n: 6, dir: -1 });
        }),
        con(CAE, (b) => {
          tajo(b, [X0 + 40, suelo - 14], 23, 6, -1.5, 0.9, LUZ);
          tajo(b, [X0 + 46, suelo - 13], 18, 5, -1.3, 0.9, LUZ);
          salta(b, [X0 + 64, suelo - 8], 0.3, LUZ, { lejos: 9, alto: 10, n: 8 });
        }),
        con(m({ t: 1 }, CAE), (b) => tajo(b, [X0 + 40, suelo - 14], 23, 5, -0.5, 1.1, LUZ, 0.6)),
        d(entre(CAE, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(
          m(
            { dx: -2, baja: 6, torso: 1.3, cab: [0, 3, 0.5], mc: [8, 9], ml: [13, 9], ac: 0.6 },
            DUELE,
          ),
        ),
        ...[0.35, 0.75].map((u) => {
          const b = caido(k);
          polvo(b, X0 + 4, suelo, u, 46, POLVO, { n: 9 });
          return b;
        }),
        caido(k),
      ],
    },
    { foot: X0, chest: 20, span: 34 },
  );
});
