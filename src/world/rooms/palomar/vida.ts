/**
 * La vida de El Palomar: el nido de cada amigo (encendido y con la paloma despierta si está jugando; a
 * oscuras y dormida si no) y las palomas que vuelan alrededor de la torre: las de los amigos que están
 * jugando, Migas, la del tío, y unas bravías sin dueño, que dicen de lejos que hay conexión aunque no haya
 * nadie. Sin conexión no vuela ninguna. En ruinas, las de los amigos de antes esperan dormidas entre los escombros. Carbón, cuando se va de su cartel, da una vuelta por
 * la torre (también en ruinas).
 *
 * La suya, si la ha pintado, también sale por el arco a dar vueltas.
 *
 * Los recados: al retar a un amigo, su paloma sale con la carta, pasa por delante y se pierde a lo lejos;
 * con la respuesta (o si se retira), vuelve. Si le retan a él, llega una mensajera con el plumaje de quien
 * reta y espera en la barandilla, con su sobre, hasta que contesta. Un reto pendiente deja una carta en el nido.
 * Con un regalo para un amigo, la suya (o Migas) se lo lleva colgando (un barril o un paquete) y vuelve sin él.
 *
 * La gaceta: con un número sin leer, Carbón llega con él y espera posado en la posta.
 *
 * Los nidos se amplían solos: 8, 16 o 40, según los amigos. Va en el grupo de la torre (`index.ts`), que
 * dice dónde cae cada punto con `en`; se rehace aparte de ella, solo si cambian los amigos o los recados.
 */
import { Group, Mesh, Vector3, type ShaderMaterial } from 'three';
import { P } from '../../../art/palette';
import { PixelBuffer } from '../../../art/pixel';
import { RAVEN_F, ravenStrip, strip, type Strip } from '../../../art/pets';
import type { AmigoPalomar, Recados } from '../../../core/palomar';
import { Look, mesh, quad, type Corners, type Shared } from '../gl';
import { DEPTH } from '../layout';
import { MID } from '../salas/kit';
import { scaleAt } from '../view3d';
import { memo } from '../memo';
import {
  NIDO,
  VUELO,
  cosas,
  nidoGrande,
  nidoTira,
  palomaTira,
  claveDe,
  pintada,
  type Pluma,
} from './aves';
import {
  ARCO,
  DENTRO,
  escudito,
  escudoGrande,
  mueble,
  nidosDe,
  tramo,
  type Hueco,
} from './estancias';
import { APLASTA } from './forma';
import { PASOS, vela } from './vela';
import { huella, plumaDe } from './nidos';

/** Dónde va la pared de los nidos: su dibujo, dónde empieza en él la de la sala, y su escala. */
export interface Pared {
  w: number;
  h: number;
  dx: number;
  dy: number;
  k: number;
  /** El suelo de la estancia y lo alto de la torre, en el mundo. */
  suelo: number;
  techo: number;
  /** El suelo y el ancho de la posta, si ya la tiene. */
  posta?: { suelo: number; w: number };
}
type En = (x: number, y: number, d: number) => Vector3;

/** Lejos de todos los faroles: las que vuelan solo llevan la luz del día. */
const LEJOS = new Vector3(-4000, 0, 0);
const FUERA = [0.3, 0.28, 0.42] as const;
const SALA = [0.44, 0.38, 0.46] as const;
const ROTA = [0.44, 0.45, 0.6] as const;
/** Las que dan vueltas a la vez, como mucho (con Migas). */
const VUELAN = 13;
/** Las bravías, aparte de esas. */
const BRAVIAS = 5;
/** Lo que tardan en ir del nido a la vuelta (s); las bravías, que vienen de lejos, más. */
const LLEGA = 1.6;
const LLEGA_LEJOS = 4;
/** Con un recado: lo que tarda en perderse de vista o en volver (s), dónde, y lo deprisa que da la vuelta. */
const RECADO = 1.8;
const LARGO = 430;
const PRISA = 1.3;
const SIN_RECADOS: Recados = { van: [], llega: null };
const MENSAJERA = 'mensajera';
const GACETA = 'gaceta';
const MIA = 'mia';
/**
 * Dónde se posa Carbón con ella: en la balanza del mostrador de la posta (`estancias.ts`), a lo ancho desde
 * la izquierda de la sala, a lo alto en su dibujo, y a su misma profundidad.
 */
const PERCHA = { x: 92, dx: 24.5 - 36, alto: 30, z: MID - 5 } as const;

type Punto = [number, number, number];

interface Ave {
  id: string;
  raza: Pluma | 'carbon';
  /** La que vuela, de perfil. */
  mesh: Mesh;
  mat: ShaderMaterial;
  n: number;
  /** La del nido (o, Migas, en la barandilla), si se anima. */
  posada: { mesh: Mesh; mat: ShaderMaterial; n: number; lado: boolean } | null;
  /** Con un recado, además: `va` (se aleja), `fuera` (no se ve) y `vuelve`. */
  modo: 'posada' | 'sale' | 'gira' | 'entra' | 'va' | 'fuera' | 'vuelve';
  /** Lo que le queda en lo que hace (s) y lo que lleva. */
  queda: number;
  t: number;
  /** Si no sale del arco, a qué lado de la torre se pierde. */
  lejos: number;
  gesto: number;
  /** La vuelta: el ángulo (0, por delante), el sentido, el radio, la altura y lo deprisa que va. */
  a: number;
  fin: number;
  sentido: number;
  radio: number;
  alto: number;
  vel: number;
  fase: number;
  /** Tiene que llevar (o está llevando) un recado; `carta`: la lleva en la pata. */
  recado: boolean;
  carta: boolean;
  /** Lo que lleva, si no es la carta. */
  carga: Recados['carga'];
  sobre: Mesh | null;
  /** Dónde está, de dónde salió al irse y, si no es el arco, dónde se posa. */
  q: Punto;
  de: Punto;
  casa: Punto | null;
}

/** Lo que sigue igual al rehacerse: por dónde iba. */
const sigue = (b: Ave) => {
  const { modo, queda, t, a, fin, sentido, radio, alto, vel, fase, carta, q, de, recado } = b;
  const { carga } = b;
  return { modo, queda, t, a, fin, sentido, radio, alto, vel, fase, carta, q, de, recado, carga };
};
const VUELTA = 2 * Math.PI;
/** Lo que le falta en la vuelta para llegar a ese ángulo. */
const hasta = (a: Ave, ang: number) => ((((ang - a.a) * a.sentido) % VUELTA) + VUELTA) % VUELTA;

const entre = (a: number, b: number) => a + Math.random() * (b - a);
const suave = (t: number) => t * t * (3 - 2 * t);
/** Los nidos enteros de la ruina. */
const enteros = () => nidosDe(40).filter((_, i) => !i || (i * 5) % 4 === 0);
const tiraNido = (r: Pluma, grande: boolean): Strip =>
  memo(`palomar:tira:${claveDe(r)}:${grande}`, () => strip(grande ? nidoGrande(r) : nidoTira(r)));
const tiraVuelo = (r: Pluma | 'carbon'): Strip =>
  r === 'carbon'
    ? memo('palomar:vuela:carbon', ravenStrip)
    : memo(`palomar:vuela:${claveDe(r)}`, () => palomaTira(r));

export class PalomarVida {
  readonly group = new Group();
  private look: Look;
  private aves: Ave[] = [];
  private hecha = '';
  /** La luz de los nidos encendidos, por qué paso va y lo que le queda (s). */
  private vela: ShaderMaterial | null = null;
  private paso = 0;
  private aguanta = 0;
  private pared: Pared | null = null;
  private conectado = false;
  private en: En = () => new Vector3();
  /** Los nidos con dueño, en el dibujo de la pared (para tocarlos). */
  private sitios: { id: string; x: number; y: number; w: number; h: number }[] = [];

  constructor(private shared: Shared) {
    this.look = new Look(shared);
  }

  set(
    amigos: readonly AmigoPalomar[],
    conectado: boolean,
    nivel: number,
    pared: Pared,
    en: En,
    recados: Recados = SIN_RECADOS,
    gaceta = false,
    paloma = '',
  ): void {
    const x0 = en(0, 0, 0).x;
    const key = JSON.stringify([amigos, conectado, nivel, pared, x0, recados, gaceta, paloma]);
    if (key === this.hecha) return;
    this.hecha = key;
    this.pared = pared;
    this.conectado = conectado;
    this.en = en;
    this.group.clear();
    const old = this.look;
    this.look = new Look(this.shared, old);
    // Quien ya estaba volando, sigue por donde iba.
    const antes = new Map(this.aves.map((a) => [a.id, a]));
    this.aves = [];
    this.nidos(amigos, conectado, nivel, recados.van);
    if (nivel) this.migas(conectado);
    // La suya, si la ha pintado: vive dentro, y sale por el arco a dar una vuelta de vez en cuando.
    if (paloma && nivel && conectado) this.aves.push(this.ave(MIA, pintada(paloma), null));
    this.aves.push(this.ave('carbon', 'carbon', null));
    this.aves.at(-1)!.queda = Infinity;
    // (De lejos, por el lado de su cartel.)
    this.aves.at(-1)!.lejos = -420;
    for (const a of this.aves) {
      const b = antes.get(a.id);
      if (!b || !(conectado || a.id === 'carbon' || b.recado || b.carta)) continue;
      Object.assign(a, sigue(b));
    }
    for (const a of this.aves) this.manda(a, recados.van.includes(a.id), recados.carga);
    if (nivel) {
      this.bravias(conectado, antes);
      this.mensajera(conectado ? recados.llega : null, amigos, antes.get(MENSAJERA));
      if (pared.posta !== undefined) this.carbon(gaceta, antes.get(GACETA));
    }
    old.dispose();
    this.update(0);
  }

  limpia(): void {
    if (!this.hecha) return;
    this.hecha = '';
    this.group.clear();
    this.aves = [];
    this.sitios = [];
  }

  // ---------- Montaje ----------

  /** Un trozo de la pared de los nidos (en píxeles de su dibujo), a `d` de hondo. */
  private trozo(x: number, y: number, w: number, h: number, d: number): Corners {
    const p = this.pared!;
    const X = (u: number) => (u - p.w / 2) / p.k;
    const Y = (v: number) => p.suelo - (p.h - v) / p.k;
    return [
      this.en(X(x), Y(y + h), d),
      this.en(X(x + w), Y(y + h), d),
      this.en(X(x + w), Y(y), d),
      this.en(X(x), Y(y), d),
    ];
  }

  private nidos(
    amigos: readonly AmigoPalomar[],
    conectado: boolean,
    nivel: number,
    van: readonly string[],
  ): void {
    const p = this.pared!;
    this.sitios = [];
    const n = nivel ? tramo(amigos.length) : 40;
    const huecos: Hueco[] = nivel ? nidosDe(n) : enteros();
    const b = new PixelBuffer(p.w, p.h);
    /** Los huecos con luz, y de quién son. */
    const encendidos: { x: number; y: number; w: number; h: number; de: number }[] = [];
    /** Las cartas de los retos pendientes, al pie de su nido. */
    const cartas: [number, number][] = [];
    const grande = n <= 16;
    if (grande)
      b.blit(
        memo(`palomar:mueble:${n}:${nivel > 2}`, () => mueble(n as 8 | 16, nivel > 2)),
        p.dx,
        p.dy,
      );
    amigos.slice(0, huecos.length).forEach((a, i) => {
      const h = huecos[i]!;
      const [x, y] = [h.x + p.dx, h.y + p.dy];
      const raza = plumaDe(a.id, a.paloma);
      const aqui = a.aqui && conectado && nivel > 0;
      const { ave, escudo } = grande ? DENTRO[n as 8 | 16] : { ave: [2, 2], escudo: [2, 9] };
      // (Hasta saber cuál es el suyo, la tabla vacía.)
      if (a.escudo && n === 8 && grande)
        b.blit(escudoGrande(a.escudo), x + escudo[0]!, y + escudo[1]!);
      else if (a.escudo) escudito(b, x + escudo[0]!, y + escudo[1]!, a.escudo);
      const [cw, ch, cx] = n > 16 ? [11, 9, 0] : n > 8 ? [16, 14, 1] : [21, 18, 3];
      this.sitios.push({
        id: a.id,
        x: x + (grande ? 0 : -1),
        y: y - 1,
        w: grande ? 27 : 13,
        h: grande ? 320 / n : 16,
      });
      if (a.carta && conectado && nivel)
        cartas.push(n > 16 ? [x + 5, y + 4] : [x + (n > 8 ? 11 : 13), y + (n > 8 ? 10 : 12)]);
      const tira = tiraNido(raza, grande);
      if (!aqui) {
        b.blit(tira.img.crop(NIDO.duerme * tira.w, 0, tira.w, tira.h), x + ave[0]!, y + ave[1]!);
        return;
      }
      encendidos.push({ x: x + cx, y: y + (grande ? 1 : 0), w: cw, h: ch - 1, de: huella(a.id) });
      const corners = this.trozo(x + ave[0]!, y + ave[1]!, tira.w, tira.h, DEPTH - 3);
      const mat = this.look.glow(tira.img, tira.n * 2);
      const m = mesh(quad(corners, this.look), mat);
      this.group.add(m);
      if (this.aves.length < VUELAN - 1 || van.includes(a.id))
        this.aves.push(this.ave(a.id, raza, { mesh: m, mat, n: tira.n, lado: false }));
    });
    const todo = this.trozo(0, 0, p.w, p.h, DEPTH - 1.2);
    this.group.add(
      mesh(
        quad(todo, this.look),
        this.look.surface(b, todo, { ambient: nivel ? SALA : ROTA, sun: nivel ? 0.55 : 0.25 }),
      ),
    );
    // (Delante de la paloma y de la luz, y con luz propia: que se lea también a oscuras.)
    if (cartas.length) {
      const c = new PixelBuffer(p.w, p.h);
      for (const [x, y] of cartas) c.blit(n > 8 ? cosas().cartita : cosas().carta, x, y);
      const corners = this.trozo(0, 0, p.w, p.h, DEPTH - 3.4);
      this.group.add(mesh(quad(corners, this.look), this.look.glow(c, 1)));
    }
    this.vela = null;
    if (!encendidos.length) return;
    // Todas en un dibujo por paso, puestos en fila; cada una va por el suyo, para que no tiemblen a la vez.
    const luz = new PixelBuffer(p.w * PASOS, p.h);
    for (let k = 0; k < PASOS; k++)
      for (const { x, y, w, h, de } of encendidos) {
        luz.blit(vela(w, h, (k + de) % PASOS), k * p.w + x, y);
        // La paja del borde, con la luz detrás.
        for (let i = 1; i < w - 1; i += 2) luz.set(k * p.w + x + i, y + h - 1, P.amber);
      }
    this.vela = this.look.glow(luz, PASOS);
    this.group.add(mesh(quad(this.trozo(0, 0, p.w, p.h, DEPTH - 2), this.look), this.vela));
  }

  /** Una posada en la barandilla del arco, a `dx` de su eje. */
  private barandilla(id: string, raza: Pluma, dx: number, luz = 0.7): Ave {
    const tira = tiraVuelo(raza);
    return this.posa(id, raza, this.enBarandilla(tira, dx), luz);
  }
  private enBarandilla(tira: Strip, dx: number): Punto {
    const p = this.pared!;
    return [
      (p.dx + ARCO.cx + dx + tira.w / 2 - p.w / 2) / p.k,
      p.suelo - (p.h - p.dy - ARCO.y1 + 8 + tira.h / 2) / p.k,
      DEPTH - 3,
    ];
  }

  /** Una posada, con el centro en ese punto. */
  private posa(
    id: string,
    raza: Ave['raza'],
    [x, y, z]: Punto,
    luz: number,
    k = this.pared!.k,
  ): Ave {
    const tira = tiraVuelo(raza);
    const [w, h] = [tira.w / 2 / k, tira.h / 2 / k];
    const corners: Corners = [
      this.en(x - w, y + h, z),
      this.en(x + w, y + h, z),
      this.en(x + w, y - h, z),
      this.en(x - w, y - h, z),
    ];
    const mat = this.look.surface(tira.img, corners, {
      ambient: [luz, luz * 0.92, luz],
      sun: 0.5,
      frames: tira.n * 2,
      noWeather: true,
    });
    const m = mesh(quad(corners, this.look), mat);
    this.group.add(m);
    const a = this.ave(id, raza, { mesh: m, mat, n: tira.n, lado: true });
    this.aves.push(a);
    return a;
  }

  /** Migas, a la derecha del arco. */
  private migas(conectado: boolean): void {
    const a = this.barandilla('migas', 'migas', 4);
    if (!conectado) a.queda = Infinity;
  }

  /** La que trae un reto: llega de lejos, espera en la barandilla y se va cuando se contesta. */
  private mensajera(
    de: string | null,
    amigos: readonly AmigoPalomar[],
    antes: Ave | undefined,
  ): void {
    if (de === null && (!antes || antes.modo === 'fuera')) return;
    const raza =
      de === null ? (antes!.raza as Pluma) : plumaDe(de, amigos.find((x) => x.id === de)?.paloma);
    const tira = tiraVuelo(raza);
    const a = this.barandilla(MENSAJERA, raza, -2 - tira.w, 1.05);
    a.casa = this.enBarandilla(tira, -2 - tira.w);
    this.espera(a, de !== null, antes);
  }

  /** Carbón con la gaceta: entra por delante, se posa en la posta y se va al leerla. */
  private carbon(hay: boolean, antes: Ave | undefined): void {
    if (!hay && (!antes || antes.modo === 'fuera')) return;
    const p = this.pared!;
    const tira = tiraVuelo('carbon');
    const k = scaleAt(PERCHA.z * APLASTA);
    const x = PERCHA.x - p.posta!.w / 2 + PERCHA.dx / k;
    const casa: Punto = [x, p.posta!.suelo - (PERCHA.alto + tira.h / 2) / k, PERCHA.z];
    const a = this.posa(GACETA, 'carbon', casa, 1.05, k);
    a.casa = casa;
    this.espera(a, hay, antes);
  }

  /** Quien viene a esperar con algo: llega de lejos si hace falta, y se va cuando ya no pinta nada. */
  private espera(a: Ave, hay: boolean, antes: Ave | undefined): void {
    if (antes) Object.assign(a, sigue(antes));
    a.queda = Infinity;
    if (hay && (!antes || antes.modo === 'va' || antes.modo === 'fuera')) {
      a.modo = 'vuelve';
      a.t = 0;
      a.sentido = Math.random() < 0.5 ? 1 : -1;
      a.de = this.lejos(a.sentido);
    } else if (!hay && a.modo !== 'va') {
      a.modo = 'va';
      a.t = 0;
      a.de = antes!.modo === 'posada' ? a.casa! : a.q;
    }
    a.recado = !hay;
    this.lleva(a, true);
  }

  /** Donde se pierden de vista, por detrás de la torre. */
  private lejos = (lado: number): Punto => [lado * LARGO, this.pared!.techo - 10, DEPTH + 14];

  /** Le da un recado a la paloma de un amigo, o se lo recoge (vuelve con la carta igualmente). */
  private manda(a: Ave, va: boolean, carga?: Recados['carga']): void {
    const antes = a.recado;
    a.recado = va;
    if (va) a.carga = carga;
    if (va && !antes) {
      if (a.modo === 'posada') this.echa(a);
      else if (a.modo === 'sale' || a.modo === 'gira') this.parte(a);
    } else if (!va && antes) {
      if (a.modo === 'sale') a.fin = 0;
      else if (a.modo === 'gira') a.fin = hasta(a, Math.PI);
    }
    if (a.carta) this.lleva(a, true);
  }

  /** Con la carta: media vuelta larga, por delante (que se vea), y hacia el lado al que va. */
  private parte(a: Ave): void {
    a.fin = hasta(a, a.sentido * 0.2 * Math.PI);
    a.vel = PRISA;
    if (a.modo === 'sale') Object.assign(a, { radio: 145, alto: entre(28, 48) });
    this.lleva(a, true);
  }

  /** La carta en la pata (o fuera). */
  private lleva(a: Ave, si: boolean): void {
    a.carta = si;
    if (!si) {
      if (a.sobre) a.sobre.visible = false;
      return;
    }
    if (a.sobre) return;
    const que = a.id === GACETA ? 'gaceta' : (a.carga ?? 'carta');
    const img = memo(`palomar:${que}`, () => cosas()[que]);
    const v = (x: number, y: number) => new Vector3(x, y, 0).add(LEJOS);
    const [w, h] = [img.w / 2, img.h / 2];
    const corners: Corners = [v(-w, -h), v(w, -h), v(w, h), v(-w, h)];
    // (Con luz propia: que se lea también de noche.)
    const m = mesh(quad(corners, this.look), this.look.glow(img, 1));
    m.frustumCulled = false;
    m.visible = false;
    this.group.add(m);
    a.sobre = m;
  }

  /** Las bravías: llegan de lejos al haber conexión, dan vueltas mientras dure y se van al perderla. */
  private bravias(conectado: boolean, antes: ReadonlyMap<string, Ave>): void {
    for (let i = 0; i < BRAVIAS; i++) {
      const b = antes.get(`bravia${i}`);
      const estaba = b && b.modo !== 'posada';
      if (!conectado && !estaba) continue;
      const a = this.ave(`bravia${i}`, 'bravia', null);
      a.lejos = i % 2 ? 460 : -460;
      a.queda = Infinity;
      if (estaba) {
        const { modo, t } = b;
        Object.assign(a, sigue(b), { queda: Infinity });
        // (Si se corta mientras llegaba, da la vuelta desde donde iba.)
        if (!conectado && modo === 'sale') Object.assign(a, { modo: 'entra', t: LLEGA_LEJOS - t });
        else if (conectado && modo === 'entra')
          Object.assign(a, { modo: 'sale', t: LLEGA_LEJOS - t });
        a.fin = conectado ? Infinity : 0;
      } else {
        // En dos grupos sueltos, cada uno hacia un lado, y por fuera de las demás.
        this.echa(a);
        a.sentido = i % 2 ? 1 : -1;
        a.a = Math.PI + (i >> 1) * 0.42 + entre(-0.08, 0.08);
        a.radio = entre(180, 225);
        a.alto = (i % 2 ? 20 : 85) + entre(-14, 14);
        a.vel = i % 2 ? 0.4 : 0.34;
        a.fin = Infinity;
      }
      this.aves.push(a);
    }
  }

  private ave(id: string, raza: Ave['raza'], posada: Ave['posada']): Ave {
    const tira = tiraVuelo(raza);
    const [w, h] = [tira.w / 2, tira.h / 2];
    const v = (x: number, y: number) => new Vector3(x, y, 0).add(LEJOS);
    const corners: Corners = [v(-w, -h), v(w, -h), v(w, h), v(-w, h)];
    const mat = this.look.surface(tira.img, corners, {
      ambient: FUERA,
      sun: 1,
      halo: 0,
      frames: tira.n * 2,
      noWeather: true,
    });
    const m = mesh(quad(corners, this.look), mat);
    m.visible = false;
    m.frustumCulled = false;
    this.group.add(m);
    return {
      id,
      raza,
      mesh: m,
      mat,
      n: tira.n,
      posada,
      modo: 'posada',
      queda: entre(2, 14),
      lejos: 0,
      t: 0,
      gesto: 0,
      a: 0,
      fin: 0,
      sentido: 1,
      radio: 0,
      alto: 0,
      vel: 0,
      fase: 0,
      recado: false,
      carta: false,
      carga: undefined,
      sobre: null,
      q: [0, 0, 0],
      de: [0, 0, 0],
      casa: null,
    };
  }

  // ---------- Movimiento ----------

  /** `carbon`: el cuervo se ha ido de su cartel. `quietas`: las velas, sin temblar. */
  update(dt: number, carbon = false, quietas = false): void {
    const p = this.pared;
    if (!p) return;
    if (!quietas && (this.aguanta -= dt) <= 0) {
      this.aguanta = entre(0.1, 0.32);
      this.paso = (this.paso + 1) % PASOS;
    }
    if (this.vela) this.vela.uniforms.uUvOffset!.value.x = this.paso / PASOS;
    const c = this.aves.find((a) => a.id === 'carbon');
    if (c?.modo === 'posada' && carbon) {
      this.echa(c);
      c.fin = Infinity;
    } else if (c?.modo === 'gira' && !carbon) c.fin = 0;
    for (const a of this.aves) {
      a.t += dt;
      a.queda -= dt;
      if (a.modo === 'posada' && a.queda <= 0) this.echa(a);
      // (Ya le han contestado: de vuelta.)
      if (a.modo === 'fuera' && !a.recado) {
        a.modo = 'vuelve';
        a.t = 0;
        a.de = this.lejos(a.sentido);
        // (El regalo se queda allí.)
        if (a.carga) this.lleva(a, false);
        a.carga = undefined;
      }
      const vuela = a.modo !== 'posada' && a.modo !== 'fuera';
      a.mesh.visible = vuela;
      if (a.posada) a.posada.mesh.visible = a.modo === 'posada';
      if (vuela) this.vuela(a, dt, p);
      else if (a.posada && (a.gesto -= dt) <= 0) this.gesto(a);
      if (a.sobre) this.conCarta(a);
    }
  }

  /** La carta, colgando de la que vuela o al lado de la que espera. */
  private conCarta(a: Ave): void {
    const posada = a.modo === 'posada';
    a.sobre!.visible = a.carta && a.modo !== 'fuera' && (!posada || !!a.casa);
    const [x, y, d] = posada && a.casa ? a.casa : a.q;
    // (Carbón, en el pico: posado mira a la derecha.)
    const [dx, dy] =
      a.id !== GACETA ? [0, a.carga ? 10 : posada ? 9 : 8] : posada ? [7, 1] : [0, 7];
    a.sobre!.position.copy(this.en(x + dx, y + dy, d - 0.6)).sub(LEJOS);
  }

  /** Echa a volar por el arco. */
  private echa(a: Ave): void {
    a.modo = 'sale';
    a.t = 0;
    a.sentido = Math.random() < 0.5 ? 1 : -1;
    a.a = Math.PI;
    a.fin = 2 * Math.PI * (1 + Math.floor(Math.random() * 3));
    a.radio = entre(142, 190);
    a.alto = entre(-10, 120);
    a.vel = entre(0.42, 0.62);
    a.fase = entre(0, 6);
    if (a.recado) this.parte(a);
  }

  /** Otra postura en el nido (o en la barandilla). */
  private gesto(a: Ave): void {
    const s = a.posada!;
    // (Con el periódico en el pico, quieto.)
    if (a.raza === 'carbon') return void (a.gesto = Infinity);
    const r = Math.random();
    a.gesto = entre(0.8, 3.5);
    let f: number;
    if (s.lado) {
      f = r < 0.4 ? VUELO.posa : r < 0.65 ? VUELO.mira : r < 0.85 ? VUELO.pica : VUELO.hincha;
      if (Math.random() < 0.25) f += s.n;
    } else {
      f = r < 0.45 ? NIDO.frente : r < 0.6 ? NIDO.izq : r < 0.75 ? NIDO.der : NIDO.arrulla;
      if (r > 0.92) {
        f = NIDO.parpadea;
        a.gesto = 0.18;
      }
    }
    s.mat.uniforms.uUvOffset!.value.x = f / (s.n * 2);
  }

  /** Dónde está en la vuelta: por detrás pasa bien hondo; por delante, cerca del corte. */
  private vuelta(a: Ave, p: Pared): [number, number, number] {
    const c = Math.cos(a.a);
    return [
      Math.sin(a.a) * a.radio,
      p.techo + a.alto + Math.sin(a.a * 1.3 + a.fase) * 16,
      // (Con la carta, más cerca: que se vea pasar.)
      c > 0 ? -c * a.radio * (a.carta ? 0.6 : 0.35) : -c * a.radio * 0.9,
    ];
  }

  private vuela(a: Ave, dt: number, p: Pared): void {
    // De dónde sale: del arco o de lejos.
    const cuervo = a.raza === 'carbon';
    const arco: Punto = a.casa ?? [
      a.lejos,
      p.suelo - (p.h - p.dy - (ARCO.y0 + ARCO.y1) / 2) / p.k,
      DEPTH + 10,
    ];
    const x0 = a.mesh.position.x;
    let q = this.vuelta(a, p);
    if (a.modo === 'gira') {
      const paso = a.vel * dt;
      a.a += paso * a.sentido;
      a.fin -= paso;
      q = this.vuelta(a, p);
      if (a.fin <= 0) {
        a.modo = a.recado ? 'va' : 'entra';
        a.t = 0;
        a.de = q;
      }
    } else if (a.modo === 'va' || a.modo === 'vuelve') {
      const k = Math.min(1, a.t / RECADO);
      const [de, al] = [a.de, a.modo === 'va' ? this.lejos(a.sentido) : arco];
      // (Se va cada vez más deprisa; al volver, frena para posarse.)
      const s = a.modo === 'va' ? k * k : 1 - (1 - k) * (1 - k);
      q = [0, 1, 2].map((i) => de[i]! + (al[i]! - de[i]!) * s) as Punto;
      // (Por detrás de la torre hasta el hueco del arco.)
      if (a.id === MENSAJERA) q[2] = DEPTH + (Math.abs(q[0] - a.casa![0]) > 8 ? 8 : -3);
      // (Y Carbón, por delante de todo hasta entrar en la posta.)
      if (a.id === GACETA)
        q[2] = PERCHA.z * suave(Math.max(0, 1 - Math.abs(q[0] - a.casa![0]) / 80));
      if (k === 1) {
        const llega = a.modo === 'vuelve';
        a.modo = llega ? 'posada' : 'fuera';
        a.t = 0;
        if (llega && !a.casa) {
          a.carta = false;
          a.queda = a.recado ? 0 : this.conectado ? entre(8, 30) : Infinity;
        }
      }
    } else {
      const dura = a.lejos && !cuervo ? LLEGA_LEJOS : LLEGA;
      const k = suave(Math.min(1, a.t / dura));
      const lejos = a.modo === 'sale' ? k : 1 - k;
      q = [0, 1, 2].map((i) => arco[i]! + (q[i]! - arco[i]!) * lejos) as typeof q;
      if (a.t >= dura) {
        if (a.modo === 'entra') {
          a.modo = 'posada';
          a.carta = false;
          a.queda = a.recado ? 0 : a.lejos ? Infinity : entre(8, 30);
        } else a.modo = 'gira';
        a.t = 0;
      }
    }
    a.q = q;
    a.mesh.position.copy(this.en(...q)).sub(LEJOS);
    const izq = a.mesh.position.x < x0;
    // Aletea y, a ratos, planea.
    const planea = Math.sin(a.t * 0.9 + a.fase) > 0.55;
    const aleteo = Math.floor(a.t * 10) % 4;
    const f = cuervo
      ? RAVEN_F.fly + (planea ? 0 : aleteo >> 1)
      : planea
        ? VUELO.plana
        : [VUELO.sube, VUELO.plana, VUELO.baja, VUELO.plana][aleteo]!;
    a.mat.uniforms.uUvOffset!.value.x = (f + (izq ? a.n : 0)) / (a.n * 2);
  }

  /** El amigo cuyo nido cae en ese punto de la pared (en el mundo, respecto al eje de la torre). */
  quien(x: number, y: number): { id: string; x: number; y: number; w: number; h: number } | null {
    const p = this.pared;
    if (!p) return null;
    const u = x * p.k + p.w / 2;
    const v = p.h - (p.suelo - y) * p.k;
    const s = this.sitios.find((r) => u >= r.x && u < r.x + r.w && v >= r.y && v < r.y + r.h);
    return s
      ? {
          id: s.id,
          x: (s.x - p.w / 2) / p.k,
          y: p.suelo - (p.h - s.y) / p.k,
          w: s.w / p.k,
          h: s.h / p.k,
        }
      : null;
  }
}
