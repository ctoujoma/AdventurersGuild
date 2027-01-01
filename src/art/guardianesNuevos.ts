/**
 * Guardianes nuevos, dibujados por código (a prueba, a la espera de que el usuario elija): uno por
 * rumbo. El Astado (bosque), la Lechuza del Ventisquero (sierra), el Sapo Abuelo (marismas) y la
 * Campana Rota (ruinas). El mismo contrato que `bichos.ts`: mirando a la derecha, con los pies en
 * la última fila y `seq` de quieto, carga, golpe, herido y caída. Aún no los usa el juego.
 */
import type { FoeArt } from './foes';
import { masAstado, masCampana, masLechuza, masSapo } from './guardianesMas';
import { PixelBuffer, bayer } from './pixel';
import {
  arte,
  azar,
  bulto,
  codo,
  girado,
  llama,
  mezcla,
  modela,
  pieza,
  porColor,
  rama,
  tono,
  tramo,
  type Pt,
} from './pinceles';

const PI = Math.PI;
/** Los pasos de quieto: `n` momentos de una vuelta entera. */
const vuelta = <T>(n: number, f: (t: number, i: number) => T): T[] =>
  Array.from({ length: n }, (_, i) => f((i / n) * PI * 2, i));

// ---------- El Astado (bosque) ----------

const A = {
  w: 126,
  h: 86,
  x: 50,
  pelo: ['#14110f', '#231f18', '#38332a', '#504939', '#6d654c', '#8f8764'],
  musgo: ['#14211a', '#213a28', '#345638', '#4f7a45', '#7aa352', '#b0cf74'],
  hueso: ['#3b342c', '#6b604e', '#9d9076', '#ccc09f', '#f0e8cb'],
  cuerna: ['#1d1512', '#3a2a22', '#5d4735', '#846a4e', '#b09372'],
  fuego: ['#1c6d62', '#38c39c', '#9dffd4', '#f6fff2'],
} as const;

/** Las cuernas, desde lo alto del cráneo: cada rama, sus puntos y su grueso. */
const CUERNA: readonly { pts: readonly Pt[]; g: readonly [number, number] }[] = [
  {
    pts: [
      [0, 0],
      [-5, -5],
      [-10, -11],
      [-9, -18],
      [-3, -23],
    ],
    g: [3.8, 1.4],
  },
  {
    pts: [
      [-5, -5],
      [2, -9],
      [6, -14],
    ],
    g: [2.4, 1],
  },
  {
    pts: [
      [-9, -10],
      [-17, -12],
      [-22, -17],
    ],
    g: [2.6, 1],
  },
  {
    pts: [
      [-17, -12],
      [-24, -11],
    ],
    g: [1.8, 1],
  },
  {
    pts: [
      [-9, -17],
      [-16, -21],
    ],
    g: [2, 1],
  },
];
const PUNTAS: readonly Pt[] = [
  [-3, -24],
  [6, -15],
  [-22, -18],
  [-16, -22],
];

export interface PoseAstado {
  t?: number;
  dx?: number;
  /** Cuánto baja el cuerpo (respira, se agazapa, cae). */
  baja?: number;
  /** La cabeza respecto a su sitio, y cuánto la agacha (radianes). */
  cab?: Pt;
  gira?: number;
  /** Cuántas de las ocho puntas tienen fuego (con decimales, a medias). */
  luces?: number;
  /** El alto de las llamas. */
  llama?: number;
  /** Los cascos: cuánto se mueve cada uno (delante cerca y lejos, detrás cerca y lejos). */
  pies?: readonly Pt[];
  ojo?: number;
  /** La estela de la cornada, 0–1. */
  estela?: number;
  /** Tendido: las patas recogidas. */
  tumbado?: boolean;
}

function astado(p: PoseAstado): PixelBuffer {
  const b = new PixelBuffer(A.w, A.h);
  const t = p.t ?? 0;
  const suelo = A.h - 2;
  const X = A.x + (p.dx ?? 0);
  const by = suelo - 29 + (p.baja ?? 0);
  const pies = p.pies ?? [];
  const pata = (n: number, hx: number, hy: number, px: number, lejos: boolean, atras: boolean) => {
    const [mx, my] = pies[n] ?? [0, 0];
    const h: Pt = [X + hx, by + hy];
    const z: Pt = p.tumbado
      ? [X + hx + (atras ? 15 : 14), suelo - 1]
      : [X + px + mx, Math.min(suelo - 1, suelo - 1 - my)];
    const c = p.tumbado ? ([h[0] + 7, suelo - 5] as Pt) : codo(h, z, 13, 14, atras ? 1 : -1);
    const luz = lejos ? -0.28 : -0.06;
    pieza(b, (q) => {
      modela(
        q,
        [...tramo(h, c, atras ? 5 : 4, 1.8), bulto(c[0], c[1], 2.1), ...tramo(c, z, 1.5, 1.2)],
        A.pelo,
        { luz },
      );
      // El casco, de hueso oscuro.
      q.rect(Math.round(z[0]) - 2, Math.round(z[1]) - 1, 5, 2, A.cuerna[lejos ? 0 : 1]);
      q.set(Math.round(z[0]) + 1, Math.round(z[1]) - 1, A.cuerna[2]);
    });
  };
  pata(1, 11, 2, 16, true, false);
  pata(3, -17, 1, -16, true, true);

  const hombro: Pt = [X + 12, by - 3];
  const nuca: Pt = [X + 21 + (p.cab?.[0] ?? 0), by - 15 + (p.cab?.[1] ?? 0)];
  const g = girado(nuca, p.gira ?? 0);
  // Las cuernas: la de lejos, del revés y más oscura, detrás de la cabeza.
  const puntas: Pt[] = [];
  const cuerna = (lejos: boolean) => {
    const en = ([x, y]: Pt): Pt => (lejos ? g(5 - x * 0.82, -5 + y * 0.94) : g(1 + x, -5 + y));
    pieza(b, (q) => {
      for (const r of CUERNA)
        rama(q, r.pts.map(en), r.g[0] - (lejos ? 0.6 : 0), r.g[1], A.cuerna, lejos ? -0.28 : 0.08);
    });
    // Musgo colgando de las ramas.
    for (const [mx, my, l] of [
      [-9, -12, 4],
      [-14, -13, 6],
      [-20, -16, 3],
      [2, -11, 3],
    ] as const) {
      const [x, y] = en([mx, my]);
      for (let j = 1; j <= l; j++)
        b.set(
          x + Math.sin(t + mx + j * 0.6) * 0.7,
          y + j,
          A.musgo[lejos ? 1 : j < 2 ? 4 : j > l - 2 ? 2 : 3],
        );
    }
    for (const q of PUNTAS) puntas.push(en(q));
  };
  cuerna(true);

  // La cola, un mechón de musgo.
  pieza(b, (q) =>
    modela(q, tramo([X - 24, by - 5], [X - 29, by + 2 + Math.sin(t)], 3, 1.6), A.musgo, {
      luz: -0.1,
    }),
  );
  // El cuerpo y el cuello, de una pieza.
  const pelo = (x: number, y: number) =>
    (azar(Math.floor((x - X + y * 0.35) / 2) * 17 + Math.floor((y - by) / 4) * 7) - 0.5) * 0.24;
  pieza(b, (q) => {
    modela(
      q,
      [
        bulto(X - 15, by - 2, 11, 9.5, 0.1),
        bulto(X - 3, by - 2, 14, 8.6),
        bulto(X + 9, by - 2, 10.5, 11, -0.3),
        ...tramo(hombro, [nuca[0] - 2, nuca[1] + 2], 8, 4.6),
      ],
      A.pelo,
      { tex: pelo },
    );
    // Se le ven las costillas: hueso bajo el pelo, en el hueco del costado.
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 8; j++) {
        const x = X - 9 + i * 4 + Math.sin((j / 7) * PI) * 1.8;
        q.setIfFilled(Math.round(x), by - 2 + j, A.hueso[j < 2 ? 1 : j < 5 ? 2 : 0]);
        q.setIfFilled(Math.round(x) + 1, by - 2 + j, A.pelo[0]);
      }
  });
  // El lomo de musgo, con flecos que cuelgan por los lados y bajo el cuello.
  pieza(
    b,
    (q) => {
      for (let i = 0; i < 46; i++) {
        const u = i / 45;
        const x = X - 26 + i;
        const sube = Math.max(0, hombro[1] - nuca[1] - 3) * 0.95;
        const alto = by - 9 - Math.sin(u * PI) * 1.6 - (u > 0.72 ? ((u - 0.72) / 0.28) * sube : 0);
        const l = 4 + azar(Math.floor(i / 3) * 5 + 2) * 7 + Math.sin(t + i * 0.8) * 0.8;
        for (let j = 0; j < l; j++)
          q.set(
            x,
            Math.round(alto + j + (u < 0.08 ? 3 : 0)),
            tono(A.musgo, 0.86 - (j / l) * 0.62 - (i % 3 === 2 ? 0.16 : 0), x, j, 0.7),
          );
      }
    },
    A.musgo[0],
  );
  pieza(
    b,
    (q) => {
      for (let i = 0; i < 12; i++) {
        const u = i / 11;
        const x = mezcla(hombro[0] + 5, nuca[0] + 1, u);
        const y = mezcla(hombro[1] + 2, nuca[1] + 6, u);
        const l = 5 + azar(i * 7) * 8 * (1 - u * 0.6);
        for (let j = 0; j < l; j++)
          q.set(
            Math.round(x + Math.sin(t + j * 0.35 + i) * 0.6),
            Math.round(y + j),
            tono(A.musgo, 0.62 - (j / l) * 0.5, i, j, 0.7),
          );
      }
    },
    A.musgo[0],
  );
  pata(0, 9, 4, 9, false, false);
  pata(2, -17, 3, -22, false, true);

  // La cabeza: un cráneo de ciervo, con el hocico largo.
  pieza(b, (q) => {
    const oreja = [g(-2, -2), g(-9, -4), g(-7, 1)];
    q.poly(oreja, (x, y) => tono(A.pelo, 0.6, x, y));
  });
  pieza(b, (q) =>
    modela(
      q,
      [
        bulto(...g(2, -1), 6, 5.2, (p.gira ?? 0) + 0.4),
        ...tramo(g(5, 1), g(14, 8), 3.6, 2.3),
        bulto(...g(2, 4), 3.4, 2.6, 0.4),
      ],
      A.hueso,
      { luz: 0.1 },
    ),
  );
  // Las grietas, la nariz y la cuenca, con su luz.
  const pt = (x: number, y: number, c: string) => {
    const [a, z] = g(x, y);
    b.set(Math.floor(a), Math.floor(z), c);
  };
  for (const [x, y] of [
    [13, 6.6],
    [14, 7.4],
    [12, 6.4],
  ] as const)
    pt(x, y, '#1b1512');
  for (let i = 0; i < 5; i++) pt(7 + i * 1.4, 5.6 + i * 1.1, A.hueso[1]);
  const [ox, oy] = g(4, -1);
  b.ellipse(ox, oy, 2.8, 2.6, '#0b0f10');
  const on = p.ojo ?? 1;
  if (on > 0) {
    b.set(Math.floor(ox), Math.floor(oy), on > 0.5 ? A.fuego[3] : A.fuego[1]);
    if (on > 0.5) {
      b.set(Math.floor(ox) + 1, Math.floor(oy), A.fuego[2]);
      b.set(Math.floor(ox), Math.floor(oy) - 1, A.fuego[1]);
      b.set(Math.floor(ox) - 1, Math.floor(oy), A.fuego[1]);
    }
  }
  cuerna(false);
  // Los fuegos fatuos, de punta en punta (de atrás adelante).
  const luces = p.luces ?? 4;
  [6, 2, 7, 3, 4, 0, 5, 1].forEach((n, i) => {
    const k = Math.max(0, Math.min(1, luces - i));
    if (!k) return;
    const [x, y] = puntas[n]!;
    llama(b, x, y + 1, Math.round((p.llama ?? 6) * (0.5 + k * 0.5)), t * 2 + i * 1.7, A.fuego);
  });
  if (p.estela !== undefined)
    // Dos surcos de luz, gruesos en medio, por donde ha pasado la cuerna.
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 80; i++) {
        const u = i / 79;
        const v = u - (p.estela * 1.5 - 0.8);
        if (v < 0 || v > 0.8) continue;
        const a = -1.35 + u * 2.05;
        const r = 47 + j * 6;
        const g = Math.sin((v / 0.8) * PI) * (j ? 1.4 : 2.4);
        for (let q = 0; q < g; q++)
          b.set(
            X + 8 + Math.cos(a) * (r - q),
            by + Math.sin(a) * (r - q) * 0.62,
            A.fuego[q ? 1 : 2],
          );
      }
  return b;
}

/**
 * El Astado, guardián del bosque: un ciervo enorme de musgo y hueso, con el cráneo pelado y las
 * cuernas como dos árboles secos. Los fuegos fatuos de las puntas avisan: se encienden todos,
 * de uno en uno, y entonces baja la cuerna y embiste. Al morir dobla las patas y se apagan.
 */
export const astadoArt = porColor(1, () => {
  const a = astado;
  const cae = [
    a({ t: 1, dx: -4, cab: [-5, -3], gira: -0.35, luces: 3, ojo: 0.4 }),
    a({
      t: 2,
      dx: -4,
      baja: 6,
      cab: [-3, 0],
      gira: -0.2,
      luces: 2,
      ojo: 0.4,
      pies: [
        [3, 0],
        [2, 0],
        [-3, 0],
        [-2, 0],
      ],
    }),
    a({ t: 3, dx: -3, baja: 15, cab: [2, 0], gira: 0.05, luces: 1, ojo: 0.4, tumbado: true }),
    a({
      t: 4,
      dx: -2,
      baja: 20,
      cab: [6, 3],
      gira: 0.3,
      luces: 1,
      llama: 4,
      ojo: 0,
      tumbado: true,
    }),
    a({ t: 5, dx: -2, baja: 21, cab: [8, 7], gira: 0.42, luces: 0, ojo: 0, tumbado: true }),
  ];
  const base = arte(
    'bestia',
    'astado',
    {
      idle: vuelta(10, (t) => {
        const s = Math.sin(t);
        return a({
          t,
          baja: s > 0.3 ? 1 : 0,
          cab: [0, s > 0 ? 1 : 0],
          gira: Math.sin(t - 0.7) * 0.035,
        });
      }),
      windup: [
        a({ t: 1, dx: -2, baja: 1, cab: [-2, -2], gira: -0.18, luces: 5 }),
        a({
          t: 2,
          dx: -4,
          baja: 2,
          cab: [-4, -3],
          gira: -0.3,
          luces: 6.5,
          llama: 7,
          pies: [[5, 6]],
        }),
        a({
          t: 3,
          dx: -5,
          baja: 3,
          cab: [-5, -3],
          gira: -0.36,
          luces: 8,
          llama: 8,
          pies: [[5, 9]],
        }),
        a({ t: 4, dx: -6, baja: 4, cab: [-4, -1], gira: -0.3, luces: 8, llama: 9, pies: [[2, 0]] }),
      ],
      strike: [
        a({
          t: 5,
          dx: 4,
          baja: 4,
          cab: [4, 9],
          gira: 0.95,
          luces: 8,
          llama: 8,
          estela: 0.3,
          pies: [
            [7, 4],
            [9, 6],
            [-6, 0],
            [-4, 0],
          ],
        }),
        a({
          t: 6,
          dx: 9,
          baja: 5,
          cab: [5, 13],
          gira: 1.25,
          luces: 8,
          llama: 7,
          estela: 0.65,
          pies: [
            [6, 0],
            [8, 0],
            [-7, 0],
            [-6, 0],
          ],
        }),
        a({
          t: 7,
          dx: 9,
          baja: 4,
          cab: [5, 11],
          gira: 1.1,
          luces: 6,
          estela: 1.05,
          pies: [
            [4, 0],
            [5, 0],
            [-5, 0],
            [-4, 0],
          ],
        }),
        a({ t: 8, dx: 4, baja: 1, cab: [2, 2], gira: 0.2, luces: 5 }),
      ],
      hurt: [
        a({ t: 1, dx: -4, cab: [-5, -3], gira: -0.35, luces: 3, ojo: 0.4 }),
        a({ t: 2, dx: -5, baja: 2, cab: [-6, 0], gira: -0.22, luces: 2, ojo: 0.4 }),
        a({ t: 3, dx: -3, baja: 1, cab: [-2, 1], gira: 0.06, luces: 3 }),
        a({ t: 4, dx: -1 }),
      ],
      down: [...cae, cae[4]!],
    },
    { foot: A.x, chest: 30, span: 58, big: true },
  );
  return masAstado(base, astado);
});

// ---------- La Lechuza del Ventisquero (sierra) ----------

const L = {
  w: 134,
  h: 74,
  x: 58,
  pluma: ['#39445f', '#62748f', '#93a6bf', '#bfcedd', '#e2ebf2', '#fbfeff'],
  sombra: ['#1c2236', '#303b57', '#4c5b7c', '#6f819f', '#97a8bf'],
  cara: ['#5b6785', '#93a3bc', '#c6d3e0', '#edf4f9', '#ffffff'],
  ojo: ['#6b2c08', '#c86a10', '#ffb52a', '#fff0a0'],
  pico: ['#17151f', '#3a3644', '#6d6878'],
  hielo: ['#3d7fb0', '#7cc4e6', '#c9f0fb', '#ffffff'],
} as const;

export interface PoseLechuza {
  t?: number;
  dx?: number;
  dy?: number;
  /** Más ancha y baja (1, normal; menos, agachada). */
  alto?: number;
  /** Las alas: 0, plegadas; 1, abiertas del todo y en alto; -1, batidas hacia delante. */
  ala?: number;
  /** La cabeza: cuánto se mueve y se ladea. */
  cab?: Pt;
  gira?: number;
  /** Los ojos: 1, redondos; 0, cerrados. */
  ojo?: number;
  pico?: number;
  /** La ventisca, 0–1. */
  nieve?: number;
  /** Volcada (radianes). */
  cae?: number;
  /** Plumas sueltas. */
  plumas?: number;
}

function lechuza(p: PoseLechuza): PixelBuffer {
  const b = new PixelBuffer(L.w, L.h);
  const t = p.t ?? 0;
  const k = p.alto ?? 1;
  const suelo = L.h - 2;
  const pie: Pt = [L.x + (p.dx ?? 0), suelo - (p.dy ?? 0)];
  const g = girado(pie, p.cae ?? 0);
  const cae = p.cae ?? 0;
  const ab = p.ala ?? 0;
  // Las barras oscuras del plumaje, en escamas.
  const barra = (x: number, y: number) => {
    const j = Math.floor(y / 4);
    const u = (((x + (j % 2) * 3) % 6) + 6) % 6;
    return ((y % 4) + 4) % 4 > 2 && u > 1 && u < 5 ? -0.24 : 0;
  };
  /** Un ala abierta: el brazo y siete plumas largas en abanico. `lado`: -1, la de cerca (atrás). */
  const alaAbierta = (lado: number) => {
    const lejos = lado > 0;
    const o = g(lado * 13, -36 * k);
    const u = Math.abs(ab);
    const base = ab > 0 ? mezcla(0.9, -0.75, u) : mezcla(0.9, 0.1, u);
    pieza(b, (q) => {
      for (let i = 0; i < 8; i++) {
        const v = i / 7;
        const an = base + v * (ab > 0 ? 1.25 : 0.95);
        const l = (lejos ? 28 : 33) * (0.72 + 0.28 * Math.sin((1 - v) * 2.2)) * (0.6 + 0.4 * u);
        const punta: Pt = [
          o[0] + lado * Math.cos(an) * l + (ab < 0 ? 12 * u : 0),
          o[1] + Math.sin(an) * l,
        ];
        const m: Pt = [
          mezcla(o[0], punta[0], 0.55),
          mezcla(o[1], punta[1], 0.55) - (ab > 0 ? 2 : 0),
        ];
        pieza(
          q,
          (r) =>
            rama(
              r,
              [o, m, punta],
              7.5,
              3.4,
              lejos ? L.sombra : L.pluma,
              (lejos ? 0 : 0.12) - v * 0.12,
            ),
          i % 2 ? L.pluma[1] : L.sombra[1],
        );
        // La punta, oscura.
        q.setIfFilled(Math.round(punta[0]), Math.round(punta[1]), L.sombra[0]);
        q.setIfFilled(Math.round(punta[0]) - lado, Math.round(punta[1]), L.sombra[1]);
      }
      modela(q, tramo(o, [o[0] + lado * 11, o[1] + Math.sin(base) * 9], 5.4, 4), L.pluma, {
        luz: lejos ? -0.2 : 0.05,
      });
    });
  };
  if (Math.abs(ab) > 0.15) alaAbierta(1);
  // La cola y las garras.
  pieza(b, (q) =>
    modela(q, tramo(g(-13, -10 * k), g(cae < -1 ? -15 : -22, -2), 5, 3), L.sombra, { luz: 0.05 }),
  );
  // El cuerpo: un huevo de plumas, con barras en el lomo y el pecho limpio.
  const cen = g(0, -22 * k);
  pieza(b, (q) =>
    modela(
      q,
      [
        bulto(...g(0, -18 * k), 18.5 + (1 - k) * 8, 17 * k, cae),
        bulto(...g(1, -33 * k), 15.5 + (1 - k) * 5, 13 * k, cae),
      ],
      L.pluma,
      {
        luz: 0.13,
        trama: 0.25,
        tex: (x, y) => barra(x - pie[0], y - pie[1]) * (x > cen[0] + 3 ? 0.5 : 1.1),
      },
    ),
  );
  if (Math.abs(ab) <= 0.15) {
    // El ala plegada, pegada al costado.
    pieza(b, (q) => {
      modela(
        q,
        [
          bulto(...g(-10, -27 * k), 9, 13 * k, 0.22 + cae),
          ...tramo(g(-13, -20 * k), g(-16, -6 * k), 7, 2.6),
        ],
        L.sombra,
        { luz: 0.12, tex: (x, y) => barra(x - pie[0], y - pie[1] + 1) * 1.3 },
      );
    });
    // Los filos de las remeras.
    for (let i = 0; i < 4; i++) {
      const [x, y] = g(-7 - i * 2.6, (-13 + i * 2) * k);
      rama(
        b,
        [
          [x, y - 6],
          [x - 3, y + 2],
        ],
        1,
        1,
        L.sombra,
        i % 2 ? 0.45 : -0.4,
      );
    }
  } else alaAbierta(-1);

  if (Math.abs(cae) < 0.8)
    for (const x of [-7, 6]) {
      const [gx, gy] = g(x, -1);
      pieza(b, (q) => {
        modela(q, [bulto(gx, gy - 3, 5.4, 3.4)], L.pluma, { luz: -0.12 });
        for (const d of [-3, 0, 3]) {
          rama(
            q,
            [
              [gx + d, gy - 2],
              [gx + d * 1.3 + 2, gy],
            ],
            2,
            1.4,
            L.pico,
            0.3,
          );
          q.set(gx + d * 1.3 + 3, gy, L.pico[2]);
        }
      });
    }

  // La cabeza: el disco en forma de corazón, los cuernos de escarcha y los dos ojazos.
  const nuca = g(4 + (p.cab?.[0] ?? 0), -45 * k + (p.cab?.[1] ?? 0));
  const h = girado(nuca, (p.gira ?? 0) + cae);
  pieza(b, (q) => {
    // Los penachos, de hielo.
    for (const [x, d] of [
      [-9, -1],
      [12, 1],
    ] as const)
      q.poly([h(x - 3.5, -7), h(x + d * 4, -19), h(x + 3.5, -6)], (X, Y) =>
        tono(L.hielo, 0.55 + (Y < nuca[1] - 12 ? 0.35 : 0) - (X - nuca[0] - x) * 0.05, X, Y),
      );
    modela(q, [bulto(...h(0, 0), 16.5, 13, 0)], L.pluma, {
      luz: -0.04,
      tex: (x, y) => (azar(x * 3 + y * 11) > 0.82 ? -0.3 : 0),
    });
  });
  pieza(
    b,
    (q) =>
      modela(
        q,
        [bulto(...h(-3, 1), 8.6, 9.6, 0.2, 0.35), bulto(...h(9, 1), 7.6, 9.6, -0.2, 0.35)],
        L.cara,
        {
          luz: 0.12,
        },
      ),
    L.sombra[2],
  );
  const abre = p.ojo ?? 1;
  for (const [x, r] of [
    [-3.4, 5.2],
    [9, 4.6],
  ] as const) {
    const [ox, oy] = h(x, 0);
    if (abre < 0.2) {
      b.hline(Math.round(ox - r + 1), Math.round(oy + 1), Math.round(r * 2 - 2), L.sombra[0]);
      b.hline(Math.round(ox - r + 2), Math.round(oy), Math.round(r * 2 - 4), L.sombra[2]);
      continue;
    }
    b.ellipse(ox, oy, r, r * abre, L.sombra[0]);
    b.ellipse(ox, oy, r - 1, (r - 1) * abre, (_, y, d) => L.ojo[d > 0.7 ? 1 : y < oy ? 2 : 2]);
    b.ellipse(ox + 0.6, oy, 2.1, 2.3 * abre, '#0c0a12');
    b.set(ox - 0.6, oy - 1.6, '#ffffff');
    b.set(ox - r + 2, oy + 1, L.ojo[3]);
  }
  // Las cejas, en uve: siempre enfadada.
  for (const [x0, y0, x1, y1] of [
    [-9, -7, 2, -4],
    [15, -7, 4, -4],
  ] as const) {
    const [a, z] = [h(x0, y0), h(x1, y1)];
    rama(b, [a, z], 2, 1.6, L.sombra, 0.1);
  }
  const pico = p.pico ?? 0;
  pieza(b, (q) => {
    if (pico) q.poly([h(1.6, 6), h(5.4, 6), h(3.8, 9 + pico * 3)], '#8e2434');
    q.poly([h(1, 2), h(6, 2), h(5.4, 6), h(3.8, 9)], (x, y) =>
      tono(L.pico, 0.75 - (y - nuca[1]) * 0.05, x, y),
    );
  });
  if (p.nieve !== undefined)
    // La ventisca: rachas largas y copos que se abren al alejarse.
    for (let i = 0; i < 120; i++) {
      const v = azar(i * 7 + 3);
      const u = p.nieve * 1.3 - v * 0.6;
      if (u <= 0.05 || u > 1) continue;
      const x = pie[0] + 24 + u * 46;
      const y = pie[1] - 27 + (azar(i * 3) - 0.5) * (16 + u * 44) + Math.sin(u * 7 + i) * 2;
      if (y > suelo || x > L.w - 4) continue;
      if (i % 3) {
        const l = 3 + (i % 5);
        b.hline(Math.round(x - l), Math.round(y), l, L.hielo[i % 2 ? 1 : 2]!);
        b.set(x, y, L.hielo[3]);
      } else b.rect(Math.round(x), Math.round(y), 2, 2, L.hielo[3]);
    }
  for (let i = 0; i < (p.plumas ?? 0); i++) {
    const x = pie[0] - 26 + azar(i * 5 + 1) * 54;
    const y = pie[1] - 58 + ((azar(i * 9) * 40 + t * 9) % 56);
    b.line(Math.round(x), Math.round(y), Math.round(x) + 2, Math.round(y) + (i % 2), L.pluma[4]);
  }
  return b;
}

/**
 * La Lechuza del Ventisquero, guardián de la sierra: una bola de plumas blancas con dos ojos como
 * faroles y penachos de hielo. Quieta, ladea la cabeza y parpadea; abre las alas (de golpe es el
 * doble de grande: el aviso) y bate una ventisca hacia delante. Al morir se vuelca de lado.
 */
export const lechuzaArt = porColor(1, () => {
  const l = lechuza;
  const duele: PoseLechuza[] = [
    {
      t: 1,
      dx: -4,
      dy: 0,
      alto: 0.96,
      ala: 0.35,
      cab: [-3, 1],
      gira: -0.24,
      ojo: 0.1,
      pico: 1,
      plumas: 5,
    },
    {
      t: 1.6,
      dx: -5,
      alto: 0.93,
      ala: 0.22,
      cab: [-3, 2],
      gira: -0.16,
      ojo: 0.1,
      pico: 0.6,
      plumas: 7,
    },
  ];
  const cae = [
    l(duele[0]!),
    l({
      t: 1.6,
      dx: -4,
      alto: 0.95,
      ala: 0.5,
      cab: [-3, 2],
      gira: -0.3,
      ojo: 0.5,
      pico: 1,
      plumas: 9,
    }),
    l({ t: 2.2, dx: -2, alto: 0.95, cae: -0.55, cab: [0, 2], gira: -0.1, ojo: 0.4, plumas: 9 }),
    l({ t: 2.9, dx: 6, dy: 14, alto: 0.92, cae: -1.15, cab: [-3, 3], ojo: 0, plumas: 8 }),
    l({ t: 3.6, dx: 8, dy: 19, alto: 0.88, cae: -1.45, cab: [-6, 4], ojo: 0, plumas: 6 }),
    l({ t: 4.4, dx: 8, dy: 19, alto: 0.88, cae: -1.45, cab: [-6, 4], ojo: 0, plumas: 3 }),
  ];
  const base = arte(
    'bestia',
    'lechuza',
    {
      // Respira, ladea la cabeza despacio y parpadea una vez por vuelta.
      idle: vuelta(16, (t, i) =>
        l({
          t,
          alto: 1 - (Math.sin(t * 2) > 0.2 ? 0.02 : 0),
          cab: [0, Math.sin(t * 2) > 0.2 ? 1 : 0],
          gira: i > 7 && i < 14 ? [0.1, 0.24, 0.3, 0.3, 0.2, 0.08][i - 8]! : 0,
          ojo: i === 3 ? 0.1 : i === 2 || i === 4 ? 0.55 : 1,
        }),
      ),
      windup: [
        l({ t: 1, dx: -1, alto: 0.9, ala: 0.3, cab: [0, 2], ojo: 0.8 }),
        l({ t: 1.5, dx: -3, alto: 1, ala: 0.7, cab: [-1, 0], pico: 0.5 }),
        l({ t: 2, dx: -5, alto: 1.03, ala: 1, cab: [-2, 0], gira: -0.08, pico: 1 }),
        l({ t: 2.5, dx: -5, alto: 1.03, ala: 0.93, cab: [-2, 0], gira: -0.1, pico: 1 }),
      ],
      strike: [
        l({ t: 3, dx: 2, alto: 0.95, ala: -0.7, cab: [5, 4], gira: 0.12, pico: 1, nieve: 0.35 }),
        l({ t: 3.5, dx: 4, alto: 0.93, ala: -1, cab: [6, 5], gira: 0.14, pico: 1, nieve: 0.7 }),
        l({ t: 4, dx: 4, alto: 0.94, ala: -0.85, cab: [6, 4], gira: 0.1, pico: 0.6, nieve: 1 }),
        l({ t: 4.5, dx: 2, alto: 0.97, ala: 0.25, cab: [2, 2], nieve: 1.25 }),
      ],
      hurt: [
        l(duele[0]!),
        l(duele[1]!),
        l({ t: 2.4, dx: -3, alto: 0.96, cab: [-1, 1], ojo: 0.5, plumas: 6 }),
        l({ t: 3, dx: -1, plumas: 3 }),
      ],
      down: cae,
    },
    { foot: L.x, chest: 28, span: 46, big: true },
  );
  return masLechuza(base, lechuza);
});

// ---------- El Sapo Abuelo (marismas) ----------

const S = {
  w: 130,
  h: 74,
  x: 48,
  piel: ['#141a14', '#25301f', '#3d4a2a', '#5b6838', '#7f8a4a', '#a9ad65'],
  panza: ['#4a4030', '#786848', '#a89866', '#d2c48c', '#f0e8ba'],
  barro: ['#1a1513', '#2e251f', '#47392c', '#63503a', '#82694a'],
  junco: ['#1b2b1a', '#33502a', '#567a38', '#8aa84e'],
  madera: ['#211814', '#3d2c22', '#5e4632', '#866747', '#ab8a63'],
  luz: ['#8a3a10', '#f09028', '#ffd860', '#fffbe0'],
  lengua: ['#5a1626', '#97293e', '#cf4f5e', '#f08d8a'],
} as const;

export interface PoseSapo {
  t?: number;
  dx?: number;
  /** El alto del cuerpo (1; menos, aplastado). */
  k?: number;
  /** Lo hinchada que tiene la papada, 0–1. */
  papo?: number;
  /** La boca abierta, 0–1, y hasta dónde llega la lengua (px). */
  boca?: number;
  lengua?: number;
  ojo?: number;
  luz?: number;
  /** El farol, lo que se balancea. */
  vaiven?: number;
  /** Panza arriba no: se desinfla. */
  plano?: boolean;
}

function sapo(p: PoseSapo): PixelBuffer {
  const b = new PixelBuffer(S.w, S.h);
  const t = p.t ?? 0;
  const k = p.k ?? 1;
  const suelo = S.h - 2;
  const X = S.x + (p.dx ?? 0);
  const Y = (y: number) => suelo - y * k;
  const verruga = (x: number, y: number) => {
    const [i, j] = [Math.floor((x - X) / 5), Math.floor((suelo - y) / 4)];
    const n = azar(i * 31 + j * 17 + 5);
    if (n < 0.5) return 0;
    const [cx, cy] = [i * 5 + 1 + azar(i + j * 7) * 3, j * 4 + 1 + azar(i * 3 + j) * 2];
    const d = Math.hypot(x - X - cx, suelo - y - cy);
    return d < 1.2 ? 0.26 : d < 2.2 ? -0.16 : 0;
  };
  // Lo que lleva a cuestas: un trozo de embarcadero hundido, con su farol, y juncos.
  const lomo: Pt = [X - 12, Y(38)];
  const junco = (x: number, l: number, n: number) => {
    const v = Math.sin(t + n) * 1.4;
    rama(
      b,
      [
        [x, lomo[1] + 5],
        [x + v * 0.3, lomo[1] - l * 0.5],
        [x + v, lomo[1] - l],
      ],
      1.6,
      1,
      S.junco,
      -0.05 + (n % 2) * 0.2,
    );
    if (n % 2)
      pieza(b, (q) =>
        q.rect(Math.round(x + v) - 1, Math.round(lomo[1] - l) - 1, 2, 5, S.madera[1]),
      );
  };
  [
    [-13, 12, 1],
    [-9, 17, 2],
    [9, 13, 3],
    [13, 9, 4],
  ].forEach(([x, l, n]) => junco(lomo[0] + x!, l!, n!));
  pieza(b, (q) => {
    // Dos postes torcidos y una tabla.
    rama(
      q,
      [
        [lomo[0] - 5, lomo[1] + 4],
        [lomo[0] - 7, lomo[1] - 12],
      ],
      3.4,
      3,
      S.madera,
    );
    rama(
      q,
      [
        [lomo[0] + 4, lomo[1] + 4],
        [lomo[0] + 6, lomo[1] - 23],
      ],
      3.8,
      3,
      S.madera,
      0.05,
    );
    rama(
      q,
      [
        [lomo[0] - 12, lomo[1] - 5],
        [lomo[0] + 11, lomo[1] - 8],
      ],
      2.6,
      2.6,
      S.madera,
      0.12,
    );
    // El brazo del farol.
    rama(
      q,
      [
        [lomo[0] + 5, lomo[1] - 21],
        [lomo[0] + 15, lomo[1] - 22],
      ],
      2,
      1.6,
      S.madera,
    );
  });
  const fx = lomo[0] + 15 + Math.sin(p.vaiven ?? 0) * 3;
  const fy = lomo[1] - 13;
  b.line(
    Math.round(lomo[0] + 15),
    Math.round(lomo[1] - 21),
    Math.round(fx),
    Math.round(fy) - 4,
    S.barro[1],
  );
  const on = p.luz ?? 1;
  pieza(b, (q) => {
    q.rect(Math.round(fx) - 3, Math.round(fy) - 4, 7, 2, S.madera[1]);
    q.rect(Math.round(fx) - 3, Math.round(fy) + 4, 7, 1, S.madera[1]);
    for (let j = -2; j < 4; j++)
      for (let i = -3; i < 4; i++) {
        const d = Math.hypot(i, j - 1);
        q.set(
          Math.round(fx) + i,
          Math.round(fy) + j,
          Math.abs(i) === 3
            ? S.madera[2]
            : on > 0.5
              ? S.luz[d < 1.3 ? 3 : d < 2.6 ? 2 : 1]!
              : on > 0
                ? S.luz[d < 1.3 ? 1 : 0]!
                : '#23222a',
        );
      }
  });

  // La pata de atrás de lejos y las de delante.
  const pata = (x: number, lejos: boolean) =>
    pieza(b, (q) => {
      modela(
        q,
        [
          ...tramo([X + x, Y(16)], [X + x + 3, Y(5)], 5.4 * k + 0.5, 4),
          ...tramo([X + x + 2, suelo - 2.4], [X + x + 9, suelo - 1.6], 2.8, 1.8),
        ],
        S.piel,
        { luz: lejos ? -0.25 : 0, tex: verruga },
      );
      for (let i = 0; i < 3; i++)
        q.rect(X + x + 5 + i * 2.6, suelo - 1, 2, 1, S.piel[lejos ? 1 : 4]!);
    });
  pata(22, true);
  // El cuerpo entero: el lomo, las ancas y la cabezota.
  const boca = p.boca ?? 0;
  const papo = p.papo ?? 0;
  if (papo > 0.05)
    // La papada, detrás de la barbilla: una vejiga pálida.
    pieza(b, (q) =>
      modela(
        q,
        [bulto(X + 24 + papo * 5, Y(14) - papo * 2, 10 + papo * 11, 6 + papo * 9)],
        S.panza,
        {
          luz: 0.08,
          tex: (x) => (papo > 0.4 && (x - X) % 5 === 0 ? -0.1 : 0),
        },
      ),
    );
  pieza(b, (q) => {
    modela(
      q,
      [
        bulto(X - 9, Y(20), 22 + (1 - k) * 12, 19.5 * k, -0.12 * k),
        bulto(X + 6, Y(20), 19 + (1 - k) * 8, 16 * k),
        bulto(X + 19, Y(24) - boca * 2, 15.5, 11.5 * k, -0.08),
      ],
      S.piel,
      { tex: verruga },
    );
    // La panza, clara.
    for (let y = Math.floor(Y(14)); y < suelo; y++)
      for (let x = X - 8; x < X + 26; x++) {
        const d = ((x - X - 9) / 18) ** 2 + ((y - Y(3)) / (11 * k)) ** 2;
        if (d < 1 && q.get(x, y))
          q.set(x, y, tono(S.panza, 0.62 - d * 0.35 - (y - Y(12)) * 0.02, x, y));
      }
  });
  // El barro del lomo, chorreando.
  pieza(
    b,
    (q) => {
      for (let i = -19; i <= 21; i++) {
        const u = i / 21;
        const alto = lomo[1] + 1 + u * u * 9 * k + (i > 0 ? u * 3 : -u * 2);
        const l = 5 + (azar(Math.floor(i / 3) + 40) * 8 + (1 - u * u) * 3) * k;
        for (let j = 0; j < l; j++)
          q.set(
            lomo[0] + i,
            alto + j,
            tono(S.barro, 0.8 - (j / l) * 0.6 + (azar(i * 3 + j * 7) - 0.5) * 0.25, i + 40, j),
          );
      }
    },
    S.barro[0],
  );
  // Musgo en el barro.
  for (let i = 0; i < 16; i++) {
    const x = lomo[0] - 16 + azar(i * 3) * 32;
    const u = (x - lomo[0]) / 21;
    b.setIfFilled(
      Math.round(x),
      Math.round(lomo[1] + 2 + u * u * 9 + azar(i) * 2),
      S.junco[1 + (i % 3)]!,
    );
  }
  // El anca y el pie de atrás.
  pieza(b, (q) => {
    modela(
      q,
      [
        bulto(X - 19, Y(12), 12.5, 11 * k + 1, -0.35),
        ...tramo([X - 24, suelo - 3], [X - 8, suelo - 2], 3.4, 2.2),
      ],
      S.piel,
      { luz: 0.02, tex: verruga },
    );
    for (let i = 0; i < 4; i++) q.rect(X - 12 + i * 3, suelo - 1, 2, 1, S.piel[4]);
  });
  // La boca, de oreja a oreja; abierta, con la lengua.
  const by = Y(21) - boca * 1;
  if (boca > 0.1) {
    pieza(b, (q) => {
      q.poly(
        [
          [X + 11, by],
          [X + 32, by - 2 - boca * 3],
          [X + 33, by + 2],
          [X + 30, by + 4 + boca * 7],
          [X + 18, by + 3 + boca * 5],
        ],
        (x, y) => tono(S.lengua, 0.1 + (y - by) * 0.025, x, y, 0),
      );
    });
    const l = p.lengua ?? 0;
    if (l) {
      const [lx, ly] = [X + 26, by + 2 + boca * 1.5];
      pieza(b, (q) => {
        rama(
          q,
          [
            [lx, ly],
            [lx + l * 0.5, ly - 2],
            [lx + l, ly + 2],
          ],
          4.4,
          3.2,
          S.lengua,
          0.12,
        );
        modela(q, [bulto(lx + l, ly + 2, 4.6, 3.8)], S.lengua, { luz: 0.12 });
      });
      // Las babas.
      for (let i = 0; i < 5; i++)
        b.set(lx + 4 + azar(i) * l, ly + 4 + azar(i * 3 + 1) * 5, S.lengua[3]);
    }
  } else {
    for (let i = 0; i < 24; i++) {
      const u = i / 23;
      const y = by + 1 - Math.sin(u * PI) * -1.5 - u * 1.5;
      b.set(X + 9 + i, y, S.piel[0]);
      if (i % 3) b.setIfFilled(X + 9 + i, Math.round(y) + 1, S.piel[4]);
    }
  }
  b.set(X + 31, Y(27), S.piel[0]);
  // Los ojos, saltones encima de la cabeza; el párpado cae con los años.
  const ojo = p.ojo ?? 0.7;
  for (const [x, lejos] of [
    [27, true],
    [15, false],
  ] as const) {
    const [ox, oy] = [X + x, Y(35) - boca * 2];
    pieza(b, (q) =>
      modela(q, [bulto(ox, oy, lejos ? 5 : 6, lejos ? 4.8 : 5.6)], S.piel, {
        luz: lejos ? -0.1 : 0.08,
      }),
    );
    if (ojo > 0.15) {
      const r = lejos ? 3 : 3.8;
      b.ellipse(ox + 1, oy + 0.4, r, r, (_x, y, d) =>
        y < oy + 0.4 - r + (1 - ojo) * r * 2 ? S.piel[3] : S.luz[d > 0.75 ? 0 : d > 0.35 ? 1 : 2],
      );
      b.hline(Math.round(ox) - 1, Math.round(oy + 0.4 + (1 - ojo)), 4, '#0d0a0c');
    } else {
      b.hline(Math.round(ox) - 3, Math.round(oy) + 1, 7, S.piel[0]);
    }
  }
  pata(9, false);
  return b;
}

/**
 * El Sapo Abuelo, guardián de las marismas: tan viejo que le ha crecido el pantano encima, con los
 * restos de un embarcadero, juncos y un farol que sigue encendido. Hincha la papada como un globo
 * (el aviso) y suelta la lengua de un latigazo. Al morir se desinfla y se apaga el farol.
 */
export const sapoArt = porColor(1, () => {
  const s = sapo;
  const base = arte(
    'alimana',
    'sapo',
    {
      idle: vuelta(12, (t, i) =>
        s({
          t,
          k: Math.sin(t) > 0.2 ? 0.975 : 1,
          papo: 0.22 + 0.16 * Math.sin(t * 2),
          vaiven: Math.sin(t) * 0.5,
          ojo: i === 6 ? 0.1 : 0.7,
        }),
      ),
      windup: [
        s({ t: 1, dx: -1, k: 0.96, papo: 0.5, vaiven: -0.3 }),
        s({ t: 1.4, dx: -3, k: 0.98, papo: 0.8, ojo: 0.9, vaiven: -0.6 }),
        s({ t: 1.8, dx: -4, k: 1.02, papo: 1, ojo: 1, vaiven: -0.8 }),
        s({ t: 2.2, dx: -4, k: 1.03, papo: 0.94, ojo: 1, vaiven: -0.7 }),
      ],
      strike: [
        s({ t: 3, dx: 3, k: 0.96, boca: 1, lengua: 24, ojo: 0.3, vaiven: 0.9 }),
        s({ t: 3.4, dx: 5, k: 0.94, boca: 1, lengua: 43, ojo: 0.3, vaiven: 1.1 }),
        s({ t: 3.8, dx: 4, k: 0.95, boca: 0.8, lengua: 26, ojo: 0.4, vaiven: 0.5 }),
        s({ t: 4.4, dx: 2, k: 0.98, boca: 0.4, lengua: 6, vaiven: -0.3 }),
      ],
      hurt: [
        s({ t: 1, dx: -4, k: 0.9, boca: 0.5, ojo: 0, vaiven: -1.2, luz: 0.4 }),
        s({ t: 1.4, dx: -5, k: 0.93, boca: 0.3, ojo: 0, vaiven: 1.1 }),
        s({ t: 1.8, dx: -3, k: 0.97, papo: 0.3, ojo: 0.3, vaiven: -0.7, luz: 0.4 }),
        s({ t: 2.2, dx: -1, papo: 0.2, vaiven: 0.3 }),
      ],
      down: [
        s({ t: 1, dx: -4, k: 0.9, boca: 0.5, ojo: 0, vaiven: -1.2, luz: 0.4 }),
        s({ t: 1.5, dx: -4, k: 0.95, boca: 0.8, papo: 0.4, ojo: 0.4, vaiven: 1, luz: 1 }),
        s({ t: 2, dx: -4, k: 0.78, boca: 0.6, ojo: 0.3, vaiven: -0.7, luz: 0.4 }),
        s({ t: 2.5, dx: -4, k: 0.6, boca: 0.5, lengua: 8, ojo: 0, vaiven: 0.5, luz: 0.4 }),
        s({ t: 3, dx: -4, k: 0.5, boca: 0.4, lengua: 11, ojo: 0, vaiven: 0.2, luz: 0 }),
        s({ t: 3, dx: -4, k: 0.48, boca: 0.4, lengua: 11, ojo: 0, luz: 0 }),
      ],
    },
    { foot: S.x, chest: 24, span: 60, big: true },
  );
  return masSapo(base, sapo);
});

// ---------- La Campana Rota (ruinas) ----------

const C = {
  w: 122,
  h: 82,
  x: 52,
  bronce: ['#1a1410', '#33261a', '#574024', '#825f30', '#b18742', '#dbb765', '#f6e3a0'],
  verdin: ['#16302c', '#275248', '#3f7d6a', '#6bac8e', '#a4d6b4'],
  madera: ['#1d1512', '#38281f', '#58412f', '#7d6045', '#a38560'],
  hierro: ['#14141c', '#2b2d3a', '#4b4f60', '#777c8e', '#abb0bd'],
  luz: ['#6a1048', '#c8286a', '#ff7a8c', '#ffe0c8'],
} as const;

/** El perfil de la campana: la media anchura a cada altura (0, el hombro; 1, la boca). */
function perfil(v: number): number {
  if (v < 0.12) return mezcla(7, 13.5, Math.sqrt(v / 0.12));
  if (v < 0.7) return mezcla(13.5, 17, ((v - 0.12) / 0.58) ** 1.6);
  return mezcla(17, 23, ((v - 0.7) / 0.3) ** 1.5);
}
const C_ALTO = 40;
/** La grieta: por dónde baja (x propio) según la altura. */
const ZIGZAG = [1, 4, 0, 3.5, 1.5, 5, 1, 4.5, 0.5] as const;
const grieta = (v: number) => {
  const u = Math.max(0, Math.min(0.999, v)) * (ZIGZAG.length - 1);
  const i = Math.floor(u);
  return mezcla(ZIGZAG[i]!, ZIGZAG[i + 1]!, u - i);
};

export interface PoseCampana {
  t?: number;
  dx?: number;
  /** Cuánto sube sobre su altura de flotar. */
  dy?: number;
  /** Cuánto se inclina (radianes; más, la boca hacia atrás). */
  gira?: number;
  /** El badajo, lo que va por su cuenta. */
  badajo?: number;
  /** Lo abierto del ojo y lo que brilla la grieta. */
  ojo?: number;
  brilla?: number;
  /** Las ondas del toque, 0–1. */
  toque?: number;
  /** Se parte: cuánto se separan las mitades. */
  parte?: number;
  /** Las cadenas: cuánto cuelgan muertas (1, por el suelo) y hacia dónde vuelan. */
  suelta?: number;
  vuelo?: number;
}

function campana(p: PoseCampana): PixelBuffer {
  const b = new PixelBuffer(C.w, C.h);
  const t = p.t ?? 0;
  const suelo = C.h - 2;
  const a = p.gira ?? 0;
  // El eje de giro, en el yugo.
  const o: Pt = [C.x + (p.dx ?? 0), suelo - 58 - (p.dy ?? 0)];
  const g = girado(o, a);
  const brilla = p.brilla ?? 0.6;
  const cadena = (sale: Pt, largo: number, n: number, lejos: boolean) => {
    let [x, y] = sale;
    let an = PI / 2 + (p.vuelo ?? 0) * (0.8 + n * 0.12) + Math.sin(t + n * 1.9) * 0.16;
    const col = lejos
      ? [C.hierro[0], C.hierro[1], C.hierro[2]]
      : [C.hierro[1], C.hierro[3], C.hierro[4]];
    const s = p.suelta ?? 0;
    const pts: Pt[] = [];
    for (let i = 0; i < largo; i++) {
      pts.push([x, y]);
      const giro = Math.sin(t + n * 1.9 - i * 0.22) * 0.05 - (an - PI / 2) * 0.03;
      an += giro;
      x += Math.cos(an) * 1.5;
      y += Math.sin(an) * 1.5;
      if (y > suelo - 1) {
        y = suelo - 1;
        x += (n % 2 ? 1 : -1) * 1.2 * (s ? 1 : 0.6);
      }
    }
    pieza(b, (q) =>
      pts.forEach(([X, Y], i) => {
        // Eslabones: uno de frente, uno de canto.
        if (i % 3 === 0) q.rect(Math.round(X) - 1, Math.round(Y), 3, 1, col[1]!);
        else if (i % 3 === 1) {
          q.set(Math.round(X) - 1, Math.round(Y), col[2]!);
          q.set(Math.round(X) + 1, Math.round(Y), col[0]!);
        } else q.set(Math.round(X), Math.round(Y), col[1]!);
      }),
    );
    // El garfio de la punta.
    const [hx, hy] = pts.at(-1)!;
    const m = lejos ? -1 : 1;
    pieza(b, (q) => {
      for (let i = 0; i <= 18; i++) {
        const w = (i / 18) * 4.1;
        const r = 4.2;
        const X = hx + m * (r - Math.cos(w) * r) - m * 1;
        const Y = Math.min(suelo - 1, hy + Math.sin(w) * r + 1);
        q.set(X, Y, col[i > 13 ? 2 : 1]!);
        if (i < 12) q.set(X + m, Y, col[0]!);
      }
    });
  };
  const muerta = p.suelta ?? 0;
  if (muerta < 1) {
    cadena(g(12, 20), 17, 1, true);
    cadena(g(-13, 24), 14, 2, true);
  }

  // Cada píxel, de vuelta a la campana sin girar: así se inclina sin deformarse.
  const [ca, sa] = [Math.cos(a), Math.sin(a)];
  const parte = p.parte ?? 0;
  const dentro = new PixelBuffer(C.w, C.h);
  const fuera = new PixelBuffer(C.w, C.h);
  /** Partida, cada mitad (`solo`: -1 o 1) se vuelca hacia fuera sobre su canto. */
  const metal = (x: number, y: number, solo: number) => {
    const [dx, dy] = [x + 0.5 - o[0], y + 0.5 - o[1]];
    let u = dx * ca + dy * sa;
    let w = -dx * sa + dy * ca - 8;
    if (solo) {
      const [px, py] = [u - solo * (20 + parte * 0.5), w - C_ALTO];
      const an = solo * parte * 0.07;
      u = px * Math.cos(an) + py * Math.sin(an) + solo * 20;
      w = py * Math.cos(an) - px * Math.sin(an) + C_ALTO;
    }
    // La boca, por dentro: una elipse oscura con el borde.
    const e = (u / 22) ** 2 + ((w - C_ALTO) / 4.6) ** 2;
    if (e < 1 && !parte)
      dentro.set(
        x,
        y,
        tono(C.bronce, 0.02 + Math.max(0, (w - C_ALTO) / 4.6) * 0.18 + brilla * 0.05, x, y),
      );
    const v = w / C_ALTO;
    if (v < 0 || v > 1.06) return;
    if (solo && (u > grieta(v) ? 1 : -1) !== solo) return;
    const r = perfil(Math.min(1, v));
    const combado = Math.sqrt(Math.max(0, 1 - (u / r) ** 2)) * 2.6;
    if (Math.abs(u) > r || w > C_ALTO + combado - 1.5) return;
    const n = u / r;
    // El metal: un brillo largo a la izquierda y otro de rebote en el canto.
    let luz = 0.52 - n * 0.36 - n * n * 0.16 + Math.max(0, 1 - Math.abs(n + 0.48) * 5) * 0.3;
    if (n > 0.86) luz += 0.16;
    if (v < 0.1) luz += 0.12;
    // Las molduras.
    const vv = v - (combado / C_ALTO) * 0.5;
    for (const m of [0.14, 0.2, 0.68, 0.86])
      if (Math.abs(vv - m) < 0.016) luz -= 0.34;
      else if (Math.abs(vv - m + 0.028) < 0.014) luz += 0.16;
    // Los relieves de la faja: rombos.
    if (vv > 0.71 && vv < 0.83 && Math.floor(u + 40) % 5 === 2) luz -= 0.22;
    const moho = azar(Math.floor((u + 40) / 2) * 13 + Math.floor(w / 3) * 5);
    const chorro = azar(Math.floor((u + 40) / 2) * 3 + 1);
    const verde = moho > 0.9 || (chorro > 0.72 && vv > 0.2 && vv < 0.22 + (chorro - 0.7) * 1.7);
    const cerca = Math.abs(u - grieta(Math.min(1, v)));
    if (v > 0.1 && cerca < 1.4 + v * 0.5 && !parte) {
      // La grieta, con lo que hay dentro asomando.
      fuera.set(
        x,
        y,
        cerca < 0.9 ? (brilla > 0.8 ? C.luz[2] : brilla > 0.3 ? C.luz[1] : C.luz[0]) : C.bronce[0],
      );
      return;
    }
    if (v > 0.1 && cerca < 3 && brilla > 0.5) luz += 0.12;
    fuera.set(x, y, tono(verde ? C.verdin : C.bronce, luz + (verde ? 0.05 : 0), x, y, 0.5));
  };
  for (const solo of parte ? [-1, 1] : [0])
    for (let y = 0; y < C.h; y++) for (let x = 0; x < C.w; x++) metal(x, y, solo);
  pieza(b, (q) => q.blit(dentro, 0, 0));
  // El badajo: una lágrima de hierro, que asoma por debajo.
  if (muerta < 1) {
    const [bx, by] = [g(0, 40), girado(g(0, 40), a * 0.4 + (p.badajo ?? 0))(0, 12)];
    pieza(b, (q) => {
      rama(q, [bx, by], 2.4, 2.4, C.hierro, 0.05);
      modela(q, [bulto(by[0], by[1], 4.2, 4.6)], C.hierro, { luz: 0.08 });
    });
  }
  pieza(b, (q) => q.blit(fuera, 0, 0));
  // El yugo: la viga partida de la que colgaba.
  // (Partida, cae rodando delante.)
  const viga =
    parte > 5 ? girado([o[0] - 3, suelo - 5], -0.1) : parte ? girado([o[0], o[1] + 5], 0.35) : g;
  pieza(b, (q) => {
    rama(q, [viga(-19, 1), viga(17, -1)], 7, 6, C.madera, 0.02);
    for (const [x, y] of [
      [-20, -2],
      [-21, 1],
      [18, -3],
      [20, 0],
    ] as const) {
      const [X, Y] = viga(x, y);
      q.rect(Math.round(X), Math.round(Y), 2, 1, C.madera[3]);
    }
    for (const x of [-9, 8]) rama(q, [viga(x, -4), viga(x, 4)], 3, 3, C.hierro, 0.05);
  });
  if (!parte) pieza(b, (q) => rama(q, [g(-4, 6), g(0, 3), g(4, 6)], 3, 3, C.bronce, 0.05));
  // El ojo, en lo ancho de la grieta.
  const ojo = p.ojo ?? 1;
  if (!parte) {
    const [ox, oy] = g(2.6, 8 + C_ALTO * 0.47);
    const [rx, ry] = [6.4, Math.max(0.6, 5 * ojo)];
    pieza(
      b,
      (q) =>
        q.ellipse(ox, oy, rx, ry, (x, y, d) =>
          ojo < 0.2 ? C.luz[0] : d > 0.78 ? C.luz[0] : tono(C.luz, 1 - d * 0.62, x, y, 0.3),
        ),
      C.bronce[0],
    );
    if (ojo > 0.3) b.ellipse(ox + 1.2, oy, 1.5, ry * 0.78, '#14060f');
    if (ojo > 0.3) b.set(ox - 1.4, oy - 1.8, '#ffffff');
  }
  if (muerta < 1) {
    cadena(g(-17, 31), 15, 3, false);
    cadena(g(16, 31), 17, 4, false);
  } else {
    cadena([o[0] - 21, suelo - 4], 13, 2, false);
    cadena([o[0] + 24, suelo - 3], 13, 3, false);
  }
  if (p.toque !== undefined)
    // Las ondas del toque: arcos que salen de la boca.
    for (let j = 0; j < 3; j++) {
      const u = p.toque - j * 0.24;
      if (u <= 0 || u > 1) continue;
      const [cx, cy] = g(0, 46);
      const r = 14 + u * 40;
      for (let i = 0; i <= 90; i++) {
        const w = -0.85 + (i / 90) * 1.55;
        const [x, y] = [cx + Math.cos(w) * r, cy + Math.sin(w) * r];
        if (y > suelo || (u > 0.6 && bayer(Math.round(x), Math.round(y)) < (u - 0.6) * 1.8))
          continue;
        b.set(x, y, C.luz[u < 0.4 ? 3 : 2]);
        b.set(x - 1, y, C.luz[u < 0.6 ? 2 : 1]);
      }
    }
  return b;
}

/**
 * La Campana Rota, guardián de las ruinas: la campana mayor de una abadía hundida, que flota con la
 * viga y las cadenas a rastras. Por la grieta mira un ojo. Se echa atrás del todo (el aviso) y da
 * el toque: las ondas barren lo de delante. Al morir se le cierra el ojo, cae y se parte en dos.
 */
export const campanaArt = porColor(1, () => {
  const c = campana;
  const rota = c({ t: 4, dx: -2, dy: -16, gira: 0, parte: 9, suelta: 1, ojo: 0, brilla: 0 });
  const base = arte(
    'grande',
    'campana',
    {
      idle: vuelta(12, (t) =>
        c({
          t,
          dy: Math.round(Math.sin(t) * 1.5),
          gira: Math.sin(t) * 0.07,
          badajo: Math.sin(t - 1) * 0.2,
          brilla: 0.5 + 0.4 * Math.sin(t * 2),
        }),
      ),
      windup: [
        c({ t: 1, dx: -2, dy: 1, gira: 0.22, badajo: -0.2, brilla: 0.7, vuelo: 0.15 }),
        c({ t: 1.4, dx: 0, dy: 2, gira: 0.5, badajo: -0.4, brilla: 0.9, vuelo: 0.3 }),
        c({ t: 1.8, dx: 2, dy: 3, gira: 0.72, badajo: -0.5, brilla: 1, vuelo: 0.4, ojo: 1.15 }),
        c({ t: 2.2, dx: 2, dy: 3, gira: 0.76, badajo: -0.5, brilla: 1, vuelo: 0.4, ojo: 1.15 }),
      ],
      strike: [
        c({ t: 3, dx: 2, dy: 0, gira: -0.35, badajo: -0.5, brilla: 1, toque: 0.2, vuelo: -0.5 }),
        c({ t: 3.4, dx: 0, dy: 1, gira: -0.6, badajo: -0.3, brilla: 1, toque: 0.55, vuelo: -0.7 }),
        c({ t: 3.8, dx: 0, dy: 1, gira: -0.42, badajo: 0.3, brilla: 1, toque: 0.9, vuelo: -0.4 }),
        c({ t: 4.2, dx: 1, dy: 0, gira: 0.12, badajo: 0.2, brilla: 0.7, toque: 1.25 }),
      ],
      hurt: [
        c({ t: 1, dx: -4, dy: 1, gira: 0.3, badajo: 0.6, ojo: 0.1, brilla: 0.2, vuelo: 0.4 }),
        c({ t: 1.4, dx: -5, dy: 0, gira: -0.16, badajo: -0.6, ojo: 0.1, brilla: 0.2, vuelo: -0.2 }),
        c({ t: 1.8, dx: -3, dy: 0, gira: 0.14, badajo: 0.4, ojo: 0.5, brilla: 0.4 }),
        c({ t: 2.2, dx: -1, gira: -0.05 }),
      ],
      down: [
        c({ t: 1, dx: -4, dy: 1, gira: 0.3, badajo: 0.6, ojo: 0.1, brilla: 0.2, vuelo: 0.4 }),
        c({ t: 1.4, dx: -4, dy: 2, gira: -0.28, badajo: -0.6, ojo: 0.5, brilla: 1, vuelo: -0.3 }),
        c({ t: 1.8, dx: -3, dy: -5, gira: 0.1, badajo: 0.1, ojo: 0.1, brilla: 0.2 }),
        c({ t: 2.4, dx: -2, dy: -15, gira: 0, parte: 3, suelta: 1, ojo: 0, brilla: 0 }),
        rota,
        rota,
      ],
    },
    { foot: C.x, chest: 32, span: 52, big: true, vuela: 7 },
  );
  return masCampana(base, campana);
});

/** Los guardianes nuevos, por su rumbo (para las herramientas). */
export const GUARDIANES_NUEVOS: Readonly<Record<string, () => FoeArt>> = {
  astado: astadoArt,
  lechuza: lechuzaArt,
  sapo: sapoArt,
  campana: campanaArt,
};
