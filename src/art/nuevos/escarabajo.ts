/**
 * El Escarabajo Ariete (bosque): una coraza con patas y un cuerno en horquilla. Abre los élitros y
 * zumba (el aviso), arranca a la carrera y levanta el cuerno. Al morir queda panza arriba, pataleando
 * hasta que para.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, girado, mezcla, porColor, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, posa, type Tex } from '../talla';
import { polvo, rayas, salta, tajo } from '../efectos';
import { PI, curva, vuelta } from './comun';
import { pataBicho } from './partes';

const W = 128;
const H = 76;
const X0 = 48;
const suelo = H - 2;
const CORAZA = [
  ['#08201c', '#0e4034', '#16704e', '#34a466', '#82dc88', '#e0ffc8'],
  ['#14103a', '#282068', '#4438a4', '#7064d4', '#aaa4f4', '#eceaff'],
  ['#2c100a', '#5e2410', '#9c4818', '#d47c2c', '#f6b85c', '#fff0b8'],
] as const;
const C = {
  pata: ['#0e0c14', '#211d2a', '#3a3444', '#5c5464', '#8a8088'],
  ala: ['#8a7c5c', '#c4b88c', '#ece4bc', '#fffbe4'],
  cuerno: ['#0c080e', '#1f171e', '#3a2c2c', '#5e4838', '#8e6e48', '#cfa868'],
  panza: ['#1c120e', '#3e2a1e', '#68482e', '#967048', '#c49c6c'],
} as const;
const POLVO = ['#4c4438', '#7a6c54', '#a89878', '#d2c4a0'];
const LUZ = ['#8a9c78', '#d0dcb0', '#f8fce4', '#ffffff'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  torso: number;
  /** Los élitros: 0 cerrados, 1 abiertos. */
  abre: number;
  cab: number;
  paso: number;
  anda: number;
  ojo: number;
}
const QUIETO: Pose = { t: 0, dx: 0, baja: 0, torso: 0, abre: 0, cab: 0, paso: 0, anda: 0, ojo: 1 };

function bicho(p: Pose, k: number): Talla {
  const s = new Talla(W, H);
  const r = CORAZA[k]!;
  const X = X0 + p.dx;
  const P: Pt = [X, suelo - 15 + p.baja];
  const g = girado(P, p.torso);
  const pata = (i: number, cerca: boolean) => {
    const a = g([11, 1, -10][i]! + (cerca ? 0 : 3), 4);
    const u = Math.sin(p.paso + i * 2.1 + (cerca ? 0 : PI));
    const z: Pt = [
      X + [26, 6, -27][i]! + (cerca ? 0 : 5) + u * 4 * p.anda,
      suelo - Math.max(0, Math.cos(p.paso + i * 2.1 + (cerca ? 0 : PI))) * 3 * p.anda,
    ];
    const q: Pt = [mezcla(a[0], z[0], 0.72) + [1, 2, -1][i]!, a[1] - (i === 1 ? 1 : 3)];
    pataBicho(s, a, q, z, cerca ? 3.2 : 2.7, C.pata, { luz: cerca ? 0.14 : -0.1 }, 1.4);
    for (const v of [0.4, 0.66]) {
      const o: Pt = [mezcla(q[0], z[0], v), mezcla(q[1], z[1], v)];
      s.trazo([o, [o[0] + (i === 2 ? -2.6 : 2.6), o[1] + 0.8]], [1.4, 0.6], C.pata, {
        luz: 0.1,
        sombra: 0,
      });
    }
  };
  for (const i of [2, 1, 0]) pata(i, false);

  // Las alas de dentro, batiendo.
  if (p.abre > 0.15) {
    const v = Math.sin(p.t * 5);
    for (const [l, luz] of [
      [5, -0.16],
      [0, 0.06],
    ] as const) {
      const a = g(-1 + l, -10);
      const z: Pt = [a[0] - 27 * p.abre, a[1] - (11 + v * 6) * p.abre - l];
      s.tela(
        [a, [mezcla(a[0], z[0], 0.5), z[1] - 5], z, [mezcla(a[0], z[0], 0.4), a[1] + 2]],
        C.ala,
        (x, y) => ((x + y * 2) % 5 === 0 ? 0.3 : 0.62),
        { luz },
      );
    }
  }
  // El vientre por debajo, y la coraza.
  s.masa([bulto(...g(-5, 1), 15, 6.6)], C.panza, {
    luz: -0.1,
    tex: (x) => (Math.floor(x - P[0] + 60) % 4 === 0 ? -0.18 : 0),
  });
  const estrias: Tex = (x, y) => {
    const o = g(-7, -6);
    const q = Math.hypot((x - o[0]) * 0.55, y - o[1] - 9);
    return Math.abs((q % 4) - 2) < 0.45 ? -0.13 : 0;
  };
  const elitro = (a: number, luz: number, dx: number) => {
    const o = g(4 + dx, -5);
    const ge = girado(o, p.torso + a);
    s.masa(
      [
        bulto(...ge(-13, 0), 15, 10.4, p.torso + a),
        bulto(...ge(-4, -0.4), 9, 9.4),
        bulto(...ge(-21, 2.4), 7.6, 6.6),
      ],
      r,
      { luz, tex: estrias },
    );
    // El brillo.
    s.trazo(
      curva(ge(-21, -3), ge(-13, -8.4), ge(-4, -7), 7),
      (u) => 2.6 * Math.sin(PI * (0.1 + u * 0.85)),
      r,
      { luz: luz + 0.42, sombra: 0, trama: 0.1 },
    );
  };
  if (p.abre > 0.1) elitro(p.abre * 0.95, -0.16, 3);
  elitro(p.abre * 0.55, 0, 0);

  // El escudo del tórax y la cabeza con su cuerno.
  s.masa([bulto(...g(8, -3), 8.4, 9.4, p.torso + 0.2), bulto(...g(11, 0), 6, 6.6)], r, {
    luz: 0.02,
  });
  s.trazo(curva(g(5, -11), g(11, -14), g(17, -9), 5), (u) => 3.6 * Math.sin(0.5 + u * 2.2), r, {
    luz: 0.1,
    une: junta(g(9, -9), 4),
  });
  s.trazo(curva(g(3, -7), g(7, -10.4), g(11, -8), 5), [1.8, 1.4], r, {
    luz: 0.4,
    sombra: 0,
    trama: 0.1,
  });
  const gh = girado(g(18, 0.4), p.torso + p.cab);
  for (const x of [3, 5.4])
    s.trazo(curva(gh(x, 3), gh(x + 4, 6), gh(x + 7, 3.4), 5), [1.4, 0.8], C.pata, { luz: 0.1 });
  s.masa([bulto(...gh(0, 0), 5.8, 5.2), bulto(...gh(3.6, 1.8), 3.8, 3.2)], C.cuerno, {
    luz: -0.06,
  });
  // La pinza: el cuerno de abajo sale de la cabeza y el de arriba, de la coraza.
  const abajo = curva(gh(3, 0), gh(15, 5), gh(21, -7), 10);
  s.trazo(abajo, (u) => 5.4 * (1 - u) ** 0.6 + 1.8, C.cuerno, {
    luz: 0.08,
    une: junta(gh(3, 0), 3.4),
  });
  s.trazo([abajo[7]!, gh(15, -5)], [2.6, 0.7], C.cuerno, { luz: 0.14 });
  const arriba = curva(g(9, -8), g(24, -22), g(38, -11), 12);
  s.trazo(arriba, (u) => 8.4 * (1 - u) ** 0.7 + 1.8, r, { luz: 0.04, une: junta(g(10, -8), 7) });
  s.trazo([arriba[7]!, g(27, -9)], [3, 0.7], r, { luz: -0.1 });
  if (p.ojo > 0.5)
    s.masa([bulto(...gh(1.6, -0.4), 1.9, 1.8)], ['#5a1008', '#e0481c', '#ffc060'], {
      luz: 0.2,
      sombra: 0.6,
    });
  else s.masa([bulto(...gh(1.6, -0.4), 1.9, 1.8)], C.pata, { luz: -0.1 });
  for (const i of [2, 1, 0]) pata(i, true);
  return s;
}

/** Panza arriba; `t` mueve las patas y `u` dice cuánto. */
function volcado(k: number, t: number, u: number): PixelBuffer {
  const s = new Talla(W, H);
  const r = CORAZA[k]!;
  const y = suelo;
  const X = X0;
  s.masa([bulto(X - 9, y - 7, 17, 7.6), bulto(X + 9, y - 6.6, 9, 7.2)], r, { luz: -0.04 });
  const pata = (i: number, luz: number) => {
    const a: Pt = [X + 9 - i * 9 + (luz < 0 ? 3 : 0), y - 12];
    const o = Math.sin(t + i * 2 + (luz < 0 ? 2 : 0)) * 4 * u;
    pataBicho(
      s,
      a,
      [a[0] + 5 - i * 5 + o * 0.5, y - 21],
      [a[0] + 1 - i * 1.4 + o, y - 23 - (1 - u) * -4],
      3.8,
      C.pata,
      { luz },
      1,
    );
  };
  for (const i of [0, 1, 2]) pata(i, -0.14);
  s.masa([bulto(X - 7, y - 11, 15, 4.4), bulto(X + 8, y - 10.4, 7, 3.6)], C.panza, {
    luz: 0.08,
    tex: (x) => (Math.floor(x - X + 60) % 4 === 0 ? -0.18 : 0),
  });
  for (const i of [0, 1, 2]) pata(i, 0.06);
  const gh = girado([X + 20, y - 6], -0.1);
  s.masa([bulto(...gh(0, 0), 5.4, 4.6)], C.cuerno, { luz: -0.04 });
  s.trazo(
    curva([X + 12, y - 5], [X + 30, y + 1], [X + 41, y - 2], 10),
    (v) => 7.4 * (1 - v) ** 0.7 + 1.8,
    r,
    { luz: 0.02, une: junta([X + 12, y - 5], 6) },
  );
  s.trazo(
    curva(gh(2, -1), gh(13, -2), gh(18, -10), 9),
    (v) => 5.2 * (1 - v) ** 0.6 + 1.8,
    C.cuerno,
    { luz: 0.1 },
  );
  s.masa([bulto(...gh(1.6, 1), 1.8, 1.7)], C.pata, { luz: -0.1 });
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

export const escarabajoArt = porColor(3, (k) => {
  const { m, d, con } = posa<Pose>((p) => bicho(p, k), QUIETO);
  const ABRE = m({ dx: -7, baja: 1, torso: 0.1, abre: 1, cab: 0.3, anda: 0.4 });
  const EMBISTE = m({ dx: 18, baja: 1, torso: 0.1, abre: 0.5, cab: 0.3, anda: 1 });
  const LEVANTA = m({ dx: 22, baja: -1, torso: -0.24, abre: 0.3, cab: -0.5, anda: 0.4 });
  const DUELE = m({ dx: -6, baja: -1, torso: -0.16, abre: 0.3, cab: -0.3, ojo: 0 });
  return arte(
    'alimana',
    `escarabajo${k}`,
    {
      idle: vuelta(10, (t) =>
        d(
          m({
            t,
            baja: 0.3 + Math.sin(t) * 0.6,
            cab: Math.sin(t - 0.6) * 0.06,
            abre: Math.max(0, Math.sin(t * 2) - 0.7) * 0.2,
          }),
        ),
      ),
      windup: [...hacia(QUIETO, ABRE, 3), m({ dx: -8 }, ABRE)].map((p, i) =>
        con(
          { ...p, t: i * 0.5, paso: i * 1.8 },
          (b) =>
            i > 1 && polvo(b, X0 - 22, suelo, 0.3 + i * 0.1, 16, POLVO, { n: 5, dir: -1, r: 3 }),
        ),
      ),
      strike: [
        con(m({ t: 1, paso: 1 }, EMBISTE), (b) => {
          rayas(b, X0 - 8, suelo - 32, suelo - 6, 24, LUZ, 3, 6);
          polvo(b, X0 - 10, suelo, 0.35, 30, POLVO, { n: 7, dir: -1 });
        }),
        con(LEVANTA, (b) => {
          tajo(b, [X0 + 44, suelo - 12], 25, 7, 0.5, -1.2, LUZ);
          salta(b, [X0 + 62, suelo - 18], 0.35, LUZ, { lejos: 9, alto: 14, n: 10 });
          polvo(b, X0, suelo, 0.6, 36, POLVO, { n: 7, dir: -1 });
        }),
        con(m({ t: 1 }, LEVANTA), (b) =>
          tajo(b, [X0 + 44, suelo - 12], 25, 6, -0.2, -1.4, LUZ, 0.6),
        ),
        d(entre(LEVANTA, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(m({ dx: -6, baja: -5, torso: -0.9, abre: 0.7, ojo: 0 })),
        (() => {
          const b = volcado(k, 0, 1);
          polvo(b, X0, suelo, 0.35, 46, POLVO, { n: 9 });
          return b;
        })(),
        volcado(k, 2.4, 1),
        volcado(k, 4.4, 0.5),
        volcado(k, 0, 0),
      ],
    },
    { foot: X0, chest: 16, span: 40 },
  );
});
