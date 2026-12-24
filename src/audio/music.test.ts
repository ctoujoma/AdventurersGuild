import { describe, expect, it } from 'vitest';
import { PLAYLISTS, TUNES, noteOf, scaleStep } from './music';

describe('música', () => {
  it('lee los nombres de nota', () => {
    expect(noteOf('A4')).toBe(69);
    expect(noteOf('F#4')).toBe(66);
    expect(noteOf('Bb3')).toBe(58);
    expect(() => noteOf('H2')).toThrow();
  });

  it('cada tema tiene compases completos y un bajo por compás', () => {
    for (const t of Object.values(TUNES)) {
      expect(t.melody.length % (t.bar * t.parts), t.name).toBe(0);
      expect(t.bass.length, t.name).toBe(t.melody.length / t.bar);
      expect(t.melody[0], t.name).not.toBeNull();
      if (t.drum) expect(t.drum.length).toBe(t.bar);
      if (t.shaker) expect(t.shaker.length).toBe(t.bar);
      // Todas las notas caen dentro de la escala del tema.
      for (const n of t.melody) if (n) expect(t.scale, `${t.name} ${n}`).toContain(n % 12);
    }
  });

  it('cada ambiente tiene algo que sonar y la taberna no repite siempre lo mismo', () => {
    for (const list of Object.values(PLAYLISTS)) expect(list.length).toBeGreaterThan(0);
    // Música de viaje y de pelea: el visor puede estar abierto mucho rato.
    expect(PLAYLISTS.expedicion.length).toBeGreaterThanOrEqual(6);
    expect(PLAYLISTS.combate.length).toBeGreaterThanOrEqual(5);
    expect(PLAYLISTS.expedicion.filter((id) => TUNES[id].calm).length).toBeGreaterThanOrEqual(2);
    // Entre todos los de viaje, más de cinco minutos sin repetir.
    const secs = (id: keyof typeof TUNES) => {
      const t = TUNES[id];
      return t.melody.length * (t.parts > 1 ? 2 : 1) * t.repeats * t.step;
    };
    expect(PLAYLISTS.expedicion.reduce((a, id) => a + secs(id), 0)).toBeGreaterThan(300);
    expect(PLAYLISTS.combate.every((id) => TUNES[id].drum && TUNES[id].ostinato)).toBe(true);
    expect(PLAYLISTS.taberna.length).toBeGreaterThanOrEqual(3);
    expect(PLAYLISTS.libre.length).toBeGreaterThan(PLAYLISTS.taberna.length);
    // Los de la taberna tienen dos partes (AABB): cada uno dura más de un minuto.
    for (const id of PLAYLISTS.taberna) {
      const t = TUNES[id];
      const secs = t.melody.length * (t.parts > 1 ? 2 : 1) * t.repeats * t.step;
      expect(secs, t.name).toBeGreaterThan(60);
    }
    // Y unos cuantos largos: más de dos minutos y medio sin dar una segunda vuelta.
    const largos = PLAYLISTS.taberna.filter((id) => TUNES[id].parts >= 6);
    expect(largos.length).toBeGreaterThanOrEqual(3);
    for (const id of largos) {
      expect(TUNES[id].repeats).toBe(1);
      expect(TUNES[id].voices).toHaveLength(TUNES[id].parts);
      expect(secs(id), id).toBeGreaterThan(150);
    }
    // Para el atardecer hay temas tranquilos, y para el resto del día, alegres.
    expect(PLAYLISTS.taberna.filter((id) => TUNES[id].calm).length).toBeGreaterThanOrEqual(3);
    expect(PLAYLISTS.taberna.filter((id) => !TUNES[id].calm).length).toBeGreaterThanOrEqual(4);
  });

  it('en el primer golpe de cada compás, la melodía cae en el acorde del bajo', () => {
    for (const [id, t] of Object.entries(TUNES)) {
      t.bass.forEach(([root], i) => {
        const n = t.melody[i * t.bar];
        const chord = [root, scaleStep(root, t.scale, 2), root + 7].map((x) => x % 12);
        if (n) expect(chord, `${id}, compás ${i + 1}`).toContain(n % 12);
      });
    }
  });

  it('nada demasiado agudo ni cargado para tenerlo de fondo', () => {
    for (const [id, t] of Object.entries(TUNES)) {
      const notes = t.melody.filter((n): n is number => !!n);
      expect(Math.max(...notes), id).toBeLessThanOrEqual(77); // fa5
    }
    for (const id of [...PLAYLISTS.libre, ...PLAYLISTS.expedicion]) {
      const t = TUNES[id];
      const perSec = t.melody.filter(Boolean).length / (t.melody.length * t.step);
      expect(perSec, id).toBeLessThan(2.7);
    }
  });

  it('las terceras y adornos siguen la escala', () => {
    const dorian = [2, 4, 5, 7, 9, 11, 0];
    expect(scaleStep(69, dorian, -2)).toBe(65); // la → fa
    expect(scaleStep(62, dorian, 1)).toBe(64); // re → mi
  });
});
