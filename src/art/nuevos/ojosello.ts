/**
 * El Ojo del Sello, guardián de las ruinas: lo encerraron en un anillo de piedra con runas, con cadenas
 * y todo; el anillo se rajó, las cadenas se soltaron y él sigue mirando. Tres ataques: la mirada (las
 * runas se encienden una a una y suelta un haz), las runas (se despegan tres y salen volando) y el
 * cadenazo. Al morir se cierra, el anillo se parte y las cadenas caen.
 */
import type { PixelBuffer } from '../pixel';
import { arte, azar, bulto, girado, mezcla, porColor, type Pt } from '../pinceles';
import { Talla, entre, hacia, posa } from '../talla';
import { ecos, haz, orbe, polvo, salta, tajo } from '../efectos';
import { PI, ese, vuelta } from './comun';

const W = 214;
const H = 114;
const X0 = 74;
const suelo = H - 2;
const C = {
  piedra: ['#15131c', '#2c2a36', '#4a4854', '#6e6c76', '#98969a', '#c6c4be', '#ece8da'],
  blanco: ['#6c3c50', '#a87480', '#dcb4ac', '#f6e4d4', '#ffffff'],
  iris: ['#2c0c48', '#5c1c8c', '#9c3cd0', '#dc7cf8', '#ffd8ff'],
  carne: ['#2a0c20', '#561c38', '#8c3850', '#c06070', '#e89890'],
  hierro: ['#14121a', '#32303c', '#5c5a66', '#908e96', '#ccc8c8'],
} as const;
const MAGIA = ['#5c1c8c', '#b04ce8', '#e89cff', '#ffffff'];
const PIEDRA = ['#2c2a36', '#4a4854', '#6e6c76', '#98969a'];

interface Pose {
  t: number;
  dx: number;
  alto: number;
  /** Lo que gira el anillo (con sus runas y sus grietas). */
  gira: number;
  /** Hacia dónde mira: -1 a 1 en cada eje. */
  mira: Pt;
  /** El párpado: 0, cerrado; 1, abierto; más, desorbitado. */
  abre: number;
  pupila: number;
  /** Cuántas de las ocho runas van encendidas. */
  runas: number;
  /** Las dos cadenas: a dónde va la punta de cada una, desde el centro. */
  ca: Pt;
  cb: Pt;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 44,
  gira: 0,
  mira: [0.5, 0.1],
  abre: 0.8,
  pupila: 1,
  runas: 2,
  ca: [-30, 30],
  cb: [18, 33],
};

const R = 33;
/** Por dónde está rajado el anillo: el ángulo y lo que mide el hueco. */
const ROTO = [
  [-0.9, 0.16],
  [1.1, 0.1],
  [2.6, 0.2],
] as const;
/** Las runas: trazos en una rejilla de 3×3. */
const RUNAS: readonly (readonly (readonly [number, number, number, number])[])[] = [
  [
    [0, -1, 0, 1],
    [0, -1, 1, 0],
  ],
  [
    [-1, -1, 1, 1],
    [1, -1, -1, 1],
  ],
  [
    [-1, -1, -1, 1],
    [-1, 0, 1, -1],
  ],
  [
    [0, -1, 0, 1],
    [-1, 0, 1, 0],
  ],
  [
    [-1, -1, 1, -1],
    [1, -1, -1, 1],
  ],
  [
    [-1, 1, 0, -1],
    [0, -1, 1, 1],
  ],
  [
    [-1, -1, 0, 0],
    [0, 0, 1, -1],
    [0, 0, 0, 1],
  ],
  [
    [1, -1, -1, 0],
    [-1, 0, 1, 1],
  ],
];

const runa = (s: Talla, g: (x: number, y: number) => Pt, i: number, k: number, c: string) => {
  for (const [x0, y0, x1, y1] of RUNAS[i % 8]!)
    for (let j = 0; j <= 4; j++)
      s.punto(...g(mezcla(x0, x1, j / 4) * k, mezcla(y0, y1, j / 4) * k), c);
};

function cadena(s: Talla, pts: readonly Pt[], luz: number): void {
  let l = 4;
  let n = 0;
  for (let i = 1; i < pts.length; i++) {
    const [[x, y], [x1, y1]] = [pts[i - 1]!, pts[i]!];
    l += Math.hypot(x1 - x, y1 - y);
    if (l < 4.4) continue;
    l = 0;
    const g = girado([x1, y1], Math.atan2(y1 - y, x1 - x));
    if (n++ % 2)
      s.trazo([g(-2.6, 0), g(2.6, 0)], [2.6, 2.6], C.hierro, { luz: luz + 0.1, sombra: 0.5 });
    else {
      s.masa([bulto(x1, y1, 3.6, 2.7, Math.atan2(y1 - y, x1 - x))], C.hierro, { luz, sombra: 0.8 });
      s.punto(...g(0, 0), C.hierro[0]).punto(...g(0.9, 0), C.hierro[0]);
    }
  }
  // El grillete de la punta, abierto.
  const z = pts.at(-1)!;
  const q = pts.at(-4)!;
  const g = girado(z, Math.atan2(z[1] - q[1], z[0] - q[0]));
  for (const k of [-1, 1])
    s.trazo([g(0, k * 1.4), g(4, k * 5), g(9, k * 4.4), g(11, k * 2)], [3.4, 2.2], C.hierro, {
      luz: luz + 0.1,
    });
}

function anillo(s: Talla, O: Pt, gira: number, runas: number, t: number, luz = 0, roto = 1): void {
  const rx = R * 0.94;
  s.forma(
    [O[0] - R - 2, O[1] - R - 2, O[0] + R + 2, O[1] + R + 2],
    C.piedra,
    (x, y) => {
      const [dx, dy] = [x - O[0], y - O[1]];
      const q = Math.hypot(dx / rx, dy / R);
      const a = Math.atan2(dy / R, dx / rx);
      const e = azar(Math.floor((a - gira + 9) * 7)) * 0.035;
      if (q > 1 - e || q < 0.7 + e * 0.6) return undefined;
      let b = ((((a - gira) % (PI * 2)) + PI * 3) % (PI * 2)) - PI;
      for (const [c, w] of ROTO) {
        const f = Math.abs(b - c) - (w * roto) / 2 - Math.sin(q * 40) * 0.02;
        if (f < 0) return undefined;
      }
      // Las losas, cada octavo de vuelta, y el bisel.
      b = ((b + PI + 0.4) / (PI / 4)) % 1;
      const junta_ = Math.min(b, 1 - b) * q * R * 0.78;
      const bisel = q > 0.95 ? 0.2 : q < 0.745 ? -0.24 : 0;
      return (
        0.5 +
        ((-dx * 0.5 - dy * 0.72) / R) * 0.3 +
        bisel +
        (junta_ < 0.7 ? -0.3 : 0) +
        (azar(Math.floor(x / 2) * 7 + Math.floor(y / 2) * 13) - 0.5) * 0.1
      );
    },
    { luz },
  );
  for (let i = 0; i < 8; i++) {
    const a = gira + (i * PI) / 4 - 0.01;
    const c: Pt = [O[0] + Math.cos(a) * rx * 0.85, O[1] + Math.sin(a) * R * 0.85];
    const on = i < runas;
    if (on)
      s.masa([bulto(c[0], c[1], 4, 4)], ['#2c0c48', '#5c1c8c'], {
        luz: 0.1 + Math.sin(t * 2 + i) * 0.14,
        sombra: 0,
      });
    runa(
      s,
      girado(c, a + PI / 2),
      i,
      2,
      on ? (Math.sin(t * 2 + i) > 0.4 ? '#ffffff' : '#e89cff') : C.piedra[0],
    );
  }
}

function bicho(p: Pose): Talla {
  const s = new Talla(W, H);
  const O: Pt = [X0 + p.dx, suelo - p.alto];
  const ola = Math.sin(p.t);
  // Las cadenas, detrás y delante.
  const suelta = (x: number, y: number, z: Pt, luz: number) => {
    const a: Pt = [O[0] + x, O[1] + y];
    const q: Pt = [O[0] + z[0] + ola * 2, O[1] + z[1]];
    cadena(
      s,
      ese(
        a,
        [a[0] + (q[0] - a[0]) * 0.1, a[1] + (q[1] - a[1]) * 0.4 + 5],
        [mezcla(a[0], q[0], 0.7) - 3, q[1] + 3],
        q,
        30,
      ),
      luz,
    );
  };
  suelta(-26, 12, p.ca, -0.14);
  // El ojo: la bola, las venas, el iris y los párpados de carne.
  const r = 23.4;
  s.masa([bulto(O[0], O[1], r, r)], C.blanco, {
    luz: 0.02,
    tex: (x, y) => {
      const [dx, dy] = [x - O[0], y - O[1]];
      const q = Math.hypot(dx, dy) / r;
      const a = Math.atan2(dy, dx);
      // Las venas, desde el borde.
      const v = Math.abs(Math.sin(a * 5 + Math.sin(q * 9) * 0.5));
      return q > 0.56 && v < 0.13 * q ? -0.34 : 0;
    },
  });
  const i: Pt = [O[0] + p.mira[0] * 12, O[1] + p.mira[1] * 12];
  const rp = p.pupila;
  s.masa([bulto(i[0], i[1], 12.4, 13)], C.iris, {
    luz: 0.06,
    sombra: 0.4,
    tex: (x, y) =>
      Math.sin(Math.atan2(y - i[1], x - i[0]) * 11) * 0.1 +
      (Math.hypot(x - i[0], y - i[1]) < 7.4 ? 0.2 : 0),
  });
  s.masa([bulto(i[0] + 0.6, i[1], 2 + rp * 1.9, 9.4)], ['#04020a', '#100818', '#1c1028'], {
    luz: -0.2,
    sombra: 0,
  });
  s.masa([bulto(i[0] - 4.4, i[1] - 5.4, 2.4, 2)], ['#ffffff'], { sombra: 0 });
  s.punto(i[0] + 4, i[1] + 5, '#ffd8ff').punto(i[0] + 5, i[1] + 5, '#ffd8ff');
  // Los párpados.
  for (const k of [-1, 1]) {
    const c = O[1] + k * p.abre * r * (k < 0 ? 0.86 : 0.94);
    s.forma(
      [O[0] - r - 1, O[1] - r - 1, O[0] + r + 1, O[1] + r + 1],
      C.carne,
      (x, y) => {
        const [dx, dy] = [x - O[0], y - O[1]];
        const q = Math.hypot(dx, dy) / (r + 0.6);
        if (q > 1) return undefined;
        const borde = c + (1 - Math.sqrt(Math.max(0, 1 - (dx / r) ** 2))) * -k * p.abre * r * 0.7;
        const f = (y - borde) * k;
        if (f < 0) return undefined;
        return f < 2
          ? 0.86
          : 0.56 - (dy / r) * 0.24 - q * 0.14 + (Math.floor(f) % 4 === 0 ? -0.1 : 0);
      },
      { sombra: 0.9 },
    );
  }
  anillo(s, O, p.gira, p.runas, p.t);
  // Los cascotes que le dan vueltas.
  for (let j = 0; j < 4; j++) {
    const a = p.t + (j * PI) / 2;
    const q: Pt = [O[0] + Math.cos(a * 1) * (R + 7), O[1] + Math.sin(a) * (R + 1) * 0.96 - 1];
    s.masa([bulto(q[0], q[1], 2.8 - (j % 2) * 0.7, 2.4 - (j % 2) * 0.6, a)], C.piedra, {
      luz: 0.06,
    });
  }
  suelta(17, 25, p.cb, 0.04);
  return s;
}

/** Cerrado y partido en el suelo. */
function partido(u: number): PixelBuffer {
  const s = new Talla(W, H);
  const X = X0;
  const y = suelo;
  cadena(
    s,
    ese([X - 24, y - 6], [X - 36, y - 12 - u * 12], [X - 42, y - 2], [X - 50, y - 3], 24),
    -0.1,
  );
  const arco = (o: Pt, a0: number, a1: number, luz: number) =>
    s.forma(
      [o[0] - R - 2, o[1] - R - 2, o[0] + R + 2, o[1] + R + 2],
      C.piedra,
      (x, yy) => {
        const [dx, dy] = [x - o[0], yy - o[1]];
        const q = Math.hypot(dx, dy) / R;
        const a = Math.atan2(dy, dx);
        if (q > 1 - azar(Math.floor((a + 9) * 7)) * 0.04 || q < 0.72 || a < a0 || a > a1)
          return undefined;
        const b = ((a + PI) / (PI / 4)) % 1;
        return (
          0.5 +
          ((-dx * 0.5 - dy * 0.72) / R) * 0.3 +
          (q > 0.95 ? 0.16 : q < 0.76 ? -0.22 : 0) +
          (Math.min(b, 1 - b) < 0.05 ? -0.3 : 0)
        );
      },
      { luz },
    );
  arco([X - 2, y + 6], -2.7, -1.3, -0.06);
  // El ojo, cerrado y deshinchado.
  s.masa([bulto(X + 2, y - 9 - u * 5, 21, 9.4 + u * 6)], C.carne, {
    luz: -0.04,
    tex: (x, yy) => (Math.floor(yy + Math.abs(x - X) * 0.1) % 4 === 0 ? -0.12 : 0),
  });
  s.trazo(
    [
      [X - 16, y - 9 - u * 5],
      [X + 2, y - 5 - u * 4],
      [X + 20, y - 9 - u * 5],
    ],
    [2, 2],
    ['#1c0814'],
    { sombra: 0 },
  );
  arco([X + 30, y + 13], -2.5, -0.9, 0.06);
  s.masa([bulto(X - 30, y - 3, 7, 3.8)], C.piedra, { luz: 0.04 });
  s.masa([bulto(X + 60, y - 2.4, 4.4, 3)], C.piedra, { luz: 0.04 });
  s.masa([bulto(X - 16, y - 2, 4, 2.6)], C.piedra, { luz: 0.1 });
  cadena(
    s,
    ese([X + 20, y - 5], [X + 30, y - 10 - u * 10], [X + 38, y + 1], [X + 49, y - 3], 24),
    0.06,
  );
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

const { m, d, con } = posa(bicho, QUIETO);
const CARGA = m({
  dx: -8,
  alto: 46,
  gira: 0.5,
  mira: [0.3, 0],
  abre: 0.5,
  pupila: 0.2,
  runas: 8,
  ca: [-36, 30],
  cb: [10, 42],
});
const MIRA = m({
  dx: 2,
  alto: 43,
  gira: 0.8,
  mira: [0.8, 0.12],
  abre: 1.05,
  pupila: 1.7,
  runas: 8,
  ca: [-40, 26],
  cb: [8, 42],
});
const INVOCA = m({
  dx: -4,
  alto: 50,
  gira: 1.6,
  mira: [0.1, -0.3],
  abre: 1,
  pupila: 0.5,
  runas: 5,
});
const MANDA = m({
  dx: 3,
  alto: 46,
  gira: 2.1,
  mira: [0.8, 0.1],
  abre: 1.05,
  pupila: 1.4,
  runas: 2,
});
const ECHA = m({
  dx: -8,
  alto: 47,
  gira: -0.5,
  mira: [0.6, 0.2],
  runas: 4,
  ca: [-50, -34],
  cb: [-44, -14],
});
const AZOTA = m({
  dx: 8,
  alto: 42,
  gira: 0.5,
  mira: [0.9, 0.3],
  abre: 1,
  runas: 4,
  ca: [62, 6],
  cb: [80, 26],
});
const DUELE = m({
  dx: -9,
  alto: 46,
  gira: -0.3,
  mira: [-0.4, -0.3],
  abre: 0.34,
  pupila: 0.3,
  runas: 0,
  ca: [-38, 22],
  cb: [4, 42],
});
const CAE = m({
  dx: -4,
  alto: 36,
  gira: -0.5,
  mira: [-0.1, 0.5],
  abre: 0.16,
  pupila: 0.3,
  runas: 0,
  ca: [-40, 8],
  cb: [16, 32],
});
const BOCA: Pt = [X0 + 16, suelo - 42];

/** Una runa suelta, en su disco de luz. */
function disco(b: PixelBuffer, o: Pt, i: number, r: number, t: number): void {
  orbe(b, o, r, t, MAGIA);
  const s = new Talla(W, H);
  s.masa([bulto(o[0], o[1], r * 0.86, r * 0.86)], ['#2c0c48', '#5c1c8c', '#9c3cd0'], { luz: -0.1 });
  runa(s, girado(o, t * 0.2), i, r * 0.42, '#ffffff');
  b.blit(s.revela(), 0, 0);
}

export const ojoArt = porColor(1, () =>
  arte(
    'grande',
    'ojo',
    {
      idle: vuelta(12, (t) =>
        d(
          m({
            t,
            alto: 44 + Math.sin(t) * 2,
            gira: Math.sin(t) * 0.05,
            mira: [0.5 + Math.sin(t * 2) * 0.1, 0.1 + Math.cos(t) * 0.1],
            abre: 0.8 - Math.max(0, Math.sin(t * 1 + 2) - 0.94) * 11,
          }),
        ),
      ),
      windup: hacia(QUIETO, CARGA, 6).map((p, i) =>
        con(
          { ...p, t: i, runas: 2 + Math.floor(i * 1.3) },
          (b) => i > 2 && orbe(b, [X0 - 6 + 4, suelo - 46], (i - 2) * 1.7, i, MAGIA),
        ),
      ),
      strike: [
        con(MIRA, (b) => haz(b, BOCA, [X0 + 74, suelo - 32], 5, 1, MAGIA)),
        con(m({ t: 1 }, MIRA), (b) => {
          haz(b, BOCA, [X0 + 112, suelo - 20], 7.4, 2, MAGIA);
          salta(b, [X0 + 112, suelo - 20], 0.4, MAGIA, { n: 20, lejos: 14, alto: 28, tam: 2 });
        }),
        con(m({ t: 2 }, MIRA), (b) => {
          haz(b, BOCA, [X0 + 112, suelo - 20], 5, 3, MAGIA);
          orbe(b, [X0 + 112, suelo - 20], 10, 3, MAGIA);
        }),
        con(entre(MIRA, QUIETO, 0.5), (b) => polvo(b, X0 + 108, suelo, 0.5, 30, PIEDRA, { n: 7 })),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map((p, i) =>
        con(
          p,
          (b) =>
            i < 2 &&
            salta(b, [X0 - 6, suelo - 50], 0.4 + i * 0.3, PIEDRA, {
              n: 12,
              lejos: 34,
              alto: 20,
              tam: 2,
            }),
        ),
      ),
      down: [
        d(DUELE),
        d(CAE),
        ...[1, 0.5, 0.15].map((u, i) => {
          const b = partido(u);
          polvo(b, X0 + 6, suelo, 0.3 + i * 0.26, 100, PIEDRA, { n: 13 });
          if (i < 1)
            salta(b, [X0 + 4, suelo - 16], 0.45, PIEDRA, { n: 20, lejos: 46, alto: 26, tam: 2 });
          return b;
        }),
        partido(0),
      ],
    },
    {
      foot: X0,
      chest: 44,
      span: 52,
      big: true,
      vuela: 9,
      ataques: [
        {
          que: 'runas',
          windup: hacia(QUIETO, INVOCA, 5).map((p, i) =>
            con({ ...p, t: i }, (b) => {
              if (i > 0)
                for (const [j, a] of [-2.4, -1.57, -0.74].entries())
                  if (i > j)
                    disco(
                      b,
                      [X0 - 2 + Math.cos(a) * 46, suelo - 48 + Math.sin(a) * 44],
                      j + 2,
                      Math.min(7, 3 + (i - j) * 2),
                      i,
                    );
            }),
          ),
          strike: [
            con(MANDA, (b) => {
              for (const [j, [x, y]] of (
                [
                  [6, 88],
                  [34, 82],
                  [56, 64],
                ] as const
              ).entries()) {
                for (let q = 1; q < 4; q++)
                  orbe(b, [X0 + x - q * 6, suelo - y - q * 2], 5 - q, q, MAGIA);
                disco(b, [X0 + x, suelo - y], j + 2, 7, 2 + j);
              }
            }),
            con(m({ t: 1 }, MANDA), (b) => {
              for (const [j, [x, y]] of (
                [
                  [46, 64],
                  [76, 50],
                  [100, 30],
                ] as const
              ).entries()) {
                for (let q = 1; q < 4; q++)
                  orbe(b, [X0 + x - q * 6, suelo - y - q * 4], 5 - q, q, MAGIA);
                disco(b, [X0 + x, suelo - y], j + 2, 7, 4 + j);
              }
            }),
            con(m({ t: 2 }, MANDA), (b) => {
              disco(b, [X0 + 86, suelo - 34], 2, 7, 6);
              ecos(b, [X0 + 104, suelo - 18], -PI / 2, 0.6, 24, MAGIA, 3, PI);
              salta(b, [X0 + 104, suelo - 18], 0.45, MAGIA, { n: 26, lejos: 24, alto: 30, tam: 2 });
            }),
            d(entre(MANDA, QUIETO, 0.5)),
          ],
        },
        {
          que: 'cadenazo',
          windup: hacia(QUIETO, ECHA, 5).map((p, i) => d({ ...p, t: i })),
          strike: [
            con(entre(ECHA, AZOTA, 0.5), (b) =>
              tajo(b, [X0, suelo - 40], 56, 8, -2.4, -1, [
                '#4a4854',
                '#98969a',
                '#ece8da',
                '#ffffff',
              ]),
            ),
            con(AZOTA, (b) => {
              tajo(b, [X0 + 22, suelo - 40], 68, 10, -1.1, 0.5, [
                '#4a4854',
                '#98969a',
                '#ece8da',
                '#ffffff',
              ]);
              salta(b, [X0 + 96, suelo - 16], 0.4, ['#ffb030', '#ffe880', '#ffffff'], {
                n: 18,
                lejos: 20,
                alto: 22,
                tam: 2,
              });
              polvo(b, X0 + 92, suelo, 0.35, 34, PIEDRA, { n: 8 });
            }),
            con(m({ t: 1, ca: [56, 18], cb: [74, 32] }, AZOTA), (b) =>
              polvo(b, X0 + 92, suelo, 0.7, 40, PIEDRA, { n: 8 }),
            ),
            d(entre(AZOTA, QUIETO, 0.55)),
          ],
        },
      ],
    },
  ),
);
