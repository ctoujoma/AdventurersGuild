/**
 * El banco de muestras: habilidades y equipo **propuestos**, pintados con el visor de verdad pero
 * **sin enganchar al juego** (nada de `src/` los importa: solo `tools/banco.ts`, que saca sus
 * animaciones para las páginas de decisión). Lo que se apruebe pasa de aquí a `gestos.ts`,
 * `reacciones.ts` o `vfx-leyendas.ts` (`docs/especiales.md`).
 *
 * Como la galería (`galeria.ts`), pero con varios enemigos y aliados, y con el dibujo de cada
 * muestra suelto: `suelo` (bajo la gente) y `encima` (lo que brilla). Siempre con el enemigo a la
 * derecha.
 */
import { FEET_Y, HAND, fightSprites } from '../../../art/heroes/hero';
import type { FoeArt } from '../../../art/foes';
import type { PixelBuffer } from '../../../art/pixel';
import { AVISO, type Aviso } from '../../../core/clases';
import type { ClassId } from '../../../core/party';
import { giroDe, girado, posturaDe, R, type Agarre, type ConMano } from '../../enMano';
import type { WeaponId } from '../../weapons';
import { escenaDe, heroeDe, pegaHeroe, sacude, type Actor, type ColorR3 } from '../galeria';
import type { Visor } from '../escena';
import { foeFrame, SWING } from '../gente';
import { iluminar, lucesDe } from '../luces';
import { tintColor } from '../luz';
import { luzKey, put, putRot, tinted } from '../pintar';
import { drawFxGlow, drawFxScene, drawFxSuelo, type Fx } from '../vfx';
import { origin, type Spr } from '../vfx-util';
import type { Pieza } from '../piezas-fx';

/** Un arma propuesta: su icono (16 × 16), por dónde se agarra y cómo se mueve. */
export interface ArmaNueva {
  key: string;
  icono: () => PixelBuffer;
  agarre: Agarre;
  /** La que ya hay de la que toma las posturas. */
  como: WeaponId;
  /** Sus ángulos, si no son los de siempre. */
  giros?: Partial<Record<'ready' | 'windup' | 'strike' | 'up' | 'thrust', number>>;
}
export type Mano = WeaponId | { con: ConMano; como: WeaponId } | ArmaNueva;

/** Lo que se mueve uno: lo de la galería y, si hace falta, otro dibujo en su lugar. */
export interface Mov extends Actor {
  /** En lugar de su muñeco (la gallina). Mira a la izquierda. */
  img?: PixelBuffer;
  /** Mirando al otro lado. */
  vuelto?: boolean;
}
export interface Mueve {
  h?: Mov;
  e?: (Mov | undefined)[];
  a?: (Mov | undefined)[];
  /** Los bichos de los suyos (el lobo del montero). */
  c?: (Mov | undefined)[];
  tiembla?: number;
}
export interface Malo {
  art: () => FoeArt;
  x: number;
}
export interface Aliado {
  cls: ClassId;
  x: number;
  mano?: Mano;
}
/** Dónde está todo antes de moverse. */
export interface Sitios {
  h: number;
  e: number[];
  a: number[];
  c: number[];
}
export interface Luz2 {
  x: number;
  y: number;
  color: string;
  r: number;
  k: number;
}

/** Lo que recibe el dibujo de una muestra. */
export interface Cuadro {
  b: PixelBuffer;
  /** Segundos desde que empieza la acción (en la carga, negativos). */
  u: number;
  /** Lo que lleva de aviso (0–1; 1 en la acción). */
  k: number;
  h: Spr;
  e: Spr[];
  a: Spr[];
  /** Los bichos de los suyos. */
  c: Spr[];
  floor: number;
  /** Donde estaban antes de moverse. */
  s: Sitios;
  /** Una pieza de un color (`piezas-fx.ts`), con su reloj. */
  de: (color: Pieza['color'], u?: number, seed?: number) => Pieza;
}

export interface Muestra {
  cls: ClassId;
  mano: Mano;
  color: ColorR3;
  /** Especial: lo que avisa. Sin él y con `para`, una reacción. */
  aviso?: Aviso;
  /** Reacción: el color de lo que avisa el enemigo `quien`. */
  para?: { color: ColorR3; quien?: number };
  /** Lo que dura la acción (s). */
  dura: number;
  malos?: Malo[];
  aliados?: Aliado[];
  /** Bichos que pelean con él: miran a la derecha. */
  bichos?: Malo[];
  /** Dónde está el héroe (0–1 del ancho; 0,36). */
  x?: number;
  carga?: (k: number) => Mov;
  accion?: (u: number, s: Sitios) => Mueve;
  /** Los dos, solo en la acción; `fx`, también mientras avisa. */
  suelo?: (c: Cuadro) => void;
  encima?: (c: Cuadro) => void;
  fx?: (c: Cuadro) => Fx[];
  luz?: (c: Cuadro) => Luz2[];
}

/** El aviso va recortado a esta parte (en la pelea dura entero: `AVISO`). */
const RECORTE = 0.55;
/** Lo que avisa el enemigo antes de una reacción (s). */
const AVISA = 0.9;
export const ANTES = 0.3;
const DESPUES = 0.35;
export const cargaDe = (m: Muestra) => (m.para ? AVISA : m.aviso ? AVISO[m.aviso] * RECORTE : 0.25);
export const duraTotal = (m: Muestra) => ANTES + cargaDe(m) + m.dura + DESPUES;

const comoDe = (m: Mano): WeaponId => (typeof m === 'string' ? m : m.como);

/** Pega un héroe con lo que lleve en la mano. */
function pega(
  b: PixelBuffer,
  cls: ClassId,
  x: number,
  feet: number,
  a: Mov,
  l: ReturnType<Visor['luz']>,
  mano: Mano,
): void {
  if (a.oculto) return;
  if (a.vuelta) {
    // Girado entero (cae, se tambalea), sin el arma: tumbado, el cuerpo apoya en el suelo.
    const h = heroeDe(cls);
    const pose = posturaDe(comoDe(mano), a.pose ?? 'ready');
    const t = Math.abs(Math.sin((a.vuelta * Math.PI) / 180));
    putRot(
      b,
      fightSprites(h.look, h.enMano)[pose],
      x,
      Math.round(feet - 10 + 5 * t),
      9,
      FEET_Y - 10,
      a.vuelta,
      false,
      (c) => tintColor(c, l),
    );
    return;
  }
  if (typeof mano === 'string') return void pegaHeroe(b, cls, x, feet, a, l, mano);
  if ('con' in mano) return void pegaHeroe(b, cls, x, feet, a, l, mano.como, mano.con);
  const pose = posturaDe(mano.como, a.pose ?? 'ready');
  pegaHeroe(b, cls, x, feet, { ...a, pose, sinArma: true }, l, mano.como);
  if (a.sinArma) return;
  const deg = a.giro ?? mano.giros?.[pose] ?? giroDe(mano.como, pose, SWING);
  putRot(
    b,
    girado(mano.key, mano.icono, mano.agarre, deg),
    x + (HAND[pose].x - 9),
    feet - FEET_Y + HAND[pose].y,
    R,
    R,
    0,
    false,
    (c) => tintColor(c, l),
  );
}

/** Pinta una muestra en `s` segundos de su bucle. */
export function pintaMuestra(visor: Visor, m: Muestra, s: number, hour = 13): PixelBuffer {
  const esc = escenaDe({ heading: 'bosque', hour });
  const b = visor.frame(esc, s, { hour });
  const { e: enc } = visor;
  const l = visor.luz(esc, { hour });
  const lk = luzKey(l);
  const floor = enc.feet;
  const px = (f: number) => Math.round(enc.w * f);
  const malos = m.malos ?? [];
  const aliados = m.aliados ?? [];
  const bichos = m.bichos ?? [];
  const sitios: Sitios = {
    h: px(m.x ?? 0.36),
    e: malos.map((x) => px(x.x)),
    a: aliados.map((x) => px(x.x)),
    c: bichos.map((x) => px(x.x)),
  };
  const A = cargaDe(m);
  const k = Math.max(0, Math.min(1, (s - ANTES) / A));
  const u = s - ANTES - A;
  const avisa = s >= ANTES && u < 0;
  const mv: Mueve =
    u >= 0
      ? (m.accion?.(u, sitios) ?? {})
      : avisa
        ? m.para
          ? { e: malos.map((_, i) => (i === (m.para!.quien ?? 0) ? { foe: 'windup', u: k } : {})) }
          : { h: m.carga?.(k) ?? { pose: 'windup', dy: 1 } }
        : {};
  const sprH = (cls: ClassId, mano: Mano, x: number, a: Mov): Spr => {
    const h = heroeDe(cls);
    const pose = posturaDe(comoDe(mano), a.pose ?? 'ready');
    return {
      img: tinted(fightSprites(h.look, h.enMano)[pose], l, lk),
      x: Math.round(x + (a.dx ?? 0)),
      feet: Math.round(floor + (a.dy ?? 0)),
      fx: 9,
      fy: FEET_Y,
    };
  };
  const h = sprH(m.cls, m.mano, sitios.h, mv.h ?? {});
  const as = aliados.map((x, i) => sprH(x.cls, x.mano ?? 'espada', sitios.a[i]!, mv.a?.[i] ?? {}));
  const fiera = (x: Malo, i: number, x0: number, a: Mov, left: boolean): Spr => {
    const art = x.art();
    const img = tinted(a.img ?? foeFrame(art, a.foe ?? 'idle', a.u ?? 0, s + i * 0.37), l, lk);
    return {
      img,
      x: Math.round(x0 + (a.dx ?? 0)),
      feet: Math.round(floor + (a.dy ?? 0)),
      fx: a.img ? img.w >> 1 : art.foot,
      fy: img.h - 1,
      left: left !== !!a.vuelto,
    };
  };
  const es = malos.map((x, i) => fiera(x, i, sitios.e[i]!, mv.e?.[i] ?? {}, true));
  const cs = bichos.map((x, i) => fiera(x, i + 3, sitios.c[i]!, mv.c?.[i] ?? {}, false));
  const c: Cuadro = {
    b,
    u,
    k: avisa ? k : u >= 0 ? 1 : 0,
    h,
    e: es,
    a: as,
    c: cs,
    floor,
    s: sitios,
    de: (color, t = u, seed = 3) => ({ color, u: t, seed, floor }),
  };
  const fxs: Fx[] = [...(s >= ANTES ? (m.fx?.(c) ?? []) : [])];
  if (avisa) {
    const q = m.para ? es[m.para.quien ?? 0]! : h;
    const color = m.para?.color ?? m.color;
    const rx = m.para ? Math.max(8, Math.round(q.img.w / 2) + 2) : 9;
    if (m.para || m.aviso) {
      fxs.push({ k: 'firma', x: q.x, floor, rx, color, a: k * 0.98 });
      fxs.push({ k: 'icono', x: q.x, y: cima(q) - 4, color, a: k * 0.98 });
    }
  }
  drawFxSuelo(b, fxs, l);
  if (u >= 0) m.suelo?.(c);
  as.forEach((x, i) => {
    const q = aliados[i]!;
    pega(b, q.cls, x.x, x.feet, mv.a?.[i] ?? {}, l, q.mano ?? 'espada');
  });
  es.forEach((x, i) => {
    if (!mv.e?.[i]?.oculto) put(b, x.img, x.x, x.feet, x.fx, x.fy, x.left);
  });
  cs.forEach((x, i) => {
    if (!mv.c?.[i]?.oculto) put(b, x.img, x.x, x.feet, x.fx, x.fy, x.left);
  });
  pega(b, m.cls, h.x, h.feet, mv.h ?? {}, l, m.mano);
  drawFxScene(b, fxs, l);
  const luces = [...lucesDe(fxs), ...(u >= 0 ? (m.luz?.(c) ?? []) : [])].filter((x) => x.k > 0);
  iluminar(b, [h, ...as, ...es, ...cs], luces, floor, l.night);
  drawFxGlow(b, fxs, l);
  if (u >= 0) m.encima?.(c);
  const t = mv.tiembla ?? 0;
  if (t > 0) sacude(b, Math.round(Math.sin(s * 90) * t), Math.round(Math.cos(s * 70) * t * 0.5));
  return b;
}

/** La fila más alta pintada de un muñeco (su coronilla). */
export function cima(s: Spr): number {
  const { img } = s;
  for (let v = 0; v < img.h; v++)
    for (let x = 0; x < img.w; x++) if (img.data[v * img.w + x]! >>> 24) return origin(s)[1] + v;
  return s.feet;
}
