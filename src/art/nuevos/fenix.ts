/**
 * El Fénix, guardián de la sierra: alas abiertas, cuello en ese, cresta encendida y una cola larga de
 * plumas con ojo. Tres ataques: la llamarada (por el pico), el picado (sube, pliega las alas y cae como
 * un cometa) y la lluvia de plumas (bate las alas y caen ardiendo). Al morir arde del todo: en las
 * cenizas queda un huevo, todavía tibio.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, girado, mezcla, otro, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, escamas, hacia, junta, posa, serpentina } from '../talla';
import { chorro, onda, polvo, rayas, salta } from '../efectos';
import { PI, aEscala, curva, ese, vuelta } from './comun';
import { alaPluma, garras } from './partes';

const W = 232;
const H = 140;
const K = 0.76;
const X0 = 92;
const suelo = H - 2;
const C = {
  pluma: ['#3c0814', '#7c1418', '#b8301a', '#e8641c', '#ffa830', '#ffe078'],
  cober: ['#5c1410', '#a82c18', '#e4601c', '#ffa02c', '#ffd868', '#fffbd0'],
  cuerpo: ['#5c1410', '#a43018', '#dc5c1c', '#f89428', '#ffcc50', '#fff0a8'],
  pecho: ['#a43018', '#e87820', '#ffb43c', '#ffdc74', '#fff8cc'],
  cola: ['#4c0c1c', '#8c1c24', '#cc3c20', '#f47c24', '#ffbc40', '#fff0a0'],
  ojo: ['#0c4450', '#148c8c', '#48d8b8', '#c8fff0'],
  pico: ['#40200c', '#8c5414', '#d89c2c', '#ffdc70', '#fffbe0'],
  una: ['#2c1810', '#6c4420', '#b88838', '#f4d888'],
  ceniza: ['#242028', '#443e46', '#6c646a', '#9c9494', '#ccc6c0'],
  huevo: ['#8c3410', '#d06c1c', '#f8ac3c', '#ffdc80', '#fffbe0'],
} as const;
const FUEGO = ['#a82408', '#f06c10', '#ffb830', '#fff088', '#ffffff'];
const HUMO = ['#3c363c', '#5c545a', '#847c80', '#aca4a4'];

interface Pose {
  t: number;
  dx: number;
  alto: number;
  torso: number;
  /** Las alas: 1, arriba; -1, abajo. */
  ala: number;
  /** Hacia dónde se abre la de allá: 1, al frente; -1, plegada hacia atrás. */
  lejos: number;
  cab: readonly [number, number, number];
  boca: number;
  arde: number;
  ojo: number;
  /** La cola, lo que se levanta. */
  cola: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 0,
  torso: -0.1,
  ala: 0.5,
  lejos: 1,
  cab: [0, 0, 0],
  boca: 0.1,
  arde: 0,
  ojo: 1,
  cola: 0,
};

function bicho(p: Pose): Talla {
  const s = new Talla(W, H, K);
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 46 - p.alto];
  const g = girado(P, p.torso);

  const ala = (cerca: boolean) => {
    const f = (p.ala + 1) / 2;
    const d = cerca ? -1 : p.lejos;
    const gh = girado(g(cerca ? -3 : 6, cerca ? -8 : -10), p.torso * 0.4);
    const en = (x0: number, y0: number, x1: number, y1: number) =>
      gh(d * mezcla(x0, x1, f), mezcla(y0, y1, f));
    const ang = (a0: number, a1: number) =>
      PI / 2 + (mezcla(a0, a1, f) - PI / 2) * d + p.torso * 0.4;
    const m = en(42, 12, 30, -28);
    alaPluma(
      s,
      gh(0, 0),
      en(19, 1, 15, -17),
      m,
      {
        n: 10,
        a0: ang(0.62, -1.05),
        a1: ang(1.9, 0.72),
        l0: 31,
        l1: 18,
        g: 6,
        luz: cerca ? 0.05 : -0.14,
      },
      C.pluma,
      C.cober,
    );
    // Las puntas, encendidas.
    for (let i = 0; i < 4; i++) {
      const u = i / 9;
      const a = mezcla(ang(0.62, -1.05), ang(1.9, 0.72), u);
      const o: Pt = [m[0] + (gh(0, 0)[0] - m[0]) * u, m[1] + (gh(0, 0)[1] - m[1]) * u];
      const l = 29 - i * 1.4;
      s.llama(
        o[0] + Math.cos(a) * l,
        o[1] + Math.sin(a) * l + 3,
        7 + ((i * 3 + Math.round(p.t * 2)) % 4),
        p.t * 2 + i,
        FUEGO,
      );
    }
  };

  // La cola: cuatro plumas largas con su ojo.
  const pluma = (i: number) => {
    const o = g(-6 + i * 1.6, 9);
    const v = Math.sin(p.t - i * 0.7) * 3;
    const z = g(-50 + i * 15, 33 + i * 3.4 - p.cola * (20 - i * 3) + v);
    const y = Math.min(z[1], suelo - 5);
    const c = ese(o, g(-16 + i * 3, 22), [z[0] + 14 - i * 2, y + 1], [z[0], y], 12);
    s.trazo(c, (u) => 3.4 + 3.4 * Math.sin(PI * Math.min(1, u * 0.9)), C.cola, {
      luz: (i % 2) * 0.08 - 0.06,
      tex: (x, yy) => (Math.sin(x * 1.1 - yy * 0.8) > 0.55 ? -0.12 : 0),
    });
    s.llama(z[0] - 3, y + 3, 9 + (i % 2) * 2, p.t * 2 + i * 2, FUEGO);
    s.masa([bulto(z[0], y, 5.2, 4.6, 0.3)], C.cober, { luz: 0.06, sombra: 0.6 });
    s.masa([bulto(z[0], y, 3, 2.7, 0.3)], C.ojo, { luz: 0.1, sombra: 0.3 });
    s.punto(z[0], y, '#08242c');
  };
  ala(false);
  for (const i of [3, 0, 2, 1]) pluma(i);

  // Las patas, encogidas.
  for (const [x, l] of [
    [7, -0.16],
    [0, 0.02],
  ] as const) {
    const a = g(x, 11);
    const z = g(x + 4, 21);
    s.masa([...tramo(a, [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2], 5, 3)], C.cuerpo, { luz: l });
    s.trazo([[(a[0] + z[0]) / 2, (a[1] + z[1]) / 2], z], [2.6, 2.2], C.pico, { luz: l });
    garras(s, z, 1.1 + p.torso, 7, C.una, {
      n: 3,
      abre: 0.56,
      g: 2.5,
      luz: l + 0.12,
      gancho: -0.5,
    });
  }

  // El cuerpo y el pecho.
  s.masa(
    [bulto(...g(0, 0), 11.4, 13, 0.3), bulto(...g(5, -7), 10.4, 10), bulto(...g(-5, 8), 8, 7)],
    C.cuerpo,
    { tex: escamas(4.6, 0.1, P) },
  );
  const a = p.cab[2] + p.torso * 0.4;
  const gh = girado(g(25 + p.cab[0], -29 + p.cab[1]), a);
  const cuello = ese(g(6, -9), g(19, -13), gh(-12, 9), gh(-2, 2), 14);
  s.masa(
    serpentina(cuello, (u) => 9 - u * 4.2),
    C.cuerpo,
    {
      luz: 0.04,
      tex: escamas(4, 0.1, P),
      une: junta(g(6, -9), 10),
    },
  );
  s.masa([bulto(...g(9, -5), 6, 9.4, 0.2)], C.pecho, {
    luz: 0.04,
    sombra: 0,
    tex: escamas(4.6, 0.12, P),
    une: junta(g(8, -5), 13),
  });

  // La cabeza: la cresta, el pico ganchudo y el ojo.
  for (const [x, y, q, l, k] of [
    [-3, -3, 3.2, 13, -0.08],
    [-2, -4.6, 3.6, 16, 0.06],
    [0.6, -5.4, 4.05, 13, 0.12],
  ] as const) {
    const o = gh(x, y);
    const A = q + a + Math.sin(p.t * 1.0 + l) * 0.08;
    const z: Pt = [o[0] + Math.cos(A) * l, o[1] + Math.sin(A) * l];
    s.trazo(
      curva(o, [o[0] + Math.cos(A - 0.5) * l * 0.6, o[1] + Math.sin(A - 0.5) * l * 0.6], z, 6),
      (u) => 2.4 + 1.8 * Math.sin(PI * u),
      C.cober,
      { luz: k },
    );
    s.llama(z[0], z[1] + 3, 7, p.t * 2 + l, FUEGO);
  }
  const gj = girado(gh(3, 2.4), a + 0.2 + p.boca * 0.6);
  if (p.boca > 0.2)
    s.tela(
      [gh(3, 0), gh(11, 1), gj(8, 0.6), gj(0, 1)],
      p.arde > 0.2 ? FUEGO : ['#3c0810', '#8c2018'],
      0.8,
      { sombra: 0 },
    );
  s.trazo([gj(0, 0.6), gj(8.4, 0.8)], [3.4, 1], C.pico, { luz: -0.14 });
  s.masa([bulto(...gh(0, 0), 7, 6.4), bulto(...gh(-3, 3), 5, 5)], C.cuerpo, { luz: 0.1 });
  s.masa([bulto(...gh(2.6, 2.6), 3.6, 2.6)], C.pecho, {
    luz: 0.1,
    sombra: 0,
    une: junta(gh(2, 2), 6),
  });
  s.trazo(curva(gh(4, -1), gh(13.4, -3), gh(13, 5), 8), (u) => 5.4 * (1 - u) ** 0.6 + 0.8, C.pico, {
    luz: 0.08,
  });
  if (p.ojo > 0.5) {
    s.masa([bulto(...gh(2.6, -1.4), 2.9, 2)], ['#3c0810'], { sombra: 0 });
    s.trazo([gh(1.8, -1.4), gh(4, -1)], [1.8, 1.6], C.ojo, { luz: 0.34, sombra: 0 });
    s.trazo([gh(-0.6, -4), gh(5.4, -2.8)], [1.6, 1.2], C.cuerpo, { luz: 0.3, sombra: 0.5 });
  } else s.trazo([gh(1, -1.2), gh(4.4, -0.8)], [1.3, 1.2], ['#3c0810'], { sombra: 0 });
  ala(true);
  if (p.arde > 0.3)
    for (const [x, y] of [
      [-10, -4],
      [-4, 10],
      [4, -14],
    ] as const) {
      const o = g(x, y);
      s.llama(o[0], o[1], 6 + p.arde * 6, p.t * 2 + x, FUEGO);
    }
  return s;
}

/** Ya en el suelo: se consume (`u`, de 0 a 1) y en las cenizas aparece el huevo. */
function cenizas(u: number, t: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const y = suelo;
  const X = X0;
  if (u < 0.3) {
    for (const d of [-1, 1])
      alaPluma(
        s,
        [X + d * 4, y - 9],
        [X + d * 20, y - 13],
        [X + d * 38, y - 7],
        {
          n: 9,
          a0: d > 0 ? 0.05 : PI - 0.05,
          a1: d > 0 ? 0.9 : PI - 0.9,
          l0: 18,
          l1: 8,
          g: 5,
          luz: -0.12,
        },
        C.pluma,
        C.cober,
      );
    s.masa([bulto(X, y - 9, 15, 9), bulto(X + 12, y - 7, 9, 6)], C.cuerpo, {
      tex: escamas(4.6, 0.1, [X, y]),
    });
  }
  s.masa(
    [
      bulto(X, y - 2, 20 + u * 9, 4 + u * 6),
      bulto(X - 17, y - 1, 13, 3.4),
      bulto(X + 17, y - 1, 13, 3),
    ],
    C.ceniza,
    {
      luz: -0.04,
      tex: (x, yy) => (Math.sin(x * 1.7 + yy * 2.3) * Math.sin(x * 0.6 - yy) > 0.6 ? 0.16 : 0),
    },
  );
  if (u > 0.5) {
    const o: Pt = [X + 2, y - 11 - (u - 0.5) * 3];
    s.masa([bulto(o[0], o[1], 7, 8.4, 0.16)], C.huevo, { luz: 0.1 });
    s.trazo(
      [
        [o[0] - 5, o[1] + 1],
        [o[0] - 2, o[1] - 1.4],
        [o[0] + 1, o[1] + 1.4],
        [o[0] + 5, o[1] - 1],
      ],
      [1.3, 1.3],
      [C.huevo[1]],
      { sombra: 0 },
    );
    s.masa([bulto(X - 3, y - 4, 9, 4), bulto(X + 9, y - 3.4, 8, 3.4)], C.ceniza, { luz: 0.02 });
  }
  const n = Math.round(mezcla(11, 0, Math.min(1, u * 1.1)));
  for (let i = 0; i < n; i++)
    s.llama(
      X - 30 + i * (60 / Math.max(1, n - 1)),
      y - 3 - (i % 3) * 4,
      12 + ((i * 7) % 12),
      t + i,
      FUEGO,
    );
  for (let i = 0; i < 7; i++)
    if ((i * 5 + Math.round(t)) % 3)
      s.punto(X - 20 + i * 6.4, y - 3 - (i % 3) * 1.4, FUEGO[1 + (i % 3)]!);
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

const { m, d, con } = posa(bicho, QUIETO);
/** Como `con`, con los efectos por detrás del dibujo. */
const tras = (p: Pose, f: (b: PixelBuffer) => void): PixelBuffer => {
  const a = d(p);
  const b = otro(a);
  f(b);
  b.blit(a, 0, 0);
  return b;
};
/** Llamas altas donde cae; `u`, lo que les queda. */
function hoguera(b: PixelBuffer, x: number, u: number, t: number): void {
  const s = Talla.para(b);
  for (let i = -4; i < 5; i++)
    s.llama(x + i * 9, suelo + 1, (34 - Math.abs(i) * 5) * u + ((i + 9) % 3) * 3, t + i, FUEGO);
  b.blit(s.borra((_, yy) => yy >= suelo + 1).revela(false), 0, 0);
}
const TOMA = m({
  dx: -8,
  alto: 7,
  torso: -0.34,
  ala: 1,
  cab: [-11, 7, -0.34],
  boca: 0.5,
  arde: 1,
  cola: -0.1,
});
const SOPLA = m({
  dx: 4,
  alto: 2,
  torso: 0.12,
  ala: -0.3,
  cab: [8, 6, 0.24],
  boca: 1,
  arde: 1,
  cola: 0.3,
});
const SUBE = m({
  dx: -14,
  alto: 15,
  torso: -0.42,
  ala: 0.9,
  lejos: 0.6,
  cab: [-4, 6, 0.3],
  arde: 0.6,
  cola: -0.2,
});
const CAE = m({
  dx: 40,
  alto: -14,
  torso: 0.62,
  ala: 0.62,
  lejos: -0.72,
  cab: [6, 12, 0.5],
  boca: 0.8,
  arde: 1,
  cola: 1.5,
});
const ALZA = m({
  dx: -4,
  alto: 10,
  torso: -0.2,
  ala: 1.25,
  cab: [-3, 3, -0.2],
  boca: 0.3,
  arde: 1,
});
const BATE = m({
  dx: 2,
  alto: 14,
  torso: 0.1,
  ala: -0.9,
  cab: [4, 3, 0.2],
  boca: 0.8,
  arde: 0.5,
  cola: 0.5,
});
const DUELE = m({
  dx: -9,
  alto: 3,
  torso: -0.42,
  ala: 0.1,
  cab: [-9, 6, -0.5],
  boca: 0.8,
  ojo: 0,
  cola: -0.1,
});
const CEDE = m({
  dx: -3,
  alto: -24,
  torso: 0.3,
  ala: -0.35,
  cab: [2, 20, 0.7],
  boca: 0.3,
  ojo: 0,
  arde: 1,
  cola: 1.2,
});

/** Las plumas que caen ardiendo; `u`, por dónde van (en 1, todas en el suelo). */
function plumas(b: PixelBuffer, u: number, t: number): void {
  const s = Talla.para(b);
  for (let i = 0; i < 9; i++) {
    const v = Math.max(0, Math.min(1, u * 1.4 - ((i * 4) % 9) * 0.045));
    if (v <= 0) continue;
    const x = X0 + mezcla(34 + i * 5, 46 + i * 10, v);
    const y = mezcla(suelo - 92 + (i % 3) * 8, suelo - 1, v * v);
    const a = mezcla(0.5, 1.25, v);
    const q = girado([x, y], a);
    if (v < 1) {
      for (const [l, h] of [
        [-15, 5],
        [-11, 7],
        [-7, 8],
      ] as const)
        s.llama(...q(l, 2), h, t + i + l, FUEGO);
      s.trazo([q(-9, 0), q(0, 0)], (w) => 1.4 + 3.4 * Math.sin(PI * (0.15 + w * 0.8)), C.cober, {
        luz: 0.16,
      });
      s.trazo([q(-10, 0), q(2, 0)], [0.9, 0.9], ['#fffbe0'], { sombra: 0 });
    } else s.llama(x, suelo + 1, 9 + ((i * 5 + Math.round(t * 2)) % 6), t + i, FUEGO);
  }
  b.blit(s.borra((_, yy) => yy >= suelo + 1).revela(false), 0, 0);
}

export const fenixArt = porColor(1, () =>
  arte(
    'grande',
    'fenix',
    {
      idle: vuelta(12, (t) =>
        d(
          m({
            t,
            ala: 0.35 + Math.sin(t) * 0.6,
            alto: -Math.cos(t - 0.5) * 2.4,
            cab: [0, Math.sin(t - 0.8) * 1.4, Math.sin(t - 0.8) * 0.04],
          }),
        ),
      ),
      windup: hacia(QUIETO, TOMA, 5).map((p, i) =>
        con({ ...p, t: i }, (b) => {
          if (i > 1)
            salta(b, [X0 + 12, suelo - 84], 0.9 - i * 0.16, FUEGO, {
              n: 10,
              lejos: 22,
              alto: 12,
              semilla: i,
            });
        }),
      ),
      strike: [0.4, 0.85, 1, 1].map((u, i) =>
        con(m({ t: i, dx: 4 - (i % 2) }, SOPLA), (b) =>
          chorro(b, [X0 + 51, suelo - 72], 0.56, 74, u, i, FUEGO, 0.3),
        ),
      ),
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(CEDE),
        ...[0, 0.35, 0.7].map((u, i) => {
          const b = cenizas(u, i);
          polvo(b, X0, suelo - 12, 0.3 + u, 50, HUMO, { n: 7, r: 4 });
          return b;
        }),
        cenizas(1, 3),
      ],
    },
    {
      ...aEscala(K, { foot: X0, chest: 46, span: 60 }),
      big: true,
      vuela: 8,
      ataques: [
        {
          que: 'picado',
          windup: hacia(QUIETO, SUBE, 4).map((p, i) => d({ ...p, t: i })),
          strike: [
            tras(entre(SUBE, CAE, 0.6), (b) => {
              chorro(b, [X0 + 12, suelo - 50], PI + 0.76, 74, 1, 0, FUEGO, 0.26);
              rayas(b, X0 - 44, suelo - 110, suelo - 50, 26, FUEGO.slice(1), 1, 9);
            }),
            tras(CAE, (b) => {
              chorro(b, [X0 + 40, suelo - 40], PI + 0.82, 92, 1, 1, FUEGO, 0.26);
              hoguera(b, X0 + 78, 1, 1);
              salta(b, [X0 + 76, suelo - 5], 0.3, FUEGO, { n: 26, lejos: 44, alto: 46, tam: 2 });
            }),
            tras(m({ t: 1 }, CAE), (b) => {
              hoguera(b, X0 + 80, 0.7, 2);
              onda(b, X0 + 76, suelo, 0.5, 56, FUEGO, [-1, 1], 14);
              salta(b, [X0 + 76, suelo - 5], 0.65, FUEGO, { n: 26, lejos: 44, alto: 46, tam: 2 });
            }),
            d(entre(CAE, QUIETO, 0.55)),
          ],
        },
        {
          que: 'lluvia-de-plumas',
          windup: hacia(QUIETO, ALZA, 4).map((p, i) => d({ ...p, t: i, arde: i / 3 })),
          strike: [0.25, 0.55, 0.85, 1.2].map((u, i) =>
            con(i < 3 ? m({ t: i }, BATE) : entre(BATE, QUIETO, 0.5), (b) => plumas(b, u, i)),
          ),
        },
      ],
    },
  ),
);
