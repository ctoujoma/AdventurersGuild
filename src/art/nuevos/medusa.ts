/**
 * La Medusa de los ahogados (marismas): una campana de gelatina que flota, con la calavera de su última
 * presa dentro. Se encoge y se enciende (el aviso); luego estira los tentáculos y suelta una descarga.
 * Al morir se desinfla y queda en el suelo, con la calavera en medio.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, girado, porColor, type Pt } from '../pinceles';
import { Talla, entre, hacia, posa } from '../talla';
import { polvo, rayo, salta } from '../efectos';
import { aEscala, PI, curva, ese, vuelta } from './comun';
import { calavera } from './partes';

const W = 116;
const H = 76;
const K = 0.9;
const X0 = 42;
const suelo = H - 2;
const GEL = [
  ['#141c48', '#26407c', '#3c74b0', '#64b0d8', '#a8e4f0', '#f0ffff'],
  ['#3c1040', '#701c68', '#ac3c90', '#e070b4', '#ffb0d8', '#fff0fa'],
  ['#14301c', '#245c30', '#3c9448', '#78c860', '#c0f090', '#f8ffd8'],
] as const;
const DENTRO = [
  ['#3c74b0', '#8cccec', '#dcf8ff', '#ffffff'],
  ['#ac3c90', '#f09cd0', '#ffe0f2', '#ffffff'],
  ['#3c9448', '#a4e078', '#e8ffc0', '#ffffff'],
] as const;
const CHISPA = [
  ['#2c50c8', '#70c0ff', '#e0f8ff', '#ffffff'],
  ['#b02890', '#ff80d0', '#ffe0f4', '#ffffff'],
  ['#48a020', '#b8f048', '#f8ffc0', '#ffffff'],
] as const;

interface Pose {
  t: number;
  dx: number;
  alto: number;
  torso: number;
  /** La campana: 1, encogida; -1, abierta. */
  late: number;
  brilla: number;
  /** Los tentáculos: cuánto se estiran y hacia dónde los lleva (px). */
  largo: number;
  tira: number;
  ojo: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 0,
  torso: 0,
  late: 0,
  brilla: 0,
  largo: 1,
  tira: 0,
  ojo: 1,
};

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const r = GEL[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 42 - p.alto];
  const g = girado(P, p.torso);
  const rx = 17 * (1 - p.late * 0.16);
  const ry = 15 * (1 + p.late * 0.14);

  /** Un tentáculo que nace en `u` (-1 a 1, a lo ancho) y mide `l`. */
  const hilo = (u: number, l: number, gr: number, luz: number, rizo = 1) => {
    const o = g(u * rx * 0.86, 3);
    const n = l * p.largo;
    const f = p.t + u * 2.6;
    const z: Pt = [o[0] + u * 4 + p.tira + Math.sin(f) * 3, o[1] + n];
    s.trazo(
      ese(
        o,
        [o[0] + Math.sin(f + 1) * 4 * rizo, o[1] + n * 0.34],
        [z[0] - Math.sin(f) * 7 * rizo, o[1] + n * 0.66],
        z,
        14,
      ),
      (v) => gr * (1 - v) ** 0.5 * (1 + 0.22 * Math.sin(v * 24 - p.t * 2)) + 0.8,
      r,
      { luz, sombra: 0.5 },
    );
    if (p.brilla > 0.5)
      for (const v of [0.35, 0.7, 1])
        s.punto(o[0] + (z[0] - o[0]) * v, o[1] + n * v, CHISPA[k]![2]);
  };
  for (const [u, l] of [
    [-0.9, 21],
    [-0.45, 26],
    [0.15, 27],
    [0.62, 25],
    [0.95, 20],
  ] as const)
    hilo(u, l, 1.5, -0.14);
  for (const [u, l] of [
    [-0.34, 27],
    [0.3, 29],
    [-0.02, 31],
  ] as const)
    hilo(u, l, 4.6, 0.02, 1.3);

  // La campana: abierta por abajo, con el borde en ondas.
  const campana = (x: number, y: number): readonly [number, number] => {
    const [dx, dy] = [x + 0.5 - P[0], y + 0.5 - P[1]];
    const [c, q] = [Math.cos(p.torso), Math.sin(p.torso)];
    return [(dx * c + dy * q) / rx, (-dx * q + dy * c) / ry];
  };
  s.forma(
    [P[0] - 24, P[1] - 24, P[0] + 24, P[1] + 14],
    r,
    (x, y) => {
      const [u, v] = campana(x, y);
      const borde = 0.3 + 0.13 * Math.cos(Math.asin(Math.max(-1, Math.min(1, u))) * 9);
      if (v > borde || (v < 0 ? Math.hypot(u, v) > 1 : Math.abs(u) > 1)) return undefined;
      // Por dentro clarea; los nervios bajan de lo alto.
      const nervio = Math.abs(Math.sin(Math.asin(Math.max(-1, Math.min(1, u))) * 4.5)) < 0.16;
      const d = Math.hypot(u * 0.9 + 0.1, v + 0.3);
      return (
        0.5 -
        u * 0.2 -
        v * 0.16 +
        (d > 0.82 ? 0.12 : 0) +
        p.brilla * 0.3 * Math.max(0, 1 - d) -
        (nervio && v > -0.6 ? 0.12 : 0) -
        (v > borde - 0.14 ? -0.16 : v > borde - 0.3 ? 0.1 : 0)
      );
    },
    { trama: 0.35 },
  );
  // La calavera, flotando dentro.
  const o = g(Math.sin(p.t) * 0.8 + 1, -3.4 + Math.cos(p.t) * 0.6);
  s.sombra(o[0] + 1, o[1] + 2, 12, 11, 0.3 - p.brilla * 0.2);
  calavera(s, girado(o, p.torso + Math.sin(p.t) * 0.08), 7.4, DENTRO[k]!, {
    boca: 0.3 + p.brilla * 0.7,
    luz: 0.02 + p.brilla * 0.16,
    hueco: [r[0], r[0], r[1], r[1]],
  });
  if (p.ojo > 0.5 && p.brilla > 0.4) s.punto(o[0] + 2.6, o[1] + 1.4, '#ffffff');
  // El brillo de la gelatina.
  s.trazo(
    curva(g(-rx * 0.72, -ry * 0.3), g(-rx * 0.56, -ry * 0.82), g(-rx * 0.06, -ry * 0.86), 6),
    (u) => 2.6 * Math.sin(PI * (0.15 + u * 0.75)),
    r,
    { luz: 0.42, sombra: 0, trama: 0.1 },
  );
  s.punto(...g(rx * 0.5, -ry * 0.62), r[5]).punto(...g(rx * 0.58, -ry * 0.5), r[5]);
  return s;
}

/** Desinflada en el suelo; `u`, de 0 a 1, lo plana que está. */
function charco(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const r = GEL[k]!;
  const y = suelo;
  const X = X0;
  for (const [x, l, a] of [
    [-12, -15, 0],
    [12, 16, 2],
    [-8, -9, 4],
    [9, 10, 1],
  ] as const)
    s.trazo(
      ese(
        [X + x, y - 2],
        [X + x + l * 0.4, y - 4],
        [X + x + l * 0.7, y + 1],
        [X + x + l, y - 1 - (a % 3)],
        9,
      ),
      [3, 1],
      r,
      { luz: -0.06 },
    );
  const alto = 11 - u * 5;
  s.masa(
    [
      bulto(X, y - alto * 0.4, 17 + u * 3, alto),
      bulto(X - 9, y - 2, 9, 3.4),
      bulto(X + 9, y - 2, 9, 3.2),
    ],
    r,
    {
      luz: 0.02,
    },
  );
  s.sombra(X + 2, y - 5, 13, 8, 0.34);
  calavera(s, girado([X + 2, y - alto * 0.4 - 4], 0.34), 6.6, DENTRO[k]!, {
    boca: 0.6,
    luz: 0.1,
    hueco: [r[0], r[0], r[1], r[1]],
  });
  s.trazo(
    curva([X - 12, y - alto * 0.8], [X - 7, y - alto * 1.25], [X - 2, y - alto * 1.28], 5),
    [1.6, 1.4],
    r,
    {
      luz: 0.42,
      sombra: 0,
    },
  );
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const medusaArt = porColor(3, (k) => {
  const c = CHISPA[k]!;
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const ENCOGE = m({ dx: -5, alto: 6, torso: -0.16, late: 1, brilla: 1, largo: 0.74, tira: -5 });
  const DESCARGA = m({ dx: 6, alto: -2, torso: 0.26, late: -1, brilla: 1, largo: 1.06, tira: 13 });
  const DUELE = m({ dx: -6, alto: 1, torso: -0.34, late: 0.4, largo: 0.9, tira: 6, ojo: 0 });
  const rayos = (b: PixelBuffer, i: number, f = 1) => {
    for (const [x, x1, y1] of [
      [12, 46, 3],
      [20, 60, 12],
      [6, 30, 1],
    ] as const)
      if (f === 1 || (x + i) % 3)
        rayo(b, [X0 + x + 12, suelo - 24 + x * 0.3], [X0 + x1 + 2, suelo - y1], c, i * 5 + x, 6);
    salta(b, [X0 + 48, suelo - 3], 0.3 + i * 0.25, c, { lejos: 22, alto: 16, n: 12 });
  };
  return arte(
    'bestia',
    `medusa${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            alto: Math.sin(t) * 2.4,
            late: Math.sin(t + 0.9) * 0.5,
            largo: 1 - Math.sin(t + 0.9) * 0.05,
          }),
        ),
      ),
      windup: hacia(QUIETO, ENCOGE, 4).map((p, i) =>
        con({ ...p, t: i * 0.8 }, (b) => {
          if (i > 1)
            for (const x of [-10, 2, 10])
              rayo(
                b,
                [X0 + p.dx + x, suelo - 30 - p.alto],
                [X0 + p.dx + x - 4, suelo - 14 - p.alto],
                c,
                i * 3 + x,
                4,
              );
        }),
      ),
      strike: [
        con(entre(ENCOGE, DESCARGA, 0.7), (b) => rayos(b, 0, 0)),
        con(DESCARGA, (b) => rayos(b, 1)),
        con(m({ t: 1 }, DESCARGA), (b) => rayos(b, 2)),
        con(entre(DESCARGA, QUIETO, 0.5), (b) =>
          salta(b, [X0 + 48, suelo - 3], 0.8, c, { lejos: 24, alto: 18, n: 12 }),
        ),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(m({ dx: -2, alto: -8, torso: 0.3, late: -0.6, largo: 0.7, tira: -4 }, DUELE)),
        con(m({ dx: 0, alto: -20, torso: 0.1, late: -1.1, largo: 0.44, tira: 0 }, DUELE), (b) =>
          salta(b, [X0, suelo - 4], 0.2, GEL[k]!, { lejos: 28, alto: 16, n: 14, tam: 2 }),
        ),
        (() => {
          const b = charco(k, 0);
          salta(b, [X0, suelo - 4], 0.6, GEL[k]!, { lejos: 34, alto: 20, n: 14, tam: 2 });
          return b;
        })(),
        (() => {
          const b = charco(k, 0.6);
          polvo(b, X0, suelo, 0.7, 30, c, { n: 5, r: 3 });
          return b;
        })(),
        charco(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 40, span: 30, vuela: 8 }),
  );
});
