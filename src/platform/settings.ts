/** Ritmos del reloj del día, en el orden en que los recorre el botón del reloj. */
export const PACES = [1, 2, 4, 8, 0.5] as const;
export type Pace = (typeof PACES)[number];

/**
 * Lo más deprisa que se deja ir el reloj (decidido con el usuario, 25 de noviembre): ×4 siempre
 * (también con la deuda pagada) y ×8 con el modo prueba.
 */
export const paceMax = (tester: boolean): Pace => (tester ? 8 : 4);

/** El siguiente ritmo al tocar el reloj: ×1 → ×2 → ×4 (→ ×8) → ×½ → ×1, hasta `max`. */
export function nextPace(p: Pace, max: Pace = 8): Pace {
  const list = PACES.filter((x) => x <= max);
  const i = list.indexOf(p as (typeof list)[number]);
  return list[(i + 1) % list.length]!;
}

/** El ritmo escrito para la barra: «½» en vez de «0.5». */
export function paceLabel(p: number): string {
  return p === 0.5 ? '½' : String(p);
}

/**
 * Estilo de la interfaz: `madera` (marcos de madera y pergamino, el de siempre) o `cristal`
 * (vidrio ahumado: paneles oscuros translúcidos con filo dorado, S4). Pendiente: S1, cuero y latón.
 */
export const UI_STYLES = ['cristal', 'madera'] as const;
export type UiStyle = (typeof UI_STYLES)[number];

/** Lo más que se puede elegir de fotogramas por segundo. */
export const FPS = [60, 30] as const;
export type Fps = (typeof FPS)[number];

/** Ajustes del jugador: se guardan en este navegador, aparte de la partida. */
export interface Settings {
  /** Estilo de la interfaz (por defecto, cristal: el que están probando los testers). */
  style: UiStyle;
  /** Volúmenes de 0 a 1. */
  music: number;
  sfx: number;
  ambient: number;
  /** Velocidad de la escena: noches, asaltos y paseos. */
  speed: 1 | 1.5 | 2;
  /** Lo rápido que corre el reloj del día (se cambia desde la barra del día; ½ = más despacio). */
  pace: Pace;
  /** Letra más grande en paneles y fichas. */
  bigText: boolean;
  /** Menos movimiento en la interfaz. */
  calm: boolean;
  /** La carta del amanecer, todo de golpe (sin abrir las noticias una a una). */
  dawnAll: boolean;
  /** «¿Qué hago ahora?»: la franja con el consejo del momento (se silencia desde ella misma). */
  tips: boolean;
  /** Vibración en los momentos con peso (si el móvil la tiene). */
  vibrate: boolean;
  /**
   * Modo rendimiento, para móviles lentos: menos luces, relieve sencillo, menos resolución de lejos
   * y al mover la cámara, y paneles sin desenfoque (antes era solo «Pocas luces» y se guardaba como `fewLights`).
   */
  ligero: boolean;
  /** Ya se le ha propuesto al ver que iba lento (`platform/vigia.ts`): no se insiste. */
  ligeroVisto: boolean;
  /** Fotogramas por segundo como mucho: en las pantallas de 90 o 120 Hz, ir más allá solo gasta. */
  fps: Fps;
  /**
   * Luz con ambiente: las salas con menos luz de fondo y los fuegos, faroles y velas más
   * fuertes (charcos de luz). Sin marcar, la luz de siempre.
   */
  moodLight: boolean;
  /**
   * Versión de la luz con ambiente que ya se ha visto: al pasar a `MOOD_LIGHT_V` se enciende una
   * vez para todos (quien la tenía apagada la ve), y luego se puede volver a apagar.
   */
  moodLightV: number;
  /** Clima (con luz con ambiente): el que toque cada día o siempre despejado. */
  weather: 'normal' | 'clear';
  /**
   * Días a la antigua (modo prueba): el día solo corre con el juego abierto y se cierra con
   * «Anochecer». Lo normal es que el tiempo corra solo, también cerrado (ver `core/away.ts`).
   */
  classicTime: boolean;
  /** Mandar la partida a los desarrolladores (ver `platform/telemetry.ts`). */
  share: boolean;
  /** Modo prueba: atajos en Ajustes (se abre tocando cinco veces el título). */
  tester: boolean;
  /** Modo prueba: las salas, pintadas con su último nivel aunque aún no se pueda construir. */
  masters: boolean;
  /** Modo prueba: el medidor de rendimiento (fotogramas, milisegundos y lo dibujado). */
  perf: boolean;
  /** Beta: el combate nuevo, en pruebas (botón de la esquina del título; ver `core/motor/beta.ts`). */
  beta: boolean;
  /**
   * «Auto» en las peleas (con Beta; el usuario, 12 y 23 de diciembre): la IA usa los especiales y
   * las reacciones (con el abanico), sin pausas de tutorial ni cámara lenta; sin él, solo a mano, y
   * tocar un botón lo apaga (orden `auto` del motor, `core/fight.ts`). Encendido de serie. El botón
   * va en la pelea (T3.3); aquí se recuerda la elección.
   */
  auto: boolean;
  /** Versión de «Auto» con que se guardó (`AUTO_V`): al subirla, se enciende a todos una vez. */
  autoV: number;
  /**
   * «Avisar de todas las peleas de las expediciones» (con Beta, T4.3; Ajustes › Lectura): sin él,
   * solo avisan las importantes (guardianes, grandes y emboscadas grandes). Ver `core/expedition.ts`.
   */
  avisaPeleas: boolean;
  /**
   * Idioma de los textos (`src/textos/<idioma>`); sin él, español. Lo lee `src/textos` al
   * arrancar: cambiarlo recarga la página. El selector sale cuando haya más de un idioma.
   */
  lang?: string;
}

const KEY = 'jarro:ajustes';
/** Sube esto para volver a encender la luz con ambiente a todos una vez (8 de noviembre: 1). */
export const MOOD_LIGHT_V = 1;
/**
 * Sube esto para volver a encender «Auto» a todos una vez (23 de diciembre: 1, porque sin él los
 * especiales y las reacciones ya solo salen a mano).
 */
export const AUTO_V = 1;
export const DEFAULT_SETTINGS: Settings = {
  style: 'cristal',
  music: 1,
  sfx: 1,
  ambient: 1,
  speed: 1,
  pace: 1,
  bigText: false,
  calm: false,
  dawnAll: false,
  tips: true,
  vibrate: true,
  ligero: false,
  ligeroVisto: false,
  fps: 60,
  moodLight: true,
  moodLightV: MOOD_LIGHT_V,
  weather: 'normal',
  classicTime: false,
  share: true,
  tester: false,
  masters: false,
  perf: false,
  beta: false,
  auto: true,
  autoV: AUTO_V,
  avisaPeleas: false,
};

const clamp01 = (v: unknown, d: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d;

/** Lee los ajustes guardados, corrigiendo lo que falte o venga mal. */
export function parseSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Settings>;
  return {
    style: r.style === 'madera' ? 'madera' : 'cristal',
    music: clamp01(r.music, 1),
    sfx: clamp01(r.sfx, 1),
    ambient: clamp01(r.ambient, 1),
    speed: r.speed === 1.5 || r.speed === 2 ? r.speed : 1,
    pace: PACES.includes(r.pace as Pace) ? (r.pace as Pace) : 1,
    bigText: r.bigText === true,
    calm: r.calm === true,
    dawnAll: r.dawnAll === true,
    tips: r.tips !== false,
    vibrate: r.vibrate !== false,
    ligero: (r.ligero ?? (r as { fewLights?: unknown }).fewLights) === true,
    ligeroVisto: r.ligeroVisto === true,
    fps: r.fps === 30 ? 30 : 60,
    moodLight: r.moodLight !== false || r.moodLightV !== MOOD_LIGHT_V,
    moodLightV: MOOD_LIGHT_V,
    weather: r.weather === 'clear' ? 'clear' : 'normal',
    classicTime: r.classicTime === true,
    share: r.share !== false,
    tester: r.tester === true,
    masters: r.masters === true,
    perf: r.perf === true,
    beta: r.beta === true,
    auto: r.auto !== false || r.autoV !== AUTO_V,
    autoV: AUTO_V,
    avisaPeleas: r.avisaPeleas === true,
    ...(typeof r.lang === 'string' && /^[a-z]{2}(-[A-Z]{2})?$/.test(r.lang)
      ? { lang: r.lang }
      : {}),
  };
}

export function loadSettings(): Settings {
  try {
    return parseSettings(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* sin almacenamiento: se pierden al cerrar */
  }
}

/** Aplica a la página lo que es solo de aspecto (letra grande, menos movimiento). */
export function applyLook(s: Settings): void {
  const html = document.documentElement;
  html.classList.toggle('text-grande', s.bigText);
  html.classList.toggle('calma', s.calm);
  html.classList.toggle('ligero', s.ligero);
}
