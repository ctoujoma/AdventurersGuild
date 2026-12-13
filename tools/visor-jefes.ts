// Los efectos de los jefes en el visor (encargo `docs/encargos/arte-jefes-visor.md`): cada efecto
// en la escena de verdad (el bioma del lugar del jefe, de noche, con su tiempo), con el jefe calcado
// en la pose que toca y el grupo en guardia. Saca los fotogramas de cada uno para un GIF
// (`<carpeta>/<efecto>/000.png`…) y una foto suelta (`<carpeta>/<efecto>.png`).
// `node tools/textos/esbuild.mjs tools/visor-jefes.ts jefes <carpeta> [efecto…]`; luego
// `tools/visor-jefes-gif.sh <carpeta>` junta los GIF.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './visor-png';
import {
  cenizaArt,
  dragonaArt,
  expFoeArt,
  minionArt,
  reinaArt,
  reyArt,
  sierpeArt,
} from '../src/art/expFoes';
import type { FoeArt, FoePose } from '../src/art/foes';
import { FEET_Y, fightSprites } from '../src/art/heroes/hero';
import { PixelBuffer } from '../src/art/pixel';
import type { ExpWeather } from '../src/core/model';
import type { Terrain } from '../src/data/places';
import { encuadre, MOVIL, type Encuadre } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import { Gente, foeFrame, heroOf, shadow } from '../src/world/visor/gente';
import type { Lugar, MarchNow } from '../src/world/visor/marcha';
import { put, tinted } from '../src/world/visor/pintar';
import type { Script } from '../src/world/visor/replay';
import { drawFxGlow, drawFxScene, furOf, type Fx } from '../src/world/visor/vfx';
import { asoma, cabeza, centroX, type Spr } from '../src/world/visor/vfx-jefes';
import { iluminar, type LuzFx } from '../src/world/visor/luces';
import type { Luz } from '../src/world/visor/luz';

const [dir = 'jefes', ...only] = process.argv.slice(2);

// El grupo, en guardia (sin golpes: así su dibujo es el de `ready` y la escarcha lo sigue).
(Gente.prototype as unknown as { scriptOf: unknown }).scriptOf = (
  _m: MarchNow,
  heroes: number,
  n: number,
): Script => ({
  T: 99,
  won: false,
  heroes: Array.from({ length: heroes }, () => ({ acts: [], taken: [], downAt: Infinity })),
  foes: Array.from({ length: n }, () => ({ acts: [], taken: [], downAt: Infinity })),
});

const crew: MarchNow['crew'] = [
  { id: 'prueba0', name: 'Telmo', seed: 'prueba-0', cls: 'guerrero', sex: 'm', fate: 'ok' },
  { id: 'prueba1', name: 'Quiteria', seed: 'prueba-1', cls: 'mago', sex: 'f', fate: 'ok' },
  { id: 'prueba2', name: 'Casilda', seed: 'prueba-2', cls: 'clerigo', sex: 'f', fate: 'ok' },
  { id: 'prueba3', name: 'Bruno', seed: 'prueba-3', cls: 'picaro', sex: 'm', fate: 'ok' },
];

const ART = {
  bestia: expFoeArt('bosque', 3).art,
  ahogado: reyArt(),
  sierpe: sierpeArt(),
  jabali: cenizaArt(),
  reina: reinaArt(),
  dragona: dragonaArt(),
  esqueleto: minionArt('esqueleto'),
  ahogadito: minionArt('ahogado'),
};
type Quien = keyof typeof ART;

/** Dónde se ve cada jefe (como las maquetas): el bioma de su lugar, de noche, y su tiempo. */
const SITIO: Record<
  string,
  { terrain: Terrain; hour: number; weather: ExpWeather; wild: number; lugar?: Lugar }
> = {
  bestia: { terrain: 'bosque', hour: 22, weather: 'claro', wild: 0.7, lugar: 'vado' },
  ahogado: { terrain: 'pantano', hour: 23, weather: 'niebla', wild: 0.9 },
  sierpe: { terrain: 'monte', hour: 21, weather: 'claro', wild: 0.8, lugar: 'cueva' },
  jabali: { terrain: 'monte', hour: 19.6, weather: 'claro', wild: 0.55, lugar: 'quemado' },
  reina: { terrain: 'ruina', hour: 0.5, weather: 'claro', wild: 0.9 },
  dragona: { terrain: 'monte', hour: 21.5, weather: 'nieve', wild: 1 },
};

const ANCHO: Encuadre = encuadre(320, 141, 0.5, 0.66);
let E = ANCHO;
let lead = 0;
/** Cambia de encuadre (el grupo, como en `gente.ts`, a la mitad menos 8). */
const usa = (e: Encuadre) => {
  E = e;
  lead = Math.round(e.w / 2 - 8);
};
usa(ANCHO);
const heroX = (i: number) => lead - i * 15;
/** Los pies del jefe (como `gente.ts`). */
const frontOf = (a: FoeArt) =>
  lead + Math.max(27, 10 + Math.ceil(a.span / 2)) + (a.big && a.span < 50 ? 10 : 0) + 8;

/** Lo que se sabe de la escena para poner los efectos. */
interface Geo {
  e: Encuadre;
  t: number;
  l: Luz;
  lk: string;
  b: PixelBuffer;
  /** Pies del jefe, su dibujo de ahora y cómo está pegado. */
  bx: number;
  boss: Spr;
  heroes: Spr[];
  /** La cabeza del jefe (lo de delante y arriba), en la pantalla. */
  head: [number, number];
}

interface Demo {
  quien: Quien;
  /** Segundos que dura el bucle. */
  dur: number;
  /** La pose del jefe en cada momento (y lo que lleva de ella). */
  pose?: (t: number) => [FoePose, number];
  /** Cuánto se corre el jefe (embestidas). */
  dash?: (t: number) => number;
  /** Prueba: la luz de lo que brilla (`LUCES=1`; `luces.ts`). */
  luces?: (g: Geo) => LuzFx[];
  /** Se da la vuelta (mira hacia atrás: el coletazo). */
  flip?: (t: number) => boolean;
  /** Quita el paso pintado en cada fotograma (`centroX`): el jefe solo se mueve con `dash`. */
  centra?: boolean;
  fx: (g: Geo) => Fx[];
  /** Pinta algo más (un esbirro que se levanta, el Rey que se hunde). */
  draw?: (g: Geo) => void;
  /** El jefe no se pinta (lo pinta `draw`). */
  hide?: boolean;
  /** Para la foto suelta. */
  shot: number;
}

const a = (t: number, t0: number, d: number) => (t - t0) / d;
/** Donde se levanta el esbirro: entre el grupo y el jefe, sin pisar a nadie. */
const MX = heroX(0) + 24;
/** La bola del cetro de la Reina (alzado): lo de más arriba de delante. */
const RX = (g: Geo) => topOf(g.boss)[0];
const RY = (g: Geo) => topOf(g.boss)[1] + 1;
function topOf(s: Spr): [number, number] {
  const ox = Math.round(s.left ? s.x - (s.img.w - 1 - s.fx) : s.x - s.fx);
  const oy = Math.round(s.feet - s.fy);
  for (let y = 0; y < s.img.h; y++)
    for (let u = 0; u < s.img.w * 0.5; u++) {
      const x = s.left ? s.img.w - 1 - u : u;
      if (s.img.data[y * s.img.w + x]! >>> 24) return [ox + u, oy + y];
    }
  return [s.x, oy];
}
/** Carga y golpe: `windup` hasta `w`, `strike` hasta `s`, luego quieto. */
const swing =
  (w: number, s: number, end = s + 0.3) =>
  (t: number): [FoePose, number] =>
    t < w
      ? ['windup', t / w]
      : t < s
        ? ['strike', (t - w) / (s - w)]
        : t < end
          ? ['strike', 0.99]
          : ['idle', 0];
/** Lo que dura: 1 al entrar, luego leve. */
const fuerza = (t: number, t0 = 0) => (t < t0 ? 0 : t < t0 + 1 ? 1 : 0.35);

/** Lo que dura un golpe de luz: sube rápido, aguanta y se apaga. */
const brillo = (u: number, on = 0.1, off = 0.75) =>
  u < 0 || u >= 1 ? 0 : Math.min(1, u / on) * (u < off ? 1 : (1 - u) / (1 - off));
/** Un temblor de llama o de magia. */
const tiembla = (t: number, k = 0.15) => 1 - k + k * Math.sin(t * 23) * Math.sin(t * 7.1 + 1);

/** Una curva por tramos: `[segundo, valor]`, en línea recta entre uno y otro. */
const tramos =
  (pts: [number, number][]) =>
  (t: number): number => {
    if (t <= pts[0]![0]) return pts[0]![1];
    for (let i = 1; i < pts.length; i++) {
      const [t1, v1] = pts[i]!;
      const [t0, v0] = pts[i - 1]!;
      if (t <= t1) return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
    }
    return pts[pts.length - 1]![1];
  };
/** El fotograma `k` (1–6) del ataque de un calco: los tres de la carga y los tres del golpe. */
const ataque = (k: number): [FoePose, number] =>
  k <= 3 ? ['windup', (k - 0.5) / 3] : ['strike', (k - 3.5) / 3];
/** Qué fotograma del ataque toca: `[segundo en que empieza, fotograma]`. */
const fotogramas =
  (pts: [number, number][], fin: number) =>
  (t: number): [FoePose, number] => {
    if (t >= fin) return ['idle', 0];
    let k = pts[0]![1];
    for (const [t0, f] of pts) if (t >= t0) k = f;
    return ataque(k);
  };

const DEMOS: Record<string, Demo> = {
  // ---- La bestia de Hondogrís.
  'bestia-zarpazo': {
    quien: 'bestia',
    dur: 2.4,
    shot: 0.85,
    pose: swing(0.5, 0.9),
    fx: (g) =>
      g.heroes.flatMap((h, i) => [
        { k: 'claw', x: h.x + 2, y: g.e.feet - 14, dir: 1, a: a(g.t, 0.62 + i * 0.06, 0.45) },
        { k: 'dust', x: h.x - 2, y: g.e.feet, a: a(g.t, 0.62 + i * 0.06, 0.5), w: 5 },
      ]),
  },
  'bestia-dentellada': {
    quien: 'bestia',
    dur: 2.4,
    shot: 0.82,
    pose: swing(0.5, 0.95),
    dash: (t) =>
      t < 0.5
        ? 0
        : t < 0.7
          ? ((t - 0.5) / 0.2) * 22
          : t < 1.1
            ? 22
            : Math.max(0, 22 - (t - 1.1) * 40),
    fx: (g) => [
      {
        k: 'rush',
        x: g.bx + 14,
        top: g.e.feet - 26,
        bottom: g.e.feet - 3,
        back: 1,
        a: a(g.t, 0.45, 0.4),
        seed: 3,
      },
      { k: 'dust', x: g.bx + 4, y: g.e.feet, a: a(g.t, 0.66, 0.5), w: 12 },
      { k: 'mordisco', x: g.heroes[1]!.x + 2, y: g.e.feet - 13, dir: 1, a: a(g.t, 0.6, 0.5) },
      { k: 'impact', x: g.heroes[1]!.x + 3, y: g.e.feet - 13, a: a(g.t, 0.72, 0.2), big: true },
    ],
  },
  'bestia-furia': {
    quien: 'bestia',
    dur: 3,
    shot: 0.5,
    fx: (g) => [{ k: 'furia', t: g.t, f: fuerza(g.t, 0.2), spr: g.boss, seed: 5 }],
  },
  // ---- El Rey Ahogado.
  'ahogado-ola': {
    quien: 'ahogado',
    dur: 2.8,
    shot: 1.2,
    pose: swing(0.5, 1.1),
    fx: (g) => [
      {
        k: 'ola',
        x0: g.bx - 12,
        x1: g.heroes[3]!.x,
        floor: g.e.feet + 1,
        a: a(g.t, 0.6, 1.6),
        seed: 7,
      },
    ],
  },
  'ahogado-agarre': {
    quien: 'ahogado',
    dur: 2.8,
    shot: 1.2,
    pose: swing(0.5, 1),
    fx: (g) => [{ k: 'agarre', x: g.heroes[1]!.x, floor: g.e.feet, a: a(g.t, 0.6, 1.9), seed: 8 }],
  },
  'ahogado-fase': {
    quien: 'ahogado',
    dur: 3,
    shot: 0.7,
    fx: (g) => [
      { k: 'burbujeo', x: g.bx, floor: g.e.feet, w: 16, t: g.t, f: fuerza(g.t, 0.2), seed: 9 },
    ],
  },
  // ---- La sierpe de Sierra Parda.
  'sierpe-coletazo': {
    // Se da la vuelta, se adelanta y barre con la cola; luego vuelve a mirar al grupo.
    quien: 'sierpe',
    dur: 2.6,
    shot: 0.7,
    pose: (t) =>
      t < 0.35
        ? ['windup', t / 0.35]
        : t < 0.5
          ? ['idle', 0]
          : t < 0.95
            ? ['strike', 0.5]
            : ['idle', 0],
    flip: (t) => t >= 0.35 && t < 1.05,
    dash: tramos([
      [0.35, 0],
      [0.5, 8],
      [0.62, 18],
      [0.95, 18],
      [1.4, 0],
    ]),
    fx: (g) => [
      {
        k: 'coletazo',
        x0: g.bx - 30,
        x1: g.heroes[3]!.x,
        floor: g.e.feet,
        a: a(g.t, 0.55, 1.1),
        seed: 10,
      },
      { k: 'dust', x: g.bx - 4, y: g.e.feet, a: a(g.t, 0.5, 0.5), w: 10 },
    ],
  },
  'sierpe-veneno': {
    quien: 'sierpe',
    dur: 3.4,
    shot: 0.72,
    pose: swing(0.45, 0.8),
    fx: (g) => [
      {
        k: 'veneno',
        x: g.heroes[2]!.x,
        top: g.e.feet - 22,
        feet: g.e.feet,
        x0: g.head[0] - 2,
        y0: g.head[1] + 4,
        a: a(g.t, 0.55, 2.6),
        seed: 11,
      },
    ],
  },
  'sierpe-muda': {
    quien: 'sierpe',
    dur: 4.2,
    shot: 0.6,
    fx: (g) => {
      const box = boxOf(g.boss);
      const out: Fx[] = [
        {
          k: 'muda',
          ...box,
          floor: g.e.feet,
          a: a(g.t, 0.2, 1.6),
          seed: 12,
          cols: furOf(ART.sierpe.poses.idle),
          spr: g.boss,
        },
      ];
      if (g.t > 0.4 && g.t < 3.2)
        out.push({ k: 'barrera', t: g.t, f: fuerza(g.t, 0.4), spr: g.boss, tono: 'rojo' });
      // La Bola de fuego la rompe.
      out.push({
        k: 'impact',
        x: box.x - 8,
        y: box.y + box.h / 2,
        a: a(g.t, 3.2, 0.25),
        big: true,
        magia: true,
      });
      out.push({ k: 'rota', ...box, floor: g.e.feet, a: a(g.t, 3.2, 1), seed: 13, tono: 'rojo' });
      return out;
    },
  },
  // ---- El jabalí de ceniza.
  'jabali-embestida': {
    // Fotogramas del ataque (usuario): 1 se agacha; 2 (el morro arriba) y 3, la carga; 4, el
    // golpe; 5, toca el suelo; 5–6, vuelve a su sitio. El paso pintado en el calco se quita.
    quien: 'jabali',
    dur: 2.4,
    shot: 0.62,
    centra: true,
    pose: fotogramas(
      [
        [0, 1],
        [0.25, 2],
        [0.42, 3],
        [0.58, 4],
        [0.8, 5],
        [1.0, 6],
      ],
      1.4,
    ),
    dash: tramos([
      [0.25, 0],
      [0.42, 12],
      [0.58, 24],
      [0.8, 24],
      [1.0, 20],
      [1.4, 0],
    ]),
    fx: (g) => {
      const box = boxOf(g.boss);
      return [
        {
          k: 'rush',
          x: box.x + box.w / 2,
          top: box.y + 4,
          bottom: g.e.feet - 3,
          back: 1,
          a: a(g.t, 0.25, 0.45),
          seed: 14,
        },
        {
          k: 'brasas',
          x: box.x + 2,
          y: box.y + 2,
          w: box.w * 0.7,
          h: 4,
          a: a(g.t, 0.25, 0.9),
          seed: 15,
          n: 16,
        },
        {
          k: 'brasas',
          x: g.bx - 10,
          y: g.e.feet - 2,
          w: 24,
          h: 2,
          a: a(g.t, 0.8, 0.8),
          seed: 16,
          n: 14,
        },
        { k: 'dust', x: g.bx - 8, y: g.e.feet, a: a(g.t, 0.8, 0.5), w: 12 },
        { k: 'impact', x: g.heroes[0]!.x + 4, y: g.e.feet - 14, a: a(g.t, 0.6, 0.2), big: true },
      ];
    },
  },
  'jabali-barrido': {
    quien: 'jabali',
    dur: 2.4,
    shot: 0.95,
    centra: true,
    pose: swing(0.45, 0.9),
    fx: (g) => [
      {
        k: 'coletazo',
        x0: g.bx - 14,
        x1: g.heroes[3]!.x,
        floor: g.e.feet,
        a: a(g.t, 0.55, 1.1),
        seed: 17,
      },
      {
        k: 'brasas',
        x: g.bx - 30,
        y: g.e.feet - 3,
        w: 50,
        h: 3,
        a: a(g.t, 0.6, 0.9),
        seed: 18,
        n: 18,
      },
    ],
  },
  'jabali-fase': {
    quien: 'jabali',
    luces: (g) => {
      const k = (0.45 + 0.55 * brillo(a(g.t, 0.2, 2.6), 0.1, 0.5)) * tiembla(g.t, 0.25);
      return [
        { x: g.bx - 24, y: g.e.feet - 4, color: '#ff8a3a', r: 64, k },
        { x: g.bx, y: g.e.feet - 30, color: '#f77622', r: 36, k: k * 0.6 },
      ];
    },
    dur: 3.4,
    shot: 0.75,
    fx: (g) => {
      const box = boxOf(g.boss);
      return [
        // Al pie de las patas de delante, más grande.
        { k: 'ceniza', x: g.bx - 24, floor: g.e.feet, w: 60, a: a(g.t, 0.2, 2.6), seed: 19 },
        {
          k: 'ascuas',
          x: box.x + box.w * 0.5,
          y: box.y + 3,
          w: box.w * 0.6,
          t: g.t,
          f: fuerza(g.t, 0.2),
          seed: 20,
        },
      ];
    },
  },
  // ---- La Reina de la Cripta.
  // La Reina no tiene más pose de conjurar que alzar el cetro (su golpe trae el rayo dibujado).
  'reina-lamento': {
    quien: 'reina',
    dur: 3,
    shot: 1.05,
    pose: (t) => (t < 2 ? ['windup', Math.min(0.99, t / 0.5)] : ['idle', 0]),
    fx: (g) => [
      {
        k: 'lamento',
        x: cabeza(g.boss, 7)[0] + 1,
        y: cabeza(g.boss, 7)[1] + 9,
        x1: g.heroes[3]!.x,
        floor: g.e.feet,
        a: a(g.t, 0.55, 1.4),
        seed: 21,
      },
      ...g.heroes.map((h, i): Fx => ({
        k: 'escarcha',
        x: h.x,
        feet: g.e.feet,
        a: a(g.t, 0.85 + i * 0.07, 1.8),
        seed: 22 + i,
        spr: h,
        tono: 'violeta',
      })),
    ],
  },
  'reina-conjuro': {
    quien: 'reina',
    luces: (g) => {
      const u = a(g.t, 0.6, 0.9);
      const k = brillo(u, 0.05, 0.3) * tiembla(g.t, 0.3);
      return [
        { x: g.heroes[1]!.x + 2, y: g.e.feet - 14, color: '#d9a8ff', r: 64, k },
        { x: RX(g), y: RY(g), color: '#c27ce8', r: 40, k: k * 0.8 },
      ];
    },
    dur: 2.4,
    shot: 0.85,
    pose: (t) => (t < 1.6 ? ['windup', Math.min(0.99, t / 0.5)] : ['idle', 0]),
    fx: (g) => [
      {
        k: 'rayo',
        x0: RX(g),
        y0: RY(g),
        x1: g.heroes[1]!.x + 2,
        y1: g.e.feet - 14,
        a: a(g.t, 0.6, 0.9),
        seed: 26,
      },
    ],
  },
  'reina-fase': {
    quien: 'reina',
    dur: 3,
    shot: 0.7,
    fx: (g) => [
      { k: 'cripta', x: g.bx - 4, floor: g.e.feet, w: 34, t: g.t, f: fuerza(g.t, 0.2), seed: 27 },
    ],
  },
  // ---- La dragona de la Corona Blanca.
  'dragona-aliento': {
    quien: 'dragona',
    luces: (g) => {
      const m = ART.dragona.breath!.mouths;
      const u = Math.min(0.99, Math.max(0, (g.t - 0.5) / 1.4));
      const mo = m[Math.floor(u * m.length)]!;
      const [ox, oy] = [g.bx - (mo.x - ART.dragona.foot), g.e.feet - (g.boss.img.h - 1) + mo.y];
      const k = brillo(a(g.t, 0.5, 1.5), 0.15, 0.8) * tiembla(g.t);
      // La luz va con la punta del aliento, de la boca al grupo.
      const p = Math.min(1, Math.max(0, a(g.t, 0.5, 1.5)) / 0.35);
      const x = ox + (g.heroes[1]!.x - ox) * p;
      const y = oy + (g.e.feet - 8 - oy) * p;
      return [
        { x, y, color: '#8be9ff', r: 70, k },
        { x: ox, y: oy, color: '#bdf4ff', r: 34, k: k * 0.7 },
      ];
    },
    dur: 3.2,
    shot: 1.3,
    pose: (t) =>
      t < 0.5
        ? ['windup', t / 0.5]
        : t < 1.9
          ? ['strike', Math.min(0.99, (t - 0.5) / 1.4)]
          : ['idle', 0],
    fx: (g) => {
      const m = ART.dragona.breath!.mouths;
      const u = Math.min(0.99, Math.max(0, (g.t - 0.5) / 1.4));
      const mo = m[Math.floor(u * m.length)]!;
      const [ox, oy] = [g.bx - (mo.x - ART.dragona.foot), g.e.feet - (g.boss.img.h - 1) + mo.y];
      return [
        {
          k: 'breath',
          kind: 'hielo',
          x: ox,
          y: oy,
          tx: g.heroes[1]!.x,
          ty: g.e.feet - 3,
          floor: g.e.feet,
          a: a(g.t, 0.5, 1.5),
          seed: 28,
        },
        ...g.heroes.slice(0, 3).map((h, i): Fx => ({
          k: 'escarcha',
          x: h.x,
          feet: g.e.feet,
          a: a(g.t, 0.8 + i * 0.1, 2.1),
          seed: 29 + i,
          spr: h,
        })),
      ];
    },
  },
  'dragona-granizo': {
    quien: 'dragona',
    dur: 3,
    shot: 0.9,
    pose: swing(0.5, 1.0),
    fx: (g) => [
      {
        k: 'granizo',
        x0: g.heroes[3]!.x - 10,
        x1: g.heroes[0]!.x + 10,
        floor: g.e.feet,
        a: a(g.t, 0.45, 2.2),
        seed: 32,
      },
    ],
  },
  'dragona-ventisca': {
    quien: 'dragona',
    dur: 4,
    shot: 0.9,
    fx: (g) => [
      { k: 'helada', x: g.bx - 6, floor: g.e.feet, w: 110, a: a(g.t, 0.2, 1.6), t: g.t, seed: 33 },
      { k: 'ventisca', t: g.t, f: fuerza(g.t, 0.2), dir: -1, seed: 34 },
    ],
  },
  // ---- Invocar.
  'invocar-caido': {
    quien: 'reina',
    luces: (g) => {
      const k = brillo(a(g.t, 0.3, 1.8), 0.16, 0.72) * tiembla(g.t, 0.2);
      return [{ x: MX, y: g.e.feet - 16, color: '#c27ce8', r: 80, k }];
    },
    dur: 3,
    shot: 1.2,
    pose: (t) => (t < 2 ? ['windup', Math.min(0.99, t / 0.6)] : ['idle', 0]),
    fx: (g) => [
      { k: 'invocar', x: MX, top: 6, floor: g.e.feet + 2, a: a(g.t, 0.3, 1.8), seed: 35 },
    ],
    draw: (g) => {
      // El esqueleto caído se levanta: su caída al revés.
      const art = ART.esqueleto;
      const up = a(g.t, 0.9, 0.9);
      const u = Math.max(0, Math.min(0.999, 1 - up));
      // Ya de pie, vuelve a respirar (`idle`), no se queda en el primer fotograma de la caída.
      const img = tinted(
        up >= 1 ? foeFrame(art, 'idle', 0, g.t) : foeFrame(art, 'down', u, g.t),
        g.l,
        g.lk,
      );
      const feet = g.e.feet + 2 + (u > 0.9 ? 1 : 0);
      if (u < 0.5) shadow(g.b, MX, feet, 6);
      put(g.b, img, MX, feet, art.foot, img.h - 1, true);
    },
  },
  'invocar-agua': {
    quien: 'ahogado',
    dur: 3,
    shot: 1.4,
    pose: (t) => (t < 2 ? ['windup', Math.min(0.99, t / 0.6)] : ['idle', 0]),
    fx: (g) => [
      { k: 'invocar', x: MX, top: 6, floor: g.e.feet + 2, a: a(g.t, 0.3, 1.9), seed: 36 },
      { k: 'brota', x: MX, floor: g.e.feet + 2, a: a(g.t, 0.5, 1.6), seed: 37, suelo: 'agua' },
    ],
    draw: (g) => {
      const art = ART.ahogadito;
      const u = a(g.t, 0.8, 1.2);
      const img = tinted(foeFrame(art, 'idle', 0, g.t), g.l, g.lk);
      asoma(g.b, img, MX, g.e.feet + 2, art.foot, img.h - 1, true, u);
    },
  },
  'invocar-tierra': {
    quien: 'reina',
    dur: 3,
    shot: 1.4,
    pose: (t) => (t < 2 ? ['windup', Math.min(0.99, t / 0.6)] : ['idle', 0]),
    fx: (g) => [
      { k: 'invocar', x: MX, top: 6, floor: g.e.feet + 2, a: a(g.t, 0.3, 1.9), seed: 38 },
      { k: 'brota', x: MX, floor: g.e.feet + 2, a: a(g.t, 0.45, 1.6), seed: 39, suelo: 'tierra' },
    ],
    draw: (g) => {
      const art = ART.esqueleto;
      const u = a(g.t, 0.8, 1.2);
      const img = tinted(foeFrame(art, 'idle', 0, g.t), g.l, g.lk);
      asoma(g.b, img, MX, g.e.feet + 2, art.foot, img.h - 1, true, u);
    },
  },
  // ---- La entrada y el final.
  entrada: {
    quien: 'bestia',
    dur: 2.4,
    shot: 0.55,
    pose: (t) => (t < 0.3 ? ['idle', 0] : t < 1.3 ? ['windup', 0.99] : ['idle', 0]),
    fx: (g) => [
      {
        k: 'rugido',
        x: g.head[0] - 2,
        y: g.head[1] + 4,
        floor: g.e.feet,
        dir: -1,
        a: a(g.t, 0.35, 1.4),
        seed: 40,
      },
    ],
  },
  'final-rey': {
    quien: 'ahogado',
    dur: 4,
    shot: 2.2,
    hide: true,
    fx: (g) => [{ k: 'hunde', x: g.bx, floor: g.e.feet, w: 14, a: a(g.t, 1.3, 2.4), seed: 41 }],
    draw: (g) => {
      const art = ART.ahogado;
      const fall = a(g.t, 0.1, 1.2);
      const img = tinted(
        foeFrame(art, fall < 1 ? 'down' : 'down', Math.min(0.6, Math.max(0, fall * 0.6)), g.t),
        g.l,
        g.lk,
      );
      asoma(g.b, img, g.bx, g.e.feet, art.foot, img.h - 1, true, 1 - Math.max(0, a(g.t, 1.4, 1.8)));
    },
  },
};

/** La caja del dibujo en la pantalla (para lo que sale del cuerpo). */
function boxOf(s: Spr) {
  const ox = Math.round(s.left ? s.x - (s.img.w - 1 - s.fx) : s.x - s.fx);
  let top = s.img.h;
  for (let y = 0; y < s.img.h && top === s.img.h; y++)
    for (let x = 0; x < s.img.w; x++) if (s.img.data[y * s.img.w + x]! >>> 24) top = y;
  const oy = Math.round(s.feet - s.fy);
  return { x: ox + s.img.w / 2, y: oy + top, w: s.img.w * 0.8, h: s.img.h - top };
}

let cur: { demo: Demo; t: number; fx: Fx[] } | null = null;
const draw0 = Gente.prototype.draw;
Gente.prototype.draw = function (this: Gente, c: Parameters<Gente['draw']>[0]) {
  draw0.call(this, c);
  if (!cur) return;
  const { demo, t } = cur;
  const { b, e, l, lk } = c;
  const art = ART[demo.quien];
  const [pose, u] = demo.pose?.(t) ?? [Math.floor(t * 2) % 2 ? 'idle2' : 'idle', 0];
  const raw = foeFrame(art, pose as FoePose, u, t);
  const left = !demo.flip?.(t);
  const paso = demo.centra ? centroX(raw) - centroX(foeFrame(art, 'idle', 0, 0)) : 0;
  const bx = frontOf(art) - Math.round(demo.dash?.(t) ?? 0) + Math.round(left ? paso : -paso);
  const img = tinted(raw, l, lk);
  const boss: Spr = { img, x: bx, feet: e.feet, fx: art.foot, fy: img.h - 1, left };
  const heroes = crew.map((h, i): Spr => {
    const hh = heroOf(h);
    return {
      img: tinted(fightSprites(hh.look, hh.marks).ready, l, lk),
      x: heroX(i),
      feet: e.feet,
      fx: 9,
      fy: FEET_Y,
    };
  });
  const g: Geo = { e, t, l, lk, b, bx, boss, heroes, head: cabeza(boss) };
  if (!demo.hide) {
    shadow(b, bx, e.feet, art.big ? 10 : 6);
    put(b, img, bx, e.feet, art.foot, img.h - 1, left);
  }
  demo.draw?.(g);
  cur.fx = demo.fx(g);
  drawFxScene(b, cur.fx, l);
  if (LUCES && demo.luces)
    iluminar(b, demo.hide ? g.heroes : [...g.heroes, boss], demo.luces(g), e.feet, l.night);
};
const overlay0 = Gente.prototype.overlay;
Gente.prototype.overlay = function (this: Gente, c: Parameters<Gente['overlay']>[0]) {
  overlay0.call(this, c);
  if (cur) drawFxGlow(c.b, cur.fx, c.l);
};

const FPS = 12;
const HORA = process.env.HORA;
const LUCES = !!process.env.LUCES;
for (const [id, demo] of Object.entries(DEMOS)) {
  if (only.length && !only.includes(id)) continue;
  const sitio =
    SITIO[demo.quien === 'esqueleto' || demo.quien === 'ahogadito' ? 'reina' : demo.quien]!;
  const art = ART[demo.quien];
  const nada = new PixelBuffer(1, 1);
  const hueco: FoeArt = {
    ...art,
    poses: Object.fromEntries(Object.keys(art.poses).map((k) => [k, nada])) as FoeArt['poses'],
    seq: undefined,
    downAlt: undefined,
  };
  const m: MarchNow = {
    seed: `jefes-${demo.quien}`,
    crew,
    mode: 'fight',
    night: true,
    home: false,
    foe: 'grande',
    foes: [hueco],
    day: 15,
    ...sitio,
    // J5: la pelea va a la hora en que ocurre; `HORA=12` para verla de día.
    ...(HORA ? { hour: Number(HORA), night: false } : {}),
    // Para probar un fondo en otro sitio: `TERRENO=bosque LUGAR=cueva` (la cueva de una expedición).
    ...(process.env.TERRENO ? { terrain: process.env.TERRENO as Terrain } : {}),
    ...(process.env.LUGAR ? { lugar: process.env.LUGAR as Lugar } : {}),
  };
  usa(ANCHO);
  const v = new Visor(E);
  cur = { demo, t: 0, fx: [] };
  v.frame(m, 0);
  mkdirSync(`${dir}/${id}`, { recursive: true });
  const n = Math.round(demo.dur * FPS);
  for (let k = 0; k < n; k++) {
    const t = k / FPS;
    cur.t = t;
    writeFileSync(`${dir}/${id}/${String(k).padStart(3, '0')}.png`, png(v.frame(m, 10 + t), 3));
  }
  cur.t = demo.shot;
  writeFileSync(`${dir}/${id}.png`, png(v.frame(m, 10 + demo.shot), 3));
  // La misma foto en el móvil, para ver que nada tape nada.
  usa(MOVIL);
  const vm = new Visor(E);
  cur.t = 0;
  vm.frame(m, 0);
  cur.t = demo.shot;
  writeFileSync(`${dir}/${id}-movil.png`, png(vm.frame(m, 10 + demo.shot), 3));
  console.log(id);
}
