/**
 * El Barquero, guardián de las marismas: una túnica vacía en la popa de una barca negra que navega
 * sobre su propia bruma, con el farol en la proa y el remo flotando a su lado (sin manos). Alza el
 * remo y se aviva el farol (el aviso) antes de barrer. Al morir la túnica cae y la barca se hunde.
 */
import { PixelBuffer } from '../pixel';
import {
  arte,
  azar,
  bulto,
  deshecho,
  girado,
  llama,
  modela,
  pieza,
  porColor,
  rama,
  tono,
  tramo,
  type Pt,
} from '../pinceles';
import { PI, curva, vuelta } from './comun';

const W = 133;
const H = 97;
const X0 = 56;
const C = {
  casco: ['#0c0c14', '#1a1a28', '#2c2c40', '#45435c', '#6a6680', '#9a94a8'],
  tela: ['#0e1018', '#1b2130', '#2d374a', '#46546a', '#6a7c90'],
  bruma: ['#14343a', '#26606a', '#48a0a0', '#8ce0d0', '#dcfff0'],
  madera: ['#1d1512', '#3a2a20', '#5e4634', '#8a6a4c', '#b8946c'],
  hueso: ['#4a4438', '#8c8068', '#ccbf9c', '#f4ecd0'],
  luz: ['#1c5a30', '#48b850', '#b0f470', '#f8ffd8'],
} as const;

interface Pose {
  t?: number;
  dx?: number;
  dy?: number;
  /** La barca, cuánto cabecea. */
  gira?: number;
  /** El remo: su centro (desde la popa) y su ángulo. */
  remo?: readonly [number, number, number];
  farol?: number;
  ojo?: number;
  /** La túnica: alto (1) y si ya está vacía. */
  k?: number;
  estela?: number;
  /** Lo que se ha hundido (px). */
  hunde?: number;
}

function barquero(p: Pose): PixelBuffer {
  const b = new PixelBuffer(W, H);
  const t = p.t ?? 0;
  const suelo = H - 2;
  const X = X0 + (p.dx ?? 0);
  const hunde = p.hunde ?? 0;
  const by = suelo - 9 - (p.dy ?? 0) + hunde;
  const g = girado([X, by], p.gira ?? 0);
  const f = p.farol ?? 0.8;
  // La bruma de detrás.
  const bruma = (n: number, luz: number, alto: number, corte: number) => {
    const q = new PixelBuffer(W, H);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const x = X - 42 + u * 88 + Math.sin(t + i * 1.7) * 3;
      const y = suelo - 3 + Math.sin(t * 2 + i) * 0.8;
      modela(q, [bulto(x, y, 7 + azar(i * 3) * 4, alto + azar(i * 5) * 2)], C.bruma, { luz });
    }
    b.blit(deshecho(q, corte), 0, 0);
  };
  bruma(11, -0.35, 6, 0.35);

  // La túnica, de pie en la popa.
  const k = p.k ?? 1;
  if (k > 0) {
    const o = g(-20, -7);
    const cab: Pt = [o[0] + 4 + Math.sin(t) * 0.5, o[1] - 41 * k];
    pieza(b, (q) => {
      modela(
        q,
        [
          bulto(o[0], o[1] - 4, 13 + (1 - k) * 8, 8),
          bulto(o[0] - 1, o[1] - 16 * k, 11 + (1 - k) * 6, 15 * k),
          bulto(o[0] + 1, o[1] - 31 * k, 12.5, 9 * k),
        ],
        C.tela,
        {
          luz: 0.06,
          tex: (x, y) =>
            Math.sin((x - o[0]) * 0.9 + (y - o[1]) * 0.1 + Math.sin(t) * 0.5) > 0.55 ? -0.2 : 0,
        },
      );
      // El bajo, deshilachado.
      for (let i = -13; i <= 13; i++) {
        const l = 2 + azar(i * 3 + 50) * 6;
        for (let j = 0; j < l; j++) q.set(o[0] + i, o[1] + 1 + j, C.tela[j < 2 ? 2 : 1]!);
      }
    });
    // Las mangas vacías, que caen hacia el remo.
    pieza(b, (q) => {
      const m = curva(
        [o[0] + 6, o[1] - 32 * k],
        [o[0] + 17, o[1] - 27 * k],
        [o[0] + 17, o[1] - 15 * k + Math.sin(t) * 1],
        8,
      );
      rama(q, m, 7, 9, C.tela, 0.05);
      for (let i = -4; i < 5; i++) {
        const [x, y] = m.at(-1)!;
        q.vline(
          Math.round(x + i),
          Math.round(y + 3),
          2 + (azar(i * 7 + 20) > 0.5 ? 3 : 0),
          C.tela[1],
        );
      }
    });
    // La capucha, honda, acabada en un pico que se vence hacia atrás.
    pieza(b, (q) => {
      modela(
        q,
        [
          bulto(cab[0] - 1, cab[1] + 1, 11, 11, 0.1),
          bulto(cab[0] - 3, cab[1] + 11, 12.5, 7),
          ...tramo([cab[0] - 2, cab[1] - 6], [cab[0] - 7, cab[1] - 17], 6.5, 1.4),
        ],
        C.tela,
        {
          luz: 0.1,
          tex: (x, y) => (Math.sin((x - cab[0]) * 0.5 - (y - cab[1]) * 0.55) > 0.75 ? -0.16 : 0),
        },
      );
      q.poly(
        [
          [cab[0] + 1, cab[1] - 7],
          [cab[0] + 8, cab[1] - 4],
          [cab[0] + 10, cab[1] + 3],
          [cab[0] + 7, cab[1] + 9],
          [cab[0], cab[1] + 8],
          [cab[0] - 3, cab[1] + 1],
        ],
        '#06060c',
      );
    });
    const ojo = p.ojo ?? 1;
    if (ojo > 0.1)
      for (const x of [1.6, 6]) {
        b.rect(Math.round(cab[0] + x), Math.round(cab[1]), 2, ojo > 0.6 ? 2 : 1, C.bruma[3]);
        if (ojo > 0.6) b.set(cab[0] + x, cab[1], C.bruma[4]);
      }
  } else {
    // Vacía: un bulto de tela en la popa.
    const o = g(-18, -8);
    pieza(b, (q) =>
      modela(q, [bulto(o[0], o[1], 13, 6), bulto(o[0] + 6, o[1] - 3, 7, 5)], C.tela, {
        luz: 0.08,
        tex: (x) => (Math.floor(x) % 5 === 0 ? -0.2 : 0),
      }),
    );
  }

  // La barca: el casco en media luna, con la proa alta y curva a la derecha.
  const borda = (u: number) =>
    -7 - 9 * Math.max(0, -u - 0.55) * 2.2 - 24 * Math.max(0, u - 0.5) ** 1.5 * 2.2;
  const quilla = (u: number) => 7 - 11 * Math.abs(u) ** 3 - (u > 0.6 ? (u - 0.6) * 40 : 0);
  const cas = (q: PixelBuffer) => {
    for (let i = -43; i <= 43; i += 0.5) {
      const u = i / 43;
      const [y0, y1] = [borda(u), Math.max(borda(u) + 3, quilla(u))];
      for (let y = y0; y <= y1; y += 0.5) {
        const [x, yy] = g(i, y);
        const v = (y - y0) / (y1 - y0);
        const tabla = Math.abs(((y - y0) % 4.4) - 4) < 0.45;
        q.set(
          Math.floor(x),
          Math.floor(yy),
          v < 0.12
            ? C.casco[4]!
            : tono(
                C.casco,
                0.66 - v * 0.46 - (u > 0 ? u * 0.12 : 0) - (tabla ? 0.3 : 0),
                x,
                yy,
                0.35,
              ),
        );
      }
    }
  };
  pieza(b, cas);
  // La calavera de garza de la proa, y los clavos.
  for (let i = -32; i < 30; i += 9) {
    const [x, y] = g(i, borda(i / 43) + 3.4);
    b.set(x, y, C.casco[5]);
  }
  const pr = g(43, borda(1) + 1);
  pieza(b, (q) => {
    modela(q, [bulto(pr[0] - 1, pr[1] - 3, 4.6, 4)], C.hueso, { luz: 0.1 });
    q.poly(
      [
        [pr[0] + 1, pr[1] - 5],
        [pr[0] + 15, pr[1] - 0.5],
        [pr[0] + 1, pr[1] - 0.6],
      ],
      (x, y) => tono(C.hueso, 0.8 - (y - pr[1] + 5) * 0.1, x, y),
    );
  });
  b.rect(Math.round(pr[0]) - 1, Math.round(pr[1]) - 4, 2, 2, '#0c0a14');
  // El farol, colgado de la proa por dentro.
  const [lx, ly] = [pr[0] - 9 + Math.sin(t + 1) * 1.2, pr[1] + 5];
  b.line(Math.round(pr[0] - 4), Math.round(pr[1] - 1), Math.round(lx), Math.round(ly), C.hueso[1]);
  pieza(b, (q) => {
    q.rect(Math.round(lx) - 3, Math.round(ly), 7, 2, C.casco[3]);
    q.rect(Math.round(lx) - 3, Math.round(ly) + 8, 7, 2, C.casco[3]);
    for (let j = 2; j < 8; j++)
      for (let i = -3; i <= 3; i++) {
        const d = Math.hypot(i, j - 5);
        q.set(
          Math.round(lx) + i,
          Math.round(ly) + j,
          Math.abs(i) === 3
            ? C.casco[2]!
            : f > 0.15
              ? C.luz[d < 1.3 ? 3 : d < 2.6 ? 2 : 1]!
              : '#20222c',
        );
      }
  });
  if (f > 0.9)
    for (const [dx, dt] of [
      [0, 0],
      [-2, 2],
      [2, 4],
    ] as const)
      llama(b, lx + dx, ly, Math.round(9 * f), t * 2 + dt, C.luz);
  // Almas: lucecitas que van de pasajeras.
  if (k > 0)
    for (let i = 0; i < 4; i++) {
      const [x, y] = g(-2 + i * 7, -13 - Math.sin(t + i * 1.6) * 2.5);
      b.ellipse(x, y, 2, 2.2, C.bruma[2]);
      b.set(x, y, C.bruma[4]);
      b.set(x, y - 3, C.bruma[2]);
    }

  // El remo, solo en el aire.
  const [rx, ry, ra] = p.remo ?? [-1, -26, 0.16];
  const r = girado([X - 2 + rx + Math.sin(t) * 0.5, by + ry + Math.sin(t + 1)], ra);
  if (p.estela !== undefined)
    for (let i = 0; i < 90; i++) {
      const u = i / 89;
      const v = u - (p.estela - 0.6);
      if (v < 0 || v > 0.62) continue;
      const w = -1.35 + u * 2.15;
      for (let j = 0; j < 7 * Math.sin((v / 0.62) * PI); j++) {
        const y = by - 14 + Math.sin(w) * (44 - j * 1.4) * 0.72;
        if (y < suelo)
          b.set(X + 14 + Math.cos(w) * (56 - j * 1.4), y, C.bruma[j < 1 ? 4 : j < 3 ? 3 : 2]!);
      }
    }
  pieza(b, (q) => {
    rama(q, [r(0, -30), r(0, 18)], 2.6, 2.8, C.madera, 0.08);
    q.poly(
      [r(-1.5, 16), r(-5, 22), r(-5, 36), r(-2, 40), r(2, 40), r(5, 36), r(5, 22), r(1.5, 16)],
      (x, y) => tono(C.madera, 0.62 - (x - r(0, 28)[0]) * 0.05, x, y),
    );
    q.ellipse(...r(0, -31), 2.2, 2.2, C.madera[3]);
  });
  // La voluta que lo sostiene.
  if (k > 0)
    for (let i = 0; i < 26; i++) {
      const [x, y] = r(Math.sin(t + i * 0.8) * 3.6, -7 + (i / 25) * 11);
      b.set(x, y, C.bruma[2 + (i % 3)]!);
    }
  // Lo que ya está bajo el suelo no se ve; y la bruma de delante.
  for (let y = suelo; y < H; y++) for (let x = 0; x < W; x++) b.set(x, y, 0);
  bruma(9, 0, 4.4, 0.18 + (hunde ? 0.25 : 0));
  for (let y = suelo + 1; y < H; y++) for (let x = 0; x < W; x++) b.set(x, y, 0);
  return b;
}

export const barqueroArt = porColor(1, () => {
  const a = barquero;
  return arte(
    'muerto',
    'barquero',
    {
      idle: vuelta(12, (t) =>
        a({ t, dy: 2 + Math.round(Math.sin(t) * 1.2), gira: Math.sin(t - 0.8) * 0.03, farol: 0.8 }),
      ),
      windup: [
        a({ t: 1, dx: -1, dy: 2, gira: -0.04, remo: [-3, -34, -0.3], farol: 1 }),
        a({ t: 1.5, dx: -3, dy: 3, gira: -0.08, remo: [-6, -44, 3.6], farol: 1.2 }),
        a({ t: 2, dx: -4, dy: 3, gira: -0.1, remo: [-8, -45, 3.9], farol: 1.45 }),
        a({ t: 2.4, dx: -4, dy: 3, gira: -0.1, remo: [-9, -45, 3.95], farol: 1.45 }),
      ],
      strike: [
        a({ t: 3, dx: 2, dy: 2, gira: 0.03, remo: [18, -40, 4.7], farol: 1.3, estela: 0.45 }),
        a({ t: 3.4, dx: 5, dy: 1, gira: 0.08, remo: [24, -22, 5.5], farol: 1.2, estela: 0.95 }),
        a({ t: 3.8, dx: 5, dy: 1, gira: 0.06, remo: [22, -18, 5.75], farol: 1, estela: 1.35 }),
        a({ t: 4.4, dx: 2, dy: 2, gira: 0.02, remo: [8, -24, 6.1], farol: 0.8 }),
      ],
      hurt: [
        a({ t: 1, dx: -4, dy: 3, gira: -0.1, k: 0.9, ojo: 0.3, farol: 0.1, remo: [2, -30, 0.6] }),
        a({
          t: 1.6,
          dx: -5,
          dy: 1,
          gira: 0.06,
          k: 0.93,
          ojo: 0.3,
          farol: 0.5,
          remo: [2, -26, 0.4],
        }),
        a({ t: 2.2, dx: -2, dy: 2, gira: -0.02, farol: 0.6 }),
      ],
      down: [
        a({ t: 1, dx: -4, dy: 3, gira: -0.1, k: 0.9, ojo: 0.3, farol: 0.1, remo: [2, -30, 0.6] }),
        a({
          t: 1.6,
          dx: -4,
          dy: 2,
          gira: 0.05,
          k: 0.55,
          ojo: 0.3,
          farol: 0.5,
          remo: [4, -24, 0.9],
        }),
        a({ t: 2.2, dx: -3, gira: -0.08, k: 0, farol: 0.3, hunde: 2, remo: [6, -11, 1.4] }),
        a({ t: 2.8, dx: -3, gira: -0.16, k: 0, farol: 0.3, hunde: 8, remo: [6, -12, 1.45] }),
        a({ t: 3.4, dx: -3, gira: -0.24, k: 0, farol: 0, hunde: 14, remo: [4, -17, 1.4] }),
        a({ t: 3.4, dx: -3, gira: -0.25, k: 0, farol: 0, hunde: 15, remo: [4, -18, 1.4] }),
      ],
    },
    { foot: X0, chest: 34, span: 70, big: true },
  );
});
