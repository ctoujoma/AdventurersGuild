/**
 * El Tocón Rey, guardián del bosque: lo que quedó de un árbol enorme, con las astillas por corona,
 * barba de musgo y una cara en el hueco. Tres ataques: el mazazo (levanta los dos brazos de rama y
 * los deja caer), las raíces (hunde un puño y salen por delante) y las astillas (se echa atrás y
 * dispara la corona). Al morir pierde los brazos, se le apagan los ojos y vuelve a ser un tocón… al
 * que le sale un brote.
 */
import type { PixelBuffer } from '../pixel';
import { arte, azar, bulto, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pelo, posa } from '../talla';
import { estacas, onda, polvo, rayas, salta, tajo } from '../efectos';
import { curva, vuelta } from './comun';

const W = 168;
const H = 98;
const X0 = 62;
const suelo = H - 2;
const C = {
  corteza: ['#150e0c', '#2a1d16', '#443022', '#624630', '#846342', '#aa8659', '#cdb07c'],
  dentro: ['#4a2e1a', '#8a5c34', '#c3925a', '#e8c48a', '#fbe8bc'],
  musgo: ['#16281a', '#2a4826', '#487034', '#74983f', '#a8c05a'],
  seta: ['#6a2212', '#b84a20', '#ee8c3c', '#ffc880'],
  hondo: ['#0b0706', '#170e0a', '#2a1810'],
} as const;
const LUMBRE = ['#8a2c08', '#f08018', '#ffc848', '#fff6c0'];
const TIERRA = ['#3a2c20', '#6a5238', '#9a7c54', '#c8ac7c'];
const LUZ = ['#846342', '#cdb07c', '#f4e6c0', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  /** Lo que se inclina (lo que se va la corona, en píxeles). */
  gira: number;
  baja: number;
  /** El codo y el puño de cada brazo, desde el hombro. */
  cerca: readonly [Pt, Pt];
  lejos: readonly [Pt, Pt];
  boca: number;
  /** Los ojos: 1, encendidos. */
  ojo: number;
  corona: number;
  /** Los brazos, caídos en el suelo. */
  sin: number;
  brote: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  gira: 2,
  baja: 0,
  cerca: [
    [-13, 13],
    [-9, 34],
  ],
  lejos: [
    [13, 12],
    [19, 33],
  ],
  boca: 0.3,
  ojo: 1,
  corona: 1,
  sin: 0,
  brote: 0,
};
/** Las astillas: por dónde sale cada una (-1 a 1 del ancho), cuánto sube y cuánto se abre. */
const DETRAS = [
  [-0.62, 13, 0.1],
  [-0.2, 19, 0.06],
  [0.26, 15, 0.1],
  [0.66, 18, 0.1],
] as const;
const DELANTE = [
  [-0.84, 17, 0.14],
  [-0.46, 10, 0.06],
  [-0.08, 14, 0],
  [0.34, 9, 0.05],
  [0.82, 21, 0.14],
] as const;

function tocon(p: Pose): Talla {
  const s = new Talla(W, H);
  const X = X0 + p.dx;
  const alto = 47 - p.baja;
  const top = suelo - alto;
  const eje = (y: number) => X + p.gira * ((suelo - y) / 47) ** 1.4;
  // El perfil: ancho abajo (las raíces), cintura, y un poco más ancho en los hombros.
  const medio = (y: number) => {
    const v = (suelo - y) / alto;
    return 17.5 + 11 * Math.max(0, 1 - v * 3.2) ** 2 + 2.6 * Math.max(0, v - 0.55) * 2;
  };
  const veta = pelo(1.45, 0.1, [X, suelo], 11, 2.4);

  // ---- Los brazos: dos ramas gordas que acaban en un puño de raíces con garras.
  const brazo = (h: Pt, [c, z]: readonly [Pt, Pt], luz: number, lado: number) => {
    const E: Pt = [h[0] + c[0], h[1] + c[1]];
    const Z: Pt = [h[0] + z[0], h[1] + z[1]];
    const a = Math.atan2(Z[1] - E[1], Z[0] - E[0]);
    const fino = (u: number): Pt => [Z[0] + Math.cos(u) * 4, Z[1] + Math.sin(u) * 4];
    // Una ramita seca en el codo.
    s.trazo(
      [E, [E[0] - lado * -6, E[1] - 5], [E[0] + lado * 7, E[1] - 12]],
      [3.6, 0.8],
      C.corteza,
      { luz },
    );
    for (const [q, l] of [
      [-0.85, 11],
      [0, 13],
      [0.85, 10],
    ] as const) {
      const o = fino(a + q);
      const b: Pt = [
        o[0] + Math.cos(a + q * 1.1) * l * 0.5,
        o[1] + Math.sin(a + q * 1.1) * l * 0.5,
      ];
      const f: Pt = [
        b[0] + Math.cos(a + q * 0.3) * l * 0.55,
        b[1] + Math.sin(a + q * 0.3) * l * 0.55,
      ];
      // Lo que toca el suelo se dobla por encima.
      const tope = (v: Pt): Pt => [v[0], Math.min(v[1], suelo - 0.6)];
      s.trazo([o, tope(b), tope(f)], [6, 1], C.corteza, { luz: luz + 0.06 });
    }
    s.masa(
      [
        bulto(h[0], h[1], 7.5, 7),
        ...tramo(h, E, 6.6, 5.4),
        bulto(E[0], E[1], 6.4, 6),
        ...tramo(E, Z, 5.2, 6.4),
        bulto(Z[0], Z[1], 7.6, 7),
      ],
      C.corteza,
      { luz, tex: pelo(a, 0.13, Z, 10, 2.2), une: junta([h[0] + lado * -2, h[1]], 8) },
    );
    // Musgo en el hombro y en el codo.
    s.masa([bulto(h[0], h[1] - 4.4, 6, 3), bulto(h[0] + lado * 4, h[1] - 1.6, 4, 2.6)], C.musgo, {
      luz: luz + 0.05,
      sombra: 0.5,
      tex: pelo(1.3, 0.16, h, 3, 1.4),
    });
  };
  const hl: Pt = [eje(top + 12) + 17, top + 13];
  const hc: Pt = [eje(top + 12) - 16, top + 13];
  if (!p.sin) brazo(hl, p.lejos, -0.16, 1);

  // ---- La corona, por detrás, y el hueco.
  const k = p.corona;
  const filo = (q: number, h: number, abre: number, luz: number, y0: number) => {
    const b: Pt = [eje(top) + q * 18, y0];
    const z: Pt = [b[0] + q * h * abre * 2 + p.gira * 0.12, y0 - h * k];
    if (h * k < 3) return;
    s.tela(
      [[b[0] - 4.6, b[1] + 3], [b[0] - 2.2, b[1] - h * k * 0.5], z, [b[0] + 0.6, b[1] + 3]],
      C.dentro,
      (x, y) =>
        0.8 +
        luz -
        (azar(Math.floor(x) * 3 + Math.floor(q * 9)) > 0.7 ? 0.16 : 0) -
        (y - z[1]) * 0.004,
    );
    s.tela(
      [[b[0] + 0.6, b[1] + 3], z, [b[0] + 2.8, b[1] - h * k * 0.42], [b[0] + 5, b[1] + 3]],
      C.dentro,
      0.4 + luz,
      { sombra: 0 },
    );
  };
  for (const [q, h, a] of DETRAS) filo(q, h, a, -0.24, top + 2);

  // ---- Las raíces y el tronco.
  for (const [x0, x1, y1, g] of [
    [-20, -41, 0, 8],
    [20, 44, 0, 8],
  ] as const)
    s.trazo(
      curva([X + x0 * 0.6, suelo - 9], [X + x0 * 1.3, suelo - 5], [X + x1, suelo - 1 + y1], 8),
      [g, 1.4],
      C.corteza,
      { luz: x0 < 0 ? 0 : -0.14, tex: veta },
    );
  s.forma([X - 42, top - 3, X + 46, suelo + 1], C.corteza, (x, y) => {
    const u = (x - eje(y)) / medio(y);
    // El borde de arriba, mellado; el de abajo, con las raíces.
    const borde = top + 2.2 - Math.sqrt(Math.max(0, 1 - u * u)) * -2.4;
    if (Math.abs(u) > 1 || y < borde) return undefined;
    const pie = (suelo - y) / alto;
    if (pie < 0.13 && azar(Math.floor((x - X) / 7) + 40) > 0.62 && y > suelo - 3) return undefined;
    const a = Math.asin(u);
    const onda1 = Math.sin(y * 0.21 + u * 3) * 0.22 + Math.sin(y * 0.09 + 2) * 0.2;
    const q = (a + onda1 * 0.35) * 4.4 + 20;
    const f = q - Math.floor(q);
    const placa = azar(Math.floor(q) * 7 + Math.floor((y - top + Math.floor(q) * 3) / 9));
    const surco = f < 0.17 ? -0.24 : f < 0.34 ? 0.09 : 0;
    return (
      0.33 +
      Math.cos(a + 0.75) * 0.34 +
      surco +
      (placa - 0.5) * 0.11 -
      Math.max(0, 0.16 - pie) * 0.5
    );
  });
  for (const [x0, x1, g] of [
    [-12, -29, 7],
    [3, 7, 7],
    [13, 29, 7],
  ] as const)
    s.trazo(
      curva([X + x0, suelo - 13], [X + x0 * 1.15, suelo - 4], [X + x1, suelo - 0.5], 8),
      [g, 1.6],
      C.corteza,
      {
        luz: x0 < 0 ? 0.08 : x0 > 10 ? -0.1 : 0.02,
        tex: veta,
        une: junta([X + x0, suelo - 14], 7),
      },
    );
  for (const [q, h, a] of DELANTE)
    filo(q, h, a, q > 0.5 ? -0.12 : 0, top + 4 + (1 - Math.abs(q)) * 2.2);

  // ---- La cara: ceño, ojos hondos, nariz de rama rota y boca de astillas.
  const cx = eje(suelo - 30) + 3;
  const cy = suelo - 31 + p.baja * 0.7;
  for (const l of [-1, 1]) {
    const o: Pt = [cx + l * 7.6, cy];
    s.masa([bulto(o[0], o[1] + 0.4, 5, 3.9, l * 0.3)], C.hondo, { luz: -0.3, sombra: 0.5 });
  }
  const ab = p.boca;
  const bocaY = cy + 11;
  s.forma(
    [cx - 14, bocaY - 5, cx + 14, bocaY + 10],
    C.hondo,
    (x, y) => {
      const u = (x - cx) / 11.5;
      if (Math.abs(u) > 1) return undefined;
      const diente = (n: number) => Math.abs((((x - cx + 30 + n) % 4.6) - 2.3) / 2.3) * 2.2;
      const arriba = bocaY - 2.4 - (1 - u * u) * 0.6 + Math.abs(u) * 1.5 + diente(0) * 0.8;
      const abajo = bocaY + 1.2 + (1 - u * u) * ab * 7 + Math.abs(u) * 0.6 - diente(2.3);
      return y > arriba && y < abajo ? 0.25 + ((y - arriba) / 8) * 0.4 : undefined;
    },
    { sombra: 0.5 },
  );
  // El ceño, de una pieza con la corteza, y la nariz.
  for (const l of [-1, 1])
    s.trazo(
      [
        [cx + l * 14, cy - 6.4],
        [cx + l * 8, cy - 4.6],
        [cx + l * 1.6, cy - 1.4],
      ],
      [3.6, 4.6],
      C.corteza,
      { luz: 0.14 - l * 0.05, tex: veta },
    );
  s.trazo(
    [
      [cx, cy - 1],
      [cx + 1.4, cy + 4],
      [cx + 3.4, cy + 6.4],
    ],
    [4.4, 3.2],
    C.corteza,
    { luz: 0.1 },
  );
  s.masa([bulto(cx + 3.8, cy + 6.6, 1.7, 1.6)], C.dentro, { luz: 0.1, sombra: 0.4 });
  // La barba de musgo.
  const barba = Math.sin(p.t) * 0.8;
  for (let i = -3; i <= 3; i++) {
    const x = cx + i * 3.4;
    const y = bocaY + 2.6 + (1 - (i / 3.6) ** 2) * ab * 7;
    const l = [5, 8, 11, 14, 11, 9, 5][i + 3]!;
    s.trazo(
      [
        [x, y],
        [x + barba * 0.4, y + l * 0.5],
        [x + barba, y + l],
      ],
      [4.2, 1.2],
      C.musgo,
      { luz: 0.06 - Math.abs(i) * 0.02, sombra: 0.5, tex: pelo(1.5, 0.14, [X, 0], 3, 1.2) },
    );
  }
  if (p.ojo > 0.25)
    s.estampa((q) => {
      const [d0, d1] = p.ojo > 0.75 ? [LUMBRE[2]!, LUMBRE[3]!] : [LUMBRE[0]!, LUMBRE[1]!];
      for (const l of [-1, 1]) {
        const ox = Math.round(cx + l * 7.2);
        const oy = Math.round(cy + 0.6);
        q.rect(ox - 2, oy - 1, 4, 3, LUMBRE[1]!);
        q.rect(ox - 1, oy - 1, 3, 2, d0);
        q.set(ox + 1, oy, d1);
        q.set(ox + 1, oy - 1, d1);
        // El ceño le corta el ojo por dentro.
        q.set(ox - l * 2 - (l > 0 ? 0 : 1), oy - 1, 0);
      }
    }, 0);
  // Musgo por el borde y setas en el costado.
  for (const [u, r] of [
    [-0.8, 3.4],
    [-0.5, 4.2],
    [-0.16, 3],
    [0.55, 3.6],
  ] as const)
    s.masa(
      [bulto(eje(top) + u * 18, top + 7 + (1 - Math.abs(u)) * 2.6, r + 1, r * 0.72)],
      C.musgo,
      { luz: 0.08 - u * 0.08, sombra: 0.5, tex: pelo(1.4, 0.16, [X, 0], 3, 1.3) },
    );
  for (const [x, y, r] of [
    [-15.5, -20, 5],
    [-17.5, -14.5, 4],
    [17, -14, 4.4],
  ] as const) {
    const o: Pt = [eje(suelo + y) + x, suelo + y];
    s.tela(
      [
        [o[0] - r, o[1]],
        [o[0] - r * 0.6, o[1] - 2.8],
        [o[0] + r * 0.6, o[1] - 2.8],
        [o[0] + r, o[1]],
      ],
      C.seta,
      (x1, y1) => 0.7 - (x1 - o[0]) * 0.07 - (y1 - o[1] + 2) * 0.12,
    );
    for (let i = -2; i <= 2; i++) s.punto(o[0] + i, o[1] + 0.5, C.dentro[i % 2 ? 1 : 3]);
  }
  if (!p.sin) brazo(hc, p.cerca, 0.04, -1);
  else
    // Los brazos, ya dos ramas en el suelo.
    for (const [x, l, g] of [
      [X + 24, 30, -0.1],
      [X - 54, 28, 0.04],
    ] as const) {
      s.masa(
        [
          ...tramo([x, suelo - 4], [x + l * 0.55, suelo - 5.5], 4, 4.4),
          ...tramo([x + l * 0.55, suelo - 5.5], [x + l, suelo - 3.4], 4.2, 3),
        ],
        C.corteza,
        { luz: g, tex: pelo(0.1, 0.13, [X, 0], 9, 2.2) },
      );
      for (const d of [-5, -1, 2])
        s.trazo(
          [
            [x + l - 1, suelo - 4],
            [x + l + 5, Math.min(suelo - 1, suelo - 3.4 + d)],
          ],
          [3, 0.8],
          C.corteza,
          { luz: g + 0.05 },
        );
    }
  if (p.brote > 0) {
    const o: Pt = [eje(top) - 1, top + 3];
    const h = 12 * p.brote;
    s.trazo([o, [o[0] + 1.4, o[1] - h * 0.6], [o[0], o[1] - h]], [1.8, 1.2], C.musgo, {
      luz: 0.3,
      sombra: 0,
    });
    if (p.brote > 0.5)
      for (const l of [-1, 1])
        s.masa([bulto(o[0] + l * 3.4, o[1] - h - 0.6, 3.6, 1.9, l * 0.5)], C.musgo, {
          luz: 0.34,
          sombra: 0,
        });
  }
  return s;
}
const { m, d, con } = posa(tocon, QUIETO);

// ---- Poses clave.
const ALZA = m({
  gira: -6,
  cerca: [
    [-10, -14],
    [-3, -31],
  ],
  lejos: [
    [9, -15],
    [13, -32],
  ],
  boca: 1,
});
const MAZO = m({
  dx: 6,
  gira: 14,
  baja: 5,
  cerca: [
    [23, 5],
    [41, 29],
  ],
  lejos: [
    [21, 2],
    [45, 28],
  ],
  boca: 1,
});
const HUNDE0 = m({
  gira: -3,
  cerca: [
    [-14, -6],
    [-4, -22],
  ],
  lejos: [
    [14, 8],
    [21, 30],
  ],
  boca: 0.6,
});
const HUNDE = m({
  dx: 2,
  gira: 9,
  baja: 4,
  cerca: [
    [2, 12],
    [19, 33],
  ],
  lejos: [
    [17, -6],
    [25, -19],
  ],
  boca: 1,
});
const ATRAS = m({
  dx: -5,
  gira: -12,
  cerca: [
    [-14, 12],
    [-16, 33],
  ],
  lejos: [
    [11, 13],
    [12, 34],
  ],
  boca: 0.1,
});
const DISPARA = m({
  dx: 4,
  gira: 20,
  baja: 4,
  cerca: [
    [-12, 12],
    [-6, 33],
  ],
  lejos: [
    [11, 12],
    [17, 32],
  ],
  boca: 1,
  corona: 0.3,
});
const DUELE = m({
  dx: -5,
  gira: -8,
  cerca: [
    [-15, 6],
    [-21, 25],
  ],
  lejos: [
    [15, 2],
    [26, 14],
  ],
  boca: 1,
  ojo: 0.5,
});
const MUSTIO = m({
  gira: 5,
  baja: 5,
  cerca: [
    [-9, 15],
    [-7, 32],
  ],
  lejos: [
    [11, 15],
    [13, 32],
  ],
  boca: 0.5,
  ojo: 0.5,
  corona: 0.8,
});
const SOLO = m({ gira: 3, baja: 12, sin: 1, boca: 0.1, ojo: 0, corona: 0.42 });

const RAICES = [
  [X0 + 46, 17, 0.2],
  [X0 + 54, 27, 0.1],
  [X0 + 64, 35, 0.16],
  [X0 + 73, 29, 0.28],
  [X0 + 81, 20, 0.36],
] as const;
/** Las astillas, volando hacia delante. */
const vuelan = (b: PixelBuffer, u: number): void => {
  DELANTE.concat(DETRAS as never).forEach(([q, h], i) => {
    const x = X0 + 30 + q * 12 + u * (50 + azar(i) * 24);
    const y = suelo - 46 + azar(i * 3) * 22 + u * u * (14 + azar(i * 5) * 16);
    const a = 0.1 + u * 0.5 + (azar(i * 7) - 0.5) * 0.3;
    const l = h * 0.62;
    b.line(x - Math.cos(a) * l, y - Math.sin(a) * l, x, y, C.dentro[1]);
    b.line(x - Math.cos(a) * l, y - 1 - Math.sin(a) * l, x, y - 1, C.dentro[3]);
    b.set(x + 1, y, C.dentro[4]);
  });
};

export const toconArt = porColor(1, () => {
  const golpe = X0 + 56;
  return arte(
    'grande',
    'tocon',
    {
      idle: vuelta(12, (t) =>
        d(
          m({
            t,
            gira: 2 + Math.sin(t) * 1.3,
            boca: 0.3 + Math.max(0, Math.sin(t)) * 0.15,
            cerca: [
              [-13 + Math.sin(t) * 0.8, 13],
              [-9, 34],
            ],
            lejos: [
              [13 + Math.sin(t) * 0.8, 12],
              [19, 33],
            ],
          }),
        ),
      ),
      windup: hacia(QUIETO, ALZA, 4).map(d),
      strike: [
        con(entre(ALZA, MAZO, 0.55), (b) =>
          tajo(b, [X0 + 14, suelo - 34], 47, 14, -1.9, 0.05, LUZ),
        ),
        con(MAZO, (b) => {
          tajo(b, [X0 + 14, suelo - 32], 47, 12, -1.2, 0.6, LUZ, 0.4);
          onda(b, golpe, suelo, 0.3, 34, TIERRA);
          polvo(b, golpe, suelo, 0.2, 30, TIERRA, { n: 10, r: 6 });
          salta(b, [golpe, suelo - 4], 0.35, TIERRA, { n: 14, lejos: 30, alto: 28, tam: 2 });
        }),
        con(m({ t: 1 }, MAZO), (b) => {
          onda(b, golpe, suelo, 0.65, 42, TIERRA);
          polvo(b, golpe, suelo, 0.5, 36, TIERRA, { n: 10, r: 6 });
          salta(b, [golpe, suelo - 4], 0.7, TIERRA, { n: 14, lejos: 36, alto: 30, tam: 2 });
        }),
        con(entre(MAZO, QUIETO, 0.5), (b) =>
          polvo(b, golpe, suelo, 0.85, 38, TIERRA, { n: 10, r: 6 }),
        ),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(MUSTIO),
        d(entre(MUSTIO, m({ baja: 9, ojo: 0.3, boca: 0.2 }, MUSTIO), 1)),
        con(SOLO, (b) => polvo(b, X0, suelo, 0.3, 60, TIERRA, { n: 12, r: 5 })),
        con(SOLO, (b) => polvo(b, X0, suelo, 0.7, 64, TIERRA, { n: 12, r: 5 })),
        d(m({ brote: 0.45 }, SOLO)),
        d(m({ brote: 1 }, SOLO)),
      ],
    },
    {
      foot: X0,
      chest: 40,
      span: 74,
      big: true,
      ataques: [
        {
          que: 'raices',
          windup: [...hacia(QUIETO, HUNDE0, 3).map(d), d(entre(HUNDE0, HUNDE, 0.6))],
          strike: [
            con(HUNDE, (b) => {
              estacas(b, RAICES, suelo, 0.3, C.corteza.slice(1), 0.16);
              polvo(b, X0 + 62, suelo, 0.2, 24, TIERRA, { n: 8 });
              polvo(b, X0 + 6, suelo, 0.3, 14, TIERRA, { n: 5 });
            }),
            con(m({ t: 0.7 }, HUNDE), (b) => {
              estacas(b, RAICES, suelo, 1, C.corteza.slice(1), 0.16);
              salta(b, [X0 + 64, suelo - 6], 0.35, TIERRA, { n: 14, lejos: 30, alto: 34, tam: 2 });
            }),
            con(m({ t: 1.4 }, HUNDE), (b) => {
              estacas(b, RAICES, suelo, 1, C.corteza.slice(1), 0.16);
              salta(b, [X0 + 64, suelo - 6], 0.7, TIERRA, { n: 14, lejos: 34, alto: 36, tam: 2 });
            }),
            con(entre(HUNDE, QUIETO, 0.5), (b) => {
              estacas(b, RAICES, suelo, 0.42, C.corteza.slice(1), 0.16);
              polvo(b, X0 + 62, suelo, 0.6, 30, TIERRA, { n: 8 });
            }),
          ],
        },
        {
          que: 'astillas',
          windup: [
            ...hacia(QUIETO, ATRAS, 3).map(d),
            d(m({ t: 2, gira: -14, corona: 1.15 }, ATRAS)),
          ],
          strike: [
            con(m({ corona: 0.9 }, entre(ATRAS, DISPARA, 0.7)), (b) =>
              rayas(b, X0 + 10, suelo - 66, suelo - 40, 26, LUZ, 3, 5),
            ),
            con(DISPARA, (b) => vuelan(b, 0.35)),
            con(DISPARA, (b) => vuelan(b, 0.85)),
            d(m({ corona: 0.55 }, entre(DISPARA, QUIETO, 0.55))),
          ],
        },
      ],
    },
  );
});
