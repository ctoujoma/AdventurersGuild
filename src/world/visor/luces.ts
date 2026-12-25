/**
 * La luz de los efectos que brillan sobre la gente y el suelo (con Beta: `gente.ts`).
 *
 * No pinta una capa encima: cada muñeco saca su relieve de su propio dibujo (la silueta da los
 * cantos y los tonos, los pliegues: un «mapa de normales» hecho del dibujo) y la luz alumbra lo que
 * la mira. Así se encienden los perfiles del lado del efecto y se marcan los bultos. En el suelo,
 * un charco de luz que cada uno corta con su sombra, larga y hacia el otro lado.
 *
 * A escalones tramados (Bayer), como la hoguera (`fireLight`), para que siga siendo píxel.
 */
import { bayer, type PixelBuffer } from '../../art/pixel';
import type { Fx } from './vfx';
import { TONO_R3, type ColorR3 } from './vfx-r3';
import { lucesEspecial } from './vfx-especiales';
import { luzLeyenda } from './vfx-leyendas';
import { luzMaestria } from './vfx-maestrias';
import { luzReaccion } from './vfx-reacciones';
import { origin, type Spr } from './vfx-util';

/** Una luz: dónde está, su color, su alcance y su fuerza (0–1). */
export interface LuzFx {
  x: number;
  y: number;
  color: string;
  r: number;
  k: number;
}

type N = {
  nx: Float32Array;
  ny: Float32Array;
  nz: Float32Array;
  /** La silueta: hacia dónde mira el canto (afuera) y cuánto es canto (0 dentro). */
  ex: Float32Array;
  ey: Float32Array;
  edge: Float32Array;
};
const normales = new WeakMap<PixelBuffer, N>();

/** El relieve de un dibujo: la silueta (los cantos miran afuera) y sus tonos (los pliegues). */
function normalesDe(img: PixelBuffer): N {
  const hit = normales.get(img);
  if (hit) return hit;
  const { w, h, data } = img;
  const al = (x: number, y: number) =>
    x < 0 || y < 0 || x >= w || y >= h ? 0 : data[y * w + x]! >>> 24 ? 1 : 0;
  const lum = (x: number, y: number) => {
    if (!al(x, y)) return 0;
    const c = data[y * w + x]!;
    return ((c & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + ((c >> 16) & 255) * 0.11) / 255;
  };
  const nx = new Float32Array(w * h);
  const ny = new Float32Array(w * h);
  const nz = new Float32Array(w * h);
  const ex = new Float32Array(w * h);
  const ey = new Float32Array(w * h);
  const edge = new Float32Array(w * h);
  // Los tonos, suavizados (3 × 3), para que los pliegues no salgan a granos.
  const lb = (x: number, y: number) => {
    let t = 0;
    let n = 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        if (al(x + dx, y + dy)) {
          t += lum(x + dx, y + dy);
          n++;
        }
    return n ? t / n : 0;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!al(x, y)) continue;
      // La silueta, suavizada (radio 2): lo de dentro mira al frente; los cantos, afuera.
      let gx = 0;
      let gy = 0;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const a = al(x + dx, y + dy);
          gx += a * dx;
          gy += a * dy;
        }
      gx = -gx / 10;
      gy = -gy / 10;
      const i0 = y * w + x;
      const gm = Math.hypot(gx, gy);
      ex[i0] = gm ? gx / gm : 0;
      ey[i0] = gm ? gy / gm : 0;
      // El canto: el píxel que toca el vacío, del todo; el de detrás, la mitad.
      const borde = !al(x - 1, y) || !al(x + 1, y) || !al(x, y - 1) || !al(x, y + 1);
      edge[i0] = borde ? 1 : Math.min(0.5, gm);
      // Los tonos: lo claro, más alto (un poco).
      const bx = (lb(x - 1, y) - lb(x + 1, y)) * 0.8;
      const by = (lb(x, y - 1) - lb(x, y + 1)) * 0.8;
      let X = gx + bx;
      let Y = gy + by;
      const m = Math.hypot(X, Y);
      if (m > 0.95) {
        X *= 0.95 / m;
        Y *= 0.95 / m;
      }
      const i = y * w + x;
      nx[i] = X;
      ny[i] = Y;
      nz[i] = Math.sqrt(Math.max(0.05, 1 - X * X - Y * Y));
    }
  const n = { nx, ny, nz, ex, ey, edge };
  normales.set(img, n);
  return n;
}

const rgb = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const smooth01 = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

/** Escalón tramado: 0, 1/3, 2/3 o 1. */
const paso = (v: number, x: number, y: number) =>
  Math.min(3, Math.floor(v * 3 + bayer(x, y) * 0.999)) / 3;

/**
 * Alumbra lo que ya está pintado en `b`: los muñecos de `sprs` (con su relieve) y el suelo desde
 * `floor` hacia abajo (con las sombras de los muñecos). `night` (0–1): de día, casi no se nota.
 */
export function iluminar(
  b: PixelBuffer,
  sprs: Spr[],
  luces: LuzFx[],
  floor: number,
  night: number,
): void {
  const ls = luces.filter((l) => l.k > 0.01);
  if (!ls.length) return;
  const gain = 0.35 + 0.65 * night;
  const W = b.w;
  const H = b.h;
  const mark = new Uint8Array(W * H);
  // ---- Los muñecos: cada píxel, según hacia dónde mira.
  for (const s of sprs) {
    const n = normalesDe(s.img);
    const [ox, oy] = origin(s);
    const { w, h, data } = s.img;
    for (let v = 0; v < h; v++)
      for (let u = 0; u < w; u++) {
        const i = v * w + u;
        if (!(data[i]! >>> 24)) continue;
        const X = ox + (s.left ? w - 1 - u : u);
        const Y = oy + v;
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        mark[Y * W + X] = 1;
        const NX = s.left ? -n.nx[i]! : n.nx[i]!;
        const NY = n.ny[i]!;
        const NZ = n.nz[i]!;
        const EX = s.left ? -n.ex[i]! : n.ex[i]!;
        const EY = n.ey[i]!;
        const E = n.edge[i]!;
        let r = 0;
        let g = 0;
        let bl = 0;
        let rim = 0;
        let rc: [number, number, number] = [0, 0, 0];
        for (const l of ls) {
          const dx = l.x - X;
          const dy = l.y - Y;
          const d = Math.hypot(dx, dy);
          if (d >= l.r) continue;
          const fall = (1 - d / l.r) ** 1.2 * l.k * gain;
          // El perfil: el canto que mira a la luz se enciende (nítido, sin tramar).
          const face = (EX * dx + EY * dy) / Math.max(1, d);
          const rv = E * smooth01((face - 0.15) / 0.5) * Math.min(1, fall * 2.2);
          if (rv > rim) {
            rim = rv;
            rc = rgb(l.color);
          }
          // Lo de dentro: un relleno suave, según hacia dónde mira el bulto.
          const dz = 10;
          const lam = (NX * dx + NY * dy + NZ * dz) / Math.hypot(dx, dy, dz);
          if (lam <= 0) continue;
          const q = paso(Math.min(1, lam * fall * 0.9), X, Y);
          if (!q) continue;
          const c = rgb(l.color);
          r += c[0] * q;
          g += c[1] * q;
          bl += c[2] * q;
        }
        if (r + g + bl > 0) add(b, Y * W + X, r, g, bl, 0.7);
        // El canto, a dos escalones: la mitad y del todo (el color de la luz, aclarado).
        const rq = rim > 0.75 ? 1 : rim > 0.35 ? 0.55 : 0;
        if (rq) {
          const p = b.data[Y * W + X]!;
          const hi: [number, number, number] = [
            rc[0] + (255 - rc[0]) * 0.35,
            rc[1] + (255 - rc[1]) * 0.35,
            rc[2] + (255 - rc[2]) * 0.35,
          ];
          const mx = (o: number, t: number) => Math.round(o + (t - o) * rq * 0.8);
          b.data[Y * W + X] =
            (p & 0xff000000) |
            (mx((p >> 16) & 255, hi[2]) << 16) |
            (mx((p >> 8) & 255, hi[1]) << 8) |
            mx(p & 255, hi[0]);
        }
      }
  }
  // ---- El suelo: un charco de luz debajo de cada una, y las sombras de los muñecos.
  for (const l of ls) {
    const c = rgb(l.color);
    // Lo alto que está sobre el suelo: más alta, la sombra más corta.
    const alto = Math.max(3, floor - l.y);
    const R = l.r * 0.9;
    const x0 = Math.max(0, Math.floor(l.x - R));
    const x1 = Math.min(W - 1, Math.ceil(l.x + R));
    for (let Y = floor - 3; Y < H; Y++)
      for (let X = x0; X <= x1; X++) {
        const i = Y * W + X;
        if (mark[i]) continue;
        const dx = X - l.x;
        const dy = (Y - floor) * 3.2;
        const d = Math.hypot(dx, dy);
        if (d >= R) continue;
        let v = (1 - d / R) ** 1.3 * l.k * gain * 1.15;
        // ¿Lo tapa alguien? La sombra sale de sus pies, hacia el otro lado de la luz.
        for (const s of sprs) {
          const sx = X - s.x;
          const away = Math.sign(s.x - l.x) || 1;
          if (sx * away < -1) continue;
          const len = Math.min(48, (s.img.h * Math.abs(s.x - l.x)) / alto + 6);
          const along = Math.abs(sx);
          if (along > len) continue;
          const half = 1.5 + s.img.w * 0.12 * (1 - along / len);
          if (Math.abs(Y - s.feet - along * 0.06) > half) continue;
          v *= 0.15 + 0.85 * (along / len) ** 2;
        }
        const q = paso(Math.min(1, v), X, Y);
        if (q) add(b, i, c[0] * q, c[1] * q, c[2] * q, 0.75);
      }
  }
}

/** Suma luz a un píxel: lo oscuro coge el color de la luz; lo claro se aclara sin quemarse. */
function add(b: PixelBuffer, i: number, r: number, g: number, bl: number, k: number): void {
  const p = b.data[i]!;
  const R = p & 255;
  const G = (p >> 8) & 255;
  const B = (p >> 16) & 255;
  // Multiplica (tiñe el color del dibujo) y suma un poco (que lo negro también se encienda).
  const f = (o: number, l: number) =>
    Math.min(255, Math.round(o + ((o * l * 1.6) / 255) * k + l * 0.32 * k));
  b.data[i] = (p & 0xff000000) | (f(B, bl) << 16) | (f(G, g) << 8) | f(R, r);
}

// ---------- La luz de cada efecto ----------

/** Lo que dura un golpe de luz (`a`, 0–1): sube rápido, aguanta y se apaga. */
const brillo = (a: number, on = 0.1, off = 0.75) =>
  a < 0 || a >= 1 ? 0 : Math.min(1, a / on) * (a < off ? 1 : (1 - a) / (1 - off));
/** Un temblor de llama o de magia. */
const tiembla = (t: number, k = 0.15) => 1 - k + k * Math.sin(t * 23) * Math.sin(t * 7.1 + 1);

const FUEGO = '#ff8a3a';
const HIELO = '#8be9ff';
const MAGIA = '#d9a8ff';
const VIOLETA = '#c27ce8';
const ORBE = '#8be9ff';
const SOL = '#fee761';

/** La luz de un color de R3 (la de su tono claro; el negro, apagada y fría). */
const luzR3 = (c: ColorR3) =>
  c === 'negro' ? '#8b9bb4' : TONO_R3[c].claro === '#ffffff' ? SOL : TONO_R3[c].claro;
/** Lo que late la firma mientras avisa. */
const late = (a: number) => 0.75 + 0.25 * Math.sin(a * Math.PI * 8);

/** El medio de un muñeco en la pantalla (para lo que le sale del cuerpo). */
function medio(s: Spr): [number, number] {
  const [ox, oy] = origin(s);
  return [ox + s.img.w / 2, oy + s.img.h * 0.45];
}

/**
 * Las luces de los efectos de este fotograma: lo que brilla (magia, fuego, hielo, brasas) alumbra;
 * lo que no (polvo, tajos, garras, el agua negra), no. Sirve igual para los golpes de los héroes
 * (el orbe del mago, la luz de la cura) que para los de los enemigos.
 */
export function lucesDe(fx: readonly Fx[]): LuzFx[] {
  const out: LuzFx[] = [];
  const push = (x: number, y: number, color: string, r: number, k: number) => {
    if (k > 0.01) out.push({ x, y, color, r, k: Math.min(1, k) });
  };
  for (const f of fx) {
    switch (f.k) {
      case 'bolt': {
        if (f.what === 'flecha') break;
        const x = f.x0 + (f.x1 - f.x0) * f.a;
        push(x, f.y, f.what === 'orbe' ? ORBE : SOL, 42, brillo(f.a, 0.05, 0.9) * tiembla(f.a * 3));
        break;
      }
      case 'leyenda': {
        const q = luzLeyenda(f);
        if (q) push(q.x, q.y, q.color, q.r, q.k);
        break;
      }
      case 'maestria': {
        const q = luzMaestria(f);
        if (q) push(f.x, f.y, q.color, q.r, q.k);
        break;
      }
      case 'reaccion': {
        const q = luzReaccion(f);
        if (q) push(q.x, q.y, q.color, q.r, q.k);
        break;
      }
      case 'especial':
        for (const l of lucesEspecial(f)) push(l.x, l.y, l.color, l.r, l.k);
        break;
      case 'charge':
        push(f.x, f.y, ORBE, 30, brillo(f.a, 0.2, 0.8) * 0.8);
        break;
      case 'impact': {
        const k = f.a < 0 || f.a >= 1 ? 0 : (1 - f.a) ** 1.5;
        if (f.magia) push(f.x, f.y, ORBE, f.big ? 56 : 44, k);
        else push(f.x, f.y, SOL, f.big ? 32 : 24, k * 0.55);
        break;
      }
      case 'breath': {
        const k = brillo(f.a, 0.1, 0.8) * tiembla(f.a * 5);
        const c = f.kind === 'fuego' ? FUEGO : HIELO;
        // La luz va con la punta del aliento, de la boca al blanco.
        const p = Math.min(1, Math.max(0, f.a) / 0.35);
        push(f.x + (f.tx - f.x) * p, f.y + (f.ty - f.y) * p, c, 70, k);
        push(f.x, f.y, c, 34, k * 0.7);
        break;
      }
      case 'veneno':
        push(f.x, f.top, '#a8e86a', 26, brillo(f.a, 0.12, 0.4) * 0.6);
        break;
      case 'brasas':
        push(f.x, f.y + f.h / 2, FUEGO, 40, brillo(f.a, 0.1, 0.6) * 0.7 * tiembla(f.a * 4, 0.25));
        break;
      case 'llueveceniza':
        push((f.x0 + f.x1) / 2, f.floor - 6, FUEGO, 46, f.f * 0.6 * tiembla(f.t, 0.25));
        break;
      case 'ceniza':
        push(f.x, f.floor - 4, FUEGO, 30 + f.w, brillo(f.a, 0.1, 0.5) * tiembla(f.a * 4, 0.25));
        break;
      case 'lamento': {
        const u = Math.min(1, Math.max(0, f.a / 0.7));
        push(
          f.x + (f.x1 - f.x) * u,
          f.y + (f.floor - 14 - f.y) * u,
          MAGIA,
          60,
          brillo(f.a, 0.1, 0.7),
        );
        break;
      }
      case 'escarcha':
        push(
          f.x,
          f.feet - 10,
          f.tono === 'violeta' ? MAGIA : HIELO,
          20,
          brillo(f.a, 0.2, 0.7) * 0.5,
        );
        break;
      case 'rayo': {
        const k = brillo(f.a, 0.05, 0.3) * tiembla(f.a * 6, 0.3);
        push(f.x1, f.y1, MAGIA, 64, k);
        push(f.x0, f.y0, VIOLETA, 40, k * 0.8);
        break;
      }
      case 'rota':
        push(f.x, f.y + f.h / 2, f.tono === 'rojo' ? FUEGO : HIELO, 44, brillo(f.a, 0.03, 0.2));
        break;
      case 'invocar':
        push(f.x, f.floor - 16, VIOLETA, 80, brillo(f.a, 0.16, 0.72) * tiembla(f.a * 4, 0.2));
        break;
      case 'brota':
        push(f.x, f.floor - 2, VIOLETA, 40, brillo(f.a, 0.1, 0.6) * 0.8);
        break;
      case 'furia': {
        const [x, y] = medio(f.spr);
        push(x, y, '#e43b44', 40, f.f * 0.55 * (0.75 + 0.25 * Math.sin(f.t * 6)));
        break;
      }
      case 'barrera': {
        const [x, y] = medio(f.spr);
        push(x, y, f.tono === 'rojo' ? FUEGO : HIELO, 34, f.f * 0.45);
        break;
      }
      case 'arde': {
        // La que arde entera, desde los pies: que alumbre el suelo y a los demás, no su cuerpo.
        const [x, y] = medio(f.spr);
        const k = f.f * tiembla(f.t, 0.25);
        if (f.entera) push(x, f.spr.feet - 2, FUEGO, 58, k * 0.5);
        else push(x, y, FUEGO, 34, k * 0.55);
        break;
      }
      case 'ascuas':
        push(f.x, f.y, FUEGO, 40, f.f * 0.8 * tiembla(f.t, 0.25));
        break;
      case 'burbujeo':
        push(f.x, f.floor - 2, VIOLETA, 36, f.f * 0.7 * tiembla(f.t, 0.2));
        break;
      case 'cripta':
        push(f.x, f.floor - 6, VIOLETA, 70, f.f * tiembla(f.t, 0.2));
        break;
      case 'helada':
        push(f.x, f.floor - 2, HIELO, 50, Math.min(1, f.a) * 0.4);
        break;
      // ---- R3 (`vfx-r3.ts`): la luz es la del color de la firma.
      case 'firma':
        push(
          f.x,
          f.floor - 2,
          luzR3(f.color),
          18 + f.rx,
          brillo(f.a, 0.15, 0.85) * 0.35 * late(f.a),
        );
        break;
      case 'icono':
        push(f.x, f.y - 4, luzR3(f.color), 20, brillo(f.a, 0.1, 0.85) * 0.5 * late(f.a));
        break;
      case 'golpe': {
        const k = f.a < 0 || f.a >= 1 ? 0 : (1 - f.a) ** 1.5;
        push(f.x, f.y, f.a < 0.12 ? '#ffffff' : luzR3(f.color), f.big ? 56 : 40, k * 0.9);
        break;
      }
      case 'parado': {
        const k = f.a < 0 || f.a >= 1 ? 0 : (1 - f.a) ** 1.2;
        push(f.x, f.y, f.a < 0.08 ? '#ffffff' : luzR3(f.color), 70, k);
        break;
      }
      case 'rasgo':
        push(f.x, f.y, f.hex, 34, brillo(f.a, 0.08, 0.7) * 0.7);
        break;
      case 'estado':
        if (f.estado === 'veneno') {
          const [x, y] = medio(f.spr);
          push(x, y - 10, '#a8e86a', 18, 0.3);
        } else if (f.estado === 'maldito')
          push(f.spr.x, f.spr.feet - f.spr.fy - 6, VIOLETA, 20, 0.45);
        else if (f.estado === 'aturdido') {
          const [x] = medio(f.spr);
          push(x, f.spr.feet - f.spr.fy - 2, SOL, 16, 0.35);
        } else if (f.estado === 'clavado') push(f.spr.x, f.spr.feet, VIOLETA, 20, 0.35);
        break;
      case 'arco':
        push(f.x1, f.floor - 2, luzR3(f.color), 22, brillo(f.a, 0.2, 0.9) * 0.4);
        break;
      case 'escudo':
        push(f.x, f.y, luzR3(f.color), 34, brillo(f.a, 0.03, 0.3));
        break;
      case 'muro':
        push(
          f.x,
          f.floor - f.h / 2,
          HIELO,
          46,
          brillo(f.a, 0.2, 0.85) * (f.golpe >= 0 && f.golpe < 0.3 ? 1 : 0.55),
        );
        break;
      case 'columna':
        push(f.x, f.floor - 10, SOL, 60, brillo(f.a, 0.12, 0.75));
        break;
      case 'cepo':
        if (f.cierra >= 0) push(f.x, f.floor - 3, VIOLETA, 36, brillo(f.cierra, 0.03, 0.3));
        break;
      case 'onda':
        push(f.x - (4 + f.a * f.len), f.floor - 2, VIOLETA, 30, brillo(f.a, 0.05, 0.6) * 0.7);
        break;
      case 'nube':
        push(f.x, f.floor - f.h / 2, '#a8e86a', 20 + f.w / 2, brillo(f.a, 0.2, 0.8) * 0.35);
        break;
      case 'bola':
        push(f.x, f.y, FUEGO, 26 + f.r * 6, 0.9 * tiembla(f.t, 0.25));
        break;
      case 'maldicion':
        if (f.a >= 0 && f.a < 1) push(f.x0 + (f.x1 - f.x0) * f.a, f.y1, VIOLETA, 30, 0.8);
        break;
      case 'rv':
        if (f.que === 'cascotes') push(f.x, f.floor - 6, HIELO, 70, brillo(f.u, 0.03, 0.4));
        else if (f.que === 'espiral') push(f.x, f.floor - 2, HIELO, 44, f.f * 0.6);
        break;
      case 'circulo':
        push(
          f.x,
          f.floor - 2,
          luzR3(f.color),
          20 + f.r,
          brillo(f.a, 0.25, 0.9) * 0.6 * tiembla(f.t, 0.2),
        );
        break;
      default:
        break;
    }
  }
  return out;
}
