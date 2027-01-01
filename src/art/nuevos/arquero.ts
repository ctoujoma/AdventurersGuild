/**
 * El Arquero de hueso (ruinas): un esqueleto con capucha y un arco hecho de costillas. Tensa y la punta
 * se le enciende de fuego fatuo (el aviso); luego suelta. Al morir se desarma y queda un montón de
 * huesos con el arco encima.
 */
import { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, porColor, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, posa } from '../talla';
import { polvo, salta } from '../efectos';
import { aEscala, PI, curva, vuelta } from './comun';
import { calavera } from './partes';

const W = 146;
const H = 64;
const K = 0.9;
const X0 = 44;
const suelo = H - 2;
const CAPA = [
  ['#2a0c14', '#5c1820', '#942c2c', '#c84c3c', '#f08860'],
  ['#0e2620', '#1c4838', '#347454', '#5ca474', '#a0d4a0'],
  ['#1c1630', '#382c58', '#5c4a88', '#8c74b8', '#c4b0e0'],
] as const;
const FUEGO = [
  ['#1c6d62', '#38c39c', '#9dffd4', '#f6fff2'],
  ['#8c3408', '#f0841c', '#ffd048', '#fffbd0'],
  ['#5c1c90', '#b050f0', '#ecb0ff', '#ffffff'],
] as const;
const C = {
  hueso: ['#3c3430', '#76695a', '#b4a688', '#e4dabc', '#fffbe8'],
  dentro: ['#0e0a0e', '#1c1418', '#2c2024'],
  arco: ['#2c1c14', '#604028', '#9c7044', '#d4a870'],
  cuero: ['#1e120c', '#40261a', '#6a432a', '#966840'],
  pluma: ['#6c6c74', '#b8b8b8', '#f4f4ec'],
} as const;
const POLVO = ['#4c4438', '#7a6c54', '#a89878', '#d2c4a0'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  torso: number;
  cab: readonly [number, number, number];
  /** El arco (desde el hombro), su giro y cuánto lo tensa (0–1). */
  arco: Pt;
  gira: number;
  tensa: number;
  flecha: number;
  brilla: number;
  pies: readonly [number, number];
  ojo: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  torso: 0.06,
  cab: [0, 0, 0],
  arco: [14, 6],
  gira: 0.3,
  tensa: 0.12,
  flecha: 1,
  brilla: 0,
  pies: [-6, 7],
  ojo: 1,
};

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const r = CAPA[k]!;
  const h = C.hueso;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 19 + p.baja];
  const g = girado(P, p.torso);
  const v = Math.sin(p.t);

  const hueso = (a: Pt, z: Pt, w: number, luz: number) => {
    s.trazo([a, z], [w, w * 0.86], h, { luz, sombra: 0.7 });
    s.masa([bulto(a[0], a[1], w * 0.78, w * 0.74)], h, { luz: luz + 0.06, sombra: 0.5 });
    s.masa([bulto(z[0], z[1], w * 0.72, w * 0.7)], h, { luz: luz + 0.04, sombra: 0.5 });
  };
  const pierna = (i: number, luz: number) => {
    const a = g(i ? 2 : -1.4, 1);
    const z: Pt = [X + p.pies[i]!, suelo - 1.4];
    const c = codo(a, z, 9.6, 9.6, -1);
    hueso(a, c, 2.7, luz);
    hueso(c, z, 2.4, luz);
    s.trazo([z, [z[0] + 5, z[1] + 0.3]], [2.6, 1.8], h, { luz });
  };

  // La capa, por detrás: rota y con vuelo.
  const capa = [g(-3, -19), g(4, -18), g(3, -4), g(0, 6)];
  s.tela(
    [
      ...capa,
      [X - 4 + v, suelo - 5],
      [X - 7 + v, suelo - 9],
      [X - 11 + v * 1.4, suelo - 4],
      [X - 13 + v * 1.4, suelo - 10],
      [X - 18 + v * 1.8, suelo - 8],
      g(-9, -8),
    ],
    r,
    (x, y) => 0.36 + Math.sin(x * 0.72 + y * 0.18 + p.t * 0.5) * 0.18 - (y - P[1]) * 0.005,
  );
  // El carcaj.
  const gc = girado(g(-5, -12), p.torso - 0.42);
  for (const [x, l] of [
    [-1.6, 11],
    [0.4, 13],
    [2, 10.4],
  ] as const) {
    s.trazo([gc(x, -4), gc(x, -l)], [1.2, 1.2], C.arco, { luz: 0.1, sombra: 0.3 });
    s.trazo([gc(x, -l + 2), gc(x, -l - 2)], [2.6, 1.8], C.pluma, { luz: 0.05, sombra: 0.5 });
  }
  s.trazo([gc(0, -6), gc(0, 8)], [6.4, 5], C.cuero, { luz: 0.02 });
  s.trazo([gc(-3, -5), gc(3, -5)], [1.8, 1.8], C.arco, { luz: 0.16, sombra: 0.4 });

  // El arco y los dos brazos: el de lejos lo sujeta; el de acá tira de la cuerda.
  const hl = g(3, -15);
  const M: Pt = [hl[0] + p.arco[0], hl[1] + p.arco[1]];
  const ga = girado(M, p.gira);
  const abre = 17 - p.tensa * 2.4;
  const [u0, u1] = [ga(-5 - p.tensa * 4, -abre), ga(-5 - p.tensa * 4, abre)];
  const mano = ga(-5 - p.tensa * 15, 0);
  hueso(hl, codo(hl, M, 8.6, 8.6, 1), 2.2, -0.14);
  hueso(codo(hl, M, 8.6, 8.6, 1), M, 2, -0.14);
  pierna(1, -0.16);

  // La pelvis, el espinazo y las costillas, con lo de dentro oscuro.
  s.masa([bulto(...g(0, 0), 4.4, 3.2)], h, { luz: -0.04 });
  s.trazo([g(0, 0), g(-0.6, -7)], [2.6, 2.6], h, { luz: -0.06 });
  s.masa([bulto(...g(0.4, -12), 5.6, 6)], C.dentro, { sombra: 0.4 });
  for (let i = 0; i < 4; i++)
    s.trazo(
      curva(g(-4.6, -15.6 + i * 2.7), g(2, -13.4 + i * 2.7), g(5.4, -15.4 + i * 2.5), 7),
      [1.8, 1.6],
      h,
      { luz: 0.12 - i * 0.04, sombra: 0.3 },
    );
  s.trazo([g(4.6, -16), g(4.8, -8.6)], [1.7, 1.5], h, { luz: 0.1, sombra: 0.3 });
  s.tela(
    [g(-5, -1.4), g(5, -1), g(5, 5 + v * 0.4), g(1.4, 3), g(-1, 7 + v * 0.5), g(-5, 3)],
    r,
    (x) => 0.5 - Math.abs(Math.sin(x * 0.9)) * 0.22,
  );
  s.trazo([g(-5.4, -1.6), g(5.4, -1.4)], [2.4, 2.4], C.cuero, { luz: 0.1 });
  pierna(0, 0.04);
  // La capa sobre los hombros.
  s.masa([bulto(...g(-2.4, -16.4), 6, 3.6), bulto(...g(2.4, -16.6), 4.4, 3)], r, {
    luz: 0.04,
    une: junta(g(-5, -14), 5),
  });

  // La calavera dentro de la capucha.
  const a = p.cab[2] + p.torso * 0.4;
  const gh = girado(g(3.4 + p.cab[0], -23 + p.cab[1]), a);
  s.tela([gh(-3, -7.4), gh(-9, -5), gh(-11, -1 + v * 0.5), gh(-7, 6), gh(0, 7)], r, 0.4, {
    luz: -0.04,
  });
  s.masa([bulto(...gh(-2, -1), 7.6, 7.4)], r, { luz: 0.04 });
  s.masa([bulto(...gh(1, 0.4), 5.8, 6)], C.dentro, { sombra: 0.5 });
  calavera(s, gh, 5.2, h, { boca: p.brilla * 0.5, luz: 0.04 });
  s.trazo(curva(gh(-5, 5.4), gh(-4, -8), gh(3.4, -6.6), 8), [3, 2.4], r, {
    luz: 0.16,
    sombra: 0.8,
  });
  if (p.ojo > 0.5) s.punto(...gh(2.2, 1), FUEGO[k]![2]).punto(...gh(3.2, 1), FUEGO[k]![3]);

  // El arco, la cuerda y la flecha.
  s.trazo(
    [
      ...curva(u0, ga(5, -abre * 0.62), ga(0, -2), 7),
      ...curva(ga(0, 2), ga(5, abre * 0.62), u1, 7),
    ],
    (u) => 1.6 + 2.2 * Math.sin(PI * u),
    C.arco,
    { luz: 0.1 },
  );
  for (const [q, d] of [
    [u0, -1],
    [u1, 1],
  ] as const)
    s.trazo([q, [q[0] - 2, q[1] + d * 3.4]], [2.6, 0.8], h, { luz: 0.1 });
  s.trazo([ga(0, -3), ga(0, 3)], [3.6, 3.6], C.cuero, { luz: 0.12 });
  const cuerda = p.flecha > 0.5 ? mano : ga(-5, 0);
  for (const q of [u0, u1]) s.trazo([q, cuerda], [1, 1], ['#d8d0bc'], { sombra: 0 });
  if (p.flecha > 0.5) {
    const z = ga(15 - p.tensa * 12, 0);
    s.trazo([mano, z], [1.3, 1.3], C.arco, { luz: 0.2, sombra: 0.4 });
    s.trazo([ga(-5 - p.tensa * 15 + 1, 0), ga(-5 - p.tensa * 15 + 4, 0)], [3, 2], C.pluma, {
      luz: 0.1,
      sombra: 0.4,
    });
    const gz = girado(z, p.gira);
    s.tela([gz(-1, -2.2), gz(5, 0), gz(-1, 2.2)], p.brilla > 0.3 ? FUEGO[k]! : C.pluma, 0.8);
    if (p.brilla > 0.3) s.llama(z[0] + 1, z[1] + 3, 10 * p.brilla, p.t * 2, FUEGO[k]!);
  }
  const hc = g(-2, -15);
  const tira: Pt = p.flecha > 0.5 ? mano : ga(-5 - p.tensa * 15, 2);
  const cc = codo(hc, tira, 8.6, 8.6, tira[0] > hc[0] ? 1 : -1);
  hueso(hc, cc, 2.5, 0.06);
  hueso(cc, tira, 2.2, 0.06);
  for (const d of [-0.5, 0.5])
    s.trazo(
      [tira, [tira[0] + Math.cos(p.gira + d) * 3.4, tira[1] + Math.sin(p.gira + d) * 3.4]],
      [1.5, 0.8],
      h,
      {
        luz: 0.14,
        sombra: 0.4,
      },
    );
  return s;
}

/** La flecha que vuela, con su cola de fuego. */
function vuela(b: PixelBuffer, x: number, y: number, k: number, t: number): void {
  const f = FUEGO[k]!;
  const s = new Talla(W, H, K);
  s.trazo(
    [
      [x - 17, y],
      [x, y],
    ],
    [1.4, 1.4],
    C.arco,
    { luz: 0.2 },
  );
  s.trazo(
    [
      [x - 17, y],
      [x - 14, y],
    ],
    [3, 2],
    C.pluma,
    { luz: 0.1 },
  );
  s.tela(
    [
      [x - 1, y - 2.2],
      [x + 5, y],
      [x - 1, y + 2.2],
    ],
    f,
    0.8,
  );
  for (let i = 0; i < 16; i++) {
    const d = i * 2.1;
    const g = 3.6 * (1 - i / 16);
    b.ellipse(x - d, y + Math.sin(i * 0.9 + t) * 0.9, 2, g, f[i < 4 ? 2 : i < 9 ? 1 : 0]!);
  }
  b.blit(s.revela(), 0, 0);
}

function monton(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const h = C.hueso;
  const r = CAPA[k]!;
  const y = suelo;
  const X = X0;
  const alza = (1 - u) * 8;
  s.masa([bulto(X - 3, y - 2, 17, 3.4), bulto(X - 9, y - 3, 8, 4)], r, {
    luz: -0.04,
    tex: (x) => Math.sin(x * 0.8) * 0.14,
  });
  for (const [x0, y0, x1, y1] of [
    [-14, -2, -4, -6],
    [-6, -3, 7, -2],
    [2, -7, 13, -3],
    [6, -1.6, 19, -2.4],
    [-2, -8, 6, -10],
  ] as const) {
    const a: Pt = [X + x0, y + y0 - alza];
    const z: Pt = [X + x1, y + y1 - alza * 0.6];
    s.trazo([a, z], [2.4, 2.2], h, { luz: -0.02 });
    for (const q of [a, z]) s.masa([bulto(q[0], q[1], 1.9, 1.8)], h, { luz: 0.06, sombra: 0.5 });
  }
  for (let i = 0; i < 3; i++)
    s.trazo(
      curva(
        [X - 9 + i * 4, y - 4 - alza],
        [X - 7 + i * 4, y - 10 - alza],
        [X - 2 + i * 4, y - 6 - alza],
        6,
      ),
      [1.8, 1.4],
      h,
      {
        luz: 0.04,
      },
    );
  // El arco, atravesado.
  s.trazo(
    curva([X - 17, y - 3], [X + 2, y - 15], [X + 23, y - 2], 12),
    (q) => 1.4 + 2 * Math.sin(PI * q),
    C.arco,
    {
      luz: 0.08,
    },
  );
  s.trazo(
    [
      [X - 17, y - 3],
      [X + 23, y - 2],
    ],
    [1, 1],
    ['#d8d0bc'],
    { sombra: 0 },
  );
  calavera(s, girado([X + 11, y - 7 - alza * 1.4], 0.5 + (1 - u) * 2), 5, h, {
    boca: 0.5,
    luz: 0.06,
  });
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const arqueroArt = porColor(3, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const TENSA = m({
    dx: -3,
    baja: 1,
    torso: -0.08,
    cab: [1, 1, 0.06],
    arco: [16, 0],
    gira: 0,
    tensa: 1,
    brilla: 1,
    pies: [-10, 9],
  });
  const SUELTA = m({
    dx: -5,
    baja: 1,
    torso: -0.16,
    cab: [0, 0, -0.04],
    arco: [17, 0],
    gira: -0.06,
    tensa: 0.9,
    flecha: 0,
    pies: [-10, 9],
  });
  const DUELE = m({
    dx: -6,
    torso: -0.34,
    cab: [-2, 1, -0.4],
    arco: [13, 2],
    gira: -0.3,
    flecha: 0,
    ojo: 0,
    pies: [-10, 5],
  });
  const y = suelo - 33;
  return arte(
    'muerto',
    `arquero${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            baja: 0.3 + Math.sin(t) * 0.6,
            cab: [0, Math.sin(t - 0.6) * 0.4, Math.sin(t) * 0.05],
            arco: [14, 6 + Math.sin(t) * 0.5],
          }),
        ),
      ),
      windup: hacia(QUIETO, TENSA, 4).map((p, i) => d({ ...p, t: i, brilla: i / 3 })),
      strike: [
        con(SUELTA, (b) => vuela(b, X0 + 46, y, k, 0)),
        con(m({ t: 1 }, SUELTA), (b) => vuela(b, X0 + 82, y, k, 1)),
        con(m({ t: 2, tensa: 0.4 }, SUELTA), (b) =>
          salta(b, [X0 + 88, y], 0.4, FUEGO[k]!, { lejos: 10, alto: 10, n: 12, tam: 2 }),
        ),
        d(entre(SUELTA, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map((p) =>
        d({ ...p, flecha: 0 }),
      ),
      down: [
        d(DUELE),
        d(m({ baja: 6, torso: -0.1, cab: [-4, -3, -0.7], arco: [13, 9], gira: 0.8 }, DUELE)),
        ...[0, 0.6].map((u) => {
          const b = monton(k, u);
          polvo(b, X0, suelo, 0.3 + u * 0.6, 40, POLVO, { n: 9 });
          return b;
        }),
        monton(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 28, span: 26 }),
  );
});
