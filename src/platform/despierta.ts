/**
 * Para que el móvil no duerma la página al cambiar de app (a mandar un código): los navegadores solo
 * dejan seguir a la que suena. Suena de verdad, bajito: la lumbre de la taberna. Si la página se
 * duerme medio minuto, la operadora cierra la puerta por la que iba a entrar el otro y el código ya
 * no vale (`docs/online.md`).
 */
const HZ = 11025;
/** Más de 5 s: lo más corto cuenta como un aviso y no mantiene despierta la página. */
const DURA = 12;

/** La lumbre: un rumor grave y chasquidos sueltos, en un WAV de 8 bits que da la vuelta sin salto. */
export function lumbre(): Uint8Array<ArrayBuffer> {
  const n = HZ * DURA;
  const b = new Uint8Array(44 + n);
  const v = new DataView(b.buffer);
  const pon = (i: number, s: string) => [...s].forEach((c, k) => (b[i + k] = c.charCodeAt(0)));
  pon(0, 'RIFF');
  v.setUint32(4, 36 + n, true);
  pon(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, HZ, true);
  v.setUint32(28, HZ, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  pon(36, 'data');
  v.setUint32(40, n, true);
  let rumor = 0;
  let chasca = 0;
  for (let i = 0; i < n; i++) {
    const r = Math.random() * 2 - 1;
    rumor += (r - rumor) * 0.04;
    if (Math.random() < 5 / HZ) chasca = 0.2 + Math.random() * 0.5;
    chasca *= 0.985;
    const borde = Math.min(1, i / 400, (n - i) / 400);
    b[44 + i] =
      128 + Math.round(Math.max(-1, Math.min(1, (rumor * 1.6 + r * chasca) * borde)) * 60);
  }
  return b;
}

/** Enciende la lumbre (hay que llamarla desde un toque) y devuelve cómo apagarla. */
export function mantenDespierta(titulo: string): () => void {
  const url = URL.createObjectURL(new Blob([lumbre()], { type: 'audio/wav' }));
  const a = new Audio(url);
  a.loop = true;
  a.volume = 0.35;
  // Sin permiso para sonar (o sin altavoz): se sigue igual, solo que puede dormirse.
  void a.play().catch(() => {});
  const ms = navigator.mediaSession as MediaSession | undefined;
  if (ms && typeof MediaMetadata !== 'undefined')
    ms.metadata = new MediaMetadata({ title: titulo });
  return () => {
    a.pause();
    a.removeAttribute('src');
    a.load();
    URL.revokeObjectURL(url);
    if (ms) ms.metadata = null;
  };
}

/** Un hueco así entre dos latidos es que la página ha estado dormida (ms). */
export const DORMIDA = 25000;

/** Avisa si la página se ha dormido demasiado (con cuánto, en segundos). */
export function vigilaSueno(f: (segundos: number) => void): () => void {
  let antes = Date.now();
  const id = setInterval(() => {
    const ahora = Date.now();
    if (ahora - antes > DORMIDA) f(Math.round((ahora - antes) / 1000));
    antes = ahora;
  }, 1000);
  return () => clearInterval(id);
}
