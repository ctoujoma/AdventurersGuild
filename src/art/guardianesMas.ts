/**
 * Dos ataques más para cada uno de los primeros guardianes dibujados por código (el Astado, la
 * Lechuza, el Sapo, la Campana, el Gusano y el Cangrejo): cada función recibe el dibujo con su
 * golpe de siempre y la función que pinta sus poses, y devuelve el mismo enemigo en un lienzo mayor.
 */
import { Cuadro, hasta } from './cuadros';
import { bloque, brotan, cadena, ecos, onda, polvo, rayas, salta, sombra, tajo } from './efectos';
import type { FoeArt } from './foes';
import type { PoseAstado, PoseCampana, PoseLechuza, PoseSapo } from './guardianesNuevos';
import { Hoja } from './hoja';
import { cristal } from './nuevos/comun';
import { azar, mezcla, type Pt, type Rampa } from './pinceles';
import { bayer, PixelBuffer } from './pixel';

type Pinta<P> = (p: P) => PixelBuffer;

const TIERRA: Rampa = ['#3a3128', '#665845', '#95836a', '#c6b494'];
const FATUO: Rampa = ['#1c6d62', '#38c39c', '#9dffd4', '#f6fff2'];
const NIEVE: Rampa = ['#3d7fb0', '#7cc4e6', '#c9f0fb', '#ffffff'];
const BABA: Rampa = ['#2c3a1a', '#55702a', '#8cb03e', '#c8e078', '#f4ffc8'];
const TOQUE: Rampa = ['#6a1048', '#c8286a', '#ff7a8c', '#ffe0c8'];

/** Una llama suelta que va de `a` a `z` en parábola, con su estela (`u`, por dónde va). */
function llamita(b: PixelBuffer, a: Pt, z: Pt, alto: number, u: number, c: Rampa, r = 3): void {
  const en = (v: number): Pt => [
    mezcla(a[0], z[0], v),
    mezcla(a[1], z[1], v) - alto * Math.sin(Math.PI * v),
  ];
  for (let j = 5; j >= 0; j--) {
    const [x, y] = en(Math.max(0, u - j * 0.045));
    const R = Math.max(0.8, r - j * 0.5);
    b.ellipse(x, y, R, R * 1.25, (X, Y, d) =>
      bayer(X, Y) < j * 0.13
        ? b.get(X, Y)
        : c[Math.max(0, Math.min(3, Math.round(3 - j * 0.5 - d * 1.4)))]!,
    );
  }
}

export function masAstado(base: FoeArt, a: Pinta<PoseAstado>): FoeArt {
  const B = new Hoja({ art: base }, 8, 68, 14);
  const suelo = base.poses.idle.h - 2;
  const atras: Pt = [34, suelo];
  /** De manos: gira sobre las patas de detrás. */
  const alza = (g: number, p: PoseAstado) => new Cuadro(a(p)).gira(atras, -g);
  const piafa: PoseAstado = {
    luces: 8,
    llama: 8,
    pies: [
      [5, 9],
      [3, 7],
    ],
  };
  const espinos =
    (u: number, k = 1) =>
    (b: PixelBuffer) =>
      brotan(
        b,
        [
          [92, 30 * k, 0.9],
          [106, 44 * k, -0.9],
          [121, 50 * k, 1],
          [135, 40 * k, -1],
          [147, 28 * k, 0.9],
        ].map(([x, h, l]) => [B.p(x!, 0)[0], h!, l!] as const),
        B.suelo,
        u,
        ['#1d1512', '#3a2a22', '#5d4735', '#846a4e', '#b09372'],
        {
          g: 5.4,
          pua: ['#5d4735', '#9d9076', '#ccc09f', '#f0e8cb'],
          punta: 0.98,
          largo: 4.6,
          riza: 2.5,
        },
      );
  const fuegos = (u: number) => (b: PixelBuffer) => {
    for (let i = 0; i < 8; i++) {
      const q = u * 1.25 + 0.04 - i * 0.035;
      if (q <= 0) continue;
      const de = B.p(62 + i * 5, 2 + (i % 3) * 7);
      const z: Pt = [B.p(118 + (azar(i * 5) - 0.5) * 34, 0)[0], B.suelo - 6 - azar(i * 7) * 16];
      if (q < 1) llamita(b, de, z, 14 + (i % 3) * 8, q, FATUO, 3.4);
      else if (q < 1.5)
        salta(b, z, (q - 1) * 1.6 + 0.15, FATUO, { n: 7, lejos: 9, alto: 11, semilla: i * 7 });
    }
  };
  return B.con([
    {
      que: 'espinos',
      windup: [
        B.toma(a({ t: 1, dx: -2, baja: 1, luces: 5, pies: [[4, 5]] })),
        B.toma(alza(0.18, { ...piafa, t: 1.5, llama: 7 })),
        B.toma(alza(0.34, { ...piafa, t: 2 }), { x: -2 }),
        B.toma(alza(0.42, { ...piafa, t: 2.5, llama: 9 }), { x: -3 }),
      ],
      strike: [
        B.toma(a({ t: 3, dx: 4, baja: 5, cab: [3, 5], gira: 0.4, luces: 8, llama: 7 }), {
          detras: espinos(0.3),
          delante: (b) => {
            onda(b, B.p(74, 0)[0], B.suelo, 0.2, 30, TIERRA, [-1, 1], 8);
            salta(b, [B.p(84, 0)[0], B.suelo - 2], 0.3, TIERRA, { n: 12, lejos: 18, alto: 16 });
          },
        }),
        B.toma(a({ t: 3.5, dx: 4, baja: 4, cab: [3, 4], gira: 0.34, luces: 8 }), {
          detras: espinos(0.66),
        }),
        B.toma(a({ t: 4, dx: 3, baja: 3, cab: [2, 3], gira: 0.25, luces: 7 }), {
          detras: espinos(1),
        }),
        B.toma(a({ t: 4.5, dx: 2, baja: 2, cab: [1, 2], gira: 0.15, luces: 6 }), {
          detras: espinos(1, 0.97),
        }),
        B.toma(a({ t: 5, dx: 1, luces: 5 }), { detras: espinos(0.5) }),
      ],
    },
    {
      que: 'fuegos-fatuos',
      windup: [
        B.toma(a({ t: 1, baja: 1, cab: [-1, 1], gira: 0.15, luces: 6, llama: 6 })),
        B.toma(a({ t: 1.6, baja: 2, cab: [-2, 1], gira: 0.2, luces: 8, llama: 8 })),
        B.toma(a({ t: 2.2, baja: 2, cab: [-3, 0], gira: 0.1, luces: 8, llama: 11 })),
      ],
      strike: [0.12, 0.36, 0.6, 0.84, 1.08].map((u, i) =>
        B.toma(
          a({
            t: 3 + i,
            baja: [2, 1, 1, 0, 0][i],
            cab: [[2, 3] as Pt, [2, 2] as Pt, [1, 1] as Pt, [0, 1] as Pt, [0, 0] as Pt][i],
            gira: [0.3, 0.24, 0.15, 0.08, 0][i],
            luces: i < 4 ? 0 : 3,
            llama: 4,
          }),
          { delante: fuegos(u) },
        ),
      ),
    },
  ]);
}

export function masLechuza(base: FoeArt, l: Pinta<PoseLechuza>): FoeArt {
  const B = new Hoja({ art: base }, 6, 66, 24);
  const pico = B.p(78, 24);
  const ulula = (u: number) => (b: PixelBuffer) => ecos(b, pico, 0.05, u, 74, NIEVE, 5, 0.62);
  const [x0] = B.p(58, 0);
  return B.con([
    {
      que: 'ulular',
      windup: [
        B.toma(l({ t: 1, alto: 0.95, ala: 0.1, cab: [-1, 2], ojo: 0.5 })),
        B.toma(l({ t: 1.5, dx: -2, alto: 1.02, ala: 0.25, cab: [-2, 0], gira: -0.12, ojo: 0.1 })),
        B.toma(l({ t: 2, dx: -3, alto: 1.06, ala: 0.35, cab: [-3, -1], gira: -0.2, ojo: 0.1 })),
      ],
      strike: [0.4, 0.65, 0.9, 1.1, 1.3].map((u, i) =>
        B.toma(
          l({
            t: 3 + i * 0.5,
            dx: [3, 3, 2, 2, 1][i],
            alto: i % 2 ? 0.97 : 0.95,
            ala: 0.15,
            cab: [[5, 2] as Pt, [5, 2] as Pt, [4, 2] as Pt, [4, 1] as Pt, [1, 1] as Pt][i],
            gira: 0.06,
            ojo: 1,
            pico: i < 4 ? 1 : 0.3,
          }),
          { delante: ulula(u) },
        ),
      ),
    },
    {
      que: 'picado',
      windup: [
        B.toma(l({ t: 1, alto: 0.88, ala: 0.4, cab: [0, 3], ojo: 0.8 })),
        B.toma(l({ t: 1.5, alto: 1.04, ala: 1, cab: [0, 0] }), {
          y: -8,
          detras: (b) => (sombra(b, x0, B.suelo, 19), polvo(b, x0, B.suelo, 0.35, 26, NIEVE)),
        }),
        B.toma(l({ t: 2, alto: 1.04, ala: 0.55, cab: [0, 0] }), {
          x: 4,
          y: -15,
          detras: (b) => sombra(b, x0 + 4, B.suelo, 16),
        }),
        B.toma(l({ t: 2.5, alto: 1.04, ala: 1, cab: [0, 1], ojo: 1 }), {
          x: 8,
          y: -21,
          detras: (b) => sombra(b, x0 + 8, B.suelo, 14),
        }),
      ],
      strike: [
        B.toma(
          new Cuadro(l({ t: 3, alto: 1, ala: 0.8, cab: [3, 1], pico: 1 })).gira([58, 40], 0.42),
          {
            x: 32,
            y: -12,
            detras: (b) => {
              sombra(b, x0 + 32, B.suelo, 18);
              rayas(b, x0 + 14, 10, 52, 26, NIEVE, 5, 8);
            },
          },
        ),
        B.toma(l({ t: 3.5, alto: 0.84, ala: 0.5, cab: [5, 4], pico: 1 }), {
          x: 50,
          detras: (b) => onda(b, x0 + 62, B.suelo, 0.25, 36, NIEVE, [-1, 1], 9),
          delante: (b) => {
            for (const [i, r] of [30, 23, 16].entries())
              tajo(b, [x0 + 66 - i * 2, B.suelo - 26 + i], r, 5, -1.2, 1.2, NIEVE);
            polvo(b, x0 + 62, B.suelo, 0.25, 30, NIEVE, { n: 9, r: 5 });
          },
        }),
        B.toma(l({ t: 4, alto: 0.9, ala: 0.3, cab: [3, 3], ojo: 0.8, pico: 0.4 }), {
          x: 48,
          detras: (b) => onda(b, x0 + 62, B.suelo, 0.65, 40, NIEVE, [-1, 1], 9),
          delante: (b) => polvo(b, x0 + 62, B.suelo, 0.6, 34, NIEVE, { n: 9, r: 5 }),
        }),
        B.toma(l({ t: 4.5, alto: 0.98, ala: 0.7, cab: [0, 1] }), {
          x: 24,
          y: -6,
          detras: (b) => sombra(b, x0 + 24, B.suelo, 18),
        }),
        B.toma(l({ t: 5, alto: 0.95, ala: 0.2, cab: [0, 1] }), { x: 4 }),
      ],
    },
  ]);
}

/** Un escupitajo que vuela y revienta al caer. */
function baba(b: PixelBuffer, a: Pt, z: Pt, u: number): void {
  const en = (v: number): Pt => [
    mezcla(a[0], z[0], v),
    mezcla(a[1], z[1], v * v) - 20 * Math.sin(Math.PI * Math.min(1, v * 0.95)),
  ];
  if (u < 1) {
    for (let j = 6; j > 0; j--) {
      const [x, y] = en(Math.max(0, u - j * 0.035));
      b.ellipse(x, y, 4.6 - j * 0.55, 4.2 - j * 0.5, BABA[j > 3 ? 1 : 2]!);
    }
    const [x, y] = en(u);
    b.ellipse(x, y, 7.4, 6.4, BABA[0]!);
    b.ellipse(
      x,
      y,
      6.4,
      5.4,
      (X, Y) => BABA[X - x + (Y - y) < -3 ? 4 : X - x + (Y - y) < 3 ? 3 : 2]!,
    );
    return;
  }
  const q = u - 1;
  const r = 13 * Math.min(1, 0.5 + q * 2);
  b.ellipse(z[0], z[1] - 1, r + 1, 3.6, BABA[0]!);
  b.ellipse(z[0], z[1] - 1, r, 2.8, (X) => BABA[X < z[0] - r * 0.3 ? 3 : 2]!);
  salta(b, [z[0], z[1] - 3], 0.2 + q * 1.3, BABA.slice(1), { n: 18, lejos: 24, alto: 26, tam: 2 });
}

export function masSapo(base: FoeArt, s: Pinta<PoseSapo>): FoeArt {
  const B = new Hoja({ art: base }, 6, 70, 26);
  const [x0] = B.p(48, 0);
  const boca = B.p(82, 42);
  const cae: Pt = [B.p(146, 0)[0], B.suelo];
  return B.con([
    {
      que: 'panzada',
      windup: [
        B.toma(s({ t: 1, k: 0.9, papo: 0.3, vaiven: 0.2 })),
        B.toma(s({ t: 1.4, k: 0.8, papo: 0.35, ojo: 0.9, vaiven: 0.4 }), { x: -2 }),
        B.toma(s({ t: 1.8, k: 0.74, papo: 0.4, ojo: 1, vaiven: 0.5 }), { x: -3 }),
      ],
      strike: [
        B.toma(
          new Cuadro(s({ t: 2.4, k: 1.1, papo: 0.1, ojo: 1, vaiven: -1.1 })).gira([48, 60], -0.22),
          {
            x: 18,
            y: -18,
            detras: (b) => {
              sombra(b, x0 + 20, B.suelo, 26);
              polvo(b, x0 - 20, B.suelo, 0.35, 18, TIERRA, { dir: -1 });
            },
          },
        ),
        B.toma(
          new Cuadro(s({ t: 2.8, k: 1.06, papo: 0.1, ojo: 1, vaiven: 0.8 })).gira([48, 60], 0.16),
          {
            x: 42,
            y: -16,
            detras: (b) => sombra(b, x0 + 44, B.suelo, 28),
          },
        ),
        B.toma(s({ t: 3.2, k: 0.72, papo: 0.7, ojo: 0.1, vaiven: 1.3 }), {
          x: 50,
          detras: (b) => onda(b, x0 + 54, B.suelo, 0.2, 60, TIERRA, [-1, 1], 12),
          delante: (b) => {
            polvo(b, x0 + 54, B.suelo, 0.25, 56, TIERRA, { n: 12, r: 6 });
            salta(b, [x0 + 54, B.suelo - 4], 0.3, TIERRA, { n: 18, lejos: 54, alto: 30, tam: 2 });
          },
        }),
        B.toma(s({ t: 3.6, k: 0.88, papo: 0.4, ojo: 0.4, vaiven: -0.9 }), {
          x: 50,
          detras: (b) => onda(b, x0 + 54, B.suelo, 0.6, 66, TIERRA, [-1, 1], 12),
          delante: (b) => polvo(b, x0 + 54, B.suelo, 0.6, 60, TIERRA, { n: 12, r: 6 }),
        }),
        B.toma(s({ t: 4, k: 0.95, papo: 0.3, vaiven: 0.5 }), { x: 30 }),
      ],
    },
    {
      que: 'escupitajo',
      windup: [
        B.toma(s({ t: 1, dx: -1, k: 0.97, papo: 0.5, ojo: 0.8 })),
        B.toma(s({ t: 1.4, dx: -3, k: 1, papo: 0.85, ojo: 1, vaiven: -0.4 })),
        B.toma(s({ t: 1.8, dx: -4, k: 1.04, papo: 1, ojo: 0.3, vaiven: -0.7 })),
        B.toma(s({ t: 2.2, dx: -5, k: 1.05, papo: 1, ojo: 0.3, vaiven: -0.8 })),
      ],
      strike: [0.14, 0.45, 0.78, 1.1, 1.5].map((u, i) =>
        B.toma(
          s({
            t: 3 + i * 0.4,
            dx: [5, 4, 2, 1, 0][i],
            k: [0.92, 0.94, 0.96, 0.98, 1][i],
            boca: [1, 0.8, 0.5, 0.2, 0][i],
            papo: 0,
            ojo: i < 2 ? 0.2 : 0.8,
            vaiven: [1, 0.6, -0.4, 0.3, 0][i],
          }),
          { delante: (b) => baba(b, boca, cae, u) },
        ),
      ),
    },
  ]);
}

export function masCampana(base: FoeArt, c: Pinta<PoseCampana>): FoeArt {
  const B = new Hoja({ art: base }, 8, 74, 26);
  const [x0] = B.p(52, 0);
  const HIERRO: Rampa = ['#14141c', '#4b4f60', '#8c92a4', '#c8ccd8'];
  /** El garfio de la cadena, con la punta hacia delante y arriba. */
  const garfio = (b: PixelBuffer, [x, y]: Pt) => {
    const q = new PixelBuffer(b.w, b.h);
    for (let i = 0; i <= 18; i++) {
      const a = Math.PI - (i / 18) * Math.PI * 1.35;
      const p: Pt = [x + 7 + Math.cos(a) * 7, y + Math.sin(a) * 7];
      q.ellipse(
        p[0],
        p[1],
        2.2 - i * 0.07,
        2.2 - i * 0.07,
        (X, Y) => HIERRO[X + Y < p[0] + p[1] - 0.6 ? 3 : 2]!,
      );
    }
    b.blit(q.outlined(() => '#0c0b12').crop(1, 1, b.w, b.h), 0, 0);
  };
  const lanza = (u: number, baja: number) => (b: PixelBuffer) => {
    for (const [y, d] of [
      [50, -8],
      [58, 6],
    ] as const) {
      const o = B.p(56, y);
      const z: Pt = [o[0] + 16 + 92 * u, o[1] + d * u + baja];
      cadena(b, o, z, 7 * (1 - u) + 2, HIERRO);
      garfio(b, z);
    }
  };
  return B.con([
    {
      que: 'aplaston',
      windup: [
        B.toma(c({ t: 1, dy: 4, gira: 0.05, brilla: 0.8 })),
        B.toma(c({ t: 1.5, dy: 0, gira: -0.08, brilla: 1, suelta: 0.3 }), {
          x: 10,
          y: -12,
          detras: (b) => sombra(b, x0 + 10, B.suelo, 24),
        }),
        B.toma(c({ t: 2, dy: 0, gira: 0.06, brilla: 1, suelta: 0.5, ojo: 1.1 }), {
          x: 26,
          y: -21,
          detras: (b) => sombra(b, x0 + 26, B.suelo, 20),
        }),
        B.toma(c({ t: 2.5, dy: 0, gira: -0.05, brilla: 1, suelta: 0.5, ojo: 1.15 }), {
          x: 40,
          y: -24,
          detras: (b) => sombra(b, x0 + 40, B.suelo, 18),
        }),
      ],
      strike: [
        B.toma(c({ t: 3, dy: -15, gira: 0, brilla: 1, suelta: 1, ojo: 0.4 }), {
          x: 48,
          detras: (b) => {
            onda(b, x0 + 48, B.suelo, 0.2, 54, TIERRA, [-1, 1], 12);
            rayas(b, x0 + 40, 2, 20, 12, TOQUE, 3, 4);
          },
          delante: (b) => {
            polvo(b, x0 + 48, B.suelo, 0.2, 50, TIERRA, { n: 12, r: 6 });
            salta(b, [x0 + 48, B.suelo - 4], 0.3, TIERRA, { n: 16, lejos: 50, alto: 26, tam: 2 });
          },
        }),
        B.toma(c({ t: 3.3, dy: -14, gira: 0.05, brilla: 1, suelta: 0.9, ojo: 0.4 }), {
          x: 48,
          detras: (b) => onda(b, x0 + 48, B.suelo, 0.5, 60, TIERRA, [-1, 1], 12),
          delante: (b) => {
            polvo(b, x0 + 48, B.suelo, 0.5, 54, TIERRA, { n: 12, r: 6 });
            ecos(b, [x0 + 48, B.suelo - 34], 0, 0.7, 46, TOQUE, 3, 3.1);
          },
        }),
        B.toma(c({ t: 3.6, dy: -14, gira: -0.04, brilla: 0.9, suelta: 0.9, ojo: 0.8 }), {
          x: 48,
          delante: (b) => ecos(b, [x0 + 48, B.suelo - 34], 0, 1.05, 50, TOQUE, 3, 3.1),
        }),
        B.toma(c({ t: 4, dy: -6, gira: 0.06, brilla: 0.7, suelta: 0.4 }), { x: 34, y: -2 }),
        B.toma(c({ t: 4.5, dy: 0, gira: 0.03, brilla: 0.6 }), { x: 12 }),
      ],
    },
    {
      que: 'garfios',
      windup: [
        B.toma(c({ t: 1, dx: -1, gira: 0.12, vuelo: 0.3, brilla: 0.7 })),
        B.toma(c({ t: 1.5, dx: -3, gira: 0.24, vuelo: 0.7, brilla: 0.9, ojo: 1.1 })),
        B.toma(c({ t: 2, dx: -5, gira: 0.3, vuelo: 1, brilla: 1, ojo: 1.15 })),
      ],
      strike: [
        B.toma(c({ t: 3, dx: 2, gira: -0.22, vuelo: -0.8, brilla: 1 }), { detras: lanza(0.5, 0) }),
        B.toma(c({ t: 3.4, dx: 3, gira: -0.28, vuelo: -1, brilla: 1 }), { detras: lanza(0.95, 2) }),
        B.toma(c({ t: 3.8, dx: 3, gira: -0.24, vuelo: -1, brilla: 1 }), {
          detras: lanza(1, 5),
          delante: (b) => salta(b, B.p(168, 56), 0.35, HIERRO, { n: 10, lejos: 12, alto: 14 }),
        }),
        B.toma(c({ t: 4.2, dx: -1, gira: 0.16, vuelo: -0.4, brilla: 0.8 }), {
          detras: lanza(0.5, 8),
        }),
        B.toma(c({ t: 4.6, gira: -0.06, brilla: 0.6 })),
      ],
    },
  ]);
}

/** La postura del Gusano y la del Cangrejo, lo que aquí hace falta de ellas. */
export interface PoseGusano {
  t?: number;
  m: Pt;
  z: Pt;
  mira?: number;
  boca?: number;
  brilla?: number;
  polvo?: number;
}

export function masGusano(base: FoeArt, a: Pinta<PoseGusano>): FoeArt {
  const B = new Hoja({ art: base }, 4, 76, 12);
  const VETA: Rampa = ['#1c2a6a', '#2f5cc4', '#4ea4f0', '#a4e4ff', '#f4ffff'];
  const ROCA: Rampa = ['#33363f', '#51555f', '#747984', '#9ca1a8'];
  const [x0] = B.p(34, 0);
  /** Los cristales del lomo: suben, vuelven a caer por delante y se quedan clavados. */
  const llueve = (u: number) => (b: PixelBuffer) => {
    const q = new PixelBuffer(b.w, b.h);
    for (let i = 0; i < 10; i++) {
      const v = u * 1.35 - azar(i * 3) * 0.3;
      if (v <= 0) continue;
      const x1 = x0 + 74 + i * 10.4 + azar(i * 7) * 6;
      const l = 11 + azar(i * 5) * 7;
      if (v < 0.42) {
        const k = v / 0.42;
        const [x, y] = [x0 - 14 + i * 5 + k * 26, B.suelo - 52 - k * 60 - azar(i) * 14];
        if (y > 2) cristal(q, [x - 2, y + l], [x + 2, y], 2.8, VETA, 0.1);
      } else if (v < 0.86) {
        const k = (v - 0.42) / 0.44;
        const y = mezcla(8, B.suelo - 2, k * k);
        if (y - l > 2) cristal(q, [x1 - 5, y - l], [x1, y], 2.8, VETA, 0.1);
      } else cristal(q, [x1, B.suelo + 1], [x1 - 3 + (i % 3) * 3, B.suelo - l], 3.2, VETA, 0);
      if (v >= 0.8 && v < 1.2)
        salta(b, [x1, B.suelo - 2], (v - 0.8) * 1.8 + 0.1, VETA.slice(1), {
          n: 6,
          lejos: 9,
          alto: 12,
          semilla: i,
        });
    }
    for (let y = B.suelo + 1; y < q.h; y++) for (let x = 0; x < q.w; x++) q.clear(x, y);
    b.blit(q.outlined(() => '#0c1024').crop(1, 1, b.w, b.h), 0, 0);
  };
  /** El bulto de tierra que avanza. */
  const surco = (x: number, h: number) => (b: PixelBuffer) => {
    for (const [d, r] of [
      [-13, 0.55],
      [12, 0.6],
      [0, 1],
    ] as const)
      bloque(b, [x + d, B.suelo - h * r * 0.35], h * r * 0.8, d, ROCA);
    polvo(b, x - 6, B.suelo, 0.35, 22, TIERRA, { n: 9, r: 5, dir: -1 });
    salta(b, [x, B.suelo - h * 0.6], 0.3, ROCA, { n: 9, lejos: 16, alto: 16, tam: 2 });
  };
  const fuera = (p: PoseGusano) => a(p);
  const nada: PoseGusano = { m: [0, 10], z: [0, 34], boca: 0, brilla: 0.4 };
  /** Solo lo que sale del otro agujero, `d` píxeles más allá. */
  const alli = (d: number, p: PoseGusano, mas?: (b: PixelBuffer) => void) =>
    B.toma(a(nada), {
      delante: (b) => {
        new Cuadro(a(p)).pinta(b, 4 + d, 12);
        mas?.(b);
      },
    });
  return B.con([
    {
      que: 'lluvia-de-cristales',
      windup: [
        B.toma(fuera({ t: 1, m: [-10, -74], z: [26, -62], mira: -0.35, boca: 0.5, brilla: 1 })),
        B.toma(fuera({ t: 1.5, m: [-12, -64], z: [12, -68], mira: -0.95, boca: 0.8, brilla: 1.5 })),
        B.toma(fuera({ t: 2, m: [-10, -60], z: [7, -69], mira: -1.15, boca: 1, brilla: 2 })),
        B.toma(fuera({ t: 2.5, m: [-11, -60], z: [5, -69], mira: -1.2, boca: 1, brilla: 2.2 })),
      ],
      strike: [0.18, 0.42, 0.66, 0.86, 1].map((u, i) =>
        B.toma(
          fuera({
            t: 3 + i,
            m: [-4 + i, -76],
            z: [18 + i * 5, -66 + i * 2],
            mira: -0.8 + i * 0.22,
            boca: 0.9 - i * 0.12,
            brilla: 0.4,
          }),
          { delante: llueve(u) },
        ),
      ),
    },
    {
      que: 'bajo-tierra',
      windup: [
        B.toma(fuera({ t: 1, m: [0, -64], z: [30, -38], mira: 0.5, boca: 0.3 })),
        B.toma(fuera({ t: 1.5, m: [-2, -40], z: [20, -14], mira: 1, boca: 0.2, polvo: 0.3 })),
        B.toma(fuera({ t: 2, m: [0, -14], z: [12, 6], mira: 1.3, boca: 0.1, polvo: 0.7 })),
        B.toma(a(nada), { delante: surco(x0 + 34, 11) }),
      ],
      strike: [
        B.toma(a(nada), { delante: surco(x0 + 68, 14) }),
        alli(92, { t: 3, m: [-4, -30], z: [2, -44], mira: -1.35, boca: 1, brilla: 1.6 }, (b) => {
          salta(b, [x0 + 94, B.suelo - 10], 0.3, ROCA, { n: 22, lejos: 36, alto: 40, tam: 3 });
          polvo(b, x0 + 92, B.suelo, 0.3, 40, TIERRA, { n: 12, r: 6 });
        }),
        alli(92, { t: 3.4, m: [-6, -50], z: [4, -66], mira: -1.25, boca: 0.9, brilla: 1.8 }, (b) =>
          salta(b, [x0 + 94, B.suelo - 10], 0.6, ROCA, { n: 22, lejos: 42, alto: 46, tam: 3 }),
        ),
        alli(92, { t: 3.8, m: [-6, -50], z: [3, -62], mira: -1.2, boca: 0.15, brilla: 1.4 }),
        alli(92, { t: 4.2, m: [-2, -28], z: [2, -30], mira: -1.2, boca: 0.1, brilla: 0.8 }),
        B.toma(fuera({ t: 4.8, m: [-4, -44], z: [18, -40], mira: -0.2, boca: 0.2 })),
      ],
    },
  ]);
}

export interface PoseCangrejo {
  t?: number;
  dx?: number;
  baja?: number;
  pinza?: readonly [number, number, number, number];
  chica?: readonly [number, number, number, number];
  ojo?: number;
  mete?: number;
  barca?: number;
}

export function masCangrejo(base: FoeArt, a: Pinta<PoseCangrejo>): FoeArt {
  const B = new Hoja({ art: base }, 12, 66, 6);
  const suelo = base.poses.idle.h - 2;
  const [x0] = B.p(55, 0);
  const ESPUMA: Rampa = ['#2c5058', '#5c98a8', '#a4dcdc', '#f0ffff'];
  const MAR: Rampa = ['#1c3038', '#2c5058', '#4a7c80', '#a8ccc0', '#e8f8f0'];
  const pompas = (u: number, t: number) => (b: PixelBuffer) => {
    for (let i = 0; i < 20; i++) {
      const v = u * 1.5 - (i / 20) * 0.62;
      if (v <= 0 || v > 1) continue;
      const d = 88 * v;
      const x = x0 + 42 + d;
      const y = B.suelo - 26 + Math.sin(v * 7 + i * 1.9 + t) * (4 + v * 9) - v * 4;
      const r = (2 + azar(i * 7) * 3.4) * Math.min(1, 0.45 + v * 1.6);
      if (v > 0.93) {
        for (let k = 0; k < 6; k++)
          b.set(x + Math.cos(k) * (r + 2), y + Math.sin(k) * (r + 2), ESPUMA[3]!);
        continue;
      }
      b.ellipse(x, y, r, r, (X, Y, q) =>
        q > 0.66 ? ESPUMA[X + Y < x + y ? 2 : 1]! : bayer(X, Y) > 0.7 ? ESPUMA[1]! : b.get(X, Y),
      );
      b.set(x - r * 0.45, y - r * 0.5, ESPUMA[3]!);
      b.set(x - r * 0.45 + 1, y - r * 0.5, ESPUMA[3]!);
    }
  };
  // Cerrado en la barca: se vuelca hacia delante sobre la quilla.
  const cerrado: PoseCangrejo = {
    mete: 1,
    ojo: 0.1,
    baja: 5,
    pinza: [13, -2, -0.3, 0.1],
    chica: [12, 0, 0.1, 0.1],
  };
  const barca = (g: number, p: PoseCangrejo = {}) =>
    new Cuadro(a({ ...cerrado, ...p })).gira([50, suelo], g, hasta([0, suelo + 30], [0, suelo]));
  return B.con([
    {
      que: 'pompas',
      windup: [
        B.toma(a({ t: 1, dx: -1, baja: 1, pinza: [13, -3, -0.1, 0.2] })),
        B.toma(a({ t: 1.5, dx: -3, baja: 2, mete: 0.3, pinza: [10, -8, -0.3, 0.3], ojo: 1 })),
        B.toma(a({ t: 2, dx: -4, baja: 2, mete: 0.4, pinza: [7, -12, -0.5, 0.5], ojo: 1 }), {
          delante: pompas(0.08, 0),
        }),
      ],
      strike: [0.25, 0.5, 0.75, 1, 1.25].map((u, i) =>
        B.toma(
          a({
            t: 3 + i * 0.5,
            dx: [3, 3, 2, 1, 0][i],
            baja: i % 2 ? 2 : 1,
            pinza: [8, -13, -0.6, 0.6 - i * 0.1],
            barca: i % 2 ? 0.02 : -0.01,
          }),
          { delante: pompas(u, i * 0.5) },
        ),
      ),
    },
    {
      que: 'abordaje',
      windup: [
        B.toma(a({ ...cerrado, t: 1, mete: 0.6, baja: 3 }), { x: -2 }),
        B.toma(barca(-0.05, { t: 1.5 }), { x: -6 }),
        B.toma(barca(-0.09, { t: 2 }), {
          x: -9,
          detras: (b) => polvo(b, x0 - 24, B.suelo, 0.3, 14, MAR, { dir: -1 }),
        }),
      ],
      strike: [
        B.toma(barca(0.04, { t: 2.4 }), {
          x: 18,
          detras: (b) => rayas(b, x0 - 20, 30, 84, 26, MAR, 2, 8),
          delante: (b) => polvo(b, x0 + 34, B.suelo, 0.2, 20, MAR, { n: 8, r: 5 }),
        }),
        B.toma(barca(0.1, { t: 2.8 }), {
          x: 46,
          detras: (b) => rayas(b, x0 + 8, 30, 84, 30, MAR, 6, 9),
          delante: (b) => polvo(b, x0 + 66, B.suelo, 0.25, 22, MAR, { n: 9, r: 6 }),
        }),
        B.toma(barca(0.14, { t: 3.2 }), {
          x: 56,
          detras: (b) => onda(b, x0 + 88, B.suelo, 0.3, 34, MAR, [-1, 1], 11),
          delante: (b) => {
            polvo(b, x0 + 88, B.suelo, 0.3, 30, MAR, { n: 10, r: 6 });
            salta(b, [x0 + 92, B.suelo - 20], 0.35, MAR, { n: 16, lejos: 24, alto: 26, tam: 2 });
          },
        }),
        B.toma(a({ ...cerrado, t: 3.6, mete: 0.6, baja: 3 }), { x: 46 }),
        B.toma(a({ t: 4, baja: 1 }), { x: 20 }),
      ],
    },
  ]);
}
