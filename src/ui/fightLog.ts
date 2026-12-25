/**
 * Lo que cuenta la pantalla de resultado de una pelea (T1.2), sacado del registro común del
 * motor (`FightEvent`): el daño y las curas de cada uno, quién destacó y, al perder, una línea de
 * lo que pasó. Solo cifras que ya calcula el juego: no se inventa nada.
 */
import type { FightEvent, FightUnit } from '../core/fight';

/** Lo de un héroe en la pelea. */
export interface HeroTally {
  id: string;
  /** Vida que quitó (lo que de verdad había para quitar: `dealt`). */
  dealt: number;
  /** Lo que curó (lo que le faltaba al curado: `dealt`). */
  healed: number;
  crits: number;
}

export interface FightTally {
  /** Uno por héroe, en el orden en que se pasan. */
  heroes: HeroTally[];
  /** Quien tumbó al último enemigo (si cayeron todos). */
  finalBy?: string;
  /** Golpes fuertes del jefe y cuántos de ellos sin cubrirse. */
  big: number;
  bigUncovered: number;
  /** El primero de los nuestros en caer. */
  firstDown?: string;
}

/** Suma el registro de una pelea para unos héroes (sus ids). */
export function tallyFight(events: readonly FightEvent[], heroIds: readonly string[]): FightTally {
  const by = new Map(heroIds.map((id) => [id, { id, dealt: 0, healed: 0, crits: 0 }]));
  const out: FightTally = { heroes: [...by.values()], big: 0, bigUncovered: 0 };
  let lastFoeDown: string | undefined;
  for (const e of events) {
    if (e.kind === 'hit') {
      const h = by.get(e.from);
      if (h && !by.has(e.to)) {
        h.dealt += e.dealt;
        if (e.crit) h.crits++;
      }
    } else if (e.kind === 'heal') {
      const h = by.get(e.from);
      if (h) h.healed += e.dealt;
    } else if (e.kind === 'special') {
      out.big++;
      if (!e.covered) out.bigUncovered++;
    } else if (e.kind === 'down') {
      if (by.has(e.to)) out.firstDown ??= e.to;
      else lastFoeDown = by.has(e.from) ? e.from : undefined;
    }
  }
  for (const h of out.heroes) {
    h.dealt = Math.round(h.dealt);
    h.healed = Math.round(h.healed);
  }
  out.finalBy = lastFoeDown;
  return out;
}

/** Quién destacó y por qué. */
export interface Standout {
  id: string;
  why: 'dano' | 'curas';
  /** El daño o las curas. */
  n: number;
  /** Además, dio el golpe final. */
  final: boolean;
}

/**
 * Quién destacó (usuario, 7 de diciembre): el que más daño hizo, salvo que otro curase más que
 * ese daño. Con el golpe final apuntado aparte. Sin nada que contar, nadie.
 */
export function standout(t: FightTally, won: boolean): Standout | null {
  const top = (k: 'dealt' | 'healed') =>
    t.heroes.reduce<HeroTally | null>((a, h) => (h[k] > (a?.[k] ?? 0) ? h : a), null);
  const dmg = top('dealt');
  const heal = top('healed');
  const final = (id: string) => won && t.finalBy === id;
  if (heal && heal.healed > (dmg?.dealt ?? 0))
    return { id: heal.id, why: 'curas', n: heal.healed, final: final(heal.id) };
  if (!dmg) return null;
  return { id: dmg.id, why: 'dano', n: dmg.dealt, final: final(dmg.id) };
}

/** Lo que pasó, al perder: una línea sacada del registro (la clave y sus huecos). */
export type Lesson =
  | { key: 'fuertes'; n: number }
  | { key: 'tiempo' }
  | { key: 'primero'; id: string }
  | { key: 'fuerza' };

/**
 * Al perder, por qué (usuario, 7 de diciembre: «tres golpes fuertes sin cubriros»): dos o más
 * golpes fuertes sin cubrirse; si no, se acabó el tiempo con alguien en pie; si no, quién cayó
 * primero; y, solo, que pegaban más de lo que se aguantaba.
 */
export function lesson(t: FightTally, standing: number): Lesson {
  if (t.bigUncovered >= 2) return { key: 'fuertes', n: t.bigUncovered };
  if (standing > 0) return { key: 'tiempo' };
  if (t.firstDown && t.heroes.length > 1) return { key: 'primero', id: t.firstDown };
  return { key: 'fuerza' };
}

/** Lo que les queda a los enemigos (0–1) al acabar: la suma de sus vidas. */
export function foesLeft(units: readonly FightUnit[]): number {
  const foes = units.filter((u) => u.side === 'e');
  const max = foes.reduce((a, u) => a + u.max, 0);
  return max ? foes.reduce((a, u) => a + Math.max(0, u.hp), 0) / max : 0;
}

/** «0:48»: lo que duró, en minutos y segundos. */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
