// La maqueta del golpe nuevo de cada jefe en su revancha (`docs/combate-rumbo.md`), con los dibujos,
// el escenario y los efectos del visor. Nada de esto está en el juego.
// `node tools/textos/esbuild.mjs tools/revanchas.ts revanchas <carpeta> [escena]` deja los fotogramas
// de cada escena (`<id>/0000.png…`).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { bossFoeArt } from '../src/art/bossCalco';
import { tinyMask } from '../src/art/digits';
import { minionArt } from '../src/art/expFoes';
import { crecido } from '../src/art/crecido';
import type { BossKind } from '../src/data/bosses';
import type { FoeArt, FoePose } from '../src/art/foes';
import { FEET_Y, fightSprites, HAND, type FightPose } from '../src/art/heroes/hero';
import { PixelBuffer } from '../src/art/pixel';
import type { Heading } from '../src/core/model';
import { setBeta } from '../src/core/motor/beta';
import type { ClassId } from '../src/core/party';
import { giroDe, posturaDe } from '../src/world/enMano';
import { ESCRITORIO } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import { escenaDe } from '../src/world/visor/galeria';
import { foeFrame, heroOf, SWING } from '../src/world/visor/gente';
import { iluminar, lucesDe } from '../src/world/visor/luces';
import { tintColor } from '../src/world/visor/luz';
import { luzKey, put, putRot, tinted } from '../src/world/visor/pintar';
import { drawFxGlow, drawFxScene, drawFxSuelo, type Fx } from '../src/world/visor/vfx';
import { drawFuego } from '../src/world/visor/vfx-fuego';
import type { ColorR3 } from '../src/core/movimientos';
import { col, dot, type Spr } from '../src/world/visor/vfx-util';
import { WEAPONS, type WeaponId } from '../src/world/weapons';
import { png } from './visor-png';

const FPS = 15;
const DUR = 6;
/** Lo que crecen en la revancha. */
const CRECE = 1.2;
const AVISA = 0.5;
const PEGA = 2.1;

const entre = (s: number, a: number, b: number) => s >= a && s < b;
const tramo = (s: number, a: number, b: number) => Math.max(0, Math.min(1, (s - a) / (b - a)));
const at = (s: number, t0: number, d: number) => (s - t0) / d;

const HEROES: { cls: ClassId; x: number; arma: WeaponId; z: number }[] = [
  { cls: 'explorador', x: 34, arma: 'arco', z: 0 },
  { cls: 'mago', x: 64, arma: 'baston', z: 2 },
  { cls: 'picaro', x: 146, arma: 'daga', z: -3 },
  { cls: 'guerrero', x: 122, arma: 'espada', z: 3 },
];

function cifra(b: PixelBuffer, n: string, x: number, y: number, color: string) {
  const m = tinyMask(n);
  const x0 = Math.round(x - m.w / 2);
  const on = (i: number, j: number) => i >= 0 && j >= 0 && i < m.w && j < 5 && m.on(i, j);
  for (let j = -1; j <= 5; j++)
    for (let i = -1; i <= m.w; i++) {
      if (on(i, j)) dot(b, x0 + i, y + j, col(color));
      else if (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))
        dot(b, x0 + i, y + j, col('#181425'));
    }
}
/** Pasa el dibujo a frío (aterido) o a violeta (sin fuerza); `k`, cuánto. */
function teñido(src: PixelBuffer, [R, G, B]: [number, number, number], k: number): PixelBuffer {
  const o = src.clone();
  for (let i = 0; i < o.data.length; i++) {
    const c = o.data[i]!;
    const [r, g, bl] = [c & 255, (c >> 8) & 255, (c >> 16) & 255];
    if (!(c >>> 24) || r + g + bl < 150) continue;
    const m = (v: number, a: number) => Math.round(v + (a - v) * k);
    o.data[i] = ((c >>> 24) << 24) | (m(bl, B) << 16) | (m(g, G) << 8) | m(r, R);
  }
  return o;
}

interface Golpe {
  t: number;
  a: number;
  n: number | string;
  color?: string;
  /** La cifra, a un lado. */
  dx?: number;
}
/** Lo que le pasa a un héroe en este instante. */
interface Hero {
  oculto?: boolean;
  x?: number;
  sube?: number;
  left?: boolean;
  quieto?: boolean;
  tono?: [[number, number, number], number];
}
/** Dónde y cómo está el jefe. */
interface Jefe {
  x?: number;
  sube?: number;
  left?: boolean;
  pose?: [FoePose, number];
  /** Cuánto tiembla la pantalla (px). */
  tiembla?: number;
  /** Lo que asoma del suelo (1, entero). */
  asoma?: number;
}
interface Escena {
  heading: Heading;
  hour: number;
  quien: BossKind;
  color: ColorR3;
  /** Lo que dura (s). */
  dur?: number;
  a: number[];
  golpes: Golpe[];
  x?: number;
  jefe?: (s: number, floor: number) => Jefe;
  hero?: (i: number, s: number) => Hero;
  /** Efectos del visor y, encima de todo, lo dibujado a mano. */
  fx?: (s: number, floor: number, de: (i: number) => Spr) => Fx[];
  otros?: (s: number, floor: number) => { img: PixelBuffer; x: number; feet: number; fx: number }[];
  suelo?: (b: PixelBuffer, s: number, floor: number) => void;
  encima?: (
    b: PixelBuffer,
    s: number,
    floor: number,
    de: (i: number) => Spr,
    tragado?: Spr,
  ) => void;
}
/** El bloque de hielo: cuándo lo marcas, cuándo se rompe y el daño que lleva. */
const MARCA = 3.9;
const ROTO = 6.1;
const dano = (s: number) =>
  [4.5, 4.8, 5.1, 5.7, 6].reduce((a, t) => a + tramo(s, t, t + 0.1) * 0.2, 0);
/** Cuándo le llega a cada uno la onda del mazazo. */
const LLEGA = HEROES.map((h) => PEGA + 0.14 + (222 - h.x) / 215);
const suave = (k: number) => k * k * (3 - 2 * k);
const azar = (n: number) => {
  const r = Math.sin(n * 91.7) * 43758.5;
  return r - Math.floor(r);
};
/** Una piedra suelta: tres formas, con luz arriba y sombra abajo. */
const PIEDRAS = [
  ['.ab.', 'abbc', 'bccd', '.dd.'],
  ['.aa', 'abc', 'cd.'],
  ['ab', 'cd'],
];
const TONOS: Record<string, string> = { a: '#ead4aa', b: '#b9a583', c: '#8a7660', d: '#4a3b34' };
function piedra(b: PixelBuffer, x: number, y: number, forma: number, gira: boolean) {
  PIEDRAS[forma]!.forEach((f, j) =>
    [...f].forEach((c, i) => {
      if (c !== '.') dot(b, x + (gira ? f.length - 1 - i : i), y + j, col(TONOS[c]!));
    }),
  );
}
/** El suelo se levanta en una onda que corre hacia la izquierda: son sus propios píxeles, no un dibujo encima. */
function oleada(b: PixelBuffer, x0: number, floor: number, u: number) {
  if (u <= 0 || u > 1.15) return;
  const src = b.clone();
  const centro = x0 - u * 215;
  const fuerza = Math.min(1, u / 0.12) * (1 - u * 0.55);
  for (let x = Math.max(0, Math.round(centro - 26)); x < Math.min(b.w, x0 + 6); x++) {
    // Una cresta con la cara de delante empinada, y dos arrugas más bajas detrás.
    const d = x - centro;
    const cresta = d < 0 ? Math.max(0, 1 + d / 13) : Math.exp(-d / 15);
    const arruga = d > 0 ? Math.max(0, Math.cos(d / 6.5)) * Math.exp(-d / 30) * 0.45 : 0;
    // Las losas se parten: cada trozo sube a su altura.
    const losa = azar(Math.floor((x + 3) / 7) + 60) * 3 * cresta;
    const h = Math.round((cresta * 11 + arruga * 7 + losa) * fuerza);
    if (h <= 0) continue;
    const hueco = Math.max(0.42, 0.95 - h * 0.09);
    for (let y = floor - 5; y <= floor + 9; y++) {
      const c = src.data[y * b.w + x]!;
      const Y = y - h;
      const canto = y === floor - 5;
      // El canto coge luz; la cara que mira a los tuyos, sombra.
      const k = canto ? 1.3 : d < -2 ? 0.72 : 1;
      dot(b, x, Y, luzDe(c, k));
    }
    // Lo que queda debajo: tierra oscura, con la textura del propio suelo.
    for (let y = floor + 10 - h; y <= floor + 9; y++)
      dot(b, x, y, luzDe(src.data[y * b.w + x]!, hueco + ((x * 7 + y * 3) % 5) * 0.03));
    if ((x + 3) % 7 === 0 && cresta > 0.4)
      for (let y = floor - 4; y <= floor + 1 + azar(x) * 5; y++)
        dot(b, x, y - h, luzDe(src.data[y * b.w + x]!, 0.5));
  }
}
const luzDe = (c: number, k: number) => {
  const m = (v: number) => Math.min(255, Math.round((v & 255) * k));
  return ((255 << 24) | (m(c >> 16) << 16) | (m(c >> 8) << 8) | m(c)) >>> 0;
};
const jabato = minionArt('jabato');
const X0 = 230;

const ESCENAS: Record<string, Escena> = {
  // Salta por encima de los de delante, se queda detrás un momento y vuelve.
  bestia: {
    heading: 'bosque',
    hour: 17,
    quien: 'bestia',
    color: 'rojo',
    a: [1],
    golpes: [
      { t: 2.75, a: 1, n: 38 },
      { t: 3.7, a: 1, n: 17 },
    ],
    jefe: (s) => {
      const ida = tramo(s, PEGA, PEGA + 0.6);
      const vuelta = tramo(s, 4.5, 5.1);
      const k = suave(ida) - suave(vuelta);
      const vuela = (ida > 0 && ida < 1) || (vuelta > 0 && vuelta < 1);
      const alto = vuela ? Math.sin(Math.PI * (vuelta > 0 ? vuelta : ida)) * 34 : 0;
      const pose: [FoePose, number] | undefined = vuela
        ? ['strike', 0.4]
        : entre(s, 3.4, 3.9)
          ? ['strike', tramo(s, 3.4, 3.9) * 0.99]
          : undefined;
      return { x: X0 - k * (X0 - 92), sube: alto, ...(pose ? { pose } : {}) };
    },
    fx: (s, floor, de) => [
      { k: 'dust', x: 92, y: floor, a: at(s, PEGA + 0.6, 0.6), w: 22 },
      { k: 'claw', x: de(1).x + 2, y: floor - 14, dir: 1, a: at(s, 2.75, 0.45) },
      { k: 'claw', x: de(1).x + 2, y: floor - 14, dir: 1, a: at(s, 3.7, 0.45) },
      { k: 'dust', x: X0, y: floor, a: at(s, 5.1, 0.6), w: 22 },
    ],
  },
  // Manda callar: cuatro segundos sin especiales.
  archivero: {
    heading: 'ruinas',
    hour: 12,
    quien: 'archivero',
    color: 'azul',
    a: [0, 1, 2, 3],
    // Cada uno, cuando le llega la onda.
    golpes: [0, 1, 2, 3].map((a) => ({ t: LLEGA[a]!, a, n: 6 })),
    x: 240,
    jefe: (s) => ({ tiembla: s > PEGA + 0.12 ? 3 * (1 - tramo(s, PEGA + 0.12, PEGA + 0.65)) : 0 }),
    fx: (s, floor) => [
      { k: 'dust', x: 222, y: floor, a: at(s, PEGA + 0.12, 0.8), w: 34 },
      ...[0, 1, 2, 3, 4, 5].map((i): Fx => ({
        k: 'dust',
        x: 190 - i * 32,
        y: floor,
        a: at(s, PEGA + 0.28 + i * 0.15, 0.6),
        w: 18,
      })),
    ],
    suelo: (b, s, floor) => oleada(b, 222, floor, s - PEGA - 0.14),
    hero: (i, s) => (s > LLEGA[i]! ? { tono: [[150, 130, 170], 0.25] } : {}),
    encima: (b, s, floor, de) => {
      const u0 = s - PEGA - 0.12;
      const [mx, my] = [222, floor + 1];
      if (u0 > 0) {
        // Las grietas del mazazo: se abren de golpe y se quedan.
        const largo = tramo(u0, 0, 0.18);
        const luz = u0 < 0.3;
        for (const [dx, dy, n] of [
          [-1, 0.1, 44],
          [-1, 0.35, 26],
          [1, 0.2, 18],
          [-0.8, -0.12, 30],
          [0.5, 0.5, 14],
        ] as const) {
          let y = my;
          for (let k = 0; k < n * largo; k++) {
            y += dy + (azar(k + n) - 0.5) * 0.9;
            const X = Math.round(mx + dx * k);
            dot(b, X, Math.round(y), col('#181425'));
            dot(b, X, Math.round(y) + 1, col(luz ? '#2ce8f5' : '#3a4466'));
          }
        }
        // El fogonazo del golpe.
        if (u0 < 0.14)
          for (let k = 0; k < 14; k++) {
            const g = -Math.PI * (k / 13);
            for (let d = 4; d < 22 + (k % 3) * 8; d++)
              dot(
                b,
                Math.round(mx + Math.cos(g) * d),
                Math.round(my + Math.sin(g) * d),
                col(d < 12 ? '#ffffff' : '#ead4aa'),
              );
          }
        // Cascotes: piedras con su luz y su sombra, que caen y rebotan.
        for (let k = 0; k < 18; k++) {
          const t = u0 / (0.75 + azar(k) * 0.5);
          if (t >= 1) continue;
          const x = Math.round(mx + (azar(k + 3) - 0.62) * 96 * t);
          const y = Math.round(
            my - Math.abs(Math.sin(Math.PI * t * 1.3)) * (12 + azar(k + 7) * 32) * (1 - t * 0.5),
          );
          piedra(b, x, y, k % 3, Math.floor(t * 8 + k) % 2 === 0);
        }
      }
      // Hojas de libro que vuelan.
      for (let i = 0; i < 16; i++) {
        const u = (s - PEGA - i * 0.03) / 1.6;
        if (u <= 0 || u >= 1) continue;
        const x = 222 - u * (120 + azar(i) * 90);
        const y = floor - 50 + azar(i + 9) * 34 + Math.sin(u * 9 + i) * 5 + u * 14;
        const w = Math.sin(u * 14 + i) > 0 ? 4 : 2;
        b.rect(Math.round(x), Math.round(y), w, 3, col('#ead4aa'));
        b.rect(Math.round(x), Math.round(y) + 1, w, 1, col('#c28569'));
      }
      if (s < DUR - 0.2)
        for (const i of [0, 1, 2, 3]) {
          if (s < LLEGA[i]! + 0.35) continue;
          const x = Math.round(de(i).x) - 4;
          const y = floor - 41 + HEROES[i]!.z;
          b.rect(x - 1, y - 1, 11, 11, col('#181425'));
          b.rect(x, y, 9, 9, col('#68386c'));
          b.line(x + 1, y + 1, x + 7, y + 7, col('#ffffff'));
          b.line(x + 7, y + 1, x + 1, y + 7, col('#ffffff'));
        }
    },
  },
  // El remolino: mete delante a los de atrás.
  ahogado: {
    heading: 'marismas',
    hour: 10,
    quien: 'ahogado',
    color: 'morado',
    a: [0, 1],
    golpes: [
      { t: 3, a: 0, n: 12 },
      { t: 3.15, a: 1, n: 12 },
      { t: 4, a: 1, n: 19 },
    ],
    hero: (i, s) => {
      if (i > 1) return {};
      const k = suave(tramo(s, PEGA + 0.15, PEGA + 0.9)) - suave(tramo(s, 4.7, 5.7));
      const x0 = HEROES[i]!.x;
      return {
        x: x0 + k * (168 - i * 12 - x0),
        quieto: entre(s, PEGA, 3.2),
        left: s > 4.7 && s < 5.7,
        tono: [[60, 140, 170], entre(s, PEGA + 0.4, 4.7) ? 0.3 : 0],
      };
    },
    suelo: (b, s, floor) => {
      const f = Math.min(tramo(s, AVISA + 0.6, PEGA + 0.2), tramo(4.9 - s, 0, 0.6));
      if (f <= 0) return;
      for (let r = 1; r <= 4; r++)
        for (let j = 0; j < 90; j++) {
          const g = (j / 90) * Math.PI * 2 + s * 5 + r * 1.3;
          if ((j + r * 7) % 30 > 19) continue;
          const R = r * 9 * f;
          dot(
            b,
            Math.round(158 + Math.cos(g) * R),
            Math.round(floor + 1 + Math.sin(g) * R * 0.22),
            col(j % 5 === 0 ? '#ffffff' : r % 2 ? '#2ce8f5' : '#0099db'),
          );
        }
    },
    encima: (b, s, floor) => {
      // El agua que tira de ellos, hacia el jefe.
      const f = tramo(s, PEGA, PEGA + 0.2) * tramo(3.2 - s, 0, 0.3);
      for (let i = 0; i < 46 * f; i++) {
        const u = (s * 1.5 + azar(i)) % 1;
        const x = Math.round(28 + u * 130);
        const y = Math.round(floor - 2 - azar(i + 40) * 20 * (1 - u));
        b.rect(x, y, 5, 1, col(i % 3 ? '#2ce8f5' : '#ffffff'));
      }
    },
  },
  // Se mete bajo tierra y sale debajo de uno.
  sierpe: {
    heading: 'sierra',
    hour: 14,
    quien: 'sierpe',
    color: 'rojo',
    a: [0],
    golpes: [{ t: 3.55, a: 0, n: 44 }],
    jefe: (s) => {
      const baja = tramo(s, PEGA, PEGA + 0.5);
      const sube = tramo(s, 3.45, 3.75);
      const seva = tramo(s, 4.5, 4.9);
      const vuelve = tramo(s, 5.2, 5.6);
      if (sube <= 0) return { asoma: 1 - baja };
      if (vuelve <= 0) return { x: 62, asoma: sube - seva, pose: ['strike', sube * 0.9] };
      return { asoma: vuelve };
    },
    hero: (i, s) => {
      if (i !== 0) return {};
      const k = tramo(s, 3.5, 4.2);
      return k > 0 && k < 1
        ? { sube: Math.sin(Math.PI * k) * 26, quieto: true, x: 34 - k * 8 }
        : k >= 1
          ? { x: 26 }
          : {};
    },
    fx: (s, floor) => [
      { k: 'firma', x: 34, floor, rx: 11, color: 'rojo', a: at(s, 2.7, 0.8) },
      { k: 'dust', x: X0, y: floor, a: at(s, PEGA, 0.6), w: 26 },
      { k: 'dust', x: 48, y: floor, a: at(s, 3.45, 0.7), w: 30 },
      { k: 'dust', x: 62, y: floor, a: at(s, 4.5, 0.6), w: 22 },
      { k: 'dust', x: X0, y: floor, a: at(s, 5.2, 0.6), w: 26 },
    ],
    encima: (b, s, floor) => {
      // El montón de tierra que corre por debajo.
      const k = tramo(s, PEGA + 0.4, 3.45);
      if (k <= 0 || k >= 1) return;
      const cx = X0 - k * (X0 - 48);
      for (let i = 0; i < 26; i++) {
        const x = Math.round(cx - 13 + i);
        const h = Math.max(
          0,
          Math.round(
            Math.sqrt(Math.max(0, 1 - ((i - 13) / 13) ** 2)) * 6 + azar(i + Math.floor(s * 10)) * 2,
          ),
        );
        for (let y = 0; y < h; y++)
          dot(
            b,
            x,
            Math.round(floor + 3 - y),
            col(y === h - 1 ? '#e4a672' : y > 2 ? '#b86f50' : '#733e39'),
          );
      }
      for (let i = 0; i < 40; i++) {
        const x = cx + 16 + i * 4;
        if (x < X0) dot(b, Math.round(x), floor + 3 - (i % 2), col('#733e39'));
      }
    },
  },
  // Otro golpe para la sierpe: se traga a uno y lo escupe cuando le hacen bastante daño.
  engullir: {
    heading: 'sierra',
    hour: 14,
    quien: 'sierpe',
    color: 'rojo',
    a: [2],
    dur: 7,
    golpes: [
      { t: 3.6, a: -1, n: 8, color: '#63c74d', dx: -34 },
      { t: 4.4, a: -1, n: 8, color: '#63c74d', dx: -34 },
      { t: 3.9, a: -1, n: 21, color: '#ffffff' },
      { t: 4.5, a: -1, n: 17, color: '#ffffff' },
      { t: 5, a: -1, n: 30, color: '#ffffff' },
    ],
    jefe: (s) => {
      const k = suave(tramo(s, PEGA, PEGA + 0.35)) - suave(tramo(s, 2.9, 3.4));
      const escupe = entre(s, 5.2, 5.7);
      return {
        x: X0 - k * 80,
        ...(escupe ? { pose: ['strike', tramo(s, 5.2, 5.7) * 0.99] as [FoePose, number] } : {}),
        ...(s > 3.1 && s < 5.2 ? { pose: ['idle', 0] as [FoePose, number] } : {}),
      };
    },
    hero: (i, s) => {
      if (i !== 2) return {};
      if (entre(s, PEGA + 0.4, 5.35)) return { oculto: true };
      const k = tramo(s, 5.35, 5.95);
      return {
        quieto: s > PEGA && s < 6.3,
        ...(k > 0 && k < 1
          ? { x: 196 - k * 50, sube: 24 * (1 - k) + Math.sin(Math.PI * k) * 14 }
          : {}),
        tono: [[90, 190, 90], s > 5.35 ? 0.4 : 0],
      };
    },
    fx: (s, floor) => [
      { k: 'mordisco', x: 146, y: floor - 16, dir: -1, a: at(s, PEGA + 0.3, 0.4) },
      { k: 'dust', x: 150, y: floor, a: at(s, PEGA + 0.35, 0.6), w: 22 },
      { k: 'dust', x: 146, y: floor, a: at(s, 5.95, 0.6), w: 18 },
    ],
    encima: (b, s, floor, _de, tragado) => {
      if (entre(s, 3, 5.3) && tragado) {
        // Se le nota dentro: la silueta que patalea en la barriga.
        const img = tragado.img;
        const [x0, y0] = [X0 - 4, floor - 36 + Math.round(Math.sin(s * 9))];
        for (let y = 4; y < img.h; y++)
          for (let x = 0; x < img.w; x++)
            if (img.data[y * img.w + x]! >>> 24) dot(b, x0 + x, y0 + y, col('#3e1a2e'));
        // Lo que falta para que lo escupa.
        const k = 1 - tramo(s, 3.9, 4) * 0.3 - tramo(s, 4.5, 4.6) * 0.25 - tramo(s, 5, 5.1) * 0.45;
        b.rect(X0 - 21, floor - 78, 42, 5, col('#181425'));
        b.rect(X0 - 20, floor - 77, Math.round(40 * k), 3, col('#63c74d'));
      }
      const u = tramo(s, 5.35, 6);
      if (u > 0 && u < 1)
        for (let i = 0; i < 24; i++) {
          const x = 200 - u * (20 + azar(i) * 50);
          const y = floor - 40 + azar(i + 5) * 12 + u * u * 34 - Math.sin(Math.PI * u) * 8;
          b.rect(Math.round(x), Math.round(y), 2, 2, col(i % 3 ? '#63c74d' : '#a7f070'));
        }
    },
  },
  // Tres jabatos en llamas cruzan el campo: primero a los de delante, después a los de atrás.
  jabali: {
    heading: 'ruinas',
    hour: 18.5,
    quien: 'jabali',
    color: 'rojo',
    a: [0, 1, 2, 3],
    golpes: [
      { t: 2.95, a: 2, n: 16 },
      { t: 3.1, a: 3, n: 16 },
      { t: 3.55, a: 1, n: 16 },
      { t: 3.8, a: 0, n: 16 },
    ],
    otros: (s, floor) =>
      [0, 1, 2].flatMap((i) => {
        const x = 330 - (s - PEGA - i * 0.42) * 190;
        if (s < PEGA || x < -40 || x > 330) return [];
        const img = foeFrame(jabato, Math.floor(s * 10 + i) % 2 ? 'walk1' : 'walk2', 0, s);
        return [{ img, x, feet: floor + [4, -2, 2][i]!, fx: jabato.foot }];
      }),
    hero: (i, s) => {
      const g = [3.8, 3.55, 2.95, 3.1][i]!;
      return entre(s, g, g + 0.35)
        ? { sube: Math.sin(Math.PI * tramo(s, g, g + 0.35)) * 8, quieto: true }
        : {};
    },
    fx: (s, floor) => [
      ...(s > PEGA + 0.6
        ? [
            {
              k: 'brasas' as const,
              x: 60,
              y: floor - 3,
              w: 120,
              h: 5,
              a: 0.15 + ((s * 0.5) % 0.6),
              seed: 4,
              n: 22,
            },
          ]
        : []),
    ],
  },
  // Una reverencia, y uno de los tuyos pega a los tuyos.
  reina: {
    heading: 'ruinas',
    hour: 19.5,
    quien: 'reina',
    color: 'morado',
    a: [3],
    golpes: [
      { t: 3.15, a: 2, n: 21 },
      { t: 4.25, a: 2, n: 21 },
    ],
    hero: (i, s) => {
      if (i !== 3) return {};
      const k = suave(tramo(s, PEGA + 0.3, PEGA + 0.7)) - suave(tramo(s, 5, 5.5));
      return {
        x: 122 + k * 46,
        left: entre(s, PEGA + 0.5, 5.2),
        tono: [[181, 80, 136], entre(s, PEGA + 0.2, 5) ? 0.35 : 0],
      };
    },
    encima: (b, s, floor, de) => {
      // Los hilos, de su mano a los brazos del hechizado.
      if (!entre(s, PEGA, 5)) return;
      const h = de(3);
      const k = tramo(s, PEGA, PEGA + 0.3);
      const [x0, y0] = [212, floor - 40];
      for (const [dx, dy] of [
        [-6, -18],
        [0, -26],
        [6, -18],
      ] as const)
        for (let i = 0; i < 60 * k; i++) {
          const u = i / 60;
          const x = x0 + (h.x + dx - x0) * u;
          const y =
            y0 + (h.feet + dy - y0) * u - Math.sin(Math.PI * u) * (22 + Math.sin(s * 6 + dx) * 2);
          dot(
            b,
            Math.round(x),
            Math.round(y),
            col((i + Math.floor(s * 20)) % 9 === 0 ? '#ffffff' : '#ff8ad8'),
          );
        }
    },
  },
  // Encierra a uno en hielo: los demás lo rompen a golpes.
  dragona: {
    heading: 'sierra',
    hour: 11,
    quien: 'dragona',
    color: 'morado',
    a: [3],
    dur: 8,
    golpes: [
      { t: PEGA + 0.35, a: 3, n: 14 },
      ...[4.5, 4.8, 5.1, 5.7, 6].map((t, i) => ({
        t,
        a: 3,
        n: [18, 12, 15, 18, 22][i]!,
        color: '#ffffff',
        dx: 22,
      })),
    ],
    x: 262,
    hero: (i, s) => {
      if (i === 3)
        return entre(s, PEGA + 0.3, ROTO) ? { quieto: true, tono: [[150, 210, 245], 0.5] } : {};
      // Con el bloque marcado, el pícaro se da la vuelta y los de lejos le tiran.
      return i === 2 && entre(s, MARCA + 0.2, ROTO + 0.2) ? { left: true, x: 142 } : {};
    },
    fx: (s, floor) =>
      [4.2, 5.4].flatMap((t): Fx[] => [
        { k: 'bolt', what: 'flecha', x0: 42, x1: 112, y: floor - 14, a: at(s, t, 0.3) },
        { k: 'bolt', what: 'orbe', x0: 72, x1: 112, y: floor - 16, a: at(s, t + 0.6, 0.3) },
      ]),
    encima: (b, s, floor, de) => {
      const h = de(3);
      const x0 = Math.round(h.x) - 12;
      const k = tramo(s, PEGA + 0.2, PEGA + 0.6);
      if (k > 0 && s < ROTO) {
        const alto = Math.round(38 * k);
        const roto = Math.floor(dano(s) * 4);
        for (let y = 0; y < alto; y++)
          for (let x = 0; x < 25; x++) {
            const cima = 38 - Math.abs(x - 12) * 0.6 - (x % 7 === 0 ? 3 : 0);
            if (y > cima) continue;
            const X = x0 + x;
            const Y = floor + 4 - y;
            const orilla = x === 0 || x === 24 || y >= cima - 1 || y === 0;
            if (orilla) dot(b, X, Y, col('#ffffff'));
            else if ((x + y) % 11 < 2) dot(b, X, Y, col('#ffffff'));
            else if ((x + y) % 2) dot(b, X, Y, col(x > 16 ? '#0099db' : '#8be9ff'));
          }
        for (let r = 0; r < roto; r++) {
          let cx = x0 + 4 + r * 6;
          const cy = floor - 34;
          for (let i = 0; i < 26; i++) {
            dot(b, cx, cy + i, col('#124e89'));
            cx += azar(i + r * 31) > 0.5 ? 1 : -1;
          }
        }
        // Lo que le queda al hielo.
        b.rect(x0 + 1, floor - 45, 24, 4, col('#181425'));
        b.rect(x0 + 2, floor - 44, Math.round(22 * (1 - dano(s))), 2, col('#8be9ff'));
      }
      // Lo marcas con un toque: la flecha blanca de siempre, sobre el bloque.
      const toque = tramo(s, MARCA - 0.35, MARCA + 0.25);
      if (toque > 0 && toque < 1)
        for (let i = 0; i < 40; i++) {
          const g = (i / 40) * Math.PI * 2;
          const R = 5 + toque * 12;
          dot(
            b,
            Math.round(h.x + Math.cos(g) * R),
            Math.round(floor - 14 + Math.sin(g) * R),
            col('#ffffff'),
          );
        }
      if (entre(s, MARCA, ROTO)) {
        const y = floor - 57 + (Math.floor(s * 4) % 2);
        for (let i = 0; i < 6; i++) {
          b.rect(x0 + 12 - (6 - i), y + i, 13 - i * 2, 1, col('#181425'));
          if (i < 5) b.rect(x0 + 13 - (5 - i), y + i, 9 - i * 2, 1, col('#ffffff'));
        }
      }
      const u = tramo(s, ROTO, ROTO + 0.7);
      if (u > 0 && u < 1)
        for (let i = 0; i < 26; i++) {
          const g = azar(i) * Math.PI * 2;
          const x = h.x + Math.cos(g) * u * 34;
          const y = floor - 16 + Math.sin(g) * u * 18 + u * u * 22;
          b.rect(
            Math.round(x),
            Math.round(Math.min(y, floor + 3)),
            2,
            2,
            col(i % 3 ? '#8be9ff' : '#ffffff'),
          );
        }
    },
  },
};

const artes = new Map<BossKind, FoeArt>();
const arteDe = (k: BossKind) => {
  let a = artes.get(k);
  if (!a) artes.set(k, (a = crecido(bossFoeArt(k), CRECE)));
  return a;
};

function cuadro(v: Visor, e: Escena, s: number): PixelBuffer {
  const m = escenaDe({ heading: e.heading, hour: e.hour });
  const b = v.frame(m, s, { hour: e.hour });
  const l = v.luz(m, { hour: e.hour });
  const lk = luzKey(l);
  const floor = v.e.feet;
  const quien = arteDe(e.quien);
  const j = e.jefe?.(s, floor) ?? {};
  let [foe, u]: [FoePose, number] = ['idle', 0];
  if (entre(s, AVISA, PEGA)) [foe, u] = ['windup', tramo(s, AVISA, PEGA)];
  else if (entre(s, PEGA, PEGA + 1)) [foe, u] = ['strike', tramo(s, PEGA, PEGA + 1) * 0.99];
  if (j.pose) [foe, u] = j.pose;
  let qimg = tinted(foeFrame(quien, foe, u, s), l, lk);
  const alto = qimg.h;
  const asoma = j.asoma ?? 1;
  const qx = j.x ?? e.x ?? X0;
  if (asoma < 1) qimg = qimg.crop(0, 0, qimg.w, Math.max(1, Math.round(qimg.h * asoma)));
  const q: Spr = {
    img: qimg,
    x: qx,
    feet: floor - (j.sube ?? 0),
    fx: quien.foot,
    fy: qimg.h - 1,
    left: !(j.left ?? false),
  };
  const heroes = HEROES.map((h, i) => {
    const hh = e.hero?.(i, s) ?? {};
    let x = hh.x ?? h.x;
    const p = (s + i * 0.55) % 1.8;
    let pose: FightPose = entre(p, 1, 1.3) ? 'windup' : entre(p, 1.3, 1.6) ? 'strike' : 'ready';
    const tocado = e.golpes.some((g) => g.a === i && entre(s, g.t, g.t + 0.3));
    if (tocado || hh.quieto) pose = 'ready';
    if (tocado) x -= 3;
    const o = heroOf({
      id: `galeria-${h.cls}`,
      name: '',
      seed: `galeria-${h.cls}`,
      cls: h.cls,
      sex: 'f',
      fate: 'ok',
    });
    const po = posturaDe(h.arma, pose);
    let img = tinted(fightSprites(o.look, o.marks)[po], l, lk);
    if (hh.tono?.[1]) img = teñido(img, hh.tono[0], hh.tono[1]);
    const spr: Spr = {
      img,
      x: Math.round(x),
      feet: Math.round(floor + h.z - (hh.sube ?? 0)),
      fx: 9,
      fy: FEET_Y,
      left: hh.left ?? false,
    };
    return { h, po, spr, oculto: !!hh.oculto };
  });
  // (-1, el jefe.)
  const de = (i: number) => (i < 0 ? q : heroes[i]!.spr);
  const fx: Fx[] = [
    {
      k: 'icono',
      x: e.x ?? X0,
      y: floor - alto - 2,
      color: e.color,
      a: at(s, AVISA, PEGA - AVISA),
    },
    ...e.a.map((i): Fx => ({
      k: 'firma',
      x: de(i).x,
      floor,
      rx: 9,
      color: e.color,
      a: at(s, AVISA, PEGA - AVISA),
    })),
    ...e.golpes.map((g): Fx => ({
      k: 'golpe',
      x: de(g.a).x + 5,
      y: floor - 16,
      color: e.color,
      a: at(s, g.t, 0.4),
      seed: g.t * 7,
    })),
    ...(e.fx?.(s, floor, de) ?? []),
  ];
  drawFxSuelo(b, fx, l);
  e.suelo?.(b, s, floor);
  const pon = (x: Spr) => put(b, x.img, x.x, x.feet, x.fx, x.fy, x.left);
  const cola: [number, () => void][] = [
    [floor + 1, () => asoma > 0.03 && pon(q)],
    ...(e.otros?.(s, floor) ?? []).map((o, i): [number, () => void] => {
      const img = tinted(o.img, l, lk);
      const spr: Spr = { img, x: o.x, feet: o.feet, fx: o.fx, fy: img.h - 1, left: true };
      return [
        o.feet,
        () => {
          pon(spr);
          drawFuego(b, { k: 'arde', spr, t: s + i, f: 1, seed: i, entera: true });
        },
      ];
    }),
    ...heroes
      .filter((h) => !h.oculto)
      .map((h): [number, () => void] => [
        floor + h.h.z,
        () => {
          pon(h.spr);
          const wp = WEAPONS[h.h.arma];
          const hd = HAND[h.po];
          const left = !!h.spr.left;
          putRot(
            b,
            wp.img,
            h.spr.x + (hd.x - 9) * (left ? -1 : 1),
            h.spr.feet - FEET_Y + hd.y,
            wp.px,
            wp.py,
            giroDe(h.h.arma, h.po, SWING),
            left,
            (c) => tintColor(c, l),
          );
        },
      ]),
  ];
  for (const [, f] of cola.sort((a, c) => a[0] - c[0])) f();
  drawFxScene(b, fx, l);
  iluminar(
    b,
    [...heroes.filter((h) => !h.oculto).map((h) => h.spr), q],
    lucesDe(fx),
    floor,
    l.night,
  );
  e.encima?.(b, s, floor, de, heroes.find((h) => h.oculto)?.spr);
  drawFxGlow(b, fx, l);
  for (const g of e.golpes) {
    const k = tramo(s, g.t, g.t + 0.8);
    if (k > 0 && k < 1)
      cifra(
        b,
        String(g.n),
        de(g.a).x + (g.dx ?? 0) + (g.a < 0 ? 12 : 0),
        Math.round(floor - (g.a < 0 ? 60 : 40) - k * 9),
        g.color ?? '#ff5c5c',
      );
  }
  const tb = Math.round(j.tiembla ?? 0);
  return tb ? mueve(b, Math.floor(s * FPS) % 2 ? tb : -tb) : b;
}

/** La pantalla que tiembla: el cuadro, `d` píxeles más abajo. */
function mueve(b: PixelBuffer, d: number): PixelBuffer {
  const o = new PixelBuffer(b.w, b.h);
  for (let y = 0; y < b.h; y++) {
    const y0 = Math.max(0, Math.min(b.h - 1, y - d));
    o.data.set(b.data.subarray(y0 * b.w, (y0 + 1) * b.w), y * b.w);
  }
  return o;
}

/** Solo la franja de la pelea (el cielo de arriba sobra). */
function recorta(b: PixelBuffer, y0: number, h: number): PixelBuffer {
  const o = new PixelBuffer(b.w, h);
  o.data.set(b.data.subarray(y0 * b.w, (y0 + h) * b.w));
  return o;
}

setBeta(true);
const [out = 'revanchas', solo] = process.argv.slice(2);
for (const [id, e] of Object.entries(ESCENAS)) {
  if (solo && solo !== id) continue;
  const dir = `${out}/${id}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const v = new Visor(ESCRITORIO);
  for (let i = 0; i < (e.dur ?? DUR) * FPS; i++)
    writeFileSync(
      `${dir}/${String(i).padStart(4, '0')}.png`,
      png(recorta(cuadro(v, e, i / FPS), v.e.feet - 96, 116), 3),
    );
}
console.log('hecho');
