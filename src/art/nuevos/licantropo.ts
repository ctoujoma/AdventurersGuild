/**
 * El Licántropo, guardián del bosque: un lobo de pie, cargado de hombros, con la melena erizada, los
 * calzones rotos y los grilletes de quien lo quiso encerrar. Tres ataques: los zarpazos (uno con cada
 * garra), el aullido (se yergue y la onda sale de las fauces) y el salto (a cuatro patas y encima).
 * Al morir se le sueltan las garras y queda tendido de costado.
 */
import type { PixelBuffer } from '../pixel';
import { arte, bulto, codo, girado, mezcla, porColor, tramo, type Pt } from '../pinceles';
import { Talla, entre, hacia, junta, pelo, posa, serpentina } from '../talla';
import { ecos, onda, polvo, rayas, salta, tajo } from '../efectos';
import { PI, aEscala, curva, vuelta } from './comun';
import { garras, zarpa } from './partes';

const W = 226;
const H = 138;
const K = 0.89;
const X0 = 88;
const suelo = H - 2;
const C = {
  pelo: ['#140e10', '#2c2022', '#4c3a38', '#74584c', '#a48468', '#d8bc94'],
  melena: ['#0c0a10', '#1e1a22', '#3a3238', '#5e5050', '#8c7868', '#c0a88c'],
  claro: ['#4c3a38', '#8c6c54', '#c0a07c', '#ecd8b0'],
  trapo: ['#141a10', '#28341e', '#425232', '#64764a', '#96a472'],
  hierro: ['#2a2a38', '#68687c', '#b0b0c0', '#f4f4fa'],
  una: ['#0c0a10', '#2c2630', '#6c6068', '#d8ccc0'],
  diente: ['#8d7c66', '#ece3c6', '#ffffff'],
  boca: ['#26060e', '#641422', '#b03a34'],
  nariz: ['#050508', '#1c1a24', '#4c4858'],
  ojo: ['#a85c08', '#ffc828', '#fff8b0'],
} as const;
const LUZ = ['#a86a40', '#ecc080', '#fff4d0', '#ffffff'];
const AIRE = ['#6c88b4', '#a8c4e0', '#e4f0fc', '#ffffff'];
const POLVO = ['#54504c', '#847e74', '#b4ac9c', '#dcd6c6'];

interface Pose {
  t: number;
  dx: number;
  baja: number;
  /** Cuánto se echa adelante. */
  torso: number;
  /** La cabeza: su sitio desde los hombros, el giro y la boca. */
  cab: readonly [number, number, number, number];
  /** Las garras, desde cada hombro. */
  mc: Pt;
  ml: Pt;
  /** Los pies, desde `X0`, y lo que se levantan. */
  pc: Pt;
  pl: Pt;
  ojo: number;
  cola: number;
}
const QUIETO: Pose = {
  t: 0,
  dx: 0,
  baja: 0,
  torso: 0.5,
  cab: [0, 0, 0.06, 0.3],
  mc: [13, 35],
  ml: [31, 24],
  pc: [-10, 0],
  pl: [17, 0],
  ojo: 1,
  cola: 0,
};

function cabeza(s: Talla, o: Pt, a: number, boca: number, ojo: boolean): void {
  const gh = girado(o, a);
  const gj = girado(gh(0, 5), a + 0.14 + boca * 0.62);
  const r = C.pelo;
  const lana = pelo(a + PI, 0.06, o, 5, 1.8);
  s.tela([gh(1, -7), gh(-3, -21), gh(8, -8)], r, 0.3, { luz: -0.12 });
  if (boca > 0.12) s.tela([gh(1, 3), gh(19, 4), gj(16, 2), gj(0, 2)], C.boca, 0.36, { sombra: 0 });
  s.masa([...tramo(gj(-2, 1.6), gj(15, 2), 4.8, 3)], r, { luz: -0.1 });
  for (const x of [6, 10, 14.4])
    s.trazo([gj(x, 0.4), gj(x + 0.2, -3.2 - (x > 14 ? 1.4 : 0))], [2.3, 0.8], C.diente, {
      luz: 0.24,
      sombra: 0,
    });
  s.masa(
    [
      bulto(...gh(-1, -1), 10, 9.4),
      ...tramo(gh(5, 0.4), gh(18, 2.2), 6.6, 4.6),
      bulto(...gh(-3, 5), 7, 6),
    ],
    r,
    { luz: 0.06, tex: lana },
  );
  s.masa([...tramo(gh(8, 4), gh(18, 4.6), 2.8, 2.2), bulto(...gh(1, 7), 5.4, 3.6)], C.claro, {
    luz: -0.02,
    sombra: 0,
    une: junta(gh(4, 5), 8),
  });
  for (const x of [8, 11.6, 15.4, 18.6])
    s.trazo([gh(x, 5.4), gh(x + 0.2, 9 + (x > 15 && x < 16 ? 2.6 : 0))], [2.4, 0.8], C.diente, {
      luz: 0.3,
      sombra: 0,
    });
  s.masa([bulto(...gh(21.4, -0.4), 3.2, 2.7)], C.nariz, { luz: 0.12, sombra: 0.4 });
  for (const x of [10, 13.6])
    s.trazo([gh(x, -4.6), gh(x + 1.6, 0.4)], [1.1, 1], r, { luz: -0.2, sombra: 0 });
  s.trazo([gh(-2, -7.4), gh(9, -3.8)], [4.4, 2.4], r, { luz: 0.24, sombra: 0.7 });
  if (ojo) {
    s.masa([bulto(...gh(5, -1.6), 3.6, 2.2)], ['#0c080c'], { sombra: 0 });
    s.trazo([gh(3.4, -2.2), gh(7.4, -0.9)], [2.2, 2], C.ojo, { luz: 0.26, sombra: 0 });
  } else s.trazo([gh(2.4, -1.8), gh(7.6, -0.8)], [1.5, 1.4], ['#0c080c'], { sombra: 0 });
  s.tela([gh(-9, -3), gh(-14, -19), gh(0, -9.4)], r, 0.6, { luz: 0.04 });
  s.tela([gh(-7.6, -6), gh(-11.4, -15), gh(-3, -9)], ['#3c1c1c', '#744040', '#a86858'], 0.5, {
    sombra: 0,
  });
  // Las greñas de la quijada.
  for (const [x, y, l] of [
    [-8, 2, 11],
    [-5, 7, 11],
    [-0.5, 9.4, 9],
  ] as const)
    s.tela([gh(x - 2, y - 4), gh(x + 4, y - 1), gh(x - 5, y + l)], C.melena, 0.56, { sombra: 0.6 });
}

/** El grillete de la muñeca, con su trozo de cadena. */
function grillete(s: Talla, o: Pt, a: number, n: number, t: number): void {
  const q = girado(o, a);
  for (let i = 1; i < n; i++) {
    const [x, y] = [q(0, 3)[0] + Math.sin(t + i * 0.5) * i * 0.5 - i * 0.4, q(0, 3)[1] + i * 3.9];
    if (i % 2)
      s.trazo(
        [
          [x, y - 2],
          [x, y + 2],
        ],
        [1.6, 1.6],
        C.hierro,
        { luz: -0.1, sombra: 0.4 },
      );
    else {
      s.masa([bulto(x, y, 2.6, 2.8)], C.hierro, { luz: 0.02, sombra: 0.6 });
      s.punto(x, y, C.hierro[0]);
    }
  }
  s.trazo([q(0, -5.2), q(0.6, 0), q(0, 5.2)], [4.6, 5, 4.6], C.hierro, { luz: 0.02 });
}

function bicho(p: Pose): Talla {
  const s = new Talla(W, H, K);
  const r = C.pelo;
  const X = X0 + p.dx;
  const P: Pt = [X - 3, suelo - 40 + p.baja];
  const g = girado(P, p.torso);
  const lana = pelo(p.torso + 1.5, 0.06, P, 5, 1.8);

  const pierna = (x: number, [dx, al]: Pt, luz: number) => {
    const a = g(x, 2);
    const z: Pt = [X + dx, suelo - 2.6 - al];
    const t: Pt = [z[0] - 7.4, z[1] - 12.6];
    const c = codo(a, t, 17, 14.4, -1);
    s.masa([...tramo(c, t, 6.2, 3.9), ...tramo(t, z, 4, 4.4), bulto(z[0] + 4, z[1], 7.4, 3.8)], r, {
      luz,
      tex: lana,
    });
    garras(s, [z[0] + 9, z[1] + 0.4], 0.16, 6, C.una, { n: 3, abre: 0.5, g: 2.8, luz: luz + 0.14 });
    // El calzón, roto por la rodilla.
    s.masa([bulto(a[0], a[1], 9.4, 9), ...tramo(a, c, 9.6, 8)], C.trapo, { luz });
    const q = girado(c, Math.atan2(t[1] - c[1], t[0] - c[0]));
    for (const y of [-5.4, -1, 3.6])
      s.tela([q(-4, y - 3), q(-4, y + 3), q(5 + (y > 0 ? 0 : 2), y)], C.trapo, 0.5, {
        luz: luz - 0.06,
        sombra: 0.5,
      });
  };
  const brazo = (h: Pt, d: Pt, luz: number, cadena: number) => {
    const z: Pt = [h[0] + d[0], h[1] + d[1]];
    const c = codo(h, z, 20.6, 19.4, d[1] > -6 ? 1 : -1);
    s.masa([bulto(h[0], h[1], 9.4, 9.6), ...tramo(h, c, 7.6, 5.2), ...tramo(c, z, 6.2, 4.4)], r, {
      luz,
      tex: lana,
      une: junta([h[0], h[1] - 3], 9),
    });
    const a = Math.atan2(z[1] - c[1], z[0] - c[0]);
    // El pelo del codo.
    const q = girado(c, a);
    s.tela([q(-3, 2), q(7, 5), q(-7, 11)], r, 0.3, { luz, sombra: 0.5 });
    const gz = girado(z, a);
    grillete(s, gz(-4.6, 0), a, cadena, p.t);
    zarpa(s, gz(3, 0), a, 7, 14, r, C.una, { luz: luz + 0.08 });
  };

  // La cola.
  const c0 = g(-7, 2);
  s.masa(
    serpentina(
      curva(
        c0,
        [c0[0] - 18, c0[1] + 8 - p.cola * 12],
        [c0[0] - 29 + Math.sin(p.t) * 2, c0[1] + 19 - p.cola * 26],
        12,
      ),
      (u) => 3.6 + 4.6 * Math.sin(PI * Math.min(1, u * 1.02)),
    ),
    C.melena,
    { luz: -0.04, tex: pelo(2.4, 0.06, c0, 5, 1.8) },
  );
  pierna(4, p.pl, -0.18);
  const hl = g(10, -29);
  brazo(hl, p.ml, -0.16, 0);
  pierna(-4, p.pc, 0.02);
  s.masa([bulto(...g(0, 0), 10.4, 8.4)], C.trapo, { luz: 0, une: junta(g(-3, 3), 8) });
  s.trazo([g(-9, -6), g(0, -5), g(9.6, -6.6)], [3.4, 3.6, 3.4], ['#2c1810', '#5c3820', '#946438'], {
    luz: 0.06,
  });
  // El tronco y la melena del lomo.
  s.masa(
    [bulto(...g(0, -10), 9.4, 9.6), bulto(...g(1, -20), 13, 12), bulto(...g(2, -30), 16, 12.4)],
    r,
    { tex: lana },
  );
  s.masa([bulto(...g(9, -16), 5.6, 10, 0.1), bulto(...g(11, -26), 6, 7)], C.claro, {
    luz: -0.06,
    sombra: 0,
    tex: lana,
    une: junta(g(8, -20), 15),
  });
  for (let i = 0; i < 6; i++) {
    const o = g(-9 + i * 1.5, -14 - i * 5.2);
    const q = girado(o, p.torso - 2.5 + i * 0.2 + Math.sin(p.t + i) * 0.04);
    s.tela([q(-2, -6), q(-1, 6), q(15 + (i % 2) * 4, 1)], C.melena, 0.58 - i * 0.02, {
      luz: 0,
      sombra: 0.6,
    });
  }
  s.masa(
    [bulto(...g(-5, -30), 11, 9), bulto(...g(2, -37), 11, 8.4), bulto(...g(-6, -21), 7, 8)],
    C.melena,
    { luz: -0.02, tex: pelo(p.torso + 2, 0.06, P, 6, 2), une: junta(g(-3, -22), 9) },
  );
  const a = p.cab[2];
  const o = g(12 + p.cab[0], -43 + p.cab[1]);
  cabeza(s, o, a, p.cab[3], p.ojo > 0.5);
  brazo(g(-1, -28), p.mc, 0.05, 6);
  return s;
}

/** Tendido: `u`, de 0 a 1, lo que le queda al brazo por caer. */
function caida(u: number): PixelBuffer {
  const s = new Talla(W, H, K);
  const r = C.pelo;
  const X = X0 - 6;
  const y = suelo;
  const lana = pelo(0.1, 0.06, [X, y], 5, 1.8);
  s.masa(
    serpentina(
      curva([X - 34, y - 8], [X - 50, y - 14 - u * 12], [X - 62, y - 5 - u * 14], 10),
      (v) => 3.4 + 4 * Math.sin(PI * v),
    ),
    C.melena,
    { luz: -0.06 },
  );
  s.masa([...tramo([X - 30, y - 10], [X - 12, y - 17], 9, 8)], C.trapo, { luz: -0.14 });
  s.masa([...tramo([X - 12, y - 17], [X - 2, y - 5], 6, 4), bulto(X + 2, y - 4, 7, 4)], r, {
    luz: -0.12,
  });
  s.masa(
    [bulto(X - 28, y - 9.4, 11, 9.4), ...tramo([X - 30, y - 8], [X - 50, y - 6], 8.6, 6.6)],
    C.trapo,
    { luz: 0 },
  );
  s.masa([...tramo([X - 50, y - 6], [X - 64, y - 4], 5.4, 4), bulto(X - 67, y - 5, 4, 5)], r, {
    luz: 0.02,
    tex: lana,
  });
  garras(s, [X - 68, y - 9], -1.9, 5, C.una, { n: 3, abre: 0.5, g: 2.6, luz: 0.1 });
  s.masa([bulto(X - 12, y - 10.4, 12, 10.4), bulto(X + 5, y - 12.4, 15, 12.4)], r, { tex: lana });
  s.masa([bulto(X + 8, y - 16, 15, 8), bulto(X + 20, y - 11, 11, 10)], C.melena, {
    luz: -0.02,
    tex: pelo(0.2, 0.06, [X, y], 6, 2),
    une: junta([X + 2, y - 14], 10),
  });
  for (let i = 0; i < 5; i++) {
    const q = girado([X - 2 + i * 7, y - 20 - (i % 2)], -2.4 + i * 0.24);
    s.tela([q(-2, -5), q(-1, 5), q(11 + (i % 2) * 3, 0)], C.melena, 0.56, { sombra: 0.6 });
  }
  cabeza(s, [X + 37, y - 12], 0.3, 0.3, false);
  const h: Pt = [X + 8, y - 12];
  const z: Pt = [X + 38, mezcla(y - 4, y - 22, u)];
  const c = codo(h, z, 19, 17, 1);
  const a = Math.atan2(z[1] - c[1], z[0] - c[0]);
  s.masa(
    [
      bulto(h[0], h[1], 8.4, 8),
      ...tramo(h, [c[0], Math.min(c[1], y - 5)], 7, 5),
      ...tramo([c[0], Math.min(c[1], y - 5)], z, 5.4, 4),
    ],
    r,
    {
      luz: 0.06,
      tex: lana,
      une: junta([h[0], h[1] - 2], 9),
    },
  );
  const gz = girado(z, a);
  s.trazo([gz(-4, -5), gz(-3.4, 0), gz(-4, 5)], [4.4, 4.6, 4.4], C.hierro, { luz: 0.04 });
  zarpa(s, gz(3, 0), a, 6, 12, r, C.una, { luz: 0.12, gancho: 0.4 });
  return s.borra((_, yy) => yy >= suelo + 1).revela();
}

const { m, d, con } = posa(bicho, QUIETO);
const ALZA = m({
  dx: -6,
  baja: 2,
  torso: 0.22,
  cab: [0, 0, -0.1, 0.7],
  mc: [-16, -34],
  ml: [26, -20],
  pc: [-16, 0],
  pl: [16, 0],
  cola: 0.5,
});
const RAJA1 = m({
  dx: 10,
  baja: 6,
  torso: 0.78,
  cab: [1, 2, 0.16, 1],
  mc: [37, 12],
  ml: [10, -36],
  pc: [-24, 0],
  pl: [20, 0],
  cola: 0.8,
});
const RAJA2 = m({
  dx: 16,
  baja: 6,
  torso: 0.66,
  cab: [1, 1, 0.1, 1],
  mc: [-22, 24],
  ml: [38, 8],
  pc: [-28, 0],
  pl: [20, 0],
  cola: 0.6,
});
const TOMA = m({
  dx: -5,
  baja: 7,
  torso: 0.86,
  cab: [1, 3, 0.5, 0.1],
  mc: [6, 32],
  ml: [18, 26],
  pc: [-14, 0],
  pl: [18, 0],
  ojo: 0,
});
const AULLA = m({
  dx: -3,
  baja: -2,
  torso: -0.02,
  cab: [-5, 1, -1.02, 0.85],
  mc: [-26, 24],
  ml: [30, 18],
  pc: [-15, 0],
  pl: [16, 0],
  ojo: 0,
  cola: 0.2,
});
const AGACHA = m({
  dx: -14,
  baja: 15,
  torso: 1.16,
  cab: [2, 4, 0.02, 0.6],
  mc: [14, 24],
  ml: [26, 20],
  pc: [-16, 0],
  pl: [10, 0],
  cola: 0.9,
});
const SALTA = m({
  dx: 14,
  baja: -20,
  torso: 0.9,
  cab: [1, 0, 0.1, 1],
  mc: [36, -14],
  ml: [38, -4],
  pc: [-46, 23],
  pl: [-26, 16],
  cola: 1,
});
const CAE = m({
  dx: 32,
  baja: 13,
  torso: 1.06,
  cab: [2, 3, 0.24, 1],
  mc: [28, 27],
  ml: [35, 23],
  pc: [-26, 0],
  pl: [4, 0],
  cola: 1.1,
});
const DUELE = m({
  dx: -9,
  baja: 2,
  torso: 0.12,
  cab: [-4, 2, -0.5, 0.9],
  mc: [-20, 24],
  ml: [26, -12],
  pc: [-18, 0],
  pl: [18, 4],
  ojo: 0,
  cola: 0.6,
});
const CEDE = m({
  dx: -2,
  baja: 19,
  torso: 0.84,
  cab: [0, 6, 0.66, 0.4],
  mc: [14, 24],
  ml: [24, 22],
  pc: [-20, 0],
  pl: [6, 0],
  ojo: 0,
});

export const licantropoArt = porColor(1, () =>
  arte(
    'grande',
    'licantropo',
    {
      idle: vuelta(12, (t) =>
        d(
          m({
            t,
            baja: 0.6 + Math.sin(t) * 0.9,
            torso: 0.5 + Math.sin(t) * 0.02,
            cab: [
              0,
              Math.sin(t - 0.7) * 0.5,
              0.06 + Math.sin(t - 0.7) * 0.03,
              0.3 + Math.max(0, Math.sin(t)) * 0.16,
            ],
            mc: [13 + Math.sin(t - 0.5), 35 + Math.sin(t - 0.3)],
            ml: [31, 24 + Math.sin(t - 0.9) * 1.4],
            cola: Math.sin(t - 1) * 0.08,
          }),
        ),
      ),
      windup: hacia(QUIETO, ALZA, 4).map((p, i) => d({ ...p, t: i })),
      strike: [
        con(RAJA1, (b) => {
          tajo(b, [X0 + 34, suelo - 54], 40, 9, -1.5, 0.75, LUZ);
          tajo(b, [X0 + 40, suelo - 56], 40, 5, -1.3, 0.6, LUZ);
          polvo(b, X0 - 20, suelo, 0.3, 24, POLVO, { dir: -1, n: 5 });
        }),
        con(m({ t: 1 }, RAJA1), (b) =>
          salta(b, [X0 + 80, suelo - 42], 0.4, LUZ, { n: 14, lejos: 20, alto: 18, tam: 2 }),
        ),
        con(RAJA2, (b) => {
          tajo(b, [X0 + 42, suelo - 52], 40, 9, -1.4, 0.85, LUZ);
          tajo(b, [X0 + 48, suelo - 54], 40, 5, -1.2, 0.7, LUZ);
        }),
        con(m({ t: 1 }, RAJA2), (b) =>
          salta(b, [X0 + 88, suelo - 42], 0.5, LUZ, { n: 14, lejos: 20, alto: 18, tam: 2 }),
        ),
        d(entre(RAJA2, QUIETO, 0.6)),
      ],
      hurt: [DUELE, entre(DUELE, QUIETO, 0.4), entre(DUELE, QUIETO, 0.75)].map(d),
      down: [
        d(DUELE),
        d(CEDE),
        ...[1, 0.5].map((u) => {
          const b = caida(u);
          polvo(b, X0, suelo, 1.1 - u * 0.8, 56, POLVO, { n: 9, r: 5 });
          return b;
        }),
        caida(0.15),
        caida(0),
      ],
    },
    {
      ...aEscala(K, { foot: X0, chest: 50, span: 56 }),
      big: true,
      ataques: [
        {
          que: 'aullido',
          windup: [...hacia(QUIETO, TOMA, 3), entre(TOMA, AULLA, 0.6)].map((p, i) =>
            d({ ...p, t: i }),
          ),
          strike: [0.25, 0.55, 0.85, 1].map((u, i) =>
            con(m({ t: i, baja: -2 - (i % 2) }, AULLA), (b) =>
              ecos(b, [X0 + 4, suelo - 94], 0.2, u, 100, AIRE, 4, 0.56),
            ),
          ),
        },
        {
          que: 'salto',
          windup: hacia(QUIETO, AGACHA, 4).map((p, i) =>
            con({ ...p, t: i }, (b) => {
              if (i > 1)
                polvo(b, X0 - 30, suelo, i * 0.2, 16, POLVO, { dir: -1, n: 5, semilla: i });
            }),
          ),
          strike: [
            con(SALTA, (b) => rayas(b, X0 - 40, suelo - 80, suelo - 30, 26, POLVO.slice(1), 1, 7)),
            con(CAE, (b) => {
              tajo(b, [X0 + 52, suelo - 36], 42, 9, -1.3, 0.72, LUZ);
              onda(b, X0 + 84, suelo, 0.3, 44, POLVO, [-1, 1], 13);
              salta(b, [X0 + 86, suelo - 4], 0.3, POLVO, { n: 20, lejos: 32, alto: 30, tam: 2 });
            }),
            con(m({ t: 1 }, CAE), (b) => {
              onda(b, X0 + 84, suelo, 0.7, 44, POLVO, [-1, 1], 13);
              salta(b, [X0 + 86, suelo - 4], 0.7, POLVO, { n: 20, lejos: 32, alto: 30, tam: 2 });
            }),
            d(entre(CAE, QUIETO, 0.6)),
          ],
        },
      ],
    },
  ),
);
