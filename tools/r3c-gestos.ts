// R3c, paso 3 (propuesta): el gesto y el efecto propio de cada especial de héroe del pool
// (`tools/r3-pool.html`), pintados con el visor de verdad (los muñecos del juego, sus posturas y
// sus armas; la luz de `luces.ts`). No entra en el juego: saca una animación por especial para la
// página de aprobación (`tools/r3c-gestos.html`).
// `node tools/textos/esbuild.mjs tools/r3c-gestos.ts gestos <carpeta> [ids,…] [hora]`
// deja en la carpeta los fotogramas (`<id>/0000.png…`) y `gestos.json` (lo que dice cada carta).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { PixelBuffer } from '../src/art/pixel';
import type { ClassId } from '../src/core/party';
import { ESCRITORIO } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import {
  drawGaleria,
  type Actor,
  type Actores,
  type ColorR3,
  type EfectoGaleria,
  type Puesto,
} from '../src/world/visor/galeria';
import type { Fx } from '../src/world/visor/vfx';
import type { Spr } from '../src/world/visor/vfx-util';
import type { WeaponId } from '../src/world/weapons';
import { png } from './visor-png';

/** Lo que dura el aviso (s de verdad; regla 6: entre 1,5 y 3). */
const AVISO = { rapido: 1.5, medio: 2.2, lento: 3 } as const;
type Aviso = keyof typeof AVISO;

/** Lo que dice la carta de cada especial. */
interface Carta {
  id: string;
  nombre: string;
  cls: ClassId;
  color: ColorR3;
  aviso: Aviso;
  /** El arma con que se ve (la del pool; si no hay dibujo, la más cercana). */
  arma: WeaponId;
  armaNota?: string;
  gesto: string;
  efecto: string;
  /** Otro héroe en la escena (el aliado, para los que van a los suyos). */
  segundo?: { cls: ClassId; x: number };
  /** Lo que se mueven en la acción (`u`: segundos desde que acaba el aviso). */
  accion: (u: number) => Actores;
  /** Los efectos de la acción (`u`, igual). */
  fx: (p: Puesto, u: number) => Fx[];
  /** La postura y el arma mientras avisa (sin esto, agachado con el arma atrás). */
  carga?: (k: number) => Actor;
  /** Lo que se ve mientras avisa, además de la firma y el icono. */
  cargaFx?: (p: Puesto, k: number, s: number) => Fx[];
  /** Lo que dura la acción (s; sin esto, 1,2). */
  dura?: number;
}

const W = ESCRITORIO.w;
/** Lo que avanza un héroe hasta pegar al enemigo (de 0.36 a pegado al lobo). */
const PEGA = Math.round(W * 0.3 - 34);
const at = (s: number, t0: number, d: number) => (s - t0) / d;
const entre = (s: number, a: number, b: number) => s >= a && s < b;
const tramo = (s: number, a: number, b: number) => Math.max(0, Math.min(1, (s - a) / (b - a)));
const suave = (k: number) => 1 - (1 - k) ** 2;
const pecho = (x: Spr) => x.feet - 14;
const cabeza = (x: Spr) => x.feet - x.fy + 2;
const ancho = (x: Spr) => Math.max(8, Math.round(x.img.w / 2) + 2);
/** El enemigo, tocado: retrocede `d` px y vuelve. */
const tocado = (u: number, t0: number, d = 8, dura = 0.5): Actor | undefined =>
  entre(u, t0, t0 + dura)
    ? { foe: 'hurt', dx: Math.round(d * (1 - tramo(u, t0, t0 + dura)) ** 0.5) }
    : undefined;
/** Ir y volver: de 0 a `d` entre `a` y `b`, quieto, y de vuelta entre `c` y `e`. */
const vaYVuelve = (u: number, a: number, b: number, c: number, e: number, d: number) =>
  u < b ? d * suave(tramo(u, a, b)) : d * (1 - suave(tramo(u, c, e)));
/** Una estela detrás de quien corre: `x(t)` y `y(t)` en los instantes de antes. */
const rastro = (u: number, x: (t: number) => number, y: (t: number) => number) => {
  const pts: [number, number][] = [];
  for (let i = 6; i >= 1; i--) pts.push([x(u - i * 0.025), y(u - i * 0.025)]);
  return pts;
};

const CARTAS: Carta[] = [
  // ---------------- Guerrero ----------------
  {
    id: 'escudazo',
    nombre: 'Embestida (antes Escudazo)',
    cls: 'guerrero',
    color: 'rojo',
    aviso: 'rapido',
    arma: 'escudo',
    gesto:
      'Se agacha tras el escudo y arranca: carrera corta con estela roja, el escudo por delante, y vuelve a su sitio.',
    efecto:
      'Golpe rojo con destello del escudo; el enemigo sale despedido un paso y le giran las estrellas.',
    carga: () => ({ pose: 'windup', dy: 1, giro: 0 }),
    accion: (u) => ({
      heroe: {
        dx: vaYVuelve(u, 0, 0.18, 0.7, 0.95, PEGA),
        pose: entre(u, 0, 0.35) ? 'thrust' : 'ready',
        giro: 0,
      },
      enemigo: entre(u, 0.18, 1.2)
        ? { foe: 'hurt', dx: Math.round(10 * suave(tramo(u, 0.18, 0.35))) }
        : {},
      tiembla: entre(u, 0.18, 0.32) ? 2 : 0,
    }),
    fx: (p, u) => [
      ...(entre(u, 0, 0.22)
        ? [
            {
              k: 'estela' as const,
              pts: rastro(
                u,
                (t) => 115 + PEGA * suave(tramo(t, 0, 0.18)),
                () => p.floor - 8,
              ),
              color: 'rojo' as const,
            },
          ]
        : []),
      {
        k: 'escudo',
        x: p.heroe.x + 8,
        y: pecho(p.heroe),
        dir: 1,
        color: 'rojo',
        a: at(u, 0.18, 0.3),
      },
      {
        k: 'golpe',
        x: p.heroe.x + 10,
        y: pecho(p.heroe),
        color: 'rojo',
        a: at(u, 0.18, 0.45),
        big: true,
        seed: 3,
      },
      { k: 'dust', x: p.heroe.x, y: p.floor, a: at(u, 0.16, 0.4), w: 8 },
      ...(u > 0.35
        ? [{ k: 'estado' as const, estado: 'aturdido' as const, spr: p.enemigo, t: u, seed: 1 }]
        : []),
    ],
  },
  {
    id: 'golpe_brutal',
    nombre: 'Golpe brutal',
    cls: 'guerrero',
    color: 'rojo',
    aviso: 'lento',
    arma: 'hacha',
    armaNota: 'arma pesada: el hacha',
    gesto:
      'Levanta el hacha muy alto y la sostiene mientras tiembla y se le juntan chispas en el filo; da un paso largo y la deja caer.',
    efecto: 'Tajo grande hacia abajo, golpe rojo grande, polvo y temblor fuerte de la escena.',
    carga: (k) => ({ pose: 'up', dx: Math.round(Math.sin(k * 80) * (k > 0.6 ? 1 : 0)) }),
    cargaFx: (p, k) => [
      { k: 'charge', x: p.heroe.x + 1, y: cabeza(p.heroe) - 10, a: k < 0.2 ? -1 : (k - 0.2) / 0.8 },
    ],
    accion: (u) => ({
      heroe: {
        dx: vaYVuelve(u, 0, 0.15, 0.75, 1.0, PEGA),
        pose: entre(u, 0, 0.12) ? 'up' : entre(u, 0.12, 0.5) ? 'strike' : 'ready',
      },
      enemigo: tocado(u, 0.15, 10, 0.6) ?? {},
      tiembla: entre(u, 0.15, 0.4) ? 3 : 0,
    }),
    fx: (p, u) => [
      {
        k: 'slash',
        x: p.enemigo.x - 8,
        y: p.floor - 16,
        dir: 1,
        a: at(u, 0.1, 0.3),
        big: true,
      },
      {
        k: 'golpe',
        x: p.enemigo.x - 8,
        y: pecho(p.enemigo),
        color: 'rojo',
        a: at(u, 0.15, 0.55),
        big: true,
        seed: 5,
      },
      { k: 'dust', x: p.enemigo.x - 6, y: p.floor, a: at(u, 0.15, 0.6), w: 16 },
    ],
  },
  {
    id: 'tajo',
    nombre: 'Tajo amplio',
    cls: 'guerrero',
    color: 'azul',
    aviso: 'medio',
    arma: 'espada',
    armaNota: 'espada o hacha',
    gesto: 'Echa la espada atrás, avanza y barre en horizontal toda la primera línea.',
    efecto:
      'Un arco de estela azul más ancho que el tajo de siempre, y golpe azul en cada uno de los de delante.',
    accion: (u) => ({
      heroe: {
        dx: vaYVuelve(u, 0, 0.15, 0.7, 0.95, PEGA - 6),
        pose: entre(u, 0.1, 0.4) ? 'strike' : entre(u, 0, 0.1) ? 'windup' : 'ready',
      },
      enemigo: tocado(u, 0.2) ?? {},
    }),
    fx: (p, u) => [
      {
        k: 'estela',
        pts:
          u > 0.12 && u < 0.4
            ? Array.from({ length: 9 }, (_, i) => {
                const an = -1.2 + (i / 8) * 2.4 * tramo(u, 0.12, 0.25);
                return [p.heroe.x + 8 + Math.cos(an) * 18, pecho(p.heroe) + Math.sin(an) * 10] as [
                  number,
                  number,
                ];
              })
            : [],
        color: 'azul',
      },
      { k: 'slash', x: p.heroe.x + 12, y: pecho(p.heroe), dir: 1, a: at(u, 0.12, 0.3), big: true },
      {
        k: 'golpe',
        x: p.enemigo.x - 8,
        y: pecho(p.enemigo),
        color: 'azul',
        a: at(u, 0.2, 0.45),
        seed: 2,
      },
    ],
  },
  {
    id: 'desgarro',
    nombre: 'Desgarro',
    cls: 'guerrero',
    color: 'verde',
    aviso: 'medio',
    arma: 'hacha',
    gesto: 'Pegado al enemigo, tres hachazos seguidos, cada uno de un lado.',
    efecto:
      'Tres tajos rojos cruzados con punta blanca; después sangra (gotas por el costado y sus cifras).',
    dura: 2,
    accion: (u) => {
      const k = Math.floor(tramo(u, 0.15, 0.75) * 6);
      return {
        heroe: {
          dx: vaYVuelve(u, 0, 0.15, 1.4, 1.7, PEGA),
          pose: u < 0.15 || u > 0.75 ? 'ready' : k % 2 ? 'windup' : 'strike',
        },
        enemigo: entre(u, 0.2, 0.85) ? { foe: 'hurt', dx: (k % 2) * 2 } : {},
        tiembla: entre(u, 0.2, 0.75) && k % 2 === 0 ? 1 : 0,
      };
    },
    fx: (p, u) => [
      ...[0.2, 0.4, 0.6].map((t, i): Fx => ({
        k: 'slash',
        x: p.enemigo.x - 8,
        y: pecho(p.enemigo) - 2 + i * 2,
        dir: i % 2 ? -1 : 1,
        a: at(u, t, 0.2),
        big: false,
      })),
      { k: 'claw', x: p.enemigo.x - 4, y: pecho(p.enemigo), dir: -1, a: at(u, 0.6, 0.4) },
      ...(u > 0.8
        ? [
            {
              k: 'estado' as const,
              estado: 'sangrado' as const,
              spr: p.enemigo,
              t: u - 0.8,
              seed: 3,
              cifra: 2,
            },
          ]
        : []),
    ],
  },
  {
    id: 'provocar',
    nombre: 'Provocar',
    cls: 'guerrero',
    color: 'amarillo',
    aviso: 'rapido',
    arma: 'escudo',
    gesto: 'Golpea el escudo dos veces con el puño en alto (la postura de levantar) y se planta.',
    efecto:
      'Dos aros amarillos que salen del escudo y cruzan hasta los enemigos; sobre el enemigo, un «!» que le gira hacia él. Mientras dura, un aro amarillo a sus pies.',
    accion: (u) => ({
      heroe: {
        pose: entre(u, 0, 0.12) || entre(u, 0.3, 0.42) ? 'up' : 'ready',
        giro: 0,
      },
      tiembla: entre(u, 0.12, 0.2) || entre(u, 0.42, 0.5) ? 1 : 0,
    }),
    fx: (p, u) => [
      {
        k: 'golpe',
        x: p.heroe.x + 7,
        y: pecho(p.heroe) - 2,
        color: 'amarillo',
        a: at(u, 0.12, 0.35),
        seed: 1,
        lado: 1,
      },
      {
        k: 'golpe',
        x: p.heroe.x + 7,
        y: pecho(p.heroe) - 2,
        color: 'amarillo',
        a: at(u, 0.42, 0.35),
        seed: 2,
        lado: 1,
      },
      {
        k: 'onda',
        x: p.heroe.x + 8,
        floor: p.floor,
        dir: 1,
        len: p.enemigo.x - p.heroe.x,
        a: at(u, 0.15, 0.6),
        seed: 2,
      },
      {
        k: 'icono',
        x: p.enemigo.x,
        y: cabeza(p.enemigo) - 2,
        color: 'amarillo',
        a: at(u, 0.5, 0.7),
      },
      {
        k: 'circulo',
        x: p.heroe.x,
        floor: p.floor,
        r: 9,
        color: 'amarillo',
        a: at(u, 0.4, 0.9),
        t: u,
      },
    ],
  },
  // ---------------- Pícaro ----------------
  {
    id: 'punalada',
    nombre: 'Puñalada',
    cls: 'picaro',
    color: 'rojo',
    aviso: 'rapido',
    arma: 'daga',
    armaNota: 'puñal: la daga',
    gesto:
      'Se agacha, salta en arco por encima hasta la espalda del enemigo (aunque esté en la segunda línea), apuñala y salta de vuelta.',
    efecto: 'Estela roja del salto; golpe rojo grande por la espalda, con sangre; polvo al caer.',
    accion: (u) => {
      const ida = tramo(u, 0, 0.3);
      const vuelta = tramo(u, 0.7, 1);
      const x = u < 0.7 ? (PEGA + 46) * suave(ida) : (PEGA + 46) * (1 - suave(vuelta));
      const y = u < 0.7 ? -Math.sin(ida * Math.PI) * 26 : -Math.sin(vuelta * Math.PI) * 20;
      return {
        heroe: {
          dx: x,
          dy: y,
          pose: entre(u, 0.3, 0.5) ? 'thrust' : u < 0.3 || u > 0.7 ? 'up' : 'ready',
        },
        enemigo: tocado(u, 0.32, -6) ?? {},
        tiembla: entre(u, 0.32, 0.42) ? 2 : 0,
      };
    },
    fx: (p, u) => [
      ...(entre(u, 0.02, 0.34)
        ? [
            {
              k: 'estela' as const,
              pts: rastro(
                u,
                (t) => 115 + (PEGA + 46) * suave(tramo(t, 0, 0.3)),
                (t) => p.floor - 10 - Math.sin(tramo(t, 0, 0.3) * Math.PI) * 26,
              ),
              color: 'rojo' as const,
            },
          ]
        : []),
      {
        k: 'golpe',
        x: p.enemigo.x + 6,
        y: pecho(p.enemigo),
        color: 'rojo',
        a: at(u, 0.32, 0.45),
        big: true,
        seed: 4,
      },
      {
        k: 'bits',
        x: p.enemigo.x + 4,
        y: pecho(p.enemigo),
        floor: p.floor,
        dir: -1,
        a: at(u, 0.32, 0.6),
        seed: 3,
        cols: [0xff3326a2, 0xff261a6b],
        n: 8,
      },
      { k: 'dust', x: p.enemigo.x + 46, y: p.floor, a: at(u, 0.3, 0.4), w: 6 },
      { k: 'dust', x: p.heroe.x, y: p.floor, a: at(u, 1, 0.4), w: 6 },
    ],
  },
  {
    id: 'cuchillo',
    nombre: 'Cuchillo arrojadizo',
    cls: 'picaro',
    color: 'naranja',
    aviso: 'rapido',
    arma: 'daga',
    gesto: 'Echa el brazo atrás y lanza (la mano se queda vacía un momento); saca otro.',
    efecto: 'El cuchillo vuela girando con su rastro; golpe naranja al clavarse.',
    accion: (u) => ({
      heroe: {
        pose: entre(u, 0, 0.1) ? 'windup' : entre(u, 0.1, 0.3) ? 'strike' : 'ready',
        sinArma: entre(u, 0.12, 0.6),
      },
      enemigo: tocado(u, 0.4) ?? {},
    }),
    fx: (p, u) => [
      {
        k: 'daga',
        x0: p.heroe.x + 8,
        x1: p.enemigo.x - 8,
        y: pecho(p.heroe) - 2,
        a: at(u, 0.12, 0.28),
      },
      {
        k: 'golpe',
        x: p.enemigo.x - 8,
        y: pecho(p.heroe) - 2,
        color: 'naranja',
        a: at(u, 0.4, 0.45),
        seed: 6,
      },
    ],
  },
  {
    id: 'hoja_veneno',
    nombre: 'Hoja envenenada',
    cls: 'picaro',
    color: 'verde',
    aviso: 'rapido',
    arma: 'daga',
    gesto: 'Mientras avisa, la hoja gotea verde; se lanza y clava de frente, y vuelve.',
    efecto:
      'Golpe verde con salpicón de veneno; el enemigo se queda con burbujas verdes sobre la cabeza.',
    cargaFx: (p, k, s) =>
      (s * 3) % 1 < 0.5 ? [{ k: 'dust', x: p.heroe.x + 6, y: p.floor - 1, a: k % 1, w: 2 }] : [],
    accion: (u) => ({
      heroe: {
        dx: vaYVuelve(u, 0, 0.15, 0.55, 0.8, PEGA),
        pose: entre(u, 0.1, 0.35) ? 'thrust' : 'ready',
      },
      enemigo: tocado(u, 0.18) ?? {},
    }),
    fx: (p, u) => [
      {
        k: 'golpe',
        x: p.enemigo.x - 8,
        y: pecho(p.enemigo),
        color: 'verde',
        a: at(u, 0.18, 0.4),
        seed: 7,
      },
      {
        k: 'veneno',
        x: p.enemigo.x,
        top: cabeza(p.enemigo),
        feet: p.floor,
        a: at(u, 0.2, 1),
        seed: 2,
      },
      ...(u > 0.4
        ? [{ k: 'estado' as const, estado: 'veneno' as const, spr: p.enemigo, t: u, seed: 2 }]
        : []),
    ],
  },
  {
    id: 'golpe_bajo',
    nombre: 'Golpe bajo',
    cls: 'picaro',
    color: 'morado',
    aviso: 'rapido',
    arma: 'daga',
    gesto: 'Se agacha mucho, se desliza a ras de suelo hasta las patas y corta abajo.',
    efecto:
      'Polvo del deslizar, un corte morado a la altura de las patas y el aro morado a sus pies.',
    carga: () => ({ pose: 'windup', dy: 2 }),
    accion: (u) => ({
      heroe: {
        dx: vaYVuelve(u, 0, 0.2, 0.7, 0.95, PEGA),
        dy: entre(u, 0, 0.45) ? 3 : 0,
        pose: entre(u, 0.15, 0.4) ? 'strike' : 'ready',
      },
      enemigo: entre(u, 0.22, 1.2) ? { foe: 'hurt', dy: 1 } : {},
    }),
    fx: (p, u) => [
      { k: 'dust', x: p.heroe.x - 4, y: p.floor, a: at(u, 0.02, 0.3), w: 10 },
      { k: 'slash', x: p.enemigo.x - 10, y: p.floor - 6, dir: 1, a: at(u, 0.18, 0.25), big: false },
      {
        k: 'golpe',
        x: p.enemigo.x - 8,
        y: p.floor - 5,
        color: 'morado',
        a: at(u, 0.22, 0.4),
        seed: 3,
      },
      ...(u > 0.3
        ? [{ k: 'estado' as const, estado: 'clavado' as const, spr: p.enemigo, t: u, seed: 1 }]
        : []),
    ],
  },
  // ---------------- Mago ----------------
  {
    id: 'rayo',
    nombre: 'Rayo',
    cls: 'mago',
    color: 'naranja',
    aviso: 'rapido',
    arma: 'baston',
    gesto: 'Alza el bastón, que chisporrotea; lo baja de golpe apuntando y suelta el rayo.',
    efecto: 'Un rayo quebrado de la punta del bastón al enemigo; golpe naranja y destello.',
    carga: () => ({ pose: 'up' }),
    cargaFx: (p, k) => [
      { k: 'charge', x: p.heroe.x + 1, y: cabeza(p.heroe) - 12, a: k < 0.3 ? -1 : (k - 0.3) / 0.7 },
    ],
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.45) ? 'thrust' : 'ready', dx: entre(u, 0.02, 0.15) ? -2 : 0 },
      enemigo: tocado(u, 0.05, 6) ?? {},
      tiembla: entre(u, 0.05, 0.15) ? 1 : 0,
    }),
    fx: (p, u) => [
      {
        k: 'rayo',
        x0: p.heroe.x + 12,
        y0: pecho(p.heroe) - 2,
        x1: p.enemigo.x - 6,
        y1: pecho(p.enemigo),
        a: at(u, 0, 0.45),
        seed: 3,
      },
      {
        k: 'golpe',
        x: p.enemigo.x - 6,
        y: pecho(p.enemigo),
        color: 'naranja',
        a: at(u, 0.05, 0.4),
        seed: 8,
      },
    ],
  },
  {
    id: 'bola',
    nombre: 'Bola de fuego',
    cls: 'mago',
    color: 'azul',
    aviso: 'lento',
    arma: 'baston',
    gesto:
      'Alza el bastón con un círculo de runas a sus pies y la bola crece en la punta; la lanza con todo el brazo.',
    efecto:
      'Una bola maciza (blanca y amarilla por dentro, naranja y el borde rojo, que tiembla como una llama) cruza con su estela de ascuas y revienta: golpe grande, ceniza y brasas por el suelo de toda la línea enemiga.',
    carga: () => ({ pose: 'up' }),
    cargaFx: (p, k, s) => [
      { k: 'circulo', x: p.heroe.x, floor: p.floor, r: 10, color: 'azul', a: k * 0.9, t: s },
      // La bola crece en la punta del bastón, con ascuas alrededor.
      { k: 'bola', x: p.heroe.x + 1, y: cabeza(p.heroe) - 12, r: 0.5 + k * 3, t: s, dir: 0 },
      {
        k: 'ascuas',
        x: p.heroe.x + 1,
        y: cabeza(p.heroe) - 12,
        w: 2 + Math.round(k * 4),
        t: s,
        f: Math.min(1, k * 1.5),
        seed: 3,
      },
    ],
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.3) ? 'strike' : 'ready' },
      enemigo: tocado(u, 0.4, 10, 0.6) ?? {},
      tiembla: entre(u, 0.4, 0.6) ? 3 : 0,
    }),
    fx: (p, u) => {
      // La bola: maciza, con las ascuas de contorno y su estela de fuego.
      const x = (t: number) =>
        p.heroe.x + 10 + (p.enemigo.x - 16 - p.heroe.x) * tramo(t, 0.05, 0.4);
      const y = (t: number) => pecho(p.heroe) - 4 - Math.sin(tramo(t, 0.05, 0.4) * Math.PI) * 6;
      const vuela = entre(u, 0.05, 0.4);
      return [
        ...(vuela
          ? [
              { k: 'estela' as const, pts: rastro(u, x, y), color: 'naranja' as const },
              { k: 'ascuas' as const, x: x(u), y: y(u), w: 5, t: u * 3, f: 1, seed: 7 },
              { k: 'bola' as const, x: x(u), y: y(u), r: 3.5, t: u * 2, dir: 1 },
            ]
          : []),
        {
          k: 'golpe',
          x: p.enemigo.x - 4,
          y: pecho(p.enemigo),
          color: 'naranja',
          a: at(u, 0.4, 0.5),
          big: true,
          seed: 2,
        },
        { k: 'ceniza', x: p.enemigo.x, floor: p.floor, w: 30, a: at(u, 0.4, 0.9), seed: 4 },
        {
          k: 'brasas',
          x: p.enemigo.x - 16,
          y: p.floor - 3,
          w: 32,
          h: 3,
          a: at(u, 0.45, 0.8),
          seed: 5,
          n: 14,
        },
      ];
    },
  },
  {
    id: 'plaga',
    nombre: 'Nube tóxica',
    cls: 'mago',
    color: 'verde',
    aviso: 'lento',
    arma: 'baston',
    gesto: 'Hace girar el bastón sobre la cabeza y lo clava en el suelo apuntando a los enemigos.',
    efecto:
      'Una nube verde cae sobre los enemigos (el salivazo, sin boca: de arriba) y se posa alrededor de la zona, densa y arremolinada, un rato; se quedan con burbujas.',
    carga: (k) => ({ pose: 'up', giro: Math.round(k * 720) % 360 }),
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.4) ? 'strike' : 'ready' },
      enemigo: entre(u, 0.4, 1) ? { foe: 'hurt' } : {},
    }),
    dura: 1.8,
    fx: (p, u) => [
      {
        k: 'nube',
        x: p.enemigo.x + 6,
        floor: p.floor,
        w: 56,
        h: 20,
        a: at(u, 0.3, 1.5),
        t: u,
        seed: 6,
      },
      {
        k: 'veneno',
        x: p.enemigo.x,
        top: cabeza(p.enemigo),
        feet: p.floor,
        a: at(u, 0.1, 1.1),
        seed: 3,
      },
      {
        k: 'veneno',
        x: p.enemigo.x + 14,
        top: cabeza(p.enemigo),
        feet: p.floor,
        a: at(u, 0.25, 1.1),
        seed: 5,
      },
      ...(u > 0.5
        ? [{ k: 'estado' as const, estado: 'veneno' as const, spr: p.enemigo, t: u, seed: 4 }]
        : []),
    ],
  },
  {
    id: 'escarcha',
    nombre: 'Escarcha',
    cls: 'mago',
    color: 'morado',
    aviso: 'medio',
    arma: 'baston',
    gesto:
      'Golpea el suelo con el bastón: el hielo corre por el suelo hasta el enemigo y lo cuaja.',
    efecto:
      'Una onda helada por el suelo; la escarcha cuaja en el enemigo y el aro morado a sus pies.',
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.35) ? 'strike' : 'ready' },
      enemigo: entre(u, 0.4, 1.4) ? { foe: 'hurt', dx: Math.round(Math.sin(u * 60)) } : {},
    }),
    fx: (p, u) => [
      {
        k: 'onda',
        x: p.heroe.x + 10,
        floor: p.floor,
        dir: 1,
        len: p.enemigo.x - p.heroe.x - 10,
        a: at(u, 0.05, 0.4),
        seed: 3,
      },
      {
        k: 'escarcha',
        x: p.enemigo.x,
        feet: p.floor,
        a: at(u, 0.35, 1.2),
        seed: 9,
        spr: p.enemigo,
      },
      ...(u > 0.4
        ? [{ k: 'estado' as const, estado: 'clavado' as const, spr: p.enemigo, t: u, seed: 1 }]
        : []),
    ],
  },
  {
    id: 'barrera',
    nombre: 'Barrera',
    cls: 'mago',
    color: 'amarillo',
    aviso: 'medio',
    arma: 'baston',
    gesto: 'Apunta el bastón al aliado más tocado y dibuja en el aire.',
    efecto:
      'Una luz va del bastón al aliado; a su alrededor sube el muro de losas (en amarillo) y se queda el contorno brillante (la barrera de los jefes) mientras dura.',
    segundo: { cls: 'guerrero', x: 0.5 },
    accion: (u) => ({ heroe: { pose: entre(u, 0, 0.5) ? 'thrust' : 'ready' } }),
    fx: (p, u) => {
      const sg = p.segundo!;
      return [
        {
          k: 'bolt',
          what: 'luz',
          x0: p.heroe.x + 10,
          x1: sg.x - 4,
          y: pecho(sg),
          a: at(u, 0, 0.3),
        },
        { k: 'golpe', x: sg.x, y: pecho(sg), color: 'amarillo', a: at(u, 0.3, 0.4), seed: 2 },
        ...(u > 0.3
          ? [{ k: 'barrera' as const, t: u, f: Math.min(1, (u - 0.3) / 0.3), spr: sg }]
          : []),
      ];
    },
  },
  // ---------------- Clérigo ----------------
  {
    id: 'castigo',
    nombre: 'Castigo',
    cls: 'clerigo',
    color: 'rojo',
    aviso: 'medio',
    arma: 'maza',
    gesto: 'Alza la maza, que se llena de luz; salta corto hacia el enemigo y la descarga.',
    efecto:
      'Al pegar, una columna de luz cae sobre el enemigo; golpe rojo, polvo y estrellas (queda aturdido).',
    carga: () => ({ pose: 'up' }),
    cargaFx: (p, k) => [
      { k: 'charge', x: p.heroe.x + 1, y: cabeza(p.heroe) - 10, a: k < 0.3 ? -1 : (k - 0.3) / 0.7 },
    ],
    accion: (u) => ({
      heroe: {
        dx: vaYVuelve(u, 0, 0.2, 0.8, 1.05, PEGA),
        dy: -Math.sin(tramo(u, 0, 0.2) * Math.PI) * 10,
        pose: entre(u, 0, 0.2) ? 'up' : entre(u, 0.2, 0.45) ? 'strike' : 'ready',
      },
      enemigo: entre(u, 0.2, 1.2) ? { foe: 'hurt' } : {},
      tiembla: entre(u, 0.2, 0.35) ? 2 : 0,
    }),
    fx: (p, u) => [
      {
        k: 'columna',
        x: p.enemigo.x,
        floor: p.floor,
        top: cabeza(p.enemigo) - 34,
        a: at(u, 0.18, 0.7),
        seed: 2,
      },
      {
        k: 'golpe',
        x: p.enemigo.x - 8,
        y: pecho(p.enemigo),
        color: 'rojo',
        a: at(u, 0.2, 0.45),
        big: true,
        seed: 3,
      },
      { k: 'dust', x: p.enemigo.x - 10, y: p.floor, a: at(u, 0.2, 0.5), w: 10 },
      ...(u > 0.45
        ? [{ k: 'estado' as const, estado: 'aturdido' as const, spr: p.enemigo, t: u, seed: 2 }]
        : []),
    ],
  },
  {
    id: 'lanza_luz',
    nombre: 'Lanza de luz',
    cls: 'clerigo',
    color: 'naranja',
    aviso: 'medio',
    arma: 'baston',
    armaNota: 'báculo: hoy, el bastón del mago',
    gesto: 'Echa el báculo atrás como una jabalina y lo empuja hacia delante.',
    efecto: 'Una lanza de luz dorada cruza recta y se clava: golpe naranja con chispas blancas.',
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.1) ? 'windup' : entre(u, 0.1, 0.4) ? 'thrust' : 'ready' },
      enemigo: tocado(u, 0.35) ?? {},
    }),
    fx: (p, u) => [
      {
        k: 'bolt',
        what: 'luz',
        x0: p.heroe.x + 10,
        x1: p.enemigo.x - 6,
        y: pecho(p.heroe),
        a: at(u, 0.1, 0.25),
      },
      {
        k: 'golpe',
        x: p.enemigo.x - 6,
        y: pecho(p.heroe),
        color: 'naranja',
        a: at(u, 0.35, 0.45),
        seed: 9,
      },
    ],
  },
  {
    id: 'luz_sagrada',
    nombre: 'Luz sagrada',
    cls: 'clerigo',
    color: 'azul',
    aviso: 'medio',
    arma: 'baston',
    armaNota: 'báculo: hoy, el bastón del mago',
    gesto: 'Alza el báculo al cielo y lo mantiene.',
    efecto:
      'Una columna de luz cae sobre cada enemigo de delante, una tras otra; golpe azul en cada uno.',
    accion: (u) => ({
      heroe: { pose: u < 0.9 ? 'up' : 'ready' },
      enemigo: tocado(u, 0.3) ?? {},
    }),
    fx: (p, u) => [
      { k: 'charge', x: p.heroe.x + 1, y: cabeza(p.heroe) - 12, a: at(u, 0, 0.4) },
      {
        k: 'columna',
        x: p.enemigo.x,
        floor: p.floor,
        top: cabeza(p.enemigo) - 40,
        a: at(u, 0.2, 0.8),
        seed: 1,
      },
      {
        k: 'columna',
        x: p.enemigo.x + 26,
        floor: p.floor,
        top: cabeza(p.enemigo) - 40,
        a: at(u, 0.35, 0.8),
        seed: 3,
      },
      {
        k: 'golpe',
        x: p.enemigo.x,
        y: pecho(p.enemigo),
        color: 'azul',
        a: at(u, 0.3, 0.4),
        seed: 4,
      },
    ],
  },
  {
    id: 'atadura',
    nombre: 'Atadura sagrada',
    cls: 'clerigo',
    color: 'morado',
    aviso: 'lento',
    arma: 'baston',
    armaNota: 'báculo: hoy, el bastón del mago',
    gesto: 'Apunta el báculo al enemigo y lo sostiene mientras lo «ata».',
    efecto:
      'Un círculo de runas doradas crece bajo el enemigo y se cierra: aro morado a sus pies y tiembla sin poder moverse.',
    accion: (u) => ({
      heroe: { pose: u < 1 ? 'thrust' : 'ready' },
      enemigo: entre(u, 0.5, 1.4) ? { foe: 'hurt', dx: Math.round(Math.sin(u * 70)) } : {},
    }),
    fx: (p, u) => [
      {
        k: 'circulo',
        x: p.enemigo.x,
        floor: p.floor,
        r: ancho(p.enemigo) + 4,
        color: 'amarillo',
        a: at(u, 0, 0.6),
        t: u,
      },
      {
        k: 'golpe',
        x: p.enemigo.x,
        y: p.floor - 3,
        color: 'morado',
        a: at(u, 0.5, 0.4),
        big: true,
        seed: 2,
      },
      ...(u > 0.5
        ? [{ k: 'estado' as const, estado: 'clavado' as const, spr: p.enemigo, t: u, seed: 3 }]
        : []),
    ],
  },
  {
    id: 'curar',
    nombre: 'Curar',
    cls: 'clerigo',
    color: 'amarillo',
    aviso: 'medio',
    arma: 'baston',
    armaNota: 'báculo: hoy, el bastón del mago',
    gesto: 'Alza el báculo hacia el aliado más tocado.',
    efecto:
      'Una luz va al aliado; le envuelve la columna dorada (como purificar, más corta) y suben motas.',
    segundo: { cls: 'guerrero', x: 0.52 },
    accion: (u) => ({ heroe: { pose: u < 0.6 ? 'up' : 'ready' } }),
    fx: (p, u) => {
      const sg = p.segundo!;
      return [
        {
          k: 'bolt',
          what: 'luz',
          x0: p.heroe.x + 6,
          x1: sg.x - 4,
          y: pecho(sg) - 4,
          a: at(u, 0, 0.3),
        },
        {
          k: 'columna',
          x: sg.x,
          floor: p.floor,
          top: cabeza(sg) - 16,
          a: at(u, 0.25, 0.9),
          seed: 4,
        },
        { k: 'golpe', x: sg.x, y: cabeza(sg) - 4, color: 'amarillo', a: at(u, 0.3, 0.4), seed: 1 },
      ];
    },
  },
  {
    id: 'bendicion',
    nombre: 'Bendición',
    cls: 'clerigo',
    color: 'amarillo',
    aviso: 'lento',
    arma: 'baston',
    armaNota: 'báculo: hoy, el bastón del mago',
    gesto: 'Alza el báculo y abre un círculo grande bajo todo el grupo.',
    efecto:
      'Círculo de runas amarillo bajo cada uno de los suyos, motas que suben y un destello en cada uno.',
    segundo: { cls: 'guerrero', x: 0.5 },
    accion: (u) => ({ heroe: { pose: u < 0.8 ? 'up' : 'ready' } }),
    fx: (p, u) => {
      const sg = p.segundo!;
      return [
        {
          k: 'circulo',
          x: p.heroe.x,
          floor: p.floor,
          r: 11,
          color: 'amarillo',
          a: at(u, 0, 1.1),
          t: u,
        },
        {
          k: 'circulo',
          x: sg.x,
          floor: p.floor,
          r: 11,
          color: 'amarillo',
          a: at(u, 0.1, 1.1),
          t: u,
        },
        { k: 'golpe', x: sg.x, y: cabeza(sg) - 4, color: 'amarillo', a: at(u, 0.4, 0.4), seed: 3 },
        {
          k: 'golpe',
          x: p.heroe.x,
          y: cabeza(p.heroe) - 4,
          color: 'amarillo',
          a: at(u, 0.5, 0.4),
          seed: 5,
        },
      ];
    },
  },
  // ---------------- Explorador ----------------
  {
    id: 'disparo_apuntado',
    nombre: 'Disparo apuntado',
    cls: 'explorador',
    color: 'naranja',
    aviso: 'medio',
    arma: 'arco',
    gesto: 'Tensa el arco y apunta quieto todo el aviso (una diana sobre el blanco); suelta.',
    efecto: 'La flecha cruza muy rápida; golpe naranja grande y el enemigo retrocede un paso.',
    carga: () => ({ pose: 'thrust' }),
    cargaFx: (p, k) => [
      {
        k: 'firma',
        x: p.enemigo.x,
        floor: p.floor,
        rx: ancho(p.enemigo),
        color: 'naranja',
        a: k * 0.95,
      },
    ],
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.3) ? 'thrust' : 'ready', dx: entre(u, 0, 0.1) ? -2 : 0 },
      enemigo: tocado(u, 0.12, 12, 0.6) ?? {},
      tiembla: entre(u, 0.12, 0.22) ? 1 : 0,
    }),
    fx: (p, u) => [
      {
        k: 'bolt',
        what: 'flecha',
        x0: p.heroe.x + 8,
        x1: p.enemigo.x - 6,
        y: pecho(p.heroe),
        a: at(u, 0, 0.12),
      },
      {
        k: 'golpe',
        x: p.enemigo.x - 6,
        y: pecho(p.enemigo),
        color: 'naranja',
        a: at(u, 0.12, 0.5),
        big: true,
        seed: 5,
      },
    ],
  },
  {
    id: 'lluvia',
    nombre: 'Lluvia de flechas',
    cls: 'explorador',
    color: 'azul',
    aviso: 'lento',
    arma: 'arco',
    gesto: 'Apunta al cielo y suelta varias flechas seguidas hacia arriba.',
    efecto:
      'Las flechas caen sobre toda la zona enemiga (aquí, con el granizo de la dragona en su lugar: habría que dibujar la caída de flechas) y golpe azul.',
    carga: () => ({ pose: 'up', giro: -45 }),
    accion: (u) => ({
      heroe: {
        pose: u < 0.5 ? 'up' : 'ready',
        giro: -45,
        dy: Math.floor(u * 10) % 2 && u < 0.5 ? 1 : 0,
      },
      enemigo: entre(u, 0.6, 1.1) ? { foe: 'hurt' } : {},
    }),
    fx: (p, u) => [
      {
        k: 'granizo',
        x0: p.enemigo.x - 22,
        x1: p.enemigo.x + 26,
        floor: p.floor,
        a: at(u, 0.4, 0.9),
        seed: 3,
      },
      {
        k: 'golpe',
        x: p.enemigo.x,
        y: pecho(p.enemigo),
        color: 'azul',
        a: at(u, 0.6, 0.4),
        seed: 6,
      },
    ],
  },
  {
    id: 'flecha_fuego',
    nombre: 'Flecha incendiaria',
    cls: 'explorador',
    color: 'verde',
    aviso: 'medio',
    arma: 'arco',
    gesto: 'Enciende la punta de la flecha (ascuas en el arco) y dispara.',
    efecto:
      'La flecha vuela con su llama; al clavarse, golpe naranja y el suelo del enemigo arde un rato (brasas): es daño que dura, por eso verde.',
    carga: () => ({ pose: 'thrust' }),
    cargaFx: (p, k, s) => [
      {
        k: 'ascuas',
        x: p.heroe.x + 8,
        y: pecho(p.heroe) - 2,
        w: 4,
        t: s,
        f: Math.min(1, k * 2),
        seed: 1,
      },
    ],
    accion: (u) => ({
      heroe: { pose: entre(u, 0, 0.3) ? 'thrust' : 'ready' },
      enemigo: entre(u, 0.25, 1.4) ? { foe: 'hurt' } : {},
    }),
    fx: (p, u) => [
      {
        k: 'bolt',
        what: 'flecha',
        x0: p.heroe.x + 8,
        x1: p.enemigo.x - 6,
        y: pecho(p.heroe),
        a: at(u, 0, 0.25),
      },
      ...(u < 0.25
        ? [
            {
              k: 'ascuas' as const,
              x: p.heroe.x + 8 + (p.enemigo.x - p.heroe.x - 14) * (u / 0.25),
              y: pecho(p.heroe) - 4,
              w: 3,
              t: u,
              f: 1,
              seed: 2,
            },
          ]
        : []),
      {
        k: 'golpe',
        x: p.enemigo.x - 6,
        y: pecho(p.enemigo),
        color: 'naranja',
        a: at(u, 0.25, 0.4),
        seed: 6,
      },
      {
        k: 'brasas',
        x: p.enemigo.x - 14,
        y: p.floor - 3,
        w: 28,
        h: 3,
        a: at(u, 0.3, 1.1),
        seed: 4,
        n: 16,
      },
    ],
  },
  {
    id: 'trampa',
    nombre: 'Trampa',
    cls: 'explorador',
    color: 'morado',
    aviso: 'medio',
    arma: 'arco',
    armaNota: 'sin arma (la pone con las manos)',
    gesto: 'Se agacha y deja el cepo en el suelo, entre las dos líneas; vuelve a su sitio.',
    efecto:
      'El cepo abierto con su brillo morado parpadeando; el primero que lo pisa queda clavado (ya en la galería, «Trampa»).',
    dura: 2.4,
    accion: (u) => {
      const anda = tramo(u, 0.9, 1.5);
      return {
        heroe: {
          dx: vaYVuelve(u, 0, 0.2, 0.5, 0.7, 28),
          dy: entre(u, 0.2, 0.5) ? 3 : 0,
          pose: entre(u, 0.2, 0.5) ? 'strike' : 'ready',
          sinArma: entre(u, 0.2, 0.5),
        },
        enemigo: {
          dx: -anda * 54,
          ...(entre(u, 0.9, 1.5)
            ? { foe: Math.floor(u * 8) % 2 ? ('walk1' as const) : ('walk2' as const) }
            : {}),
          ...(u > 1.5 ? { foe: 'hurt' as const, dx: -54 + (Math.floor(u * 20) % 2) } : {}),
        },
      };
    },
    fx: (p, u) => {
      const x = 115 + 36;
      return [
        ...(u > 0.35
          ? [{ k: 'cepo' as const, x, floor: p.floor, cierra: u > 1.5 ? u - 1.5 : -1, t: u }]
          : []),
        { k: 'golpe', x, y: p.floor - 4, color: 'morado', a: at(u, 1.5, 0.5), big: true, seed: 2 },
        ...(u > 1.55
          ? [{ k: 'estado' as const, estado: 'clavado' as const, spr: p.enemigo, t: u, seed: 1 }]
          : []),
      ];
    },
  },
  {
    id: 'grito',
    nombre: 'Silbido de caza',
    cls: 'explorador',
    color: 'amarillo',
    aviso: 'rapido',
    arma: 'arco',
    gesto: 'Se lleva la mano a la boca (la postura de levantar) y silba.',
    efecto:
      'Ondas amarillas cortas que salen de su cabeza; al aliado, un destello y su aro amarillo un rato (los anima).',
    segundo: { cls: 'guerrero', x: 0.5 },
    accion: (u) => ({ heroe: { pose: u < 0.6 ? 'up' : 'ready', giro: 0 } }),
    fx: (p, u) => {
      const sg = p.segundo!;
      return [
        {
          k: 'golpe',
          x: p.heroe.x + 4,
          y: cabeza(p.heroe) + 2,
          color: 'amarillo',
          a: at(u, 0, 0.4),
          seed: 1,
          lado: 1,
        },
        {
          k: 'golpe',
          x: p.heroe.x + 4,
          y: cabeza(p.heroe) + 2,
          color: 'amarillo',
          a: at(u, 0.2, 0.4),
          seed: 2,
          lado: 1,
        },
        { k: 'golpe', x: sg.x, y: cabeza(sg) - 2, color: 'amarillo', a: at(u, 0.4, 0.4), seed: 3 },
        { k: 'firma', x: sg.x, floor: p.floor, rx: 8, color: 'amarillo', a: at(u, 0.45, 0.8) },
      ];
    },
  },
];

/** La carta como entrada de la galería: avisa (firma, icono y su postura), actúa y descansa. */
function entrada(c: Carta): EfectoGaleria {
  const A = AVISO[c.aviso];
  const D = c.dura ?? 1.2;
  const carga = c.carga ?? (() => ({ pose: 'windup' as const, dy: 1 }));
  return {
    id: c.id,
    color: c.color,
    dur: 0.3 + A + D + 0.5,
    de: 'heroe',
    cls: c.cls,
    arma: c.arma,
    ...(c.segundo ? { segundo: c.segundo } : {}),
    actores: (s) => {
      const k = (s - 0.3) / A;
      if (k >= 0 && k < 1) return { heroe: carga(k) };
      if (k >= 1) return c.accion(s - 0.3 - A);
      return {};
    },
    make: (p, s) => {
      const k = (s - 0.3) / A;
      const out: Fx[] = [];
      if (k >= 0 && k < 1) {
        out.push(
          { k: 'firma', x: p.heroe.x, floor: p.floor, rx: 9, color: c.color, a: k * 0.98 },
          { k: 'icono', x: p.heroe.x, y: cabeza(p.heroe) - 4, color: c.color, a: k * 0.98 },
        );
        if (c.cargaFx) out.push(...c.cargaFx(p, k, s));
      }
      if (k >= 1) out.push(...c.fx(p, s - 0.3 - A));
      return out;
    },
  };
}

// ---------------- Salida ----------------
const [dir, ids, hora] = process.argv.slice(2);
mkdirSync(dir!, { recursive: true });
const visor = new Visor(ESCRITORIO);
const FPS = 15;
const lista = ids ? CARTAS.filter((c) => ids.split(',').includes(c.id)) : CARTAS;
for (const c of lista) {
  const ef = entrada(c);
  const e = visor.e;
  const x0 = Math.round(e.w * (c.segundo && c.segundo.x < 0.3 ? 0.1 : 0.24));
  const x1 = Math.round(e.w * 0.84);
  const y0 = Math.max(0, e.feet - 58);
  const y1 = Math.min(e.h, e.feet + 6);
  const out = `${dir}/${c.id}`;
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const n = Math.round(ef.dur * FPS);
  for (let i = 0; i < n; i++) {
    const s = i / FPS;
    const b = drawGaleria(visor, ef, { heading: 'bosque', hour: Number(hora ?? 13) }, s, s);
    const r = new PixelBuffer(x1 - x0, y1 - y0);
    for (let y = 0; y < r.h; y++)
      for (let x = 0; x < r.w; x++) r.data[y * r.w + x] = b.data[(y0 + y) * b.w + x0 + x]!;
    writeFileSync(`${out}/${String(i).padStart(4, '0')}.png`, png(r, 1));
  }
}
writeFileSync(
  `${dir}/gestos.json`,
  JSON.stringify(
    CARTAS.map(({ id, nombre, cls, color, aviso, arma, armaNota, gesto, efecto }) => ({
      id,
      nombre,
      cls,
      color,
      aviso,
      arma,
      armaNota,
      gesto,
      efecto,
    })),
    null,
    2,
  ),
);
console.log(`${lista.length} gestos en ${dir}`);
