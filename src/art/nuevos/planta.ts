/**
 * La Tragahéroes (marismas y bosque): una planta de cepo sobre un tallo que se enrosca, con la lengua
 * fuera y bichos dando vueltas. Se echa atrás con la boca de par en par (el aviso) y se cierra de
 * golpe. Al morir se dobla el tallo y la cabeza se abre como una flor mustia.
 */
import type { PixelBuffer } from '../pixel';
import {
  Encogido,
  arte,
  azar,
  bulto,
  girado,
  modela,
  pieza,
  porColor,
  rama,
  tono,
  type Pt,
} from '../pinceles';
import { aEscala, PI, curva, vuelta } from './comun';

const W = 82;
const H = 62;
const X0 = 27;
/** Lo que encoge el dibujo entero, para que ande cerca de los demás corrientes. */
const K = 0.88;
const VERDE = [
  ['#10240f', '#1f4a1e', '#3a7a2c', '#68ac3c', '#b0dc64'],
  ['#1c1430', '#382858', '#5c4888', '#8a78b8', '#c4b4e4'],
] as const;
const CARNE = [
  ['#4c0c24', '#981c40', '#dc4868', '#ff98a0'],
  ['#4c2404', '#a45810', '#ec9828', '#ffdc80'],
] as const;
const DIENTE = ['#a89c78', '#ece4c0', '#fffef0'] as const;
const TIERRA = ['#1c1412', '#3a2a20', '#5c4430', '#806444'] as const;

interface Pose {
  t?: number;
  /** La cabeza: dónde (desde la raíz), hacia dónde mira y cuánto abre. */
  z: Pt;
  m?: Pt;
  mira?: number;
  abre?: number;
  lengua?: number;
  mustia?: number;
  trozos?: number;
}

function planta(p: Pose, k: number): PixelBuffer {
  const b = new Encogido(W, H, K);
  const [V, R] = [VERDE[k]!, CARNE[k]!];
  const suelo = H - 2;
  const t = p.t ?? 0;
  const mu = p.mustia ?? 0;
  const o: Pt = [X0, suelo - 4];
  const hoja = (w: number, l: number, luz: number) => {
    const z: Pt = [
      o[0] + Math.cos(w) * l,
      Math.min(suelo - 1, o[1] + Math.sin(w) * l * 0.55 + (mu ? 5 : 0)),
    ];
    const c: Pt = [
      o[0] + Math.cos(w) * l * 0.5,
      o[1] + Math.sin(w) * l * 0.55 - 7 * (1 - mu * 0.6) + Math.sin(t + w) * 0.5,
    ];
    const n: Pt = [-(z[1] - o[1]), z[0] - o[0]];
    const d = Math.hypot(...n) || 1;
    const lado = (s: number, l2: number) => {
      const borde = curva(o, [c[0] + (n[0] / d) * 9 * s, c[1] + (n[1] / d) * 9 * s], z, 8);
      const eje = curva(o, c, z, 8).reverse();
      return (q: PixelBuffer) =>
        q.poly([...borde, ...eje], (x, y) =>
          tono(V, 0.52 + l2 + luz - ((x + y) % 5 === 0 ? 0.14 : 0), x, y, 0.4),
        );
    };
    pieza(b, (q) => {
      lado(z[0] > o[0] ? -1 : 1, 0.16)(q);
      lado(z[0] > o[0] ? 1 : -1, -0.12)(q);
    });
  };
  hoja(PI * 1.1, 25, -0.2);
  hoja(-0.12, 27, -0.2);
  // El tallo, con espinas.
  const h: Pt = [X0 + p.z[0], suelo + p.z[1]];
  const m = p.m ?? [-14, -20];
  const tallo = curva(o, [X0 + m[0], suelo + m[1]], h, 14);
  pieza(b, (q) => {
    rama(q, tallo, 7.4, 5, V, 0);
    tallo.forEach(([x, y], i) => {
      if (i % 3 || !i || i > 12) return;
      const s = i % 2 ? 1 : -1;
      q.poly(
        [
          [x + s * 2, y - 2],
          [x + s * 7, y - 2.6],
          [x + s * 2, y + 1.6],
        ],
        V[4],
      );
    });
  });
  // La cabeza: dos valvas dentadas con la carne dentro.
  const a = p.mira ?? 0;
  const ab = p.abre ?? 0.3;
  const g = girado(h, a);
  const largo = 23;
  const valva = (s: number, q: PixelBuffer, dentro: boolean) => {
    const j = girado(g(-2, 0), a + s * ab * 0.62);
    const n = 14;
    const borde = Array.from({ length: n + 1 }, (_, i): Pt => {
      const u = i / n;
      return j(u * largo, s * (dentro ? 1.4 : 0) - s * Math.sin(u * PI) * 1.2);
    });
    const lomo = Array.from({ length: n + 1 }, (_, i): Pt => {
      const u = 1 - i / n;
      return j(
        u * largo,
        s * Math.sin(Math.min(1, u * 0.86 + 0.14) * PI) ** 0.75 * (s < 0 ? 12.5 : 9.5),
      );
    });
    q.poly([...borde, ...lomo], (x, y) => {
      const [dx, dy] = [x - h[0], y - h[1]];
      const v = -dx * Math.sin(a) + dy * Math.cos(a);
      const mota = azar(Math.floor(x / 2) * 7 + Math.floor(y / 2) * 13) > 0.86;
      return mota ? R[2]! : tono(V, 0.6 - v * 0.03 - (mu ? 0.12 : 0), x, y, 0.35);
    });
    return { j, borde };
  };
  // El interior, si está abierta.
  if (ab > 0.15) {
    const [u, d] = [girado(g(-2, 0), a - ab * 0.62), girado(g(-2, 0), a + ab * 0.62)];
    pieza(b, (q) =>
      q.poly(
        [
          g(-3, -2),
          u(largo * 0.55, -2),
          u(largo * 0.92, 0),
          g(largo * 0.42, 0),
          d(largo * 0.92, 0),
          d(largo * 0.55, 2),
          g(-3, 2),
        ],
        (x, y) => tono(R, 0.36 + Math.hypot(x - h[0], y - h[1]) * 0.018, x, y, 0.5),
      ),
    );
  }
  if ((p.lengua ?? 0.4) > 0.2 && ab > 0.15) {
    const l = 13 + (p.lengua ?? 0.4) * 11;
    pieza(
      b,
      (q) => {
        const z = g(l, 6 + Math.sin(t * 2) * 1.4);
        rama(q, [...curva(g(1, 1), g(l * 0.7, -1), z, 8), [z[0] + 2, z[1] + 3]], 5, 2.4, R, 0.22);
      },
      R[0],
    );
  }
  for (const s of [1, -1]) {
    let v: { j: (x: number, y: number) => Pt; borde: Pt[] } | undefined;
    pieza(b, (q) => {
      v = valva(s, q, ab > 0.15);
    });
    // Los dientes, largos, como pestañas.
    for (let i = 3; i <= 14; i += 2) {
      const [x, y] = v!.borde[i]!;
      const w = a + s * ab * 0.62 - s * (1.25 - (i / 14) * 0.9);
      const l = 6.4 - Math.abs(i - 9) * 0.3;
      const nx = Math.sin(w);
      const ny = -Math.cos(w);
      pieza(b, (q) =>
        q.poly(
          [
            [x - nx * 1.5, y - ny * 1.5],
            [x + nx * 1.5, y + ny * 1.5],
            [x + Math.cos(w) * l, y + Math.sin(w) * l],
          ],
          DIENTE[s < 0 ? 2 : 1],
        ),
      );
    }
  }
  // El cuello de hojitas.
  pieza(b, (q) => {
    for (const d of [-1.1, -0.4, 0.4, 1.1])
      q.poly([g(-5, d * 3), g(1, d * 5 - 2), g(3 - Math.abs(d) * 3, d * 9)], V[d < 0 ? 4 : 3]);
    modela(q, [bulto(...g(-4, 0), 4.4, 4.6)], V, { luz: 0.1 });
  });
  hoja(PI * 0.86, 21, 0.06);
  hoja(0.4, 22, 0.02);
  // El terrón.
  pieza(b, (q) => {
    for (let x = -13; x <= 13; x++) {
      const hh = 4.6 * Math.sqrt(1 - (x / 13.5) ** 2) + azar(Math.floor(x / 2) + 30) * 1.6;
      for (let j = 0; j < hh; j++)
        q.set(X0 + x, suelo - j, tono(TIERRA, 0.3 + (j / hh) * 0.45 - x * 0.012, X0 + x, j));
    }
  });
  // Las moscas.
  if (!p.trozos)
    for (let i = 0; i < 3; i++) {
      const w = t * (i % 2 ? 1 : -1) + i * 2.1;
      const [x, y] = [h[0] + 6 + Math.cos(w) * (15 + i * 3), h[1] - 12 + Math.sin(w * 2) * 4];
      b.rect(Math.round(x), Math.round(y), 2, 1, '#14101a');
      b.set(x + (Math.floor(t * 4 + i) % 2), y - 1, '#c8d0d8');
    }
  return b;
}

export const plantaArt = porColor(2, (k) => {
  const a = (p: Pose) => planta(p, k);
  return arte(
    'alimana',
    'planta',
    {
      idle: vuelta(12, (t) =>
        a({
          t,
          z: [6 + Math.sin(t) * 1.6, -31 + Math.sin(t + 1) * 1],
          mira: -0.08 + Math.sin(t - 0.6) * 0.07,
          abre: 0.42 + 0.14 * Math.sin(t * 2),
          lengua: 0.4,
        }),
      ),
      windup: [
        a({ t: 1, z: [2, -32], mira: -0.2, abre: 0.5 }),
        a({ t: 1.6, z: [-5, -31], m: [-20, -14], mira: -0.35, abre: 0.95, lengua: 0.2 }),
        a({ t: 2.2, z: [-9, -30], m: [-24, -10], mira: -0.45, abre: 1.3, lengua: 0 }),
        a({ t: 2.6, z: [-10, -30], m: [-25, -10], mira: -0.47, abre: 1.4, lengua: 0 }),
      ],
      strike: [
        a({ t: 3, z: [14, -31], m: [-4, -34], mira: 0.1, abre: 1.2, lengua: 0 }),
        a({ t: 3.4, z: [27, -20], m: [8, -40], mira: 0.3, abre: 0.02, lengua: 0 }),
        a({ t: 3.8, z: [26, -20], m: [8, -39], mira: 0.24, abre: 0.06, lengua: 0 }),
        a({ t: 4.2, z: [15, -29], m: [-4, -30], mira: 0.05, abre: 0.2, lengua: 0 }),
      ],
      hurt: [
        a({ t: 1, z: [-6, -30], m: [-22, -12], mira: -0.7, abre: 0.7, lengua: 1 }),
        a({ t: 1.6, z: [-3, -28], m: [-20, -16], mira: -0.3, abre: 0.4, lengua: 0.9 }),
        a({ t: 2.2, z: [3, -31], mira: -0.15, abre: 0.4 }),
      ],
      down: [
        a({ t: 1, z: [-6, -30], m: [-22, -12], mira: -0.7, abre: 0.7, lengua: 1 }),
        a({ t: 1.6, z: [6, -34], m: [-8, -24], mira: -0.9, abre: 1.1, lengua: 1, trozos: 1 }),
        a({
          t: 2.2,
          z: [20, -24],
          m: [6, -38],
          mira: 0.5,
          abre: 0.6,
          lengua: 0.8,
          mustia: 0.5,
          trozos: 1,
        }),
        a({
          t: 2.8,
          z: [23, -12],
          m: [10, -32],
          mira: 0.12,
          abre: 0.45,
          lengua: 0.9,
          mustia: 1,
          trozos: 1,
        }),
        a({
          t: 2.8,
          z: [23, -11],
          m: [10, -30],
          mira: 0.1,
          abre: 0.4,
          lengua: 0.9,
          mustia: 1,
          trozos: 1,
        }),
      ],
    },
    aEscala(K, { foot: X0, chest: 28, span: 28 }),
  );
});
