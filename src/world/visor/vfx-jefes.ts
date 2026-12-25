/**
 * Los efectos de los jefes en el visor (encargo `arte-jefes-visor.md`, T3.4): el golpe de cada
 * movimiento (la ola negra y la mano de agua del Rey Ahogado, el coletazo y el veneno de la
 * sierpe, las brasas del jabalí, el Lamento y el rayo de la Reina, la escarcha, el granizo y la
 * ventisca de la dragona, la dentellada de la bestia), los comunes (furia, barrera, veneno), lo de
 * cada fase sin pose nueva, invocar (la columna violeta y lo que brota del agua o de la tierra), la
 * entrada (el rugido, sin pose) y el final del Rey (se hunde).
 *
 * Como `vfx.ts`: todo sale del tiempo y de una semilla, sin estado. Dos clases:
 * - los de un golpe llevan `a` (0–1, lo que lleva; fuera de ahí no se pintan);
 * - los que duran (una fase, la barrera puesta) llevan `t` (segundos) y `f` (fuerza, 0–1): al
 *   entrar en la fase, `f` = 1 un segundo y luego leve (~0,35) mientras siga.
 *
 * Al píxel del visor y sin transparencias (tramado Bayer). Lo que es materia (agua, polvo,
 * ceniza, piel) va con la luz de la escena (`drawJefeScene`); lo que brilla (brasas, magia,
 * hielo), por encima (`drawJefeGlow`).
 */
import { bayer, type PixelBuffer } from '../../art/pixel';
import type { Luz } from './luz';
import { pack, tintColor, unpack } from './luz';
import { hash, noise2 } from './tonos';
import {
  clamp01,
  col,
  dith,
  dot,
  eachEdge,
  eachSolid,
  origin,
  puff,
  solid,
  type Spr,
} from './vfx-util';

export type { Spr } from './vfx-util';

export type FxJefe =
  // ---- Los golpes (`a`, 0–1).
  /** Ola negra (Rey Ahogado): una ola de agua negra que corre de `x0` a `x1` y pasa por encima. */
  | { k: 'ola'; x0: number; x1: number; floor: number; a: number; seed: number; h?: number }
  /** Agarre (Rey Ahogado): una mano de agua negra sale del suelo y agarra al de `x`. */
  | { k: 'agarre'; x: number; floor: number; a: number; seed: number; dir?: number }
  /**
   * Veneno: un salivazo verde vuela en parábola desde la boca (`x0`, `y0`) hasta la cabeza del
   * blanco (`top`), salpica y salen burbujas unos segundos. Sin boca, la gota cae de arriba.
   */
  | {
      k: 'veneno';
      x: number;
      top: number;
      feet: number;
      a: number;
      seed: number;
      x0?: number;
      y0?: number;
    }
  /** Coletazo (barrido de la sierpe): un barrido a ras de suelo de `x0` a `x1`, con polvo. */
  | { k: 'coletazo'; x0: number; x1: number; floor: number; a: number; seed: number }
  /** Brasas que saltan de una zona (`x`, `y` arriba, `w` × `h`): del lomo o del suelo. */
  | {
      k: 'brasas';
      x: number;
      y: number;
      w: number;
      h: number;
      a: number;
      seed: number;
      n?: number;
    }
  /** Una nube de ceniza al pie (escarbar la ceniza), con brasas dentro. */
  | { k: 'ceniza'; x: number; floor: number; w: number; a: number; seed: number }
  /** Lamento (Reina): ondas violetas de su boca (`x`, `y`) hacia el grupo (`x1`). */
  | { k: 'lamento'; x: number; y: number; x1: number; floor: number; a: number; seed: number }
  /**
   * Escarcha sobre un héroe (el Lamento que hiela, el aliento helado): cuaja en sus hombros y sus
   * pies y se funde. Con `spr` sigue su silueta.
   */
  | {
      k: 'escarcha';
      x: number;
      feet: number;
      a: number;
      seed: number;
      spr?: Spr;
      /** `violeta`: la que deja el Lamento (si no, hielo). */
      tono?: 'violeta';
    }
  /** Rayo violeta del conjuro (de la mano, `x0`, `y0`, al blanco). */
  | { k: 'rayo'; x0: number; y0: number; x1: number; y1: number; a: number; seed: number }
  /** Granizo (dragona, fase 2): piedras de hielo que caen sobre la zona `x0`–`x1` y rebotan. */
  | { k: 'granizo'; x0: number; x1: number; floor: number; a: number; seed: number }
  /**
   * Lluvia de ceniza (Dragona y jabalí de ceniza): pavesas y ceniza que caen sobre la zona `x0`–`x1`
   * mientras dura (`t` segundos, `f` fuerza).
   */
  | { k: 'llueveceniza'; x0: number; x1: number; floor: number; t: number; f: number; seed: number }
  /** Dentellada (bestia): las fauces se cierran sobre el de (`x`, `y`). */
  | { k: 'mordisco'; x: number; y: number; dir: number; a: number }
  /** La barrera se rompe: trozos de la costra que saltan y caen (la caja del cuerpo). */
  | {
      k: 'rota';
      x: number;
      y: number;
      w: number;
      h: number;
      floor: number;
      a: number;
      seed: number;
      tono?: 'rojo';
    }
  /** Muda la piel (sierpe): trozos de piel que se sueltan y caen (de los colores de `cols`). */
  | {
      k: 'muda';
      x: number;
      y: number;
      w: number;
      h: number;
      floor: number;
      a: number;
      seed: number;
      cols: readonly number[];
      spr?: Spr;
    }
  /** Invocar: columna de luz violeta sobre `x` (de `top` al suelo) y chispas que suben. */
  | { k: 'invocar'; x: number; top: number; floor: number; a: number; seed: number }
  /** Lo que brota al salir uno nuevo: ondas en el agua o grietas en la tierra (violeta). */
  | { k: 'brota'; x: number; floor: number; a: number; seed: number; suelo: 'agua' | 'tierra' }
  /** El rugido de la entrada (sin pose): ondas de la boca (`x`, `y`) hacia `dir` y polvo. */
  | { k: 'rugido'; x: number; y: number; floor: number; dir: number; a: number; seed: number }
  /** El Rey se hunde (final): remolino, ondas y burbujas donde estaba (el dibujo, con `asoma`). */
  | { k: 'hunde'; x: number; floor: number; w: number; a: number; seed: number }
  // ---- Lo que dura (`t` segundos, `f` fuerza).
  /** Furia: vaho rojo que sube, el contorno que late y los ojos encendidos. */
  | { k: 'furia'; t: number; f: number; spr: Spr; seed: number }
  /** Barrera puesta: la piel endurecida (contorno azul y un brillo que la recorre). */
  | {
      k: 'barrera';
      t: number;
      f: number;
      spr: Spr;
      /** `rojo`: la sierpe, de fuego. */ tono?: 'rojo';
    }
  /** Brasas que suben del lomo (`x`, `y`, ancho `w`): el jabalí en su fase de ceniza. */
  | { k: 'ascuas'; x: number; y: number; w: number; t: number; f: number; seed: number }
  /** El agua burbujea en violeta alrededor de sus pies (Rey Ahogado, «llama a los del fondo»). */
  | { k: 'burbujeo'; x: number; floor: number; w: number; t: number; f: number; seed: number }
  /** Luz violeta que sube del suelo (Reina, «despierta la cripta»). */
  | { k: 'cripta'; x: number; floor: number; w: number; t: number; f: number; seed: number }
  /** Escarcha que se extiende por el suelo desde `x` (dragona): `a` lo extendida (se queda en 1). */
  | { k: 'helada'; x: number; floor: number; w: number; a: number; t: number; seed: number }
  /** Ventisca (dragona, fase 2): nieve que cruza todo el cuadro con el viento y rachas blancas. */
  | { k: 'ventisca'; t: number; f: number; dir: number; seed: number };

const KINDS = new Set<string>([
  'ola',
  'agarre',
  'veneno',
  'coletazo',
  'brasas',
  'ceniza',
  'lamento',
  'escarcha',
  'rayo',
  'granizo',
  'llueveceniza',
  'mordisco',
  'rota',
  'muda',
  'invocar',
  'brota',
  'rugido',
  'hunde',
  'furia',
  'barrera',
  'ascuas',
  'burbujeo',
  'cripta',
  'helada',
  'ventisca',
]);
/** Si un efecto es de los de los jefes. */
export const isJefe = (f: { k: string }): f is FxJefe => KINDS.has(f.k);

// ---------- Colores ----------

/** El agua negra del Rey (de lo hondo a lo claro) y su espuma. */
const NEGRA = ['#07090f', '#0e1522', '#18263a', '#26405a', '#3c6078'];
const ESPUMA = ['#6f909c', '#a9c6cc', '#dcecec', '#ffffff'];
const VERDE = ['#193c3e', '#265c42', '#3e8948', '#63c74d', '#a8e86a', '#e4ffb0'];
/** De lo más caliente a lo que se apaga. */
const BRASA = ['#ffffff', '#fff1a8', '#fee761', '#feae34', '#f77622', '#e43b44', '#a22633'];
const VIOLETA = ['#ffffff', '#f0dcff', '#d9a8ff', '#c27ce8', '#9a4fd0', '#6a2fa0', '#3e1a68'];
const HIELO = ['#ffffff', '#e8fbff', '#bdf4ff', '#8be9ff', '#5ab4e0', '#3a7ab8', '#2a4a80'];
/** La barrera de una bestia de fuego (la sierpe roja): costra al rojo. */
const ROJIZO = ['#ffffff', '#ffe6c8', '#ffb98a', '#ff8a4a', '#e8502e', '#a82a26', '#6a1620'];
const ROJO = ['#ffb0a0', '#f6757a', '#e43b44', '#a22633', '#6b1a26'];

const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const h3 = (s: number, i: number, j = 0) => hash(s * 7919 + i * 131 + j * 17);
const pick = (r: readonly string[], u: number) =>
  col(r[Math.max(0, Math.min(r.length - 1, Math.floor(u * r.length)))]!);

/**
 * Con la luz, pero a medias: lo que tiene que leerse de noche (la espuma, el agua negra contra el
 * suelo oscuro) no se apaga del todo.
 */
function half(c: number, l: Luz): number {
  const a = unpack(c);
  const b = unpack(tintColor(c, l));
  return pack([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
}

/** Lo que va con la escena (agua, polvo, ceniza, piel): debajo de la luz de las brasas. */
export function drawJefeScene(b: PixelBuffer, f: FxJefe, l: Luz): void {
  switch (f.k) {
    case 'ola':
      return ola(b, f, l);
    case 'agarre':
      return agarre(b, f, l);
    case 'coletazo':
      return coletazo(b, f, l);
    case 'ceniza':
      return ceniza(b, f, l);
    case 'muda':
      return muda(b, f, l);
    case 'hunde':
      return hunde(b, f, l);
    case 'granizo':
      return granizo(b, f, l);
    case 'llueveceniza':
      return llueveCeniza(b, f);
    case 'brota':
      if (f.suelo === 'tierra') return grietas(b, f, l);
      return;
    case 'rugido':
      return puff(b, f.x + f.dir * 22, f.floor, (f.a - 0.15) / 0.7, 16, l);
  }
}

/** Lo que brilla (brasas, magia, hielo, veneno, furia): por encima de la luz. */
export function drawJefeGlow(b: PixelBuffer, f: FxJefe, l: Luz): void {
  switch (f.k) {
    case 'veneno':
      return veneno(b, f);
    case 'brasas':
      return brasas(b, f);
    case 'ceniza': {
      const S = Math.max(0.6, f.w / 26);
      return brasas(b, { ...f, k: 'brasas', y: f.floor - 6 * S, h: 6 * S, n: Math.round(14 * S) });
    }
    case 'lamento':
      return lamento(b, f);
    case 'escarcha':
      return escarcha(b, f);
    case 'rayo':
      return rayo(b, f);
    case 'mordisco':
      return mordisco(b, f);
    case 'rota':
      return rota(b, f);
    case 'invocar':
      return invocar(b, f);
    case 'brota':
      if (f.suelo === 'agua') return ondas(b, f);
      return grietasLuz(b, f);
    case 'rugido':
      return rugido(b, f, l);
    case 'furia':
      return furia(b, f);
    case 'barrera':
      return barrera(b, f);
    case 'ascuas':
      return ascuas(b, f);
    case 'burbujeo':
      return burbujeo(b, f);
    case 'cripta':
      return cripta(b, f);
    case 'helada':
      return helada(b, f, l);
    case 'ventisca':
      return ventisca(b, f, l);
  }
}

// ---------- El Rey Ahogado ----------

/**
 * La ola negra: se levanta junto al Rey, corre por el suelo hacia el grupo con la cresta de
 * espuma rizada hacia delante (y el hueco debajo), rompe sobre ellos soltando rociones y se
 * deshace en espuma por el suelo.
 */
function ola(b: PixelBuffer, f: Extract<FxJefe, { k: 'ola' }>, l: Luz): void {
  const { x0, x1, floor, a, seed } = f;
  if (a < 0 || a >= 1) return;
  const H0 = f.h ?? 19;
  const dir = Math.sign(x1 - x0) || -1;
  const end = x1 + dir * 14;
  const u = clamp01((a - 0.06) / 0.58);
  const xf = Math.round(x0 + (end - x0) * (u * (0.75 + 0.25 * u)));
  const grow = smooth(0, 0.16, a);
  const fall = smooth(0.6, 0.84, a);
  const H = H0 * grow * (1 - fall * 0.85);
  const len = Math.min(Math.abs(xf - x0) + 8, 56);
  const water = NEGRA.map((c) => half(col(c), l));
  const foam = ESPUMA.map((c) => half(col(c), l));
  const flow = a * 70;
  const gone = smooth(0.84, 1, a);
  // La altura a `s` píxeles por detrás del frente: el frente casi en pared, el lomo y la cola.
  const height = (s: number) => {
    const env =
      s < 0
        ? 0
        : s < 3
          ? 0.55 + 0.15 * s
          : s < 14
            ? 1 - (s - 3) * 0.012
            : Math.max(0.1, 0.87 - (s - 14) / (len * 0.9));
    return H * env + Math.sin(s * 0.5 - a * 24) * 0.8 * grow;
  };
  const lip = fall < 0.5 && H > 6;
  for (let s = 0; s <= len; s++) {
    const X = xf - dir * s;
    const hgt = Math.max(0, height(s));
    // Debajo del rizo, el hueco: el frente empieza más abajo.
    const hollow = lip && s < 3 ? Math.round((3 - s) * 0.18 * H) : 0;
    const tail = s > len * 0.55 ? (s - len * 0.55) / (len * 0.45) : 0;
    for (let yy = 0; yy <= hgt; yy++) {
      const Y = floor - yy;
      if (yy > hgt - hollow - 1 && s < 3 && yy > 2) continue;
      if ((tail || gone) && bayer(X, Y) < Math.max(tail, gone)) continue;
      const r = hgt > 0 ? yy / hgt : 0;
      // Vetas de espuma que corren hacia atrás por el lomo, en diagonal.
      const vein = h3(seed, Math.floor((s + yy * 0.7 + flow) / 4), Math.floor(yy / 3)) < 0.14;
      let c: number;
      if (r > 0.9) c = foam[s < 6 ? 3 : 2]!;
      else if (r > 0.78) c = vein ? foam[2]! : foam[0]!;
      else if (vein && r > 0.25) c = foam[1]!;
      else c = water[Math.min(4, Math.floor(r * 3.2 + (s < 4 ? 1 : 0)))]!;
      dot(b, X, Y, c);
    }
    // Espuma que lame el suelo detrás.
    if (s > 2 && h3(seed, s, Math.floor(a * 9)) < 0.4)
      dith(b, X, floor + 1, foam[1]!, 1 - Math.max(tail, gone));
  }
  // El rizo de la cresta: se vuelca hacia delante y cae en gancho.
  if (lip) {
    const top = floor - Math.round(height(4));
    const curl: [number, number, number][] = [
      [-3, 0, 3],
      [-2, 0, 3],
      [-1, 0, 3],
      [0, 0, 3],
      [1, 1, 3],
      [2, 1, 2],
      [3, 2, 2],
      [3, 3, 1],
      [3, 4, 0],
      [2, 5, 0],
      [-2, -1, 2],
      [0, -1, 2],
      [1, 0, 2],
    ];
    for (const [dx, dy, c] of curl) dot(b, xf + dir * dx, top + dy, foam[c]!);
    for (const [dx, dy] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [-1, 1],
      [0, 2],
      [1, 3],
    ] as const)
      dot(b, xf + dir * dx, top + dy, water[dx < 1 ? 3 : 4]!);
  }
  // Rociones: gotas que saltan de la cresta hacia delante y caen.
  for (let i = 0; i < 22; i++) {
    const tb = 0.08 + h3(seed, i, 1) * 0.62;
    const tt = (a - tb) * 2.4;
    if (tt < 0 || tt > 1) continue;
    const ub = clamp01((tb - 0.06) / 0.58);
    const xb = x0 + (end - x0) * (ub * (0.75 + 0.25 * ub));
    const vx = dir * (8 + h3(seed, i, 2) * 24);
    const vy = -(10 + h3(seed, i, 3) * 18);
    const px = xb + vx * tt;
    const py = floor - H0 * 0.95 + vy * tt + 32 * tt * tt;
    if (py > floor + 1) continue;
    dot(b, px, py, foam[i % 3 === 0 ? 3 : 2]!);
    if (i % 2) dot(b, px - dir, py + 1, foam[0]!);
  }
  // Al romper: un manto de espuma por el suelo que se va borrando.
  if (fall > 0) {
    const lo = Math.min(x0, end);
    const hi = Math.max(x0, end);
    for (let X = lo; X <= hi; X++)
      for (let dy = 0; dy < 3; dy++) {
        if (h3(seed, X, dy + 5) > 0.55 - dy * 0.12) continue;
        dith(b, X, floor - 1 + dy, dy === 0 ? foam[2]! : foam[0]!, fall * (1 - gone));
      }
  }
}

/**
 * La mano de agua: el suelo se abre en ondas y sube por detrás del agarrado (del lado del Rey,
 * `dir`) un puño de agua negra que le cierra los dedos por delante, de la cintura al pecho (silueta
 * oscura con el canto de espuma, que se lea de noche); gotea mientras aprieta y, al soltar, se
 * hunde salpicando.
 */
function agarre(b: PixelBuffer, f: Extract<FxJefe, { k: 'agarre' }>, l: Luz): void {
  const { x, floor, a, seed } = f;
  if (a < 0 || a >= 1) return;
  const water = NEGRA.map((c) => half(col(c), l));
  const foam = ESPUMA.map((c) => half(col(c), l));
  // Las ondas de donde sale.
  if (a < 0.4) {
    const r = 3 + (a / 0.4) * 14;
    for (let k = 0; k < 30; k++) {
      const an = (k / 30) * Math.PI * 2;
      dith(b, x + Math.cos(an) * r, floor + 1 + Math.sin(an) * r * 0.25, foam[1]!, 1 - a / 0.4);
    }
  }
  const rise = smooth(0.06, 0.3, a);
  const drop = smooth(0.74, 0.9, a);
  const up = rise * (1 - drop);
  if (up <= 0.02) return splash(b, x, floor, a, seed, water, foam);
  // La forma: el puño de agua sale del suelo por detrás (del lado del Rey, `side`) y cierra los
  // dedos por delante del agarrado, de la cintura al pecho; el pulgar, por arriba.
  const shape = new Map<number, number>();
  const key = (X: number, Y: number) => Y * 4096 + X;
  const sink = Math.round((1 - rise) * 22 + drop * 22);
  const close = smooth(0.2, 0.42, a) * (1 - drop);
  const side = f.dir ?? 1;
  const fill = (X: number, Y: number, v: number) => {
    const yy = Y + sink;
    if (yy > floor) return;
    const k = key(Math.round(x + side * X), Math.round(yy));
    shape.set(k, Math.max(shape.get(k) ?? 0, v));
  };
  // La muñeca y la palma (detrás del agarrado).
  for (let Y = floor; Y >= floor - 19; Y--) {
    const d = floor - Y;
    const w0 = d < 6 ? 5 + Math.round(Math.sin(d * 1.3 + a * 14) * 0.6) : d < 9 ? 3 : 3;
    const w1 = d < 6 ? 11 : d < 9 ? 10 : 9;
    for (let X = w0; X <= w1; X++) fill(X, Y, d / 20);
  }
  // Cuatro dedos que cruzan por delante (el de en medio, el más largo) y se doblan en la yema.
  const FINGERS = [
    [floor - 17, 9],
    [floor - 13, 11],
    [floor - 9, 10],
    [floor - 6, 7],
  ] as const;
  FINGERS.forEach(([fy, len], i) => {
    const L = Math.round(len * close);
    for (let d = 0; d <= L; d++) {
      const X = 5 - d;
      const curl = d > len - 3 ? Math.round((d - (len - 3)) * 0.8) : 0;
      for (let t = 0; t < 3; t++) fill(X, fy + t + curl, 0.4 + i * 0.1);
    }
  });
  // El pulgar, por encima, hacia dentro.
  const T = Math.round(6 * close);
  for (let d = 0; d <= T; d++)
    for (let t = 0; t < 2; t++) fill(6 - d, floor - 20 - t + (d >> 1), 0.8);
  // Pintar: el cuerpo oscuro con vetas; el canto de arriba y el de la luz (izquierda), espuma a
  // trozos; el de la sombra, agua algo más clara para que se despegue de la noche.
  for (const [k, v] of shape) {
    const X = k % 4096;
    const Y = Math.floor(k / 4096);
    const top = !shape.has(key(X, Y - 1));
    const left = !shape.has(key(X - 1, Y));
    const right = !shape.has(key(X + 1, Y));
    const vein = h3(seed, Math.floor((Y + a * 40) / 2), X) < 0.1;
    let c: number;
    if (top) c = h3(seed, X, Y + 3) < 0.7 ? foam[2]! : foam[1]!;
    else if (left) c = h3(seed, X, Y + Math.floor(a * 8)) < 0.55 ? foam[1]! : water[4]!;
    else if (right) c = water[3]!;
    else c = vein ? water[4]! : water[Math.round(v * 2)]!;
    dot(b, X, Y, c);
  }
  // Gotea mientras aprieta.
  if (up > 0.85)
    for (let i = 0; i < 4; i++) {
      const p = (a * 3.4 + h3(seed, i)) % 1;
      const X = x + side * (2 - i * 2);
      dot(b, X, floor - 6 + p * 6, water[4]!);
    }
  if (drop > 0) splash(b, x, floor, a, seed, water, foam);
}

/** Al soltar, el agua se desploma salpicando. */
function splash(
  b: PixelBuffer,
  x: number,
  floor: number,
  a: number,
  seed: number,
  water: number[],
  foam: number[],
): void {
  for (let i = 0; i < 14; i++) {
    const tt = (a - 0.76) * 4.2;
    if (tt < 0 || tt > 1) continue;
    const vx = (h3(seed, i, 4) - 0.5) * 36;
    const vy = -(8 + h3(seed, i, 5) * 16);
    const py = floor - 8 + vy * tt + 36 * tt * tt;
    if (py <= floor) dot(b, x + vx * tt, py, i % 3 ? foam[1]! : water[4]!);
  }
}

// ---------- Veneno ----------

/**
 * Una gota verde cae sobre la cabeza y revienta en una nubecilla; luego, mientras dure, le suben
 * burbujas que revientan (el envenenado, unos segundos).
 */
function veneno(b: PixelBuffer, f: Extract<FxJefe, { k: 'veneno' }>): void {
  const { x, top, feet, a, seed } = f;
  if (a < 0 || a >= 1) return;
  // El salivazo: una bola verde en parábola desde la boca, con su rastro de gotas.
  if (f.x0 !== undefined && f.y0 !== undefined) {
    const x0 = f.x0;
    const y0 = f.y0;
    const peak = Math.min(y0, top) - 5 - Math.abs(x - x0) * 0.05;
    // Sube hasta la cima y baja a la cabeza (dos medias parábolas).
    const at = (u: number): [number, number] => {
      const px = x0 + (x - x0) * u;
      const py =
        u < 0.5
          ? y0 + (peak - y0) * (1 - (1 - 2 * u) ** 2)
          : peak + (top - peak) * (2 * u - 1) ** 2;
      return [px, py];
    };
    if (a < 0.14) {
      const u = a / 0.14;
      // El rastro: gotas que se quedan atrás y caen.
      for (let d = 1; d <= 7; d++) {
        const ud = u - d * 0.04;
        if (ud < 0) break;
        const [tx, ty] = at(ud);
        const drop = d * d * 0.12;
        dith(b, tx, ty + drop, col(VERDE[d < 3 ? 4 : 3]!), 1 - d * 0.11);
        if (d < 4) dith(b, tx + 1, ty + drop, col(VERDE[2]!), 0.8 - d * 0.2);
      }
      const [px, py] = at(u);
      for (const [dx, dy, c] of GLOB) dot(b, px + dx, py + dy, col(VERDE[c]!));
      // Babas que se sueltan de la boca al escupir.
      if (u < 0.35) dith(b, x0, y0 + 1 + u * 8, col(VERDE[3]!), 1 - u * 2);
    }
  } else if (a < 0.14) {
    const u = a / 0.14;
    const y = top - 16 + u * u * 15;
    for (let d = 1; d < 4; d++) dith(b, x, y - d * 2, col(VERDE[3]!), 0.6 - d * 0.15);
    dot(b, x, y, col(VERDE[5]!));
    dot(b, x + 1, y, col(VERDE[4]!));
    dot(b, x, y + 1, col(VERDE[3]!));
    dot(b, x + 1, y + 1, col(VERDE[2]!));
  }
  // Revienta: nubecilla verde alrededor de la cabeza y churretes por los lados.
  if (a >= 0.12 && a < 0.42) {
    const u = (a - 0.12) / 0.3;
    for (let k = 0; k < 7; k++) {
      const an = (k / 7) * Math.PI * 2 + seed;
      const r = 2 + u * 6;
      const cx = x + Math.cos(an) * r;
      const cy = top + 1 + Math.sin(an) * r * 0.6 - u * 3;
      const R = 1.6 * (1 - u * 0.4);
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++)
          if (dx * dx + dy * dy <= R * R)
            dith(b, cx + dx, cy + dy, col(VERDE[dx + dy < 0 ? 4 : 3]!), 1 - u);
    }
    for (const s of [-1, 1]) {
      const n = Math.round(u * 8);
      for (let d = 0; d < n; d++) dot(b, x + s * (3 + (d >> 2)), top + 2 + d, col(VERDE[2]!));
    }
  }
  // Las burbujas: nacen en el cuerpo, suben meciéndose y revientan.
  const H = feet - top;
  for (let i = 0; i < 12; i++) {
    const tb = 0.15 + h3(seed, i) * 0.72;
    const u = (a - tb) / 0.16;
    if (u < 0 || u >= 1) continue;
    const bx = x + (h3(seed, i, 1) - 0.5) * 12 + Math.sin(u * 7 + i) * 1.2;
    const by = top + H * (0.25 + h3(seed, i, 2) * 0.5) - u * 12;
    if (u < 0.8) {
      const big = i % 3 === 0;
      if (big) {
        dot(b, bx - 1, by, col(VERDE[3]!));
        dot(b, bx + 1, by, col(VERDE[3]!));
        dot(b, bx, by - 1, col(VERDE[4]!));
        dot(b, bx, by + 1, col(VERDE[2]!));
        dot(b, bx - 1, by - 1, col(VERDE[5]!));
      } else {
        dot(b, bx, by, col(VERDE[4]!));
        dot(b, bx, by - 1, col(VERDE[5]!));
      }
    } else for (const [dx, dy] of DIAG) dot(b, bx + dx * 2, by + dy * 2, col(VERDE[3]!));
  }
}
/** El salivazo: una bola de 5 × 4 con su brillo arriba y su canto oscuro abajo. */
const GLOB: [number, number, number][] = [
  [-1, -2, 3],
  [0, -2, 4],
  [1, -2, 3],
  [-2, -1, 2],
  [-1, -1, 4],
  [0, -1, 5],
  [1, -1, 4],
  [2, -1, 2],
  [-2, 0, 1],
  [-1, 0, 3],
  [0, 0, 4],
  [1, 0, 3],
  [2, 0, 1],
  [-1, 1, 1],
  [0, 1, 2],
  [1, 1, 1],
];
const DIAG = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

// ---------- La sierpe ----------

/** El coletazo: un barrido a ras de suelo, con su estela, el polvo que levanta y piedrecillas. */
function coletazo(b: PixelBuffer, f: Extract<FxJefe, { k: 'coletazo' }>, l: Luz): void {
  const { x0, x1, floor, a, seed } = f;
  if (a < 0 || a >= 1) return;
  const dir = Math.sign(x1 - x0) || -1;
  const end = x1 + dir * 10;
  const u = 1 - (1 - clamp01(a / 0.5)) ** 2;
  const xf = x0 + (end - x0) * u;
  // La estela: rayas a ras de suelo, más largas abajo, que se quedan atrás y se borran.
  const fade = smooth(0.45, 0.8, a);
  for (let r = 0; r < 6; r++) {
    const y = floor - 2 - r;
    const len = Math.round((22 - r * 3) * (0.4 + u * 0.6));
    const lag = r * r * 0.4;
    for (let d = 0; d < len; d++) {
      const X = Math.round(xf - dir * (d + lag));
      if ((X - x0) * dir < 0) break;
      const v = d / len;
      if (v > 0.55 && (X + y) % 2) continue;
      if (fade && bayer(X, y) < fade + v * 0.3) continue;
      dot(b, X, y, col(v < 0.25 && r < 3 ? '#ffffff' : v < 0.6 ? '#c0cbdc' : '#8b9bb4'));
    }
  }
  // Polvo a su paso.
  for (let k = 0; k <= 4; k++) {
    const tk = (k / 4) * 0.42;
    puff(b, x0 + ((end - x0) * k) / 4, floor, (a - tk) / 0.5, 7 + k, l);
  }
  // Piedrecillas que salen despedidas por delante.
  for (let i = 0; i < 8; i++) {
    const tb = h3(seed, i) * 0.4;
    const tt = (a - tb) * 2.5;
    if (tt < 0 || tt > 1) continue;
    const xb = x0 + (end - x0) * (tb / 0.5);
    const px = xb + dir * (8 + h3(seed, i, 1) * 18) * tt;
    const py = floor - 1 - (10 + h3(seed, i, 2) * 10) * tt + 26 * tt * tt;
    if (py <= floor + 1) dot(b, px, py, tintColor(col(i % 2 ? '#7a5a45' : '#566078'), l));
  }
}

/** Muda la piel: trozos de piel que se sueltan del cuerpo y caen dando vueltas. */
function muda(b: PixelBuffer, f: Extract<FxJefe, { k: 'muda' }>, l: Luz): void {
  const { x, y, w, h, floor, a, seed, cols } = f;
  if (a < 0 || a >= 1) return;
  for (let i = 0; i < 22; i++) {
    const tb = h3(seed, i) * 0.45;
    const tt = (a - tb) / 0.55;
    if (tt < 0) continue;
    const bx = x + (h3(seed, i, 1) - 0.5) * w;
    const by = y + h3(seed, i, 2) * h * 0.8;
    // Cae despacio, meciéndose (una hoja), hasta el suelo.
    const fallT = Math.min(tt, 1);
    let py = by + fallT * fallT * (floor - by + 2) * 1.1;
    const px = bx + Math.sin(fallT * 9 + i) * 3 + (h3(seed, i, 3) - 0.5) * 8 * fallT;
    const land = py >= floor;
    if (land) py = floor - (i % 3);
    if (land && bayer(Math.round(px), i) < smooth(0.75, 1, a)) continue;
    // La piel vieja, seca: más pálida que la de debajo, con el canto claro.
    const base = unpack(cols[i % cols.length]!);
    const dry = tintColor(pack([base[0] * 0.5 + 110, base[1] * 0.5 + 96, base[2] * 0.5 + 84]), l);
    const dark = tintColor(cols[i % cols.length]!, l);
    const edge = tintColor(col('#e8dcc8'), l);
    // De canto o de plano, según gira.
    const flat = land || Math.floor(fallT * 10 + i) % 3 !== 0;
    if (flat) {
      dot(b, px - 1, py, dark);
      dot(b, px, py, dry);
      dot(b, px + 1, py, dry);
      dot(b, px, py - 1, edge);
      if (i % 2) dot(b, px + 1, py - 1, edge);
    } else {
      dot(b, px, py - 1, edge);
      dot(b, px, py, dry);
      dot(b, px, py + 1, dark);
    }
  }
}

// ---------- El jabalí de ceniza ----------

/** Brasas que saltan de una zona (el lomo, el suelo que pisa), caen y se apagan. */
function brasas(b: PixelBuffer, f: Extract<FxJefe, { k: 'brasas' }>): void {
  const { x, y, w, h, a, seed } = f;
  if (a < 0 || a >= 1) return;
  const n = f.n ?? 18;
  for (let i = 0; i < n; i++) {
    const tb = h3(seed, i) * 0.4;
    const tt = (a - tb) / 0.6;
    if (tt < 0 || tt >= 1) continue;
    const bx = x + (h3(seed, i, 1) - 0.5) * w;
    const by = y + h3(seed, i, 2) * h;
    const vx = (h3(seed, i, 3) - 0.5) * 34;
    const vy = -(14 + h3(seed, i, 4) * 26);
    const s = tt * 0.9;
    const px = bx + vx * s;
    const py = by + vy * s + 42 * s * s;
    // Titilan.
    if (h3(seed, i, Math.floor(a * 40)) < 0.12) continue;
    const c = pick(BRASA, 0.12 + tt * 0.9);
    dot(b, px, py, c);
    if (i % 3 === 0 && tt < 0.5) dot(b, px, py + 1, pick(BRASA, 0.4 + tt));
  }
}

/** Ascuas que suben del lomo despacio, meciéndose (dura toda la fase). */
function ascuas(b: PixelBuffer, f: Extract<FxJefe, { k: 'ascuas' }>): void {
  const { x, y, w, t, seed } = f;
  const n = Math.round(4 + 10 * f.f);
  for (let i = 0; i < n; i++) {
    const per = 0.9 + h3(seed, i) * 0.8;
    const u = (t / per + h3(seed, i, 1)) % 1;
    const bx = x + (h3(seed, i, 2) - 0.5) * w;
    const px = bx + Math.sin(u * 6 + i) * 1.5 + u * 3 * Math.sign(h3(seed, i, 3) - 0.5);
    const py = y - u * (10 + h3(seed, i, 4) * 8);
    if (h3(seed, i, Math.floor(t * 12)) < 0.15) continue;
    dot(b, px, py, pick(BRASA, 0.2 + u * 0.8));
  }
}

/**
 * La nube de ceniza al escarbar: bolas grises que salen del suelo a los lados, se hinchan, suben
 * (las de en medio, más) y se deshacen en tramado; oscuras abajo y claras arriba.
 */
function ceniza(b: PixelBuffer, f: Extract<FxJefe, { k: 'ceniza' }>, l: Luz): void {
  const { x, floor, w, a, seed } = f;
  if (a < 0 || a >= 1) return;
  const ash = ['#3a3a42', '#55555e', '#7a7a84', '#a2a2aa', '#c4c4ca'].map((c) =>
    tintColor(col(c), l),
  );
  const ease = 1 - (1 - a) ** 2.2;
  // Más ancha, más alta y con más bolas (medida: 26 px).
  const S = Math.max(0.6, w / 26);
  const n = Math.round(16 * S);
  for (let i = 0; i < n; i++) {
    const side = (h3(seed, i) - 0.5) * 2;
    const tb = h3(seed, i, 1) * 0.2;
    const u = clamp01((a - tb) / (1 - tb));
    const e2 = 1 - (1 - u) ** 2;
    const cx = x + side * w * (0.2 + 0.8 * e2) * (0.6 + h3(seed, i, 2) * 0.4);
    const cy = floor - 2 - e2 * S * (6 + (1 - Math.abs(side)) * 22 * (0.6 + h3(seed, i, 3) * 0.6));
    const r = (2 + h3(seed, i, 4) * 3) * (0.6 + e2 * 0.9) * Math.sqrt(S);
    const R = Math.ceil(r);
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -R; dx <= R; dx++) {
        const d2 = (dx * dx + dy * dy) / (r * r);
        if (d2 > 1) continue;
        const X = Math.round(cx + dx);
        const Y = Math.round(cy + dy);
        if (Y > floor) continue;
        if (bayer(X, Y) < smooth(0.45, 1, ease) + d2 * 0.35 - 0.1) continue;
        // La luz de arriba: claro arriba a la izquierda, oscuro abajo.
        const lit = clamp01(0.55 - dy / (2 * r) - dx / (4 * r) + (1 - d2) * 0.2);
        dot(b, X, Y, ash[Math.min(4, Math.floor(lit * 4.9))]!);
      }
  }
}

// ---------- La Reina ----------

/** El Lamento: ondas violetas que salen de su boca y barren el grupo, con su eco en el suelo. */
function lamento(b: PixelBuffer, f: Extract<FxJefe, { k: 'lamento' }>): void {
  const { x, y, x1, floor, a } = f;
  if (a < 0 || a >= 1) return;
  const dir = Math.sign(x1 - x) || -1;
  const R = Math.abs(x1 - x) + 30;
  for (let k = 0; k < 4; k++) {
    const u = (a - k * 0.13) / 0.62;
    if (u < 0 || u >= 1) continue;
    const r = 3 + u * R;
    // Ondas de unos 24 px de alto: abiertas cerca de la boca, casi rectas lejos.
    const spread = Math.min(0.95, 12 / r);
    const steps = Math.ceil(r * spread * 2.2);
    for (let s = 0; s <= steps; s++) {
      const an = -spread + (2 * spread * s) / steps;
      const rr = r + Math.sin(an * 7 + a * 24 + k) * 1.1;
      const X = x + dir * Math.cos(an) * rr;
      // Baja de la boca a la altura del pecho del grupo según se aleja.
      const Y = y + (floor - 12 - y) * Math.min(1, u * 1.6) + Math.sin(an) * rr * 0.9;
      if (Y > floor) continue;
      const fade = u > 0.6 ? (u - 0.6) / 0.4 : 0;
      if (fade && bayer(Math.round(X), Math.round(Y)) < fade) continue;
      // Tres de grueso: el frente claro, el cuerpo y la cola oscura (que se ve en movimiento).
      dot(b, X, Y, pick(VIOLETA, 0.12 + u * 0.5));
      dot(b, X - dir, Y, pick(VIOLETA, 0.4 + u * 0.4));
      if ((Math.round(X) + Math.round(Y)) % 2 === 0) dot(b, X - 2 * dir, Y, col(VIOLETA[5]!));
    }
    // El eco en el suelo: un arco aplastado.
    for (let s = 0; s < r * 0.8; s += 2) {
      const an = -1 + (2 * s) / (r * 0.8);
      dith(
        b,
        x + dir * Math.cos(an) * r,
        floor + 1 + Math.sin(an) * 2,
        col(VIOLETA[4]!),
        0.7 - u * 0.6,
      );
    }
  }
  // La boca, que brilla mientras gime.
  if (a < 0.7) {
    dot(b, x, y, col(VIOLETA[1]!));
    for (const [dx, dy] of DIAG) dith(b, x + dx, y + dy, col(VIOLETA[3]!), 0.8);
  }
}

/**
 * Escarcha sobre un héroe: con su silueta (`spr`), cuaja en lo de arriba (hombros, cabeza, arma) y
 * en las piernas; a sus pies, una mancha de hielo con agujas. Brilla a ratos y se funde goteando.
 */
function escarcha(b: PixelBuffer, f: Extract<FxJefe, { k: 'escarcha' }>): void {
  const P = f.tono === 'violeta' ? VIOLETA : HIELO;
  const { x, feet, a, seed, spr } = f;
  if (a < 0 || a >= 1) return;
  const g = smooth(0, 0.25, a);
  const melt = smooth(0.7, 1, a);
  const k = g * (1 - melt);
  if (spr) {
    const hgt = spr.img.h;
    eachSolid(spr, (X, Y, u, v) => {
      const top = !solid(spr, u, v - 1);
      const low = v > hgt * 0.72;
      if (top) {
        if (h3(seed, X, Y) < k * 1.1) dot(b, X, Y, col(P[h3(seed, X, Y + 1) < 0.4 ? 0 : 2]!));
      } else if (low && h3(seed, X * 3, Y) < k * 0.4)
        dot(b, X, Y, col(P[h3(seed, X, Y) < 0.5 ? 2 : 3]!));
    });
    // Agujas que cuelgan de lo de arriba.
    eachEdge(spr, (X, Y, up) => {
      if (!up && h3(seed, X, Y + 7) < k * 0.22) dot(b, X, Y, col(P[4]!));
    });
  }
  // La mancha de hielo a los pies, con agujas.
  for (let dx = -8; dx <= 8; dx++) {
    const r = Math.abs(dx) / 8;
    if (r > g) continue;
    for (let dy = 0; dy < 3; dy++)
      if (h3(seed, dx, dy + 3) < (1 - r) * k * 1.3)
        dot(b, x + dx, feet + dy - 1, col(P[dy === 0 ? 1 : 3]!));
    if (h3(seed, dx, 9) < 0.18 * k) {
      const hh = 1 + Math.round(h3(seed, dx, 10) * 3 * k);
      for (let d = 1; d <= hh; d++) dot(b, x + dx, feet - 1 - d, col(P[d === hh ? 0 : 2]!));
    }
  }
  // Destellos.
  for (let i = 0; i < 3; i++) {
    const p = (a * 4 + h3(seed, i, 11)) % 1;
    if (p > 0.25 || k < 0.4) continue;
    const sx = x + (h3(seed, i, 12) - 0.5) * 12;
    const sy = feet - 4 - h3(seed, i, 13) * 18;
    dot(b, sx, sy, col(P[0]!));
    if (p < 0.12) for (const [dx, dy] of CROSS) dot(b, sx + dx, sy + dy, col(P[2]!));
  }
  // Se funde: gotas que caen.
  if (melt > 0)
    for (let i = 0; i < 5; i++) {
      const p = (a * 6 + h3(seed, i, 14)) % 1;
      dot(b, x + (h3(seed, i, 15) - 0.5) * 10, feet - 14 + p * 14, col(P[4]!));
    }
}
const CROSS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/**
 * El rayo del conjuro: un chorro violeta en zigzag de la mano al blanco (blanco por dentro, que
 * se rehace a tirones), con dos ramas y un estallido donde pega.
 */
function rayo(b: PixelBuffer, f: Extract<FxJefe, { k: 'rayo' }>): void {
  const { x0, y0, x1, y1, a, seed } = f;
  if (a < 0 || a >= 1) return;
  const reach = smooth(0, 0.14, a);
  const fade = smooth(0.6, 0.95, a);
  const L = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(3, Math.ceil(L / 5));
  const roll = Math.floor(a * 16);
  const nx = -(y1 - y0) / L;
  const ny = (x1 - x0) / L;
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const j = i === 0 || i === n ? 0 : (h3(seed, i, roll) - 0.5) * 7;
    pts.push([x0 + (x1 - x0) * t + nx * j, y0 + (y1 - y0) * t + ny * j]);
  }
  const upto = reach * n;
  const seg = (ax: number, ay: number, bx: number, by: number, c: number, glow: boolean) => {
    const m = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
    for (let s = 0; s <= m; s++) {
      const X = ax + ((bx - ax) * s) / m;
      const Y = ay + ((by - ay) * s) / m;
      if (fade && bayer(Math.round(X), Math.round(Y)) < fade) continue;
      if (glow) {
        dith(b, X, Y - 1, col(VIOLETA[3]!), 0.9);
        dith(b, X, Y + 1, col(VIOLETA[4]!), 0.9);
      } else dot(b, X, Y, c);
    }
  };
  for (const glow of [true, false])
    for (let i = 0; i < n && i < upto; i++) {
      const [ax, ay] = pts[i]!;
      const [bx, by] = pts[i + 1]!;
      seg(ax, ay, bx, by, col(i % 3 === 1 ? VIOLETA[1]! : VIOLETA[0]!), glow);
    }
  // Dos ramas cortas.
  if (reach >= 1)
    for (const i of [Math.floor(n * 0.35), Math.floor(n * 0.65)]) {
      const [ax, ay] = pts[i]!;
      const s = h3(seed, i, roll + 3) < 0.5 ? -1 : 1;
      seg(ax, ay, ax + (x1 - x0) / n, ay + s * 5, col(VIOLETA[3]!), false);
    }
  // Donde pega: estallido violeta.
  if (reach >= 1 && a < 0.85) {
    const u = (a - 0.14) / 0.7;
    for (let k = 0; k < 8; k++) {
      const an = (k / 8) * Math.PI * 2 + u;
      const r = 2 + u * 7;
      dot(b, x1 + Math.cos(an) * r, y1 + Math.sin(an) * r, pick(VIOLETA, 0.2 + u * 0.7));
    }
    dot(b, x1, y1, col(VIOLETA[0]!));
  }
  // La mano que lo echa.
  if (a < 0.7) {
    dot(b, x0, y0, col(VIOLETA[0]!));
    for (const [dx, dy] of CROSS) dot(b, x0 + dx, y0 + dy, col(VIOLETA[2]!));
  }
}

/** La ceniza y las pavesas que caen meciéndose sobre la zona, con brasas donde llegan al suelo. */
function llueveCeniza(b: PixelBuffer, f: Extract<FxJefe, { k: 'llueveceniza' }>): void {
  const { x0, x1, floor, t, seed } = f;
  if (f.f <= 0) return;
  const lo = Math.min(x0, x1);
  const w = Math.abs(x1 - x0);
  const c = ['#fee761', '#f77622', '#8b9bb4', '#5a6988'].map((h) => col(h));
  const sombra = col('#a22633');
  const n = Math.round(w * 1.9 * f.f);
  for (let i = 0; i < n; i++) {
    const v = h3(seed, i);
    const u = (t * (0.55 + v * 0.5) + v * 7) % 1;
    const x = lo + h3(seed, i, 1) * w - u * 5 + Math.sin(u * 9 + i) * 1.5;
    const y = floor - 84 + u * 88;
    dot(b, x, y, c[i % 4]!);
    if (i % 3) dot(b, x + 1, y, c[i % 4]!);
    if (i % 4 === 1) dot(b, x, y - 1, sombra);
  }
}

// ---------- La dragona de la Corona Blanca ----------

/**
 * Granizo: piedras de hielo que caen sesgadas por el viento sobre la zona, pegan, rebotan una vez
 * y se rompen en esquirlas; quedan unas motas blancas en el suelo que se funden.
 */
function granizo(b: PixelBuffer, f: Extract<FxJefe, { k: 'granizo' }>, l: Luz): void {
  const { x0, x1, floor, a, seed } = f;
  if (a < 0 || a >= 1) return;
  const ice = HIELO.map((c) => half(col(c), l));
  const lo = Math.min(x0, x1);
  const hi = Math.max(x0, x1);
  const top = 0;
  const N = 40;
  for (let i = 0; i < N; i++) {
    const tb = h3(seed, i) * 0.62;
    const lx = lo + h3(seed, i, 1) * (hi - lo);
    const ly = floor - 2 + Math.round(h3(seed, i, 2) * 5);
    const fd = 0.16;
    const tt = (a - tb) / fd;
    if (tt < 0) continue;
    if (tt < 1) {
      // Cayendo, sesgada (viene de arriba a la derecha).
      const py = top + (ly - top) * tt;
      const px = lx + (ly - py) * 0.3;
      // Su sombra en el suelo, que crece al llegar (para que se lea sobre la nieve, de día).
      for (let d = -1; d <= 1; d++) dith(b, lx + d, ly + 1, ice[6]!, tt * (d ? 0.5 : 0.9));
      // Una piedra de 3 × 3 con su canto oscuro abajo y su brillo arriba.
      for (const [dx, dy, c] of STONE) dot(b, px + dx, py + dy, ice[c]!);
      dot(b, px - 1, py + 2, ice[6]!);
      dot(b, px + 1, py + 2, ice[6]!);
      for (let d = 2; d < 8; d++) dith(b, px + d * 0.3, py - d - 1, ice[1]!, 0.8 - d * 0.1);
      continue;
    }
    const s = (a - tb - fd) / 0.2;
    if (s < 1) {
      // El rebote y las esquirlas.
      const bh = Math.sin(Math.min(1, s * 1.6) * Math.PI) * 3;
      const bx = lx - s * 3;
      if (s < 0.6) {
        dot(b, bx, ly - bh - 1, ice[1]!);
        dot(b, bx + 1, ly - bh - 1, ice[3]!);
      }
      for (let k = 0; k < 4; k++) {
        const an = -Math.PI * (0.15 + 0.7 * (k / 3));
        const r = 1 + s * 5;
        dith(b, lx + Math.cos(an) * r, ly + Math.sin(an) * r * 0.7, ice[k % 2 ? 0 : 2]!, 1 - s);
      }
      if (s < 0.25) for (const [dx, dy] of CROSS) dot(b, lx + dx, ly + dy, ice[0]!);
    }
    // La mota que queda en el suelo.
    if (bayer(Math.round(lx), i) >= smooth(0.82, 1, a)) dot(b, lx - 2, ly, ice[2]!);
  }
}

const STONE: [number, number, number][] = [
  [0, -1, 0],
  [-1, 0, 1],
  [0, 0, 0],
  [1, 0, 2],
  [-1, 1, 3],
  [0, 1, 4],
  [1, 1, 5],
  [0, 2, 6],
];

/**
 * Ventisca: la nieve cruza todo el cuadro con el viento (copos que son rayas, tres velocidades) y
 * pasan rachas blancas que lo velan a tramos. Con `f` 1 al entrar en la fase; leve mientras siga.
 */
function ventisca(b: PixelBuffer, f: Extract<FxJefe, { k: 'ventisca' }>, l: Luz): void {
  const { t, dir, seed } = f;
  const k = clamp01(f.f);
  if (k <= 0) return;
  const W = b.w;
  const H = b.h;
  const snow = HIELO.map((c) => half(col(c), l));
  // Las rachas: nieve en polvo que corre con el viento a bandas (motas sueltas que cambian a
  // cada momento: un velo que se mueve, no una rejilla).
  const tick = Math.floor(t * 14);
  for (let Y = 0; Y < H; Y++) {
    const row = Y >> 1;
    for (let X = 0; X < W; X++) {
      const n = noise2((X - dir * t * 80) / 54, Y / 16 + t * 0.2, seed, 1 << 20);
      const v = smooth(0.5, 0.95, n) * k * 0.3;
      if (v <= 0) continue;
      // Rayitas de dos: la mota y su estela.
      const h = hash(((X + dir * tick * 3) >> 1) * 7919 + row * 131 + tick * 17 + seed);
      if (h < v) b.data[Y * W + X] = snow[h < v * 0.3 ? 1 : 2]!;
    }
  }
  // Los copos: rayas cortas sesgadas hacia abajo, a tres velocidades.
  const n = Math.round(60 + 160 * k);
  for (let i = 0; i < n; i++) {
    const layer = i % 3;
    const v = [90, 140, 210][layer]!;
    const L = [2, 4, 7][layer]!;
    const span = W + 40;
    const X0 = ((((h3(seed, i) * span + dir * t * v) % span) + span) % span) - 20;
    const Y0 = h3(seed, i, 1) * (H + 20) - 10 + Math.sin(t * 2 + i) * 2 + ((t * v * 0.18) % 8);
    for (let d = 0; d < L; d++) {
      const X = X0 - dir * d;
      const Y = Y0 - d * 0.22;
      if (d > L / 2 && (Math.round(X) + Math.round(Y)) % 2) continue;
      dot(b, X, Y, snow[d === 0 ? 0 : layer === 2 ? 1 : 2]!);
    }
    if (layer === 2) dot(b, X0, Y0 + 1, snow[1]!);
  }
}

/** Escarcha que se extiende por el suelo desde la dragona: helechos de hielo y destellos. */
function helada(b: PixelBuffer, f: Extract<FxJefe, { k: 'helada' }>, l: Luz): void {
  const { x, floor, w, a, t, seed } = f;
  if (a <= 0) return;
  const r = w * smooth(0, 1, Math.min(1, a));
  const ice = HIELO.map((c) => half(col(c), l));
  for (let Y = floor - 2; Y <= floor + 6; Y++) {
    // El suelo se ve en perspectiva: lo de delante, más ancho.
    const rr = r * (0.75 + (Y - floor + 2) * 0.05);
    for (let X = Math.floor(x - rr); X <= x + rr; X++) {
      const d = Math.abs(X - x) / Math.max(1, rr);
      const n = noise2(X / 3, Y / 1.5, seed) * 0.6 + hash(X * 31 + Y * 7 + seed) * 0.4;
      const edge = d > 0.82;
      if (n < 0.38 + d * 0.32) continue;
      const c = edge && n > 0.6 ? ice[0]! : n > 0.72 ? ice[1]! : n > 0.55 ? ice[2]! : ice[4]!;
      dot(b, X, Y, c);
    }
  }
  // Destellos que van y vienen.
  for (let i = 0; i < 6; i++) {
    const p = (t * 0.9 + h3(seed, i, 3)) % 1;
    if (p > 0.18) continue;
    const sx = x + (h3(seed, i, 4) - 0.5) * 2 * r;
    const sy = floor + Math.round(h3(seed, i, 5) * 6) - 1;
    dot(b, sx, sy, ice[0]!);
    if (p < 0.08) for (const [dx, dy] of CROSS) dot(b, sx + dx, sy + dy, ice[1]!);
  }
}

// ---------- La bestia ----------

/** La dentellada: dos filas de colmillos que se cierran de golpe sobre el mordido. */
function mordisco(b: PixelBuffer, f: Extract<FxJefe, { k: 'mordisco' }>): void {
  const { x, y, dir, a } = f;
  if (a < 0 || a >= 1) return;
  const close = smooth(0, 0.3, a);
  const fade = smooth(0.55, 0.9, a);
  const gap = Math.round(8 * (1 - close));
  const W = col('#ffffff');
  const S = col('#c0cbdc');
  const D = col('#8b9bb4');
  for (const s of [-1, 1]) {
    // La mandíbula, un arco; los colmillos, de 3 de largo, apuntando a la otra.
    const base = y + s * (gap + 4);
    for (let i = -3; i <= 3; i++) {
      const X = x + i * 2 + (s > 0 ? 1 : 0);
      const Y = base - s * Math.round((i * i) / 5);
      if (fade && bayer(X, Y) < fade) continue;
      dot(b, X, Y, S);
      if (i % 2 === 0) {
        dot(b, X, Y - s, W);
        dot(b, X, Y - s * 2, W);
        if (Math.abs(i) < 3) dot(b, X, Y - s * 3, W);
        dot(b, X + 1, Y - s, D);
      }
    }
  }
  // El chasquido: rayas cortas al cerrarse.
  if (a > 0.28 && a < 0.5) {
    for (const [dx, dy] of DIAG) {
      dot(b, x + dx * 6, y + dy * 3, W);
      dot(b, x + dx * 7, y + dy * 4, S);
    }
    dot(b, x - dir * 9, y, W);
    dot(b, x - dir * 10, y, S);
  }
}

// ---------- Comunes: furia y barrera ----------

/**
 * Los ojos de un muñeco: los píxeles cálidos y claros de la cabeza (lo de delante y arriba). Los
 * calcados llevan un píxel amarillo, ámbar o rojo por ojo.
 */
const eyesCache = new WeakMap<PixelBuffer, [number, number][]>();
function eyesOf(img: PixelBuffer): [number, number][] {
  const hit = eyesCache.get(img);
  if (hit) return hit;
  const out: [number, number][] = [];
  // Miran a la derecha en el dibujo: la cabeza, delante y arriba.
  for (let v = 0; v < img.h * 0.6; v++)
    for (let u = Math.floor(img.w * 0.55); u < img.w; u++) {
      const c = img.data[v * img.w + u]!;
      if (!(c >>> 24)) continue;
      const [r, g, bl] = unpack(c);
      if (r > 170 && g > 90 && bl < 110 && r - bl > 110) out.push([u, v]);
    }
  const eyes = out.length <= 6 ? out : [];
  eyesCache.set(img, eyes);
  return eyes;
}

/**
 * Furia: el contorno que late en rojo (sólido al entrar, a puntos luego), vaho rojo que sube del
 * lomo y los ojos encendidos.
 */
function furia(b: PixelBuffer, f: Extract<FxJefe, { k: 'furia' }>): void {
  const { t, spr, seed } = f;
  const k = clamp01(f.f);
  if (k <= 0) return;
  const beat = 0.5 + 0.5 * Math.sin(t * 9);
  const lvl = k * (0.45 + 0.55 * beat);
  eachEdge(spr, (X, Y) => dith(b, X, Y, col(lvl > 0.55 ? ROJO[2]! : ROJO[3]!), lvl * 1.15));
  // El vaho: bocanadas rojas que suben de lo alto del cuerpo.
  const [ox, oy] = origin(spr);
  const n = Math.round(3 + 7 * k);
  for (let i = 0; i < n; i++) {
    const per = 0.8 + h3(seed, i) * 0.6;
    const u = (t / per + h3(seed, i, 1)) % 1;
    const bx = ox + spr.img.w * (0.2 + 0.6 * h3(seed, i, 2));
    // Lo alto del cuerpo en esa columna.
    let top = 0;
    const cu = Math.round(bx - ox);
    while (top < spr.img.h && !solid(spr, cu, top)) top++;
    const by = oy + Math.min(top, spr.img.h - 1);
    const px = bx + Math.sin(u * 5 + i) * 1.5;
    const py = by - 1 - u * 11;
    const fade = u * 0.9 + (1 - k) * 0.3;
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, -1],
      [1, -1],
    ] as const)
      if (bayer(Math.round(px + dx), Math.round(py + dy)) >= fade)
        dot(b, px + dx, py + dy, col(u < 0.4 ? ROJO[1]! : ROJO[3]!));
  }
  // Los ojos, encendidos (con un brillo en cruz cuando late fuerte).
  for (const [u, v] of eyesOf(spr.img)) {
    const X = spr.left ? ox + (spr.img.w - 1 - u) : ox + u;
    const Y = oy + v;
    dot(b, X, Y, col(ROJO[0]!));
    if (lvl > 0.5) for (const [dx, dy] of CROSS) dith(b, X + dx, Y + dy, col(ROJO[2]!), lvl);
  }
}

/**
 * La barrera: la piel endurecida. Contorno azul que corre (hormigas), una veta de luz que recorre
 * el cuerpo en diagonal cada poco y unas escamas claras sueltas.
 */
function barrera(b: PixelBuffer, f: Extract<FxJefe, { k: 'barrera' }>): void {
  const P = f.tono === 'rojo' ? ROJIZO : HIELO;
  const { t, spr } = f;
  const k = clamp01(f.f);
  if (k <= 0) return;
  const march = Math.floor(t * 10);
  eachEdge(spr, (X, Y) => {
    const on = (X + Y + march) % 4 < 2;
    dith(b, X, Y, col(on ? P[3]! : P[5]!), 0.35 + k * 0.65);
  });
  const { w, h } = spr.img;
  const p = ((t % 1.6) / 1.6) * (w + h + 8) - 4;
  eachSolid(spr, (X, Y, u, v) => {
    const d = u + (h - v) * 0.8 - p;
    // La veta, fina y solo en lo de fuera del cuerpo (que no tape el dibujo).
    const rim = !solid(spr, u - 1, v) || !solid(spr, u + 1, v) || !solid(spr, u, v - 1);
    if (Math.abs(d) < 0.8 && (rim || bayer(X, Y) < 0.3)) dot(b, X, Y, col(P[rim ? 0 : 2]!));
    else if (v % 4 === 0 && (u + (v % 8 ? 3 : 0)) % 6 === 0 && bayer(X, Y) < k * 0.5)
      dot(b, X, Y, col(P[3]!));
  });
}

/** La barrera rota: un fogonazo y trozos de costra azul que saltan, caen y rebotan. */
function rota(b: PixelBuffer, f: Extract<FxJefe, { k: 'rota' }>): void {
  const P = f.tono === 'rojo' ? ROJIZO : HIELO;
  const { x, y, w, h, floor, a, seed } = f;
  if (a < 0 || a >= 1) return;
  if (a < 0.12) {
    const r = 4 + (a / 0.12) * 6;
    for (let k = 0; k < 24; k++) {
      const an = (k / 24) * Math.PI * 2;
      dot(
        b,
        x + Math.cos(an) * (w / 2 + r * 0.4),
        y + h / 2 + Math.sin(an) * (h / 2 + r * 0.3),
        col(P[k % 2]!),
      );
    }
  }
  for (let i = 0; i < 18; i++) {
    const bx = x + (h3(seed, i) - 0.5) * w;
    const by = y + h3(seed, i, 1) * h;
    const vx = (bx - x) * 1.4 + (h3(seed, i, 2) - 0.5) * 16;
    const vy = -(8 + h3(seed, i, 3) * 18);
    const s = a * 1.1;
    let px = bx + vx * s;
    let py = by + vy * s + 50 * s * s;
    if (py > floor) {
      py = floor - (i % 2);
      const tl = (-vy + Math.sqrt(vy * vy + 200 * (floor - by))) / 100;
      px = bx + vx * Math.min(s, tl) + (s - tl) * vx * 0.15;
      if (bayer(Math.round(px), i) < smooth(0.6, 1, a)) continue;
    }
    // Un trozo de dos o tres, que gira.
    const rot = Math.floor(s * 10 + i) % 3;
    dot(b, px, py, col(P[1]!));
    dot(b, px + (rot === 0 ? 1 : 0), py + (rot === 1 ? 1 : 0), col(P[3]!));
    if (i % 2) dot(b, px - 1, py + (rot === 2 ? 1 : 0), col(P[5]!));
  }
}

// ---------- Invocar ----------

/** La columna de luz violeta: se abre, aguanta temblando y se cierra; chispas que suben. */
function invocar(b: PixelBuffer, f: Extract<FxJefe, { k: 'invocar' }>): void {
  const { x, top, floor, a, seed } = f;
  if (a < 0 || a >= 1) return;
  const open = smooth(0, 0.16, a);
  const close = smooth(0.72, 1, a);
  const W = 1 + 5 * open * (1 - close);
  const H = floor - top;
  for (let Y = Math.round(top); Y <= floor; Y++) {
    // Arriba se deshace (tramada).
    const up = 1 - (Y - top) / H;
    const shimmer = h3(seed, Math.floor((Y + a * 220) / 3), 1) * 0.5;
    const ww = W * (0.85 + shimmer * 0.3);
    for (let dx = -Math.ceil(ww); dx <= Math.ceil(ww); dx++) {
      const d = Math.abs(dx) / ww;
      if (d > 1) continue;
      const X = x + dx;
      if (bayer(X, Y) < up * up * 0.9) continue;
      if (d < 0.3) dot(b, X, Y, col(VIOLETA[0]!));
      else if (d < 0.65) dot(b, X, Y, col(VIOLETA[2]!));
      else dith(b, X, Y, col(VIOLETA[4]!), 1 - (d - 0.65) * 1.6);
    }
  }
  // El anillo del suelo.
  const rx = W * 2 + 3;
  for (let k = 0; k < 32; k++) {
    const an = (k / 32) * Math.PI * 2;
    const X = x + Math.cos(an) * rx;
    const Y = floor + 1 + Math.sin(an) * 2;
    dith(b, X, Y, col(k % 2 ? VIOLETA[2]! : VIOLETA[4]!), open * (1 - close));
  }
  // Chispas que suben por dentro y alrededor.
  for (let i = 0; i < 16; i++) {
    const u = (a * 1.7 + h3(seed, i)) % 1;
    const px = x + (h3(seed, i, 1) - 0.5) * (W * 3 + 6) + Math.sin(u * 8 + i);
    const py = floor - u * H * 0.9;
    if (a > 0.85 && bayer(Math.round(px), Math.round(py)) < (a - 0.85) / 0.15) continue;
    if (h3(seed, i, Math.floor(a * 30)) < 0.2) continue;
    dot(b, px, py, col(VIOLETA[u < 0.5 ? 1 : 3]!));
  }
}

/** Ondas violetas en el agua de donde sale uno nuevo, y la salpicadura al asomar. */
function ondas(b: PixelBuffer, f: Extract<FxJefe, { k: 'brota' }>): void {
  const { x, floor, a, seed } = f;
  if (a < 0 || a >= 1) return;
  for (let k = 0; k < 4; k++) {
    const u = (a - k * 0.16) / 0.6;
    if (u < 0 || u >= 1) continue;
    const rx = 3 + u * 22;
    const n = Math.ceil(rx * 3);
    for (let s = 0; s < n; s++) {
      const an = (s / n) * Math.PI * 2;
      const X = x + Math.cos(an) * rx;
      const Y = floor + 1 + Math.sin(an) * rx * 0.22;
      dith(b, X, Y, col(u < 0.4 ? VIOLETA[2]! : VIOLETA[4]!), 1 - u);
    }
  }
  // La salpicadura: un corro de gotas que suben y caen.
  const s = (a - 0.3) / 0.45;
  if (s >= 0 && s < 1)
    for (let i = 0; i < 14; i++) {
      const an = Math.PI * (0.1 + 0.8 * h3(seed, i));
      const v = 14 + h3(seed, i, 1) * 12;
      const px = x - Math.cos(an) * v * s * 0.9;
      const py = floor - Math.sin(an) * v * s * 1.4 + 30 * s * s;
      if (py <= floor + 1) dot(b, px, py, col(i % 3 ? VIOLETA[1]! : '#ffffff'));
    }
}

/** Grietas en la tierra de donde sale uno nuevo (la parte oscura, con la luz de la escena). */
function grietas(b: PixelBuffer, f: Extract<FxJefe, { k: 'brota' }>, l: Luz): void {
  const { x, floor, a, seed } = f;
  if (a < 0 || a >= 1) return;
  const dark = tintColor(col('#181425'), l);
  for (const [, pts] of grietasDe(x, floor, a, seed)) for (const [X, Y] of pts) dot(b, X, Y, dark);
  // Polvo y terrones al reventar.
  puff(b, x, floor, (a - 0.25) / 0.6, 12, l);
  for (let i = 0; i < 10; i++) {
    const tt = (a - 0.25) * 2.2;
    if (tt < 0 || tt > 1) continue;
    const vx = (h3(seed, i, 6) - 0.5) * 30;
    const vy = -(10 + h3(seed, i, 7) * 14);
    const py = floor - 1 + vy * tt + 30 * tt * tt;
    if (py <= floor) dot(b, x + vx * tt, py, tintColor(col(i % 2 ? '#64402f' : '#4a2e2a'), l));
  }
}

/** La luz violeta que sale de las grietas (por encima de la luz de la escena). */
function grietasLuz(b: PixelBuffer, f: Extract<FxJefe, { k: 'brota' }>): void {
  const { x, floor, a, seed } = f;
  if (a < 0 || a >= 1) return;
  const glow = 1 - smooth(0.7, 1, a);
  for (const [i, pts] of grietasDe(x, floor, a, seed))
    pts.forEach(([X, Y], j) => {
      if (j % 2 === 0 && h3(seed, i * 50 + j, Math.floor(a * 20)) < glow)
        dot(b, X, Y - 1, col(j < 4 ? VIOLETA[2]! : VIOLETA[4]!));
    });
}

/** Las grietas: cinco que salen del centro a los lados, en zigzag, a ras de suelo. */
function grietasDe(
  x: number,
  floor: number,
  a: number,
  seed: number,
): [number, [number, number][]][] {
  const grow = smooth(0, 0.4, a);
  const out: [number, [number, number][]][] = [];
  for (let i = 0; i < 5; i++) {
    const s = i % 2 ? 1 : -1;
    const len = Math.round((8 + h3(seed, i, 1) * 10) * grow);
    let X = x + s;
    let Y = floor + (i % 3) - 1;
    const pts: [number, number][] = [];
    for (let d = 0; d < len; d++) {
      X += s;
      if (h3(seed, i, d + 2) < 0.35) Y += h3(seed, i, d + 30) < 0.5 ? -1 : 1;
      Y = Math.max(floor - 2, Math.min(floor + 3, Y));
      pts.push([X, Y]);
    }
    out.push([i, pts]);
  }
  return out;
}

const centros = new WeakMap<PixelBuffer, number>();
/**
 * La columna del medio del cuerpo de un fotograma (la media de sus píxeles), en el dibujo sin
 * voltear. Algunos calcos traen el paso pintado (el jabalí: el 2.º fotograma del ataque va unos
 * 14 px adelantado y el 5.º, atrasado): para moverlo uno mismo, se resta lo que trae, con
 * `x += centroX(img) − centroX(quieto)` si mira a la izquierda (al revés si mira a la derecha).
 */
export function centroX(img: PixelBuffer): number {
  let c = centros.get(img);
  if (c !== undefined) return c;
  let sx = 0;
  let n = 0;
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++)
      if (img.data[y * img.w + x]! >>> 24) {
        sx += x;
        n++;
      }
  c = n ? sx / n : img.w / 2;
  centros.set(img, c);
  return c;
}

/**
 * Lo que sale del suelo (uno nuevo al invocar) o se hunde (el Rey al final): el dibujo subido
 * `u` (0 nada, 1 entero) y recortado por la línea del suelo, pegado como `put`.
 */
export function asoma(
  dst: PixelBuffer,
  src: PixelBuffer,
  x: number,
  feet: number,
  fx: number,
  fy: number,
  left: boolean,
  u: number,
): void {
  const sink = Math.round((1 - clamp01(u)) * (fy + 1));
  const ox = Math.round(left ? x - (src.w - 1 - fx) : x - fx);
  const oy = Math.round(feet - fy) + sink;
  for (let y = 0; y < src.h; y++) {
    const ty = oy + y;
    if (ty < 0 || ty >= dst.h || ty > feet) continue;
    for (let xx = 0; xx < src.w; xx++) {
      const c = src.data[y * src.w + (left ? src.w - 1 - xx : xx)]!;
      if (!(c >>> 24)) continue;
      const tx = ox + xx;
      if (tx >= 0 && tx < dst.w) dst.data[ty * dst.w + tx] = c;
    }
  }
}

/**
 * La cabeza de un jefe pegado en la escena (para lo que sale de la boca: el Lamento, el rugido):
 * lo de más arriba del lado al que mira que tenga al menos `min` píxeles seguidos (así no cuenta
 * el cetro ni una oreja suelta; la Reina, con el cetro alzado, pide 7). Devuelve lo de delante de esa fila y su altura; la boca, unos
 * píxeles más abajo según el dibujo.
 */
export function cabeza(s: Spr, min = 4): [number, number] {
  const [ox, oy] = origin(s);
  const { w, h } = s.img;
  // En la pantalla, delante es la izquierda si va en espejo.
  for (let v = 0; v < h; v++) {
    let run = 0;
    for (let i = 0; i < w * 0.6; i++) {
      const u = s.left ? i : w - 1 - i;
      run = solid(s, u, v) ? run + 1 : 0;
      if (run >= min) {
        const front = s.left ? u - (min - 1) : u + (min - 1);
        return [ox + front, oy + v];
      }
    }
  }
  return [s.x, oy];
}

// ---------- La entrada y el final ----------

/** El rugido: tres ondas que salen de la boca hacia el grupo, empujando el aire. */
function rugido(b: PixelBuffer, f: Extract<FxJefe, { k: 'rugido' }>, l: Luz): void {
  const { x, y, dir, a, seed } = f;
  if (a < 0 || a >= 1) return;
  const pale = half(col('#e9e4f2'), l);
  const grey = half(col('#8b9bb4'), l);
  for (let k = 0; k < 3; k++) {
    const u = (a - k * 0.12) / 0.6;
    if (u < 0 || u >= 1) continue;
    const r = 4 + u * 70;
    const spread = 0.7;
    const steps = Math.ceil(r * spread * 2);
    for (let s = 0; s <= steps; s++) {
      const an = -spread + (2 * spread * s) / steps;
      // A trozos (el aire que tiembla).
      if (h3(seed, k * 97 + Math.floor(s / 3)) < 0.22) continue;
      const X = x + dir * Math.cos(an) * r;
      const Y = y + Math.sin(an) * r * 0.75;
      if (u > 0.5 && bayer(Math.round(X), Math.round(Y)) < (u - 0.5) / 0.5) continue;
      dot(b, X, Y, k === 0 && u < 0.4 ? pale : grey);
      if (k === 0 && u < 0.3) dot(b, X - dir, Y, pale);
    }
  }
  // Rayas del aire empujado.
  for (let i = 0; i < 10; i++) {
    const u = (a - 0.1 - h3(seed, i) * 0.3) / 0.4;
    if (u < 0 || u >= 1) continue;
    const yy = y - 14 + h3(seed, i, 1) * 26;
    const x0 = x + dir * (10 + u * 80);
    for (let d = 0; d < 6; d++) if (d % 2 === 0 || u < 0.5) dot(b, x0 - dir * d, yy, grey);
  }
}

/** El Rey se hunde: el agua se arremolina a su alrededor, con ondas, espuma y burbujas. */
function hunde(b: PixelBuffer, f: Extract<FxJefe, { k: 'hunde' }>, l: Luz): void {
  const { x, floor, w, a, seed } = f;
  if (a < 0 || a >= 1) return;
  const foam = ESPUMA.map((c) => half(col(c), l));
  const water = NEGRA.map((c) => half(col(c), l));
  // El remolino: espuma que gira en un óvalo que se cierra.
  const rx = w * (1 - a * 0.5);
  for (let s = 0; s < 40; s++) {
    const an = (s / 40) * Math.PI * 2 + a * 9;
    if (s % 5 > 2) continue;
    dot(b, x + Math.cos(an) * rx, floor + 1 + Math.sin(an) * rx * 0.2, foam[s % 2 ? 1 : 2]!);
  }
  for (let dx = -Math.round(rx); dx <= rx; dx++)
    dith(b, x + dx, floor + 1, water[1]!, 0.6 * (1 - Math.abs(dx) / (rx + 1)));
  // Ondas que se van.
  for (let k = 0; k < 3; k++) {
    const u = (a - k * 0.25) / 0.5;
    if (u < 0 || u >= 1) continue;
    const r = w + u * 18;
    for (let s = 0; s < 48; s++) {
      const an = (s / 48) * Math.PI * 2;
      dith(b, x + Math.cos(an) * r, floor + 1 + Math.sin(an) * r * 0.22, foam[1]!, 1 - u);
    }
  }
  // Burbujas que suben y revientan en la superficie.
  for (let i = 0; i < 14; i++) {
    const tb = 0.2 + h3(seed, i) * 0.75;
    const u = (a - tb) / 0.1;
    if (u < 0 || u >= 1) continue;
    const bx = x + (h3(seed, i, 1) - 0.5) * w * 1.4;
    if (u < 0.6) {
      dot(b, bx, floor - u * 3, foam[2]!);
      dot(b, bx + 1, floor - u * 3, foam[0]!);
    } else for (const [dx] of DIAG) dot(b, bx + dx * 2, floor - 2, foam[1]!);
  }
}

// ---------- Las fases ----------

/** El agua burbujea en violeta alrededor del Rey: burbujas que suben y revientan, y ondas. */
function burbujeo(b: PixelBuffer, f: Extract<FxJefe, { k: 'burbujeo' }>): void {
  const { x, floor, w, t, seed } = f;
  const k = clamp01(f.f);
  if (k <= 0) return;
  // Ondas violetas que se abren despacio.
  for (let j = 0; j < 2; j++) {
    const u = (t * 0.6 + j * 0.5) % 1;
    const rx = w * (0.4 + u * 0.8);
    const n = Math.ceil(rx * 3);
    for (let s = 0; s < n; s++) {
      const an = (s / n) * Math.PI * 2;
      dith(
        b,
        x + Math.cos(an) * rx,
        floor + 1 + Math.sin(an) * rx * 0.2,
        col(VIOLETA[4]!),
        (1 - u) * k,
      );
    }
  }
  const n = Math.round(5 + 14 * k);
  for (let i = 0; i < n; i++) {
    const per = 0.6 + h3(seed, i) * 0.6;
    const u = (t / per + h3(seed, i, 1)) % 1;
    const bx = x + (h3(seed, i, 2) - 0.5) * w * 2;
    const rise = 2 + h3(seed, i, 3) * (4 + 10 * k);
    const by = floor + 1 - u * rise;
    if (u < 0.8) {
      dot(b, bx, by, col(VIOLETA[2]!));
      if (i % 3 === 0) {
        dot(b, bx + 1, by, col(VIOLETA[4]!));
        dot(b, bx, by - 1, col(VIOLETA[1]!));
      }
    } else for (const [dx, dy] of DIAG) dot(b, bx + dx, by + dy, col(VIOLETA[3]!));
  }
}

/** La cripta despierta: hilos de luz violeta que suben del suelo y motas que flotan. */
function cripta(b: PixelBuffer, f: Extract<FxJefe, { k: 'cripta' }>): void {
  const { x, floor, w, t, seed } = f;
  const k = clamp01(f.f);
  if (k <= 0) return;
  // El suelo se enciende a puntos.
  for (let X = Math.round(x - w); X <= x + w; X++) {
    const d = Math.abs(X - x) / w;
    for (let dy = 0; dy < 3; dy++)
      if (h3(seed, X, dy + Math.floor(t * 4)) < (1 - d) * k * 0.45)
        dot(b, X, floor + dy - 1, col(VIOLETA[dy ? 4 : 3]!));
  }
  // Hilos que suben, cada uno a su ritmo.
  const n = Math.round(4 + 12 * k);
  for (let i = 0; i < n; i++) {
    const per = 0.7 + h3(seed, i) * 0.7;
    const u = (t / per + h3(seed, i, 1)) % 1;
    const bx = Math.round(x + (h3(seed, i, 2) - 0.5) * 2 * w);
    const len = 4 + Math.round(h3(seed, i, 3) * 8 * (0.5 + k));
    const head = floor - u * (18 + 26 * k);
    for (let d = 0; d < len; d++) {
      const Y = head + d;
      if (Y > floor) break;
      const v = d / len;
      if (bayer(bx, Math.round(Y)) < v * 0.8 + u * 0.4) continue;
      dot(b, bx, Y, col(VIOLETA[v < 0.2 ? 1 : v < 0.6 ? 3 : 5]!));
    }
  }
}
