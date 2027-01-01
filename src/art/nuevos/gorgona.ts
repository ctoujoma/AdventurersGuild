/**
 * La Gorgona, guardiana de las marismas: de cintura para abajo, serpiente; por pelo, un nido de ellas.
 * Tres ataques: los mordiscos (las serpientes de la cabeza se estiran todas a la vez), la mirada (lo que
 * alcanza se llena de puntas de piedra) y el coletazo (la cola da la vuelta entera). Al morir se queda
 * de piedra, se raja y se desmorona.
 */
import type { PixelBuffer } from '../pixel';
import {
  arte,
  azar,
  bulto,
  codo,
  girado,
  mezcla,
  porColor,
  tramo,
  type Pt,
  type Rampa,
} from '../pinceles';
import { Talla, entre, escamas, hacia, junta, posa, roca, serpentina } from '../talla';
import { estacas, haz, onda, polvo, salta, tajo } from '../efectos';
import { aEscala, curva, ese, vuelta } from './comun';
import { zarpa } from './partes';

const W = 240;
const H = 124;
const K = 0.82;
const X0 = 98;
const suelo = H - 2;
const C = {
  piel: ['#14241c', '#2a4a34', '#4a7850', '#7cab6c', '#b4d890', '#e4f8c0'],
  cola: ['#0a2028', '#144048', '#226a70', '#3c9c90', '#7cd0ac', '#d0fcdc'],
  panza: ['#5c4c28', '#988444', '#d0bc74', '#f4ecb4'],
  sierpe: ['#240c30', '#4c1c5c', '#803484', '#b860ac', '#e8a0d0'],
  bronce: ['#3c1c10', '#7c4420', '#c07c34', '#f0bc60', '#fff0b0'],
  cuero: ['#2c0c14', '#5c1c24', '#943034', '#cc5448'],
  una: ['#0c1410', '#26342c', '#587060', '#d8ecc8'],
  casca: ['#4c3418', '#8c6830', '#c8a458', '#f0dc98'],
} as const;
const GRIS = ['#26282c', '#484c50', '#70767a', '#9ca2a2', '#c8ccc8', '#eceee8'];
const LUZ = ['#a86a40', '#ecc080', '#fff4d0', '#ffffff'];
const RAYO = ['#1c6c50', '#4cd898', '#c8ffb8', '#ffffff'];
const POLVO = ['#54504c', '#847e74', '#b4ac9c', '#dcd6c6'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  torso: number;
  cab: readonly [number, number, number];
  mc: Pt;
  ml: Pt;
  /** Lo que se estiran las serpientes de la cabeza. */
  saca: number;
  ojo: number;
  brilla: number;
  /** La cola: la punta y sus dos tirones, desde los pies. */
  cola: readonly [Pt, Pt, Pt];
  /** De piedra (0 o 1). */
  piedra: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  torso: 0.04,
  cab: [0, 0, 0],
  mc: [15, 8],
  ml: [20, -5],
  saca: 0,
  ojo: 1,
  brilla: 0,
  cola: [
    [-60, -34],
    [-84, -2],
    [-50, -2],
  ],
  piedra: 0,
};

/** Una serpiente de la cabeza, de `o` a `z`. */
function sierpe(s: Talla, pts: readonly Pt[], r: Rampa, luz: number, lengua: boolean): void {
  s.masa(
    serpentina(pts, (u) => 3.9 - u * 1.3),
    r,
    {
      luz,
      tex: (x, y) => (Math.sin(x * 1.2 + y * 1.2) > 0.66 ? -0.14 : 0),
    },
  );
  const [p, z] = [pts.at(-3)!, pts.at(-1)!];
  const a = Math.atan2(z[1] - p[1], z[0] - p[0]);
  const g = girado(z, a);
  if (lengua) s.trazo([g(4, 0.4), g(8.4, 0.8)], [0.9, 0.9], ['#ff3c58'], { sombra: 0 });
  s.masa([bulto(...g(0.6, 0), 3.7, 3, a), bulto(...g(3.4, 0.2), 2.4, 1.9, a)], r, {
    luz: luz + 0.12,
  });
  s.punto(...g(1.6, -1.2), r === GRIS ? GRIS[0]! : '#fff060');
}

function cabeza(s: Talla, gh: (x: number, y: number) => Pt, p: Pose, a: number): void {
  const R = (r: Rampa): Rampa => (p.piedra > 0.5 ? GRIS : r);
  const nido = (detras: boolean) => {
    for (let i = 0; i < 10; i++) {
      if ((i % 2 === 0) !== detras) continue;
      const q = -3.5 + i * 0.37;
      const o = gh(Math.cos(q) * 5 - 1.6, -1.6 + Math.sin(q) * 5.6);
      const l = 15 + ((i * 5) % 4) * 2.2;
      const v = Math.sin(p.t + i * 1.7);
      const A = q + a + v * 0.13;
      const z0: Pt = [o[0] + Math.cos(A) * l, o[1] + Math.sin(A) * l + 3];
      const z1: Pt = [o[0] + 42 + ((i * 7) % 5) * 8, o[1] - 12 + i * 5.4];
      const z: Pt = [mezcla(z0[0], z1[0], p.saca), mezcla(z0[1], z1[1], p.saca)];
      const u = Math.max(0, p.saca);
      const c1: Pt = [
        o[0] + Math.cos(A - 0.7) * l * 0.55 + u * 10,
        o[1] + Math.sin(A - 0.7) * l * 0.55 - u * 4,
      ];
      const c2: Pt = [
        mezcla(z[0] - Math.cos(A + 1.2) * l * 0.4, z[0] - 22, u),
        mezcla(z[1] - Math.sin(A + 1.2) * l * 0.4 - 4, z[1] - 5 + v * 3, u),
      ];
      sierpe(
        s,
        ese(o, c1, c2, z, 14),
        R(C.sierpe),
        detras ? -0.14 : 0.05,
        p.piedra < 0.5 && (u > 0.4 || (i + Math.round(p.t * 2)) % 4 === 0),
      );
    }
  };
  nido(true);
  s.masa([bulto(...gh(-1, -1), 7.4, 7.6)], R(C.sierpe), { luz: -0.06 });
  s.masa([bulto(...gh(2, 0.6), 7.4, 7.8), bulto(...gh(3.6, 5.6), 5, 4.2)], R(C.piel), {
    luz: 0.24,
  });
  // El ceño, los ojos y los colmillos.
  s.trazo([gh(-1.6, -3.6), gh(3.6, -1.6), gh(8, -3)], [2, 2.4, 1.6], R(C.piel), {
    luz: 0.2,
    sombra: 0.6,
  });
  const oscuro = p.piedra > 0.5 ? GRIS[0]! : '#0c1410';
  if (p.ojo > 0.5) {
    for (const [x, w] of [
      [1.2, 3.5],
      [6.8, 2.6],
    ] as const) {
      s.masa([bulto(...gh(x, 0), w, 2.5)], [oscuro], { sombra: 0 });
      s.trazo(
        [gh(x - w * 0.4, -0.3), gh(x + w * 0.5, 0)],
        [2.3, 2.1],
        p.piedra > 0.5 ? GRIS : RAYO,
        {
          luz: p.brilla > 0.4 ? 0.5 : 0.24,
          sombra: 0,
        },
      );
    }
  } else
    for (const x of [0, 5])
      s.trazo([gh(x, 0), gh(x + 2.6, 0.5)], [1.2, 1.1], [oscuro], { sombra: 0 });
  s.trazo([gh(1.4, 5), gh(4.4, 4.6), gh(7, 5)], [1.7, 1.9, 1.3], [oscuro], { sombra: 0 });
  for (const x of [2.4, 5.8])
    s.trazo([gh(x, 5), gh(x + 0.1, 7.4)], [1.4, 0.7], ['#c8c0a0', '#ffffff'], {
      luz: 0.3,
      sombra: 0,
    });
  nido(false);
  // La diadema.
  s.trazo(curva(gh(-4.6, -5), gh(1.6, -4.4), gh(6.4, -6.6), 6), [2.4, 1.8], R(C.bronce), {
    luz: 0.14,
    sombra: 0.5,
  });
}

function bicho(p: Pose): Talla {
  const s = new Talla(W, H, K);
  const R = (r: Rampa): Rampa => (p.piedra > 0.5 ? GRIS : r);
  const X = X0 + p.dx;
  const S = suelo;
  const P: Pt = [X - 5, S - 42 + p.baja];
  const g = girado(P, p.torso);
  const v = Math.sin(p.t);

  const suma = (q: Pt): Pt => [X + q[0], S + q[1]];
  const punta = suma(p.cola[0]);
  const A = ese(
    [punta[0] + v * 2, punta[1]],
    suma(p.cola[1]),
    suma(p.cola[2]),
    [X - 12, S - 8],
    22,
  );
  const B = ese(
    [X - 12, S - 8],
    [X + 12, S - 10],
    [X + 40, S - 2],
    [X + 29, S - 20 + p.baja * 0.4],
    14,
  );
  const D = ese(
    [X + 29, S - 20 + p.baja * 0.4],
    [X + 20, S - 36 + p.baja * 0.7],
    [X - 24, S - 22 + p.baja * 0.6],
    P,
    16,
  );
  const tex = escamas(4.4, 0.13, [X, S]);
  const tramoCola = (pts: readonly Pt[], w: (u: number) => number, luz: number, une?: Pt) => {
    s.masa(serpentina(pts, w), R(C.cola), {
      luz,
      tex,
      ...(une ? { une: junta(une, 11) } : {}),
    });
  };
  const brazo = (h: Pt, q: Pt, luz: number, lado: number) => {
    const z: Pt = [h[0] + q[0], h[1] + q[1]];
    const c = codo(h, z, 11, 10.6, lado);
    s.masa(
      [bulto(h[0], h[1], 4.4, 4.4), ...tramo(h, c, 3.8, 3), ...tramo(c, z, 2.9, 2.3)],
      R(C.piel),
      {
        luz,
        une: junta(h, 5),
      },
    );
    const a = Math.atan2(z[1] - c[1], z[0] - c[0]);
    const m = (u: number): Pt => [mezcla(c[0], z[0], u), mezcla(c[1], z[1], u)];
    s.trazo([m(0.34), m(0.86)], [6.6, 5.6], R(C.bronce), { luz: luz + 0.04 });
    zarpa(s, z, a, 3.9, 10.5, R(C.piel), R(C.una), { luz: luz + 0.1 });
  };

  // El cuerpo de serpiente: sube por detrás y da una vuelta por el suelo.
  tramoCola(D, (u) => 10.4 - u * 2.2 - Math.sin(u * Math.PI) * 0.8, -0.1);
  // La panza clara, por delante.
  s.masa(
    serpentina(
      D.map(([x, y], i) => [x + 3.6 - Math.abs(i - 9) * 0.14, y] as Pt).slice(5),
      (u) => 4.6 - u * 0.8,
    ),
    R(C.panza),
    {
      luz: -0.02,
      sombra: 0,
      tex: (_, y) => (Math.abs(y * 0.34 - Math.round(y * 0.34)) > 0.36 ? -0.2 : 0),
    },
  );
  tramoCola(B, (u) => 9.4 + u * 1, 0.02, [X + 29, S - 20]);
  tramoCola(A, (u) => 1.8 + 7.6 * Math.min(1, u * 1.3) ** 0.7, 0.03, [X - 12, S - 8]);
  // El cascabel.
  const [c0, c1] = [A[0]!, A[2]!];
  const ca = Math.atan2(c0[1] - c1[1], c0[0] - c1[0]);
  for (let i = 0; i < 5; i++) {
    const q = girado(c0, ca)(i * 3, 0);
    s.masa([bulto(q[0], q[1], 2.6, 3.9 - i * 0.55, ca)], R(C.casca), {
      luz: (i % 2) * 0.1,
      sombra: 1,
    });
  }

  brazo(g(7, -20), p.ml, -0.16, 1);
  // El torso: cintura, faldón de tiras y coraza.
  s.masa([bulto(...g(0, -3), 7, 7.4), bulto(...g(0, -10), 6.4, 7)], R(C.piel), {
    une: junta(P, 7),
  });
  for (let i = 0; i < 5; i++) {
    const x = -7.4 + i * 3.7;
    s.tela(
      [
        g(x - 2, -2),
        g(x + 2, -2),
        g(x + 2.6 + i * 0.3, 8 - Math.abs(i - 2)),
        g(x + 0.4 + i * 0.3, 11 - Math.abs(i - 2)),
        g(x - 1.8 + i * 0.3, 8 - Math.abs(i - 2)),
      ],
      R(C.cuero),
      0.62 - i * 0.07,
      { luz: (i % 2) * 0.08 },
    );
    s.punto(...g(x + 0.4, 7 - Math.abs(i - 2)), R(C.bronce)[3]!);
  }
  s.trazo([g(-8.4, -3), g(0, -1.4), g(8, -3)], [3.4, 3.8, 3.4], R(C.bronce), { luz: 0.08 });
  s.masa([bulto(...g(1, -2), 2.9, 2.9)], R(C.sierpe), { luz: 0.16, sombra: 0.6 });
  s.masa([bulto(...g(0.4, -14.6), 9, 8), bulto(...g(0.6, -19), 9.6, 5)], R(C.bronce), {
    luz: -0.02,
    tex: escamas(3.6, 0.14, g(0, 0)),
  });
  s.trazo(curva(g(-7, -22), g(1, -17), g(8, -22), 7), [2.4, 2.4], R(C.bronce), {
    luz: 0.22,
    sombra: 0.6,
  });
  // El cuello y la cabeza.
  const a = p.cab[2] + p.torso * 0.5;
  const gh = girado(g(4 + p.cab[0], -33 + p.cab[1]), a);
  s.masa([...tramo(g(1, -20), gh(-0.6, 5), 4, 3.4)], R(C.piel), {
    luz: -0.06,
    une: junta(g(1, -20), 4),
  });
  cabeza(s, gh, p, a);
  // Las hombreras y el brazo de acá.
  s.masa([bulto(...g(-7, -20), 5.6, 4.8)], R(C.bronce), { luz: 0.1 });
  brazo(g(-7, -18), p.mc, 0.05, 1);
  s.masa([bulto(...g(-7, -20.6), 5.2, 4)], R(C.bronce), { luz: 0.14, une: junta(g(-7, -22), 4) });
  return s;
}

/** Hecha escombros; `u`, de 0 a 1, lo que han bajado. */
function escombros(u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const y = suelo;
  const X = X0;
  const cae = (1 - u) * 20;
  for (let i = 0; i < 17; i++) {
    const x = X - 42 + ((i * 29) % 84);
    const r = 4 + azar(i * 7) * 5;
    const yy = Math.max(0, cae * azar(i * 3 + 1));
    s.masa([bulto(x, y - r * 0.6 - yy, r * 1.2, r, azar(i) * 3)], GRIS, {
      luz: (i % 3) * 0.06 - 0.1,
      tex: roca(7, 0.2, [i * 13, i]),
    });
  }
  s.masa(
    serpentina(
      ese([X - 44, y - 6], [X - 30, y - 15], [X - 12, y - 2], [X, y - 8 - cae * 0.3], 10),
      () => 7,
    ),
    GRIS,
    {
      luz: -0.02,
      tex: escamas(4.4, 0.13, [X, y]),
    },
  );
  s.masa([bulto(X + 14, y - 8 - cae * 0.5, 9, 8)], GRIS, {
    luz: 0.04,
    tex: escamas(3.6, 0.14, [X, y]),
  });
  const a = 0.5 + (1 - u) * 0.3;
  const gh = girado([X + 32, y - 9 - cae * 0.8], a);
  cabeza(s, gh, { ...QUIETO, piedra: 1, ojo: 0, t: 2 }, a);
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

const { m, d, con } = posa(bicho, QUIETO);
const RECOGE = m({
  dx: -6,
  baja: 2,
  torso: -0.2,
  cab: [-3, 2, -0.2],
  mc: [2, 15],
  ml: [13, 8],
  saca: -0.3,
  cola: [
    [-56, -44],
    [-88, -4],
    [-50, 0],
  ],
});
const MUERDE = m({
  dx: 6,
  torso: 0.3,
  cab: [3, 3, 0.16],
  mc: [-6, 16],
  ml: [2, 18],
  saca: 1,
  brilla: 0.6,
});
const ABRE = m({
  dx: -5,
  baja: -3,
  torso: -0.24,
  cab: [-3, 0, -0.24],
  mc: [-12, -12],
  ml: [17, -15],
  ojo: 0,
  cola: [
    [-58, -46],
    [-86, -6],
    [-52, 0],
  ],
});
const MIRA = m({
  dx: 2,
  torso: 0.14,
  cab: [3, 1, 0.12],
  mc: [-10, -9],
  ml: [18, -12],
  brilla: 1,
});
const ALZA = m({
  dx: -8,
  baja: 4,
  torso: -0.14,
  cab: [-1, 1, 0],
  mc: [12, 4],
  ml: [18, 2],
  cola: [
    [-50, -84],
    [-96, -46],
    [-58, 2],
  ],
});
const SOBRE = m({
  dx: 0,
  baja: 5,
  torso: 0.3,
  mc: [-8, 12],
  ml: [-2, 14],
  cola: [
    [-78, -14],
    [-70, 2],
    [-40, 2],
  ],
});
const AZOTA = m({
  dx: 4,
  baja: 6,
  torso: -0.24,
  cab: [1, 1, 0.1],
  mc: [-10, 4],
  ml: [10, -10],
  cola: [
    [108, -17],
    [80, 10],
    [36, 4],
  ],
});
const DUELE = m({
  dx: -7,
  torso: -0.36,
  cab: [-4, 2, -0.4],
  mc: [3, -12],
  ml: [13, -14],
  ojo: 0,
});

/** La mirada: dos haces que se juntan y, donde dan, puntas de piedra. */
function mirada(b: PixelBuffer, u: number, t: number): void {
  const o: Pt = [X0 + 14, suelo - 75];
  const z: Pt = [
    mezcla(o[0], X0 + 88, Math.min(1, u * 1.4)),
    mezcla(o[1], suelo - 14, Math.min(1, u * 1.4)),
  ];
  if (u < 1.05) haz(b, o, z, 3.4, t, RAYO);
  if (u > 0.5) {
    estacas(
      b,
      [
        [X0 + 76, 22, -0.2],
        [X0 + 88, 32, 0.04],
        [X0 + 101, 25, 0.22],
        [X0 + 111, 15, 0.34],
      ],
      suelo,
      u > 1 ? 1 : (u - 0.4) * 1.6,
      GRIS,
      0.22,
    );
    salta(b, [X0 + 90, suelo - 12], Math.min(1, u - 0.3), GRIS, {
      n: 14,
      lejos: 26,
      alto: 24,
      tam: 2,
    });
  }
}

export const gorgonaArt = porColor(1, () =>
  arte(
    'grande',
    'gorgona',
    {
      idle: vuelta(12, (t) =>
        d(
          m({
            t,
            baja: Math.sin(t) * 1,
            torso: 0.04 + Math.sin(t) * 0.02,
            cab: [0, Math.sin(t - 0.8) * 0.5, Math.sin(t - 0.8) * 0.03],
            mc: [15, 8 + Math.sin(t - 0.4)],
            ml: [20, -5 + Math.sin(t - 1)],
          }),
        ),
      ),
      windup: hacia(QUIETO, RECOGE, 4).map((p, i) => d({ ...p, t: i })),
      strike: [
        d(entre(RECOGE, MUERDE, 0.62)),
        con(MUERDE, (b) => {
          for (const [x, y] of [
            [70, 74],
            [84, 56],
          ] as const)
            tajo(b, [X0 + x, suelo - y], 17, 4, -1.2, 0.9, LUZ);
          salta(b, [X0 + 84, suelo - 58], 0.3, LUZ, { n: 16, lejos: 20, alto: 18, tam: 2 });
        }),
        con(m({ t: 1.4 }, MUERDE), (b) =>
          salta(b, [X0 + 84, suelo - 58], 0.6, LUZ, { n: 16, lejos: 22, alto: 18, tam: 2 }),
        ),
        d(entre(MUERDE, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(m({ baja: 3, torso: -0.2, mc: [8, -12] }, DUELE)),
        con(m({ baja: 3, torso: -0.2, mc: [8, -12], piedra: 1 }, DUELE), (b) =>
          polvo(b, X0, suelo - 30, 0.3, 40, GRIS, { n: 7, r: 4 }),
        ),
        ...[0.1, 0.6].map((u) => {
          const b = escombros(u);
          polvo(b, X0, suelo, 0.3 + u * 0.6, 60, GRIS, { n: 11, r: 6 });
          return b;
        }),
        escombros(1),
      ],
    },
    {
      ...aEscala(K, { foot: X0, chest: 56, span: 56 }),
      big: true,
      ataques: [
        {
          que: 'mirada',
          windup: hacia(QUIETO, ABRE, 4).map((p, i) => d({ ...p, t: i })),
          strike: [0.4, 0.75, 1, 1.1].map((u, i) =>
            con(i < 3 ? m({ t: i }, MIRA) : entre(MIRA, QUIETO, 0.5), (b) => mirada(b, u, i)),
          ),
        },
        {
          que: 'coletazo',
          windup: hacia(QUIETO, ALZA, 4).map((p, i) => d({ ...p, t: i * 1.5 })),
          strike: [
            con(SOBRE, (b) => polvo(b, X0 - 76, suelo, 0.3, 26, POLVO, { n: 6 })),
            con(AZOTA, (b) => {
              tajo(b, [X0 + 20, suelo - 16], 92, 10, -0.75, 0.1, LUZ);
              onda(b, X0 + 96, suelo, 0.3, 34, POLVO, [-1, 1], 12);
              salta(b, [X0 + 98, suelo - 6], 0.3, POLVO, { n: 18, lejos: 22, alto: 28, tam: 2 });
            }),
            con(m({ t: 1.4 }, AZOTA), (b) =>
              salta(b, [X0 + 98, suelo - 6], 0.65, POLVO, { n: 18, lejos: 26, alto: 28, tam: 2 }),
            ),
            d(m({ baja: 3, t: 2 })),
          ],
        },
      ],
    },
  ),
);
