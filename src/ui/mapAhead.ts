import { useEffect } from 'preact/hooks';
import { mapStyleFor, prepareMap } from '../art/map';
import type { GameState } from '../core/model';
import { KNOWN_RADIUS, PLACE_INFO, REVEAL_RADIUS, TAVERN, placeAt } from '../data/places';

/** Hasta dónde se conoce alrededor de la taberna, según el nivel de la sala de mapas. */
export const knownAround = (level: number): number => KNOWN_RADIUS + (level >= 1 ? 20 : 0);

/**
 * Lo conocido: alrededor de la taberna y de lo explorado. Con la sala de mapas completa se ve toda
 * la comarca, pero las tierras de más allá siguen en la niebla.
 */
export const seenIn = (level: number, explored: readonly string[]) => [
  { x: TAVERN.x, y: TAVERN.y, r: knownAround(level) + (level >= 2 ? 30 : 0) },
  ...(level >= 2 ? Object.keys(PLACE_INFO) : explored).map((n) => ({
    ...placeAt(n),
    r: REVEAL_RADIUS,
  })),
];

/**
 * Dibuja el mapa antes de que se abra, un rato en cada fotograma (`ms`), y avisa al acabar: de
 * golpe, la primera vez congelaba el móvil un par de segundos. Si se abre antes de acabar, el panel
 * hace lo que falte.
 */
export function useMapAhead(game: GameState, ms: number, onDone: () => void): void {
  const level = game.fac.mapas;
  const explored = game.explored ?? [];
  useEffect(() => {
    const known = seenIn(level, explored);
    const style = mapStyleFor(level);
    let frame = 0;
    let wait = 0;
    const next = () => {
      // Después de pintar, para no retrasar el fotograma.
      frame = requestAnimationFrame(() => {
        wait = window.setTimeout(() => {
          if (prepareMap(known, style, ms)) onDone();
          else next();
        });
      });
    };
    next();
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(wait);
    };
  }, [level, explored.join(), ms]);
}
