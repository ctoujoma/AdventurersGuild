/**
 * Los especiales y las reacciones de los nuestros en el asalto, con los gestos y los efectos de las
 * demás peleas (`visor/gestos.ts`, `visor/reacciones.ts`; usuario, 28 dic: «el combate no es igual
 * que en otros sitios»). Aquí se apunta lo que hace cada uno según el registro y, en cada
 * fotograma, sale cómo se mueve y lo que se ve; lo pinta `raid.ts`.
 *
 * El registro llega `ANTES` segundos antes de verse: una reacción empieza un poco antes de parar.
 */
import { FEET_Y, type FightPose } from '../../art/heroes/hero';
import { PixelBuffer } from '../../art/pixel';
import type { AbilityId } from '../../core/fight';
import { RESPUESTAS, type RespuestaId } from '../../core/clases';
import type { RaidEntry } from '../../core/model';
import type { ColorR3 } from '../../core/movimientos';
import { t as tx } from '../../textos';
import type { Act } from '../visor/replay';
import type { Actor, Actores, Puesto } from '../visor/galeria';
import {
  GESTOS,
  duraDe,
  espejo,
  espejoSpr,
  fxCarga,
  posturaCarga,
  type Gesto,
  type Sitio,
} from '../visor/gestos';
import { GOLPE_FX, golpeFx } from '../visor/jefe-vivo';
import { luzAt } from '../visor/luz';
import { REACCIONES } from '../visor/reacciones';
import { drawFxGlow, drawFxScene, drawFxSuelo, type Fx } from '../visor/vfx';
import type { Spr } from '../visor/vfx-util';

/** Lo que el registro va por delante de lo que se ve (s): lo que tarda en verse venir una parada. */
export const ANTES = REACCIONES.interponerse.pega;
/** Lo que dura el «¡Parado!» (s; como `PARADO` en el visor). */
const PARADO = 0.9;
/** De noche y sin nubes: la luz del polvo y las flechas. */
const NOCHE = luzAt(22, { rain: 0, fog: 0, cloud: 0 });

/** Uno en la escena: sus pies (en el mundo), su planta y su dibujo en cada postura. */
export interface Figura {
  x: number;
  y: number;
  floor: number;
  suyo: boolean;
  dibujo: Record<FightPose, PixelBuffer>;
}
/** Cómo se mueve uno por un gesto: hacia dónde mira y lo de `Actor`, ya con su lado. */
export interface Movido {
  dir: 1 | -1;
  pose?: FightPose;
  duele?: boolean;
  dx: number;
  dy: number;
  oculto?: boolean;
}

interface Carga {
  at: number;
  skill: AbilityId;
  to?: string;
  /** Lo que avisa; sin él, sale sin avisar. */
  warn: number;
  lost?: number;
}
interface Reaccion {
  at: number;
  id: RespuestaId;
  foe?: string;
  al: string;
  magia?: true;
}
interface Suyo {
  cargas: Carga[];
  reaccion?: Reaccion;
  parado?: { at: number; color: ColorR3; foe: string };
}

/** Un gesto en marcha: con quién, dónde y lo que mueve. */
interface EnMarcha {
  g: Gesto;
  id: string;
  foe: string;
  ally: string;
  dir: 1 | -1;
  d: Sitio;
  u: number;
  carga?: number;
  act: Actores;
  reaccion?: Reaccion;
}

export class GestosAsalto {
  private de = new Map<string, Suyo>();
  /** A quién iba lo que avisa cada bandido. */
  private avisa = new Map<string, string>();
  private golpes: { id: string; aim: string[]; act: Act }[] = [];
  private marcha: EnMarcha[] = [];
  private capa: { b: PixelBuffer; c: HTMLCanvasElement } | null = null;

  constructor(private bandido: (id: string) => boolean) {}

  private suyo(id: string): Suyo {
    let x = this.de.get(id);
    if (!x) this.de.set(id, (x = { cargas: [] }));
    return x;
  }

  /** Un suceso más del registro (en su orden). */
  feed(e: RaidEntry): void {
    const at = e.t;
    switch (e.kind) {
      case 'carga':
        if (this.bandido(e.from)) return;
        this.suyo(e.from).cargas = [
          { at, skill: e.skill, warn: e.warn, ...(e.to ? { to: e.to } : {}) },
        ];
        return;
      case 'lost': {
        const c = this.de.get(e.from)?.cargas[0];
        if (c) c.lost ??= at;
        return;
      }
      case 'skill': {
        if (this.bandido(e.from) || !GESTOS[e.skill]) return;
        const c = this.de.get(e.from)?.cargas[0];
        // Lo que se estaba cargando: sigue su curso, con el momento justo en que sale.
        if (c?.warn && c.skill === e.skill && c.lost === undefined)
          c.warn = Math.max(0.1, at - c.at);
        else
          this.suyo(e.from).cargas = [
            { at, skill: e.skill, warn: 0, ...(e.to ? { to: e.to } : {}) },
          ];
        return;
      }
      case 'intent': {
        const a = e.to.find((id) => !this.bandido(id));
        if (a) this.avisa.set(e.from, a);
        else this.avisa.delete(e.from);
        return;
      }
      case 'respond':
        // Una verde sin nada que parar: limpia lo que ya tenían (en falso, `fallo` la quita).
        if (RESPUESTAS[e.response].color === 'verde')
          this.suyo(e.from).reaccion = {
            at,
            id: e.response,
            al: e.to && !this.bandido(e.to) ? e.to : e.from,
          };
        return;
      case 'fallo': {
        const x = this.de.get(e.from);
        if (x?.reaccion?.at === at) delete x.reaccion;
        return;
      }
      case 'answer': {
        if (this.bandido(e.from)) return;
        const x = this.suyo(e.from);
        if (e.color) x.parado = { at, color: e.color, foe: e.to };
        if (e.by in RESPUESTAS)
          x.reaccion = {
            at,
            id: e.by as RespuestaId,
            foe: e.to,
            al: this.avisa.get(e.to) ?? e.from,
            ...(e.move === 'conjuro' ? { magia: true as const } : {}),
          };
        return;
      }
      case 'unleash':
        if (!this.bandido(e.from)) return;
        this.golpes.push({
          id: e.from,
          aim: e.to.filter((id) => !this.bandido(id)),
          act: {
            at,
            kind: 'fuerte',
            blows: [],
            move: e.move,
            ...(e.name ? { name: e.name } : {}),
          },
        });
    }
  }

  /** Si ese golpe es de un gesto que se está viendo (ya trae su dibujo). */
  esSuyo(id: string): boolean {
    return this.marcha.some((m) => m.id === id && m.carga === undefined);
  }

  /** Lo que hace cada uno en el segundo `t`. */
  mueve(t: number, figura: (id: string) => Figura | null): Map<string, Movido> {
    const out = new Map<string, Movido>();
    this.marcha = [];
    const todos = new Map<string, Figura>();
    this.figuras = todos;
    for (const id of this.quienes) {
      const f = figura(id);
      if (f) todos.set(id, f);
    }
    for (const [id, x] of this.de) {
      const yo = todos.get(id);
      const m = yo && this.gestoDe(id, x, yo, t);
      if (m) this.marcha.push(m);
    }
    const pon = (id: string, a: Actor | undefined, dir: 1 | -1, mira: 1 | -1) => {
      if (!a) return;
      const pose: FightPose | undefined =
        a.pose ??
        (a.foe === 'strike'
          ? 'strike'
          : a.foe === 'windup'
            ? 'windup'
            : a.foe
              ? 'ready'
              : undefined);
      out.set(id, {
        dir: mira,
        dx: dir * (a.dx ?? 0),
        dy: a.dy ?? 0,
        ...(pose ? { pose } : {}),
        ...(a.foe === 'hurt' ? { duele: true } : {}),
        ...(a.oculto ? { oculto: true } : {}),
      });
    };
    for (const m of this.marcha) {
      const atras = -m.dir as 1 | -1;
      if (m.act.grupo)
        for (const [id, f] of todos)
          if (f.suyo && f.floor === todos.get(m.id)!.floor) pon(id, m.act.grupo, m.dir, m.dir);
      if (m.ally !== m.id) pon(m.ally, m.act.segundo, m.dir, m.dir);
      pon(m.foe, m.act.enemigo, m.dir, atras);
    }
    // (Lo suyo manda sobre lo que le hagan los demás.)
    for (const m of this.marcha) pon(m.id, m.act.heroe ?? {}, m.dir, m.dir);
    this.movidos = out;
    return out;
  }
  private figuras = new Map<string, Figura>();
  private movidos = new Map<string, Movido>();
  /** Todos los que pelean (lo pone el asalto al empezar). */
  quienes: readonly string[] = [];

  /** El temblor de la escena ahora (px). */
  get tiembla(): number {
    return this.marcha.reduce((n, m) => Math.max(n, m.act.tiembla ?? 0), 0);
  }

  /** El que tiene en frente: a por quien va o, si ya no está, el bandido en pie más cercano. */
  private enFrente(yo: Figura, to: string | undefined): string | null {
    const f = to ? this.figuras.get(to) : undefined;
    if (f && !f.suyo && f.floor === yo.floor) return to!;
    let best: string | null = null;
    let bd = 160;
    for (const [id, o] of this.figuras) {
      const d = Math.abs(o.x - yo.x);
      if (o.suyo || o.floor !== yo.floor || d >= bd) continue;
      bd = d;
      best = id;
    }
    return best;
  }

  private gestoDe(id: string, x: Suyo, yo: Figura, t: number): EnMarcha | null {
    const con = (
      g: Gesto,
      u: number,
      to: string | undefined,
      ally: string | undefined,
      carga?: number,
    ): EnMarcha | null => {
      const foe = this.enFrente(yo, to);
      if (!foe) return null;
      const e = this.figuras.get(foe)!;
      const dir = e.x >= yo.x ? 1 : -1;
      const otro = [...this.figuras].find(
        ([o, f]) => o !== id && f.suyo && f.floor === yo.floor,
      )?.[0];
      const al = ally && this.figuras.get(ally)?.floor === yo.floor ? ally : (otro ?? id);
      const d: Sitio = { x0: yo.x, dist: Math.abs(e.x - yo.x) };
      const act = carga === undefined ? g.accion(u, d) : { heroe: posturaCarga(g, carga) };
      return { g, id, foe, ally: al, dir, d, u, act, ...(carga === undefined ? {} : { carga }) };
    };
    const re = x.reaccion;
    if (re) {
      const g = REACCIONES[re.id];
      const u = t - re.at + g.pega;
      if (u >= 0 && u < duraDe(g)) {
        const m = con(g, u, re.foe, re.al);
        if (m) {
          const al = m.dir * (this.figuras.get(m.ally)!.x - yo.x);
          m.act = g.accion(u, { ...m.d, al });
          m.reaccion = re;
          return m;
        }
      }
    }
    const c = x.cargas[0];
    const g = c && GESTOS[c.skill];
    if (!c || !g || t < c.at || (c.lost !== undefined && t >= c.lost)) return null;
    const suyo = c.to && this.figuras.get(c.to)?.suyo ? c.to : undefined;
    const u = t - (c.at + c.warn) + g.pega;
    if (u < 0) return con(g, 0, c.to, suyo, (t - c.at) / Math.max(0.1, c.warn - g.pega));
    return u < duraDe(g) ? con(g, u, c.to, suyo) : null;
  }

  /** Dónde se le ve (con lo que se ha movido), en px de la vista. */
  private spr(id: string, dir: 1 | -1, ox: number, oy: number): Spr {
    const f = this.figuras.get(id)!;
    const m = this.movidos.get(id);
    return {
      img: f.dibujo[m?.pose ?? 'ready'],
      x: Math.round(f.x + (m?.dx ?? 0) - ox),
      feet: Math.round(f.y + (m?.dy ?? 0) - oy),
      fx: 9,
      fy: FEET_Y,
      left: (m?.dir ?? dir) < 0,
    };
  }

  /** Lo que se ve ahora, en px de la vista (`ox`, `oy`: su esquina en el mundo). */
  private efectos(t: number, ox: number, oy: number): Fx[] {
    const out: Fx[] = [];
    for (const m of this.marcha) {
      const c0 = m.d.x0 - ox;
      const atras = -m.dir as 1 | -1;
      const local = (id: string, dir: 1 | -1) => {
        const s = this.spr(id, dir, ox, oy);
        return m.dir < 0 ? espejoSpr(s, c0) : s;
      };
      const yo = this.figuras.get(m.id)!;
      const enSala = [...this.figuras].filter(([, f]) => f.floor === yo.floor);
      const otro = enSala.find(([id, f]) => !f.suyo && id !== m.foe)?.[0];
      const p: Puesto = {
        heroe: local(m.id, m.dir),
        enemigo: local(m.foe, atras),
        segundo: local(m.ally, m.dir),
        floor: Math.round(yo.y - oy),
        dir: 1,
        color: m.g.color,
        ...(m.reaccion
          ? {
              grupo: enSala.filter(([, f]) => f.suyo).map(([id]) => local(id, m.dir)),
              ...(otro ? { otro: local(otro, atras) } : {}),
              ...(m.reaccion.magia ? { magia: true } : {}),
            }
          : {}),
      };
      const d = { ...m.d, x0: c0 };
      const fx = m.carga === undefined ? m.g.fx(p, m.u, d) : fxCarga(m.g, p, m.carga, t);
      out.push(...fx.map((f) => (m.dir < 0 ? espejo(f, c0) : f)));
    }
    this.golpes = this.golpes.filter((g) => t - g.act.at < GOLPE_FX);
    this.golpes.forEach((g, i) => {
      const yo = this.figuras.get(g.id);
      const s = t - g.act.at;
      if (!yo || s < -0.35) return;
      const heroes = [...this.figuras].filter(([, f]) => f.suyo && f.floor === yo.floor);
      if (!heroes.length) return;
      const media = heroes.reduce((a, [, f]) => a + f.x, 0) / heroes.length;
      // (`dir`: 1, los enemigos a la derecha del grupo.)
      const dir = yo.x >= media ? 1 : -1;
      out.push(
        ...golpeFx(
          undefined,
          { ...g.act, aim: g.aim.map((id) => heroes.findIndex(([o]) => o === id)) },
          s,
          this.spr(g.id, -dir as 1 | -1, ox, oy),
          {
            floor: Math.round(yo.y - oy),
            dir,
            heroes: heroes.map(([id]) => this.spr(id, dir as 1 | -1, ox, oy)),
            agua: false,
          },
          Math.round(g.act.at * 10) * 7 + i,
        ),
      );
    });
    for (const [id, x] of this.de) {
      const pd = x.parado;
      const f = pd && this.figuras.get(id);
      if (!pd || !f || t < pd.at || t >= pd.at + PARADO) continue;
      const e = this.figuras.get(pd.foe);
      const re = this.marcha.some((m) => m.id === id && m.reaccion);
      out.push({
        k: 'parado',
        x: Math.round(f.x - ox) + (e && e.x < f.x ? -12 : 12),
        y: Math.round(f.y - oy) - (re ? 26 : 14),
        floor: Math.round(f.y - oy),
        color: pd.color,
        a: (t - pd.at) / PARADO,
        seed: Math.round(pd.at * 10),
        texto: tx('ficha.combate.parado'),
        ...(re ? { corto: true } : {}),
      });
    }
    return out;
  }

  /** Los pinta sobre la escena, más lo que haya de `mas` (los estados que llevan encima). */
  pinta(
    ctx: CanvasRenderingContext2D,
    t: number,
    px: number,
    py: number,
    w: number,
    h: number,
    mas: (spr: (id: string) => Spr | null) => Fx[],
  ): void {
    const ox = Math.round(px);
    const oy = Math.round(py);
    const fx = [
      ...mas((id) => (this.figuras.has(id) ? this.spr(id, 1, ox, oy) : null)),
      ...this.efectos(t, ox, oy),
    ];
    if (!fx.length) return;
    const W = Math.ceil(w);
    const H = Math.ceil(h);
    let k = this.capa;
    if (!k || k.b.w !== W || k.b.h !== H) {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      k = this.capa = { b: new PixelBuffer(W, H), c };
    }
    k.b.data.fill(0);
    drawFxSuelo(k.b, fx, NOCHE);
    drawFxScene(k.b, fx, NOCHE);
    drawFxGlow(k.b, fx, NOCHE);
    const cx = k.c.getContext('2d');
    if (!cx) return;
    const img = cx.createImageData(W, H);
    img.data.set(new Uint8Array(k.b.data.buffer, k.b.data.byteOffset, k.b.data.byteLength));
    cx.putImageData(img, 0, 0);
    ctx.drawImage(k.c, 0, 0);
  }
}
