// Escenas del visor para las maquetas de distribución de la pelea (dos líneas por bando, un hueco
// en medio, la cámara que se aleja si no caben, y el cuerpo a cuerpo que sale, pega y vuelve).
// Son fotogramas del visor de verdad (`Visor`: paisaje, luz y tiempo del sitio de cada pelea); la
// gente la pone este fichero en el sitio que pide la propuesta, con sus dibujos de siempre
// (`fightSprites`, `heroSprites`, los calcos de los enemigos), sin dibujos nuevos.
//
// - `hoy-manada`: la manada como la pinta hoy el visor (`Gente`, en corrillo), a ×4.
// - `p-<caso>-<esc|mov>`: la propuesta, al aumento que sale de la regla (el mayor que deja caber a
//   todos con su hueco), en el encuadre del hueco de la pelea del juego (1280 × 536/494 y
//   420 × 586/486, los de la rama del #357).
// - `m-<tira>-<n>-<esc|mov>`: los fotogramas de las tiras del movimiento.
// - `k-<caso>-<k>-<esc|mov>`: un caso a cada aumento (cuánto cabe).
// Deja también `pos.json` (dónde cae cada uno, en px de la escena, y el aumento) y `cifras.json`.
//
// Desde la raíz: `node tools/textos/esbuild.mjs docs/maquetas/combate-distribucion/escena.ts dist1 <carpeta>`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from '../../../tools/visor-png';
import { dragonaArt, expFoeArt, minionArt, reinaArt } from '../../../src/art/expFoes';
import type { FoeArt, FoePose } from '../../../src/art/foes';
import {
  FEET_Y,
  HAND,
  fightSprites,
  heroSprites,
  type FightPose,
} from '../../../src/art/heroes/hero';
import { PixelBuffer, rgba } from '../../../src/art/pixel';
import type { ExpWeather } from '../../../src/core/model';
import type { Terrain } from '../../../src/data/places';
import { encuadre, type Encuadre } from '../../../src/world/visor/encuadre';
import { Visor } from '../../../src/world/visor/escena';
import { Gente, foeFrame, heroOf, shadow } from '../../../src/world/visor/gente';
import type { Lugar, MarchNow } from '../../../src/world/visor/marcha';
import { put, putRot, tinted } from '../../../src/world/visor/pintar';
import { stubScript } from '../../../src/world/visor/replay';
import { drawFxGlow, drawFxScene, type Fx } from '../../../src/world/visor/vfx';
import { WEAPONS, type WeaponId } from '../../../src/world/weapons';
import { tintColor, type Luz } from '../../../src/world/visor/luz';
import { drawTele, type Tele } from '../../../src/world/intenciones';

const [dir = 'escena'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });

// ——— La propuesta, en cifras (ver el README) ———
/** Un «paso» de la pelea en px de la escena: la regla cuenta en pasos; el visor, en píxeles. */
const PASO = { esc: 19, mov: 11 } as const;
/** El hueco entre los cuerpos de las dos primeras líneas (tierra de nadie), en pasos. */
const HUECO = 2;
/** De la primera a la segunda línea de los héroes (centro a centro), en pasos. */
const ENTRE = 1.5;
/** Entre los cuerpos de la primera y la segunda línea de los enemigos (px). */
const ENTRE_FOE = { esc: 7, mov: 4 } as const;
/** Lo que se deja libre a cada lado del cuadro (px de la escena). */
const MARGEN = 5;
/** Aumentos (de más cerca a más lejos): la regla aprobada en el #357. */
const KS = { esc: [5, 4, 3], mov: [3, 2] } as const;
/** El hueco de la pelea en el juego (px de la pantalla): con un enemigo y con varios. */
const STAGE = {
  esc: { solo: [1280, 536], grupo: [1280, 494] },
  mov: { solo: [420, 586], grupo: [420, 486] },
} as const;
/** Velocidad al ir y volver (pasos por segundo) y lo que dura el golpe (s). */
const CORRE = 5;
const GOLPE = 0.35;
type Tam = 'esc' | 'mov';

// ——— Quiénes ———
type Crew = MarchNow['crew'][number];
const C = (id: string, name: string, cls: string, sex: 'm' | 'f'): Crew =>
  ({ id, name, seed: id === 'prueba4' ? 'prueba-7' : id.replace('prueba', 'prueba-'), cls, sex, fate: 'ok' }) as Crew;
const TELMO = C('prueba0', 'Telmo', 'guerrero', 'm');
const QUITERIA = C('prueba1', 'Quiteria', 'mago', 'f');
const CASILDA = C('prueba2', 'Casilda', 'clerigo', 'f');
const BRUNO = C('prueba3', 'Bruno', 'explorador', 'm');
const RAMIRO = C('prueba4', 'Ramiro', 'guerrero', 'm');

const ART = {
  bestia: expFoeArt('bosque', 3).art,
  lobo: expFoeArt('bosque', 0).art,
  reina: reinaArt(),
  dragona: dragonaArt(),
  esqueleto: minionArt('esqueleto'),
};
type Quien = keyof typeof ART;

/** Medio ancho a cada lado de los pies (mirando a la izquierda) y alto. */
function ext(a: FoeArt): { izq: number; der: number; alto: number } {
  const img = a.poses.idle;
  let x0 = img.w;
  let x1 = -1;
  let y0 = img.h;
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++)
      if (img.data[y * img.w + x]! >>> 24) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
      }
  // `put` con `left`: la columna de la imagen `xx` va a `x - (w-1-foot) + xx` leyendo `w-1-xx`.
  // La columna `c` de la imagen cae en `x - (w-1-foot) + (w-1-c)` = `x + foot - c`.
  return { izq: x1 - a.foot, der: a.foot - x0, alto: img.h - 1 - y0 };
}

// ——— Las piezas de una escena ———
interface Heroe {
  k: 'h';
  who: string;
  crew: Crew;
  x: number;
  dy: number;
  line: 0 | 1;
  pose?: FightPose | 'walk' | 'back';
  /** Fotograma del paso. */
  f?: number;
  fx?: 'slash' | 'orbe' | 'flecha' | 'luz';
  /** A dónde va su tiro o su tajo (x, y en la escena). */
  to?: [number, number];
  a?: number;
}
interface Enemigo {
  k: 'e';
  who: string;
  art: FoeArt;
  x: number;
  dy: number;
  line: 0 | 1;
  pose?: FoePose;
  u?: number;
  left?: boolean;
  fx?: 'mordisco';
  to?: [number, number];
  a?: number;
}
type Pieza = Heroe | Enemigo;

/** Medio ancho de un héroe (lo que se ve). */
const HH = 6;

/**
 * Dónde va cada uno con la propuesta, en px desde el centro del hueco (los héroes a la izquierda):
 * - héroes: los de delante con el borde a medio hueco; la segunda línea, `ENTRE` pasos detrás;
 * - enemigos: igual, con su ancho de verdad; la segunda línea, justo detrás de la primera;
 * - dentro de cada línea, escalonados (unos px adelante o atrás y de lado) para que no se apilen.
 */
function propuesta(
  t: Tam,
  heroes: { crew: Crew; line: 0 | 1 }[],
  foes: { who: string; q: Quien; line: 0 | 1 }[],
): { piezas: Pieza[]; l: number; r: number } {
  const P = PASO[t];
  const G = HUECO * P;
  const out: Pieza[] = [];
  const fila = (n: number) =>
    n === 1 ? [[0, 0]] : n === 2 ? [[6, -4], [-6, 4]] : [[10, -5], [-3, 4], [-16, -3]];
  const hx0 = -G / 2 - HH;
  for (const line of [0, 1] as const) {
    const hs = heroes.filter((h) => h.line === line);
    const lay = fila(hs.length);
    hs.forEach((h, i) => {
      const [dx0, dy] = lay[i]!;
      // En el móvil, algo más juntos (cada píxel cuenta para caber a ×3).
      const dx = Math.round(dx0! * (t === 'mov' ? 0.8 : 1));
      out.push({
        k: 'h',
        who: h.crew.name,
        crew: h.crew,
        x: Math.round(hx0 - line * ENTRE * P + dx),
        dy: dy!,
        line,
      });
    });
  }
  // Enemigos: la primera línea, con el borde a medio hueco.
  let far = G / 2;
  for (const line of [0, 1] as const) {
    const fs = foes.filter((f) => f.line === line);
    const start = line === 0 ? G / 2 : far + ENTRE_FOE[t];
    let edge = start;
    fs.forEach((f, i) => {
      const a = ART[f.q];
      const e = ext(a);
      const w = e.izq + e.der;
      // Escalonados: cada uno algo más allá que el anterior (se pisan un poco, a otra fila).
      const x = i === 0 ? start + e.izq : edge - Math.round(w * 0.35) + e.izq;
      const DY = fs.length === 1 ? [0] : [-4, 4, -1];
      const dy = (line === 1 ? -3 : 0) + DY[i % 3]!;
      out.push({ k: 'e', who: f.who, art: a, x, dy, line });
      edge = x + e.der;
      far = Math.max(far, edge);
    });
  }
  const l = Math.min(...out.filter((p) => p.k === 'h').map((p) => p.x - HH - 2));
  const r = far;
  return { piezas: out, l, r };
}

/** El encuadre del hueco a un aumento (como `encuadreHueco` de la rama del #357). */
const frameAt = (t: Tam, W: number, H: number, k: number): Encuadre => {
  const w = Math.max(48, Math.ceil(W / k));
  const h = Math.max(48, Math.ceil(H / k));
  return t === 'esc' ? encuadre(w, h, 0.5, 0.66) : encuadre(w, h, 0.42, 0.58, 0.76);
};

/** El mayor aumento con el que cabe (con su margen); si ninguno, el menor. */
function aumento(t: Tam, W: number, H: number, l: number, r: number): number {
  for (const k of KS[t]) if (r - l + 2 * MARGEN <= frameAt(t, W, H, k).w) return k;
  return KS[t][KS[t].length - 1]!;
}

// ——— Pintar ———
const MAIN: Record<string, WeaponId> = {
  guerrero: 'espada',
  picaro: 'daga',
  mago: 'baston',
  clerigo: 'maza',
  explorador: 'arco',
};
const SWING: Record<FightPose, number> = { ready: 25, windup: -50, strike: 80, up: 0, thrust: 90 };

let piezas: Pieza[] = [];
let suelo: Tele[] = [];
let fxs: Fx[] = [];
let placed: Record<string, { x: number; feet: number; top: number; half: number; line: number; side: string }> = {};

function pxCtx(b: PixelBuffer): CanvasRenderingContext2D {
  let col = 0;
  const g = {
    set fillStyle(v: string) {
      col = rgba(v);
    },
    get fillStyle() {
      return '';
    },
    fillRect(x: number, y: number, w: number, h: number) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) b.set(x + i, y + j, col);
    },
  };
  return g as unknown as CanvasRenderingContext2D;
}

type Ctx = { b: PixelBuffer; e: Encuadre; l: Luz; lk: string; time: number };
let propio = true;
const draw0 = Gente.prototype.draw;
const over0 = Gente.prototype.overlay;
Gente.prototype.draw = function (this: Gente, c: Parameters<Gente['draw']>[0]) {
  if (!propio) return draw0.call(this, c);
  const { b, e, l, lk, time } = c as unknown as Ctx;
  drawTele(pxCtx(b), suelo, time);
  fxs = [];
  for (const p of [...piezas].sort((a, z) => a.dy - z.dy || (a.k === 'e' ? 1 : 0) - (z.k === 'e' ? 1 : 0))) {
    const feet = e.feet + p.dy;
    if (p.k === 'h') {
      const h = heroOf(p.crew);
      const wid = MAIN[p.crew.cls] ?? 'espada';
      if (p.pose === 'walk' || p.pose === 'back') {
        const spr = heroSprites(h.look, h.marks);
        shadow(b, p.x, feet, 5);
        put(b, tinted(spr.walk[p.f ?? 0]!, l, lk), p.x, feet, 9, FEET_Y, p.pose === 'back');
      } else {
        const pose = p.pose ?? 'ready';
        shadow(b, p.x, feet, 5);
        put(b, tinted(fightSprites(h.look, h.marks)[pose], l, lk), p.x, feet, 9, FEET_Y);
        const wp = WEAPONS[wid];
        const hd = HAND[pose];
        putRot(b, wp.img, p.x + (hd.x - 9), feet - FEET_Y + hd.y, wp.px, wp.py, wid === 'arco' ? 0 : SWING[pose], false, (col) => tintColor(col, l));
      }
      placed[p.who] = { x: p.x, feet, top: feet - 22, half: HH, line: p.line, side: 'h' };
      if (p.fx && p.to && p.a !== undefined) {
        if (p.fx === 'slash')
          fxs.push({ k: 'slash', x: p.to[0] - 7, y: p.to[1], dir: 1, a: p.a, big: false });
        else if (p.fx === 'luz')
          fxs.push({ k: 'bolt', what: 'luz', x0: p.x + 4, x1: p.to[0], y: feet - 16, a: p.a });
        else {
          if (p.fx === 'orbe') fxs.push({ k: 'charge', x: p.x - 7, y: feet - 15, a: Math.min(1, p.a + 0.6) });
          fxs.push({ k: 'bolt', what: p.fx, x0: p.x + 7, x1: p.to[0], y: p.to[1], a: p.a });
        }
      }
    } else {
      const pose = p.pose ?? (Math.floor(time * 2 + p.x) % 2 ? 'idle2' : 'idle');
      const img = foeFrame(p.art, pose, p.u ?? 0.5, time + p.x * 0.1);
      if (pose !== 'down') shadow(b, p.x, feet, p.art.big ? 10 : 6);
      put(b, tinted(img, l, lk), p.x, feet + (pose === 'down' ? 1 : 0), p.art.foot, img.h - 1, p.left ?? true);
      const ex = ext(p.art);
      placed[p.who] = { x: p.x, feet, top: feet - ex.alto, half: Math.round((ex.izq + ex.der) / 2), line: p.line, side: 'e' };
      if (p.fx && p.to && p.a !== undefined)
        fxs.push({ k: 'impact', x: p.to[0], y: p.to[1], a: p.a, big: false });
    }
  }
  drawFxScene(b, fxs, l);
};
Gente.prototype.overlay = function (this: Gente, c: Parameters<Gente['overlay']>[0]) {
  if (!propio) return over0.call(this, c);
  drawFxGlow(c.b, fxs, (c as unknown as Ctx).l);
};
// La manada de hoy: el guion de relleno del visor (sin montar una pelea de verdad).
(Gente.prototype as unknown as { scriptOf: unknown }).scriptOf = (
  _m: MarchNow,
  heroes: number,
  n: number,
) => stubScript(heroes, n, true, 0.95);

// ——— Los sitios ———
interface Sitio {
  terrain: Terrain;
  hour: number;
  weather: ExpWeather;
  wild: number;
  lugar?: Lugar;
}
const SITIO: Record<string, Sitio> = {
  bestia: { terrain: 'bosque', hour: 17.6, weather: 'claro', wild: 0.7, lugar: 'vado' },
  reina: { terrain: 'ruina', hour: 17.6, weather: 'claro', wild: 0.9 },
  dragona: { terrain: 'monte', hour: 15, weather: 'nieve', wild: 1 },
  manada: { terrain: 'bosque', hour: 16.5, weather: 'claro', wild: 0.6 },
};
const nada = new PixelBuffer(1, 1);
const hueco = (a: FoeArt): FoeArt => ({
  ...a,
  poses: Object.fromEntries(Object.keys(a.poses).map((k) => [k, nada])) as FoeArt['poses'],
  seq: undefined,
  downAlt: undefined,
});
function marcha(sitio: string, crew: Crew[], foes: FoeArt[]): MarchNow {
  const s = SITIO[sitio]!;
  return {
    seed: `maqueta-${sitio}`,
    crew,
    mode: 'fight',
    night: s.hour > 20 || s.hour < 6,
    home: false,
    foe: 'grande',
    foes,
    day: 15,
    ...s,
  } as MarchNow;
}

const pos: Record<string, unknown> = {};
const cifras: Record<string, unknown> = {};

/** Pinta y guarda una escena con las piezas puestas (`off`: dónde cae el centro del hueco). */
function hacer(
  id: string,
  t: Tam,
  e: Encuadre,
  k: number,
  m: MarchNow,
  ps: Pieza[],
  off: number,
  time = 1.4,
  tele: Tele[] = [],
  extra: Record<string, unknown> = {},
): void {
  piezas = ps.map((p) => ({ ...p, x: p.x + off, to: p.to ? [p.to[0] + off, p.to[1]] : undefined }) as Pieza);
  suelo = tele.map((x) => shiftTele(x, off, e.feet));
  placed = {};
  propio = true;
  const v = new Visor(e);
  v.frame(m, time - 0.5);
  writeFileSync(`${dir}/${id}.png`, png(v.frame(m, time), 1));
  const G = (HUECO * PASO[t]) / 2;
  pos[id] = { t, k, w: e.w, h: e.h, feet: e.feet, centro: off, hueco: [off - G, off + G], who: placed, ...extra };
}
/** La telegrafía viene en px desde el centro del hueco y con `y` desde los pies. */
function shiftTele(x: Tele, off: number, feet: number): Tele {
  if (x.k === 'zona') return { ...x, cx: x.cx + off, cy: x.cy + feet };
  if (x.k === 'circulo') return { ...x, cx: x.cx + off, cy: x.cy + feet };
  if (x.k === 'diana') return { ...x, x: x.x + off, y: x.y + feet };
  return { ...x, ax: x.ax + off, bx: x.bx + off, ay: x.ay + feet, by: x.by + feet };
}

// ——— Los casos ———
const GRUPO = [
  { crew: TELMO, line: 0 as const },
  { crew: QUITERIA, line: 1 as const },
  { crew: CASILDA, line: 1 as const },
  { crew: BRUNO, line: 1 as const },
];
const CASOS: Record<
  string,
  { sitio: string; grupo: 'solo' | 'grupo'; foes: { who: string; q: Quien; line: 0 | 1 }[] }
> = {
  bestia: { sitio: 'bestia', grupo: 'solo', foes: [{ who: 'bestia', q: 'bestia', line: 0 }] },
  reina: {
    sitio: 'reina',
    grupo: 'grupo',
    foes: [
      { who: 'esq0', q: 'esqueleto', line: 0 },
      { who: 'esq1', q: 'esqueleto', line: 0 },
      { who: 'esq2', q: 'esqueleto', line: 0 },
      { who: 'reina', q: 'reina', line: 1 },
    ],
  },
  manada: {
    sitio: 'manada',
    grupo: 'grupo',
    foes: [0, 1, 2].map((i) => ({ who: `lobo${i}`, q: 'lobo' as Quien, line: 0 as const })),
  },
  dragona: { sitio: 'dragona', grupo: 'solo', foes: [{ who: 'dragona', q: 'dragona', line: 0 }] },
  manada6: {
    sitio: 'manada',
    grupo: 'grupo',
    foes: [0, 1, 2, 3, 4, 5].map((i) => ({
      who: `lobo${i}`,
      q: 'lobo' as Quien,
      line: (i < 3 ? 0 : 1) as 0 | 1,
    })),
  },
};

for (const [id, caso] of Object.entries(CASOS)) {
  for (const t of ['esc', 'mov'] as const) {
    const [W, H] = STAGE[t][caso.grupo];
    const lay = propuesta(t, GRUPO, caso.foes);
    const k = aumento(t, W, H, lay.l, lay.r);
    const foes = caso.foes.map((f) => ART[f.q]);
    const m = marcha(caso.sitio, [], [hueco(foes[0]!)]);
    const need = lay.r - lay.l + 2 * MARGEN;
    // Cuánto cabe a cada aumento (y la escena a cada uno, para la lámina de «cuánto cabe»).
    const fits: Record<number, { w: number; cabe: boolean }> = {};
    for (const kk of KS[t]) {
      const e = frameAt(t, W, H, kk);
      fits[kk] = { w: e.w, cabe: need <= e.w };
      const off = Math.round(e.w / 2 - (lay.l + lay.r) / 2);
      if (['reina', 'manada6', 'dragona', 'bestia'].includes(id))
        hacer(`k-${id}-${kk}-${t}`, t, e, kk, m, lay.piezas, off, 1.4, [], { W, H });
    }
    const e = frameAt(t, W, H, k);
    const off = Math.round(e.w / 2 - (lay.l + lay.r) / 2);
    hacer(`p-${id}-${t}`, t, e, k, m, lay.piezas, off, 1.4, [], {
      W,
      H,
      hueco: [off - (HUECO * PASO[t]) / 2, off + (HUECO * PASO[t]) / 2],
      lineas: {
        h0: off - (HUECO * PASO[t]) / 2 - HH,
        h1: off - (HUECO * PASO[t]) / 2 - HH - ENTRE * PASO[t],
      },
    });
    cifras[`${id}-${t}`] = { k, need, l: lay.l, r: lay.r, fits };
  }
}

// ——— Hoy: la manada como la pinta el visor (en corrillo), a ×4 en escritorio y ×3 en el móvil ———
propio = false;
for (const t of ['esc', 'mov'] as const) {
  const [W, H] = STAGE[t].grupo;
  const k = t === 'esc' ? 4 : 3;
  const e = frameAt(t, W, H, k);
  const m = marcha('manada', [TELMO, QUITERIA, CASILDA, BRUNO], [0, 1, 2].map(() => ART.lobo));
  const v = new Visor(e);
  v.frame(m, 0.9);
  writeFileSync(`${dir}/hoy-manada-${t}.png`, png(v.frame(m, 1.4), 1));
  pos[`hoy-manada-${t}`] = { t, k, w: e.w, h: e.h, feet: e.feet, W, H };
}
propio = true;

// ——— Las tiras del movimiento ———
/**
 * Un cuerpo a cuerpo que sale de su sitio, pega y vuelve: dónde está a los `s` segundos de salir.
 * `d`: px hasta el blanco; `ida`: s que tarda en llegar. Devuelve x relativa, pose y fase.
 */
function viaje(s: number, d: number, ida: number, vuelta = ida) {
  if (s <= 0) return { dx: 0, fase: 'casa' as const, p: 0 };
  if (s < ida) return { dx: (d * s) / ida, fase: 'ida' as const, p: s / ida };
  if (s < ida + GOLPE) return { dx: d, fase: 'golpe' as const, p: (s - ida) / GOLPE };
  if (s < ida + vuelta + GOLPE)
    return { dx: d * (1 - (s - ida - GOLPE) / vuelta), fase: 'vuelta' as const, p: (s - ida - GOLPE) / vuelta };
  return { dx: 0, fase: 'casa' as const, p: 1 };
}
const RITMO = 1.3;

/** Lo que tarda un cuerpo a cuerpo desde una línea, según la regla propuesta (s). */
const idaDe = (line: 0 | 1) => (HUECO + line * ENTRE) / CORRE;
const ciclo = (every: number, line: 0 | 1) => Math.max(every, 2 * idaDe(line) + GOLPE);
cifras.regla = {
  paso: PASO,
  hueco: HUECO,
  entre: ENTRE,
  corre: CORRE,
  golpe: GOLPE,
  ida: [idaDe(0), idaDe(1)],
  ciclo: Object.fromEntries(
    Object.entries({ guerrero: 1.3, picaro: 1.0, enemigo: 1.3, lento: 1.6 }).map(([c, ev]) => [
      c,
      { delante: ciclo(ev, 0), detras: ciclo(ev, 1), por_min: [60 / ciclo(ev, 0), 60 / ciclo(ev, 1)], hoy: 60 / ev },
    ]),
  ),
};

/** Paso de andar/correr (8 fotogramas) según lo andado. */
const pasoDe = (px: number) => Math.floor(Math.abs(px) / 3) % 8;

// Tira 1 (héroes): Telmo delante y Ramiro (otro guerrero) detrás pegan a la bestia a la vez.
function tiraHeroes(t: Tam, s: number) {
  const grupo = [
    { crew: TELMO, line: 0 as const },
    { crew: RAMIRO, line: 1 as const },
    { crew: QUITERIA, line: 1 as const },
    { crew: CASILDA, line: 1 as const },
  ];
  const lay = propuesta(t, grupo, CASOS.bestia!.foes);
  const bestia = lay.piezas.find((p) => p.who === 'bestia')! as Enemigo;
  const bx = bestia.x - ext(bestia.art).izq;
  let hurt = false;
  const ps = lay.piezas.map((p) => {
    if (p.k !== 'h' || p.crew.cls !== 'guerrero') {
      if (p.k === 'h' && p.crew.cls === 'mago') {
        // La maga tira desde su sitio (no se mueve): el orbe sale a los 0,5 s.
        const a = (s - 0.5) / 0.35;
        if (a > 0 && a < 1.2)
          return { ...p, pose: (a < 0.5 ? 'strike' : 'ready') as FightPose, fx: 'orbe' as const, to: [bx + 2, -14] as [number, number], a };
      }
      return p;
    }
    const line = p.line;
    const every = RITMO;
    const cyc = ciclo(every, line);
    const ss = s % cyc;
    const d = bx - (p.x + HH) - 1;
    const v = viaje(ss, d, idaDe(line));
    const x = Math.round(p.x + v.dx);
    if (v.fase === 'golpe') {
      if (v.p > 0.3 && v.p < 0.8) hurt = true;
      return { ...p, x, pose: (v.p < 0.4 ? 'windup' : 'strike') as FightPose, fx: 'slash' as const, to: [bx + 4, -16] as [number, number], a: (v.p - 0.35) / 0.4, dy: p.dy };
    }
    if (v.fase === 'ida') return { ...p, x, pose: 'walk' as const, f: pasoDe(v.dx) };
    if (v.fase === 'vuelta') return { ...p, x, pose: 'back' as const, f: pasoDe(v.dx) };
    return p;
  });
  return {
    ps: ps.map((p) => (p.k === 'e' && hurt ? { ...p, pose: 'hurt' as FoePose, u: 0.4 } : p)) as Pieza[],
    lay,
  };
}

// Tira 2 (enemigos): la manada de seis; un lobo de delante y uno de detrás muerden a Telmo; el
// explorador tira desde su sitio.
function tiraEnemigos(t: Tam, s: number) {
  const lay = propuesta(t, GRUPO, CASOS.manada6!.foes);
  const telmo = lay.piezas.find((p) => p.who === 'Telmo')!;
  const tx = telmo.x + HH;
  const ataca: Record<string, number> = { lobo0: 0, lobo4: 0 };
  let hurt = false;
  const ps = lay.piezas.map((p) => {
    if (p.k === 'h' && p.crew.cls === 'explorador') {
      const a = (s - 0.3) / 0.3;
      const tgt = lay.piezas.find((q) => q.who === 'lobo1')!;
      if (a > 0 && a < 1.1)
        return { ...p, pose: 'strike' as FightPose, fx: 'flecha' as const, to: [tgt.x - 4, -10] as [number, number], a };
    }
    if (p.k !== 'e' || !(p.who in ataca)) return p;
    const line = p.line;
    const cyc = ciclo(RITMO, line);
    const ss = (s - ataca[p.who]!) % cyc;
    const d = p.x - ext(p.art).izq - tx - 1;
    const v = viaje(ss, d, idaDe(line));
    const x = Math.round(p.x - v.dx);
    // Va por delante de los suyos (más cerca de la cámara) mientras cruza.
    const dy = v.fase === 'casa' ? p.dy : Math.max(p.dy, 2);
    if (v.fase === 'golpe') {
      if (v.p > 0.3 && v.p < 0.8) hurt = true;
      return { ...p, x, dy, pose: 'strike' as FoePose, u: Math.min(0.99, v.p), fx: 'mordisco' as const, to: [tx - 1, -12] as [number, number], a: (v.p - 0.3) / 0.4 };
    }
    if (v.fase === 'ida') return { ...p, x, dy, pose: (pasoDe(v.dx) % 4 < 2 ? 'walk1' : 'walk2') as FoePose };
    if (v.fase === 'vuelta') return { ...p, x, dy, pose: (pasoDe(v.dx) % 4 < 2 ? 'walk1' : 'walk2') as FoePose, left: false };
    return p;
  });
  return {
    ps: ps.map((p) => (p.k === 'h' && p.who === 'Telmo' && hurt ? { ...p, x: p.x - 2 } : p)) as Pieza[],
    lay,
  };
}

// Tira 3 (carga): la bestia avisa su Dentellada (la línea roja cruza el hueco), carga, muerde a
// Telmo y vuelve a su sitio.
const AVISO = 1.6;
function tiraCarga(t: Tam, s: number) {
  const lay = propuesta(t, GRUPO, CASOS.bestia!.foes);
  const telmo = lay.piezas.find((p) => p.who === 'Telmo')!;
  const p0 = lay.piezas.find((p) => p.who === 'bestia')! as Enemigo;
  const ex = ext(p0.art);
  const d = p0.x - ex.izq - (telmo.x + HH) - 1;
  const tele: Tele[] = [];
  let bestia: Enemigo = p0;
  let tel: Pieza = telmo;
  if (s < AVISO) {
    tele.push({ k: 'linea', ax: Math.round(p0.x - ex.izq * 0.6), ay: 0, bx: telmo.x, by: 0, prog: s / AVISO });
    bestia = { ...p0, pose: 'windup', u: Math.min(0.99, s / AVISO) };
  } else {
    // La carga: más deprisa que ir andando (el doble).
    const v = viaje(s - AVISO, d, idaDe(0) / 2, idaDe(0));
    const x = Math.round(p0.x - v.dx);
    if (v.fase === 'ida') bestia = { ...p0, x, pose: 'strike', u: 0.1 };
    else if (v.fase === 'golpe') {
      bestia = { ...p0, x, pose: 'strike', u: 0.4 + v.p * 0.5, fx: 'mordisco', to: [telmo.x + 2, -13], a: v.p / 0.6 };
      tel = { ...telmo, x: telmo.x - 3 };
    } else if (v.fase === 'vuelta') bestia = { ...p0, x, pose: 'walk1', left: false };
  }
  return {
    ps: lay.piezas.map((p) => (p.who === 'bestia' ? bestia : p.who === 'Telmo' ? tel : p)),
    lay,
    tele,
  };
}

const TIRAS: Record<string, { at: number[]; sitio: string; grupo: 'solo' | 'grupo'; f: (t: Tam, s: number) => { ps: Pieza[]; lay: { l: number; r: number }; tele?: Tele[] } }> = {
  heroes: { at: [0, 0.2, 0.45, 0.8, 1.2, 1.5], sitio: 'bestia', grupo: 'solo', f: tiraHeroes },
  enemigos: { at: [0, 0.2, 0.45, 0.8, 1.2, 1.5], sitio: 'manada', grupo: 'grupo', f: tiraEnemigos },
  carga: { at: [0.3, 1.2, 1.7, 1.9, 2.35, 2.8], sitio: 'bestia', grupo: 'solo', f: tiraCarga },
};
for (const [id, tira] of Object.entries(TIRAS)) {
  for (const t of ['esc', 'mov'] as const) {
    const [W, H] = STAGE[t][tira.grupo];
    const base = tira.f(t, 0);
    const k = aumento(t, W, H, base.lay.l, base.lay.r);
    const e = frameAt(t, W, H, k);
    const off = Math.round(e.w / 2 - (base.lay.l + base.lay.r) / 2);
    const m = marcha(tira.sitio, [], [hueco(ART.bestia)]);
    tira.at.forEach((s, n) => {
      const r = tira.f(t, s);
      hacer(`m-${id}-${n}-${t}`, t, e, k, m, r.ps, off, 1.4 + s, r.tele ?? [], { s, W, H });
    });
  }
}

// ——— Las marcas de T3.3 con el hueco: la Reina avisa su Lamento (área a todos) y un esqueleto
// carga contra Telmo ———
for (const t of ['esc', 'mov'] as const) {
  const caso = CASOS.reina!;
  const [W, H] = STAGE[t][caso.grupo];
  const lay = propuesta(t, GRUPO, caso.foes);
  const k = aumento(t, W, H, lay.l, lay.r);
  const e = frameAt(t, W, H, k);
  const off = Math.round(e.w / 2 - (lay.l + lay.r) / 2);
  const hs = lay.piezas.filter((p) => p.k === 'h');
  const x0 = Math.min(...hs.map((h) => h.x - HH));
  const x1 = Math.max(...hs.map((h) => h.x + HH));
  const telmo = hs.find((h) => h.who === 'Telmo')!;
  const esq = lay.piezas.find((p) => p.who === 'esq1')! as Enemigo;
  const reina = lay.piezas.find((p) => p.who === 'reina')! as Enemigo;
  const tele: Tele[] = [
    { k: 'zona', cx: Math.round((x0 + x1) / 2), cy: 0, rx: Math.round((x1 - x0) / 2 + 6), ry: 5, prog: 0.55 },
    { k: 'linea', ax: Math.round(esq.x - ext(esq.art).izq * 0.6), ay: esq.dy, bx: telmo.x, by: telmo.dy, prog: 0.3 },
  ];
  const ps = lay.piezas.map((p) =>
    p === reina ? { ...p, pose: 'windup' as FoePose, u: 0.99 } : p === esq ? { ...p, pose: 'windup' as FoePose, u: 0.6 } : p,
  );
  hacer(`marcas-${t}`, t, e, k, marcha('reina', [], [hueco(ART.reina)]), ps, off, 1.4, tele, { W, H });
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
writeFileSync(`${dir}/cifras.json`, JSON.stringify(cifras, null, 1));
console.log(JSON.stringify(cifras, null, 1).slice(0, 3000));
