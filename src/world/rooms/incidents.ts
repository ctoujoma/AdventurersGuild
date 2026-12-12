/**
 * Los incidentes, dibujados en su sala mientras duran (`game.incidents`): ratas que corren por
 * la despensa, el fuego de la cocina con su humo y su luz, la gotera de la bodega, la pelea del
 * salón en una nube de polvo, el ladrón en la cámara, el recaudador en el recibidor y el noble
 * borracho en la barra. Es solo dibujo: no se toca (se resuelve con el aviso, como siempre). Al
 * acabar, se deshace en polvo.
 */
import { Group, PlaneGeometry, Vector3, type Mesh, type ShaderMaterial } from 'three';
import {
  BLAZE_F,
  BLAZE_H,
  BLAZE_W,
  BRAWL_F,
  NOBLE_F,
  blazeStrip,
  brawlStrip,
  bigPuddle,
  brokenChair,
  bucket,
  dampStain,
  nobleStrip,
  puddleStrip,
  ratBreadStrip,
  scorch,
  spilledMug,
  taxmanStrip,
  THIEF_FIGHT,
  LANTERN_F,
  LANTERN_W,
  lanternGlowStrip,
  nightThiefFightStrip,
  nightThiefStrip,
  thiefFightStrip,
  thiefStrip,
  toppledStool,
} from '../../art/incidents';
import { isThief } from '../../core/incidents';
import { ratStrip, type Strip } from '../../art/pets';
import type { PixelBuffer } from '../../art/pixel';
import type { Building, Duel, IncidentEnd } from '../../core/model';
import type { IncidentKind } from '../../data/incidents';
import type { PKind, Particle } from '../particles';
import type { SceneIncident, SoundName } from '../scene';
import { GROUND } from '../geometry';
import { Look, mesh, type Shared } from './gl';
import { STAIR_W, floorY, interior, type Rect, type RoomsLayout } from './layout';
import { YARD_FRONT, outside, route } from './people';
import { FIRE, FRONT, MID, SOLID } from './salas/kit';
import { CLIMB_Z, STEPS, stepAt } from './stairs';
import { scaleAt } from './view3d';

/** Una luz del incidente (el fuego), en el mundo 2D. */
export interface IncidentLight {
  x: number;
  y: number;
  z: number;
  r: number;
  color: readonly [number, number, number];
  power: number;
  flicker: number;
  rect: Rect;
}

/** Para echar partículas en un punto del mundo (`land`: altura del suelo donde cae una gota). */
export type Emit = (
  kind: PKind,
  x: number,
  y: number,
  z: number,
  o?: Partial<Pick<Particle, 'vx' | 'vy' | 'max'>> & { land?: number },
) => void;

type Tint = readonly [number, number, number];

/** Dónde está el fogón de la cocina (ver `salas/cocina.ts`). */
const HEARTH_X = 25;
/** Dónde está la barra del salón (ver `furniture.ts`). */
const BAR_X = 44;
/** El noble, al final de la barra (a su derecha). */
const NOBLE_DX = 48;
const RAT_SPEED = 30;
/** Lo que queda en la sala si sale mal (una quemadura, una silla rota…): segundos. */
const LEFTOVER = 45;
/** Ratas a la vista como mucho (si faltan más toques, entra otra al irse una). */
const MAX_RATS = 4;
const THIEF_SPEED = 9;
/**
 * El nocturno, entrando a hurtadillas por el patio hasta su sala; si el camino es largo para el
 * rato que dura, más deprisa (hasta `SNEAK_MAX`), para que llegue a la sala en la primera mitad.
 */
const SNEAK_SPEED = 26;
const SNEAK_MAX = 60;
/** Un incidente que empezó hace menos de esto (s de reloj) aún se ve llegar. */
const FRESH = 4;
/**
 * El ladrón que se escapa corre por la casa (sala a sala, por las escaleras y el recibidor)
 * hasta el patio: algo más deprisa que quien anda, pero que se le pueda seguir con la vista.
 */
const THIEF_RUN = { caught: 44, away: 50 };
/** Las ratas, como las de las salas rotas: más claras que la sala, para que se vean. */
const CRITTER: Tint = [0.62, 0.56, 0.6];
/** Lo menos que se alumbra a los demás (en las salas oscuras, si no, no se les ve). */
const LIFT: Tint = [0.58, 0.54, 0.56];

interface Actor {
  mat: ShaderMaterial;
  mesh: Mesh;
  /** Figura con su tira (n fotogramas y sus volteados) o algo que brilla solo (el fuego). */
  strip?: Strip;
  glow?: { w: number; h: number };
  /** Fotogramas en su textura (con los volteados); 1, si es un dibujo fijo. */
  cells: number;
  frame: number;
  x: number;
  /** Abajo del dibujo en el mundo 2D (los pies) y su profundidad. */
  bottom: number;
  z: number;
  dir: 1 | -1;
  /** Alto de más o de menos (las llamas cambian de alto). */
  stretch: number;
  critter?: boolean;
  /** Para los que se mueven: a dónde van, cuánto esperan y lo andado. */
  tx: number;
  wait: number;
  dist: number;
  /** Se va de la sala (espantada o al acabar): a qué velocidad, hasta `tx`, y ahí desaparece. */
  flee?: number;
  /** Lo que queda si sale mal (una quemadura, una silla rota): segundos que dura. */
  ttl?: number;
  /** Huyendo con el botín: se le caen monedas. */
  drops?: boolean;
  /** Entrando a hurtadillas: a qué velocidad (el nocturno, según lo que le queda de camino). */
  sneak?: number;
  /** Huyendo por la casa: los puntos que le quedan (con su planta y su profundidad). */
  route?: { x: number; y: number; level: number; z: number }[];
  /** Planta en la que está, si ha salido de la sala de su incidente. */
  level?: number;
  /** Huyendo, le espera el de guardia al final del camino (en el recibidor): allí cae. */
  blocked?: boolean;
  /** Ya ha avisado al de guardia de que llega. */
  warned?: boolean;
  /** La pelea con el de guardia al llegar al recibidor (`t`: segundos desde que empezó). */
  door?: {
    id: string;
    duel: Duel;
    t: number;
    /** Ya con la figura de pelear; dónde está el de guardia y el último golpe (y su tiempo). */
    on?: boolean;
    hero?: number;
    beat?: 'stab' | 'hurt';
    bt?: number;
  };
}

interface Show {
  key: string;
  /** El id del incidente en la partida (para saber cómo acabó). */
  id?: string;
  kind: IncidentKind;
  r: Rect;
  floor: number;
  /** Planta (para la luz de la sala). */
  level: number;
  actors: Actor[];
  timer: number;
  /** Otro reloj (la gotera alterna goteras; el recaudador, golpecitos y pausas). */
  beat: number;
  n: number;
  /** Las ratas: toques que faltan (cada toque espanta una). */
  taps?: number;
  /** Ya ha acabado: los que quedan se van de la sala. */
  gone?: boolean;
  /** Cuándo sale mal (día y segundo del reloj), para saber cómo acabó al irse. */
  day?: number;
  until?: number;
  /** El duelo con el ladrón: si le gana el héroe (si no, se escapa aunque no sea su hora). */
  duelWon?: boolean;
  /**
   * Peleando con quien ha llegado: dónde está el héroe, el último golpe (la cuchillada del
   * ladrón o el que encaja) y cuánto hace.
   */
  fight?: { hero: number; beat: 'stab' | 'hurt' | null; t: number };
  /** El ladrón nocturno: la rendija encendida de su farol tapado (sigue su mano). */
  lamp?: Actor;
  /**
   * Al empezar la pelea, el farol se le cae al suelo y se destapa: ahí se queda, encendido (alumbra
   * el duelo en la cámara a oscuras). Dónde cayó.
   */
  fallen?: { x: number; bottom: number; z: number; level: number };
  /**
   * Le han pillado: lo que hace (s) que acabó el duelo. El farol caído sigue encendido
   * `LAMP_LIT`, se apaga en `LAMP_FADE` y se va con una voluta de humo.
   */
  lampOut?: number;
}

/** El forcejeo: a qué distancia del héroe se pone el ladrón y lo que dura cada golpe (s). */
const DUEL_GAP = 15;
const DUEL_BEAT = 0.28;
/** El farol del ladrón pillado: lo que sigue encendido en el suelo y lo que tarda en apagarse (s). */
const LAMP_LIT = 1.2;
const LAMP_FADE = 1;
/** Lo encendido que está el farol (1, del todo; 0, apagado: le han pillado y se apaga). */
const lampK = (s: Show) =>
  s.lampOut === undefined ? 1 : 1 - Math.min(1, Math.max(0, (s.lampOut - LAMP_LIT) / LAMP_FADE));

const at = (x: number, y: number, depth: number) => new Vector3(x, GROUND - y, -depth);

export class IncidentArt {
  readonly group = new Group();
  private look: Look;
  private geo = new PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
  private shows = new Map<string, Show>();
  private seed = 11;
  /** Las tiras, hechas una vez. */
  private strips: Partial<Record<string, Strip>> = {};
  private blaze: PixelBuffer | null = null;
  private lanternGlow: PixelBuffer | null = null;
  emit?: Emit;
  /** El chillido de las ratas al espantarlas. */
  sound?: (name: SoundName, volume: number) => void;
  private out = 0;
  private L: RoomsLayout | null = null;
  /**
   * El ladrón que huye llega al recibidor y el de guardia le cierra el paso: dónde (x y planta),
   * para que el de guardia salga a por él.
   */
  onBlock?: (x: number, level: number, to: { x: number; floor: number }) => void;
  /** El nocturno ha llegado a su sala (id del incidente): ahí empieza su plazo (acción `thiefIn`). */
  onThiefIn?: (id: string) => void;

  constructor(
    shared: Shared,
    private tint: (x: number, floor: number) => { ambient: Tint; sun: number },
  ) {
    this.look = new Look(shared);
  }

  private rnd = () => {
    this.seed = (Math.imul(this.seed, 1103515245) + 12345) >>> 0;
    return (this.seed >>> 8) / 16777216;
  };

  /**
   * Los incidentes de ahora: los nuevos aparecen; los que han acabado se van de la sala (o se
   * deshacen en polvo); y a cada toque a las ratas, una sale corriendo.
   */
  set(
    L: RoomsLayout,
    b: Building,
    list: readonly SceneIncident[],
    clock?: { day: number; secs: number },
    ends: readonly IncidentEnd[] = [],
  ): void {
    this.L = L;
    const want = new Map<string, { inc: SceneIncident; r: Rect; floor: number; level: number }>();
    for (const inc of list) {
      const spot = L.rooms.find(({ room }) => room.id === inc.room);
      if (!spot || !b.rooms.some((r) => r.id === inc.room)) continue;
      const r = interior(spot.rect);
      // La clave lleva el sitio: si la sala se mueve, se vuelve a poner.
      const key = `${inc.kind}:${inc.room}:${r.x},${r.y},${r.w}`;
      want.set(key, { inc, r, floor: floorY(spot.room.floor), level: spot.room.floor });
    }
    // Los que siguen (aunque la sala se haya movido): esos no se deshacen en polvo.
    const still = new Set(list.map((i) => `${i.kind}:${i.room}`));
    for (const [key, s] of this.shows) {
      if (s.gone || want.has(key)) continue;
      this.shows.delete(key);
      if (still.has(key.split(':').slice(0, 2).join(':'))) {
        // Solo se ha movido la sala: se vuelve a poner en su sitio nuevo.
        this.dropShow(s);
        continue;
      }
      // Ha acabado: cómo, lo dice el núcleo (`ends`); si no se sabe, si el reloj ha llegado a su
      // hora (o ya es otro día), ha salido mal.
      const end = s.id ? ends.find((e) => e.id === s.id) : undefined;
      const failed = end
        ? end.how !== 'bien'
        : s.duelWon !== undefined
          ? !s.duelWon
          : !!clock &&
            s.until !== undefined &&
            (clock.day !== s.day || clock.secs >= s.until - 0.5);
      this.leave(s, failed, end?.how === 'puerta' || !!end?.door, end?.door);
      // (Pillado, ya no queda nadie, pero el farol aún se apaga en el suelo.)
      if (s.actors.length || s.lampOut !== undefined)
        this.shows.set(`${key}#fuera${this.out++}`, s);
    }
    for (const [key, w] of want) {
      const known = this.shows.get(key);
      if (!known) {
        const fresh = !!clock && w.inc.from !== undefined && clock.secs - w.inc.from < FRESH;
        // El rato que tiene para llegar (s de reloj): si aún entra, antes de que se le dé por
        // llegado (con margen); si ya cuenta su plazo, en la primera mitad.
        const left =
          !clock || !fresh
            ? 0
            : w.inc.entering && w.inc.from !== undefined
              ? (w.inc.from - clock.secs) * 0.6
              : ((w.inc.until ?? clock.secs + 60) - clock.secs) / 2;
        const s = this.build(key, w.inc.kind, w.r, w.floor, w.level, w.inc.taps, left);
        s.id = w.inc.id;
        s.day = clock?.day;
        s.until = w.inc.until;
        this.shows.set(key, s);
        continue;
      }
      // Un toque a las ratas: se espanta una.
      if (known.kind === 'ratas' && w.inc.taps !== undefined && known.taps !== undefined)
        for (let i = w.inc.taps; i < known.taps; i++) this.scare(known);
      known.taps = w.inc.taps;
      // Ya se le da por llegado (la escena va lenta) y aún anda: corre a su sala.
      const a0 = known.actors[0];
      if (known.kind === 'nocturno' && !w.inc.entering && a0?.route && !a0.flee)
        a0.sneak = SNEAK_MAX * 1.5;
      if (w.inc.duel) known.duelWon = w.inc.duel.won;
    }
  }

  /** Las peleas en el recibidor con el ladrón que se escapa (para que la escena las enseñe). */
  doorFights(): { id: string; duel: Duel; t: number; x: number; y: number; floor: number }[] {
    const out = [];
    for (const s of this.shows.values())
      for (const a of s.actors)
        if (a.door && !a.route?.length)
          out.push({
            id: a.door.id,
            duel: a.door.duel,
            t: a.door.t,
            x: a.x,
            y: a.bottom,
            floor: a.level ?? s.level,
          });
    return out;
  }

  /** La pelea del recibidor: dónde está el de guardia y, si toca, el golpe nuevo. */
  doorBeat(id: string, hero: number, beat?: 'stab' | 'hurt'): void {
    for (const s of this.shows.values())
      for (const a of s.actors) {
        const d = a.door;
        if (d?.id !== id) continue;
        d.hero = hero;
        if (!beat) continue;
        d.beat = beat;
        d.bt = 0;
        a.x += a.dir * (beat === 'stab' ? 3 : -2);
        if (beat === 'stab') this.sound?.('swing', 0.5);
      }
  }

  /** Cara a cara con el de guardia, meciéndose; con cada golpe, la cuchillada o el encaje. */
  private doorSway(a: Actor, d: NonNullable<Actor['door']>, dt: number): void {
    if (d.hero !== undefined) {
      a.dir = d.hero >= a.x ? 1 : -1;
      const want = d.hero - a.dir * (DUEL_GAP + Math.sin(d.t * 5.5) * 1.5);
      const step = 18 * dt;
      if (Math.abs(want - a.x) > step) a.x += Math.sign(want - a.x) * step;
    }
    const hit = d.beat && (d.bt ?? 0) < DUEL_BEAT ? d.beat : null;
    a.frame =
      hit === 'stab' ? THIEF_FIGHT.stab : hit === 'hurt' ? THIEF_FIGHT.hurt : THIEF_FIGHT.guard;
  }

  /** Cambia la figura del ladrón que huye (pelear o correr), sin perder su camino. */
  private refit(s: Show, a: Actor, fight: boolean): Actor {
    const night = s.kind === 'nocturno';
    const c = fight
      ? night
        ? this.restrip(s, a, 'nocturno-pelea', nightThiefFightStrip)
        : this.restrip(s, a, 'ladron-pelea', thiefFightStrip)
      : night
        ? this.restrip(s, a, 'nocturno', nightThiefStrip)
        : this.restrip(s, a, 'ladron', thiefStrip);
    c.route = a.route;
    c.level = a.level;
    c.flee = a.flee;
    c.drops = a.drops;
    c.blocked = a.blocked;
    c.warned = a.warned;
    c.door = a.door;
    c.bottom = a.bottom;
    return c;
  }

  /** Dónde está el ladrón de una sala (para la pelea con quien ha llegado), si lo hay. */
  thiefAt(room: string): { x: number; y: number; floor: number } | null {
    for (const s of this.shows.values()) {
      if (!isThief(s.kind) || s.gone || !s.key.includes(`:${room}:`)) continue;
      const a = s.actors[0];
      if (a) return { x: a.x, y: a.bottom, floor: a.level ?? s.level };
    }
    return null;
  }

  /**
   * El duelo con el ladrón (lo da la escena en cada fotograma): dónde está el héroe y, si toca,
   * el golpe nuevo (`stab`: el ladrón acuchilla; `hurt`: encaja uno). Deja de pasear, se pone
   * cara a cara y forcejea.
   */
  duel(room: string, hero: number, beat?: 'stab' | 'hurt'): void {
    for (const s of this.shows.values()) {
      if (!isThief(s.kind) || s.gone || !s.key.includes(`:${room}:`)) continue;
      const a0 = s.actors[0];
      if (!a0) return;
      if (!s.fight) {
        s.fight = { hero, beat: null, t: 0 };
        // Si aún entraba, ya está en su sala (le han salido al paso en la puerta).
        if (a0.route && !a0.flee) {
          a0.route = undefined;
          a0.level = undefined;
          a0.x = s.r.x + 20;
          a0.bottom = s.floor;
          a0.z = FRONT + 2;
        }
        if (s.kind === 'nocturno') this.restrip(s, a0, 'nocturno-pelea', nightThiefFightStrip);
        else this.restrip(s, a0, 'ladron-pelea', thiefFightStrip);
      }
      s.fight.hero = hero;
      const a = s.actors[0]!;
      if (!beat) return;
      s.fight.beat = beat;
      s.fight.t = 0;
      // La cuchillada se echa encima; el golpe que encaja le hace recular.
      a.x += a.dir * (beat === 'stab' ? 3 : -2);
      if (beat === 'stab') this.sound?.('swing', 0.5);
      return;
    }
  }

  /** Cambia la figura de alguien por otra tira (el ladrón, de pasear a pelear y al revés). */
  private restrip(s: Show, a: Actor, name: string, make: () => Strip): Actor {
    const c = this.figure(this.strip(name, make), a.x, a.bottom, a.z);
    c.dir = a.dir;
    c.tx = a.tx;
    c.wait = a.wait;
    c.dist = a.dist;
    this.drop(a);
    s.actors[s.actors.indexOf(a)] = c;
    return c;
  }

  /**
   * El farol de cada ladrón nocturno (se mueve con él, también por el patio): dónde está, en qué
   * planta y si se le ha caído al pelear (destapado en el suelo: alumbra más).
   */
  lanterns(): { x: number; y: number; floor: number; fallen: boolean; power: number }[] {
    const out = [];
    for (const s of this.shows.values()) {
      const l = s.lamp;
      if (!l?.mesh.visible) continue;
      // El caído alumbra desde algo más arriba (la llama destapada, hacia los que pelean).
      const y = s.fallen ? l.bottom - 10 : l.bottom - 2;
      out.push({ x: l.x, y, floor: l.level ?? s.level, fallen: !!s.fallen, power: lampK(s) });
    }
    return out;
  }

  /**
   * Pone la rendija del farol en la mano de delante del nocturno. Al pelear se le cae: se queda en
   * el suelo, entre él y quien le planta cara (un poco al fondo), encendido: los alumbra a los dos.
   * Si se escapa, lo recoge al salir corriendo (vuelve a su mano, tapado); si le pillan, se apaga
   * en el suelo (`lampOut`).
   */
  private hold(s: Show, t: number): void {
    const l = s.lamp;
    if (!l) return;
    const a = s.actors[0];
    if (s.fight && a && !s.fallen)
      s.fallen = { x: a.x + a.dir * 5, bottom: a.bottom, z: a.z + 3, level: a.level ?? s.level };
    if (s.fallen) {
      l.mesh.visible = true;
      l.x = s.fallen.x;
      l.bottom = s.fallen.bottom - 0.5;
      l.z = s.fallen.z;
      l.level = s.fallen.level;
      l.frame = Math.floor(t * 6) % LANTERN_F;
      l.mat.uniforms.uFade!.value = lampK(s);
      this.place(l, s);
      return;
    }
    l.mesh.visible = !!a?.strip && a.strip.n === 2;
    if (!a || !l.mesh.visible) return;
    const k = scaleAt(a.z);
    l.x = a.x + (a.dir * 5) / k;
    l.bottom = a.bottom - 1.5 / k;
    l.z = a.z - 0.5;
    l.level = a.level;
    l.frame = Math.floor(t * 6) % LANTERN_F;
    this.place(l, s);
  }

  /** Quita del todo un incidente de la escena (sus figuras y la luz del farol). */
  private dropShow(s: Show): void {
    for (const a of s.actors) this.drop(a);
    s.actors.length = 0;
    if (s.lamp) this.drop(s.lamp);
    s.lamp = undefined;
  }

  /** Las luces de los incidentes (el fuego alumbra su cocina). */
  lights(): IncidentLight[] {
    const out: IncidentLight[] = [];
    for (const s of this.shows.values()) {
      if (s.kind !== 'fuego') continue;
      const a = s.actors[0]!;
      out.push({
        x: a.x,
        y: a.bottom - 14,
        z: a.z,
        r: 120,
        color: FIRE,
        power: 1.5,
        flicker: 0.4,
        rect: s.r,
      });
    }
    return out;
  }

  update(dt: number, t: number): void {
    for (const [key, s] of this.shows) {
      s.timer -= dt;
      s.beat -= dt;
      if (s.lampOut !== undefined) s.lampOut += dt;
      this.runOff(s, dt);
      if (!s.gone) this.step(s, dt, t);
      else if (!s.actors.length && (s.lampOut === undefined || lampK(s) <= 0)) {
        // El farol que se apaga en el suelo (le han pillado) se va con una voluta de humo.
        const l = s.lamp;
        if (l && s.lampOut !== undefined)
          for (let i = 0; i < 3; i++) this.emit?.('smoke', l.x + (i - 1) * 1.5, l.bottom - 3, l.z);
        this.dropShow(s);
        this.shows.delete(key);
        continue;
      }
      for (const a of s.actors) this.place(a, s);
      this.hold(s, t);
    }
  }

  clear(): void {
    for (const s of this.shows.values()) this.dropShow(s);
    this.shows.clear();
  }

  dispose(): void {
    this.clear();
    this.group.clear();
    this.look.dispose();
    this.geo.dispose();
  }

  // ---------- Por dentro ----------

  private strip(name: string, make: () => Strip): Strip {
    return (this.strips[name] ??= make());
  }

  private figure(s: Strip, x: number, bottom: number, z: number, cells = s.n * 2): Actor {
    const mat = this.look.surface(s.img, [at(0, 0, 0), at(1, 0, 0), at(1, -1, 0), at(0, -1, 0)], {
      ambient: [0.5, 0.46, 0.5],
      sun: 0,
      wrap: 0.6,
      dither: 0.03,
      halo: 0.3,
      frames: cells,
    });
    return this.actor(mat, { strip: s, cells }, x, bottom, z);
  }

  /** Algo fijo de un solo dibujo (el taburete, el cubo, la mancha del techo). */
  private still(img: PixelBuffer, x: number, bottom: number, z: number): Actor {
    return this.figure({ img, w: img.w, h: img.h, n: 1 }, x, bottom, z, 1);
  }

  private flame(x: number, bottom: number, z: number, size: number): Actor {
    this.blaze ??= blazeStrip();
    const mat = this.look.glow(this.blaze, BLAZE_F);
    const glow = { w: BLAZE_W * size, h: BLAZE_H * size };
    return this.actor(mat, { glow, cells: BLAZE_F }, x, bottom, z);
  }

  private actor(
    mat: ShaderMaterial,
    o: Pick<Actor, 'strip' | 'glow' | 'cells'>,
    x: number,
    bottom: number,
    z: number,
  ): Actor {
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = -1;
    mat.polygonOffsetUnits = -4;
    const m = mesh(this.geo, mat);
    this.group.add(m);
    return {
      mat,
      mesh: m,
      ...o,
      frame: 0,
      x,
      bottom,
      z,
      dir: 1,
      stretch: 1,
      tx: x,
      wait: 0,
      dist: 0,
    };
  }

  private drop(a: Actor): void {
    this.group.remove(a.mesh);
    a.mat.dispose();
  }

  private poof(a: Actor): void {
    const k = scaleAt(a.z);
    const w = (a.strip?.w ?? a.glow!.w) / k;
    const h = (a.strip?.h ?? a.glow!.h) / k;
    const kind: PKind = a.glow ? 'steam' : 'puff';
    for (let i = 0; i < 5; i++)
      this.emit?.(kind, a.x + (this.rnd() - 0.5) * w, a.bottom - this.rnd() * h, a.z);
  }

  /** Una rata más, por un lado de la sala o en cualquier sitio. */
  private rat(s: Show, edge: boolean): Actor {
    const { r } = s;
    const left = this.rnd() < 0.5;
    const x = edge ? (left ? r.x + 4 : r.x + r.w - 4) : r.x + 12 + this.rnd() * (r.w - 24);
    const z = FRONT - 3 + Math.floor(this.rnd() * 4) * 6;
    const a = this.figure(this.strip('rata', ratStrip), x, s.floor, z);
    a.critter = true;
    a.tx = edge ? r.x + 20 + this.rnd() * (r.w - 40) : x;
    a.wait = edge ? 0 : this.rnd() * 1.5;
    return a;
  }

  /** Hacia la pared más cercana de su sala (para irse). */
  private exit(s: Show, a: Actor, speed: number): void {
    a.tx = a.x - s.r.x < s.r.x + s.r.w - a.x ? s.r.x + 2 : s.r.x + s.r.w - 2;
    a.flee = speed;
    a.wait = 0;
  }

  /**
   * Por dónde se escapa alguien de la casa: el camino de la gente (puertas, escaleras peldaño a
   * peldaño y el recibidor) hasta el patio y un poco más allá, por el camino.
   */
  private escape(s: Show, a: Actor, speed: number, block = false): boolean {
    // Desde donde esté (el nocturno puede no haber llegado aún a su sala).
    const from = a.level ?? s.level;
    const path = this.L ? route(this.L, { x: a.x, floor: from }, outside()) : null;
    if (!path) return false;
    const pts: NonNullable<Actor['route']> = [];
    let f = from;
    for (const q of path) {
      if (q.floor !== f) {
        // Un tramo: del pie al final, a la profundidad de quien sube.
        const up = q.floor > f;
        const lower = Math.min(f, q.floor);
        const sx = q.x - STAIR_W / 2;
        const p0 = stepAt(sx, lower, up ? 0 : STEPS);
        const p1 = stepAt(sx, lower, up ? STEPS : 0);
        pts.push({ x: p0.x, y: floorY(f), level: f, z: CLIMB_Z });
        pts.push({ x: p1.x, y: floorY(q.floor), level: q.floor, z: CLIMB_Z });
        f = q.floor;
      } else pts.push({ x: q.x, y: floorY(f), level: f, z: a.z });
    }
    const end = pts.at(-1)!;
    pts.push({ ...end, x: end.x - 60 });
    // El de guardia le espera en el recibidor: el camino acaba en medio de la sala.
    const hall = block ? this.L?.rooms.find((x) => x.room.type === 'recibidor') : undefined;
    if (hall) {
      // El primer tramo que cruza el medio del recibidor (en su planta): ahí se para.
      const cx = hall.rect.x + hall.rect.w / 2;
      let prev = { x: a.x, level: from };
      for (let i = 0; i < pts.length; i++) {
        const q = pts[i]!;
        const lo = Math.min(prev.x, q.x);
        const hi = Math.max(prev.x, q.x);
        if (q.level === hall.room.floor && prev.level === q.level && lo <= cx && cx <= hi) {
          pts.splice(i, pts.length - i, { ...q, x: cx, z: a.z });
          a.blocked = true;
          break;
        }
        prev = q;
      }
    }
    a.route = pts;
    a.flee = speed;
    a.wait = 0;
    return true;
  }

  /**
   * El camino de la gente entre dos sitios, en puntos (con los tramos de escalera peldaño a
   * peldaño, a la profundidad de quien sube).
   */
  private walkway(
    from: { x: number; floor: number },
    to: { x: number; floor: number },
    z: number,
  ): NonNullable<Actor['route']> | null {
    const path = this.L ? route(this.L, from, to) : null;
    if (!path) return null;
    const pts: NonNullable<Actor['route']> = [];
    let f = from.floor;
    for (const q of path) {
      if (q.floor !== f) {
        const up = q.floor > f;
        const lower = Math.min(f, q.floor);
        const sx = q.x - STAIR_W / 2;
        const p0 = stepAt(sx, lower, up ? 0 : STEPS);
        const p1 = stepAt(sx, lower, up ? STEPS : 0);
        pts.push({ x: p0.x, y: floorY(f), level: f, z: CLIMB_Z });
        pts.push({ x: p1.x, y: floorY(q.floor), level: q.floor, z: CLIMB_Z });
        f = q.floor;
      } else pts.push({ x: q.x, y: floorY(f), level: f, z });
    }
    return pts;
  }

  /**
   * El nocturno entra: del camino (fuera, en el patio) a su sala. Por el patio, por delante de las
   * matas (`YARD_FRONT`), hasta la puerta.
   */
  private sneakIn(s: Show, a: Actor, secs: number): void {
    const start = outside();
    const pts = this.walkway(start, { x: a.x, floor: s.level }, a.z);
    if (!pts || !this.L) return;
    const left = this.L.left;
    for (const q of pts) if (q.x < left - 4) q.z = YARD_FRONT;
    a.x = start.x - 40;
    a.bottom = floorY(0);
    a.level = 0;
    a.z = YARD_FRONT;
    a.route = [{ x: start.x, y: floorY(0), level: 0, z: a.z }, ...pts];
    let len = 0;
    let p = { x: a.x, y: a.bottom };
    for (const q of a.route) {
      len += Math.hypot(q.x - p.x, q.y - p.y);
      p = q;
    }
    a.sneak = Math.min(SNEAK_MAX, Math.max(SNEAK_SPEED, len / Math.max(1, secs)));
  }

  /** Le pillan: estrellas de la pelea y el botín que vuelve (monedas que saltan). */
  private caught(a: Actor): void {
    for (let i = 0; i < 5; i++)
      this.emit?.('star', a.x + (this.rnd() - 0.5) * 14, a.bottom - 18 - this.rnd() * 8, a.z);
    for (let i = 0; i < 6; i++) this.emit?.('coin', a.x, a.bottom - 14, a.z);
    this.sound?.('coin', 0.5);
  }

  /** Un toque a las ratas: una sale corriendo, con su chillido y una nube de polvo. */
  private scare(s: Show): void {
    const a = s.actors.find((x) => !x.flee);
    if (!a) return;
    this.exit(s, a, RAT_SPEED * 3);
    this.poof(a);
    this.sound?.('squeak', 0.5);
  }

  /**
   * Al acabar. Si sale bien: los que andan se van por la pared más cercana, lo demás en polvo (el
   * fuego, en vapor) y una chispa de premio. Si sale mal, cada uno a su manera: humo negro y una
   * quemadura, las ratas con un pan, una silla rota, el ladrón corriendo con el saco, el
   * recaudador enfadado, un charco grande o la jarra del noble volcada.
   */
  private leave(s: Show, failed: boolean, blocked = false, door?: Duel): void {
    s.gone = true;
    s.n = 0;
    const speeds: Partial<Record<IncidentKind, number>> = failed
      ? {
          ratas: RAT_SPEED * 2,
          ladron: THIEF_RUN.away,
          nocturno: THIEF_RUN.away,
          recaudador: 26,
          noble: 20,
        }
      : {
          ratas: RAT_SPEED * 3,
          ladron: THIEF_RUN.caught,
          nocturno: THIEF_RUN.caught,
          recaudador: 16,
          noble: 12,
        };
    const speed = speeds[s.kind];
    const { r, floor } = s;
    const mid = r.x + r.w / 2;
    // Si estaba peleando, vuelve a la figura de correr con el saco.
    if (s.fight && s.actors[0])
      if (s.kind === 'nocturno') this.restrip(s, s.actors[0], 'nocturno', nightThiefStrip);
      else this.restrip(s, s.actors[0], 'ladron', thiefStrip);
    s.fight = undefined;
    // El farol caído: si se escapa, se lo lleva (lo recoge al salir corriendo); si le pillan, se
    // queda en el suelo y se apaga.
    if (s.lamp && s.fallen) {
      if (failed) s.fallen = undefined;
      else s.lampOut = 0;
    }
    const first = s.actors[0];
    if (s.kind === 'ratas') this.sound?.('squeak', 0.4);
    if (!failed) {
      // La chispa de premio, encima de la sala.
      for (let i = 0; i < 3; i++) this.emit?.('star', mid - 10 + i * 10, r.y + r.h * 0.45, MID);
      if (s.kind === 'recaudador' && first)
        this.emit?.('coin', first.x, first.bottom - 26, first.z);
    }
    for (const a of [...s.actors]) {
      // Al ladrón vencido en la cámara se le pilla allí mismo: cae, no sale corriendo.
      if (isThief(s.kind) && !failed) {
        this.poof(a);
        this.caught(a);
        this.drop(a);
        s.actors.splice(s.actors.indexOf(a), 1);
        continue;
      }
      if (speed) {
        // El ladrón no se esfuma en la puerta: sale de la casa corriendo (o hasta el recibidor,
        // si le espera el de guardia).
        if (!(isThief(s.kind) && this.escape(s, a, speed, blocked))) this.exit(s, a, speed);
        else if (door && a.blocked) a.door = { id: s.id ?? s.key, duel: door, t: 0 };
        continue;
      }
      // El fuego que sale mal no se apaga con vapor: se ahoga en humo negro.
      if (!(failed && a.glow)) this.poof(a);
      // Si sale mal, el taburete de la pelea se queda en el suelo un rato.
      if (failed && s.kind === 'pelea' && a.cells === 1) {
        a.ttl = LEFTOVER;
        continue;
      }
      this.drop(a);
      s.actors.splice(s.actors.indexOf(a), 1);
    }
    if (!failed) return;
    const keep = (img: PixelBuffer, x: number, z: number) => {
      const a = this.still(img, x, floor, z);
      a.ttl = LEFTOVER;
      s.actors.push(a);
    };
    switch (s.kind) {
      case 'fuego': {
        const x = r.x + HEARTH_X;
        for (let i = 0; i < 24; i++)
          this.emit?.('smoke', x + (this.rnd() - 0.5) * 30, floor - this.rnd() * 30, SOLID - 4, {
            max: 3 + this.rnd() * 3,
          });
        for (let i = 0; i < 6; i++)
          this.emit?.('chimney', x + (this.rnd() - 0.5) * 20, floor - 20 - this.rnd() * 10, SOLID);
        keep(scorch(), x + 14, FRONT + 8);
        break;
      }
      case 'ratas':
        // Cada rata, cambiada por una con un pan en la boca, que se va con él.
        for (const a of [...s.actors]) {
          const c = this.figure(this.strip('rata-pan', ratBreadStrip), a.x, a.bottom, a.z);
          c.critter = true;
          c.dir = a.dir;
          c.tx = a.tx;
          c.flee = a.flee;
          this.drop(a);
          s.actors[s.actors.indexOf(a)] = c;
        }
        break;
      case 'pelea':
        for (let i = 0; i < 8; i++)
          this.emit?.('puff', mid + (this.rnd() - 0.5) * 30, floor - 6, FRONT);
        keep(brokenChair(), mid - 14, FRONT + 1);
        break;
      case 'ladron':
      case 'nocturno':
        if (first) first.drops = true;
        break;
      case 'recaudador':
        if (first) {
          const k = scaleAt(first.z);
          const top = first.bottom - first.strip!.h / k - 4;
          this.emit?.('bark', first.x - 4, top, first.z);
          this.emit?.('bark', first.x + 3, top - 3, first.z);
        }
        break;
      case 'gotera':
        keep(bigPuddle(), r.x + r.w * 0.62 + 6, MID);
        break;
      case 'noble':
        if (first) keep(spilledMug(), first.x + 6, FRONT - 2);
        break;
    }
  }

  /** Los que se van: corren hasta la pared y ahí desaparecen. */
  private runOff(s: Show, dt: number): void {
    for (const a of [...s.actors]) {
      if (a.ttl !== undefined) {
        a.ttl -= dt;
        if (a.ttl > 0) continue;
        this.poof(a);
        this.drop(a);
        s.actors.splice(s.actors.indexOf(a), 1);
        continue;
      }
      if (!a.flee) continue;
      // El ladrón que se escapa va perdiendo monedas.
      if (a.drops && this.rnd() < dt * 5) this.emit?.('coin', a.x - a.dir * 5, a.bottom - 12, a.z);
      if (a.route) {
        // Ya ve al de guardia: este sale a su encuentro.
        if (a.blocked && !a.warned && a.route.length === 1) {
          a.warned = true;
          const q = a.route[0]!;
          this.onBlock?.(q.x, q.level, { x: q.x + 10, floor: q.level });
        }
        if (this.follow(a, a.flee * dt)) continue;
        // En el recibidor: pelea con el de guardia (la escena enseña los golpes); si pierde el
        // de guardia, sigue corriendo hacia la calle.
        if (a.door) {
          const d = a.door;
          // Se pone en guardia (la figura de pelear, como en su sala).
          if (!d.on) {
            d.on = true;
            this.refit(s, a, true);
            continue;
          }
          d.t += dt;
          d.bt = (d.bt ?? 0) + dt;
          if (d.t < d.duel.end) {
            this.doorSway(a, d, dt);
            continue;
          }
          if (!d.duel.won) {
            // Ha ganado él: vuelve a la figura de correr con el saco y sigue hacia la calle.
            const c = this.refit(s, a, false);
            c.door = undefined;
            c.blocked = false;
            if (!this.escape(s, c, c.flee!)) this.exit(s, c, c.flee!);
            continue;
          }
        }
        this.poof(a);
        if (a.blocked) this.caught(a);
        this.drop(a);
        s.actors.splice(s.actors.indexOf(a), 1);
        continue;
      }
      const left = a.tx - a.x;
      const step = a.flee * dt;
      if (Math.abs(left) > step) {
        a.x += Math.sign(left) * step;
        a.dist += step;
        a.dir = left > 0 ? 1 : -1;
        const n = a.strip?.n ?? 1;
        a.frame = n > 1 ? Math.floor(a.dist / 3) % n : 0;
        continue;
      }
      this.drop(a);
      s.actors.splice(s.actors.indexOf(a), 1);
    }
  }

  /** Avanza `step` por su camino; false si ya ha llegado al final. */
  private follow(a: Actor, step: number): boolean {
    const r = a.route!;
    a.dist += step;
    while (step > 0 && r.length) {
      const q = r[0]!;
      const dx = q.x - a.x;
      const dy = q.y - a.bottom;
      const d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 0.01) a.dir = dx > 0 ? 1 : -1;
      if (d <= step) {
        a.x = q.x;
        a.bottom = q.y;
        a.z = q.z;
        a.level = q.level;
        r.shift();
        step -= d;
        continue;
      }
      const k = step / d;
      a.x += dx * k;
      a.bottom += dy * k;
      a.z += (q.z - a.z) * k;
      step = 0;
    }
    const n = a.strip?.n ?? 1;
    a.frame = n > 1 ? Math.floor(a.dist / 3) % n : 0;
    return r.length > 0;
  }

  /** Quien huye por la casa cerca de una puerta (su x), para que la escena la abra. */
  near(x: number, floor: number, r: number): number | null {
    for (const s of this.shows.values())
      for (const a of s.actors)
        if (a.route && (a.level ?? s.level) === floor && Math.abs(a.x - x) < r) return a.x;
    return null;
  }

  /** Lo que se pone en la sala para cada incidente. */
  private build(
    key: string,
    kind: IncidentKind,
    r: Rect,
    floor: number,
    level: number,
    taps?: number,
    /** Recién llegado (s que le quedan, si se le ve entrar; si no, 0). */
    fresh = 0,
  ): Show {
    const s: Show = { key, kind, r, floor, level, actors: [], timer: 0, beat: 0, n: 0, taps };
    const mid = r.x + r.w / 2;
    const A = s.actors;
    switch (kind) {
      case 'ratas':
        for (let i = 0; i < Math.min(MAX_RATS, taps ?? MAX_RATS); i++) A.push(this.rat(s, false));
        break;
      case 'fuego': {
        const x = r.x + HEARTH_X;
        A.push(this.flame(x, floor - 2, SOLID - 4, 1.1));
        A.push(this.flame(x + 20, floor, FRONT + 8, 0.6));
        break;
      }
      case 'gotera': {
        const x = r.x + r.w * 0.62;
        const p = this.strip('charco', puddleStrip);
        A.push(this.figure(p, x, floor, MID));
        A.push(this.still(bucket(), x + 26, floor, MID - 2));
        A.push(this.still(dampStain(), x, r.y + 4, MID));
        A.push(this.still(dampStain(), x + 26, r.y + 4, MID - 2));
        break;
      }
      case 'pelea':
        A.push(this.figure(this.strip('pelea', brawlStrip), mid, floor, FRONT - 2));
        A.push(this.still(toppledStool(), mid + 30, floor, FRONT));
        break;
      case 'ladron': {
        const a = this.figure(this.strip('ladron', thiefStrip), r.x + 20, floor, FRONT + 2);
        a.tx = r.x + r.w - 20;
        A.push(a);
        break;
      }
      case 'nocturno': {
        const a = this.figure(this.strip('nocturno', nightThiefStrip), r.x + 20, floor, FRONT + 2);
        a.tx = r.x + r.w - 20;
        // Recién llegado: entra desde el camino, por el patio y la puerta, hasta su sala.
        if (fresh > 0) this.sneakIn(s, a, fresh);
        A.push(a);
        this.lanternGlow ??= lanternGlowStrip();
        s.lamp = this.actor(
          this.look.glow(this.lanternGlow, LANTERN_F),
          { glow: { w: LANTERN_W, h: 4 }, cells: LANTERN_F },
          a.x,
          a.bottom,
          a.z,
        );
        break;
      }
      case 'recaudador':
        A.push(
          this.figure(this.strip('recaudador', taxmanStrip), r.x + r.w * 0.3, floor, FRONT + 4),
        );
        break;
      case 'noble': {
        const a = this.figure(
          this.strip('noble', nobleStrip),
          r.x + BAR_X + NOBLE_DX,
          floor,
          FRONT - 1,
        );
        a.frame = NOBLE_F.up;
        A.push(a);
        break;
      }
    }
    return s;
  }

  /** Cada incidente, a lo suyo. */
  private step(s: Show, dt: number, t: number): void {
    const A = s.actors;
    const emit = this.emit;
    switch (s.kind) {
      case 'ratas':
        // Corren de un sitio a otro de la sala, se paran a husmear y vuelven a correr.
        for (const a of A) {
          if (a.flee) continue;
          if (a.wait > 0) {
            a.wait -= dt;
            continue;
          }
          const left = a.tx - a.x;
          const step = RAT_SPEED * dt;
          if (Math.abs(left) <= step) {
            a.x = a.tx;
            a.tx = s.r.x + 10 + this.rnd() * (s.r.w - 20);
            a.wait = this.rnd() < 0.5 ? 0.3 + this.rnd() * 1.2 : 0;
          } else {
            a.x += Math.sign(left) * step;
            a.dist += step;
            a.dir = left > 0 ? 1 : -1;
          }
          a.frame = a.wait > 0 ? 0 : Math.floor(a.dist / 3) % 2;
        }
        // Si quedan más toques que ratas a la vista, entra otra corriendo.
        if (s.timer <= 0 && A.filter((a) => !a.flee).length < Math.min(MAX_RATS, s.taps ?? 0)) {
          s.timer = 0.8;
          A.push(this.rat(s, true));
        }
        break;
      case 'fuego': {
        const tick = Math.floor(t * 9);
        A.forEach((a, i) => {
          a.frame = (tick + i * 3) % BLAZE_F;
          a.stretch = 0.85 + 0.3 * Math.abs(Math.sin(t * 7 + i * 2));
        });
        if (s.timer > 0) break;
        s.timer = 0.07;
        // Humo espeso que sube, ascuas y alguna chispa.
        const a = A[s.n++ % A.length]!;
        const k = scaleAt(a.z);
        const top = a.bottom - (a.glow!.h * a.stretch) / k;
        emit?.('smoke', a.x + (this.rnd() - 0.5) * 8, top, a.z, { max: 3 + this.rnd() * 2 });
        if (this.rnd() < 0.6) emit?.('ember', a.x + (this.rnd() - 0.5) * 12, top + 6, a.z);
        if (this.rnd() < 0.15) emit?.('spark', a.x, top + 4, a.z);
        if (s.n % 5 === 0) emit?.('chimney', a.x + (this.rnd() - 0.5) * 6, top, a.z);
        break;
      }
      case 'gotera': {
        const puddle = A[0]!;
        if (s.beat <= 0) puddle.frame = 0;
        if (s.timer > 0) break;
        // Una gota de cada mancha, por turnos: al charco y al cubo.
        s.timer = 0.6 + this.rnd() * 0.5;
        const into = s.n++ % 2;
        const x = A[into ? 1 : 0]!.x;
        const land = into
          ? A[1]!.bottom - A[1]!.strip!.h / scaleAt(A[1]!.z) + 1
          : puddle.bottom - 1;
        emit?.('drip', x, s.r.y + 8, A[into ? 3 : 2]!.z, { vy: 0, vx: 0, land, max: 3 });
        if (!into) {
          puddle.frame = 1;
          s.beat = 0.9;
        }
        break;
      }
      case 'pelea': {
        const cloud = A[0]!;
        // La nube va y viene por la sala, temblando, y cambia de forma a cada golpe.
        const base = s.r.x + s.r.w / 2;
        cloud.x = base + Math.sin(t * 0.8) * 16 + (this.rnd() - 0.5) * 2;
        if (s.beat <= 0) {
          s.beat = 0.1 + this.rnd() * 0.12;
          cloud.frame = (cloud.frame + 1 + Math.floor(this.rnd() * (BRAWL_F - 1))) % BRAWL_F;
          cloud.dir = this.rnd() < 0.5 ? 1 : -1;
        }
        if (s.timer > 0) break;
        s.timer = 0.18;
        const k = scaleAt(cloud.z);
        const top = cloud.bottom - cloud.strip!.h / k;
        const w = cloud.strip!.w / k;
        if (this.rnd() < 0.6) emit?.('star', cloud.x + (this.rnd() - 0.5) * w, top + 2, cloud.z);
        emit?.('puff', cloud.x + (this.rnd() - 0.5) * w, cloud.bottom - 4, cloud.z);
        break;
      }
      case 'ladron':
      case 'nocturno': {
        const a = A[0]!;
        const f = s.fight;
        // Aún entrando: a hurtadillas por su camino; al llegar, ya en su sala.
        if (a.route && !a.flee) {
          if (!this.follow(a, (a.sneak ?? SNEAK_SPEED) * dt)) {
            a.route = undefined;
            a.level = undefined;
            a.z = FRONT + 2;
            if (s.id) this.onThiefIn?.(s.id);
          }
          break;
        }
        if (f) {
          // Forcejeando: cara a cara con el héroe, a su distancia, meciéndose adelante y atrás;
          // con cada golpe, la cuchillada o el gesto de encajarlo.
          f.t += dt;
          a.dir = f.hero >= a.x ? 1 : -1;
          const sway = Math.sin(t * 5.5) * 1.5;
          const want = f.hero - a.dir * (DUEL_GAP + sway);
          const step = 18 * dt;
          if (Math.abs(want - a.x) > step) a.x += Math.sign(want - a.x) * step;
          const hit = f.beat && f.t < DUEL_BEAT ? f.beat : null;
          a.frame =
            hit === 'stab'
              ? THIEF_FIGHT.stab
              : hit === 'hurt'
                ? THIEF_FIGHT.hurt
                : THIEF_FIGHT.guard;
          break;
        }
        // De puntillas de un lado a otro; al llegar, se para, mira atrás y se le cae una moneda.
        if (a.wait > 0) {
          a.wait -= dt;
          if (a.wait < 0.8) a.dir = a.tx > a.x ? 1 : -1;
          break;
        }
        const left = a.tx - a.x;
        const step = THIEF_SPEED * dt;
        if (Math.abs(left) <= step) {
          a.x = a.tx;
          a.tx = a.x < s.r.x + s.r.w / 2 ? s.r.x + s.r.w - 20 : s.r.x + 20;
          a.wait = 1.6;
          a.dir = a.dir === 1 ? -1 : 1;
          emit?.('coin', a.x - a.dir * 4, a.bottom - 14, a.z);
        } else {
          a.x += Math.sign(left) * step;
          a.dist += step;
          a.dir = left > 0 ? 1 : -1;
        }
        a.frame = a.wait > 0 ? 0 : Math.floor(a.dist / 4) % 2;
        break;
      }
      case 'recaudador': {
        // Golpecitos con el pie, una pausa; y a ratos, un «¡!» de impaciencia.
        const a = A[0]!;
        if (s.beat <= 0) s.beat = 3;
        a.frame = s.beat > 1.2 ? Math.floor(t * 3.5) % 2 : 0;
        a.dir = s.beat > 2.6 ? -1 : 1;
        if (s.timer > 0) break;
        s.timer = 4 + this.rnd() * 2;
        const k = scaleAt(a.z);
        emit?.('bark', a.x - 1, a.bottom - a.strip!.h / k - 4, a.z);
        break;
      }
      case 'noble': {
        // Se tambalea de un lado a otro y canta (mal).
        const a = A[0]!;
        const sway = Math.sin(t * 2.2);
        a.frame = sway < -0.5 ? NOBLE_F.left : sway > 0.5 ? NOBLE_F.right : NOBLE_F.up;
        a.x = s.r.x + BAR_X + NOBLE_DX + Math.sin(t * 0.6) * 6;
        if (s.timer > 0) break;
        s.timer = 1.4 + this.rnd();
        const k = scaleAt(a.z);
        emit?.('note', a.x + 2, a.bottom - a.strip!.h / k, a.z);
        break;
      }
    }
  }

  private place(a: Actor, s: Show): void {
    const k = scaleAt(a.z);
    const fw = a.strip?.w ?? a.glow!.w;
    const fh = a.strip?.h ?? a.glow!.h;
    const w = fw / k;
    const h = (fh * a.stretch) / k;
    const origin = at(a.x - w / 2, a.bottom, a.z);
    a.mesh.position.copy(origin);
    a.mesh.scale.set(w, h, 1);
    const u = a.mat.uniforms;
    if (a.glow) {
      u.uUvOffset!.value.set(a.frame / a.cells, 0);
      return;
    }
    // Mirando a la izquierda, los fotogramas volteados (los fijos no se voltean).
    const cell = a.cells > 1 && a.dir < 0 ? a.frame + a.strip!.n : a.frame;
    u.uUvOffset!.value.set(cell / a.cells, 0);
    u.uOrigin!.value.copy(origin);
    u.uAxisU!.value.set(w, 0, 0);
    u.uAxisV!.value.set(0, h, 0);
    // La luz de su sala, algo más clara (en las salas oscuras no se les veía).
    const room = this.tint(a.x, a.level ?? s.level);
    const amb = a.critter ? CRITTER : room.ambient.map((c, i) => Math.max(c, LIFT[i]!));
    u.uAmbient!.value.set(amb[0]!, amb[1]!, amb[2]!);
    u.uSun!.value = room.sun;
  }
}
