/**
 * Cerbero, guardián de las ruinas: un perrazo de tres cabezas, con collares de pinchos, la cadena rota y
 * una serpiente por cola. Tres ataques: los tres bocados (uno detrás de otro), las tres llamas (echa
 * atrás las cabezas y se le encienden las fauces) y el salto (se agazapa y cae con las dos manos). Al
 * morir se le duermen las cabezas una a una.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pelo, posa, serpentina } from '../talla';
import { chorro, onda, polvo, rayas, salta, tajo } from '../efectos';
import { PI, aEscala, curva, ese, vuelta } from './comun';
import { garras } from './partes';

const W = 222;
const H = 126;
const K = 0.9;
const X0 = 84;
const suelo = H - 2;
const C = {
  pelo: ['#0a0a16', '#191b30', '#2c3150', '#495278', '#7480a4', '#aab6d0'],
  fuego: ['#8c2008', '#e05c10', '#ffac28', '#ffe878', '#ffffff'],
  cuero: ['#2a0a10', '#5c1420', '#942430', '#cc4444', '#f08070'],
  hierro: ['#2a2a38', '#68687c', '#b0b0c0', '#f4f4fa'],
  diente: ['#8d7c66', '#ece3c6', '#ffffff'],
  una: ['#14121c', '#44424e', '#94909c', '#e0dce0'],
  boca: ['#26060e', '#641422', '#b03a34'],
  nariz: ['#050508', '#1c1a24', '#4c4858'],
  cola: ['#10240c', '#28501c', '#4c8830', '#88c048', '#d0f080'],
} as const;
const LUZ = ['#a86a40', '#ecc080', '#fff4d0', '#ffffff'];
const POLVO = ['#54504c', '#847e74', '#b4ac9c', '#dcd6c6'];

/** Una cabeza: su sitio (desde las caderas), el giro y cuánto abre la boca. */
type Cab = readonly [number, number, number, number];
interface Pose {
  t: number;
  dx: number;
  baja: number;
  /** Lo que se alza de manos. */
  alza: number;
  /** Las cabezas: la de acá, la de en medio y la de allá. */
  c1: Cab;
  c2: Cab;
  c3: Cab;
  /** Cuántas tienen los ojos abiertos. */
  ojos: number;
  arde: number;
  m1: Pt;
  m2: Pt;
  cola: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  alza: 0,
  c1: [62, -12, 0.16, 0.25],
  c2: [55, -35, 0.02, 0.5],
  c3: [33, -47, -0.22, 0.2],
  ojos: 3,
  arde: 0,
  m1: [11, 0],
  m2: [24, 0],
  cola: 0,
};

function cabeza(
  s: Talla,
  o: Pt,
  a: number,
  boca: number,
  ojo: boolean,
  arde: number,
  luz: number,
): void {
  const r = C.pelo;
  const gh = girado(o, a);
  const gj = girado(gh(-1, 4), a + 0.16 + boca * 0.62);
  s.tela([gh(0, -5), gh(0, -14.4), gh(5.4, -6.4)], r, 0.36, { luz: luz - 0.1 });
  if (boca > 0.12)
    s.tela(
      [gh(1, 2), gh(15, 3), gj(13, 1.6), gj(0, 2)],
      arde > 0.2 ? C.fuego : C.boca,
      (x, y) => (arde > 0.2 ? 0.9 - Math.hypot(x - o[0], y - o[1]) * 0.03 : 0.34),
      { sombra: 0 },
    );
  s.masa([...tramo(gj(-1, 1.4), gj(12, 1.8), 4, 2.7)], r, { luz: luz - 0.1 });
  for (const x of [4.6, 7.8, 11.4])
    s.trazo([gj(x, 0.2), gj(x + 0.2, -3 - (x > 11 ? 1 : 0))], [2, 0.7], C.diente, {
      luz: 0.24,
      sombra: 0,
    });
  s.masa(
    [
      bulto(...gh(-1.4, -1), 8.4, 7.8),
      ...tramo(gh(4, 0), gh(14.6, 1.6), 5.6, 4.1),
      bulto(...gh(-3, 4), 5.6, 5),
    ],
    r,
    { luz, tex: pelo(a + PI, 0.06, o, 4, 1.6) },
  );
  for (const x of [6, 9.2, 12.4, 15])
    s.trazo([gh(x, 4.4), gh(x + 0.2, 7.6 + (x > 12 && x < 13 ? 2.2 : 0))], [2.1, 0.7], C.diente, {
      luz: 0.3,
      sombra: 0,
    });
  s.masa([bulto(...gh(17.6, -0.6), 2.7, 2.3)], C.nariz, { luz: 0.1, sombra: 0.4 });
  // El hocico fruncido y el ceño.
  for (const x of [8, 11])
    s.trazo([gh(x, -4), gh(x + 1.4, 0)], [1, 0.9], r, { luz: luz - 0.24, sombra: 0 });
  s.trazo([gh(-2, -6), gh(7, -3.4)], [3.6, 2], r, { luz: luz + 0.18, sombra: 0.7 });
  if (ojo) {
    s.masa([bulto(...gh(4, -1.6), 3.1, 1.9)], [r[0]], { sombra: 0 });
    s.trazo([gh(2.6, -2), gh(5.8, -1)], [1.9, 1.7], C.fuego, { luz: 0.26, sombra: 0 });
  } else s.trazo([gh(1.8, -1.6), gh(6, -0.8)], [1.3, 1.2], [r[0]], { sombra: 0 });
  s.tela([gh(-7.4, -2), gh(-13, -12.6), gh(-1, -7.4)], r, 0.62, { luz });
  s.tela([gh(-7, -4), gh(-11, -10.4), gh(-3.6, -6.6)], C.cuero, 0.24, { sombra: 0 });
}

/** Un collar de pinchos que cruza el cuello en `o`; `a`, hacia dónde va el cuello. */
function collar(s: Talla, o: Pt, a: number, g: number, luz: number): void {
  const q = girado(o, a);
  s.trazo(curva(q(1.4, -g), q(3.4, 0), q(1.4, g), 8), [5, 5], C.cuero, { luz });
  for (const y of [-0.95, -0.34, 0.34, 0.95])
    s.trazo([q(2.4 - y * y, y * g), q(5.6 - y * y * 1.4, y * (g + 3))], [3, 0.7], C.hierro, {
      luz: luz + 0.1,
      sombra: 0.5,
    });
}

/** Los eslabones de una cadena rota que cuelga de `o`. */
function eslabones(s: Talla, o: Pt, n: number, a: number): void {
  for (let i = 0; i < n; i++) {
    const [x, y] = [o[0] + Math.sin(a) * i * 4, o[1] + Math.cos(a) * i * 4];
    if (i % 2)
      s.trazo(
        [
          [x, y - 2],
          [x, y + 2],
        ],
        [1.6, 1.6],
        C.hierro,
        { luz: -0.1, sombra: 0.5 },
      );
    else {
      s.masa([bulto(x, y, 2.7, 2.9)], C.hierro, { luz: 0.04, sombra: 0.6 });
      s.punto(x, y, C.hierro[0]);
    }
  }
}

function serpiente(s: Talla, pts: readonly Pt[], t: number): void {
  s.masa(
    serpentina(pts, (u) => 4.6 - u * 1.6),
    C.cola,
    { tex: (x, y) => (Math.sin(x * 0.9 + y * 0.9) > 0.6 ? -0.16 : 0) },
  );
  const [p, z] = [pts.at(-3)!, pts.at(-1)!];
  const a = Math.atan2(z[1] - p[1], z[0] - p[0]);
  const g = girado(z, a);
  if (Math.sin(t * 2) > 0) {
    s.trazo([g(6, 0), g(10.4, 0)], [1, 1], ['#e03048'], { sombra: 0 });
    s.punto(...g(11.4, -1.2), '#e03048').punto(...g(11.4, 1.2), '#e03048');
  }
  s.masa([bulto(...g(1, 0), 4.4, 3.5, a), bulto(...g(4.4, 0), 3, 2.3, a)], C.cola, { luz: 0.1 });
  s.punto(...g(2.4, -1.4), '#ffe040').punto(...g(3.4, -1.4), '#1c0c08');
}

function bicho(p: Pose): Talla {
  const s = new Talla(W, H, K);
  const r = C.pelo;
  const X = X0 + p.dx;
  /** El eje: las caderas. */
  const P: Pt = [X - 29, suelo - 28 + p.baja];
  const g = girado(P, -p.alza);
  const lana = pelo(0.3, 0.06, P, 4, 1.6);

  const trasera = (x: number, pie: number, luz: number) => {
    const a = g(x, 1);
    const z: Pt = [X + pie, suelo - 2.4];
    const t: Pt = [z[0] - 5.6, z[1] - 9.4];
    const c = codo(a, t, 13.4, 11.6, -1);
    s.masa(
      [
        bulto(a[0], a[1], 11, 11.4),
        ...tramo(a, c, 9.8, 6),
        ...tramo(c, t, 5.4, 3.7),
        ...tramo(t, z, 3.8, 4),
      ],
      r,
      { luz, tex: lana, une: junta([a[0], a[1] - 5], 10) },
    );
    s.masa([bulto(z[0] + 2.6, z[1] - 0.4, 6.2, 3.4)], r, { luz: luz + 0.05, sombra: 0.5 });
    garras(s, [z[0] + 6, z[1] + 0.4], 0.2, 4.6, C.una, {
      n: 3,
      abre: 0.5,
      g: 2.4,
      luz: luz + 0.14,
    });
  };
  const mano = (x: number, [dx, al]: Pt, luz: number) => {
    const a = g(x, 0);
    const z: Pt = [X + dx, suelo - 2.4 - al];
    const c = codo(a, z, 14.6, 13.4, al > 14 ? -1 : 1);
    const q = al > 6 ? Math.atan2(z[1] - c[1], z[0] - c[0]) : 0.1;
    s.masa([bulto(a[0], a[1], 9.4, 11), ...tramo(a, c, 8.6, 5.6), ...tramo(c, z, 5.2, 4.8)], r, {
      luz,
      tex: lana,
      une: junta([a[0], a[1] - 5], 10),
    });
    const gz = girado(z, q);
    s.masa([bulto(...gz(2.4, 0), 6.6, 4.2, q)], r, { luz: luz + 0.06, sombra: 0.5 });
    garras(s, gz(6, 0.4), q + 0.1, al > 6 ? 7 : 4.8, C.una, {
      n: 3,
      abre: 0.5,
      g: al > 6 ? 3 : 2.5,
      luz: luz + 0.16,
      gancho: 0.4,
    });
  };
  /** Un cuello con su cabeza. */
  const cuello = (b: Pt, [x, y, a, boca]: Cab, ojo: boolean, luz: number, d: number, n: number) => {
    const A = a - p.alza * 0.3;
    const o = g(x, y + Math.sin(p.t - n * 0.9) * 1);
    const gh = girado(o, A);
    const pts = ese(b, [b[0] + d * 0.5, b[1] - 7], gh(-15, 2), gh(-5, 1), 12);
    s.masa(
      serpentina(pts, (u) => 11.4 - u * 4),
      r,
      { luz, tex: pelo(A + PI, 0.06, o, 5, 1.7), une: junta(b, 11) },
    );
    const [q0, q1] = [pts[6]!, pts[7]!];
    const qa = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]);
    collar(s, q0, qa, 8.4, luz + 0.02);
    cabeza(s, o, A, boca, ojo, p.arde, luz + 0.04);
    return [q0, qa] as const;
  };

  // La cola es una serpiente.
  const c0 = g(-10, -6);
  serpiente(
    s,
    ese(
      c0,
      [c0[0] - 22, c0[1] + 6],
      [c0[0] - 26 + Math.sin(p.t) * 2, c0[1] - 34 - p.cola * 10],
      [c0[0] - 7 + Math.sin(p.t + 0.6) * 3, c0[1] - 31 - p.cola * 8],
      20,
    ),
    p.t,
  );
  trasera(4, -19, -0.2);
  mano(38, p.m2, -0.2);
  cuello(g(25, -15), p.c3, p.ojos > 2.5, -0.1, -2, 2);
  s.masa(
    [
      bulto(...g(0, -4), 13.6, 12.6),
      bulto(...g(13, -5), 13, 10),
      bulto(...g(28, -6), 16.4, 15.4),
      bulto(...g(32, -12), 11, 9),
    ],
    r,
    { tex: lana },
  );
  trasera(-4, -31, 0.02);
  cuello(g(33, -14), p.c2, p.ojos > 1.5, 0, 6, 1);
  mano(29, p.m1, 0.05);
  const [k0, ka] = cuello(g(36, -6), p.c1, p.ojos > 0.5, 0.05, 10, 0);
  const gk = girado(k0, ka);
  eslabones(s, gk(1, 9), 5, 0.16 * Math.sin(p.t) - p.alza * 0.3);
  return s;
}

/** Echado: `u`, de 0 a 1, lo que le queda a la cola por caer. */
function caida(u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const r = C.pelo;
  const X = X0 - 4;
  const y = suelo;
  const lana = pelo(0.15, 0.06, [X, y], 4, 1.6);
  const a: Pt = [X - 34, y - 9];
  serpiente(
    s,
    ese(
      a,
      [a[0] - 18, a[1] + 6],
      [a[0] - 30, a[1] + 4 - u * 34],
      [a[0] - 34 + u * 10, a[1] + 5 - u * 26],
      18,
    ),
    0,
  );
  s.masa([...tramo([X + 8, y - 12], [X + 30, y - 21], 9, 7)], r, { luz: -0.12 });
  cabeza(s, [X + 34, y - 20], 0.5, 0.1, false, 0, -0.1);
  s.masa([...tramo([X - 24, y - 6], [X - 4, y - 3.4], 7, 3.6)], r, { luz: -0.14 });
  s.masa(
    [
      bulto(X - 29, y - 12, 14, 12),
      bulto(X - 12, y - 10.6, 15, 10.6),
      bulto(X + 6, y - 13, 17, 13),
    ],
    r,
    { tex: lana },
  );
  s.masa([...tramo([X + 14, y - 12], [X + 40, y - 11], 11, 7)], r, {
    luz: -0.02,
    une: junta([X + 12, y - 12], 11),
  });
  collar(s, [X + 33, y - 11.6], 0.05, 8, 0);
  cabeza(s, [X + 50, y - 11], 0.26, 0.3, false, 0, 0);
  for (const [x, l] of [
    [-28, 21],
    [12, 20],
  ] as const) {
    s.masa(
      [...tramo([X + x, y - 7], [X + x + l, y - 3.4], 7, 4), bulto(X + x + l + 3, y - 3.4, 6, 3.4)],
      r,
      {
        luz: 0.05,
        tex: lana,
        une: junta([X + x, y - 9], 8),
      },
    );
    garras(s, [X + x + l + 8, y - 2.4], 0.1, 4.6, C.una, { n: 3, abre: 0.5, g: 2.4, luz: 0.14 });
  }
  eslabones(s, [X + 60, y - 2.6], 5, 1.5);
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

const { m, d, con } = posa(bicho, QUIETO);
const ATRAS = m({
  dx: -6,
  baja: 3,
  c1: [50, -13, 0.1, 0.9],
  c2: [45, -38, -0.1, 0.9],
  c3: [25, -47, -0.3, 0.8],
  m1: [15, 0],
  m2: [28, 0],
  cola: 1,
});
const B1 = m(
  { dx: 6, baja: 3, c1: [78, -3, 0.24, 0.1], c2: [47, -38, -0.1, 1], c3: [27, -47, -0.3, 1] },
  ATRAS,
);
const B2 = m(
  { dx: 11, c1: [56, -10, 0.14, 0.7], c2: [78, -20, 0.34, 0.1], c3: [28, -48, -0.24, 1] },
  B1,
);
const B3 = m(
  { dx: 15, c1: [60, -8, 0.14, 0.5], c2: [56, -33, 0.06, 0.8], c3: [68, -40, 0.44, 0.1] },
  B1,
);
const TOMA = m({
  dx: -8,
  baja: 1,
  alza: 0.1,
  c1: [47, -16, -0.24, 0.6],
  c2: [40, -40, -0.4, 0.6],
  c3: [19, -49, -0.6, 0.6],
  arde: 1,
  cola: 1.2,
});
const ECHA = m({
  dx: 4,
  baja: 3,
  c1: [64, -8, 0.3, 1],
  c2: [57, -32, 0.2, 1],
  c3: [38, -46, 0.1, 1],
  arde: 1,
  m1: [16, 0],
  m2: [30, 0],
});
const AGACHA = m({
  dx: -10,
  baja: 11,
  alza: -0.08,
  c1: [56, -12, 0.06, 0.4],
  c2: [52, -32, 0, 0.4],
  c3: [34, -42, -0.1, 0.4],
  m1: [20, 0],
  m2: [33, 0],
  cola: -0.4,
});
const VUELA = m({
  dx: 12,
  baja: -17,
  alza: 0.34,
  c1: [64, -10, 0.1, 1],
  c2: [56, -34, 0, 1],
  c3: [36, -46, -0.1, 1],
  m1: [34, 34],
  m2: [46, 41],
  cola: 1,
});
const PISA = m({
  dx: 24,
  baja: 6,
  alza: -0.16,
  c1: [60, -8, 0.2, 0.9],
  c2: [55, -30, 0.14, 0.9],
  c3: [37, -43, 0, 0.9],
  m1: [25, 0],
  m2: [38, 0],
});
const DUELE = m({
  dx: -8,
  alza: 0.12,
  c1: [50, -18, -0.3, 0.9],
  c2: [43, -41, -0.5, 1],
  c3: [20, -46, -0.8, 1],
  ojos: 0,
  m1: [9, 0],
  m2: [25, 7],
  cola: 1.4,
});
const CEDE = m({
  dx: -3,
  baja: 11,
  alza: -0.2,
  c1: [60, -9, 0.4, 0.5],
  c2: [57, -25, 0.5, 0.3],
  c3: [44, -38, 0.6, 0.2],
  ojos: 1,
  m1: [21, 0],
  m2: [34, 0],
  cola: 0.4,
});

/** Las tres llamas, una por boca. */
const llamas = (b: PixelBuffer, u: number, t: number): void => {
  for (const [x, y, a, l] of [
    [X0 + 27, suelo - 63, 0.3, 66],
    [X0 + 45, suelo - 48, 0.3, 60],
    [X0 + 52, suelo - 23, 0.16, 58],
  ] as const)
    chorro(b, [x, y], a, l, u, t + x, C.fuego, 0.2);
};

export const cerberoArt = porColor(1, () =>
  arte(
    'grande',
    'cerbero',
    {
      idle: vuelta(12, (t) =>
        d(
          m({
            t,
            baja: 0.5 + Math.sin(t) * 0.8,
            c1: [62, -12, 0.16 + Math.sin(t) * 0.04, 0.25 + Math.max(0, Math.sin(t)) * 0.2],
            c2: [55, -35, 0.02 + Math.sin(t - 1) * 0.05, 0.5],
            c3: [33, -47, -0.22 + Math.sin(t - 2) * 0.06, 0.2 + Math.max(0, Math.sin(t - 2)) * 0.3],
          }),
        ),
      ),
      windup: hacia(QUIETO, ATRAS, 4).map((p, i) => d({ ...p, t: i })),
      strike: [
        con(B1, (b) => {
          tajo(b, [X0 + 46, suelo - 34], 26, 6, -1.1, 0.7, LUZ);
          polvo(b, X0 - 20, suelo, 0.3, 24, POLVO, { dir: -1, n: 5 });
        }),
        con(B2, (b) => tajo(b, [X0 + 50, suelo - 50], 28, 6, -1.2, 0.6, LUZ)),
        con(B3, (b) => tajo(b, [X0 + 44, suelo - 70], 28, 6, -1.1, 0.7, LUZ)),
        con(m({ t: 1 }, B3), (b) =>
          salta(b, [X0 + 78, suelo - 50], 0.5, LUZ, { n: 14, lejos: 18, alto: 18, tam: 2 }),
        ),
        d(entre(B3, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(CEDE),
        ...[1, 0.5].map((u) => {
          const b = caida(u);
          polvo(b, X0, suelo, 1.1 - u * 0.8, 56, POLVO, { n: 9, r: 5 });
          return b;
        }),
        caida(0.15),
        caida(0),
      ],
    },
    {
      ...aEscala(K, { foot: X0, chest: 34, span: 64 }),
      big: true,
      ataques: [
        {
          que: 'tres-llamas',
          windup: hacia(QUIETO, TOMA, 5).map((p, i) =>
            con({ ...p, t: i, arde: i / 4 }, (b) => {
              if (i > 2)
                salta(b, [X0 + 20, suelo - 66], i * 0.16, C.fuego, {
                  n: 9,
                  lejos: 30,
                  alto: 18,
                  semilla: i,
                });
            }),
          ),
          strike: [
            con(ECHA, (b) => llamas(b, 0.4, 0)),
            con(m({ t: 1 }, ECHA), (b) => llamas(b, 0.85, 1)),
            con(m({ t: 2, dx: 3 }, ECHA), (b) => llamas(b, 1, 2)),
            con(m({ t: 3 }, ECHA), (b) => llamas(b, 1, 3)),
            d(m({ arde: 0.3, t: 4 }, entre(ECHA, QUIETO, 0.5))),
          ],
        },
        {
          que: 'salto',
          windup: hacia(QUIETO, AGACHA, 4).map((p, i) =>
            con({ ...p, t: i * 1.4 }, (b) => {
              if (i > 1)
                polvo(b, X0 - 40, suelo, i * 0.2, 16, POLVO, { dir: -1, n: 5, semilla: i });
            }),
          ),
          strike: [
            con(VUELA, (b) => rayas(b, X0 - 42, suelo - 66, suelo - 20, 24, POLVO.slice(1), 1, 7)),
            con(PISA, (b) => {
              onda(b, X0 + 62, suelo, 0.3, 48, POLVO, [-1, 1], 14);
              salta(b, [X0 + 64, suelo - 4], 0.3, POLVO, { n: 20, lejos: 34, alto: 32, tam: 2 });
            }),
            con(m({ t: 1 }, PISA), (b) => {
              onda(b, X0 + 62, suelo, 0.7, 48, POLVO, [-1, 1], 14);
              salta(b, [X0 + 64, suelo - 4], 0.7, POLVO, { n: 20, lejos: 34, alto: 32, tam: 2 });
            }),
            d(entre(PISA, QUIETO, 0.6)),
          ],
        },
      ],
    },
  ),
);
