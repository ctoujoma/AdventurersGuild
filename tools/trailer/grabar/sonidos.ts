// Dentro de la página: hace sonar el audio del juego en un contexto sin tiempo real y devuelve las muestras (base64).
import { audio, type Sfx } from '../../../src/audio/audio';

const SR = 48000;
/** Lo de dentro del audio del juego que hace falta tocar (es privado). */
interface Tripas {
  ctx: AudioContext | undefined;
  enabled: boolean;
  strings: Map<unknown, unknown>;
  levels: Record<'music' | 'sfx' | 'ambient', number>;
  ambientBus: GainNode;
  musicBus: GainNode;
  crickets?: GainNode;
  fireGain?: GainNode;
  boot(): void;
}
const w = window as unknown as Record<string, unknown>;
/** El mismo ruido siempre (el juego lo sortea cada vez que arranca). */
function siembra(n: number): void {
  let s = n;
  Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
}
w.suena = async (nombre: Sfx, segundos: number): Promise<string> => {
  siembra(77);
  const ctx = new OfflineAudioContext(2, SR * segundos, SR);
  Object.assign(ctx, { resume: async () => {}, suspend: async () => {} });
  w.AudioContext = function () {
    return ctx;
  };
  const a = audio as unknown as Tripas;
  a.ctx = undefined;
  a.enabled = true;
  a.strings = new Map();
  a.levels = { music: 0, sfx: 1, ambient: 0 };
  // (Nada de lo que el juego deja sonando de fondo.)
  const { setInterval, setTimeout } = window;
  w.setInterval = w.setTimeout = () => 0;
  a.boot();
  for (const g of [a.crickets, a.fireGain, a.ambientBus, a.musicBus]) if (g) g.gain.value = 0;
  audio.play(nombre, 1);
  Object.assign(window, { setInterval, setTimeout });
  const b = await ctx.startRendering();
  const [l, r] = [b.getChannelData(0), b.getChannelData(1)];
  const o = new Float32Array(l.length * 2);
  for (let i = 0; i < l.length; i++) {
    o[2 * i] = l[i]!;
    o[2 * i + 1] = r[i]!;
  }
  const u = new Uint8Array(o.buffer);
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
};
