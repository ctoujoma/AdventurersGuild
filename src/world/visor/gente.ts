/**
 * La gente del visor: el grupo andando por el camino (ocho tiempos; los heridos cojean y el grupo
 * va a su paso; de vuelta, hacia la izquierda) y las peleas en directo, por turnos: carga, golpe
 * con estocada, destello y retroceso del que lo recibe, cifras de daño que suben y, de vez en
 * cuando, uno que cae. Los muñecos son los de verdad (`heroSprites`, `fightSprites`, `foeArt`).
 */
import { acechadorArt } from '../../art/acechadores';
import { deathOf, expFoeArt, expGuardianArt, minionArt } from '../../art/expFoes';
import { expRival } from '../../data/rivales';
import { foeArt, type FoeArt, type FoePose } from '../../art/foes';
import type { Dress } from '../../data/custom';
import {
  FEET_Y,
  HAND,
  fightSprites,
  generateLook,
  heroSprites,
  type FightPose,
  type HeroLook,
  type HeroMarks,
} from '../../art/heroes/hero';
import { PixelBuffer, alpha, rgba } from '../../art/pixel';
import { cart, loot } from '../../art/tripProps';
import { slotOf } from '../../core/gear';
import { Rng } from '../../core/rng';
import { deMadera } from '../../art/heroes/paja';
import { giroDe, pegaMano, posturaDe, tiroDe } from '../enMano';
import { WEAPONS, type WeaponId } from '../weapons';
import { manoDe } from '../armaMano';
import type { Ctx } from './ctx';
import { pack, tintColor, unpack } from './luz';
import { isBeta } from '../../core/motor/beta';
import { iluminar, lucesDe } from './luces';
import { leyendaFx } from './vfx-leyendas';
import { MEDIDO_ANTES, maestriaFx } from './vfx-maestrias';
import { BLOOD, drawFxGlow, drawFxScene, drawFxSuelo, furOf, type Fx } from './vfx';
import {
  GESTOS,
  duraDe,
  espejo,
  espejoSpr,
  fxCarga,
  posturaCarga,
  remateFx,
  type Gesto,
  type Sitio,
} from './gestos';
import { REACCIONES } from './reacciones';
import type { Actor, Actores, Puesto } from './galeria';
import type { Encima, MarchNow } from './marcha';
import type { Encuadre } from './encuadre';
import { RASGO_HEX, dichoRasgo } from '../rasgos';
import type { DespiertaId } from '../../core/despertar';
import { contorno, digits, palabra, put, putRot, tinted } from './pintar';
import { t } from '../../textos';
import { hash } from './tonos';
import { drawEscondidos, hiding } from './sucesos';
import { scriptOf, stubScript, type Act, type Script, type Track, type Trip } from './replay';
import {
  CORRE,
  ENTRE,
  GOLPE,
  HUECO as HUECO_PASOS,
  POR_LINEA,
  TUNEL,
  type Linea,
} from '../../core/filas';
import type { Spr } from './vfx-jefes';
import { asoma } from './vfx-jefes';
import {
  ALZA,
  GOLPE_FX,
  alienta,
  conjura,
  durableFx,
  embiste,
  golpeFx,
  hundeFx,
  hundido,
  invocarFx,
  puntaDe,
  rugidoFx,
  type Escena,
} from './jefe-vivo';
import { areaFx, areaSuelo, arrastrado } from './areas-vivo';
import {
  CRECE_HIELO,
  dejado,
  ESCUPE,
  bajoTierra,
  jabatos,
  librado,
  revanchaFx,
  revanchaSuelo,
  tenido,
  titere,
  tono,
  traido,
} from './revancha-vivo';
import { REVANCHA } from '../../core/revanchas';
import { esBloque } from '../../art/hielo';
import { drawFuego, type FxFuego } from './vfx-fuego';

type Crew = MarchNow['crew'][number];

export interface Hero {
  crew: Crew;
  look: HeroLook;
  marks: HeroMarks;
  /** Lo mismo sin el arma, que va en la mano (peleando). */
  enMano: HeroMarks;
  hurt: boolean;
}

const heroCache = new Map<string, Hero>();
export function heroOf(c: Crew, dress?: Dress): Hero {
  const hurt = c.fate === 'herido';
  const lleva = [c.gear ?? []].flat();
  const puesto = lleva.map((g) => `${g.modelo ?? g.unique ?? g.icon}${g.rarity}`).join();
  const key = `${c.id}:${c.seed}:${c.cls}:${c.arma ?? ''}:${c.leyenda ?? c.hilo ?? ''}:${c.rareza ?? ''}:${hurt}:${puesto}:${dress?.dye ?? ''}:${dress?.garment ?? ''}`;
  let h = heroCache.get(key);
  if (!h) {
    const base = generateLook(c.seed, c.cls, c.sex);
    // Lo de la sastrería, encima (como `lookOf` en la taberna).
    const look = dress?.dye || dress?.garment ? { ...base, ...dress } : base;
    const marks = { eyepatch: c.eyepatch, scar: c.scar, gear: c.gear, injured: hurt };
    const sinArma = lleva.filter((g) => slotOf(g) !== 'arma');
    h = {
      crew: c,
      look,
      marks,
      enMano: c.arma && lleva.length > sinArma.length ? { ...marks, gear: sinArma } : marks,
      hurt,
    };
    heroCache.set(key, h);
  }
  return h;
}

/** Ángulo del arma en cada pose (grados, desde arriba y en el sentido del reloj). */
export const SWING: Record<FightPose, number> = {
  ready: 25,
  windup: -50,
  strike: 80,
  up: 0,
  thrust: 90,
};

/** Separación entre los del grupo. */
export const GAP = 13;
/** Lo que dura un turno de la pelea (s). */
const TURN = 0.95;
/** Un héroe en mitad del gesto de su especial (R3): cuál, por dónde va, a quién y cómo se mueven. */
interface EnGesto {
  g: Gesto;
  u: number;
  /** El enemigo al que va (muñeco) y el aliado (para los que van a los suyos). */
  j: number;
  ally: number;
  d: Sitio;
  act: Actores;
  /** Hacia dónde mira (±1): al revés, si va a por uno que se ha colado detrás. */
  dir: number;
  /** Es una reacción (4c), y lo que venía era magia. */
  reaccion?: true;
  magia?: true;
  /** Aún cargándolo (su aviso, 4b): por dónde va (0–1); `u` no cuenta. */
  carga?: number;
}
/** Ganada la pelea: los que quedaban en pie caen y el grupo lo celebra (s); luego siguen. */
const AFTER = 3.6;
/** En directo, lo más que dura la pelea en el visor (s): si la de verdad duró más, va más deprisa. */
const LIVE = 12;
/**
 * En la tira, con el motor nuevo (peleas de un minuto en unos segundos): cómo entran y cómo acaba,
 * casi a su paso (`v`), y lo de en medio, deprisa. `ini`, `fin`: la parte de su rato de cada una;
 * si el rato no llega a `corto` s (el reloj a ×4 o más), solo el desenlace.
 */
const TIRA = { ini: 1 / 3, fin: 0.375, v: 1.6, corto: 4.5 };
/** Lo que queda por pintar de una pelea en la tira: desde `ct0` hasta `T` en `R` s de verdad. */
export interface PlanTira {
  /** El paso del reloj de la taberna con que se hizo. */
  reloj: number;
  t0: number;
  ct0: number;
  T: number;
  R: number;
  /** Con su entrada (al empezar; no si cambia el reloj a media pelea). */
  entra: boolean;
  /** Con partes a su paso (el motor nuevo); si no, toda igual. */
  partes: boolean;
}
export function planTira(T: number, reloj: number, partes: boolean): PlanTira {
  const R = LIVE / reloj;
  const ct0 = partes && R < TIRA.corto ? Math.max(0, T - R * TIRA.v) : 0;
  return { reloj, t0: 0, ct0, T, R, entra: true, partes };
}
/** Por dónde va la pelea (`ct`, s) y a qué paso, a los `t` s de verdad desde que empezó. */
export function pasoTira(t: number, p: PlanTira): { ct: number; pace: number } {
  const { v } = TIRA;
  const u = t - p.t0;
  const F = p.T - p.ct0;
  if (p.R <= 0) return { ct: p.T + u, pace: 1 };
  if (!p.partes || F <= p.R * v) {
    const pace = Math.max(1, F / p.R);
    return { ct: p.ct0 + u * pace, pace };
  }
  const ini = p.entra ? p.R * TIRA.ini : 0;
  const fin = p.R * TIRA.fin;
  const medio = (F - (ini + fin) * v) / (p.R - ini - fin);
  if (u < ini) return { ct: p.ct0 + u * v, pace: v };
  if (u < p.R - fin) return { ct: p.ct0 + ini * v + (u - ini) * medio, pace: medio };
  return { ct: p.T - (p.R - u) * v, pace: v };
}
/** El reloj cambia de paso a media pelea: sigue por donde va, en lo que queda de su hora. */
export function replanTira(p: PlanTira, t: number, reloj: number): PlanTira {
  const R = (Math.max(0, p.R - (t - p.t0)) * p.reloj) / reloj;
  return { ...p, reloj, t0: t, ct0: pasoTira(t, p).ct, R, entra: false };
}
/** En qué punto del gesto entra el golpe (0–1). */
const IMPACT = 0.32;
/** En qué punto suelta la flecha, y lo que tarda antes en tensar (s). */
const SUELTA = 0.18;
const TENSA = 0.55;
/** El arma gira seguido entre posturas (`Gente.gira`). */
const GIRA = true;
/** Píxeles de suelo por segundo al andar (`WALK_SPEED` del visor): la entrada de los jefes. */
const PASO = 16;
/** Lo que tarda en levantarse el que invocan (s). */
const RISE = 1.4;

/** Dónde está uno en la escena (píxeles del encuadre): para tocarlo y para sus marcas (T3.4). */
export interface Caja {
  x: number;
  feet: number;
  top: number;
  half: number;
}

/** Lo que dura el «¡Parado!» y el «¡Fallo!» de una reacción (4c; s de pelea). */
const PARADO = 0.9;
const FALLO = 0.8;
/** Lo que se ve la palabra de un rasgo (s). */
const RASGO = 1.2;

const palidos = new WeakMap<PixelBuffer, PixelBuffer>();
/** El mismo dibujo, pálido (el miedo del cobarde). */
function palido(src: PixelBuffer): PixelBuffer {
  const hit = palidos.get(src);
  if (hit) return hit;
  const out = new PixelBuffer(src.w, src.h);
  const mezcla = (v: number, a: number) => Math.round(v + (a - v) * 0.38);
  for (let y = 0; y < src.h; y++)
    for (let x = 0; x < src.w; x++) {
      const c = src.get(x, y);
      if (!alpha(c)) continue;
      const [r, g, bl] = unpack(c);
      // (El contorno oscuro se queda: si no, se deshace.)
      if (r + g + bl < 150) out.set(x, y, c);
      else out.set(x, y, pack([mezcla(r, 214), mezcla(g, 226), mezcla(bl, 240)]));
    }
  palidos.set(src, out);
  return out;
}

/** Las gotas de sudor que le saltan de la cabeza (`y`), en bucle. */
function sudor(b: PixelBuffer, x: number, y: number, s: number, seed: number): void {
  const gota = rgba('#8fd8ff');
  const luz = rgba('#e8f8ff');
  for (let k = 0; k < 3; k++) {
    const u = (s * 1.6 + k / 3 + seed * 0.13) % 1;
    const lado = k % 2 ? 1 : -1;
    const px = Math.round(x + lado * (4 + u * 5));
    const py = Math.round(y - 3 - 9 * u * (1 - u) * 2 + u * 6);
    b.set(px, py, luz);
    b.set(px, py + 1, gota);
  }
}
/** Las palabras de la pelea (`t` aquí dentro es el reloj). */
const texto = (k: 'parado' | 'fallo') => t(`ficha.combate.${k}`);
const suPoder = (id: DespiertaId) => t(`objetos.despertar.${id}.nombre`);

interface Pop {
  text: string;
  x: number;
  y: number;
  /** 0–1: lo que lleva subido. */
  u: number;
  color: string;
  /** Una palabra («¡Falla!») en vez de cifras. */
  word?: boolean;
}

/** Un golpe normal con ventaja (verde, con ▲) o en contra (gris, con ▼): el triángulo de las armas. */
const VENT_HEX = { [1]: '#63c74d', [-1]: '#a9b4c8' } as const;
const conVentaja = (hit: { amount: number; vent?: 1 | -1 }): Pick<Pop, 'text' | 'word'> =>
  hit.vent
    ? { text: `${hit.amount}${hit.vent > 0 ? '▲' : '▼'}`, word: true }
    : { text: String(hit.amount) };
const esMagia = (w: WeaponId | null) => w === 'baston' || w === 'varita';

/** La palabra de un golpe que no entra (como en la arena: gris si falla, azul si se esquiva). */
const missPop = (miss: 'falla' | 'esquiva', x: number, y: number, q: number): Pop => ({
  text: t(`ficha.combate.${miss}`),
  x,
  y: y - 8,
  u: (q - 0.32) / 0.68,
  color: miss === 'esquiva' ? '#2ce8f5' : '#c0cbdc',
  word: true,
});

/** La sombra a los pies (oscurece el suelo, tramada en los bordes). */
export function shadow(b: PixelBuffer, x: number, y: number, w: number): void {
  for (let dx = -w; dx <= w; dx++) {
    const edge = Math.abs(dx) > w - 2;
    for (let dy = 0; dy < 2; dy++) {
      if ((edge || dy === 1) && (x + dx + dy) % 2) continue;
      const X = Math.round(x + dx);
      const Y = Math.round(y + dy);
      if (!b.inside(X, Y)) continue;
      const [r, g, bl] = unpack(b.data[Y * b.w + X]!);
      b.data[Y * b.w + X] = pack([r * 0.62, g * 0.62, bl * 0.7]);
    }
  }
}

/** Un bando de héroes en la pelea y lo que el otro, si también son héroes, necesita saber de él. */
interface Lado {
  crew: Hero[];
  /** Hacia dónde mira: 1, a la derecha. */
  dir: number;
  contra?: Lado;
  /** Lo que pinta, con su fondo (`y`; a igual fondo, `k`). */
  capas: { y: number; k: number; pinta: () => void }[];
  /** Lo que va sabiendo (`Gente.lado`, en su orden): su sitio y dónde está en un momento; dónde, ahora. */
  base?: (i: number) => number;
  en?: (i: number, s: number) => ReturnType<typeof sitioDe>;
  x?: (i: number) => number;
  quieto?: (i: number) => Spr;
  /** El gesto de los suyos que le cae a uno del otro bando. */
  gestoEn?: (j: number) => EnGesto | undefined;
  sprs?: (Spr | null)[];
  cajas?: { heroes: (Caja | null)[]; foes: (Caja | null)[] };
}

const deHeroes = new WeakMap<Hero, FoeArt>();
/** Un héroe visto por los del otro bando (lo que ocupa y dónde se le da): no se pinta con esto. */
function comoEnemigo(h: Hero): FoeArt {
  let f = deHeroes.get(h);
  if (!f) {
    const p = fightSprites(h.look, h.enMano);
    f = {
      kind: 'bandido',
      what: 'heroe',
      poses: {
        idle: p.ready,
        idle2: p.ready,
        walk1: p.ready,
        walk2: p.ready,
        windup: p.windup,
        strike: p.strike,
        hurt: p.ready,
        down: p.ready,
      },
      foot: 9,
      chest: 14,
      span: 2 * HH + 2,
      big: false,
    };
    deHeroes.set(h, f);
  }
  return f;
}

/**
 * Los gestos hablan de un enemigo dibujado; si le cae a un héroe, su postura más parecida y sus pasos
 * (`lado`: 1, si mira hacia donde mira quien se lo hace).
 */
function comoHeroe(a: Actor, wid: WeaponId | null, lado: number): Actor {
  const { foe, dx = 0, dy = 0 } = a;
  const pose: FightPose | undefined =
    foe === 'strike' ? (wid === 'arco' ? 'thrust' : 'strike') : foe === 'windup' ? foe : undefined;
  return {
    ...(foe ? { pose: pose ?? 'ready' } : {}),
    dx: lado * dx,
    dy: dy + (foe === 'hurt' ? 1 : 0),
  };
}

/** Lo que se le ve encima mientras le dura (en un duelo). */
const encimaFx = (es: readonly Encima[], spr: Spr, t: number, dir: number, seed: number): Fx[] =>
  es.map((que): Fx =>
    que === 'barrera'
      ? {
          k: 'escudo',
          x: spr.x + dir * 9,
          y: spr.feet - 13,
          dir,
          color: 'amarillo',
          a: 0.4,
        }
      : que === 'provoca'
        ? { k: 'firma', x: spr.x, floor: spr.feet, rx: 10, color: 'amarillo', a: 0.8 }
        : { k: 'estado', estado: que, spr, t, seed },
  );

export class Gente {
  /** Cómo se reparte la pelea de ahora en la tira. */
  private plan?: PlanTira;
  private fightFrom = -1;
  /** Al ganar, los que quedaban en pie caen (cuándo acabó y cuánto duró la pelea). */
  private after?: { from: number; t: number; travel: number };
  /** Los enemigos de la última pelea y dónde estaban (los caídos se quedan en el camino). */
  private last?: { foes: FoeArt[]; xs: number[]; ys: number[] };
  /** Los enemigos de una pelea perdida que se quedan en pie (`m.stay`) y desde dónde se andaba. */
  private stay?: { foes: FoeArt[]; xs: number[]; travel: number };
  /** Por dónde va girando el arma de cada héroe (`gira`). */
  private giros = new Map<number, { t: number; deg: number }>();
  private pops: Pop[] = [];
  private sparks: { x: number; y: number; big: boolean }[] = [];
  /** Los efectos de este fotograma (`vfx.ts`) y el temblor de los grandes (px, arriba o abajo). */
  private fx: Fx[] = [];
  /** Los que pelean, tal como se pegaron (para la luz de los efectos, con Beta). */
  private sprs: Spr[] = [];
  shake = 0;
  /** Dónde está cada uno en el último fotograma de pelea (null: caído o fuera). */
  cajas: { heroes: (Caja | null)[]; foes: (Caja | null)[] } = { heroes: [], foes: [] };

  /** En la pelea: cuándo pasa de fase el jefe y por dónde va (el cielo que trae, `cielo-fase.ts`). */
  fase?: { at: number | undefined; ct: number };

  /** Parados celebrando (el paisaje no avanza aunque ya anden). */
  holds(m: MarchNow, time: number): boolean {
    if (m.mode !== 'walk') return false;
    if (this.fightFrom >= 0) return !!m.won;
    return !!this.after && time - this.after.from < AFTER;
  }

  /**
   * El fuego que lleva encima (Beta): se pinta con su muñeco, para que lo tape quien va delante; en
   * la lista de efectos va solo su luz.
   */
  private arde(b: PixelBuffer, spr: Spr, t: number, f: number, seed: number, entera?: true): void {
    if (f <= 0) return;
    const fx: FxFuego = { k: 'arde', spr, t, f, seed, ...(entera ? { entera } : {}) };
    drawFuego(b, fx);
    this.fx.push(fx);
  }

  draw(c: Ctx): void {
    this.fase = undefined;
    this.pops = [];
    this.sparks = [];
    this.fx = [];
    this.sprs = [];
    this.shake = 0;
    // La pelea en directo (T3.4): quien la pinta dice por dónde va.
    if (c.m.vivo) {
      this.after = undefined;
      this.fight(c, c.time);
      return;
    }
    if (c.m.mode === 'fight') {
      // Al abrir con la pelea empezada (`m.fightU`, los encargos), desde donde va.
      if (this.fightFrom < 0) {
        this.fightFrom = c.time - (c.m.fightU ?? 0) * fightSpan(c.m);
        this.plan = undefined;
      }
      this.after = undefined;
      this.fight(c, c.time - this.fightFrom);
    } else {
      if (this.fightFrom >= 0 && c.m.won && (c.m.mode === 'walk' || c.m.mode === 'wait'))
        this.after = { from: c.time, t: c.time - this.fightFrom, travel: c.travel };
      this.fightFrom = -1;
      const end = this.after ? (c.time - this.after.from) / AFTER : 1;
      if (this.after && end >= 0 && end < 1) {
        this.fight(c, this.after.t, end);
        return;
      }
      // Luego siguen andando y los caídos se quedan en el camino hasta salir de la vista.
      if (!this.after || !this.corpses(c)) this.after = undefined;
      // Perdida la pelea (`m.stay`): los enemigos en pie, viéndolos marchar.
      if (c.m.stay) this.stayers(c);
      else this.stay = undefined;
      if (hiding(c)) drawEscondidos(c);
      else this.walk(c);
    }
  }

  /** Los caídos de la pelea ganada, quietos en el suelo mientras el camino pasa (false: ya no se ven). */
  private corpses(c: Ctx): boolean {
    const { b, e, l, lk } = c;
    if (!this.last || !this.after) return false;
    const dir = c.m.home ? -1 : 1;
    const shift = c.travel - this.after.travel;
    let seen = false;
    this.last.foes.forEach((f, j) => {
      const x = Math.round(this.last!.xs[j]! - shift);
      if (x < -f.span || x > e.w + f.span) return;
      const img = foeFrame(f, 'down', 1, c.time);
      if (img.isEmpty()) return;
      seen = true;
      put(b, tinted(img, l, lk), x, e.feet + 1 + this.last!.ys[j]!, f.foot, img.h - 1, dir > 0);
    });
    return seen;
  }

  /**
   * Los enemigos de una pelea perdida, en pie donde se peleó, mirando al grupo que se marcha, hasta
   * que salen de la vista. Si no se vio la pelea, donde habrían estado (al otro lado del grupo).
   */
  private stayers(c: Ctx): void {
    const { b, e, l, lk, m } = c;
    if (!this.stay) {
      const foes = this.last?.foes ?? foesOf(m);
      // Se peleó mirando hacia el sitio: quedan del lado del que vienen (a la derecha, al volver).
      const side = m.home ? 1 : -1;
      let xs = this.last?.xs;
      if (!xs) {
        xs = [];
        let x = Math.round(e.w / 2 + side * 44);
        for (const f of foes) {
          xs.push(x);
          x += side * (f.span + 3);
        }
      }
      this.stay = { foes, xs, travel: c.travel };
    }
    const st = this.stay;
    const shift = c.travel - st.travel;
    st.foes.forEach((f, j) => {
      const x = Math.round(st.xs[j]! - shift);
      if (x < -f.span || x > e.w + f.span) return;
      // De cara al grupo: si se quedan a la derecha, miran a la izquierda.
      const left = x > e.w / 2;
      const img = tinted(foeFrame(f, 'idle', 0, c.time + j * 0.3), l, lk);
      shadow(b, x, e.feet, f.big ? 10 : 6);
      put(b, img, x, e.feet, f.foot, img.h - 1, left);
      if (f.arde && isBeta()) {
        const spr: Spr = { img, x, feet: e.feet, fx: f.foot, fy: img.h - 1, left };
        this.arde(b, spr, c.time, 1, 5, true);
      }
      if (f.hand) {
        const wp = WEAPONS[f.hand.weapon];
        const hd = HAND.ready;
        const d = left ? -1 : 1;
        putRot(
          b,
          wp.img,
          x + d * (hd.x - 9),
          e.feet - FEET_Y + hd.y,
          wp.px,
          wp.py,
          f.hand.weapon === 'arco' ? 0 : SWING.ready,
          left,
          (col) => tintColor(col, l),
        );
      }
    });
  }

  /** Andando por el camino. */
  private walk(c: Ctx): void {
    const { b, e, m, l, lk, time } = c;
    const crew = m.crew.map((c) => heroOf(c, m.dress?.[c.id]));
    const n = crew.length;
    const dir = m.home ? -1 : 1;
    const lead = Math.round(e.w / 2 + (dir * (n - 1) * GAP) / 2);
    const lame = crew.some((h) => h.hurt);
    // Pasos por segundo: el grupo va al paso del herido.
    // En retirada (`m.hurry`), más deprisa.
    const rate = c.walking ? (lame ? 6 : 8) * (m.hurry ? 1.5 : 1) : 0;
    // La escolta: el carro va detrás del último (`m.cart`).
    if (m.cart && n) {
      const k = cart();
      const x = lead - dir * ((n - 1) * GAP + 14);
      shadow(b, x, e.feet, 7);
      put(b, tinted(k, l, lk), x, e.feet + 1, Math.round(k.w / 2), k.h - 1, dir < 0);
    }
    // Quién lleva saco: los sanos, de delante atrás, hasta `m.sacks`.
    const carries = new Set<number>();
    if (m.loot)
      crew.forEach((h, i) => {
        if (!h.hurt && carries.size < (m.sacks ?? n)) carries.add(i);
      });
    // De atrás adelante (el de delante tapa al de detrás).
    for (let i = n - 1; i >= 0; i--) {
      const h = crew[i]!;
      const spr = heroSprites(h.look, h.marks);
      const x = lead - dir * i * GAP;
      // Haciendo lo suyo (`m.work`): a ratos trabajan (cavan, golpean, buscan) con su arma y a
      // ratos miran alrededor.
      if (m.work && !c.walking) {
        const p = (time / 1.6 + i * 0.29) % 1;
        shadow(b, x, e.feet, 5);
        if (p < 0.5) this.gesture(c, h, x, p < 0.25 ? 'windup' : 'strike', dir);
        else {
          const img = spr.idle[Math.abs(Math.floor(time * 2 + i)) % 2]!;
          put(b, tinted(img, l, lk), x, e.feet, 9, FEET_Y, dir < 0);
        }
        continue;
      }
      // Celebrándolo (`m.cheer`): brazos arriba y saltitos (el herido, quieto).
      if (m.cheer && !c.walking) {
        const up = !h.hurt && Math.floor(time * 3 + i) % 2 === 0;
        shadow(b, x, e.feet, 5);
        put(
          b,
          tinted(up ? spr.cheer : spr.idle[0]!, l, lk),
          x,
          e.feet - (up ? 1 : 0),
          9,
          FEET_Y,
          dir < 0,
        );
        continue;
      }
      // Mirando alrededor (`m.look`, al llegar) o, en retirada, mirando atrás un momento (`m.glance`):
      // se vuelven hacia el otro lado y parpadean de vez en cuando.
      const turned =
        (m.look && !c.walking && Math.floor(time / 1.9 + i * 0.7) % 3 === 0) ||
        (m.glance && c.walking && !h.hurt && (time / 2.4 + i * 0.37) % 1 < 0.22);
      if (turned || (m.look && !c.walking)) {
        const blink = Math.floor(time * 3 + i * 5) % 17 === 0;
        const img = blink ? spr.blink : spr.idle[Math.abs(Math.floor(time * 2 + i)) % 2]!;
        shadow(b, x, e.feet, 5);
        if (carries.has(i)) {
          const sack = loot(m.loot === 'rico' && i === Math.min(...carries));
          put(b, tinted(sack, l, lk), x - dir * 7, e.feet - 4, 5, sack.h - 1, dir < 0);
        }
        put(b, tinted(img, l, lk), x, e.feet, 9, FEET_Y, turned ? dir > 0 : dir < 0);
        continue;
      }
      let f: number;
      let dip = 0;
      if (!c.walking) f = 0;
      else if (h.hurt) {
        // Cojea: la pierna mala apoya poco (pasa deprisa por esos tiempos) y el cuerpo se hunde.
        const ph = (((time * rate + i * 3) % 8) + 8) % 8;
        const warp = ph < 5 ? ph * 0.8 : 4 + (ph - 5) * (4 / 3);
        f = Math.floor(warp) % 8;
        dip = f === 4 || f === 5 ? 1 : 0;
      } else f = ((Math.floor(time * rate + i * 3) % 8) + 8) % 8;
      shadow(b, x, e.feet, 5);
      // El botín a la espalda de los que van sanos (`m.loot`): detrás del cuerpo, de la cintura a
      // los hombros, y se mece con el paso.
      if (carries.has(i)) {
        const sack = loot(m.loot === 'rico' && i === Math.min(...carries));
        const bob = c.walking && f % 4 === 0 ? 1 : 0;
        put(b, tinted(sack, l, lk), x - dir * 7, e.feet + dip - 4 + bob, 5, sack.h - 1, dir < 0);
      }
      const img = c.walking ? spr.walk[f]! : spr.idle[Math.abs(Math.floor(time * 2 + i)) % 2]!;
      put(b, tinted(img, l, lk), x, e.feet + dip, 9, FEET_Y, dir < 0);
    }
  }

  /**
   * El arco (Beta): tensa el rato antes de soltar (`TENSA` s) y se queda un poco con el brazo al frente. Nulo si
   * no está tirando.
   */
  private tiro(tr: Track, phase: (at: number) => number, span: number): { tensa: number } | null {
    if (!isBeta()) return null;
    for (const a of tr.acts) {
      if (a.kind !== 'golpe') continue;
      const falta = (SUELTA - phase(a.at)) * span;
      if (falta >= 0 && falta < TENSA) return { tensa: Math.min(1, (1 - falta / TENSA) * 1.5) };
      if (falta < 0 && falta > -0.3) return { tensa: 0 };
    }
    return null;
  }

  /**
   * El ángulo del arma de un héroe, que gira seguido hasta el de su postura (Beta): despacio al
   * coger impulso y deprisa al pegar. Decidido el 24 de diciembre; si no encaja con los enemigos,
   * que van por fotogramas, se vuelve a los saltos con `GIRA` a `false`.
   */
  private gira(i: number, hasta: number, t: number): number {
    const de = this.giros.get(i);
    const dt = de ? t - de.t : -1;
    if (!GIRA || !isBeta() || !de || dt < 0 || dt > 0.25) {
      this.giros.set(i, { t, deg: hasta });
      return hasta;
    }
    const falta = hasta - de.deg;
    const deg =
      de.deg + Math.sign(falta) * Math.min(Math.abs(falta), dt * (falta > 0 ? 1400 : 600));
    this.giros.set(i, { t, deg });
    return deg;
  }

  /** Un gesto con el arma, plantado (trabajando): la carga o el golpe. */
  private gesture(c: Ctx, h: Hero, x: number, pose: FightPose, dir: number): void {
    const { b, e, l, lk } = c;
    const img = fightSprites(h.look, h.enMano, true)[pose];
    put(b, tinted(img, l, lk), x, e.feet, 9, FEET_Y, dir < 0);
    const wid = manoDe(h.crew);
    if (!wid) return;
    const hd = HAND[pose];
    pegaMano(
      b,
      h.crew,
      x + dir * (hd.x - 9),
      e.feet - FEET_Y + hd.y,
      giroDe(wid, pose, SWING),
      dir < 0,
      (col) => tintColor(h.look.paja ? deMadera(col) : col, l),
    );
  }

  /** Los enemigos de esta pelea (de dos a tres; uno, si es grande; tres, si son alimañas). */
  private foes(m: MarchNow): FoeArt[] {
    return foesOf(m);
  }

  /** El guion de la pelea de ahora: la de verdad si viene (`m.sim`); si no, uno de relleno. */
  private scriptOf(m: MarchNow, heroes: number, n: number): Script {
    if (m.sim)
      return scriptOf(
        m.sim,
        m.crew.map((h) => h.id),
        n,
      );
    return stubScript(heroes, n, m.won !== false, TURN);
  }

  /**
   * La pelea, tal cual fue (`replay.ts`): cada uno pega cuando pegó, a quien pegó y lo que quitó;
   * cae quien cayó y cuando cayó. `t`: segundos desde que empezó; `end` (0–1): ganada, el grupo
   * lo celebra.
   */
  private fight(c: Ctx, t: number, end?: number): void {
    const { b, e, m, l } = c;
    const contra = m.vivo?.contra;
    // Cada bando de héroes se cuenta desde su lado (en un duelo, dos: el otro, en espejo).
    const lados: Lado[] = [
      { crew: m.crew.map((x) => heroOf(x, m.dress?.[x.id])), dir: m.home ? -1 : 1, capas: [] },
    ];
    if (contra) {
      const otro = contra.crew.map((x) => heroOf(x, contra.dress?.[x.id]));
      lados.push({ crew: otro, dir: -lados[0]!.dir, capas: [], contra: lados[0]! });
      lados[0]!.contra = lados[1]!;
    }
    const van = lados.map((yo) => this.lado(c, t, end, yo));
    const juntos = () => van.forEach((g) => g.next());
    juntos(); // Dónde tiene cada uno su sitio.
    juntos(); // Dónde está ahora.
    juntos(); // Qué hace.
    juntos(); // Lo que va en el suelo.
    // Todos juntos, de atrás adelante. (Orden estable: a igual fondo, los enemigos antes.)
    lados
      .flatMap((x) => x.capas)
      .map((x, o) => ({ ...x, o }))
      .sort((a, z) => a.y - z.y || a.k - z.k || a.o - z.o)
      .forEach((x) => x.pinta());
    // Y los efectos, con los dibujos ya pegados.
    juntos();
    const [uno, dos] = lados;
    this.cajas = dos ? { heroes: uno!.cajas!.heroes, foes: dos.cajas!.heroes } : uno!.cajas!;
    drawFxScene(b, this.fx, l);
    // Con Beta, lo que brilla alumbra: el perfil de los que lo miran, su relieve y el suelo.
    if (isBeta()) iluminar(b, this.sprs, lucesDe(this.fx), e.feet, l.night);
  }

  /**
   * La pelea desde un bando de héroes, por partes: en cada `yield` espera a que el otro (si también
   * son héroes) llegue al mismo punto, porque cada uno necesita saber dónde está y qué hace el otro.
   */
  private *lado(
    c: Ctx,
    t: number,
    end: number | undefined,
    yo: Lado,
  ): Generator<undefined, void, void> {
    const { b, e, m, l, lk } = c;
    const { crew, dir } = yo;
    /** El otro bando, si son héroes (un duelo): se pintan ellos, desde su lado. */
    const rv = yo.contra;
    const primero = dir === (m.home ? -1 : 1);
    const encima = m.vivo?.contra?.encima?.[primero ? 'heroes' : 'foes'];
    const foes = rv ? rv.crew.map(comoEnemigo) : this.foes(m);
    const n = crew.length;
    const vivo = m.vivo;
    const sc = (primero ? vivo : vivo?.contra)?.script ?? this.scriptOf(m, n, foes.length);
    // En directo, la pelea cabe en su hora del camino (más deprisa si hace falta); al repetirla,
    // a su paso (`pace` 1; el botón de acelerar adelanta el reloj).
    let tira: { ct: number; pace: number } | undefined;
    if (!vivo && !m.loop && m.pace === undefined && end === undefined) {
      const reloj = m.reloj ?? 1;
      this.plan ??= planTira(sc.T, reloj, conFilas(sc));
      if (this.plan.reloj !== reloj) this.plan = replanTira(this.plan, t, reloj);
      tira = pasoTira(t, this.plan);
    }
    const pace = vivo ? 1 : (tira?.pace ?? m.pace ?? Math.max(1, sc.T / LIVE));
    // Los encargos, mientras no se sabe cómo acaba: la pelea vuelve a empezar (con un respiro).
    const ct = vivo
      ? vivo.at
      : end !== undefined
        ? sc.T + 99
        : m.loop
          ? (t * pace) % (sc.T + 2 * TURN)
          : (tira?.ct ?? t * pace);
    // En directo, ganada: cuando acaban de caer, lo celebran; perdida, se retiran.
    const gana = primero ? vivo?.fin?.won : vivo?.contra?.won;
    if (vivo?.fin && gana && ct > vivo.fin.at + 0.9)
      end = Math.min(0.99, (ct - vivo.fin.at - 0.9) / AFTER);
    if (end === undefined) this.fase = { at: sc.foes[0]?.phases?.[0], ct };
    const retreat = vivo?.fin && !gana ? Math.max(0, ct - vivo.fin.at - 1.2) : 0;
    // La entrada: el grupo llega andando y los enemigos se acercan con el suelo.
    const entra = vivo && ct < 0 ? Math.round(-ct * PASO) : 0;
    // Lo que dura cada gesto en segundos de la pelea; la fase del gesto que empezó en `at` (el
    // golpe entra en 0,32, como en el resto de peleas).
    const span = TURN * pace;
    const phase = (at: number) => (ct - at) / span + IMPACT;
    /** El gesto de ahora de uno (o nada): el último que ha empezado y no ha acabado. */
    const actOf = (tr: Track): { a: Act; p: number } | null => {
      for (let i = tr.acts.length - 1; i >= 0; i--) {
        const p = phase(tr.acts[i]!.at);
        if (p >= 1) return null;
        if (p >= 0) return { a: tr.acts[i]!, p };
      }
      return null;
    };
    const deprisa = !!tira && tira.pace > TIRA.v;
    /** Lo que ha recibido hace poco (para la cifra que sube y el retroceso). */
    const takenOf = (tr: Track) =>
      tr.taken
        .map((x) => ({ x, p: phase(x.at) }))
        .filter(({ p }) => p >= IMPACT && p < 1)
        // En lo deprisa de la tira, solo lo último (se amontonarían las cifras).
        .slice(deprisa ? -1 : 0);
    /** La caída de ahora: la última o, si se levantó, la de antes mientras seguía en el suelo. */
    const fallOf = (tr: Track) => {
      if (tr.downAt !== Infinity && ct >= tr.downAt - span) return tr.downAt;
      for (const u of tr.ups ?? []) if (ct < u.up && ct >= u.down - span) return u.down;
      return Infinity;
    };
    const fallP = (tr: Track) => {
      const d = fallOf(tr);
      return d === Infinity ? -1 : phase(d);
    };
    // Cae del todo un poco después del golpe que le tumba (el golpe se ve primero).
    const isDown = (j: number) => fallP(sc.foes[j]!) > 0.55;
    const heroDown = (i: number) => !!sc.heroes[i] && fallP(sc.heroes[i]!) > 0.55;
    /** Se está levantando (invocar): lo que lleva (0–1), o -1. */
    const rising = (tr: Track) => {
      for (const u of tr.ups ?? []) if (ct >= u.up && ct < u.up + RISE) return (ct - u.up) / RISE;
      return -1;
    };
    const flash = !deprisa && Math.floor(t * 20) % 2 === 0;
    const white = rgba('#ffffff');
    // Posiciones: el grupo a un lado, los enemigos al otro, de cara (`coloca`).
    // (`nueva`: con el motor nuevo, en directo o en la tira: cada gesto, cuando lo hace.)
    const pos = rv && vivo?.filas ? enDuelo(e, sc, vivo.filas, dir) : coloca(e, m, foes, n, sc);
    const nueva = !!vivo || !!pos.filas;
    const lead = pos.lead;
    // Con las dos líneas (T4.4): cada uno en su sitio, lo que haya avanzado y sus viajes (sale,
    // pega y vuelve). Los caídos se quedan donde cayeron.
    const fil = pos.filas;
    const cuando = (tr: Track | undefined) => Math.min(ct, tr ? fallOf(tr) : ct);
    const heroBase = (i: number): number =>
      fil
        ? avance(sc.heroes[i], cuando(sc.heroes[i]), fil.hx[i]!, fil.hAdv[i]!, dir, fil.paso)
        : lead - dir * i * (GAP + 2);
    const foeBase = (j: number): number =>
      rv
        ? rv.base!(j)
        : fil
          ? avance(sc.foes[j], cuando(sc.foes[j]), fil.xs[j]!, fil.fAdv[j]!, -dir, fil.paso)
          : pos.xs[j]!;
    // R1: los de cuerpo a cuerpo avanzan en bloque hasta el frente (el centro del hueco), cada uno
    // con su escalonado: el que va más adelante de cada bando queda cara a cara con el otro.
    const delante = (xs: number[]) => (dir > 0 ? Math.max(...xs) : Math.min(...xs));
    const frenteH =
      fil && crew.length ? fil.centro - dir * 2 - delante(fil.hx.map((x) => x + dir * HH)) : 0;
    const frenteF =
      fil && foes.length
        ? fil.centro +
          dir * 2 -
          -delante(
            fil.xs.flatMap((x, j) =>
              esBloque(foes[j]) ? [] : [-(x - dir * bulto(foes[j]!).cara)],
            ),
          )
        : 0;
    /** Entre las dos líneas de los héroes, con la primera ya en el frente: donde va la Trampa. */
    const medio = fil
      ? fil.centro - dir * Math.round((HUECO_PASOS / 4 + ENTRE / 2) * fil.paso + HH)
      : 0;
    /** El sitio de un enemigo en `s` (con las dos líneas). */
    const foeEn = (j: number, s: number): ReturnType<typeof sitioDe> =>
      rv
        ? rv.en!(j, s)
        : sitioDe(sc.foes[j], Math.min(s, cuando(sc.foes[j])), foeBase(j), (i, frente, v) =>
            frente
              ? foeBase(j) + frenteF
              : v.cepo
                ? medio
                : v.dentro && i < n
                  ? heroEn(i, s).x
                  : i < n
                    ? heroBase(i) + dir * (HH + bulto(foes[j]!).cara + 1)
                    : foeBase(j),
          );
    /** Junto a uno que se ha colado (donde estaba en `s`), por el lado de donde viene el héroe. */
    const junto = (i: number, j: number, s: number) => {
      const fx = foeEn(j, s).x;
      const b = bulto(foes[j]!);
      return dir * (heroBase(i) - fx) > 0
        ? fx + dir * (b.espalda + HH + 1)
        : fx - dir * (b.cara + HH + 1);
    };
    const heroEn = (i: number, s: number): ReturnType<typeof sitioDe> =>
      fil
        ? sitioDe(
            sc.heroes[i],
            Math.min(s, cuando(sc.heroes[i])),
            heroBase(i),
            (j, frente, v) =>
              frente
                ? heroBase(i) + frenteH
                : foes[j] && v.dentro
                  ? junto(i, j, v.at)
                  : foes[j]
                    ? foeBase(j) - dir * (bulto(foes[j]!).cara + HH + 1)
                    : heroBase(i),
            vuelveAndando(crew[i]!.crew),
            // El cobarde que huye: a la segunda línea (el que ya está allí, unos pasos más atrás).
            heroBase(i) - dir * Math.round(sc.heroes[i]?.row === 1 ? 5 : ENTRE * fil.paso),
          )
        : { x: heroBase(i), d: 0, alto: 0 };
    Object.assign(yo, { base: heroBase, en: heroEn });
    yield;
    const heroMv = crew.map((_, i) => heroEn(i, ct));
    const foeMv: ReturnType<typeof sitioDe>[] = foes.map((_, j) =>
      fil ? foeEn(j, ct) : { x: foeBase(j), d: 0, alto: 0 },
    );
    // (La ola negra arrastra a los de delante: `areas-vivo.ts`.)
    // (Y el remolino trae a los de atrás hasta el frente: `revancha-vivo.ts`.)
    const olas = crew.map((_, i) => {
      const r = traido(sc.heroes[i], ct);
      if (!r.k || !fil) return arrastrado(sc.heroes[i], ct);
      return { dx: -Math.round(r.k * (fil.hAdv[i]! + dir * frenteH)), vuelve: r.vuelve };
    });
    /** El hechizado por los hilos, que va a pegar a uno de los suyos. */
    const titeres = crew.map((_, i) => titere(sc.heroes[i], ct));
    // (En la entrada, el suelo corre hacia los del otro lado: si son héroes, llegan con él.)
    const llega = primero ? 0 : dir * entra;
    const enSitio = (i: number) => (heroMv[i]?.x ?? heroBase(i)) - dir * olas[i]!.dx - llega;
    const heroX = (i: number) => {
      const x = enSitio(i);
      const z = titeres[i];
      if (!z) return x;
      const va = enSitio(z.to) - x;
      return x + Math.round(z.k * (va - Math.sign(va) * 13));
    };
    const heroY = (i: number) => (fil ? (fil.hy[i] ?? 0) : 0);
    yo.x = heroX;
    yield;
    const foeXs = foeMv.map((mv, j) => (rv ? rv.x!(j) : entra ? mv.x + dir * entra : mv.x));
    /**
     * Hacia dónde mira cada héroe: a los enemigos o, si el último al que fue o pegó se ha colado
     * detrás de él, hacia atrás (hasta que cae o se va).
     */
    const heroDir = crew.map((_, i) => {
      const tr = sc.heroes[i];
      if (!fil || !tr || end !== undefined || !foes.length) return dir;
      const z = titeres[i];
      if (z) return enSitio(z.to) < enSitio(i) ? -1 : 1;
      if (dejado(tr, ct, 'hilos') || (olas[i]!.vuelve && olas[i]!.dx < 0)) return -dir;
      const viaje = tr.trips?.filter((v) => v.at <= ct && !v.atras).at(-1);
      const golpe = tr.acts.filter((a) => a.at <= ct && a.kind === 'golpe' && a.blows[0]).at(-1);
      const j =
        golpe && golpe.at >= (viaje?.at ?? -1) ? golpe.blows[0]!.to : viaje?.dentro ? viaje.to : -1;
      const ft = sc.foes[j];
      if (!ft || isDown(j) || ['salto', 'tunel'].includes(foeMv[j]?.fase ?? '')) return dir;
      return dir * (foeXs[j]! - heroX(i)) < -2 ? -dir : dir;
    });
    // Al ir y volver, el enemigo va algo más cerca de la cámara (no pisa a los suyos).
    // El hielo, justo delante del encerrado.
    const yOf = (j: number) =>
      esBloque(foes[j])
        ? heroY(sc.foes[j]?.trips?.at(-1)?.to ?? 0) + 0.5
        : pos.ys[j]! + (foeMv[j]?.fase ? 2 : 0);
    /** Los golpes de revancha que se están viendo: quién y hace cuánto. */
    const revanchas = (hace: (a: Act, s: number, j: number) => void): void => {
      if (end !== undefined || !fil) return;
      sc.foes.forEach((tr, j) => {
        for (const a of tr.acts) {
          const s = ct - a.at;
          if (a.move && s >= -0.35 && s <= GOLPE_FX) hace(a, s, j);
        }
      });
    };
    // R3 (parte 4, con Beta): el especial que hace ahora cada héroe, con su gesto y su efecto
    // (`gestos.ts`): empieza un poco antes del golpe del motor (`pega`) y dura lo suyo.
    const gestos: (EnGesto | null)[] = crew.map((_, i) => {
      const tr = sc.heroes[i];
      if (!isBeta() || !tr || !foes.length || end !== undefined || heroDown(i)) return null;
      /** El gesto con su enemigo, su sitio y su aliado. */
      const con = (
        g: Gesto,
        u: number,
        foe: number,
        ally: number | undefined,
        k?: number,
      ): EnGesto => {
        const j = Math.max(0, Math.min(foes.length - 1, foe));
        const x0 = heroX(i);
        const gd = heroDir[i]!;
        const d: Sitio = {
          x0,
          dist: Math.max(0, gd * ((foeXs[j] ?? x0) - x0)),
          ...(fil ? { cepo: gd * (medio - x0) } : {}),
        };
        // El aliado: al que va (Curar, Barrera) o, si va a todos, otro de los suyos en pie.
        const otro = crew.findIndex((_, o) => o !== i && !heroDown(o));
        const a = ally ?? (otro >= 0 ? otro : i);
        if (k !== undefined)
          return { g, u: 0, j, d, ally: a, dir: gd, carga: k, act: { heroe: posturaCarga(g, k) } };
        return { g, u, j, d, ally: a, dir: gd, act: g.accion(u, d) };
      };
      // La reacción (4c): manda sobre lo que estuviera haciendo.
      const re = [...(tr.reacciones ?? [])]
        .reverse()
        .find((r) => ct >= r.at - REACCIONES[r.id].pega);
      if (re) {
        const g = REACCIONES[re.id];
        const u = ct - re.at + g.pega;
        if (u < duraDe(g)) {
          const G = con(g, u, re.foe, crew[re.al] && !heroDown(re.al) ? re.al : i);
          const al = Math.round(G.dir * (heroX(G.ally) - G.d.x0));
          G.act = g.accion(u, { ...G.d, al });
          return { ...G, reaccion: true, ...(re.magia ? { magia: true } : {}) };
        }
      }
      // El especial que carga (4b): quieto en su postura hasta que empieza la acción, que acaba
      // de pegar cuando el motor lo suelta (así en directo se ve entero, aunque aún no haya
      // salido).
      const cg = [...(tr.cargas ?? [])].reverse().find((x) => x.at <= ct);
      const gc = cg && GESTOS[cg.skill];
      if (cg && gc && (cg.lost === undefined || ct < cg.lost)) {
        const R = cg.at + cg.warn;
        const u = ct - R + gc.pega;
        if (u < 0)
          return con(gc, 0, cg.foe ?? 0, cg.ally, (ct - cg.at) / Math.max(0.1, cg.warn - gc.pega));
        if (u < duraDe(gc)) return con(gc, u, cg.foe ?? 0, cg.ally);
      }
      for (let k = tr.acts.length - 1; k >= 0; k--) {
        const a = tr.acts[k]!;
        const g = a.skill ? GESTOS[a.skill] : undefined;
        if (!g) continue;
        const u = ct - a.at + g.pega;
        if (u < 0) continue;
        if (u >= duraDe(g)) return null;
        return con(g, u, a.foe ?? a.blows[0]?.to ?? 0, a.ally);
      }
      return null;
    });
    /** El gesto que le cae a un enemigo (el último que le apunta). */
    const gestoEn = (j: number) =>
      gestos.filter((x): x is EnGesto => !!x && x.j === j && !!x.act.enemigo).at(-1);
    /** Uno de los suyos, de pie en su sitio. */
    const quieto = (o: number, d = dir): Spr => ({
      img: fightSprites(crew[o]!.look, crew[o]!.enMano).ready,
      x: heroX(o),
      feet: e.feet + heroY(o),
      fx: 9,
      fy: FEET_Y,
      left: d < 0,
    });
    /** Dónde están (con el enemigo a la derecha, como se escriben los gestos). */
    const puesto = (i: number, G: EnGesto, real: boolean): Puesto => {
      const c0 = G.d.x0;
      const dir = G.dir;
      const local = (s0: Spr) => (dir < 0 ? espejoSpr(s0, c0) : s0);
      const ha = G.act.heroe ?? {};
      const h = crew[i]!;
      const heroe = (real && heroSprs[i]) || {
        img: fightSprites(h.look, h.enMano)[ha.pose ?? 'ready'],
        x: Math.round(heroX(i) + dir * (ha.dx ?? 0)),
        feet: Math.round(e.feet + heroY(i) + (ha.dy ?? 0)),
        fx: 9,
        fy: FEET_Y,
        left: dir < 0,
      };
      const f = foes[G.j]!;
      const ea = G.act.enemigo ?? {};
      const fimg = foeFrame(f, ea.foe ?? 'idle', ea.u ?? 0, t);
      const enemigo = (real && sprs[G.j]) ||
        (rv && rv.quieto!(G.j)) || {
          img: fimg,
          x: Math.round(foeXs[G.j]! + dir * (ea.dx ?? 0)),
          feet: Math.round(e.feet + yOf(G.j) + (ea.dy ?? 0)),
          fx: f.foot,
          fy: fimg.h - 1,
          left: dir > 0,
        };
      const deReady = (o: number) => quieto(o, dir);
      // (En una reacción, el protegido, donde estaba: si es él mismo, su sitio.)
      const segundo = (real && G.ally !== i && heroSprs[G.ally]) || deReady(G.ally);
      const vivos = crew.map((_, o) => o).filter((o) => !heroDown(o));
      const otro = real ? foes.findIndex((_, o) => o !== G.j && !isDown(o) && !!sprs[o]) : -1;
      return {
        ...(G.reaccion
          ? {
              grupo: vivos.map((o) => local((real && heroSprs[o]) || deReady(o))),
              ...(otro >= 0 ? { otro: local(sprs[otro]!) } : {}),
              ...(G.magia ? { magia: true } : {}),
            }
          : {}),
        heroe: local(heroe),
        enemigo: local(enemigo),
        segundo: local(segundo),
        floor: e.feet + heroY(i),
        dir: 1,
        color: G.g.color,
      };
    };
    /** Los de su acción y, con una legendaria, su remate. */
    const conRemate = (i: number, G: EnGesto, p: Puesto): Fx[] => {
      const ley = crew[i]!.crew.leyenda;
      return [...G.g.fx(p, G.u, G.d), ...(ley ? remateFx(ley, G.g, p, G.u) : [])];
    };
    /** Sus efectos, ya del lado que toca. */
    const gestoFx = (i: number, G: EnGesto, real: boolean): Fx[] =>
      (G.carga !== undefined
        ? fxCarga(G.g, puesto(i, G, real), G.carga, t)
        : conRemate(i, G, puesto(i, G, real))
      ).map((f) => (G.dir < 0 ? espejo(f, G.d.x0) : f));
    const heroSprs: (Spr | null)[] = crew.map(() => null);
    Object.assign(yo, { quieto, gestoEn, sprs: heroSprs });
    yield;
    // Lo que va en el suelo, bajo la gente (la telegrafía de T3.3 y lo de los gestos).
    if (primero) c.m.suelo?.(b);
    const sueloGestos = gestos.flatMap((G, i) => (G ? gestoFx(i, G, false) : []));
    // La Trampa puesta, entre las dos líneas, hasta que se cierra.
    if (fil && end === undefined)
      for (const c of sc.cepos ?? []) {
        // (La cerrada, delante del que cae: con los demás efectos.)
        if (c.at > ct || (c.cierra !== undefined && c.cierra <= ct)) continue;
        sueloGestos.push({ k: 'cepo', x: medio, floor: e.feet, cierra: -1, t: ct });
      }
    if (end === undefined)
      crew.forEach((_, i) => {
        if (!heroDown(i))
          sueloGestos.push(...areaSuelo(sc.heroes[i], ct, heroX(i), e.feet + heroY(i)));
      });
    revanchas((a, s, j) => {
      sueloGestos.push(...revanchaSuelo(a, s, foeXs[j]!, e.feet, dir, fil!.centro));
      if (a.move === 'calla' && s > 0.04 && s < 0.6)
        this.shake = Math.round(3 * (1 - s / 0.6)) * (Math.floor(t * 40) % 2 ? 1 : -1);
    });
    if (sueloGestos.length) drawFxSuelo(b, sueloGestos, l);
    for (const G of gestos)
      if (G?.act.tiembla) this.shake = (Math.floor(t * 40) % 2 ? 1 : -1) * G.act.tiembla;
    // De atrás adelante (y los caídos, debajo).
    const order = foes
      .map((_, j) => j)
      .sort((a, b) => yOf(a) - yOf(b) || Number(isDown(b)) - Number(isDown(a)) || b - a);
    this.last = { foes, xs: foeXs, ys: foes.map((_, j) => yOf(j)) };
    const cajas: { heroes: (Caja | null)[]; foes: (Caja | null)[] } = {
      heroes: crew.map(() => null),
      foes: foes.map(() => null),
    };
    /** El dibujo de cada enemigo tal como se pegó (para sus efectos, tras pintar al grupo). */
    const sprs: (Spr | null)[] = rv?.sprs ?? foes.map(() => null);
    const water = m.terrain === 'pantano';
    const lunge = (p: number) => (p > 0.3 && p < 0.58 ? 3 : 0);
    const heroActs = sc.heroes.map(actOf);
    // Los enemigos (los caídos, debajo).
    /** El bloque de hielo: crece, se raja con lo que le dan y salta en pedazos. */
    const pintaHielo = (j: number, f: FoeArt, tr: Track): void => {
      if (end !== undefined || ct >= tr.downAt) return;
      const de = tr.trips?.at(-1)?.to ?? 0;
      const taken = takenOf(tr);
      const dado = taken.some(({ p }) => p < 0.44);
      const x = foeXs[j]! + (dado && flash ? 1 : 0);
      const feet = Math.round(e.feet + heroY(de)) + 4;
      const k = Math.min(1, (ct - (tr.bornAt ?? ct)) / CRECE_HIELO);
      const { idle } = f.poses;
      const alto = Math.max(1, Math.round(idle.h * k));
      const img = k < 1 ? idle.crop(0, idle.h - alto, idle.w, alto) : idle;
      put(b, img, x, feet, f.foot, alto - 1, false);
      sprs[j] = { img, x, feet, fx: f.foot, fy: alto - 1, left: false };
      cajas.foes[j] = { x, feet, top: feet - idle.h, half: Math.round(f.span / 2) };
      const vida = sc.heroes[de]?.deja?.filter((d) => d.que === 'hielo' && d.at <= ct).at(-1)?.vida;
      const va = vida
        ? tr.taken.reduce((s, h) => s + (h.at <= ct && !h.miss ? h.amount : 0), 0) / vida
        : 0;
      if (k >= 1) {
        this.fx.push({
          k: 'rv',
          que: 'rajas',
          x,
          floor: feet - 4,
          n: Math.min(4, Math.floor(va * 5)),
        });
        const y = feet - idle.h - 5;
        this.fx.push({ k: 'rv', que: 'barra', x, y, w: 22, va: 1 - va, hex: '#8be9ff' });
      }
      taken.forEach(({ x: hit, p }, i) => {
        if (!hit.amount) return;
        this.fx.push({ k: 'impact', x, y: feet - 18, a: (p - 0.32) / 0.16, big: hit.crit });
        this.pops.push({
          ...conVentaja(hit),
          x: x + 14,
          y: feet - 34 - i * 7,
          u: (p - 0.32) / 0.68,
          color: hit.crit ? '#fee761' : '#ffffff',
        });
      });
    };
    const pintaEnemigo = (j: number): void => {
      const f = foes[j]!;
      const tr = sc.foes[j];
      if (!tr) return;
      // Uno nuevo que invocan: no está hasta que sale del suelo.
      if (tr.bornAt !== undefined && ct < tr.bornAt) return;
      if (esBloque(f)) return pintaHielo(j, f, tr);
      const suelo = e.feet + yOf(j);
      const down = isDown(j);
      // En el aire, si salta (T4.4): los pies, sobre su sombra.
      // Le cae el gesto de un héroe (R3): su postura y lo que se mueve.
      const gde = down ? undefined : gestoEn(j);
      const ge = gde?.act.enemigo;
      const feet = suelo - (down ? 0 : foeMv[j]!.alto) + Math.round(ge?.dy ?? 0);
      const act = down ? null : actOf(tr);
      const p = act?.p ?? 0;
      // Sale (nuevo) o se levanta (caído): asoma del suelo o su caída al revés, con su luz violeta.
      const born = tr.bornAt !== undefined ? (ct - tr.bornAt) / RISE : -1;
      const rise = rising(tr);
      if ((born >= 0 && born < 1) || rise >= 0) {
        const u = born >= 0 && born < 1 ? born : rise;
        const nuevo = born >= 0 && born < 1;
        this.fx.push(...invocarFx(foeXs[j]!, feet, u * RISE, nuevo, water, j * 13 + 35));
        const img = nuevo
          ? tinted(foeFrame(f, 'idle', 0, t), l, lk)
          : tinted(foeFrame(f, 'down', Math.max(0, 1 - (u * RISE - 0.3) / 0.9), t), l, lk);
        if (nuevo) asoma(b, img, foeXs[j]!, feet, f.foot, img.h - 1, dir > 0, (u * RISE - 0.3) / 1);
        else put(b, img, foeXs[j]!, feet + (u < 0.3 ? 1 : 0), f.foot, img.h - 1, dir > 0);
        return;
      }
      // Bajo tierra: se hunde, corre por debajo (se ve el montón) y sale.
      const bajo = foeMv[j]!;
      if (!down && bajo.fase === 'tunel') {
        const v = tr.trips!.filter((z) => z.at <= ct).at(-1)!;
        const s = ct - v.at;
        const sale = s > v.go / 2;
        const u = bajo.fuera ?? 1;
        const img = tinted(foeFrame(f, sale ? 'strike' : 'windup', sale ? u * 0.5 : 0.5, t), l, lk);
        if (u > 0) asoma(b, img, foeXs[j]!, suelo, f.foot, img.h - 1, dir > 0, u);
        else
          this.fx.push({
            k: 'rv',
            que: 'monton',
            x: foeXs[j]!,
            floor: suelo,
            dir: v.frente ? -dir : dir,
            t: ct,
          });
        const pol = sale ? s - (v.go - TUNEL.asoma) : s;
        if (pol >= 0 && pol < 0.6)
          this.fx.push({ k: 'dust', x: foeXs[j]!, y: suelo, a: pol / 0.6, w: 16 });
        return;
      }
      // La entrada: el jefe ruge cuando llega el grupo (sin pose nueva: con la de carga).
      const roar = vivo?.jefe && j === 0 && ct >= -1.5 && ct < 0 ? ct + 1.5 : -1;
      const taken = takenOf(tr).filter(({ x }) => !x.heal);
      const hitNow = taken.find(({ x, p: q }) => !x.miss && !x.quema && q < 0.62);
      const struck = !!hitNow && end === undefined;
      const hp = hitNow?.p ?? 0;
      // El que echa aliento (en directo, solo con su aliento) se queda echándolo más rato.
      const breathes = !!f.breath && (!nueva || (!!act && alienta(act.a)));
      // La Reina lanza sus conjuros alzando el cetro (su golpe trae el rayo pintado).
      const casts = !!act && !!vivo?.jefe && j === 0 && ALZA.includes(vivo.jefe) && conjura(act.a);
      let pose: FoePose;
      if (down) pose = 'down';
      else if (struck) pose = 'hurt';
      else if (casts) pose = p < 0.86 ? 'windup' : 'idle';
      else if (act) pose = p < 0.3 ? 'windup' : p < (breathes ? 0.86 : 0.58) ? 'strike' : 'idle';
      else if (roar >= 0 && roar < 1.2) pose = 'windup';
      // Se prepara para parar un especial.
      else if (tr.replicas?.some((r) => r.listo && ct >= r.at && ct < r.at + r.listo + 0.3))
        pose = 'windup';
      else pose = Math.floor(t * 2 + j) % 2 ? 'idle2' : 'idle';
      // De viaje (T4.4): salta a la ida y a la vuelta (de cara a los héroes); la carga, lanzada a la
      // ida y andando a la vuelta; el golpe, con su gesto.
      const mvF = foeMv[j]!;
      if (ge?.foe) pose = ge.foe;
      const salta = !down && mvF.fase === 'salto';
      if (salta) pose = 'strike';
      const anda =
        !down &&
        !struck &&
        (mvF.fase === 'ida' ? !act : mvF.fase === 'vuelta' && (!act || p >= 0.58));
      if (anda)
        pose = mvF.charge
          ? mvF.fase === 'ida'
            ? 'strike'
            : Math.floor(mvF.d / 3) % 2
              ? 'walk1'
              : 'walk2'
          : mvF.fase === 'ida'
            ? 'walk1'
            : 'idle';
      // De cara a los héroes; la carga, de espaldas al volver.
      const cara = anda && mvF.charge && mvF.fase === 'vuelta' ? dir < 0 : dir > 0;
      // Un respiro en el impacto (el golpe pesa): la carrera de la pose se para un instante.
      const ph = p > 0.32 && p < 0.37 ? 0.32 : p > 0.37 ? p - 0.05 * (1 - (p - 0.37) / 0.63) : p;
      const u =
        pose === 'down'
          ? (fallP(tr) - 0.55) / 0.4
          : pose === 'windup'
            ? casts || roar >= 0 || !act
              ? 0.99
              : p / 0.3
            : pose === 'strike'
              ? salta
                ? 0.1
                : (ph - 0.3) / 0.28
              : (hp - 0.32) / 0.3;
      const img = tinted(foeFrame(f, pose, ge?.foe ? (ge.u ?? 0) : u, t + j * 0.7), l, lk);
      const back =
        (struck ? dir * Math.round(2 + (hp < 0.45 ? 1 : 0)) : 0) +
        (gde?.dir ?? dir) * Math.round(ge?.dx ?? 0);
      // Los que traen su golpe dibujado (`seq.strike`) ya se echan adelante: sin embestida.
      // El jabalí se lanza de verdad unos píxeles al embestir (y vuelve despacio).
      const rams = !!act && (RAMS.has(f.what) || (nueva && embiste(act.a)));
      const dash = rams
        ? Math.round(
            (nueva && act && embiste(act.a) ? 14 : 8) *
              (p < 0.24
                ? 0
                : p < 0.34
                  ? (p - 0.24) / 0.1
                  : p < 0.5
                    ? 1
                    : Math.max(0, 1 - (p - 0.5) / 0.3)),
          )
        : 0;
      const x = mvF.fase
        ? foeXs[j]! + back
        : foeXs[j]! + back - dir * (f.seq?.strike ? dash : act ? lunge(p) : 0);
      if (!down) shadow(b, x, suelo, f.big ? 10 : 6);
      const fy = img.h - 1;
      // En directo, el jefe grande parpadea menos (el blanco se comía el dibujo).
      const hitFlash = struck && hp < (nueva && f.big ? 0.16 : 0.44) && flash;
      // El Rey Ahogado vencido se hunde en la laguna (tras su caída).
      const sinks =
        vivo?.jefe === 'ahogado' && j === 0 && down && fallOf(tr) !== Infinity
          ? ct - fallOf(tr) - 1.1
          : -1;
      if (sinks > 0) {
        asoma(b, img, x, feet + 1, f.foot, fy, dir > 0, hundido(sinks));
        this.fx.push(...hundeFx(x, feet, sinks, 41));
      } else {
        put(b, img, x, feet + (down ? 1 : 0), f.foot, fy, cara, hitFlash ? white : undefined);
        // Para la luz de los efectos (con Beta); el Rey que se hunde, no (lo tapa el agua).
        const spr: Spr = { img, x, feet: feet + (down ? 1 : 0), fx: f.foot, fy, left: cara };
        this.sprs.push(spr);
        // La Dragona de Ceniza, siempre en llamas (al caer se apagan); los demás, si arden.
        if (isBeta() && !hitFlash) {
          if (f.arde) this.arde(b, spr, c.time, down ? 1 - fallP(tr) * 1.6 : 1, 5, true);
          else if (!down) this.arde(b, spr, c.time, ardiendo(tr, ct), j * 13 + 3);
        }
      }
      if (!down) {
        sprs[j] = { img, x, feet, fx: f.foot, fy, left: cara };
        cajas.foes[j] = {
          x,
          feet,
          top: feet - f.poses.idle.h,
          half: Math.max(5, Math.round(f.span / 2)),
        };
      }
      if (roar >= 0 && sprs[j]) this.fx.push(...rugidoFx(sprs[j]!, feet, dir, roar, 40));
      if (f.hand && !down) {
        const fp: FightPose =
          pose === 'windup'
            ? 'windup'
            : pose === 'strike'
              ? 'strike'
              : pose === 'hurt'
                ? 'up'
                : 'ready';
        const wp = WEAPONS[f.hand.weapon];
        const hd = HAND[fp];
        putRot(
          b,
          wp.img,
          x + (cara ? -1 : 1) * (hd.x - 9),
          feet - FEET_Y + hd.y,
          wp.px,
          wp.py,
          f.hand.weapon === 'arco' ? 0 : SWING[fp],
          cara,
          (col) => tintColor(col, l),
        );
      }
      if (struck) {
        const by = crew[hitNow!.x.from];
        // Con una legendaria, el destello es el suyo (lo pone quien pega).
        const ley =
          !!by?.crew.leyenda &&
          !!sc.heroes[hitNow!.x.from]?.acts.some(
            (a) => a.at === hitNow!.x.at && a.kind === 'golpe',
          );
        if (!ley)
          this.fx.push({
            k: 'impact',
            x: x - dir * 4,
            y: feet - f.chest,
            a: (hp - 0.32) / 0.16,
            big: f.big || hitNow!.x.crit,
            magia: !!by && esMagia(manoDe(by.crew)),
          });
        this.fx.push({
          k: 'bits',
          x: x - dir * 3,
          y: feet - f.chest,
          floor: feet + 1,
          dir,
          a: (hp - 0.32) / 0.62,
          seed: Math.round(hitNow!.x.at * 10) * 7 + j,
          cols: [...BLOOD, ...furOf(f.poses.idle)],
          n: f.big ? 11 : 7,
        });
      }
      // El jabalí embiste: estelas de velocidad tras la grupa y polvo de las pezuñas.
      if (rams && p > 0.22 && p < 0.66) {
        const img0 = f.poses.idle;
        // La grupa de verdad en el dibujo de ahora: lo de más atrás del cuerpo, fila a fila en la
        // mitad de abajo, quedándose con la mediana (la cola, levantada y fina, no cuenta).
        const cols: number[] = [];
        for (let y = Math.round(img.h * 0.4); y < Math.round(img.h * 0.8); y++) {
          let c0 = 0;
          while (c0 < img.w && !alpha(img.get(c0, y))) c0++;
          if (c0 < img.w) cols.push(c0);
        }
        cols.sort((p0, p1) => p0 - p1);
        const col = cols[Math.floor(cols.length / 2)] ?? 0;
        this.fx.push({
          k: 'rush',
          x: x + dir * (f.foot - col),
          top: feet - img0.h + 4,
          bottom: feet - 3,
          back: dir,
          a: (p - 0.22) / 0.44,
          seed: Math.round(act!.a.at * 10),
        });
        this.fx.push({ k: 'dust', x: x + dir * 6, y: feet, a: (p - 0.26) / 0.4, w: 7 });
      }
      // Los dragones echan el aliento (`art/aliento.ts`): de la boca del fotograma que se ve
      // hacia el héroe al que da, que pega a sus pies y se abre en cono sobre el grupo.
      if (f.breath && breathes && act && p >= 0.3) {
        const ms = f.breath.mouths;
        const si =
          pose === 'strike' ? Math.max(0, Math.min(ms.length - 1, Math.floor(u * ms.length))) : -1;
        const mo = ms.at(si)!;
        // En directo, hasta el más lejano de los que alcanza (los demás quedan dentro del chorro).
        // (`aim` vacío: a todos.)
        const van = !nueva
          ? [act.a.blows[0]?.to ?? 0]
          : act.a.aim?.length
            ? act.a.aim
            : crew.flatMap((_, i) => (heroDown(i) ? [] : [i]));
        const lejos = (i: number) => dir * (x - heroX(i));
        const to = van
          .filter((i) => i < n)
          .reduce((a, i) => (lejos(i) > lejos(a) ? i : a), van[0] ?? 0);
        this.fx.push({
          k: 'breath',
          kind: f.breath.kind,
          x: x - dir * (mo.x - f.foot),
          y: feet - (img.h - 1) + mo.y,
          tx: heroX(Math.min(to, n - 1)),
          ty: e.feet - 3,
          floor: e.feet,
          a: (p - 0.3) / 0.68,
          seed: Math.round(act.a.at * 10),
        });
      }
      // El espectro violeta pega de lejos: su rayo, de la zarpa al héroe al que da.
      if (f.rayo && act && p >= 0.3) {
        const to = act.a.blows[0]?.to ?? act.a.aim?.[0] ?? 0;
        if (to < n)
          this.fx.push({
            k: 'rayo',
            x0: x - dir * Math.round(f.span * 0.45),
            y0: feet - f.chest,
            x1: heroX(to) + dir * 2,
            y1: e.feet - 14,
            a: (p - 0.3) / 0.6,
            seed: Math.round(act.a.at * 10),
          });
      }
      // El golpe de un grande (y el golpe fuerte de cualquiera): tiembla todo y levanta polvo.
      if (act && (f.big || act.a.kind === 'fuerte') && p > 0.32 && p < 0.7) {
        if (p < 0.42) this.shake = Math.floor(t * 40) % 2 ? 1 : -1;
        this.fx.push({
          k: 'dust',
          x: x - dir * Math.round(f.span * 0.45),
          y: feet,
          a: (p - 0.32) / 0.38,
          w: act.a.kind === 'fuerte' ? 18 : 12,
        });
      }
      // Cae: polvo donde da el cuerpo (y, si es grande, un golpe sordo).
      const fallU = (fallP(tr) - 0.7) / 0.3;
      if (fallU >= 0 && fallU < 1) {
        this.fx.push({ k: 'dust', x, y: feet, a: fallU, w: Math.max(8, f.span * 0.4) });
        if (f.big && fallU < 0.12) this.shake = Math.floor(c.time * 40) % 2 ? 1 : -1;
      }
      // Lo que le quitan, de verdad (los críticos, en amarillo).
      if (end === undefined)
        taken.forEach(({ x: hit, p: q }, k) => {
          if (hit.miss)
            return this.pops.push(
              missPop(hit.miss, foeXs[j]!, feet - f.poses.idle.h - 3 - k * 7, q),
            );
          if (!hit.amount) return;
          this.pops.push({
            ...conVentaja(hit),
            x: foeXs[j]!,
            y: feet - f.poses.idle.h - 3 - k * 7,
            u: (q - 0.32) / 0.68,
            color: hit.quema
              ? QUEMA_HEX
              : hit.crit
                ? '#fee761'
                : hit.vent
                  ? VENT_HEX[hit.vent]
                  : '#ffffff',
          });
        });
    };
    // El grupo, de atrás adelante.
    // (Los de más al fondo, antes.)
    const horder = crew.map((_, i) => i).sort((a, z) => heroY(a) - heroY(z) || z - a);
    const pintaHeroe = (i: number): void => {
      const h = crew[i]!;
      // (Todo lo suyo, hacia donde mira.)
      const dir = heroDir[i]!;
      const tr = sc.heroes[i];
      // Lo escupe la sierpe: vuela de su boca a su sitio.
      const sale = librado(tr, ct, 'tragado');
      const vuelo = sale !== undefined && sale < ESCUPE && !heroDown(i) ? sale / ESCUPE : 1;
      const boca = foeXs[0]! - dir * 26;
      const x0 = heroX(i) + Math.round((boca - heroX(i)) * (1 - vuelo));
      const mvH =
        vuelo < 1
          ? {
              ...heroMv[i]!,
              alto: Math.round(24 * (1 - vuelo) + Math.sin(Math.PI * vuelo) * 14),
            }
          : heroMv[i]!;
      // Dentro de ella: no se le ve; lo que le quita, sobre ella (y su silueta, después).
      const traga = end === undefined ? dejado(tr, ct, 'tragado') : undefined;
      if (traga && tr && ct - traga.at > 0.1 && !heroDown(i)) {
        takenOf(tr).forEach(({ x: hit, p }, k) => {
          if (hit.amount)
            this.pops.push({
              text: String(hit.amount),
              x: foeXs[0]! - dir * 34,
              y: e.feet - 52 - k * 7,
              u: (p - 0.32) / 0.68,
              color: '#63c74d',
            });
        });
        return;
      }
      const suelo = e.feet + heroY(i);
      // Con su gesto (R3), la postura, el paso, el salto y el arma son los del gesto.
      const G = gestos[i];
      const wid = manoDe(h.crew);
      const cae = !G && rv ? rv.gestoEn!(i) : undefined;
      const ga = G
        ? G.act.heroe
        : cae
          ? comoHeroe(cae.act.enemigo!, wid, cae.dir * dir)
          : gestos.find((x) => x?.act.grupo)?.act.grupo;
      // En el aire, si salta (T4.4): los pies, sobre su sombra.
      const hf = suelo - (tr && heroDown(i) ? 0 : mvH.alto) + Math.round(ga?.dy ?? 0);
      // En directo: llegan andando (la entrada) o, perdida, se retiran los que siguen en pie.
      if (vivo && (entra || (retreat > 0 && !heroDown(i)))) {
        const away = retreat > 0;
        const spr = heroSprites(h.look, h.marks);
        const f = ((Math.floor(t * (away ? 9 : 8) + i * 3) % 8) + 8) % 8;
        const x = away ? x0 - dir * Math.round(retreat * PASO * 1.5) : x0;
        shadow(b, x, hf, 5);
        put(b, tinted(spr.walk[f]!, l, lk), x, hf, 9, FEET_Y, away ? dir > 0 : dir < 0);
        return;
      }
      // Caído en la pelea: tumbado en el suelo, de espaldas a los enemigos.
      if (tr && heroDown(i)) {
        const img = tinted(fightSprites(h.look, h.enMano).ready, l, lk);
        putRot(b, img, x0, hf - 4, 9, FEET_Y - 9, dir > 0 ? -90 : 90, dir < 0);
        return;
      }
      // Ganada: de frente con los brazos en alto, cada uno a su ritmo, dando saltitos.
      if (end !== undefined && end > 0.12 + i * 0.06) {
        const hop = Math.round(Math.abs(Math.sin(c.time * 7 + i * 1.9)) * 3);
        shadow(b, x0, hf, hop > 1 ? 4 : 5);
        put(b, tinted(heroSprites(h.look, h.marks).cheer, l, lk), x0, hf - hop, 9, FEET_Y);
        return;
      }
      const act = end === undefined && !G ? heroActs[i] : null;
      const p = act?.p ?? 0;
      const heal = act?.a.kind === 'cura';
      // Con el arco (Beta): tensa antes de soltar, con el brazo al frente.
      const tiro =
        wid === 'arco' && !G && end === undefined && tr ? this.tiro(tr, phase, span) : null;
      // Con los hilos, los golpes a los suyos.
      const zp = titeres[i] ? phase(titeres[i]!.at) : -1;
      const pose = posturaDe(
        wid,
        zp >= 0 && zp < 0.58
          ? zp < 0.3
            ? 'windup'
            : 'strike'
          : G || ga?.pose
            ? (ga?.pose ?? 'ready')
            : tiro
              ? 'thrust'
              : !act
                ? 'ready'
                : heal
                  ? p < 0.6
                    ? 'up'
                    : 'ready'
                  : p < 0.3
                    ? 'windup'
                    : p < 0.58
                      ? 'strike'
                      : 'ready',
      );
      const taken = tr && end === undefined ? takenOf(tr) : [];
      const hitNow = taken.find(({ x, p: q }) => !x.heal && !x.miss && !x.quema && q < 0.62);
      const struck = !!hitNow;
      // De viaje (T4.4): salta adelante a la ida y atrás a la vuelta, de cara a los enemigos; el
      // golpe, con su gesto.
      const huye = mvH.fase === 'huye';
      const anda =
        !G &&
        !olas[i]!.dx &&
        (huye || (mvH.fase === 'ida' ? !act : mvH.fase === 'vuelta' && (!act || p >= 0.58)));
      const aPie = anda && (huye || (mvH.fase === 'vuelta' && vuelveAndando(h.crew)));
      // El miedo del cobarde mientras huye: tiembla, palidece y suda (usuario).
      const rs = end === undefined ? (tr?.rasgos ?? []) : [];
      const miedo = rs.find((r) => r.rasgo === 'cobarde' && r.at <= ct && ct < r.at + (r.s ?? 0));
      const izq = aPie ? dir > 0 : dir < 0;
      const x =
        (mvH.fase
          ? x0 - (struck ? dir * 2 : 0)
          : x0 + dir * (act && !heal ? lunge(p) : 0) - (struck ? dir * 2 : 0)) +
        dir * Math.round(ga?.dx ?? 0) +
        (miedo && !huye ? Math.floor(t * 18) % 2 : 0);
      if (!ga?.oculto) shadow(b, x, suelo, mvH.alto > 2 ? 4 : 5);
      const poses = fightSprites(h.look, h.enMano);
      const himg0 = tinted(
        olas[i]!.vuelve && !act && !G
          ? heroSprites(h.look, h.marks).walk[Math.floor(Math.abs(olas[i]!.dx) / 3) % 8]!
          : anda
            ? aPie
              ? heroSprites(h.look, h.marks).walk[Math.floor(mvH.d / 3) % 8]!
              : mvH.fase === 'ida'
                ? heroSprites(h.look, h.marks).walk[ZANCADA]!
                : poses.ready
            : poses[pose],
        l,
        lk,
      );
      const tn = end === undefined ? tono(tr, ct) : undefined;
      const himg = miedo ? palido(himg0) : tn ? tenido(himg0, ...tn) : himg0;
      // El segundo puñal (sus maestrías), en la mano de atrás: por detrás del cuerpo.
      if (h.crew.segundo && wid && !anda && !ga?.sinArma && !ga?.oculto && !ga?.vuelta) {
        const m2 = (tr?.maestrias ?? []).some((m) => ct >= m.at && ct < m.at + 0.34);
        const h2 = HAND[m2 ? 'strike' : 'ready'];
        pegaMano(
          b,
          h.crew,
          x + dir * (h2.x - (m2 ? 10 : 14)),
          hf - FEET_Y + h2.y + 1,
          giroDe(wid, m2 ? 'strike' : 'ready', SWING) - (m2 ? 0 : 60),
          dir < 0,
          (col) => tintColor(h.look.paja ? deMadera(col) : col, l),
        );
      }
      heroSprs[i] = { img: himg, x, feet: hf, fx: 9, fy: FEET_Y, left: izq };
      cajas.heroes[i] = { x: x0, feet: hf, top: hf - FEET_Y + 4, half: 6 };
      if (ga?.vuelta)
        putRot(b, himg, x, hf - (ga.vuelta % 360 === 90 ? 4 : 10), 9, FEET_Y - 9, ga.vuelta, izq);
      else if (!ga?.oculto) {
        // El elegido: su contorno, entre su color y el blanco (late con la pelea parada también).
        if (primero && end === undefined && m.vivo?.resalta?.id === h.crew.id) {
          const late = Math.floor(c.time * 5) % 2 === 0;
          contorno(b, himg, x, hf, 9, FEET_Y, izq, late ? white : rgba(m.vivo.resalta.color));
        }
        put(
          b,
          himg,
          x,
          hf,
          9,
          FEET_Y,
          izq,
          struck && hitNow!.p < 0.44 && flash ? white : undefined,
        );
      }
      // (Girado o desaparecido, no hay silueta que alumbrar.)
      if (!ga?.vuelta && !ga?.oculto)
        this.sprs.push({ img: himg, x, feet: hf, fx: 9, fy: FEET_Y, left: izq });
      if (isBeta() && end === undefined)
        this.arde(b, heroSprs[i]!, c.time, ardiendo(tr, ct), i * 13 + 2);
      if (end === undefined) this.fx.push(...areaFx(tr, ct, heroSprs[i]!, i * 13));
      if (end === undefined && encima?.[i])
        this.fx.push(...encimaFx(encima[i], heroSprs[i]!, ct, dir, i));
      if (miedo) sudor(b, x, hf - FEET_Y + 4, ct - miedo.at, i);
      // Lo que lleva su golpe hasta el enemigo: la flecha y el orbe vuelan; el resto, un tajo.
      // La cura: una luz que va al herido.
      if (act && heal) {
        const to = act.a.blows[0]?.to ?? i;
        this.fx.push({
          k: 'bolt',
          what: 'luz',
          x0: x + dir * 4,
          x1: heroX(to),
          y: hf - 16,
          a: (p - 0.1) / 0.3,
        });
      } else if (act) {
        const tj = Math.min(foes.length - 1, act.a.blows[0]?.to ?? 0);
        const tf = foes[tj];
        if (tf) {
          const fxX = foeXs[tj]!;
          const near = fxX - dir * Math.round(tf.span / 2);
          // La flecha sale de la mano del arco.
          const y = hf - (tiro ? 9 : Math.min(14, tf.chest + 2));
          const ley = act.a.kind === 'golpe' ? h.crew.leyenda : undefined;
          if (ley) {
            const vuela = wid === 'arco' || esMagia(wid);
            this.fx.push(
              ...leyendaFx(ley, p, {
                vuela,
                ...(wid === 'arco' ? { sale: SUELTA } : {}),
                x0: vuela ? x + dir * (wid === 'arco' ? 12 : 7) : near - dir * 7,
                x: fxX,
                y: vuela ? y : hf - tf.chest,
                dir,
                floor: Math.round(e.feet + yOf(tj)),
                crit: !!act.a.blows[0]?.crit,
                seed: Math.round(act.a.at * 10) * 7 + i,
              }),
            );
          } else if (esMagia(wid))
            this.fx.push({
              k: 'charge',
              // En la punta: el báculo (Beta), alzado.
              ...(wid === 'baston' && isBeta()
                ? { x: x + dir * 4, y: hf - 26 }
                : { x: x - dir * 7, y: hf - 15 }),
              a: (p - 0.04) / 0.2,
            });
          if (!ley && (wid === 'arco' || esMagia(wid)))
            this.fx.push({
              k: 'bolt',
              what: wid === 'arco' ? 'flecha' : 'orbe',
              x0: x + dir * (tiro ? 12 : 7),
              x1: near + dir * 2,
              y,
              a: (p - (wid === 'arco' ? 0.18 : 0.22)) / (wid === 'arco' ? 0.14 : 0.1),
            });
          else if (!ley)
            this.fx.push({
              k: 'slash',
              x: near - dir * 7,
              y: hf - tf.chest,
              dir,
              a: (p - 0.27) / 0.13,
              big: wid === 'maza' || wid === 'hacha' || act.a.kind === 'habilidad',
            });
        }
      }
      const hd = HAND[pose];
      // (Andando, sin el arma en la mano: como por el camino.)
      if (
        wid &&
        !anda &&
        !ga?.sinArma &&
        !ga?.oculto &&
        !ga?.vuelta &&
        !(olas[i]!.vuelve && !act && !G)
      )
        pegaMano(
          b,
          h.crew,
          x + dir * (hd.x - 9),
          hf - FEET_Y + hd.y,
          this.gira(primero ? i : i + 100, ga?.giro ?? giroDe(wid, pose, SWING), c.time),
          dir < 0,
          (col) => tintColor(h.look.paja ? deMadera(col) : col, l),
          tiroDe(himg, ga?.tensa ?? tiro?.tensa),
        );
      if (struck) {
        const q = hitNow!.p;
        // Las bestias arañan (el jabalí embiste: choque fuerte y tiembla); el resto, un golpe.
        const by = foes[hitNow!.x.from];
        const ram = !!by && RAMS.has(by.what);
        const big = ram || !!hitNow!.x.big;
        // En un duelo, como al dar a un enemigo: el destello de una legendaria lo pone quien pega.
        const de = rv?.crew[hitNow!.x.from]?.crew;
        const ley =
          !!de?.leyenda &&
          !!sc.foes[hitNow!.x.from]?.acts.some((a) => a.at === hitNow!.x.at && a.kind === 'golpe');
        if (big && q < 0.4) this.shake = Math.floor(t * 40) % 2 ? 1 : -1;
        if (by && !big && (by.kind === 'bestia' || by.kind === 'alimana') && !by.big)
          this.fx.push({ k: 'claw', x: x + dir * 2, y: hf - 14, dir, a: (q - 0.32) / 0.4 });
        else if (!ley)
          this.fx.push({
            k: 'impact',
            x: x + dir * 4,
            y: hf - 14,
            a: (q - 0.32) / (big ? 0.18 : 0.14),
            big: big || (!!de && hitNow!.x.crit),
            ...(de ? { magia: esMagia(manoDe(de)) } : {}),
          });
        this.fx.push({
          k: 'dust',
          x: x - dir * 2,
          y: hf,
          a: (q - 0.32) / 0.4,
          w: big ? 9 : 5,
        });
      }
      // Lo que le quitan (en rojo) y lo que le curan (en verde, con su +).
      taken.forEach(({ x: hit, p: q }, k) => {
        if (hit.miss) return this.pops.push(missPop(hit.miss, x0, hf - 30 - k * 7, q));
        if (!hit.amount) return;
        this.pops.push({
          ...(hit.heal ? { text: `+${hit.amount}` } : conVentaja(hit)),
          x: x0,
          y: hf - 30 - k * 7,
          u: (q - 0.32) / 0.68,
          color: hit.heal
            ? '#63c74d'
            : hit.quema
              ? QUEMA_HEX
              : !primero && hit.crit
                ? '#fee761'
                : hit.vent === -1
                  ? VENT_HEX[-1]
                  : primero
                    ? '#f6757a'
                    : '#ffffff',
        });
      });
      // Para un especial (4c): el «¡Parado!» del color de lo parado, entre él y el enemigo.
      const pd = [...(tr?.parados ?? [])].reverse().find((x) => x.at <= ct && ct < x.at + PARADO);
      if (pd)
        this.fx.push({
          k: 'parado',
          x: x0 + dir * 12,
          y: hf - (G?.reaccion ? 26 : 14),
          floor: hf,
          color: pd.color,
          a: (ct - pd.at) / PARADO,
          seed: Math.round(pd.at * 10) + i * 7,
          texto: texto('parado'),
          // Con su propio dibujo, solo la palabra: lo demás lo cuenta él.
          ...(G?.reaccion ? { corto: true } : {}),
        });
      // Salta un rasgo suyo: su palabra encima y, si es de los que se celebran, su destello.
      rs.filter((r) => r.at <= ct && ct < r.at + RASGO).forEach((r, k) => {
        const palabra = RASGO_HEX[r.rasgo];
        if (!palabra) return;
        const a = (ct - r.at) / RASGO;
        this.pops.push({
          text: dichoRasgo(r.rasgo, r.oro, r.mal),
          x: x0,
          y: hf - 40 - k * 8,
          u: a,
          color: palabra.hex,
          word: true,
        });
        if (palabra.brilla)
          this.fx.push({
            k: 'rasgo',
            x: x0,
            y: hf - 12,
            floor: hf,
            hex: palabra.hex,
            a,
            seed: Math.round(r.at * 10) + i * 7,
            ...(r.oro ? { moneda: true } : {}),
          });
      });
      // Despierta una legendaria suya: el nombre de su poder, dorado, encima de lo demás.
      const dp = end === undefined ? (tr?.despiertas ?? []) : [];
      const alza = rs.some((r) => r.at <= ct && ct < r.at + RASGO) ? 8 : 0;
      dp.filter((d) => d.at <= ct && ct < d.at + RASGO).forEach((d, k) =>
        this.pops.push({
          text: suPoder(d.id),
          x: x0,
          y: hf - 40 - alza - k * 8,
          u: (ct - d.at) / RASGO,
          color: '#feae34',
          word: true,
        }),
      );
      // La gasta en falso (4c): «¡Fallo!», gris, encima.
      const fl = [...(tr?.fallos ?? [])].reverse().find((x) => x <= ct && ct < x + FALLO);
      if (fl !== undefined)
        this.pops.push({
          text: texto('fallo'),
          x: x0,
          y: hf - 38,
          u: (ct - fl) / FALLO,
          color: '#8b9bb4',
          word: true,
        });
    };
    // El grupo y los enemigos, juntos de atrás adelante: el de más al fondo, antes (así un
    // enemigo grande que avanza queda entre el héroe del fondo y el de delante). Los caídos, debajo.
    const capas: { y: number; k: number; pinta: () => void }[] = [
      // (El que salta, por delante de todos mientras está en el aire.)
      // (Si son héroes, los pone su bando.)
      ...(rv ? [] : order).map((j) => ({
        y: isDown(j) ? -1e3 : foeMv[j]!.fase === 'salto' ? 1e3 : yOf(j),
        k: 0,
        pinta: () => pintaEnemigo(j),
      })),
      ...horder.map((i) => ({
        y: heroDown(i) ? -1e3 + 0.5 : heroY(i),
        k: primero ? 1 : 0,
        pinta: () => pintaHeroe(i),
      })),
    ];
    // La piara, entre la gente: cada jabato a su fondo.
    const piara: { x: number; y: number; s: number }[] = [];
    revanchas((a, s) => {
      if (a.move !== 'piara') return;
      const filaDe = (i: number) =>
        sc.heroes[i]?.lines?.filter((v) => v.at <= ct).at(-1)?.row ?? sc.heroes[i]?.row ?? 0;
      const media = (L: number) => {
        const xs = crew.flatMap((_, i) => (filaDe(i) === L ? [heroX(i)] : []));
        return xs.length ? xs.reduce((p, q) => p + q, 0) / xs.length : undefined;
      };
      // (Si no queda nadie delante, llega a los de atrás a su hora.)
      const atras = REVANCHA.piara.detras - REVANCHA.piara.delante;
      const x0 = media(0) ?? (media(1) ?? fil!.centro) + dir * atras * 190;
      jabatos(s, x0, dir).forEach((x, k) => {
        if (x > -30 && x < e.w + 30) piara.push({ x, y: [4, -2, 2][k]!, s: s + k });
      });
    });
    const pintaJabato = (n: number): void => {
      const { x, y, s } = piara[n]!;
      const art = minionArt('jabato');
      const img = tinted(foeFrame(art, Math.floor(s * 10) % 2 ? 'walk1' : 'walk2', 0, s), l, lk);
      const spr: Spr = { img, x, feet: e.feet + y, fx: art.foot, fy: img.h - 1, left: dir > 0 };
      shadow(b, Math.round(x), spr.feet, 7);
      put(b, img, x, spr.feet, spr.fx, spr.fy, spr.left);
      this.arde(b, spr, s, 1, n, true);
    };
    piara.forEach((p, n) => capas.push({ y: p.y, k: 2, pinta: () => pintaJabato(n) }));
    Object.assign(yo, { capas, cajas });
    yield;
    // Los efectos de los gestos (R3), con los dibujos ya pegados.
    gestos.forEach((G, i) => {
      if (G) this.fx.push(...gestoFx(i, G, true));
    });
    // Las maestrías de arma que saltan (y lo que dejan), hasta que cae quien las lleva encima.
    if (end === undefined)
      sc.heroes.forEach((tr, i) => {
        const de = heroSprs[i];
        for (const m of tr.maestrias ?? []) {
          const s = ct - m.at;
          if (s < -MEDIDO_ANTES || s > Math.max(1, m.s ?? 0)) continue;
          if (s < 0 && m.efecto !== 'medido') continue;
          const a = m.efecto === 'cura' ? heroSprs[m.to] : sprs[m.to];
          if (!de || !a) continue;
          const antes = m.antes === undefined ? undefined : (sprs[m.antes] ?? undefined);
          const seed = Math.round(m.at * 10) * 7 + i;
          this.fx.push(...maestriaFx({ ...m, seed }, s, de, a, heroDir[i]!, antes));
        }
      });
    // El salto del acechador (su estela y donde cae) y la Trampa al cerrarse.
    if (fil && end === undefined) {
      foes.forEach((_, j) => {
        const v = sc.foes[j]?.trips?.filter((x) => x.at <= ct).at(-1);
        const spr = sprs[j];
        if (!v?.salto || !spr) return;
        const s = ct - v.at;
        if (s < v.go) {
          const pts = [8, 7, 6, 5, 4, 3, 2, 1].map((k): [number, number] => {
            const z = foeEn(j, Math.max(v.at, ct - k * 0.025));
            return [z.x, e.feet + yOf(j) - 10 - z.alto];
          });
          this.fx.push({ k: 'estela', pts, color: 'rojo' });
          return;
        }
        const u = s - v.go;
        this.fx.push({ k: 'dust', x: spr.x, y: spr.feet, a: u / 0.6, w: 14 });
        const h = heroSprs[v.to];
        if (h && !v.cepo && !v.frente && u < 0.5)
          this.fx.push({
            k: 'golpe',
            x: h.x + dir * 7,
            y: h.feet - 14,
            color: 'rojo',
            a: u / 0.5,
            big: true,
            seed: Math.round(v.at * 10) + j,
            lado: dir,
          });
      });
      for (const c of sc.cepos ?? []) {
        if (c.cierra === undefined || c.cierra > ct) continue;
        const s = ct - c.cierra;
        if (s < 0.5)
          this.fx.push({
            k: 'golpe',
            x: medio,
            y: e.feet - 4,
            color: 'morado',
            a: s / 0.5,
            big: true,
            seed: Math.round(c.at * 10),
          });
        if (s < (c.s ?? 0))
          this.fx.push({ k: 'cepo', x: medio, floor: e.feet + 1, cierra: s, t: ct });
        const spr = c.foe !== undefined ? sprs[c.foe] : null;
        if (spr && s < (c.s ?? 0))
          this.fx.push({ k: 'estado', estado: 'clavado', spr, t: s, seed: 1 });
      }
    }
    // En directo: los efectos de cada movimiento, de las fases, la furia y la barrera (T3.4).
    if (vivo) {
      const esc: Escena = { floor: e.feet, dir, heroes: heroSprs, agua: water };
      foes.forEach((_, j) => {
        const spr = sprs[j];
        const tr = sc.foes[j];
        if (!spr || !tr) return;
        const jefe = j === 0 ? vivo.jefe : undefined;
        for (const a of tr.acts) {
          const s = ct - a.at;
          if (!a.move || s < -0.35 || s > GOLPE_FX) continue;
          this.fx.push(...golpeFx(jefe, a, s, spr, esc, Math.round(a.at * 10) * 7 + j));
        }
        this.fx.push(...durableFx(jefe, tr, ct, spr, esc, j * 17 + 5));
      });
    }
    revanchas((a, s, j) => {
      const spr = sprs[j];
      if (spr) this.fx.push(...revanchaFx(a, s, spr, heroSprs, e.feet, dir, fil!.centro));
    });
    if (end === undefined)
      sc.heroes.forEach((tr, i) => {
        const h = heroSprs[i];
        const jefe = sprs[0];
        // (Después de la cifra, que si no la tapa.)
        const cl = dejado(tr, ct, 'callado');
        if (h && cl && ct - cl.at > 0.55)
          this.fx.push({ k: 'rv', que: 'callado', x: h.x, y: h.feet - 41 });
        const hl = dejado(tr, ct, 'hilos');
        if (h && hl && jefe) {
          const [x0, y0] = puntaDe(jefe);
          const k = Math.min(1, (ct - hl.at) / 0.3);
          this.fx.push({ k: 'rv', que: 'hilos', x0, y0, x: h.x, feet: h.feet, va: k, t: ct });
        }
        const tg = dejado(tr, ct, 'tragado');
        if (tg && jefe && ct - tg.at > 0.3) {
          const dentro = fightSprites(crew[i]!.look, crew[i]!.enMano).ready;
          this.fx.push({ k: 'rv', que: 'barriga', spr: jefe, dentro, t: ct });
          const van = sc.foes[0]!.taken.reduce(
            (s, x) => s + (x.at >= tg.at && x.at <= ct && !x.heal && !x.miss ? x.amount : 0),
            0,
          );
          const y = jefe.feet - jefe.img.h - 4;
          const k = tg.vida ? 1 - van / tg.vida : 1;
          this.fx.push({ k: 'rv', que: 'barra', x: jefe.x, y, w: 40, va: k, hex: '#63c74d' });
        }
        const sl = librado(tr, ct, 'tragado');
        if (sl !== undefined && jefe)
          this.fx.push({
            k: 'rv',
            que: 'baba',
            x: jefe.x - dir * 26,
            y: e.feet - 40,
            dir,
            u: sl / 0.65,
          });
        const rh = librado(tr, ct, 'hielo');
        if (rh !== undefined)
          this.fx.push({ k: 'rv', que: 'esquirlas', x: heroX(i), floor: e.feet, u: rh / 0.7 });
      });
  }

  /** Lo que va por encima de todo (y de la luz): destellos y cifras. */
  overlay(c: Ctx): void {
    const { b } = c;
    drawFxGlow(b, this.fx, c.l);
    for (const s of this.sparks) {
      const r = s.big ? 3 : 2;
      const lemon = rgba('#fee761');
      const white = rgba('#ffffff');
      for (let d = -r; d <= r; d++) {
        b.set(s.x + d, s.y, Math.abs(d) < 2 ? white : lemon);
        b.set(s.x, s.y + d, Math.abs(d) < 2 ? white : lemon);
      }
      if (s.big) {
        b.set(s.x - 2, s.y - 2, lemon);
        b.set(s.x + 2, s.y + 2, lemon);
        b.set(s.x + 2, s.y - 2, lemon);
        b.set(s.x - 2, s.y + 2, lemon);
      }
    }
    // Cifras: suben deprisa al principio y se frenan; al final, parpadean y se van.
    const seen = new Set<string>();
    for (const p of this.pops) {
      const key = `${p.x}:${p.y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (p.u > 0.9 && Math.floor(p.u * 30) % 2) continue;
      const rise = Math.round(10 * (1 - (1 - Math.min(1, p.u)) ** 2));
      if (p.word) palabra(b, p.text, p.x, p.y - rise, p.color, '#181425');
      else digits(b, p.text, p.x, p.y - rise, p.color, '#181425');
    }
  }
}

/**
 * El fotograma de un enemigo en su pose: con `seq`, quieto va pasando los suyos (respira) y la
 * carga, el golpe, el daño y la caída avanzan con `u` (0–1, lo que lleva de la pose).
 */
export function foeFrame(f: FoeArt, pose: FoePose, u: number, t: number): PixelBuffer {
  const anda = pose === 'walk1' || pose === 'walk2';
  const k = pose === 'idle2' || (anda && f.vuela) ? 'idle' : pose;
  const s = k === 'walk1' || k === 'walk2' ? undefined : f.seq?.[k];
  if (!s?.length) return f.poses[pose];
  if (k === 'idle') return s[((Math.floor(t * (f.vuela ?? 5)) % s.length) + s.length) % s.length]!;
  return s[Math.max(0, Math.min(s.length - 1, Math.floor(u * s.length)))]!;
}

/** Entre los dos bandos, en directo: lo que hay del pecho del primero de delante al enemigo (px). */
const HUECO = 18;

const bultos = new WeakMap<FoeArt, { cara: number; espalda: number }>();
/**
 * Lo que ocupa de verdad el dibujo de un enemigo de pie (sus píxeles, no su lienzo), desde sus
 * pies: hacia los héroes (`cara`) y hacia atrás (`espalda`).
 */
export function bulto(f: FoeArt): { cara: number; espalda: number } {
  const hit = bultos.get(f);
  if (hit) return hit;
  const img = f.poses.idle;
  let x0 = img.w;
  let x1 = -1;
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++)
      if (alpha(img.get(x, y))) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
      }
  const r =
    x1 < 0
      ? { cara: Math.ceil(f.span / 2), espalda: Math.ceil(f.span / 2) }
      : { cara: Math.max(2, x1 - f.foot + 1), espalda: Math.max(2, f.foot - x0 + 1) };
  bultos.set(f, r);
  return r;
}

/**
 * Dónde va cada uno en la pelea (en el encuadre `e`): el grupo a un lado y los enemigos al otro,
 * de cara. `cabe`: si todos los enemigos caben enteros en su sitio (sin correrlos ni apretarlos);
 * en directo (T3.4), el grupo puede correrse hacia su lado para dejar sitio, y si ni así caben,
 * no caben (la cámara se aleja: `aumentoQueCabe`).
 */
export function coloca(
  e: Encuadre,
  m: MarchNow,
  foes: readonly FoeArt[],
  n: number,
  sc: Script | undefined = m.vivo?.script,
): { lead: number; xs: number[]; ys: number[]; cabe: boolean; filas?: EnFilas } {
  const dir = m.home ? -1 : 1;
  const vivo = m.vivo;
  // Dos bandos de héroes.
  if (vivo?.contra && vivo.filas) return enDuelo(e, vivo.script, vivo.filas, dir);
  // Con las dos líneas del motor (T4.4): cada uno en la suya, con el hueco en medio.
  if (vivo?.filas && conFilas(vivo.script)) {
    const f = enFilas(e, vivo.script, foes, n, vivo.atras, vivo.filas, dir);
    return { lead: f.hx[0] ?? Math.round(e.w / 2), xs: f.xs, ys: f.ys, cabe: f.cabe, filas: f };
  }
  // La tira de la expedición (y al repetir): lo mismo, con los pasos que quepan en su encuadre.
  if (!vivo && sc && conFilas(sc)) {
    const movil = e.w < 240;
    let f: EnFilas;
    let paso = movil ? 11 : 19;
    do f = enFilas(e, sc, foes, n, [], { paso, movil }, dir);
    while (!f.cabe && --paso >= PASO_MIN);
    return { lead: f.hx[0] ?? Math.round(e.w / 2), xs: f.xs, ys: f.ys, cabe: f.cabe, filas: f };
  }
  let lead = Math.round(e.w / 2 - dir * 8);
  const heroX = (i: number) => lead - dir * i * (GAP + 2);
  /** Cuánto se sale por su lado lo más lejano (px; 0 o menos, cabe); `half`: lo que ocupa detrás. */
  const over = (xs: readonly number[], half: (f: FoeArt) => number) =>
    Math.max(...foes.map((f, j) => (dir > 0 ? xs[j]! : e.w - xs[j]!) + half(f))) - (e.w - 2);
  if (vivo) {
    // En directo (T3.4): dos líneas (CB8) y, si hace falta, el grupo corrido hacia su lado.
    const lay = lineas(foes, vivo.atras, lead, dir);
    let xs = lay.xs;
    const out = over(xs, (f) => bulto(f).espalda);
    const room = dir > 0 ? heroX(n - 1) - 7 : e.w - 7 - heroX(n - 1);
    const k = Math.max(0, Math.min(out, room));
    lead -= dir * k;
    xs = xs.map((x) => x - dir * k);
    return { lead, xs, ys: lay.ys, cabe: out <= room };
  }
  const foeXs: number[] = [];
  let cabe = true;
  // Con esbirros detrás, el jefe un poco más allá (asoman por su lado de los héroes).
  const behind = foes.length - mainFoes(m).length > 1 ? 8 : 0;
  let fx = lead + dir * (behind + Math.max(27, 10 + Math.ceil((foes[0]?.span ?? 0) / 2)));
  // Los esbirros van al final de la lista (`minionsOf`); el resto, el enemigo de la pelea.
  const main = mainFoes(m).length;
  // Una manada (varios pequeños) va en corrillo, no en fila: más juntos y a distintas
  // profundidades (unos más atrás, otros más adelante).
  const pack = main > 1 && !foes.slice(0, main).some((f) => f.big);
  const DEPTH = [0, -4, 3];
  // Los esbirros, en corrillo junto a su jefe: uno algo más adelante y otro más atrás.
  const SIDE = [3, -5, 5, -3];
  const depth = (j: number) => (j >= main ? SIDE[(j - main) % 4]! : pack ? DEPTH[j % 3]! : 0);
  for (const f of foes.slice(0, main)) {
    // Los grandes, un poco más allá (el dragón ya ocupa media pantalla: no, que se cortaría).
    if (f.big && f.span < 50) fx += dir * 10;
    foeXs.push(fx);
    fx += dir * (pack ? Math.round(f.span * 0.5) : f.span + 3);
  }
  // En corrillo junto al jefe: los de la fila de delante (se pintan encima), pegados a su
  // espalda; los de la de atrás (los tapa él), asomando por su lado de los héroes, para que se
  // vea que hay alguien detrás (usuario, 29 de noviembre).
  const boss = foes[0];
  const half = Math.round((boss?.span ?? 0) * 0.5);
  for (let i = main; i < foes.length; i++) {
    const k = i - main;
    const span = foes[i]!.span;
    const row = Math.floor(k / 2);
    const x =
      depth(i) < 0
        ? (foeXs[0] ?? fx) - dir * (half - Math.round(span * 0.15) - row * 8)
        : (foeXs[0] ?? fx) + dir * (half - 2 + row * 10);
    // Que no se salgan del cuadro: con un jefe muy grande, se le ponen delante.
    const room = Math.ceil(span / 2) + 3;
    if (dir > 0 ? x > e.w - room - k * 7 : x < room + k * 7) cabe = false;
    foeXs.push(dir > 0 ? Math.min(x, e.w - room - k * 7) : Math.max(x, room + k * 7));
  }
  if (over(foeXs, (f) => Math.ceil(f.span / 2)) > 0) cabe = false;
  return { lead, xs: foeXs, ys: foes.map((_, j) => depth(j)), cabe };
}

/** Si el guion trae las líneas del motor (T4.4). */
export const conFilas = (sc: Script): boolean =>
  sc.heroes.some((t) => t.row !== undefined) || sc.foes.some((t) => t.row !== undefined);

/** Medio ancho de un héroe (lo que se ve). */
const HH = 6;
/** Lo menos que mide un paso en la tira (px): por debajo, las dos líneas se amontonan. */
const PASO_MIN = 7;
/** Lo que se deja libre a cada lado del cuadro (px de la escena). */
const MARGEN = 5;

/** Dónde va cada uno con las dos líneas (T4.4), en px del encuadre. */
export interface EnFilas {
  /** Los héroes: x de los pies y cuánto más al fondo (−) o más cerca (+). */
  hx: number[];
  hy: number[];
  xs: number[];
  ys: number[];
  /** Lo que avanza cada uno si pasa a la línea de delante (px; 0, ya va delante). */
  hAdv: number[];
  fAdv: number[];
  cabe: boolean;
  /** Px de la escena por paso. */
  paso: number;
  /** El centro del hueco (x del encuadre): el frente donde se juntan los de cuerpo a cuerpo (R1). */
  centro: number;
  /**
   * Los huecos de cada línea de los héroes (`POR_LINEA`; [0], delante; [1], detrás): x de los pies
   * y cuánto más al fondo o más cerca. Para la pausa del principio (colocar a cada uno).
   */
  huecos: { x: number; y: number }[][];
}

/**
 * Escalonados dentro de una línea de héroes (adelante, atrás y de lado; nunca en fila ni en
 * montón): (dx, dy) de cada uno, de delante atrás (maquetas de la distribución).
 */
function escalon(n: number): [number, number][] {
  if (n <= 1) return [[0, 0]];
  if (n === 2)
    return [
      [6, -4],
      [-6, 4],
    ];
  if (n === 3)
    return [
      [10, -5],
      [-3, 4],
      [-16, -3],
    ];
  const base: [number, number][] = [
    [12, -5],
    [2, 4],
    [-8, -3],
    [-18, 5],
  ];
  // Más de cuatro (sin tope; R5): los que sobran, una vuelta más atrás.
  return Array.from({ length: n }, (_, k) => {
    const [dx, dy] = base[k % 4]!;
    return [dx - 6 * Math.floor(k / 4), dy + 2 * Math.floor(k / 4)];
  });
}

/** Los héroes de un bando en sus dos líneas: px desde el centro del hueco (en negativo). */
function enSuLinea(
  rows: readonly Linea[],
  op: { paso: number; movil: boolean; huecos?: boolean },
): { hx: number[]; hy: number[]; hAdv: number[] } {
  const P = op.paso;
  const hx: number[] = [];
  const hy: number[] = [];
  const hAdv: number[] = [];
  for (const L of [0, 1] as const) {
    const ids = rows.map((_, i) => i).filter((i) => rows[i] === L);
    // En la pausa del principio, cada uno en su hueco (los de la línea llena).
    const lay = escalon(op.huecos ? Math.max(POR_LINEA, ids.length) : ids.length);
    ids.forEach((i, k) => {
      const [dx, dy] = lay[k]!;
      hx[i] = -((HUECO_PASOS * P) / 2 + HH) - L * ENTRE * P + Math.round(dx * (op.movil ? 0.8 : 1));
      hy[i] = dy;
      hAdv[i] = L * ENTRE * P;
    });
  }
  return { hx, hy, hAdv };
}

/** Dos bandos de héroes (un duelo): los de `sc.heroes` miran a `dir` y los otros, en espejo. */
function enDuelo(
  e: Encuadre,
  sc: Script,
  op: { paso: number; movil: boolean },
  dir: number,
): ReturnType<typeof coloca> & { filas: EnFilas } {
  const de = (ts: readonly Track[]) =>
    enSuLinea(
      ts.map((x) => x.row ?? 0),
      op,
    );
  const [yo, otro] = [de(sc.heroes), de(sc.foes)];
  const izq = Math.min(0, ...yo.hx) - HH - 2;
  const der = -Math.min(0, ...otro.hx) + HH + 2;
  const at = (x: number) => Math.round(e.w / 2 + dir * (x - (izq + der) / 2));
  const f: EnFilas = {
    hx: yo.hx.map(at),
    hy: yo.hy,
    hAdv: yo.hAdv,
    xs: otro.hx.map((x) => at(-x)),
    ys: otro.hy,
    fAdv: otro.hAdv,
    cabe: der - izq + 2 * MARGEN <= e.w,
    paso: op.paso,
    centro: at(0),
    huecos: [],
  };
  return { lead: f.hx[0] ?? f.centro, xs: f.xs, ys: f.ys, cabe: f.cabe, filas: f };
}

/**
 * Las dos líneas de cada bando en directo (T4.4; maquetas aprobadas de la distribución): el hueco
 * de `HUECO` pasos entre los cuerpos de las dos primeras líneas; la segunda de los héroes, `ENTRE`
 * pasos detrás; la de los enemigos, justo tras la primera. Dentro de cada línea, escalonados. La
 * cámara centra el conjunto; `cabe`, si entra con su margen (si no, se aleja).
 */
export function enFilas(
  e: Encuadre,
  sc: Script,
  foes: readonly FoeArt[],
  n: number,
  atras: readonly boolean[],
  op: { paso: number; movil: boolean; huecos?: boolean },
  dir: number,
): EnFilas {
  const P = op.paso;
  const G = HUECO_PASOS * P;
  const rowH = (i: number): Linea => sc.heroes[i]?.row ?? 0;
  const rowF = (j: number): Linea => sc.foes[j]?.row ?? (atras[j] ? 1 : 0);
  // En px desde el centro del hueco (los héroes, en negativo); luego, al encuadre.
  const { hx, hy, hAdv } = enSuLinea(
    Array.from({ length: n }, (_, i) => rowH(i)),
    op,
  );
  // Los huecos de cada línea (como si estuviera llena).
  const huecos = ([0, 1] as const).map((L) =>
    escalon(POR_LINEA).map(([dx, dy]) => ({
      x: -(G / 2 + HH) - L * ENTRE * P + Math.round(dx * (op.movil ? 0.8 : 1)),
      y: dy,
    })),
  );
  const xs: number[] = [];
  const ys: number[] = [];
  const fAdv: number[] = [];
  const DY = [-4, 4, -1, 3];
  let far = G / 2;
  for (const L of [0, 1] as const) {
    const ids = foes.map((_, j) => j).filter((j) => rowF(j) === L && !esBloque(foes[j]));
    const start = L === 0 ? G / 2 : far + (op.movil ? 4 : 7);
    let edge = start;
    ids.forEach((j, k) => {
      const bt = bulto(foes[j]!);
      const w = bt.cara + bt.espalda;
      const x = k === 0 ? start + bt.cara : edge - Math.round(w * 0.35) + bt.cara;
      xs[j] = x;
      ys[j] = (L === 1 ? -3 : 0) + (ids.length === 1 ? 0 : DY[k % DY.length]!);
      fAdv[j] = start - G / 2;
      edge = x + bt.espalda;
      far = Math.max(far, edge);
    });
  }
  // (El hielo va con el encerrado, no en su línea.)
  foes.forEach((f, j) => {
    if (esBloque(f)) [xs[j], ys[j], fAdv[j]] = [G / 2, 0, 0];
  });
  // En la pausa del principio, con los huecos de las dos líneas a la vista.
  const izq = [...hx, ...(op.huecos ? huecos.flat().map((h) => h.x) : [])];
  const l = izq.length ? Math.min(...izq.map((x) => x - HH - 2)) : -G / 2;
  const r = far;
  const c0 = (l + r) / 2;
  const at = (x: number) => Math.round(e.w / 2 + dir * (x - c0));
  return {
    hx: hx.map(at),
    hy,
    xs: xs.map(at),
    ys,
    hAdv,
    fAdv,
    cabe: r - l + 2 * MARGEN <= e.w,
    paso: P,
    centro: at(0),
    huecos: huecos.map((hs) => hs.map((h) => ({ x: at(h.x), y: h.y }))),
  };
}

/**
 * Dónde está ahora uno con las dos líneas (T4.4): en su sitio o avanzando a la línea de delante
 * (andando, si la suya se vació). `home`: su sitio; `adv`: lo que avanza (px, hacia el otro bando,
 * `toward`).
 */
function avance(
  tr: Track | undefined,
  ct: number,
  home: number,
  adv: number,
  toward: number,
  paso: number,
): number {
  const ln = tr?.lines?.filter((l) => l.at <= ct).at(-1);
  if (!ln || ln.row !== 0 || !adv) return home;
  const dur = adv / (CORRE * paso);
  return home + toward * Math.round(adv * Math.min(1, (ct - ln.at) / dur));
}

/** El dibujo de andar con las piernas más abiertas: el del salto adelante. */
const ZANCADA = 2;

/** Lo alto (px) del salto de quien recorre `d` px: bajo, pero legible a ×2 en el móvil. */
const saltoAlto = (d: number): number => Math.max(4, Math.min(7, Math.round(d / 5)));

/** Lo que sube el salto del acechador (px; aprobado en la maqueta). */
export const SALTO_ALTO = 48;

/** El clérigo con maza sale de la segunda línea saltando y vuelve a paso, de espaldas a ellos. */
const vuelveAndando = (c: Crew) => c.cls === 'clerigo' && c.arma === 'maza';

/** Dónde está de viaje (si lo está) quien tiene su sitio en `x` (ya con lo que haya avanzado). */
function sitioDe(
  tr: Track | undefined,
  ct: number,
  x: number,
  dest: (to: number, frente: boolean, trip: Trip) => number,
  andando = false,
  refugio = x,
): {
  x: number;
  fase?: 'ida' | 'golpe' | 'vuelta' | 'huye' | 'salto' | 'tunel';
  /** Bajo tierra: lo que asoma (0–1). */
  fuera?: number;
  charge?: boolean;
  d: number;
  alto: number;
} {
  const sitio = (v: Trip) => (v.atras ? refugio : dest(v.to, !!v.frente, v));
  const trips = tr?.trips?.filter((v) => v.at <= ct) ?? [];
  const trip = trips.at(-1);
  if (!trip) return { x, d: 0, alto: 0 };
  const s = ct - trip.at;
  if (trip.stay) {
    // R1: anda (o carga) hasta su puesto y se queda; sale de donde le dejó el viaje anterior.
    const prev = trips.at(-2);
    const from = prev?.stay ? sitio(prev) : x;
    const to = sitio(trip);
    // El de detrás que huyó vuelve solo a su sitio; el de delante, con su próximo viaje.
    if (trip.atras && tr?.row === 1 && s > trip.back) {
      const k = Math.min(1, (s - trip.back) / 0.45);
      return { x: Math.round(to + (x - to) * k), d: 0, alto: 0 };
    }
    if (s >= trip.go) return { x: to, d: 0, alto: 0 };
    const k = s / Math.max(0.01, trip.go);
    const dx = Math.round((to - from) * k);
    if (trip.tunel) {
      const { fuera, k: va } = bajoTierra(s, trip.go);
      const px = Math.round((to - from) * va);
      return { x: from + px, fase: 'tunel', fuera, d: Math.abs(px), alto: 0 };
    }
    // El acechador: un arco por encima de la primera línea.
    if (trip.salto)
      return {
        x: from + dx,
        fase: 'salto',
        d: Math.abs(dx),
        alto: Math.round(SALTO_ALTO * Math.sin(k * Math.PI)),
      };
    return {
      x: from + dx,
      fase: trip.atras ? 'huye' : 'ida',
      ...(trip.charge ? { charge: true } : {}),
      d: Math.abs(dx),
      alto: 0,
    };
  }
  const end = trip.go + GOLPE + trip.back;
  if (s >= end) return { x, d: 0, alto: 0 };
  const to = dest(trip.to, false, trip);
  const k =
    s < trip.go
      ? s / Math.max(0.01, trip.go)
      : s < trip.go + GOLPE
        ? 1
        : 1 - (s - trip.go - GOLPE) / Math.max(0.01, trip.back);
  const fase = s < trip.go ? 'ida' : s < trip.go + GOLPE ? 'golpe' : 'vuelta';
  const dx = Math.round((to - x) * k);
  // El cuerpo a cuerpo salta (usuario): un arco bajo a la ida y a la vuelta (de espaldas, sin
  // volverse); la carga corre a la ida y vuelve andando, en el suelo.
  // El clérigo con maza salta a la ida y vuelve andando (Armas).
  const vuela = fase !== 'golpe' && !trip.charge && !(andando && fase === 'vuelta');
  const alto = vuela ? Math.round(saltoAlto(Math.abs(to - x)) * 4 * k * (1 - k)) : 0;
  return { x: x + dx, fase, ...(trip.charge ? { charge: true } : {}), d: Math.abs(dx), alto };
}

/**
 * Dónde va cada enemigo en una pelea en directo (T3.4): dos líneas (CB8, usuario). Delante, los de
 * cuerpo a cuerpo, cada uno con su desplazamiento (adelante o atrás y unos píxeles de lado: sin fila
 * ni montón); detrás, algo apartados, los que pegan de lejos o lanzan conjuros (el arquero, la
 * Reina). El jefe (el primero) delante va como siempre, con sus esbirros en corrillo.
 */
export function lineas(
  foes: readonly FoeArt[],
  atras: readonly boolean[],
  lead: number,
  dir: number,
): { xs: number[]; ys: number[] } {
  const xs: number[] = [];
  const ys: number[] = [];
  const boss = foes[0];
  if (!boss) return { xs, ys };
  const front = foes.map((_, j) => j).filter((j) => !atras[j]);
  const back = foes.map((_, j) => j).filter((j) => atras[j]);
  const bossFront = !atras[0];
  const gap = (f: FoeArt) =>
    Math.max(27, 10 + Math.ceil(f.span / 2)) + (f.big && f.span < 50 ? 10 : 0);
  // El de delante del todo: el jefe (si va delante) o el primero de la primera línea.
  const SIDE = [3, -4, 5, -3, 1];
  let far = lead;
  if (bossFront) {
    const bx = lead + dir * gap(boss);
    xs[0] = bx;
    ys[0] = 0;
    far = bx + dir * Math.ceil(boss.span / 2);
    // Sus esbirros de delante, en corrillo: uno a su espalda (se le ve delante) y otro asomando
    // por su lado de los héroes.
    const half = Math.round(boss.span * 0.5);
    front
      .filter((j) => j > 0)
      .forEach((j, k) => {
        const f = foes[j]!;
        const y = SIDE[k % SIDE.length]!;
        const row = Math.floor(k / 2);
        xs[j] =
          y < 0
            ? bx - dir * (half - Math.round(f.span * 0.15) - row * 8)
            : bx + dir * (half - 2 + row * 10);
        ys[j] = y;
      });
  } else {
    // La primera línea sin el jefe: de cerca a lejos, cada uno en su sitio (por lo que ocupa su
    // dibujo, `bulto`) y algo desplazado; entre los dos bandos, un hueco claro.
    // Con más de tres (los que invoca), en dos filas: la segunda, algo más cerca de la cámara y
    // entre los de la primera.
    const perRow = front.length > 3 ? Math.ceil(front.length / 2) : front.length;
    let x = lead;
    let prev: { cara: number; espalda: number } | null = null;
    const row0: number[] = [];
    front.forEach((j, k) => {
      const bt = bulto(foes[j]!);
      if (k < perRow) {
        x += dir * (prev ? prev.espalda + bt.cara + 1 : HUECO + bt.cara);
        xs[j] = x;
        ys[j] = SIDE[k % SIDE.length]!;
        row0.push(x);
        prev = bt;
      } else {
        const i = k - perRow;
        const a = row0[i]!;
        const b2 = row0[i + 1];
        xs[j] = b2 !== undefined ? Math.round((a + b2) / 2) : a + dir * (bt.cara + 1);
        ys[j] = 6 + (i % 2 ? 1 : 0);
      }
      far = dir > 0 ? Math.max(far, xs[j]! + bt.espalda) : Math.min(far, xs[j]! - bt.espalda);
    });
  }
  // La segunda línea: detrás de la primera (algo más arriba: más lejos), el primero con los pies
  // justo tras el último de delante (lo de su lado de los héroes, el cetro, asoma por detrás de
  // ellos) y los demás, cada uno en su sitio.
  let x2 = front.length ? far : lead + dir * HUECO;
  back.forEach((j, k) => {
    const bt = bulto(foes[j]!);
    xs[j] = x2 + dir * (front.length && !k ? 4 : bt.cara + 1);
    x2 = xs[j]! + dir * bt.espalda;
    ys[j] = -6 + (k % 2 ? -2 : 0);
  });
  return { xs, ys };
}

/**
 * Los que embisten (estelas, se lanzan y choque fuerte): el jabalí, el Viejo Jabalí y la culebra
 * de agua, que se lanza sobre los héroes (usuario, 29 de noviembre).
 */
const RAMS = new Set(['jabali', 'viejo_jabali', 'culebra']);

/** Un número de una cadena (para la semilla de la pelea). */
function seedNum(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003;
  return h;
}

/**
 * Los enemigos de una pelea del visor (siempre los mismos para la misma pelea): primero el
 * enemigo (o la manada) y detrás sus esbirros. También para las fichas de la barra de arriba.
 */
export function foesOf(m: MarchNow): FoeArt[] {
  return [...mainFoes(m), ...minionsOf(m)];
}

/**
 * Los esbirros que trae (usuario, 28 de noviembre: se ven junto a su jefe y pelean): tantos como
 * unidades `esbirro` tiene la pelea de verdad, con el dibujo de su criatura (`data/rivales.ts`).
 */
function minionsOf(m: MarchNow): FoeArt[] {
  if (!m.rival || !m.sim) return [];
  const n = m.sim.units.filter((u) => u.side === 'e' && u.kind === 'esbirro').length;
  const r = expRival(m.rival.heading, m.rival.idx, m.rival.guardian ? m.rival.idx : null);
  if (!n || !r.minion) return [];
  const art = minionArt(r.minion);
  return Array.from({ length: n }, (_, j) =>
    deathOf(art, Math.floor(hash(seedNum(`${m.seed}:esbirro:${m.hour}`) + j * 23) * 97)),
  );
}

/** El enemigo de la pelea (el jefe, el guardián o la manada), sin sus esbirros. */
function mainFoes(m: MarchNow): FoeArt[] {
  if (m.rival?.guardian) return [expGuardianArt(m.rival.heading, m.rival.idx, m.rival.vuelta)];
  if (m.rival) {
    const { art, count, looks } = expFoeArt(m.rival.heading, m.rival.idx);
    const h = seedNum(`${m.seed}:${m.day ?? 0}:${m.hour}`);
    // Con varias muertes dibujadas, cada uno la suya, y con varios colores, cada uno el suyo
    // (siempre los mismos en la misma pelea).
    const pick = Math.floor(hash(h + 5) * 97);
    // Uno por unidad de la pelea de verdad (la emboscada trae más que los de siempre): así cada
    // muñeco cae cuando cae la suya, y no todos a la vez al final.
    const units = m.sim?.units.filter((u) => u.side === 'e' && u.kind !== 'esbirro');
    return Array.from({ length: units?.length || count }, (_, j) =>
      deathOf(
        acechadorArt(units?.[j]?.foe) ?? (looks?.length ? looks[(pick + j) % looks.length]! : art),
        Math.floor(hash(h + j * 17) * 97),
      ),
    );
  }
  if (m.foes?.length) return m.foes;
  const rng = new Rng(`visor-foes-${m.seed}-${m.foe}`);
  const n = m.foe === 'grande' ? 1 : m.foe === 'alimana' ? 3 : rng.int(2, 3);
  return Array.from({ length: n }, (_, i) => foeArt(m.foe, `${m.seed}-${i}`));
}

/**
 * Lo que dura la pelea en el visor (s): la de verdad a su paso (o más deprisa en directo), más
 * lo que tarda en caer el último. Para «Ver la pelea».
 */
export function fightSpan(m: MarchNow): number {
  const n = foesOf(m).length;
  const sc = m.sim
    ? scriptOf(
        m.sim,
        m.crew.map((h) => h.id),
        n,
      )
    : stubScript(m.crew.length, n, m.won !== false, TURN);
  const pace = m.pace ?? Math.max(1, (sc.T * (m.reloj ?? 1)) / LIVE);
  return sc.T / pace + TURN;
}

/** La cifra de lo que quita una quemadura. */
const QUEMA_HEX = '#feae34';

/** Lo que arde uno en `ct` (0–1): prende y se apaga poco a poco. */
function ardiendo(tr: Track | undefined, ct: number): number {
  const a = tr?.arde?.find((x) => ct >= x.from && ct < x.to);
  return a ? Math.min(1, (ct - a.from) / 0.35, (a.to - ct) / 0.6) : 0;
}

/** Lo que dura, al ganar, la caída de los que quedan y la celebración (s). */
export const WIN_AFTER = AFTER;
