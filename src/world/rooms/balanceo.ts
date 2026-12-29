/**
 * Lo que se mueve al tocarlo. Lo que tiene bulto (lámparas, la campana, los muñecos, los árboles)
 * va de lado: no gira, sus filas de píxeles se corren, más cuanto más lejos de donde está sujeto,
 * y así el dibujo no se deshace. Lo plano que cuelga (letreros, telas, tapices, embutidos) gira
 * sobre su gancho hacia el fondo y hacia delante, como el rótulo (ver `uTilt` en `gl.ts`). Aquí, qué es cada cosa y cómo se mueve; la escena
 * (`RoomScene`) la dibuja, la busca bajo el dedo y pone los sonidos.
 */
import type { PixelBuffer } from '../../art/pixel';

export type SwingKind = 'lampara' | 'cuelga' | 'letrero' | 'tela' | 'campana' | 'golpe' | 'planta';

/** Cómo se mueve un mueble al tocarlo (ver `Thing.swing`). */
export interface SwingSpec {
  kind: SwingKind;
  /** Dónde está sujeto, en píxeles del dibujo desde arriba (sin él, de lo más alto). */
  hook?: number;
  /** Gira hacia el fondo; `pared`: cuelga pegado a ella y rebota (solo viene hacia delante). */
  deep?: boolean | 'pared';
  /** Sujeto por el pie: se mueve lo de arriba. */
  foot?: boolean;
  /** Las piezas de la misma sala con el mismo nombre van juntas (la lámpara y su cadena). */
  group?: string;
}

export interface Swing {
  kind: SwingKind;
  /** Lo largo que es, del gancho a la punta (en el mundo). */
  len: number;
  /** De qué lado del gancho cuelga: −1, hacia abajo; 1, hacia arriba (sujeto por el pie). */
  side: 1 | -1;
  /** Cuánto se corre de lado por cada píxel que se aleja del gancho (a la derecha, positivo). */
  tilt: number;
  spin: number;
  /**
   * Gira en vez de correrse: `tilt` es su ángulo (hacia el fondo, positivo) y `deep`, hasta dónde
   * va con un toque.
   */
  deep?: number;
  /** El ángulo al que da en la pared del fondo y rebota (0: cuelga pegado a ella). */
  stop?: number;
}

/** Lo que se corre la punta con un toque (píxeles) y lo que se inclina como mucho. */
const REACH = 6;
const MAX_TILT = 0.38;
/** Rozamiento: lo colgado tarda unos 3 s en pararse; lo golpeado, menos de uno. */
const DAMP: Record<SwingKind, number> = {
  lampara: 1.3,
  cuelga: 1.6,
  letrero: 1.5,
  tela: 1.8,
  campana: 1.4,
  golpe: 4.5,
  planta: 2.6,
};
/** Lo que gira algo plano con un toque (rad): lo corto, más, que si no apenas se nota. */
export const deepReach = (len: number) => Math.min(0.95, Math.max(0.6, 17 / Math.max(1, len)));
/** El ángulo al que algo de largo `len` da en la pared que tiene a `room` por detrás. */
export const wallStop = (len: number, room: number) =>
  Math.asin(Math.min(1, Math.max(0, room) / Math.max(1, len)));

/** Lo que oscila (rad/s): lo corto, deprisa; lo largo, despacio; lo golpeado tiembla. */
export const swingRate = (s: Pick<Swing, 'kind' | 'len'>) =>
  s.kind === 'golpe' ? 17 : s.kind === 'planta' ? 8 : Math.max(3.4, 7.5 - s.len * 0.05);

/** Hasta dónde se inclina con un toque. */
export const swingReach = (s: Pick<Swing, 'len' | 'deep'> & { kind?: SwingKind }) =>
  s.deep ?? Math.min(MAX_TILT, (s.kind === 'planta' ? REACH / 2 : REACH) / Math.max(1, s.len));

/** Un toque: se va hacia `dir` (o, si ya se movía, coge más impulso hacia donde iba). */
export function knock(s: Swing, dir: 1 | -1): void {
  const max = swingReach(s) * swingRate(s);
  const way = Math.abs(s.spin) > max * 0.15 ? Math.sign(s.spin) : dir;
  // Lo que ya está inclinado cuenta: por mucho que se toque, no pasa de vez y media su recorrido.
  const top = 1.5 * swingReach(s);
  const room = swingRate(s) * Math.sqrt(Math.max(0, top * top - s.tilt * s.tilt));
  s.spin = way * Math.min(room, Math.abs(s.spin) * 0.5 + max);
}

/** Avanza `dt` segundos; devuelve con cuánta fuerza (0–1) ha dado la vuelta, si la ha dado. */
export function stepSwing(s: Swing, dt: number): number {
  if (!s.tilt && !s.spin) return 0;
  const was = s.spin;
  const w = swingRate(s);
  // Paso a paso (a pocos fotogramas por segundo, el péndulo se desbocaría).
  const n = Math.max(1, Math.ceil(dt * 120));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    s.spin += (-w * w * s.tilt - DAMP[s.kind] * s.spin) * h;
    s.tilt += s.spin * h;
    if (s.stop !== undefined && s.tilt > s.stop) {
      s.tilt = s.stop;
      s.spin = -Math.abs(s.spin) * 0.45;
    }
  }
  // Quieto cuando la punta ya no se corre ni medio píxel.
  if (Math.abs(s.tilt) * s.len < 0.4 && Math.abs(s.spin) * s.len < 0.4 * w) {
    s.tilt = 0;
    s.spin = 0;
    return 0;
  }
  return Math.sign(was) !== Math.sign(s.spin) ? Math.min(1, Math.abs(s.tilt) / swingReach(s)) : 0;
}

/** Lo pintado de un dibujo (para tocarlo solo donde hay algo): x, y, ancho y alto en sus píxeles. */
export function inked(img: PixelBuffer): { x: number; y: number; w: number; h: number } {
  let [x0, y0, x1, y1] = [img.w, img.h, 0, 0];
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++)
      if (img.get(x, y)) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y + 1);
      }
  return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}
