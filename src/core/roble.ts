/**
 * El Roble, la sala del árbol (ver `docs/sala-arbol.md`): investiga los nodos del árbol de cada
 * clase para toda la clase (`arbol.investigado`). Es una sala del edificio (`roble` en
 * `data/rooms.ts`) con su solar propio a la derecha del todo (`lotes` en `rooms.ts`): con Beta se
 * pone sola, en ruinas (`ponRoble`), y se arregla y se mejora en obras como las demás, pero solo
 * tras la deuda. Cada nivel arregla una planta más y abre umbrales más altos del árbol.
 *
 * Una sola investigación a la vez, con cola: se paga al ponerla y avanza en la jornada (también
 * con el juego cerrado), al ritmo del cronista. Sin cronista no avanza. Todo va con Beta: sin
 * Beta no se puede tocar ni avanza, pero lo hecho se queda.
 */
import {
  ROBLE_AYUDA,
  ROBLE_COL,
  ROBLE_COLA,
  ROBLE_DEVUELVE,
  ROBLE_H,
  ROBLE_MAESTRIA,
  ROBLE_MANA,
  ROBLE_PLANTA,
  ROBLE_PRECIO,
  ROBLE_TOPE,
  ROBLE_W,
} from './balance';
import { investiga, investigable, nodo, type ArbolState, type Nodo } from './arboles';
import { RESPUESTAS } from './clases';
import { hasMats, spendMats, type Mats } from './materials';
import type { Building, DawnEvent, GameState, Room, Sex } from './model';
import { isBeta } from './motor/beta';
import type { ClassId } from './party';
import { active } from './rooms';
import { workedIn } from './workers';
import { msg, t, type Msg } from '../textos';

/** El cronista: llega con una historia («Rescatar al cronista»); es único y no cobra sueldo. */
export interface Cronista {
  name: string;
  sex: Sex;
  seed: string;
  /** Maña, de 1 a 10. */
  skill: number;
}

/** Lo que se paga por una investigación (para devolverlo al quitarla). */
export interface Investigacion {
  id: string;
  gold: number;
  mats: Mats;
  /** Días de jornada a ritmo normal. */
  need: number;
}

export interface RobleState {
  /** La primera es la que se investiga; el resto espera. */
  cola: Investigacion[];
  /** Lo hecho de la primera, en días de jornada a ritmo normal. */
  hecho: number;
  /** Parte del día hasta la que se ha contado. */
  at: number;
  cronista?: Cronista;
  /** El héroe que ayuda (segundo puesto). */
  ayuda?: string;
  /** Lo último investigado (para que la escena anime su orbe); se borra al amanecer. */
  nuevo?: string;
}

/** El nombre de un nodo, para las noticias (el de la ficha, en `ui/HeroHabilidades.tsx`). */
function nodoMsg(n: Nodo): Msg {
  const de = (id: string, resp: boolean) =>
    msg(resp ? `peleas.respuestas.${id}.nombre` : `peleas.habilidades.${id}.nombre`);
  switch (n.k) {
    case 'pasiva':
      return msg(`peleas.pasivas.${n.pasiva}.nombre`);
    case 'especial':
      return de(n.ataque, false);
    case 'reaccion':
      return de(n.respuesta, true);
    case 'mejora':
      return msg('ficha.habilidades.mejora', { nombre: de(n.de, esRespuesta(n.de)) });
    default:
      return msg('ficha.habilidades.ranura.a');
  }
}

const esRespuesta = (id: string) => id in RESPUESTAS;

const VACIO: ArbolState = { investigado: {}, pergaminos: [] };

export const robleDe = (s: GameState): RobleState => s.roble ?? { cola: [], hecho: 0, at: 0 };

/** La sala de El Roble en el edificio, si está. */
export const salaRoble = (s: GameState): Room | undefined =>
  s.building.rooms.find((r) => r.type === 'roble');

/** Nivel de El Roble en uso (0: en ruinas o sin poner; mientras se arregla, el de antes). */
export const nivelRoble = (s: GameState): number => {
  const r = salaRoble(s);
  return r ? active(r).level : 0;
};

/**
 * El edificio con El Roble en su sitio, en ruinas (el mismo si ya estaba). Con Beta, al empezar
 * y al cargar o encender Beta en una partida que no lo tiene (acción `ponRoble`).
 */
export function ponRoble(b: Building): Building {
  if (b.rooms.some((r) => r.type === 'roble')) return b;
  const room: Room = {
    id: 'roble',
    type: 'roble',
    col: ROBLE_COL,
    floor: 0,
    w: ROBLE_W,
    h: ROBLE_H,
    level: 0,
    spent: 0,
  };
  return { ...b, rooms: [...b.rooms, room] };
}

/** Nivel de El Roble que hace falta para investigar un nodo (su planta). */
export const plantaDe = (n: Pick<Nodo, 'nivel'>) => {
  const i = ROBLE_TOPE.findIndex((x) => x >= n.nivel);
  return i < 0 ? ROBLE_TOPE.length - 1 : i;
};

/** Lo que cuesta investigar un nodo: oro, días de jornada y materiales. */
export function precioDe(n: Pick<Nodo, 'nivel' | 'k'>): { gold: number; need: number; mats: Mats } {
  const p = ROBLE_PRECIO.find((x) => n.nivel <= x.hasta)!;
  const k = n.k === 'maestria' ? ROBLE_MAESTRIA : 1;
  const mats: Mats = {};
  if (p.hierbas) mats.hierbas = Math.ceil(p.hierbas * k);
  if (p.cristal) mats.cristal = Math.ceil(p.cristal * k);
  return { gold: Math.round(p.oro * k), need: p.dias, mats };
}

/** Por qué no se puede poner a investigar un nodo (null = se puede). */
export function porQueNo(s: GameState, id: string): string | null {
  const r = robleDe(s);
  const n = nodo(id);
  const nivel = nivelRoble(s);
  if (!isBeta()) return t('roble.error.beta');
  if (nivel < 1) return t('roble.error.ruina');
  // Sin cronista no avanza nada: no se deja pagar por una investigación parada.
  if (!r.cronista) return t('roble.error.sin_cronista');
  if (!n || !investigable(n, s.arbol)) return t('roble.error.no_se_puede');
  const gemelo = n.k === 'maestria' ? n.gemelo : undefined;
  if (r.cola.some((x) => x.id === id || x.id === gemelo)) return t('roble.error.ya_en_cola');
  if (nivel < plantaDe(n)) return t('roble.error.planta', { nivel: plantaDe(n) });
  if (r.cola.length > ROBLE_COLA) return t('roble.error.cola_llena');
  const p = precioDe(n);
  if (s.gold < p.gold) return t('partida.error.faltan', { n: p.gold - s.gold });
  if (!hasMats(s, p.mats)) return t('roble.error.materiales');
  return null;
}

/** Pone un nodo en la cola y lo paga (ya comprobado con `porQueNo`). Muta el estado. */
export function encola(s: GameState, id: string): void {
  const r = robleDe(s);
  const p = precioDe(nodo(id)!);
  s.gold -= p.gold;
  spendMats(s, p.mats);
  // Si no había nada, empieza a contar desde ahora.
  s.roble = {
    ...r,
    cola: [...r.cola, { id, gold: p.gold, mats: p.mats, need: p.need }],
    ...(r.cola.length ? {} : { hecho: 0 }),
  };
}

/**
 * Quita de la cola la `i` (0 es la que se investiga): lo que espera se devuelve entero; lo
 * empezado, la mitad (`ROBLE_DEVUELVE`). Muta el estado.
 */
export function quita(s: GameState, i: number): boolean {
  const r = robleDe(s);
  const x = r.cola[i];
  if (!x) return false;
  const k = i === 0 && r.hecho > 0 ? ROBLE_DEVUELVE : 1;
  s.gold += Math.floor(x.gold * k);
  const mats = { ...s.mats };
  for (const [m, v] of Object.entries(x.mats) as [keyof Mats, number][])
    mats[m] = (mats[m] ?? 0) + Math.floor(v * k);
  s.mats = mats;
  s.roble = { ...r, cola: r.cola.filter((_, j) => j !== i), ...(i === 0 ? { hecho: 0 } : {}) };
  return true;
}

/** Adelanta un puesto la `i` de la espera (no pasa delante de la que se investiga). */
export function adelanta(s: GameState, i: number): boolean {
  const r = robleDe(s);
  if (i < 2 || i >= r.cola.length) return false;
  const cola = [...r.cola];
  [cola[i - 1], cola[i]] = [cola[i]!, cola[i - 1]!];
  s.roble = { ...r, cola };
  return true;
}

/** El héroe que ayuda, si está en casa y sano. */
const ayudante = (s: GameState, r: RobleState) =>
  r.ayuda ? s.heroes.find((h) => h.id === r.ayuda && h.status === 'ok') : undefined;

/** Días de jornada (a ritmo normal) que se investigan en una jornada entera ahora mismo. */
export function ritmo(s: GameState): number {
  const r = robleDe(s);
  const nivel = nivelRoble(s);
  if (!r.cronista || nivel < 1) return 0;
  const mana = Math.max(0.3, 1 + ROBLE_MANA * (r.cronista.skill - 4));
  const planta = 1 + ROBLE_PLANTA * (nivel - 1);
  return mana * planta * (ayudante(s, r) ? 1 + ROBLE_AYUDA : 1);
}

/** Días de jornada que le quedan a la que se investiga (null: parada, sin cronista). */
export function quedan(s: GameState): number | null {
  const r = robleDe(s);
  const x = r.cola[0];
  if (!x) return 0;
  const v = ritmo(s);
  return v > 0 ? Math.max(0, (x.need - r.hecho) / v) : null;
}

/**
 * Avanza la investigación hasta la parte del día `part` y acaba lo que esté (lo que sobra pasa a
 * la siguiente). Muta el estado; devuelve las noticias.
 */
export function stepRoble(s: GameState, part: number): DawnEvent[] {
  const r0 = s.roble;
  if (!r0 || !isBeta()) return [];
  const news: DawnEvent[] = [];
  const r: RobleState = { ...r0, cola: [...r0.cola] };
  if (r.cola.length) r.hecho += ritmo(s) * workedIn(r.at, part);
  r.at = Math.max(r.at, part);
  while (r.cola.length && r.hecho >= r.cola[0]!.need - 1e-9) {
    const x = r.cola.shift()!;
    r.hecho = r.cola.length ? r.hecho - x.need : 0;
    s.arbol = investiga(s.arbol ?? VACIO, x.id);
    r.nuevo = x.id;
    const n = nodo(x.id);
    if (n)
      news.push({
        t: msg('roble.aviso.hecho', {
          habilidad: nodoMsg(n),
          clase: msg(`etiquetas.clases.${n.cls}.m`),
          nivel: n.nivel,
        }),
        k: 'good',
      });
  }
  s.roble = r;
  return news;
}

/** Al pasar la noche: lo que quedaba del día y el día nuevo, desde cero. */
export function nightRoble(s: GameState): DawnEvent[] {
  const news = stepRoble(s, 1);
  if (s.roble) s.roble = { ...s.roble, at: 0, nuevo: undefined };
  return news;
}

/** Lo que la escena necesita de El Roble (ver `docs/encargos/arte-roble.md`). */
export interface RobleScene {
  nivel: number;
  /** Habilidades investigadas por clase, en orden (un orbe cada una). */
  orbes: { cls: ClassId; n: number }[];
  nuevo?: { cls: ClassId; i: number };
  cronista: boolean;
  ayuda: boolean;
}

const CLASES: readonly ClassId[] = ['guerrero', 'picaro', 'mago', 'clerigo', 'explorador'];

export function robleScene(s: GameState): RobleScene {
  const r = robleDe(s);
  const inv = s.arbol?.investigado ?? {};
  const n = r.nuevo ? nodo(r.nuevo) : undefined;
  return {
    nivel: nivelRoble(s),
    orbes: CLASES.map((cls) => ({ cls, n: inv[cls]?.length ?? 0 })),
    ...(n ? { nuevo: { cls: n.cls, i: (inv[n.cls] ?? []).indexOf(n.id) } } : {}),
    cronista: !!r.cronista,
    ayuda: !!ayudante(s, r),
  };
}
