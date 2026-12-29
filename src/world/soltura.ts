/**
 * La cámara, suelta al mover (docs/carga-progresiva.md, fase 4; solo en el modo rendimiento): mientras
 * se arrastra la taberna, lo 3D se pinta a menos resolución, y al parar vuelve la de verdad. Solo si
 * hace falta y sirve: primero se mide cómo va a la suya; si va justo, se baja y se mide otra vez, y si
 * no se gana (el que no llega es el procesador, no la gráfica), se deja de hacer. De cerca y de lejos
 * se dibuja muy distinto: se decide por separado.
 */

/** La parte de la resolución que queda al mover. */
export const SUELTA = 0.67;
/** Lo que espera quieta antes de volver a verse nítida (ms): los dedos se paran a menudo a medias. */
export const REPOSO = 320;
/** Los fotogramas que se miden cada vez; de ellos, los peores no cuentan (un tirón suelto). */
export const MIDE = 14;
const PEORES = 3;
/** Los primeros tras cambiar de resolución, que cargan con el cambio. */
const SALTA = 2;
/** Va justo si tarda esto de más sobre lo que pide el tope de fotogramas. */
const JUSTO = 1.3;
/** Y bajar sirve si tarda, como mucho, esta parte de lo de antes. */
const SIRVE = 0.88;
/** Las veces que se prueba antes de darlo por perdido. */
const INTENTOS = 2;
/** Un hueco así entre dos fotogramas es una parada, no ir lento. */
const HUECO = 700;

interface Zona {
  /** Ya se sabe que bajar sirve (true) o que no (false). */
  sirve?: boolean;
  fallos: number;
  /** Lo que tardaba cada fotograma a su resolución, si iba justo: se está probando la otra. */
  antes?: number;
  tiempos: number[];
  salta: number;
}
const nueva = (): Zona => ({ fallos: 0, tiempos: [], salta: SALTA });

export class Soltura {
  private zonas = { cerca: nueva(), lejos: nueva() };
  private ultimo = -Infinity;
  private previo = 0;
  private movia = false;

  /** Un fotograma que se va a pintar: por cuánto va la resolución (1, la suya). `tope`: ms por fotograma. */
  fotograma(now: number, mueve: boolean, lejos: boolean, tope: number): number {
    const dt = now - this.previo;
    this.previo = now;
    if (mueve) this.ultimo = now;
    if (now - this.ultimo > REPOSO) {
      this.movia = false;
      return 1;
    }
    const z = this.zonas[lejos ? 'lejos' : 'cerca'];
    if (!this.movia) z.salta = SALTA;
    this.movia = true;
    if (z.sirve === undefined) this.mide(z, dt, tope);
    return (z.sirve ?? z.antes !== undefined) ? SUELTA : 1;
  }

  private mide(z: Zona, dt: number, tope: number): void {
    if (dt <= 0 || dt > HUECO) return;
    if (z.salta > 0) {
      z.salta--;
      return;
    }
    z.tiempos.push(dt);
    if (z.tiempos.length < MIDE) return;
    const buenos = z.tiempos.sort((a, b) => a - b).slice(0, MIDE - PEORES);
    const media = buenos.reduce((a, x) => a + x, 0) / buenos.length;
    z.tiempos = [];
    if (z.antes === undefined) {
      if (media <= tope * JUSTO) return;
      z.antes = media;
    } else {
      if (media <= z.antes * SIRVE) z.sirve = true;
      else if (++z.fallos >= INTENTOS) z.sirve = false;
      z.antes = undefined;
    }
    z.salta = SALTA;
  }
}
