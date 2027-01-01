/**
 * La Cocatriz (sierra): mitad gallo, mitad serpiente, con alas de murciélago. Yergue el cuello, abre
 * las alas y se le encienden los ojos (el aviso); luego chilla y levanta un soplo de polvo de piedra.
 * Al morir da un aletazo, se vence de lado y suelta unas plumas.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, girado, mezcla, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, escamas, hacia, junta, posa, serpentina } from '../talla';
import { polvo, rafaga, rayas, salta } from '../efectos';
import { aEscala, PI, aparta, curva, ese, vuelta } from './comun';
import { alaPiel, garras } from './partes';

const W = 138;
const H = 76;
const K = 0.82;
const X0 = 60;
const suelo = H - 2;
const PLUMA = [
  ['#2a0c10', '#561a16', '#8c321c', '#c45a28', '#ec9440', '#ffd088'],
  ['#0c1020', '#1c2440', '#324068', '#506694', '#7c98c0', '#b8d0e4'],
] as const;
const COLA = [
  ['#0c2018', '#1c4430', '#347048', '#5ca05c', '#98cc7c', '#d8f0b0'],
  ['#1c0c28', '#3c1c50', '#643480', '#9054ac', '#bc84d0', '#e8c4ec'],
] as const;
const MEMB = [
  ['#1c1420', '#48242c', '#84403a', '#bc6c4c'],
  ['#140c20', '#34204c', '#5c3c7c', '#8c64a8'],
] as const;
const ORO = [
  ['#6a3410', '#b06a1c', '#e8ac3c', '#ffe48c'],
  ['#283c5c', '#5c84a8', '#a0c8dc', '#ecfcff'],
] as const;
const C = {
  cresta: ['#4c0a14', '#8c1420', '#cc2c2c', '#f4604c', '#ffa888'],
  pico: ['#5c3c10', '#a87418', '#e8b438', '#fff08c'],
  pata: ['#4a3010', '#8a6420', '#c89a38', '#f0d070'],
  boca: ['#2a0812', '#7c1c28', '#c04850'],
} as const;
const OJO = ['#d88c18', '#ffd850', '#fffbc8'];
const PIEDRA = ['#55514e', '#8c867c', '#c4beac', '#f4f0dc'];
const MIRA = ['#508c14', '#b4f02c', '#f4ffb0', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  alto: number;
  torso: number;
  cab: readonly [number, number, number];
  /** El ala: 0, recogida; 1, abierta en alto. */
  ala: number;
  boca: number;
  ojo: number;
  brilla: number;
  paso: number;
  anda: number;
  cola: Pt;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 0,
  torso: 0,
  cab: [0, 0, 0],
  ala: 0.1,
  boca: 0.05,
  ojo: 1,
  brilla: 0,
  paso: 0,
  anda: 0,
  cola: [0, 0],
};

/** La cabeza de gallo; `gh` lleva cada punto a su sitio. */
function cabeza(
  s: Talla,
  gh: (x: number, y: number) => Pt,
  a: number,
  k: number,
  p: Pick<Pose, 'boca' | 'ojo' | 'brilla'>,
): void {
  const r = PLUMA[k]!;
  s.masa(
    [
      bulto(...gh(-3.6, -4.6), 2.4, 3),
      bulto(...gh(-0.8, -6.8), 2.6, 3.8),
      bulto(...gh(2.4, -6.2), 2.3, 3.2),
      bulto(...gh(4.6, -4), 1.9, 2),
      bulto(...gh(0.6, -3.6), 4, 2),
    ],
    C.cresta,
    { luz: 0.06 },
  );
  const gj = girado(gh(3, 2), a + p.boca * 0.75);
  if (p.boca > 0.2)
    s.tela([gh(3, 0), gh(9.6, 1), gj(5.6, 0), gj(0, 1)], C.boca, 0.5, { sombra: 0 });
  s.trazo(curva(gj(0, 0), gj(3.4, 1.4), gj(6.4, 0), 5), [3.2, 0.8], C.pico, { luz: -0.14 });
  s.masa([bulto(...gh(0, 0), 5.6, 5), bulto(...gh(3, 0.6), 3.8, 3.5)], r, { luz: 0.1 });
  s.trazo(
    curva(gh(4, -0.8), gh(10.4, -2.4), gh(11.6, 3.2), 7),
    (u) => 4.8 * (1 - u) ** 0.6 + 0.8,
    C.pico,
    { luz: 0.04 },
  );
  s.masa([bulto(...gj(1.4, 3.6), 1.9, 3.1)], C.cresta, { luz: -0.02 });
  if (p.ojo > 0.5) {
    s.masa([bulto(...gh(0.4, -1), 3.3, 3)], [r[0], r[1]], { sombra: 0 });
    s.masa([bulto(...gh(0.6, -1), 2.3, 2.1)], p.brilla > 0.5 ? MIRA : OJO, {
      luz: 0.3 + p.brilla * 0.3,
      sombra: 0,
    });
    if (p.brilla < 0.5) s.punto(...gh(1, -1.6), '#14060a').punto(...gh(1, -0.6), '#14060a');
  } else s.trazo([gh(-1.4, -0.6), gh(2, -0.8)], [1.3, 1.3], [r[0]], { sombra: 0 });
}

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const r = PLUMA[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 22 - p.alto];
  const g = girado(P, p.torso);
  const plumas = escamas(3.6, 0.15, P);

  const ala = (dx: number, luz: number) => {
    const f = p.ala;
    const h = g(-1 + dx, -6);
    alaPiel(
      s,
      h,
      [h[0] - 9 - f * 2, h[1] - 5 - f * 9],
      [h[0] - 13 - f * 5, h[1] - 10 - f * 17],
      [
        [h[0] - 31 + f * 2, h[1] - 7 - f * 20],
        [h[0] - 30, h[1] + 4 - f * 13],
        [h[0] - 20, h[1] + 9 - f * 8],
      ],
      g(-6 + dx, 2),
      r,
      MEMB[k]!,
      luz,
      3.8,
    );
  };
  const pata = (i: number, luz: number) => {
    const w = p.paso + i * PI;
    const a = g(i ? 4.6 : 0, 5);
    const z: Pt = [
      X + (i ? 9 : 2) + Math.cos(w) * 5 * p.anda,
      suelo - 1.2 - Math.max(0, Math.sin(w)) * 4 * p.anda,
    ];
    const t: Pt = [z[0] - 5, mezcla(a[1], z[1], 0.5) + 1.4];
    s.trazo([t, z], [3, 2.4], C.pata, { luz });
    s.trazo([z, [z[0] - 4, z[1] + 0.6]], [2, 0.8], C.pata, { luz });
    garras(s, z, 0.02, 6.4, C.pata, { n: 3, abre: 0.5, g: 2.4, luz: luz + 0.08, gancho: 0.2 });
    s.masa([bulto(a[0], a[1], 5.6, 5.4), ...tramo(a, t, 5.2, 2.1)], r, {
      luz,
      tex: plumas,
      une: junta([a[0], a[1] - 2], 6),
    });
  };

  // La cola de serpiente, que se arrastra y se levanta en punta de flecha.
  const c0 = g(-9, 1);
  const z0: Pt = [X - 43 + p.cola[0], P[1] - 4 + p.cola[1] + Math.sin(p.t) * 2];
  const cola = ese(c0, [c0[0] - 12, c0[1] + 17], [z0[0] + 2, suelo + 9], z0, 20);
  const gordo = (u: number) => 6.4 * (1 - u) ** 0.8 + 1.5;
  const pua = aparta(cola, (u) => gordo(u) * 0.8);
  const fuera = aparta(cola, (u) => gordo(u) + 3);
  for (let i = 3; i < 19; i += 2)
    s.trazo([pua[i]!, fuera[i + 1]!], [2.8, 0.7], C.cresta, { luz: -0.04, sombra: 0.5 });
  const [q0, q1] = [cola[18]!, cola[20]!];
  const an = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]);
  const gq = girado(q1, an);
  s.tela([gq(-2, 0), gq(-4, -5), gq(8, 0), gq(-4, 5)], C.cresta, (_, y) =>
    y < q1[1] ? 0.72 : 0.42,
  );
  s.masa(serpentina(cola, gordo), COLA[k]!, { tex: escamas(3, 0.16, c0) });

  ala(4, -0.18);
  pata(1, -0.16);
  s.masa(
    [
      bulto(...g(-7, 0.6), 8, 7),
      bulto(...g(0, 0), 10, 8.6),
      bulto(...g(7, -4), 8.4, 8.6),
      bulto(...g(-11, -1), 5, 4.4),
    ],
    r,
    { tex: plumas, une: junta(c0, 6) },
  );
  pata(0, 0.02);

  // El cuello con la gorguera.
  const a = p.cab[2] + p.torso * 0.3;
  const gh = girado(g(14 + p.cab[0], -22 + p.cab[1]), a);
  const cuello = ese(g(6, -5), g(13, -9), gh(-7, 10), gh(-1, 2), 10);
  s.masa(serpentina(cuello, [7.8, 4.6]), r, { tex: plumas, luz: 0.03, une: junta(g(6, -4), 8) });
  for (let i = 1; i < 9; i++) {
    const [x, y] = cuello[i]!;
    const l = 9 - i * 0.5;
    for (const [d, w] of [
      [-4.6 + i * 0.2, 2.5],
      [0.6, 2.1],
    ] as const)
      s.trazo(
        curva(
          [x + d, y - 1],
          [x + d + Math.cos(w) * l * 0.6, y + Math.sin(w) * l * 0.6 - 1],
          [x + d + Math.cos(w - 0.3) * l, y + Math.sin(w - 0.3) * l],
          4,
        ),
        [3.4, 0.7],
        ORO[k]!,
        { luz: d < 0 ? 0.04 : -0.06 - (i % 2) * 0.08, sombra: 0.6 },
      );
  }
  cabeza(s, gh, a, k, p);
  ala(0, 0.03);
  return s;
}

function caida(k: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const r = PLUMA[k]!;
  const y = suelo;
  const X = X0 - 3;
  const plumas = escamas(3.6, 0.15, [X, y]);
  s.masa(
    serpentina(
      ese([X - 8, y - 6], [X - 20, y - 1], [X - 32, y - 11], [X - 45, y - 2], 16),
      (u) => 5.6 * (1 - u) ** 0.8 + 1.4,
    ),
    COLA[k]!,
    { tex: escamas(3, 0.16, [X, y]) },
  );
  for (const [x, l] of [
    [7, -0.16],
    [1, 0],
  ] as const) {
    const t: Pt = [X + x + 6, y - 15 + l * 10];
    s.masa([...tramo([X + x, y - 8], t, 5, 2.2)], r, { luz: l, tex: plumas });
    const z: Pt = [t[0] + 7, t[1] - 3];
    s.trazo([t, z], [2.8, 2.2], C.pata, { luz: l });
    garras(s, z, 0.5, 5.4, C.pata, { n: 3, abre: 0.6, g: 2.2, luz: l, gancho: 0.9 });
  }
  s.masa([bulto(X - 7, y - 7, 8, 7), bulto(X + 2, y - 8, 10, 8), bulto(X + 9, y - 7, 8, 7)], r, {
    tex: plumas,
  });
  const cuello = ese([X + 11, y - 7], [X + 20, y - 11], [X + 24, y - 3], [X + 31, y - 5], 8);
  s.masa(serpentina(cuello, [6.8, 4.4]), r, { tex: plumas, une: junta([X + 11, y - 7], 7) });
  for (let i = 1; i < 8; i++) {
    const [x, q] = cuello[i]!;
    s.trazo(
      [
        [x + 2, q - 2],
        [x - 4, q + 1],
        [x - 7, q + 3],
      ],
      [3.2, 0.7],
      ORO[k]!,
      {
        luz: -(i % 2) * 0.1,
        sombra: 0.6,
      },
    );
  }
  cabeza(s, girado([X + 34, y - 6], 0.16), 0.16, k, { boca: 0.5, ojo: 0, brilla: 0 });
  alaPiel(
    s,
    [X + 3, y - 10],
    [X - 5, y - 17],
    [X - 13, y - 15],
    [
      [X - 34, y - 9],
      [X - 30, y - 1],
      [X - 17, y],
    ],
    [X - 2, y - 2],
    r,
    MEMB[k]!,
    0.04,
    3.8,
  );
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const cocatrizArt = porColor(2, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const ALZA = m({
    dx: -5,
    alto: 2,
    torso: -0.2,
    cab: [-3, -2, -0.14],
    ala: 1,
    brilla: 1,
    cola: [3, -8],
  });
  const CHILLA = m({
    dx: 4,
    alto: -1,
    torso: 0.14,
    cab: [5, 3, 0.06],
    ala: 0.65,
    boca: 1,
    brilla: 1,
    cola: [-3, 4],
  });
  const DUELE = m({
    dx: -6,
    alto: 1,
    torso: -0.3,
    cab: [-4, 2, -0.4],
    ala: 0.7,
    boca: 0.9,
    ojo: 0,
  });
  const plumas = (b: PixelBuffer, u: number) =>
    salta(b, [X0 - 4, suelo - 26], u, ORO[k]!, { lejos: 30, alto: 18, n: 12, tam: 2, cae: 30 });
  return arte(
    'bestia',
    `cocatriz${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            alto: 0.3 + Math.sin(t) * 0.7,
            cab: [Math.max(0, Math.sin(t * 2)) * 1.6, 0, Math.sin(t * 2) * 0.05],
            ala: 0.1 + Math.sin(t) * 0.05,
          }),
        ),
      ),
      windup: hacia(QUIETO, ALZA, 4).map((p, i) => d({ ...p, t: i, brilla: i > 1 ? 1 : 0 })),
      strike: [
        con(entre(ALZA, CHILLA, 0.6), (b) => rayas(b, X0 + 14, 14, 40, 14, MIRA, 2, 4)),
        ...[0.4, 0.75, 1].map((u, i) =>
          con(m({ t: i, dx: 4 - i }, CHILLA), (b) =>
            rafaga(b, [X0 + 31, suelo - 34], 0.3, 46, u, i * 1.6, PIEDRA, 0.34, 64),
          ),
        ),
        d(entre(CHILLA, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        con(m({ alto: 3, torso: -0.55, ala: 1, cola: [6, 4] }, DUELE), (b) => plumas(b, 0.3)),
        ...[0.55, 0.85].map((u) => {
          const b = caida(k);
          polvo(b, X0, suelo, u - 0.2, 44, PIEDRA, { n: 9 });
          plumas(b, u);
          return b;
        }),
        caida(k),
      ],
    },
    aEscala(K, { foot: X0, chest: 24, span: 34 }),
  );
});
