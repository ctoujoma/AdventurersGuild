/**
 * Enemigos corrientes nuevos, dibujados por código (a prueba, a la espera de que el usuario elija):
 * la Bruja del pantano, el Mímico, el Fuego fatuo, la Seta brincadora, el Canto rodante y la
 * Armadura hueca. El mismo contrato que `bichos.ts`: mirando a la derecha, con los pies en la
 * última fila (los que vuelan, con aire debajo) y `seq` de quieto, carga, golpe, herido y caída.
 * Aún no los usa el juego.
 */
import type { FoeArt } from './foes';
import { PixelBuffer } from './pixel';
import {
  arte,
  azar,
  bulto,
  deshecho,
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

const HIERRO = ['#14141c', '#2b2d3a', '#4b4f60', '#777c8e', '#abb0bd', '#e2e6ee'] as const;

// ---------- La Bruja del pantano (marismas y encargos) ----------

const BR = {
  w: 94,
  h: 50,
  x: 30,
  pico: ['#3a3026', '#7a6a4c', '#b8a679', '#e6dab0'],
  luz: ['#8a3a10', '#f09028', '#ffd860', '#fffbe0'],
  colores: [
    {
      paja: ['#14180f', '#262d18', '#414a24', '#657035', '#929a50', '#c3c37c'],
      trapo: ['#1a1224', '#2e2040', '#4a355f', '#6d5384'],
      ojo: '#ffd860',
      bruma: ['#2f6a3a', '#5fae4e', '#a8e070', '#e6ffb8'],
    },
    {
      paja: ['#1a1310', '#33241a', '#553d29', '#7f603d', '#ab8a58', '#d8bd86'],
      trapo: ['#201012', '#401c20', '#6a2c2c', '#96483c'],
      ojo: '#9dffd4',
      bruma: ['#5a2a6a', '#9048a8', '#c884dc', '#f4d4ff'],
    },
  ],
} as const;

interface PoseBruja {
  t?: number;
  dx?: number;
  /** El alto del bulto (1) y lo hinchada que está (0). */
  k?: number;
  gordo?: number;
  cab?: Pt;
  gira?: number;
  pico?: number;
  ojo?: boolean;
  farol?: number;
  bruma?: number;
}

function bruja(c: (typeof BR.colores)[number], p: PoseBruja): PixelBuffer {
  const b = new PixelBuffer(BR.w, BR.h);
  const t = p.t ?? 0;
  const k = p.k ?? 1;
  const f = p.gordo ?? 0;
  const suelo = BR.h - 2;
  const X = BR.x + (p.dx ?? 0);
  // La caña de la que cuelga el farol, a la espalda y por encima.
  const caña: Pt[] = [
    [X - 6, suelo - 18 * k],
    [X - 7, suelo - 36 * k],
    [X - 12, suelo - 43 * k],
    [X - 18, suelo - 40 * k],
  ];
  pieza(b, (q) => rama(q, caña, 2, 1.2, BR.pico, -0.15));
  // Las patas, de garza.
  for (const x of [-3, 5])
    pieza(b, (q) => {
      rama(
        q,
        [
          [X + x, suelo - 7],
          [X + x + 1, suelo - 1],
        ],
        1.6,
        1.4,
        BR.pico,
        -0.1,
      );
      q.hline(X + x, suelo - 1, 5, BR.pico[1]);
    });
  // El bulto de juncos: capas de paja que cuelgan, de abajo arriba.
  const capa = (y0: number, y1: number, r0: number, r1: number, l: number, n: number) =>
    pieza(
      b,
      (q) => {
        const r = Math.max(r0, r1);
        for (let x = -Math.ceil(r) - 1; x <= r + 1; x++) {
          const u = x / r;
          if (Math.abs(u) > 1) continue;
          const techo = y0 + u * u * (y1 - y0) * 0.75;
          const fin =
            y1 +
            (azar(Math.floor((x + 40) / 2) * 7 + n) - 0.35) * l +
            Math.sin(t + x * 0.5 + n) * 0.7;
          for (let y = techo; y < fin; y++) {
            const v = (y - techo) / Math.max(1, fin - techo);
            const hebra = azar((x + 40) * 5 + n * 3) - 0.5;
            q.set(
              X - 1 + x,
              Math.round(y),
              tono(c.paja, 0.78 - v * 0.5 - u * 0.28 + hebra * 0.3, x + 40, y, 0.4),
            );
          }
        }
      },
      c.paja[0],
    );
  const H = (y: number) => suelo - y * k;
  capa(H(17), H(4), 11 + f * 5, 13 + f * 6, 5, 1);
  capa(H(24), H(11), 10 + f * 6, 12 + f * 6, 5, 2);
  capa(H(30), H(18), 7 + f * 4, 10 + f * 5, 4, 3);
  // El pañuelo de harapos, y la joroba.
  const cu = girado([X + 5 + (p.cab?.[0] ?? 0), H(26) + (p.cab?.[1] ?? 0)], p.gira ?? 0);
  // El pico, largo, que baja; la cabeza va dentro de la capucha, a oscuras.
  const ab = (p.pico ?? 0) * 0.3;
  const pico = girado(cu(3, 1), (p.gira ?? 0) + 0.32);
  const abajo = girado(cu(3, 2), (p.gira ?? 0) + 0.36 + ab * 1.6);
  pieza(b, (q) => {
    q.poly([abajo(0, -1), abajo(12, 0), abajo(0, 1.6)], (x, y) => tono(BR.pico, 0.25, x, y));
  });
  pieza(b, (q) => {
    q.poly([pico(0, -3), pico(8, -1.6), pico(17, 1), pico(8, 1.4), pico(0, 2)], (x, y) =>
      tono(BR.pico, 0.92 - (y - pico(0, 0)[1]) * 0.06 - (x - X) * 0.008, x, y),
    );
  });
  pieza(b, (q) => {
    modela(q, [bulto(...cu(-2, -1), 7.4, 6.4, 0.3), bulto(...cu(-7, 2), 6, 5, 0.4)], c.trapo, {
      luz: 0.12,
    });
    // La punta de la capucha, caída hacia atrás.
    rama(q, [cu(-3, -5), cu(-8, -8), cu(-13, -5)], 5, 1.4, c.trapo, 0.1);
    q.ellipse(...cu(1.5, 0), 3.6, 3.8, '#0c0810');
  });
  if (p.ojo ?? true) {
    const [x, y] = cu(2, -0.5);
    b.rect(Math.floor(x), Math.floor(y), 2, 2, c.ojo);
    b.set(Math.floor(x) - 3, Math.floor(y), c.ojo);
  }
  // El farol.
  const [fx, fy] = [caña[3]![0] + Math.sin(p.farol ?? 0) * 2, caña[3]![1] + 3];
  pieza(b, (q) => {
    q.rect(Math.round(fx) - 2, Math.round(fy), 5, 6, HIERRO[1]);
    q.rect(Math.round(fx) - 1, Math.round(fy) + 1, 3, 4, c.bruma[1]);
    q.rect(Math.round(fx) - 1, Math.round(fy) + 2, 2, 2, c.bruma[3]);
  });
  if (p.bruma !== undefined)
    // La bruma que escupe: bolas que crecen y se deshacen.
    for (let i = 0; i < 16; i++) {
      const u = p.bruma * 1.45 - azar(i * 5 + 2) * 0.8;
      if (u <= 0 || u > 1) continue;
      const q = new PixelBuffer(BR.w, BR.h);
      const [bx, by] = pico(16, 1);
      modela(
        q,
        [
          bulto(
            bx + u * 25,
            Math.min(suelo - 4, by + (azar(i * 3) - 0.5) * 22 * u + u * 2),
            2.4 + u * 4.4,
          ),
        ],
        c.bruma,
        { luz: 0.2 },
      );
      b.blit(deshecho(q, Math.max(0, u - 0.45) * 1.5), 0, 0);
    }
  return b;
}

/** Lo que queda de la bruja: el montón de juncos, el farol apagado y una ranita que asoma. */
function monton(c: (typeof BR.colores)[number], rana: number): PixelBuffer {
  const b = new PixelBuffer(BR.w, BR.h);
  const suelo = BR.h - 2;
  const X = BR.x - 2;
  pieza(
    b,
    (q) => {
      for (let x = -17; x <= 17; x++) {
        const l = Math.max(1, 10 * (1 - (x / 18) ** 2) + (azar(x * 3 + 60) - 0.5) * 4);
        for (let j = 0; j < l; j++)
          q.set(
            X + x,
            suelo - 1 - j,
            tono(
              c.paja,
              0.25 + (j / 10) * 0.55 - x * 0.012 + (azar(x * 7 + 90) - 0.5) * 0.3,
              x + 40,
              j,
            ),
          );
      }
      for (const [x, d] of [
        [-14, -6],
        [-5, -4],
        [9, 5],
        [15, 7],
      ] as const)
        rama(
          q,
          [
            [X + x, suelo - 4],
            [X + x + d, suelo - 11],
          ],
          1.4,
          1,
          c.paja,
          0.25,
        );
    },
    c.paja[0],
  );
  pieza(b, (q) => {
    modela(q, [bulto(X + 9, suelo - 5, 7, 3.6, 0.2)], c.trapo, { luz: 0.12 });
  });
  pieza(b, (q) => {
    q.rect(X + 22, suelo - 6, 5, 5, HIERRO[1]);
    q.rect(X + 23, suelo - 5, 3, 3, '#23222a');
  });
  if (rana > 0) {
    const y = suelo - 9 - Math.round(rana * 3);
    const v = ['#1c3a1c', '#3a7a34', '#74b84c', '#c0e87c'] as const;
    pieza(b, (q) => {
      modela(q, [bulto(X - 2, y, 4, 2.8), bulto(X + 1, y - 2, 2.8, 2.2)], v, { luz: 0.1 });
      q.set(X, y - 4, v[3]);
      q.set(X + 3, y - 4, v[3]);
    });
    b.set(X + 3, y - 3, '#0c0a12');
    b.set(X, y - 3, '#0c0a12');
  }
  return b;
}

/**
 * La Bruja del pantano: un bulto de juncos y harapos con pico de garza, a oscuras bajo la capucha y
 * con el farol colgando de una caña. Se hincha (el aviso) y escupe una bruma. Al morir solo queda el
 * montón de juncos… y la ranita que lo llevaba.
 */
export const brujaArt = porColor(BR.colores.length, (k) => {
  const c = BR.colores[k]!;
  const a = (p: PoseBruja) => bruja(c, p);
  return arte(
    'alimana',
    'bruja',
    {
      idle: vuelta(10, (t) =>
        a({
          t,
          k: Math.sin(t) > 0.3 ? 0.97 : 1,
          cab: [0, Math.sin(t) > 0 ? 1 : 0],
          gira: Math.sin(t - 0.6) * 0.05,
          farol: Math.sin(t),
        }),
      ),
      windup: [
        a({ t: 1, dx: -1, k: 0.95, gordo: 0.25, cab: [-1, 0], gira: -0.15, farol: -0.6 }),
        a({ t: 1.6, dx: -2, k: 1.02, gordo: 0.65, cab: [-2, -1], gira: -0.4, farol: -1 }),
        a({ t: 2.2, dx: -3, k: 1.05, gordo: 1, cab: [-3, -1], gira: -0.6, farol: -1.3 }),
        a({ t: 2.8, dx: -3, k: 1.04, gordo: 0.92, cab: [-3, -1], gira: -0.62, farol: -1.1 }),
      ],
      strike: [
        a({ t: 3, dx: 2, k: 0.92, cab: [4, 2], gira: -0.1, pico: 1, farol: 1.2, bruma: 0.4 }),
        a({ t: 3.5, dx: 3, k: 0.9, cab: [5, 3], gira: -0.06, pico: 1, farol: 1.4, bruma: 0.75 }),
        a({ t: 4, dx: 2, k: 0.93, cab: [4, 2], pico: 0.7, farol: 0.6, bruma: 1.05 }),
        a({ t: 4.5, dx: 1, k: 0.97, cab: [1, 0], farol: -0.3, bruma: 1.3 }),
      ],
      hurt: [
        a({ t: 1, dx: -3, k: 0.92, cab: [-3, 0], gira: -0.5, pico: 1, ojo: false, farol: -1.5 }),
        a({ t: 1.5, dx: -4, k: 0.9, cab: [-3, 1], gira: -0.3, pico: 0.6, ojo: false, farol: 1.4 }),
        a({ t: 2, dx: -2, k: 0.96, cab: [-1, 1], farol: -0.8 }),
      ],
      down: [
        a({ t: 1, dx: -3, k: 0.92, cab: [-3, 0], gira: -0.5, pico: 1, ojo: false, farol: -1.5 }),
        a({ t: 2, dx: -2, k: 0.7, gordo: 0.4, cab: [0, 2], gira: 0.2, ojo: false, farol: 1 }),
        a({ t: 3, dx: -1, k: 0.46, gordo: 0.7, cab: [1, 3], gira: 0.4, ojo: false }),
        monton(c, 0),
        monton(c, 0.5),
        monton(c, 1),
      ],
    },
    { foot: BR.x, chest: 18, span: 28 },
  );
});

// ---------- El Mímico (ruinas y encargos) ----------

const M = {
  w: 90,
  h: 54,
  x: 34,
  boca: ['#1c0812', '#4a1024', '#8a2038'],
  diente: ['#8a7a5c', '#d8cca0', '#fff8e0'],
  lengua: ['#5a1626', '#97293e', '#cf4f5e', '#f08d8a'],
  colores: [
    {
      tabla: ['#1d1210', '#3e2519', '#673f26', '#8f5e35', '#b98449', '#dcae6a'],
      metal: ['#3a2a10', '#7a5a1c', '#c0942e', '#ecc956', '#fff0a4'],
    },
    {
      tabla: ['#12141f', '#232a3e', '#394560', '#566683', '#7e90a8', '#adbccb'],
      metal: ['#1c1a22', '#45444f', '#7a7a86', '#b0b2bc', '#e4e6ea'],
    },
  ],
} as const;

interface PoseMimico {
  t?: number;
  dx?: number;
  dy?: number;
  /** La tapa: 0, cerrada; 1, de par en par. */
  abre?: number;
  /** El cofre entero, volcado (radianes) sobre su base. */
  gira?: number;
  /** Lo que sale la lengua (px); con `cuelga`, lacia. */
  lengua?: number;
  cuelga?: boolean;
  ojo?: number;
  /** Aplastado (1, normal). */
  k?: number;
}

function mimico(c: (typeof M.colores)[number], p: PoseMimico): PixelBuffer {
  const b = new PixelBuffer(M.w, M.h);
  const t = p.t ?? 0;
  const suelo = M.h - 2;
  const k = p.k ?? 1;
  const abre = p.abre ?? 0;
  const g0 = girado([M.x + (p.dx ?? 0), suelo - (p.dy ?? 0)], p.gira ?? 0);
  const g = (x: number, y: number) => g0(x, y * k);
  const [A, B] = [-14, 14];
  /** Una cara de tablas, con sus vetas y sus herrajes. */
  const tablas = (
    q: PixelBuffer,
    en: (x: number, y: number) => Pt,
    y0: number,
    y1: number,
    curva: number,
    luz: number,
  ) => {
    const paso = 0.5;
    for (let y = y0; y <= y1; y += paso)
      for (let x = A; x <= B; x += paso) {
        const u = (x - A) / (B - A);
        const alza = curva * (1 - (2 * u - 1) ** 4);
        const yy = mezcla(y0 - alza, y1, (y - y0) / (y1 - y0));
        const [X, Y] = en(x, yy);
        const v = (y - y0) / (y1 - y0);
        const junta = Math.abs(((y - y0) % 4) - 3.6) < 0.4;
        const hierro = Math.abs(Math.abs(x) - 9.5) < 1.6 || y > y1 - 1.6 || y < y0 + 0.2;
        const veta = (azar(Math.floor(x / 3) * 7 + Math.floor((y - y0) / 4) * 13) - 0.5) * 0.18;
        const l = 0.74 - v * 0.34 - u * 0.28 + luz;
        q.set(
          Math.floor(X),
          Math.floor(Y),
          hierro
            ? tono(c.metal, l + 0.05, X, Y, 0.3)
            : tono(c.tabla, l + veta - (junta ? 0.3 : 0), X, Y, 0.3),
        );
      }
  };
  // La tapa, con bisagra atrás (a la izquierda) y abierta hacia atrás.
  const bis = g(A, -14);
  const tapa = girado(bis, (p.gira ?? 0) - abre * 1.25);
  const enTapa = (x: number, y: number) => tapa(x - A, (y + 14) * k);
  // Cuatro patitas de garra.
  for (const x of [-10, -3, 4, 11]) {
    const [px, py] = g(x, 0);
    const m = Math.sin(t * 2 + x) > 0.5 && !p.gira && !p.dy ? 1 : 0;
    pieza(b, (q) => {
      q.rect(Math.round(px) - 1, Math.round(py) - 3 - m, 3, 3, c.tabla[1]);
      q.set(Math.round(px) + 2, Math.round(py) - 1 - m, M.diente[1]);
      q.set(Math.round(px), Math.round(py) - 1 - m, M.diente[1]);
    });
  }
  // Por dentro: la garganta a oscuras y, dentro, un ojo.
  if (abre > 0.05) {
    // Desencajado, el fondo se mete hacia la bisagra: ya no hay boca, solo un cofre abierto.
    const hondo = girado(bis, (p.gira ?? 0) - abre * 0.62)(
      28 * Math.cos(abre * 0.62) * (abre > 1 ? Math.max(0.35, 1 - (abre - 1) * 1.7) : 1),
      0,
    );
    pieza(b, (q) => {
      q.poly(
        [g(A + 1, -13), enTapa(A + 2, -15), enTapa(B - 1, -15), hondo, g(B - 1, -13)],
        (x, y) => tono(M.boca, 0.62 - (y - bis[1] + 14) * 0.02 - (x - bis[0]) * 0.008, x, y),
      );
    });
  }
  pieza(b, (q) => tablas(q, enTapa, -20, -14, 3, 0.1));
  // Los dientes de arriba, colgando de la tapa.
  const diente = (
    q: PixelBuffer,
    en: (x: number, y: number) => Pt,
    x: number,
    y: number,
    l: number,
    s: number,
  ) =>
    q.poly([en(x - 1.9, y), en(x + 1.9, y), en(x + 0.4, y + l * s)], (X, Y) =>
      tono(M.diente, 0.85 - (Y % 3) * 0.1, X, Y),
    );
  const sale = Math.min(1, abre * 2.2 + 0.35);
  pieza(b, (q) => {
    [-11, -6, -1, 4, 9, 13].forEach((x, i) =>
      diente(q, enTapa, x, -14, (i % 2 ? 3.4 : 5) * sale, 1),
    );
  });
  if (abre > 0.3 && (p.ojo ?? 1) > 0) {
    const m = girado(bis, (p.gira ?? 0) - abre * 0.55);
    const [ox, oy] = m(12, -1);
    pieza(
      b,
      (q) => q.ellipse(ox, oy, 3.4, 3.2, (_x, _y, d) => (d > 0.6 ? '#e0a020' : '#ffe070')),
      M.boca[0],
    );
    b.rect(Math.round(ox), Math.round(oy) - 2, 1, 4, '#14060c');
  }
  // El cajón.
  pieza(b, (q) => tablas(q, g, -13, -2, 0, 0));
  pieza(b, (q) => {
    [-8.5, -3.5, 1.5, 6.5, 11.5].forEach((x, i) =>
      diente(q, g, x, -12.6, (i % 2 ? 3.2 : 4.6) * sale, -1),
    );
  });
  // La cerradura: en reposo, un ojo que brilla por el agujero.
  const [cx, cy] = g(3, -8);
  pieza(b, (q) => {
    q.rect(Math.round(cx) - 2, Math.round(cy) - 2, 6, 6, c.metal[2]);
    q.rect(Math.round(cx) - 2, Math.round(cy) - 2, 6, 1, c.metal[4]);
  });
  b.rect(
    Math.round(cx),
    Math.round(cy),
    2,
    3,
    abre < 0.3 && (p.ojo ?? 1) > 0.5 ? '#ffd040' : '#14060c',
  );
  const l = p.lengua ?? 0;
  if (l > 0) {
    const [lx, ly] = g(9, -13);
    const v = Math.sin(t * 2) * 1.6;
    const pts: Pt[] = p.cuelga
      ? [
          [lx - 3, ly],
          [lx + 5, ly + 1],
          [lx + 7, Math.min(suelo - 2, ly + 8)],
          [lx + 7 + l * 0.5, suelo - 2],
        ]
      : [
          [lx - 6, ly - 1],
          [lx + 4, ly - 4 + v],
          [lx + l * 0.6, ly - 1 - v],
          [lx + l, ly + 2 + v],
        ];
    pieza(b, (q) => rama(q, pts, 4.6, 2.6, M.lengua, 0.14));
    for (let i = 1; i < 5; i++) {
      const q = pts[Math.min(3, i)]!;
      if (!p.cuelga) b.set(q[0] - 3, q[1] + 4 + ((i + Math.round(t * 3)) % 3), M.lengua[3]);
    }
  }
  return b;
}

/**
 * El Mímico: un cofre de tesoro que espera con la cerradura encendida. De quieto apenas asoma los
 * dientes; abre la tapa de par en par (el aviso) y salta a morder. Al morir se desencaja, con la
 * lengua fuera.
 */
export const mimicoArt = porColor(M.colores.length, (k) => {
  const c = M.colores[k]!;
  const a = (p: PoseMimico) => mimico(c, p);
  return arte(
    'alimana',
    'mimico',
    {
      // Casi un cofre: de tanto en tanto se le escapa la tapa y se relame.
      idle: Array.from({ length: 14 }, (_, i) =>
        a({
          t: i * 0.45,
          abre: [0, 0, 0, 0, 0, 0.05, 0.12, 0.2, 0.22, 0.2, 0.22, 0.14, 0.05, 0][i]!,
          lengua: [0, 0, 0, 0, 0, 0, 0, 7, 10, 11, 8, 0, 0, 0][i]!,
          k: i === 12 ? 0.94 : 1,
        }),
      ),
      windup: [
        a({ t: 1, dx: -1, k: 0.9, abre: 0.15 }),
        a({ t: 1.5, dx: -2, abre: 0.5, gira: -0.06, lengua: 9 }),
        a({ t: 2, dx: -3, abre: 0.95, gira: -0.14, lengua: 13 }),
        a({ t: 2.5, dx: -3, abre: 1, gira: -0.17, lengua: 15 }),
      ],
      strike: [
        a({ t: 3, dx: 8, dy: 7, abre: 0.85, gira: 0.16, lengua: 16 }),
        a({ t: 3.4, dx: 17, dy: 4, abre: 0.4, gira: 0.3 }),
        a({ t: 3.8, dx: 18, dy: 0, abre: 0, gira: 0.05, k: 0.9 }),
        a({ t: 4.2, dx: 8, dy: 2, abre: 0.08, gira: -0.04 }),
      ],
      hurt: [
        a({ t: 1, dx: -4, dy: 2, abre: 0.45, gira: -0.2, lengua: 8, ojo: 0.1 }),
        a({ t: 1.5, dx: -5, abre: 0.3, gira: -0.1, ojo: 0.1 }),
        a({ t: 2, dx: -2, abre: 0.08, k: 0.93 }),
      ],
      down: [
        a({ t: 1, dx: -4, dy: 2, abre: 0.45, gira: -0.2, lengua: 8, ojo: 0.1 }),
        a({ t: 1.5, dx: -4, dy: 5, abre: 0.9, gira: -0.28, lengua: 12, ojo: 0.1 }),
        a({ t: 2, dx: -3, abre: 1.15, k: 0.86, lengua: 5, cuelga: true, ojo: 0 }),
        a({ t: 2.5, dx: -3, abre: 1.4, k: 0.95, lengua: 14, cuelga: true, ojo: 0 }),
        a({ t: 2.5, dx: -3, abre: 1.38, k: 0.95, lengua: 18, cuelga: true, ojo: 0 }),
      ],
    },
    { foot: M.x, chest: 12, span: 30 },
  );
});

// ---------- El Fuego fatuo (marismas y bosque) ----------

const F = {
  w: 62,
  h: 47,
  x: 22,
  hueso: ['#3b342c', '#7a6e5a', '#b8ab8c', '#e4dabb', '#fffbe6'],
  colores: [
    ['#12506a', '#1ea0b8', '#6fe8e0', '#e8fffa'],
    ['#2c5a14', '#5fae28', '#b4ec5c', '#fbffd8'],
    ['#54186e', '#a03cc4', '#e88cf4', '#ffeaff'],
  ],
} as const;

interface PoseFatuo {
  t?: number;
  dx?: number;
  dy?: number;
  /** El tamaño del fuego (1) y hacia dónde lo echa el aire (px). */
  fuego?: number;
  cola?: number;
  boca?: number;
  gira?: number;
  ojo?: boolean;
}

function fatuo(c: (typeof F.colores)[number], p: PoseFatuo): PixelBuffer {
  const b = new PixelBuffer(F.w, F.h);
  const t = p.t ?? 0;
  const f = p.fuego ?? 1;
  const cy = F.h - 16 - (p.dy ?? 0);
  const cx = F.x + (p.dx ?? 0);
  const cola = p.cola ?? 0;
  if (f > 0) {
    // El fuego: capas de fuera adentro, con las lenguas que suben y se mecen.
    const capa = (r: number, alto: number, col: string) => {
      for (let y = -alto; y <= r * 0.95; y += 0.5)
        for (let x = -r - 14; x <= r + 14; x += 0.5) {
          const v = y < 0 ? -y / alto : 0;
          const ox = cola * v * v + Math.sin(t * 2 + v * 4.5) * 2 * v;
          const l =
            y < 0
              ? r * (1 - v ** 1.5) * (1 + 0.16 * Math.sin(v * 9 - t * 3))
              : Math.sqrt(Math.max(0, r * r - y * y));
          if (Math.abs(x - ox) <= l) b.set(cx + x, cy + y, col);
        }
    };
    capa(9.6 * f, 21 * f, c[0]);
    capa(8.4 * f, 18 * f, c[1]);
    capa(6.8 * f, 13 * f, c[2]);
    capa(4.6 * f, 8 * f, c[3]);
    // Lenguas sueltas a los lados y chispas que suben.
    for (const [x, d] of [
      [-7, 0],
      [7, 2],
    ] as const)
      llama(b, cx + x * f + cola * 0.3, cy - 4 * f, Math.round(8 * f), t * 2 + d, c);
    for (let i = 0; i < 6; i++) {
      const u = (azar(i * 7) + t / (PI * 2)) % 1;
      b.set(cx + (azar(i * 3) - 0.5) * 18 + cola * u, cy - 6 - u * 20, c[u > 0.6 ? 1 : 2]);
    }
  }
  const g = girado([cx + 1, cy + 1], p.gira ?? 0);
  const boca = p.boca ?? 0;
  // La mandíbula, suelta por debajo.
  pieza(b, (q) => {
    modela(q, tramo(g(-1, 6 + boca * 4), g(5, 6 + boca * 4), 2, 1.8), F.hueso, { luz: -0.05 });
  });
  pieza(b, (q) => {
    modela(q, [bulto(...g(-0.5, -1), 7, 6), bulto(...g(3, 3), 4.4, 3.2)], F.hueso, { luz: 0.12 });
  });
  for (let i = 0; i < 3; i++) {
    const [x, y] = g(1.4 + i * 2, 5.2);
    b.set(x, y, F.hueso[0]);
  }
  for (const [x, r] of [
    [-0.6, 2.3],
    [4.6, 1.8],
  ] as const) {
    const [ox, oy] = g(x, 0);
    b.ellipse(ox, oy, r, r + 0.2, '#0c0a14');
    if (p.ojo ?? true) {
      b.set(ox, oy, c[3]);
      b.set(ox - 1, oy, c[2]);
      b.set(ox, oy - 1, c[2]);
    }
  }
  b.set(...g(2.4, 2.6), '#0c0a14');
  return b;
}

/**
 * El Fuego fatuo: una calavera pequeña que flota envuelta en llamas. Se encoge y se aviva (el
 * aviso) y embiste dejando cola. Al morir se le apaga el fuego y la calavera rueda por el suelo.
 */
export const fatuoArt = porColor(F.colores.length, (k) => {
  const c = F.colores[k]!;
  const a = (p: PoseFatuo) => fatuo(c, p);
  return arte(
    'muerto',
    'fatuo',
    {
      idle: vuelta(10, (t) =>
        a({
          t,
          dy: Math.round(Math.sin(t) * 1.6),
          cola: Math.sin(t) * 2,
          gira: Math.sin(t - 1) * 0.06,
        }),
      ),
      windup: [
        a({ t: 1, dx: -1, fuego: 0.8, cola: 1 }),
        a({ t: 1.6, dx: -3, dy: 1, fuego: 0.7, boca: 0.4, gira: -0.15 }),
        a({ t: 2.2, dx: -5, dy: 2, fuego: 1.12, boca: 0.9, cola: 3, gira: -0.25 }),
        a({ t: 2.8, dx: -5, dy: 2, fuego: 1.22, boca: 1, cola: 3, gira: -0.28 }),
      ],
      strike: [
        a({ t: 3.2, dx: 7, dy: -1, fuego: 1.05, cola: -16, boca: 1, gira: 0.2 }),
        a({ t: 3.7, dx: 18, dy: -4, fuego: 1, cola: -20, boca: 0.8, gira: 0.3 }),
        a({ t: 4.2, dx: 19, dy: -3, fuego: 1.1, cola: -8, gira: 0.15 }),
        a({ t: 4.7, dx: 8, dy: 0, fuego: 0.95, cola: 6 }),
      ],
      hurt: [
        a({ t: 1, dx: -4, dy: 1, fuego: 0.55, cola: 7, boca: 1, gira: -0.4, ojo: false }),
        a({ t: 1.6, dx: -5, dy: 0, fuego: 0.7, cola: 4, boca: 0.5, gira: 0.2, ojo: false }),
        a({ t: 2.2, dx: -2, fuego: 0.85, gira: 0.05 }),
      ],
      down: [
        a({ t: 1, dx: -4, dy: 1, fuego: 0.55, cola: 7, boca: 1, gira: -0.4, ojo: false }),
        a({ t: 1.6, dx: -4, dy: 3, fuego: 0.6, boca: 1, gira: -0.8, ojo: true }),
        a({ t: 2.2, dx: -3, dy: -2, fuego: 0.4, boca: 0.4, gira: 0.3, ojo: false }),
        a({ t: 2.8, dx: -1, dy: -6, fuego: 0, gira: 1.1, ojo: false }),
        a({ t: 2.8, dx: 3, dy: -6, fuego: 0, gira: 1.7, ojo: false }),
        a({ t: 2.8, dx: 4, dy: -6, fuego: 0, gira: 1.9, ojo: false }),
      ],
    },
    { foot: F.x, chest: 15, span: 20, vuela: 10 },
  );
});

// ---------- La Seta brincadora (bosque) ----------

const SE = {
  w: 84,
  h: 54,
  x: 32,
  pie: ['#5a4634', '#9a8262', '#d0bc94', '#f2e6c4', '#fffbe8'],
  colores: [
    {
      gorro: ['#3a0c14', '#7a1620', '#b8282a', '#e2523a', '#ff9a6a'],
      pinta: ['#d8c4a4', '#fff4dc'],
      espora: ['#c89a3c', '#ffe48a'],
    },
    {
      gorro: ['#241038', '#44205f', '#6c3a8c', '#9a62b4', '#cc9cdc'],
      pinta: ['#8ad0b0', '#dcffe8'],
      espora: ['#58b48c', '#c4ffdc'],
    },
    {
      gorro: ['#2c1c10', '#583a1c', '#8c6428', '#c09038', '#ecc868'],
      pinta: ['#7a4a24', '#f8e8b0'],
      espora: ['#7a9a38', '#dcec88'],
    },
  ],
} as const;

interface PoseSeta {
  t?: number;
  dx?: number;
  dy?: number;
  /** Aplastada (menos de 1) o estirada (más). */
  k?: number;
  gira?: number;
  ojo?: number;
  boca?: number;
  esporas?: number;
}

function seta(c: (typeof SE.colores)[number], p: PoseSeta): PixelBuffer {
  const b = new PixelBuffer(SE.w, SE.h);
  const suelo = SE.h - 2;
  // (A 0.8: del alto de un héroe, no más.)
  const alto = p.k ?? 1;
  const k = alto * 0.8;
  const n = Math.min(1.24, 1 / Math.sqrt(alto)) * 0.8;
  const g = girado([SE.x + (p.dx ?? 0), suelo - (p.dy ?? 0)], p.gira ?? 0);
  const P = (x: number, y: number) => g(x * n, y * k);
  // Los pies: dos raíces gordas.
  const aire = (p.dy ?? 0) > 2;
  for (const x of [-5, 5])
    pieza(b, (q) =>
      modela(
        q,
        [
          bulto(
            ...P(x + (aire ? -1.5 : 0.5), aire ? 0 : -1.6),
            2.4,
            1.6,
            (p.gira ?? 0) + (aire ? 0.7 : 0),
          ),
        ],
        SE.pie,
        { luz: -0.18 },
      ),
    );
  // El tallo, con la cara.
  pieza(b, (q) => {
    modela(
      q,
      [bulto(...P(0, -6), 7.4 * n, 6 * k, p.gira), bulto(...P(0, -12), 6 * n, 6 * k, p.gira)],
      SE.pie,
      { luz: 0.04 },
    );
  });
  // Las láminas y el sombrero.
  const gr = p.gira ?? 0;
  pieza(b, (q) => {
    const [x, y] = P(0, -15);
    q.ellipse(x, y, 12.5 * n, 2.8, (X) => ((Math.floor(X) & 1) === 0 ? SE.pie[1] : SE.pie[0]));
  });
  pieza(b, (q) => {
    const s = new PixelBuffer(SE.w, SE.h);
    modela(
      s,
      [bulto(...P(0, -18), 14.6 * n, 9.6 * k, gr), bulto(...P(-1, -22), 9 * n, 7.6 * k, gr)],
      c.gorro,
      { luz: 0.08 },
    );
    // Solo la mitad de arriba: el borde, casi recto.
    for (let y = 0; y < s.h; y++)
      for (let x = 0; x < s.w; x++) {
        const [o] = [P(0, -15.4)];
        const w = -(x - o[0]) * Math.sin(gr) + (y - o[1]) * Math.cos(gr);
        if (w < 1.5 - ((x - o[0]) / 12) ** 2 * -1.5)
          q.set(x, y, s.data[y * s.w + x] ? s.get(x, y) : 0);
      }
    // Las pintas.
    for (const [x, y, r, r2] of [
      [-7, -18, 2.6, 2],
      [1, -23, 2.8, 1.8],
      [7, -17.5, 2.2, 2],
      [-1, -16.4, 1.7, 1.4],
      [-11.5, -14.6, 1.3, 1.1],
      [11.6, -14.4, 1.2, 1],
    ] as const) {
      const [X, Y] = P(x, y - 2);
      q.ellipse(X, Y, r * n, r2 * k, (a, z) =>
        z < Y + 0.4 && a < X + 1 ? c.pinta[1] : c.pinta[0],
      );
    }
  });
  // La cara: ojillos y una boca con dos dientes.
  const ojo = p.ojo ?? 1;
  for (const x of [-1.4, 3.4]) {
    const [X, Y] = P(x, -8.6);
    if (ojo > 0.5) {
      b.rect(Math.floor(X), Math.floor(Y) - 1, 2, 2, '#1a0f16');
      b.set(Math.floor(X), Math.floor(Y) - 1, '#ffffff');
    } else b.hline(Math.floor(X) - 1, Math.floor(Y), 3, '#1a0f16');
  }
  const [bx, by] = P(1.6, -4.6);
  if (p.boca) {
    b.ellipse(bx, by, 2.2, 1.2 + p.boca * 1.2, '#4a1024');
    b.set(bx - 1.4, by - 1, SE.pie[4]);
    b.set(bx + 1, by - 1, SE.pie[4]);
  } else b.hline(Math.floor(bx) - 1, Math.floor(by), 3, SE.pie[0]);
  if (p.esporas !== undefined)
    // Las esporas: una nube en corona que se abre y cae.
    for (let i = 0; i < 46; i++) {
      const u = p.esporas * (0.6 + azar(i) * 0.5);
      if (u > 1) continue;
      const an = azar(i * 3) * PI * 2;
      const r = 7 + u * 16;
      const [X, Y] = P(0, -14);
      const y = Y + Math.sin(an) * r * 0.6 + u * u * 5;
      if (y > suelo - 1 || y < 2) continue;
      const x = X + Math.cos(an) * r;
      if (x < 2 || x > SE.w - 4) continue;
      if (i % 3 === 0 && u < 0.7) b.rect(Math.round(x), Math.round(y), 2, 2, c.espora[1]);
      else b.set(x, y, c.espora[i % 2]!);
    }
  return b;
}

/**
 * La Seta brincadora: un sombrero con pintas y dos raíces por pies, que no sabe estarse quieta. Se
 * aplasta como un muelle (el aviso), salta y al caer suelta una nube de esporas. Al morir se
 * espachurra y solo queda el sombrero.
 */
export const setaArt = porColor(SE.colores.length, (n) => {
  const c = SE.colores[n]!;
  const a = (p: PoseSeta) => seta(c, p);
  return arte(
    'alimana',
    'seta',
    {
      idle: [
        [1, 0, 0],
        [0.96, 0, 0],
        [0.9, 0, 0],
        [1.08, 2, 0.05],
        [1.05, 4, 0.03],
        [1.02, 2, 0],
        [0.9, 0, 0],
        [0.97, 0, 0],
        [1, 0, 0],
        [1.01, 0, 0],
      ].map(([k, dy, gira], i) => a({ t: i, k, dy, gira, ojo: i === 8 ? 0 : 1 })),
      windup: [
        a({ k: 0.85, dx: -1 }),
        a({ k: 0.7, dx: -2, gira: -0.05 }),
        a({ k: 0.56, dx: -3, gira: -0.08, ojo: 0.2 }),
        a({ k: 0.53, dx: -3, gira: -0.08, ojo: 0.2 }),
      ],
      strike: [
        a({ k: 1.2, dx: 7, dy: 13, gira: 0.3, boca: 1 }),
        a({ k: 1.05, dx: 17, dy: 12, gira: 0.5, boca: 1 }),
        a({ k: 0.62, dx: 21, gira: 0.04, ojo: 0.2, esporas: 0.45 }),
        a({ k: 0.95, dx: 13, dy: 2, esporas: 0.9 }),
      ],
      hurt: [
        a({ k: 0.82, dx: -4, dy: 2, gira: -0.3, ojo: 0, boca: 1, esporas: 0.35 }),
        a({ k: 0.9, dx: -5, gira: -0.16, ojo: 0, boca: 0.5, esporas: 0.7 }),
        a({ k: 0.96, dx: -2, gira: 0.05, esporas: 1 }),
      ],
      down: [
        a({ k: 0.82, dx: -4, dy: 2, gira: -0.3, ojo: 0, boca: 1, esporas: 0.35 }),
        a({ k: 1.15, dx: -4, dy: 5, gira: 0.15, ojo: 0, boca: 1 }),
        a({ k: 0.6, dx: -3, ojo: 0, esporas: 0.3 }),
        a({ k: 0.4, dx: -3, ojo: 0, esporas: 0.6 }),
        a({ k: 0.32, dx: -3, ojo: 0, esporas: 0.95 }),
        a({ k: 0.32, dx: -3, ojo: 0 }),
      ],
    },
    { foot: SE.x, chest: 11, span: 23 },
  );
});

// ---------- El Canto rodante (sierra) ----------

const CR = {
  w: 88,
  h: 46,
  x: 30,
  musgo: ['#213a28', '#345638', '#4f7a45', '#86b058'],
  brasa: ['#6a1a08', '#d8480c', '#ffa030', '#fff0b0'],
  colores: [
    ['#1b1d24', '#33363f', '#51555f', '#747984', '#9ca1a8', '#c9ccce'],
    ['#241812', '#43291c', '#6a432c', '#93643f', '#bb8c5c', '#deba88'],
  ],
} as const;

/** Las facetas de la roca: el ángulo y el radio de cada esquina. */
const ESQUINAS: readonly (readonly [number, number])[] = [
  [0.1, 13.4],
  [0.85, 12.2],
  [1.6, 13],
  [2.3, 12.6],
  [3.05, 14],
  [3.8, 12.4],
  [4.5, 13.6],
  [5.3, 13],
];

interface PoseCanto {
  t?: number;
  dx?: number;
  dy?: number;
  /** Lo rodado (radianes) y si va recogido (sin patas, hecho una bola). */
  rueda?: number;
  bola?: boolean;
  ojo?: number;
  baja?: number;
  polvo?: number;
}

function canto(c: (typeof CR.colores)[number], p: PoseCanto): PixelBuffer {
  const b = new PixelBuffer(CR.w, CR.h);
  const suelo = CR.h - 2;
  const X = CR.x + (p.dx ?? 0);
  const alto = p.bola ? 13.5 : 17 - (p.baja ?? 0);
  const cy = suelo - alto - (p.dy ?? 0);
  const t = p.t ?? 0;
  if (!p.bola)
    // Las patas, dos lascas; y detrás, las de lejos.
    for (const [x, lejos] of [
      [-6, true],
      [9, true],
      [-9, false],
      [5, false],
    ] as const)
      pieza(b, (q) => {
        q.poly(
          [
            [X + x - 3, cy + 6],
            [X + x + 4, cy + 6],
            [X + x + 4, suelo],
            [X + x - 4, suelo],
          ],
          (x2, y) =>
            tono(c, (lejos ? 0.12 : 0.44) - (x2 - X - x) * 0.05 - (y - cy - 6) * 0.01, x2, y),
        );
      });
  const g = girado([X, cy], p.rueda ?? 0);
  const v = ESQUINAS.map(([an, r]) => g(Math.cos(an) * r, Math.sin(an) * r));
  // La punta de arriba de cada faceta: el centro, algo movido.
  const o = g(-2, -2);
  pieza(b, (q) => {
    v.forEach((a, i) => {
      const z = v[(i + 1) % v.length]!;
      const m: Pt = [(a[0] + z[0]) / 2 - X, (a[1] + z[1]) / 2 - cy];
      const l = Math.hypot(m[0], m[1]) || 1;
      const luz = 0.46 + ((-m[0] * 0.6 - m[1] * 0.8) / l) * 0.36 + (azar(i * 7) - 0.5) * 0.1;
      q.poly([o, a, z], (x, y) =>
        tono(c, luz + (azar(x * 3 + y * 17) > 0.93 ? -0.2 : 0), x, y, 0.3),
      );
    });
    // Una cara plana delante, que le da la frente.
    q.poly([g(-6, -7), g(4, -8), g(9, -1), g(6, 7), g(-5, 7), g(-9, 1)], (x, y) =>
      tono(c, 0.62 - (y - cy) * 0.018 - (x - X) * 0.014, x, y, 0.35),
    );
    for (const [x0, y0, x1, y1] of [
      [-6, -7, -9, 1],
      [4, -8, 9, -1],
    ] as const) {
      const [a, z] = [g(x0, y0), g(x1, y1)];
      q.line(Math.round(a[0]), Math.round(a[1]), Math.round(z[0]), Math.round(z[1]), c[4]);
    }
    // Una grieta.
    const gr = [g(-8, 3), g(-4, 5), g(-5, 9), g(-1, 12)];
    for (let i = 0; i < 3; i++)
      q.line(
        Math.round(gr[i]![0]),
        Math.round(gr[i]![1]),
        Math.round(gr[i + 1]![0]),
        Math.round(gr[i + 1]![1]),
        c[0],
      );
  });
  // El musgo de la coronilla, que gira con ella, y un brote.
  for (let i = 0; i < 60; i++) {
    const an = -2.5 + azar(i * 3) * 1.7;
    const r = 8.5 + azar(i * 5) * 5.5;
    const [x, y] = g(Math.cos(an) * r, Math.sin(an) * r);
    b.setIfFilled(Math.round(x), Math.round(y), CR.musgo[1 + (i % 3)]!);
  }
  if (!p.bola) {
    const [x, y] = g(-4, -13);
    pieza(b, (q) => {
      rama(
        q,
        [
          [x, y + 1],
          [x + Math.sin(t) * 0.6, y - 5],
        ],
        1.2,
        1,
        CR.musgo,
        0.2,
      );
      q.poly(
        [
          [x, y - 4],
          [x - 5, y - 7],
          [x - 1, y - 7],
        ],
        CR.musgo[3],
      );
      q.poly(
        [
          [x, y - 4],
          [x + 5, y - 8],
          [x + 1, y - 8],
        ],
        CR.musgo[2],
      );
    });
  }
  // El ojo de brasa, bajo una ceja de piedra.
  const ojo = p.ojo ?? 1;
  const [ox, oy] = g(4, -1);
  b.ellipse(ox, oy, 4.4, 3.6, c[0]);
  if (ojo > 0.1) {
    b.ellipse(ox, oy, 3.2, 2.7 * ojo, (_x, _y, d) => CR.brasa[d > 0.7 ? 1 : d > 0.25 ? 2 : 3]);
    b.rect(Math.floor(ox) + 1, Math.floor(oy) - 1, 1, 2, CR.brasa[0]);
  }
  if (!p.bola) pieza(b, (q) => rama(q, [g(-1, -5), g(9, -3.4)], 3, 2.4, c, -0.12));
  if (p.polvo !== undefined)
    for (let i = 0; i < 16; i++) {
      const u = azar(i * 7);
      const x = X - 12 - u * 18 * p.polvo;
      if (x < 2) continue;
      b.rect(
        Math.round(x),
        Math.round(suelo - 2 - azar(i * 3) * 9 * u),
        u < 0.6 ? 2 : 1,
        u < 0.6 ? 2 : 1,
        i % 2 ? '#b8a88c' : '#8c7e68',
      );
    }
  return b;
}

/** Los cascotes: la roca abierta en seis trozos que caen y se quedan. */
function cascotes(c: (typeof CR.colores)[number], u: number): PixelBuffer {
  const b = new PixelBuffer(CR.w, CR.h);
  const suelo = CR.h - 2;
  const X = CR.x - 3;
  for (let i = 0; i < 7; i++) {
    const r = 6.4 - (i % 3) * 1.4;
    const fin: Pt = [X + (i - 3) * 6.2, suelo - r * 0.75];
    const ini: Pt = [X + (i - 3) * 3, suelo - 12 - azar(i * 5) * 12];
    const x = mezcla(ini[0], fin[0], Math.min(1, u));
    const y = Math.min(
      fin[1],
      ini[1] + (fin[1] - ini[1]) * u * u - Math.sin(Math.min(1, u) * PI) * 5,
    );
    const g = girado([x, y], i * 1.3 + Math.min(1, u) * (i % 2 ? 1.2 : -1.2));
    pieza(b, (q) => {
      const v = [0, 1, 2, 3, 4].map((j) =>
        g(Math.cos(j * 1.26) * r, Math.sin(j * 1.26) * r * 0.85),
      );
      v.forEach((a, j) => {
        const z = v[(j + 1) % 5]!;
        const m = [(a[0] + z[0]) / 2 - x, (a[1] + z[1]) / 2 - y];
        q.poly([[x - 1, y - 1], a, z], (X2, Y2) =>
          tono(c, 0.46 - (m[0]! * 0.5 + m[1]! * 0.8) * 0.075, X2, Y2, 0.3),
        );
      });
    });
    if (i === 3 || i === 1)
      for (let j = 0; j < 7; j++)
        b.setIfFilled(
          Math.round(x + azar(j) * 6 - 3),
          Math.round(y - r * 0.6 + azar(j * 3) * 2),
          CR.musgo[1 + (j % 3)]!,
        );
  }
  return b;
}

/**
 * El Canto rodante: una roca con facetas, musgo en la coronilla y un ojo de brasa. Se recoge hecho
 * una bola y tiembla (el aviso), y rueda por encima de lo que pille. Al morir se parte en cascotes.
 */
export const cantoArt = porColor(CR.colores.length, (n) => {
  const c = CR.colores[n]!;
  const a = (p: PoseCanto) => canto(c, p);
  return arte(
    'grande',
    'canto',
    {
      idle: vuelta(12, (t, i) =>
        a({
          t,
          baja: Math.sin(t) > 0.2 ? 1 : 0,
          ojo: i === 7 ? 0.1 : i === 6 || i === 8 ? 0.5 : 1,
          rueda: Math.sin(t) * 0.03,
        }),
      ),
      windup: [
        a({ t: 1, dx: -1, baja: 3, ojo: 0.6 }),
        a({ t: 2, dx: -3, bola: true, rueda: -0.5, ojo: 0.8 }),
        a({ t: 3, dx: -5, bola: true, rueda: -0.9, polvo: 0.4 }),
        a({ t: 4, dx: -4, bola: true, rueda: -0.8, polvo: 0.6 }),
      ],
      strike: [
        a({ t: 5, dx: 8, bola: true, rueda: 1.2, polvo: 1 }),
        a({ t: 6, dx: 22, dy: 3, bola: true, rueda: 3.4, polvo: 1.4 }),
        a({ t: 7, dx: 28, bola: true, rueda: 5.2, polvo: 1 }),
        a({ t: 8, dx: 13, baja: 3, ojo: 0.6 }),
      ],
      hurt: [
        a({ t: 1, dx: -4, dy: 1, rueda: -0.28, ojo: 0.1 }),
        a({ t: 2, dx: -5, baja: 2, rueda: -0.16, ojo: 0.1 }),
        a({ t: 3, dx: -2, baja: 1, ojo: 0.5 }),
      ],
      down: [
        a({ t: 1, dx: -4, dy: 1, rueda: -0.28, ojo: 0.1 }),
        a({ t: 2, dx: -3, baja: 3, rueda: 0.12, ojo: 0.3 }),
        cascotes(c, 0.25),
        cascotes(c, 0.65),
        cascotes(c, 1),
        cascotes(c, 1.1),
      ],
    },
    { foot: CR.x, chest: 17, span: 28 },
  );
});

// ---------- La Armadura hueca (ruinas y encargos) ----------

const AH = {
  w: 72,
  h: 52,
  x: 29,
  colores: [
    {
      metal: ['#14161f', '#2c3140', '#4e566a', '#7c869a', '#b2bbc8', '#ecf2f6'],
      oro: ['#4a3410', '#9a7424', '#dcb648'],
      bruma: ['#163a6a', '#2f7cc4', '#74c8f4', '#e4faff'],
      pluma: ['#4a1022', '#8e2434', '#cc4a4a'],
    },
    {
      metal: ['#1c1210', '#3c2620', '#65402e', '#8f6344', '#bc9068', '#e8c8a0'],
      oro: ['#1c2a26', '#3f6a5a', '#7cb89a'],
      bruma: ['#2c5a14', '#5fae28', '#b4ec5c', '#fbffd8'],
      pluma: ['#201a2c', '#3c3450', '#625a7c'],
    },
  ],
} as const;

interface PoseArmadura {
  t?: number;
  dx?: number;
  /** Cuánto sube el conjunto. */
  dy?: number;
  gira?: number;
  /** La espada: su sitio (respecto al pecho) y su ángulo (0, en alto; PI/2, al frente). */
  filo?: readonly [number, number, number];
  estela?: boolean;
  luz?: number;
  /** Lo que se separan las piezas. */
  suelta?: number;
}

/** La escala de las piezas: un corriente grande, como el trol, no un guardián. */
const E = 0.7;
const B = (x: number, y: number, rx: number, ry = rx, a = 0) => bulto(x, y, rx * E, ry * E, a);
const T = (a: Pt, z: Pt, r0: number, r1: number) => tramo(a, z, r0 * E, r1 * E);
const R = (...[q, pts, g0, g1, r, l]: Parameters<typeof rama>) =>
  rama(q, pts, Math.max(1, g0 * E), Math.max(1, g1 * E), r, l);

function armadura(c: (typeof AH.colores)[number], p: PoseArmadura): PixelBuffer {
  const b = new PixelBuffer(AH.w, AH.h);
  const t = p.t ?? 0;
  const suelo = AH.h - 2;
  const X = AH.x + (p.dx ?? 0);
  const s = p.suelta ?? 0;
  const luz = p.luz ?? 1;
  const f = (n: number) => Math.sin(t + n) * 0.8;
  const g = girado([X, suelo - 25 * E - (p.dy ?? 0)], p.gira ?? 0, E);
  // La bruma que lo une: sube del suelo, por dentro de las piezas.
  if (luz > 0) {
    const q = new PixelBuffer(AH.w, AH.h);
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      const [x, y] = g(Math.sin(t + u * 5) * 2.2, mezcla(21, -21, u));
      q.ellipse(
        x,
        Math.min(suelo - 2, y),
        (6 + Math.sin(u * PI) * 1.6) * E,
        4 * E,
        c.bruma[u < 0.2 ? 0 : 1],
      );
    }
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      const [x, y] = g(Math.sin(t + u * 5) * 2.2, mezcla(19, -21, u));
      q.ellipse(x, Math.min(suelo - 2, y), 3.6 * E, 3 * E, c.bruma[2]);
    }
    b.blit(deshecho(q, (1 - luz) * 0.7), 0, 0);
    for (let i = 0; i < 8; i++) {
      const u = (azar(i * 7) + t / (PI * 2)) % 1;
      const [x, y] = g((azar(i * 3) - 0.5) * 24, 16 - u * 38);
      b.set(x, y, c.bruma[u > 0.6 ? 1 : 2]);
    }
  }
  /** Una pieza de chapa, en su sitio. */
  const chapa = (bs: Parameters<typeof modela>[1], l = 0.06) =>
    pieza(b, (q) => modela(q, bs, c.metal, { luz: l }));
  // Las grebas: la de lejos y la de cerca, con el escarpe en punta.
  const greba = (x: number, y: number, lejos: boolean) => {
    const L = lejos ? -0.2 : 0.06;
    const a = g(x, 14 + y);
    chapa(
      [
        ...T(a, [a[0] - 0.6 * E, a[1] + 5.5 * E], 3, 2.5),
        ...T([a[0], a[1] + 8.2 * E], [a[0] + 5 * E, a[1] + 8.8 * E], 2.2, 1.2),
      ],
      L,
    );
    chapa([B(a[0] + 0.6 * E, a[1] - 0.5 * E, 3.4, 2.8)], L + 0.08);
  };
  greba(5 + s * 3, f(1) * 0.6 - 1, true);
  // El brazal de lejos.
  chapa(T(g(11 + s * 5, -4 + f(4)), g(12 + s * 6, 2 + f(4)), 2.8, 2.4), -0.2);
  greba(-4 - s * 3, f(2) * 0.6, false);
  // La falda de launas, y el peto.
  chapa([B(...g(0, 10 + f(3) * 0.5 + s * 2), 7.2, 2.6, p.gira)], -0.06);
  pieza(b, (q) => {
    modela(q, [B(...g(0, -5), 8.6, 7.6, p.gira), B(...g(0.5, 1), 6.4, 4.4, p.gira)], c.metal, {
      luz: 0.08,
    });
    // La arista del peto, el ribete y el emblema.
    for (let i = -11; i < 5; i++) {
      const [x, y] = g(3 - Math.abs(i + 3) * 0.12, i);
      q.setIfFilled(Math.round(x), Math.round(y), c.metal[5]);
      q.setIfFilled(Math.round(x) + 1, Math.round(y), c.metal[2]);
    }
    for (let i = -7; i <= 7; i++) {
      const [x, y] = g(i, 3.4 - Math.abs(i) * 0.12);
      q.setIfFilled(Math.round(x), Math.round(y), c.oro[1]);
    }
    const [ex, ey] = g(3, -5);
    q.poly(
      [
        [ex, ey - 2],
        [ex + 2, ey],
        [ex, ey + 2],
        [ex - 2, ey],
      ],
      c.oro[2],
    );
    q.set(ex, ey, c.bruma[luz > 0.4 ? 3 : 0]);
    // El desgarro: por ahí se le ve la bruma.
    for (const [x, y] of [
      [-5, -2],
      [-4, -1],
      [-5, 0],
      [-4, 1],
      [-3, 2],
    ] as const) {
      const [a, z] = g(x, y);
      q.set(a, z, luz > 0.4 ? c.bruma[2] : c.metal[0]);
    }
  });
  // Las hombreras, grandes y en punta.
  pieza(b, (q) => {
    const [x, y] = g(9 + s * 4, -10 + f(5) * 0.5 - s * 2);
    modela(q, [B(x, y, 4.2, 3.6)], c.metal, { luz: -0.12 });
  });
  // El yelmo, que flota sobre la gola: visera en pico y dos ojos dentro.
  const y = girado(g(1 + s, -22 + f(6) * 0.7 - s * 3), (p.gira ?? 0) * 1.4 + s * 0.2, E);
  pieza(b, (q) => R(q, [y(-3, -7), y(-9, -10 + f(7)), y(-15, -5 + f(7))], 4.6, 1.8, c.pluma, 0.12));
  pieza(b, (q) => {
    modela(q, [B(...y(-0.5, -1), 6.4, 7), B(...y(2, 3), 5.4, 4.2)], c.metal, { luz: 0.1 });
    q.poly([y(1, 0), y(9.5, 2.4), y(3, 7.4)], (a, z) =>
      tono(c.metal, 0.62 - (z - y(0, 0)[1]) * 0.05, a, z),
    );
    for (let i = -7; i < 1; i++) {
      const [a, z] = y(i, -3);
      q.setIfFilled(Math.round(a), Math.round(z), c.oro[1]);
    }
  });
  const v0 = y(1, -0.6);
  const v1 = y(7, 1.2);
  R(b, [v0, v1], 2.6, 2, ['#07060c', '#0c0a14'], 0);
  if (luz > 0.3)
    for (const x of [2.4, 5.4]) {
      const [a, z] = y(x, 0.2);
      b.set(a, z, c.bruma[3]);
      b.set(a - 1, z, c.bruma[2]);
    }
  pieza(b, (q) => {
    const [x, z] = g(-9 - s * 4, -9 + f(8) * 0.5 - s * 2);
    modela(q, [B(x, z, 5.6, 4.8, -0.3), B(x - 1, z + 3 * E, 4, 3)], c.metal, { luz: 0.08 });
    q.poly(
      [
        [x - 4 * E, z - 2 * E],
        [x - 6 * E, z - 9 * E],
        [x, z - 4 * E],
      ],
      (a, w) => tono(c.metal, 0.75, a, w),
    );
    q.hline(Math.round(x) - 3, Math.round(z) + 3, 6, c.oro[1]);
  });
  chapa(T(g(-13 - s * 6, 0 + f(9)), g(-12.5 - s * 7, 6 + f(9)), 3.2, 2.6), 0.02);
  // La espada, sola en el aire: un mandoble mellado.
  const [ex, ey, ea] = p.filo ?? [19, 4, 0.2];
  const e = girado(g(ex, ey + f(10)), ea, E);
  if (p.estela)
    for (let i = 0; i < 60; i++) {
      const u = i / 59;
      const w = -1.5 + u * 2.2;
      const o = g(6, 0);
      for (let j = 0; j < 4 * Math.sin(u * PI); j++)
        b.set(
          o[0] + Math.cos(w) * (31 * E - j),
          Math.min(suelo - 1, o[1] + Math.sin(w) * (28 * E - j)),
          c.bruma[j ? (j > 2 ? 1 : 2) : 3],
        );
    }
  pieza(b, (q) => {
    q.poly([e(-2.2, -4), e(-2, -24), e(0, -28), e(2, -24), e(2.2, -4)], (a, z) =>
      tono(c.metal, 0.75, a, z),
    );
    for (let i = -26; i < -4; i++) {
      const [a, z] = e(-1.2, i);
      q.setIfFilled(Math.round(a), Math.round(z), c.metal[5]);
      const [a2, z2] = e(1.2, i);
      q.setIfFilled(Math.round(a2), Math.round(z2), c.metal[2]);
    }
    R(q, [e(-5.5, -3.4), e(5.5, -3.4)], 2.4, 2.4, c.oro, 0.2);
    R(q, [e(0, -2), e(0, 4)], 2, 2, c.pluma, 0);
    q.ellipse(...e(0, 5), 1.6, 1.6, c.oro[2]);
  });
  // Una voluta de bruma que la sostiene.
  if (luz > 0.3)
    for (let i = 0; i < 14; i++) {
      const [a, z] = e(Math.sin(t + i * 0.9) * 3.4, -1 + (i / 13) * 5);
      b.set(a, z, c.bruma[1 + (i % 3)]!);
    }
  return b;
}

/** El montón de chatarra que queda, con el yelmo encima. */
function chatarra(c: (typeof AH.colores)[number], u: number): PixelBuffer {
  const b = new PixelBuffer(AH.w, AH.h);
  const suelo = AH.h - 2;
  const X = AH.x - 3;
  const cae = (y: number) => suelo - y * E - Math.round((1 - u) * (6 + y) * E);
  const chapa = (bs: Parameters<typeof modela>[1], l = 0.04) =>
    pieza(b, (q) => modela(q, bs, c.metal, { luz: l }));
  chapa(T([X - 17 * E, cae(3)], [X - 10 * E, cae(3)], 2.8, 2.4), -0.1);
  chapa(T([X + 14 * E, cae(3)], [X + 20 * E, cae(2.4)], 2.6, 2.2), -0.14);
  chapa([B(X - 1 * E, cae(6), 10, 5.6, 0.12)], 0.02);
  pieza(b, (q) => {
    q.poly(
      [
        [X - 1 * E, cae(9)],
        [X + 2 * E, cae(6)],
        [X - 1 * E, cae(3)],
        [X - 4 * E, cae(6)],
      ],
      c.oro[1],
    );
    q.set(X - 1 * E, cae(6), c.bruma[0]);
  });
  chapa([B(X - 11 * E, cae(5), 5, 4, -0.5)], 0.06);
  chapa([B(X + 11 * E, cae(4), 4.4, 3.4, 0.4)]);
  // La espada, tendida delante.
  pieza(b, (q) => {
    const y = cae(1.5);
    q.rect(Math.round(X + 5 * E), Math.round(y) - 1, 18, 2, c.metal[3]);
    q.hline(Math.round(X + 5 * E), Math.round(y) - 1, 19, c.metal[5]);
    q.rect(Math.round(X + 3 * E), Math.round(y) - 3, 2, 6, c.oro[1]);
    q.rect(Math.round(X - 2 * E), Math.round(y), 3, 1, c.pluma[1]);
  });
  const g = girado([X + 2 * E, cae(15)], 0.5 * u, E);
  pieza(b, (q) => R(q, [g(-3, -6), g(-9, -6), g(-13, 0)], 4.2, 1.8, c.pluma, 0.05));
  pieza(b, (q) => {
    modela(q, [B(...g(-0.5, -1), 6.4, 6.6), B(...g(2, 3), 5.2, 4)], c.metal, { luz: 0.08 });
    q.poly([g(1, 0), g(9.5, 2.4), g(3, 7.4)], (a, z) => tono(c.metal, 0.5, a, z));
  });
  R(b, [g(1, -0.6), g(7, 1.2)], 2.6, 2, ['#07060c', '#0c0a14'], 0);
  return b;
}

/**
 * La Armadura hueca: las piezas de un caballero que ya no está, sueltas en el aire y unidas por una
 * bruma que le brilla en la visera. El mandoble flota solo: lo alza a su espalda (el aviso) y cae.
 * Al morir se va la bruma y se desploma hecha chatarra.
 */
export const armaduraArt = porColor(AH.colores.length, (n) => {
  const c = AH.colores[n]!;
  const a = (p: PoseArmadura) => armadura(c, p);
  return arte(
    'muerto',
    'armadura',
    {
      idle: vuelta(12, (t) => a({ t, dy: Math.sin(t) > 0.2 ? 1 : 0 })),
      windup: [
        a({ t: 1, dx: -1, filo: [13, -4, -0.1], gira: -0.04 }),
        a({ t: 1.5, dx: -3, dy: 1, filo: [5, -10, -0.6], gira: -0.1 }),
        a({ t: 2, dx: -4, dy: 2, filo: [-2, -19, -1.05], gira: -0.15, suelta: 0.15 }),
        a({ t: 2.5, dx: -4, dy: 2, filo: [-3, -19, -1.15], gira: -0.16, suelta: 0.2 }),
      ],
      strike: [
        a({ t: 3, dx: 4, filo: [18, -6, 1], gira: 0.1, estela: true }),
        a({ t: 3.4, dx: 6, filo: [16, 8, 1.75], gira: 0.18, estela: true }),
        a({ t: 3.8, dx: 6, filo: [16, 10, 1.85], gira: 0.16 }),
        a({ t: 4.4, dx: 2, filo: [17, 6, 1], gira: 0.05 }),
      ],
      hurt: [
        a({ t: 1, dx: -4, gira: -0.2, filo: [18, 2, 0.6], luz: 0.4, suelta: 0.8 }),
        a({ t: 1.5, dx: -5, gira: -0.12, filo: [18, 4, 0.4], luz: 0.6, suelta: 0.5 }),
        a({ t: 2, dx: -2, filo: [17, 3, 0.25], suelta: 0.15 }),
      ],
      down: [
        a({ t: 1, dx: -4, gira: -0.2, filo: [18, 2, 0.6], luz: 0.4, suelta: 0.8 }),
        a({ t: 1.5, dx: -4, gira: -0.06, filo: [20, 5, 0.9], luz: 0.25, suelta: 1.1 }),
        chatarra(c, 0.35),
        chatarra(c, 0.85),
        chatarra(c, 1),
        chatarra(c, 1),
      ],
    },
    { foot: AH.x, chest: 16, span: 20 },
  );
});

/** Los corrientes nuevos (para las herramientas y las pruebas): su dibujo y cuántos colores tiene. */
export const BICHOS_NUEVOS: Readonly<Record<string, readonly [(k?: number) => FoeArt, number]>> = {
  bruja: [brujaArt, BR.colores.length],
  mimico: [mimicoArt, M.colores.length],
  fatuo: [fatuoArt, F.colores.length],
  seta: [setaArt, SE.colores.length],
  canto: [cantoArt, CR.colores.length],
  armadura: [armaduraArt, AH.colores.length],
};
