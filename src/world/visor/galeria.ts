/**
 * La galería de efectos del Campo de pruebas (solo con Beta; `ui/CampoPruebas.tsx`): cada efecto
 * de la pelea, solo y en bucle, sin pelea, sobre la escena del visor (su lugar y su hora) con un
 * héroe y un enemigo quietos, y con la misma luz que en la pelea (`luces.ts`: lo que brilla alumbra
 * a los que lo miran y al suelo). Así se ven y se ajustan de uno en uno.
 *
 * Cada entrada lleva el color nuevo de R3 (`docs/combate-rumbo.md`) y cómo se hace con las piezas de
 * verdad (`golpeFx` de los movimientos, los de los héroes de `gente.ts`). Las que aún no existen
 * (el catálogo de efectos, R3c) van sin `make`: la lista de lo que falta.
 */
import { fightSprites, FEET_Y } from '../../art/heroes/hero';
import type { PixelBuffer } from '../../art/pixel';
import type { MoveId } from '../../core/movimientos';
import type { ClassId } from '../../core/party';
import type { Heading } from '../../core/model';
import type { Visor } from './escena';
import { foeFrame, foesOf, heroOf } from './gente';
import { golpeFx, invocarFx, rugidoFx, type Escena } from './jefe-vivo';
import { iluminar, lucesDe } from './luces';
import type { Lugar, MarchNow } from './marcha';
import { put, tinted, luzKey } from './pintar';
import { drawFxGlow, drawFxScene, furOf, type Fx } from './vfx';
import type { Spr } from './vfx-util';

/** Los siete colores de R3 (el de lo que hace el especial). */
export type ColorR3 = 'rojo' | 'naranja' | 'azul' | 'verde' | 'morado' | 'amarillo' | 'negro';
export const COLORES_R3: readonly ColorR3[] = [
  'rojo',
  'naranja',
  'azul',
  'verde',
  'morado',
  'amarillo',
  'negro',
];

/** Dónde están los dos de la galería (para colocar los efectos). */
export interface Puesto {
  heroe: Spr;
  enemigo: Spr;
  floor: number;
  /** 1: el enemigo a la derecha del héroe. */
  dir: number;
}

/** Una entrada: su id (su nombre en `campo.efectos`), su color, cuánto dura el bucle y cómo se hace. */
export interface EfectoGaleria {
  id: string;
  color: ColorR3;
  /** Segundos del bucle (lo que dura y un respiro). */
  dur: number;
  /** Quién lo hace: el héroe (de qué clase, para su muñeco) o el enemigo. */
  de: 'heroe' | 'enemigo';
  cls?: ClassId;
  /** Los efectos en el segundo `s` del bucle (sin esto: aún no existe). */
  make?: (p: Puesto, s: number) => Fx[];
}

/** Lo que va pasando (0–1) de un efecto que empieza en `t0` y dura `d`. */
const at = (s: number, t0: number, d: number) => (s - t0) / d;

/** Un movimiento de enemigo tal cual lo pinta la pelea (`golpeFx`), al héroe. */
const mov =
  (move: MoveId, name?: string) =>
  (p: Puesto, s: number): Fx[] => {
    const esc: Escena = { floor: p.floor, dir: -p.dir, heroes: [p.heroe], agua: false };
    return golpeFx(
      undefined,
      { at: 0, kind: 'habilidad', blows: [], move, ...(name ? { name } : {}), aim: [0] },
      s,
      p.enemigo,
      esc,
      7,
    );
  };

/** Lo que vuela del héroe al enemigo (flecha, orbe, luz) y el destello al llegar. */
const vuela =
  (what: 'flecha' | 'orbe' | 'luz', magia: boolean) =>
  (p: Puesto, s: number): Fx[] => {
    const y = p.floor - 15;
    const out: Fx[] = [];
    if (what === 'orbe') out.push({ k: 'charge', x: p.heroe.x + p.dir * 7, y, a: at(s, 0, 0.5) });
    out.push({
      k: 'bolt',
      what,
      x0: p.heroe.x + p.dir * 8,
      x1: p.enemigo.x - p.dir * 6,
      y,
      a: at(s, what === 'orbe' ? 0.45 : 0.1, 0.5),
    });
    out.push({
      k: 'impact',
      x: p.enemigo.x - p.dir * 4,
      y: p.floor - 14,
      a: at(s, what === 'orbe' ? 0.95 : 0.6, 0.3),
      big: what !== 'flecha',
      ...(magia ? { magia: true } : {}),
    });
    return out;
  };

/** La lista de la galería, por color. */
export const GALERIA: readonly EfectoGaleria[] = [
  // Rojo: golpe a uno, cuerpo a cuerpo.
  {
    id: 'tajo',
    color: 'rojo',
    dur: 1.4,
    de: 'heroe',
    cls: 'guerrero',
    make: (p, s) => [
      {
        k: 'slash',
        x: p.enemigo.x - p.dir * 6,
        y: p.floor - 14,
        dir: p.dir,
        a: at(s, 0.1, 0.35),
        big: false,
      },
      { k: 'impact', x: p.enemigo.x - p.dir * 4, y: p.floor - 14, a: at(s, 0.25, 0.2), big: false },
    ],
  },
  {
    id: 'golpe_fuerte',
    color: 'rojo',
    dur: 1.4,
    de: 'heroe',
    cls: 'guerrero',
    make: (p, s) => [
      {
        k: 'slash',
        x: p.enemigo.x - p.dir * 6,
        y: p.floor - 14,
        dir: p.dir,
        a: at(s, 0.1, 0.4),
        big: true,
      },
      { k: 'impact', x: p.enemigo.x - p.dir * 4, y: p.floor - 14, a: at(s, 0.28, 0.25), big: true },
      { k: 'dust', x: p.enemigo.x, y: p.floor, a: at(s, 0.3, 0.5), w: 9 },
    ],
  },
  { id: 'embestida', color: 'rojo', dur: 2, de: 'enemigo', make: mov('carga') },
  { id: 'dentellada', color: 'rojo', dur: 2, de: 'enemigo', make: mov('carga', 'dentellada') },
  { id: 'salto', color: 'rojo', dur: 2, de: 'enemigo' },
  { id: 'interponerse', color: 'rojo', dur: 2, de: 'heroe', cls: 'guerrero' },
  // Naranja: a uno, a distancia.
  {
    id: 'flecha',
    color: 'naranja',
    dur: 1.4,
    de: 'heroe',
    cls: 'explorador',
    make: vuela('flecha', false),
  },
  { id: 'orbe', color: 'naranja', dur: 1.8, de: 'heroe', cls: 'mago', make: vuela('orbe', true) },
  { id: 'conjuro', color: 'naranja', dur: 2, de: 'enemigo', make: mov('conjuro') },
  { id: 'desviar', color: 'naranja', dur: 2, de: 'heroe', cls: 'guerrero' },
  { id: 'al_vuelo', color: 'naranja', dur: 2, de: 'heroe', cls: 'picaro' },
  // Azul: a varios.
  {
    id: 'aliento_fuego',
    color: 'azul',
    dur: 2.4,
    de: 'enemigo',
    make: (p, s) => [
      {
        k: 'breath',
        kind: 'fuego',
        x: p.enemigo.x - p.dir * 10,
        y: p.floor - 18,
        tx: p.heroe.x,
        ty: p.floor - 8,
        floor: p.floor,
        a: at(s, 0.1, 1.6),
        seed: 3,
      },
    ],
  },
  {
    id: 'aliento_helado',
    color: 'azul',
    dur: 2.6,
    de: 'enemigo',
    make: (p, s) => [
      {
        k: 'breath',
        kind: 'hielo',
        x: p.enemigo.x - p.dir * 10,
        y: p.floor - 18,
        tx: p.heroe.x,
        ty: p.floor - 8,
        floor: p.floor,
        a: at(s, 0.1, 1.6),
        seed: 3,
      },
      ...mov('barrido', 'aliento_helado')(p, s),
    ],
  },
  { id: 'lamento', color: 'azul', dur: 2.4, de: 'enemigo', make: mov('barrido', 'lamento') },
  { id: 'ola', color: 'azul', dur: 2.2, de: 'enemigo', make: mov('barrido', 'ola') },
  { id: 'zarpazo', color: 'azul', dur: 1.6, de: 'enemigo', make: mov('barrido', 'zarpazo') },
  { id: 'granizo', color: 'azul', dur: 2.6, de: 'enemigo', make: mov('barrido', 'granizo') },
  { id: 'barrido', color: 'azul', dur: 1.8, de: 'enemigo', make: mov('barrido') },
  { id: 'muro', color: 'azul', dur: 2, de: 'heroe', cls: 'guerrero' },
  // Verde: daño que dura.
  { id: 'veneno', color: 'verde', dur: 3, de: 'enemigo', make: mov('veneno') },
  {
    id: 'brasas',
    color: 'verde',
    dur: 1.6,
    de: 'enemigo',
    make: (p, s) => [
      {
        k: 'brasas',
        x: p.heroe.x - 12,
        y: p.floor - 3,
        w: 30,
        h: 3,
        a: at(s, 0.05, 1.2),
        seed: 5,
        n: 18,
      },
    ],
  },
  { id: 'purificar', color: 'verde', dur: 2, de: 'heroe', cls: 'clerigo' },
  { id: 'desgarro', color: 'verde', dur: 2, de: 'heroe', cls: 'guerrero' },
  // Morado: inmoviliza.
  { id: 'agarre', color: 'morado', dur: 2.2, de: 'enemigo', make: mov('agarre') },
  {
    id: 'escarcha',
    color: 'morado',
    dur: 2.4,
    de: 'heroe',
    cls: 'mago',
    make: (p, s) => [
      { k: 'escarcha', x: p.heroe.x, feet: p.floor, a: at(s, 0.1, 2), seed: 9, spr: p.heroe },
    ],
  },
  { id: 'trampa', color: 'morado', dur: 2, de: 'heroe', cls: 'explorador' },
  { id: 'pisoton', color: 'morado', dur: 2, de: 'enemigo' },
  // Amarillo: hacia los suyos.
  {
    id: 'cura',
    color: 'amarillo',
    dur: 1.6,
    de: 'heroe',
    cls: 'clerigo',
    make: vuela('luz', true),
  },
  {
    id: 'barrera',
    color: 'amarillo',
    dur: 2,
    de: 'enemigo',
    make: (p, s) => {
      const out = mov('barrera')(p, s);
      // La muda de la piel con el color del enemigo (su pelo).
      return out.map((f) => (f.k === 'muda' ? { ...f, cols: furOf(p.enemigo.img) } : f));
    },
  },
  {
    id: 'invocar',
    color: 'amarillo',
    dur: 2.4,
    de: 'enemigo',
    make: (p, s) => invocarFx(p.enemigo.x + p.dir * 18, p.floor, s, true, false, 11),
  },
  { id: 'interrumpir', color: 'amarillo', dur: 2, de: 'heroe', cls: 'picaro' },
  // Negro: imparable.
  {
    id: 'furia',
    color: 'negro',
    dur: 2,
    de: 'enemigo',
    make: (p, s) => rugidoFx(p.enemigo, p.floor, -p.dir, s, 13),
  },
];

/** Cómo se ve la galería: el rumbo (su paisaje y su enemigo), la hora y si es en la gruta. */
export interface VistaGaleria {
  heading: Heading;
  hour: number;
  gruta?: boolean;
}

const TERRENO: Record<Heading, MarchNow['terrain']> = {
  bosque: 'bosque',
  sierra: 'monte',
  marismas: 'pantano',
  ruinas: 'ruina',
};

/** La escena de fondo: el rumbo a esa hora, sin gente (los dos de la galería van aparte). */
export function escenaDe(v: VistaGaleria): MarchNow {
  return {
    seed: `galeria-${v.heading}`,
    terrain: TERRENO[v.heading],
    crew: [],
    mode: 'wait',
    night: v.hour >= 20 || v.hour < 5.5,
    home: false,
    foe: 'bestia',
    wild: 0.6,
    hour: v.hour,
    weather: 'claro',
    heading: v.heading,
    rival: { heading: v.heading, idx: 0 },
    ...(v.gruta ? { lugar: 'gruta' as Lugar } : {}),
  };
}

/**
 * Pinta la galería en `s` segundos del bucle de `ef` (y `time`, el reloj de la escena: nubes,
 * agua, respirar). Devuelve el cuadro del visor.
 */
export function drawGaleria(
  visor: Visor,
  ef: EfectoGaleria,
  v: VistaGaleria,
  s: number,
  time: number,
): PixelBuffer {
  const m = escenaDe(v);
  const b = visor.frame(m, time, { hour: v.hour });
  const e = visor.e;
  const l = visor.luz(m, { hour: v.hour });
  const lk = luzKey(l);
  const floor = e.feet;
  const dir = 1;
  // El héroe, de la clase de la entrada (o un guerrero), en guardia.
  const cls = ef.cls ?? 'guerrero';
  const h = heroOf({
    id: `galeria-${cls}`,
    name: '',
    seed: `galeria-${cls}`,
    cls,
    sex: 'f',
    fate: 'ok',
  });
  const himg = tinted(fightSprites(h.look, h.marks).ready, l, lk);
  const hx = Math.round(e.w * 0.36);
  put(b, himg, hx, floor, 9, FEET_Y, false);
  const heroe: Spr = { img: himg, x: hx, feet: floor, fx: 9, fy: FEET_Y };
  // El enemigo del rumbo, de cara al héroe.
  const foe = foesOf({ ...m, mode: 'fight' })[0]!;
  const fimg = tinted(foeFrame(foe, 'idle', 0, time), l, lk);
  const fx = Math.round(e.w * 0.66);
  const fy = fimg.h - 1;
  put(b, fimg, fx, floor, foe.foot, fy, true);
  const enemigo: Spr = { img: fimg, x: fx, feet: floor, fx: foe.foot, fy, left: true };
  const fxs = ef.make ? ef.make({ heroe, enemigo, floor, dir }, s) : [];
  drawFxScene(b, fxs, l);
  iluminar(b, [heroe, enemigo], lucesDe(fxs), floor, l.night);
  drawFxGlow(b, fxs, l);
  return b;
}
