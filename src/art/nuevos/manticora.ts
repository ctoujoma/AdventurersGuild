/**
 * La Mantícora, guardiana de la sierra: león de lomo rojo, alas de murciélago, tres filas de dientes y
 * una cola de escorpión que es lo que hay que mirar. Tres ataques: el aguijonazo (la cola le pasa por
 * encima de la cabeza), el zarpazo (se alza de manos y cae con las garras) y las púas (sacude la cola y
 * salen en abanico). Al morir se echa de lado y la cola es lo último que cae.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, mezcla, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pelo, posa } from '../talla';
import { polvo, rayas, salta, tajo } from '../efectos';
import { curva, ese, vuelta } from './comun';
import { alaPiel, garras } from './partes';

const W = 212;
const H = 120;
const X0 = 88;
const suelo = H - 2;
const C = {
  piel: ['#2a0c12', '#571a18', '#8c3420', '#bd582a', '#e08a46', '#f6be7a', '#ffe8b8'],
  crin: ['#16060e', '#34101c', '#5c1c26', '#8a2e2c', '#b84c36', '#dc7a4c'],
  hueso: ['#3c1420', '#6c2c2c', '#9c5038', '#c88050', '#ecb47c'],
  piel2: ['#1c0f28', '#3a2150', '#603a74', '#8c5c94', '#b888b0'],
  cola: ['#120e1a', '#282036', '#463a58', '#6e6082', '#a094ac', '#d8ccd4'],
  punta: ['#26440a', '#5c9014', '#a8dc30', '#e8ff90', '#ffffff'],
  diente: ['#8d7c66', '#ece3c6', '#ffffff'],
  una: ['#241a1c', '#54443f', '#a8947c', '#ecdcb8'],
  boca: ['#26060e', '#641422', '#a8383c'],
} as const;
const VENENO = ['#5c9014', '#a8dc30', '#e8ff90', '#ffffff'];
const LUZ = ['#a86a40', '#ecc080', '#fff4d0', '#ffffff'];
const POLVO = ['#54504c', '#847e74', '#b4ac9c', '#dcd6c6'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  /** Lo que se alza de manos. */
  alza: number;
  cab: readonly [number, number, number];
  boca: number;
  ojo: number;
  /** Las alas: 0 recogidas, 1 abiertas. */
  ala: number;
  /** La cola, desde la grupa: los dos tirones, el aguijón y hacia dónde apunta. */
  cola: readonly [Pt, Pt, Pt];
  apunta: number;
  /** Las manos: cuánto van por delante y cuánto se alzan. */
  m1: Pt;
  m2: Pt;
  brilla: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  alza: 0,
  cab: [0, 0, 0],
  boca: 0.3,
  ojo: 1,
  ala: 0.3,
  cola: [
    [-34, 2],
    [-36, -58],
    [-8, -43],
  ],
  apunta: 0.35,
  m1: [9, 0],
  m2: [20, 0],
  brilla: 0,
};

function cola(s: Talla, a: Pt, p: Pose): void {
  const suma = (q: Pt): Pt => [a[0] + q[0], a[1] + q[1]];
  const ola = Math.sin(p.t) * 1.4;
  const z = suma(p.cola[2]);
  const pts = ese(a, suma(p.cola[0]), suma(p.cola[1]), [z[0], z[1] + ola], 48);
  const largo = pts
    .slice(1)
    .reduce((l, q, i) => l + Math.hypot(q[0] - pts[i]![0], q[1] - pts[i]![1]), 0);
  // Un anillo cada seis píxeles, para que no se suelten al estirarse.
  let l = 0;
  let n = 0;
  for (let i = 1; i < pts.length; i++) {
    const [[x, y], [x1, y1]] = [pts[i - 1]!, pts[i]!];
    l += Math.hypot(x1 - x, y1 - y);
    if (l < n * 6) continue;
    const r = 5.8 - (l / largo) * 2.2;
    s.masa([bulto(x1, y1, r, r * 0.94, Math.atan2(y1 - y, x1 - x))], C.cola, {
      luz: (n % 2) * 0.06 - 0.02,
      sombra: 1.2,
    });
    n++;
  }
  const gq = girado([z[0], z[1] + ola], p.apunta);
  s.masa([bulto(...gq(2, 0), 7.4, 6, p.apunta)], C.cola, { luz: 0.08, sombra: 1 });
  s.trazo(curva(gq(6, -2), gq(15, -5), gq(20, 3), 9), (u) => 6.4 * (1 - u) ** 0.7 + 0.8, C.punta, {
    luz: -0.04 + p.brilla * 0.25,
    une: junta(gq(6, -1), 3),
  });
  if (p.brilla > 0.2)
    for (const [x, y] of [
      [20, 4],
      [18, -4],
      [24, 1],
    ] as const)
      s.punto(...gq(x + Math.sin(p.t * 3 + y) * 1.5, y), C.punta[3]);
}

function bicho(p: Pose): Talla {
  const s = new Talla(W, H);
  const X = X0 + p.dx;
  /** El eje: las caderas. */
  const P: Pt = [X - 23, suelo - 26 + p.baja];
  const g = girado(P, -p.alza);
  const lana = pelo(0.3, 0.06, P, 4, 1.6);

  const trasera = (x: number, pie: number, luz: number) => {
    const a = g(x, 1);
    const z: Pt = [X + pie, suelo - 2];
    const t: Pt = [z[0] - 6, z[1] - 8.6];
    const c = codo(a, t, 13, 11, -1);
    s.masa(
      [
        bulto(a[0], a[1], 10.4, 10.6),
        ...tramo(a, c, 9, 5.6),
        ...tramo(c, t, 5, 3.3),
        ...tramo(t, z, 3.4, 3.4),
      ],
      C.piel,
      { luz, tex: lana, une: junta([a[0], a[1] - 5], 10) },
    );
    s.masa([bulto(z[0] + 2.4, z[1] - 0.4, 5.6, 2.9)], C.piel, { luz: luz + 0.06, sombra: 0.5 });
    garras(s, [z[0] + 5, z[1]], 0.2, 5, C.una, { n: 3, abre: 0.4, g: 2, luz: luz + 0.1 });
  };
  const mano = (x: number, [dx, al]: Pt, luz: number) => {
    const a = g(x, -2);
    const z: Pt = [X + dx, suelo - 2 - al];
    const c = codo(a, z, 13.4, 13, al > 14 ? -1 : 1);
    const q = al > 6 ? Math.atan2(z[1] - c[1], z[0] - c[0]) : 0.1;
    s.masa(
      [bulto(a[0], a[1], 8.4, 10), ...tramo(a, c, 7.4, 4.6), ...tramo(c, z, 4.4, 3.9)],
      C.piel,
      { luz, tex: lana, une: junta([a[0], a[1] - 5], 9) },
    );
    const gz = girado(z, q);
    s.masa([bulto(...gz(2.4, 0), 5.8, 3.6, q)], C.piel, { luz: luz + 0.06, sombra: 0.5 });
    garras(s, gz(5, 0), q + 0.1, al > 6 ? 8 : 5, C.una, {
      n: 3,
      abre: 0.42,
      g: al > 6 ? 2.8 : 2.1,
      luz: luz + 0.14,
      gancho: 0.4,
    });
  };
  const ala = (cerca: boolean) => {
    const f = p.ala;
    const h = g(cerca ? 20 : 27, cerca ? -13 : -15);
    const q = -p.alza * 0.6 + Math.sin(p.t) * 0.05;
    const go = girado(h, q);
    const en = (x0: number, y0: number, x1: number, y1: number) =>
      go(mezcla(x0, x1, f) + (cerca ? 0 : 9), mezcla(y0, y1, f));
    alaPiel(
      s,
      h,
      en(-13, -10, -8, -24),
      en(-6, -21, 4, -49),
      [en(-25, -22, -24, -60), en(-37, -11, -45, -42), en(-37, 1, -50, -18)],
      g(cerca ? 0 : 8, -11),
      C.hueso,
      C.piel2,
      cerca ? 0.05 : -0.18,
      5.4,
    );
  };

  ala(false);
  trasera(3, -14, -0.2);
  mano(33, p.m2, -0.2);
  cola(s, g(-11, -8), p);
  s.masa(
    [bulto(...g(-1, -5), 13.4, 12.2), bulto(...g(13, -5), 14, 10), bulto(...g(28, -7), 14.4, 13.4)],
    C.piel,
    { tex: lana },
  );
  // La panza, más clara.
  s.masa([bulto(...g(14, 2), 11, 3.4, -p.alza)], C.piel, {
    luz: 0.2,
    sombra: 0,
    une: junta(g(14, 0), 12),
  });
  trasera(-4, -24, 0.02);

  // La crin: una corona de mechones y la cara encima.
  const gh = girado(g(46 + p.cab[0], -19 + p.cab[1]), p.cab[2] - p.alza * 0.4);
  const a0 = p.cab[2] - p.alza * 0.4;
  const mechon = (a: number, l: number, luz: number, w = 8) => {
    const q = a + a0 + Math.sin(p.t + a * 2) * 0.05;
    const o = gh(-3 + Math.cos(a) * 8, 1 + Math.sin(a) * 9);
    s.trazo(
      curva(
        o,
        [o[0] + Math.cos(q) * l * 0.6, o[1] + Math.sin(q) * l * 0.6],
        [o[0] + Math.cos(q + 0.4) * l, o[1] + Math.sin(q + 0.4) * l],
        6,
      ),
      [w, 0.9],
      C.crin,
      { luz, sombra: 0.7 },
    );
  };
  s.masa([...tramo(g(30, -8), gh(-4, 3), 13, 12)], C.crin, { luz: -0.04 });
  for (let i = 0; i < 9; i++)
    mechon(1.2 + i * 0.47, 15 - Math.abs(i - 4) * 0.6, i % 2 ? 0.04 : -0.08);
  s.masa([bulto(...gh(-3, 1), 11.4, 12)], C.crin, { luz: 0 });
  for (let i = 0; i < 7; i++) mechon(1.5 + i * 0.52, 9.5, i % 2 ? 0.16 : 0.06, 6.4);
  const ab = p.boca;
  const gj = girado(gh(-1, 5), a0 + ab * 0.6);
  // La boca, con sus filas de dientes.
  if (ab > 0.15) s.tela([gh(-2, 2), gh(13, 3), gj(12, 2), gj(0, 2)], C.boca, 0.34, { sombra: 0 });
  s.masa([...tramo(gj(-1, 2), gj(11, 2), 4, 2.9)], C.piel, { luz: -0.06, tex: lana });
  s.masa([bulto(...gj(10, 5), 3, 3.4)], C.crin, { luz: 0.08 });
  for (const x of [2.6, 5.4, 8.2, 11]) {
    s.trazo([gj(x, 0.4), gj(x + 0.3, -2.8 - (x > 10 ? 1.6 : 0))], [2, 0.7], C.diente, {
      luz: 0.3,
      sombra: 0,
    });
    if (ab > 0.5)
      s.trazo([gj(x - 1.4, 1), gj(x - 1.6, -1)], [1.5, 0.7], C.diente, { luz: 0, sombra: 0 });
  }
  s.masa(
    [
      bulto(...gh(0, -2), 8.4, 7.6),
      bulto(...gh(7.4, 0.6), 6.4, 4.6),
      bulto(...gh(-3, -5), 5.4, 4.4),
    ],
    C.piel,
    { luz: 0.07, tex: lana },
  );
  for (const x of [5, 7.6, 10.2, 12.4])
    s.trazo([gh(x, 3.6), gh(x + 0.2, 7 + (x > 12 ? 1.8 : 0))], [2.1, 0.7], C.diente, {
      luz: 0.3,
      sombra: 0,
    });
  s.masa([bulto(...gh(13, -1.4), 2.6, 2)], ['#1a0810', '#3c1420', '#6c2c34'], {
    luz: 0.1,
    sombra: 0.3,
  });
  s.trazo([gh(4.6, -4), gh(11, -2.8)], [2, 1.4], C.piel, { luz: 0.18, sombra: 0 });
  // La oreja, los cuernos del ceño y el ojo.
  s.tela([gh(-5, -7), gh(-9, -14), gh(0.4, -9)], C.piel, 0.5, { luz: 0.06 });
  s.trazo([gh(-0.6, -5.6), gh(6.4, -4)], [3.4, 1.8], C.crin, { luz: 0.02, sombra: 0.6 });
  if (p.ojo > 0.5) {
    s.masa([bulto(...gh(4, -2.4), 2.1, 1.5)], ['#c8d020', '#f4ff70', '#ffffff'], {
      luz: 0.1,
      sombra: 0.5,
    });
    s.punto(...gh(4.6, -2.4), '#14060c');
  } else s.trazo([gh(2.6, -2), gh(5.4, -2)], [1.2, 1.2], ['#14060c'], { sombra: 0 });
  ala(true);
  mano(25, p.m1, 0.04);
  return s;
}

/** Echada de lado. `u`: lo que le queda a la cola por caer. */
function caida(u: number): PixelBuffer {
  const s = new Talla(W, H);
  const X = X0 - 6;
  const y = suelo;
  const lana = pelo(0.15, 0.06, [X, y], 4, 1.6);
  const a: Pt = [X - 30, y - 9];
  const pts = ese(
    a,
    [a[0] - 24, a[1] + 2 - u * 10],
    [a[0] - 34, a[1] - 2 - u * 46],
    [a[0] - 20 + u * 12, a[1] + 4 - u * 44],
    14,
  );
  pts.forEach(([x, yy], i) =>
    s.masa([bulto(x, Math.min(yy, y - 5), 5.8 - (i / 14) * 2, 5.4 - (i / 14) * 2)], C.cola, {
      luz: (i % 2) * 0.06,
      sombra: 1.2,
    }),
  );
  const z = pts[14]!;
  const gq = girado([z[0], Math.min(z[1], y - 5)], 0.3 - u * 0.2);
  s.masa([bulto(...gq(2, 0), 7.4, 5.4)], C.cola, { luz: 0.08 });
  s.trazo(curva(gq(6, -2), gq(14, -4), gq(18, 2), 8), (v) => 6 * (1 - v) ** 0.7 + 0.8, C.punta, {
    luz: -0.1,
  });
  alaPiel(
    s,
    [X + 12, y - 20],
    [X + 24, y - 32],
    [X + 42, y - 34],
    [
      [X + 58, y - 24],
      [X + 60, y - 10],
      [X + 52, y - 2],
    ],
    [X + 20, y - 6],
    C.hueso,
    C.piel2,
    -0.16,
    5,
  );
  s.masa([...tramo([X - 20, y - 8], [X + 2, y - 3.6], 7, 3.4)], C.piel, { luz: -0.16 });
  s.masa(
    [bulto(X - 24, y - 12, 14, 12), bulto(X - 8, y - 11, 15, 11), bulto(X + 9, y - 13, 15, 13)],
    C.piel,
    { tex: lana },
  );
  for (const [x, l] of [
    [-22, 22],
    [10, 22],
  ] as const) {
    s.masa(
      [...tramo([X + x, y - 7], [X + x + l, y - 3], 6.4, 3.4), bulto(X + x + l + 3, y - 3, 5, 2.9)],
      C.piel,
      { luz: 0.05, tex: lana },
    );
    garras(s, [X + x + l + 7, y - 2.4], 0.1, 5, C.una, { n: 3, abre: 0.4, g: 2, luz: 0.1 });
  }
  const gh = girado([X + 34, y - 11], 0.34);
  for (let i = 0; i < 9; i++) {
    const q = 1.5 + i * 0.47;
    const o = gh(-3 + Math.cos(q) * 7, Math.sin(q) * 7);
    s.trazo(
      [o, [o[0] + Math.cos(q + 0.3) * 12, Math.min(y - 1, o[1] + Math.sin(q + 0.3) * 11)]],
      [8, 0.9],
      C.crin,
      { luz: i % 2 ? 0.06 : -0.06, sombra: 0.7 },
    );
  }
  s.masa([bulto(...gh(-3, 0), 11, 10)], C.crin, { luz: 0.02 });
  s.masa([...tramo(gh(0, 5.4), gh(10, 5), 3, 2.2)], C.piel, { luz: -0.06 });
  s.masa([bulto(...gh(0, -1), 8, 7), bulto(...gh(7.4, 1), 6, 4.2)], C.piel, {
    luz: 0.07,
    tex: lana,
  });
  for (const x of [5, 8, 11])
    s.trazo([gh(x, 4), gh(x + 0.2, 7)], [2, 0.7], C.diente, { luz: 0.3, sombra: 0 });
  s.trazo([gh(2.6, -1.6), gh(5.6, -1.4)], [1.2, 1.2], ['#14060c'], { sombra: 0 });
  s.trazo([gh(-0.6, -4.6), gh(6, -3.4)], [3, 1.6], C.crin, { luz: 0.02, sombra: 0.5 });
  alaPiel(
    s,
    [X + 2, y - 21],
    [X - 12, y - 30 - u * 6],
    [X + 2, y - 38 - u * 8],
    [
      [X - 22, y - 36 - u * 4],
      [X - 36, y - 20],
      [X - 30, y - 4],
    ],
    [X - 6, y - 8],
    C.hueso,
    C.piel2,
    0.06,
    5,
  );
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

const { m, d, con } = posa(bicho, QUIETO);
const ENROSCA = m({
  dx: -7,
  baja: 5,
  cab: [-3, 7, 0.12],
  boca: 0.5,
  ala: 0.7,
  cola: [
    [-30, -4],
    [-38, -66],
    [-16, -56],
  ],
  apunta: 0.1,
  brilla: 1,
  m1: [13, 0],
  m2: [25, 0],
});
const PICA = m({
  dx: 8,
  baja: 3,
  cab: [-2, 8, 0.2],
  boca: 0.9,
  ala: 0.5,
  cola: [
    [-22, -42],
    [24, -92],
    [72, -30],
  ],
  apunta: 0.9,
  brilla: 0.6,
  m1: [15, 0],
  m2: [28, 0],
});
const ALZA = m({
  dx: -8,
  baja: 3,
  alza: 0.72,
  cab: [-3, 3, 0.3],
  boca: 1,
  ala: 1,
  cola: [
    [-28, 10],
    [-44, -28],
    [-22, -38],
  ],
  m1: [13, 62],
  m2: [24, 53],
});
const RAJA = m({
  dx: 13,
  baja: 2,
  alza: -0.04,
  cab: [2, 3, 0.1],
  boca: 1,
  ala: 0.8,
  cola: [
    [-34, -6],
    [-44, -46],
    [-20, -46],
  ],
  m1: [23, 3],
  m2: [32, 9],
});
const SACUDE = m({
  dx: -4,
  baja: 3,
  cab: [-2, 5, 0.06],
  boca: 0.7,
  ala: 0.5,
  cola: [
    [-36, -12],
    [-24, -70],
    [2, -62],
  ],
  apunta: -0.25,
  brilla: 1,
});
const DUELE = m({
  dx: -8,
  alza: 0.18,
  cab: [-5, -2, -0.3],
  boca: 1,
  ojo: 0,
  ala: 0.8,
  cola: [
    [-34, 8],
    [-46, -36],
    [-26, -44],
  ],
  apunta: -0.6,
  m1: [10, 5],
  m2: [22, 8],
});
const CEDE = m({
  dx: -4,
  baja: 13,
  cab: [-1, 11, 0.4],
  boca: 0.5,
  ojo: 0,
  ala: 0.4,
  cola: [
    [-34, 0],
    [-40, -44],
    [-16, -50],
  ],
  m1: [19, 0],
  m2: [31, 0],
});

/** Las púas que salen de la cola, en abanico; `u`, lo lejos que van. */
function puas(b: PixelBuffer, u: number): void {
  const o: Pt = [X0 + 6, suelo - 88];
  for (let i = 0; i < 7; i++) {
    const a = 0.02 + i * 0.15;
    const l = 8 + u * (102 - (i % 2) * 12);
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    for (let j = 0; j < 26; j++) {
      const q = l - j;
      if (q < 4) continue;
      const [x, y] = [o[0] + cx * q, o[1] + cy * q];
      if (y > suelo - 1) continue;
      // La punta, el asta y la estela.
      if (j < 12) {
        b.set(x, y, j < 2 ? '#ffffff' : j < 7 ? C.punta[3] : C.punta[2]);
        if (j > 1) b.set(x, y + 1, C.punta[1]);
        if (j > 3 && j < 11) b.set(x, y - 1, C.punta[3]);
      } else if (j % 3) b.set(x, y, j < 18 ? C.punta[2] : C.punta[1]);
    }
  }
}

export const manticoraArt = porColor(1, () =>
  arte(
    'grande',
    'manticora',
    {
      idle: vuelta(12, (t) =>
        d(
          m({
            t,
            baja: 0.5 + Math.sin(t) * 0.9,
            cab: [0, Math.sin(t - 0.7) * 1, Math.sin(t - 0.7) * 0.02],
            ala: 0.3 + Math.sin(t) * 0.05,
            boca: 0.3 + Math.max(0, Math.sin(t)) * 0.15,
          }),
        ),
      ),
      windup: hacia(QUIETO, ENROSCA, 5).map((p, i) => d({ ...p, t: i })),
      strike: [
        con(entre(ENROSCA, PICA, 0.55), (b) =>
          tajo(b, [X0 - 8, suelo - 30], 70, 9, -1.9, -0.9, VENENO),
        ),
        con(PICA, (b) => {
          tajo(b, [X0 + 20, suelo - 30], 66, 8, -1.3, -0.1, VENENO);
          salta(b, [X0 + 76, suelo - 14], 0.35, VENENO, { n: 20, lejos: 20, alto: 24, tam: 2 });
          polvo(b, X0 + 74, suelo, 0.3, 30, POLVO, { n: 8 });
        }),
        con(m({ t: 1 }, PICA), (b) =>
          salta(b, [X0 + 76, suelo - 14], 0.75, VENENO, { n: 16, lejos: 24, alto: 24, tam: 2 }),
        ),
        d(entre(PICA, QUIETO, 0.55)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(CEDE),
        ...[1, 0.7, 0.3].map((u, i) => {
          const b = caida(u);
          polvo(b, X0, suelo, 0.3 + i * 0.28, 110, POLVO, { n: 12 });
          return b;
        }),
        caida(0),
      ],
    },
    {
      foot: X0,
      chest: 38,
      span: 72,
      big: true,
      ataques: [
        {
          que: 'zarpazo',
          windup: hacia(QUIETO, ALZA, 5).map((p, i) => d({ ...p, t: i })),
          strike: [
            con(entre(ALZA, RAJA, 0.55), (b) =>
              rayas(b, X0, suelo - 70, suelo - 30, 30, LUZ, 2, 5),
            ),
            con(RAJA, (b) => {
              for (const i of [0, 1, 2])
                tajo(b, [X0 + 50 + i * 9, suelo - 30], 31, 5.4, -1.2, 1.1, LUZ);
              polvo(b, X0 + 60, suelo, 0.3, 40, POLVO, { n: 9 });
            }),
            con(m({ t: 1 }, RAJA), (b) => {
              for (const i of [0, 1, 2])
                tajo(b, [X0 + 52 + i * 9, suelo - 30], 32, 4, -0.5, 1.3, LUZ, 0.55);
              polvo(b, X0 + 60, suelo, 0.65, 48, POLVO, { n: 9 });
            }),
            d(entre(RAJA, QUIETO, 0.6)),
          ],
        },
        {
          que: 'puas',
          windup: [
            ...hacia(QUIETO, SACUDE, 3),
            ...[2, -2, 2].map((x) =>
              m(
                {
                  t: x,
                  cola: [
                    [-36, -12],
                    [-24 + x * 2, -70],
                    [2 + x * 2, -62],
                  ],
                },
                SACUDE,
              ),
            ),
          ].map(d),
          strike: [
            con(m({ apunta: 0.5 }, SACUDE), (b) => puas(b, 0.35)),
            con(m({ t: 1, apunta: 0.4 }, SACUDE), (b) => puas(b, 0.72)),
            con(m({ t: 2, apunta: 0.3 }, SACUDE), (b) => puas(b, 1)),
            d(entre(SACUDE, QUIETO, 0.6)),
          ],
        },
      ],
    },
  ),
);
