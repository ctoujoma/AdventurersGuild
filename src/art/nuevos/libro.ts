/**
 * El Grimorio Mordedor (ruinas; encargos: «un brujo de feria», «un culto de aficionados»): un libro
 * que vuela batiendo las tapas, con dientes en los cantos y una lengua de marcapáginas. Se abre del
 * todo y le brillan las letras (el aviso) y se cierra encima. Al morir cae abierto y suelta hojas.
 */
import type { PixelBuffer } from '../pixel';
import { Encogido, arte, azar, girado, pieza, porColor, rama, tono, type Pt } from '../pinceles';
import { aEscala, curva, vuelta } from './comun';

const W = 85;
const H = 59;
const X0 = 37;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.8;
const TAPA = [
  ['#1e0a14', '#481628', '#80283c', '#b84850', '#e88c78'],
  ['#0c1428', '#1a2c50', '#2c4c80', '#4c7cb0', '#8cb8dc'],
  ['#101c14', '#20402c', '#38684a', '#609870', '#a0cc9c'],
] as const;
const C = {
  hoja: ['#8a7450', '#c8b080', '#ecdcb0', '#fff8dc'],
  oro: ['#5c3c10', '#a87420', '#e8b840', '#fff0a0'],
  luz: ['#6a28b0', '#b060f0', '#ecb8ff', '#ffffff'],
  lengua: ['#7a1020', '#c82838', '#f86058'],
} as const;

interface Pose {
  t?: number;
  dx?: number;
  y?: number;
  /** Cuánto se abre (0–1) y hacia dónde mira la boca. */
  abre?: number;
  mira?: number;
  magia?: number;
  ojo?: number;
  lengua?: number;
  hojas?: number;
}

function libro(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const T = TAPA[k]!;
  const suelo = H - 2;
  const t = p.t ?? 0;
  const o: Pt = [X0 - 9 + (p.dx ?? 0), suelo - (p.y ?? 24)];
  const ab = p.abre ?? 0.4;
  const mira = p.mira ?? 0;
  const mg = p.magia ?? 0;
  const L = 24;
  // Las dos mitades salen del lomo: tapa fuera, taco de hojas dentro.
  const mitad = (s: number) => {
    const an = mira + s * ab * 1.05;
    const g = girado(o, an);
    const G = 5.4;
    pieza(b, (q) => {
      // El taco, a rayas.
      q.poly([g(1, -s * 0.4), g(L - 1.6, -s * 0.4), g(L - 1, s * G), g(1, s * G)], (x, y) => {
        const [dx, dy] = [x + 0.5 - o[0], y + 0.5 - o[1]];
        const v = -dx * Math.sin(an) + dy * Math.cos(an);
        return C.hoja[Math.floor(v * 1.1 + 20) % 2 ? 2 : 1]!;
      });
    });
    // Los dientes: los cantos de las hojas, afilados.
    for (let i = 5; i < L; i += 4)
      pieza(b, (q) =>
        q.poly([g(i - 2, 0), g(i + 2, 0), g(i + 1, -s * (4.4 + (i > 14 ? 1.6 : 0)))], C.hoja[3]),
      );
    pieza(b, (q) => {
      q.poly(
        [
          g(-1, s * (G - 0.4)),
          g(L + 1, s * (G - 0.4)),
          g(L + 1, s * (G + 3)),
          g(0, s * (G + 3.4)),
          g(-3, s * 3),
        ],
        (x, y) => tono(T, (s < 0 ? 0.72 : 0.36) - (x - o[0]) * 0.004, x, y, 0.3),
      );
      // Las cantoneras.
      q.poly(
        [
          g(L - 4, s * (G - 0.6)),
          g(L + 2, s * (G - 0.6)),
          g(L + 2, s * (G + 4)),
          g(L - 5, s * (G + 4)),
        ],
        C.oro[s < 0 ? 2 : 1],
      );
      q.poly(
        [g(4, s * (G + 2)), g(7, s * (G + 2)), g(7, s * (G + 4)), g(4, s * (G + 4))],
        C.oro[s < 0 ? 2 : 1],
      );
    });
    if (s < 0) b.set(...g(L, -G - 2.4), C.oro[3]);
  };
  // El fondo de la boca.
  const [gu, gd] = [girado(o, mira - ab * 1.05), girado(o, mira + ab * 1.05)];
  if (ab > 0.12) {
    b.poly(
      [gu(1, 0), gu(L * 0.72, 0), girado(o, mira)(L * 0.34, 0), gd(L * 0.72, 0), gd(1, 0)],
      (x, y) =>
        mg
          ? tono(C.luz, 0.2 + mg * 0.4 - Math.hypot(x - o[0], y - o[1]) * 0.016, x, y, 0.6)
          : tono(T, 0.16, x, y, 0.3),
    );
    // La lengua: el marcapáginas.
    const l = p.lengua ?? 0.5;
    if (l > 0) {
      const g = girado(o, mira);
      const z = g(15 + l * 13, 6 + Math.sin(t * 2) * 1.6);
      pieza(b, (q) => rama(q, curva(g(2, 1), g(12 + l * 5, -2), z, 9), 3.6, 3.6, C.lengua, 0.2));
      b.set(z[0] + 1, z[1], '#0c0810');
    }
  }
  mitad(1);
  mitad(-1);
  // El lomo, con su nervio y un ojo que mira.
  const g = girado(o, mira);
  pieza(b, (q) => {
    const e = 5 + ab * 5;
    q.poly([g(1, -e - 2), g(-3.4, -e), g(-5, 0), g(-3.4, e), g(1, e + 2), g(3, 0)], (x, y) =>
      tono(T, 0.62 - (y - o[1]) * 0.03, x, y, 0.3),
    );
  });
  for (const s of [-1, 1]) b.set(...g(-3.4, s * 4), C.oro[2]);
  const u = girado(o, mira - ab * 1.05);
  const e = u(12, -6.6);
  const ojo = p.ojo ?? 1;
  pieza(b, (q) => {
    q.ellipse(e[0], e[1], 4.4, 4.2, T[1]);
    if (ojo > 0.2) q.ellipse(e[0], e[1], 3.2, 3.1 * ojo, '#fff6c8');
    else
      q.line(Math.round(e[0]) - 3, Math.round(e[1]), Math.round(e[0]) + 3, Math.round(e[1]), T[0]);
  });
  if (ojo > 0.2) {
    b.rect(Math.round(e[0]) + 1, Math.round(e[1]) - 1, 2, 3, '#140a1c');
    b.line(
      Math.round(e[0]) - 3,
      Math.round(e[1]) - 5,
      Math.round(e[0]) + 4,
      Math.round(e[1]) - 2,
      T[0],
    );
  }
  // Letras que se escapan.
  const n = mg ? 9 : 3;
  for (let i = 0; i < n; i++) {
    const w = t * 1 + i * 2.4;
    const r = 12 + ((i * 5) % 11) + mg * 4;
    const [x, y] = [o[0] + 17 + Math.cos(w) * r, o[1] + Math.sin(w) * r * 0.75];
    if (y > suelo - 6 || y < 3) continue;
    b.set(x, y, C.luz[2]);
    b.set(x + 1, y, C.luz[1]);
    if (i % 2) b.set(x, y + 1, C.luz[1]);
    else b.set(x + 1, y - 1, C.luz[2]);
  }
  return b;
}

/** Caído y abierto, con las hojas sueltas. */
function abierto(k: number, u: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const T = TAPA[k]!;
  const suelo = H - 2;
  const X = X0 + 1;
  const e = 1 - u;
  pieza(b, (q) =>
    q.poly(
      [
        [X - 22, suelo - 5 - e * 10],
        [X, suelo],
        [X + 22, suelo - 5 - e * 10],
        [X + 23, suelo - 2 - e * 9],
        [X, suelo + 1],
        [X - 23, suelo - 2 - e * 9],
      ],
      T[2],
    ),
  );
  for (const s of [-1, 1])
    pieza(b, (q) =>
      q.poly(
        [
          [X, suelo - 2],
          [X + s * 8, suelo - 9 - e * 6],
          [X + s * 21, suelo - 6 - e * 10],
          [X + s * 20, suelo - 3 - e * 9],
          [X + s * 8, suelo - 4 - e * 4],
        ],
        (x, y) =>
          (y + Math.floor(x / 9)) % 3 === 0 && Math.abs(x - X) > 3
            ? C.hoja[1]
            : C.hoja[s < 0 ? 3 : 2],
      ),
    );
  pieza(b, (q) =>
    rama(
      q,
      curva([X + 1, suelo - 5], [X + 8, suelo - 12], [X + 13, suelo - 2], 7),
      3,
      3,
      C.lengua,
      0.1,
    ),
  );
  for (let i = 0; i < 5; i++) {
    const x = X + (i - 2) * 13 + Math.sin(u * 5 + i) * 3;
    const y = suelo - 2 - e * (12 + azar(i * 3) * 18);
    pieza(b, (q) =>
      q.poly(
        [
          [x - 4, y - (i % 2)],
          [x + 2, y - 2],
          [x + 4, y],
          [x - 2, y + 1],
        ],
        C.hoja[2 + (i % 2)]!,
      ),
    );
  }
  return b;
}

export const libroArt = porColor(3, (k) => {
  const a = (p: Pose) => libro(p, k);
  return arte(
    'muerto',
    'libro',
    {
      idle: vuelta(12, (t, i) =>
        a({
          t,
          y: 24 + Math.sin(t) * 2.4,
          abre: 0.36 + 0.16 * Math.sin(t * 2 + 1),
          mira: -0.06 + Math.sin(t) * 0.05,
          ojo: i === 4 ? 0 : 1,
        }),
      ),
      windup: [
        a({ t: 1, dx: -1, y: 25, abre: 0.5, mira: -0.15, magia: 0.3, lengua: 0.3 }),
        a({ t: 1.6, dx: -3, y: 27, abre: 0.8, mira: -0.25, magia: 0.6, lengua: 0 }),
        a({ t: 2.2, dx: -5, y: 27, abre: 1.05, mira: -0.3, magia: 1, lengua: 0 }),
        a({ t: 2.6, dx: -5, y: 27, abre: 1.12, mira: -0.32, magia: 1.2, lengua: 0 }),
      ],
      strike: [
        a({ t: 3, dx: 6, y: 25, abre: 0.9, mira: 0.05, magia: 1, lengua: 0 }),
        a({ t: 3.4, dx: 15, y: 20, abre: 0.03, mira: 0.2, magia: 0.8 }),
        a({ t: 3.8, dx: 14, y: 20, abre: 0.08, mira: 0.16, magia: 0.5 }),
        a({ t: 4.2, dx: 6, y: 23, abre: 0.3, mira: 0.05, lengua: 0.2 }),
      ],
      hurt: [
        a({ t: 1, dx: -4, y: 26, abre: 0.6, mira: -0.6, ojo: 0, lengua: 1 }),
        a({ t: 1.6, dx: -4, y: 22, abre: 0.3, mira: -0.3, ojo: 0, lengua: 0.9 }),
        a({ t: 2.2, dx: -2, y: 23, abre: 0.4, mira: -0.1 }),
      ],
      down: [
        a({ t: 1, dx: -4, y: 26, abre: 0.6, mira: -0.6, ojo: 0, lengua: 1 }),
        a({ t: 1.6, dx: -2, y: 24, abre: 1, mira: -1.2, ojo: 0, lengua: 0.6 }),
        abierto(k, 0),
        abierto(k, 0.6),
        abierto(k, 1),
      ],
    },
    aEscala(K, { foot: X0, chest: 24, span: 28, vuela: 13 }),
  );
});
