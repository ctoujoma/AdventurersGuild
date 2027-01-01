/**
 * El Cangrejo Naufragio, guardián de las marismas: un ermitaño enorme que se ha mudado a una barca
 * hundida, con su mástil partido y todo. Abre la pinza grande como una puerta (el aviso) y la cierra
 * delante. Al morir se le doblan las patas y la barca se le vuelca encima.
 */
import { masCangrejo } from '../guardianesMas';
import { PixelBuffer } from '../pixel';
import {
  arte,
  azar,
  bulto,
  codo,
  girado,
  modela,
  pieza,
  porColor,
  rama,
  tono,
  tramo,
  type Pt,
} from '../pinceles';
import { PI, vuelta } from './comun';

const W = 145;
const H = 91;
const X0 = 55;
const C = {
  concha: ['#2a0e12', '#561a1c', '#8c2e24', '#c24e30', '#e88448', '#ffc488'],
  panza: ['#6a4a38', '#a88464', '#dcc094', '#faecc8'],
  madera: ['#1a1412', '#33261f', '#544032', '#7a604a', '#a48668', '#c8ac88'],
  franja: ['#1c3038', '#2c5058', '#4a7c80', '#78a8a4', '#a8ccc0'],
  fondo: ['#1c1010', '#3c1c1a', '#6a2e26', '#8c4634'],
  vela: ['#4a4a48', '#7e7c70', '#b4ae98', '#dcd6be'],
  alga: ['#1b2f24', '#2f5638', '#55883c', '#92b854'],
  lapa: ['#6a7078', '#a4aab0', '#dce0e0'],
} as const;

interface Pose {
  t?: number;
  dx?: number;
  /** Lo que baja el cuerpo. */
  baja?: number;
  /** La pinza grande: dónde va (desde el hombro), hacia dónde apunta y lo abierta. */
  pinza?: readonly [number, number, number, number];
  chica?: readonly [number, number, number, number];
  ojo?: number;
  /** Metido en la barca (0–1). */
  mete?: number;
  barca?: number;
  muerto?: boolean;
  chispa?: number;
}

function cangrejo(p: Pose): PixelBuffer {
  const b = new PixelBuffer(W, H);
  const t = p.t ?? 0;
  const suelo = H - 2;
  const baja = p.baja ?? 0;
  const X = X0 + (p.dx ?? 0);
  const cy = suelo - 21 + baja;
  const mete = (p.mete ?? 0) * 10;
  const pata = (x: number, px: number, lejos: boolean, i: number) => {
    const h: Pt = [X + x - mete * 0.4, cy + 3];
    const paso = p.muerto ? 0 : Math.max(0, Math.sin(t + i * 2.1)) * 1.4;
    const z: Pt = [X + px, suelo - 1 - paso];
    const c: Pt = p.muerto
      ? [(h[0] + z[0]) / 2 + 3, cy - 5 + i]
      : codo(h, z, 15, 20, px > x ? -1 : 1);
    pieza(b, (q) => {
      const luz = lejos ? -0.28 : -0.04;
      modela(q, tramo(h, c, 3.8, 3), C.concha, { luz });
      rama(q, [c, z], 5, 1.4, C.concha, luz);
    });
  };
  pata(18, 41, true, 0);
  pata(12, 30, true, 1);
  pata(-14, -34, true, 2);

  // La pinza: dos tenazas dentadas.
  const tenaza = (
    o: Pt,
    [dx, dy, an, ab]: readonly [number, number, number, number],
    k: number,
    luz: number,
  ) => {
    const z: Pt = [o[0] + dx, o[1] + dy];
    const l = Math.max(8, Math.hypot(dx, dy) * 0.62);
    const c = codo(o, z, l, l, dy < -8 ? -1 : 1);
    pieza(b, (q) => {
      modela(q, tramo(o, c, 4.4 * k + 1, 3.6 * k + 1), C.concha, { luz: luz - 0.08 });
      modela(q, tramo(c, z, 3.6 * k + 1, 4.6 * k + 1), C.concha, { luz: luz - 0.02 });
    });
    const g = girado(z, an, k);
    const d = girado(g(11, 3), an + ab * 0.35, k);
    const u = girado(g(9, -7), an - ab * 0.95, k);
    // El dedo que se mueve, arriba.
    pieza(b, (q) => {
      q.poly([u(-4, 4), u(-3, -4), u(8, -7), u(19, -3), u(26, 5), u(15, 3), u(4, 5)], (x, y) =>
        tono(C.concha, 0.76 + luz - (y - u(8, -7)[1]) * 0.035, x, y),
      );
      for (const i of [5, 10, 15, 20])
        q.poly([u(i - 1.8, 3.2), u(i + 1.8, 3.6), u(i, 6.4)], C.panza[3]);
    });
    pieza(b, (q) => {
      modela(q, [bulto(...g(5, 0), 12 * k, 10.5 * k, an)], C.concha, {
        luz: luz + 0.06,
        tex: (x, y) => (azar(Math.floor(x / 2) * 5 + Math.floor(y / 2) * 11) > 0.85 ? 0.16 : 0),
      });
      q.poly([d(-5, -4), d(4, -1), d(13, 0), d(22, -5), d(17, 5), d(6, 8), d(-6, 6)], (x, y) =>
        tono(C.concha, 0.6 + luz - (y - d(6, 0)[1]) * 0.03, x, y),
      );
      for (const i of [3, 8, 13])
        q.poly([d(i - 1.8, -0.6), d(i + 1.8, -0.4), d(i, -4)], C.panza[3]);
    });
  };
  tenaza(
    [X + 17 - mete, cy - 2],
    p.chica ?? [15, 3 + Math.sin(t + 2), 0.25, 0.3 + 0.15 * Math.sin(t * 2)],
    0.62,
    -0.2,
  );

  // La barca, volcada sobre el lomo: el casco hacia arriba y atrás, roto por delante.
  const g = girado([X - 12, cy - 6], (p.barca ?? 0) - 0.2);
  // El mástil partido y la vela hecha jirones.
  pieza(b, (q) => {
    rama(q, [g(-6, -20), g(-9, -43)], 4.4, 3.4, C.madera, 0.05);
    q.poly([g(-11, -42), g(-8.4, -49), g(-7.4, -43)], C.madera[4]);
    rama(q, [g(-20, -35), g(6, -38)], 2.4, 2, C.madera, 0.1);
  });
  pieza(b, (q) => {
    for (let i = -18; i <= 4; i++) {
      const l = 7 + azar(Math.floor((i + 30) / 3) * 7) * 13;
      for (let j = 0; j < l; j++) {
        const [x, y] = g(i + Math.sin(t + j * 0.25 + i * 0.1) * (j / 9), -35.6 - i * 0.12 + j);
        if (azar(Math.floor(i / 2) * 5 + Math.floor(j / 3) * 17) > 0.93) continue;
        q.set(x, y, tono(C.vela, 0.72 - (i % 6 === 0 ? 0.3 : 0) - j * 0.022, x, y));
      }
    }
  });
  pieza(b, (q) => {
    for (let i = -34; i <= 27; i += 0.5) {
      const u = (i + 3) / 31;
      const techo = -25 * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.4)) + 3;
      const fin =
        11 -
        (i > 14
          ? azar(Math.floor(i / 2) * 3) * 8 + (i - 14) * 0.5
          : azar(Math.floor(i / 3) * 9) * 3);
      for (let y = techo; y < fin; y += 0.5) {
        const [x, yy] = g(i, y);
        // Tablas a lo largo, con la quilla arriba.
        const v = (y - techo) / Math.max(4, fin - techo);
        const fila = Math.floor(v * 6);
        const junta = v * 6 - fila < 0.2;
        // La franja pintada, que aún se ve.
        const pinta = fila === 2 && azar(Math.floor(i / 2) * 7 + 3) > 0.18;
        const veta = azar(fila * 31 + Math.floor((i + fila * 7) / 11) * 5) - 0.5;
        if (azar(fila * 7 + Math.floor((i + 40) / 5) * 13) > 0.955 && v > 0.2) {
          q.set(x, yy, '#0c0a10');
          continue;
        }
        q.set(
          Math.floor(x),
          Math.floor(yy),
          tono(
            pinta ? C.franja : fila === 5 ? C.fondo : C.madera,
            0.84 - v * 0.5 - (u > 0 ? u * 0.18 : 0) + veta * 0.24 - (junta ? 0.46 : 0),
            x,
            yy,
            0.35,
          ),
        );
      }
    }
    // La quilla.
    rama(q, [g(-33, -4), g(-24, -19), g(-3, -24.5), g(16, -18), g(24, -8)], 3, 2.6, C.madera, 0.16);
  });
  // Las cuadernas, que asoman por la proa rota.
  pieza(b, (q) => {
    for (const [x, l] of [
      [17, 9],
      [21, 7],
      [25, 5],
    ] as const)
      rama(q, [g(x, 2), g(x + 3, 6), g(x + 2, 4 + l)], 2.6, 1.4, C.madera, 0.12);
  });
  // Lapas y algas.
  for (const [x, y, r] of [
    [-26, -3, 2.2],
    [-22, 1, 1.6],
    [6, -14, 2.2],
    [11, -10, 1.7],
    [-12, 3, 2],
    [-7, 5, 1.5],
    [0, -2, 1.6],
  ] as const)
    pieza(b, (q) =>
      q.ellipse(...g(x, y), r + 0.4, r, (_x, _y, d) => C.lapa[d < 0.2 ? 0 : d < 0.65 ? 2 : 1]),
    );
  for (let i = -30; i < 14; i += 3) {
    const l = 5 + azar(i * 3 + 100) * 11;
    for (let j = 0; j < l; j++) {
      const [x, y] = g(i, 8);
      b.rect(
        Math.round(x + Math.sin(t + j * 0.4 + i) * 0.9),
        Math.round(y + j),
        i % 2 ? 2 : 1,
        1,
        C.alga[j < 2 ? 1 : j > l - 3 ? 3 : 2],
      );
    }
  }

  // El cuerpo que asoma por la proa rota.
  pieza(b, (q) => {
    modela(
      q,
      [bulto(X + 13 - mete, cy - 1, 14, 11.5, 0.12), bulto(X + 3 - mete, cy + 2, 13, 11)],
      C.concha,
      {
        luz: 0.04,
        tex: (x, y) => (azar(Math.floor(x / 2) * 7 + Math.floor(y / 2) * 3) > 0.86 ? 0.18 : 0),
      },
    );
    for (let j = 0; j < 3; j++)
      for (let i = -9; i <= 9; i++)
        q.setIfFilled(
          X + 11 + i - mete,
          Math.round(cy + 6 + j * 2 - (i / 9) ** 2 * 2),
          C.panza[j === 1 ? 2 : 1]!,
        );
  });
  // La boca, con sus palpos.
  for (let i = 0; i < 4; i++) {
    const x = X + 15 + i * 2.6 - mete;
    pieza(b, (q) =>
      rama(
        q,
        [
          [x, cy + 3],
          [x + Math.sin(t * 2 + i) * 0.8, cy + 8],
        ],
        1.8,
        1,
        C.panza,
        0,
      ),
    );
  }
  // Los ojos, en lo alto de sus tallos.
  const ojo = p.ojo ?? 1;
  for (const [x, l, s] of [
    [19, 15, 1],
    [10, 17, 0],
  ] as const) {
    const [ex, ey] = [
      X + x + 2 - mete + Math.sin(t + s) * 0.8,
      cy - 8 - l * (0.4 + 0.6 * Math.max(0.2, ojo)),
    ];
    pieza(b, (q) => {
      rama(
        q,
        [
          [X + x - mete, cy - 7],
          [ex, ey],
        ],
        3.4,
        2.8,
        C.concha,
        0,
      );
      q.ellipse(ex, ey, 3.8, 3.6, (_x, _y, d) =>
        ojo < 0.2 ? C.concha[2] : d > 0.7 ? '#c8a02c' : '#ffe070',
      );
    });
    if (ojo > 0.2) b.rect(Math.round(ex) + 1, Math.round(ey) - 1, 2, 3, '#120a10');
  }
  pata(-9, -26, false, 3);
  pata(-2, -13, false, 4);
  pata(7, 21, false, 5);
  tenaza(
    [X + 12 - mete, cy + 1],
    p.pinza ?? [16, 0 + Math.sin(t), 0.12, 0.35 + 0.12 * Math.sin(t)],
    1.1,
    0.04,
  );
  if (p.chispa !== undefined)
    for (let i = 0; i < 12; i++) {
      const w = (i / 12) * PI * 2;
      const r = 5 + p.chispa * 10;
      const [x, y] = [X + 62 + Math.cos(w) * r, cy + 1 + Math.sin(w) * r];
      if (y < suelo)
        b.line(
          Math.round(x),
          Math.round(y),
          Math.round(x + Math.cos(w) * 3),
          Math.round(y + Math.sin(w) * 3),
          i % 2 ? '#fff8e0' : C.concha[5],
        );
    }
  return b;
}

export const cangrejoArt = porColor(1, () => {
  const a = cangrejo;
  const fin: Pose = {
    muerto: true,
    baja: 9,
    barca: 0.24,
    ojo: 0,
    mete: 0.1,
    pinza: [22, -2, 0.16, 0.2],
    chica: [18, 0, 0.2, 0.1],
  };
  const base = arte(
    'alimana',
    'cangrejo',
    {
      idle: vuelta(12, (t, i) =>
        a({
          t,
          baja: Math.sin(t) > 0.2 ? 1 : 0,
          barca: Math.sin(t - 0.5) * 0.015,
          ojo: i === 9 ? 0.2 : 1,
        }),
      ),
      windup: [
        a({ t: 1, dx: -1, baja: 1, pinza: [12, -8, -0.3, 0.6], barca: -0.02 }),
        a({ t: 1.5, dx: -4, baja: 0, pinza: [7, -20, -0.7, 0.95], barca: -0.05 }),
        a({ t: 2, dx: -5, baja: -1, pinza: [5, -25, -0.85, 1.25], barca: -0.07 }),
        a({ t: 2.4, dx: -5, baja: -1, pinza: [4, -25, -0.88, 1.3], barca: -0.07 }),
      ],
      strike: [
        a({ t: 3, dx: 3, baja: 1, pinza: [24, -6, -0.1, 1.1], barca: 0.03 }),
        a({ t: 3.4, dx: 7, baja: 3, pinza: [30, 1, 0.08, 0], barca: 0.06, chispa: 0.4 }),
        a({ t: 3.8, dx: 7, baja: 3, pinza: [29, 2, 0.1, 0.05], barca: 0.05, chispa: 0.9 }),
        a({ t: 4.4, dx: 3, baja: 1, pinza: [20, 1, 0.1, 0.3] }),
      ],
      hurt: [
        a({ t: 1, dx: -4, baja: 4, mete: 0.9, ojo: 0.1, barca: -0.08, pinza: [13, -4, -0.5, 0.2] }),
        a({ t: 1.6, dx: -5, baja: 5, mete: 1, ojo: 0.1, barca: 0.04, pinza: [13, -2, -0.4, 0.1] }),
        a({ t: 2.2, dx: -2, baja: 2, mete: 0.4, ojo: 0.6 }),
      ],
      down: [
        a({ t: 1, dx: -4, baja: 4, mete: 0.9, ojo: 0.1, barca: -0.08, pinza: [13, -4, -0.5, 0.2] }),
        a({ t: 1.6, dx: -4, baja: 0, ojo: 0.8, barca: -0.14, pinza: [10, -16, -0.8, 1] }),
        a({ ...fin, t: 2, dx: -3, baja: 7, barca: 0.08, ojo: 0.3 }),
        a({ ...fin, t: 2.6, dx: -3 }),
        a({ ...fin, t: 2.6, dx: -3, barca: 0.27 }),
      ],
    },
    { foot: X0, chest: 26, span: 66, big: true },
  );
  return masCangrejo(base, cangrejo);
});
