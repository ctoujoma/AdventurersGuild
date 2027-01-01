/**
 * La Reina Polilla, guardiana del bosque: alas de luna con dos ojos pintados que no están pintados, y
 * una gorguera de pelo blanco. Tres ataques: el polvo (junta las alas arriba y las abre de golpe), el
 * picado (sube y cae con las garras) y la mirada (los ojos de las alas se encienden y queman donde
 * miran). Al morir las alas se le rinden y cae como una hoja.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, girado, mezcla, porColor, type Pt } from '../pinceles';
import { Talla, entre, hacia, pelo, posa } from '../talla';
import { haz, orbe, polvo, rafaga, rayas, salta, tajo } from '../efectos';
import { curva, ese, vuelta } from './comun';

const W = 212;
const H = 136;
const X0 = 76;
const suelo = H - 2;
const C = {
  ala: ['#10302e', '#1c5a50', '#358c70', '#66bc90', '#a8e4b8', '#e6ffe4'],
  borde: ['#26103a', '#50246a', '#84469a', '#bc80c4', '#ecc4ec'],
  ojo: ['#3c0c14', '#9c2420', '#ee7428', '#ffd470', '#fff8d8'],
  pelo: ['#4c4854', '#8c8890', '#c6c2ba', '#f0ecdc', '#ffffff'],
  panza: ['#3a2a3c', '#6c5462', '#a48c8c', '#d8c8b4', '#faf0d8'],
  pata: ['#1a0e1c', '#3e2238', '#6a4058', '#a07088'],
  oro: ['#5a300c', '#a86c18', '#e8b43c', '#ffe88c', '#ffffff'],
} as const;
const POLVILLO = ['#358c70', '#66bc90', '#c8f4a8', '#fff8b8', '#ffffff'];
const ASCUA = ['#9c2420', '#ee7428', '#ffc050', '#ffffff'];
const TIERRA = ['#3a3428', '#5e5840', '#8a8464', '#b4b08c'];

interface Pose {
  t: number;
  dx: number;
  alto: number;
  /** Lo que se inclina el cuerpo. */
  gira: number;
  /** El aleteo: 1, arriba; -1, abajo. */
  ala: number;
  /** Cuánto se abren a lo ancho (0, de canto; 1, del todo). */
  abre: number;
  /** Lo encendidos que están los ojos de las alas. */
  brilla: number;
  garras: number;
  ojo: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  alto: 43,
  gira: 0,
  ala: 0.1,
  abre: 1,
  brilla: 0,
  garras: 0,
  ojo: 1,
};

/** Redondea las esquinas de un polígono. */
function suaviza(l: readonly Pt[], n = 2): Pt[] {
  let p = [...l];
  for (let k = 0; k < n; k++)
    p = p.flatMap((a, i): Pt[] => {
      const z = p[(i + 1) % p.length]!;
      return [
        [mezcla(a[0], z[0], 0.25), mezcla(a[1], z[1], 0.25)],
        [mezcla(a[0], z[0], 0.75), mezcla(a[1], z[1], 0.75)],
      ];
    });
  return p;
}

const ARRIBA: readonly Pt[] = [
  [2, 2],
  [-6, -12],
  [-20, -27],
  [-37, -35],
  [-52, -34],
  [-55, -27],
  [-49, -17],
  [-47, -8],
  [-41, 1],
  [-28, 7],
  [-12, 8],
];
const ABAJO: readonly Pt[] = [
  [2, 0],
  [-14, 2],
  [-29, 6],
  [-38, 15],
  [-38, 26],
  [-33, 33],
  [-35, 38],
  [-33, 44],
  [-28, 45],
  [-25, 39],
  [-22, 34],
  [-13, 30],
  [-4, 18],
];

function bicho(p: Pose): Talla {
  const s = new Talla(W, H);
  const P: Pt = [X0 + p.dx, suelo - p.alto];
  const g = girado(P, p.gira);

  /** `lado`: -1, el ala de detrás (la que se ve entera); 1, la de delante. */
  const ala = (lado: 1 | -1, luz: number) => {
    const o = g(lado > 0 ? 3 : -2, -4);
    const k = (lado > 0 ? 0.86 : 1) * p.abre;
    const sitio = (arriba: boolean) => {
      const a = (arriba ? p.ala * 0.55 : p.ala * 0.22) + (arriba ? 0 : 0.06);
      const [c, n] = [Math.cos(a), Math.sin(a)];
      const q = p.gira * (lado > 0 ? 1 : -1);
      const [cq, sq] = [Math.cos(q), Math.sin(q)];
      const ida = (x: number, y: number): Pt => {
        const [x1, y1] = [(x * c - y * n) * k * 0.95, (x * n + y * c) * 0.95];
        return [o[0] - lado * (x1 * cq - y1 * sq), o[1] + x1 * sq + y1 * cq];
      };
      const vuelta_ = (x: number, y: number): Pt => {
        const [dx, dy] = [-(x - o[0]) * lado, y - o[1]];
        const [x1, y1] = [(dx * cq + dy * sq) / (k * 0.95 || 1), (-dx * sq + dy * cq) / 0.95];
        return [x1 * c + y1 * n, -x1 * n + y1 * c];
      };
      return { ida, vuelta_ };
    };
    const pinta = (l: readonly Pt[], arriba: boolean, lz: number, ojo: Pt, r: number) => {
      const { ida, vuelta_ } = sitio(arriba);
      const pts = suaviza(l.map(([x, y]) => ida(x, y)));
      s.tela(
        pts,
        C.ala,
        (x, y) => {
          const [u, v] = vuelta_(x, y);
          const q = Math.hypot(u * 0.95, v * (arriba ? 1.1 : 0.9));
          const nervio = Math.abs(Math.sin(Math.atan2(v, u) * 9)) < 0.16 ? -0.08 : 0;
          const banda = Math.abs(q - (arriba ? 24 : 18) - Math.sin(v * 0.5) * 1.6) < 1.5 ? -0.2 : 0;
          return 0.84 - q * 0.0055 + nervio + banda;
        },
        { luz: lz, sombra: 0.5 },
      );
      if (arriba) {
        // El borde de delante, morado, y los flecos de detrás.
        const filo = [
          [1, 0],
          [-6, -12],
          [-20, -26],
          [-37, -34],
          [-52, -32],
        ].map(([x, y]) => ida(x!, y!));
        s.trazo(filo, [5.4, 2.4], C.borde, { luz: lz + 0.04, sombra: 0.4 });
        for (const [x, y] of [
          [-49, -20],
          [-46, -10],
          [-41, -2],
          [-33, 4],
        ] as const)
          s.masa([bulto(...ida(x, y), 2, 1.8)], C.borde, { luz: lz, sombra: 0 });
      } else {
        for (const [x, y] of [
          [-36, 18],
          [-36, 26],
          [-26, 30],
          [-17, 29],
        ] as const)
          s.masa([bulto(...ida(x, y), 1.8, 1.6)], C.borde, { luz: lz, sombra: 0 });
      }
      // El ojo.
      const c = ida(...ojo);
      const f = p.brilla;
      const kx = Math.max(0.3, k);
      s.masa([bulto(c[0], c[1], r * kx, r)], C.borde, { luz: lz - 0.12, sombra: 0.5 });
      s.masa([bulto(c[0], c[1], r * 0.8 * kx, r * 0.8)], C.ojo, { luz: lz + f * 0.34, sombra: 0 });
      s.masa(
        [bulto(c[0], c[1], r * (0.46 - f * 0.2) * kx, r * (0.48 - f * 0.1))],
        ['#050308', '#140a18', '#241428'],
        { luz: -0.2, sombra: 0 },
      );
      s.punto(c[0] - r * 0.2 * kx, c[1] - r * 0.24, '#ffffff').punto(
        c[0] - r * 0.2 * kx + 1,
        c[1] - r * 0.24,
        f > 0.4 ? '#fff0a0' : '#8ce0e0',
      );
    };
    pinta(ABAJO, false, luz - 0.05, [-25, 19], 5.4);
    pinta(ARRIBA, true, luz, [-34, -15], 9.4);
  };

  const pata = (x: number, y: number, k: Pt, z: Pt, luz: number) => {
    const a = g(x, y);
    const f = p.garras;
    const go = (q: Pt): Pt => g(x + q[0] + f * 7, y + q[1] - f * 3);
    s.trazo([a, go(k)], [3, 2.4], C.pata, { luz });
    s.trazo(
      curva(go(k), go([mezcla(k[0], z[0], 0.3) + 2, mezcla(k[1], z[1], 0.6)]), go(z), 6),
      (u) => 2.4 - u * 1.4,
      C.pata,
      { luz },
    );
    const q = go(z);
    s.trazo([q, [q[0] + 3, q[1] + 1.6]], [1.6, 0.7], C.pata, { luz: luz + 0.2, sombra: 0 });
  };

  ala(1, -0.14);
  ala(-1, 0.02);
  for (const [x, k, z] of [[6, [12, 1], [20, 9]]] as const) pata(x, 1, k as Pt, z as Pt, -0.1);
  // La panza: anillada, curva y colgando.
  const pz = ese(g(-1, 4), g(-3, 14), g(-9, 22), g(-3 + Math.sin(p.t) * 1.4, 34), 11);
  for (let i = 0; i <= 11; i++) {
    const [x, y] = pz[i]!;
    s.masa([bulto(x, y, 7.6 - i * 0.48, 5 - i * 0.2)], C.panza, {
      luz: i % 2 ? 0.14 : -0.08,
      sombra: 0.9,
    });
  }
  const pn = pz[11]!;
  s.trazo([pn, [pn[0] + 2, pn[1] + 6]], [2.6, 0.7], C.pata, { luz: 0.1 });
  // El pecho y la gorguera, a mechones.
  s.masa([bulto(...g(0, -2), 8.4, 8.4), bulto(...g(3, -7), 7, 6)], C.pelo, {
    luz: -0.08,
    tex: pelo(1.6, 0.12, P, 4, 1.4),
  });
  for (const [x, k, z] of [
    [6, [12, 4], [19, 15]],
    [3, [10, 10], [11, 23]],
  ] as const)
    pata(x, 2, k as Pt, z as Pt, 0.1);
  // La cabeza: las antenas de pluma, los ojazos y los colmillos.
  const gh = girado(g(9, -14), p.gira * 0.5);
  const v = Math.sin(p.t) * 1.2;
  for (const [pts, luz, lado] of [
    [ese(gh(4, -6), gh(8, -15), gh(13, -21), gh(23, -21 + v), 12), -0.08, 1],
    [ese(gh(-2, -6), gh(-4, -15), gh(-7, -22), gh(-17, -25 + v), 12), 0.06, -1],
  ] as const) {
    s.trazo(pts, [2.3, 1.2], C.oro, { luz });
    pts.forEach(([x, y], i) => {
      if (i < 3 || i % 2) return;
      const [xa, ya] = pts[i - 1]!;
      const a = Math.atan2(y - ya, x - xa) + lado * 0.9;
      const l = 6.4 - Math.abs(i - 7) * 0.5;
      s.trazo(
        [
          [x, y],
          [x + Math.cos(a) * l, y + Math.sin(a) * l],
        ],
        [1.5, 0.8],
        C.oro,
        { luz: luz - 0.1, sombra: 0.3 },
      );
    });
  }
  s.masa([bulto(...gh(0, 0), 8.4, 7.6), bulto(...gh(3.6, 3.4), 4.6, 3.6)], C.pelo, { luz: 0.03 });
  for (const [x, y, q, l] of [
    [7.4, -0.8, 3.3, -0.1],
    [1.6, -0.8, 4.9, 0.02],
  ] as const) {
    s.masa(
      [bulto(...gh(x, y), q, q * 1.06)],
      p.ojo > 0.5
        ? ['#2c0410', '#6c0c24', '#b4243c', '#f06468', '#ffc0b0']
        : ['#180810', '#2c1420', '#442434'],
      { luz: l, sombra: 0.9 },
    );
    if (p.ojo > 0.5)
      s.punto(...gh(x - 1.6, y - 2), '#ffffff').punto(...gh(x - 0.6, y - 2), '#ffffff');
  }
  for (const [x, l] of [
    [3, 6],
    [6.8, 5],
  ] as const)
    s.trazo([gh(x, 5.4), gh(x + 1.2, 5.4 + l * 0.6), gh(x + 0.4, 5.4 + l)], [2.6, 0.8], C.pata, {
      luz: 0.2,
      sombra: 0.4,
    });
  // Los mechones de la gorguera, por encima de todo.
  for (let i = 0; i < 9; i++) {
    const a = 0.3 + i * 0.36;
    const o = g(4 + Math.cos(a) * 4, -6 + Math.sin(a) * 3.4);
    const q = a + p.gira + Math.sin(p.t + i) * 0.07;
    s.trazo([o, [o[0] + Math.cos(q) * 7.4, o[1] + Math.sin(q) * 6.4]], [5, 0.8], C.pelo, {
      luz: 0.1 + (i % 2) * 0.1,
      sombra: 0.6,
    });
  }
  return s;
}

/** Caída, con las alas de manta. */
function caida(u: number): PixelBuffer {
  const s = new Talla(W, H);
  const X = X0 - 2;
  const y = suelo;
  const manta = (l: readonly Pt[], r: number, luz: number, ojo: Pt) => {
    s.tela(
      suaviza(l.map(([a, b]): Pt => [X + a, y - b])),
      C.ala,
      (px, py) => 0.74 - Math.abs(Math.sin((px - X) * 0.16)) * 0.16 - (py - y) * -0.006,
      { luz },
    );
    s.masa([bulto(X + ojo[0], y - ojo[1], r, r * 0.5)], C.borde, { luz: luz - 0.12, sombra: 0.4 });
    s.masa([bulto(X + ojo[0], y - ojo[1], r * 0.8, r * 0.38)], C.ojo, {
      luz: luz - 0.22,
      sombra: 0,
    });
    s.masa([bulto(X + ojo[0], y - ojo[1], r * 0.44, r * 0.22)], ['#050308', '#140a18'], {
      luz: -0.2,
      sombra: 0,
    });
  };
  const k = u * 10;
  manta(
    [
      [2, 6],
      [16, 13 + k],
      [34, 14 + k],
      [52, 8 + k * 0.6],
      [60, 1],
      [46, 0],
      [22, 0],
      [4, 0],
    ],
    8,
    -0.14,
    [38, 6 + k * 0.5],
  );
  manta(
    [
      [-2, 6],
      [-16, 17 + k * 1.4],
      [-34, 19 + k * 1.4],
      [-54, 12 + k],
      [-63, 2],
      [-50, 0],
      [-28, 0],
      [-4, 0],
    ],
    9,
    0,
    [-38, 8 + k * 0.6],
  );
  s.trazo(
    [
      [X - 54, y - 11 - k],
      [X - 34, y - 18 - k * 1.4],
      [X - 16, y - 16 - k * 1.4],
      [X - 2, y - 6],
    ],
    [2.6, 4.6],
    C.borde,
    { luz: 0.02 },
  );
  for (let i = 9; i >= 0; i--)
    s.masa([bulto(X - 4 - i * 2.6, y - 5 + i * 0.16, 4.4, 5 - i * 0.24)], C.panza, {
      luz: i % 2 ? 0.12 : -0.08,
      sombra: 0.9,
    });
  for (const x of [2, 6, 10])
    s.trazo(
      [
        [X + x, y - 7],
        [X + x + 3, y - 14 - u * 3],
        [X + x + 7, y - 12 - u * 3],
      ],
      [2.4, 1],
      C.pata,
      { luz: 0.06 },
    );
  s.masa([bulto(X + 4, y - 6, 8, 6)], C.pelo, { luz: -0.06 });
  for (let i = 0; i < 6; i++)
    s.trazo(
      [
        [X + 6 + i, y - 7],
        [X + 1 + i * 3.6, y - 1 - (i % 2) * 2],
      ],
      [4.6, 0.8],
      C.pelo,
      { luz: 0.1 + (i % 2) * 0.1, sombra: 0.5 },
    );
  s.masa([bulto(X + 15, y - 5.4, 6, 5.2)], C.pelo, { luz: 0.02 });
  s.masa([bulto(X + 17, y - 6, 3.4, 3.4)], ['#180810', '#2c1420', '#442434'], {
    luz: 0,
    sombra: 0.6,
  });
  s.trazo(
    [
      [X + 15, y - 10],
      [X + 17, y - 16],
    ],
    [3, 0.7],
    C.oro,
    { luz: 0.1 },
  );
  s.trazo(
    [
      [X + 11, y - 10],
      [X + 9, y - 15],
    ],
    [3, 0.7],
    C.oro,
    { luz: 0.1 },
  );
  s.trazo(curva([X + 19, y - 8], [X + 28, y - 11], [X + 36, y - 3], 8), [2, 0.8], C.oro);
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

const { m, d, con } = posa(bicho, QUIETO);
const JUNTA = m({ dx: -6, alto: 52, gira: -0.16, ala: 1.5, abre: 0.86, brilla: 0.3 });
const ABRE = m({ dx: 2, alto: 48, gira: 0.16, ala: -0.7, abre: 1.04, brilla: 0.2, garras: 0.3 });
const SUBE = m({ dx: -12, alto: 64, gira: -0.34, ala: 1.1, abre: 0.9, garras: 0.5 });
const CAE = m({ dx: 30, alto: 40, gira: 0.5, ala: 1.5, abre: 0.72, garras: 1.3 });
const ARANA = m({ dx: 34, alto: 34, gira: 0.3, ala: 0.5, abre: 0.9, garras: 1 });
const MIRA = m({ dx: -2, alto: 50, gira: -0.06, ala: 0.5, abre: 1.06, brilla: 1 });
const DUELE = m({ dx: -9, alto: 48, gira: -0.36, ala: 0.8, abre: 0.7, ojo: 0, garras: 0.4 });
const CEDE = m({ dx: -6, alto: 32, gira: 0.3, ala: 1.5, abre: 0.66, ojo: 0 });
const BLANCO: Pt = [X0 + 100, suelo - 16];
/** Dónde queda el ojo del ala de detrás y el de la de delante. */
const OJOS: readonly Pt[] = [
  [X0 - 32, suelo - 80],
  [X0 + 32, suelo - 78],
];

export const polillaArt = porColor(1, () =>
  arte(
    'grande',
    'polilla',
    {
      idle: vuelta(8, (t) =>
        d(
          m({
            t,
            ala: 0.25 + Math.sin(t) * 0.85,
            alto: 43 - Math.sin(t + 0.9) * 2.4,
            abre: 1 - Math.max(0, Math.sin(t)) * 0.08,
          }),
        ),
      ),
      windup: hacia(QUIETO, JUNTA, 5).map((p, i) =>
        con(
          { ...p, t: i },
          (b) =>
            i > 1 &&
            salta(b, [X0 - 8, suelo - 92], 0.3 + i * 0.12, POLVILLO, {
              n: 10,
              lejos: 34,
              alto: 8,
              cae: 8,
              semilla: i,
            }),
        ),
      ),
      strike: [
        con(entre(JUNTA, ABRE, 0.55), (b) =>
          rafaga(b, [X0 + 14, suelo - 50], 0.14, 100, 0.4, 1, POLVILLO, 0.42, 90),
        ),
        con(ABRE, (b) => rafaga(b, [X0 + 14, suelo - 50], 0.14, 104, 0.78, 2, POLVILLO, 0.42, 100)),
        con(m({ t: 2, ala: -0.5 }, ABRE), (b) =>
          rafaga(b, [X0 + 14, suelo - 50], 0.14, 106, 1, 3, POLVILLO, 0.42, 90),
        ),
        con(entre(ABRE, QUIETO, 0.55), (b) =>
          salta(b, [X0 + 76, suelo - 30], 0.7, POLVILLO, { n: 22, lejos: 34, alto: 20, cae: 18 }),
        ),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map((p, i) =>
        con(
          p,
          (b) =>
            i < 2 &&
            salta(b, [X0 - 6, suelo - 56], 0.35 + i * 0.3, POLVILLO, {
              n: 14,
              lejos: 26,
              alto: 14,
              cae: 20,
            }),
        ),
      ),
      down: [
        d(DUELE),
        d(CEDE),
        ...[1, 0.5, 0.15].map((u, i) => {
          const b = caida(u);
          polvo(b, X0, suelo, 0.3 + i * 0.25, 110, TIERRA, { n: 12 });
          salta(b, [X0, suelo - 14], 0.4 + i * 0.2, POLVILLO, {
            n: 20,
            lejos: 50,
            alto: 24,
            cae: 20,
          });
          return b;
        }),
        caida(0),
      ],
    },
    {
      foot: X0,
      chest: 46,
      span: 70,
      big: true,
      vuela: 9,
      ataques: [
        {
          que: 'picado',
          windup: hacia(QUIETO, SUBE, 5).map((p, i) =>
            d({ ...p, t: i, ala: p.ala - (i % 2) * 0.9 }),
          ),
          strike: [
            con(CAE, (b) => rayas(b, X0 + 4, suelo - 88, suelo - 30, 42, POLVILLO, 3, 9)),
            con(ARANA, (b) => {
              for (const i of [0, 1, 2])
                tajo(b, [X0 + 56 + i * 9, suelo - 34], 28, 5, -1.3, 0.9, POLVILLO);
              salta(b, [X0 + 84, suelo - 20], 0.35, POLVILLO, {
                n: 16,
                lejos: 20,
                alto: 18,
                tam: 2,
              });
            }),
            con(m({ t: 1, ala: -0.4 }, ARANA), (b) => {
              for (const i of [0, 1, 2])
                tajo(b, [X0 + 56 + i * 9, suelo - 34], 29, 4, -0.5, 1.1, POLVILLO, 0.55);
            }),
            d(entre(ARANA, QUIETO, 0.55)),
          ],
        },
        {
          que: 'mirada',
          windup: hacia(QUIETO, MIRA, 5).map((p, i) =>
            con(
              { ...p, t: i },
              (b) => i > 1 && OJOS.forEach((o, j) => orbe(b, o, 1.5 + (i - 2) * 1.6, i + j, ASCUA)),
            ),
          ),
          strike: [
            ...[0.5, 1].map((u, i) =>
              con(m({ t: i * 2 }, MIRA), (b) => {
                OJOS.forEach((o, j) =>
                  haz(
                    b,
                    o,
                    [mezcla(o[0], BLANCO[0], u), mezcla(o[1], BLANCO[1], u)],
                    2.6 + i,
                    i * 3 + j,
                    ASCUA,
                  ),
                );
                if (i) salta(b, BLANCO, 0.4, ASCUA, { n: 18, lejos: 18, alto: 22, tam: 2 });
              }),
            ),
            con(m({ t: 5 }, MIRA), (b) => {
              OJOS.forEach((o, j) => haz(b, o, BLANCO, 1.8, 7 + j, ASCUA));
              orbe(b, BLANCO, 9, 2, ASCUA);
              salta(b, BLANCO, 0.65, ASCUA, { n: 18, lejos: 26, alto: 24, tam: 2 });
            }),
            con(entre(MIRA, QUIETO, 0.5), (b) =>
              polvo(b, BLANCO[0], suelo, 0.5, 30, TIERRA, { n: 8 }),
            ),
          ],
        },
      ],
    },
  ),
);
