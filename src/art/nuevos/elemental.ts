/**
 * El Elemental (sierra): un torbellino con cabeza y dos zarpas, de fuego, de agua o de tormenta. Crece
 * y junta una bola por encima de la cabeza (el aviso), y la aplasta contra el suelo. Al morir se
 * deshace: queda un montón de brasas, un charco o una nubecilla.
 */
import type { PixelBuffer } from '../pixel';
import { arte, azar, bulto, girado, mezcla, porColor, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, posa } from '../talla';
import { ola, onda, orbe, polvo, rayo, salta } from '../efectos';
import { aEscala, PI, curva, vuelta } from './comun';
import { garras } from './partes';

const W = 128;
const H = 80;
const K = 0.84;
const X0 = 50;
const suelo = H - 2;
const MATERIA = [
  ['#54100a', '#9c280c', '#e05414', '#ff9a2c', '#ffdc6c', '#fffbd8'],
  ['#0c1e50', '#16408a', '#2870c4', '#54aaea', '#9cdcff', '#f0ffff'],
  ['#1a1a34', '#363a60', '#5c6692', '#909cc4', '#c8d4ec', '#ffffff'],
] as const;
const OJO = ['#fffbd8', '#f0ffff', '#fff48c'] as const;
const FONDO = ['#3a0a08', '#081440', '#10102a'] as const;
const CENIZA = ['#1c1618', '#3a3034', '#5e5254', '#8c7e7c'] as const;
const RAYO = ['#6a5cc8', '#b8a4ff', '#fff48c', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  alto: number;
  /** Lo grande que está (1, lo normal). */
  k: number;
  torso: number;
  cab: Pt;
  mc: Pt;
  ml: Pt;
  ojo: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 0,
  k: 1,
  torso: 0.06,
  cab: [0, 0],
  mc: [-9, 9],
  ml: [11, 5],
  ojo: 1,
};

function bicho(p: Pose, e: number): Talla {
  const s = new Talla(W, H, K);
  const r = MATERIA[e]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 24 - p.alto];
  const g = girado(P, p.torso);
  const MODO = p.k;
  const gira = p.t * 2;

  // El torbellino: ancho arriba, en punta abajo, con las bandas dando vueltas.
  const cima = g(0, -10);
  const fin = suelo - 1;
  const eje = (v: number) =>
    mezcla(cima[0], X + Math.sin(p.t) * 3, v ** 0.8) + Math.sin(p.t + v * 4.4) * 3 * v;
  const medio = (v: number) =>
    (13.4 * (1 - v) ** 0.95 + 2.6 + Math.sin(v * 16 - gira) * 1.5 * (1 - v * 0.5)) *
    MODO *
    Math.min(1, 0.62 + v * 5);
  const bandas = (u: number, v: number) => Math.sin(v * 16 + u * 1.7 - gira);
  const cuerpo = () =>
    s.forma(
      [X - 30, cima[1], X + 32, fin],
      r,
      (x, y) => {
        const v = (y + 0.5 - cima[1]) / (fin - cima[1]);
        if (v < 0 || v > 1) return undefined;
        const u = (x + 0.5 - eje(v)) / medio(v);
        if (Math.abs(u) > 1) return undefined;
        const b = bandas(u, v);
        return 0.48 - u * 0.2 + b * 0.19 + (b > 0.8 ? 0.18 : b < -0.86 ? -0.14 : 0);
      },
      { trama: 0.4 },
    );
  /** La zarpa: un chorro que sale del torbellino y acaba en tres garras. */
  const zarpa = (h: Pt, q: Pt, luz: number) => {
    const z: Pt = [h[0] + q[0] * MODO, h[1] + q[1] * MODO];
    const d = h[0] > P[0] ? 1 : -1;
    const c: Pt = [mezcla(h[0], z[0], 0.45) + d * 5, mezcla(h[1], z[1], 0.3) + (q[1] > 0 ? -4 : 5)];
    const a = Math.atan2(z[1] - c[1], z[0] - c[0]);
    const chorro = curva(h, c, z, 12);
    s.trazo(chorro, (u) => (5.4 - 5 * u + 9 * u * u) * MODO, r, {
      luz,
      une: junta(h, 5),
      tex: (x, y) => Math.sin((x - z[0]) * 0.8 + (y - z[1]) * 0.8 - gira) * 0.1,
    });
    garras(s, [z[0] - Math.cos(a) * 1.5, z[1] - Math.sin(a) * 1.5], a + 0.1, 14 * MODO, r, {
      n: 3,
      abre: 0.62,
      g: 5.4,
      luz: luz + 0.24,
      gancho: 0.5,
    });
  };
  /** Las llamas que le salen por los lados. */
  const arde = (v: number, lado: number, alto: number) =>
    s.llama(
      eje(v) + lado * medio(v) * 0.92,
      cima[1] + v * (fin - cima[1]) + 3,
      alto * MODO * (0.85 + 0.25 * Math.sin(p.t * 3 + v * 20 + lado)),
      p.t * 2 + v * 9 + lado,
      r.slice(1),
    );

  zarpa(g(9, -6), p.ml, -0.16);
  cuerpo();
  s.masa([bulto(...g(0, -9), 13 * MODO, 5.4 * MODO), bulto(...g(-7, -8), 7 * MODO, 5 * MODO)], r, {
    luz: 0.08,
    une: junta(g(0, -4), 15),
    tex: (x, y) => Math.sin((y - P[1]) * 0.9 + (x - P[0]) * 0.2 - gira) * 0.08,
  });
  if (e === 0)
    for (const [v, l, a] of [
      [0.1, -1, 13],
      [0.3, -1, 10],
      [0.55, -1, 8],
      [0.14, 1, 11],
      [0.42, 1, 8],
    ] as const)
      arde(v, l, a);

  // La cabeza, hundida entre los hombros, con su remate: llamas, una ola o una nube.
  const gh = girado(g(3 + p.cab[0], -18 * MODO + p.cab[1]), p.torso * 0.5);
  if (e === 1) {
    for (const [d, l] of [
      [4, -0.1],
      [-1, 0.06],
    ] as const)
      s.trazo(
        curva(
          gh(d, -2),
          gh(d - 11, -17 + Math.sin(p.t) * 1.4),
          gh(d - 16, -4 + Math.sin(p.t) * 1.4),
          10,
        ),
        (u) => 8.4 * (1 - u) ** 0.7 + 1,
        r,
        { luz: l },
      );
    // La espuma del borde.
    for (const x of [-12, -6, 0, 6, 12]) {
      const q = g(x, -13 + Math.sin(p.t * 2 + x) * 0.8);
      s.masa([bulto(q[0], q[1], 2.6, 2.2)], r, { luz: 0.34, sombra: 0.4 });
    }
  } else if (e === 2)
    s.masa(
      [
        bulto(...g(-13, -11), 6, 4.6),
        bulto(...g(-6, -14 + Math.sin(p.t) * 0.7), 6, 4.8),
        bulto(...gh(-5, -6), 5, 4.4),
        bulto(...gh(1, -8 - Math.sin(p.t) * 0.7), 5.4, 4.6),
        bulto(...gh(6, -5), 4, 3.6),
        bulto(...g(11, -13), 5.4, 4.4),
      ],
      r,
      { luz: 0.16 },
    );
  s.masa(
    [bulto(...gh(0, 0), 7 * MODO, 6 * MODO), bulto(...gh(2.6, 2.4), 5 * MODO, 4.2 * MODO)],
    r,
    {
      luz: 0.04,
      une: junta(g(1, -12), 7),
    },
  );
  // La cara: dos cuencas encendidas y una boca de sierra.
  for (const [x, w] of [
    [0, 3.2],
    [6, 2.3],
  ] as const) {
    s.tela(
      [gh(x - w, -3), gh(x + w * 0.9, -1), gh(x + w * 0.5, 1.8), gh(x - w * 0.6, 1.2)],
      [FONDO[e]!],
      0.5,
      { sombra: 0 },
    );
    if (p.ojo > 0.5)
      s.punto(...gh(x - 0.6, -0.4), OJO[e]!)
        .punto(...gh(x + 0.4, 0), OJO[e]!)
        .punto(...gh(x + 1.4, 0.2), OJO[e]!);
  }
  s.trazo(
    [gh(-1, 4.8), gh(0.8, 3.8), gh(2.4, 5.2), gh(4.2, 3.8), gh(6.4, 4.8)],
    [1.5, 1.2],
    [FONDO[e]!],
    { sombra: 0 },
  );
  if (e === 0)
    for (let i = 0; i < 7; i++) {
      const v = Math.sin((i / 6) * PI);
      const [x, y] = gh(-6 + i * 1.9, -3 - v * 2.6);
      s.llama(
        x,
        y + 2,
        (7 + v * 6) * MODO * (0.85 + 0.2 * Math.sin(p.t * 3 + i * 2)),
        p.t * 2 + i,
        r.slice(1),
      );
    }
  zarpa(g(-10, -6), p.mc, 0.05);

  // Lo que le da vueltas alrededor.
  for (let i = 0; i < 6; i++) {
    const a = gira * 0.5 + i * 1.05;
    const y = suelo - 4 - i * 4;
    const x = X + Math.cos(a) * (11 + i * 1.6) * MODO;
    if (Math.sin(a) < -0.2) continue;
    const c = e === 2 && i % 2 ? RAYO[2]! : r[5];
    s.punto(x, y, c).punto(x + 1, y, r[4]);
    if (e === 1) s.punto(x, y - 1, r[4]).punto(x + 1, y - 1, r[3]);
  }
  return s;
}

/** Lo que queda de él: `u`, de 0 (recién caído) a 1. */
function restos(e: number, t: number, u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const r = MATERIA[e]!;
  const y = suelo;
  const X = X0 + 2;
  if (e === 0) {
    s.masa(
      [bulto(X, y - 3, 15, 5), bulto(X - 8, y - 2, 9, 3.6), bulto(X + 9, y - 2, 8, 3.4)],
      CENIZA,
      {
        tex: (x, yy) =>
          azar(Math.floor(x / 2) * 7 + Math.floor(yy / 2) * 13) > 0.7 ? 0.16 : -0.05,
      },
    );
    for (let i = 0; i < 9; i++) {
      const x = X - 13 + i * 3.2;
      const yy = y - 2 - azar(i * 3) * 4;
      if (Math.sin(t + i * 1.7) > u - 0.6) s.punto(x, yy, r[3]).punto(x + 1, yy, r[4]);
    }
    if (u < 0.8) for (const x of [-5, 3]) s.llama(X + x, y - 5, 8 * (1 - u), t + x, r.slice(1));
  } else if (e === 1) {
    s.masa(
      [bulto(X, y - 1.4, 21, 3), bulto(X - 11, y - 1, 10, 2.2), bulto(X + 13, y - 1, 9, 2)],
      r,
      {
        luz: 0.06,
        tex: (x) => (Math.sin(x * 0.5 + t) > 0.7 ? 0.2 : 0),
      },
    );
    if (u < 0.8)
      s.masa([bulto(X - 3, y - 3.4, 6, 4 * (1 - u) + 1)], r, {
        luz: 0.1,
        une: junta([X - 3, y - 2], 6),
      });
  } else {
    s.masa(
      [
        bulto(X - 9, y - 3.4, 8 - u * 2, 4),
        bulto(X, y - 5.4, 9 - u * 2, 5.4),
        bulto(X + 9, y - 3.4, 7.4 - u * 2, 3.8),
      ],
      r,
      { luz: 0.02 },
    );
  }
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const elementalArt = porColor(3, (e) => {
  const r = MATERIA[e]!;
  const { m, d, con } = posa<Pose>((p) => bicho(p, e), QUIETO);
  const JUNTA = m({
    dx: -4,
    alto: 3,
    k: 1.12,
    torso: -0.14,
    cab: [-1, 0],
    mc: [-5, -17],
    ml: [4, -18],
  });
  const APLASTA = m({
    dx: 7,
    alto: -3,
    torso: 0.46,
    cab: [3, 4],
    mc: [24, 9],
    ml: [16, 7],
  });
  const DUELE = m({
    dx: -6,
    k: 0.94,
    torso: -0.28,
    cab: [-2, 2],
    mc: [-4, 9],
    ml: [12, 9],
    ojo: 0,
  });
  const revienta = (b: PixelBuffer, u: number, t: number) => {
    const x = X0 + 42;
    if (e === 0) {
      onda(b, x, suelo, u, 34, r.slice(1), [-1, 1], 12);
      const fuego = new Talla(W, H, K);
      for (const [d, a] of [
        [-15, 14],
        [-8, 22],
        [1, 30],
        [10, 21],
        [17, 13],
      ] as const)
        fuego.llama(
          x + d,
          suelo + 1,
          a * Math.sin(PI * Math.min(0.95, u + 0.25)),
          t + d,
          r.slice(1),
        );
      b.blit(fuego.revela(false), 0, 0);
      salta(b, [x, suelo - 8], u, r.slice(1), { lejos: 26, alto: 34, n: 18, tam: 2 });
    } else if (e === 1) ola(b, x - 8 + u * 26, suelo, 26 * (1 - u * 0.5), 26, t, r.slice(1), u);
    else {
      rayo(b, [x - 6, suelo - 64 + u * 10], [x + 4, suelo - 1], RAYO, t);
      onda(b, x, suelo, u, 26, RAYO, [-1, 1], 8);
    }
  };
  return arte(
    'muerto',
    `elemental${e}`,
    {
      idle: vuelta(8, (t) =>
        d(
          m({
            t,
            alto: 0.6 + Math.sin(t) * 1.4,
            mc: [-9, 9 + Math.sin(t - 0.6) * 1.6],
            ml: [11, 5 + Math.sin(t - 0.9) * 1.6],
          }),
        ),
      ),
      windup: hacia(QUIETO, JUNTA, 4).map((p, i) =>
        con({ ...p, t: i * 1.1 }, (b) =>
          orbe(
            b,
            [X0 + 1 - i * 0.6, suelo - 57 - i * 1.4],
            2.4 + i * 1.7,
            i,
            e === 2 ? RAYO : r.slice(1),
          ),
        ),
      ),
      strike: [
        con(entre(JUNTA, APLASTA, 0.55), (b) =>
          orbe(b, [X0 + 30, suelo - 42], 7.4, 1, e === 2 ? RAYO : r.slice(1)),
        ),
        con(APLASTA, (b) => revienta(b, 0.2, 1)),
        con(m({ t: 1 }, APLASTA), (b) => revienta(b, 0.55, 2)),
        con(entre(APLASTA, QUIETO, 0.5), (b) => revienta(b, 0.85, 3)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(m({ dx: -2, alto: -5, k: 0.86, torso: 0.1, mc: [-11, 10], ml: [11, 11] }, DUELE)),
        con(m({ dx: 0, alto: -12, k: 0.66, torso: 0.2, mc: [-12, 9], ml: [12, 9] }, DUELE), (b) =>
          e === 0
            ? polvo(b, X0, suelo, 0.3, 26, CENIZA, { n: 8 })
            : salta(b, [X0, suelo - 10], 0.3, r, { n: 12 }),
        ),
        restos(e, 0, 0.2),
        restos(e, 1.4, 0.6),
        restos(e, 2.6, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 32, span: 30 }),
  );
});
