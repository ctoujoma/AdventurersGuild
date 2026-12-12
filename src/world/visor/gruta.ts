/**
 * Dentro de la cueva (`MarchNow.lugar === 'gruta'`): la pelea al entrar en una cueva de una
 * expedición. Sustituye al cielo y al paisaje: la roca del techo con sus estalactitas, la pared
 * del fondo con la galería que sigue a oscuras, dos columnas, el suelo con charcos y, por la boca
 * (detrás del grupo, por donde han entrado), un haz de la luz de fuera, la de la hora que sea.
 *
 * La cueva tiene su propia luz (`grutaLuz`): oscura y fría, la misma a cualquier hora; solo la
 * boca y el haz cambian con la de fuera. Lo quieto se pinta una vez (por tamaño, lado y luz de
 * fuera); cada fotograma, las gotas que caen y el polvo del haz.
 */
import { bayer, PixelBuffer } from '../../art/pixel';
import type { Ctx } from './ctx';
import { pack, type Luz } from './luz';

type RGB = [number, number, number];
import { clamp01, hash, hash2, noise2, smooth } from './tonos';

/** La roca, de la sombra a la luz (algo violácea; el suelo, más pardo). */
const ROCA = [
  '#09080d',
  '#110f17',
  '#1a1722',
  '#24202e',
  '#302a3b',
  '#3e374a',
  '#51485b',
  '#685d70',
  '#857888',
  '#a698a3',
].map(hexRGB);
const SUELO = [
  '#0a090b',
  '#141115',
  '#1e1a1d',
  '#2a2427',
  '#372f31',
  '#463c3c',
  '#594c4a',
  '#70605b',
  '#8c7a70',
  '#ab9a8b',
].map(hexRGB);
const AGUA: RGB = [40, 52, 74];
const RAIZ: RGB = [34, 46, 30];

function hexRGB(h: string): RGB {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** La luz de dentro: oscura y fría, la misma a cualquier hora (los muñecos, los efectos). */
export function grutaLuz(fuera: Luz): Luz {
  return {
    ...fuera,
    tint: [0.6, 0.58, 0.7],
    haze: [18, 16, 26],
    hz: 0.5,
    night: 0.55,
    fogColor: [18, 16, 26],
    clima: { rain: 0, fog: 0, cloud: 0 },
  };
}

/** Lo que entra por la boca: el color del cielo de fuera y la fuerza del haz. */
function fuera(l: Luz): { cielo: RGB; haz: RGB; k: number } {
  const dia = 1 - l.night;
  const cielo = mix(l.haze, [236, 240, 244], 0.35 * dia);
  const haz = mix([90, 110, 160], [244, 232, 200], dia);
  return {
    cielo,
    haz: mix(haz, [l.tint[0] * 240, l.tint[1] * 232, l.tint[2] * 210], 0.4),
    k: 0.35 + 0.65 * dia,
  };
}

interface Geo {
  W: number;
  H: number;
  /** Boca (centro y radios), el haz (de la boca al suelo) y la fila del suelo. */
  hx: number;
  hy: number;
  rx: number;
  ry: number;
  tx: number;
  ty: number;
  g: number;
  feet: number;
}

const cache = new Map<string, { key: string; img: PixelBuffer; geo: Geo }>();

/** Pinta la cueva por dentro (lo quieto, guardado, y lo que se mueve). */
export function drawGruta(c: Ctx, l0: Luz): void {
  const { e, b, time } = c;
  const dir = c.m.home ? -1 : 1;
  const out = fuera(l0);
  const tk = `${e.w}x${e.h}:${dir}:${c.seed}`;
  const key = `${out.cielo.map(Math.round).join(',')}:${out.k.toFixed(2)}`;
  let hit = cache.get(tk);
  if (!hit || hit.key !== key) {
    const geo = geoOf(c);
    hit = { key, img: pinta(geo, out, c.seed, dir), geo };
    cache.set(tk, hit);
  }
  b.data.set(hit.img.data);
  mueve(b, hit.geo, out, time, c.seed, dir);
}

function geoOf(c: Ctx): Geo {
  const { e } = c;
  const W = e.w;
  const H = e.h;
  return {
    W,
    H,
    hx: Math.round(W * 0.09),
    hy: -Math.round(H * 0.02),
    rx: Math.round(W * 0.12),
    ry: Math.round(H * 0.27),
    tx: Math.round(W * 0.27),
    ty: e.feet + 2,
    g: e.ground,
    feet: e.feet,
  };
}

/** El techo: la roca baja hasta aquí (con sus estalactitas). */
function techo(x: number, H: number, s: number): number {
  const base = H * 0.13 + noise2(x / 22, 0, s + 3) * H * 0.12;
  // Estalactitas: una cada pocos píxeles, de largo y ancho distintos.
  let st = 0;
  const cell = 8;
  const i0 = Math.floor(x / cell);
  for (let i = i0 - 1; i <= i0 + 1; i++) {
    const cx = i * cell + hash2(i, 1, s) * cell;
    const len = 3 + Math.pow(hash2(i, 2, s), 1.3) * H * 0.26;
    const hw = 1.5 + hash2(i, 3, s) * 3.5;
    const d = Math.abs(x - cx);
    if (d < hw) st = Math.max(st, len * (1 - Math.pow(d / hw, 0.6)));
  }
  return base + st;
}

/** Lo que se ve de cada píxel: la roca iluminada, el suelo, la boca y el haz. */
function pinta(G: Geo, out: ReturnType<typeof fuera>, s: number, dir: number): PixelBuffer {
  const { W, H, hx, hy, rx, ry, tx, ty, g } = G;
  const img = new PixelBuffer(W, H);
  // El haz: de la boca al suelo, más ancho abajo.
  const ax = hx + rx * 0.35;
  const ay = hy + ry * 0.6;
  const vx = tx - ax;
  const vy = ty - ay;
  const vl = Math.hypot(vx, vy);
  const haz = (x: number, y: number) => {
    const t = ((x - ax) * vx + (y - ay) * vy) / (vl * vl);
    if (t < 0 || t > 1.08) return 0;
    const d = Math.abs((x - ax) * vy - (y - ay) * vx) / vl;
    const w = 4 + t * W * 0.07;
    return smooth(1, 0, d / w) * (t > 1 ? smooth(1.08, 1, t) : 1);
  };
  // La galería que sigue, a oscuras (al fondo, del lado del enemigo).
  const gx = W * 0.7;
  const gy = g - H * 0.1;
  const grx = W * 0.14;
  const gry = H * 0.2;
  // Las columnas (una estalactita que ha llegado al suelo).
  const cols = [W * 0.4, W * 0.93];
  for (let y = 0; y < H; y++) {
    for (let X = 0; X < W; X++) {
      // Se pinta del lado de `dir` = 1 (la boca a la izquierda) y se da la vuelta si vuelven.
      const x = X;
      const bx = bayer(X, y);
      // La boca: el cielo de fuera, con matas y raíces colgando del borde.
      const bd =
        Math.hypot((x - hx) / rx, (y - hy) / ry) +
        (noise2(x / 5, y / 5, s + 9) - 0.5) * 0.45 +
        (noise2(x / 14, y / 10, s + 8) - 0.5) * 0.4;
      let rgb: RGB;
      const top = techo(x, H, s);
      // Lo que toca la luz de la boca (más cerca, más).
      const near = clamp01(1 - Math.hypot(x - hx, (y - hy) * 1.4) / (W * 0.55));
      const shaft = haz(x, y) * out.k;
      if (bd < 1) {
        rgb = out.cielo;
        // Raíces y hierba del borde, a contraluz.
        if (bd > 0.82 && hash2(x, Math.floor(y / 3), s + 5) < 0.55)
          rgb = mix(RAIZ, out.cielo, 0.15);
        if (bd > 0.75 && hash2(x, 7, s) < 0.12 && y < hy + ry * 1.05) rgb = RAIZ;
      } else if (y >= g - 1 + Math.round((noise2(x / 7, 0, s + 13) - 0.5) * 4)) {
        // El suelo: roca parda, a bandas, con guijarros y charcos.
        const depth = (y - g) / Math.max(1, H - g);
        const n = noise2(x / 9, y / 3, s + 11);
        let v = 0.28 + n * 0.22 + depth * 0.12;
        v *= 0.55 + near * 0.6;
        v += shaft * 0.5;
        // El charco que coge la luz.
        const cx = W * 0.5;
        const cy = G.feet + (H - G.feet) * 0.55;
        const pd =
          Math.hypot((x - cx) / (W * 0.12), (y - cy) / 2.2) + (noise2(x / 4, y, s) - 0.5) * 0.4;
        if (pd < 1) {
          rgb = mix(AGUA, out.haz, shaft * 0.5 + (bx < 0.12 ? 0.25 : 0) + near * 0.15);
          if (hash2(x, y, s + 1) < 0.05) rgb = mix(rgb, out.cielo, 0.5);
        } else {
          // Losas: grietas oscuras y su canto claro.
          const lo = noise2(x / 14, y / 2.5, s + 15);
          if (Math.abs(lo - 0.5) < 0.025) v -= 0.14;
          else if (Math.abs(lo - 0.53) < 0.02) v += 0.07;
          // Guijarros con su punto de luz.
          const gq = hash2(Math.floor(x / 2), Math.floor(y / 2), s + 2);
          if (gq < 0.035) v += (x & 1) === 0 && (y & 1) === 0 ? 0.2 : 0.08;
          if (hash2(x, y, s + 3) < 0.04) v -= 0.1;
          // El borde con la pared: piedras sueltas.
          if (y - g < 3 && hash2(x >> 1, 9, s) < 0.4) v += 0.06;
          rgb = ramp(SUELO, v, bx);
          rgb = mix(rgb, out.haz, shaft * 0.35);
        }
        // Estalagmitas bajas al pie de la pared.
      } else if (y < top) {
        // El techo: roca a oscuras; el canto de abajo de cada estalactita coge la luz de la boca.
        const n = noise2(x / 6, y / 4, s + 21);
        let v = 0.1 + n * 0.14;
        if (y >= top - 1.5) v = 0.42 + n * 0.1;
        else if (y >= top - 3) v += 0.1;
        v *= 0.35 + near * 1.1;
        v += shaft * 0.3;
        rgb = ramp(ROCA, v, bx);
      } else {
        // La pared del fondo: bultos de roca (un relieve) con la luz de la boca, arriba a un lado.
        const hgt = (px: number, py: number) =>
          noise2(px / 26, py / 16, s + 31) * 0.6 +
          noise2(px / 9, py / 7, s + 32) * 0.3 +
          noise2(px / 3, py / 3, s + 34) * 0.1;
        const h0 = hgt(x, y);
        const lit = (hgt(x - 1.5, y - 1.5) - h0) * -9;
        let v = 0.2 + lit * 0.5 + (h0 - 0.5) * 0.25;
        // Vetas (grietas a lo largo de los estratos).
        const k = (h0 * 7 + y * 0.03) % 1;
        if (k < 0.07) v -= 0.12;
        else if (k < 0.12) v += 0.06;
        // Sombra bajo el techo y al pie (donde se junta con el suelo).
        v -= smooth(6, 0, y - top) * 0.12 + smooth(g - 5, g, y) * 0.06;
        v *= 0.35 + near * 1.1;
        // La galería, a oscuras.
        const gd =
          Math.hypot((x - gx) / grx, (y - gy) / gry) + (noise2(x / 6, y / 6, s + 35) - 0.5) * 0.35;
        if (gd < 1) v *= smooth(0.35, 1.05, gd) * 0.85;
        // Las columnas: un tronco de roca con su luz del lado de la boca.
        for (const cxp of cols) {
          const hw = 3 + noise2(y / 7, cxp, s + 41) * 2 + Math.max(0, (y - g + 16) * 0.3);
          const d = x - cxp;
          if (Math.abs(d) < hw) {
            const u = d / hw;
            v = (0.36 - u * 0.2 + noise2(x / 3, y / 5, s + 43) * 0.1) * (0.4 + near * 0.9);
            if (u < -0.75) v += 0.08;
          }
        }
        // Brillos de humedad cerca del haz.
        if (hash2(x, y, s + 37) < 0.012 && lit > 0) v += 0.25 * (near + shaft);
        v += shaft * 0.35;
        rgb = ramp(ROCA, v, bx);
        rgb = mix(rgb, out.haz, shaft * 0.25);
      }
      // Lo lejos de la boca, más oscuro (sobre todo abajo y al otro lado).
      if (bd >= 1) {
        const vig = smooth(0.55, 1.15, x / W) * 0.35 + smooth(0.75, 1, y / H) * 0.25;
        rgb = mix(rgb, ROCA[0]!, vig * (1 - shaft));
      }
      // El haz, en el aire: un velo tramado por encima.
      if (bd >= 1 && shaft > 0 && bx < shaft * 0.32) rgb = mix(rgb, out.haz, 0.45);
      const XX = dir > 0 ? X : W - 1 - X;
      img.data[y * W + XX] = pack(rgb);
    }
  }
  // Estalagmitas al pie de la pared y piedras delante (siluetas oscuras abajo, en las esquinas).
  for (let i = 0; i < Math.round(W / 14); i++) {
    const x0 = hash2(i, 51, s) * W;
    const h = 3 + Math.pow(hash2(i, 52, s), 1.5) * 12;
    const hw = 1.5 + h * 0.22;
    for (let y = Math.floor(g - h); y <= g; y++) {
      const ww = hw * ((y - (g - h)) / h);
      for (let x = Math.floor(x0 - ww); x <= x0 + ww; x++) {
        if (x < 0 || x >= W) continue;
        const u = (x - x0) / Math.max(1, ww);
        const XX = dir > 0 ? x : W - 1 - x;
        const near = clamp01(1 - Math.abs(x - hx) / (W * 0.6));
        img.data[y * W + XX] = pack(ramp(ROCA, (0.3 - u * 0.12) * (0.5 + near * 0.8), bayer(x, y)));
      }
    }
  }
  for (const [x0, w, h] of [
    [W * 0.02, W * 0.1, 7],
    [W * 0.97, W * 0.13, 9],
  ] as const) {
    for (let y = H - h; y < H; y++)
      for (let x = Math.floor(x0 - w); x <= x0 + w; x++) {
        if (x < 0 || x >= W) continue;
        const r =
          Math.hypot((x - x0) / w, (y - H) / h) + (noise2(x / 3, y / 3, s + 61) - 0.5) * 0.3;
        if (r >= 1) continue;
        const XX = dir > 0 ? x : W - 1 - x;
        img.data[y * W + XX] = pack(ramp(ROCA, r > 0.85 ? 0.18 : 0.06, bayer(x, y)));
      }
  }
  return img;
}

/** Un color de la rampa para `v` (0–1), tramado entre escalones. */
function ramp(r: RGB[], v: number, bx: number): RGB {
  const f = clamp01(v) * (r.length - 1);
  const i = Math.floor(f);
  return r[Math.min(r.length - 1, f - i > bx ? i + 1 : i)]!;
}

/** Lo que se mueve: gotas que caen de las estalactitas y el polvo que flota en el haz. */
function mueve(
  b: PixelBuffer,
  G: Geo,
  out: ReturnType<typeof fuera>,
  time: number,
  s: number,
  dir: number,
): void {
  const { W, H, g } = G;
  const put = (x: number, y: number, c: RGB) => {
    const X = Math.round(dir > 0 ? x : W - 1 - x);
    const Y = Math.round(y);
    if (X < 0 || Y < 0 || X >= W || Y >= H) return;
    b.data[Y * W + X] = pack(c);
  };
  // Gotas: de unas cuantas puntas, cada una con su ritmo.
  const agua = mix(out.haz, [150, 170, 200], 0.5);
  for (let i = 0; i < 5; i++) {
    const x = Math.round(W * (0.15 + 0.8 * hash(s * 7 + i)));
    const y0 = techo(x, H, s);
    const per = 2.2 + hash(s * 7 + i + 50) * 2.5;
    const u = ((time + hash(s * 7 + i + 90) * per) % per) / per;
    const fall = 0.35;
    const floor = g + 3 + hash(i + s) * (H - g - 8);
    if (u < 0.25) {
      // La gota se forma en la punta.
      if (u > 0.1) put(x, y0, agua);
    } else if (u < 0.25 + fall) {
      const t = (u - 0.25) / fall;
      const y = y0 + (floor - y0) * t * t;
      put(x, y, agua);
      put(x, y - 1, mix(agua, [0, 0, 0], 0.4));
    } else if (u < 0.25 + fall + 0.08) {
      // Salpica.
      put(x - 1, floor - 1, agua);
      put(x + 1, floor - 1, agua);
      put(x, floor, agua);
    }
  }
  // Polvo en el haz: motas que suben y bajan despacio.
  const n = Math.round(W / 8);
  const ax = G.hx + G.rx * 0.35;
  const ay = G.hy + G.ry * 0.6;
  for (let i = 0; i < n; i++) {
    const t = hash(s + i * 3 + 1);
    const off = (hash(s + i * 3 + 2) - 0.5) * (4 + t * W * 0.1);
    const x = ax + (G.tx - ax) * t + off + Math.sin(time * 0.6 + i) * 1.5;
    const y = ay + (G.ty - ay) * t + Math.cos(time * 0.4 + i * 1.7) * 2;
    if (hash2(i, Math.floor(time * 2), s) < 0.15) continue;
    put(x, y, mix(out.haz, [255, 255, 255], 0.3 * out.k));
  }
}
