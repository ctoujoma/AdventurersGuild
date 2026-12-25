/**
 * El duelo entre dos jugadores (prototipo del multijugador; `docs/online.md`, paso 2): héroes contra
 * héroes, con el motor de las peleas tal cual (`Combat`). Los del anfitrión son el bando `a` (lado
 * `h` del motor) y los del invitado, el `b` (lado `e`).
 *
 * El motor da a cada lado reglas distintas (los enemigos no tienen botones ni ficha de héroe). Aquí
 * valen las de héroe para los dos con un **espejo**: mientras actúa o recibe una orden uno del bando
 * `b`, se cambian los lados de todos y luego se devuelven. Y como los especiales de héroe avisan de
 * otra forma que los de los enemigos (`aviso` en vez de `intent`), mientras actúa uno se les pone a
 * los rivales la intención de su color: así las reacciones los paran con la cuenta de siempre.
 *
 * Todo sale de la semilla, los equipos y las órdenes: con lo mismo, los dos jugadores ven la misma
 * pelea y solo viajan los botones (`core/duelo-sincro.ts`).
 */
import { GARMENTS, TINTS, type Dress } from '../data/custom';
import { ARMAS_DE, armaDe, serieDe, type ArmaId } from './armas';
import { LIBRE, type ArbolState } from './arboles';
import { grupoMano } from './campo';
import {
  ATAQUES,
  AVISO,
  RESPUESTAS,
  delArbol,
  kitDe,
  type AtaqueId,
  type RespuestaId,
} from './clases';
import { Combat, MAX_TIME, type Order } from './combat';
import { heroUnit } from './ficha';
import {
  abilityOf,
  alive,
  type AbilityId,
  type FightEvent,
  type HeroChoices,
  type OrderInput,
  type Ranura,
  type Unit,
} from './fight';
import { CLASSES, generateHero } from './generate';
import type { Hero } from './model';
import { fichaValida, type FichaDuelo } from './duelo-ficha';
import type { ColorR3, MoveId } from './movimientos';
import type { ClassId } from './party';
import { Rng, hashString } from './rng';

export type Bando = 'a' | 'b';
export const otroBando = (b: Bando): Bando => (b === 'a' ? 'b' : 'a');

/** Cuántos héroes lleva cada uno, como mucho, y a qué nivel pelean todos en el modo igualado. */
export const POR_BANDO = 4;
export const NIVEL_DUELO = 10;
/**
 * Lo que cambia para que dé tiempo a leer los avisos (perillas): la vida de todos por esto (entre
 * héroes, sin ello, el de delante caía antes de lanzar su primer especial) y lo que le falta al
 * primer especial (parte de su recarga). Con ello, un duelo ronda el minuto.
 */
export const VIDA_DUELO = 2.2;
const PRIMERO = 0.35;

/** Quién es un héroe de la partida de un jugador: solo para verlo y nombrarlo. */
export interface Quien {
  id: string;
  name: string;
  sex: Hero['sex'];
  /** De aquí sale su cara. */
  seed: string;
  dress?: Dress;
}

/** Un héroe del equipo: lo que se elige y, para el modo «con todo», su ficha de verdad. */
export interface Elegido {
  /** Uno de los suyos; sin esto, uno de prueba (nombre y cara, al azar). */
  quien?: Quien;
  cls: ClassId;
  ataque: AtaqueId;
  respuesta: RespuestaId;
  arma: ArmaId;
  ficha?: FichaDuelo;
}

/** El equipo de un jugador; `semilla`: de ahí salen los nombres y las caras de los suyos. */
export interface Equipo {
  semilla: string;
  heroes: Elegido[];
}

/** El equipo de serie. */
export const EQUIPO_SERIE: readonly Elegido[] = [
  { cls: 'guerrero', ataque: 'golpe_brutal', respuesta: 'interponerse', arma: 'espada' },
  { cls: 'mago', ataque: 'bola', respuesta: 'escudo_arcano', arma: 'baculo' },
  { cls: 'clerigo', ataque: 'curar', respuesta: 'purificar', arma: 'maza' },
  { cls: 'explorador', ataque: 'disparo_apuntado', respuesta: 'tiro_certero', arma: 'arco' },
];

/** Uno de una clase, con lo primero que tiene. */
export function deClase(cls: ClassId): Elegido {
  const pool = delArbol(cls);
  return { cls, ataque: pool.ataques[0]!, respuesta: pool.respuestas[0]!, arma: ARMAS_DE[cls][0]! };
}

/**
 * Un héroe de la partida, para el duelo: él, con sus habilidades y el tipo de arma que lleva. El
 * nivel, los atributos y el equipo se quedan en casa (modo justo).
 */
export function deHeroe(h: Hero, arbol?: ArbolState): Elegido {
  const { ataque, respuesta } = kitDe(h.cls, h.lvl, h.kit, arbol);
  const { arma } = armaDe(h, h.worn?.arma);
  const { id, name, sex, seed, dress } = h;
  return {
    quien: { id, name, sex, seed, ...(dress ? { dress } : {}) },
    cls: h.cls,
    ataque,
    respuesta,
    // (A puñetazos no se bate nadie: con la suya de serie.)
    arma: ARMAS_DE[h.cls].includes(arma) ? arma : serieDe(h),
  };
}

/** Los de la partida que pueden batirse (heridos y de viaje también: no les pasa nada). */
export const batibles = (heroes: readonly Hero[]): Hero[] =>
  heroes.filter((h) => h.status !== 'muerto').sort((a, b) => b.lvl - a.lvl);

/** El equipo con que se empieza: los suyos de más nivel y, si faltan, los de serie. */
export function equipoDe(heroes: readonly Hero[], arbol?: ArbolState): Elegido[] {
  const suyos = batibles(heroes)
    .slice(0, POR_BANDO)
    .map((h) => deHeroe(h, arbol));
  return [...suyos, ...EQUIPO_SERIE.slice(suyos.length)];
}

const corta = (x: unknown, max: number): x is string =>
  typeof x === 'string' && x.length > 0 && x.length <= max;

function quienValido(x: unknown): Quien | null {
  const q = x as Partial<Quien> | null;
  if (!q || !corta(q.id, 80) || !corta(q.name, 60) || !corta(q.seed, 80)) return null;
  if (q.sex !== 'm' && q.sex !== 'f') return null;
  const { dye, garment } = q.dress ?? {};
  const dress: Dress = {
    ...(dye && Object.hasOwn(TINTS, dye) ? { dye } : {}),
    ...(garment && Object.hasOwn(GARMENTS, garment) ? { garment } : {}),
  };
  return {
    id: q.id,
    name: q.name,
    sex: q.sex,
    seed: q.seed,
    ...(Object.keys(dress).length ? { dress } : {}),
  };
}

/** El equipo que ha mandado el otro, si está bien (solo lo que existe y es de su clase). */
export function equipoValido(x: unknown): Equipo | null {
  const e = x as Partial<Equipo> | null;
  if (!e || typeof e.semilla !== 'string' || e.semilla.length > 40) return null;
  if (!Array.isArray(e.heroes) || !e.heroes.length || e.heroes.length > POR_BANDO) return null;
  const heroes: Elegido[] = [];
  for (const h of e.heroes as Partial<Elegido>[]) {
    if (!h || !CLASSES.includes(h.cls as ClassId)) return null;
    const cls = h.cls as ClassId;
    const pool = delArbol(cls);
    if (!pool.ataques.includes(h.ataque as AtaqueId)) return null;
    if (!pool.respuestas.includes(h.respuesta as RespuestaId)) return null;
    if (!ARMAS_DE[cls].includes(h.arma as ArmaId)) return null;
    const quien = h.quien === undefined ? undefined : quienValido(h.quien);
    if (quien === null) return null;
    const ficha = h.ficha === undefined ? undefined : fichaValida(h.ficha, cls);
    if (ficha === null) return null;
    heroes.push({
      ...(quien ? { quien } : {}),
      cls,
      ataque: h.ataque as AtaqueId,
      respuesta: h.respuesta as RespuestaId,
      arma: h.arma as ArmaId,
      ...(ficha ? { ficha } : {}),
    });
  }
  return { semilla: e.semilla, heroes };
}

/** Un héroe de los del duelo, con el arma elegida. */
export type HeroeDuelo = Hero & { serie: ArmaId };

/**
 * Los héroes de un equipo. Las fichas son iguales para los dos (la de su clase, sin rasgos). El
 * nombre y la cara, los suyos si es de una partida; si no, salen de la semilla del jugador.
 */
export function heroesDe(eq: Equipo, bando: Bando): HeroeDuelo[] {
  const usados = new Set(eq.heroes.flatMap((e) => (e.quien ? [e.quien.name] : [])));
  return eq.heroes.map((e, i) => {
    const h = grupoMano([
      { cls: e.cls, lvl: NIVEL_DUELO, ataque: e.ataque, respuesta: e.respuesta, arma: e.arma },
    ])[0]!;
    if (e.quien) return { ...h, ...e.quien, id: `${bando}${i}`, serie: e.arma };
    // Los tres del grupo, con nombres distintos.
    let quien = h;
    for (let k = 0; k < 8; k++) {
      quien = generateHero(new Rng(`duelo:${eq.semilla}:${i}:${k}`), 'x', {
        rank: 0,
        tab: 1,
        cls: e.cls,
      });
      if (!usados.has(quien.name)) break;
    }
    usados.add(quien.name);
    const { name, sex, seed } = quien;
    return { ...h, id: `${bando}${i}`, name, sex, seed, serie: e.arma };
  });
}

/** El color de cada especial (R3: el de la reacción que lo para); el de su gesto en la escena. */
export const COLOR_ESPECIAL: Readonly<Partial<Record<AtaqueId, Exclude<ColorR3, 'negro'>>>> = {
  escudazo: 'rojo',
  golpe_brutal: 'rojo',
  tajo: 'azul',
  desgarro: 'verde',
  provocar: 'amarillo',
  punalada: 'rojo',
  danza: 'azul',
  cuchillo: 'naranja',
  hoja_veneno: 'verde',
  golpe_bajo: 'morado',
  rayo: 'naranja',
  bola: 'azul',
  plaga: 'verde',
  escarcha: 'morado',
  barrera: 'amarillo',
  castigo: 'rojo',
  lanza_luz: 'naranja',
  luz_sagrada: 'azul',
  atadura: 'morado',
  curar: 'amarillo',
  levantar: 'amarillo',
  bendicion: 'amarillo',
  disparo_apuntado: 'naranja',
  lluvia: 'azul',
  flecha_fuego: 'verde',
  trampa: 'morado',
  grito: 'amarillo',
};

/** El movimiento de enemigo que hace de cada color (para que las reacciones lo entiendan). */
const MOVIMIENTO: Readonly<Record<Exclude<ColorR3, 'negro'>, MoveId>> = {
  rojo: 'carga',
  naranja: 'tiro',
  azul: 'barrido',
  verde: 'veneno',
  morado: 'agarre',
  amarillo: 'cura',
};

/** Una orden de un jugador, sin paso (lo pone la pelea). `rendir`: se acaba y gana el otro. */
export type OrdenDuelo = OrderInput<Order> | { kind: 'rendir'; who: '' };

const ACTOS = ['ataque', 'ataque2', 'respuesta'];

/** La orden que ha mandado el otro, si es de las que valen aquí. */
export function ordenValida(x: unknown): OrdenDuelo | null {
  const o = x as { kind?: unknown; who?: unknown; to?: unknown; act?: unknown; r?: unknown } | null;
  if (!o || typeof o.who !== 'string') return null;
  const to = typeof o.to === 'string' ? { to: o.to } : {};
  switch (o.kind) {
    case 'rendir':
      return { kind: 'rendir', who: '' };
    case 'target':
      return typeof o.to === 'string' ? { kind: 'target', who: o.who, to: o.to } : null;
    case 'skill':
      return { kind: 'skill', who: o.who, ...to, ...(o.r === 2 ? { r: 2 } : {}) };
    case 'respond':
      return { kind: 'respond', who: o.who, ...to };
    case 'cola':
      return ACTOS.includes(o.act as string)
        ? { kind: 'cola', who: o.who, act: o.act as 'ataque' | 'ataque2' | 'respuesta' }
        : null;
    default:
      return null;
  }
}

/** Cómo acaba: quién gana (null, empate) y por qué. */
export interface FinDuelo {
  gana: Bando | null;
  por: 'caidos' | 'tiempo' | 'rendido';
}

/** La vida que le queda a un bando (0–1, la media). */
const vidaDe = (us: readonly Unit[]) =>
  us.reduce((s, u) => s + Math.max(0, u.hp) / u.max, 0) / Math.max(1, us.length);

/** El especial que está cargando (el de su ranura). */
const enMarcha = (u: Unit) => abilityOf(u, u.aviso?.r) as AtaqueId;

const ladoDe = (b: Bando) => (b === 'a' ? 'h' : 'e');

export class Duelo extends Combat {
  fin: FinDuelo | null = null;
  readonly heroesDe: Readonly<Record<Bando, HeroeDuelo[]>>;

  /** `real`: con la ficha de verdad de cada uno; si no, todos igualados. */
  constructor(
    private readonly semilla: string,
    a: Equipo,
    b: Equipo,
    real = false,
  ) {
    const ha = heroesDe(a, 'a');
    const hb = heroesDe(b, 'b');
    if (real)
      for (const [hs, eq] of [
        [ha, a],
        [hb, b],
      ] as const)
        hs.forEach((h, i) => (h.serie = eq.heroes[i]!.ficha?.arma ?? h.serie));
    const unidades = (hs: Hero[], bando: Bando): Unit[] =>
      hs.map((h, i) => {
        const f = real ? (bando === 'a' ? a : b).heroes[i]!.ficha?.u : undefined;
        const u: Unit = f
          ? {
              ...f,
              id: h.id,
              side: 'h',
              name: h.name,
              ...(f.hermano ? { hermano: `${bando}${f.hermano}` } : {}),
            }
          : heroUnit(h, { party: hs, arbol: LIBRE }, 2);
        const max = Math.round(u.max * VIDA_DUELO);
        const falta = (c: number | undefined, id: AbilityId) =>
          Math.min(c ?? 0, ATAQUES[id].every * PRIMERO);
        return {
          ...u,
          side: ladoDe(bando),
          max,
          hp: max,
          charge: falta(u.charge, u.ability!),
          ...(u.ability2 ? { charge2: falta(u.charge2, u.ability2) } : {}),
        };
      });
    // (`boss` no pinta nada aquí: lo pide el montaje.)
    super({
      seed: `duelo:${semilla}`,
      boss: 'bestia',
      units: [...unidades(ha, 'a'), ...unidades(hb, 'b')],
    });
    this.heroesDe = { a: ha, b: hb };
    super.order({ kind: 'auto', who: '', on: false });
    // (El motor ya había repartido a los del bando `b` como a una manada: se elige de nuevo.)
    for (const u of this.units) {
      u.target = undefined;
      u.target = this.espejo(u, () => this.targetOf(u)?.id);
    }
  }

  bando(b: Bando): Unit[] {
    return this.units.filter((u) => u.side === ladoDe(b));
  }

  /** Orden de un jugador (solo a los suyos). Devuelve si ha valido. */
  ordena(b: Bando, o: OrdenDuelo): boolean {
    if (this.fin) return false;
    if (o.kind === 'rendir') {
      this.fin = { gana: otroBando(b), por: 'rendido' };
      return true;
    }
    const u = this.unit(o.who);
    if (!u || u.side !== ladoDe(b)) return false;
    if (o.kind === 'skill' && !this.puede(u, o.r)) return false;
    return this.fijando(u, () => super.order(o));
  }

  override order(): boolean {
    throw new Error('En el duelo, las órdenes van por `ordena`.');
  }

  override choices(id: string): HeroChoices {
    const u = this.unit(id);
    if (!u) return {};
    const ch = this.comoHeroe(u, () => super.choices(id));
    for (const [k, r] of [
      ['ataque', 1],
      ['ataque2', 2],
    ] as const) {
      const a = ch[k];
      if (a?.ready && !this.puede(u, r)) ch[k] = { ...a, ready: false, why: 'agarrado' };
    }
    return ch;
  }

  /** Aturdido, su especial se perdería al momento: no se deja lanzar. */
  private puede(u: Unit, r: Ranura = 1): boolean {
    if ((u.stun ?? 0) > 0) return false;
    // El Silencio, a lo amarillo.
    const a = abilityOf(u, r) as AtaqueId | undefined;
    return !(u.ef?.silencio && a && COLOR_ESPECIAL[a] === 'amarillo');
  }

  /**
   * Quién va antes en este paso (órdenes y golpes), a suertes: con un orden fijo, o alternando, los
   * ritmos de unos y otros coincidían y pegaba siempre antes el mismo.
   */
  get turno(): readonly Bando[] {
    return new Rng(`${this.semilla}:turno:${this.step}`).chance(0.5) ? ['a', 'b'] : ['b', 'a'];
  }

  override tick(): void {
    if (this.fin) return;
    const vuelta = this.turno[0] === 'b';
    if (vuelta) this.units.reverse();
    super.tick();
    if (vuelta) this.units.reverse();
    if (!this.result) return;
    const [a, b] = [this.bando('a'), this.bando('b')];
    const [va, vb] = [a.some(alive), b.some(alive)];
    if (va !== vb || !va) this.fin = { gana: va === vb ? null : va ? 'a' : 'b', por: 'caidos' };
    else {
      const d = vidaDe(a) - vidaDe(b);
      this.fin = { gana: Math.abs(d) < 0.005 ? null : d > 0 ? 'a' : 'b', por: 'tiempo' };
    }
  }

  protected override act(u: Unit): void {
    this.fijando(u, () => super.act(u));
  }

  /**
   * A quién pega: como el motor con los héroes, y además lo que los enemigos hacen por las
   * habilidades del otro lado (el que provoca, el Muro y el oculto del Escapista).
   */
  protected override targetOf(u: Unit): Unit | undefined {
    const foes = this.reach(u, this.foesOf(u), 'golpe');
    const muro = u.provocadoPor ? foes.find((f) => f.id === u.provocadoPor) : undefined;
    const obligado = muro ?? foes.find((f) => f.taunt);
    if (obligado) return obligado;
    const to = super.targetOf(u);
    return to?.ef?.oculto ? (foes.find((f) => !f.ef?.oculto) ?? to) : to;
  }

  /** Aquí nadie salta ni carga: la Trampa no espera, caza a su blanco al momento. */
  protected override ponTrampa(): boolean {
    return false;
  }

  /** Sin nadie marcado, al más tocado de los que alcanza. */
  protected override heroPick(_u: Unit, foes: Unit[]): Unit {
    return foes.reduce((a, b) => (b.hp / b.max < a.hp / a.max ? b : a));
  }

  /** Con los lados cambiados si `u` es del bando `b`: para el motor, siempre es un héroe. */
  private espejo<T>(u: Unit, f: () => T): T {
    if (u.side === 'h') return f();
    const gira = () => {
      for (const x of this.units) x.side = x.side === 'h' ? 'e' : 'h';
    };
    gira();
    try {
      return f();
    } finally {
      gira();
    }
  }

  /** El espejo y, además, los avisos de los rivales como intenciones (y lo que pase con ellas). */
  private comoHeroe<T>(u: Unit, f: () => T): T {
    return this.espejo(u, () => {
      const avisan = this.units.filter((e) => e.side === 'e' && alive(e) && e.aviso);
      for (const e of avisan) this.ponIntencion(e);
      const r = f();
      for (const e of avisan) {
        // Se la han parado: pierde el especial (la recarga sigue) y se queda aturdido.
        if (!e.intent && alive(e) && e.aviso) {
          this.emit({ kind: 'lost', from: e.id, skill: enMarcha(e) });
          e.aviso = undefined;
        }
        e.intent = undefined;
        delete e.slots;
      }
      return r;
    });
  }

  /** Como héroe y, si lanza su especial, fija contra quién: cambiar luego de blanco no lo desvía. */
  private fijando<T>(u: Unit, f: () => T): T {
    return this.comoHeroe(u, () => {
      const r = f();
      if (u.aviso && u.aviso.to === undefined) {
        const to = this.targetOf(u);
        if (to) u.aviso.to = to.id;
      }
      return r;
    });
  }

  private ponIntencion(e: Unit): void {
    const id = enMarcha(e);
    const color = COLOR_ESPECIAL[id];
    if (!color || !e.aviso) return;
    const k = ATAQUES[id];
    e.slots = [
      {
        use: {
          id: MOVIMIENTO[color],
          power: k.golpe ?? 0,
          ...(k.stun ? { lasts: k.stun } : {}),
        },
        left: 0,
        used: 0,
      },
    ];
    e.intent = {
      move: MOVIMIENTO[color],
      to: this.destinos(e, id),
      left: e.aviso.left,
      warn: k.aviso ? AVISO[k.aviso] : 1,
      slot: 0,
    };
  }

  /** A quiénes va el especial que carga `e` (los del otro lado). */
  private destinos(e: Unit, id: AtaqueId): string[] {
    const foes = this.foesOf(e);
    const ids = (xs: Unit[]) => xs.map((x) => x.id);
    switch (ATAQUES[id].a) {
      case 'uno':
        return foes.some((f) => f.id === e.aviso?.to) ? [e.aviso!.to!] : [];
      case 'todos':
        return ids(foes);
      case 'alcance':
        return ids(this.reach(e, foes, 'golpe'));
      case 'atras':
        return ids([...foes].sort((x, y) => (y.row ?? 0) - (x.row ?? 0)).slice(0, 1));
      case 'segunda': {
        const atras = foes.filter((f) => (f.row ?? 0) >= 1);
        return ids(atras.length ? atras : foes);
      }
      default:
        return [];
    }
  }

  /** Lo que se ve del especial que carga uno: cuál, de qué color, a quiénes y cuánto le falta. */
  avisoVisible(u: Unit): AvisoVisible | null {
    if (!u.aviso || !alive(u)) return null;
    const id = enMarcha(u);
    const k = ATAQUES[id].aviso;
    const warn = k ? AVISO[k] : 1;
    const left = u.aviso.left * this.ritmo;
    return {
      id,
      color: COLOR_ESPECIAL[id] ?? 'rojo',
      to: this.destinos(u, id),
      left,
      k: Math.max(0, Math.min(1, 1 - left / warn)),
    };
  }

  /** Una huella del estado: si a los dos les sale la misma, ven la misma pelea. */
  huella(): number {
    return hashString(
      this.units
        .map((u) =>
          [u.hp, u.cool, u.charge, u.charge2, u.rcharge, u.stun, u.target, u.aviso?.left].join(),
        )
        .join('|'),
    );
  }

  /** Los segundos que quedan. */
  get quedan(): number {
    return Math.max(0, MAX_TIME - this.t);
  }
}

export interface AvisoVisible {
  id: AtaqueId;
  color: Exclude<ColorR3, 'negro'>;
  to: string[];
  left: number;
  /** Lo que lleva cargado (0–1). */
  k: number;
}

/** Un suceso con su paso (los de `Combat.events`). */
export type SucesoDuelo = FightEvent & { step: number };

/**
 * El rival de prácticas: lanza lo suyo en cuanto lo tiene y para lo que ve venir, no siempre (`tino`,
 * 0–1). Da órdenes como un jugador, sin tocar la pelea.
 */
export class Maquina {
  private readonly rng: Rng;
  private visto = new Set<string>();
  constructor(
    readonly bando: Bando,
    semilla: string,
    private readonly tino = 0.6,
  ) {
    this.rng = new Rng(`maquina:${semilla}`);
  }

  piensa(d: Duelo): OrdenDuelo[] {
    if (d.step % 4) return [];
    const out: OrdenDuelo[] = [];
    for (const u of d.bando(this.bando)) {
      if (!alive(u)) continue;
      const ch = d.choices(u.id);
      const r = ch.respuesta;
      const e = r?.ready ? r.para[0] : undefined;
      if (e) {
        // Cada aviso se lo piensa una vez.
        const clave = `${u.id}:${e}:${d.unit(e)?.charge?.toFixed(0)}`;
        if (!this.visto.has(clave)) {
          this.visto.add(clave);
          if (this.rng.chance(this.tino)) out.push({ kind: 'respond', who: u.id, to: e });
        }
      } else if (r?.ready && RESPUESTAS[r.id].color === 'verde' && r.to.length)
        out.push({ kind: 'respond', who: u.id });
      for (const [a, r] of [
        [ch.ataque, 1],
        [ch.ataque2, 2],
      ] as const) {
        if (!a?.ready) continue;
        const k = ATAQUES[a.id as AtaqueId];
        const cuida = k.cura !== undefined || k.barrera !== undefined;
        if (cuida && !d.bando(this.bando).some((x) => alive(x) && x.hp < x.max * 0.75)) continue;
        if (!this.rng.chance(0.35)) continue;
        out.push({ kind: 'skill', who: u.id, ...(r === 2 ? { r } : {}) });
        break;
      }
    }
    return out;
  }
}
