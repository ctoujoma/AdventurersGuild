/**
 * El Liche, guardián de las ruinas: un rey muerto que no se fue. Flota con la túnica rota, el cuello
 * de la capa por encima de la corona y su alma a la vista, encerrada en las costillas. Tres ataques:
 * el orbe (lo junta en la punta del báculo y lo lanza), el osario (alza la garra y salen huesos del
 * suelo) y el sello (dibuja un círculo bajo el rival y lo enciende). Muere vaciándose: la túnica cae y
 * la corona rueda.
 */
import { bayer, rgba, type PixelBuffer } from '../pixel';
import { arte, bulto, girado, mezcla, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pliegues, posa } from '../talla';
import { circulo, ecos, estacas, haz, orbe, polvo, salta } from '../efectos';
import { PI, curva, vuelta } from './comun';
import { calavera, garras } from './partes';

const W = 182;
const H = 114;
const X0 = 64;
const suelo = H - 2;
const C = {
  tela: ['#170a1e', '#2e123c', '#4b1e57', '#6e3072', '#954c8c', '#bd78ac'],
  forro: ['#08050c', '#110917', '#1d1026', '#2e1a3a'],
  oro: ['#2a180e', '#6c441a', '#ab782a', '#dcae4a', '#f8e18e', '#fff8d0'],
  hueso: ['#2e2430', '#63555a', '#9d8f7c', '#cdc1a2', '#f1e9ca', '#fffce8'],
  palo: ['#150f16', '#2c2230', '#4a3c4c', '#6f5f6c'],
  gema: ['#0b3a34', '#158a68', '#3fdc9c', '#b4ffd8', '#ffffff'],
} as const;
const ALMA = ['#0b4a3c', '#1f9c70', '#58eeb0', '#c8ffe4', '#ffffff'];
const NIEBLA = ['#33304a', '#3a5260', '#4f8078', '#86c4a8'];
const POLVO = ['#4a4048', '#73656a', '#a09488', '#cdc4ae'];

interface Pose {
  t: number;
  dx: number;
  /** A qué altura flota. */
  alto: number;
  torso: number;
  cab: readonly [number, number, number];
  /** La garra del báculo, desde el pecho, y hacia dónde apunta este. */
  mano: Pt;
  palo: number;
  otra: Pt;
  /** Hacia dónde apuntan las uñas de la garra libre. */
  dedos: number;
  boca: number;
  /** Cuánto brilla el alma (1, lo normal). */
  alma: number;
  vuelo: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 7,
  torso: 0.06,
  cab: [0, 0, 0.04],
  mano: [26, 12],
  palo: -1.5,
  otra: [-17, 19],
  dedos: 1.7,
  boca: 0.1,
  alma: 1,
  vuelo: 0,
};

/** El báculo: una vara con una media luna y la gema flotando dentro. */
function baculo(s: Talla, M: Pt, a: number, t: number, brillo: number): Pt {
  const [c, n] = [Math.cos(a), Math.sin(a)];
  const en = (u: number, v: number): Pt => [M[0] + u * c - v * n, M[1] + u * n + v * c];
  s.trazo([en(-31, 0), en(-10, 0.6), en(12, -0.4), en(27, 0)], [2.2, 2.8], C.palo, { luz: 0.16 });
  for (const u of [-28, 9, 24]) s.masa([bulto(...en(u, 0), 2.2, 2)], C.oro, { luz: 0.05 });
  for (const v of [-1, 1])
    s.trazo(
      curva(en(26, 0), en(30, 9.5 * v), en(42, 5 * v), 9),
      (u) => 4 * (1 - u) ** 0.6 + 0.9,
      C.oro,
      {
        luz: v < 0 ? 0.06 : -0.08,
      },
    );
  const o = en(35 + Math.sin(t) * 0.6, 0);
  s.masa([bulto(o[0], o[1], 3 + brillo * 0.5, 3.6 + brillo * 0.5)], C.gema, {
    luz: 0.1 + brillo * 0.12,
    sombra: 0,
  });
  s.punto(o[0] - 1, o[1] - 1, '#ffffff');
  return o;
}

function bicho(p: Pose): Talla {
  const s = new Talla(W, H);
  const X = X0 + p.dx;
  const ola = Math.sin(p.t);
  const P: Pt = [X, suelo - 20 - p.alto];
  const g = girado(P, p.torso);
  const pecho = g(2, -26);
  const M: Pt = [pecho[0] + p.mano[0], pecho[1] + p.mano[1]];
  const O: Pt = [pecho[0] + p.otra[0], pecho[1] + p.otra[1]];

  /** Una manga ancha de la que asoma el hueso y una garra. */
  const manga = (h: Pt, z: Pt, luz: number, a: number, agarra: boolean) => {
    const c: Pt = [mezcla(h[0], z[0], 0.45) - 3, mezcla(h[1], z[1], 0.5) + 7];
    const mu: Pt = [mezcla(c[0], z[0], 0.72), mezcla(c[1], z[1], 0.72)];
    s.masa([...tramo(mu, z, 2.2, 2)], C.hueso, { luz: luz - 0.05 });
    if (agarra) {
      s.masa([bulto(z[0], z[1], 3.4, 3)], C.hueso, { luz });
      for (const i of [-1.6, 0.2, 2])
        s.trazo(
          [
            [z[0] - 1.6, z[1] + i],
            [z[0] + 2.6, z[1] + i + 0.6],
          ],
          [1.5, 1],
          C.hueso,
          { luz: luz + 0.08, sombra: 0.7 },
        );
    } else {
      s.masa([bulto(z[0], z[1], 3, 2.7)], C.hueso, { luz });
      garras(s, z, a, 10.5, C.hueso, { n: 4, abre: 0.34, g: 2.3, luz, gancho: 0.55 });
    }
    // La bocamanga cuelga, rota.
    const baja = 11 + Math.sin(p.t + luz * 9) * 1.2;
    s.tela(
      [
        [h[0] - 4, h[1] - 3],
        [h[0] + 4, h[1] - 4],
        [mu[0] + 3, mu[1] - 3.4],
        [mu[0] + 2.4, mu[1] + 4],
        [mu[0] - 1, mu[1] + baja],
        [mu[0] - 4, mu[1] + baja - 4],
        [mu[0] - 7, mu[1] + baja + 1],
        [c[0] - 5, c[1] + 6],
        [h[0] - 7, h[1] + 6],
      ],
      C.tela,
      (x, y) => {
        const u = (x - h[0]) * 0.02 + (y - mezcla(h[1], mu[1], 0.5)) * 0.022;
        return 0.62 - u + (Math.abs((((x + y * 0.6 - mu[0]) % 6) + 6) % 6) < 1.1 ? -0.16 : 0);
      },
      { luz, une: junta([h[0] - 2, h[1] + 1], 6) },
    );
    s.trazo(
      [
        [mu[0] + 3, mu[1] - 3],
        [mu[0] + 2.6, mu[1] + 3.6],
        [mu[0] - 0.6, mu[1] + baja],
      ],
      [1.9, 1.5],
      C.oro,
      {
        luz: luz + 0.02,
        sombra: 0.5,
      },
    );
  };

  // ---- La capa por detrás, con el cuello alto en abanico.
  const v = p.vuelo * 12 + ola * 1.6;
  const cola = (i: number) => Math.sin(p.t + i * 1.3) * 1.4;
  s.tela(
    [
      g(-9, -33),
      g(9, -33),
      [X + 10, suelo - 12 - p.alto * 0.6],
      [X + 2 - v * 0.4, suelo - 3 + cola(0)],
      [X - 5 - v * 0.5, suelo - 10],
      [X - 13 - v, suelo - 2 + cola(1)],
      [X - 18 - v, suelo - 10],
      [X - 27 - v * 1.4, suelo - 4 + cola(2)],
      [X - 25 - v, suelo - 26],
    ],
    C.forro,
    (x, y) =>
      0.5 - (x - X) * 0.006 + (Math.floor((x - X + (y - P[1]) * 0.3 + 90) / 5) % 2 ? -0.16 : 0.06),
  );
  // El cuello, alto y abierto, con el filo de oro.
  const cuello: Pt[] = [
    g(-8, -27),
    g(-17, -36),
    g(-18, -53),
    g(-9, -47),
    g(3, -43),
    g(15, -47),
    g(23, -52),
    g(21, -36),
    g(12, -27),
  ];
  s.tela(
    cuello,
    C.forro,
    (x, y) => 0.62 - Math.abs(x - g(3, -36)[0]) * 0.012 + (y - g(3, -36)[1]) * 0.006,
  );
  s.trazo([g(-10, -27), ...cuello.slice(1, 5)], [2.6, 1.6], C.oro, { luz: 0.02, sombra: 0.4 });
  s.trazo([g(13, -27), cuello[7]!, cuello[6]!, cuello[5]!, cuello[4]!], [2.4, 1.6], C.oro, {
    luz: -0.12,
    sombra: 0.4,
  });

  baculo(s, M, p.palo, p.t, p.alma);
  manga(g(10, -26), M, -0.14, 0, true);

  // ---- El cuerpo: la túnica abierta y dentro las costillas, con el alma.
  const bajo = P[1] + 24 + p.alto * 0.55;
  s.huso(
    g(1, -32),
    [X - 2 - v * 0.35, bajo],
    (q) => 9 + 9 * q ** 1.25 + (q < 0.15 ? (0.15 - q) * -14 : 0),
    C.tela,
    {
      dibujo: pliegues(5, 0.17, p.t * 0.25),
      fin: (u) => 0.9 + 0.11 * Math.sin(u * 9 + 1) + 0.05 * Math.sin(u * 23 + p.t),
    },
  );
  s.tela(
    [
      g(-3, -30),
      g(9, -30),
      g(10, -12),
      [X + 9, bajo - 5],
      [X + 5, bajo - 9],
      [X + 1, bajo - 3],
      g(-2, -12),
    ],
    C.forro,
    (_, y) => 0.5 - (y - pecho[1]) * 0.008,
    { sombra: 0.7 },
  );
  const alma = g(3.6, -18);
  const r = 4.6 + p.alma * 1.3 + Math.sin(p.t * 2) * 0.4;
  if (p.alma > 0.05)
    s.forma(
      [alma[0] - 9, alma[1] - 10, alma[0] + 9, alma[1] + 10],
      C.gema,
      (x, y) => {
        const q = Math.hypot(x - alma[0], (y - alma[1]) * 0.82) / r;
        return q < 1 ? 1.02 - q * 0.86 : undefined;
      },
      { sombra: 0, trama: 0.5 },
    );
  for (const [y, w] of [
    [-26, 5.8],
    [-22.4, 6.4],
    [-18.8, 6.2],
    [-15.2, 5.2],
  ] as const)
    for (const k of [-1, 1])
      s.trazo(
        curva(g(3.4, y), g(3.4 + w * k, y - 1.4), g(3.4 + (w - 0.6) * k, y + 2.6), 6),
        [1.9, 1],
        C.hueso,
        {
          luz: k < 0 ? 0.06 : -0.1,
          sombra: 0.3,
        },
      );
  s.trazo([g(3.4, -28), g(3.2, -10)], [1.9, 1.9], C.hueso, { luz: -0.04, sombra: 0.3 });
  // Los bordes de oro de la túnica y el cinto.
  s.trazo([g(-4.4, -30), g(-3, -12), [X + 0.4, bajo - 4]], [1.9, 1.5], C.oro, {
    luz: 0.04,
    sombra: 0.6,
  });
  s.trazo([g(10.4, -30), g(10.8, -12), [X + 9.6, bajo - 7]], [1.7, 1.4], C.oro, {
    luz: -0.1,
    sombra: 0.6,
  });

  // ---- La cabeza.
  const gh = girado(g(4 + p.cab[0], -41.5 + p.cab[1]), p.cab[2] + p.torso * 0.5);
  s.masa(tramo(g(3, -30), gh(-1, 5), 2.6, 2.8), C.hueso, { luz: -0.16 });
  calavera(s, gh, 8.8, C.hueso, { boca: p.boca, luz: 0.06 });
  // La corona, hundida en la frente.
  for (const [x, l, k] of [
    [-7.6, 7, -0.05],
    [-3.6, 9.4, 0.04],
    [1, 11.4, 0.06],
    [5.4, 8.6, -0.04],
  ] as const)
    s.tela(
      [gh(x - 2, -4.6), gh(x - 0.4 + x * 0.1, -5.4 - l), gh(x + 2, -4.6)],
      C.oro,
      (px) => 0.7 - (px - gh(x, -6)[0]) * 0.16,
      {
        luz: k,
        sombra: 0.6,
      },
    );
  s.trazo(curva(gh(-9, -4.4), gh(-1, -2.8), gh(7.6, -4.2), 8), [3.6, 3.2], C.oro, { luz: 0.02 });
  s.masa([bulto(...gh(1.4, -3.6), 1.7, 1.7)], C.gema, { luz: 0.1, sombra: 0.5 });
  // Las llamas de los ojos.
  const f = Math.max(0, p.alma);
  if (f > 0.1) {
    const [x, y] = gh(3.2, 1.8);
    s.punto(x, y, ALMA[3]!)
      .punto(x + 1, y, ALMA[2]!)
      .punto(x, y - 1, ALMA[1]!);
    s.punto(...gh(7.8, 1.8), ALMA[2]!);
    if (f > 1.2)
      s.llama(x + 0.5, y - 1, 3 + f * 2.6 + Math.sin(p.t * 3) * 0.8, p.t, [
        ALMA[1]!,
        ALMA[2]!,
        ALMA[3]!,
        ALMA[4]!,
      ]);
  }

  // ---- El brazo de cerca, con la garra libre.
  manga(g(-7, -26), O, 0.05, p.dedos, false);
  // Las hombreras, en punta.
  for (const [x, y, k, l] of [
    [-8, -28, -1, 0.06],
    [13, -28, 1, -0.14],
  ] as const) {
    s.masa([bulto(...g(x, y), 5.6, 4.2)], C.oro, { luz: l });
    s.trazo([g(x + k * 2, y - 2), g(x + k * 8, y - 7)], [3.6, 0.8], C.oro, { luz: l + 0.05 });
  }
  return s;
}

/** Los bajos se deshacen en lenguas de niebla, cada vez más verdes. */
function niebla(b: PixelBuffer, t: number): PixelBuffer {
  b.map((c, x, y) => {
    const baja = y - (suelo - 17);
    if (baja <= 0 || !c) return c;
    const largo = 10 + Math.sin(x * 0.55 + t) * 4 + Math.sin(x * 1.25 - t * 2) * 2.6;
    if (baja > largo) return 0;
    const u = baja / largo;
    return u < 0.3 ? c : rgba(NIEBLA[Math.min(3, Math.floor((u - 0.3) * 5 + bayer(x, y) * 0.9))]!);
  });
  return b;
}

/** La túnica vacía en el suelo, con la calavera y la corona al lado. `u`: lo que le falta por caer. */
function vacia(u: number): PixelBuffer {
  const s = new Talla(W, H);
  const y = suelo;
  const X = X0;
  s.trazo(
    [
      [X - 24, y - 3],
      [X + 34, y - 2],
    ],
    [2.6, 2.4],
    C.palo,
    { luz: 0.16 },
  );
  for (const k of [-1, 1])
    s.trazo(
      curva([X + 33, y - 2.4], [X + 38, y - 3 - 7 * k], [X + 48, y - 4 - 4 * k], 9),
      (q) => 4 * (1 - q) ** 0.6 + 0.9,
      C.oro,
    );
  s.masa([bulto(X + 42, y - 4, 3, 3.4)], C.palo, { luz: 0.2 });
  const h = 15 + u * 22;
  s.masa(
    [
      bulto(X - 14, y - h * 0.3, 15, h * 0.34),
      bulto(X - 2, y - h * 0.44, 15, h * 0.48),
      bulto(X + 12, y - h * 0.26, 14, h * 0.3),
    ],
    C.tela,
    {
      tex: (px, py) => (Math.sin((px - X) * 0.55 + Math.sin(py * 0.25) * 1.4) > 0.55 ? -0.2 : 0),
    },
  );
  s.trazo(curva([X - 17, y - 3], [X - 4, y - h * 0.9], [X + 17, y - 3], 12), [1.8, 1.6], C.oro, {
    luz: 0,
    sombra: 0.5,
  });
  const cy = y - 8 - u * 26;
  const g = girado([X + 24 - u * 12, cy], 0.5 - u * 0.5);
  calavera(s, g, 7.6, C.hueso, { boca: 0.3 });
  // La corona, rodando.
  const o: Pt = [X - 32 - u * 2, y - 5.4 - Math.sin(u * PI) * 8];
  const k = girado(o, -0.5 - u * 3);
  for (const x of [-5, -1.6, 2, 5.4])
    s.tela([k(x - 1.9, 2), k(x - 0.2, -7), k(x + 1.9, 2)], C.oro, 0.66, { sombra: 0.6 });
  s.trazo([k(-7, 2.4), k(7, 2.4)], [3.4, 3.4], C.oro);
  return s.revela();
}

const { m, d: d0 } = posa(bicho, QUIETO);
const d = (p: Pose) => niebla(d0(p), p.t);
const con = (p: Pose, f: (b: PixelBuffer) => void) => {
  const b = d(p);
  f(b);
  return b;
};
const JUNTA = m({
  dx: -5,
  alto: 10,
  torso: -0.14,
  cab: [-1, -1, -0.16],
  mano: [16, -4],
  palo: -1.9,
  otra: [-3, 16],
  dedos: -0.4,
  boca: 0.5,
  alma: 1.5,
  vuelo: 0.3,
});
const LANZA = m({
  dx: 8,
  alto: 6,
  torso: 0.24,
  cab: [3, 0, 0.1],
  mano: [31, 8],
  palo: -0.3,
  otra: [-14, 18],
  dedos: 2.2,
  boca: 1,
  alma: 1.3,
  vuelo: 1,
});
const ALZA = m({
  dx: -2,
  alto: 11,
  torso: -0.05,
  cab: [0, -1, -0.28],
  mano: [26, 12],
  palo: -1.36,
  otra: [14, -3],
  dedos: -1.1,
  boca: 1,
  alma: 1.5,
});
const INVOCA = m({
  dx: -3,
  alto: 5,
  torso: 0.12,
  cab: [1, 2, 0.14],
  mano: [24, 13],
  palo: -1.45,
  otra: [20, 17],
  dedos: 0.5,
  boca: 0.5,
  alma: 1.5,
});
const MANDA = m({
  dx: -2,
  alto: 10,
  torso: -0.08,
  cab: [0, -1, -0.16],
  mano: [24, -4],
  palo: -1.35,
  otra: [-13, 8],
  dedos: 2.6,
  boca: 1,
  alma: 1.9,
  vuelo: 0.4,
});
const DUELE = m({
  dx: -8,
  alto: 9,
  torso: -0.3,
  cab: [-3, 1, -0.34],
  mano: [22, 6],
  palo: -1.1,
  otra: [8, 12],
  dedos: 0.2,
  boca: 1,
  alma: 0.6,
  vuelo: -0.4,
});
const CEDE = m({
  dx: -2,
  alto: -2,
  torso: 0.2,
  cab: [2, 5, 0.5],
  mano: [23, 20],
  palo: -0.9,
  otra: [2, 27],
  dedos: 1.4,
  boca: 0.6,
  alma: 0.25,
});

export const licheArt = porColor(1, () => {
  const HUESO = [C.hueso[1], C.hueso[2], C.hueso[3], C.hueso[4], C.hueso[5]];
  const rival = X0 + 84;
  const osario = [
    [X0 + 50, 20, 0.15],
    [X0 + 62, 30, -0.1],
    [X0 + 74, 38, 0.2],
    [X0 + 86, 33, -0.12],
    [X0 + 98, 24, 0.25],
  ] as const;
  return arte(
    'grande',
    'liche',
    {
      idle: vuelta(12, (t) =>
        d(
          m({
            t,
            alto: 7.5 + Math.sin(t) * 2,
            otra: [-17, 19 + Math.sin(t - 0.6)],
            dedos: 1.7 + Math.sin(t) * 0.12,
            palo: -1.5 + Math.sin(t - 0.5) * 0.03,
          }),
        ),
      ),
      windup: hacia(QUIETO, JUNTA, 4).map((p, i) =>
        con(p, (b) => orbe(b, [X0 + 2 - i * 1.5, suelo - 102 + 2 * i], 2.4 + i * 1.5, i, ALMA)),
      ),
      strike: [
        con(entre(JUNTA, LANZA, 0.7), (b) => orbe(b, [X0 + 62, suelo - 72], 7, 1, ALMA)),
        con(LANZA, (b) => {
          orbe(b, [X0 + 92, suelo - 52], 8, 2, ALMA);
          for (let i = 1; i < 6; i++)
            orbe(b, [X0 + 92 - i * 6, suelo - 52 - i * 3.4], 4.6 - i * 0.7, 2 + i, ALMA);
        }),
        con(m({ t: 2 }, LANZA), (b) => {
          ecos(b, [X0 + 84, suelo - 34], 0.3, 0.55, 22, ALMA, 3, 3);
          salta(b, [X0 + 96, suelo - 32], 0.45, ALMA, { lejos: 20, alto: 16, n: 16, tam: 2 });
        }),
        d(entre(LANZA, QUIETO, 0.55)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(entre(DUELE, CEDE, 0.6)),
        con(CEDE, (b) =>
          salta(b, [X0 + 4, suelo - 44], 0.3, ALMA, { lejos: 14, alto: 26, cae: 0, n: 12 }),
        ),
        vacia(0.8),
        vacia(0.35),
        vacia(0),
      ],
    },
    {
      foot: X0,
      chest: 50,
      span: 58,
      big: true,
      ataques: [
        {
          que: 'osario',
          windup: hacia(QUIETO, ALZA, 4).map((p, i) =>
            con(p, (b) =>
              circulo(b, X0 + 74, suelo - 2, 12 + i * 5, i * 0.6, ALMA, 0.5 - i * 0.12),
            ),
          ),
          strike: [
            con(INVOCA, (b) => {
              estacas(b, osario, suelo, 0.45, HUESO, 0.14);
              salta(b, [X0 + 74, suelo - 3], 0.3, POLVO, { lejos: 30, alto: 18, n: 14, tam: 2 });
            }),
            con(m({ t: 1 }, INVOCA), (b) => {
              estacas(b, osario, suelo, 1.1, HUESO, 0.14);
              polvo(b, X0 + 74, suelo, 0.4, 50, POLVO, { n: 9 });
            }),
            con(INVOCA, (b) => {
              estacas(b, osario, suelo, 1.1, HUESO, 0.14);
              polvo(b, X0 + 74, suelo, 0.75, 58, POLVO, { n: 9 });
            }),
            con(entre(INVOCA, QUIETO, 0.55), (b) => estacas(b, osario, suelo, 0.4, HUESO, 0.14)),
          ],
        },
        {
          que: 'sello',
          windup: hacia(QUIETO, MANDA, 4).map((p, i) =>
            con(p, (b) => circulo(b, rival, suelo - 3, 22, i * 0.5, ALMA, 0.75 - i * 0.24)),
          ),
          strike: [
            con(MANDA, (b) => {
              circulo(b, rival, suelo - 3, 23, 2.5, ALMA);
              haz(b, [rival, suelo - 2], [rival, suelo - 70], 7, 1, ALMA);
            }),
            con(m({ t: 1.5, alto: 13 }, MANDA), (b) => {
              circulo(b, rival, suelo - 3, 25, 3, ALMA);
              haz(b, [rival, suelo - 2], [rival, 2], 15, 2, ALMA);
              salta(b, [rival, suelo - 12], 0.4, ALMA, { lejos: 24, alto: 40, cae: 0, n: 14 });
            }),
            con(MANDA, (b) => {
              circulo(b, rival, suelo - 3, 25, 3.6, ALMA, 0.3);
              haz(b, [rival, suelo - 2], [rival, 8], 6, 3, ALMA);
              salta(b, [rival, suelo - 12], 0.75, ALMA, { lejos: 26, alto: 50, cae: 0, n: 14 });
            }),
            con(entre(MANDA, QUIETO, 0.6), (b) => circulo(b, rival, suelo - 3, 24, 4, ALMA, 0.7)),
          ],
        },
      ],
    },
  );
});
