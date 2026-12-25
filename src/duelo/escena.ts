/**
 * La escena del duelo: los tuyos siempre a la izquierda y los del rival a la derecha, con los
 * muñecos, los especiales y los efectos del visor de las expediciones (`world/visor/`). El visor
 * solo sabe de héroes contra enemigos dibujados, así que aquí se colocan y se mueven aparte; lo
 * demás (el paisaje, `GESTOS`, `drawFx…`) es lo del juego.
 */
import { generateLook, FEET_Y, HAND, fightSprites } from '../art/heroes/hero';
import type { FightPose, HeroLook } from '../art/heroes/hero';
import { FAMILY_HEX } from '../art/intenciones';
import { rgba, type PixelBuffer } from '../art/pixel';
import type { ArmaId } from '../core/armas';
import { RESPUESTAS } from '../core/clases';
import { STEP, alive, type Unit } from '../core/fight';
import { GOLPE } from '../core/filas';
import { type Bando, type Duelo, type SucesoDuelo } from '../core/duelo';
import { t } from '../textos';
import { giroDe, pegaMano, posturaDe, tiroDe } from '../world/enMano';
import { colorHeroe } from '../world/intenciones';
import { manoDe } from '../world/armaMano';
import type { Encuadre } from '../world/visor/encuadre';
import { Visor } from '../world/visor/escena';
import { escenaDe, type Actor, type Puesto } from '../world/visor/galeria';
import { SWING, shadow } from '../world/visor/gente';
import {
  GESTOS,
  cabeza,
  duraDe,
  espejo,
  espejoSpr,
  fxCarga,
  posturaCarga,
  type Gesto,
} from '../world/visor/gestos';
import { tintColor, type Luz } from '../world/visor/luz';
import { digits, luzKey, palabra, put, putRot, tinted } from '../world/visor/pintar';
import { drawFxGlow, drawFxScene, drawFxSuelo, type Fx } from '../world/visor/vfx';
import type { EstadoR3 } from '../world/visor/vfx-r3';
import type { Spr } from '../world/visor/vfx-util';

/** Lo que se ve subir una cifra o una palabra (s) y lo que dura un golpe. */
const SUBE = 0.9;
const PEGA = 0.32;
/** Lo que tarda en caer (s). */
const CAE = 0.45;

interface Munieco {
  id: string;
  /** Hacia dónde mira: 1, los tuyos; -1, los del rival. */
  dir: 1 | -1;
  n: number;
  look: HeroLook;
  arma: ArmaId | undefined;
  /** De dónde a dónde va, y cuándo (s de pelea). `vuelve`: cuándo empieza a volver. */
  viaje?: { de: number; a: number; t0: number; t1: number; vuelve?: number; t2?: number };
  pega?: { t: number; to: string };
  tocado?: number;
  cae?: number;
  gesto?: { g: Gesto; t: number; to?: string };
}

interface Cifra {
  id: string;
  texto: string;
  t: number;
  color: string;
  palabra: boolean;
}

export class EscenaDuelo {
  private visor: Visor;
  private readonly gente = new Map<string, Munieco>();
  private cifras: Cifra[] = [];
  private destellos: { fx: (u: number) => Fx[]; t: number; dura: number }[] = [];
  private visto = 0;
  private readonly cools = new Map<string, number>();
  /** Dónde está cada uno en el lienzo (para tocarlo). */
  readonly sitios = new Map<string, { x: number; feet: number }>();
  /** El elegido: se ve a quién apunta. */
  elegido: string | null = null;

  constructor(
    private e: Encuadre,
    readonly duelo: Duelo,
    yo: Bando,
  ) {
    this.visor = new Visor(e);
    for (const b of ['a', 'b'] as Bando[])
      duelo.heroesDe[b].forEach((h, n) => {
        this.gente.set(h.id, {
          id: h.id,
          dir: b === yo ? 1 : -1,
          n,
          look: generateLook(h.seed, h.cls, h.sex),
          arma: h.serie,
        });
      });
  }

  /** El hueco ha cambiado de tamaño. */
  encuadra(e: Encuadre): void {
    this.e = e;
    this.visor = new Visor(e);
    for (const m of this.gente.values()) m.viaje = undefined;
  }

  lookDe(id: string): HeroLook {
    return this.gente.get(id)!.look;
  }

  /** Quién hay en ese punto del lienzo. */
  en(x: number, y: number): string | null {
    let mejor: string | null = null;
    let d = 14;
    for (const [id, s] of this.sitios) {
      const k = Math.abs(s.x - x) + Math.max(0, Math.abs(s.feet - 14 - y) - 14);
      if (k < d) [mejor, d] = [id, k];
    }
    return mejor;
  }

  // ---------- Dónde están ----------

  /** Píxeles entre la primera línea y el centro, y entre las dos líneas de un bando. */
  private get medidas(): { hueco: number; entre: number; frente: number } {
    const w = Math.min(this.e.w, 300);
    return { hueco: w * 0.17, entre: w * 0.14, frente: 14 };
  }

  private fila(u: Unit, m: Munieco): number {
    // Los de la misma línea, separados.
    const mismos = [...this.gente.values()].filter(
      (x) => x.dir === m.dir && this.duelo.unit(x.id)!.row === u.row,
    );
    const k = mismos.findIndex((x) => x.id === m.id) - (mismos.length - 1) / 2;
    return k;
  }

  private casa(m: Munieco): number {
    const u = this.duelo.unit(m.id)!;
    const { hueco, entre } = this.medidas;
    const c = this.e.w / 2;
    return c - m.dir * (hueco + entre * (u.row ?? 0) + this.fila(u, m) * 12);
  }

  private altura(m: Munieco): number {
    return Math.round(this.fila(this.duelo.unit(m.id)!, m) * 9);
  }

  private donde(m: Munieco, s: number): { x: number; anda: boolean } {
    const v = m.viaje;
    if (!v) return { x: this.casa(m), anda: false };
    const va = (de: number, a: number, t0: number, t1: number) =>
      de + (a - de) * Math.max(0, Math.min(1, (s - t0) / Math.max(0.01, t1 - t0)));
    if (v.vuelve !== undefined && s > v.vuelve)
      return { x: va(v.a, v.de, v.vuelve, v.t2!), anda: s < v.t2! };
    return { x: va(v.de, v.a, v.t0, v.t1), anda: s < v.t1 };
  }

  // ---------- Lo que pasa ----------

  private suceso(e: SucesoDuelo): void {
    const s = e.step * STEP;
    const de = this.gente.get(e.from)!;
    const cifra = (id: string, texto: string, color: string, pal = false) =>
      this.cifras.push({ id, texto, color, t: s, palabra: pal });
    switch (e.kind) {
      case 'trip': {
        const to = this.gente.get(e.to)!;
        const x = this.donde(de, s).x;
        const { frente } = this.medidas;
        const c = this.e.w / 2;
        const a = e.frente
          ? c - de.dir * (frente + de.n * 5)
          : this.donde(to, s).x - de.dir * (22 + de.n * 4);
        de.viaje = {
          de: x,
          a,
          t0: s,
          t1: s + e.go,
          ...(e.stay ? {} : { vuelve: s + e.go + GOLPE, t2: s + e.go + GOLPE + e.back }),
        };
        return;
      }
      case 'line':
        de.viaje = { de: this.donde(de, s).x, a: this.casa(de), t0: s, t1: s + 0.5 };
        return;
      case 'hit': {
        const n = Math.max(0, Math.round(e.amount));
        // Lo que quitan gota a gota el veneno y el fuego: se ve en la vida, sin cifra.
        if (e.quema || (n > 0 && n < 4)) return;
        const tuyo = this.gente.get(e.to)!.dir === 1;
        cifra(e.to, String(n), e.crit ? '#fee761' : tuyo ? '#ff6b74' : '#ffffff');
        this.gente.get(e.to)!.tocado = s;
        return;
      }
      case 'miss':
        cifra(e.to, t(`ficha.combate.${e.dodge ? 'esquiva' : 'falla'}`), '#c0cbdc', true);
        return;
      case 'heal':
        cifra(e.to, String(Math.round(e.dealt)), '#63c74d');
        return;
      case 'raise':
        this.gente.get(e.to)!.cae = undefined;
        return;
      case 'down':
        this.gente.get(e.to)!.cae = s;
        return;
      case 'skill': {
        const g = GESTOS[e.skill];
        if (g) de.gesto = { g, t: s - g.pega, ...(e.to ? { to: e.to } : {}) };
        return;
      }
      case 'answer': {
        cifra(e.to, t('ficha.combate.parado'), '#ffffff', true);
        const color = e.color ?? 'rojo';
        this.destellos.push({
          t: s,
          dura: 0.8,
          fx: (u) => {
            const p = this.sitios.get(e.to);
            if (!p) return [];
            return [
              { k: 'parado', x: p.x, y: p.feet - 14, floor: p.feet, color, a: u, seed: e.step },
            ];
          },
        });
        return;
      }
      case 'fallo':
        cifra(e.from, t('ficha.combate.fallo'), FAMILY_HEX[RESPUESTAS[e.response].color], true);
        return;
    }
  }

  /** Lo nuevo desde la última vez. */
  private alDia(): void {
    const ev = this.duelo.events;
    for (; this.visto < ev.length; this.visto++) this.suceso(ev[this.visto]!);
    // Un golpe normal es cuando le vuelve a contar el ritmo (los especiales tienen su gesto).
    const ahora = this.duelo.step * STEP;
    for (const u of this.duelo.units) {
      const antes = this.cools.get(u.id);
      this.cools.set(u.id, u.cool);
      if (antes === undefined || u.cool <= antes + 0.2 || !alive(u)) continue;
      for (let i = ev.length - 1; i >= 0 && ahora - ev[i]!.step * STEP < 0.3; i--) {
        const e = ev[i]!;
        if ((e.kind !== 'hit' && e.kind !== 'miss') || e.from !== u.id) continue;
        this.gente.get(u.id)!.pega = { t: ahora, to: e.to };
        break;
      }
    }
  }

  // ---------- Pintar ----------

  /** El cuadro: `s`, segundos de pelea (con lo que va de paso); `reloj`, el de la escena. */
  pinta(s: number, reloj: number): PixelBuffer {
    this.alDia();
    const { e, duelo } = this;
    const v = { heading: 'bosque' as const, hour: 13 };
    const m = escenaDe(v);
    const b = this.visor.frame(m, reloj, { hour: v.hour });
    const l = this.visor.luz(m, { hour: v.hour });
    const suelo = e.feet;

    const todos = [...this.gente.values()].sort((x, y) => this.altura(x) - this.altura(y));
    const caidos = todos.filter((x) => x.cae !== undefined);
    const enPie = todos.filter((x) => x.cae === undefined);

    // Dónde queda cada uno, con lo que le mueve su gesto o el del que le pega.
    const base = new Map<string, Spr>();
    for (const x of todos)
      base.set(x.id, {
        img: fightSprites(x.look).ready,
        x: Math.round(this.donde(x, s).x),
        feet: suelo + this.altura(x),
        fx: 9,
        fy: FEET_Y,
        left: x.dir < 0,
      });
    const actores = new Map<string, Actor>();
    const fxs: Fx[] = [];
    const gestos: { x: Munieco; g: Gesto; u: number; k?: number; ids: string[] }[] = [];
    for (const x of enPie) {
      const av = duelo.avisoVisible(duelo.unit(x.id)!);
      const g = av && GESTOS[av.id];
      if (av && g) {
        // Su acción empieza un poco antes de que salga (`pega`), como en las expediciones.
        const u = g.pega - av.left;
        const a = this.actor(x, g, u, av.to, base);
        gestos.push({ x, g, u, ids: av.to, ...(u < 0 ? { k: av.k } : {}) });
        actores.set(x.id, u < 0 ? posturaCarga(g, av.k) : a.heroe);
        if (u >= 0 && a.enemigo && av.to[0]) actores.set(av.to[0], a.enemigo);
        x.gesto = undefined;
      } else if (x.gesto) {
        const u = s - x.gesto.t;
        if (u >= duraDe(x.gesto.g)) x.gesto = undefined;
        else {
          const ids = x.gesto.to ? [x.gesto.to] : [];
          const a = this.actor(x, x.gesto.g, u, ids, base);
          gestos.push({ x, g: x.gesto.g, u, ids });
          actores.set(x.id, a.heroe);
          if (a.enemigo && ids[0]) actores.set(ids[0], a.enemigo);
        }
      }
    }
    const spr = new Map<string, Spr>();
    for (const x of enPie) {
      const a = actores.get(x.id) ?? this.suelto(x, s);
      const p = base.get(x.id)!;
      const pose = posturaDe(manoDe({ cls: '', arma: x.arma }), a.pose ?? 'ready');
      const tira = x.tocado !== undefined && s - x.tocado < 0.16 ? -2 * x.dir : 0;
      spr.set(x.id, {
        ...p,
        img: tinted(fightSprites(x.look)[pose], l, luzKey(l)),
        x: Math.round(p.x + x.dir * (a.dx ?? 0) + tira),
        feet: Math.round(p.feet + (a.dy ?? 0)),
      });
    }
    for (const G of gestos) fxs.push(...this.efectos(G, spr, base, s));
    for (const x of enPie) fxs.push(...this.delCuerpo(x, spr.get(x.id)!, s, spr));
    this.destellos = this.destellos.filter((d) => s < d.t + d.dura);
    for (const d of this.destellos) fxs.push(...d.fx((s - d.t) / d.dura));

    for (const x of enPie) shadow(b, base.get(x.id)!.x, base.get(x.id)!.feet, 6);
    drawFxSuelo(b, fxs, l);
    for (const x of caidos) this.caido(b, x, base.get(x.id)!, s, l);
    for (const x of enPie)
      this.pega(b, x, spr.get(x.id)!, actores.get(x.id) ?? this.suelto(x, s), l);
    drawFxScene(b, fxs, l);
    drawFxGlow(b, fxs, l);

    this.sitios.clear();
    for (const x of enPie) {
      const p = spr.get(x.id)!;
      this.sitios.set(x.id, { x: p.x, feet: p.feet });
      this.barra(b, x, p);
    }
    this.marcas(b, reloj);
    this.numeros(b, s, base);
    return b;
  }

  /** Lo que hace quien no lanza nada: respirar, correr o pegar. */
  private suelto(x: Munieco, s: number): Actor {
    const u = this.duelo.unit(x.id)!;
    if (this.donde(x, s).anda) return { pose: 'windup', dy: Math.floor(s * 12) % 2 ? -1 : 0 };
    if ((u.stun ?? 0) > 0 || (u.held ?? 0) > 0) return { pose: 'ready', dy: 1 };
    const g = x.pega ? s - x.pega.t : 9;
    if (g < PEGA)
      return x.arma === 'arco'
        ? { pose: 'thrust', tensa: Math.max(0, 1 - g / 0.1) }
        : { pose: 'strike', dx: u.ranged ? 0 : 3 };
    // Coge impulso justo antes de su golpe.
    if (u.cool < 0.12) return { pose: x.arma === 'arco' ? 'thrust' : 'windup', tensa: 0.6 };
    return { pose: 'ready' };
  }

  private actor(
    x: Munieco,
    g: Gesto,
    u: number,
    ids: string[],
    base: Map<string, Spr>,
  ): { heroe: Actor; enemigo?: Actor } {
    const a = g.accion(Math.max(0, u), this.lejos(x, ids, base));
    return { heroe: a.heroe ?? {}, ...(a.enemigo ? { enemigo: a.enemigo } : {}) };
  }

  /** Lo que hay hasta su blanco (como lo piden los gestos: con el otro a la derecha). */
  private lejos(x: Munieco, ids: string[], base: Map<string, Spr>): { x0: number; dist: number } {
    const x0 = base.get(x.id)!.x;
    const to = this.contra(x, ids);
    const x1 = to ? base.get(to)!.x : x0 + x.dir * 50;
    return { x0, dist: Math.max(0, x.dir * (x1 - x0)) };
  }

  /** Su blanco del otro bando (o cualquiera de ellos, si va a los suyos). */
  private contra(x: Munieco, ids: string[]): string | undefined {
    const otros = [...this.gente.values()].filter((o) => o.dir !== x.dir);
    return (
      otros.find((o) => ids.includes(o.id)) ??
      otros.find((o) => o.cae === undefined) ??
      otros[0]
    )?.id;
  }

  private efectos(
    G: { x: Munieco; g: Gesto; u: number; k?: number; ids: string[] },
    spr: Map<string, Spr>,
    base: Map<string, Spr>,
    s: number,
  ): Fx[] {
    const { x, g } = G;
    const yo = spr.get(x.id)!;
    const el = this.contra(x, G.ids);
    const suyo = [...this.gente.values()].find(
      (o) =>
        o.dir === x.dir && (G.ids.length ? G.ids.includes(o.id) : o.id !== x.id && spr.has(o.id)),
    );
    const de = (id: string | undefined) => (id && (spr.get(id) ?? base.get(id))) || yo;
    // Los gestos se escriben con el otro a la derecha: para los del rival, en espejo.
    const c = base.get(x.id)!.x;
    const local = (p: Spr) => (x.dir < 0 ? espejoSpr(p, c) : p);
    const p: Puesto = {
      heroe: local(yo),
      enemigo: local(de(el)),
      segundo: local(de(suyo?.id)),
      floor: base.get(x.id)!.feet,
      dir: 1,
      color: g.color,
    };
    const out =
      G.k !== undefined ? fxCarga(g, p, G.k, s) : g.fx(p, G.u, this.lejos(x, G.ids, base));
    return x.dir < 0 ? out.map((f) => espejo(f, c)) : out;
  }

  /** Lo suyo: el golpe normal, los estados que lleva encima y la barrera. */
  private delCuerpo(x: Munieco, p: Spr, s: number, spr: Map<string, Spr>): Fx[] {
    const u = this.duelo.unit(x.id)!;
    const out: Fx[] = [];
    const g = x.pega ? s - x.pega.t : 9;
    const to = x.pega ? spr.get(x.pega.to) : undefined;
    if (to && g < PEGA) {
      const y = to.feet - 14;
      if (u.ranged)
        out.push({
          k: 'bolt',
          what: x.arma === 'arco' ? 'flecha' : u.kind === 'clerigo' ? 'luz' : 'orbe',
          x0: p.x + x.dir * 8,
          x1: to.x,
          y,
          a: g / 0.18,
        });
      else out.push({ k: 'slash', x: p.x + x.dir * 9, y, dir: x.dir, a: g / 0.22, big: false });
      out.push({ k: 'impact', x: to.x - x.dir * 3, y, a: (g - 0.06) / 0.22, big: false });
    }
    const estado = (e: EstadoR3, si: unknown) =>
      si && out.push({ k: 'estado', estado: e, spr: p, t: s, seed: x.n });
    estado('veneno', u.poison);
    estado('sangrado', u.bleed);
    estado('aturdido', (u.stun ?? 0) > 0);
    if ((u.barrier ?? 0) > 0)
      out.push({
        k: 'escudo',
        x: p.x + x.dir * 9,
        y: p.feet - 13,
        dir: x.dir,
        color: 'amarillo',
        a: 0.4,
      });
    if (u.taunt) out.push({ k: 'firma', x: p.x, floor: p.feet, rx: 10, color: 'amarillo', a: 0.8 });
    if (u.burn && Math.floor(s * 6) % 2)
      out.push({ k: 'impact', x: p.x, y: p.feet - 10, a: (s * 3) % 1, big: false });
    return out;
  }

  private pega(b: PixelBuffer, x: Munieco, p: Spr, a: Actor, l: Luz): void {
    const left = x.dir < 0;
    const wid = manoDe({ cls: '', arma: x.arma });
    const pose: FightPose = posturaDe(wid, a.pose ?? 'ready');
    put(b, p.img, p.x, p.feet, p.fx, p.fy, left);
    if (a.sinArma || !wid || !x.arma) return;
    pegaMano(
      b,
      { arma: x.arma, cls: '' },
      p.x + x.dir * (HAND[pose].x - 9),
      p.feet - FEET_Y + HAND[pose].y,
      a.giro ?? giroDe(wid, pose, SWING),
      left,
      (c) => tintColor(c, l),
      tiroDe(p.img, a.tensa),
    );
  }

  private caido(b: PixelBuffer, x: Munieco, p: Spr, s: number, l: Luz): void {
    const k = Math.min(1, (s - x.cae!) / CAE);
    const img = tinted(fightSprites(x.look).ready, l, luzKey(l));
    const giro = -90 * k * k;
    putRot(b, img, p.x, p.feet - Math.round(4 + 5 * (1 - k)), 9, FEET_Y - 9, giro, x.dir < 0);
  }

  /** La vida, sobre la cabeza. */
  private barra(b: PixelBuffer, x: Munieco, p: Spr): void {
    const u = this.duelo.unit(x.id)!;
    const w = 18;
    const x0 = p.x - w / 2;
    const y = cabeza(p) - 6;
    b.rect(x0 - 1, y - 1, w + 2, 4, rgba('#181425'));
    const n = Math.max(1, Math.round((w * u.hp) / u.max));
    const color = u.hp / u.max < 0.35 ? '#e43b44' : x.dir > 0 ? '#63c74d' : '#f77622';
    b.rect(x0, y, n, 2, rgba(color));
  }

  /** De quién es cada uno (su color a los pies) y a quién apunta el elegido. */
  private marcas(b: PixelBuffer, reloj: number): void {
    const id = this.elegido;
    const u = id ? this.duelo.unit(id) : undefined;
    const pico = (en: string | undefined, color: string) => {
      const p = en ? this.sitios.get(en) : undefined;
      if (!p) return;
      const y = p.feet - FEET_Y - 13 + (Math.floor(reloj * 3) % 2);
      for (let k = 0; k < 4; k++) {
        b.rect(p.x - 4 + k, y + k, 8 - 2 * k + 1, 1, rgba('#181425'));
        if (k < 3) b.rect(p.x - 3 + k, y + k, 6 - 2 * k + 1, 1, rgba(color));
      }
    };
    if (!u || !alive(u)) return;
    const color = colorHeroe(this.gente.get(id!)!.n);
    pico(id!, color);
    pico(u.target, color);
  }

  private numeros(b: PixelBuffer, s: number, base: Map<string, Spr>): void {
    this.cifras = this.cifras.filter((c) => s < c.t + SUBE);
    const cuantas = new Map<string, number>();
    for (const c of [...this.cifras].reverse()) {
      const p = this.sitios.get(c.id) ?? base.get(c.id);
      if (!p) continue;
      const n = cuantas.get(c.id) ?? 0;
      cuantas.set(c.id, n + 1);
      const u = (s - c.t) / SUBE;
      if (u < 0) continue;
      const y = p.feet - 38 - 8 * (1 - (1 - u) ** 2) - n * 7;
      if (c.palabra) palabra(b, c.texto, p.x, y, c.color, '#181425');
      else digits(b, c.texto, p.x + ((n % 2) * 6 - 3), y, c.color, '#181425');
    }
  }
}
