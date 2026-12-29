/**
 * El golpe (T1.2, maquetas aprobadas): lo que hace que un golpe «pese», igual en todas las
 * peleas. Cada golpe para la escena un instante (`PAUSE`; el destello en quien recibe lo pinta la
 * propia escena); el crítico, el golpe fuerte del jefe y el que acaba la pelea, además, tiemblan
 * (`SHAKE`); y el que acaba la pelea va a cámara lenta con la cámara acercándose (`SLOW`). Con
 * «Menos movimiento» (Ajustes o el sistema), sin temblor ni acercamiento. A ×2, todo dura la
 * mitad. Es solo el reloj de la escena: la pelea (el motor) no se entera.
 */

/** Lo que se para la escena en cada golpe (s, a ×1). */
export const PAUSE = 0.07;
/** El temblor: cuántos píxeles de pantalla y cuánto dura (s, a ×1). */
export const SHAKE = { px: 3, dur: 0.15 };
/**
 * La cámara lenta del final: a qué ritmo, cuánto dura (s de reloj, a ×1) y cuánto se acerca. Llega
 * hasta que el último ha caído del todo: sus cuadros de muerte van de 0,2 a 0,6 s de escena después
 * del golpe (usuario, 27 dic: «que dé tiempo a verlos bien morir»).
 */
export const SLOW = { k: 0.27, dur: 2.5, zoom: 1.15 };

/** Lo que se para la escena al parar un especial (el «¡Parado!» de R3, 4c; s, a ×1). */
export const PAUSE_PARADO = 0.12;

/** Qué golpe: el de siempre, o uno de los que tiemblan (también el «¡Parado!», 4c). */
export type BlowKind = 'golpe' | 'critico' | 'fuerte' | 'final' | 'parado';

/** Menos movimiento: el ajuste del juego o lo que pide el sistema. */
export function calmMotion(): boolean {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('calma'))
    return true;
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export class Impact {
  /** Velocidad elegida (×1, ×2…): los tiempos de aquí se dividen por ella. */
  speed = 1;
  private pause = 0;
  private shakeT = 0;
  private shakeFrom = 0;
  /** La cámara lenta: lo que queda y lo que duraba (−1: no ha empezado). */
  private slowT = -1;
  private slowDur = 0;
  /** Lo acercado (0–1) y hacia dónde (en lo que diga cada escena). */
  private near = 0;
  at: { x: number; y: number } | null = null;

  constructor(private calm = calmMotion()) {}

  /** Un golpe: siempre la pausa; el temblor, si es de los que importan. */
  blow(kind: BlowKind): void {
    this.pause = Math.max(this.pause, (kind === 'parado' ? PAUSE_PARADO : PAUSE) / this.speed);
    if (kind !== 'golpe' && !this.calm) {
      this.shakeT = this.shakeFrom = SHAKE.dur / this.speed;
    }
  }

  /** El golpe que acaba la pelea: tiembla y empieza la cámara lenta, acercándose a `at`. */
  finale(at: { x: number; y: number } | null): void {
    if (this.slowT >= 0) return;
    this.blow('final');
    this.slowT = this.slowDur = SLOW.dur / this.speed;
    this.at = at;
  }

  /** Ya ha empezado (o acabado) la cámara lenta del final. */
  get ended(): boolean {
    return this.slowT >= 0;
  }

  /** Se acabó la cámara lenta (para sacar el resultado). */
  get settled(): boolean {
    return this.slowT === 0;
  }

  /**
   * Avanza `dt` segundos de reloj y devuelve los que avanza la escena (con la velocidad, sin lo
   * que se queda parada y, en la cámara lenta, más despacio).
   */
  step(dt: number): number {
    let run = dt;
    if (this.pause > 0) {
      const p = Math.min(this.pause, dt);
      this.pause -= p;
      run -= p;
    }
    if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt);
    let k = this.speed;
    if (this.slowT > 0) {
      this.slowT = Math.max(0, this.slowT - dt);
      k *= SLOW.k;
      const p = 1 - this.slowT / this.slowDur;
      // Se acerca suave al principio y se queda cerca.
      this.near = Math.max(this.near, Math.min(1, p / 0.6));
    }
    return run * k;
  }

  /** Lo que se mueve la vista por el temblor (px de pantalla), decreciendo. */
  get shake(): { x: number; y: number } {
    if (this.calm || this.shakeT <= 0) return { x: 0, y: 0 };
    const a = SHAKE.px * (this.shakeT / this.shakeFrom);
    const f = Math.floor(this.shakeT * 60) % 4;
    return { x: (f < 2 ? 1 : -1) * a, y: (f % 2 ? 1 : -1) * a * 0.6 };
  }

  /** Cuánto se acerca la cámara (1: nada). */
  get zoom(): number {
    if (this.calm) return 1;
    const e = this.near * this.near * (3 - 2 * this.near);
    return 1 + (SLOW.zoom - 1) * e;
  }

  /** Las bandas negras de la cámara lenta (0–1). */
  get bands(): number {
    return this.slowT < 0 ? 0 : Math.min(1, this.near * 2);
  }

  /** Saltar: fuera pausa, temblor y cámara lenta (queda como acabada). */
  skip(): void {
    this.pause = 0;
    this.shakeT = 0;
    if (this.slowT > 0) this.slowT = 0;
    if (this.slowT < 0) this.slowT = 0;
    this.near = this.calm ? 0 : 1;
  }

  /** De nuevo (para «Ver otra vez»). */
  reset(): void {
    this.pause = 0;
    this.shakeT = 0;
    this.slowT = -1;
    this.near = 0;
    this.at = null;
  }
}

/**
 * Las bandas negras de la cámara lenta, sobre la escena (fuera del lienzo, que se acerca): las
 * pinta en `el` (un `.fight-bandas`) solo si cambian.
 */
export function bandas(el: HTMLElement | null, i: Impact): void {
  if (!el) return;
  const b = i.bands.toFixed(2);
  if (el.style.getPropertyValue('--b') !== b) el.style.setProperty('--b', b);
}
