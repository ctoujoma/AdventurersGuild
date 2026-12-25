/**
 * La escena del duelo: los tuyos siempre a la izquierda y los del rival a la derecha, con los
 * muñecos, los especiales y los efectos del visor de las expediciones (`world/visor/`). El visor
 * solo sabe de héroes contra enemigos dibujados, así que aquí se colocan y se mueven aparte; lo
 * demás (el paisaje, `GESTOS`, `drawFx…`) es lo del juego.
 */
import { FEET_Y, HAND, fightSprites } from '../art/heroes/hero';
import type { FightPose, HeroLook } from '../art/heroes/hero';
import { FAMILY_HEX } from '../art/intenciones';
import { rgba, type PixelBuffer } from '../art/pixel';
import type { ArmaId } from '../core/armas';
import { RESPUESTAS, type AtaqueId, type RespuestaId } from '../core/clases';
import { STEP, alive, type Unit } from '../core/fight';
import { GOLPE } from '../core/filas';
import { type Bando, type Duelo, type SucesoDuelo } from '../core/duelo';
import type { ColorR3 } from '../core/movimientos';
import { t } from '../textos';
import { Impact, calmMotion } from '../ui/impact';
import { lookOf } from '../ui/view';
import { giroDe, pegaMano, posturaDe, tiroDe } from '../world/enMano';
import { colorHeroe } from '../world/intenciones';
import { manoDe } from '../world/armaMano';
import type { Encuadre } from '../world/visor/encuadre';
import { Visor, shiftY } from '../world/visor/escena';
import { escenaDe, type Actor, type Actores, type Puesto } from '../world/visor/galeria';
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
  type Sitio,
} from '../world/visor/gestos';
import { tintColor, type Luz } from '../world/visor/luz';
import { digits, luzKey, palabra, put, putRot, tinted } from '../world/visor/pintar';
import { REACCIONES } from '../world/visor/reacciones';
import { drawFxGlow, drawFxScene, drawFxSuelo, type Fx } from '../world/visor/vfx';
import { TONO_R3, type EstadoR3 } from '../world/visor/vfx-r3';
import type { Spr } from '../world/visor/vfx-util';

/** Lo que se ve subir una cifra o una palabra (s) y lo que dura un golpe. */
const SUBE = 0.9;
const PEGA = 0.32;
/** Lo que tarda en caer (s). */
const CAE = 0.45;
/** Lo que dura el «¡Parado!» (s), como en las demás peleas. */
const PARADO = 0.9;
/**
 * El instante quieto al parar es solo del dibujo: la pelea sigue y la escena se queda atrás (como
 * mucho, `ATRAS` s); luego la alcanza yendo un poco más deprisa (`ALCANZA`).
 */
const ATRAS = 0.3;
const ALCANZA = 0.25;
/** Lo que ya pasó hace más que esto (s; la pestaña estaba detrás) no suena ni tiembla. */
const TARDE = 0.4;
/** Los especiales naranjas que son magia: lo que se para es un orbe, no una flecha. */
const MAGIA: ReadonlySet<AtaqueId> = new Set<AtaqueId>(['rayo', 'lanza_luz']);

/** Lo que tarda en verse el choque desde que se pulsa (s): todas las reacciones llevan el mismo. */
const CHOCA = REACCIONES.interponerse.pega;

/** Una reacción en marcha: cuál, desde cuándo, contra quién y a quién protege. */
interface EnReaccion {
  id: RespuestaId;
  t: number;
  foe: string;
  al: string;
  magia: boolean;
}

/** Uno en mitad de su gesto: lo que lleva (`u`) o cargado (`k`), a quién va y cómo se mueven. */
interface EnGesto {
  x: Munieco;
  g: Gesto;
  u: number;
  k?: number;
  ids: string[];
  d: Sitio;
  act: Actores;
  re?: EnReaccion;
}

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
  /** Su reacción: manda sobre lo demás. */
  reaccion?: EnReaccion;
  /** Cuándo le paran lo suyo (hasta entonces, aún no se le ve aturdido). */
  parado?: number;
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
  /** Lo último que cargaba cada uno y a quién iba (al pararlo, el motor ya lo ha borrado). */
  private readonly cargaba = new Map<string, { id: AtaqueId; to: string[] }>();
  /** La última parada: los golpes que trae se ven cuando se ve parar. */
  private parada?: { step: number; ids: string[] };
  private paradas: { t: number; color: ColorR3; limpia?: true }[] = [];
  /** El instante quieto y el temblor. No toca la pelea: solo lo que se pinta. */
  readonly golpe = new Impact();
  /** Suena una parada (`limpia`: una verde que quita lo que ya tenían, sin parar nada). */
  onParada: (color: ColorR3, limpia: boolean) => void = () => {};
  private readonly calma = calmMotion();
  /** Lo que va el dibujo por detrás de la pelea (s), por dónde va y el reloj del paisaje. */
  private atras = 0;
  private va = -Infinity;
  private antes?: number;
  private tiempo = 0;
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
          look: lookOf(h),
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
    // Lo que trae una parada (el golpe de vuelta, la cura…) se ve al parar, no al pulsar.
    const deParada = this.parada?.step === e.step && this.parada.ids.includes(e.from);
    const s = e.step * STEP + (deParada && e.kind !== 'answer' ? CHOCA : 0);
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
      case 'respond':
        // Una verde sin nada que parar: limpia (si para algo, `answer` la cambia; en falso, `fallo`).
        if (RESPUESTAS[e.response].color === 'verde')
          de.reaccion = {
            id: e.response,
            t: s,
            foe: this.contra(de, [])!,
            al: e.to && this.gente.get(e.to)?.dir === de.dir ? e.to : e.from,
            magia: false,
          };
        return;
      case 'purge':
        // (La que para ya suena por su cuenta; y la que limpia a varios, una vez.)
        if (de.reaccion?.t === e.step * STEP) {
          const choca = de.reaccion.t + CHOCA;
          if (!this.paradas.some((p) => p.t === choca && p.color === 'verde'))
            this.paradas.push({ t: choca, color: 'verde', limpia: true });
        }
        return;
      case 'answer':
        this.para(e, s);
        return;
      case 'fallo':
        de.reaccion = undefined;
        cifra(e.from, t('ficha.combate.fallo'), FAMILY_HEX[RESPUESTAS[e.response].color], true);
        return;
    }
  }

  /**
   * Para un especial: el gesto de su reacción empieza ya (al pulsar se nota) y el choque, con su
   * «¡Parado!», el instante quieto y el sonido, llega `CHOCA` s después.
   */
  private para(e: Extract<SucesoDuelo, { kind: 'answer' }>, s: number): void {
    const de = this.gente.get(e.from)!;
    const color = e.color ?? 'rojo';
    // (La Puñalada y la Bola también paran: tienen su propio gesto y ya están dando.)
    const id = e.by in RESPUESTAS ? (e.by as RespuestaId) : undefined;
    const choca = s + (id ? CHOCA : 0);
    if (id) {
      const venia = this.cargaba.get(e.to);
      // El protegido: el primero de los suyos al que iba; las de apartarse, siempre él mismo.
      const al =
        RESPUESTAS[id].quien === 'el'
          ? undefined
          : venia?.to.find((x) => this.gente.get(x)?.dir === de.dir);
      de.reaccion = {
        id,
        t: s,
        foe: e.to,
        al: al ?? e.from,
        magia: !!venia && MAGIA.has(venia.id),
      };
      this.gente.get(e.to)!.parado = choca;
      this.parada = { step: e.step, ids: [e.from, e.to] };
    }
    this.paradas.push({ t: choca, color });
    // La palabra, como las demás cifras suyas (así no se pisan), del color de lo parado.
    this.cifras.push({
      id: e.from,
      texto: t('ficha.combate.parado'),
      t: choca,
      // (El claro del amarillo es blanco: ese, con el suyo.)
      color: color === 'amarillo' ? TONO_R3[color].base : TONO_R3[color].claro,
      palabra: true,
    });
    // Con el dibujo de la reacción, sobran los trozos: lo cuenta él.
    if (id) return;
    this.destellos.push({
      t: choca,
      dura: PARADO,
      fx: (a) => {
        const p = this.sitios.get(e.from);
        if (!p) return [];
        const x = p.x + de.dir * 12;
        return [{ k: 'parado', x, y: p.feet - 14, floor: p.feet, color, a, seed: e.step }];
      },
    });
  }

  /** Las paradas que ya se ven: el instante quieto, el temblor y su sonido. */
  private choques(s: number): void {
    for (const p of this.paradas.filter((x) => x.t <= s)) {
      if (s - p.t > TARDE) continue;
      if (!p.limpia) this.golpe.blow('parado');
      this.onParada(p.color, !!p.limpia);
    }
    this.paradas = this.paradas.filter((x) => x.t > s);
  }

  /** Por dónde va el dibujo (s de pelea), con lo que se queda quieto al parar. */
  private avanza(s: number, reloj: number): number {
    const dt = Math.max(0, Math.min(0.1, reloj - (this.antes ?? reloj)));
    this.antes = reloj;
    const corre = this.golpe.step(dt);
    this.tiempo += corre;
    this.atras = Math.max(0, Math.min(ATRAS, this.atras + dt - corre) - corre * ALCANZA);
    // (Nunca hacia atrás: la pelea puede estar esperando al otro.)
    this.va = Math.max(this.va, s - this.atras);
    return this.va;
  }

  /** Lo nuevo desde la última vez. */
  private alDia(): void {
    const ev = this.duelo.events;
    for (; this.visto < ev.length; this.visto++) this.suceso(ev[this.visto]!);
    for (const u of this.duelo.units) {
      const av = this.duelo.avisoVisible(u);
      if (av) this.cargaba.set(u.id, av);
    }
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

  /** El cuadro: `pelea`, segundos de pelea (con lo que va de paso); `ahora`, el reloj (s). */
  pinta(pelea: number, ahora: number): PixelBuffer {
    const s = this.avanza(pelea, ahora);
    const reloj = this.tiempo;
    this.alDia();
    this.choques(s);
    const { e, duelo } = this;
    const v = { heading: 'bosque' as const, hour: 13 };
    const m = escenaDe(v);
    const b = this.visor.frame(m, reloj, { hour: v.hour });
    const l = this.visor.luz(m, { hour: v.hour });
    const suelo = e.feet;

    const todos = [...this.gente.values()].sort((x, y) => this.altura(x) - this.altura(y));
    const caidos = todos.filter((x) => x.cae !== undefined && s >= x.cae);
    const enPie = todos.filter((x) => !caidos.includes(x));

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
    const gestos: EnGesto[] = [];
    for (const x of enPie) {
      if (x.reaccion && s - x.reaccion.t >= duraDe(REACCIONES[x.reaccion.id]))
        x.reaccion = undefined;
      if (x.reaccion) {
        const re = x.reaccion;
        const g = REACCIONES[re.id];
        const u = Math.max(0, s - re.t);
        const x0 = base.get(x.id)!.x;
        const d = { ...this.lejos(x, [re.foe], base), al: x.dir * (base.get(re.al)!.x - x0) };
        const act = g.accion(u, d);
        gestos.push({ x, g, u, ids: [re.foe], d, act, re });
        actores.set(x.id, act.heroe ?? {});
        continue;
      }
      const av = duelo.avisoVisible(duelo.unit(x.id)!);
      const g = av && GESTOS[av.id];
      if (av && g) {
        // Su acción empieza un poco antes de que salga (`pega`), como en las expediciones.
        const u = g.pega - av.left - this.atras;
        const d = this.lejos(x, av.to, base);
        const act = u < 0 ? { heroe: posturaCarga(g, av.k) } : g.accion(u, d);
        gestos.push({ x, g, u, ids: av.to, d, act, ...(u < 0 ? { k: av.k } : {}) });
        actores.set(x.id, act.heroe ?? {});
        x.gesto = undefined;
      } else if (x.gesto) {
        const u = Math.max(0, s - x.gesto.t);
        if (u >= duraDe(x.gesto.g)) x.gesto = undefined;
        else {
          const ids = x.gesto.to ? [x.gesto.to] : [];
          const d = this.lejos(x, ids, base);
          const act = x.gesto.g.accion(u, d);
          gestos.push({ x, g: x.gesto.g, u, ids, d, act });
          actores.set(x.id, act.heroe ?? {});
        }
      }
    }
    // Lo que se mueve el que lo recibe (o al que se lo paran) y, en las que son de todos, su grupo.
    for (const { x, act, ids, re } of gestos) {
      const el = ids[0] ? this.gente.get(ids[0]) : undefined;
      if (act.enemigo && el && el.dir !== x.dir && !el.reaccion)
        actores.set(el.id, this.comoHeroe(el, act.enemigo));
      if (re && act.grupo)
        for (const o of enPie)
          if (o.dir === x.dir && !gestos.some((G) => G.x === o)) actores.set(o.id, act.grupo);
    }
    const spr = new Map<string, Spr>();
    for (const x of enPie) {
      const a = actores.get(x.id) ?? this.suelto(x, s);
      const p = base.get(x.id)!;
      const pose = posturaDe(manoDe({ cls: '', arma: x.arma }), a.pose ?? 'ready');
      const tira = x.tocado !== undefined && s >= x.tocado && s - x.tocado < 0.16 ? -2 * x.dir : 0;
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
    for (const d of this.destellos) if (s >= d.t) fxs.push(...d.fx((s - d.t) / d.dura));

    for (const x of enPie)
      if (!actores.get(x.id)?.oculto) shadow(b, base.get(x.id)!.x, base.get(x.id)!.feet, 6);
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
    // El temblor del choque (el de `golpe`, sobre el lienzo, lo pone quien lo enseña).
    const tiembla = Math.max(0, ...gestos.map((G) => (G.re && G.act.tiembla) || 0));
    if (tiembla && !this.calma) shiftY(b, (Math.floor(reloj * 40) % 2 ? 1 : -1) * tiembla);
    return b;
  }

  /** Lo que hace quien no lanza nada: respirar, correr o pegar. */
  private suelto(x: Munieco, s: number): Actor {
    const u = this.duelo.unit(x.id)!;
    if (this.donde(x, s).anda) return { pose: 'windup', dy: Math.floor(s * 12) % 2 ? -1 : 0 };
    if ((u.stun ?? 0) > 0 || (u.held ?? 0) > 0) return { pose: 'ready', dy: 1 };
    const g = x.pega ? s - x.pega.t : 9;
    if (g >= 0 && g < PEGA)
      return x.arma === 'arco'
        ? { pose: 'thrust', tensa: Math.max(0, 1 - g / 0.1) }
        : { pose: 'strike', dx: u.ranged ? 0 : 3 };
    // Coge impulso justo antes de su golpe.
    if (u.cool < 0.12) return { pose: x.arma === 'arco' ? 'thrust' : 'windup', tensa: 0.6 };
    return { pose: 'ready' };
  }

  /**
   * Los gestos hablan de un enemigo dibujado y con las x de quien los hace; aquí es otro héroe, que
   * mira al revés: su postura más parecida y sus pasos, del otro lado.
   */
  private comoHeroe(x: Munieco, a: Actor): Actor {
    const { foe, dx = 0, dy = 0 } = a;
    const pose: FightPose =
      foe === 'strike'
        ? x.arma === 'arco'
          ? 'thrust'
          : 'strike'
        : foe === 'windup'
          ? foe
          : 'ready';
    return { pose, dx: -dx, dy: dy + (foe === 'hurt' ? 1 : 0) };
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

  private efectos(G: EnGesto, spr: Map<string, Spr>, base: Map<string, Spr>, s: number): Fx[] {
    const { x, g, re } = G;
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
      // (En una reacción, el protegido; si es él mismo, donde estaba.)
      segundo: local(re ? (re.al === x.id ? base.get(x.id)! : de(re.al)) : de(suyo?.id)),
      ...(re ? this.conGrupo(x, re, spr, local) : {}),
      floor: base.get(x.id)!.feet,
      dir: 1,
      color: g.color,
    };
    const out = G.k !== undefined ? fxCarga(g, p, G.k, s) : g.fx(p, G.u, G.d);
    return x.dir < 0 ? out.map((f) => espejo(f, c)) : out;
  }

  /** Lo que piden las reacciones: los suyos en pie, otro del rival y si lo que venía era magia. */
  private conGrupo(
    x: Munieco,
    re: EnReaccion,
    spr: Map<string, Spr>,
    local: (p: Spr) => Spr,
  ): Pick<Puesto, 'grupo' | 'otro' | 'magia'> {
    const enPie = [...this.gente.values()].filter((o) => spr.has(o.id));
    const otro = enPie.find((o) => o.dir !== x.dir && o.id !== re.foe);
    return {
      grupo: enPie.filter((o) => o.dir === x.dir).map((o) => local(spr.get(o.id)!)),
      ...(otro ? { otro: local(spr.get(otro.id)!) } : {}),
      ...(re.magia ? { magia: true } : {}),
    };
  }

  /** Lo suyo: el golpe normal, los estados que lleva encima y la barrera. */
  private delCuerpo(x: Munieco, p: Spr, s: number, spr: Map<string, Spr>): Fx[] {
    const u = this.duelo.unit(x.id)!;
    const out: Fx[] = [];
    const g = x.pega ? s - x.pega.t : 9;
    const to = x.pega ? spr.get(x.pega.to) : undefined;
    if (to && !x.reaccion && g >= 0 && g < PEGA) {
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
    estado('aturdido', (u.stun ?? 0) > 0 && s >= (x.parado ?? -Infinity));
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
    if (a.oculto) return;
    const left = x.dir < 0;
    if (a.vuelta) {
      const y = p.feet - (a.vuelta % 360 === 90 ? 4 : 10);
      return putRot(b, p.img, p.x, y, 9, FEET_Y - 9, a.vuelta, left);
    }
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
      // (Una palabra, sin salirse por los lados.)
      const px = Math.max(20, Math.min(b.w - 20, p.x));
      if (c.palabra) palabra(b, c.texto, px, y, c.color, '#181425');
      else digits(b, c.texto, p.x + ((n % 2) * 6 - 3), y, c.color, '#181425');
    }
  }
}
