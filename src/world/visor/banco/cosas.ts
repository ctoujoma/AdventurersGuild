/** Las cosas que salen en las muestras (jarras, barriles, cartas, bichos…), dibujadas a mano. */
import { P } from '../../../art/palette';
import type { PixelBuffer } from '../../../art/pixel';
import { TONOS, h, tono, type Pieza } from '../piezas-fx';
import { col, dith, dot } from '../vfx-util';
import { dibujo, linea } from './comun';

const PLUMA = { W: P.white, s: P.mist, S: P.fog, R: P.red, o: P.orange, k: P.black };
/** La gallina, mirando a la izquierda (como los enemigos): quieta y a saltitos. */
export const GALLINA = [
  dibujo(
    [
      '..RR.........',
      '.RWWR........',
      '.oWkW......W.',
      'ooWWW.....WW.',
      '..RWWW..WWWs.',
      '...WWWWWWWWs.',
      '...WWWsssWWs.',
      '...sWWWWsWs..',
      '....sWWWWs...',
      '.....ssss....',
      '.....o..o....',
      '....oo.oo....',
    ],
    PLUMA,
  ),
  dibujo(
    [
      '..RR.........',
      '.RWWR.....W..',
      '.oWkW....WW..',
      'ooWWW.WWWWs..',
      '..RWWWsWWWs..',
      '...WWsWWWs...',
      '...WWWWWWs...',
      '...sWWWWs....',
      '....ssss.....',
      '....o...o....',
      '...o.....o...',
      '.............',
    ],
    PLUMA,
  ),
];

const HALCON_PAL = { B: P.clay, b: P.tan, W: P.white, w: P.sand, k: P.black, o: P.gold, t: P.gold };
/** El halcón, mirando a la derecha: alas arriba, alas abajo y en picado. */
export const HALCON = [
  dibujo(
    [
      '...BB.............',
      '...BBB............',
      '....BBBb..........',
      '.b...BBBb.........',
      'bbBBBBBBBBBbWW....',
      '.bBBbbbbbbbbWkWo..',
      '.....wwwbbww.oo...',
      '.......tt.........',
    ],
    HALCON_PAL,
  ),
  dibujo(
    [
      '..................',
      '.b................',
      'bbBBBBBBBBBbWW....',
      '.bBBBbbbbbbbWkWo..',
      '....BBBbbww..oo...',
      '....BBBb..........',
      '...BBB............',
      '...BB.............',
    ],
    HALCON_PAL,
  ),
  dibujo(
    ['.bb............', 'bbBBBBBBBbWW...', '.bBBBBBBBbWkWo.', '..bbwwwwww.oo..', '.......tt......'],
    HALCON_PAL,
  ),
];

export const JARRA = dibujo(
  ['.WWWWW..', 'WWWWWWW.', '.GWGGGbb', '.GyGGG.b', '.GyGGG.b', '.GyGGGbb', '.GGGGG..', '.bbbbb..'],
  { W: P.white, G: P.gold, y: P.lemon, b: P.oak },
);
export const JAMON = dibujo(
  [
    '.......WW',
    '......WW.',
    '..RRRrW..',
    '.RccRRr..',
    'RcRRRRr..',
    'RcRRRr...',
    'RRRRr....',
    '.rrr.....',
  ],
  { W: P.sand, R: P.brick, r: P.wine, c: P.coral },
);
export const GANCHO = dibujo(['..mm.', '.m..m', '....m', 'S..mm', 'SSmm.', '.SS..'], {
  m: P.mist,
  S: P.fog,
});
export const CORCHO = dibujo(['tts', 'tts', '.ts'], { t: P.tan, s: P.clay });
export const FRASCO = dibujo(['.tt..', '.ss..', '.ss..', 'sCcs.', 'scccs', 'scCcs', '.sss.'], {
  t: P.tan,
  s: P.mist,
  c: P.lime,
  C: P.white,
});
export const SOMBRERO = dibujo(
  ['....kkkk...', '...kkkkkk..', '...rrrrrr..', '...kkkkkkR.', 'kkkkkkkkkkk', '.kkkkkkkkk.'],
  { k: P.slate, r: P.wine, R: P.red },
);
export const CAMPANA = dibujo(
  [
    '.....yy.....',
    '....y..y....',
    '....GGGG....',
    '...GyGGGo...',
    '...GyGGGo...',
    '...GyGGGo...',
    '..GGyGGGoo..',
    '..GyGGGGoo..',
    '.GGyGGGGGoo.',
    'GGyyGGGGGooo',
    'oooooooooooo',
    '.....bb.....',
  ],
  { y: P.lemon, G: P.gold, o: P.amber, b: P.rust },
);
export const MONEDA = [
  dibujo(['.yyy.', 'yyGGy', 'yGooy', 'yGGoy', '.yyy.'], { y: P.lemon, G: P.gold, o: P.amber }),
  dibujo(['.y.', 'yGo', 'yGo', 'yGo', '.y.'], { y: P.lemon, G: P.gold, o: P.amber }),
];

/** Una carta: por delante (el as, rojo o negro) o por detrás. */
export const CARTA = {
  as: dibujo(
    [
      'WWWWWWW',
      'WRWWWWW',
      'WWWRWWW',
      'WWRRRWW',
      'WRRRRRW',
      'WWRRRWW',
      'WWWRWWW',
      'WWWWWRW',
      'WWWWWWW',
    ],
    { W: P.white, R: P.red },
  ),
  dorso: dibujo(
    [
      'WWWWWWW',
      'WrRrRrW',
      'WRrRrRW',
      'WrRyRrW',
      'WRyGyRW',
      'WrRyRrW',
      'WRrRrRW',
      'WrRrRrW',
      'WWWWWWW',
    ],
    { W: P.white, r: P.wine, R: P.grape, y: P.lemon, G: P.gold },
  ),
  canto: dibujo(['W', 'W', 'W', 'W', 'W', 'W', 'W', 'W', 'W'], { W: P.mist }),
};

const PUNTOS: Record<number, string> = {
  1: '....#....',
  2: '#.......#',
  3: '#...#...#',
  4: '#.#...#.#',
  5: '#.#.#.#.#',
  6: '#.##.##.#',
};
/** Un dado, con su cara. */
export const DADO = [1, 2, 3, 4, 5, 6].map((n) => {
  const q = PUNTOS[n]!;
  const filas = ['WWWWWWW'];
  for (let y = 0; y < 5; y++) {
    let r = 'W';
    for (let x = 0; x < 5; x++)
      r += y % 2 === 0 && x % 2 === 0 && q[(y / 2) * 3 + x / 2] === '#' ? 'k' : y > 3 ? 's' : 'W';
    filas.push(`${r}s`);
  }
  filas.push('sssssss');
  return dibujo(filas, { W: P.white, s: P.mist, k: n === 1 ? P.red : P.black });
});

const MAD = [P.tan, P.clay, P.oak, P.rust, P.plum].map((x) => col(x));
/** La tapa de un barril de canto, girada `deg`: duelas, aro de hierro y espita. */
export function barril(b: PixelBuffer, x: number, y: number, r: number, deg: number): void {
  const a = (deg * Math.PI) / 180;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  for (let v = -r - 1; v <= r + 1; v++)
    for (let w = -r - 1; w <= r + 1; w++) {
      const d = Math.hypot(v, w);
      if (d > r + 0.6) continue;
      const p = w * ca + v * sa;
      const q = -w * sa + v * ca;
      let c: number;
      if (d > r - 0.5) c = col(P.black);
      else if (d > r - 2.4)
        c = col(w + v < -r * 0.5 ? P.mist : w + v < r * 0.5 ? P.steel : P.slate);
      else if (Math.hypot(p - r * 0.35, q) < 1.3) c = col(P.gold);
      else if (Math.abs(((p + 30) % 3.4) - 1.7) < 0.45) c = MAD[3]!;
      else c = MAD[w + v < -2 ? 0 : w + v < 4 ? 1 : 2]!;
      dot(b, x + w, y + v, c);
    }
}
/** Un barril de pie (centro abajo en `y`), con sus aros. */
export function barrilDePie(b: PixelBuffer, x: number, y: number, W = 7, H = 16): void {
  for (let v = 0; v < H; v++) {
    const z = (v / (H - 1)) * 2 - 1;
    const n = W - Math.abs(z) ** 2.2 * 2;
    const aro = v === 2 || v === 3 || v === H - 4 || v === H - 3;
    for (let e = -Math.round(n) - 1; e <= Math.round(n) + 1; e++) {
      const fuera = Math.abs(e) > Math.round(n) || v === 0 || v === H - 1;
      const luz = e / n;
      const c = fuera
        ? col(P.plum)
        : aro
          ? col(luz < -0.4 ? P.mist : luz < 0.4 ? P.fog : P.steel)
          : (e + 40) % 4 === 0
            ? MAD[3]!
            : MAD[luz < -0.35 ? 0 : luz < 0.4 ? 1 : 2]!;
      dot(b, x + e, y - v, c);
    }
  }
}
/** Duelas y aros que saltan de un barril roto (`t`, en s). */
export function astillas(
  b: PixelBuffer,
  x: number,
  y: number,
  t: number,
  floor: number,
  n = 12,
): void {
  if (t < 0 || t > 1.2) return;
  for (let i = 0; i < n; i++) {
    const an = -Math.PI * (0.08 + 0.84 * h(5, i));
    const v = 46 + 50 * h(5, i + 20);
    const X = x + Math.cos(an) * v * Math.min(t, 0.7);
    const Y = Math.min(floor, y + Math.sin(an) * v * t + 110 * t * t);
    const g = Y >= floor ? h(5, i) * 0.4 : t * 12 * (h(5, i + 40) - 0.5) * 2 + i;
    const L = 2 + 3 * h(5, i + 60);
    const k = 1.2 - Math.max(0, t - 0.8) * 3;
    for (let d = -L; d <= L; d += 0.7) {
      dith(b, X + Math.cos(g) * d, Y + Math.sin(g) * d, MAD[i % 3]!, k);
      dith(b, X + Math.cos(g) * d, Y + Math.sin(g) * d + 1, MAD[3]!, k);
    }
  }
}

/** El estandarte de la casa: el asta clavada en (`x`, `floor`) y el paño, que ondea; `alto`, lo que mide. */
export function estandarte(b: PixelBuffer, x: number, floor: number, t: number, alto = 42): void {
  for (let v = 0; v < alto; v++) {
    dot(b, x, floor - v, col(v % 9 === 0 ? P.gold : P.clay));
    dot(b, x + 1, floor - v, col(P.rust));
    dot(b, x - 1, floor - v, col(P.plum));
  }
  for (let d = -2; d <= 2; d++) dot(b, x + d, floor - alto, col(P.gold));
  dot(b, x, floor - alto - 2, col(P.lemon));
  dot(b, x, floor - alto - 1, col(P.gold));
  const W = 20;
  const H = 17;
  for (let w = 0; w < W; w++) {
    const z = w / W;
    const on = Math.sin(t * 7 - w * 0.42) * 2.6 * z;
    const pico = w > W - 6 ? Math.abs((w - (W - 6)) * 1.3) : 0;
    for (let v = 0; v < H; v++) {
      if (Math.abs(v - H / 2) < pico) continue;
      const borde = v < 2 || v > H - 3;
      // El escudo: una jarra de espuma blanca.
      const jx = w - 5;
      const jy = v - 4;
      const jarra =
        jx >= 0 && jx < 6 && jy >= 0 && jy < 9
          ? jy < 2
            ? P.white
            : P.gold
          : jx >= 6 && jx < 8 && (jy === 3 || jy === 6 || (jx === 7 && jy > 2 && jy < 7))
            ? P.gold
            : null;
      const luz = Math.cos(t * 7 - w * 0.42);
      dot(
        b,
        x + 2 + w,
        floor - alto + 3 + v + on,
        col(jarra ?? (borde ? P.gold : luz > 0.3 ? P.red : luz > -0.5 ? P.wine : P.plum)),
      );
    }
  }
}

/** Una cadena de hierro de (`x0`, `y0`) a (`x1`, `y1`). */
export function cadenaDeHierro(
  b: PixelBuffer,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  cae = 0,
) {
  const L = Math.hypot(x1 - x0, y1 - y0) || 1;
  for (let d = 0; d < L; d += 0.7) {
    const z = d / L;
    const X = x0 + (x1 - x0) * z;
    const Y = y0 + (y1 - y0) * z + Math.sin(z * Math.PI) * cae;
    const q = Math.floor(d / 2) % 2;
    dot(b, X, Y - 1, col(P.black));
    dot(b, X, Y + 1, col(q ? P.black : P.slate));
    dot(b, X, Y, col(q ? P.mist : P.fog));
  }
}

/** Una red (de cuerda) abierta `a` (0–1), con pesos en los bordes. */
export function red(
  b: PixelBuffer,
  x: number,
  y: number,
  RX: number,
  RY: number,
  a: number,
  k = 1,
): void {
  const c = col(P.sand);
  const o = col(P.clay);
  const n = 4;
  const pt = (i: number, j: number): [number, number] => {
    const u = (i / n) * 2 - 1;
    const v = (j / n) * 2 - 1;
    const m = Math.max(Math.abs(u), Math.abs(v)) / (Math.hypot(u, v) || 1);
    return [x + u * m * RX * a + Math.sin(v * 3) * a, y + v * m * RY * a + (1 - a) * u * 4];
  };
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++) {
      const [X, Y] = pt(i, j);
      for (const [p, q] of [
        [i + 1, j],
        [i, j + 1],
      ] as const)
        if (p <= n && q <= n) {
          const [X2, Y2] = pt(p, q);
          linea(b, X, Y + 1, X2, Y2 + 1, o, k * 0.6);
          linea(b, X, Y, X2, Y2, c, k);
        }
      if (i === 0 || j === 0 || i === n || j === n) {
        dith(b, X, Y, col(P.fog), k);
        dith(b, X, Y + 1, col(P.slate), k);
      }
    }
}

/** Un reloj de luz: esfera, doce marcas y las dos agujas (en grados). */
export function reloj(
  b: PixelBuffer,
  f: Pieza,
  x: number,
  y: number,
  r: number,
  min: number,
  hora: number,
  k: number,
): void {
  if (k <= 0) return;
  for (let g = 0; g < 360; g += 70 / r) {
    const an = (g * Math.PI) / 180;
    for (let e = 0; e < 3; e++)
      dith(
        b,
        x + Math.cos(an) * (r - e),
        y + Math.sin(an) * (r - e),
        tono(f, [1, 2, 4][e]!),
        k * (e ? 0.8 : 1),
      );
    if (r > 8)
      dith(b, x + Math.cos(an) * (r - 7), y + Math.sin(an) * (r - 7), tono(f, 3), k * 0.45);
  }
  for (let i = 0; i < 12; i++) {
    const an = (i * Math.PI) / 6;
    for (let d = r - (i % 3 ? 5 : 7); d < r - 3; d++)
      dith(b, x + Math.cos(an) * d, y + Math.sin(an) * d, tono(f, 0), k);
  }
  for (const [g, L, w] of [
    [min, r * 0.72, 0],
    [hora, r * 0.46, 1],
  ] as const) {
    const an = ((g - 90) * Math.PI) / 180;
    for (let d = -2; d < L; d += 0.6)
      for (let e = -w; e <= w; e++)
        dith(
          b,
          x + Math.cos(an) * d - Math.sin(an) * e,
          y + Math.sin(an) * d + Math.cos(an) * e,
          tono(f, e ? 2 : 0),
          k,
        );
  }
  dith(b, x, y, tono(f, 0), k);
}

/** Una mariposa de luz que bate las alas. */
export function mariposa(
  b: PixelBuffer,
  f: Pieza,
  x: number,
  y: number,
  t: number,
  k: number,
): void {
  const a = Math.abs(Math.sin(t * 16));
  for (const s of [-1, 1])
    for (const [w, v, i] of [
      [1, -1, 1],
      [2, -2, 1],
      [2, -1, 2],
      [3, -2, 2],
      [1, 0, 2],
      [2, 1, 3],
      [1, 1, 3],
    ] as const)
      dith(b, x + s * w * (0.35 + 0.65 * a), y + v, tono(f, i), k);
  dith(b, x, y, tono(f, 4), k);
  dith(b, x, y - 1, tono(f, 4), k);
}

/** Una pluma suelta que cae meciéndose. */
export function plumas(
  b: PixelBuffer,
  x: number,
  y: number,
  t: number,
  n: number,
  floor: number,
  c = '#ffffff',
  osc = '#c0cbdc',
) {
  if (t < 0) return;
  for (let i = 0; i < n; i++) {
    const k = 1.3 - t / (0.9 + 0.5 * h(8, i));
    if (k <= 0) continue;
    const an = -Math.PI * h(8, i + 9);
    const v = 12 + 16 * h(8, i + 17);
    const q = 1 - Math.exp(-t * 5);
    const X = x + Math.cos(an) * v * q + Math.sin(t * 5 + i * 2) * 3;
    const Y = Math.min(floor, y + Math.sin(an) * v * q + t * 15);
    const g = Math.sin(t * 5 + i * 2) * 0.7;
    for (let d = -2; d <= 2; d++) dith(b, X + d, Y + d * g, col(d === -2 ? osc : c), k);
    dith(b, X, Y + 1, col(osc), k);
  }
}

/** Un corazón pequeño. */
export function corazon(
  b: PixelBuffer,
  x: number,
  y: number,
  k: number,
  c: string = P.red,
  luz: string = P.coral,
): void {
  ['.#.#.', '#w###', '#####', '.###.', '..#..'].forEach((r, j) =>
    [...r].forEach(
      (q, i) => q !== '.' && dith(b, x - 2 + i, y - 2 + j, col(q === 'w' ? luz : c), k),
    ),
  );
}

/** Cerveza que salta (`t`, en s): espuma blanca y gotas doradas. */
export function cerveza(
  b: PixelBuffer,
  x: number,
  y: number,
  t: number,
  floor: number,
  n = 26,
  v = 44,
): void {
  if (t < 0 || t > 0.9) return;
  for (let i = 0; i < n; i++) {
    const an = -Math.PI * (0.03 + 0.94 * h(21, i));
    const s = v * (0.4 + 0.8 * h(21, i + 40));
    const X = x + Math.cos(an) * s * t * 1.6;
    const Y = y + Math.sin(an) * s * t * 1.6 + 105 * t * t;
    if (Y > floor + 1) {
      if (t < 0.8)
        for (let q = -1; q < 2; q++)
          dith(b, X + q, floor + 1 + (i % 2), col(i % 3 ? P.gold : P.white), 1 - t);
      continue;
    }
    dot(b, X, Y, col(i % 3 === 0 ? P.white : i % 3 === 1 ? P.lemon : P.gold));
    if (i % 2) dot(b, X, Y - 1, col(i % 3 === 0 ? P.white : P.gold));
  }
}
export { TONOS };
