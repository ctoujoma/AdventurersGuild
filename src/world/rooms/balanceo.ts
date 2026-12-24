/**
 * Lo que se mueve al tocarlo: lo colgado (lámparas, la campana, los jamones, los letreros) se
 * mece desde su gancho y lo que se golpea (los muñecos, el saco) se cimbrea. No gira: sus filas
 * de píxeles se corren de lado, más cuanto más lejos de donde está sujeto (ver `uTilt` en
 * `gl.ts`), y así el dibujo no se deshace. Aquí, qué es cada cosa y cómo se mueve; la escena
 * (`RoomScene`) la dibuja, la busca bajo el dedo y pone los sonidos.
 */
import type { PixelBuffer } from '../../art/pixel';

export type SwingKind = 'lampara' | 'cuelga' | 'campana' | 'golpe';

/** Cómo se mueve un mueble al tocarlo (ver `Thing.swing`). */
export interface SwingSpec {
  kind: SwingKind;
  /** Dónde está sujeto, en píxeles del dibujo desde arriba (sin él, de lo más alto). */
  hook?: number;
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
}

/** Lo que se corre la punta con un toque (píxeles) y lo que se inclina como mucho. */
const REACH = 6;
const MAX_TILT = 0.38;
/** Rozamiento: lo colgado tarda unos 3 s en pararse; lo golpeado, menos de uno. */
const DAMP: Record<SwingKind, number> = { lampara: 1.3, cuelga: 1.6, campana: 1.4, golpe: 4.5 };

/** Lo que oscila (rad/s): lo corto, deprisa; lo largo, despacio; lo golpeado tiembla. */
export const swingRate = (s: Pick<Swing, 'kind' | 'len'>) =>
  s.kind === 'golpe' ? 17 : Math.max(3.4, 7.5 - s.len * 0.05);

/** Hasta dónde se inclina con un toque. */
export const swingReach = (s: Pick<Swing, 'len'>) => Math.min(MAX_TILT, REACH / Math.max(1, s.len));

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
