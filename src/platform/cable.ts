/**
 * Un WebSocket con el puente que sabe si sigue vivo: dice «sigo aquí» cada poco y al volver a la
 * página, porque un móvil dormido lo pierde sin enterarse. Al cortarse avisa una vez y no vuelve a
 * llamar: eso lo decide quien lo usa.
 */
const LATIDO = 25000;
const CALLADO = 4000;

export class Cable {
  private readonly ws: WebSocket;
  private readonly latido: ReturnType<typeof setInterval>;
  private mudo: ReturnType<typeof setTimeout> | undefined;
  private fin = false;
  private readonly alVolver = () => {
    if (!document.hidden) this.late();
  };

  constructor(
    url: string,
    private readonly oye: { abre?: () => void; texto: (s: string) => void; corta: () => void },
  ) {
    this.ws = new WebSocket(url);
    this.ws.onopen = () => !this.fin && oye.abre?.();
    this.ws.onmessage = (e) => {
      if (this.fin) return;
      clearTimeout(this.mudo);
      this.mudo = undefined;
      const s = String(e.data);
      if (s !== 'pong') oye.texto(s);
    };
    this.ws.onclose = () => this.cortado();
    this.latido = setInterval(() => this.late(), LATIDO);
    document.addEventListener('visibilitychange', this.alVolver);
    addEventListener('online', this.alVolver);
  }

  get abierto(): boolean {
    return !this.fin && this.ws.readyState === WebSocket.OPEN;
  }

  envia(s: string): void {
    if (this.abierto) this.ws.send(s);
  }

  /** «¿Sigues ahí?»: si no contestan, está cortado aunque no lo parezca. */
  late(): void {
    if (!this.abierto || this.mudo) return;
    this.ws.send('ping');
    this.mudo = setTimeout(() => this.cortado(), CALLADO);
  }

  /** Lo cierra uno mismo: no avisa. */
  cierra(): void {
    if (this.fin) return;
    this.fin = true;
    clearInterval(this.latido);
    clearTimeout(this.mudo);
    document.removeEventListener('visibilitychange', this.alVolver);
    removeEventListener('online', this.alVolver);
    this.ws.close();
  }

  private cortado(): void {
    if (this.fin) return;
    this.cierra();
    this.oye.corta();
  }
}
