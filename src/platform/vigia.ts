/**
 * Vigila si la taberna va a tirones, para proponer el modo rendimiento. Cuenta los fotogramas pintados
 * de segundo en segundo: un segundo malo suma y uno bueno resta, así que un tirón suelto (abrir un
 * menú, pagar obras) no basta y hace falta que vaya lento un buen rato.
 */

/** Por debajo de estos fotogramas por segundo se nota al mover la cámara (también con el tope de 30). */
export const LENTO = 22;
/** Los segundos malos (de más sobre los buenos) que hacen falta. */
export const RATO = 15;
/** Un hueco así entre dos fotogramas no es ir lento: la escena estaba parada u ocupada. */
const HUECO = 700;

export class Vigia {
  private antes = 0;
  private desde = 0;
  private n = 0;
  private malos = 0;

  constructor(private avisa: () => void) {}

  /** Un fotograma pintado en `now` (ms). `cuenta`: solo con la taberna a la vista y nada encima. */
  fotograma(now: number, cuenta: boolean): void {
    const hueco = now - this.antes;
    this.antes = now;
    if (!cuenta || hueco > HUECO || hueco < 0) {
      this.desde = 0;
      return;
    }
    if (!this.desde) {
      this.desde = now;
      this.n = 0;
      return;
    }
    this.n++;
    const van = now - this.desde;
    if (van < 1000) return;
    this.malos = (this.n * 1000) / van < LENTO ? this.malos + 1 : Math.max(0, this.malos - 1);
    this.desde = now;
    this.n = 0;
    if (this.malos < RATO) return;
    this.malos = 0;
    this.avisa();
  }
}
