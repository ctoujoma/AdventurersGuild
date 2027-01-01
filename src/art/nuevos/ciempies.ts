/**
 * El Ciempiés Gigante (bosque y ruinas): placas y más placas, con la parte de delante levantada y unas
 * tenazas que gotean. Se echa atrás en ese (el aviso) y cae a morder. Al morir se enrosca.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, girado, porColor, type Pt } from '../pinceles';
import { Talla, entre, hacia, posa } from '../talla';
import { polvo, salta, tajo } from '../efectos';
import { aEscala, PI, curva, ese, vuelta } from './comun';

const W = 160;
const H = 82;
const K = 0.82;
const X0 = 74;
const suelo = H - 2;
const PLACA = [
  ['#240a10', '#521418', '#8a2a1e', '#c0502a', '#ea8a44', '#ffd08a'],
  ['#0e1420', '#1c2a44', '#30486c', '#4e7092', '#86a8b8', '#cce4dc'],
] as const;
const PATA = [
  ['#4a2408', '#8c5010', '#d08a20', '#f8c850', '#fff0a8'],
  ['#2a1036', '#5a2468', '#944a98', '#cc84c0', '#f4c8e4'],
] as const;
const C = {
  tenaza: ['#140c10', '#3a1c18', '#7c4028', '#c88848', '#f8dca0'],
  baba: ['#3c6a14', '#7cb424', '#c4ec50', '#f4ffb0'],
} as const;
const POLVO = ['#4c4438', '#7a6c54', '#a89878', '#d2c4a0'];
const LUZ = ['#a86a40', '#ecc080', '#fff4d0', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  /** Los dos tirones de lo que levanta, y la cabeza (desde donde despega). */
  cu: readonly [Pt, Pt, Pt];
  gira: number;
  boca: number;
  ojo: number;
  /** Cómo ondula lo que va por el suelo. */
  onda: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  cu: [
    [16, 2],
    [4, -32],
    [20, -29],
  ],
  gira: 0.35,
  boca: 0.4,
  ojo: 1,
  onda: 1,
};

function anillo(
  s: Talla,
  o: Pt,
  a: number,
  n: number,
  k: number,
  fase: number,
  luz: number,
  detras: boolean,
): void {
  const g = girado(o, a);
  // Las patas: la de lejos asoma por arriba y la de cerca por abajo.
  const q = Math.sin(fase) * 0.45;
  if (detras) {
    const z = g(3 * Math.sin(fase + 1), -n - 5);
    s.trazo([g(0, -n * 0.5), g(1.6, -n - 2), z], [2, 0.7], PATA[k]!, { luz: luz - 0.16 });
    return;
  }
  s.masa(
    [bulto(o[0], o[1], n * 0.98, n, a), bulto(...g(-n * 0.3, 0), n * 0.9, n * 0.84, a)],
    PLACA[k]!,
    { luz, sombra: 1.2 },
  );
  s.trazo(
    [g(0.4, n * 0.5), g(1.6 + q * 3, n + 2.6), g(-0.6 + q * 7, n + 7)],
    [2.5, 0.7],
    PATA[k]!,
    { luz: luz + 0.04 },
  );
}

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H, K);
  const X = X0 + p.dx;
  const D: Pt = [X - 3, suelo - 10];
  const suma = (q: Pt): Pt => [D[0] + q[0], D[1] + q[1]];
  const suel = Array.from({ length: 12 }, (_, i): Pt => {
    const u = i / 11;
    return [X - 54 + u * 51, suelo - 10 + Math.sin(u * 7 + p.t) * 1.4 * p.onda];
  });
  const arriba = ese(D, suma(p.cu[0]), suma(p.cu[1]), suma(p.cu[2]), 11);
  const eje = [...suel, ...arriba.slice(1)];
  const n = eje.length - 1;
  const ancho = (i: number) =>
    3 + 3.8 * Math.sin(Math.min(1, i / (n * 0.55)) * (PI / 2)) - (i > n - 3 ? 0.5 : 0);
  const giro = (i: number) => {
    const [a, b] = [eje[Math.max(0, i - 1)]!, eje[Math.min(n, i + 1)]!];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  for (let i = 0; i < n; i++) anillo(s, eje[i]!, giro(i), ancho(i), k, p.t * 1 + i * 0.9, 0, true);
  // Los dos rabillos.
  for (const o of [-0.5, 0.3])
    s.trazo(
      [eje[0]!, [eje[0]![0] - 6, eje[0]![1] + o * 6], [eje[0]![0] - 11, eje[0]![1] + o * 11]],
      [2, 0.6],
      PATA[k]!,
      { luz: -0.05 },
    );
  for (let i = 0; i < n; i++)
    anillo(s, eje[i]!, giro(i), ancho(i), k, p.t * 1 + i * 0.9, (i % 2) * 0.05, false);

  // La cabeza: antenas, tenazas y el racimo de ojos.
  const gh = girado(eje[n]!, p.gira);
  for (const [l, luz] of [
    [-3, -0.14],
    [0, 0.06],
  ] as const) {
    const v = Math.sin(p.t + l) * 2;
    s.trazo(
      curva(gh(2, -5), gh(6 + l, -18), gh(21 + l * 2, -21 + v + l), 10),
      [1.8, 0.8],
      PATA[k]!,
      { luz },
    );
  }
  const b = p.boca * 3.4;
  for (const [l, luz] of [
    [3, -0.16],
    [0, 0.04],
  ] as const)
    s.trazo(
      curva(
        gh(3 + l * 0.6, 3.6),
        gh(14 + l * 0.4, 7 + b * 1.3 + l * 0.5),
        gh(14 + l * 0.3 - b * 0.6, -1.4 + b * 1.9),
        9,
      ),
      (u) => 5 * (1 - u) ** 0.6 + 0.9,
      C.tenaza,
      { luz: luz + 0.08 },
    );
  s.masa([bulto(...gh(0, 0), 6.6, 6.2, p.gira), bulto(...gh(4, 0.6), 4.6, 4.2)], PLACA[k]!, {
    luz: 0.08,
  });
  for (const [x, y] of [
    [2.6, -1.8],
    [4.8, -1],
    [3.4, 0.4],
  ] as const)
    s.punto(...gh(x, y), p.ojo > 0.5 ? '#f4ffb0' : '#120a0c');
  s.punto(...gh(1.4, -2.4), p.ojo > 0.5 ? '#7cb424' : '#120a0c');
  if (p.boca > 0.3) {
    const o = gh(9, 4 + b * 0.6);
    s.punto(o[0], o[1] + 1, C.baba[2]).punto(o[0], o[1] + 2 + ((p.t * 2) % 3), C.baba[1]);
  }
  return s;
}

/** Enroscado. `u`: 1, aún suelto; 0, cerrado. */
function rosca(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const X = X0 - 2;
  const n = 21;
  const eje = Array.from({ length: n + 1 }, (_, i): Pt => {
    const q = i / n;
    const a = PI * 0.6 + q * (5.2 - u * 2.4);
    const r = 23 - q * 14 + u * 9 * q;
    return [X + Math.cos(a) * r * 1.25, Math.min(suelo - 5, suelo - 12 + Math.sin(a) * r * 0.45)];
  });
  const giro = (i: number) => {
    const [a, b] = [eje[Math.max(0, i - 1)]!, eje[Math.min(n, i + 1)]!];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  const orden = Array.from({ length: n + 1 }, (_, i) => i).sort((a, b) => eje[a]![1] - eje[b]![1]);
  for (const i of orden) {
    const g = girado(eje[i]!, giro(i));
    const w = 3 + 3 * Math.sin(Math.min(1, i / (n * 0.5)) * (PI / 2));
    s.trazo([g(0, 0), g(0.6, w + 4)], [2, 0.7], PATA[k]!, { luz: -0.1 });
    s.trazo([g(0, 0), g(0.6, -w - 3)], [2, 0.7], PATA[k]!, { luz: 0 });
    s.masa([bulto(eje[i]![0], eje[i]![1], w, w * 0.9)], PLACA[k]!, {
      luz: (i % 2) * 0.05 - 0.04,
      sombra: 1.1,
    });
  }
  const gh = girado(eje[n]!, giro(n));
  s.masa([bulto(...gh(2, 0), 5.4, 4.8)], PLACA[k]!, { luz: 0.08 });
  for (const y of [-1.4, 1]) s.trazo([gh(5, y * 2), gh(10, y * 1.4)], [2.4, 0.8], C.tenaza);
  s.punto(...gh(4, -1), '#120a0c').punto(...gh(5, 0.4), '#120a0c');
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const ciempiesArt = porColor(2, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const ECHA = m({
    dx: -4,
    cu: [
      [20, -2],
      [-10, -44],
      [6, -42],
    ],
    gira: 0,
    boca: 1,
  });
  const MUERDE = m({
    dx: 10,
    cu: [
      [6, -24],
      [24, -36],
      [39, -12],
    ],
    gira: 0.9,
    boca: 1,
  });
  const CIERRA = m({
    dx: 11,
    cu: [
      [6, -22],
      [24, -32],
      [40, -8],
    ],
    gira: 0.9,
    boca: 0,
  });
  const DUELE = m({
    dx: -5,
    cu: [
      [18, -2],
      [-8, -26],
      [2, -36],
    ],
    gira: -0.5,
    boca: 1,
    ojo: 0,
  });
  const CAE = m({
    dx: -2,
    cu: [
      [12, -8],
      [20, -14],
      [33, -6],
    ],
    gira: 0.5,
    boca: 0.6,
    ojo: 0,
    onda: 2,
  });
  return arte(
    'alimana',
    `ciempies${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            cu: [
              [16, 2],
              [4, -32],
              [20 + Math.sin(t) * 1.6, -29 + Math.cos(t) * 1.2],
            ],
            gira: 0.35 + Math.sin(t) * 0.06,
            boca: 0.4 + Math.sin(t * 2) * 0.3,
          }),
        ),
      ),
      windup: hacia(QUIETO, ECHA, 4).map((p, i) => d({ ...p, t: i * 0.9 })),
      strike: [
        con(entre(ECHA, MUERDE, 0.6), (b) =>
          tajo(b, [X0 + 14, suelo - 24], 30, 7, -1.5, -0.2, LUZ),
        ),
        con(CIERRA, (b) => {
          salta(b, [X0 + 58, suelo - 8], 0.35, C.baba, { lejos: 14, alto: 14, n: 12 });
          polvo(b, X0 + 54, suelo, 0.3, 18, POLVO, { n: 6, r: 3 });
        }),
        con(m({ t: 1 }, CIERRA), (b) =>
          salta(b, [X0 + 58, suelo - 8], 0.75, C.baba, { lejos: 16, alto: 14, n: 10 }),
        ),
        d(entre(CIERRA, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [d(DUELE), d(CAE), rosca(k, 1), rosca(k, 0.45), rosca(k, 0)],
    },
    aEscala(K, { foot: X0, chest: 22, span: 44 }),
  );
});
