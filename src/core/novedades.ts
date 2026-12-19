/**
 * Avisos de novedades: al llegar una actualización con algo que cambia cómo se juega, una vez
 * por partida, unas diapositivas que lo cuentan (`ui/NewsSlides.tsx`, con sus imágenes en
 * `data/novedades.ts` y sus textos en `textos/<idioma>/novedades.yaml`). Las partidas nuevas
 * los dan por vistos (lo aprenden jugando). Cómo añadir uno: `docs/novedades.md`.
 */
import type { GameState } from './model';
import { worksOpen } from './rooms';
import { tutorialOn } from './tutorial';

export interface Aviso {
  id: string;
  /** Solo cuando tenga sentido en esa partida (p. ej., con las obras ya abiertas). */
  when?: (s: GameState) => boolean;
}

/** Del más viejo al más nuevo; un id no se cambia nunca (se guarda en las partidas). */
export const AVISOS: readonly Aviso[] = [{ id: 'obras-cajon', when: worksOpen }];

/**
 * El primer aviso que esta partida aún no ha visto y que ya le toca (null si ninguno). `here`:
 * los ya vistos en este dispositivo (con otra partida), que tampoco salen.
 */
export function pendingNews(s: GameState, here: readonly string[] = []): string | null {
  if (s.over || tutorialOn(s)) return null;
  const seen = [...(s.seenNews ?? []), ...here];
  return AVISOS.find((a) => !seen.includes(a.id) && (a.when?.(s) ?? true))?.id ?? null;
}
