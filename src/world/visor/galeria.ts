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
import { giroDe, pegaMano, posturaDe, tiroDe, type ConMano } from '../enMano';
import { fightSprites, FEET_Y, HAND, type FightPose } from '../../art/heroes/hero';
import type { FoePose } from '../../art/foes';
import type { PixelBuffer } from '../../art/pixel';
import type { MoveId } from '../../core/movimientos';
import type { ClassId } from '../../core/party';
import type { Heading } from '../../core/model';
import { t } from '../../textos';
import { WEAPONS, type WeaponId } from '../weapons';
import { MANO_DE_CLASE } from '../armaMano';
import type { Visor } from './escena';
import { foeFrame, foesOf, heroOf, SWING } from './gente';
import { golpeFx, invocarFx, rugidoFx, type Escena } from './jefe-vivo';
import { iluminar, lucesDe } from './luces';
import { tintColor } from './luz';
import type { Lugar, MarchNow } from './marcha';
import { put, putRot, tinted, luzKey } from './pintar';
import { drawFxGlow, drawFxScene, drawFxSuelo, furOf, type Fx } from './vfx';
import type { ColorR3 } from './vfx-r3';
import type { Spr } from './vfx-util';

export type { ColorR3 } from './vfx-r3';
export const COLORES_R3: readonly ColorR3[] = [
  'rojo',
  'naranja',
  'azul',
  'verde',
  'morado',
  'amarillo',
  'negro',
];

/** Dónde están los de la galería (para colocar los efectos). */
export interface Puesto {
  heroe: Spr;
  enemigo: Spr;
  /** El de la segunda línea (o el aliado), si la entrada lo lleva. */
  segundo?: Spr;
  /** En las reacciones: todos los suyos en pie, otro enemigo y si lo que venía era magia. */
  grupo?: readonly Spr[];
  otro?: Spr;
  magia?: boolean;
  floor: number;
  /** 1: el enemigo a la derecha del héroe. */
  dir: number;
  /** El color de la firma que se ha elegido (para los cuatro momentos). */
  color: ColorR3;
}

/** Cómo va uno en ese instante: lo que se ha movido (px) y su postura. */
export interface Actor {
  dx?: number;
  dy?: number;
  pose?: FightPose;
  foe?: FoePose;
  /** Lo que lleva la postura del enemigo (0–1), para las que tienen fotogramas. */
  u?: number;
  /** El ángulo del arma (grados; sin esto, el de la postura). */
  giro?: number;
  /** Cuánto tensa el arco (0–1), con la flecha puesta. */
  tensa?: number;
  /** Sin el arma en la mano (la ha lanzado). */
  sinArma?: boolean;
  /** Desaparecido (el Parpadeo, el Escapista): no se le ve. */
  oculto?: boolean;
  /** Girado entero (grados, hacia delante): rueda o se tira al suelo; sin el arma en la mano. */
  vuelta?: number;
}

/** Lo que se mueven los de la galería en el segundo `s` (y el temblor de la escena, en px). */
export interface Actores {
  heroe?: Actor;
  enemigo?: Actor;
  segundo?: Actor;
  /** Los demás del grupo (el Cuerpo a tierra los agacha a todos). */
  grupo?: Actor;
  tiembla?: number;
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
  /** El arma del héroe (sin esto, la de su clase). */
  arma?: WeaponId;
  /** O un arma concreta (su modelo o legendaria), con su dibujo. */
  mano?: ConMano;
  /** De los cuatro momentos (valen para todos: con el color que se elija). */
  momento?: boolean;
  /** El de la segunda línea (o el aliado): su clase y dónde está (fracción del ancho). */
  segundo?: { cls: ClassId; x: number };
  /** Lo que se mueven en el segundo `s` del bucle. */
  actores?: (s: number) => Actores;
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

/** Entre dos instantes (`s` en [a, b)). */
const entre = (s: number, a: number, b: number) => s >= a && s < b;
/** De 0 a 1 entre `a` y `b` (sin pasarse). */
const tramo = (s: number, a: number, b: number) => Math.max(0, Math.min(1, (s - a) / (b - a)));
/** El pecho de uno (donde dan los golpes). */
const pecho = (x: Spr) => x.feet - 14;
/** La cabeza de uno (donde van el icono y las estrellas). */
const cabeza = (x: Spr) => x.feet - x.fy + 2;
/** El medio ancho de un enemigo (para su aro). */
const ancho = (x: Spr) => Math.max(8, Math.round(x.img.w / 2) + 2);

/** Lo que se acerca el enemigo para dar al héroe (de su sitio, 0.66, a pegado al héroe, 0.36). */
const PEGADO = -Math.round(320 * 0.3 - 34);

/**
 * Los cuatro momentos (valen para todos los especiales, con su color): el aviso, el golpe, el
 * parado y lo que deja. El enemigo lo lanza contra el héroe.
 */
const MOMENTOS: readonly EfectoGaleria[] = [
  {
    id: 'm_aviso',
    color: 'rojo',
    dur: 2.4,
    de: 'enemigo',
    momento: true,
    actores: (s) => ({
      enemigo: entre(s, 0.2, 1.6)
        ? { foe: 'windup', u: tramo(s, 0.2, 1.6), dx: 2 }
        : entre(s, 1.6, 2.1)
          ? { foe: 'strike', dx: Math.round(PEGADO * Math.min(1, (s - 1.55) / 0.08)) }
          : {},
      heroe: entre(s, 1.65, 1.8) ? { dx: -2 } : {},
      tiembla: entre(s, 1.65, 1.8) ? 2 : 0,
    }),
    make: (p, s) => [
      {
        k: 'firma',
        x: p.enemigo.x,
        floor: p.floor,
        rx: ancho(p.enemigo),
        color: p.color,
        a: at(s, 0.15, 1.5),
      },
      { k: 'firma', x: p.heroe.x, floor: p.floor, rx: 8, color: p.color, a: at(s, 0.5, 1.1) },
      { k: 'icono', x: p.enemigo.x, y: cabeza(p.enemigo) - 2, color: p.color, a: at(s, 0.15, 1.5) },
      {
        k: 'golpe',
        x: p.heroe.x + 7,
        y: pecho(p.heroe),
        color: p.color,
        a: at(s, 1.65, 0.45),
        seed: 3,
        lado: 1,
      },
    ],
  },
  {
    id: 'm_golpe',
    color: 'rojo',
    dur: 1.6,
    de: 'enemigo',
    momento: true,
    actores: (s) => ({
      enemigo: entre(s, 0.05, 0.3)
        ? { foe: 'windup', dx: 2 }
        : entre(s, 0.3, 0.8)
          ? { foe: 'strike', dx: Math.round(PEGADO * Math.min(1, (s - 0.25) / 0.07)) }
          : {},
      heroe: entre(s, 0.32, 0.5) ? { dx: -2 } : {},
      tiembla: entre(s, 0.32, 0.5) ? 2 : 0,
    }),
    make: (p, s) => [
      {
        k: 'golpe',
        x: p.heroe.x + 7,
        y: pecho(p.heroe),
        color: p.color,
        a: at(s, 0.32, 0.55),
        big: true,
        seed: 5,
        lado: 1,
      },
    ],
  },
  {
    id: 'm_parado',
    color: 'rojo',
    dur: 2.8,
    de: 'enemigo',
    momento: true,
    actores: (s) => ({
      enemigo: entre(s, 0.1, 0.8)
        ? { foe: 'windup', u: tramo(s, 0.1, 0.8), dx: 2 }
        : entre(s, 0.72, 0.8)
          ? { foe: 'strike', dx: Math.round(PEGADO * tramo(s, 0.72, 0.8)) }
          : entre(s, 0.8, 2.6)
            ? {
                foe: 'hurt',
                dx: PEGADO + 14 + Math.round((1 - (1 - tramo(s, 0.8, 1.1)) ** 2) * 12),
              }
            : {},
      heroe: entre(s, 0.7, 0.8)
        ? { pose: 'windup' }
        : entre(s, 0.8, 1.1)
          ? { pose: 'strike', dx: 3 }
          : {},
      tiembla: entre(s, 0.8, 1.0) ? 3 : 0,
    }),
    make: (p, s) => [
      {
        k: 'firma',
        x: p.enemigo.x,
        floor: p.floor,
        rx: ancho(p.enemigo),
        color: p.color,
        a: entre(s, 0.05, 0.8) ? at(s, 0.05, 1.5) : -1,
      },
      {
        k: 'icono',
        x: p.enemigo.x,
        y: cabeza(p.enemigo) - 2,
        color: p.color,
        a: entre(s, 0.05, 0.8) ? at(s, 0.05, 1.5) : -1,
      },
      {
        k: 'parado',
        x: p.heroe.x + 12,
        y: pecho(p.heroe),
        floor: p.floor,
        color: p.color,
        a: at(s, 0.8, 1.3),
        seed: 7,
        texto: t('ficha.combate.parado'),
      },
      ...(s >= 1.1
        ? [
            {
              k: 'estado' as const,
              estado: 'aturdido' as const,
              spr: p.enemigo,
              t: s - 1.1,
              seed: 2,
            },
          ]
        : []),
    ],
  },
  ...(['veneno', 'clavado', 'aturdido', 'sangrado'] as const).map((estado): EfectoGaleria => ({
    id: `m_${estado}`,
    color: 'rojo',
    dur: 3,
    de: 'enemigo',
    momento: true,
    make: (p, s) => [{ k: 'estado', estado, spr: p.heroe, t: s, seed: 4 }],
  })),
];

/** La lista de la galería: los cuatro momentos y después, por color. */
export const GALERIA: readonly EfectoGaleria[] = [
  ...MOMENTOS,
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
  {
    // Salta por encima de la primera línea y cae sobre el de atrás.
    id: 'salto',
    color: 'rojo',
    dur: 2.6,
    de: 'enemigo',
    segundo: { cls: 'mago', x: 0.16 },
    actores: (s) => {
      const vuelo = tramo(s, 0.9, 1.35);
      // Del sitio del enemigo (0.66) a delante del mago (0.16 + 34 px), en arco.
      const dx = -vuelo * (320 * 0.5 - 34);
      const dy = -Math.sin(vuelo * Math.PI) * 34;
      return {
        enemigo: entre(s, 0.15, 0.9)
          ? { foe: 'windup', u: tramo(s, 0.15, 0.9), dy: 1 }
          : entre(s, 0.9, 1.35)
            ? { foe: 'strike', dx, dy }
            : entre(s, 1.35, 2.3)
              ? { foe: entre(s, 1.35, 1.6) ? 'strike' : 'idle', dx }
              : {},
        segundo: entre(s, 1.35, 1.7) ? { dx: -3 } : {},
        tiembla: entre(s, 1.35, 1.55) ? 3 : 0,
      };
    },
    make: (p, s) => {
      const sg = p.segundo!;
      const x0 = 320 * 0.66;
      const x1 = sg.x + 34;
      const out: Fx[] = [
        { k: 'arco', x0, x1, floor: p.floor, h: 34, color: 'rojo', a: at(s, 0.15, 0.8) },
        { k: 'firma', x: sg.x, floor: p.floor, rx: 8, color: 'rojo', a: at(s, 0.15, 1.2) },
        { k: 'icono', x: x0, y: cabeza(p.enemigo) - 2, color: 'rojo', a: at(s, 0.15, 0.75) },
        { k: 'dust', x: x0, y: p.floor, a: at(s, 0.9, 0.5), w: 10 },
        { k: 'dust', x: x1, y: p.floor, a: at(s, 1.35, 0.6), w: 14 },
        {
          k: 'golpe',
          x: sg.x + 7,
          y: pecho(sg),
          color: 'rojo',
          a: at(s, 1.35, 0.5),
          big: true,
          seed: 9,
          lado: 1,
        },
      ];
      if (entre(s, 0.9, 1.45)) {
        // La estela: dónde estuvo en los últimos instantes.
        const pts: [number, number][] = [];
        for (let i = 6; i >= 1; i--) {
          const v = tramo(s - i * 0.03, 0.9, 1.35);
          pts.push([x0 - v * (x0 - x1), p.floor - 10 - Math.sin(v * Math.PI) * 34]);
        }
        out.push({ k: 'estela', pts, color: 'rojo' });
      }
      return out;
    },
  },
  {
    // El guerrero corre delante del aliado y para con el escudo; el enemigo rebota.
    id: 'interponerse',
    color: 'rojo',
    dur: 2.4,
    de: 'heroe',
    cls: 'guerrero',
    segundo: { cls: 'mago', x: 0.42 },
    actores: (s) => {
      const corre = tramo(s, 0.45, 0.7);
      return {
        heroe: {
          dx: -36 + corre * 72,
          ...(entre(s, 0.45, 0.7) ? { pose: 'thrust' as const } : {}),
          ...(entre(s, 0.85, 1.05) ? { pose: 'up' as const } : {}),
        },
        enemigo: entre(s, 0.1, 0.8)
          ? { foe: 'windup', u: tramo(s, 0.1, 0.8), dx: 2 }
          : entre(s, 0.78, 0.88)
            ? { foe: 'strike', dx: -Math.round(30 * tramo(s, 0.78, 0.85)) }
            : entre(s, 0.88, 1.6)
              ? { foe: 'hurt', dx: -30 + Math.round((1 - (1 - tramo(s, 0.88, 1.2)) ** 2) * 30) }
              : {},
        tiembla: entre(s, 0.85, 1.0) ? 2 : 0,
      };
    },
    make: (p, s) => {
      const sg = p.segundo!;
      const out: Fx[] = [
        { k: 'firma', x: sg.x, floor: p.floor, rx: 8, color: 'rojo', a: at(s, 0.1, 0.8) },
        {
          k: 'icono',
          x: p.enemigo.x,
          y: cabeza(p.enemigo) - 2,
          color: 'rojo',
          a: at(s, 0.1, 0.75),
        },
        {
          k: 'escudo',
          x: p.heroe.x + 7,
          y: pecho(p.heroe),
          dir: 1,
          color: 'rojo',
          a: at(s, 0.85, 0.4),
        },
        {
          k: 'golpe',
          x: p.heroe.x + 9,
          y: pecho(p.heroe),
          color: 'rojo',
          a: at(s, 0.85, 0.4),
          seed: 4,
          lado: 1,
        },
        { k: 'dust', x: p.heroe.x, y: p.floor, a: at(s, 0.7, 0.4), w: 8 },
      ];
      if (entre(s, 0.45, 0.8)) {
        const pts: [number, number][] = [];
        for (let i = 6; i >= 1; i--) pts.push([p.heroe.x - i * 4, p.floor - 8 - (i % 2)]);
        out.push({ k: 'estela', pts, color: 'rojo' });
      }
      return out;
    },
  },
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
  {
    // La flecha llega y el escudo la manda hacia arriba, girando.
    id: 'desviar',
    color: 'naranja',
    dur: 2,
    de: 'heroe',
    cls: 'guerrero',
    actores: (s) => ({
      heroe: entre(s, 0.45, 0.6)
        ? { pose: 'windup' }
        : entre(s, 0.6, 0.85)
          ? { pose: 'up', dx: 1 }
          : {},
      enemigo: entre(s, 0.0, 0.25)
        ? { foe: 'windup' }
        : entre(s, 0.25, 0.45)
          ? { foe: 'strike' }
          : {},
    }),
    make: (p, s) => [
      { k: 'icono', x: p.enemigo.x, y: cabeza(p.enemigo) - 2, color: 'naranja', a: at(s, 0, 0.3) },
      {
        k: 'bolt',
        what: 'flecha',
        x0: p.enemigo.x - 8,
        x1: p.heroe.x + 8,
        y: pecho(p.heroe),
        a: at(s, 0.25, 0.37),
      },
      {
        k: 'golpe',
        x: p.heroe.x + 9,
        y: pecho(p.heroe),
        color: 'naranja',
        a: at(s, 0.62, 0.35),
        seed: 6,
        lado: 1,
      },
      {
        k: 'escudo',
        x: p.heroe.x + 7,
        y: pecho(p.heroe),
        dir: 1,
        color: 'naranja',
        a: at(s, 0.62, 0.35),
      },
      { k: 'desviada', x: p.heroe.x + 9, y: pecho(p.heroe), dir: 1, a: at(s, 0.62, 0.8) },
    ],
  },
  {
    // La flecha se para en la mano, se carga de oro y vuelve.
    id: 'al_vuelo',
    color: 'naranja',
    dur: 2.4,
    de: 'heroe',
    cls: 'picaro',
    actores: (s) => ({
      heroe: entre(s, 0.55, 1.05)
        ? { pose: 'up' }
        : entre(s, 1.05, 1.2)
          ? { pose: 'windup' }
          : entre(s, 1.2, 1.45)
            ? { pose: 'thrust', dx: 2 }
            : {},
      enemigo: entre(s, 0.0, 0.2)
        ? { foe: 'windup' }
        : entre(s, 0.2, 0.4)
          ? { foe: 'strike' }
          : entre(s, 1.5, 1.9)
            ? { foe: 'hurt', dx: 3 }
            : {},
      tiembla: entre(s, 1.48, 1.6) ? 2 : 0,
    }),
    make: (p, s) => {
      const mano = p.heroe.x + 6;
      const y = pecho(p.heroe) - 3;
      return [
        { k: 'bolt', what: 'flecha', x0: p.enemigo.x - 8, x1: mano + 4, y, a: at(s, 0.2, 0.36) },
        { k: 'golpe', x: mano + 2, y, color: 'amarillo', a: at(s, 0.56, 0.3), seed: 2, lado: 1 },
        { k: 'charge', x: mano, y, a: at(s, 0.6, 0.55) },
        { k: 'bolt', what: 'luz', x0: mano, x1: p.enemigo.x - 6, y, a: at(s, 1.2, 0.28) },
        {
          k: 'golpe',
          x: p.enemigo.x - 4,
          y: pecho(p.enemigo),
          color: 'naranja',
          a: at(s, 1.48, 0.5),
          big: true,
          seed: 8,
        },
      ];
    },
  },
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
      { k: 'escarcha', x: p.heroe.x, feet: p.floor, a: at(s, 0.3, 2.1), seed: 7, spr: p.heroe },
    ],
  },
  {
    id: 'lamento',
    color: 'azul',
    dur: 2.4,
    de: 'enemigo',
    make: (p, s) => [
      ...mov('barrido', 'lamento')(p, s),
      {
        k: 'escarcha',
        x: p.heroe.x,
        feet: p.floor,
        a: at(s, 0.35, 1.8),
        seed: 7,
        spr: p.heroe,
        tono: 'violeta',
      },
    ],
  },
  { id: 'ola', color: 'azul', dur: 2.2, de: 'enemigo', make: mov('barrido', 'ola') },
  { id: 'zarpazo', color: 'azul', dur: 1.6, de: 'enemigo', make: mov('barrido', 'zarpazo') },
  {
    id: 'granizo',
    color: 'azul',
    dur: 2.6,
    de: 'enemigo',
    make: (p, s) => [
      {
        k: 'granizo',
        x0: p.heroe.x - 10,
        x1: p.heroe.x + 10,
        floor: p.floor,
        a: at(s, -0.05, 2.2),
        seed: 7,
      },
    ],
  },
  {
    id: 'lluvia_ceniza',
    color: 'azul',
    dur: 4.6,
    de: 'enemigo',
    make: mov('barrido', 'lluvia_ceniza'),
  },
  { id: 'barrido', color: 'azul', dur: 1.8, de: 'enemigo', make: mov('barrido') },
  {
    // La bola de fuego del mago (R3c, paso 3): maciza, cruza y revienta en ceniza y brasas.
    id: 'bola_fuego',
    color: 'azul',
    dur: 2,
    de: 'heroe',
    cls: 'mago',
    actores: (s) => ({
      heroe: entre(s, 0, 0.6) ? { pose: 'up' } : entre(s, 0.6, 0.9) ? { pose: 'strike' } : {},
      enemigo: entre(s, 1, 1.5) ? { foe: 'hurt', dx: 6 } : {},
      tiembla: entre(s, 1, 1.2) ? 3 : 0,
    }),
    make: (p, s) => {
      const u = tramo(s, 0.65, 1);
      const x = p.heroe.x + 10 + (p.enemigo.x - 16 - p.heroe.x) * u;
      const y = pecho(p.heroe) - 4 - Math.sin(u * Math.PI) * 6;
      const out: Fx[] = [];
      if (s < 0.65)
        out.push({
          k: 'bola',
          x: p.heroe.x + 1,
          y: cabeza(p.heroe) - 12,
          r: 0.5 + (s / 0.65) * 3,
          t: s,
          dir: 0,
        });
      else if (s < 1) out.push({ k: 'bola', x, y, r: 3.5, t: s, dir: 1 });
      out.push(
        {
          k: 'golpe',
          x: p.enemigo.x - 4,
          y: pecho(p.enemigo),
          color: 'naranja',
          a: at(s, 1, 0.5),
          big: true,
          seed: 2,
        },
        { k: 'ceniza', x: p.enemigo.x, floor: p.floor, w: 30, a: at(s, 1, 0.9), seed: 4 },
      );
      return out;
    },
  },
  {
    // Un muro de escudos delante del grupo; la ola de frío rompe contra él.
    id: 'muro',
    color: 'azul',
    dur: 2.8,
    de: 'heroe',
    cls: 'guerrero',
    segundo: { cls: 'mago', x: 0.22 },
    actores: (s) => ({
      heroe: entre(s, 0.1, 0.3) ? { pose: 'windup' } : entre(s, 0.3, 2.3) ? { pose: 'up' } : {},
      enemigo: entre(s, 0.4, 0.8) ? { foe: 'windup' } : entre(s, 0.8, 1.9) ? { foe: 'strike' } : {},
      tiembla: entre(s, 1.05, 1.2) ? 1 : 0,
    }),
    make: (p, s) => {
      const x = p.heroe.x + 13;
      return [
        {
          k: 'firma',
          x: p.enemigo.x,
          floor: p.floor,
          rx: ancho(p.enemigo),
          color: 'azul',
          a: at(s, 0.3, 0.6),
        },
        {
          k: 'muro',
          x,
          floor: p.floor,
          h: 28,
          a: at(s, 0.25, 2.3),
          golpe: at(s, 1.05, 0.9),
          seed: 3,
        },
        {
          k: 'breath',
          kind: 'hielo',
          x: p.enemigo.x - 10,
          y: p.floor - 18,
          tx: x + 2,
          ty: p.floor - 10,
          floor: p.floor,
          a: at(s, 0.8, 1.1),
          seed: 3,
        },
      ];
    },
  },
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
  {
    // La nube tóxica del mago (R3c, paso 3): se posa sobre la zona, densa, y se queda un rato.
    id: 'nube_toxica',
    color: 'verde',
    dur: 2.6,
    de: 'heroe',
    cls: 'mago',
    actores: (s) => ({
      heroe: entre(s, 0, 0.3) ? { pose: 'strike' } : {},
      enemigo: entre(s, 0.4, 2) ? { foe: 'hurt' } : {},
    }),
    make: (p, s) => [
      {
        k: 'nube',
        x: p.enemigo.x + 6,
        floor: p.floor,
        w: 56,
        h: 20,
        a: at(s, 0.2, 2.2),
        t: s,
        seed: 6,
      },
      {
        k: 'veneno',
        x: p.enemigo.x,
        top: cabeza(p.enemigo),
        feet: p.floor,
        a: at(s, 0.05, 1.1),
        seed: 3,
      },
      ...(s > 0.5
        ? [{ k: 'estado' as const, estado: 'veneno' as const, spr: p.enemigo, t: s, seed: 4 }]
        : []),
    ],
  },
  {
    // Una columna de luz cae sobre el envenenado; las burbujas se vuelven blancas y revientan.
    id: 'purificar',
    color: 'verde',
    dur: 2.8,
    de: 'heroe',
    cls: 'clerigo',
    segundo: { cls: 'guerrero', x: 0.2 },
    actores: (s) => ({ heroe: entre(s, 0.5, 1.4) ? { pose: 'up' } : {} }),
    make: (p, s) => {
      const sg = p.segundo!;
      const out: Fx[] = [
        {
          k: 'columna',
          x: sg.x,
          floor: p.floor,
          top: cabeza(sg) - 40,
          a: at(s, 0.7, 1.1),
          seed: 5,
        },
        { k: 'charge', x: p.heroe.x, y: cabeza(p.heroe) - 2, a: at(s, 0.4, 0.5) },
        {
          k: 'golpe',
          x: sg.x,
          y: cabeza(sg) - 3,
          color: 'amarillo',
          a: at(s, 1.05, 0.45),
          seed: 6,
        },
      ];
      if (s < 1.05) out.push({ k: 'estado', estado: 'veneno', spr: sg, t: s, seed: 3 });
      return out;
    },
  },
  {
    // Tres tajos rojos con la punta blanca; después, gotas y sus cifras pequeñas.
    id: 'desgarro',
    color: 'verde',
    dur: 3,
    de: 'heroe',
    cls: 'guerrero',
    actores: (s) => ({
      heroe: entre(s, 0.05, 0.2)
        ? { pose: 'windup', dx: 56 }
        : entre(s, 0.2, 0.5)
          ? { pose: 'strike', dx: 62 }
          : { dx: 56 },
      enemigo: entre(s, 0.25, 0.5) ? { foe: 'hurt', dx: 2 } : {},
      tiembla: entre(s, 0.25, 0.35) ? 1 : 0,
    }),
    make: (p, s) => [
      { k: 'claw', x: p.enemigo.x - 4, y: pecho(p.enemigo), dir: -1, a: at(s, 0.22, 0.35) },
      {
        k: 'golpe',
        x: p.enemigo.x - 4,
        y: pecho(p.enemigo),
        color: 'verde',
        a: at(s, 0.25, 0.4),
        seed: 1,
      },
      ...(s >= 0.5
        ? [
            {
              k: 'estado' as const,
              estado: 'sangrado' as const,
              spr: p.enemigo,
              t: s - 0.5,
              seed: 8,
              cifra: 2,
            },
          ]
        : []),
    ],
  },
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
  {
    // El cepo entre las líneas, con su brillo; el enemigo lo pisa y se queda.
    id: 'trampa',
    color: 'morado',
    dur: 3,
    de: 'heroe',
    cls: 'explorador',
    actores: (s) => {
      const anda = tramo(s, 0.4, 1.2);
      const pego = entre(s, 1.2, 2.8);
      return {
        enemigo: {
          dx: -anda * 34 + (pego ? (Math.floor(s * 20) % 2 ? 1 : -1) : 0),
          ...(entre(s, 0.4, 1.2)
            ? { foe: (Math.floor(s * 8) % 2 ? 'walk1' : 'walk2') as FoePose }
            : {}),
          ...(pego ? { foe: 'hurt' as const } : {}),
        },
        tiembla: entre(s, 1.2, 1.35) ? 2 : 0,
      };
    },
    make: (p, s) => {
      const x = Math.round(320 * 0.66 - 34 - 2);
      return [
        { k: 'cepo', x, floor: p.floor, cierra: s >= 1.2 ? (s - 1.2) / 1 : -1, t: s },
        { k: 'golpe', x, y: p.floor - 4, color: 'morado', a: at(s, 1.2, 0.5), big: true, seed: 2 },
        ...(s >= 1.3
          ? [
              {
                k: 'estado' as const,
                estado: 'clavado' as const,
                spr: p.enemigo,
                t: s - 1.3,
                seed: 1,
              },
            ]
          : []),
      ];
    },
  },
  {
    // Levanta el pie; un destello y una onda morada que corre por el suelo hasta los héroes.
    id: 'pisoton',
    color: 'morado',
    dur: 2.8,
    de: 'enemigo',
    segundo: { cls: 'mago', x: 0.2 },
    actores: (s) => ({
      enemigo: entre(s, 0.1, 0.7)
        ? { foe: 'windup', u: tramo(s, 0.1, 0.7), dy: -Math.round(tramo(s, 0.3, 0.7) * 3) }
        : entre(s, 0.7, 1.0)
          ? { foe: 'strike' }
          : {},
      tiembla: entre(s, 0.7, 0.95) ? 3 : 0,
    }),
    make: (p, s) => {
      const len = p.enemigo.x - (p.segundo?.x ?? p.heroe.x) + 6;
      // Cuándo llega la onda a cada uno.
      const llega = (x: Spr) => 0.7 + ((p.enemigo.x - x.x) / len) * 0.8;
      const out: Fx[] = [
        {
          k: 'firma',
          x: p.enemigo.x,
          floor: p.floor,
          rx: ancho(p.enemigo),
          color: 'morado',
          a: at(s, 0.1, 0.6),
        },
        {
          k: 'icono',
          x: p.enemigo.x,
          y: cabeza(p.enemigo) - 2,
          color: 'morado',
          a: at(s, 0.1, 0.6),
        },
        {
          k: 'golpe',
          x: p.enemigo.x - 4,
          y: p.floor - 3,
          color: 'morado',
          a: at(s, 0.7, 0.4),
          big: true,
          seed: 5,
        },
        { k: 'onda', x: p.enemigo.x, floor: p.floor, dir: -1, len, a: at(s, 0.7, 0.8), seed: 4 },
      ];
      for (const x of [p.heroe, p.segundo!]) {
        out.push({
          k: 'golpe',
          x: x.x,
          y: p.floor - 2,
          color: 'morado',
          a: at(s, llega(x), 0.35),
          seed: 3,
        });
        if (s >= llega(x))
          out.push({ k: 'estado', estado: 'clavado', spr: x, t: s - llega(x), seed: 2 });
      }
      return out;
    },
  },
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
  {
    // Runas amarillas bajo el que conjura; el cuchillo del pícaro las rompe en trozos de oro.
    id: 'interrumpir',
    color: 'amarillo',
    dur: 2.8,
    de: 'heroe',
    cls: 'picaro',
    actores: (s) => ({
      heroe: entre(s, 0.8, 0.95)
        ? { pose: 'windup' }
        : entre(s, 0.95, 1.2)
          ? { pose: 'thrust', dx: 2 }
          : {},
      enemigo: entre(s, 0.1, 1.25)
        ? { foe: 'windup', u: tramo(s, 0.1, 1.25) }
        : entre(s, 1.25, 2.4)
          ? { foe: 'hurt', dx: 4 }
          : {},
      tiembla: entre(s, 1.25, 1.4) ? 2 : 0,
    }),
    make: (p, s) => [
      {
        k: 'circulo',
        x: p.enemigo.x,
        floor: p.floor,
        r: ancho(p.enemigo) + 4,
        color: 'amarillo',
        a: entre(s, 0.1, 1.25) ? at(s, 0.1, 1.6) : -1,
        t: s,
      },
      {
        k: 'icono',
        x: p.enemigo.x,
        y: cabeza(p.enemigo) - 2,
        color: 'amarillo',
        a: entre(s, 0.1, 1.25) ? at(s, 0.1, 1.6) : -1,
      },
      { k: 'daga', x0: p.heroe.x + 8, x1: p.enemigo.x - 4, y: pecho(p.heroe), a: at(s, 0.95, 0.3) },
      {
        k: 'parado',
        x: p.enemigo.x - 2,
        y: pecho(p.enemigo),
        floor: p.floor,
        color: 'amarillo',
        a: at(s, 1.25, 1.1),
        seed: 3,
      },
      ...(s >= 1.5
        ? [
            {
              k: 'estado' as const,
              estado: 'aturdido' as const,
              spr: p.enemigo,
              t: s - 1.5,
              seed: 2,
            },
          ]
        : []),
    ],
  },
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
  /** El color de la firma para los cuatro momentos (sin él: el de la entrada). */
  color?: ColorR3;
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

/** Un héroe de la galería (de su clase, siempre el mismo). */
export const heroeDe = (cls: ClassId) =>
  heroOf({ id: `galeria-${cls}`, name: '', seed: `galeria-${cls}`, cls, sex: 'f', fate: 'ok' });

/** Pega un héroe con su arma en la mano (como en la pelea) y devuelve dónde está. */
export function pegaHeroe(
  b: PixelBuffer,
  cls: ClassId,
  x: number,
  floor: number,
  a: Actor,
  l: ReturnType<Visor['luz']>,
  arma?: WeaponId,
  mano?: ConMano,
): Spr {
  const wid = arma ?? MANO_DE_CLASE[cls] ?? 'espada';
  const pose = posturaDe(wid, a.pose ?? 'ready');
  const h = heroeDe(cls);
  const img = tinted(fightSprites(h.look, h.enMano)[pose], l, luzKey(l));
  put(b, img, x, floor, 9, FEET_Y, false);
  if (!a.sinArma && mano)
    pegaMano(
      b,
      mano,
      x + (HAND[pose].x - 9),
      floor - FEET_Y + HAND[pose].y,
      a.giro ?? giroDe(wid, pose, SWING),
      false,
      (c) => tintColor(c, l),
      tiroDe(img, a.tensa),
    );
  else if (!a.sinArma) {
    const wp = WEAPONS[wid];
    const hd = HAND[pose];
    putRot(
      b,
      wp.img,
      x + (hd.x - 9),
      floor - FEET_Y + hd.y,
      wp.px,
      wp.py,
      a.giro ?? giroDe(wid, pose, SWING),
      false,
      (c) => tintColor(c, l),
    );
  }
  return { img, x, feet: floor, fx: 9, fy: FEET_Y };
}

/** Mueve el cuadro entero `dx`, `dy` (el temblor de un golpe fuerte), repitiendo el borde. */
export function sacude(b: PixelBuffer, dx: number, dy: number): void {
  if (!dx && !dy) return;
  const src = b.data.slice();
  for (let y = 0; y < b.h; y++) {
    const sy = Math.max(0, Math.min(b.h - 1, y - dy));
    for (let x = 0; x < b.w; x++) {
      const sx = Math.max(0, Math.min(b.w - 1, x - dx));
      b.data[y * b.w + x] = src[sy * b.w + sx]!;
    }
  }
}

/**
 * Pinta la galería en `s` segundos del bucle de `ef` (y `time`, el reloj de la escena: nubes,
 * agua, respirar). Devuelve el cuadro del visor.
 *
 * El orden es el de la pelea: lo del suelo (aros, runas, el cepo), la gente, lo que va con la
 * escena, la luz y lo que brilla; y al final el temblor.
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
  const act = ef.actores?.(s) ?? {};
  const ha = act.heroe ?? {};
  const ea = act.enemigo ?? {};
  const sa = act.segundo ?? {};
  // Dónde va cada uno (antes de pegarlos: lo del suelo va debajo).
  const cls = ef.cls ?? 'guerrero';
  const hx = Math.round(e.w * 0.36 + (ha.dx ?? 0));
  const hf = Math.round(floor + (ha.dy ?? 0));
  const foe = foesOf({ ...m, mode: 'fight' })[0]!;
  const fimg = tinted(foeFrame(foe, ea.foe ?? 'idle', ea.u ?? 0, time), l, lk);
  const fx = Math.round(e.w * 0.66 + (ea.dx ?? 0));
  const ff = Math.round(floor + (ea.dy ?? 0));
  const fy = fimg.h - 1;
  const enemigo: Spr = { img: fimg, x: fx, feet: ff, fx: foe.foot, fy, left: true };
  const h0 = heroeDe(cls);
  const himg0 = tinted(fightSprites(h0.look, h0.enMano)[ha.pose ?? 'ready'], l, lk);
  const heroe: Spr = { img: himg0, x: hx, feet: hf, fx: 9, fy: FEET_Y };
  let segundo: Spr | undefined;
  if (ef.segundo) {
    const h2 = heroeDe(ef.segundo.cls);
    const img = tinted(fightSprites(h2.look, h2.enMano)[sa.pose ?? 'ready'], l, lk);
    const x = Math.round(e.w * ef.segundo.x + (sa.dx ?? 0));
    segundo = { img, x, feet: Math.round(floor + (sa.dy ?? 0)), fx: 9, fy: FEET_Y };
  }
  const p: Puesto = {
    heroe,
    enemigo,
    ...(segundo ? { segundo } : {}),
    floor,
    dir,
    color: v.color ?? ef.color,
  };
  const fxs = ef.make ? ef.make(p, s) : [];
  drawFxSuelo(b, fxs, l);
  // De atrás adelante: el de la segunda línea, el enemigo y el héroe.
  if (segundo && ef.segundo) pegaHeroe(b, ef.segundo.cls, segundo.x, segundo.feet, sa, l);
  put(b, fimg, fx, ff, foe.foot, fy, true);
  pegaHeroe(b, cls, hx, hf, ha, l, ef.arma, ef.mano);
  drawFxScene(b, fxs, l);
  iluminar(b, segundo ? [heroe, enemigo, segundo] : [heroe, enemigo], lucesDe(fxs), floor, l.night);
  drawFxGlow(b, fxs, l);
  const k = act.tiembla ?? 0;
  if (k > 0)
    sacude(b, Math.round(Math.sin(time * 90) * k), Math.round(Math.cos(time * 70) * k * 0.5));
  return b;
}
