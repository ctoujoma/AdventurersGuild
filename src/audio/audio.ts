/**
 * Sonido 100 % sintetizado con WebAudio, sin archivos: ambiente nocturno (fuego, grillos,
 * viento), un laúd de cuerda pulsada (Karplus-Strong) tocando una melodía modal, y los
 * efectos de la interfaz y de cada cosa que se puede tocar en la taberna.
 */

export type Sfx =
  | 'click'
  | 'bell'
  | 'tab'
  | 'open'
  | 'close'
  | 'coin'
  | 'build'
  | 'hammer'
  | 'hiss'
  | 'purr'
  | 'bark'
  | 'caw'
  | 'hoot'
  | 'sparks'
  | 'lute'
  | 'splash'
  | 'hojas'
  | 'burbujas'
  | 'creak'
  | 'chain'
  | 'squeak'
  | 'bats'
  | 'drip'
  | 'select'
  | 'deselect'
  | 'depart'
  | 'dawn'
  | 'night'
  | 'cheer'
  | 'impact'
  | 'hit'
  | 'horn'
  | 'swing'
  | 'thud'
  | 'zap'
  | 'boom'
  | 'arrow'
  | 'holy'
  | 'thunder'
  | 'roar'
  | 'whoosh'
  | 'tac'
  | 'glint'
  | 'parry'
  | 'para_naranja'
  | 'para_azul'
  | 'para_verde'
  | 'para_morado'
  | 'para_amarillo'
  | 'shimmer'
  | 'fanfare';

import { haptic } from '../platform/haptics';
import {
  PLAYLISTS,
  STINGS,
  STING_ORDER,
  TUNES,
  scaleStep,
  type Mood,
  type Sting,
  type Tune,
  type TuneId,
  type Voice,
} from './music';

export type { Mood, Sting } from './music';

const STORAGE_KEY = 'jarro:sonido';
const MUSIC_LEVEL = 0.55;
const FIRE = { x: 346, y: 272 };

/** La página no se ve (minimizada, otra pestaña, la app en segundo plano). */
const hidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

/** El filtro de la cámara lenta: frecuencia de corte abierto y cerrado (Hz). */
const SLOW_OPEN = 20000;
const SLOW_SHUT = 700;

/** Cuánta música va a la reverberación de la sala (la taberna es de madera: poca y corta). */
const REVERB_SEND = 0.26;

/** Dónde suena cada instrumento en estéreo (−1 izquierda, 1 derecha). */
const PAN = { cuerda: -0.3, flauta: 0.35, violin: 0.28, bajo: 0, perc: 0.15 } as const;
type Section = keyof typeof PAN;

/** Corcheas que dura la nota en `s` (hasta la siguiente nota o silencio). */
function holdOf(melody: (number | null)[], rests: Set<number>, s: number): number {
  let n = 1;
  while (s + n < melody.length && melody[s + n] === null && !rests.has(s + n)) n++;
  return n;
}

/** Muestras del anillo de la cuerda; promediar dos seguidas acorta el periodo en media. */
const stringPeriod = (note: number, sr: number) => Math.max(2, Math.round(sr / midi(note) + 0.5));

/** La nota del acorde (sobre `root`, con la tercera de la escala) que queda justo bajo `note`. */
export function chordBelow(note: number, root: number, scale: number[]): number {
  const chord = [root, scaleStep(root, scale, 2), root + 7].map((m) => m % 12);
  let n = note - 3;
  while (!chord.includes(n % 12)) n--;
  return n;
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private slowLp?: BiquadFilterNode;
  private slowed = false;
  private sfxBus!: GainNode;
  /** El volumen de la música y sus fundidos al cambiar de ambiente. */
  private musicBus!: GainNode;
  /** Lo que suma los instrumentos antes del volumen: baja mientras suena un remate. */
  private musicIn!: GainNode;
  /** Por dónde entra cada instrumento (con su sitio en el estéreo). */
  private sec!: Record<Section, GainNode>;
  /** Los remates (`sting`): con el volumen de la música, pero sin sus fundidos. */
  private stingBus!: GainNode;
  /** Cuándo sonó el último remate (para no amontonarlos). */
  private lastSting = -Infinity;
  /** Ambiente pedido que espera al final del compás para entrar (ver `setMood`). */
  private pending: Mood | null = null;
  private ambientBus!: GainNode;
  /** Volúmenes elegidos en Ajustes (0–1). */
  private levels = { music: 1, sfx: 1, ambient: 1 };
  private fireGain!: GainNode;
  private crickets!: GainNode;
  /** La lluvia: un ruido siseante y su filtro (cerrado mirando dentro de las salas). */
  private rainGain?: GainNode;
  /** El viento de fondo: sube con el que hace. */
  private windGain?: GainNode;
  /** Su filtro: más abierto (más «soplo») cuanto más sopla; cerrado con nieve o mirando dentro. */
  private windLp?: BiquadFilterNode;
  /** Las rachas: suben y bajan el viento de vez en cuando. */
  private gustGain?: GainNode;
  /** El silbido del viento fuerte (entre tablas y rendijas). */
  private whistle?: { gain: GainNode; bp: BiquadFilterNode };
  /** El tiempo que hace ahora (lo último que dijo la escena). */
  private wx = { rain: 0, wind: 0.15, storm: 0, snow: 0, fog: 0, outside: 1 };
  /** Cuánto cantan los grillos con este tiempo (se callan con lluvia, frío, niebla o vendaval). */
  private cricketWx = 1;
  private rainLp?: BiquadFilterNode;
  private noise!: AudioBuffer;
  private strings = new Map<number, AudioBuffer>();
  private enabled = true;
  private nextNote = 0;
  private mood: Mood = 'taberna';
  /** Tras la fiesta, a qué ambiente se vuelve. */
  private returnTo: Mood = 'taberna';
  private cur: { id: TuneId; rep: number } = { id: 'jarra', rep: 0 };
  /** Lo último que ha sonado (para no repetirlo enseguida). */
  private played: TuneId[] = ['jarra'];
  /**
   * Cómo se toca esta vez el tema: subido o bajado de tono, algo más rápido o más lento y con
   * otro instrumento al frente. Así el mismo tema no suena siempre igual.
   */
  private arr: { tr: number; tempo: number; lead: Voice } = { tr: 0, tempo: 1, lead: 'laud' };
  /** Hora del día (0 mañana – 1 noche): al atardecer, temas más tranquilos. */
  private hour = 0;
  /** Silencio entre temas: hasta cuándo solo se oye el ambiente. */
  private restUntil = 0;
  private musicStep = 0;
  private timers: number[] = [];
  private listeners = new Set<(on: boolean) => void>();

  constructor() {
    try {
      this.enabled = localStorage.getItem(STORAGE_KEY) !== 'off';
    } catch {
      this.enabled = true;
    }
  }

  get on(): boolean {
    return this.enabled;
  }

  subscribe(fn: (on: boolean) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Hay que llamarlo desde un gesto del usuario (los navegadores lo exigen). */
  unlock(): void {
    if (!this.enabled) return;
    if (!this.ctx) this.boot();
    else if (this.ctx.state === 'suspended' && !hidden()) void this.ctx.resume();
  }

  /** Con el juego minimizado o en segundo plano, todo calla; al volver, sigue donde iba. */
  private onVisibility = (): void => {
    const ctx = this.ctx;
    if (!ctx) return;
    if (hidden()) void ctx.suspend();
    else if (this.enabled && ctx.state === 'suspended') void ctx.resume();
  };

  toggle(): void {
    this.enabled = !this.enabled;
    try {
      localStorage.setItem(STORAGE_KEY, this.enabled ? 'on' : 'off');
    } catch {
      /* sin almacenamiento: no pasa nada */
    }
    if (this.enabled) this.unlock();
    if (this.ctx)
      this.master.gain.setTargetAtTime(this.enabled ? 0.9 : 0, this.ctx.currentTime, 0.08);
    this.listeners.forEach((fn) => fn(this.enabled));
  }

  /** Ajusta el ambiente según dónde mira la cámara. */
  listen(p: { x: number; y: number }): void {
    if (!this.ctx) return;
    const d = Math.hypot(p.x - FIRE.x, (p.y - FIRE.y) * 1.4);
    const fire = Math.max(0.04, 1 - d / 200) * 0.55;
    this.fireGain.gain.setTargetAtTime(fire, this.ctx.currentTime, 0.3);
    const outside = p.x < 120 || p.x > 410 || p.y < 120 ? 1 : 0.35;
    this.crickets.gain.setTargetAtTime(0.05 * outside * this.cricketWx, this.ctx.currentTime, 0.5);
  }

  /** Volúmenes de música, efectos y ambiente (0–1). */
  setLevels(l: { music: number; sfx: number; ambient: number }): void {
    this.levels = { ...l };
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(this.musicLevel(), now, 0.05);
    this.stingBus.gain.setTargetAtTime(this.musicLevel(), now, 0.05);
    this.sfxBus.gain.setTargetAtTime(l.sfx, now, 0.05);
    this.ambientBus.gain.setTargetAtTime(l.ambient, now, 0.05);
  }

  private musicLevel(): number {
    return MUSIC_LEVEL * this.levels.music;
  }

  /**
   * Cambia la música al ambiente pedido, con un fundido. Si no corre prisa, espera a que acabe
   * el compás que suena (no corta la frase a medias); la pelea, el asalto y la fiesta entran ya.
   */
  setMood(mood: Mood): void {
    const target = this.pending ?? this.mood;
    if (mood === target) return;
    // La fiesta suena entera; lo que pidan mientras tanto queda para después.
    if (this.mood === 'fiesta' && mood !== 'fiesta') {
      this.returnTo = mood;
      return;
    }
    if (mood === this.mood) {
      this.pending = null;
      return;
    }
    if (mood === 'fiesta') this.returnTo = target;
    this.pending = null;
    const ctx = this.ctx;
    const now = mood === 'asalto' || mood === 'combate' || mood === 'fiesta';
    if (!ctx || now || this.restUntil > ctx.currentTime) this.switchMood(mood);
    else this.pending = mood;
  }

  /**
   * Un remate corto por encima de la música (que baja mientras dura). Si llegan varios a la vez,
   * suena el más importante (`STING_ORDER`); dos seguidos, solo el primero.
   */
  sting(...kinds: Sting[]): void {
    const ctx = this.ctx;
    const kind = STING_ORDER.find((k) => kinds.includes(k));
    if (!ctx || !this.enabled || !kind || ctx.currentTime - this.lastSting < 2) return;
    this.lastSting = ctx.currentTime;
    const s = STINGS[kind];
    const t0 = ctx.currentTime + 0.08;
    const out = this.stingBus;
    let last = 0;
    s.melody.forEach((n, i) => {
      if (n === null) return;
      last = i;
      const len = holdOf(s.melody, s.rests, i);
      this.voice(s.voice, n, t0 + i * s.step, len * s.step, 1.15, out);
    });
    const total = s.melody.length * s.step;
    const tc = t0 + last * s.step;
    s.chord.forEach((m, i) => this.pluck(m, tc + 0.02 + i * 0.035, 0.11, out));
    if (s.drone !== undefined) this.drone(s.drone, t0, total, out, 0.03);
    if (s.drum) this.drum(t0, 0.18, out);
    // El tema baja mientras tanto y vuelve despacio al acabar.
    const g = this.musicIn.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setTargetAtTime(0.3, ctx.currentTime, 0.08);
    g.setTargetAtTime(1, t0 + total, 0.6);
  }

  /**
   * Cámara lenta: todo suena apagado y lejano, como bajo el agua (un filtro de graves sobre todo
   * lo que suena), con un soplo al entrar; al salir, se abre otra vez.
   */
  setSlow(on: boolean): void {
    if (on === this.slowed) return;
    this.slowed = on;
    const ctx = this.ctx;
    if (!ctx || !this.slowLp) return;
    const f = this.slowLp.frequency;
    f.cancelScheduledValues(ctx.currentTime);
    f.setTargetAtTime(on ? SLOW_SHUT : SLOW_OPEN, ctx.currentTime, on ? 0.06 : 0.12);
    if (on) this.play('whoosh', 0.35);
  }

  /** La hora del día (0 mañana – 1 noche): elige temas tranquilos al atardecer. */
  setHour(part: number): void {
    this.hour = part;
  }

  /** `at`: cuándo empieza el fundido (al acabar un compás, si se esperó; si no, ya). */
  private switchMood(mood: Mood, at?: number): void {
    // Abrir o cerrar el visor de una expedición: fundido largo (sin golpe); a la pelea, corto.
    const soft = (mood === 'expedicion' || this.mood === 'expedicion') && mood !== 'combate';
    this.mood = mood;
    this.restUntil = 0;
    this.start(this.pick(mood));
    this.musicStep = 0;
    const ctx = this.ctx;
    if (!ctx) return;
    // Fundido: baja, deja un respiro y entra el tema nuevo.
    const now = at ?? ctx.currentTime;
    const gap = soft
      ? 1.6
      : mood === 'asalto' || mood === 'combate' || mood === 'fiesta'
        ? 0.25
        : 0.7;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(0, now, soft ? 0.45 : 0.12);
    this.musicBus.gain.setTargetAtTime(this.musicLevel(), now + gap, soft ? 0.9 : 0.25);
    this.nextNote = now + gap;
  }

  /** Una tonada de celebración y luego vuelve lo que sonaba. */
  fanfare(): void {
    this.setMood('fiesta');
  }

  play(name: Sfx, volume = 1): void {
    haptic(name);
    // Cada vez, un pelo más agudo o más grave: lo que se repite (monedas, clics) no cansa.
    this.detune = 1 + (Math.random() - 0.5) * 0.08;
    try {
      this.sfx(name, volume);
    } finally {
      this.detune = 1;
    }
  }

  /**
   * Recoger (ui/CollectMark.tsx): un golpe por cada icono que llega a su marcador, cada uno un
   * semitono más agudo. `i` es cuál llega (0, 1, 2…): monedas, un cacharro de cocina, jarras o el
   * brillo de lo hecho en un taller.
   */
  gather(kind: 'oro' | 'pan' | 'jarra' | 'objeto', i: number, volume = 0.7): void {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    const t = ctx.currentTime + 0.005;
    const v = volume;
    const up = Math.pow(2, Math.min(i, 8) / 12);
    if (kind === 'oro') {
      this.ping(1318 * up, t, 0.25, 0.07 * v);
      this.ping(1760 * up, t + 0.05, 0.35, 0.05 * v);
    } else if (kind === 'pan') {
      // Cacharro: un golpe sordo de olla y su tintineo de metal.
      this.thump(t, 0.06 * v);
      this.ping(880 * up, t, 0.18, 0.045 * v);
      this.ping(1245 * up, t + 0.01, 0.12, 0.02 * v);
    } else if (kind === 'jarra') {
      // Jarras que chocan: madera y un vidrio agudo.
      this.tone('triangle', 420 * up, 260 * up, t, 0.05, 0.06 * v);
      this.ping(2093 * up, t + 0.02, 0.2, 0.03 * v);
    } else {
      [79, 86, 91].forEach((n, k) => this.ping(midi(n) * up, t + k * 0.05, 0.4, 0.03 * v));
    }
  }

  /**
   * La voz de quien habla (I1): un golpecito corto por cada pocas letras que se escriben, a la
   * altura de cada uno (Fausto, grave; Merlo, nasal; los héroes, según quién).
   */
  speak(pitch: number, volume = 0.5): void {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    const t = ctx.currentTime + 0.005;
    const f = pitch * (1 + (Math.random() - 0.5) * 0.12);
    this.tone('square', f, f * 0.85, t, 0.035, 0.018 * volume);
  }

  /** Cuánto se afinan arriba o abajo los efectos que suenan ahora (ver `play`). */
  private detune = 1;

  private sfx(name: Sfx, volume: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    const t = ctx.currentTime + 0.005;
    const v = volume;
    switch (name) {
      case 'click':
        this.tone('square', 760, 380, t, 0.045, 0.035 * v);
        break;
      case 'bell':
        // Campanilla de aviso: dos golpes, el segundo más agudo, con su eco.
        this.ping(1568, t, 0.5, 0.07 * v);
        this.ping(2349, t, 0.35, 0.025 * v);
        this.ping(2093, t + 0.13, 0.7, 0.07 * v);
        this.ping(3136, t + 0.13, 0.4, 0.02 * v);
        break;
      case 'tab':
        this.tone('triangle', 620, 620, t, 0.05, 0.06 * v);
        this.tone('triangle', 930, 930, t + 0.055, 0.07, 0.06 * v);
        break;
      case 'open':
        this.rustle(t, 0.16, 0.09 * v);
        this.rustle(t + 0.09, 0.1, 0.05 * v);
        break;
      case 'close':
        this.rustle(t, 0.09, 0.05 * v);
        this.tone('triangle', 520, 360, t, 0.08, 0.04 * v);
        break;
      case 'coin':
        this.ping(1318, t, 0.35, 0.09 * v);
        this.ping(1760, t + 0.08, 0.5, 0.08 * v);
        break;
      case 'build':
        for (let i = 0; i < 3; i++) {
          this.thump(t + i * 0.2, 0.18 * v);
          this.ping(2200 + i * 120, t + i * 0.2, 0.08, 0.025 * v);
        }
        this.ping(1318, t + 0.7, 0.4, 0.07 * v);
        this.ping(1760, t + 0.78, 0.6, 0.07 * v);
        break;
      case 'hammer':
        this.thump(t, 0.14 * v);
        this.ping(2000 + Math.random() * 500, t, 0.07, 0.03 * v);
        break;
      case 'purr':
        this.purr(t, 1.4, 0.22 * v);
        break;
      case 'caw':
        // «¡Cra, cra!»: al compás del pico del cuervo en la escena.
        this.kraa(t, 0.08 * v);
        this.kraa(t + 0.5, 0.07 * v);
        break;
      case 'bark':
        // Dos ladridos, al compás de la boca del perro en la escena.
        this.woof(t, 0.1 * v);
        this.woof(t + 0.8, 0.09 * v);
        break;
      case 'hoot':
        this.hoot(t, 0.32, 0.12 * v);
        this.hoot(t + 0.5, 0.55, 0.12 * v);
        break;
      case 'hiss':
        // El temple: un soplo de ruido agudo que se apaga despacio.
        this.burst(t, 0.7, 0.05 * v, 'highpass', 3200);
        this.burst(t + 0.05, 0.5, 0.03 * v, 'bandpass', 1800, 2);
        break;
      case 'sparks':
        for (let i = 0; i < 18; i++) this.crackle(t + Math.random() * 0.5, 0.25 * v);
        break;
      case 'lute':
        [62, 65, 69, 74].forEach((n, i) => this.pluck(n, t + i * 0.035, 0.35 * v));
        [74, 72, 69, 67, 69].forEach((n, i) => this.pluck(n, t + 0.45 + i * 0.22, 0.32 * v));
        break;
      case 'splash':
        this.splash(t, 0.14 * v);
        break;
      case 'burbujas':
        // Borboteo: glups cortos que suben de tono.
        for (let i = 0; i < 6; i++) {
          const f = 220 + Math.random() * 260;
          this.tone('sine', f, f * 2.1, t + i * 0.09 + Math.random() * 0.04, 0.08, 0.06 * v);
        }
        break;
      case 'hojas':
        // Hojarasca: tres roces cortos y agudos.
        for (let i = 0; i < 3; i++)
          this.burst(t + i * 0.09, 0.14, (0.05 - i * 0.012) * v, 'highpass', 3200, 0.7);
        break;
      case 'creak':
        this.creak(t, 0.5, 0.05 * v);
        break;
      case 'chain':
        // Cadenas que tintinean (eslabones que chocan, cada vez más flojo) y el crujido del gancho.
        for (let i = 0; i < 5; i++)
          this.ping(
            2300 + Math.random() * 900,
            t + i * 0.07 + Math.random() * 0.03,
            0.05,
            (0.035 - i * 0.005) * v,
          );
        this.creak(t + 0.05, 0.35, 0.035 * v);
        break;
      case 'squeak':
        this.tone('sine', 2600, 3300, t, 0.06, 0.04 * v);
        this.tone('sine', 2800, 3500, t + 0.1, 0.06, 0.04 * v);
        break;
      case 'bats':
        for (let i = 0; i < 12; i++) this.flap(t + i * 0.07, 0.06 * v);
        this.tone('sine', 5200, 6200, t + 0.1, 0.04, 0.02 * v);
        this.tone('sine', 5600, 6600, t + 0.4, 0.04, 0.02 * v);
        break;
      case 'drip':
        this.tone('sine', 1500, 600, t, 0.06, 0.02 * v);
        break;
      case 'select':
        this.pluck(74, t, 0.24 * v);
        this.pluck(81, t + 0.06, 0.16 * v);
        break;
      case 'deselect':
        this.pluck(69, t, 0.18 * v);
        break;
      case 'dawn':
        // Amanece: acorde de laúd que sube y unos pájaros.
        [50, 57, 62, 66, 69].forEach((n, i) => this.pluck(n, t + i * 0.09, 0.26 * v));
        for (let i = 0; i < 5; i++) {
          const at = t + 0.7 + i * 0.16 + (i > 2 ? 0.3 : 0);
          this.tone('sine', 3400 + (i % 2) * 500, 4300 + (i % 3) * 300, at, 0.07, 0.025 * v);
        }
        break;
      case 'hit':
        // Choque de acero: un golpe seco y un tintineo metálico.
        this.thump(t, 0.12 * v);
        this.ping(1800 + Math.random() * 900, t, 0.09, 0.05 * v);
        this.crackle(t, 0.12 * v);
        break;
      case 'swing':
        // Silbido del acero cortando el aire.
        this.burst(t, 0.18, 0.08 * v, 'bandpass', 2400, 3);
        this.tone('sine', 900, 300, t, 0.16, 0.02 * v);
        break;
      case 'whoosh':
        this.burst(t, 0.22, 0.07 * v, 'bandpass', 900, 1.5);
        break;
      case 'thud':
        // Golpe sordo: escudo, garrote, maza.
        this.thump(t, 0.25 * v);
        this.tone('sine', 120, 50, t, 0.18, 0.12 * v);
        this.crackle(t + 0.01, 0.1 * v);
        break;
      case 'zap':
        // Magia: barrido agudo con brillo.
        this.tone('square', 1800, 500, t, 0.14, 0.025 * v);
        this.tone('sine', 2600, 3400, t, 0.12, 0.03 * v);
        break;
      case 'boom':
        // Explosión de fuego.
        this.burst(t, 0.45, 0.22 * v, 'lowpass', 900);
        this.tone('sine', 160, 40, t, 0.35, 0.18 * v);
        for (let i = 0; i < 6; i++) this.crackle(t + 0.05 + Math.random() * 0.3, 0.2 * v);
        break;
      case 'arrow':
        this.tone('triangle', 1200, 1900, t, 0.05, 0.03 * v);
        this.burst(t + 0.02, 0.12, 0.04 * v, 'highpass', 3000);
        break;
      case 'holy':
        // Luz sagrada: acorde brillante de campanillas.
        [76, 81, 88].forEach((n, i) => this.ping(midi(n), t + i * 0.05, 0.6, 0.035 * v));
        break;
      case 'thunder':
        this.burst(t, 0.08, 0.3 * v, 'highpass', 1800);
        this.burst(t + 0.04, 0.9, 0.2 * v, 'lowpass', 300);
        this.tone('sine', 90, 30, t, 0.7, 0.14 * v);
        break;
      case 'roar':
        // Grito del jefe.
        this.tone('sawtooth', 110, 80, t, 0.5, 0.06 * v);
        this.tone('sawtooth', 165, 120, t, 0.5, 0.04 * v);
        this.burst(t, 0.45, 0.05 * v, 'bandpass', 500, 1);
        break;
      case 'horn':
        // Cuerno de alarma: ¡asalto!
        this.tone('sawtooth', 147, 165, t, 0.55, 0.07 * v);
        this.tone('sawtooth', 147, 196, t + 0.6, 0.8, 0.08 * v);
        this.tone('sine', 294, 392, t + 0.6, 0.8, 0.04 * v);
        break;
      case 'impact':
        // El rótulo del título cae: golpe grave, crujido de madera y polvo.
        this.thump(t, 0.6 * v);
        this.tone('sine', 140, 38, t, 0.4, 0.35 * v);
        for (let i = 0; i < 10; i++) this.crackle(t + Math.random() * 0.25, 0.3 * v);
        this.pluck(38, t + 0.05, 0.25 * v);
        break;
      case 'night':
        // Cae la noche: dos notas graves y el búho a lo lejos.
        [45, 40].forEach((n, i) => this.pluck(n, t + i * 0.35, 0.22 * v));
        this.hoot(t + 0.6, 0.4, 0.07 * v);
        this.hoot(t + 1.1, 0.6, 0.07 * v);
        break;
      case 'cheer':
        // Brindis en la barra: jarras que chocan y una tonada alegre.
        for (let i = 0; i < 4; i++) this.ping(2600 + i * 180, t + i * 0.06, 0.12, 0.04 * v);
        [62, 66, 69, 74, 69, 74, 78].forEach((n, i) => this.pluck(n, t + 0.25 + i * 0.12, 0.3 * v));
        this.thump(t + 0.25, 0.1 * v);
        this.thump(t + 0.61, 0.1 * v);
        break;
      // Los hallazgos de las expediciones, por rareza (EX18): común, bueno, raro y legendario.
      case 'tac':
        // Algo cae en la mochila: un golpecito de madera.
        this.tone('triangle', 520, 300, t, 0.05, 0.06 * v);
        this.crackle(t, 0.06 * v);
        break;
      case 'parry':
        // ¡Parado! (R3, 4c): choque de acero que resuena y un destello que sube.
        this.thump(t, 0.18 * v);
        this.ping(2200, t, 0.35, 0.07 * v);
        this.ping(3300, t + 0.01, 0.25, 0.04 * v);
        this.tone('sine', 900, 1800, t + 0.04, 0.18, 0.03 * v);
        this.ping(midi(91), t + 0.09, 0.4, 0.03 * v);
        break;
      // Las demás reacciones, cada color a lo suyo (el rojo, el acero de arriba). Acaban todas en la
      // misma campanilla (`midi(91)`): la señal de que ha salido bien.
      case 'para_naranja':
        // Lo que vuela: rebota y se va silbando.
        this.tone('triangle', 1500, 700, t, 0.05, 0.15 * v);
        this.tone('sine', 1100, 3000, t + 0.03, 0.26, 0.075 * v);
        this.burst(t + 0.03, 0.22, 0.05 * v, 'bandpass', 2600, 2);
        this.ping(midi(91), t + 0.12, 0.4, 0.03 * v);
        break;
      case 'para_azul':
        // Lo que da a todos: un trueno corto que se rompe contra el escudo.
        this.thump(t, 0.24 * v);
        this.burst(t, 0.4, 0.2 * v, 'lowpass', 420);
        this.tone('sine', 110, 55, t, 0.4, 0.12 * v);
        this.ping(1100, t + 0.02, 0.4, 0.035 * v);
        this.ping(midi(91), t + 0.12, 0.45, 0.035 * v);
        break;
      case 'para_verde':
        // El veneno: burbujas que suben y la campanilla de estar limpio.
        [420, 560, 740].forEach((f, i) =>
          this.tone('sine', f, f * 1.7, t + i * 0.05, 0.07, 0.07 * v),
        );
        [79, 84, 91].forEach((n, i) => this.ping(midi(n), t + 0.12 + i * 0.06, 0.45, 0.04 * v));
        break;
      case 'para_morado':
        // Lo que ata: la cadena que salta, eslabón a eslabón.
        this.thump(t, 0.14 * v);
        [2700, 2300, 1900, 2500, 1700].forEach((f, i) => {
          this.tone('square', f, f * 0.8, t + i * 0.035, 0.05, 0.045 * v);
          this.burst(t + i * 0.035, 0.03, 0.14 * v, 'bandpass', 3400, 2);
        });
        this.ping(midi(91), t + 0.2, 0.4, 0.03 * v);
        break;
      case 'para_amarillo':
        // Cortar lo que prepara: un golpe seco, sin cola.
        this.thump(t, 0.3 * v);
        this.tone('square', 320, 120, t, 0.06, 0.06 * v);
        this.burst(t, 0.05, 0.16 * v, 'bandpass', 1500, 1);
        this.ping(midi(91), t + 0.1, 0.25, 0.035 * v);
        break;
      case 'glint':
        // Destello: dos campanillas agudas.
        this.ping(midi(88), t, 0.25, 0.04 * v);
        this.ping(midi(95), t + 0.07, 0.35, 0.035 * v);
        break;
      case 'shimmer':
        // Brillo azul: arpegio de campanillas que sube y se queda vibrando.
        [79, 83, 86, 91, 95].forEach((n, i) => this.ping(midi(n), t + i * 0.06, 0.7, 0.03 * v));
        this.tone('sine', 1400, 2200, t, 0.5, 0.012 * v);
        break;
      case 'fanfare':
        // Legendario: un silencio corto y la fanfarria de metales, con su campanada.
        [55, 59, 62].forEach((n) =>
          this.tone('sawtooth', midi(n), midi(n), t + 0.25, 0.22, 0.03 * v),
        );
        [60, 64, 67].forEach((n) =>
          this.tone('sawtooth', midi(n), midi(n), t + 0.5, 0.22, 0.03 * v),
        );
        [67, 71, 74, 79].forEach((n) =>
          this.tone('sawtooth', midi(n), midi(n), t + 0.75, 0.9, 0.028 * v),
        );
        [86, 91, 95].forEach((n, i) => this.ping(midi(n), t + 0.75 + i * 0.05, 1.2, 0.035 * v));
        this.thump(t + 0.75, 0.12 * v);
        break;
      case 'depart':
        // Pequeña fanfarria de laúd: el grupo sale a la aventura.
        [50, 57, 62].forEach((n, i) => this.pluck(n, t + i * 0.02, 0.3 * v));
        [69, 74].forEach((n, i) => this.pluck(n, t + 0.18 + i * 0.16, 0.34 * v));
        [74, 78, 81, 86].forEach((n, i) => this.pluck(n, t + 0.52 + i * 0.03, 0.28 * v));
        this.thump(t + 0.52, 0.08 * v);
        break;
    }
  }

  /** El tiempo que hace (lo manda la escena): la lluvia, más o menos fuerte y apagada. */
  weather(w: {
    rain: number;
    wind: number;
    storm: number;
    outside: number;
    snow?: number;
    fog?: number;
  }): void {
    this.wx = { snow: 0, fog: 0, ...w };
    if (!this.ctx || !this.rainGain || !this.rainLp) return;
    const now = this.ctx.currentTime;
    const snow = w.snow ?? 0;
    const fog = w.fog ?? 0;
    this.rainGain.gain.setTargetAtTime(w.rain * 0.22 * (0.45 + 0.55 * w.outside), now, 0.6);
    this.rainLp.frequency.setTargetAtTime(900 + 4200 * w.outside, now, 0.4);
    // El viento: un susurro con calma; con rachas, un soplo que se oye (menos mirando dentro).
    // Con nieve, más apagado y quieto; con niebla, casi nada. Con vendaval, además, silba.
    const hush = (1 - 0.35 * snow) * (1 - 0.7 * fog);
    this.windGain?.gain.setTargetAtTime(
      (0.02 + Math.max(0, w.wind - 0.2) * 0.16 * (0.5 + 0.5 * w.outside)) * hush,
      now,
      0.8,
    );
    this.windLp?.frequency.setTargetAtTime(
      (260 + w.wind * 900) * (1 - 0.45 * snow) * (0.6 + 0.4 * w.outside),
      now,
      1,
    );
    this.whistle?.gain.gain.setTargetAtTime(
      Math.max(0, w.wind - 0.5) * 0.9 * (1 - 0.6 * snow) * (0.4 + 0.6 * w.outside),
      now,
      1,
    );
    // Los grillos se callan con lluvia, con nieve (hace frío) y con vendaval; con niebla, menos.
    this.cricketWx =
      (1 - Math.min(1, w.rain * 2)) *
      (1 - Math.min(1, snow * 2)) *
      (1 - 0.5 * fog) *
      (1 - Math.max(0, w.wind - 0.5) * 1.6);
    this.crickets.gain.setTargetAtTime(0.02 * Math.max(0, this.cricketWx), now, 1);
  }

  /**
   * El repiqueteo de la lluvia: seis segundos (en bucle) de gotas sueltas, cada una un golpecito
   * de ruido muy corto con su tono, de fuerzas muy distintas (muchas flojas, pocas fuertes),
   * sobre un fondo suave. Se calcula una vez al arrancar.
   */
  private rainBuffer(): AudioBuffer {
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 6);
    const b = ctx.createBuffer(1, len, sr);
    const out = b.getChannelData(0);
    // Fondo: ruido suavizado (sin la parte más aguda, que es la que «chisporrotea»).
    let lp = 0;
    for (let i = 0; i < len; i++) {
      lp += (Math.random() * 2 - 1 - lp) * 0.35;
      out[i] = lp * 0.18;
    }
    // Gotas.
    const drops = 6 * 900;
    for (let d = 0; d < drops; d++) {
      const at = Math.floor(Math.random() * len);
      const amp = 0.08 + Math.pow(Math.random(), 4) * 0.9;
      const dur = Math.floor(sr * (0.002 + Math.random() * 0.006));
      const f = (1200 + Math.random() * 4200) / sr;
      let n = 0;
      for (let i = 0; i < dur; i++) {
        const env = Math.exp((-5 * i) / dur);
        n += (Math.random() * 2 - 1 - n) * 0.5;
        const v = (n * 0.7 + Math.sin(2 * Math.PI * f * i) * 0.5) * amp * env;
        out[(at + i) % len]! += v;
      }
    }
    let peak = 0;
    for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(out[i]!));
    for (let i = 0; i < len; i++) out[i]! /= peak || 1;
    return b;
  }

  /**
   * Las rachas: cada pocos segundos el viento crece y se va, y el silbido sube y baja de tono
   * con él. Con calma apenas se notan; con vendaval o tormenta, empujan.
   */
  private gustLoop(): void {
    const ctx = this.ctx;
    if (!ctx || !this.gustGain || !this.whistle) return;
    const w = this.wx.wind * (1 - 0.5 * this.wx.snow);
    const t = ctx.currentTime;
    const up = 0.5 + Math.random() * 1.2;
    const down = 1 + Math.random() * 2.5;
    const peak = 1 + w * (0.6 + Math.random() * 1.1);
    const g = this.gustGain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(peak, t + up);
    g.linearRampToValueAtTime(0.75 + Math.random() * 0.3, t + up + down);
    const f = this.whistle.bp.frequency;
    const base = 650 + Math.random() * 500;
    f.cancelScheduledValues(t);
    f.setValueAtTime(f.value, t);
    f.linearRampToValueAtTime(base * (1 + w * 0.6), t + up);
    f.linearRampToValueAtTime(base * 0.85, t + up + down);
    // Con más viento, rachas más seguidas.
    const next = (up + down) * 1000 + (1 - w) * (2000 + Math.random() * 5000);
    this.timers.push(window.setTimeout(() => this.gustLoop(), next));
  }

  /** Gotas: con lluvia, golpecitos sueltos en charcos y tejas (más cuanto más llueve). */
  private dripLoop(): void {
    const ctx = this.ctx;
    if (!ctx || !this.rainLp) return;
    const rain = this.wx.rain;
    if (rain > 0.05) {
      const n = 1 + Math.floor(Math.random() * (1 + rain * 3));
      for (let i = 0; i < n; i++) {
        const t = ctx.currentTime + Math.random() * 0.2;
        const f = 1800 + Math.random() * 2600;
        this.tone(
          'sine',
          f,
          f * 0.55,
          t,
          0.025 + Math.random() * 0.03,
          0.18 + Math.random() * 0.2,
          this.rainLp,
        );
      }
    }
    this.timers.push(
      window.setTimeout(() => this.dripLoop(), rain > 0.05 ? 90 + Math.random() * 260 : 1000),
    );
  }

  /**
   * Un trueno dentro de `delay` segundos: si cae cerca (poco retraso), un chasquido seco
   * primero; luego el retumbo grave, que va y viene y se apaga en unos segundos.
   */
  thunder(delay: number, power: number): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + Math.max(0, delay);
    const p = Math.max(0.15, Math.min(1, power));
    if (delay < 1.2) {
      // Cerca: un restallido que rasga (unos chasquidos agudos muy seguidos, cada vez más flojos)
      // y enseguida el estampido grave, antes del retumbo.
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2200;
      const cg = this.gain(1, this.ambientBus);
      hp.connect(cg);
      let at = t0;
      for (let i = 0; i < 7; i++) {
        const crack = this.noiseSource();
        const g = ctx.createGain();
        g.gain.value = 0;
        const v = 0.55 * p * Math.pow(0.72, i) * (0.7 + Math.random() * 0.3);
        const d = 0.012 + Math.random() * 0.03;
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(v, at + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0005, at + d);
        crack.connect(g).connect(hp);
        crack.start(at, Math.random());
        crack.stop(at + d + 0.02);
        at += 0.015 + Math.random() * 0.05;
      }
      const boom = this.noiseSource();
      const blp = ctx.createBiquadFilter();
      blp.type = 'lowpass';
      blp.frequency.setValueAtTime(260, t0 + 0.06);
      blp.frequency.exponentialRampToValueAtTime(70, t0 + 1.6);
      const bg = this.gain(0, this.ambientBus);
      bg.gain.setValueAtTime(0, t0 + 0.05);
      bg.gain.linearRampToValueAtTime(1.1 * p, t0 + 0.09);
      bg.gain.exponentialRampToValueAtTime(0.001, t0 + 1.8);
      boom.connect(blp).connect(bg);
      boom.start(t0 + 0.05);
      boom.stop(t0 + 1.9);
      this.tone('sine', 70, 32, t0 + 0.05, 1, 0.35 * p, this.ambientBus);
    }
    const rumble = this.noiseSource(true);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(320, t0);
    lp.frequency.exponentialRampToValueAtTime(90, t0 + 3.5);
    const g = this.gain(0, this.ambientBus);
    const len = 2.8 + p * 2;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.9 * p, t0 + 0.12);
    // Va y viene: unos cuantos golpes de retumbo antes de apagarse.
    for (let i = 1; i < 6; i++) {
      const at = t0 + 0.12 + (i * len) / 7;
      g.gain.linearRampToValueAtTime(0.9 * p * (1 - i / 6) * (0.5 + Math.random() * 0.5), at);
    }
    g.gain.linearRampToValueAtTime(0, t0 + len);
    rumble.connect(lp).connect(g);
    rumble.start(t0);
    rumble.stop(t0 + len + 0.1);
  }

  // ---------- Arranque y ambiente ----------

  private boot(): void {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibility);
      window.addEventListener('pagehide', this.onVisibility);
      window.addEventListener('pageshow', this.onVisibility);
    }
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    // El filtro de la cámara lenta: abierto del todo salvo mientras dura (ver `setSlow`).
    this.slowLp = ctx.createBiquadFilter();
    this.slowLp.type = 'lowpass';
    this.slowLp.frequency.value = SLOW_OPEN;
    this.master.connect(this.slowLp).connect(comp).connect(ctx.destination);
    this.sfxBus = this.gain(this.levels.sfx, this.master);
    this.musicBus = this.gain(this.musicLevel(), this.master);
    // Los agudos de todo el conjunto, más suaves: es música para tenerla de fondo horas.
    const warm = ctx.createBiquadFilter();
    warm.type = 'highshelf';
    warm.frequency.value = 1800;
    warm.gain.value = -3;
    warm.connect(this.musicBus);
    this.musicIn = this.gain(1, warm);
    const panned = (p: number): GainNode => {
      const g = ctx.createGain();
      // Sin `StereoPanner` (navegadores viejos), todo al centro.
      if (typeof ctx.createStereoPanner !== 'function') g.connect(this.musicIn);
      else {
        const sp = ctx.createStereoPanner();
        sp.pan.value = p;
        g.connect(sp).connect(this.musicIn);
      }
      return g;
    };
    this.sec = {
      cuerda: panned(PAN.cuerda),
      flauta: panned(PAN.flauta),
      violin: panned(PAN.violin),
      bajo: panned(PAN.bajo),
      perc: panned(PAN.perc),
    };
    this.stingBus = this.gain(this.musicLevel(), this.master);
    // La sala: una reverberación corta, de madera, tras el volumen (los fundidos dejan su cola).
    if (typeof ctx.createConvolver === 'function') {
      const conv = ctx.createConvolver();
      conv.buffer = this.roomImpulse();
      conv.connect(this.master);
      const send = this.gain(REVERB_SEND, conv);
      this.musicBus.connect(send);
      this.stingBus.connect(send);
    }
    this.ambientBus = this.gain(this.levels.ambient, this.master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // Fuego: rumor grave + chasquidos.
    this.fireGain = this.gain(0.3, this.ambientBus);
    const rumble = this.noiseSource(true);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    rumble.connect(lp).connect(this.gain(0.35, this.fireGain));
    rumble.start();
    const crackleLoop = () => {
      if (!this.ctx) return;
      const n = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++)
        this.crackle(this.ctx.currentTime + Math.random() * 0.15, 0.6, this.fireGain);
      this.timers.push(window.setTimeout(crackleLoop, 80 + Math.random() * 260));
    };
    crackleLoop();

    // Viento.
    const wind = this.noiseSource(true);
    const wf = ctx.createBiquadFilter();
    wf.type = 'lowpass';
    wf.frequency.value = 420;
    this.windLp = wf;
    const wg = this.gain(0.025, this.ambientBus);
    this.windGain = wg;
    this.gustGain = this.gain(1, wg);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoAmt = this.gain(0.018);
    lfo.connect(lfoAmt).connect(wg.gain);
    lfo.start();
    wind.connect(wf).connect(this.gustGain);
    wind.start();
    // Silbido: el mismo soplo por un filtro estrecho que se mueve con cada racha.
    const whistle = this.noiseSource(true);
    const wbp = ctx.createBiquadFilter();
    wbp.type = 'bandpass';
    wbp.frequency.value = 900;
    wbp.Q.value = 9;
    const wsg = this.gain(0, this.gustGain);
    whistle.connect(wbp).connect(wsg);
    whistle.start();
    this.whistle = { gain: wsg, bp: wbp };
    this.gustLoop();

    // Lluvia: un repiqueteo de miles de gotas (no un siseo, que suena a radio sin sintonizar)
    // que se apaga con un paso bajo si se mira dentro, y un rumor grave debajo. Callada hasta
    // que llueve (ver `weather`).
    this.rainGain = this.gain(0, this.ambientBus);
    this.rainLp = ctx.createBiquadFilter();
    this.rainLp.type = 'lowpass';
    this.rainLp.frequency.value = 5000;
    const patter = ctx.createBufferSource();
    patter.buffer = this.rainBuffer();
    patter.loop = true;
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 6500;
    // Las gotas dejan huecos: suena más flojo que un siseo continuo, de ahí el refuerzo.
    patter.connect(soft).connect(this.gain(3.5, this.rainLp));
    this.rainLp.connect(this.rainGain);
    patter.start();
    this.dripLoop();
    const body = this.noiseSource(true);
    const bp = ctx.createBiquadFilter();
    bp.type = 'lowpass';
    bp.frequency.value = 320;
    body.connect(bp).connect(this.gain(0.45, this.rainGain));
    body.start();

    // Grillos: dos osciladores con trinos programados.
    this.crickets = this.gain(0.02, this.ambientBus);
    for (const [freq, period] of [
      [4300, 0.9],
      [3900, 1.3],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.frequency.value = freq;
      const g = this.gain(0, this.crickets);
      osc.connect(g);
      osc.start();
      const chirp = () => {
        if (!this.ctx) return;
        const t = this.ctx.currentTime + 0.05;
        for (let k = 0; k < 3; k++) {
          g.gain.setValueAtTime(0, t + k * 0.06);
          g.gain.linearRampToValueAtTime(0.5, t + k * 0.06 + 0.01);
          g.gain.linearRampToValueAtTime(0, t + k * 0.06 + 0.04);
        }
        this.timers.push(window.setTimeout(chirp, (period + Math.random() * 0.6) * 1000));
      };
      chirp();
    }

    // Música.
    this.nextNote = ctx.currentTime + 1.5;
    this.timers.push(window.setInterval(() => this.scheduleMusic(), 120));
  }

  private scheduleMusic(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    // Un rato sin música entre tema y tema: solo el fuego, el viento y los grillos.
    if (this.restUntil > ctx.currentTime) {
      // Si piden otro ambiente en el silencio, entra ya (no hay frase que cortar).
      if (this.pending) {
        const m = this.pending;
        this.pending = null;
        this.switchMood(m);
        return;
      }
      this.nextNote = Math.max(this.nextNote, this.restUntil);
      return;
    }
    // Tras un tirón del juego, sigue desde ahora: si no, las notas atrasadas saldrían de golpe.
    if (this.nextNote < ctx.currentTime) this.nextNote = ctx.currentTime + 0.05;
    while (this.nextNote < ctx.currentTime + 0.4) {
      const tune: Tune = TUNES[this.cur.id];
      // Con partes (A, B…), cada una suena dos veces seguidas: una vuelta es AABB.
      const part = tune.melody.length / tune.parts;
      const len = tune.parts > 1 ? tune.melody.length * 2 : tune.melody.length;
      const s = this.musicStep;
      const t = this.nextNote;
      const block = Math.floor(s / part);
      const idx = tune.parts > 1 ? Math.floor(block / 2) * part + (s % part) : s;
      // La segunda vez de cada parte ya va con adornos (cuenta como otra vuelta).
      const rep = tune.parts > 1 ? this.cur.rep * 2 + (block % 2) : this.cur.rep;
      // Un cambio de ambiente pedido entra al empezar el compás siguiente (o en el respiro).
      if (this.pending && (s >= len || idx % tune.bar === 0)) {
        const m = this.pending;
        this.pending = null;
        this.switchMood(m, t);
        continue;
      }
      if (s < len) this.playStep(tune, idx, t, rep);
      this.musicStep++;
      this.nextNote += tune.step / this.arr.tempo;
      if (this.musicStep >= len + tune.breath) {
        this.musicStep = 0;
        this.cur.rep++;
        if (this.cur.rep >= tune.repeats) {
          this.nextTune();
          if (this.restUntil > ctx.currentTime) return;
        }
      }
    }
  }

  private nextTune(): void {
    if (this.mood === 'fiesta') {
      this.switchMood(this.returnTo);
      return;
    }
    // En la taberna (y de camino), a veces se calla un rato antes del siguiente.
    const quiet = this.mood === 'taberna' || this.mood === 'libre' || this.mood === 'expedicion';
    if (quiet && this.ctx && Math.random() < 0.7)
      this.restUntil = this.nextNote + 10 + Math.random() * 20;
    this.start(this.pick(this.mood));
  }

  /**
   * El siguiente tema del ambiente: al azar, sin repetir los últimos (media lista) y, al atardecer, mejor
   * uno tranquilo (y uno alegre por la mañana).
   */
  private pick(mood: Mood): TuneId {
    const list = PLAYLISTS[mood];
    if (list.length === 1) return list[0]!;
    // Fuera la última mitad de la lista que ha sonado: ninguno vuelve hasta pasados unos cuantos.
    const recent = this.played
      .filter((id) => list.includes(id))
      .slice(-Math.floor(list.length / 2));
    const fresh = list.filter((id) => !recent.includes(id));
    const pool = fresh.length ? fresh : list;
    const evening = this.hour > 0.62;
    const weight = (id: TuneId) => (!!TUNES[id].calm === evening ? 3 : 1);
    let r = Math.random() * pool.reduce((a, id) => a + weight(id), 0);
    for (const id of pool) {
      r -= weight(id);
      if (r <= 0) return id;
    }
    return pool[0]!;
  }

  /** Empieza un tema con un arreglo nuevo. */
  private start(id: TuneId): void {
    const tune = TUNES[id];
    this.cur = { id, rep: 0 };
    this.played = [...this.played.slice(-23), id];
    const urgent = this.urgent();
    const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]!;
    // La mitad de las veces, con su instrumento; si no, otro al frente.
    const others: Voice[] = (['laud', 'flauta', 'violin'] as Voice[]).filter(
      (v) => v !== tune.voice,
    );
    this.arr = urgent
      ? { tr: 0, tempo: 1, lead: tune.voice }
      : {
          tr: pick([0, 0, -2, -3]),
          tempo: 0.94 + Math.random() * 0.12,
          lead: Math.random() < 0.5 ? tune.voice : pick(others),
        };
  }

  /** Ambientes de prisa: el tema suena siempre en su tono, su tempo y con su instrumento. */
  private urgent(): boolean {
    const m = this.mood;
    return m === 'asalto' || m === 'combate' || m === 'tension' || m === 'fiesta';
  }

  /** Corcheas que dura la nota en `s` (hasta la siguiente nota o silencio). */
  private hold(tune: Tune, s: number): number {
    return holdOf(tune.melody, tune.rests, s);
  }

  /**
   * Una corchea del tema. La primera vuelta suena tal cual; las siguientes varían: adornos,
   * notas de paso, el bajo arpegiado, una segunda voz en terceras o otro instrumento doblando.
   * Todo va subido o bajado de tono según el arreglo de esta vez (`arr.tr`).
   */
  private playStep(tune: Tune, s: number, t: number, rep: number): void {
    // La cuerda que acompaña (adornos, segundas voces, rasgueos) a un lado; el bajo, al centro.
    const bus = this.sec.cuerda;
    const low = this.sec.bajo;
    const bar = Math.floor(s / tune.bar);
    const inBar = s % tune.bar;
    const n = tune.melody[s];
    const tr = this.arr.tr;
    // En los temas largos, cada parte la lleva un instrumento.
    const lead = tune.voices?.[Math.floor(s / (tune.melody.length / tune.parts))] ?? this.arr.lead;
    const step = tune.step / this.arr.tempo;
    // El acompañamiento de cuerda (bajo, rasgueos, segundas voces) va por debajo de la melodía,
    // y más aún si la lleva la flauta o el violín, que suenan más suaves que el laúd.
    const acc = (v: number) => v * (lead === 'laud' ? 0.5 : 0.32);
    const half = Math.floor(tune.bar / 2);
    const bass = tune.bass[bar % tune.bass.length]!;
    if (n) {
      const len = this.hold(tune, s);
      const dur = len * step;
      // El compás respira: pesa el primer golpe, algo menos el del medio y poco los demás.
      const accent = inBar === 0 ? 1 : inBar === half ? 0.9 : 0.75;
      // El violín, una octava abajo (como una viola) salvo con prisa: arriba, a la larga, cansa.
      const oct = lead === 'violin' && !this.urgent() ? -12 : 0;
      this.voice(lead, n + tr + oct, t, dur, accent);
      if (rep % 2 === 1 && len >= 2) {
        // Segunda vuelta: la flauta dobla al laúd al unísono, o el laúd acompaña por debajo con
        // una nota del acorde (no terceras fijas, que chocan con el bajo).
        if (lead === 'laud') this.flute(n + tr, t, dur * 0.9, 0.016, this.sec.flauta);
        else if (inBar === 0 || inBar === half)
          this.pluck(chordBelow(n, bass[0], tune.scale) + tr, t, acc(0.12), bus);
      }
    }

    if (tune.drone && inBar === 0) this.drone(bass[0] + tr, t, tune.bar * step, low);
    if (tune.ostinato) this.pluck(tune.ostinato[inBar % tune.ostinato.length]! + tr, t, 0.1, low);
    else if (rep % 2 === 1) {
      // Bajo arpegiado, sobre los pulsos del compás: de 6, larga y corta (0·2, 3·5); de 8, a pares.
      const beats = tune.bar === 6 ? [0, 2, 3, 5] : [0, 2, 4, 6];
      const k = beats.indexOf(inBar);
      if (k === 0) this.pluck(bass[0] + tr, t, acc(0.3), low);
      else if (k === 2) this.pluck(bass[0] + tr + 12, t, acc(0.15), low);
      else if (k > 0) this.pluck(bass[1] + tr, t, acc(0.11), low);
    } else {
      if (inBar === 0) this.pluck(bass[0] + tr, t, acc(0.32), low);
      if (inBar === half) this.pluck(bass[1] + tr, t, acc(0.2), low);
    }
    if (inBar === 0 && bar % 2 === 0 && !tune.ostinato && lead === 'laud') {
      // Rasgueo, por debajo de la melodía. La tercera, la de la escala: mayor o menor.
      const root = bass[0] + (bass[0] < 48 ? 12 : 0);
      [root, scaleStep(root, tune.scale, 2), root + 7].forEach((m, i) =>
        this.pluck(m + tr, t + i * 0.025, acc(0.07), bus),
      );
    }
    const d = tune.drum?.[inBar];
    if (d === 'X') this.drum(t, 0.16);
    else if (d === 'x') this.drum(t, 0.08);
    else if (!tune.drum && !tune.calm && rep > 0) {
      // Temas alegres sin percusión: desde la segunda vuelta entra un pandero suave.
      if (inBar === 0) this.drum(t, 0.07);
      else if (inBar === half) this.drum(t, 0.045);
    }
    if (tune.shaker?.[inBar] === 'x') this.shaker(t, 0.03);
  }

  /**
   * Una nota del instrumento que lleva la melodía (`k`: algo más suave para los adornos). Sin
   * `out`, cada uno por su sitio del estéreo.
   */
  private voice(v: Voice, note: number, t: number, dur: number, k: number, out?: AudioNode): void {
    if (v === 'flauta') this.flute(note, t, dur, 0.06 * k, out ?? this.sec.flauta);
    else if (v === 'violin') this.fiddle(note, t, dur, 0.05 * k, out ?? this.sec.violin);
    else this.pluck(note, t, 0.28 * k, out ?? this.sec.cuerda);
  }

  /**
   * La respuesta de una sala de madera: ruido que se apaga en algo más de un segundo, cada vez
   * más oscuro (los agudos se los comen las vigas antes), distinto en cada oído.
   */
  private roomImpulse(): AudioBuffer {
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 1.4);
    const pre = Math.floor(sr * 0.012);
    const b = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let y = 0;
      for (let i = pre; i < len; i++) {
        const p = (i - pre) / (len - pre);
        const a = 0.25 + 0.6 * p;
        y = y * a + (Math.random() * 2 - 1) * (1 - a);
        d[i] = y * Math.pow(1 - p, 3);
      }
    }
    return b;
  }

  // ---------- Instrumentos ----------
  // Cada ganancia nace a 0: por defecto vale 1 y, si la nota arranca una muestra antes que su
  // envolvente, se oye un chasquido.

  private stringBuffer(note: number): AudioBuffer {
    let b = this.strings.get(note);
    if (b) return b;
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * (note < 55 ? 2.4 : 1.8));
    b = ctx.createBuffer(1, len, sr);
    const out = b.getChannelData(0);
    const period = stringPeriod(note, sr);
    const ring = new Float32Array(period);
    // La cuerda pellizcada a un séptimo de su largo (un triángulo, no ruido): redonda y con el
    // mismo timbre en todas las notas.
    const peak = period / 7;
    for (let i = 0; i < period; i++)
      ring[i] = i < peak ? i / peak : 1 - (i - peak) / (period - peak);
    const mean = ring.reduce((a, v) => a + v, 0) / period;
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const idx = i % period;
      const cur = ring[idx]!;
      ring[idx] = mean + 0.996 * (0.5 * (cur + ring[(idx + 1) % period]!) - mean);
      prev = prev * 0.2 + (cur - mean) * 0.8;
      out[i] = prev;
    }
    this.strings.set(note, b);
    return b;
  }

  private pluck(note: number, t: number, vol: number, bus: AudioNode = this.sfxBus): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.stringBuffer(note);
    // El anillo solo da periodos de muestras enteras: la velocidad corrige lo que falta para
    // afinar (sin esto, los agudos se iban hasta 30 cents, cada nota a su manera).
    src.playbackRate.value =
      (midi(note) * (stringPeriod(note, ctx.sampleRate) - 0.5)) / ctx.sampleRate;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, t + (note < 55 ? 2.2 : 1.6));
    src.connect(g).connect(bus);
    src.start(t);
  }

  /** Flauta de madera: seno con vibrato que entra tarde y un soplo al principio. */
  private flute(note: number, t: number, dur: number, vol: number, out: AudioNode): void {
    const ctx = this.ctx!;
    const f = midi(note);
    const o = ctx.createOscillator();
    o.frequency.value = f;
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.2;
    const vibAmt = ctx.createGain();
    vibAmt.gain.setValueAtTime(0, t);
    vibAmt.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.35, dur));
    vib.connect(vibAmt).connect(o.frequency);
    const g = ctx.createGain();
    g.gain.value = 0;
    const end = t + Math.max(0.08, dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.05);
    g.gain.setValueAtTime(vol * 0.85, end - 0.04);
    g.gain.exponentialRampToValueAtTime(0.0005, end + 0.12);
    o.connect(g).connect(out);
    o.start(t);
    vib.start(t);
    o.stop(end + 0.15);
    vib.stop(end + 0.15);
    this.burst(t, 0.06, vol * 0.15, 'bandpass', f * 2, 2, out);
  }

  /** Violín: sierra suavizada, con el arco que entra despacio y vibrato al sostener. */
  private fiddle(note: number, t: number, dur: number, vol: number, out: AudioNode): void {
    const ctx = this.ctx!;
    const f = midi(note);
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.6;
    const vibAmt = ctx.createGain();
    vibAmt.gain.setValueAtTime(0, t);
    vibAmt.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(0.3, dur));
    vib.connect(vibAmt).connect(o.frequency);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.min(1800, f * 3);
    lp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.value = 0;
    const end = t + Math.max(0.1, dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.07);
    g.gain.setValueAtTime(vol * 0.9, end - 0.05);
    g.gain.exponentialRampToValueAtTime(0.0005, end + 0.15);
    o.connect(lp).connect(g).connect(out);
    o.start(t);
    vib.start(t);
    o.stop(end + 0.2);
    vib.stop(end + 0.2);
  }

  /** Bordón de zanfona: la nota del bajo y su quinta, sostenidas todo el compás, muy bajas. */
  private drone(note: number, t: number, dur: number, out: AudioNode, vol = 0.018): void {
    const ctx = this.ctx!;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 520;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.25);
    g.gain.setValueAtTime(vol, t + dur - 0.2);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.1);
    lp.connect(g).connect(out);
    for (const m of [note, note + 7]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = midi(m);
      o.connect(lp);
      o.start(t);
      o.stop(t + dur + 0.15);
    }
  }

  /** Pandero: golpe grave y un poco de parche. */
  private drum(t: number, vol: number, out: AudioNode = this.sec.perc): void {
    this.burst(t, 0.1, vol, 'lowpass', 500, 1, out);
    this.tone('sine', 150, 60, t, 0.14, vol * 0.9, out);
  }

  private shaker(t: number, vol: number): void {
    this.burst(t, 0.05, vol, 'highpass', 5000, 1, this.sec.perc);
  }

  // ---------- Bloques de sonido ----------

  private gain(value: number, to?: AudioNode): GainNode {
    const g = this.ctx!.createGain();
    g.gain.value = value;
    if (to) g.connect(to);
    return g;
  }

  private noiseSource(loop = false): AudioBufferSourceNode {
    const s = this.ctx!.createBufferSource();
    s.buffer = this.noise;
    s.loop = loop;
    return s;
  }

  private tone(
    type: OscillatorType,
    f0: number,
    f1: number,
    t: number,
    dur: number,
    vol: number,
    to: AudioNode = this.sfxBus,
  ): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    const k = this.detune;
    o.frequency.setValueAtTime(f0 * k, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * k), t + dur);
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g).connect(to);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private ping(f: number, t: number, dur: number, vol: number): void {
    this.tone('sine', f, f, t, dur, vol);
  }

  private burst(
    t: number,
    dur: number,
    vol: number,
    type: BiquadFilterType,
    freq: number,
    q = 1,
    to: AudioNode = this.sfxBus,
  ): void {
    const ctx = this.ctx!;
    const s = this.noiseSource();
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq * this.detune;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(f).connect(g).connect(to);
    s.start(t, Math.random() * 1.5, dur + 0.02);
  }

  private crackle(t: number, vol: number, to: AudioNode = this.sfxBus): void {
    this.burst(
      t,
      0.012 + Math.random() * 0.03,
      vol * (0.3 + Math.random() * 0.7),
      'bandpass',
      1500 + Math.random() * 2500,
      0.9,
      to,
    );
  }

  private rustle(t: number, dur: number, vol: number): void {
    this.burst(t, dur, vol, 'highpass', 2200);
  }

  private thump(t: number, vol: number): void {
    this.burst(t, 0.12, vol, 'lowpass', 700);
    this.tone('sine', 180, 70, t, 0.12, vol * 0.8);
  }

  private purr(t: number, dur: number, vol: number): void {
    const ctx = this.ctx!;
    const s = this.noiseSource(true);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 220;
    const am = ctx.createGain();
    am.gain.value = 0;
    const lfo = ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = 24;
    const lfoAmt = this.gain(0.5);
    lfo.connect(lfoAmt).connect(am.gain);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.2);
    env.gain.setValueAtTime(vol, t + dur - 0.3);
    env.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(f).connect(am).connect(env).connect(this.sfxBus);
    s.start(t);
    lfo.start(t);
    s.stop(t + dur + 0.05);
    lfo.stop(t + dur + 0.05);
  }

  /** Un graznido: un tono ronco y nasal que baja un poco, con aire. */
  private kraa(t: number, vol: number): void {
    const f = this.ctx!.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1300;
    f.Q.value = 2;
    f.connect(this.sfxBus);
    this.tone('sawtooth', 820, 640, t, 0.22, vol, f);
    this.tone('square', 410, 330, t, 0.2, vol * 0.6, f);
    this.burst(t, 0.18, vol * 0.5, 'bandpass', 1800, 2);
  }

  /** Un ladrido: un tono áspero que cae, apagado, con un golpe de aire al principio. */
  private woof(t: number, vol: number): void {
    const f = this.ctx!.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1100;
    f.connect(this.sfxBus);
    this.tone('sawtooth', 560, 240, t, 0.16, vol, f);
    this.tone('square', 280, 150, t, 0.13, vol * 0.5, f);
    this.burst(t, 0.05, vol * 0.8, 'bandpass', 900, 1.2);
  }

  private hoot(t: number, dur: number, vol: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(430, t);
    o.frequency.linearRampToValueAtTime(380, t + dur);
    const vib = ctx.createOscillator();
    vib.frequency.value = 7;
    const vibAmt = this.gain(6);
    vib.connect(vibAmt).connect(o.frequency);
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.06);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    vib.start(t);
    o.stop(t + dur + 0.05);
    vib.stop(t + dur + 0.05);
  }

  private splash(t: number, vol: number): void {
    const ctx = this.ctx!;
    const s = this.noiseSource();
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(1400, t);
    f.frequency.exponentialRampToValueAtTime(350, t + 0.35);
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.4);
    s.connect(f).connect(g).connect(this.sfxBus);
    s.start(t, 0, 0.45);
    this.tone('sine', 700, 160, t, 0.12, vol * 0.7);
  }

  private creak(t: number, dur: number, vol: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(150, t);
    o.frequency.linearRampToValueAtTime(110, t + dur);
    const wob = ctx.createOscillator();
    wob.frequency.value = 11;
    const wobAmt = this.gain(25);
    wob.connect(wobAmt).connect(o.frequency);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 900;
    f.Q.value = 4;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.05);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(f).connect(g).connect(this.sfxBus);
    o.start(t);
    wob.start(t);
    o.stop(t + dur + 0.05);
    wob.stop(t + dur + 0.05);
  }

  private flap(t: number, vol: number): void {
    this.burst(t, 0.04, vol, 'lowpass', 700);
  }
}

export const audio = new AudioEngine();
