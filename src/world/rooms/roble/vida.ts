/**
 * La vida de El Roble: el cronista, que escribe en su atril y sube por las escaleras de mano a mirar
 * los orbes (el nuevo, en cuanto sale); quien ayuda, sentado en el círculo, meditando; y los pájaros
 * de la copa. Solo de adorno: van por su cuenta y no saben nada de la gente del gremio (`crowd.ts`).
 *
 * Las posiciones, en el mundo desde el pie del tronco: `x` a la derecha, `up` arriba y `z` a lo hondo.
 */
import { Group, PlaneGeometry, Vector3, type Mesh, type ShaderMaterial } from 'three';
import {
  FEET_Y,
  HAND,
  SPRITE_H,
  SPRITE_W,
  fightSprites,
  generateLook,
  heroSprites,
} from '../../../art/heroes/hero';
import { cronistaLook } from '../../../art/heroes/look';
import { PixelBuffer, alpha, rgba } from '../../../art/pixel';
import { Look, mesh, type Shared } from '../gl';
import { PITCH } from '../layout';
import { scaleAt } from '../view3d';
import { DECK } from './casa';

export interface Spot3 {
  x: number;
  up: number;
  z: number;
}

/** Medidas de la casa que hacen falta para andar por ella. */
export interface Walk {
  /** Media anchura de dentro. */
  half: number;
  /** Dónde están las escaleras de mano (de la baja a la primera y de la primera a la segunda). */
  ladders: readonly number[];
  /** El atril y el cojín del círculo. */
  lectern: number;
  cushion: number;
}

const FLOOR = 0.6;
const upOf = (f: number) => f * PITCH + FLOOR;
/** Por dónde sube: delante de la escalera de mano. */
const LADDER_Z = DECK.front - 3;
/** El paso de las alas y el del fondo, por la galería, y el de la planta baja. */
const WING_Z = 24;
const BACK_Z = 66;
const GROUND_Z = 8;

/** Un tramo del camino: a dónde se va y cómo (andando o trepando). */
export interface Leg extends Spot3 {
  climb?: boolean;
}

/**
 * El camino desde el atril hasta delante de un orbe que está en (`x`, planta `floor`), con galerías
 * hasta la planta `top`. Si el orbe cuelga más arriba de lo que se llega, se queda en lo más alto.
 */
export function pathTo(w: Walk, x: number, floor: number, top: number): Leg[] {
  const f = Math.min(floor, top);
  const legs: Leg[] = [];
  const [a, b] = w.ladders as [number, number];
  if (f === 0) {
    // Por delante del círculo, hasta debajo de él.
    legs.push({ x: Math.max(-w.half + 14, Math.min(w.half - 14, x)), up: upOf(0), z: GROUND_Z });
    return legs;
  }
  legs.push({ x: a, up: upOf(0), z: LADDER_Z });
  legs.push({ x: a, up: upOf(1), z: LADDER_Z, climb: true });
  if (f > 1) {
    legs.push({ x: b, up: upOf(1), z: LADDER_Z });
    legs.push({ x: b, up: upOf(2), z: LADDER_Z, climb: true });
  }
  const up = upOf(f);
  const wing = w.half - DECK.wing;
  if (x < -wing + 6)
    legs.push({ x: Math.max(-w.half + 16, Math.min(-wing - 10, x)), up, z: WING_Z });
  else {
    legs.push({ x: -wing - 12, up, z: WING_Z });
    legs.push({ x: -wing - 4, up, z: BACK_Z });
    if (x > wing - 6) {
      legs.push({ x: wing + 4, up, z: BACK_Z });
      legs.push({ x: Math.min(w.half - 16, Math.max(wing + 10, x)), up, z: WING_Z });
    } else legs.push({ x, up, z: BACK_Z });
  }
  return legs;
}

/** El camino de vuelta: los mismos puntos al revés (y trepando, los mismos tramos). */
export function wayBack(from: Spot3, legs: readonly Leg[]): Leg[] {
  const pts: Leg[] = [{ ...from }, ...legs];
  const out: Leg[] = [];
  for (let i = pts.length - 1; i > 0; i--) {
    const { x, up, z } = pts[i - 1]!;
    out.push({ x, up, z, climb: pts[i]!.climb });
  }
  return out;
}

// ---------- Dibujos ----------

const CELL_W = SPRITE_W + 6;
/** Fotogramas del cronista: escribe (3), quieto, parpadea, anda (8), trepa (2), mira arriba. */
const F = { write: 0, idle: 3, blink: 4, walk: 5, climb: 13, look: 15 } as const;
const N_CRON = 16;

/** El hábito del cronista: el del forastero, en verde agua. */
const HABIT: readonly (readonly [string, string])[] = [
  ['#5a6988', '#69a59a'],
  ['#3a4466', '#3f7f7a'],
  ['#262b44', '#2a5a60'],
];

function cronistaStrip(): PixelBuffer {
  const look = cronistaLook();
  const s = heroSprites(look);
  const pose = fightSprites(look, {}, true);
  const strip = new PixelBuffer(CELL_W * N_CRON, SPRITE_H);
  const swap = new Map(HABIT.map(([a, b]) => [rgba(a), rgba(b)]));
  const put = (b: PixelBuffer, i: number, quill?: { x: number; y: number }) => {
    const c = b.clone();
    c.map((v) => swap.get(v) ?? v);
    strip.blit(c, i * CELL_W + 3, SPRITE_H - b.h);
    if (!quill) return;
    const x = i * CELL_W + 3 + quill.x;
    for (const [dx, dy, ink] of [
      [0, 0, '#3a2a22'],
      [0, -1, '#e8e2d0'],
      [-1, -2, '#e8e2d0'],
      [-1, -3, '#ffffff'],
      [-2, -4, '#ffffff'],
    ] as const)
      strip.set(x + dx, quill.y + dy, ink);
  };
  const h = HAND.strike;
  put(pose.strike, F.write, { x: h.x + 2, y: h.y });
  put(pose.strike, F.write + 1, { x: h.x + 3, y: h.y - 1 });
  put(pose.ready, F.write + 2, { x: HAND.ready.x + 3, y: HAND.ready.y });
  put(s.idle[0], F.idle);
  put(s.blink, F.blink);
  s.walk.forEach((w, i) => put(w, F.walk + i));
  put(s.back[1], F.climb);
  put(s.back[2], F.climb + 1);
  put(s.back[0], F.look);
  return strip;
}

/** Quien medita: sentado con las piernas cruzadas, los ojos cerrados y las manos en las rodillas. */
function meditateStrip(): PixelBuffer {
  const look = { ...generateLook('ayuda-del-roble', 'explorador', 'f'), headgear: null };
  const s = heroSprites(look);
  const w = 24;
  const h = 22;
  const strip = new PixelBuffer(w * 2, h);
  const top = s.blink.crop(0, 4, SPRITE_W, 15);
  for (const i of [0, 1]) {
    const x0 = i * w;
    strip.blit(top, x0 + 3, i ? 1 : 0);
    const legs: readonly (readonly [number, number, number, string])[] = [
      [4, 15, 16, '#1c1822'],
      [2, 16, 20, '#4a3a30'],
      [1, 17, 22, '#6a5240'],
      [1, 18, 22, '#54402f'],
      [3, 19, 18, '#2c2220'],
    ];
    for (const [x, y, len, c] of legs) strip.hline(x0 + x, y, len, c);
    // Las botas, cruzadas delante, y las manos.
    strip.rect(x0 + 8, 18, 8, 2, '#2a1e1c');
    strip.hline(x0 + 9, 18, 3, '#8a5a3a');
    for (const x of [3, 19]) strip.rect(x0 + x, 16, 2, 2, '#e0a878');
  }
  return strip;
}

const BIRD = [
  // Posado, con la cabeza vuelta, picando y dos de vuelo.
  ['.......', '...dd..', '..dbbo.', 'ddbcc..', '..bcc..', '...k...'],
  ['.......', '..dd...', '.obbd..', '..bccdd', '..bcc..', '...k...'],
  ['.......', '.......', 'dd.....', '.dbbd..', '..bccbo', '...k...'],
  ['.d...d.', '.dd.dd.', '..dbdbo', '.dbcc..', '.......', '.......'],
  ['.......', '...bbo.', 'ddbccd.', '..d.d..', '.dd..d.', '.......'],
] as const;
const BIRD_W = 7;
const BIRD_H = 6;
const BIRD_INKS = [
  { d: '#2b4a78', b: '#4f86c4', c: '#f2d77a', o: '#3a2a22', k: '#3a2a22' },
  { d: '#5a3a2c', b: '#8a5c40', c: '#e0703c', o: '#3a2a22', k: '#3a2a22' },
  { d: '#6a5a4a', b: '#a08a6c', c: '#efe2c4', o: '#d9903a', k: '#3a2a22' },
] as const;

function birdStrip(kind: number): PixelBuffer {
  const b = new PixelBuffer(BIRD_W * BIRD.length, BIRD_H);
  const ink = BIRD_INKS[kind % BIRD_INKS.length]! as Record<string, string>;
  BIRD.forEach((f, i) =>
    f.forEach((line, y) =>
      [...line].forEach((ch, x) => ink[ch] && b.set(i * BIRD_W + x, y, ink[ch])),
    ),
  );
  return b;
}

// ---------- Figuras ----------

/** Una figura plana con su tira: se mueve, cambia de fotograma y se da la vuelta. */
class Figure implements Spot3 {
  x = 0;
  up = 0;
  z = 0;
  frame = 0;
  flip = false;
  readonly m: Mesh;
  private mat: ShaderMaterial;

  constructor(
    look: Look,
    geo: PlaneGeometry,
    img: PixelBuffer,
    private n: number,
    private foot: number,
    private light: { ambient: readonly [number, number, number]; sun: number },
  ) {
    const o = new Vector3();
    this.mat = look.surface(
      img,
      [o, new Vector3(1, 0, 0), new Vector3(1, 1, 0), new Vector3(0, 1, 0)],
      {
        ...light,
        wrap: 0.6,
        halo: 0.3,
        noWeather: true,
        outdoor: true,
        frames: n * 2,
      },
    );
    this.w = img.w / (n * 2);
    this.h = img.h;
    this.m = mesh(geo, this.mat);
  }
  private w: number;
  private h: number;

  /** Su caja en el mundo (y hacia abajo desde `ground`), para tocarle. */
  box(cx: number, ground: number) {
    const k = scaleAt(this.z);
    const w = this.w / k;
    const h = this.h / k;
    const bottom = ground - (this.up - this.foot / k);
    return { x: cx + this.x - w / 2, y: bottom - h, w, h, z: this.z };
  }

  place(cx: number): void {
    const k = scaleAt(this.z);
    const o = new Vector3(cx + this.x - this.w / 2 / k, this.up - this.foot / k, -this.z);
    this.m.position.copy(o);
    this.m.scale.set(this.w / k, this.h / k, 1);
    const u = this.mat.uniforms;
    u.uOrigin!.value.copy(o);
    u.uAxisU!.value.set(this.w / k, 0, 0);
    u.uAxisV!.value.set(0, this.h / k, 0);
    u.uUvOffset!.value.set((this.frame + (this.flip ? this.n : 0)) / (this.n * 2), 0);
  }

  /** De dentro (tibia) o de fuera, según se le pida. */
  lit(sun: number): void {
    this.mat.uniforms.uSun!.value = sun * this.light.sun;
  }
}

/** La tira y, detrás, la misma mirando al otro lado. */
function both(b: PixelBuffer, n: number): PixelBuffer {
  const w = b.w / n;
  const out = new PixelBuffer(b.w * 2, b.h);
  out.blit(b, 0, 0);
  for (let i = 0; i < n; i++) out.blit(b.crop(i * w, 0, w, b.h), b.w + i * w, 0, true);
  return out;
}

interface Bird {
  f: Figure;
  state: 'perch' | 'fly';
  timer: number;
  from: Spot3;
  to: Spot3;
  k: number;
  dur: number;
}

const WALK_SPEED = 26;
const CLIMB_SPEED = 20;
/** Cada cuánto deja el atril para ir a ver los orbes. */
const TOUR = [34, 80] as const;

export class RobleLife {
  readonly group = new Group();
  private look: Look;
  private geo = new PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
  private cron: Figure | null = null;
  private helper: Figure | null = null;
  private birds: Bird[] = [];
  private walk: Walk | null = null;
  private nivel = 0;
  private perches: Spot3[] = [];
  private legs: Leg[] = [];
  private home: Spot3 = { x: 0, up: FLOOR, z: 17 };
  private back: Leg[] = [];
  private state: 'write' | 'go' | 'gaze' | 'back' = 'write';
  private timer = 20;
  private gait = 0;
  /** El orbe que mira. */
  private at = 0;

  constructor(shared: Shared) {
    this.look = new Look(shared);
  }

  /** Quién hay, por dónde se anda y dónde se posan los pájaros. */
  set(nivel: number, w: Walk, cron: boolean, helper: boolean, perches: Spot3[]): void {
    const moved = nivel !== this.nivel || !this.walk;
    this.nivel = nivel;
    this.walk = w;
    const inside = { ambient: [0.34, 0.29, 0.3] as const, sun: 0.75 };
    if (cron && nivel > 0) {
      if (!this.cron) {
        this.cron = new Figure(
          this.look,
          this.geo,
          both(cronistaStrip(), N_CRON),
          N_CRON,
          SPRITE_H - 1 - FEET_Y,
          inside,
        );
        this.group.add(this.cron.m);
      }
      this.home = { x: w.lectern - 17, up: FLOOR, z: 15 };
      if (moved) this.sitDown();
    } else if (this.cron) {
      this.group.remove(this.cron.m);
      this.cron = null;
    }
    if (helper && nivel > 0) {
      if (!this.helper) {
        this.helper = new Figure(this.look, this.geo, both(meditateStrip(), 2), 2, 1, inside);
        this.group.add(this.helper.m);
      }
      Object.assign(this.helper, { x: w.cushion, up: FLOOR + 3, z: 8.4 });
    } else if (this.helper) {
      this.group.remove(this.helper.m);
      this.helper = null;
    }
    this.perches = perches;
    if (!this.birds.length)
      for (let i = 0; i < 4; i++) {
        const f = new Figure(this.look, this.geo, both(birdStrip(i), BIRD.length), BIRD.length, 0, {
          ambient: [0.32, 0.3, 0.4],
          sun: 1,
        });
        this.group.add(f.m);
        const p = perches[(i * 5) % perches.length]!;
        Object.assign(f, p);
        this.birds.push({ f, state: 'perch', timer: 2 + i * 3, from: p, to: p, k: 0, dur: 1 });
      }
  }

  /** A mirar un orbe: el que cuelga en `x`, en la planta `floor` (3, la copa). */
  visit(x: number, floor: number): void {
    if (!this.cron || !this.walk || this.state !== 'write') return;
    this.legs = pathTo(this.walk, x, floor, Math.min(2, this.nivel - 1));
    this.back = wayBack(this.home, this.legs);
    this.at = x;
    this.state = 'go';
  }

  /** Si está escribiendo (y no de paseo). */
  get writing(): boolean {
    return this.state === 'write';
  }

  /**
   * Su caja en el mundo para tocarle (x desde el pie del tronco `cx`; y hacia abajo, desde el
   * suelo `ground`, como el resto de la escena), y su profundidad.
   */
  box(
    cx: number,
    ground: number,
  ): { x: number; y: number; w: number; h: number; z: number } | null {
    return this.cron?.box(cx, ground) ?? null;
  }

  /** Dónde está el cronista ahora (en el mundo, desde el pie del tronco). */
  where(): Spot3 | null {
    const c = this.cron;
    return c && { x: c.x, up: c.up, z: c.z };
  }

  private sitDown(): void {
    if (!this.cron) return;
    Object.assign(this.cron, this.home);
    this.state = 'write';
    this.timer = TOUR[0] + Math.random() * (TOUR[1] - TOUR[0]);
    this.legs = [];
  }

  /** `dark`: 0 de día, 1 de noche; `orb`, uno cualquiera de los que cuelgan (para sus paseos). */
  update(
    dt: number,
    t: number,
    cx: number,
    dark: number,
    orb: () => { x: number; floor: number } | null,
  ): void {
    const c = this.cron;
    if (c) {
      this.step(c, dt, t, orb);
      c.place(cx);
    }
    if (this.helper) {
      this.helper.frame = Math.sin(t * 1.15) > 0.2 ? 0 : 1;
      this.helper.place(cx);
    }
    for (const b of this.birds) this.bird(b, dt, t, dark, cx);
  }

  private step(
    c: Figure,
    dt: number,
    t: number,
    orb: () => { x: number; floor: number } | null,
  ): void {
    if (this.state === 'write') {
      this.timer -= dt;
      const beat = Math.floor(t * 3.2);
      // Unas líneas, la mano en alto y, a ratos, levanta la vista del libro.
      const rest = Math.floor(t / 9) % 3 === 2 && t % 9 > 5;
      c.flip = false;
      c.frame = rest
        ? t % 3 > 2.8
          ? F.blink
          : F.idle
        : F.write + ([0, 1, 0, 1, 0, 2] as const)[beat % 6]!;
      if (this.timer <= 0) {
        const o = orb();
        this.timer = TOUR[0];
        if (o) this.visit(o.x, o.floor);
      }
      return;
    }
    if (this.state === 'gaze') {
      this.timer -= dt;
      // De espaldas (mira al árbol) o, en la galería del fondo, de frente a él.
      c.frame = c.z > BACK_Z - 10 ? (t % 4 > 3.8 ? F.blink : F.idle) : F.look;
      c.flip = this.at < c.x;
      if (this.timer <= 0) {
        this.state = 'back';
        this.legs = this.back;
      }
      return;
    }
    let left = dt;
    while (left > 0 && this.legs.length) {
      const leg = this.legs[0]!;
      const [dx, du, dz] = [leg.x - c.x, leg.up - c.up, leg.z - c.z];
      // A lo hondo se anda como de lado, algo más deprisa a la vista.
      const d = leg.climb ? Math.abs(du) : Math.hypot(dx, dz * 0.8);
      const go = left * (leg.climb ? CLIMB_SPEED : WALK_SPEED);
      if (d <= go) {
        Object.assign(c, { x: leg.x, up: leg.up, z: leg.z });
        left -= d / (leg.climb ? CLIMB_SPEED : WALK_SPEED);
        this.legs = this.legs.slice(1);
        continue;
      }
      const k = go / d;
      c.x += dx * k;
      c.z += dz * k;
      if (leg.climb) c.up += du * k;
      else c.up = leg.up;
      this.gait += go;
      if (leg.climb) c.frame = F.climb + (Math.floor(this.gait / 5) % 2);
      else {
        c.frame = F.walk + (Math.floor(this.gait / 2) % 8);
        if (Math.abs(dx) > 1) c.flip = dx < 0;
      }
      left = 0;
    }
    if (this.legs.length) return;
    if (this.state === 'go') {
      this.state = 'gaze';
      this.timer = 5;
    } else this.sitDown();
  }

  private bird(b: Bird, dt: number, t: number, dark: number, cx: number): void {
    // De noche duermen, metidos en la copa.
    b.f.m.visible = dark < 0.7;
    if (!b.f.m.visible) return;
    b.timer -= dt;
    if (b.state === 'perch') {
      const beat = Math.floor(t * 1.7 + b.dur * 9) % 9;
      b.f.frame = beat === 3 ? 1 : beat === 6 ? 2 : 0;
      if (b.timer <= 0) {
        b.state = 'fly';
        b.from = { x: b.f.x, up: b.f.up, z: b.f.z };
        b.to = this.perches[Math.floor(Math.random() * this.perches.length)]!;
        b.k = 0;
        b.dur = 0.6 + Math.hypot(b.to.x - b.from.x, b.to.up - b.from.up) / 70;
        b.f.flip = b.to.x < b.from.x;
      }
    } else {
      b.k = Math.min(1, b.k + dt / b.dur);
      const e = b.k * b.k * (3 - 2 * b.k);
      b.f.x = b.from.x + (b.to.x - b.from.x) * e;
      b.f.up = b.from.up + (b.to.up - b.from.up) * e + Math.sin(Math.PI * b.k) * (10 + b.dur * 9);
      b.f.z = b.from.z + (b.to.z - b.from.z) * e;
      b.f.frame = 3 + (Math.floor(t * 9) % 2);
      if (b.k >= 1) {
        b.state = 'perch';
        b.timer = 4 + Math.random() * 14;
      }
    }
    b.f.place(cx);
  }

  dispose(): void {
    this.group.clear();
    this.look.dispose();
    this.geo.dispose();
  }
}

/** Dónde se puede posar un pájaro: lo alto de la copa, por columnas (píxeles de la lámina). */
export function ridge(img: PixelBuffer, step: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let x = step; x < img.w - step; x += step)
    for (let y = 0; y < img.h; y++)
      if (alpha(img.get(x, y))) {
        out.push({ x, y });
        break;
      }
  return out;
}
