/**
 * El Gusano de la Veta, guardián de la sierra: sale de su agujero en arco, a anillos, con el lomo
 * cuajado de cristales y una boca redonda llena de dientes. Se yergue con los cristales encendidos
 * (el aviso) y se deja caer de boca. Al morir se desploma y los cristales se apagan.
 */
import { masGusano } from '../guardianesMas';
import { PixelBuffer } from '../pixel';
import { arte, azar, bulto, mezcla, modela, pieza, porColor, tono, type Pt } from '../pinceles';
import { PI, cristal, curva, facetas, vuelta } from './comun';

const W = 144;
const H = 92;
const X0 = 46;
const C = {
  piel: ['#22141c', '#43262e', '#6d4040', '#9a6250', '#c48c68', '#e8bd90'],
  vientre: ['#5a3a38', '#94685a', '#cc9e80', '#f2d2ac'],
  veta: ['#1c2a6a', '#2f5cc4', '#4ea4f0', '#a4e4ff', '#f4ffff'],
  apagada: ['#1c2030', '#343c54', '#55617c', '#7f8ca4', '#aab4c4'],
  roca: ['#1b1d24', '#33363f', '#51555f', '#747984', '#9ca1a8'],
  boca: ['#14060c', '#45101f', '#8a2236', '#d0505a'],
  diente: ['#a8987c', '#e8dcb8', '#fffbe6'],
} as const;

interface Pose {
  t?: number;
  /** El arco: hacia dónde tira y dónde acaba la cabeza (desde el agujero). */
  m: Pt;
  z: Pt;
  /** Hacia dónde mira la boca (radianes; 0, al frente) y lo abierta que está. */
  mira?: number;
  boca?: number;
  brilla?: number;
  polvo?: number;
}

function gusano(p: Pose): PixelBuffer {
  const b = new PixelBuffer(W, H);
  const suelo = H - 2;
  const t = p.t ?? 0;
  const o: Pt = [X0 - 12, suelo + 5];
  const veta = (p.brilla ?? 0.6) > 0.25 ? C.veta : C.apagada;
  const luz = ((p.brilla ?? 0.6) - 0.6) * 0.5;
  // El borde de atrás del agujero.
  pieza(b, (q) => {
    for (const [x, r] of [
      [-24, 5],
      [-14, 7],
      [-2, 7.5],
      [9, 6],
      [17, 4],
    ] as const) {
      const c: Pt = [X0 - 9 + x, suelo - r * 0.7];
      facetas(
        q,
        [c[0] - 1, c[1] - 2],
        [
          [c[0] - r, suelo],
          [c[0] - r * 0.7, c[1] - r * 0.6],
          [c[0] + r * 0.3, c[1] - r],
          [c[0] + r, c[1]],
          [c[0] + r, suelo],
        ],
        C.roca,
        0.36,
      );
    }
  });
  const n = 15;
  const pts = curva(o, [o[0] + p.m[0], o[1] + p.m[1]], [o[0] + p.z[0], o[1] + p.z[1]], n);
  const dir = (i: number) => {
    const [a, z] = [pts[Math.max(0, i - 1)]!, pts[Math.min(n, i + 1)]!];
    return Math.atan2(z[1] - a[1], z[0] - a[0]);
  };
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i]!;
    const an = dir(i);
    // El lomo queda a la izquierda de la marcha: hacia atrás y arriba.
    const lomo: Pt = [Math.sin(an), -Math.cos(an)];
    const r = mezcla(15.5, 12.5, i / n) + Math.sin(t + i * 0.9) * 0.5;
    if (i % 2 === 1 && i > 1) {
      // Los cristales del lomo, de dos en dos.
      const l = 11 + azar(i * 3) * 8;
      for (const d of [0.35, -0.3]) {
        const w = Math.atan2(lomo[1], lomo[0]) + d;
        const base: Pt = [x + lomo[0] * r * 0.7, y + lomo[1] * r * 0.7];
        pieza(b, (q) =>
          cristal(
            q,
            base,
            [
              base[0] + Math.cos(w) * l * (d > 0 ? 1 : 0.7),
              base[1] + Math.sin(w) * l * (d > 0 ? 1 : 0.7),
            ],
            3.4,
            veta,
            luz,
          ),
        );
      }
    }
    pieza(
      b,
      (q) => {
        modela(q, [bulto(x, y, 6.4, r, an)], C.piel, {
          luz: 0.04,
          tex: (X, Y) => (azar(Math.floor(X / 2) * 7 + Math.floor(Y / 2) * 13) > 0.84 ? -0.16 : 0),
        });
        // El vientre, claro.
        for (let j = 0; j < 9; j++)
          for (let k = -4; k <= 4; k++) {
            const e = r * (0.98 - j * 0.055);
            const X = x - lomo[0] * e + Math.cos(an) * k;
            const Y = y - lomo[1] * e + Math.sin(an) * k;
            q.setIfFilled(
              Math.round(X),
              Math.round(Y),
              tono(C.vientre, 0.35 + j * 0.05 - k * 0.03, X, Y),
            );
          }
      },
      C.piel[0],
    );
  }
  // La cabeza: un anillo gordo y, dentro, la boca redonda.
  const [hx, hy] = pts[n]!;
  const an = p.mira ?? dir(n);
  const boca = p.boca ?? 0.35;
  const [cx, sx] = [Math.cos(an), Math.sin(an)];
  const f = (u: number, v: number): Pt => [hx + cx * u - sx * v, hy + sx * u + cx * v];
  pieza(b, (q) =>
    modela(q, [bulto(hx, hy, 11, 14.5, an), bulto(...f(5, 0), 6, 13 + boca * 2, an)], C.piel, {
      luz: 0.08,
    }),
  );
  // Los pétalos de la boca.
  const R = 9 + boca * 4.5;
  const e = f(9, 0);
  pieza(b, (q) => {
    q.ellipse(e[0], e[1], 1, 1, C.boca[0]);
    for (let j = 0; j < 8; j++) {
      const w = (j / 8) * PI * 2 + 0.2;
      const [u, v] = [Math.cos(w) * 0.5, Math.sin(w)];
      const [u1, v1] = [Math.cos(w + 0.42) * 0.5, Math.sin(w + 0.42)];
      const [u0, v0] = [Math.cos(w - 0.42) * 0.5, Math.sin(w - 0.42)];
      q.poly(
        [f(9 + u0 * R, v0 * R), f(10 + u * (R + 5), v * (R + 5)), f(9 + u1 * R, v1 * R), f(9, 0)],
        (x, y) => tono(C.piel, 0.62 - (y - hy) * 0.02 - v * 0.08, x, y),
      );
    }
  });
  for (let a = 0; a < 3; a++) {
    const k = R * (1 - a * 0.27);
    const c = f(9.5 - a * 0.8, 0);
    const q = new PixelBuffer(W, H);
    for (let y = -k - 1; y <= k + 1; y += 0.5)
      for (let x = -k; x <= k; x += 0.5)
        if ((x / (k * 0.5)) ** 2 + (y / k) ** 2 < 1)
          q.set(c[0] + cx * x - sx * y, c[1] + sx * x + cx * y, C.boca[a]!);
    b.blit(q, 0, 0);
    // Una corona de dientes en cada vuelta.
    if (a < 2)
      for (let j = 0; j < 10 - a * 3; j++) {
        const w = (j / (10 - a * 3)) * PI * 2 + a * 0.3;
        const punto = (m: number, d: number): Pt => {
          const [u, v] = [Math.cos(w + d) * k * 0.5 * m, Math.sin(w + d) * k * m];
          return [c[0] + cx * u - sx * v, c[1] + sx * u + cx * v];
        };
        b.poly(
          [punto(1, -0.2), punto(1, 0.2), punto(0.6, 0)],
          C.diente[a ? 0 : Math.sin(w) < 0.2 ? 2 : 1]!,
        );
      }
  }
  // Los ojillos: tres puntos de veta en la sien.
  for (const [u, v] of [
    [1, -9],
    [4, -11.5],
    [-2, -6.5],
  ] as const) {
    const [x, y] = f(u, v);
    b.rect(Math.round(x) - 1, Math.round(y) - 1, 3, 3, C.piel[0]);
    b.set(x, y, veta[3]);
  }
  // Delante, los cascotes del borde.
  for (const [x, r] of [
    [-27, 5],
    [-17, 6.5],
    [-6, 6],
    [5, 6.8],
    [15, 5],
    [22, 3.4],
  ] as const) {
    const c: Pt = [X0 - 8 + x, suelo - r * 0.55];
    pieza(b, (q) =>
      facetas(
        q,
        [c[0] - 1, c[1] - 1],
        [
          [c[0] - r, suelo],
          [c[0] - r * 0.8, c[1] - r * 0.3],
          [c[0], c[1] - r * 0.7],
          [c[0] + r * 0.9, c[1] - 1],
          [c[0] + r, suelo],
        ],
        C.roca,
        0.52,
      ),
    );
  }
  pieza(b, (q) => {
    cristal(q, [X0 + 19, suelo - 1], [X0 + 24, suelo - 11], 2.6, veta, luz);
    cristal(q, [X0 - 34, suelo - 1], [X0 - 38, suelo - 8], 2.2, veta, luz);
  });
  // Nada por debajo del suelo.
  for (let y = suelo + 1; y < H; y++) for (let x = 0; x < W; x++) b.set(x, y, 0);
  if (p.polvo !== undefined)
    for (let i = 0; i < 30; i++) {
      const u = p.polvo;
      const x = hx + 8 + (azar(i * 3) - 0.5) * (20 + u * 44);
      const y = suelo - 2 - azar(i * 7) * 16 * Math.sin(Math.min(1, u) * PI * 0.8 + 0.3);
      if (x > W - 4 || x < 2) continue;
      b.rect(
        Math.round(x),
        Math.round(y),
        i % 3 ? 2 : 3,
        2,
        i % 5 ? C.roca[2 + (i % 3)]! : C.veta[3],
      );
    }
  return b;
}

export const gusanoArt = porColor(1, () => {
  const a = gusano;
  const caida: Pose = { m: [16, -62], z: [68, -16], mira: 0.5, boca: 0.5, brilla: 0 };
  const base = arte(
    'alimana',
    'gusano',
    {
      idle: vuelta(12, (t) =>
        a({
          t,
          m: [-6 + Math.sin(t) * 2, -76],
          z: [40 + Math.sin(t) * 2, -56 + Math.sin(t + 1) * 2],
          mira: 0.18 + Math.sin(t - 0.6) * 0.07,
          boca: 0.3 + 0.15 * Math.sin(t * 2),
          brilla: 0.55 + 0.2 * Math.sin(t),
        }),
      ),
      windup: [
        a({ t: 1, m: [-10, -74], z: [32, -60], mira: -0.05, boca: 0.5, brilla: 0.8 }),
        a({ t: 1.6, m: [-14, -66], z: [20, -68], mira: -0.45, boca: 0.8, brilla: 1 }),
        a({ t: 2.2, m: [-16, -60], z: [14, -69], mira: -0.6, boca: 1, brilla: 1.2 }),
        a({ t: 2.6, m: [-16, -60], z: [13, -69], mira: -0.62, boca: 1, brilla: 1.2 }),
      ],
      strike: [
        a({ t: 3, m: [6, -84], z: [58, -48], mira: 0.55, boca: 1, brilla: 1 }),
        a({ t: 3.4, m: [22, -82], z: [72, -24], mira: 0.95, boca: 0.9, brilla: 1, polvo: 0.3 }),
        a({ t: 3.8, m: [22, -80], z: [71, -25], mira: 0.9, boca: 0.4, brilla: 0.8, polvo: 0.8 }),
        a({ t: 4.4, m: [6, -80], z: [54, -46], mira: 0.4, boca: 0.3, brilla: 0.6 }),
      ],
      hurt: [
        a({ t: 1, m: [-16, -66], z: [24, -60], mira: -0.5, boca: 0.9, brilla: 0.3 }),
        a({ t: 1.6, m: [-14, -70], z: [26, -54], mira: -0.1, boca: 0.6, brilla: 0.3 }),
        a({ t: 2.2, m: [-9, -74], z: [35, -56], mira: 0.12, boca: 0.35, brilla: 0.5 }),
      ],
      down: [
        a({ t: 1, m: [-16, -66], z: [24, -60], mira: -0.5, boca: 0.9, brilla: 0.3 }),
        a({ t: 2, m: [-4, -80], z: [44, -58], mira: -0.7, boca: 1, brilla: 1.2 }),
        a({ t: 3, m: [8, -76], z: [60, -38], mira: 0.3, boca: 0.8, brilla: 0.4 }),
        a({ ...caida, t: 4, polvo: 0.4 }),
        a({ ...caida, t: 5, boca: 0.3, polvo: 0.9 }),
        a({ ...caida, t: 5, boca: 0.3 }),
      ],
    },
    { foot: X0, chest: 34, span: 50, big: true },
  );
  return masGusano(base, gusano);
});
