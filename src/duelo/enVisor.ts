/**
 * El duelo en el visor de las peleas (`world/visor/`): la misma escena, el mismo sonido y el mismo peso
 * que con los jefes, con héroes en los dos bandos y los tuyos siempre a la izquierda. Solo mira la
 * pelea: el instante quieto y la cámara lenta son del dibujo, y el reloj de los dos no se entera.
 */
import type { HeroLook } from '../art/heroes/look';
import { rgba, type PixelBuffer } from '../art/pixel';
import type { Sfx } from '../audio/audio';
import { otroBando, type Bando, type Duelo, type SucesoDuelo } from '../core/duelo';
import { peleadorDe } from '../core/duelo-aspecto';
import { STEP, alive, type Unit } from '../core/fight';
import { Impact } from '../ui/impact';
import { sonidoPelea } from '../ui/sonPelea';
import { lookOf } from '../ui/view';
import { colorHeroe, type AroCapa, type FlechaCapa } from '../world/intenciones';
import type { Encuadre } from '../world/visor/encuadre';
import { Visor } from '../world/visor/escena';
import { escenaDe } from '../world/visor/galeria';
import { coloca, type Caja } from '../world/visor/gente';
import type { Encima, MarchNow } from '../world/visor/marcha';
import { REACCIONES } from '../world/visor/reacciones';
import { Guion, enPareja, type Script } from '../world/visor/replay';

/**
 * Lo que va la escena por detrás de la pelea (s): lo que tarda en chocar una reacción (todas, lo
 * mismo). Así su gesto empieza justo al pulsar; y los avisos, que se adelantan esto, al momento.
 */
export const DETRAS = REACCIONES.interponerse.pega;
/**
 * El instante quieto de cada golpe retrasa la escena: como mucho, `ATRAS` s más, y con golpes de los
 * de siempre, `LIBRE`; luego alcanza a la pelea yendo un poco más deprisa (`ALCANZA`).
 */
const ATRAS = 0.3;
const LIBRE = 0.06;
const ALCANZA = 0.25;
/** Lo que ya pasó hace más que esto (s; la pestaña estaba detrás) no suena ni tiembla. */
const TARDE = 0.4;
/** Lo que se ve la pelea tras el último golpe antes del cartel y lo que dura (s), como los jefes. */
const TRAS = 1.6;
const CARTEL = 1.3;

/** Cómo está cada uno en un paso (la escena lo enseña cuando llega ahí). */
interface Foto {
  at: number;
  de: Record<Bando, { vida: number; encima: Encima[] }[]>;
}

const encimaDe = (u: Unit): Encima[] => [
  ...(u.poison ? (['veneno'] as const) : []),
  ...(u.bleed ? (['sangrado'] as const) : []),
  ...((u.stun ?? 0) > 0 ? (['aturdido'] as const) : []),
  ...((u.barrier ?? 0) > 0 ? (['barrera'] as const) : []),
  ...(u.taunt ? (['provoca'] as const) : []),
];

export class DueloEnVisor {
  readonly golpe = new Impact();
  /** El elegido: se ve a quién apunta. */
  elegido: string | null = null;
  private visor!: Visor;
  private movil = false;
  private readonly el: Bando;
  private readonly guiones: Record<Bando, Guion>;
  private readonly guion: Script;
  private readonly espejo: Script;
  private readonly suena: ReturnType<typeof sonidoPelea>;
  private readonly quienes: Record<Bando, MarchNow['crew']>;
  private readonly ropa: NonNullable<MarchNow['dress']> = {};
  private fotos: Foto[] = [];
  /** Los sucesos ya contados, y los que ya han sonado. */
  private contados = 0;
  private sonados = 0;
  /** Por dónde va la escena (s de pelea). */
  va = 0;
  /** Lo que se ha retrasado de más. */
  private atras = 0;
  private antes?: number;
  private cartelDesde?: number;
  private ahora = 0;

  constructor(
    e: Encuadre,
    readonly duelo: Duelo,
    readonly yo: Bando,
    ancho = true,
    play?: (name: Sfx, volume?: number) => void,
  ) {
    this.el = otroBando(yo);
    const guion = (b: Bando) => {
      const foes = duelo.bando(otroBando(b));
      const suyos = duelo.heroesDe[b].map((h) => h.id);
      return new Guion(
        STEP,
        suyos,
        duelo.heroesDe[otroBando(b)].map((h) => duelo.unit(h.id)!),
        foes.length,
        suyos.map((id) => duelo.unit(id)?.row),
      );
    };
    this.guiones = { a: guion('a'), b: guion('b') };
    [this.guion, this.espejo] = enPareja(this.guiones[yo], this.guiones[this.el]);
    this.quienes = { a: duelo.heroesDe.a.map(peleadorDe), b: duelo.heroesDe.b.map(peleadorDe) };
    for (const h of [...duelo.heroesDe.a, ...duelo.heroesDe.b])
      if (h.dress) this.ropa[h.id] = h.dress;
    this.suena = sonidoPelea(
      // (Los golpes de siempre, con la escena ya retrasada, no la paran más.)
      { blow: (k) => void ((k === 'golpe' && this.atras > LIBRE) || this.golpe.blow(k)) },
      (id) => duelo.heroesDe[yo].some((h) => h.id === id),
      play,
    );
    this.fotografia();
    this.encuadra(e, ancho);
  }

  /** El hueco ha cambiado de tamaño (`ancho`: el de escritorio; si no, más juntos). */
  encuadra(e: Encuadre, ancho: boolean): void {
    this.visor = new Visor(e);
    this.movil = !ancho;
  }

  /** Si los dos bandos caben en ese encuadre. */
  cabe(e: Encuadre, ancho: boolean): boolean {
    return coloca(e, this.escena(0, !ancho), [], this.quienes[this.yo].length).cabe;
  }

  lookDe(id: string): HeroLook {
    return lookOf([...this.duelo.heroesDe.a, ...this.duelo.heroesDe.b].find((h) => h.id === id)!);
  }

  /** Dónde está uno en el lienzo (null: caído). */
  caja(id: string): Caja | null {
    const n = (b: Bando) => this.duelo.heroesDe[b].findIndex((h) => h.id === id);
    const i = n(this.yo);
    return (i >= 0 ? this.visor.cajas.heroes[i] : this.visor.cajas.foes[n(this.el)]) ?? null;
  }

  /** Quién hay en ese punto del lienzo. */
  en(x: number, y: number): string | null {
    let mejor: string | null = null;
    let d = 14;
    for (const { id } of this.duelo.units) {
      const s = this.caja(id);
      if (!s) continue;
      const k = Math.abs(s.x - x) + Math.max(0, Math.abs(s.feet - 14 - y) - 14);
      if (k < d) [mejor, d] = [id, k];
    }
    return mejor;
  }

  /** De quién es el elegido y a quién va: los aros y la flecha de las demás peleas (`pintaCapa`). */
  marcas(): { flechas: FlechaCapa[]; aros: AroCapa[] } {
    const u = this.elegido ? this.duelo.unit(this.elegido) : undefined;
    const me = u && alive(u) ? this.caja(u.id) : null;
    if (!u || !me) return { flechas: [], aros: [] };
    const color = colorHeroe(this.duelo.heroesDe[this.yo].findIndex((h) => h.id === u.id));
    const to = u.target ? this.caja(u.target) : null;
    return {
      aros: [
        [me.x, me.feet, 7, color, false],
        ...(to ? [[to.x, to.feet, Math.max(8, to.half + 3), color, false] as AroCapa] : []),
      ],
      flechas: to ? [[me.x, me.feet, to.x, to.feet, color, false]] : [],
    };
  }

  // ---------- El final ----------

  /** Cuándo acaba la pelea (s de pelea), si ya se sabe. */
  private get T(): number {
    return this.duelo.fin ? this.duelo.step * STEP : Infinity;
  }

  /** Lo que toca enseñar: la pelea, su cartel (tras la cámara lenta) o ya nada más. */
  get fase(): 'pelea' | 'cartel' | 'fin' {
    if (this.cartelDesde === undefined) return 'pelea';
    return this.ahora - this.cartelDesde < CARTEL ? 'cartel' : 'fin';
  }

  // ---------- Lo que pasa ----------

  private fotografia(): void {
    const de = (b: Bando) =>
      this.duelo.heroesDe[b].map((h) => {
        const u = this.duelo.unit(h.id)!;
        return { vida: Math.max(0, u.hp) / u.max, encima: encimaDe(u) };
      });
    this.fotos.push({ at: this.duelo.step * STEP, de: { a: de('a'), b: de('b') } });
  }

  /** Lo nuevo de la pelea, al guion. `pelea`: por dónde va. */
  private cuenta(pelea: number): void {
    const { duelo } = this;
    const ev = duelo.events;
    for (; this.contados < ev.length; this.contados++) {
      const e = ev[this.contados]!;
      // Lo que quitan gota a gota el veneno y el fuego se ve en la vida, sin cifra.
      if (e.kind === 'hit' && e.quema) continue;
      for (const g of [this.guiones.a, this.guiones.b]) g.feed(e);
      if (e.kind === 'carga') this.avisa(e, pelea);
    }
    // A quién va lo que carga cada uno (puede fijarse después de empezar): el que se protege.
    for (const u of duelo.units) {
      const av = duelo.avisoVisible(u);
      if (av)
        for (const g of [this.guiones.a, this.guiones.b])
          g.apunta(u.id, av.to.length === 1 ? av.to[0] : undefined);
    }
    if (this.fotos.at(-1)!.at !== duelo.step * STEP) this.fotografia();
  }

  /** Un especial que empieza: se ve y se oye ya, sin esperar a la escena; sale cuando sale. */
  private avisa(e: Extract<SucesoDuelo, { kind: 'carga' }>, pelea: number): void {
    const b: Bando = this.duelo.heroesDe.a.some((h) => h.id === e.from) ? 'a' : 'b';
    const i = this.duelo.heroesDe[b].findIndex((h) => h.id === e.from);
    const c = this.guiones[b].script.heroes[i]!.cargas!.at(-1)!;
    c.at -= DETRAS;
    c.warn += DETRAS;
    if (pelea - e.step * STEP < TARDE) this.suena(e);
  }

  /** Lo que la escena enseña ya: su sonido y su peso. */
  private oye(): void {
    const ev = this.duelo.events;
    for (; this.sonados < ev.length; this.sonados++) {
      const e = ev[this.sonados]!;
      const at = e.step * STEP;
      if (at > this.va + 1e-6) return;
      if (e.kind === 'carga' || (e.kind === 'hit' && e.quema) || this.va - at > TARDE) continue;
      this.suena(e);
    }
  }

  /** Por dónde va la escena, con lo que se queda quieta; acabada la pelea, sigue sola. */
  private avanza(pelea: number, reloj: number): void {
    const dt = Math.max(0, Math.min(0.1, reloj - (this.antes ?? reloj)));
    this.antes = this.ahora = reloj;
    const corre = this.golpe.step(dt);
    if (this.duelo.fin) {
      this.va += corre;
      return;
    }
    this.atras = Math.max(0, Math.min(ATRAS, this.atras + dt - corre) - corre * ALCANZA);
    // (Nunca hacia atrás: la pelea puede estar esperando al otro.)
    this.va = Math.max(this.va, pelea - DETRAS - this.atras);
  }

  private remata(): void {
    const { T } = this;
    if (this.va < T) return;
    // El golpe que la acaba, a cámara lenta. (Quien se rinde no se lleva ninguno.)
    const golpe = this.duelo.fin!.por !== 'rendido';
    if (golpe && !this.golpe.ended) this.golpe.finale(null);
    if ((!golpe || this.golpe.settled) && this.va >= T + TRAS) this.cartelDesde ??= this.ahora;
  }

  // ---------- Pintar ----------

  /** El cuadro: `pelea`, segundos de pelea (con lo que va de paso); `ahora`, el reloj (s). */
  pinta(pelea: number, ahora: number): PixelBuffer {
    this.avanza(pelea, ahora);
    this.cuenta(pelea);
    this.oye();
    this.remata();
    while (this.fotos.length > 1 && this.fotos[1]!.at <= this.va + 1e-6) this.fotos.shift();
    const b = this.visor.frame(this.escena(this.va, this.movil), ahora);
    if (!this.duelo.fin || this.va < this.T) this.vidas(b);
    return b;
  }

  private escena(at: number, movil: boolean): MarchNow {
    const { yo, el, T } = this;
    const gana = this.duelo.fin?.gana;
    const { de } = this.fotos[0]!;
    return {
      ...escenaDe({ heading: 'bosque', hour: 13 }),
      mode: 'fight',
      crew: this.quienes[yo],
      dress: this.ropa,
      vivo: {
        script: this.guion,
        at,
        entrada: 0,
        atras: [],
        filas: { paso: movil ? 11 : 19, movil },
        ...(at >= T ? { fin: { won: gana === yo, at: T } } : {}),
        contra: {
          crew: this.quienes[el],
          dress: this.ropa,
          script: this.espejo,
          won: gana === el,
          encima: {
            heroes: de[yo].map((x) => x.encima),
            foes: de[el].map((x) => x.encima),
          },
        },
      },
    };
  }

  /** La vida de cada uno, sobre la cabeza. */
  private vidas(b: PixelBuffer): void {
    const { de } = this.fotos[0]!;
    // (En el móvil van más juntos.)
    const w = this.movil ? 12 : 18;
    for (const [cajas, bando] of [
      [this.visor.cajas.heroes, this.yo],
      [this.visor.cajas.foes, this.el],
    ] as const)
      cajas.forEach((c, i) => {
        if (!c) return;
        const { vida } = de[bando][i]!;
        const x = c.x - w / 2;
        const y = c.top - 7;
        b.rect(x - 1, y - 1, w + 2, 4, rgba('#181425'));
        const color = vida < 0.35 ? '#e43b44' : bando === this.yo ? '#63c74d' : '#f77622';
        b.rect(x, y, Math.max(1, Math.round(w * vida)), 2, rgba(color));
      });
  }
}
