/**
 * Los sitios de los jefes que su bioma no tiene (encargo `arte-jefes-visor.md`, §4), para la pelea
 * de jefe en el visor (con Beta: solo ella pone `MarchNow.lugar`, así que sin Beta nada cambia):
 *
 * - **pinares quemados** (la loma de Ceniza, el jabalí): la sierra con el pinar quemado (troncos
 *   negros pelados, pocas agujas chamuscadas, el suelo gris de ceniza, la nieve hecha ceniza y
 *   las flores, ascuas) y un tiempo «ceniza» (como el polvo, pero gris: la bruma y la luz, y
 *   copos de ceniza que caen con alguna brasa que sube);
 * - **la boca de la cueva** (la Sierpe): una cueva grande en un risco detrás del jefe, como el
 *   suceso de la cueva pero de su tamaño, para que se vea que sale de ella;
 * - **el vado** (la bestia): agua somera que cruza el camino del bosque entre el grupo y el jefe,
 *   con pasaderas, guijarros y espuma (como el arroyo de la sierra).
 */
import { PixelBuffer } from '../../art/pixel';
import { RAMPS, type Ramps } from './tonos';
import { M, Tonos, hash, hash2, noise2, type Mat } from './tonos';
import { step, type Paisaje, type Painter } from './capas';
import { SIERRA, SIERRA_RAMPS } from './capas-sierra';
import { cuevaDe } from './sucesos-sierra';
import type { Ctx } from './ctx';
import { lutOf, pack, tintColor, unpack, type Luz } from './luz';
import type { Lugar } from './marcha';
import { put } from './pintar';
import type { Encuadre } from './encuadre';

// ---------- Los pinares quemados ----------

/** Los colores del pinar quemado: carbón, ceniza y ascuas (sobre las rampas de la sierra). */
export const QUEMADO_RAMPS: Partial<Ramps> = {
  // Las agujas que quedan, chamuscadas.
  [M.pino]: ['#0c0b0e', '#16141a', '#211d22', '#2c272b', '#3a3336', '#4a4143', '#5a5052'],
  [M.hoja]: ['#120e0e', '#1d1715', '#2a211d', '#382c25', '#47382d', '#574536', '#685440'],
  [M.viejo]: ['#0a090b', '#121014', '#1a171b', '#231f23', '#2e282b', '#3a3235', '#463d3f'],
  // Los troncos, negros (con algo de brillo de carbón).
  [M.corteza]: ['#08070a', '#110f13', '#1a171b', '#252024', '#322a2d', '#40373a'],
  // El suelo: ceniza gris; la tierra, parda y apagada.
  [M.hierba]: ['#262425', '#343132', '#444041', '#575252', '#6c6664', '#837c78', '#9c948e'],
  [M.musgo]: ['#262424', '#353231', '#464240', '#5a5551', '#706a64', '#878078'],
  [M.tierra]: ['#1c1718', '#2a2223', '#3a2f2d', '#4b3d38', '#5e4c44', '#735e53', '#8a7264'],
  [M.mies]: ['#1e1a18', '#2c2622', '#3c332c', '#4e4238', '#615346', '#766554'],
  // La nieve de la sierra, hecha montones de ceniza clara.
  [M.nieve]: ['#363333', '#433f3e', '#524d4b', '#625c59', '#736c68', '#857d78'],
  // Las flores, ascuas que aún arden entre la ceniza.
  [M.flor]: ['#3a1418', '#7a1e24', '#c2361e', '#f77622', '#feae34'],
  [M.fruta]: ['#3a1418', '#7a1e24', '#c2361e', '#f77622', '#feae34'],
};

/** De qué es cada píxel de unas tonos (su material). */
const matOf = (c: number) => (c >> 4) as Mat;

/**
 * Quema una capa de la sierra: las copas se quedan en unas pocas agujas a rodales, los troncos
 * siguen, y entre medias se plantan pinos muertos (troncos pelados con muñones de rama y la punta
 * rota), más altos y más juntos cuanto más cerca.
 */
function quemar(p: Painter, s0: number, near: number): Painter {
  return (e, L, wild, seed, o) => {
    const [t, y] = p(e, L, wild, seed, o);
    const P = Math.max(1, Math.round(L / 4));
    // Lo de más arriba pintado en cada columna (para no abrir agujeros al fondo nevado).
    const top = new Int16Array(t.w).fill(t.h);
    for (let x = 0; x < t.w; x++)
      for (let yy = 0; yy < t.h; yy++)
        if (t.d[yy * t.w + x]) {
          top[x] = yy;
          break;
        }
    for (let yy = 0; yy < t.h; yy++)
      for (let x = 0; x < t.w; x++) {
        const c = t.d[yy * t.w + x]!;
        if (!c) continue;
        const m = matOf(c);
        if (m !== M.pino && m !== M.hoja && m !== M.viejo) continue;
        // Agujas a rodales (un ruido que da la vuelta con la tira); donde no quedan, se ve a
        // través (alguna rama negra suelta).
        const n = noise2(x / 4, yy / 3, seed + s0, P);
        if (n >= 0.62) continue;
        if (n >= 0.55) t.d[yy * t.w + x] = (M.corteza << 4) | 1;
        else if (yy < top[x]! + 4 || hash2(x >> 1, yy >> 1, seed + s0 + 9) < 0.85)
          t.d[yy * t.w + x] = 0;
        else t.d[yy * t.w + x] = (M.corteza << 4) | 0;
      }
    // Los pinos muertos: de pie en lo más bajo que haya pintado en su columna.
    const gap = Math.round(26 - near * 12);
    for (let k = 0, x = 3; x < L - 3; k++) {
      x += Math.round(gap * (0.6 + hash2(k, 1, seed + s0) * 0.9));
      let base = t.h - 1;
      while (base > 0 && !t.d[base * t.w + (x % L)]) base--;
      if (base < 4) continue;
      const h = Math.round((8 + near * 26) * (0.55 + hash2(k, 2, seed + s0) * 0.6));
      muerto(t, x, base, h, near > 0.5 ? 2 : 1, seed + s0 + k * 31);
    }
    return [t, y];
  };
}

/** Un pino muerto: tronco que se afina, la punta rota y en bisel, muñones de rama. */
function muerto(t: Tonos, x: number, base: number, h: number, w: number, s: number): void {
  const lean = (hash(s) - 0.5) * 0.12;
  for (let d = 0; d <= h; d++) {
    const y = base - d;
    const cx = x + Math.round(d * lean);
    const ww = d > h * 0.7 ? 1 : w;
    for (let k = 0; k < ww; k++) {
      // La luz por la izquierda: el canto de ese lado, algo más claro (carbón que brilla).
      const v = k === 0 && ww > 1 ? 3.2 : 1.4 + (hash2(cx, y, s) < 0.15 ? 1 : 0);
      t.set(cx + k, y, M.corteza, step(v, cx + k, y), true);
    }
    // Muñones: cortos, hacia arriba, a un lado u otro.
    if (d > h * 0.3 && d < h - 2 && hash2(d, 3, s) < 0.16) {
      const side = hash2(d, 4, s) < 0.5 ? -1 : ww;
      const len = 1 + Math.floor(hash2(d, 5, s) * (2 + h / 12));
      for (let j = 1; j <= len; j++)
        t.set(cx + (side < 0 ? -j : side - 1 + j), y - (j >> 1), M.corteza, j === 1 ? 2 : 1, true);
    }
  }
  // La punta rota en bisel, con un astillazo claro.
  const top = base - h;
  t.set(x + Math.round(h * lean), top - 1, M.corteza, 4, true);
  // Ceniza al pie.
  for (let k = -2; k <= w + 1; k++) if (hash2(k, 7, s) < 0.6) t.set(x + k, base, M.nieve, 2, true);
}

/** La sierra con el pinar quemado. */
export const QUEMADO: Paisaje = {
  capas: {
    ...SIERRA.capas,
    colinas: quemar(SIERRA.capas.colinas, 401, 0),
    medio: quemar(SIERRA.capas.medio, 402, 0.35),
    cerca: quemar(SIERRA.capas.cerca, 403, 0.7),
    delante: quemar(SIERRA.capas.delante, 404, 1),
  },
  // El aire, cargado de ceniza: la lejanía se pierde antes.
  haze: 1.2,
};

export const QUEMADO_BIOMA_RAMPS: Ramps = { ...RAMPS, ...SIERRA_RAMPS, ...QUEMADO_RAMPS } as Ramps;

/**
 * La ceniza en el aire: copos grises que caen despacio meciéndose (cerca, más grandes) y alguna
 * brasa que sube y se apaga. Por encima de todo, con la luz de la escena (las brasas, sin ella).
 */
export function drawCenizaAire(
  b: PixelBuffer,
  e: Encuadre,
  l: Luz,
  time: number,
  travel: number,
  k = 1,
) {
  const n = Math.round(((e.w * e.h) / 160) * k);
  const pale = tintColor(rgb(196, 190, 184), l);
  const dark = tintColor(rgb(140, 134, 130), l);
  for (let i = 0; i < n; i++) {
    const far = hash(i * 5 + 1) < 0.55;
    const v = 0.5 + hash(i * 11 + 2);
    const span = e.h + 10;
    const y = (hash(i * 7 + 3) * span + time * (far ? 5 : 9) * v) % span;
    const sway = Math.sin(time * 0.9 + i) * (far ? 2 : 4);
    const wspan = e.w + 20;
    const x0 = hash(i * 3 + 4) * wspan + sway - time * 4 - travel * (far ? 0.4 : 1.1);
    const x = Math.round((((x0 % wspan) + wspan) % wspan) - 10);
    const Y = Math.round(y - 5);
    b.set(x, Y, far ? dark : pale);
    // Los de cerca, de dos y dando vueltas.
    if (!far && Math.floor(time * 3 + i) % 2) b.set(x + 1, Y, dark);
  }
  // Brasas que suben.
  const EMB = [rgb(254, 231, 97), rgb(254, 174, 52), rgb(247, 118, 34), rgb(162, 38, 51)];
  for (let i = 0; i < Math.round(14 * k); i++) {
    const per = 2.4 + hash(i * 13 + 5) * 2;
    const u = (time / per + hash(i * 17 + 6)) % 1;
    const x = Math.round(
      ((((hash(i * 19 + 7) * e.w - travel * 1.1) % e.w) + e.w) % e.w) + Math.sin(u * 7 + i) * 3,
    );
    const Y = Math.round(e.feet + 4 - u * (e.feet * 0.7));
    if (hash(i * 23 + Math.floor(time * 8)) < 0.2) continue;
    b.set(x, Y, EMB[Math.min(3, Math.floor(u * 4))]!);
  }
}

const rgb = (r: number, g: number, b: number) => pack([r, g, b]);

// ---------- La boca de la cueva ----------

let cueva: Tonos | null = null;
/** La cueva de la Sierpe: como la del suceso, pero con la boca de su tamaño (la sierpe, ~50 px). */
export function cuevaJefe(): Tonos {
  return (cueva ??= cuevaDe(152, 74, 25, 46));
}

const colored = new Map<string, { key: string; out: PixelBuffer }>();
/** Unas tonos coloreadas con la tabla de una capa del paisaje (la luz, la bruma y la niebla). */
function paint(c: Ctx, id: string, t: Tonos, capa: 'cerca' | 'suelo', ramps: Ramps): PixelBuffer {
  const l = c.l;
  const depth = c.capas.find((x) => x.id === capa)?.depth ?? { haze: 0, fog: 0.2 };
  const key = `${l.hour.toFixed(1)}:${l.clima.fog.toFixed(2)}:${l.clima.cloud.toFixed(2)}:${l.clima.rain.toFixed(1)}:${(l.clima.dust ?? 0).toFixed(2)}:${l.night.toFixed(2)}:${t.w}x${t.h}`;
  const hit = colored.get(id);
  if (hit && hit.key === key) return hit.out;
  const lut = lutOf(l, depth, ramps);
  const out = new PixelBuffer(t.w, t.h);
  for (let i = 0; i < t.d.length; i++) out.data[i] = t.d[i] ? lut[t.d[i]!]! : 0;
  colored.set(id, { key, out });
  return out;
}

/** Dónde está el jefe en la pelea (al otro lado del grupo, como `gente.ts`). */
const bossX = (c: Ctx) => {
  const lead = Math.round(c.e.w / 2 - (c.m.home ? -1 : 1) * 8);
  return lead + (c.m.home ? -1 : 1) * 52;
};

/**
 * Lo de detrás del camino (entre los árboles de cerca y el suelo): la cueva. En la sierra, la
 * boca grande (la de la Sierpe); en los demás, `otra` (la cueva de los sucesos de su bioma), para
 * una pelea en la cueva de una expedición.
 */
export function drawLugarFondo(c: Ctx, bio: { id: string; ramps: Ramps }, otra: () => Tonos): void {
  if (c.m.lugar !== 'cueva') return;
  const sierra = bio.id === 'sierra';
  const img = paint(c, `cueva:${bio.id}`, sierra ? cuevaJefe() : otra(), 'cerca', bio.ramps);
  put(c.b, img, bossX(c) + 8, c.e.ground + 5, Math.floor(img.w / 2), img.h - 1, !!c.m.home);
}

// ---------- El vado ----------

const vados = new Map<string, Tonos>();
/**
 * El vado: el agua baja del fondo del suelo hacia delante (en diagonal, como el arroyo de la
 * sierra) y cruza el camino; somera, con guijarros en el fondo, espuma donde rompe contra las
 * pasaderas y las orillas de barro y cantos.
 */
export function vadoDe(e: Encuadre): Tonos {
  const k = `${e.w}x${e.h}`;
  let t = vados.get(k);
  if (t) return t;
  const y0 = e.ground + 4;
  const H = e.h - y0;
  const W = 96;
  t = new Tonos(W, H);
  const path = e.feet - y0 - 1;
  const s = 517;
  for (let y = 0; y < H; y++) {
    // Más ancho cuanto más cerca (perspectiva) y algo torcido.
    const cx = W / 2 - (path - y) * 0.55 + Math.sin(y * 0.3 + 1) * 1.5;
    const hw = 7 + y * 0.35;
    for (let x = Math.floor(cx - hw - 4); x <= cx + hw + 4; x++) {
      const d = x - cx;
      const ad = Math.abs(d);
      if (ad >= hw + 1) {
        // Las orillas: barro mojado y cantos.
        if (ad < hw + 4 && hash2(x, y, s) < 0.75 - (ad - hw) * 0.15)
          t.set(x, y, hash2(x, y, s + 1) < 0.35 ? M.roca : M.tierra, d < 0 ? 3 : 1, false);
        continue;
      }
      if (ad >= hw) {
        t.set(x, y, M.roca, d < 0 ? 4 : 2);
        continue;
      }
      // Vetas a lo ancho (la corriente), espuma en las crestas y algún guijarro del fondo.
      const rip = noise2(x / 6, y * 0.9, s + 2);
      const peb = hash2(x >> 2, y >> 1, s + 3) < 0.04;
      if (rip > 0.82) t.set(x, y, M.nieve, rip > 0.9 ? 5 : 3);
      else if (peb && ad < hw - 2) t.set(x, y, M.roca, 1);
      else
        t.set(
          x,
          y,
          M.agua,
          Math.round(1.6 + (d > 0 ? 0.6 : 0) + (rip > 0.6 ? 1 : rip < 0.3 ? -1 : 0)),
        );
    }
    // Pasaderas: cuatro piedras planas en la fila del camino, con la espuma detrás.
    if (Math.abs(y - path) < 0.5) {
      for (const f of [-0.75, -0.25, 0.25, 0.75]) {
        const px = Math.round(cx + f * hw);
        for (let j = -1; j <= 1; j++) {
          t.set(px + j, y - 1, M.roca, j < 0 ? 5 : j === 0 ? 4 : 3);
          t.set(px + j, y, M.roca, j < 0 ? 3 : 2);
        }
        t.set(px - 2, y, M.nieve, 4);
        t.set(px - 1, y + 1, M.nieve, 5);
        t.set(px + 1, y + 1, M.agua, 1);
      }
    }
  }
  vados.set(k, t);
  return t;
}

/** El vado, pintado sobre el suelo entre el grupo y el jefe. */
export function drawVado(c: Ctx, ramps: Ramps): void {
  if (c.m.lugar !== 'vado') return;
  const t = vadoDe(c.e);
  const img = paint(c, `vado:${t.w}x${t.h}`, t, 'suelo', ramps);
  const lead = Math.round(c.e.w / 2 - (c.m.home ? -1 : 1) * 8);
  const x = lead + (c.m.home ? -1 : 1) * 18;
  put(c.b, img, x, c.e.ground + 4 + img.h - 1, Math.floor(img.w / 2), img.h - 1, !!c.m.home);
  // El agua corre: brillos que bajan por la corriente.
  for (let i = 0; i < 10; i++) {
    const u = (c.time * 0.5 + hash(i * 7 + 1)) % 1;
    const y = c.e.ground + 4 + Math.round(u * img.h);
    const yy = y - (c.e.ground + 4);
    const path = c.e.feet - (c.e.ground + 4) - 1;
    const cx =
      x - img.w / 2 + img.w / 2 - (path - yy) * 0.55 + (hash(i * 3) - 0.5) * (8 + yy * 0.5);
    if (!c.b.inside(Math.round(cx), y)) continue;
    const [r, g, bl] = unpack(c.b.data[y * c.b.w + Math.round(cx)]!);
    c.b.data[y * c.b.w + Math.round(cx)] = pack([
      r + (230 - r) * 0.5,
      g + (240 - g) * 0.5,
      bl + (250 - bl) * 0.5,
    ]);
  }
}

/** El lugar del jefe, si lo hay (para las claves de las cachés). */
export const lugarKey = (l?: Lugar) => l ?? '';
