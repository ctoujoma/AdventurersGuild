/**
 * El Barquero, guardián de las marismas: una túnica vacía en la popa de una barca negra que navega
 * sobre su propia bruma, con el farol en la proa y el remo flotando a su lado (sin manos). Tres
 * ataques: el remazo (lo alza, se aviva el farol y barre), las ánimas (abre el farol y salen en
 * fila) y la marea (clava el remo y una ola de bruma avanza). Al morir la túnica cae y la barca se
 * hunde.
 */
import { arte, azar, bulto, girado, porColor, tramo, type Pt } from '../pinceles';
import type { PixelBuffer } from '../pixel';
import { Talla, entre, hacia, pliegues, posa } from '../talla';
import { ola, orbe, polvo, salta, tajo } from '../efectos';
import { curva, vuelta } from './comun';

const W = 172;
const H = 100;
const X0 = 63;
const suelo = H - 2;
const C = {
  casco: ['#0a0a12', '#161622', '#262638', '#3b3b54', '#5a5874', '#827f98', '#b0acbc'],
  tela: ['#0b0d15', '#161b28', '#252e3f', '#3a475b', '#56667c', '#7a8c9e', '#a8b6c0'],
  bruma: ['#102c34', '#1e505a', '#388888', '#70c8b8', '#b8f0dc', '#f0fff8'],
  madera: ['#1a120f', '#33251b', '#53402f', '#7a6046', '#a68866', '#cfb48c'],
  hueso: ['#3c362c', '#736a56', '#b0a586', '#e0d6b4', '#faf4dc'],
  hondo: ['#040408', '#08080e', '#101018'],
} as const;
const VERDE = ['#1c5a30', '#48b850', '#b0f470', '#f8ffd8'];
const ALMA = ['#1e505a', '#388888', '#70c8b8', '#b8f0dc', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  dy: number;
  /** La barca, cuánto cabecea. */
  gira: number;
  /** El remo: su centro (desde la popa) y su ángulo. */
  remo: readonly [number, number, number];
  farol: number;
  ojo: number;
  /** La túnica: alto (1) y lo que se inclina. */
  k: number;
  vence: number;
  /** Lo que se ha hundido (px). */
  hunde: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  dy: 2,
  gira: 0,
  remo: [0, -26, 0.16],
  farol: 0.8,
  ojo: 1,
  k: 1,
  vence: 0,
  hunde: 0,
};

const borda = (u: number) =>
  -7 - 20 * Math.max(0, -u - 0.55) ** 1.1 - 50 * Math.max(0, u - 0.5) ** 1.5;
const quilla = (u: number) => 7 - 11 * Math.abs(u) ** 3 - (u > 0.6 ? (u - 0.6) * 40 : 0);

/** La bruma: una franja de olas bajas, más alta en medio. */
function bruma(s: Talla, X: number, t: number, alto: number, luz: number, fase: number): void {
  s.forma([X - 56, suelo - alto - 5, X + 66, suelo + 1], C.bruma, (x, y) => {
    const u = (x - X - 3) / 54;
    if (Math.abs(u) > 1) return undefined;
    const cae = 1 - Math.abs(u) ** 3;
    const h =
      alto * cae * (0.72 + 0.28 * Math.sin(x * 0.21 + t + fase)) +
      1.3 * Math.sin(x * 0.47 - t * 2 + fase) * cae;
    const v = suelo + 0.5 - y;
    if (v > h) return undefined;
    // A los lados se rompe en hilos.
    if (Math.abs(u) > 0.84 && Math.floor(v) % 2 && azar(Math.floor(x / 5) + fase) > 0.4)
      return undefined;
    const q = v / Math.max(1, h);
    const hilo = Math.sin(x * 0.3 + v * 0.9 + t + fase) > 0.82 ? 0.16 : 0;
    return 0.28 + q * 0.34 + (h - v < 1.4 ? 0.26 : 0) + hilo + luz;
  });
}

function barquero(p: Pose): Talla {
  const s = new Talla(W, H);
  const X = X0 + p.dx;
  const by = suelo - 9 - p.dy + p.hunde;
  const g = girado([X, by], p.gira);
  const o = g(-19, -8);
  bruma(s, X - 2, p.t, 11, -0.24, 2);

  // ---- La túnica, de pie en la popa.
  const k = p.k;
  const th = girado(o, p.vence);
  if (k > 0.05) {
    const ancho = (1 - k) * 7;
    const pliega = (x: number, y: number) => {
      const q = Math.sin((x - o[0]) * 0.72 + (y - o[1]) * 0.07 + Math.sin(p.t) * 0.4);
      return q > 0.62 ? -0.17 : q < -0.75 ? 0.07 : 0;
    };
    s.huso(
      th(0.6, -37 * k),
      th(0, 1),
      (v) => (v < 0.2 ? 9 + v * 15 : 12 - Math.sin((v - 0.2) * 3.4) * 2 + v * v * 4.4) + ancho,
      C.tela,
      { luz: 0.02, dibujo: pliegues(5.4, 0.17, 0.6 + Math.sin(p.t) * 0.25) },
    );
    // La manga vacía, que cae hacia el remo, rota por abajo.
    const eje = curva(
      th(5, -33 * k),
      th(17, -30 * k),
      [th(18, -16 * k)[0], th(18, -16 * k)[1] + Math.sin(p.t)],
      9,
    );
    s.trazo(eje, (u) => 7 + u * 5, C.tela, {
      luz: 0.05,
      tex: pliega,
      une: { x: th(5, -33 * k)[0], y: th(5, -33 * k)[1], r: 6 },
    });
    const z = eje.at(-1)!;
    for (const d of [-4, -1.4, 1.4, 4])
      s.trazo(
        [
          [z[0] + d, z[1] + 3],
          [z[0] + d - 0.6, z[1] + 9 + azar(d + 9) * 4],
        ],
        [3.4, 0.8],
        C.tela,
        { luz: 0 - d * 0.02, sombra: 0.5 },
      );
    s.masa([bulto(z[0] + 0.6, z[1] + 4, 3.6, 1.8)], C.hondo, { sombra: 0.4 });
    // La capucha: honda, acabada en un pico que se vence hacia atrás.
    const c = th(4 + Math.sin(p.t) * 0.4, -42 * k);
    s.masa(
      [
        bulto(c[0] - 3, c[1] + 10, 12.4, 6.4),
        bulto(c[0] - 1, c[1] + 1, 10.8, 10.6),
        ...tramo([c[0] - 3, c[1] - 6], [c[0] - 9, c[1] - 15], 6.6, 2),
        ...tramo([c[0] - 9, c[1] - 15], [c[0] - 14, c[1] - 16], 1.9, 0.9),
      ],
      C.tela,
      {
        luz: 0.08,
        tex: (x, y) => (Math.sin((x - c[0]) * 0.5 - (y - c[1]) * 0.5) > 0.8 ? -0.13 : 0),
      },
    );
    s.masa([bulto(c[0] + 3.6, c[1] + 1.6, 6.6, 7.4, 0.1)], C.hondo, { luz: -0.2, sombra: 0.4 });
    s.trazo(
      [
        [c[0] - 1.6, c[1] - 5.6],
        [c[0] + 3.6, c[1] - 7],
        [c[0] + 8.6, c[1] - 4],
        [c[0] + 10, c[1] + 2],
      ],
      [2.6, 2],
      C.tela,
      { luz: 0.26, sombra: 0.6 },
    );
    if (p.ojo > 0.1)
      for (const x of [2.6, 7]) {
        const e: Pt = [c[0] + x, c[1] + 1];
        s.punto(e[0], e[1], C.bruma[p.ojo > 0.6 ? 5 : 2]);
        s.punto(e[0] + 1, e[1], C.bruma[p.ojo > 0.6 ? 4 : 2]);
        if (p.ojo > 0.6) {
          s.punto(e[0], e[1] + 1, C.bruma[3]);
          s.punto(e[0] + 1, e[1] + 1, C.bruma[3]);
          s.punto(e[0] - 1, e[1] - 1, C.bruma[2]);
        }
      }
  } else {
    // Vacía: un bulto de tela en la popa.
    s.masa([bulto(o[0] + 1, o[1], 13, 5), bulto(o[0] + 7, o[1] - 3, 7, 4.4)], C.tela, {
      luz: 0.06,
      tex: (x, y) => (Math.sin(x * 0.9 + y * 0.5) > 0.6 ? -0.18 : 0),
    });
  }

  // ---- La barca: el casco en media luna, con la proa alta.
  const [cg, sg] = [Math.cos(p.gira), Math.sin(p.gira)];
  s.forma([X - 52, by - 48, X + 54, by + 20], C.casco, (x, y) => {
    const [dx, dy] = [x - X, y - by];
    const u = (dx * cg + dy * sg) / 43;
    const v = -dx * sg + dy * cg;
    if (Math.abs(u) > 1) return undefined;
    const [y0, y1] = [borda(u), Math.max(borda(u) + 3.4, quilla(u))];
    if (v < y0 || v > y1) return undefined;
    const q = (v - y0) / (y1 - y0);
    if (v - y0 < 1.8) return 0.84 - Math.max(0, u) * 0.16;
    const tabla = (v - y0 - 1.8) % 4.2;
    return (
      0.56 -
      q * 0.36 -
      Math.max(0, u) * 0.1 -
      (tabla > 3.3 ? 0.2 : 0) +
      (tabla < 1 ? 0.06 : 0) -
      (azar(Math.floor(u * 9) + Math.floor((v - y0) / 4.2) * 7) > 0.8 ? 0.06 : 0)
    );
  });
  for (let i = -32; i < 30; i += 9) s.punto(...g(i, borda(i / 43) + 3.4), C.casco[6]);
  // La calavera de garza de la proa.
  const pr = g(42, borda(0.98));
  s.trazo(
    [
      [pr[0] + 1, pr[1] - 3.6],
      [pr[0] + 8, pr[1] - 3],
      [pr[0] + 17, pr[1] + 0.4],
    ],
    [4, 0.9],
    C.hueso,
    { luz: 0.06 },
  );
  s.trazo(
    [
      [pr[0] + 1, pr[1] - 1],
      [pr[0] + 8, pr[1] - 0.6],
      [pr[0] + 13, pr[1] + 0.8],
    ],
    [2, 0.8],
    C.hueso,
    { luz: -0.16 },
  );
  s.masa([bulto(pr[0] - 1, pr[1] - 3.4, 4.8, 4.2)], C.hueso, { luz: 0.1 });
  s.letras(pr[0] - 1.5, pr[1] - 5, ['NN', 'NN'], { N: '#0c0a14' });
  // El farol, colgado de la proa por dentro.
  const f = p.farol;
  const [lx, ly] = [pr[0] - 10 + Math.sin(p.t + 1) * 1.2, pr[1] + 5];
  s.trazo(
    [
      [pr[0] - 4, pr[1] - 1],
      [lx + 2, ly - 3],
      [lx + 0.5, ly],
    ],
    [1.2, 1.2],
    C.hueso,
    { luz: -0.2, sombra: 0.3 },
  );
  s.tela(
    [
      [lx - 3, ly],
      [lx + 4, ly],
      [lx + 5, ly + 3],
      [lx - 4, ly + 3],
    ],
    C.casco,
    0.7,
  );
  s.tela(
    [
      [lx - 3, ly + 3],
      [lx + 4, ly + 3],
      [lx + 4, ly + 10],
      [lx - 3, ly + 10],
    ],
    C.casco,
    0.4,
  );
  s.tela(
    [
      [lx - 4, ly + 10],
      [lx + 5, ly + 10],
      [lx + 4, ly + 12],
      [lx - 3, ly + 12],
    ],
    C.casco,
    0.66,
  );
  s.letras(
    lx - 1.5,
    ly + 3.5,
    ['ABBA', 'BCCB', 'CDDC', 'CDDC', 'BCCB', 'ABBA'],
    f > 0.15
      ? { A: VERDE[0]!, B: VERDE[1]!, C: VERDE[2]!, D: VERDE[3]! }
      : { A: '#14161e', B: '#1a1c26', C: '#20222c', D: '#262832' },
  );
  if (f > 0.9)
    for (const [dx, dt] of [
      [0, 0],
      [-2, 2],
      [3, 4],
    ] as const)
      s.llama(lx + 0.5 + dx, ly - 0.5, 9 * f, p.t * 2 + dt, VERDE);
  // Ánimas: lucecitas que van de pasajeras.
  if (k > 0.5)
    for (let i = 0; i < 4; i++) {
      const [x, y] = g(0 + i * 7, -13 - Math.sin(p.t + i * 1.6) * 2.5);
      s.letras(x - 1, y - 2, ['.A.', '.B.', 'ACA', '.A.'], {
        A: C.bruma[2],
        B: C.bruma[3],
        C: C.bruma[5],
      });
    }

  // ---- El remo, solo en el aire.
  const [rx, ry, ra] = p.remo;
  const r = girado([X - 2 + rx + Math.sin(p.t) * 0.5, by + ry + Math.sin(p.t + 1)], ra);
  s.trazo([r(0, -30), r(0, 18)], [2.8, 3], C.madera, { luz: 0.08 });
  s.masa([bulto(...r(0, -31), 2.3, 2.3)], C.madera, { luz: 0.1 });
  s.tela(
    [r(-1.5, 15), r(-5, 22), r(-5, 36), r(-2, 40), r(0, 40), r(0, 15)],
    C.madera,
    (x, y) => 0.72 - (azar(Math.floor(x) + Math.floor(y / 6) * 3) > 0.75 ? 0.14 : 0),
  );
  s.tela([r(0, 15), r(0, 40), r(2, 40), r(5, 36), r(5, 22), r(1.5, 15)], C.madera, 0.42, {
    sombra: 0,
  });
  // La voluta de bruma que lo sostiene.
  if (k > 0.05)
    for (let i = 0; i < 34; i++) {
      const [x, y] = r(Math.sin(p.t * 1 + i * 0.62) * 3.8, -7 + (i / 33) * 12);
      s.punto(x, y, C.bruma[2 + (i % 3)]);
    }
  s.borra((_x, y) => y > suelo + 1);
  bruma(s, X, p.t, 7 + Math.min(4, p.hunde * 0.4), 0.06, 0);
  s.borra((_x, y) => y > suelo + 1);
  return s;
}
const { m, d, con } = posa(barquero, QUIETO);

// ---- Poses clave.
const ALZA = m({ dx: -4, dy: 3, gira: -0.1, remo: [-9, -45, 3.95], farol: 1.45, vence: -0.08 });
const ABRE = m({ dx: -3, dy: 4, gira: -0.14, remo: [-12, -26, -0.1], farol: 1.9, vence: -0.1 });
const SUELTA = m({ dx: 3, dy: 1, gira: 0.07, remo: [-10, -26, 0.05], farol: 1.3, vence: 0.14 });
const EMPINA = m({ dx: -2, dy: 4, gira: -0.06, remo: [22, -42, 0], farol: 1.2, vence: -0.1 });
const CLAVA = m({ dx: 2, dy: 1, gira: 0.07, remo: [25, -23, 0.02], farol: 1.3, vence: 0.16 });
const DUELE = m({
  t: 1,
  dx: -4,
  dy: 3,
  gira: -0.1,
  k: 0.93,
  ojo: 0.3,
  farol: 0.1,
  remo: [2, -30, 0.6],
  vence: -0.16,
});

/** Las ánimas que salen del farol, en fila y ondeando. */
const animas = (b: PixelBuffer, u: number, t: number): void => {
  for (let i = 0; i < 6; i++) {
    const q = u - i * 0.13;
    if (q < 0.02 || q > 1.05) continue;
    const x = X0 + 38 + q * 64;
    const y = suelo - 34 + Math.sin(q * 7 + i * 0.6) * 9 + q * 12;
    for (let j = 1; j < 9; j++) {
      const v = q - j * 0.014;
      if ((i + j) % 2 || j < 5)
        b.set(
          X0 + 38 + v * 64,
          suelo - 34 + Math.sin(v * 7 + i * 0.6) * 9 + v * 12 + (j % 2),
          ALMA[j < 4 ? 2 : 1]!,
        );
    }
    orbe(b, [x, y], 3.8, t + i, ALMA);
    b.set(x, y, '#0c2c34');
    b.set(x + 2, y, '#0c2c34');
  }
};

export const barqueroArt = porColor(1, () => {
  const marea = (p: Pose, u: number, t: number) =>
    con(p, (b) => {
      ola(
        b,
        X0 + 46 + u * 48,
        suelo,
        30 * Math.sin(Math.PI * (0.25 + u * 0.55)),
        30 + u * 10,
        t,
        C.bruma,
        Math.max(0, u - 0.7),
      );
      salta(b, [X0 + 50 + u * 46, suelo - 12], 0.3 + u * 0.4, C.bruma.slice(3), {
        n: 10,
        lejos: 16,
        alto: 18,
      });
    });
  return arte(
    'muerto',
    'barquero',
    {
      idle: vuelta(12, (t) =>
        d(m({ t, dy: 2 + Math.sin(t) * 1.2, gira: Math.sin(t - 0.8) * 0.03 })),
      ),
      windup: [
        m({ t: 1, dx: -1, gira: -0.04, remo: [-3, -34, -0.3], farol: 1 }),
        m({ t: 1.5, dx: -3, dy: 3, gira: -0.08, remo: [-6, -44, 3.6], farol: 1.2 }),
        m({ t: 2 }, ALZA),
        m({ t: 2.4, gira: -0.11 }, ALZA),
      ].map(d),
      strike: [
        con(m({ t: 3, dx: 2, gira: 0.03, remo: [18, -40, 4.7], farol: 1.3, vence: 0.05 }), (b) =>
          tajo(b, [X0 + 10, suelo - 22], 54, 13, -2, -0.35, ALMA),
        ),
        con(
          m({ t: 3.4, dx: 5, dy: 1, gira: 0.08, remo: [24, -22, 5.5], farol: 1.2, vence: 0.14 }),
          (b) => tajo(b, [X0 + 10, suelo - 26], 56, 13, -1, 0.42, ALMA, 0.2),
        ),
        con(m({ t: 3.8, dx: 5, dy: 1, gira: 0.06, remo: [22, -18, 5.75], vence: 0.1 }), (b) =>
          salta(b, [X0 + 62, suelo - 6], 0.5, C.bruma.slice(2), { n: 12, lejos: 20, alto: 16 }),
        ),
        d(m({ t: 4.4, dx: 2, gira: 0.02, remo: [8, -24, 6.1] })),
      ],
      hurt: [
        DUELE,
        m(
          { t: 1.6, dx: -5, dy: 1, gira: 0.06, farol: 0.5, remo: [2, -26, 0.4], vence: -0.05 },
          DUELE,
        ),
        m({ t: 2.2, dx: -2, gira: -0.02, farol: 0.6 }),
      ].map(d),
      down: [
        d(DUELE),
        d(
          m({
            t: 1.6,
            dx: -4,
            dy: 2,
            gira: 0.05,
            k: 0.55,
            ojo: 0.3,
            farol: 0.5,
            remo: [4, -24, 0.9],
            vence: 0.1,
          }),
        ),
        con(
          m({
            t: 2.2,
            dx: -3,
            dy: 0,
            gira: -0.08,
            k: 0,
            farol: 0.3,
            hunde: 2,
            remo: [6, -11, 1.4],
          }),
          (b) => polvo(b, X0 - 20, suelo - 14, 0.3, 18, C.tela.slice(2), { n: 7 }),
        ),
        d(
          m({
            t: 2.8,
            dx: -3,
            dy: 0,
            gira: -0.16,
            k: 0,
            farol: 0.3,
            hunde: 8,
            remo: [6, -12, 1.45],
          }),
        ),
        d(
          m({ t: 3.4, dx: -3, dy: 0, gira: -0.24, k: 0, farol: 0, hunde: 14, remo: [4, -17, 1.4] }),
        ),
        d(m({ t: 4, dx: -3, dy: 0, gira: -0.25, k: 0, farol: 0, hunde: 15, remo: [4, -18, 1.4] })),
      ],
    },
    {
      foot: X0,
      chest: 34,
      span: 70,
      big: true,
      ataques: [
        {
          que: 'animas',
          windup: hacia(QUIETO, ABRE, 4).map((p, i) => d({ ...p, t: 1 + i * 0.5 })),
          strike: [
            con(SUELTA, (b) => animas(b, 0.45, 0)),
            con(m({ t: 0.6 }, SUELTA), (b) => animas(b, 0.8, 1)),
            con(m({ t: 1.2 }, SUELTA), (b) => animas(b, 1.2, 2)),
            con(entre(SUELTA, QUIETO, 0.6), (b) => animas(b, 1.55, 3)),
          ],
        },
        {
          que: 'marea',
          windup: hacia(QUIETO, EMPINA, 4).map((p, i) => d({ ...p, t: 1 + i * 0.5 })),
          strike: [
            marea(CLAVA, 0.05, 0),
            marea(m({ t: 0.6 }, CLAVA), 0.45, 1),
            marea(m({ t: 1.2 }, CLAVA), 0.85, 2),
            d(entre(CLAVA, QUIETO, 0.6)),
          ],
        },
      ],
    },
  );
});
