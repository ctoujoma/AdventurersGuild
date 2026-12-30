/**
 * El asalto en la escena de salas: reproduce, paso a paso, la pelea que ya ha decidido el núcleo
 * (core/assault.ts). Los bandidos llegan por el camino, aporrean la puerta, recorren las salas
 * hasta la cámara, fuerzan la cerradura y salen con sus sacos; los nuestros se levantan de la
 * cama y corren a cortarles el paso. Aquí se mueve a la gente y se pintan los golpes, con la
 * vida de cada uno y el daño de cada golpe.
 *
 * En directo (`live`), la pelea se va jugando a la vez que se ve y el jugador da órdenes:
 * arrastrar a un héroe a una sala, tocar a un bandido (a por él) o a un héroe (crítico o
 * habilidad).
 */
import { RASGO_HEX, dichoRasgo } from '../rasgos';
import { P } from '../../art/palette';
import { bufferCanvas } from '../../art/canvas';
import { tinyDigits } from '../../art/digits';
import { isLeader, raidLog, type AssaultRun } from '../../core/assault';
import { RITMO } from '../../core/combat';
import type { AbilityId } from '../../core/fight';
import type { RaidEntry, RaidPlan } from '../../core/model';
import { bandido, type Bandido } from '../../art/bandas';
import type { ArmaId } from '../../core/armas';
import { foeDef } from '../../data/enemigos';
import { BANDIT_TYPES, banditLook } from '../battle';
import { cepoSuelto } from '../visor/vfx-r3';
import { CRIT_SOUND, NUMBER_COLOR, drawWord, missWord, numberOf } from '../fightLook';
import type { PKind } from '../particles';
import type { SoundName } from '../scene';
import type { Blow, Crowd } from './crowd';
import { PATIO_W, floorY, interior, type RoomsLayout } from './layout';
import type { Place } from './people';
import { RaidFx, type FxKind } from './raidFx';
import type { View } from './view3d';
import { isBeta } from '../../core/motor/beta';
import { t as tx } from '../../textos';
import { Impact, calmMotion } from '../../ui/impact';
import { sonidoPelea } from '../../ui/sonPelea';
import { GESTOS } from '../visor/gestos';
import type { Fx } from '../visor/vfx';
import type { EstadoR3 } from '../visor/vfx-r3';
import type { Spr } from '../visor/vfx-util';
import { ANTES, GestosAsalto, type Figura } from './raidGestos';
import {
  choiceRings,
  colorHeroe,
  drawTele,
  planIntents,
  ultimoGolpe,
  type AroCapa,
  type FlechaCapa,
  type Body,
  type FoeIntent,
} from '../intenciones';

type HitStep = Extract<RaidEntry, { kind: 'hit' }>;
type FallStep = Extract<RaidEntry, { kind: 'down' }>;

/** Quien pelea a distancia se queda a esta distancia del blanco (si no, se arrima a 11). */
const RANGED_REACH = 34;
/** A cuántos px del mundo se engancha la flecha a un bandido al arrastrar (4d-4). */
const ENGANCHA = 12;
/** Lo que se separan los del mismo bando en la pelea de una sala (px; 4d-4). */
const SEPARA = 12;
/** Los fondos de cada fila al pelear en una sala, según cuántas filas hagan falta (4d-4). */
const FONDOS: readonly (readonly number[])[] = [[21], [17, 27], [15, 23, 31]];
/**
 * Las dos líneas (plan de la v2): lo que se separa del frente la de delante, el paso entre sus
 * columnas (de `COLUMNA` cada una), el hueco hasta la de atrás y el paso de esta (px).
 */
const FRENTE = 14;
const FRENTE_MIN = 9;
const COLUMNA = 3;
const PASO_DELANTE = 24;
const HUECO_ATRAS = 24;
const PASO_ATRAS = 24;
/** Lo que se corre cada uno de la columna, para que no queden uno justo encima de otro. */
const SESGO = 8;
/** Los fondos de una columna según cuántos hay en ella. */
const FONDOS_COLUMNA: readonly (readonly number[])[] = [[22], [16, 28], [14, 23, 32]];
/** Los fondos de los que esperan en la puerta. */
const FONDOS_ESPERA = [18, 30, 24] as const;
/** Lo deprisa que se recolocan (px/s). */
const RECOLOCA = 46;

/** Un sitio en la pelea: x, fondo y hacia dónde mira. */
interface Puesto {
  x: number;
  z: number;
  dir: 1 | -1;
}

/** El efecto en el blanco de cada golpe cuerpo a cuerpo. */
const MELEE_FX: Partial<Record<Blow, FxKind>> = {
  tajo: 'slash',
  estocada: 'thrust',
  maza: 'smash',
};

/** El asalto se ve algo más rápido de lo que dura en el núcleo. */
export const RAID_SPEED = 1.6;
/**
 * El freno ante el golpe del cabecilla que alguien puede parar, como el de los jefes (`FRENO` en
 * `ui/BossFight.tsx`): el ritmo y lo que dura (s de reloj).
 */
const FRENO = { ritmo: 0.12, dura: 2 };
/** En directo, mientras el cabecilla avisa (y nadie se ha cubierto), va más despacio. */
const WARN_SLOW = 0.6;

export interface RaidHooks {
  burst(kind: PKind, x: number, y: number, n: number): void;
  sound(name: SoundName, volume?: number): void;
}

interface Area {
  x0: number;
  x1: number;
  floor: number;
}

/** El aspecto de un bandido: el de su banda y su oficio (los asaltos de antes, por turno). */
export function aspectoDe(
  plan: Pick<RaidPlan, 'banda' | 'tipos'>,
  id: string,
  i: number,
): Omit<Bandido, 'arma'> & { arma?: ArmaId } {
  const foe = plan.tipos?.[id];
  if (foe && plan.banda !== undefined) return bandido(plan.banda, foe, i);
  return banditLook(BANDIT_TYPES[i % BANDIT_TYPES.length]!, i);
}

export const isBandit = (id: string) => /^b\d+$/.test(id);

/** Un número de daño (o de cura) que sube y se apaga. */
interface Float {
  id: string;
  text: string;
  color: string;
  t0: number;
  /** Corrimiento a un lado. */
  dx: number;
  /** Una palabra («¡Falla!») en vez de cifras. */
  word?: boolean;
}
const FLOAT_LIFE = 0.9;

/** Un saco soltado: de la espalda (x0, y0) al suelo (x1, y1), con el oro que llevaba. */
interface Drop {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  t0: number;
  gold: number;
  push: 1 | -1;
  /** Las monedas desparramadas alrededor (corrimiento desde el saco). */
  coins: { dx: number; dy: number }[];
}
/** Lo que tarda el saco en caer al suelo (en segundos del asalto). */
const DROP_TIME = 0.45;
/** Lo que tarda en caer quien recibe el golpe de gracia (como `FALL_TIME` en `crowd.ts`). */
const LAND_TIME = 0.4 * RAID_SPEED;
/**
 * La antorcha en la mano: píxeles hacia dentro desde el borde de la figura (de frente, por fuera;
 * de perfil, metida tras la espalda), altura de la mano (parte del alto, desde arriba) y largo
 * del palo.
 */
const TORCH_OUT = -2;
const TORCH_BACK = 0;
const TORCH_HAND_FRONT = 0.62;
const TORCH_HAND_SIDE = 0.56;
const TORCH_STICK = 9;
/** Lleva antorcha uno de cada tantos bandidos (el primero siempre). */
const TORCH_EVERY = 3;

/** Una luz de la pelea: la antorcha de un bandido (en alto o, si ha caído, en el suelo). */
export interface RaidLight {
  x: number;
  y: number;
  floor: number;
  /** Fuerza (1 en alto; menos en el suelo). */
  power: number;
  /** Para que cada una parpadee a su aire. */
  seed: number;
}

/** Las estrellas del aturdido, sobre los bandidos (los nuestros, mientras estén en el suelo). */
const DAZE_TIME = 3;

export class RaidShow {
  /** Segundos de asalto que ya se han visto. */
  t = 0;
  private next = 0;
  /** Lo que pasa (en directo, el registro que va llenando la pelea). */
  private log: RaidEntry[];
  private areas = new Map<string, Area>();
  private fights = new Set<string>();
  private sacks = new Map<string, number>();
  /** Los sacos que han soltado los bandidos al caer: vuelan, caen al suelo y se quedan. */
  private drops: Drop[] = [];
  /** Quién le pegó por última vez a cada uno (para saber hacia dónde cae). */
  private lastFrom = new Map<string, string>();
  /** Cuándo cayó cada uno (las estrellas del aturdido). */
  private downAt = new Map<string, number>();
  /** Cosas para dentro de un rato (el golpe contra el suelo al acabar de caer). */
  private soon: { t: number; fn: () => void }[] = [];
  /** Los bandidos que llevan antorcha. */
  private torches: string[] = [];
  private door: { t0: number; dur: number; x: number } | null = null;
  private lock: { t0: number; dur: number; area: Area } | null = null;
  private lastHit = 0;
  private slot = new Map<string, number>();
  /** De qué lado llegan los bandidos a cada sala (-1 izquierda, 1 derecha). */
  private side = new Map<string, number>();
  /** Dónde está (o a dónde va) cada uno: para saber por qué lado entra en cada sala. */
  private at = new Map<string, string>();
  /** Vida de cada uno (si el plan la trae) y la de al empezar. */
  private hp = new Map<string, number>();
  private max = new Map<string, number>();
  private floats: Float[] = [];
  private chances = new Set<string>();
  /** Flechas, rayos, tajos y luces de los golpes. */
  private fx: RaidFx;
  /** La habilidad que acaba de usar alguien (sus golpes de ese mismo segundo son de ella). */
  private skillNow: { id: string; skill: AbilityId; t: number } | null = null;
  /** El último disparo de cada uno (las dos flechas de la andanada salen una tras otra). */
  private lastShot = new Map<string, { t: number; n: number }>();
  /** Proyectiles en el aire hacia cada uno, y su caída si llega antes que ellos. */
  private inbound = new Map<string, number>();
  private held = new Map<string, FallStep>();
  private skipping = false;
  /** Dos líneas por bando y turnos (los planes de la v2; los de antes, como se pintaban). */
  readonly enLineas: boolean;
  /** Quien sigue en el balcón. */
  private arriba: string | null = null;
  /** De qué lado están los bandidos en cada sala donde se pelea (−1 izquierda, 1 derecha). */
  private frentes = new Map<string, 1 | -1>();
  /** Los que no caben en su sala y esperan en la puerta. */
  private esperan = new Set<string>();
  /** El orden en que llegó cada uno a su sala. */
  private orden = new Map<string, number>();
  private llegadas = 0;
  /** Los que se han colado de un salto: al lado de quién están. */
  private colados = new Map<string, string>();
  /** Los que acechan detrás hasta saltar (dejan de acechar al pegar sin saltar o en la Trampa). */
  private acechan = new Set<string>();
  /** Las Trampas puestas: dónde, de quién y, si se ha cerrado, cuándo. */
  private cepos: {
    de: string;
    x: number;
    y: number;
    cierra?: number;
    /** A quién ha cazado y hasta cuándo le tiene clavado. */
    preso?: string;
    hasta?: number;
  }[] = [];
  /** El cabecilla de la banda (el que avisa de su golpe fuerte), si lo hay. */
  private leader: string | null;
  /** Está avisando de su golpe fuerte, y si los nuestros ya se han cubierto. */
  private warned = false;
  private covered = false;
  /** En directo, con Beta: el héroe con la ficha abierta (su aro y los de sus blancos). */
  chosen: string | null = null;
  /**
   * Lo que se ve de las intenciones en este fotograma (T3.3), en píxeles del mundo: las dos más
   * próximas (para los iconos de encima, `MandosAsalto`) y los héroes a por quienes van.
   */
  intents: { shown: FoeIntent[]; aimed: Body[] } = { shown: [], aimed: [] };
  /**
   * La flecha mientras se arrastra a un héroe (4d-4; la pone la escena): el dedo (en el mundo) y
   * el bandido al que se engancha, si lo hay.
   */
  apunta: { who: string; x: number; y: number; to: string | null } | null = null;
  /** Lo de la capa lisa (flechas y aros, en px de la vista), para que lo pinte la escena. */
  capa: { flechas: FlechaCapa[]; aros: AroCapa[] } = { flechas: [], aros: [] };

  /** El peso de los golpes, la cámara lenta del último y el freno (motor nuevo; `ui/impact.ts`). */
  readonly impact = new Impact();
  /** Con «Auto» no se frena. */
  auto = false;
  private gestos = new GestosAsalto(isBandit);
  private apuntados = 0;
  private suena: ReturnType<typeof sonidoPelea>;
  private freno: { queda: number; de: object | null } = { queda: 0, de: null };

  constructor(
    private plan: RaidPlan,
    L: RoomsLayout,
    private crowd: Crowd,
    private hooks: RaidHooks,
    /** El asalto en marcha, si se juega en directo. */
    readonly live: AssaultRun | null = null,
  ) {
    this.fx = new RaidFx((id) => this.crowd.where(id));
    this.log = raidLog(plan);
    this.enLineas = (plan.engine ?? 1) >= 2;
    this.gestos.quienes = Object.keys(plan.start);
    this.suena = sonidoPelea(this.impact, (id) => !isBandit(id));
    this.leader =
      live?.units.find((u) => u.side === 'e' && isLeader(u))?.id ??
      this.log.find((e) => e.kind === 'warn')?.from ??
      null;
    for (const [id, n] of Object.entries(plan.hp ?? {})) {
      this.hp.set(id, n);
      this.max.set(id, n);
    }
    for (const { room, rect } of L.todas) {
      if (room.type === 'torre') continue;
      const i = interior(rect);
      this.areas.set(room.id, { x0: i.x + 14, x1: i.x + i.w - 14, floor: room.floor });
    }
    this.areas.set('patio', { x0: -PATIO_W + 40, x1: -24, floor: 0 });
    this.areas.set('fuera', { x0: -PATIO_W + 2, x1: -PATIO_W + 10, floor: 0 });
    // En cada sala, los bandidos se quedan del lado por el que llegan y los nuestros enfrente.
    const path = ['fuera', 'patio', ...plan.route];
    const mid = (n: string) => {
      const a = this.areas.get(n);
      return a ? (a.x0 + a.x1) / 2 : 0;
    };
    for (let i = 1; i < path.length; i++) {
      const d = mid(path[i - 1]!) - mid(path[i]!);
      this.side.set(path[i]!, d > 0 ? 1 : -1);
    }
    for (const [id, node] of Object.entries(plan.start)) this.at.set(id, node);
    const bandits = Object.keys(plan.start).filter(isBandit);
    bandits.forEach((id, i) => {
      const { look, marks, arma } = aspectoDe(plan, id, i);
      this.slot.set(id, i);
      this.crowd.addBandit(id, look, marks, this.placeOf('fuera', id), arma);
      if (foeDef(plan.tipos?.[id])?.acecha) this.acechan.add(id);
      // Uno de cada tres lleva antorcha: es la luz de la pelea en las salas a oscuras.
      if (i % TORCH_EVERY === 0) this.torches.push(id);
    });
    let k = 0;
    for (const id of Object.keys(plan.start)) if (!isBandit(id)) this.slot.set(id, k++);
    if (plan.balcon && this.crowd.alBalcon(plan.balcon)) this.arriba = plan.balcon;
  }

  /** Segundo en que acaba (en directo, mientras no ha acabado, todavía no se sabe). */
  private get end(): number {
    if (!this.live) return this.plan.end;
    return this.live.result ? this.live.result.plan.end : Infinity;
  }

  /** Los de la casa que han defendido (los del plan que no son bandidos). */
  defenders(): string[] {
    return Object.keys(this.plan.start).filter((id) => !isBandit(id));
  }

  get done(): boolean {
    return this.t >= this.end + (this.impact.ended ? 0.8 : 0.5);
  }

  /**
   * A qué ritmo se ve: mientras se pelea (motor nuevo), el de las demás peleas; el camino y la
   * puerta, algo más deprisa.
   */
  private get velo(): number {
    return this.enLineas && this.fights.size ? 1 : RAID_SPEED;
  }

  /**
   * Los segundos que avanza la escena en `dt` de reloj: parada un instante en cada golpe, casi
   * quieta con el freno y a cámara lenta en el último. Lo llama la escena, que mueve a la gente
   * al mismo paso.
   */
  paso(dt: number, velocidad: number): number {
    if (!this.enLineas) return dt;
    this.freno.queda = Math.max(0, this.freno.queda - dt);
    this.impact.speed = this.freno.queda > 0 && !this.auto ? FRENO.ritmo : velocidad;
    return this.impact.step(dt);
  }

  /** Lo que se mueve la vista por el temblor (px de pantalla) y lo que se acerca. */
  get vista(): { x: number; y: number; zoom: number } {
    const { x, y } = this.impact.shake;
    const g = this.enLineas && !calmMotion() ? this.gestos.tiembla : 0;
    return { x: x + (Math.floor(this.t * 40) % 2 ? g : -g), y, zoom: this.impact.zoom };
  }

  /** Se frena al empezar un golpe del cabecilla que alguien puede parar; se suelta al pararlo. */
  private frena(): void {
    const live = this.live;
    const it = this.leader ? live?.unit(this.leader)?.intent : undefined;
    if (this.freno.de && it !== this.freno.de) this.freno = { queda: 0, de: null };
    if (!it || !live?.choices || this.freno.de || live.result) return;
    const pueden = live.defs().some((d) => {
      if (d.down || !d.awake || d.to) return false;
      const r = live.choices!(d.id).respuesta;
      return !!r?.ready && r.para.includes(this.leader!);
    });
    if (pueden) this.freno = { queda: FRENO.dura, de: it };
  }

  /** Lo que queda por ver, en segundos de reloj (para alargar la noche lo justo). */
  get left(): number {
    return Math.max(0, this.end + 0.5 - this.t) / RAID_SPEED;
  }

  /** Vida de alguien ahora (0–1) y si está en pie; null si no se sabe. */
  health(id: string): { hp: number; max: number } | null {
    const max = this.max.get(id);
    return max ? { hp: this.hp.get(id) ?? max, max } : null;
  }

  /** Dónde está alguien (sus pies, en el mundo), o null si no se le ve o ha caído. */
  spotOf(id: string): { x: number; y: number } | null {
    const w = this.crowd.where(id);
    return w && !w.down ? { x: w.x, y: w.y } : null;
  }

  /** En directo: suelta a un héroe en una sala (va corriendo y se queda allí). */
  send(id: string, room: string): boolean {
    return !!this.live?.order({ kind: 'move', who: id, to: room });
  }

  /**
   * El bandido en pie más cerca de un punto del mundo (a `ENGANCHA` px de sus pies o de su
   * cuerpo), para enganchar la flecha al arrastrar (4d-4); null si no hay ninguno tan cerca.
   */
  foeNear(x: number, y: number): string | null {
    const live = this.live;
    if (!live || live.result) return null;
    let best: string | null = null;
    let bd = ENGANCHA;
    for (const b of live.bands()) {
      if (b.down || b.gone || b.hp <= 0) continue;
      const w = this.crowd.where(b.id);
      if (!w || w.down) continue;
      // Del cuerpo: de los pies a la cabeza (unos 27 px).
      const dy = y > w.y ? y - w.y : y < w.y - 27 ? w.y - 27 - y : 0;
      const d = Math.hypot(x - w.x, dy);
      if (d < bd) {
        bd = d;
        best = b.id;
      }
    }
    return best;
  }

  /** En directo: ese héroe va a por ese bandido (la flecha, 4d-4). */
  marca(who: string, bandit: string): boolean {
    const ok = !!this.live?.order({ kind: 'target', who, to: bandit });
    if (ok) this.hooks.sound('click', 0.6);
    return ok;
  }

  /** En directo: los nuestros que están en la sala de ese bandido van a por él. */
  aim(bandit: string): boolean {
    const live = this.live;
    const b = live?.unit(bandit);
    if (!live || !b || b.down || b.gone || b.to) return false;
    let any = false;
    for (const d of live.defs())
      if (!d.down && !d.to && d.node === b.node)
        any = live.order({ kind: 'target', who: d.id, to: bandit }) || any;
    if (any) this.hooks.sound('click', 0.6);
    return any;
  }

  /** En directo: el cabecilla está avisando y aún no se han cubierto (el botón «¡Cubríos!»). */
  get warning(): boolean {
    return !!this.live && this.warned && !this.covered && !this.live.result;
  }

  /** En directo: ¡cubríos! (lo dice uno de los nuestros que siga en pie). */
  cover(): boolean {
    const live = this.live;
    const who = live?.defs().find((d) => !d.down && !d.worker);
    return !!who && !!live?.order({ kind: 'cover', who: who.id });
  }

  /** En directo: tocar a un héroe coge su crítico si lo tiene abierto; si no, su habilidad. */
  tap(id: string): 'crit' | 'skill' | null {
    const live = this.live;
    if (!live) return null;
    if (live.order({ kind: 'crit', who: id })) return 'crit';
    if (live.order({ kind: 'skill', who: id })) return 'skill';
    return null;
  }

  /** Las antorchas que siguen encendidas: dónde está la llama y cuánto alumbra. */
  lights(): RaidLight[] {
    const out: RaidLight[] = [];
    for (const id of this.torches) {
      const t = this.torchAt(id);
      if (t) out.push({ x: t.x, y: t.y, floor: t.floor, power: t.down ? 0.6 : 1, seed: t.seed });
    }
    return out;
  }

  /** Dónde está la llama de una antorcha (en la mano, o en el suelo junto a quien la llevaba). */
  private torchAt(id: string) {
    const w = this.crowd.where(id);
    if (!w) return null;
    const seed = (this.slot.get(id) ?? 0) * 7 + 3;
    const lie = this.crowd.lying(id);
    if (w.down && lie)
      return { x: w.x - lie.head * 9, y: w.y - 3, floor: w.floor, down: true, seed };
    const dir = this.facing(id);
    return { x: w.x - dir * 8, y: w.y - 25, floor: w.floor, down: false, seed, dir };
  }

  /**
   * En directo: las peleas de ahora, una por sala con bandidos y de los nuestros despiertos, la más
   * cercana a la cámara del tesoro primero (usuario, 7 de diciembre), con dónde mirar.
   */
  brawls(): { node: string; x: number; y: number }[] {
    const live = this.live;
    if (!live || live.result) return [];
    const here = (u: {
      node: string;
      to: string | null;
      down: boolean;
      gone: boolean;
      hp: number;
    }) => !u.to && !u.down && !u.gone && u.hp > 0;
    const out: { node: string; x: number; y: number; rank: number }[] = [];
    const nodes = new Set(
      live
        .bands()
        .filter(here)
        .map((b) => b.node),
    );
    for (const node of nodes) {
      if (!live.defs().some((d) => here(d) && d.awake && d.node === node)) continue;
      const at = live
        .bands()
        .filter((b) => here(b) && b.node === node)
        .map((b) => this.crowd.where(b.id))
        .filter((w): w is NonNullable<typeof w> => !!w && !w.down);
      if (!at.length) continue;
      const x = at.reduce((a, w) => a + w.x, 0) / at.length;
      const y = at.reduce((a, w) => a + w.y, 0) / at.length;
      const rank = node === 'fuera' ? -2 : node === 'patio' ? -1 : this.plan.route.indexOf(node);
      out.push({ node, x, y: y - 20, rank });
    }
    return out.sort((a, b) => b.rank - a.rank).map(({ node, x, y }) => ({ node, x, y }));
  }

  /**
   * Dónde mirar: la pelea más cercana a la cámara del tesoro (o la que se prefiera, si sigue); si
   * no hay ninguna, el grupo de bandidos que sigue en pie (o null si ya no queda ninguno).
   */
  focus(): { x: number; y: number } | null {
    // Con Beta apagada, como antes: el primer bandido en pie.
    const f = isBeta() ? this.brawls()[0] : undefined;
    if (f && this.enLineas) {
      // Los dos bandos a la vista, y algo más de suelo: ahí van los botones (`MandosAsalto`).
      const xs = this.live!.units.filter((u) => u.node === f.node && !u.to && !u.down && !u.gone)
        .map((u) => this.crowd.where(u.id)?.x)
        .filter((x): x is number => x !== undefined);
      return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: f.y - 16 };
    }
    if (f) return f;
    for (const id of this.slot.keys()) {
      if (!isBandit(id)) continue;
      const w = this.crowd.where(id);
      if (w && !w.down) return { x: w.x, y: w.y - 20 };
    }
    return null;
  }

  update(dt: number): void {
    const velo = this.velo;
    this.t += dt * velo * (this.warning && !this.enLineas ? WARN_SLOW : 1);
    // En directo, la pelea se juega hasta el segundo que se ve (el motor nuevo, un poco más allá:
    // las reacciones se ven venir).
    const live = this.live;
    const hasta = this.t + (this.enLineas ? ANTES : 0);
    if (live) while (!live.result && live.t < hasta) live.tick();
    const log = this.log;
    if (this.enLineas) {
      while (this.apuntados < log.length && log[this.apuntados]!.t <= hasta)
        this.gestos.feed(log[this.apuntados++]!);
      this.frena();
      const mov = this.gestos.mueve(this.t, (id) => this.figura(id));
      for (const id of this.gestos.quienes) this.crowd.gesto(id, mov.get(id));
      // El último golpe, a cámara lenta (si cae el último; no si se escapan).
      if (this.t >= this.end && !this.impact.ended && !this.skipping) {
        const ultimo = log.at(-1);
        if (ultimo && this.t - ultimo.t < 1 && ultimo.kind !== 'escape') this.impact.finale(null);
      }
    }
    while (this.next < log.length && log[this.next]!.t <= this.t)
      this.apply(log[this.next++]!, false);
    this.fx.update(dt * velo);
    const due = this.soon.filter((x) => x.t <= this.t);
    this.soon = this.soon.filter((x) => x.t > this.t);
    for (const x of due) x.fn();
    // Las antorchas sueltan alguna chispa.
    if (Math.random() < dt * 6)
      for (const l of this.lights()) if (l.power >= 1) this.hooks.burst('ember', l.x, l.y - 4, 1);
    this.brawl(dt);
    // La puerta: golpes y astillas mientras aguanta.
    if (this.door && Math.floor(this.t * 2.5) !== Math.floor((this.t - dt * RAID_SPEED) * 2.5)) {
      this.hooks.burst('puff', this.door.x, floorY(0) - 10, 3);
      this.hooks.sound('thud', 0.5);
    }
  }

  /** Se salta lo que queda: cada uno, directamente a donde acaba. */
  finish(): void {
    // En directo, el resto se lo apañan solos.
    this.live?.run();
    this.skipping = true;
    this.fx.flush();
    const log = this.log;
    while (this.next < log.length) this.apply(log[this.next++]!, true);
    this.skipping = false;
    this.soon = [];
    this.t = this.end + 0.5;
    this.floats = [];
    this.chances.clear();
    this.warned = false;
    this.door = null;
    this.lock = null;
    this.fights.clear();
  }

  /** Sacos a cuestas, la barra de la puerta y la de la cerradura (en la lámina de delante). */
  /** `view`: la vista (para poner lo que se lleva en la mano donde se ve la figura). */
  draw(ctx: CanvasRenderingContext2D, px: number, py: number, view?: View): void {
    for (const [id, gold] of this.sacks) {
      const w = this.crowd.where(id);
      if (!w || w.down || gold <= 0) continue;
      sack(ctx, Math.round(w.x - px) + 3, Math.round(w.y - py) - 24, false);
    }
    this.drawDrops(ctx, px, py);
    this.drawCepos(ctx, px, py);
    this.drawTorches(ctx, px, py, view);
    this.drawDazed(ctx, px, py);
    if (view) this.drawMiedo(ctx, view);
    const bar = (cx: number, top: number, k: number, color: string) => {
      const W = 24;
      const x = Math.round(cx - px - W / 2);
      const y = Math.round(top - py);
      ctx.fillStyle = P.black;
      ctx.fillRect(x - 1, y - 1, W + 2, 5);
      ctx.fillStyle = P.steel;
      ctx.fillRect(x, y, W, 3);
      ctx.fillStyle = color;
      ctx.fillRect(x, y, Math.max(1, Math.round(W * Math.min(1, k))), 3);
    };
    // La vida de cada uno que está en pie, sobre la cabeza.
    for (const [id, max] of this.max) {
      const w = this.crowd.where(id);
      const hp = this.hp.get(id) ?? max;
      if (!w || w.down || hp <= 0) continue;
      const x = Math.round(w.x - px) - 6;
      const y = Math.round(w.y - py) - 31;
      const fill = Math.max(1, Math.round((12 * hp) / max));
      ctx.fillStyle = P.black;
      ctx.fillRect(x - 1, y - 1, 14, 4);
      ctx.fillStyle = P.steel;
      ctx.fillRect(x, y, 12, 2);
      ctx.fillStyle = isBandit(id) ? P.red : hp / max < 0.35 ? P.gold : P.lime;
      ctx.fillRect(x, y, fill, 2);
    }
    // La ocasión de crítico: un rombo amarillo que late (tocar al héroe para cogerlo).
    const beat = Math.floor(this.t * 6) % 2;
    for (const id of this.chances) {
      const w = this.crowd.where(id);
      if (!w || w.down) continue;
      const x = Math.round(w.x - px);
      const y = Math.round(w.y - py) - 40 - beat;
      ctx.fillStyle = P.black;
      ctx.fillRect(x - 2, y - 1, 5, 7);
      ctx.fillStyle = P.lemon;
      ctx.fillRect(x - 1, y + 1, 3, 3);
      ctx.fillRect(x, y, 1, 5);
    }
    this.drawLeader(ctx, px, py);
    if (isBeta() && this.live?.choices) this.drawIntents(ctx, px, py);
    this.fx.draw(ctx, px, py);
    if (this.enLineas && view)
      this.gestos.pinta(ctx, this.t, px, py, view.vw, view.vh, (spr) => this.estados(spr));
    // Los números de daño (y de cura) suben y se apagan.
    this.floats = this.floats.filter((f) => this.t - f.t0 < FLOAT_LIFE * RAID_SPEED);
    for (const f of this.floats) {
      const w = this.crowd.where(f.id);
      if (!w) continue;
      const k = (this.t - f.t0) / (FLOAT_LIFE * RAID_SPEED);
      // Varios a la vez sobre el mismo, uno a cada lado (que no se monten en una columna).
      const x = Math.round(w.x - px - f.text.length * 2 + f.dx);
      const y = Math.round(w.y - py - 36 - k * 10);
      ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      if (f.word) drawWord(ctx, f.text, Math.round(w.x - px + f.dx), y - 8, f.color);
      else {
        tinyDigits(ctx, f.text, x + 1, y + 1, P.black);
        tinyDigits(ctx, f.text, x, y, f.color);
      }
      ctx.globalAlpha = 1;
    }
    if (this.door) bar(this.door.x, floorY(0) - 70, (this.t - this.door.t0) / this.door.dur, P.red);
    if (this.lock) {
      const a = this.lock.area;
      bar((a.x0 + a.x1) / 2, floorY(a.floor) - 70, (this.t - this.lock.t0) / this.lock.dur, P.gold);
    }
  }

  /**
   * T3.3 (con Beta): lo de la intención en el suelo de cada sala (siempre rojo y al píxel: la
   * telegrafía de las dos más próximas y la diana) y el aro del elegido y los de sus blancos (los
   * bandidos no invocan). Los iconos van encima, en HTML (`MandosAsalto`).
   */
  private drawIntents(ctx: CanvasRenderingContext2D, px: number, py: number): void {
    const live = this.live!;
    const capa: { flechas: FlechaCapa[]; aros: AroCapa[] } = { flechas: [], aros: [] };
    this.capa = capa;
    this.crowd.elegido = null;
    if (live.result) {
      this.intents = { shown: [], aimed: [] };
      return;
    }
    const body = (id: string): Body | null => {
      const u = live.unit(id);
      const w = this.crowd.where(id);
      if (!u || !w || w.down || u.down || u.gone || u.hp <= 0) return null;
      return { id, x: w.x, feet: w.y, top: w.y - 27, half: 6 };
    };
    const heroes = live
      .defs()
      .map((d) => body(d.id))
      .filter((b): b is Body => !!b);
    const foes: FoeIntent[] = [];
    for (const b of live.bands()) {
      const bd = b.intent ? body(b.id) : null;
      if (bd) foes.push({ body: bd, intent: b.intent! });
    }
    const plan = planIntents(foes, heroes);
    this.intents = { shown: plan.shown, aimed: plan.aimed };
    ctx.save();
    ctx.translate(Math.round(-px), Math.round(-py));
    drawTele(ctx, plan.tele, this.t);
    ctx.restore();
    // La flecha y los aros (4d-4, como en la pelea): lisos, en la capa de encima, en px de la vista
    // y del color de cada héroe (por su puesto en las cartas).
    const ox = Math.round(-px);
    const oy = Math.round(-py);
    const crew = live
      .defs()
      .filter((d) => !d.worker)
      .map((d) => d.id);
    const color = (id: string) => colorHeroe(Math.max(0, crew.indexOf(id)));
    const aro = (b: Body, r: number, col: string, trazos: boolean) =>
      capa.aros.push([b.x + ox, b.feet + oy, r, col, trazos]);
    const flecha = (a: Body, x: number, y: number, col: string, fina = false) =>
      capa.flechas.push([a.x + ox, a.feet + oy, x + ox, y + oy, col, fina]);
    const ap = this.apunta;
    const me0 = ap ? body(ap.who) : null;
    if (ap && me0) {
      const col = color(ap.who);
      aro(me0, 7, col, false);
      const to = ap.to ? body(ap.to) : null;
      if (to) {
        aro(to, 8, col, false);
        flecha(me0, to.x, to.feet, col);
      }
    }
    const who = ap ? null : this.chosen;
    const elegido = ap?.who ?? who;
    if (elegido) this.crowd.elegido = { id: elegido, color: color(elegido) };
    const ch = who ? live.choices?.(who) : undefined;
    if (who && ch) {
      const me = body(who);
      const col = color(who);
      if (me) aro(me, 7, col, false);
      // Su blanco (la marca no se queda: solo con él elegido); tapado, a trazos y una flecha fina
      // al que pega mientras tanto.
      const bl = ch.blanco ? body(ch.blanco.id) : null;
      if (me && bl && ch.blanco) {
        aro(bl, 8, col, ch.blanco.tapado);
        if (!ch.blanco.tapado) flecha(me, bl.x, bl.feet, col);
        else {
          const pega = ultimoGolpe(live.events ?? [], who);
          const pb = pega && pega !== ch.blanco.id ? body(pega) : null;
          if (pb) flecha(me, pb.x, pb.feet, col, true);
        }
      }
      const rings = choiceRings(ch, (id) => live.unit(id)?.intent);
      rings.ids.forEach((id, k) => {
        const bd = body(id);
        if (bd && id !== who && id !== ch.blanco?.id) aro(bd, 7, rings.color, k > 0);
      });
    }
  }

  /**
   * El cabecilla: una coronita sobre su vida, para distinguirlo; mientras avisa de su golpe
   * fuerte, un «!» que late (rojo; gris si los nuestros ya se han cubierto).
   */
  private drawLeader(ctx: CanvasRenderingContext2D, px: number, py: number): void {
    const id = this.leader;
    const w = id ? this.crowd.where(id) : null;
    if (!w || w.down) return;
    const x = Math.round(w.x - px);
    const y = Math.round(w.y - py);
    // La coronita, a la izquierda de la barra de vida.
    ctx.fillStyle = P.black;
    ctx.fillRect(x - 13, y - 34, 7, 5);
    ctx.fillStyle = P.gold;
    ctx.fillRect(x - 12, y - 31, 5, 1);
    ctx.fillRect(x - 12, y - 33, 1, 2);
    ctx.fillRect(x - 10, y - 33, 1, 2);
    ctx.fillRect(x - 8, y - 33, 1, 2);
    if (!this.warned) return;
    const beat = Math.floor(this.t * 6) % 2;
    const top = y - 48 - beat;
    ctx.fillStyle = P.black;
    ctx.fillRect(x - 3, top - 1, 7, 12);
    ctx.fillStyle = this.covered ? P.steel : P.red;
    ctx.fillRect(x - 2, top, 5, 10);
    ctx.fillStyle = P.white;
    ctx.fillRect(x, top + 1, 1, 5);
    ctx.fillRect(x, top + 7, 1, 2);
  }

  // ---------- Por dentro ----------

  /** Uno en pie en la escena y en su sitio, para los gestos. */
  private figura(id: string): Figura | null {
    const w = this.crowd.where(id);
    const dibujo = this.crowd.dibujo(id);
    if (!w || !dibujo || w.down || w.moving || w.bed) return null;
    return { x: w.x, y: w.y, floor: w.floor, suyo: !isBandit(id), dibujo };
  }

  /** Lo que llevan encima (en directo): aturdidos, veneno, sangre, maldición y fuego. */
  private estados(spr: (id: string) => Spr | null): Fx[] {
    const live = this.live;
    if (!live || live.result) return [];
    return live.units.flatMap((u, i): Fx[] => {
      const s = u.down || u.gone ? null : spr(u.id);
      if (!s) return [];
      const es: EstadoR3[] = [];
      if ((u.stun ?? 0) > 0) es.push('aturdido');
      if (u.poison) es.push('veneno');
      if (u.bleed) es.push('sangrado');
      if (u.ef?.maldito) es.push('maldito');
      return [
        ...es.map((estado): Fx => ({ k: 'estado', estado, spr: s, t: this.t, seed: i })),
        ...(u.burn ? [{ k: 'arde' as const, spr: s, t: this.t, f: 0.7, seed: i }] : []),
      ];
    });
  }

  /** Lo que suena y pesa como en las demás peleas (los golpes y las caídas ya suenan aquí). */
  private pesa(s: RaidEntry): void {
    switch (s.kind) {
      case 'hit':
      case 'special':
        // (Solo el peso.)
        this.pesaMudo({ ...s, step: Math.round(s.t * 10) });
        break;
      case 'fallo':
        this.float(s.from, tx('ficha.combate.fallo'), '#8b9bb4', this.t, true);
        this.suena({ ...s, step: Math.round(s.t * 10) });
        break;
      case 'answer':
      case 'purge':
      case 'intent':
      case 'unleash':
      case 'maestria':
        this.suena({ ...s, step: Math.round(s.t * 10) });
    }
  }
  private pesaMudo = sonidoPelea(
    this.impact,
    (id) => !isBandit(id),
    () => {},
  );

  private apply(s: RaidEntry, skip: boolean): void {
    if (this.enLineas && !skip) this.pesa(s);
    switch (s.kind) {
      case 'move':
        // El cabecilla se va sin descargar su golpe: ya avisará en la próxima pelea.
        if (this.leader && s.ids.includes(this.leader)) this.warned = false;
        for (const id of s.ids) {
          const from = this.at.get(id);
          // En otra sala, ni colado ni con la Trampa puesta.
          this.colados.delete(id);
          this.cepos = this.cepos.filter((c) => c.de !== id || c.cierra !== undefined);
          if (foeDef(this.plan.tipos?.[id])?.acecha) this.acechan.add(id);
          if (this.enLineas) {
            this.at.set(id, s.to);
            this.orden.set(id, ++this.llegadas);
            this.esperan.delete(id);
            if (id === this.arriba) this.arriba = null;
          }
          const p = this.enLineas ? this.llegada(s.to, id, from) : this.placeOf(s.to, id, from);
          this.at.set(id, s.to);
          if (skip) this.crowd.warp(id, p);
          else this.crowd.runTo(id, p, Math.max(0.2, (s.t + s.dur - this.t) / this.velo));
        }
        break;
      case 'turno':
        if (s.espera) this.esperan.add(s.id);
        else this.esperan.delete(s.id);
        break;
      case 'wake':
        this.crowd.wake(s.id);
        break;
      case 'fight':
        this.fights.add(s.at);
        if (!skip) this.hooks.sound('swing', 0.8);
        break;
      case 'down':
        if (s.to === this.leader) this.warned = false;
        // Si le va a llegar una flecha o un hechizo, cae cuando le dé.
        if (!skip && this.inbound.get(s.to)) this.held.set(s.to, s);
        else this.fallen(s, skip);
        break;
      case 'door': {
        const door = this.areas.get(this.plan.route[0] ?? '');
        this.door = { t0: s.t, dur: s.dur, x: door ? door.x0 - 10 : -10 };
        break;
      }
      case 'broke':
        if (!skip && this.door) {
          this.hooks.burst('puff', this.door.x, floorY(0) - 12, 16);
          this.hooks.sound('boom', 0.6);
        }
        this.door = null;
        break;
      case 'lock': {
        const area = this.areas.get(this.plan.route.at(-1) ?? '');
        if (area) this.lock = { t0: s.t, dur: s.dur, area };
        if (!skip) this.hooks.sound('creak', 0.8);
        break;
      }
      case 'open':
        if (!skip && this.lock) {
          const a = this.lock.area;
          this.hooks.burst('coin', (a.x0 + a.x1) / 2, floorY(a.floor) - 16, 14);
          this.hooks.sound('creak', 1);
        }
        this.lock = null;
        break;
      case 'loot':
        this.sacks.set(s.id, s.gold);
        break;
      case 'escape':
        this.sacks.delete(s.id);
        this.crowd.vanish(s.id);
        break;
      case 'hit':
        this.lastFrom.set(s.to, s.from);
        if (!this.colados.has(s.from)) this.acechan.delete(s.from);
        this.hp.set(s.to, Math.max(0, (this.hp.get(s.to) ?? 0) - s.dealt));
        if (skip) break;
        this.chances.delete(s.from);
        // (El bocado de la Trampa no es un tiro suyo.)
        if (this.cepos.some((c) => c.de === s.from && c.cierra === s.t)) this.land(s);
        else this.blow(s);
        break;
      case 'heal': {
        this.hp.set(
          s.to,
          Math.min(this.max.get(s.to) ?? Infinity, (this.hp.get(s.to) ?? 0) + s.dealt),
        );
        if (skip) break;
        // La luz cae sobre el curado y el número sale cuando le llega.
        this.fx.add('pillar', s.to);
        const w = this.crowd.where(s.to);
        if (w) this.hooks.burst('glint', w.x, w.y - 16, 6);
        this.hooks.sound('holy', 0.7);
        const n = numberOf(s, (id) => !isBandit(id))!;
        this.float(s.to, n.text, NUMBER_COLOR[n.kind], this.t + 0.25);
        break;
      }
      case 'raise': {
        // El del velo se levanta.
        this.held.delete(s.to);
        this.downAt.delete(s.to);
        this.hp.set(s.to, s.amount);
        this.crowd.wake(s.to);
        if (skip) break;
        this.fx.add('pillar', s.to);
        this.hooks.sound('holy', 0.6);
        break;
      }
      case 'rasgo': {
        // Salta un rasgo: su palabra encima y, si se celebra, unas chispas.
        const c = RASGO_HEX[s.rasgo];
        if (skip || !c) break;
        this.float(s.from, dichoRasgo(s.rasgo, s.oro, s.mal), c.hex, this.t, true);
        const w = this.crowd.where(s.from);
        if (w && c.brilla) this.hooks.burst('glint', w.x, w.y - 16, 5);
        break;
      }
      case 'despierta':
        // Una legendaria despierta: el nombre de su poder.
        if (!skip)
          this.float(s.from, tx(`objetos.despertar.${s.id}.nombre`), '#feae34', this.t, true);
        break;
      case 'maestria': {
        // La maestría de su arma: unas chispas donde da.
        const w = skip ? null : this.crowd.where(s.to);
        if (w) this.hooks.burst('glint', w.x, w.y - 16, 4);
        break;
      }
      case 'warn':
        this.warned = true;
        this.covered = false;
        if (skip) break;
        // Levanta el arma y grita: el golpe fuerte va a caer sobre los de su sala.
        this.crowd.strike(s.from, this.facing(s.from), 'grito');
        this.fx.add('shout', s.from);
        this.hooks.sound('roar', 0.7);
        break;
      case 'cover':
        this.covered = true;
        if (skip) break;
        this.hooks.sound('swing', 0.8);
        // Los nuestros de su sala se ponen en guardia.
        for (const [id, node] of this.at)
          if (!isBandit(id) && node === this.at.get(this.leader ?? '')) {
            this.crowd.guardUp(id, this.facing(id), 1.2);
            const w = this.crowd.where(id);
            if (w) this.hooks.burst('glint', w.x, w.y - 18, 3);
          }
        break;
      case 'special': {
        this.warned = false;
        this.covered = false;
        if (skip) break;
        const w = this.crowd.where(s.from);
        this.crowd.strike(s.from, this.facing(s.from), 'maza');
        if (w) {
          this.hooks.burst('dust', w.x, w.y - 2, 12);
          this.hooks.burst('puff', w.x, w.y - 4, s.covered ? 3 : 8);
        }
        this.hooks.sound(s.covered ? 'thud' : 'boom', 0.9);
        break;
      }
      case 'trip': {
        if (!s.salto) {
          // A pie hacia los de detrás: a la Trampa, que se cierra al llegar.
          const c = s.cepo && this.cepos.find((x) => x.cierra === undefined && !x.preso);
          if (c && this.at.get(c.de) === this.at.get(s.from)) c.preso = s.from;
          break;
        }
        this.acechan.delete(s.from);
        if (!s.cepo) this.colados.set(s.from, s.to);
        const node = this.at.get(s.from) ?? '';
        const a = this.areas.get(node);
        if (skip || !a) break;
        const x = s.cepo ? (a.x0 + a.x1) / 2 : this.puestos(node).get(s.from)?.x;
        if (x === undefined) break;
        this.crowd.saltaA(s.from, x, s.go / this.velo);
        const w = this.crowd.where(s.from);
        if (w) this.hooks.burst('dust', w.x, w.y - 2, 5);
        this.hooks.sound('whoosh', 0.7);
        break;
      }
      case 'trampa': {
        const a = this.areas.get(this.at.get(s.from) ?? '');
        if (!a) break;
        this.cepos.push({ de: s.from, x: (a.x0 + a.x1) / 2, y: floorY(a.floor) });
        if (!skip) this.hooks.sound('creak', 0.4);
        break;
      }
      case 'cepo': {
        const c = this.cepos.find((x) => x.de === s.from && x.cierra === undefined);
        // (El aturdido va por el reloj de la pelea, `RITMO` veces más lento.)
        if (c) Object.assign(c, { cierra: s.t, preso: s.to, hasta: s.t + s.s * RITMO });
        if (skip || !c) break;
        this.hooks.burst('spark', c.x, c.y - 5, 8);
        this.hooks.sound('thud', 1);
        break;
      }
      case 'miss': {
        // Un golpe que no entra (v2, con Beta): «¡Falla!» o «¡Esquiva!» donde iría el número.
        if (skip) break;
        const w = missWord(s)!;
        this.float(w.id, w.text, w.color, this.t, true);
        break;
      }
      case 'chance':
        // Como en la arena del jefe: el rombo solo sale si el jugador lo puede coger.
        if (!skip && this.live) this.chances.add(s.from);
        break;
      case 'skill': {
        if (skip) break;
        const id = s.from;
        this.skillNow = { id, skill: s.skill, t: s.t };
        // Con su gesto de las demás peleas, el dibujo lo pone él.
        if (this.enLineas && GESTOS[s.skill]) {
          this.hooks.sound('swing', 0.9);
          break;
        }
        const w = this.crowd.where(id);
        if (!w) break;
        if (s.skill === 'provocar') {
          // El arma en alto y un grito que atrae a los bandidos.
          this.crowd.strike(id, this.facing(id), 'grito');
          this.fx.add('shout', id);
          this.hooks.sound('roar', 0.5);
        } else if (s.skill === 'curar') {
          this.crowd.strike(id, this.facing(id), 'grito');
          this.hooks.burst('glint', w.x, w.y - 26, 4);
        } else if (s.skill === 'bola') {
          this.fx.add('cast', id, this.facing(id));
          this.hooks.sound('whoosh', 0.8);
        } else this.hooks.sound('swing', 0.9);
        break;
      }
    }
  }

  /** Las Trampas: abiertas en el suelo entre las dos líneas; al cerrarse, un momento más. */
  private drawCepos(ctx: CanvasRenderingContext2D, px: number, py: number): void {
    this.cepos = this.cepos.filter((c) => c.hasta === undefined || this.t < c.hasta);
    for (const c of this.cepos) {
      const img = cepoSuelto(
        c.cierra === undefined ? -1 : (this.t - c.cierra) / RAID_SPEED,
        this.t / RAID_SPEED,
      );
      ctx.drawImage(
        bufferCanvas(img),
        Math.round(c.x - px - img.w / 2),
        Math.round(c.y - py - img.h + 2),
      );
    }
  }

  /** Hacia dónde mira alguien: hacia el enemigo más cercano en su planta. */
  private facing(id: string): 1 | -1 {
    const me = this.crowd.where(id);
    if (!me) return 1;
    let best: number | null = null;
    for (const o of this.slot.keys()) {
      if (isBandit(o) === isBandit(id)) continue;
      const w = this.crowd.where(o);
      if (!w || w.down || w.floor !== me.floor) continue;
      if (best === null || Math.abs(w.x - me.x) < Math.abs(best - me.x)) best = w.x;
    }
    return best === null || best >= me.x ? 1 : -1;
  }

  /**
   * Un golpe con el gesto y el efecto de la clase de quien lo da: tajo, estocada o mazazo junto al
   * blanco; flecha o rayo que vuela hasta él (el número sale al llegar). Si es de una habilidad
   * (Puñalada, Andanada, Bola de fuego), con su dibujo.
   */
  private blow(s: HitStep): void {
    const a = this.crowd.where(s.from);
    const b = this.crowd.where(s.to);
    const now = this.skillNow;
    const skill = now && now.id === s.from && now.t === s.t ? now.skill : null;
    const land = () => this.land(s);
    if (!a || !b) return land();
    // (El golpe de un especial o una reacción ya se ve en su gesto; la quemadura no la da nadie.)
    if (this.enLineas && (s.quema || this.gestos.esSuyo(s.from))) return land();
    const dir = b.x >= a.x ? 1 : -1;
    const blow: Blow = skill === 'punalada' ? 'estocada' : (this.crowd.blowOf(s.from) ?? 'tajo');
    this.crowd.strike(s.from, dir, blow === 'grito' ? 'maza' : blow);
    const ranged = skill === 'bola' || blow === 'tiro' || blow === 'conjuro';
    if (!ranged) {
      land();
      this.fx.add(skill === 'punalada' ? 'stab' : (MELEE_FX[blow] ?? 'smash'), s.to, dir);
      return;
    }
    // Los disparos del mismo segundo salen uno tras otro (las dos flechas de la andanada).
    const last = this.lastShot.get(s.from);
    const n = last && last.t === s.t ? last.n + 1 : 0;
    this.lastShot.set(s.from, { t: s.t, n });
    const kind = skill === 'bola' ? 'fire' : blow === 'tiro' ? 'arrow' : 'bolt';
    const hand =
      kind === 'arrow' ? { x: a.x + dir * 7, y: a.y - 15 } : { x: a.x + dir * 8, y: a.y - 22 };
    if (kind === 'bolt' && !n) this.fx.add('cast', s.from, dir);
    this.inbound.set(s.to, (this.inbound.get(s.to) ?? 0) + 1);
    this.fx.shoot(
      kind,
      hand.x,
      hand.y,
      s.to,
      () => {
        const left = (this.inbound.get(s.to) ?? 1) - 1;
        if (left > 0) this.inbound.set(s.to, left);
        else this.inbound.delete(s.to);
        land();
        if (kind === 'fire' && !this.skipping) this.fx.add('boom', s.to);
        const fall = this.held.get(s.to);
        if (fall && !left) {
          this.held.delete(s.to);
          this.fallen(fall, this.skipping);
        }
      },
      n * 0.16,
    );
    if (!this.skipping) this.hooks.sound(kind === 'arrow' ? 'arrow' : 'zap', 0.6);
  }

  /** El golpe llega: chispas, el número y el sonido (un destello más si es crítico). */
  private land(s: HitStep): void {
    if (this.skipping) return;
    const a = this.crowd.where(s.from);
    const b = this.crowd.where(s.to);
    if (b) {
      const dir = !a || b.x >= a.x ? 1 : -1;
      this.hooks.burst('spark', b.x - dir * 3, b.y - 14, s.crit ? 6 : 3);
      if (s.crit) this.fx.add('crit', s.to, dir);
    }
    const n = numberOf(s, (id) => !isBandit(id))!;
    this.float(s.to, n.text, NUMBER_COLOR[n.kind], this.t, !!s.vent);
    // Como en la arena: el crítico de los nuestros suena aparte.
    if (s.crit && isBandit(s.to)) this.hooks.sound(CRIT_SOUND.name, CRIT_SOUND.volume);
    if (this.t - this.lastHit > 0.2) {
      this.lastHit = this.t;
      this.hooks.sound('hit', s.crit ? 0.9 : 0.5);
    }
  }

  /** Un número que sube sobre alguien (si ya hay otros, a un lado). */
  private float(id: string, text: string, color: string, t0 = this.t, word = false): void {
    const n = this.floats.filter((f) => f.id === id).length;
    const dx = [0, 6, -6, 3, -3][n % 5]!;
    this.floats.push({ id, text, color, t0, dx, ...(word ? { word } : {}) });
  }

  /** Cae (un defensor herido o un bandido, que suelta lo que lleva). */
  private fallen(s: FallStep, skip: boolean): void {
    const w = this.crowd.where(s.to);
    const by = this.crowd.where(this.lastFrom.get(s.to) ?? '');
    // Le echa hacia el lado contrario de quien le pegó.
    const push: 1 | -1 = !w || !by || w.x >= by.x ? 1 : -1;
    const carried = this.sacks.get(s.to) ?? 0;
    this.sacks.delete(s.to);
    const gold = carried;
    if (w && gold > 0) this.drop(w, push, gold, skip);
    if (skip || !w) {
      this.crowd.knock(s.to);
      return;
    }
    this.crowd.knock(s.to, push);
    this.downAt.set(s.to, this.t);
    this.hooks.sound('swing', 0.4);
    // El golpe contra el suelo, al acabar de caer: polvo y ruido sordo.
    this.soon.push({
      t: this.t + LAND_TIME,
      fn: () => {
        const at = this.crowd.where(s.to);
        if (!at) return;
        this.hooks.burst('dust', at.x, at.y - 2, 6);
        this.hooks.burst('puff', at.x + push * 4, at.y - 3, 3);
        this.hooks.sound('thud', 0.9);
      },
    });
  }

  /** El saco sale despedido de la espalda, cae al suelo y se desparrama el oro. */
  private drop(w: { x: number; y: number }, push: 1 | -1, gold: number, skip: boolean): void {
    const n = Math.min(7, 2 + Math.round(gold / 15));
    const coins = Array.from({ length: n }, (_, i) => ({
      dx: push * (3 + ((i * 5) % 9)) - push * (i % 3) * 2,
      dy: -((i * 3) % 3),
    }));
    const d: Drop = {
      x0: w.x + 3,
      y0: w.y - 24,
      x1: w.x + push * 14,
      // A la altura a la que se ve tendido (los pies van un poco más abajo, por la profundidad).
      y1: w.y - 4,
      t0: skip ? this.t - DROP_TIME - 2 : this.t,
      gold,
      push,
      coins,
    };
    this.drops.push(d);
    if (skip) return;
    this.soon.push({
      t: this.t + DROP_TIME,
      fn: () => {
        this.hooks.burst('coin', d.x1 + push * 3, d.y1 - 4, Math.min(12, 4 + n));
        this.hooks.sound('coin', 0.7);
      },
    });
  }

  /** Los sacos soltados: en el aire, girando; en el suelo, abiertos con el oro alrededor. */
  private drawDrops(ctx: CanvasRenderingContext2D, px: number, py: number): void {
    for (const d of this.drops) {
      const k = Math.min(1, (this.t - d.t0) / DROP_TIME);
      if (k < 1) {
        const x = d.x0 + (d.x1 - d.x0) * k;
        const y = d.y0 + (d.y1 - 5 - d.y0) * k - Math.sin(k * Math.PI) * 10;
        sack(ctx, Math.round(x - px) - 2, Math.round(y - py), false);
        continue;
      }
      const x = Math.round(d.x1 - px);
      const y = Math.round(d.y1 - py);
      // Las monedas salen rodando del saco (en el primer medio segundo) y se quedan.
      const roll = Math.min(1, (this.t - d.t0 - DROP_TIME) / 0.5);
      for (const c of d.coins) {
        const cx = x + Math.round(c.dx * roll);
        const cy = y - 1 + c.dy;
        ctx.fillStyle = P.black;
        ctx.fillRect(cx - 1, cy - 1, 4, 3);
        ctx.fillStyle = P.gold;
        ctx.fillRect(cx, cy, 2, 1);
        ctx.fillStyle = P.lemon;
        ctx.fillRect(cx, cy, 1, 1);
      }
      sack(ctx, x - 6, y - 6, true, d.push);
      // Cuánto oro vuelve: el número sube y se apaga.
      const up = (this.t - d.t0 - DROP_TIME) / (1.4 * RAID_SPEED);
      if (up < 1) {
        const text = String(d.gold);
        const tx = x - text.length * 2 + 2;
        const ty = Math.round(y - 14 - up * 10);
        ctx.globalAlpha = up > 0.7 ? 1 - (up - 0.7) / 0.3 : 1;
        ctx.fillStyle = P.black;
        ctx.fillRect(tx - 5, ty, 4, 4);
        ctx.fillStyle = P.gold;
        ctx.fillRect(tx - 4, ty + 1, 2, 2);
        ctx.fillStyle = P.lemon;
        ctx.fillRect(tx - 4, ty + 1, 1, 1);
        tinyDigits(ctx, text, tx + 1, ty + 1, P.black);
        tinyDigits(ctx, text, tx, ty, P.lemon);
        ctx.globalAlpha = 1;
      }
    }
  }

  /** Las gotas de sudor de los que se han escondido (como el cobarde en las demás peleas). */
  private drawMiedo(ctx: CanvasRenderingContext2D, view: View): void {
    this.crowd.asustados().forEach((id, n) => {
      const r = this.crowd.screenRect(id, view);
      if (!r) return;
      for (let k = 0; k < 3; k++) {
        const u = ((this.t / RAID_SPEED) * 1.6 + k / 3 + n * 0.13) % 1;
        const x = Math.round(r.x + r.w / 2 + (k % 2 ? 1 : -1) * (4 + u * 5));
        const y = Math.round(r.y + 10 - 18 * u * (1 - u) + u * 6);
        ctx.fillStyle = '#e8f8ff';
        ctx.fillRect(x, y, 1, 1);
        ctx.fillStyle = '#8fd8ff';
        ctx.fillRect(x, y + 1, 1, 1);
      }
    });
  }

  /**
   * Las antorchas: el palo en la mano de atrás, en alto, con la llama que baila; en el suelo,
   * tumbada y con la llama más baja.
   */
  private drawTorches(ctx: CanvasRenderingContext2D, px: number, py: number, view?: View): void {
    const dot = (x: number, y: number, c: string, w = 1, h = 1) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x - px), Math.round(y - py), w, h);
    };
    for (const id of this.torches) {
      const t = this.torchAt(id);
      if (!t) continue;
      const f = Math.floor(this.t * 9 + t.seed) % 3;
      // Sin contorno (como el resto con luz con ambiente): la llama en capas, de fuera adentro
      // (rojo apagado, naranja, núcleo claro), con un resplandor tenue alrededor.
      const glowAt = (x: number, y: number, w: number, h: number) => {
        ctx.globalAlpha = 0.28;
        dot(x, y, '#ffb35c', w, h);
        ctx.globalAlpha = 1;
      };
      if (t.down) {
        // Tumbada: el palo a lo largo del suelo y una llama baja.
        dot(t.x - 3, t.y + 2, '#5a3d2b', 6, 1);
        dot(t.x - 3, t.y + 3, '#3b281d', 6, 1);
        glowAt(t.x - 3, t.y - 3, 6, 5);
        dot(t.x - 1, t.y - 1 - (f === 1 ? 1 : 0), '#d0522c', 3, 2);
        dot(t.x, t.y - (f === 1 ? 1 : 0), '#f39a3a', 1, 1);
        dot(t.x, t.y + 1, '#ffe3a0');
        continue;
      }
      // En la mano, donde se ve la figura (con la perspectiva no cae justo sobre sus pies en el
      // mundo). De frente, los brazos caen a los costados: la antorcha, por fuera del cuerpo en
      // el lado contrario al enemigo. De perfil, en la mano de atrás: tras la espalda.
      const r = view ? this.crowd.screenRect(id, view) : null;
      const pose = this.crowd.pose(id);
      if (r && pose) {
        const away = pose.front ? -(t.dir ?? 1) : -pose.dir;
        const inset = pose.front ? TORCH_OUT : TORCH_BACK;
        t.x = px + (away < 0 ? r.x + inset : r.x + r.w - 1 - inset);
        // La base de la llama, un palo por encima de la mano.
        t.y = py + r.y + r.h * (pose.front ? TORCH_HAND_FRONT : TORCH_HAND_SIDE) - TORCH_STICK;
      }
      // El palo, con su cara de sombra, y la cabeza de trapo quemado.
      dot(t.x, t.y + 3, '#7a5236', 1, 8);
      dot(t.x + 1, t.y + 4, '#4a3324', 1, 7);
      dot(t.x, t.y + 2, '#3b2a22', 2, 2);
      const h = 4 + (f === 2 ? 1 : 0);
      const lean = f === 1 ? 1 : f === 2 ? -1 : 0;
      glowAt(t.x - 2, t.y + 1 - h - 2, 6, h + 4);
      dot(t.x - 1, t.y + 2 - h + 1, '#c4472a', 3, h);
      dot(t.x - 1 + lean, t.y + 2 - h, '#c4472a', 2, 1);
      dot(t.x, t.y + 2 - h + 1, '#f2902f', 2, h - 1);
      dot(t.x + lean, t.y + 2 - h, '#f2902f', 1, 1);
      dot(t.x, t.y + 2 - h + 2, '#ffe1a0', 1, h - 2);
      // Una chispa que sube, de vez en cuando.
      if (f === 0) dot(t.x + lean, t.y - h - 1, '#ffcf70');
    }
  }

  /** Estrellas que giran sobre la cabeza de quien está tendido (aturdido, no muerto). */
  private drawDazed(ctx: CanvasRenderingContext2D, px: number, py: number): void {
    for (const [id, t0] of this.downAt) {
      const lie = this.crowd.lying(id);
      const w = this.crowd.where(id);
      if (!lie || !w) continue;
      const age = (this.t - t0) / RAID_SPEED;
      if (!lie.landed || (isBandit(id) && age > DAZE_TIME)) continue;
      const hx = w.x + lie.head * 8;
      const hy = w.y - 9;
      for (let i = 0; i < 3; i++) {
        const a = age * 5 + (i * Math.PI * 2) / 3;
        const sx = Math.round(hx + Math.cos(a) * 4 - px);
        const sy = Math.round(hy + Math.sin(a) * 1.5 - py);
        ctx.fillStyle = P.gold;
        ctx.fillRect(sx - 1, sy, 3, 1);
        ctx.fillRect(sx, sy - 1, 1, 3);
        ctx.fillStyle = P.lemon;
        ctx.fillRect(sx, sy, 1, 1);
      }
    }
  }

  /**
   * Dónde se para alguien que llega a una sala (desde `from`): del lado por el que entra; si ya
   * hay enemigos dentro, delante del más cercano por ese lado, cara a cara. Sin saber de dónde
   * viene (al empezar), los bandidos del lado por el que llegan y los nuestros enfrente.
   */
  private placeOf(node: string, id: string, from?: string): Place {
    const a = this.areas.get(node) ?? this.areas.get('patio')!;
    const k = this.slot.get(id) ?? 0;
    const mid = (a.x0 + a.x1) / 2;
    const spread = Math.min(8, (a.x1 - a.x0) / 6);
    const prev = from && from !== node ? this.areas.get(from) : undefined;
    const d = prev ? (prev.x0 + prev.x1) / 2 - mid : 0;
    // El lado por el que entra (por una escalera justo encima o debajo, el de siempre).
    const fallback = (this.side.get(node) ?? -1) * (isBandit(id) ? 1 : -1);
    const entry = Math.abs(d) > 4 ? Math.sign(d) : fallback;
    const foes = [...this.at]
      .filter(([o, n]) => n === node && o !== id && isBandit(o) !== isBandit(id))
      .map(([o]) => this.crowd.where(o))
      // Solo los que ya están dentro (no los que aún vienen de camino).
      .filter(
        (w): w is NonNullable<typeof w> =>
          !!w && !w.down && w.floor === a.floor && w.x > a.x0 - 8 && w.x < a.x1 + 8,
      );
    let x: number;
    if (foes.length) {
      // El enemigo más metido hacia el lado por el que entra: se planta delante de él.
      const front = foes.reduce((b, w) => (w.x * entry > b.x * entry ? w : b));
      x = front.x + entry * (10 + (k % 3) * 6);
    } else x = mid + entry * (4 + (k % 4) * spread);
    return { x: Math.max(a.x0, Math.min(a.x1, x)), floor: a.floor };
  }

  /** Por qué lado entra en una sala quien viene de otra (o el de siempre, si no se sabe). */
  private entrada(node: string, id: string, from?: string): 1 | -1 {
    const a = this.areas.get(node);
    const prev = from && from !== node ? this.areas.get(from) : undefined;
    const d = a && prev ? prev.x0 + prev.x1 - a.x0 - a.x1 : 0;
    if (Math.abs(d) > 8) return d > 0 ? 1 : -1;
    return (this.side.get(node) ?? -1) * (isBandit(id) ? 1 : -1) > 0 ? 1 : -1;
  }

  /**
   * Las dos líneas: a dónde corre quien llega a una sala. Si ya hay enemigos (dentro o de camino),
   * derecho a su puesto; si entra por el lado de ellos, pasa por delante, sin atravesarlos.
   */
  private llegada(node: string, id: string, from?: string): Place {
    const a = this.areas.get(node);
    const hay = [...this.at].some(
      ([o, n]) =>
        n === node &&
        isBandit(o) !== isBandit(id) &&
        o !== this.arriba &&
        !this.crowd.where(o)?.down,
    );
    if (!a || !hay || node === 'fuera') return this.placeOf(node, id, from);
    const lado = this.entrada(node, id, from);
    if (!this.frentes.has(node)) this.frentes.set(node, (isBandit(id) ? lado : -lado) > 0 ? 1 : -1);
    const mio = this.frentes.get(node)! * (isBandit(id) ? 1 : -1);
    if (mio !== lado) this.crowd.porDelante(id);
    const p = this.puestos(node).get(id);
    return p ? { x: p.x, floor: a.floor } : this.placeOf(node, id, from);
  }

  /**
   * El puesto de cada uno en una sala donde se pelea: el frente, en medio; a cada lado, los de
   * cerca delante y los de lejos detrás, en columnas de tres; los que no caben, en la puerta.
   */
  private puestos(node: string): Map<string, Puesto> {
    const out = new Map<string, Puesto>();
    const a = this.areas.get(node);
    const bandidos = this.frentes.get(node);
    if (!a || !bandidos) return out;
    const cx = (a.x0 + a.x1) / 2;
    const orden = (id: string) => this.orden.get(id) ?? 0;
    const todos = [...this.slot.keys()]
      .filter((id) => {
        if (this.at.get(id) !== node || id === this.arriba) return false;
        const w = this.crowd.where(id);
        return !!w && !w.down && !w.bed;
      })
      .sort((p, q) => orden(p) - orden(q) || this.slot.get(p)! - this.slot.get(q)!);
    for (const malos of [true, false]) {
      const side = malos ? bandidos : -bandidos;
      const dir = side < 0 ? 1 : -1;
      const suyos = todos.filter((id) => isBandit(id) === malos);
      suyos
        .filter((id) => this.esperan.has(id))
        .forEach((id, i) => {
          const x = side < 0 ? a.x0 - 24 - i * 9 : a.x1 + 24 + i * 9;
          // Si por ese lado no hay puerta, pegado a la pared del fondo.
          if (this.crowd.pisable({ x, floor: a.floor }))
            out.set(id, { x, z: FONDOS_ESPERA[i % 3]!, dir });
          else out.set(id, { x: (side < 0 ? a.x0 : a.x1) - side * i * 9, z: 42, dir });
        });
      const lejos = (id: string) => {
        const b = this.crowd.blowOf(id);
        return b === 'tiro' || b === 'conjuro';
      };
      const dentro = suyos.filter((id) => !this.esperan.has(id));
      const atras = (id: string) => lejos(id) || this.acechan.has(id);
      const enFila = dentro.filter((id) => !this.colados.has(id));
      const delante = enFila.filter((id) => !atras(id));
      const detras = enFila.filter(atras);
      const cols = Math.max(1, Math.ceil(delante.length / COLUMNA));
      const colsB = Math.ceil(detras.length / COLUMNA);
      const fin = 2 * SESGO + (cols - 1) * PASO_DELANTE;
      const quiere = fin + (colsB ? HUECO_ATRAS + 2 * SESGO + (colsB - 1) * PASO_ATRAS : 0);
      // En una sala estrecha, todo más junto.
      const cabe = (a.x1 - a.x0) / 2;
      const frente = Math.max(FRENTE_MIN, Math.min(FRENTE, cabe / 3));
      const k = Math.min(1, (cabe - frente) / quiere);
      const pon = (ids: string[], base: number, paso: number) =>
        ids.forEach((id, i) => {
          const col = Math.floor(i / COLUMNA);
          const fila = i % COLUMNA;
          const n = Math.min(COLUMNA, ids.length - col * COLUMNA);
          const x = cx + side * (frente + (base + col * paso + fila * SESGO) * k);
          out.set(id, { x, z: FONDOS_COLUMNA[n - 1]![fila]!, dir });
        });
      pon(delante, 0, PASO_DELANTE);
      pon(detras, fin + HUECO_ATRAS, PASO_ATRAS);
    }
    // El que ha caído en la Trampa, clavado en ella.
    for (const c of this.cepos) {
      const p = c.preso && out.get(c.preso);
      if (p) out.set(c.preso!, { ...p, x: c.x, z: 14 });
    }
    // Los colados, pegados al suyo, por el lado de las dos líneas.
    for (const id of todos) {
      const p = out.get(this.colados.get(id) ?? '');
      if (p) out.set(id, { x: p.x + bandidos * 9, z: p.z - 3, dir: bandidos < 0 ? 1 : -1 });
      else if (this.colados.has(id)) out.set(id, { x: cx, z: 22, dir: bandidos < 0 ? 1 : -1 });
    }
    return out;
  }

  /** La pelea en dos líneas: cada uno, a su puesto (los golpes los dan los pasos `hit`). */
  private lineas(dt: number): void {
    if (this.arriba) this.crowd.nudge(this.arriba, 0, -1);
    const lados = new Map<string, number>();
    for (const [id, node] of this.at) {
      const w = this.crowd.where(id);
      if (id === this.arriba || !w || w.down || w.bed) continue;
      lados.set(node, (lados.get(node) ?? 0) | (isBandit(id) ? 1 : 2));
    }
    for (const [node, a] of this.areas) {
      if (node === 'fuera' || lados.get(node) !== 3) {
        this.frentes.delete(node);
        this.fights.delete(node);
        continue;
      }
      this.fights.add(node);
      if (!this.frentes.has(node)) {
        const media = (malos: boolean) => {
          const xs = [...this.at]
            .filter(([id, n]) => n === node && id !== this.arriba && isBandit(id) === malos)
            .map(([id]) => this.crowd.where(id)?.x ?? 0);
          return xs.reduce((n, x) => n + x, 0) / Math.max(1, xs.length);
        };
        this.frentes.set(node, media(true) <= media(false) ? -1 : 1);
      }
      for (const [id, p] of this.puestos(node)) {
        const w = this.crowd.where(id)!;
        if (w.moving || w.floor !== a.floor) continue;
        this.crowd.fondo(id, p.z, dt);
        const d = p.x - w.x;
        this.crowd.nudge(id, Math.sign(d) * Math.min(Math.abs(d), RECOLOCA * dt), p.dir);
      }
    }
  }

  /** Donde se pelea: cada uno se arrima al enemigo más cercano y le atiza. */
  private brawl(dt: number): void {
    if (this.enLineas) return this.lineas(dt);
    // Una sala con gente de los dos bandos es pelea, aunque se diera por acabada en un momento en
    // que uno aún no había entrado (el paso `fight` llega una vez): si no, se quedan amontonados.
    const lados = new Map<string, number>();
    for (const [id, node] of this.at)
      lados.set(node, (lados.get(node) ?? 0) | (isBandit(id) ? 1 : 2));
    for (const [node, l] of lados) if (l === 3 && this.areas.has(node)) this.fights.add(node);
    for (const node of this.fights) {
      const a = this.areas.get(node);
      if (!a) continue;
      const here = [...this.slot.keys()]
        .map((id) => ({ id, w: this.crowd.where(id) }))
        .filter(
          (u) =>
            u.w &&
            !u.w.down &&
            !u.w.moving &&
            u.w.floor === a.floor &&
            u.w.x > a.x0 - 30 &&
            u.w.x < a.x1 + 30,
        );
      let any = false;
      for (const u of here) {
        const foes = here.filter((f) => isBandit(f.id) !== isBandit(u.id));
        if (!foes.length) continue;
        any = true;
        const foe = foes.reduce((b, f) =>
          Math.abs(f.w!.x - u.w!.x) < Math.abs(b.w!.x - u.w!.x) ? f : b,
        );
        const dx = foe.w!.x - u.w!.x;
        const dir = dx >= 0 ? 1 : -1;
        // Se arriman; los golpes los dan los pasos `hit` (los de verdad).
        // Quien dispara o lanza hechizos se queda a distancia (si cabe en la sala).
        const b = this.crowd.blowOf(u.id) ?? 'tajo';
        const lejos = (b === 'tiro' || b === 'conjuro') && Math.abs(dx) <= RANGED_REACH + 30;
        // Separados (4d-4): los del mismo bando que pelean igual hacen cola, uno tras otro, en vez
        // de amontonarse sobre el mismo enemigo (se ve cuántos son y qué hace cada uno).
        const suyos = here.filter((o) => {
          if (o.id === u.id || isBandit(o.id) !== isBandit(u.id)) return false;
          const ob = this.crowd.blowOf(o.id);
          const ol = ob === 'tiro' || ob === 'conjuro';
          return ol === lejos;
        });
        const yo = Math.abs(dx);
        const puesto = suyos.filter((o) => {
          const d = Math.abs(o.w!.x - foe.w!.x);
          return d < yo - 0.5 || (Math.abs(d - yo) <= 0.5 && o.id < u.id);
        }).length;
        // En fondo (usuario, 24 dic), héroes y bandidos: de dos en adelante, en dos filas al
        // tresbolillo; si no caben hasta la pared, en tres. Solo cambia dónde se pintan.
        const base = lejos ? RANGED_REACH : 11;
        const sitio = dir > 0 ? foe.w!.x - base - a.x0 : a.x1 - (foe.w!.x + base);
        const porFila = Math.max(1, Math.floor(Math.max(0, sitio) / SEPARA) + 1);
        const n = suyos.length + 1;
        const filas = n < 2 ? 1 : n <= porFila * 2 ? 2 : 3;
        const fila = puesto % filas;
        const col = Math.floor(puesto / filas);
        this.crowd.fondo(u.id, FONDOS[filas - 1]![fila]!, dt);
        // (Cada fila, un poco más atrás que la de delante: el orden por distancia no cambia.)
        const reach = base + col * SEPARA + (fila * SEPARA) / filas;
        if (Math.abs(dx) > reach)
          this.crowd.nudge(u.id, dir * Math.min(Math.abs(dx) - reach + 1, 40 * dt));
        else if (Math.abs(dx) < reach - 3) {
          // Hacia atrás, sin salirse de la sala (si no cabe, se queda donde está).
          const paso = -dir * Math.min(reach - Math.abs(dx), 24 * dt);
          const x = u.w!.x + paso;
          if (x > a.x0 + 2 && x < a.x1 - 2) this.crowd.nudge(u.id, paso, dir);
        }
      }
      if (!any && !here.some((u) => u.w!.moving)) this.fights.delete(node);
    }
  }
}

/** El saco tumbado y abierto: contorno, tela, luz, sombra, el cordel y el oro que asoma. */
const OPEN_SACK = [
  '..kkkkk.....',
  '.kssttTk....',
  'kstttttckk..',
  'ktttttTcgok.',
  'kttttTTcggok',
  '.kTTTTTkkkk.',
];
const SACK_INK: Record<string, string> = {
  k: P.black,
  t: P.tan,
  s: P.sand,
  T: P.clay,
  c: P.rust,
  g: P.gold,
  o: P.lemon,
};

/**
 * Un saco de botín: a la espalda (cerrado, con la boca atada) o en el suelo (tumbado y abierto
 * hacia `open`, con el oro asomando).
 */
function sack(ctx: CanvasRenderingContext2D, x: number, y: number, open: boolean, dir = 1): void {
  if (!open) {
    ctx.fillStyle = P.black;
    ctx.fillRect(x - 1, y - 1, 7, 7);
    ctx.fillStyle = P.tan;
    ctx.fillRect(x, y + 1, 5, 4);
    ctx.fillStyle = P.clay;
    ctx.fillRect(x + 1, y, 3, 1);
    ctx.fillRect(x, y + 4, 5, 1);
    ctx.fillStyle = P.lemon;
    ctx.fillRect(x + 2, y + 2, 1, 1);
    return;
  }
  // Tumbado, con la boca hacia `dir` (el dibujo mira a la derecha y se voltea).
  for (let r = 0; r < OPEN_SACK.length; r++) {
    const row = OPEN_SACK[r]!;
    for (let c = 0; c < row.length; c++) {
      const col = SACK_INK[row[c]!];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(dir > 0 ? x + c : x + row.length - 1 - c, y + r, 1, 1);
    }
  }
}
