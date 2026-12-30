/**
 * Avisos de novedades: al llegar una actualización con algo que cambia cómo se juega, una vez
 * por partida, unas diapositivas que lo cuentan (`ui/NewsSlides.tsx`, con sus imágenes en
 * `data/novedades.ts` y sus textos en `textos/<idioma>/novedades.yaml`). Las partidas nuevas
 * los dan por vistos (lo aprenden jugando). Cómo añadir uno: `docs/novedades.md`.
 */
import type { GameState } from './model';
import { isBeta } from './motor/beta';
import { PINTA_DESDE, nivelPalomar } from './palomar';
import { worksOpen } from './rooms';
import { tutorialOn } from './tutorial';

export interface Aviso {
  id: string;
  /** Solo cuando tenga sentido en esa partida (p. ej., con las obras ya abiertas). */
  when?: (s: GameState) => boolean;
  /**
   * Avisos más nuevos que este ya cuenta (sus diapositivas salen de la guía, que va al día): quien
   * vea este no ve después esos, que repetirían lo mismo.
   */
  covers?: readonly string[];
  /** Ya no enseña nada (lo cuenta una guía, o era de rendimiento): no sale en la guía del gremio. */
  viejo?: boolean;
}

/** El que invita a entrenar el combate a quien ya jugaba (`core/entreno.ts`). */
export const AVISO_ENTRENO = 'entreno';

/** Del más viejo al más nuevo; un id no se cambia nunca (se guarda en las partidas). */
export const AVISOS: readonly Aviso[] = [
  { id: 'obras-cajon', when: worksOpen, covers: ['obras-lateral'], viejo: true },
  { id: 'obras-lateral', when: worksOpen, viejo: true },
  { id: 'gremio-detalles' },
  { id: 'heroes-filtro' },
  { id: 'almacen-vender' },
  { id: 'recibidor-alto', when: worksOpen },
  { id: 'fluidez', viejo: true },
  { id: 'fluidez-heroes', viejo: true },
  // Solo con Beta (el combate nuevo): sin ella, ni la línea de la ficha ni el panel salen.
  { id: 'habilidades', when: () => isBeta() },
  // El Roble, la sala que investiga las habilidades (también solo con Beta).
  { id: 'roble', when: () => isBeta() },
  // Su ventana y su árbol, rehechos (solo con Beta).
  { id: 'roble-ui', when: () => isBeta() },
  // El letrero con el nombre y lo que se mueve al tocarlo.
  { id: 'toques' },
  // Los tres guardianes de cada rumbo: solo a quien ya ha ido de expedición.
  { id: 'guardianes', when: expeditionsKnown },
  // Lo que hace algo al tocarlo: la diana, las velas, los calderos, las bolas del mundo.
  { id: 'trastos' },
  // Las armas: la de cada héroe, los tipos y a quién le va mejor cada pieza (solo con Beta).
  { id: 'armas', when: () => isBeta() },
  // Los modelos de cada arma, su taller y las legendarias (solo con Beta).
  { id: 'armas-modelos', when: () => isBeta() },
  // Los especiales de las cinco clases con dibujo nuevo y el arma en la mano (solo con Beta).
  { id: 'especiales', when: () => isBeta() },
  // Los que saltan a la segunda línea, la Trampa que espera y las manadas repartidas (solo con Beta).
  { id: 'acechadores', when: () => isBeta() },
  // El templado nuevo: tope por calidad, subir de calidad y desmontar (solo con Beta).
  { id: 'templado', when: () => isBeta() },
  // Los ataques de área de los enemigos, cada uno con lo suyo (solo con Beta).
  { id: 'areas', when: () => isBeta() },
  // Las maestrías de arma: el manejo, el efecto y la ranura de la ficha (solo con Beta).
  { id: 'maestrias', when: () => isBeta() },
  // Las reacciones, cada una con su gesto y su dibujo (solo con Beta).
  { id: 'reacciones', when: () => isBeta() },
  // Los siete rangos con sus escalones: el escudo, los premios y la fama.
  { id: 'rangos' },
  // Las guaridas de los jefes y sus revanchas desde Platino (solo con Beta).
  { id: 'guaridas', when: () => isBeta() },
  // Las seis bandas de los asaltos, el degollador y el chivatazo con ficha (solo con Beta).
  { id: 'bandas', when: () => isBeta() },
  // La pelea se juega en la escena: los botones bajo los héroes y los avisos (solo con Beta).
  { id: 'escena', when: () => isBeta() },
  // El sótano sale de la casa: un hueco a cada lado y bajo el jardín y el anexo.
  { id: 'sotano', when: worksOpen },
  // El Palomar, la torre de lo que se juega con amigos (solo con Beta).
  { id: 'palomar', when: () => isBeta() },
  // La gaceta de la posta, con sus brindis: a quien ya tiene esa planta (solo con Beta).
  { id: 'gaceta', when: (s) => nivelPalomar(s) > 1 },
  // Pintar la paloma y los escudos de los nidos: a quien ya puede pintarla (solo con Beta).
  { id: 'paloma', when: (s) => nivelPalomar(s) >= PINTA_DESDE },
  // Visitar la taberna de un amigo, y que él pueda venir a la tuya: con la torre reparada (solo con Beta).
  { id: 'visitas', when: (s) => nivelPalomar(s) > 0 },
  // La guía del gremio: todo lo que explica el juego, para repasarlo.
  { id: 'guia' },
  // La expedición con amigos: a quien ya puede unirse a una, con la torre reparada (solo con Beta).
  { id: 'juntos', when: (s) => nivelPalomar(s) > 0 },
  // El entrenamiento del combate: invita a probarlo a quien ya jugaba (solo con Beta).
  { id: AVISO_ENTRENO, when: () => isBeta() },
];

/** Si la partida ya ha ido (o está) de expedición. */
function expeditionsKnown(s: GameState): boolean {
  return !!s.expeditions?.length || Object.keys(s.expBest ?? {}).length > 0;
}

/** Lo que queda visto al cerrar un aviso: él y los más nuevos que ya cuenta. */
export function seenWith(id: string): string[] {
  return [id, ...(AVISOS.find((a) => a.id === id)?.covers ?? [])];
}

/**
 * El primer aviso que esta partida aún no ha visto y que ya le toca (null si ninguno): de uno en
 * uno, del más viejo al más nuevo. `here`: los ya vistos en este dispositivo (con otra partida),
 * que tampoco salen.
 */
export function pendingNews(s: GameState, here: readonly string[] = []): string | null {
  if (s.over || tutorialOn(s)) return null;
  const seen = [...(s.seenNews ?? []), ...here];
  return AVISOS.find((a) => !seen.includes(a.id) && (a.when?.(s) ?? true))?.id ?? null;
}

/** Los avisos que se pueden releer en la guía del gremio, del más nuevo al más viejo. */
export const avisosGuia = (s: GameState): string[] =>
  AVISOS.filter((a) => !a.viejo && (a.when?.(s) ?? true))
    .map((a) => a.id)
    .reverse();
