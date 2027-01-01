/**
 * El Cubo Gelatinoso (ruinas): un bloque de gelatina tan ancho como el pasillo, con lo que no ha
 * podido digerir flotando dentro: el esqueleto de un aventurero, su espada y unas monedas. Se echa
 * atrás y se hincha (el aviso) y se vuelca encima. Al morir se derrite y deja los huesos.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, girado, mezcla, porColor, type Pt, type Rampa } from '../pinceles';
import { Talla, entre, hacia, posa } from '../talla';
import { salta } from '../efectos';
import { curva, tinte, vuelta } from './comun';
import { calavera } from './partes';

const W = 116;
const H = 66;
const X0 = 42;
const suelo = H - 2;
const GEL = [
  ['#0c3a30', '#14604a', '#2a9068', '#54c088', '#96e8ac', '#e0ffd8'],
  ['#14224e', '#234084', '#3a6cbc', '#68a0e0', '#a6d4f8', '#ecfaff'],
  ['#431040', '#701c62', '#a8388a', '#d868b0', '#f6a6d4', '#ffe6f4'],
] as const;
const HUESO: Rampa = ['#4c4038', '#8d7c66', '#c6b694', '#ece3c6', '#ffffff'];
const ACERO: Rampa = ['#2b323f', '#5d6a7c', '#9dadbc', '#e6eff4', '#ffffff'];
const ORO: Rampa = ['#6a431a', '#b9852c', '#e8be50', '#fbe894', '#fffbd8'];

interface Pose {
  t: number;
  dx: number;
  /** Lo que se inclina lo de arriba, y lo que mide de alto y de ancho. */
  echa: number;
  alto: number;
  ancho: number;
  /** El vuelco: cuánto saca la parte de delante. */
  saca: number;
}
const QUIETO: Pose = { t: 0, dx: 0, echa: 0, alto: 36, ancho: 36, saca: 0 };

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H);
  const r = GEL[k]!;
  const X = X0 + p.dx;
  const y0 = suelo + 1;
  const a = p.ancho / 2;
  const onda = (v: number) => Math.sin(p.t + v * 3.4) * 1.3 * v;
  /** Un sitio del cubo: `u` de -1 a 1 a lo ancho, `v` de 0 (suelo) a 1 (arriba), `f` hacia el fondo. */
  const en = (u: number, v: number, f = 0): Pt => [
    X +
      u * a * (1.08 - v * 0.08) +
      p.echa * v +
      onda(v) +
      f * 8 +
      p.saca * Math.max(0, (u + 1) / 2) ** 1.3 * (1 - (v - 0.45) ** 2 * 1.3),
    y0 -
      v * p.alto * (1 - p.saca * 0.006 * Math.max(0, u)) -
      f * 6.5 -
      Math.sin(p.t * 1 + u * 1.6) * 0.8 * v,
  ];
  const lado = (u0: number, v0: number, u1: number, v1: number, f = 0, n = 6): Pt[] =>
    Array.from({ length: n + 1 }, (_, i) => en(mezcla(u0, u1, i / n), mezcla(v0, v1, i / n), f));

  // Las caras: la de arriba, la de la derecha y el frente.
  s.tela(
    [...lado(-1, 1, 1, 1), ...lado(1, 1, -1, 1, 1)],
    r,
    (x, y) => 0.8 - (x - X) * 0.004 - (y - (y0 - p.alto)) * 0.004,
  );
  s.tela(
    [...lado(1, 1, 1, 0), ...lado(1, 0, 1, 1, 1)],
    r,
    (x, y) => 0.24 + (y0 - y) * 0.003 - (x - X) * 0.001,
    { sombra: 0 },
  );
  s.tela(
    [...lado(-1, 1, 1, 1), ...lado(1, 1, 1, 0), ...lado(1, 0, -1, 0), ...lado(-1, 0, -1, 1)],
    r,
    (x, y) => {
      const h = (y0 - y) / p.alto;
      const w = Math.abs(x - X) / a;
      return 0.36 + h * 0.14 + (w > 0.8 ? 0.1 : 0);
    },
    { sombra: 0 },
  );

  // Lo de dentro, teñido de gelatina: cuanto más hondo, más.
  const [h1, h2] = [tinte(HUESO, r[2]!, 0.34), tinte(HUESO, r[2]!, 0.55)];
  const flota = (i: number) => Math.sin(p.t + i * 1.7) * 1.1;
  // La espada, al fondo.
  const e = en(0.56, 0.5);
  const ge = girado([e[0], e[1] + flota(2)], -1.15 + Math.sin(p.t) * 0.05 + p.echa * 0.02);
  s.trazo([ge(-4, 0), ge(13, 0)], (u) => (u > 0.9 ? 2 : 3.2), tinte(ACERO, r[2]!, 0.42), {
    sombra: 0,
  });
  s.trazo([ge(-4, -3.4), ge(-4, 3.4)], [2, 2], tinte(ORO, r[2]!, 0.42), { sombra: 0 });
  s.trazo([ge(-9, 0), ge(-5, 0)], [2, 2], tinte(['#3a2418', '#6a4428', '#9a6c40'], r[1]!, 0.4), {
    sombra: 0,
  });
  // El esqueleto.
  const o = en(-0.18, 0.68);
  const gc = girado([o[0], o[1] + flota(0)], -0.16 + Math.sin(p.t - 1) * 0.07 + p.echa * 0.025);
  for (let i = 0; i < 4; i++) {
    const q = 11 + i * 3.1;
    s.trazo(
      curva(gc(-5.4 + i * 0.5, q + 1), gc(0, q - 2), gc(5.6 - i * 0.5, q + 1), 6),
      [1.5, 1.5],
      h2,
      { luz: -0.02, sombra: 0 },
    );
  }
  s.trazo([gc(-0.4, 8), gc(0.4, 23)], [2, 2], h2, { luz: -0.06, sombra: 0 });
  s.trazo([gc(-6, 11), gc(-11, 16 + flota(1)), gc(-8, 21)], [1.8, 1.4], h2, { sombra: 0 });
  s.trazo([gc(6, 11), gc(11, 14), gc(13.5, 9 + flota(3))], [1.8, 1.4], h2, { sombra: 0 });
  calavera(s, gc, 5.6, h1, { boca: 0.9, hueco: [r[0]!, r[0]!, r[1]!] });
  // Monedas y burbujas.
  for (const [u, v, i] of [
    [-0.66, 0.16, 0],
    [0.16, 0.12, 1],
    [0.48, 0.2, 2],
    [-0.3, 0.1, 3],
  ] as const) {
    const q = en(u, v);
    s.masa([bulto(q[0], q[1] + flota(i) * 0.6, 2, 1.5)], tinte(ORO, r[2]!, 0.3), {
      luz: 0.1,
      sombra: 0,
    });
  }
  for (let i = 0; i < 6; i++) {
    const v = (i * 0.37 + p.t / (Math.PI * 2)) % 1;
    const q = en(-0.8 + ((i * 0.61) % 1.6), 0.08 + v * 0.84);
    s.punto(q[0], q[1], r[4]!);
    if (i % 2) s.punto(q[0] + 1, q[1], r[3]!);
  }
  // Los cantos, que brillan, y el reflejo de la cara.
  const canto = (pts: Pt[], w: number, luz: number) =>
    s.trazo(pts, [w, w], r, { luz, sombra: 0, trama: 0.1 });
  canto(lado(-1, 1, 1, 1), 1.9, 0.36);
  canto(lado(-1, 1, -1, 0.06), 1.7, 0.24);
  canto(lado(1, 0.98, 1, 0.1), 1.3, 0.1);
  canto([en(-0.78, 0.9), en(-0.78, 0.56)], 2.2, 0.5);
  canto([en(-0.78, 0.46), en(-0.78, 0.38)], 2, 0.45);
  canto([en(-0.56, 0.9), en(-0.5, 0.9)], 1.8, 0.42);
  // Los goterones del pie.
  for (const [u, n] of [
    [-1.08, 3],
    [-0.6, 2],
    [0.2, 2.4],
    [0.9, 3],
  ] as const) {
    const q = en(u, 0);
    s.masa([bulto(q[0], suelo - 0.6, n + 1.4, 1.9)], r, { luz: 0.06, sombra: 0 });
  }
  return s;
}

/** Derretido: el charco, con los huesos, la espada y las monedas. `u`: lo que le falta por bajar. */
function charco(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H);
  const r = GEL[k]!;
  const y = suelo;
  const X = X0 + 2;
  const h = 4.4 + u * 15;
  s.masa(
    [
      bulto(X, y - h * 0.35, 27 - u * 4, h * 0.62),
      bulto(X - 15, y - 1, 13, 2.6 + u * 4),
      bulto(X + 17, y - 1, 12, 2.4 + u * 4),
    ],
    r,
    { trama: 0.1 },
  );
  for (const q of [-12, 0, 9])
    s.trazo(
      [
        [X + q - 3, y - h * 0.62],
        [X + q + 1, y - h * 0.66],
      ],
      [1.2, 1.2],
      r,
      { luz: 0.4, sombra: 0 },
    );
  s.trazo(
    [
      [X + 8, y - 2 - u * 5],
      [X + 26, y - 6 - u * 3],
    ],
    (v) => (v > 0.9 ? 2 : 3),
    ACERO,
    { luz: 0.1 },
  );
  s.trazo(
    [
      [X + 9, y - 6 - u * 5],
      [X + 7.4, y + 0.4 - u * 5],
    ],
    [2, 2],
    ORO,
  );
  for (let i = 0; i < 3; i++)
    s.trazo(
      curva(
        [X - 9 + i * 3, y - 2],
        [X - 9 + i * 3.4, y - 9 + i - u * 4],
        [X - 3 + i * 3, y - 5 - u * 2],
        5,
      ),
      [1.6, 1.3],
      HUESO,
      { luz: -0.06 },
    );
  calavera(
    s,
    girado([X - 14, y - 7 - u * 9], -0.5),
    5.4,
    u > 0.4 ? tinte(HUESO, r[2]!, 0.3) : HUESO,
    { boca: 0.4 },
  );
  for (const [x, yy] of [
    [2, 1.4],
    [-22, 1.6],
    [6, 2],
    [-4, 1.2],
  ] as const)
    s.masa([bulto(X + x, y - yy, 2, 1.4)], ORO, { luz: 0.05 });
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const cuboArt = porColor(3, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const HINCHA = m({ dx: -4, echa: -10, alto: 42, ancho: 32 });
  const VUELCA = m({ dx: 6, echa: 7, alto: 27, ancho: 42, saca: 19 });
  const DUELE = m({ dx: -4, echa: -7, alto: 32, ancho: 40 });
  const gotas = [GEL[k]![2]!, GEL[k]![3]!, GEL[k]![4]!];
  return arte(
    'alimana',
    `cubo${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            alto: 36 + Math.sin(t) * 1.4,
            ancho: 36 - Math.sin(t) * 1.2,
            echa: Math.sin(t - 0.8) * 1.6,
          }),
        ),
      ),
      windup: hacia(QUIETO, HINCHA, 4).map((p, i) => d({ ...p, t: i * 0.8 })),
      strike: [
        d(entre(HINCHA, VUELCA, 0.55)),
        con(VUELCA, (b) =>
          salta(b, [X0 + 46, suelo - 10], 0.4, gotas, { lejos: 20, alto: 18, n: 14, tam: 2 }),
        ),
        con(m({ t: 1.4, saca: 15, alto: 30 }, VUELCA), (b) =>
          salta(b, [X0 + 46, suelo - 10], 0.8, gotas, { lejos: 24, alto: 18, n: 12 }),
        ),
        d(entre(VUELCA, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map((p, i) =>
        con(
          { ...p, t: i * 2 },
          (b) =>
            i < 2 &&
            salta(b, [X0 + 16, suelo - 24], 0.3 + i * 0.35, gotas, {
              lejos: 20,
              alto: 14,
              n: 8,
              tam: 2,
            }),
        ),
      ),
      down: [
        d(DUELE),
        d(m({ alto: 25, ancho: 46, echa: 2 })),
        charco(k, 0.9),
        charco(k, 0.35),
        charco(k, 0),
      ],
    },
    { foot: X0, chest: 20, span: 30 },
  );
});
