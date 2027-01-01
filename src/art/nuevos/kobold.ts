/**
 * El Kobold Velero (encargos: «un nido de kobolds»; sierra y ruinas): lagarto con cara de perro que
 * mina a oscuras con una vela pegada en la cabeza. Echa atrás el pico (el aviso) y pica. Al morir cae
 * de morros y la vela rueda y se apaga.
 */
import { arte, bulto, codo, girado, porColor, tramo, type Pt } from '../pinceles';
import type { PixelBuffer } from '../pixel';
import { Talla, escamas, junta, posa, serpentina } from '../talla';
import { polvo, salta, tajo } from '../efectos';
import { curva, vuelta } from './comun';

const W = 74;
const H = 48;
const X0 = 28;
const suelo = H - 2;
const PIEL = [
  ['#220b10', '#47161a', '#782a22', '#ac4a2c', '#dc7a40', '#f8b478'],
  ['#0e1a24', '#1a3440', '#2c5560', '#4a8084', '#80b4a8', '#c4e4cc'],
  ['#181e0e', '#303e18', '#526628', '#7e923a', '#b2bc5c', '#e4e498'],
] as const;
const C = {
  panza: ['#4e3624', '#8a6844', '#c49e6c', '#ecd29c', '#fff2cc'],
  trapo: ['#14121f', '#28253e', '#443f68', '#6a6492', '#9c96bc'],
  hierro: ['#1a1c26', '#3a3e4c', '#646c7c', '#98a2ae', '#dce4e8'],
  palo: ['#22150e', '#442c1a', '#6e4a2c', '#9a7044', '#c49c68'],
  cera: ['#8a7a62', '#c4b494', '#efe4c6', '#fffbe8'],
} as const;
const FUEGO = ['#a83010', '#f08020', '#ffd048', '#fffbd0'];
const LUZ = ['#646c7c', '#b8c2cc', '#ffffff', '#ffffff'];
const PIEDRA = ['#4a4038', '#7c6e60', '#a89a88', '#d0c4b0'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  cab: number;
  boca: number;
  ojo: number;
  /** El pico: la garra que lo lleva (desde el hombro) y su ángulo. */
  pico: readonly [number, number, number];
  vela: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  cab: 0,
  boca: 0.16,
  ojo: 1,
  pico: [10, 7, 1.02],
  vela: 1,
};

/** El pico, con la mano en medio del mango. */
function pico(s: Talla, m: (x: number, y: number) => Pt): void {
  s.trazo([m(0, 9), m(0, -12)], [2.6, 2.6], C.palo, { luz: 0.1 });
  s.trazo(
    [m(-9, -7.4), m(-4, -11.4), m(1, -12.6), m(6, -11.6), m(12, -6.6)],
    (u) => 1 + 3.4 * Math.sin(Math.PI * (0.04 + u * 0.92)),
    C.hierro,
    { luz: 0.1 },
  );
  s.masa([bulto(...m(0.4, -12), 2.3, 2.3)], C.hierro, { luz: -0.16 });
}

function cabeza(
  s: Talla,
  o: Pt,
  a: number,
  R: (typeof PIEL)[number],
  boca: number,
  ojo: number,
): (x: number, y: number) => Pt {
  const h = girado(o, a);
  // La oreja de atrás, la mandíbula y el cráneo con su hocico.
  s.tela([h(0, -4), h(-6, -10), h(-9, -12), h(-5.4, -3)], R, 0.3);
  const j = girado(h(2, 2.6), a + boca * 0.75);
  s.masa(tramo(j(0, 0.6), j(9, 0.8), 2.7, 1.7), R, { luz: -0.14 });
  if (boca > 0.25)
    for (let x = 3; x < 10; x++)
      for (let y = 0; y < boca * (x - 1) * 0.5; y++) s.punto(...h(x + 1.5, 3 + y), '#4e1218');
  for (const i of [5, 8]) s.punto(...j(i, -1.4), C.panza[4]);
  s.masa([bulto(...h(0, -0.4), 6.2, 5.5, a), ...tramo(h(3, 0.2), h(12, 0.9), 3.9, 2.3)], R, {
    luz: 0.07,
    tex: escamas(3, 0.06, o),
  });
  s.trazo([h(-1, -4.2), h(3, -4.4), h(6.4, -2.4)], [1.8, 1.6], R, { luz: 0.24, sombra: 0.6 });
  s.punto(...h(12.4, -0.8), '#1a0c10');
  s.punto(...h(13.2, -0.4), '#1a0c10');
  for (const i of [6, 9, 11.4]) s.punto(...h(i, 3.2), C.panza[4]);
  s.punto(...h(9, 4.2), C.panza[3]);
  // La oreja de cerca, de murciélago.
  s.tela(
    [h(-1.6, -3.4), h(-9, -10.4), h(-13, -11), h(-9, -3.4), h(-4.6, 1.6)],
    R,
    (x, y) => 0.72 + (o[1] - y) * 0.015 - (x - o[0] + 8) * 0.01,
  );
  s.tela([h(-3, -2.8), h(-9, -8.4), h(-10.4, -8.4), h(-7.4, -3), h(-4.6, -0.2)], C.panza, 0.24, {
    sombra: 0,
  });
  if (ojo > 0.2)
    s.letras(
      ...h(2.4, -3.2),
      ['.YY', 'YNW', 'YNY'],
      { Y: '#ffe04c', N: '#1a0c10', W: '#fffbd0' },
      0.8,
    );
  else s.letras(...h(2.4, -1.4), ['NNN'], { N: R[0] });
  return h;
}

function kobold(p: Pose, k: number): Talla {
  const s = new Talla(W, H);
  const R = PIEL[k]!;
  const X = X0 + p.dx;
  const cy = suelo - 11 + p.baja;
  const tex = escamas(3, 0.08, [X, cy]);
  s.masa(
    serpentina(
      curva([X - 4, cy + 3], [X - 11, cy + 9], [X - 17, cy - 1 + Math.sin(p.t) * 1.6], 9),
      [3.1, 0.9],
    ),
    R,
    { luz: -0.06, tex },
  );
  const pata = (x: number, px: number, luz: number) => {
    const h: Pt = [X + x, cy + 3.4];
    const z: Pt = [X + px, suelo - 1.4];
    const talon: Pt = [z[0] - 2.4, z[1] - 3.6];
    const c = codo(h, talon, 5, 4.6, -1);
    s.masa(
      [
        bulto(h[0], h[1], 3.7, 3.7),
        ...tramo(h, c, 3.5, 2.5),
        ...tramo(c, talon, 2.2, 1.6),
        ...tramo(talon, z, 1.6, 1.5),
      ],
      R,
      { luz, tex, une: junta([h[0], h[1] - 1], 4) },
    );
    for (const i of [0.6, 2.6, 4.4]) s.punto(z[0] + i, z[1] + 0.9, C.panza[luz < 0 ? 2 : 4]);
    s.punto(z[0] + 1.6, z[1] + 0.2, R[3]);
    s.punto(z[0] + 3.4, z[1] + 0.3, R[2]);
  };
  const garra = (o: Pt, z: Pt, luz: number, lado = 1) => {
    const c = codo(o, z, 5.6, 5.4, lado);
    s.masa(
      [
        bulto(o[0], o[1], 2.8, 2.8),
        ...tramo(o, c, 2.5, 1.9),
        ...tramo(c, z, 1.9, 1.7),
        bulto(z[0], z[1], 2.1, 2),
      ],
      R,
      { luz, tex, une: junta(o, 3.4) },
    );
    for (const d of [-1, 0.6]) s.punto(z[0] + 1.6, z[1] + d, C.panza[luz < 0 ? 2 : 4]);
  };
  pata(3.4, 5, -0.18);
  const hombro: Pt = [X + 3.6, cy - 5.4];
  const mano: Pt = [hombro[0] + p.pico[0], hombro[1] + p.pico[1] + Math.sin(p.t) * 0.4];
  const m = girado(mano, p.pico[2]);
  garra([X + 5.4, cy - 5], m(0, 6), -0.18);
  // El cuerpo: chepa, panza de rana y un trapo a la cintura.
  s.masa([bulto(X - 0.4, cy + 1, 6.2, 5.8), bulto(X + 1.4, cy - 5, 5.6, 5.4)], R, {
    luz: 0.02,
    tex,
  });
  s.forma(
    [X - 2, cy - 9, X + 9, cy + 6],
    C.panza,
    (x, y) => {
      const [u, v] = [(x - X - 4.2) / 3.4, (y - cy + 1.6) / 6];
      return u * u + v * v < 1 && s.hay(x, y)
        ? 0.72 - u * 0.22 - (Math.floor(y - cy + 40) % 3 === 0 ? 0.2 : 0)
        : undefined;
    },
    { sombra: 0.4 },
  );
  pata(-2.6, -3.4, 0.04);
  s.trazo(
    [
      [X - 6.4, cy + 2.6],
      [X, cy + 4.4],
      [X + 6, cy + 2.6],
    ],
    [2.6, 2.6],
    C.trapo,
    { luz: 0.18 },
  );
  s.tela(
    [
      [X - 1, cy + 4],
      [X + 5, cy + 3.4],
      [X + 5.6, cy + 9],
      [X + 3, cy + 7.6],
      [X + 1.4, cy + 10],
      [X - 1, cy + 8],
    ],
    C.trapo,
    (x) => 0.66 - (x - X) * 0.06,
  );
  // La cabeza, con la vela derretida encima.
  const a = p.cab + Math.sin(p.t) * 0.03;
  const h = cabeza(s, [X + 4.4, cy - 12], a, R, p.boca, p.ojo);
  const v = h(-1, -5.4);
  s.masa([bulto(v[0], v[1] + 0.4, 3.6, 1.7)], C.cera, { luz: 0.02 });
  s.tela(
    [
      [v[0] - 2, v[1] - 5.6],
      [v[0] + 2, v[1] - 5.6],
      [v[0] + 2, v[1] + 0.6],
      [v[0] - 2, v[1] + 0.6],
    ],
    C.cera,
    (x) => 0.9 - (x - v[0] + 2) * 0.15,
    { sombra: 0.4 },
  );
  s.punto(v[0] - 3, v[1] + 1.4, C.cera[2]);
  s.punto(v[0] + 2, v[1] + 1.6, C.cera[1]);
  if (p.vela > 0) s.llama(v[0], v[1] - 6.6, 7.5 * p.vela, p.t * 2, FUEGO);
  pico(s, m);
  garra([X - 0.6, cy - 5.6], mano, 0.06, mano[1] < cy - 8 ? -1 : 1);
  return s;
}

/** Tumbado de morros, con el pico al lado y la vela rodando. */
function caido(k: number, u: number): PixelBuffer {
  const s = new Talla(W, H);
  const R = PIEL[k]!;
  const X = X0 - 7;
  const tex = escamas(3, 0.08, [X, 0]);
  s.masa(
    serpentina(
      curva([X - 4, suelo - 4], [X - 11, suelo - 7], [X - 16, suelo - 1.6], 8),
      [2.8, 0.9],
    ),
    R,
    { luz: -0.08, tex },
  );
  pico(s, girado([X + 14, suelo - 1.8], 1.5));
  s.masa([...tramo([X - 4, suelo - 4], [X - 9, suelo - 1.8], 2.6, 1.7)], R, { luz: -0.1, tex });
  s.masa([bulto(X, suelo - 4.6, 7.4, 4.6), bulto(X + 7, suelo - 4.4, 5, 4.2)], R, {
    luz: 0.03,
    tex,
  });
  s.tela(
    [
      [X - 6, suelo - 7.6],
      [X - 0.6, suelo - 9.2],
      [X + 0.6, suelo - 1],
      [X - 5, suelo - 0.6],
    ],
    C.trapo,
    (x) => 0.7 - (x - X + 6) * 0.05,
  );
  cabeza(s, [X + 13, suelo - 4.6], 0.1, R, 0, 0);
  s.masa([...tramo([X + 6, suelo - 3.4], [X + 12, suelo - 1.2], 2, 1.5)], R, { luz: 0.06 });
  const v = X + 30 + u * 7;
  s.tela(
    [
      [v, suelo - 3.4],
      [v + 7, suelo - 3.4],
      [v + 7, suelo + 1],
      [v, suelo + 1],
    ],
    C.cera,
    (_x, y) => 0.9 - (y - suelo + 3) * 0.14,
  );
  if (u >= 1)
    for (let i = 0; i < 5; i++) s.punto(v + 8.4 + Math.sin(i) * 1.2, suelo - 2 - i * 2, '#c4c4c8');
  else s.llama(v + 8.6, suelo - 0.5, 6, u * 9, FUEGO);
  return s.revela();
}

export const koboldArt = porColor(3, (k) => {
  const { m, d, con } = posa<Pose>((p) => kobold(p, k), QUIETO);
  const duele = m({
    t: 1,
    dx: -4,
    baja: 1,
    cab: -0.35,
    boca: 0.9,
    ojo: 0,
    pico: [10, 1, 1.1],
    vela: 0.5,
  });
  const pica = m({ t: 3.4, dx: 6, baja: 2, pico: [11, 5, 1.3], cab: 0.18, boca: 0.9 });
  return arte(
    'trasgo',
    'kobold',
    {
      idle: vuelta(12, (t, i) =>
        d(m({ t, baja: Math.sin(t) > 0.3 ? 1 : 0, ojo: i === 7 ? 0.1 : 1 })),
      ),
      windup: [
        m({ t: 1, dx: -1, pico: [5, -2, -0.2], boca: 0.3 }),
        m({ t: 1.6, dx: -3, baja: 1, pico: [-3, -6, -1.1], cab: -0.1, boca: 0.5 }),
        m({ t: 2.2, dx: -4, baja: 1, pico: [-6, -7, -1.5], cab: -0.16, boca: 0.6, vela: 1.3 }),
        m({ t: 2.6, dx: -4, baja: 1, pico: [-6, -7, -1.55], cab: -0.17, boca: 0.6, vela: 1.3 }),
      ].map(d),
      strike: [
        con(m({ t: 3, dx: 2, pico: [8, -5, 0.5], cab: 0.05, boca: 0.8 }), (b) =>
          tajo(b, [X0 + 6, suelo - 16], 23, 6, -2, -0.2, LUZ),
        ),
        con(pica, (b) => {
          tajo(b, [X0 + 8, suelo - 15], 23, 6, -1, 0.5, LUZ, 0.4);
          salta(b, [X0 + 32, suelo - 2], 0.3, [...PIEDRA, '#ffd048'], {
            n: 9,
            lejos: 10,
            alto: 14,
          });
        }),
        con(m({ t: 3.8 }, pica), (b) => {
          salta(b, [X0 + 32, suelo - 2], 0.7, [...PIEDRA, '#ffd048'], {
            n: 9,
            lejos: 12,
            alto: 14,
          });
          polvo(b, X0 + 32, suelo, 0.5, 10, PIEDRA, { n: 5, r: 3 });
        }),
        d(m({ t: 4.2, dx: 3, baja: 1, pico: [10, 4, 0.9] })),
      ],
      hurt: [
        duele,
        m({ t: 1.6, dx: -4, baja: 2, cab: -0.15, boca: 0.6, ojo: 0, pico: [9, 2, 0.9], vela: 0.6 }),
        m({ t: 2.2, dx: -2, baja: 1, vela: 0.8 }),
      ].map(d),
      down: [
        d(duele),
        d(
          m({
            t: 1.6,
            dx: -5,
            baja: 4,
            cab: 0.4,
            boca: 0.4,
            ojo: 0,
            pico: [10, 3, 1.3],
            vela: 0.4,
          }),
        ),
        caido(k, 0.2),
        caido(k, 0.7),
        caido(k, 1),
      ],
    },
    { foot: X0, chest: 13, span: 22 },
  );
});
