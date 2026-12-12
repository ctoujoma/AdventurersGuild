// Escenas del visor de las expediciones para las maquetas de T3.4 (los jefes pelean en el visor).
// Son fotogramas del visor de verdad (`Visor`: paisaje, luz, tiempo y el grupo peleando); los
// enemigos los pone este fichero con su dibujo calcado, a la luz de la escena (`tinted`), en el
// sitio que pide la lámina: así se ven las dos líneas de enemigos (los de lejos, detrás) y los que
// se levantan al invocar. Encuadres que guardan la proporción del hueco de la pelea a aumentos
// enteros (lo que propone el plan para `frameFor`):
// - `esc`: 320 × 141 (×4 en 1280 × 564, el hueco de la pelea a 1280 × 760);
// - `cerca`: 256 × 113 (×5 en el mismo hueco: la cámara de jefe que se propone);
// - `mov`: 140 × 207 (×3 en 420 × 622, el hueco a 420 × 860).
// Deja `<escena>-<t>-<tamaño>.png` (varios momentos, para elegir uno limpio), `pos.json` (dónde
// caen los pies y la cabeza de cada uno, en píxeles del lienzo) y `cara-<quien>.png` (la cara para
// la barra de arriba). Sin dibujos nuevos: las poses que no existen (la dragona en el aire) no se
// pintan; van al encargo de arte.
// `node tools/textos/esbuild.mjs docs/maquetas/combate-jefes-visor/escena.ts escena34 <carpeta>`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from '../../../tools/visor-png';
import {
  cenizaArt,
  contrabandistaArt,
  dragonaArt,
  expFoeArt,
  minionArt,
  reinaArt,
  reyArt,
  sierpeArt,
} from '../../../src/art/expFoes';
import type { FoeArt, FoePose } from '../../../src/art/foes';
import { PixelBuffer } from '../../../src/art/pixel';
import type { ExpWeather } from '../../../src/core/model';
import type { Terrain } from '../../../src/data/places';
import { encuadre, type Encuadre } from '../../../src/world/visor/encuadre';
import { Visor } from '../../../src/world/visor/escena';
import { Gente, foeFrame, shadow } from '../../../src/world/visor/gente';
import type { MarchNow } from '../../../src/world/visor/marcha';
import { put, tinted } from '../../../src/world/visor/pintar';
import { stubScript } from '../../../src/world/visor/replay';
import type { Luz } from '../../../src/world/visor/luz';

const [dir = 'escena'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });

// Sin la pelea de verdad: el guion de relleno del visor (no hace falta montar un `CombatSetup`).
(Gente.prototype as unknown as { scriptOf: unknown }).scriptOf = (
  _m: MarchNow,
  heroes: number,
  n: number,
) => stubScript(heroes, n, true, 0.95);

/** Un enemigo puesto a mano: su dibujo, pose, dónde (x de los pies, `dy` hacia delante). */
interface Pieza {
  who: string;
  art: FoeArt;
  x: number;
  dy?: number;
  pose?: FoePose;
  /** Lo que lleva de la pose (0–1). */
  u?: number;
  /** Filas que aún no han salido del suelo (se levanta). */
  cut?: number;
}
let piezas: Pieza[] = [];
let placed: Record<string, { x: number; feet: number; top: number; w: number }> = {};
type Ctx = { b: PixelBuffer; e: Encuadre; l: Luz; lk: string; time: number };
const draw0 = Gente.prototype.draw;
Gente.prototype.draw = function (this: Gente, c: Parameters<Gente['draw']>[0]) {
  draw0.call(this, c);
  const { b, e, l, lk, time } = c as unknown as Ctx;
  // De atrás adelante.
  for (const p of [...piezas].sort((a, z) => (a.dy ?? 0) - (z.dy ?? 0))) {
    const pose = p.pose ?? (Math.floor(time * 2) % 2 ? 'idle2' : 'idle');
    let img = foeFrame(p.art, pose, p.u ?? 0.5, time);
    if (p.cut) {
      const k = new PixelBuffer(img.w, Math.max(1, img.h - p.cut));
      k.data.set(img.data.subarray(0, k.w * k.h));
      img = k;
    }
    const feet = e.feet + (p.dy ?? 0) + (pose === 'down' ? 1 : 0);
    if (!p.cut && pose !== 'down') shadow(b, p.x, feet, p.art.big ? 10 : 6);
    put(b, tinted(img, l, lk), p.x, feet, p.art.foot, img.h - 1, true);
    placed[p.who] = { x: p.x, feet, top: feet - img.h + 1, w: img.w };
  }
};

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
  maton: contrabandistaArt(0),
  cabecilla: contrabandistaArt(1),
  ganzua: contrabandistaArt(2),
  arquero: contrabandistaArt(3),
};
type Quien = keyof typeof ART;

/** Dónde se ve cada jefe: el bioma de su lugar, de noche como hoy (ver el README). */
const SITIO: Record<string, { terrain: Terrain; hour: number; weather: ExpWeather; wild: number }> =
  {
    bestia: { terrain: 'bosque', hour: 22, weather: 'claro', wild: 0.7 },
    ahogado: { terrain: 'pantano', hour: 23, weather: 'niebla', wild: 0.9 },
    sierpe: { terrain: 'monte', hour: 21, weather: 'claro', wild: 0.8 },
    jabali: { terrain: 'monte', hour: 19.6, weather: 'polvo', wild: 0.55 },
    reina: { terrain: 'ruina', hour: 0.5, weather: 'claro', wild: 0.9 },
    dragona: { terrain: 'monte', hour: 21.5, weather: 'nieve', wild: 1 },
    bandidos: { terrain: 'pantano', hour: 11, weather: 'claro', wild: 0.5 },
  };

/**
 * Los encuadres, y cuánto se corre la cámara a la derecha (el grupo más a la izquierda) en los
 * estrechos para que quepan el jefe grande o las dos líneas: se pinta más ancho y se recorta.
 */
const SIZES: Record<string, Encuadre & { shift: number }> = {
  esc: { ...encuadre(320, 141, 0.5, 0.66), shift: 0 },
  cerca: { ...encuadre(280, 113, 0.5, 0.66), shift: 24 },
  mov: { ...encuadre(158, 207, 0.42, 0.58, 0.76), shift: 18 },
};
/** Sin las `shift` columnas de la izquierda. */
function crop(b: PixelBuffer, shift: number): PixelBuffer {
  if (!shift) return b;
  const out = new PixelBuffer(b.w - shift, b.h);
  for (let y = 0; y < b.h; y++)
    out.data.set(b.data.subarray(y * b.w + shift, (y + 1) * b.w), y * out.w);
  return out;
}

/** Los pies del primero del grupo (`gente.ts`: `lead`) y del enemigo de delante. */
const leadOf = (e: Encuadre) => Math.round(e.w / 2 - 8);
const frontOf = (e: Encuadre, a: FoeArt) =>
  leadOf(e) + Math.max(27, 10 + Math.ceil(a.span / 2)) + (a.big && a.span < 50 ? 10 : 0);
/** Que no se salga por la derecha. */
const fit = (e: Encuadre, a: FoeArt, x: number) =>
  Math.min(x, e.w - a.foot + 4);

/** El jefe solo. */
const solo =
  (id: Quien, pose?: FoePose, u?: number, dx = 0) =>
  (e: Encuadre): Pieza[] => {
    const a = ART[id];
    return [{ who: id, art: a, x: fit(e, a, frontOf(e, a) + Math.round(dx * e.w)), pose, u }];
  };

/**
 * Jefe con esbirros en corrillo (como hoy en el visor, `gente.ts`): uno pegado a su espalda,
 * delante, y otro asomando por su lado de los héroes, detrás.
 */
const corrillo =
  (id: Quien, min: Quien, n: number, extra: Partial<Pieza>[] = []) =>
  (e: Encuadre): Pieza[] => {
    const a = ART[id];
    const m = ART[min];
    const x = fit(e, a, frontOf(e, a) + 8);
    const half = Math.round(a.span * 0.5);
    const xs = [x + half - 2, x - (half - Math.round(m.span * 0.15)), x - half - 6];
    const dys = [3, -5, 6];
    return [
      { who: id, art: a, x },
      ...Array.from({ length: n }, (_, k) => ({
        who: `${min}${k}`,
        art: m,
        x: Math.min(xs[k]!, e.w - 6 - k * 7),
        dy: dys[k],
        ...extra[k],
      })),
    ];
  };

/**
 * Dos líneas (CB8, también para los enemigos): delante los de cuerpo a cuerpo, cada uno con su
 * desplazamiento (no en fila); detrás, algo apartados, los de lejos y los que lanzan conjuros.
 */
const lineas =
  (
    front: Quien[],
    back: Quien[],
    o: { gap?: number; poses?: Partial<Pieza>[]; backPose?: Partial<Pieza> } = {},
  ) =>
  (e: Encuadre): Pieza[] => {
    const mov = e.w < 200;
    const x0 = leadOf(e) + (mov ? 20 : 24);
    const DX = mov ? [0, 9, 17, 25] : [0, 11, 21, 31];
    const DY = [1, -3, 3, -1];
    const out: Pieza[] = front.map((id, k) => ({
      who: `${id}${k}`,
      art: ART[id],
      x: x0 + DX[k]!,
      dy: DY[k],
      ...o.poses?.[k],
    }));
    const last = x0 + DX[front.length - 1]!;
    back.forEach((id, k) => {
      const a = ART[id];
      const x = fit(e, a, last + (o.gap ?? (mov ? 14 : 22)) + Math.round(a.span * 0.3) + k * 10);
      out.push({ who: `${id}`, art: a, x, dy: -4 - k * 2, ...o.backPose });
    });
    return out;
  };

interface Escena {
  sitio: string;
  piezas: (e: Encuadre) => Pieza[];
  mode?: MarchNow['mode'];
  extra?: Partial<MarchNow>;
  times?: number[];
}

const ESQ: Quien[] = ['esqueleto', 'esqueleto', 'esqueleto'];
const ESCENAS: Record<string, Escena> = {
  // (b–g) Cada jefe en su sitio.
  bestia: { sitio: 'bestia', piezas: solo('bestia') },
  ahogado: { sitio: 'ahogado', piezas: corrillo('ahogado', 'ahogadito', 2) },
  sierpe: { sitio: 'sierpe', piezas: solo('sierpe') },
  jabali: { sitio: 'jabali', piezas: solo('jabali', 'windup', 0.9) },
  reina: { sitio: 'reina', piezas: lineas(ESQ, ['reina']) },
  dragona: { sitio: 'dragona', piezas: solo('dragona') },
  // (h) Dos líneas: la banda de contrabandistas, con el arquero detrás.
  bandidos: { sitio: 'bandidos', piezas: lineas(['maton', 'cabecilla', 'ganzua'], ['arquero']) },
  // (i) Invocar: la Reina levanta al esqueleto que cayó (el mismo dibujo, del suelo arriba)…
  'invoca-caido': {
    sitio: 'reina',
    piezas: lineas(ESQ, ['reina'], {
      poses: [{}, { pose: 'down', u: 0.3 }, {}],
      backPose: { pose: 'windup', u: 0.9 },
    }),
  },
  // … y el Rey Ahogado, sin ninguno caído, saca del agua ahogados nuevos (hasta un tope).
  'invoca-nuevos': {
    sitio: 'ahogado',
    piezas: (e) =>
      corrillo('ahogado', 'ahogadito', 3, [{}, {}, { cut: 16 }])(e).map((p) =>
        p.who === 'ahogado' ? { ...p, pose: 'windup' as const, u: 0.9 } : p,
      ),
  },
  // (j) La entrada: el grupo llega andando y el jefe espera.
  entrada: { sitio: 'bestia', piezas: solo('bestia', 'windup', 0.3, 0.22), mode: 'walk' },
  // (k) El final: ganan (el jefe en el suelo, el grupo lo celebra) o pierden (se retiran).
  gana: {
    sitio: 'bestia',
    piezas: solo('bestia', 'down', 0.3, 0.12),
    mode: 'wait',
    extra: { cheer: true },
  },
  pierde: {
    sitio: 'bestia',
    piezas: solo('bestia', undefined, undefined, 0.22),
    mode: 'walk',
    extra: { home: true, hurry: true, glance: true },
  },
};

const pos: Record<string, unknown> = {};
for (const [id, s] of Object.entries(ESCENAS)) {
  const sitio = SITIO[s.sitio]!;
  for (const [tag, e] of Object.entries(SIZES)) {
    if (tag === 'cerca' && !['bestia', 'reina', 'dragona'].includes(id)) continue;
    const ps = s.piezas(e);
    // El hueco de la pelea: el primero de delante, sin dibujo (el grupo le pega a él).
    const first = ps[0]!.art;
    const nada = new PixelBuffer(1, 1);
    const hueco: FoeArt = {
      ...first,
      poses: Object.fromEntries(Object.keys(first.poses).map((k) => [k, nada])) as FoeArt['poses'],
      seq: undefined,
      downAlt: undefined,
    };
    const m: MarchNow = {
      seed: `maqueta-${s.sitio}`,
      crew,
      mode: s.mode ?? 'fight',
      night: sitio.hour > 20 || sitio.hour < 6,
      home: false,
      foe: 'grande',
      foes: [hueco],
      day: 15,
      ...sitio,
      ...s.extra,
    };
    const v = new Visor(e);
    piezas = ps;
    v.frame(m, 0);
    for (const t of s.times ?? [0.6, 1.4, 2.2, 3.0]) {
      placed = {};
      writeFileSync(`${dir}/${id}-${t}-${tag}.png`, png(crop(v.frame(m, t), e.shift), 1));
    }
    pos[`${id}-${tag}`] = {
      w: e.w - e.shift,
      h: e.h,
      feet: e.feet,
      heroes: crew.map((_, i) => leadOf(e) - i * 15 - e.shift),
      foes: Object.fromEntries(
        Object.entries(placed).map(([k, f]) => [k, { ...f, x: f.x - e.shift }]),
      ),
    };
  }
}

// Las caras de la barra de arriba (el dibujo quieto, de la cabeza abajo, mirando a la izquierda).
for (const [id, a] of Object.entries(ART)) {
  const img = a.poses.idle;
  const w = img.w;
  const h = Math.min(img.h, Math.max(8, Math.round(w * 0.85)));
  const out = new PixelBuffer(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) out.data[y * w + x] = img.data[y * w + (w - 1 - x)]!;
  writeFileSync(`${dir}/cara-${id}.png`, png(out, 1, true));
}
writeFileSync(`${dir}/pos.json`, JSON.stringify(pos));
console.log('hecho');
