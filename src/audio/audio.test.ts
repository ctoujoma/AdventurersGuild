import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

/** Un contexto de audio de mentira: guarda cada nota que se programa y deja avanzar el reloj. */
class FakeParam {
  value = 0;
  setValueAtTime() {}
  linearRampToValueAtTime() {}
  exponentialRampToValueAtTime() {}
  setTargetAtTime() {}
  cancelScheduledValues() {}
}
class FakeNode {
  gain = new FakeParam();
  pan = new FakeParam();
  playbackRate = new FakeParam();
  frequency = new FakeParam();
  Q = new FakeParam();
  type = '';
  buffer: unknown = null;
  loop = false;
  connect<T>(n: T): T {
    return n;
  }
  start() {}
  stop() {}
}
class FakeContext {
  currentTime = 0;
  sampleRate = 8000;
  state = 'running';
  destination = new FakeNode();
  createGain = () => new FakeNode();
  createOscillator = () => new FakeNode();
  createBiquadFilter = () => new FakeNode();
  createBufferSource = () => new FakeNode();
  createDynamicsCompressor = () => new FakeNode();
  createStereoPanner = () => new FakeNode();
  createConvolver = () => new FakeNode();
  createBuffer = (_c: number, len: number) => ({ getChannelData: () => new Float32Array(len) });
  resume() {}
}

describe('motor de música', () => {
  beforeAll(() => {
    vi.useFakeTimers();
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
    vi.stubGlobal('window', { AudioContext: FakeContext, setTimeout, setInterval });
    vi.stubGlobal('navigator', {});
  });
  afterAll(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('baraja los temas, cambia el arreglo y deja silencios entre ellos', async () => {
    const { audio } = await import('./audio');
    audio.unlock();
    const eng = audio as unknown as {
      ctx: FakeContext;
      cur: { id: string };
      arr: { tr: number; lead: string };
      restUntil: number;
      scheduleMusic(): void;
    };
    const tunes: string[] = [];
    const leads = new Set<string>();
    const keys = new Set<number>();
    let silent = 0;
    // Una hora de juego, a pasos de 120 ms (lo que hace el temporizador de verdad).
    for (let t = 0; t < 3600; t += 0.12) {
      eng.ctx.currentTime = t;
      eng.scheduleMusic();
      if (tunes.at(-1) !== eng.cur.id) tunes.push(eng.cur.id);
      leads.add(eng.arr.lead);
      keys.add(eng.arr.tr);
      if (eng.restUntil > t) silent += 0.12;
    }
    expect(new Set(tunes).size).toBeGreaterThanOrEqual(6);
    // Ningún tema vuelve hasta que han sonado al menos otros cinco.
    tunes.forEach((id, i) => expect(tunes.slice(Math.max(0, i - 5), i)).not.toContain(id));
    expect(leads.size).toBeGreaterThanOrEqual(2);
    expect(keys.size).toBeGreaterThanOrEqual(2);
    // Hay ratos sin música (más de un minuto en una hora), pero no demasiados.
    expect(silent).toBeGreaterThan(60);
    expect(silent).toBeLessThan(900);
  });

  it('de expedición y en combate suenan sus temas, sin repetir el mismo dos veces', async () => {
    const { audio } = await import('./audio');
    const { PLAYLISTS } = await import('./music');
    const eng = audio as unknown as {
      ctx: FakeContext;
      cur: { id: string };
      mood: string;
      scheduleMusic(): void;
    };
    for (const mood of ['expedicion', 'combate'] as const) {
      audio.setMood(mood);
      const tunes: string[] = [];
      const t0 = eng.ctx.currentTime;
      for (let t = t0; t < t0 + 1200; t += 0.12) {
        eng.ctx.currentTime = t;
        eng.scheduleMusic();
        // Sin prisa, el cambio espera al final del compás que suena.
        if (eng.mood === mood && tunes.at(-1) !== eng.cur.id) tunes.push(eng.cur.id);
      }
      for (const id of tunes) expect(PLAYLISTS[mood], mood).toContain(id);
      expect(new Set(tunes).size, mood).toBeGreaterThanOrEqual(2);
      for (let i = 1; i < tunes.length; i++) expect(tunes[i]).not.toBe(tunes[i - 1]);
    }
  });

  it('un ambiente sin prisa espera al compás; la pelea entra ya', async () => {
    const { audio } = await import('./audio');
    const eng = audio as unknown as {
      ctx: FakeContext;
      mood: string;
      pending: string | null;
      restUntil: number;
      scheduleMusic(): void;
    };
    audio.setMood('taberna');
    let t = eng.ctx.currentTime;
    // Hasta que suene música (sin silencio entre temas).
    while (eng.restUntil > t || eng.mood !== 'taberna') {
      t += 0.12;
      eng.ctx.currentTime = t;
      eng.scheduleMusic();
    }
    audio.setMood('expedicion');
    expect(eng.mood).toBe('taberna');
    expect(eng.pending).toBe('expedicion');
    // Ningún compás dura más de 3,5 s (a 0,42 s la corchea, el más lento).
    for (let k = 0; k < 30 && eng.pending; k++) {
      t += 0.12;
      eng.ctx.currentTime = t;
      eng.scheduleMusic();
    }
    expect(eng.mood).toBe('expedicion');
    audio.setMood('combate');
    expect(eng.mood).toBe('combate');
    expect(eng.pending).toBeNull();
  });

  it('los remates: suena el más importante y no se amontonan', async () => {
    const { audio } = await import('./audio');
    const eng = audio as unknown as { ctx: FakeContext; lastSting: number };
    eng.ctx.currentTime += 10;
    audio.sting('vuelta', 'caido');
    const first = eng.lastSting;
    expect(first).toBe(eng.ctx.currentTime);
    eng.ctx.currentTime += 0.5;
    audio.sting('nivel');
    expect(eng.lastSting).toBe(first);
    eng.ctx.currentTime += 3;
    audio.sting('nivel');
    expect(eng.lastSting).toBe(eng.ctx.currentTime);
  });

  it('tras un tirón largo no suelta de golpe las notas atrasadas', async () => {
    const { audio } = await import('./audio');
    const eng = audio as unknown as {
      ctx: FakeContext;
      nextNote: number;
      restUntil: number;
      scheduleMusic(): void;
      playStep(...a: unknown[]): void;
    };
    eng.restUntil = 0;
    const times: number[] = [];
    const real = eng.playStep;
    eng.playStep = (_tune, _s, t) => void times.push(t as number);
    eng.ctx.currentTime = eng.nextNote + 5;
    eng.scheduleMusic();
    eng.playStep = real;
    expect(times.length).toBeLessThan(5);
    for (const t of times) expect(t).toBeGreaterThanOrEqual(eng.ctx.currentTime);
  });

  it('la segunda voz cae siempre en el acorde, por debajo de la melodía', async () => {
    const { chordBelow } = await import('./audio');
    const dorian = [2, 4, 5, 7, 9, 11, 0];
    expect(chordBelow(62, 50, dorian)).toBe(57); // re sobre re menor → la (no si)
    expect(chordBelow(69, 41, dorian)).toBe(65); // la sobre fa mayor → fa
  });
});
