/**
 * Cómo se ve el registro común de las peleas (`FightEvent`) en todas las escenas: la arena del
 * jefe (`battle.ts`), el asalto (`rooms/raid.ts`) y el duelo con el ladrón (`RoomScene`). Así
 * los números, los críticos y sus sonidos son iguales en todas.
 */
import { tinyText, tinyTextWidth } from '../art/digits';
import { P } from '../art/palette';
import type { FightEvent } from '../core/fight';
import { t } from '../textos';

/** Daño a los de fuera, crítico, daño a los nuestros y cura. */
export type NumberKind = 'hit' | 'crit' | 'hurt' | 'heal' | 'favor' | 'contra';

export const NUMBER_COLOR: Record<NumberKind, string> = {
  hit: P.white,
  crit: P.lemon,
  hurt: P.red,
  heal: P.lime,
  // El triángulo de las armas (Beta): a favor, en verde; en contra, en gris (con su flecha).
  favor: P.lime,
  contra: P.fog,
};

/** El sonido de un crítico que entra (además del golpe). */
export const CRIT_SOUND = { name: 'zap', volume: 0.7 } as const;

/**
 * El número que sale de un suceso, o null si no tiene: el golpe con lo que pega (`amount`) y la
 * cura con lo que cura de verdad (`dealt`).
 */
export function numberOf(
  e: FightEvent,
  isHero: (id: string) => boolean,
): { id: string; text: string; kind: NumberKind } | null {
  if (e.kind === 'hit')
    return {
      id: e.to,
      text: `${Math.max(0, Math.round(e.amount))}${e.vent ? (e.vent > 0 ? '▲' : '▼') : ''}`,
      kind: e.crit
        ? 'crit'
        : e.vent === -1
          ? 'contra'
          : isHero(e.to)
            ? 'hurt'
            : e.vent
              ? 'favor'
              : 'hit',
    };
  if (e.kind === 'heal') return { id: e.to, text: String(Math.round(e.dealt)), kind: 'heal' };
  return null;
}

/**
 * La palabra que sale donde iría el número cuando un golpe no entra (desde la v2, con Beta; T2.3):
 * «¡Falla!» en gris y «¡Esquiva!» en azul, sobre quien lo recibía. Null si no es un fallo.
 */
export function missWord(e: FightEvent): { id: string; text: string; color: string } | null {
  if (e.kind !== 'miss') return null;
  return e.dodge
    ? { id: e.to, text: t('ficha.combate.esquiva'), color: P.cyan }
    : { id: e.to, text: t('ficha.combate.falla'), color: P.mist };
}

/** Escribe una palabra de la pelea (con su sombra), centrada en x, en letras de píxel. */
export function drawWord(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
): void {
  const left = Math.round(x - tinyTextWidth(text) / 2);
  tinyText(ctx, text, left + 1, y + 1, P.black);
  tinyText(ctx, text, left, y, color);
}
