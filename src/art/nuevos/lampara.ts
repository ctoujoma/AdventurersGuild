/**
 * La Gran Lámpara, guardián de las ruinas: la araña de un salón de baile que se descolgó y anda sobre
 * sus brazos de bronce, con las velas de llama azul y un cristal por ojo. Se alza y las velas crecen
 * (el aviso) antes de echarse encima. Al morir se apagan todas y se desploma entre humo.
 */
import { PixelBuffer } from '../pixel';
import { arte, azar, bulto, llama, modela, pieza, porColor, rama, type Pt } from '../pinceles';
import { PI, cristal, curva, vuelta } from './comun';

const W = 139;
const H = 93;
const X0 = 49;
const C = {
  oro: ['#23170e', '#4c3418', '#7f5a22', '#b48432', '#dfb650', '#fbe698'],
  cera: ['#8a7c68', '#c8b898', '#efe4c8', '#fffbea'],
  llama: ['#1c3c9a', '#3c84f0', '#94dcff', '#f8ffff'],
  vidrio: ['#4a5c84', '#88a8cc', '#c8e4f4', '#ffffff'],
  ojo: ['#5a1040', '#b8286a', '#ff6a94', '#ffd8e0'],
  hierro: ['#1c1c26', '#3c3e4c', '#6a6e7e', '#a0a4b0'],
} as const;

interface Pose {
  t?: number;
  dx?: number;
  /** El alto del cuerpo sobre el suelo. */
  alto?: number;
  /** Las velas: el alto de la llama (0, apagadas) y el humo. */
  fuego?: number;
  humo?: number;
  /** Las patas: lo que se levantan las dos de delante. */
  alza?: number;
  adelanta?: number;
  ladea?: number;
  ojo?: number;
  plegada?: boolean;
  aro?: number;
}

function lampara(p: Pose): PixelBuffer {
  const b = new PixelBuffer(W, H);
  const t = p.t ?? 0;
  const suelo = H - 2;
  const X = X0 + (p.dx ?? 0);
  const cy = suelo - (p.alto ?? 38);
  const l = p.ladea ?? 0;
  // Todo el cuerpo se ladea en torno al centro.
  const [cl, sl] = [Math.cos(l), Math.sin(l)];
  const g = (x: number, y: number): Pt => [X + x * cl - y * sl, cy + x * sl + y * cl];
  const f = p.fuego ?? 1;
  // Una pata: un brazo de bronce en ese, que sube y baja hasta la punta.
  const pata = (x: number, px: number, lejos: boolean, i: number, alza = 0) => {
    const luz = lejos ? -0.26 : 0.02;
    const o = g(x, 7);
    const paso = p.plegada ? 0 : Math.max(0, Math.sin(t + i * 1.9)) * 1.2;
    const z: Pt = [X + px + (alza ? alza * 0.35 : 0), suelo - 1 - paso - alza];
    const s = Math.sign(px);
    const rod: Pt = p.plegada ? [X + px * 0.7, suelo - 13] : [X + px * 0.82, cy - 9 - alza * 0.5];
    pieza(b, (q) => {
      rama(
        q,
        curva(o, [(o[0] + rod[0]) / 2, Math.max(o[1], rod[1]) + 9], rod, 7),
        4.4,
        3.6,
        C.oro,
        luz,
      );
      rama(q, curva(rod, [rod[0] + s * 9, (rod[1] + z[1]) / 2], z, 7), 3.8, 1.6, C.oro, luz);
      // La voluta del codo.
      for (let k = 0; k < 14; k++) {
        const w = k * 0.45;
        const r = 4.4 - k * 0.24;
        q.set(
          rod[0] - s * 4 + Math.cos(w) * r * s,
          rod[1] - 1 - Math.sin(w) * r,
          C.oro[lejos ? 2 : 4]!,
        );
      }
      q.ellipse(rod[0], rod[1], 2.8, 2.8, C.oro[lejos ? 2 : 4]);
    });
    if (!lejos) b.set(rod[0] - 1, rod[1] - 1, C.oro[5]);
  };
  /** Una vela en su platillo, al final de un brazo corto. */
  const vela = (x: number, y: number, lejos: boolean, i: number) => {
    const [a, z] = [g(x * 0.3, -5), g(x, y)];
    pieza(b, (q) => {
      rama(q, curva(a, [z[0], a[1] + 6], z, 7), 3, 2.4, C.oro, lejos ? -0.24 : 0.04);
      q.ellipse(z[0], z[1], 5, 1.8, C.oro[lejos ? 2 : 4]);
    });
    const v = 8 + (i % 3) * 2;
    pieza(b, (q) => {
      for (let j = 0; j < v; j++)
        for (let k = -2; k < 2; k++)
          q.set(z[0] + k, z[1] - 1 - j, C.cera[lejos ? 0 : k < -1 ? 3 : k < 1 ? 2 : 1]!);
      // La cera que chorrea.
      q.rect(Math.round(z[0]) - 3, Math.round(z[1]) - v + (i % 3), 1, 4, C.cera[lejos ? 0 : 2]);
    });
    const top: Pt = [z[0] - 0.5, z[1] - v - 1];
    if (f > 0) llama(b, top[0], top[1], Math.round((lejos ? 8 : 10) * f), t * 2 + i * 1.3, C.llama);
    else {
      b.set(top[0], top[1], '#1a1418');
      if (p.humo)
        for (let j = 0; j < 12 * p.humo; j++)
          if (azar(j * 3 + i) > 0.3)
            b.set(
              top[0] + Math.sin(j * 0.5 + t + i) * (1 + j * 0.15),
              top[1] - 2 - j,
              j > 7 ? '#8a8e98' : '#c4c8ce',
            );
    }
  };
  // La cadena rota de la que colgaba.
  const cad = curva(
    g(0, -25),
    g(-3, -36),
    [g(0, -25)[0] - 15 + Math.sin(t) * 2, g(0, -25)[1] - 4 + (p.plegada ? 6 : 0)],
    9,
  );
  pieza(b, (q) =>
    cad.forEach(([x, y], i) =>
      i % 2
        ? q.rect(Math.round(x) - 1, Math.round(y), 3, 1, C.hierro[2])
        : q.ellipse(x, y, 1.8, 1.8, C.hierro[3]),
    ),
  );
  vela(-14, -13, true, 0);
  vela(15, -14, true, 1);
  pata(-6, -26, true, 0);
  pata(7, 31, true, 1, (p.alza ?? 0) * 0.8);

  // El fuste: bolas y discos de bronce torneado.
  pieza(b, (q) => {
    modela(
      q,
      [
        bulto(...g(0, -22), 3.4, 3.4),
        bulto(...g(0, -17), 5.4, 3),
        bulto(...g(0, -12), 3.6, 5),
        bulto(...g(0, -5), 8.6, 4, l),
        bulto(...g(0, 2), 11, 7.4, l),
        bulto(...g(0, 9), 7, 4, l),
      ],
      C.oro,
      { luz: 0.1 },
    );
    for (let i = -10; i <= 10; i++) {
      const [x, y] = g(i, -1 + (i / 10) ** 2 * -1.5);
      q.setIfFilled(Math.round(x), Math.round(y), C.oro[i % 3 ? 1 : 5]!);
    }
  });
  // El cristal de abajo, que es el ojo.
  const ojo = p.ojo ?? 1;
  const e = g(1.5, 13);
  pieza(b, (q) => {
    q.poly([g(-6, 9), g(8, 9), g(11, 14), g(1.5, 24), g(-8, 14)], (x, y) =>
      ojo > 0.15
        ? C.ojo[y < e[1] ? (x < e[0] ? 3 : 2) : x < e[0] ? 2 : 1]!
        : C.vidrio[y < e[1] ? 1 : 0]!,
    );
  });
  if (ojo > 0.15) {
    b.ellipse(e[0] + 1.5, e[1] + 1.4, 2, 3.6 * ojo, '#1a0414');
    b.set(e[0] - 2, e[1] - 1, '#ffffff');
  }
  // Las lágrimas de vidrio, colgadas en guirnalda.
  for (let i = 0; i < 9; i++) {
    const u = i / 8;
    const x = -19 + u * 38;
    const [px, py] = g(x, 3 + Math.sin(u * PI) * 5);
    const v = Math.sin(t + i) * 0.7 - l * 5;
    if (Math.abs(x) > 6)
      pieza(b, (q) => {
        q.poly(
          [
            [px, py],
            [px + 2 + v, py + 4],
            [px + v, py + 8],
            [px - 2 + v, py + 4],
          ],
          (X2) => C.vidrio[X2 < px + v ? 3 : 1]!,
        );
      });
  }
  pata(-9, -40, false, 2);
  pata(-4, -17, false, 3);
  pata(5, 21, false, 4);
  pata(10, 43, false, 5, p.alza ?? 0);
  vela(-22, -9, false, 2);
  vela(-7, -17, false, 3);
  vela(8, -16, false, 4);
  vela(24, -9, false, 5);
  if (p.aro !== undefined)
    // El aro de fuego azul que barre el suelo.
    for (let i = 0; i < 15; i++) {
      const x = X + 40 + i * 2.6 * p.aro + (azar(i) - 0.5) * 4;
      if (x > W - 7) continue;
      llama(
        b,
        x,
        suelo - 1,
        Math.round(6 + azar(i * 5) * 11 * (1.3 - p.aro * 0.6)),
        t * 2 + i,
        C.llama,
      );
    }
  return b;
}

/** Suelta un cristal al suelo (los que se rompen al caer). */
function conCristales(b: PixelBuffer): PixelBuffer {
  const suelo = H - 2;
  pieza(b, (q) => {
    for (const [x, d] of [
      [40, 5],
      [47, -4],
      [-36, -5],
      [-30, 4],
      [33, -3],
    ] as const)
      cristal(q, [X0 + x, suelo - 1], [X0 + x + d, suelo - 6], 1.8, C.vidrio, 0.1);
  });
  return b;
}

export const lamparaArt = porColor(1, () => {
  const a = lampara;
  return arte(
    'grande',
    'lampara',
    {
      idle: vuelta(12, (t, i) =>
        a({
          t,
          alto: 38 + (Math.sin(t) > 0.2 ? 1 : 0),
          ladea: Math.sin(t - 0.6) * 0.03,
          ojo: i === 9 ? 0.2 : 1,
          fuego: 1 + 0.1 * Math.sin(t * 3),
        }),
      ),
      windup: [
        a({ t: 1, dx: -1, alto: 35, fuego: 0.7 }),
        a({ t: 1.5, dx: -3, alto: 41, ladea: -0.12, fuego: 1.3, alza: 10 }),
        a({ t: 2, dx: -5, alto: 44, ladea: -0.2, fuego: 1.6, alza: 20 }),
        a({ t: 2.4, dx: -5, alto: 44, ladea: -0.21, fuego: 1.75, alza: 21 }),
      ],
      strike: [
        a({ t: 3, dx: 5, alto: 38, ladea: 0.08, fuego: 1.5, alza: 8 }),
        a({ t: 3.4, dx: 10, alto: 31, ladea: 0.18, fuego: 1.2, aro: 0.5 }),
        a({ t: 3.8, dx: 10, alto: 32, ladea: 0.14, fuego: 0.9, aro: 1 }),
        a({ t: 4.4, dx: 4, alto: 36, ladea: 0.04, fuego: 0.8 }),
      ],
      hurt: [
        a({ t: 1, dx: -5, alto: 35, ladea: -0.18, fuego: 0.35, ojo: 0.2 }),
        a({ t: 1.6, dx: -5, alto: 34, ladea: 0.09, fuego: 0.5, ojo: 0.2 }),
        a({ t: 2.2, dx: -2, alto: 37, fuego: 0.8, ojo: 0.7 }),
      ],
      down: [
        a({ t: 1, dx: -5, alto: 35, ladea: -0.18, fuego: 0.35, ojo: 0.2 }),
        a({ t: 1.6, dx: -4, alto: 39, ladea: 0.14, fuego: 1.5 }),
        a({ t: 2.2, dx: -3, alto: 31, ladea: 0.2, fuego: 0, humo: 0.6, ojo: 0.3 }),
        conCristales(
          a({ t: 2.8, dx: -2, alto: 24, ladea: 0.26, fuego: 0, humo: 1, ojo: 0, plegada: true }),
        ),
        conCristales(
          a({ t: 3.4, dx: -2, alto: 24, ladea: 0.26, fuego: 0, humo: 0.8, ojo: 0, plegada: true }),
        ),
        conCristales(a({ t: 4, dx: -2, alto: 24, ladea: 0.26, fuego: 0, ojo: 0, plegada: true })),
      ],
    },
    { foot: X0, chest: 34, span: 70, big: true },
  );
});
