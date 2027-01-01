/**
 * El Descabezado, guardián del bosque: un caballero sin cabeza sobre un caballo negro con la crin en
 * llamas verdes, que lleva la que perdió metida en una calabaza. Tres ataques: el tajo (el caballo se
 * alza y la espada barre), la calabaza (la levanta, arde y la tira) y el galope (carga con la espada
 * por delante). Al morir el caballo se deshace en humo y la armadura cae vacía.
 */
import { bayer, type PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, posa } from '../talla';
import { ecos, orbe, polvo, rayas, salta, tajo } from '../efectos';
import { PI, curva, ese, vuelta } from './comun';

const W = 214;
const H = 130;
const X0 = 84;
const suelo = H - 2;
const C = {
  caballo: ['#08080f', '#141622', '#232838', '#384052', '#566076', '#808a9c'],
  casco: ['#0c0a10', '#26222c', '#4a444e', '#7c747a'],
  armadura: ['#101018', '#272a36', '#454b5c', '#6c7688', '#a0acb8', '#dce6ea'],
  capa: ['#1a0710', '#3a0e1c', '#641a28', '#922c34', '#bc4c44'],
  cuero: ['#180e0c', '#3a221a', '#64402a', '#946440'],
  oro: ['#4a2a0c', '#8c5a18', '#cc9430', '#f8d468', '#fff6c0'],
  calabaza: ['#441606', '#8a3408', '#cc5e10', '#f48c24', '#ffc058', '#ffe8a0'],
  acero: ['#2c3446', '#5c6c84', '#9cb0c0', '#dcecf0', '#ffffff'],
} as const;
const FUEGO = ['#0e5430', '#1c9c4c', '#54e070', '#b4ff9c', '#f6ffe0'];
const HUMO = ['#16241e', '#28443a', '#3c6a54', '#62947a'];
const TIERRA = ['#3a3024', '#5e5038', '#8a7854', '#b4a47c'];

interface Pose {
  t: number;
  dx: number;
  /** El caballo: lo alto del lomo y lo que se alza. */
  alto: number;
  torso: number;
  cab: readonly [number, number, number];
  /** Las patas (atrás cerca, atrás lejos, mano cerca, mano lejos): delante y altura. */
  patas: readonly [Pt, Pt, Pt, Pt];
  /** El caballero: cuánto se echa, el guante de la espada y su ángulo, y el de la calabaza. */
  echa: number;
  me: Pt;
  espada: number;
  mc: Pt;
  calabaza: number;
  fuego: number;
  capa: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 0,
  torso: 0,
  cab: [0, 0, 0],
  patas: [
    [-21, 0],
    [-13, 0],
    [14, 0],
    [22, 0],
  ],
  echa: 0.04,
  me: [9, 15],
  espada: 0.5,
  mc: [17, 2],
  calabaza: 1,
  fuego: 1,
  capa: 0,
};

/** La calabaza, con la cara encendida. */
function calabaza(s: Talla, o: Pt, n: number, f: number, t: number, gira = 0): void {
  const g = girado(o, gira);
  for (const [x, l] of [
    [0, 7],
    [-3, 5],
    [3.4, 5],
  ] as const)
    if (f > 0.1)
      s.llama(
        ...g(x, -n * 0.5),
        (l + n * 0.5) * f * (0.85 + 0.2 * Math.sin(t * 2 + x)),
        t + x,
        FUEGO.slice(1),
      );
  s.masa(
    [
      bulto(...g(-n * 0.42, 0), n * 0.62, n * 0.84, gira),
      bulto(...g(n * 0.42, 0), n * 0.62, n * 0.84, gira),
      bulto(...g(0, 0), n * 0.6, n * 0.9, gira),
    ],
    C.calabaza,
    {
      luz: 0.04,
      tex: (x, y) => {
        const u = ((x - o[0]) * Math.cos(gira) + (y - o[1]) * Math.sin(gira)) / n;
        return Math.abs(Math.abs(u) - 0.36) < 0.07 || Math.abs(Math.abs(u) - 0.8) < 0.07 ? -0.2 : 0;
      },
    },
  );
  s.trazo([g(0, -n * 0.8), g(1, -n * 1.16)], [3, 2], ['#1e3410', '#3c6420', '#6c9c38']);
  // Los ojos y la boca de sierra.
  const luz = f > 0.1 ? FUEGO.slice(2) : C.calabaza.slice(0, 2);
  const o1 = { sombra: 0, luz: f > 0.1 ? 0.2 : -0.1 };
  s.tela([g(-n * 0.1, -n * 0.1), g(n * 0.02, -n * 0.46), g(n * 0.26, -n * 0.1)], luz, 0.6, o1);
  s.tela([g(n * 0.5, -n * 0.1), g(n * 0.6, -n * 0.44), g(n * 0.8, -n * 0.08)], luz, 0.6, o1);
  s.tela(
    [
      g(-n * 0.2, n * 0.14),
      g(n * 0.06, n * 0.34),
      g(n * 0.22, n * 0.2),
      g(n * 0.42, n * 0.36),
      g(n * 0.6, n * 0.2),
      g(n * 0.9, n * 0.12),
      g(n * 0.66, n * 0.6),
      g(n * 0.1, n * 0.62),
    ],
    luz,
    0.6,
    o1,
  );
}

function espada(s: Talla, M: Pt, a: number, l = 42): void {
  const g = girado(M, a);
  s.trazo([g(-6, 0), g(4, 0)], [3, 3], C.cuero, { luz: 0.1 });
  s.masa([bulto(...g(-7.4, 0), 2.4, 2.4)], C.oro);
  s.trazo([g(4.6, -6), g(5.6, 0), g(4.6, 6)], [2.6, 2.6], C.oro, { luz: 0.1 });
  s.tela([g(6, -3.2), g(l - 7, -2.7), g(l, 0.4), g(l - 7, 2.7), g(6, 3.2)], C.acero, (x, y) =>
    (x - M[0]) * -Math.sin(a) + (y - M[1]) * Math.cos(a) < 0 ? 0.86 : 0.44,
  );
}

function bicho(p: Pose): Talla {
  const s = new Talla(W, H);
  const r = C.caballo;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 34 - p.alto];
  const g = girado(P, p.torso);
  const ola = Math.sin(p.t);

  const pata = (i: number, luz: number) => {
    const del = i > 1;
    const cerca = i === 0 || i === 2;
    const a = g(del ? 13 + (cerca ? 0 : 3) : -17 + (cerca ? 0 : 3), del ? 5 : 2);
    const [x, al] = p.patas[i]!;
    const z: Pt = [X + x, suelo - al];
    const pie: Pt = [z[0] - 2.4, z[1] - 6.4];
    if (del) {
      const c = codo(a, pie, 14, 13.6, 1);
      s.masa(
        [
          bulto(a[0], a[1], 7, 8.4),
          ...tramo(a, c, 6, 3.3),
          bulto(c[0], c[1], 3.3, 3.3),
          ...tramo(c, pie, 2.6, 2.3),
        ],
        r,
        { luz, une: junta([a[0], a[1] - 4], 8) },
      );
    } else {
      const t: Pt = [pie[0] - 2.4, pie[1] - 12];
      const c = codo(a, t, 12, 11, -1);
      s.masa(
        [
          bulto(a[0], a[1], 9, 9.4),
          ...tramo(a, c, 8, 5),
          ...tramo(c, t, 4.6, 3),
          ...tramo(t, pie, 2.7, 2.4),
        ],
        r,
        { luz, une: junta([a[0], a[1] - 4], 9) },
      );
    }
    // La cerneja, en llamas, y el casco.
    if (p.fuego > 0.2)
      s.llama(
        pie[0] - 2,
        pie[1] + 2,
        6.4 * p.fuego * (0.8 + 0.2 * Math.sin(p.t * 2 + i)),
        p.t + i,
        FUEGO.slice(1),
      );
    s.trazo([pie, [z[0], z[1] - 3]], [4.4, 5], r, { luz });
    s.tela(
      [
        [z[0] - 3, z[1] - 4.6],
        [z[0] + 2, z[1] - 4.8],
        [z[0] + 4.4, z[1]],
        [z[0] - 4, z[1]],
      ],
      C.casco,
      0.5,
      { luz },
    );
  };

  // ---- La cola y la capa, detrás.
  const c0 = g(-27, -4);
  if (p.fuego > 0.2)
    for (let i = 0; i < 6; i++) {
      const u = i / 5;
      s.llama(
        c0[0] - u * 15 - p.capa * 6 * u,
        c0[1] + 5 + u * (16 - p.capa * 12) + ola * u * 2,
        (11 - u * 3) * p.fuego,
        p.t + i * 0.8,
        FUEGO.slice(u > 0.6 ? 0 : 1, 4),
      );
    }
  const gj = girado(g(-5, -12), p.echa + p.torso * 0.5);
  const v = p.capa;
  const sop = (i: number) => Math.sin(p.t + i * 1.1) * 2;
  s.tela(
    [
      gj(2, -25),
      gj(-8, -25),
      gj(-17 - v * 12, -12 - v * 7 + sop(0)),
      gj(-24 - v * 20, 6 - v * 14 + sop(1)),
      gj(-21 - v * 13, 7 - v * 8 + sop(2)),
      gj(-22 - v * 14, 14 - v * 12 + sop(3)),
      gj(-15 - v * 8, 10 - v * 5 + sop(1)),
      gj(-12 - v * 5, 16 - v * 7 + sop(2)),
      gj(-5, 9),
      gj(2, -4),
    ],
    C.capa,
    (x, y) => 0.58 + Math.sin((x - y * 0.5) * 0.45 + p.t) * 0.17 - (gj(0, 0)[0] - x) * 0.006,
    { luz: -0.06 },
  );
  pata(1, -0.18);
  pata(3, -0.18);

  // ---- El caballo.
  s.masa(
    [
      bulto(...g(-17, -1), 12.4, 11.4),
      bulto(...g(-4, 0.6), 14, 10.4),
      bulto(...g(10, 0), 13, 12),
      bulto(...g(16, -4), 9, 10),
    ],
    r,
    {},
  );
  pata(0, 0.02);
  const gh = girado(g(38 + p.cab[0], -27 + p.cab[1]), 0.62 + p.cab[2] + p.torso * 0.5);
  const cuello = ese(g(14, -5), g(24, -12), g(24, -26), gh(-3, -1), 12);
  // La crin, por detrás del cuello.
  if (p.fuego > 0.2)
    cuello.forEach(([x, y], i) => {
      if (i > 1 && i % 2 === 0)
        s.llama(
          x - 6.4,
          y - 1,
          (9 + (i % 4) * 1.6) * p.fuego * (0.85 + 0.2 * Math.sin(p.t * 2 + i)),
          p.t + i,
          FUEGO.slice(1),
        );
    });
  s.masa(
    cuello.map(([x, y], i) => bulto(x, y, 11 - (i / 12) * 4.6, 11 - (i / 12) * 4.6)),
    r,
    { luz: 0.03, une: junta(g(12, -3), 11) },
  );
  s.trazo(aparte(cuello, 1), [1.4, 1.2], r, { luz: 0.3, sombra: 0, trama: 0.1 });
  for (const [x, l] of [
    [1, -0.14],
    [-2, 0.08],
  ] as const)
    s.tela([gh(x - 2, -4), gh(x - 5.6, -11), gh(x + 1.6, -5)], r, 0.6, { luz: l });
  s.masa([...tramo(gh(0, 3.6), gh(13, 4.4), 3.6, 2.2)], r, { luz: -0.08 });
  s.masa(
    [bulto(...gh(0, 0), 6.6, 5.8), bulto(...gh(7, 0.6), 6, 4), bulto(...gh(14, 1.4), 4, 3.3)],
    r,
    { luz: 0.06, une: junta(gh(-4, 0), 5) },
  );
  // Las riendas, el ojo y el hocico humeante.
  s.trazo([gh(9, -3.6), gh(8.4, 5)], [1.8, 1.8], C.cuero, { luz: 0.14, sombra: 0.4 });
  s.trazo(curva(gh(9, 3), g(20, -6), g(4, -15), 10), [1.4, 1.4], C.cuero, {
    luz: 0.1,
    sombra: 0.3,
  });
  s.punto(...gh(16.4, 0.4), '#04040a')
    .punto(...gh(11, 5), '#04040a')
    .punto(...gh(13, 5), '#04040a');
  if (p.fuego > 0.2) {
    s.masa([bulto(...gh(2.6, -1.6), 1.9, 1.5)], FUEGO.slice(2), { luz: 0.2, sombra: 0.5 });
    s.punto(...gh(17.4, 1), FUEGO[2]!).punto(...gh(18.8, 0.4 + ola), FUEGO[1]!);
  }

  // ---- El caballero: primero el brazo de la calabaza.
  const hl = gj(5, -20);
  const M2: Pt = [hl[0] + p.mc[0], hl[1] + p.mc[1]];
  const c2 = codo(hl, M2, 9.6, 10, -1);
  s.masa([...tramo(hl, c2, 4, 3.3), ...tramo(c2, M2, 3.2, 3)], C.armadura, { luz: -0.12 });
  s.masa([bulto(M2[0], M2[1], 3.4, 3.2)], C.cuero, { luz: 0.06 });
  if (p.calabaza > 0.1)
    calabaza(
      s,
      [M2[0] + 1, M2[1] + (p.mc[1] < -8 ? -10 : 9)],
      8 * p.calabaza,
      p.fuego,
      p.t,
      ola * 0.06,
    );
  // La silla, la falda de la loriga y la pierna.
  s.masa([bulto(...g(-5, -10), 11, 3.6, p.torso)], C.cuero, { luz: 0.02 });
  s.tela(
    [g(-14, -9), g(3, -10), g(4, 4), g(-5, 7), g(-15, 3)],
    C.capa,
    (x, y) => 0.62 - (y - P[1]) * 0.02 - Math.abs(Math.sin(x * 0.5)) * 0.1,
    { luz: -0.02 },
  );
  s.trazo([g(-15, 3), g(-5, 7), g(4, 4)], [2, 2], C.oro, { luz: 0, sombra: 0.4 });
  s.masa([bulto(...gj(0, -2), 7.4, 5.4)], C.armadura, { luz: -0.1 });
  const kn = gj(10, 4);
  s.masa([...tramo(gj(0, 0), kn, 5.6, 4.2)], C.armadura, { luz: 0 });
  s.masa(
    [...tramo(kn, [kn[0] - 4, kn[1] + 13], 3.6, 3), bulto(kn[0] - 1.6, kn[1] + 15.4, 5, 2.6)],
    C.armadura,
    { luz: -0.06 },
  );
  s.masa([bulto(kn[0], kn[1], 4, 3.8)], C.armadura, { luz: 0.16 });
  // El peto, el cinto, el gorjal y la llama donde iba la cabeza.
  s.masa([bulto(...gj(0.4, -11), 7.4, 6), bulto(...gj(1, -17), 9.4, 7.4)], C.armadura, {
    luz: 0.04,
  });
  s.trazo([gj(3.4, -23), gj(5, -14), gj(3, -8)], [1.4, 1.2], C.armadura, { luz: 0.36, sombra: 0 });
  s.trazo([gj(-7, -5.6), gj(7.4, -5)], [2.8, 2.8], C.oro, { luz: -0.06, sombra: 0.5 });
  // El hueco del gorjal, alto y con el borde de oro, y la llama que le sale.
  s.trazo([gj(0.4, -21), gj(0.8, -26.4)], [11, 12.4], C.armadura, { luz: 0.08 });
  s.masa(
    [bulto(...gj(0.9, -27), 6, 1.9, p.echa + p.torso * 0.5)],
    ['#04100a', '#0a2416', '#0e5430'],
    { luz: -0.1, sombra: 0 },
  );
  if (p.fuego > 0.1)
    for (const [x, l] of [
      [-2.6, 9],
      [4, 9],
      [0.8, 12],
    ] as const)
      s.llama(
        ...gj(x, -25.6),
        l * p.fuego * (0.85 + 0.2 * Math.sin(p.t * 2 + x)),
        p.t + x,
        FUEGO.slice(1),
      );
  s.trazo([gj(-5.4, -26.6), gj(0.8, -24.6), gj(7, -26.8)], [1.9, 1.9], C.oro, {
    luz: 0.1,
    sombra: 0.3,
  });
  // La espada, el brazo y la hombrera de cerca.
  const hc = gj(-5, -19);
  const M: Pt = [hc[0] + p.me[0], hc[1] + p.me[1]];
  const c = codo(hc, M, 10.4, 10.6, 1);
  espada(s, M, p.espada);
  s.masa([...tramo(hc, c, 4.2, 3.4), ...tramo(c, M, 3.4, 3.2)], C.armadura, { luz: 0.04 });
  s.masa([bulto(M[0], M[1], 3.8, 3.6)], C.cuero, { luz: 0.12 });
  s.masa([bulto(hc[0] - 0.4, hc[1] + 1.4, 5.8, 4.6, -0.5)], C.armadura, { luz: 0.12 });
  s.trazo(
    [
      [hc[0] - 5.6, hc[1] + 4],
      [hc[0], hc[1] + 5.6],
      [hc[0] + 4.6, hc[1] + 3],
    ],
    [1.4, 1.4],
    C.oro,
    { sombra: 0 },
  );
  pata(2, 0.05);
  return s;
}

/** La misma curva, corrida hacia el lomo (el brillo del cuello). */
const aparte = (l: readonly Pt[], n: number): Pt[] =>
  l.slice(3, 11).map(([x, y]) => [x + 2 + n, y - 4]);

/** La armadura vacía, la espada clavada y la calabaza rota. */
function restos(u: number, f: number): PixelBuffer {
  const s = new Talla(W, H);
  const X = X0;
  const y = suelo;
  const a = -PI / 2 + 0.16;
  const M: Pt = [X - 26, y - 30];
  espada(s, M, a + PI, 33);
  s.tela(
    [
      [X - 24, y - 2],
      [X - 17, y - 10 - u * 5],
      [X - 2, y - 13 - u * 6],
      [X + 14, y - 9 - u * 4],
      [X + 25, y - 3],
      [X + 21, y],
      [X + 9, y - 1],
      [X - 4, y],
      [X - 16, y],
    ],
    C.capa,
    (x, yy) => 0.56 + Math.sin(x * 0.4) * 0.16 - (yy - y + 10) * 0.02,
  );
  s.masa(
    [bulto(X - 2, y - 8 - u * 8, 9, 6.6, -0.3), bulto(X + 4, y - 7 - u * 8, 7.6, 5.6)],
    C.armadura,
    { luz: 0.04 },
  );
  s.trazo(
    [
      [X - 10, y - 5 - u * 8],
      [X - 1, y - 3.6 - u * 8],
      [X + 8, y - 4 - u * 8],
    ],
    [2.4, 2.4],
    C.oro,
    { sombra: 0.4 },
  );
  s.trazo(
    [
      [X + 7, y - 13 - u * 8],
      [X + 11, y - 9 - u * 8],
      [X + 11, y - 4 - u * 8],
    ],
    [4, 4],
    C.armadura,
    { luz: 0.12 },
  );
  s.masa(
    [...tramo([X + 15, y - 3.6], [X + 27, y - 3], 3.8, 3.2), bulto(X + 31, y - 3.4, 4.6, 2.7)],
    C.armadura,
    { luz: -0.04 },
  );
  s.masa([bulto(X - 13, y - 5.4, 6, 4.8, 0.5)], C.armadura, { luz: 0.12 });
  calabaza(s, [X + 47, y - 7.4], 8, f, u * 4, 0.34);
  // El trozo que le falta a la calabaza.
  s.tela(
    [
      [X + 58, y - 1],
      [X + 60, y - 6],
      [X + 65, y - 1],
    ],
    C.calabaza,
    0.5,
  );
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

/** El caballo, yéndose en humo verde: `u`, lo que falta. */
function disipa(b: PixelBuffer, u: number): PixelBuffer {
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++)
      if (bayer(x, y) > u * 1.1 + (y / b.h - 0.55) * 0.5) b.set(x, y, 0);
  return b;
}

const { m, d, con } = posa(bicho, QUIETO);
const ALZA = m({
  dx: -8,
  alto: 7,
  torso: -0.46,
  cab: [-2, 2, 0.1],
  patas: [
    [-15, 0],
    [-7, 0],
    [17, 38],
    [27, 32],
  ],
  echa: 0.16,
  me: [-10, -13],
  espada: -2.2,
  mc: [15, 4],
  fuego: 1.3,
  capa: 0.3,
});
const TAJA = m({
  dx: 12,
  alto: -3,
  torso: 0.1,
  cab: [2, 6, 0.1],
  patas: [
    [-27, 0],
    [-19, 0],
    [20, 0],
    [28, 0],
  ],
  echa: 0.44,
  me: [17, 9],
  espada: 0.5,
  mc: [12, 8],
  capa: 0.9,
  fuego: 1.2,
});
const CRUZA = m({
  dx: 4,
  alto: 3,
  torso: -0.14,
  cab: [0, 3, 0.05],
  patas: [
    [-22, 0],
    [-14, 0],
    [20, 14],
    [28, 10],
  ],
  echa: 0.3,
  me: [16, -9],
  espada: -0.5,
  mc: [14, 6],
  capa: 0.7,
  fuego: 1.2,
});
const OFRECE = m({
  dx: -5,
  torso: -0.08,
  cab: [-1, 1, -0.1],
  echa: -0.16,
  me: [4, 17],
  espada: 0.9,
  mc: [9, -18],
  fuego: 1.6,
  patas: [
    [-23, 0],
    [-15, 0],
    [16, 5],
    [23, 0],
  ],
});
const TIRA = m({
  dx: 6,
  alto: -2,
  torso: 0.06,
  cab: [1, 5, 0.1],
  echa: 0.4,
  me: [-3, 16],
  espada: 1.6,
  mc: [18, -6],
  calabaza: 0,
  fuego: 1,
  capa: 0.6,
  patas: [
    [-24, 0],
    [-15, 0],
    [18, 0],
    [26, 0],
  ],
});
const PIAFA = m({
  dx: -12,
  alto: -3,
  torso: 0.1,
  cab: [-4, 9, 0.3],
  echa: 0.2,
  me: [-6, 8],
  espada: -0.1,
  patas: [
    [-18, 0],
    [-10, 0],
    [17, 11],
    [21, 0],
  ],
  fuego: 1.5,
  mc: [14, 7],
});
const GALOPA = m({
  dx: 20,
  alto: 7,
  torso: -0.1,
  cab: [6, 9, -0.2],
  echa: 0.62,
  me: [18, 3],
  espada: 0.06,
  patas: [
    [-34, 12],
    [-28, 7],
    [30, 17],
    [37, 22],
  ],
  fuego: 1.5,
  mc: [8, 10],
  capa: 1.5,
});
const PASA = m({
  dx: 30,
  alto: 0,
  torso: 0.07,
  cab: [5, 8, -0.1],
  echa: 0.6,
  me: [19, 3],
  espada: 0.02,
  patas: [
    [-16, 8],
    [-22, 0],
    [16, 0],
    [30, 7],
  ],
  fuego: 1.4,
  mc: [8, 10],
  capa: 1.3,
});
const DUELE = m({
  dx: -7,
  alto: 2,
  torso: -0.16,
  cab: [-6, -3, -0.4],
  echa: -0.36,
  me: [3, 15],
  espada: 1,
  mc: [14, 8],
  fuego: 0.6,
  patas: [
    [-24, 0],
    [-16, 0],
    [13, 3],
    [22, 5],
  ],
});
const CEDE = m({
  dx: -3,
  alto: -11,
  torso: 0.06,
  cab: [-2, 10, 0.2],
  echa: 0.5,
  me: [6, 14],
  espada: 1.3,
  mc: [14, 9],
  fuego: 0.3,
  patas: [
    [-26, 0],
    [-18, 0],
    [20, 0],
    [28, 0],
  ],
});

/** La calabaza en el aire, con su estela. */
function vuela(b: PixelBuffer, x: number, y: number, t: number): void {
  for (let i = 5; i > 0; i--)
    orbe(b, [X0 + x - i * 6, suelo - y - i * 1.6], 6 - i * 0.8, t + i, FUEGO);
  const q = new Talla(W, H);
  calabaza(q, [X0 + x, suelo - y], 8, 1, t, t * 1.3);
  b.blit(q.revela(), 0, 0);
}

export const descabezadoArt = porColor(1, () =>
  arte(
    'grande',
    'descabezado',
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            alto: -0.4 - Math.sin(t) * 0.7,
            cab: [Math.sin(t) * 0.6, Math.sin(t - 0.6) * 1.4, Math.sin(t) * 0.03],
            espada: 0.5 + Math.sin(t) * 0.02,
            mc: [17, 2 + Math.sin(t) * 0.8],
          }),
        ),
      ),
      windup: hacia(QUIETO, ALZA, 5).map((p, i) => d({ ...p, t: i })),
      strike: [
        con(entre(ALZA, TAJA, 0.5), (b) => tajo(b, [X0 + 6, suelo - 62], 50, 9, -2.1, -0.7, FUEGO)),
        con(TAJA, (b) => {
          tajo(b, [X0 + 16, suelo - 58], 62, 12, -1.1, 0.9, FUEGO);
          polvo(b, X0 + 34, suelo, 0.35, 40, TIERRA, { n: 9 });
        }),
        con(m({ t: 1 }, TAJA), (b) => {
          tajo(b, [X0 + 16, suelo - 58], 62, 8, -0.2, 1.1, FUEGO, 0.6);
          polvo(b, X0 + 34, suelo, 0.7, 48, TIERRA, { n: 9 });
        }),
        d(entre(TAJA, QUIETO, 0.55)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(CEDE),
        con(m({ alto: -15, fuego: 0.4 }, CEDE), (b) => {
          disipa(b, 0.66);
          polvo(b, X0, suelo - 10, 0.35, 90, HUMO, { n: 16, r: 7 });
        }),
        ...[0.8, 0.3].map((u, i) => {
          const b = restos(u, 0.7 - i * 0.3);
          polvo(b, X0, suelo - 12 - i * 8, 0.4 + i * 0.25, 96, HUMO, { n: 16, r: 6, semilla: i });
          return b;
        }),
        restos(0, 0.25),
        restos(0, 0),
      ],
    },
    {
      foot: X0,
      chest: 50,
      span: 74,
      big: true,
      ataques: [
        {
          que: 'calabaza',
          windup: hacia(QUIETO, OFRECE, 5).map((p, i) => d({ ...p, t: i * 1.3 })),
          strike: [
            con(TIRA, (b) => vuela(b, 58, 76, 1)),
            con(m({ t: 1 }, TIRA), (b) => vuela(b, 92, 46, 2)),
            con(m({ t: 2 }, TIRA), (b) => {
              const o: Pt = [X0 + 104, suelo - 12];
              ecos(b, o, -PI / 2, 0.55, 30, FUEGO, 3, PI * 0.6);
              orbe(b, o, 13, 1, FUEGO);
              salta(b, o, 0.45, [...FUEGO, ...C.calabaza.slice(2)], {
                n: 28,
                lejos: 30,
                alto: 40,
                tam: 2,
              });
            }),
            con(entre(TIRA, m({ calabaza: 0 }), 0.6), (b) => {
              for (let i = 0; i < 5; i++) llamita(b, X0 + 88 + i * 8, i);
              polvo(b, X0 + 104, suelo - 4, 0.5, 44, HUMO, { n: 9 });
            }),
          ],
        },
        {
          que: 'galope',
          windup: [
            ...hacia(QUIETO, PIAFA, 4),
            m(
              {
                patas: [
                  [-18, 0],
                  [-10, 0],
                  [17, 3],
                  [21, 0],
                ],
                t: 1,
              },
              PIAFA,
            ),
          ].map((p, i) =>
            con(
              { ...p, t: i },
              (b) =>
                i > 2 &&
                polvo(b, X0 - 4, suelo, 0.3 + (i - 3) * 0.2, 24, TIERRA, { n: 6, dir: -1 }),
            ),
          ),
          strike: [
            con(GALOPA, (b) => {
              rayas(b, X0 - 20, suelo - 84, suelo - 16, 44, FUEGO, 3, 9);
              polvo(b, X0 - 22, suelo, 0.35, 44, TIERRA, { n: 9, dir: -1 });
            }),
            con(PASA, (b) => {
              rayas(b, X0 - 6, suelo - 84, suelo - 12, 54, FUEGO, 7, 10);
              salta(b, [X0 + 100, suelo - 56], 0.35, FUEGO, { n: 18, lejos: 18, alto: 18, tam: 2 });
              polvo(b, X0 - 10, suelo, 0.45, 56, TIERRA, { n: 10, dir: -1 });
            }),
            con(
              m(
                {
                  t: 2,
                  patas: [
                    [-30, 6],
                    [-24, 2],
                    [24, 10],
                    [34, 14],
                  ],
                },
                PASA,
              ),
              (b) => {
                rayas(b, X0 - 6, suelo - 80, suelo - 12, 46, FUEGO, 11, 7);
                polvo(b, X0 - 8, suelo, 0.75, 60, TIERRA, { n: 10, dir: -1 });
              },
            ),
            con(CRUZA, (b) => polvo(b, X0 + 30, suelo, 0.4, 36, TIERRA, { n: 7 })),
            d(entre(CRUZA, QUIETO, 0.6)),
          ],
        },
      ],
    },
  ),
);

/** Una llamita verde que se queda en el suelo. */
function llamita(b: PixelBuffer, x: number, i: number): void {
  const q = new Talla(W, H);
  q.llama(x, suelo, 9 - Math.abs(i - 2) * 2, i * 1.3, FUEGO.slice(1));
  b.blit(q.revela(), 0, 0);
}
