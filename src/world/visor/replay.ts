/**
 * La pelea del visor, tal cual fue (usuario, 28 de noviembre: «el visor debería ser una
 * representación exacta de la pelea»): se vuelve a jugar la pelea de verdad (`Combat`, que es
 * determinista con su semilla) y sus sucesos se pasan a un guion con lo que hace cada muñeco y
 * cuándo: quién pega a quién, cuánto, si es crítico, las curas, el golpe fuerte y quién cae.
 *
 * El motor y el dibujo no siempre cuentan los mismos enemigos (una manada de tres lobos es una
 * sola unidad; el ahogado lleva esbirros que no se dibujan). Si cuadran, cada muñeco es su
 * unidad; si no, la vida de todos se reparte a partes iguales entre los muñecos: cada uno cae con
 * el golpe que se lleva su parte, y el último con el que acaba la pelea.
 */
import type { DespiertaId } from '../../core/despertar';
import type { EfectoId } from '../../core/maestrias';
import type { CombatEvent, CombatSetup } from '../../core/combat';
import { RESPUESTAS, type RespuestaId } from '../../core/clases';
import type { AbilityId, Deja } from '../../core/fight';
import type { TraitId } from '../../core/party';
import type { ColorR3, MoveId } from '../../core/movimientos';
import type { Linea } from '../../core/filas';
import { engineFor } from '../../core/motor';

/** Un golpe que da alguien (o una cura): a quién (índice de muñeco) y cuánto. */
export interface Blow {
  to: number;
  amount: number;
  crit: boolean;
}

/** Lo que hace uno en un momento (segundos de la pelea): pegar, el golpe fuerte o curar. */
export interface Act {
  at: number;
  kind: 'golpe' | 'fuerte' | 'cura' | 'habilidad';
  blows: Blow[];
  /** Desde la v2 (T3.4): el movimiento que suelta un enemigo (y su nombre propio, si lo tiene). */
  move?: MoveId;
  name?: string;
  /** A quiénes va (índices de héroe), aunque no les quite nada (el veneno, el agarre). */
  aim?: number[];
  /**
   * R3 (parte 4): el especial que lanza un héroe (para su gesto y su efecto, `gestos.ts`) y a
   * quién va: un enemigo (`foe`, su muñeco) o uno de los suyos (`ally`, Curar y Barrera).
   */
  skill?: AbilityId;
  foe?: number;
  ally?: number;
}

/** Lo que recibe uno: un golpe (con quién se lo da) o una cura. */
export interface Taken {
  at: number;
  from: number;
  amount: number;
  crit: boolean;
  /** El triángulo de las armas: a favor de quien pega (1) o en contra (-1). */
  vent?: 1 | -1;
  heal?: boolean;
  /** Lo quita la quemadura: solo la cifra (ni parpadeo ni gesto de nadie). */
  quema?: true;
  /** El golpe fuerte del jefe (tiembla todo). */
  big?: boolean;
  /** Desde la v2 (Beta): el golpe no entró (falla o lo esquiva); se ve la palabra, no la cifra. */
  miss?: 'falla' | 'esquiva';
}

export interface Track {
  acts: Act[];
  taken: Taken[];
  /** Cuándo cae (segundos de la pelea; Infinity, si aguanta). */
  downAt: number;
  /** Lo invocaron nuevo (T3.4): no se ve hasta entonces y sale del suelo. */
  bornAt?: number;
  /** Caídas de las que se levantó (invocar, Purificar): cuándo cayó y cuándo se levantó. */
  ups?: { down: number; up: number }[];
  /** Los jefes: cuándo pasa de fase (la primera de la lista, a la fase 1…). */
  phases?: number[];
  /** Cuándo se enfurece (y ya no se le pasa). */
  furyAt?: number;
  /** Con la barrera puesta: de cuándo a cuándo (Infinity, si sigue). */
  barrier?: { from: number; to: number }[];
  /** Ardiendo (Beta): de cuándo a cuándo. */
  arde?: { from: number; to: number }[];
  /** Los ataques de área: las brasas bajo sus pies, el granizo que le cae y lo que le dejan. */
  brasas?: { from: number; to: number }[];
  piedras?: { at: number; from: number }[];
  deja?: { at: number; que: Deja; s: number; vida?: number }[];
  /** De qué se libra y cuándo (sale de la barriga o del hielo). */
  libras?: { at: number; que: Deja }[];
  /** Hechizado por los hilos: cuándo pega y a quién de los suyos. */
  hilos?: { at: number; to: number }[];
  /** Los especiales que para un jefe (`listo`: se prepara y para en esos s) y de qué héroe. */
  replicas?: { at: number; color: ColorR3; heroe: number; listo?: number }[];
  /** Cuándo se la rompen (la Bola de fuego). */
  brokeAt?: number[];
  /**
   * Desde T4.4 (las dos líneas, CB8): su línea al empezar, cuándo pasa a otra (avanza) y sus viajes
   * (sale de su línea a pegar o a cargar: cuándo sale, lo que tarda en llegar y en volver, a quién;
   * `foe`: el blanco es un enemigo, si quien sale es un héroe).
   */
  row?: Linea;
  lines?: { at: number; row: Linea }[];
  trips?: Trip[];
  /** Desde 4b (R3): los especiales que carga un héroe (su aviso), en su orden. */
  cargas?: Carga[];
  /** Desde 4c: cuándo para un especial (el «¡Parado!», del color de lo parado) y a quién. */
  parados?: { at: number; color: ColorR3; foe: number }[];
  /** Desde 4c: las reacciones que salen bien (con parada o, las verdes, limpiando): `Reaccion`. */
  reacciones?: Reaccion[];
  /** Desde 4c: cuándo gasta su reacción en falso («¡Fallo!»). */
  fallos?: number[];
  /** Sus rasgos que saltan (`core/rasgos.ts`): cuándo, lo que dura (s) y las monedas del codicioso. */
  rasgos?: { at: number; rasgo: TraitId; s?: number; oro?: number; mal?: true }[];
  /** Sus legendarias despiertas que saltan (`core/despertar.ts`). */
  despiertas?: { at: number; id: DespiertaId }[];
  /**
   * La maestría de su arma que salta (`core/maestrias.ts`): cuándo, contra quién (un muñeco; en la
   * cura, uno de los suyos), lo que dura (s) y, en el rebote, a quién había dado antes.
   */
  maestrias?: { at: number; efecto: EfectoId; to: number; s?: number; antes?: number }[];
}

/**
 * Un especial que se carga (4b): cuándo empieza, lo que avisa (s), cuál, a quién va (un enemigo,
 * `foe`, o uno de los suyos, `ally`) y, si le aturden o cae antes, cuándo lo pierde (`lost`).
 */
export interface Carga {
  at: number;
  warn: number;
  skill: AbilityId;
  foe?: number;
  ally?: number;
  lost?: number;
}

/**
 * Una reacción que sale bien (4c): cuándo, cuál, al enemigo que para y a quién protege (uno de los
 * suyos; él mismo, si iba a por él); `magia`: lo que venía era un conjuro.
 */
export interface Reaccion {
  at: number;
  id: RespuestaId;
  foe: number;
  al: number;
  magia?: true;
}

/** Un viaje de ir, pegar y volver (T4.4): segundos de la pelea. */
export interface Trip {
  at: number;
  go: number;
  back: number;
  /** El blanco (índice de muñeco del otro bando). */
  to: number;
  charge?: boolean;
  /** Se queda donde llega (R1); `frente`: en el centro del hueco, no junto a su blanco. */
  stay?: boolean;
  frente?: boolean;
  /** El salto del acechador; `cepo`: cae entre las dos líneas, en la Trampa. */
  salto?: boolean;
  cepo?: boolean;
  /** Va por debajo de la tierra. */
  tunel?: boolean;
  /** Un héroe que va a por uno que se ha colado detrás. */
  dentro?: boolean;
  /** El cobarde que huye: a la segunda línea; allí, `back` s. */
  atras?: boolean;
}

export interface Script {
  /** Lo que dura la pelea (s). */
  T: number;
  won: boolean;
  heroes: Track[];
  foes: Track[];
  /** Las Trampas puestas: cuándo y, si cae alguien, cuándo, quién (muñeco) y lo que le clava (s). */
  cepos?: { at: number; cierra?: number; foe?: number; s?: number }[];
}

/** Los especiales naranjas que son magia: lo que se para es un orbe, no una flecha. */
const CONJUROS: ReadonlySet<AbilityId> = new Set<AbilityId>(['rayo', 'lanza_luz']);

const cache = new Map<string, Script>();

const conVent = (vent: 1 | -1 | undefined) => (vent ? { vent } : {});

const track = (): Track => ({ acts: [], taken: [], downAt: Infinity });

const withRow = (t: Track, row: Linea | undefined): Track => {
  if (row !== undefined) t.row = row;
  return t;
};

/**
 * El guion que se va escribiendo con los sucesos de una pelea (T3.4): el de una pelea entera
 * (`scriptOf`) o el de una en marcha (el visor en directo, `BossFight`), que crece con cada suceso.
 * `foeUnits`: las unidades enemigas al empezar; si son tantas como muñecos (`n`), cada muñeco es la
 * suya (y los que invoque nuevos, otro más); si no, la vida de todos se reparte entre los muñecos.
 */
export class Guion {
  readonly script: Script;
  private heroIx: Map<string, number>;
  private foeIx: Map<string, number>;
  private oneToOne: boolean;
  private pool: number;
  private n: number;
  private lost = 0;
  private turn = 0;
  private bigAt = -1;
  private lastDown = 0;

  constructor(
    private STEP: number,
    crew: readonly string[],
    foeUnits: readonly { id: string; max: number; row?: Linea }[],
    n: number,
    /** Las líneas de los héroes (T4.4), en el orden de `crew`. */
    heroRows?: readonly (Linea | undefined)[],
  ) {
    this.heroIx = new Map(crew.map((id, i) => [id, i]));
    this.oneToOne = foeUnits.length === n;
    this.foeIx = new Map(foeUnits.map((u, i) => [u.id, i]));
    this.pool = foeUnits.reduce((a, u) => a + u.max, 0);
    this.n = n;
    this.script = {
      T: 0,
      won: false,
      heroes: crew.map((_, i) => withRow(track(), heroRows?.[i])),
      foes: Array.from({ length: n }, (_, j) =>
        withRow(track(), this.oneToOne ? foeUnits[j]?.row : undefined),
      ),
    };
  }

  /** La línea de uno nuevo que invocan (T4.4; el suceso no la trae). */
  rowOf(id: string, row: Linea | undefined): void {
    const j = this.foeOf(id);
    if (j !== undefined) withRow(this.script.foes[j]!, row);
  }

  /** El muñeco de una unidad enemiga (los que cuadran uno a uno), si lo tiene. */
  foeOf(id: string): number | undefined {
    return this.oneToOne ? this.foeIx.get(id) : undefined;
  }

  /** Los muñecos enemigos en pie en `at`. */
  private up(at: number): number[] {
    const foes = this.script.foes;
    return foes.map((_, j) => j).filter((j) => foes[j]!.downAt > at);
  }

  /** El muñeco que recibe lo que va a una unidad enemiga. */
  private foeTo(id: string, at: number): number {
    return this.oneToOne ? this.foeIx.get(id)! : (this.up(at)[0] ?? this.n - 1);
  }

  /** El muñeco que da lo que hace una unidad enemiga. */
  private foeFrom(id: string, at: number): number {
    if (this.oneToOne) return this.foeIx.get(id)!;
    const alive = this.up(at);
    return alive.length ? alive[this.turn++ % alive.length]! : 0;
  }

  /** El último acto de alguien en este mismo paso (los golpes de un mismo paso van juntos). */
  private actAt(t: Track, at: number, kind: Act['kind']): Act {
    const last = t.acts[t.acts.length - 1];
    if (last && last.at === at && (last.kind === kind || kind === 'golpe')) return last;
    const a: Act = { at, kind, blows: [] };
    t.acts.push(a);
    return a;
  }

  /** A quién va lo que avisa cada enemigo (el primero de los héroes a los que apunta). */
  private avisa = new Map<string, number>();
  /** Si lo que carga es un conjuro (los especiales de otro héroe; los enemigos lo dicen al pararlos). */
  private conjura = new Map<string, boolean>();
  /** Apunta una reacción (la parada llega tras el gasto: se queda con la buena). */
  private reacciona(id: string, r: Reaccion): void {
    const tr = this.script.heroes[this.heroIx.get(id)!]!;
    const ya = tr.reacciones?.at(-1);
    if (ya && ya.at === r.at) tr.reacciones!.pop();
    (tr.reacciones ??= []).push(r);
  }
  private isHero = (id: string) => this.heroIx.has(id);
  private isFoe = (id: string) => this.foeIx.has(id);

  /** A quién de los héroes va lo que avisa el enemigo `id` (nadie en concreto: a todos o a los suyos). */
  apunta(id: string, to: string | undefined): void {
    const i = to === undefined ? undefined : this.heroIx.get(to);
    if (i === undefined) this.avisa.delete(id);
    else this.avisa.set(id, i);
  }

  /** Un suceso más de la pelea (en su orden). */
  feed(e: CombatEvent): void {
    const at = e.step * this.STEP;
    const { heroes, foes } = this.script;
    const heroIx = this.heroIx;
    if (at > this.script.T) this.script.T = at;
    if (e.kind === 'special') this.bigAt = at;
    else if (e.kind === 'skill' && this.isHero(e.from)) {
      // Curar: su gesto es el de la cura (la cura llega en este mismo paso y se junta).
      const a = this.actAt(
        heroes[heroIx.get(e.from)!]!,
        at,
        e.skill === 'curar' ? 'cura' : 'habilidad',
      );
      a.skill = e.skill;
      if (e.to !== undefined && this.isHero(e.to)) a.ally = heroIx.get(e.to)!;
      else if (e.to !== undefined && this.isFoe(e.to)) a.foe = this.foeTo(e.to, at);
    } else if (e.kind === 'carga' && this.isHero(e.from)) {
      const t = heroes[heroIx.get(e.from)!]!;
      const c: Carga = { at, warn: e.warn, skill: e.skill };
      if (e.to !== undefined && this.isHero(e.to)) c.ally = heroIx.get(e.to)!;
      else if (e.to !== undefined && this.isFoe(e.to)) c.foe = this.foeTo(e.to, at);
      (t.cargas ??= []).push(c);
    } else if (e.kind === 'carga' && this.isFoe(e.from)) {
      // En un duelo, lo que avisa el otro es el especial que carga.
      this.apunta(e.from, e.to);
      this.conjura.set(e.from, CONJUROS.has(e.skill));
    } else if (e.kind === 'lost' && this.isHero(e.from)) {
      const c = heroes[heroIx.get(e.from)!]!.cargas?.at(-1);
      if (c && c.lost === undefined) c.lost = at;
    } else if (e.kind === 'intent' && this.isFoe(e.from)) {
      this.apunta(
        e.from,
        e.to.find((id) => this.isHero(id)),
      );
    } else if (e.kind === 'respond' && this.isHero(e.from)) {
      this.actAt(heroes[heroIx.get(e.from)!]!, at, 'habilidad');
      // Una verde sin nada que parar: limpia lo que ya tenían (si es en falso, `fallo` la quita).
      const yo = heroIx.get(e.from)!;
      if (RESPUESTAS[e.response].color === 'verde') {
        const al = e.to !== undefined && this.isHero(e.to) ? heroIx.get(e.to)! : yo;
        this.reacciona(e.from, { at, id: e.response, foe: this.up(at)[0] ?? 0, al });
      }
    } else if (e.kind === 'heal' && this.isHero(e.from) && this.isHero(e.to)) {
      const from = heroIx.get(e.from)!;
      const to = heroIx.get(e.to)!;
      // (La cura del báculo va con su golpe: el gesto es el del golpe.)
      const mae = heroes[from]!.maestrias?.at(-1);
      if (mae?.at !== at || mae.efecto !== 'cura')
        this.actAt(heroes[from]!, at, 'cura').blows.push({ to, amount: e.amount, crit: false });
      heroes[to]!.taken.push({ at, from, amount: e.amount, crit: false, heal: true });
    } else if (e.kind === 'heal' && this.isFoe(e.from) && this.isFoe(e.to) && this.oneToOne) {
      // Un enemigo cura (o se cura): su gesto y la cifra en verde.
      const from = this.foeIx.get(e.from)!;
      const to = this.foeIx.get(e.to)!;
      this.actAt(foes[from]!, at, 'cura');
      foes[to]!.taken.push({ at, from, amount: e.amount, crit: false, heal: true });
    } else if (e.kind === 'hit' && this.isHero(e.from) && this.isFoe(e.to)) {
      const from = heroIx.get(e.from)!;
      const to = this.foeTo(e.to, at);
      if (!e.quema)
        this.actAt(heroes[from]!, at, 'golpe').blows.push({ to, amount: e.amount, crit: e.crit });
      foes[to]!.taken.push({
        at,
        from,
        amount: e.amount,
        crit: e.crit,
        ...conVent(e.vent),
        ...(e.quema ? { quema: true } : {}),
      });
      if (!this.oneToOne) {
        this.lost += e.dealt;
        // Cae el de delante cuando se lleva su parte (el último, con la pelea).
        const n = this.n;
        const share = (this.pool * (n - this.up(at).length + 1)) / n;
        if (this.up(at).length > 1 && this.lost >= share - 1e-6) foes[to]!.downAt = at;
      }
    } else if (e.kind === 'hit' && this.isFoe(e.from) && this.isHero(e.to)) {
      const big = this.bigAt === at;
      const from = this.foeFrom(e.from, at);
      const to = heroIx.get(e.to)!;
      if (!e.quema && !e.suelta)
        this.actAt(foes[from]!, at, big ? 'fuerte' : 'golpe').blows.push({
          to,
          amount: e.amount,
          crit: e.crit,
        });
      heroes[to]!.taken.push({
        at,
        from,
        amount: e.amount,
        crit: e.crit,
        big: big && !e.quema,
        ...conVent(e.vent),
        ...(e.quema ? { quema: true } : {}),
      });
      // La suerte le deja en pie: su palabra, como los rasgos.
      if (e.saved) (heroes[to]!.rasgos ??= []).push({ at, rasgo: 'afortunado' });
    } else if (e.kind === 'maestria' && this.isHero(e.from)) {
      const tr = heroes[heroIx.get(e.from)!]!;
      const act = tr.acts.at(-1);
      const antes = act?.at === at ? act.blows[0]?.to : undefined;
      (tr.maestrias ??= []).push({
        at,
        efecto: e.efecto,
        to: this.isHero(e.to) ? heroIx.get(e.to)! : this.foeTo(e.to, at),
        ...(e.s ? { s: e.s } : {}),
        ...(e.efecto === 'rebote' && antes !== undefined ? { antes } : {}),
      });
    } else if (e.kind === 'despierta' && this.isHero(e.from)) {
      (heroes[heroIx.get(e.from)!]!.despiertas ??= []).push({ at, id: e.id });
    } else if (e.kind === 'rasgo' && this.isHero(e.from)) {
      const tr = heroes[heroIx.get(e.from)!]!;
      (tr.rasgos ??= []).push({
        at,
        rasgo: e.rasgo,
        ...(e.s ? { s: e.s } : {}),
        ...(e.oro ? { oro: e.oro } : {}),
        ...(e.mal ? { mal: true } : {}),
      });
      if (e.rasgo === 'cobarde')
        (tr.trips ??= []).push({ at, go: 0.45, back: e.s ?? 0, to: 0, stay: true, atras: true });
    } else if (e.kind === 'unleash' && this.isFoe(e.from)) {
      // Suelta un movimiento (v2): su gesto, con qué y a por quién (para su efecto).
      const from = this.foeFrom(e.from, at);
      const a: Act = {
        at,
        kind: 'fuerte',
        blows: [],
        move: e.move,
        ...(e.name ? { name: e.name } : {}),
        aim: e.to.filter((id) => this.isHero(id)).map((id) => heroIx.get(id)!),
      };
      foes[from]!.acts.push(a);
      if (e.move === 'furia') foes[from]!.furyAt ??= at;
      if (e.move === 'barrera') (foes[from]!.barrier ??= []).push({ from: at, to: Infinity });
    } else if (e.kind === 'answer' && this.isFoe(e.to)) {
      // Para a tiempo (4c): el «¡Parado!» sobre quien para, del color de lo parado.
      if (this.isHero(e.from) && e.color)
        (heroes[heroIx.get(e.from)!]!.parados ??= []).push({
          at,
          color: e.color,
          foe: this.foeTo(e.to, at),
        });
      if (this.isHero(e.from) && e.by in RESPUESTAS)
        this.reacciona(e.from, {
          at,
          id: e.by as RespuestaId,
          foe: this.foeTo(e.to, at),
          al: this.avisa.get(e.to) ?? heroIx.get(e.from)!,
          ...((this.conjura.get(e.to) ?? e.move === 'conjuro') ? { magia: true as const } : {}),
        });
      if (e.move === 'barrera') {
        // La barrera, rota (la Bola de fuego).
        const tr = foes[this.foeTo(e.to, at)]!;
        this.barrierOff(tr, at);
        (tr.brokeAt ??= []).push(at);
      }
    } else if (e.kind === 'arde') {
      const tr = this.de(e.to);
      const ya = tr?.arde?.at(-1);
      // (Si ya ardía, sigue.)
      if (ya && ya.to >= at) ya.to = Math.max(ya.to, at + e.s);
      else if (tr) (tr.arde ??= []).push({ from: at, to: at + e.s });
      if (tr && e.brasas) (tr.brasas ??= []).push({ from: at, to: at + e.s });
    } else if (e.kind === 'piedra' && this.isHero(e.to)) {
      const de = this.foeIx.get(e.from) ?? 0;
      (heroes[heroIx.get(e.to)!]!.piedras ??= []).push({ at: at + e.s, from: de });
    } else if (e.kind === 'replica' && this.isHero(e.to)) {
      const f = foes[this.foeTo(e.from, at)];
      const x = { at, color: e.color, heroe: heroIx.get(e.to)! };
      (f!.replicas ??= []).push(e.listo ? { ...x, listo: e.listo } : x);
    } else if (e.kind === 'deja' && this.isHero(e.to)) {
      (heroes[heroIx.get(e.to)!]!.deja ??= []).push({
        at,
        que: e.que,
        s: e.s,
        ...(e.vida ? { vida: e.vida } : {}),
      });
    } else if (e.kind === 'libra' && this.isHero(e.to)) {
      const tr = heroes[heroIx.get(e.to)!]!;
      const d = tr.deja?.filter((x) => x.que === e.que).at(-1);
      if (d) d.s = Math.min(d.s, at - d.at);
      (tr.libras ??= []).push({ at, que: e.que });
    } else if (e.kind === 'hilo' && this.isHero(e.from) && this.isHero(e.to)) {
      (heroes[heroIx.get(e.from)!]!.hilos ??= []).push({ at, to: heroIx.get(e.to)! });
    } else if (e.kind === 'purge') {
      this.apaga(e.to, at);
    } else if (e.kind === 'fallo' && this.isHero(e.from)) {
      const tr = heroes[heroIx.get(e.from)!]!;
      (tr.fallos ??= []).push(at);
      if (tr.reacciones?.at(-1)?.at === at) tr.reacciones.pop();
    } else if (e.kind === 'phase' && this.isFoe(e.from))
      (foes[this.foeFrom(e.from, at)]!.phases ??= []).push(at);
    else if (e.kind === 'summon' && this.oneToOne) {
      if (e.nuevo) {
        // Uno nuevo: un muñeco más, que sale del suelo.
        this.foeIx.set(e.to, foes.length);
        foes.push({ ...track(), bornAt: at });
        this.n++;
      } else if (this.isFoe(e.to)) {
        const tr = foes[this.foeIx.get(e.to)!]!;
        (tr.ups ??= []).push({ down: tr.downAt, up: at });
        tr.downAt = Infinity;
      }
    } else if (e.kind === 'trip') {
      // Sale de su línea a pegar o a cargar (T4.4).
      const trip = (tr: Track, to: number) =>
        (tr.trips ??= []).push({
          at,
          go: e.go,
          back: e.back,
          to,
          ...(e.charge ? { charge: true } : {}),
          ...(e.stay ? { stay: true } : {}),
          ...(e.frente ? { frente: true } : {}),
          ...(e.salto ? { salto: true } : {}),
          ...(e.cepo ? { cepo: true } : {}),
          ...(e.tunel ? { tunel: true } : {}),
          ...(e.dentro ? { dentro: true } : {}),
        });
      if (this.isHero(e.from) && this.isFoe(e.to) && this.oneToOne)
        trip(heroes[heroIx.get(e.from)!]!, this.foeIx.get(e.to)!);
      else if (this.isFoe(e.from) && this.isHero(e.to) && this.oneToOne)
        trip(foes[this.foeIx.get(e.from)!]!, heroIx.get(e.to)!);
    } else if (e.kind === 'trampa') {
      (this.script.cepos ??= []).push({ at });
    } else if (e.kind === 'cepo') {
      const c = this.script.cepos?.find((x) => x.cierra === undefined);
      if (c) Object.assign(c, { cierra: at, foe: this.foeTo(e.to, at), s: e.s });
    } else if (e.kind === 'line') {
      const tr = this.isHero(e.from)
        ? heroes[heroIx.get(e.from)!]
        : this.oneToOne && this.isFoe(e.from)
          ? foes[this.foeIx.get(e.from)!]
          : undefined;
      if (tr) (tr.lines ??= []).push({ at, row: e.row });
    } else if (e.kind === 'raise' && this.isHero(e.to)) {
      const tr = heroes[heroIx.get(e.to)!]!;
      (tr.ups ??= []).push({ down: tr.downAt, up: at });
      tr.downAt = Infinity;
    } else if (e.kind === 'miss') {
      // Un golpe que no entra (v2): sobre quien lo recibía, «¡Falla!» o «¡Esquiva!».
      const miss = e.dodge ? ('esquiva' as const) : ('falla' as const);
      if (this.isHero(e.from) && this.isFoe(e.to))
        foes[this.foeTo(e.to, at)]!.taken.push({
          at,
          from: heroIx.get(e.from)!,
          amount: 0,
          crit: false,
          miss,
        });
      else if (this.isFoe(e.from) && this.isHero(e.to))
        heroes[heroIx.get(e.to)!]!.taken.push({
          at,
          from: this.foeFrom(e.from, at),
          amount: 0,
          crit: false,
          miss,
        });
    } else if (e.kind === 'down') {
      const id = e.to;
      this.apaga(id, at);
      // Si cae quien soltó el granizo, no caen más piedras.
      const j = this.foeIx.get(id);
      if (j !== undefined)
        for (const h of heroes)
          if (h.piedras) h.piedras = h.piedras.filter((p) => p.from !== j || p.at <= at);
      if (this.isHero(id)) heroes[heroIx.get(id)!]!.downAt = at;
      else if (this.isFoe(id)) {
        if (this.oneToOne) {
          const tr = foes[this.foeIx.get(id)!]!;
          tr.downAt = at;
          this.barrierOff(tr, at);
        } else this.lastDown = at;
      }
    }
  }

  /** La pista de quien sea (los enemigos, solo si cuadran uno a uno). */
  private de(id: string): Track | undefined {
    if (this.isHero(id)) return this.script.heroes[this.heroIx.get(id)!];
    return this.oneToOne && this.isFoe(id) ? this.script.foes[this.foeIx.get(id)!] : undefined;
  }

  private apaga(id: string, at: number): void {
    const tr = this.de(id);
    for (const a of [tr?.arde?.at(-1), tr?.brasas?.at(-1)]) if (a && a.to > at) a.to = at;
  }

  private barrierOff(tr: Track, at: number): void {
    const b = tr.barrier?.at(-1);
    if (b && b.to === Infinity) b.to = at;
  }

  /**
   * Lo que no deja suceso (en directo, tras cada paso): la barrera que se acaba sola o se la comen
   * los golpes.
   */
  poll(units: readonly { id: string; barrier?: number; barrierLeft?: number }[], t: number): void {
    for (const u of units) {
      const j = this.foeOf(u.id);
      if (j === undefined) continue;
      const tr = this.script.foes[j]!;
      if (!((u.barrier ?? 0) > 0 && (u.barrierLeft ?? 0) > 0)) this.barrierOff(tr, t);
    }
  }

  /** Se acabó: cómo y cuándo. */
  end(won: boolean, T: number): Script {
    const s = this.script;
    s.won = won;
    s.T = T;
    // Repartido: los que quedaban caen con el golpe que acaba la pelea.
    if (!this.oneToOne && won)
      for (const f of s.foes) if (f.downAt === Infinity) f.downAt = this.lastDown;
    return s;
  }
}

/**
 * Un duelo: dos guiones de la misma pelea, cada uno con los suyos de héroes, hechos uno (lo que hace
 * cada cual, contado por su bando) y visto desde los dos lados. Crecen con ellos.
 */
export function enPareja(a: Guion, b: Guion): [Script, Script] {
  const [x, y] = [a.script, b.script];
  return [
    { T: 0, won: false, heroes: x.heroes, foes: y.heroes },
    { T: 0, won: false, heroes: y.heroes, foes: x.heroes },
  ];
}

/**
 * El guion de una pelea para unos héroes (sus ids, en el orden en que se dibujan) y unos
 * muñecos enemigos (`n`, de delante atrás).
 */
export function scriptOf(setup: CombatSetup, crew: readonly string[], n: number): Script {
  // Con el motor de su versión (las peleas guardadas se repiten con el suyo).
  const { version, STEP, combat } = engineFor(setup);
  const key = `${version}|${setup.seed}|${setup.boss}|${crew.join(',')}|${n}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = combat(setup, [], true);
  const res = c.run();
  const g = new Guion(
    STEP,
    crew,
    c.units.filter((u) => u.side === 'e'),
    n,
    crew.map((id) => c.unit(id)?.row),
  );
  for (const e of c.events) g.feed(e);
  const s = g.end(res.won, res.steps * STEP);
  cache.set(key, s);
  return s;
}

/**
 * Un guion de relleno para las peleas guardadas sin la suya (de antes de que se apuntara): por
 * turnos, el grupo y los enemigos se van dando, y caen todos al final.
 */
export function stubScript(heroes: number, n: number, won: boolean, turn: number): Script {
  const h = Array.from({ length: heroes }, track);
  const f = Array.from({ length: n }, track);
  const turns = 4 + 2 * n;
  const H = turns / 2;
  let down = 0;
  for (let k = 0; k < turns && heroes && n; k++) {
    const at = (k + 0.32) * turn;
    if (k % 2 === 0) {
      const from = (k >> 1) % heroes;
      const to = Math.min(n - 1, down);
      h[from]!.acts.push({ at, kind: 'golpe', blows: [{ to, amount: 0, crit: false }] });
      f[to]!.taken.push({ at, from, amount: 0, crit: false });
      // Cada uno cae con su golpe (el último, con el de acabar, si ganan).
      if (won && (k >> 1) + 1 >= Math.round(((down + 1) * H) / n)) f[down++]!.downAt = at;
    } else {
      const alive = f.map((_, j) => j).filter((j) => f[j]!.downAt > at);
      if (!alive.length) continue;
      const from = alive[(k >> 1) % alive.length]!;
      const to = (k >> 1) % Math.min(2, heroes);
      f[from]!.acts.push({ at, kind: 'golpe', blows: [{ to, amount: 0, crit: false }] });
      h[to]!.taken.push({ at, from, amount: 0, crit: false });
    }
  }
  return { T: turns * turn, won, heroes: h, foes: f };
}
