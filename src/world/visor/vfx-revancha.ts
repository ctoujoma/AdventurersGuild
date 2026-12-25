/**
 * Los efectos de los golpes de las revanchas (`core/revanchas.ts`; maqueta aprobada en
 * `tools/revanchas.ts`): el suelo que se levanta con el mazazo del Archivero, el remolino del Rey,
 * los hilos de la Reina, la barriga de la sierpe y el hielo de la dragona. Como `vfx.ts`: todo sale
 * del tiempo. Qué va con cada cosa y cuándo, en `revancha-vivo.ts`.
 */
import type { PixelBuffer } from '../../art/pixel';
import type { Luz } from './luz';
import { tintColor } from './luz';
import { clamp01, col, dot, origin, type Spr } from './vfx-util';

/** `dir`: 1, los enemigos a la derecha. `u`: segundos desde que empieza. */
export type FxRevancha = { k: 'rv' } & (
  | { que: 'oleada'; x: number; floor: number; dir: number; u: number }
  | { que: 'grietas'; x: number; floor: number; dir: number; u: number }
  | { que: 'espiral'; x: number; floor: number; f: number; t: number }
  | { que: 'cascotes'; x: number; floor: number; dir: number; u: number }
  | { que: 'callado'; x: number; y: number }
  | { que: 'corriente'; x0: number; x1: number; floor: number; f: number; t: number }
  | { que: 'hilos'; x0: number; y0: number; x: number; feet: number; va: number; t: number }
  | { que: 'barriga'; spr: Spr; dentro: PixelBuffer; t: number }
  | { que: 'baba'; x: number; y: number; dir: number; u: number }
  | { que: 'rajas'; x: number; floor: number; n: number }
  | { que: 'monton'; x: number; floor: number; dir: number; t: number }
  | { que: 'esquirlas'; x: number; floor: number; u: number }
  | { que: 'barra'; x: number; y: number; w: number; va: number; hex: string }
);

const azar = (n: number) => {
  const r = Math.sin(n * 91.7) * 43758.5;
  return r - Math.floor(r);
};
const luzDe = (c: number, k: number) => {
  const m = (v: number) => Math.min(255, Math.round((v & 255) * k));
  return ((255 << 24) | (m(c >> 16) << 16) | (m(c >> 8) << 8) | m(c)) >>> 0;
};
/** Una piedra suelta: tres formas, con luz arriba y sombra abajo. */
const PIEDRAS = [
  ['.ab.', 'abbc', 'bccd', '.dd.'],
  ['.aa', 'abc', 'cd.'],
  ['ab', 'cd'],
];
const TONOS: Record<string, string> = { a: '#ead4aa', b: '#b9a583', c: '#8a7660', d: '#4a3b34' };

/** Lo que corre la onda del mazazo (px/s) y hasta cuándo se ve (s). */
export const CORRE_ONDA = 215;
const ONDA_S = 1.15;

/** El suelo se levanta en una onda que corre hacia el grupo: sus propios píxeles, desplazados. */
function oleada(b: PixelBuffer, x0: number, floor: number, dir: number, u: number): void {
  if (u <= 0 || u > ONDA_S) return;
  const src = b.clone();
  const centro = u * CORRE_ONDA;
  const fuerza = Math.min(1, u / 0.12) * (1 - u * 0.55);
  // (`e`: lo que se ha alejado del mazazo, hacia el grupo.)
  for (let e = Math.round(centro + 26); e >= -6; e--) {
    const x = Math.round(x0 - dir * e);
    if (x < 0 || x >= b.w) continue;
    const d = centro - e;
    const cresta = d < 0 ? Math.max(0, 1 + d / 13) : Math.exp(-d / 15);
    const arruga = d > 0 ? Math.max(0, Math.cos(d / 6.5)) * Math.exp(-d / 30) * 0.45 : 0;
    // Las losas se parten: cada trozo sube a su altura.
    const losa = azar(Math.floor((x + 3) / 7) + 60) * 3 * cresta;
    const h = Math.round((cresta * 11 + arruga * 7 + losa) * fuerza);
    if (h <= 0) continue;
    const raja = (x + 3) % 7 === 0 && cresta > 0.4;
    for (let y = floor - 5; y <= floor + 9 && y < b.h; y++) {
      const k = raja ? 0.5 : y === floor - 5 ? 1.3 : d < -2 ? 0.72 : 1;
      dot(b, x, y - h, luzDe(src.data[y * b.w + x]!, k));
    }
    // Lo que queda debajo: tierra oscura, con la textura del propio suelo.
    const hueco = Math.max(0.42, 0.95 - h * 0.09);
    for (let y = floor + 10 - h; y <= floor + 9 && y < b.h; y++)
      dot(b, x, y, luzDe(src.data[y * b.w + x]!, hueco + ((x * 7 + y * 3) % 5) * 0.03));
  }
}

function grietas(b: PixelBuffer, x: number, floor: number, dir: number, u: number): void {
  if (u <= 0) return;
  const largo = clamp01(u / 0.18);
  for (const [dx, dy, n] of [
    [-1, 0.1, 44],
    [-1, 0.35, 26],
    [1, 0.2, 18],
    [-0.8, -0.12, 30],
    [0.5, 0.5, 14],
  ] as const) {
    let y = floor + 1;
    for (let k = 0; k < n * largo; k++) {
      y += dy + (azar(k + n) - 0.5) * 0.9;
      dot(b, x + dir * dx * k, y, col('#181425'));
      dot(b, x + dir * dx * k, Math.round(y) + 1, col(u < 0.3 ? '#2ce8f5' : '#3a4466'));
    }
  }
}

function espiral(b: PixelBuffer, x: number, floor: number, f: number, t: number): void {
  for (let r = 1; r <= 4; r++)
    for (let j = 0; j < 90; j++) {
      if ((j + r * 7) % 30 > 19) continue;
      const g = (j / 90) * Math.PI * 2 + t * 5 + r * 1.3;
      const R = r * 9 * f;
      dot(
        b,
        x + Math.cos(g) * R,
        floor + 1 + Math.sin(g) * R * 0.22,
        col(j % 5 === 0 ? '#ffffff' : r % 2 ? '#2ce8f5' : '#0099db'),
      );
    }
}

/** El fogonazo del mazazo, los cascotes que rebotan y las hojas de libro que vuelan. */
function cascotes(
  b: PixelBuffer,
  f: Extract<FxRevancha, { que: 'cascotes' }>,
  tinte: (c: number) => number,
): void {
  const { x: mx, u, dir } = f;
  const my = f.floor + 1;
  if (u > 0 && u < 0.14)
    for (let k = 0; k < 14; k++) {
      const g = -Math.PI * (k / 13);
      for (let d = 4; d < 22 + (k % 3) * 8; d++)
        dot(b, mx + Math.cos(g) * d, my + Math.sin(g) * d, col(d < 12 ? '#ffffff' : '#ead4aa'));
    }
  for (let k = 0; k < 18; k++) {
    const t = u / (0.75 + azar(k) * 0.5);
    if (t <= 0 || t >= 1) continue;
    const x = Math.round(mx + dir * (azar(k + 3) - 0.62) * 96 * t);
    const alto = Math.abs(Math.sin(Math.PI * t * 1.3)) * (12 + azar(k + 7) * 32) * (1 - t * 0.5);
    const gira = Math.floor(t * 8 + k) % 2 === 0;
    PIEDRAS[k % 3]!.forEach((fila, j) =>
      [...fila].forEach((c, i) => {
        if (c !== '.')
          dot(b, x + (gira ? fila.length - 1 - i : i), my - alto + j, tinte(col(TONOS[c]!)));
      }),
    );
  }
  for (let i = 0; i < 16; i++) {
    const v = (u - i * 0.03) / 1.6;
    if (v <= 0 || v >= 1) continue;
    const x = Math.round(mx - dir * v * (120 + azar(i) * 90));
    const y = Math.round(my - 51 + azar(i + 9) * 34 + Math.sin(v * 9 + i) * 5 + v * 14);
    const w = Math.sin(v * 14 + i) > 0 ? 4 : 2;
    b.rect(x, y, w, 3, tinte(col('#ead4aa')));
    b.rect(x, y + 1, w, 1, tinte(col('#c28569')));
  }
}

/** Lo que va en el suelo, bajo la gente. */
export function drawRevanchaSuelo(b: PixelBuffer, f: FxRevancha): void {
  if (f.que === 'oleada') oleada(b, Math.round(f.x), f.floor, f.dir, f.u);
  else if (f.que === 'grietas') grietas(b, Math.round(f.x), f.floor, f.dir, f.u);
  else if (f.que === 'espiral' && f.f > 0) espiral(b, f.x, f.floor, f.f, f.t);
}

/** Lo que va por encima de la gente. */
export function drawRevancha(b: PixelBuffer, f: FxRevancha, l: Luz): void {
  switch (f.que) {
    case 'cascotes':
      return cascotes(b, f, (c) => tintColor(c, l));
    case 'callado': {
      // Sin especiales: un aspa en su placa morada.
      const x = Math.round(f.x) - 4;
      const y = Math.round(f.y);
      b.rect(x - 1, y - 1, 11, 11, col('#181425'));
      b.rect(x, y, 9, 9, col('#68386c'));
      b.line(x + 1, y + 1, x + 7, y + 7, col('#ffffff'));
      b.line(x + 7, y + 1, x + 1, y + 7, col('#ffffff'));
      return;
    }
    case 'corriente':
      for (let i = 0; i < 46 * f.f; i++) {
        const u = (f.t * 1.5 + azar(i)) % 1;
        const x = Math.round(f.x0 + u * (f.x1 - f.x0));
        const y = Math.round(f.floor - 2 - azar(i + 40) * 20 * (1 - u));
        b.rect(x, y, 5, 1, col(i % 3 ? '#2ce8f5' : '#ffffff'));
      }
      return;
    case 'hilos':
      for (const [dx, dy] of [
        [-6, -18],
        [0, -26],
        [6, -18],
      ] as const)
        for (let i = 0; i < 60 * f.va; i++) {
          const u = i / 60;
          const alto = Math.sin(Math.PI * u) * (22 + Math.sin(f.t * 6 + dx) * 2);
          dot(
            b,
            f.x0 + (f.x + dx - f.x0) * u,
            f.y0 + (f.feet + dy - f.y0) * u - alto,
            col((i + Math.floor(f.t * 20)) % 9 === 0 ? '#ffffff' : '#ff8ad8'),
          );
        }
      return;
    case 'barriga': {
      // Se le nota dentro: la silueta que patalea, solo sobre su cuerpo.
      const { spr, dentro } = f;
      const [ox, oy] = origin(spr);
      const x0 = Math.round(spr.x - 4);
      const y0 = Math.round(spr.feet - 38 + Math.sin(f.t * 9));
      for (let y = 4; y < dentro.h; y++)
        for (let x = 0; x < dentro.w; x++) {
          if (!(dentro.data[y * dentro.w + x]! >>> 24)) continue;
          const sx = x0 + x - ox;
          const sy = y0 + y - oy;
          if (sx < 0 || sy < 0 || sx >= spr.img.w || sy >= spr.img.h) continue;
          const c = spr.img.data[sy * spr.img.w + (spr.left ? spr.img.w - 1 - sx : sx)]!;
          if (c >>> 24) dot(b, x0 + x, y0 + y, col('#3e1a2e'));
        }
      return;
    }
    case 'baba': {
      if (f.u <= 0 || f.u >= 1) return;
      const { u } = f;
      for (let i = 0; i < 24; i++) {
        const x = f.x - f.dir * u * (20 + azar(i) * 50);
        const y = f.y + azar(i + 5) * 12 + u * u * 34 - Math.sin(Math.PI * u) * 8;
        b.rect(Math.round(x), Math.round(y), 2, 2, col(i % 3 ? '#63c74d' : '#a7f070'));
      }
      return;
    }
    case 'rajas':
      for (let r = 0; r < f.n; r++) {
        let x = Math.round(f.x) - 8 + r * 6;
        for (let i = 0; i < 26; i++) {
          dot(b, x, f.floor - 34 + i, col('#124e89'));
          x += azar(i + r * 31) > 0.5 ? 1 : -1;
        }
      }
      return;
    // El montón de tierra que corre por encima del que va por debajo, con su surco detrás.
    case 'monton': {
      const paso = Math.floor(f.t * 10);
      for (let i = 0; i < 20; i++) {
        const x = Math.round(f.x - 10 + i);
        const alto = Math.sqrt(Math.max(0, 1 - ((i - 10) / 10) ** 2)) * 5;
        const h = Math.round(alto + azar(i + paso) * 1.6);
        for (let y = 0; y < h; y++)
          dot(b, x, f.floor + 2 - y, col(y === h - 1 ? '#b86f50' : y > 1 ? '#733e39' : '#3e2731'));
      }
      for (let i = 0; i < 12; i++)
        dot(b, Math.round(f.x + f.dir * (13 + i * 3)), f.floor + 2 - (i % 2), col('#3e2731'));
      return;
    }
    case 'esquirlas': {
      if (f.u <= 0 || f.u >= 1) return;
      const { u } = f;
      for (let i = 0; i < 26; i++) {
        const g = azar(i) * Math.PI * 2;
        const x = Math.round(f.x + Math.cos(g) * u * 34);
        const y = Math.round(
          Math.min(f.floor - 16 + Math.sin(g) * u * 18 + u * u * 22, f.floor + 3),
        );
        b.rect(x, y, 2, 2, col(i % 3 ? '#8be9ff' : '#ffffff'));
      }
      return;
    }
    case 'barra': {
      const x = Math.round(f.x - f.w / 2);
      const y = Math.round(f.y);
      b.rect(x - 1, y - 1, f.w + 2, 4, col('#181425'));
      const lleno = f.va > 0 ? Math.max(1, Math.round(f.w * clamp01(f.va))) : 0;
      if (lleno) b.rect(x, y, lleno, 2, col(f.hex));
      return;
    }
  }
}
