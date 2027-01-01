/**
 * La Gran Lámpara, guardiana de las ruinas: la araña de un salón de baile que se descolgó y anda
 * sobre sus brazos de bronce, con las velas de llama azul y un cristal por ojo. Tres ataques: el
 * aplastón (se alza, crecen las llamas y cae: el fuego corre por el suelo), el rayo (el cristal se
 * enciende y dispara) y el cadenazo. Al morir se apagan todas y se desploma entre humo.
 */
import { arte, azar, bulto, porColor, type Pt } from '../pinceles';
import type { PixelBuffer } from '../pixel';
import { Talla, entre, hacia, posa } from '../talla';
import { haz, polvo, rayas, salta, tajo } from '../efectos';
import { PI, curva, ese, vuelta } from './comun';

const W = 170;
const H = 102;
const X0 = 58;
const suelo = H - 2;
const C = {
  oro: ['#1f130c', '#46300f', '#7a561f', '#b0812f', '#dcb24c', '#f8e08c', '#fff8d0'],
  cera: ['#6e6252', '#a89a80', '#dccfae', '#f6edd2', '#fffbea'],
  vidrio: ['#3c4c74', '#7896bc', '#bcdcf0', '#ffffff'],
  ojo: ['#4a0c38', '#961c5a', '#e0447e', '#ff94b0', '#ffe4ea'],
  hierro: ['#16161e', '#32343f', '#5c606e', '#9498a6', '#ccd0d8'],
} as const;
const AZUL = ['#1c3c9a', '#3c84f0', '#94dcff', '#f8ffff'];
const ROSA = ['#8a1a58', '#e0447e', '#ff94b0', '#fff0f4', '#ffffff'];
const BRILLO = ['#b0812f', '#f8e08c', '#fff8d0', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  /** El alto del cuerpo sobre el suelo. */
  alto: number;
  ladea: number;
  fuego: number;
  humo: number;
  /** Lo que se levantan las patas de delante. */
  alza: number;
  ojo: number;
  /** Adónde va la cadena rota (desde lo alto del fuste) y por dónde tira. */
  cadena: readonly [Pt, Pt];
  /** Las patas, despatarradas en el suelo. */
  plana: number;
}
const QUIETA: Pose = {
  t: 0,
  dx: 0,
  alto: 41,
  ladea: 0,
  fuego: 1,
  humo: 0,
  alza: 0,
  ojo: 1,
  cadena: [
    [-6, -16],
    [-20, -6],
  ],
  plana: 0,
};

function lampara(p: Pose): Talla {
  const s = new Talla(W, H);
  const X = X0 + p.dx;
  const cy = suelo - p.alto;
  const [cl, sl] = [Math.cos(p.ladea), Math.sin(p.ladea)];
  const g = (x: number, y: number): Pt => [X + x * cl - y * sl, cy + x * sl + y * cl];
  const aro = (w: number): Pt => g(Math.cos(w) * 27, -7 + Math.sin(w) * 7);

  // ---- Las patas: un solo brazo de bronce, del fuste al codo y del codo a la punta.
  const pata = (x: number, px: number, luz: number, i: number, alza = 0) => {
    const l = Math.sign(px);
    const paso = Math.max(0, Math.sin(p.t + i * 1.9)) * 1.1 * (1 - p.plana);
    const o = g(x, 9);
    const z: Pt = [X + px + alza * 0.4, suelo - 0.5 - paso - alza];
    const rod: Pt = [
      X + px * (0.72 - p.plana * 0.1),
      (p.plana > 0.5 ? suelo - 12 : cy - 11) - alza * 0.55 - Math.abs(px) * 0.05,
    ];
    const eje = [
      ...ese(o, [o[0] + l * 5, o[1] + 9], [rod[0] - l * 13, rod[1] + 4], rod, 9),
      ...ese(
        rod,
        [rod[0] + l * 7, rod[1] - 1],
        [z[0] + l * 1, z[1] - 22 * (1 - p.plana * 0.7)],
        z,
        9,
      ).slice(1),
    ];
    s.trazo(eje, (u) => 5.2 - u * 3.4, C.oro, { luz });
    // La voluta del codo, y la punta de lanza.
    s.trazo(
      Array.from({ length: 9 }, (_, k): Pt => {
        const w = PI * 0.5 + k * 0.62;
        const r = 5 - k * 0.42;
        return [rod[0] - l * 3 + Math.cos(w) * r * l, rod[1] - 4.4 - Math.sin(w) * r * 0.9];
      }),
      [2.2, 1.6],
      C.oro,
      { luz: luz + 0.06 },
    );
    s.masa([bulto(rod[0], rod[1], 3.3, 3.1)], C.oro, { luz: luz + 0.1 });
  };
  // ---- Una vela en su platillo, sobre el aro.
  const vela = (w: number, luz: number, i: number) => {
    const [x, y] = aro(w);
    const v = 9 + (i % 3) * 2;
    s.masa([bulto(x, y, 4.6, 2)], C.oro, { luz: luz + 0.08 });
    s.tela(
      [
        [x - 2.5, y - v],
        [x + 2.5, y - v],
        [x + 2.5, y - 0.5],
        [x - 2.5, y - 0.5],
      ],
      C.cera,
      (a) => 0.76 + luz - (a - x + 2.5) * 0.11,
      { sombra: 0.6 },
    );
    // La cera que chorrea.
    s.punto(x - 3, y - v + 1 + (i % 2), C.cera[luz < 0 ? 1 : 3]);
    s.punto(x - 3, y - v + 2 + (i % 2), C.cera[luz < 0 ? 1 : 3]);
    s.punto(x + 2, y - v + 4, C.cera[luz < 0 ? 0 : 2]);
    if (p.fuego > 0.05)
      s.llama(x, y - v - 1, (luz < 0 ? 8.5 : 11) * p.fuego, p.t * 2 + i * 1.3, AZUL);
    else {
      s.punto(x, y - v - 1, '#1a1418');
      for (let j = 0; j < 14 * p.humo; j++)
        if (azar(j * 3 + i) > 0.3)
          s.punto(
            x + Math.sin(j * 0.5 + p.t + i) * (1 + j * 0.15),
            y - v - 3 - j,
            j > 8 ? '#8a8e98' : '#c4c8ce',
          );
    }
  };
  // ---- El aro: una banda de bronce, la mitad de atrás y la de delante.
  const banda = (delante: boolean) => {
    const pts = Array.from({ length: 17 }, (_, i): Pt =>
      aro(delante ? (i / 16) * PI : PI + (i / 16) * PI),
    );
    s.trazo(pts, [4.6, 4.6], C.oro, {
      luz: delante ? 0.04 : -0.26,
      tex: (x) => (Math.floor(x - X + 100) % 6 === 0 ? -0.14 : 0),
    });
  };
  pata(-6, -31, -0.24, 0);
  pata(7, 34, -0.24, 1, p.alza * 0.75);
  banda(false);
  vela(-0.79, -0.2, 0);
  vela(-2.35, -0.2, 1);

  // ---- El fuste torneado, la cadena rota y el ojo de cristal.
  const top = g(0, -28);
  const eje = curva(
    top,
    [top[0] + p.cadena[0][0], top[1] + p.cadena[0][1]],
    [top[0] + p.cadena[1][0] + Math.sin(p.t) * 1.2, top[1] + p.cadena[1][1]],
    24,
  );
  const largo = Math.hypot(p.cadena[1][0], p.cadena[1][1]);
  const n = Math.max(6, Math.round((largo + 14) / 3.6));
  for (let i = 0; i <= n; i++) {
    const [x, y] = eje[Math.round((i / n) * 24)]!;
    if (i % 2) s.masa([bulto(x, y, 1.5, 1.3)], C.hierro, { luz: -0.1, sombra: 0.5 });
    else s.masa([bulto(x, y, 2.5, 2.1)], C.hierro, { luz: 0.1, sombra: 0.5 });
  }
  s.masa(
    [
      bulto(...g(0, -25), 3, 3.4),
      bulto(...g(0, -20), 5.6, 2.6, p.ladea),
      bulto(...g(0, -15), 3.2, 5),
    ],
    C.oro,
  );
  s.masa([bulto(...g(0, -8), 8.6, 3.4, p.ladea), bulto(...g(0, -2), 5.6, 5.4)], C.oro, {
    luz: 0.02,
  });
  s.masa([bulto(...g(0, 5), 11.5, 5.2, p.ladea)], C.oro, {
    luz: 0.02,
    tex: (x) => (Math.abs(Math.sin((x - X) * 0.55)) < 0.22 ? -0.18 : 0.04),
  });
  pata(-8, -47, 0.03, 2);
  pata(-4, -21, 0.03, 3);
  pata(5, 25, 0, 4, p.alza * 0.5);
  pata(9, 50, 0, 5, p.alza);
  s.masa([bulto(...g(0, 10), 6.4, 3.4, p.ladea)], C.oro, { luz: 0.04 });
  // El cristal, tallado: cada cara con su luz.
  const vivo = p.ojo > 0.15;
  const ojo = vivo ? C.ojo : C.vidrio;
  const k = vivo ? Math.min(1.3, 0.9 + p.ojo * 0.1) : 0;
  const cara = (v: readonly Pt[], l: number) =>
    s.tela(v, ojo, vivo ? l * k : l * 0.72, { sombra: 0.7 });
  const [A, B, D, E, F, G] = [g(-5, 12), g(6, 12), g(11, 18), g(1, 33), g(-9, 18), g(1, 19)];
  cara([A, B, G], 0.86);
  cara([F, A, G], 0.98);
  cara([B, D, G], 0.6);
  cara([F, G, E], 0.66);
  cara([G, D, E], 0.3);
  if (vivo) {
    const o = g(1, 20);
    for (let y = -4; y <= 4; y++)
      for (let x = -1; x <= 1; x++)
        if (Math.abs(x) + Math.abs(y) * 0.4 <= 1.6 * Math.min(1, p.ojo))
          s.punto(o[0] + x, o[1] + y, '#1c0414');
    s.punto(...g(-4, 15), '#ffffff');
    s.punto(...g(-3, 15), '#ffffff');
    s.punto(...g(-4, 16), '#ffffff');
  }
  banda(true);
  // La guirnalda: lágrimas de vidrio colgando del aro.
  for (let i = 1; i < 16; i++) {
    const w = (i / 16) * PI;
    const [x, y] = aro(w);
    if (Math.abs(x - X) < 7) continue;
    const l = 3 + 4 * Math.abs(Math.sin(w * 4));
    const v = Math.sin(p.t + i) * 0.5 - p.ladea * 6;
    for (let j = 0; j < l; j++)
      s.punto(x + (v * j) / l, y + 3 + j, C.vidrio[j > l - 2 ? 3 : (i + j) % 2 ? 1 : 2]);
    s.punto(x + v, y + 3 + l, C.vidrio[1]);
  }
  vela(3.02, 0, 2);
  vela(2.06, 0.02, 3);
  vela(1.08, 0, 4);
  vela(0.12, 0, 5);
  return s;
}
const { m, d, con } = posa(lampara, QUIETA);

// ---- Poses clave.
const ALZADA = m({
  dx: -6,
  alto: 47,
  ladea: -0.2,
  fuego: 1.6,
  alza: 22,
  ojo: 1.4,
  cadena: [
    [-10, -12],
    [-26, 4],
  ],
});
const CAE = m({
  dx: 11,
  alto: 32,
  ladea: 0.17,
  fuego: 1.1,
  cadena: [
    [6, -20],
    [-10, -22],
  ],
});
const ENCIENDE = m({ dx: -4, alto: 45, ladea: -0.24, fuego: 0.35, alza: 6, ojo: 3 });
const DISPARA = m({ dx: -7, alto: 43, ladea: -0.3, fuego: 0.5, alza: 8, ojo: 3 });
const ENROSCA = m({
  dx: -4,
  alto: 39,
  ladea: -0.14,
  cadena: [
    [-30, -18],
    [-44, 14],
  ],
});
const LATIGO = m({
  dx: 7,
  alto: 37,
  ladea: 0.18,
  cadena: [
    [34, -26],
    [62, 26],
  ],
});
const TIRANTE = m({
  dx: 8,
  alto: 37,
  ladea: 0.2,
  cadena: [
    [44, 2],
    [74, 61],
  ],
});
const DUELE = m({
  dx: -6,
  alto: 37,
  ladea: -0.19,
  fuego: 0.35,
  ojo: 0.4,
  cadena: [
    [6, -18],
    [-8, -22],
  ],
});
const RUINA = m({
  dx: -1,
  alto: 25,
  ladea: 0.24,
  fuego: 0,
  humo: 1,
  ojo: 0,
  plana: 1,
  cadena: [
    [14, -6],
    [32, 14],
  ],
});

/** El fuego que corre por el suelo. */
const reguero = (b: PixelBuffer, u: number, t: number): void => {
  const s = new Talla(W, H);
  for (let i = 0; i < 13; i++) {
    const x = X0 + 46 + i * 3.6 * u + (azar(i) - 0.5) * 3;
    if (x < W - 6)
      s.llama(x, suelo - 0.5, 6 + azar(i * 5) * 12 * (1.25 - u * 0.6), t * 2 + i, AZUL);
  }
  b.blit(s.revela(false), 0, 0);
};
/** Los cristales que se rompen al caer. */
const trozos = (b: PixelBuffer): PixelBuffer => {
  const s = new Talla(W, H);
  for (const [x, l, a] of [
    [52, 6, 0.5],
    [44, 4, -0.4],
    [-46, 5, -0.5],
    [-53, 4, 0.3],
    [60, 4, 0.2],
  ] as const) {
    s.tela(
      [
        [X0 + x - 2, suelo + 1],
        [X0 + x + a * l, suelo - l],
        [X0 + x, suelo + 1],
      ],
      C.vidrio,
      0.9,
    );
    s.tela(
      [
        [X0 + x, suelo + 1],
        [X0 + x + a * l, suelo - l],
        [X0 + x + 2.4, suelo + 1],
      ],
      C.vidrio,
      0.4,
    );
  }
  b.blit(s.revela(), 0, 0);
  return b;
};

export const lamparaArt = porColor(1, () => {
  const ojo = (p: Pose): Pt => [X0 + p.dx + 1 - Math.sin(p.ladea) * 20 + 7, suelo - p.alto + 20];
  const rayo = (p: Pose, u: number, t: number) =>
    con(p, (b) => {
      const z: Pt = [X0 + 104, suelo - 8];
      haz(b, ojo(p), z, 3.4 * u, t, ROSA);
      salta(b, z, 0.25 + (t % 1) * 0.6, [...ROSA.slice(1), ...AZUL.slice(1)], {
        n: 18,
        lejos: 20,
        alto: 24,
      });
    });
  return arte(
    'grande',
    'lampara',
    {
      idle: vuelta(12, (t, i) =>
        d(
          m({
            t,
            alto: 41 + Math.sin(t) * 0.9,
            ladea: Math.sin(t - 0.6) * 0.03,
            ojo: i === 9 ? 0.3 : 1,
            fuego: 1 + 0.1 * Math.sin(t * 3),
          }),
        ),
      ),
      windup: hacia(QUIETA, ALZADA, 4).map((p, i) => d({ ...p, t: 1 + i * 0.5 })),
      strike: [
        con(entre(ALZADA, CAE, 0.55), (b) =>
          rayas(b, X0 + 4, suelo - 78, suelo - 44, 20, BRILLO, 4, 4),
        ),
        con(CAE, (b) => {
          reguero(b, 0.45, 3.4);
          polvo(b, X0 + 40, suelo, 0.2, 30, ['#6a6258', '#a89c88', '#d8ccb0'], { n: 8 });
          salta(b, [X0 + 52, suelo - 6], 0.3, AZUL, { n: 12, lejos: 24, alto: 26 });
        }),
        con(m({ t: 0.8 }, CAE), (b) => {
          reguero(b, 1, 3.8);
          polvo(b, X0 + 40, suelo, 0.6, 36, ['#6a6258', '#a89c88', '#d8ccb0'], { n: 8 });
        }),
        d(entre(CAE, QUIETA, 0.55)),
      ],
      hurt: [DUELE, m({ ladea: 0.08, fuego: 0.5 }, DUELE), entre(DUELE, QUIETA, 0.7)].map(d),
      down: [
        d(DUELE),
        d(m({ dx: -4, alto: 42, ladea: 0.14, fuego: 1.5 })),
        d(m({ dx: -2, alto: 33, ladea: 0.2, fuego: 0, humo: 0.6, ojo: 0.3 })),
        trozos(
          con(RUINA, (b) =>
            polvo(b, X0, suelo, 0.35, 60, ['#6a6258', '#a89c88', '#d8ccb0'], { n: 12, r: 5 }),
          ),
        ),
        trozos(d(m({ t: 1, humo: 0.8 }, RUINA))),
        trozos(d(m({ t: 2, humo: 0 }, RUINA))),
      ],
    },
    {
      foot: X0,
      chest: 36,
      span: 74,
      big: true,
      ataques: [
        {
          que: 'rayo-del-cristal',
          windup: hacia(QUIETA, ENCIENDE, 4).map((p, i) =>
            con(p, (b) => {
              const o = ojo(p);
              salta(b, [o[0] - 6, o[1]], 0.5 - i * 0.08, ROSA.slice(1), {
                n: 6 + i * 4,
                lejos: 22 - i * 4,
                alto: 20 - i * 4,
                cae: 0,
                semilla: i,
              });
            }),
          ),
          strike: [
            rayo(DISPARA, 0.7, 0.3),
            rayo(m({ t: 0.5 }, DISPARA), 1, 1.4),
            rayo(m({ t: 1 }, DISPARA), 0.8, 2.7),
            d(entre(DISPARA, QUIETA, 0.6)),
          ],
        },
        {
          que: 'cadenazo',
          windup: hacia(QUIETA, ENROSCA, 4).map(d),
          strike: [
            con(LATIGO, (b) =>
              tajo(
                b,
                [X0 + 22, suelo - 34],
                54,
                9,
                -1.9,
                -0.2,
                ['#5c606e', '#9498a6', '#ccd0d8', '#ffffff'],
                0.15,
              ),
            ),
            con(TIRANTE, (b) => {
              salta(b, [X0 + 82, suelo - 8], 0.3, BRILLO, { n: 14, lejos: 20, alto: 24 });
              polvo(b, X0 + 82, suelo, 0.3, 16, ['#6a6258', '#a89c88', '#d8ccb0'], { n: 7 });
            }),
            con(m({ t: 1 }, TIRANTE), (b) => {
              salta(b, [X0 + 82, suelo - 8], 0.7, BRILLO, { n: 14, lejos: 24, alto: 24 });
              polvo(b, X0 + 82, suelo, 0.7, 20, ['#6a6258', '#a89c88', '#d8ccb0'], { n: 7 });
            }),
            d(entre(TIRANTE, QUIETA, 0.6)),
          ],
        },
      ],
    },
  );
});
