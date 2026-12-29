import { describe, expect, it } from 'vitest';
import {
  AUTO_V,
  DEFAULT_SETTINGS,
  MOOD_LIGHT_V,
  nextPace,
  paceLabel,
  paceMax,
  parseSettings,
} from './settings';

describe('ajustes', () => {
  it('rellena lo que falta y corrige lo que viene mal', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings({ music: 0.4, speed: 2, bigText: true })).toEqual({
      ...DEFAULT_SETTINGS,
      music: 0.4,
      speed: 2,
      bigText: true,
    });
    const bad = parseSettings({ music: 7, sfx: -1, ambient: 'x', speed: 3, calm: 'sí' });
    expect(bad).toEqual({ ...DEFAULT_SETTINGS, music: 1, sfx: 0 });
  });

  it('quien tenía «Pocas luces» sigue con el modo rendimiento', () => {
    expect(parseSettings({ fewLights: true }).ligero).toBe(true);
    expect(parseSettings({ fewLights: true, ligero: false }).ligero).toBe(false);
    expect(parseSettings({}).ligero).toBe(false);
  });

  it('el estilo es cristal salvo que se elija madera', () => {
    expect(parseSettings({}).style).toBe('cristal');
    expect(parseSettings({ style: 'madera' }).style).toBe('madera');
    expect(parseSettings({ style: 'otro' }).style).toBe('cristal');
  });

  it('la luz con ambiente viene puesta y solo se quita a propósito', () => {
    expect(parseSettings({}).moodLight).toBe(true);
    expect(parseSettings({ moodLight: 'no' }).moodLight).toBe(true);
    // Quien la tenía apagada de antes la ve encendida una vez; luego, si la apaga, se queda así.
    expect(parseSettings({ moodLight: false }).moodLight).toBe(true);
    expect(parseSettings({ moodLight: false, moodLightV: MOOD_LIGHT_V }).moodLight).toBe(false);
    expect(parseSettings({}).weather).toBe('normal');
    expect(parseSettings({ weather: 'clear' }).weather).toBe('clear');
    expect(parseSettings({ weather: 'sol' }).weather).toBe('normal');
  });

  it('la vibración viene puesta y solo se quita a propósito', () => {
    expect(parseSettings({}).vibrate).toBe(true);
    expect(parseSettings({ vibrate: 'no' }).vibrate).toBe(true);
    expect(parseSettings({ vibrate: false }).vibrate).toBe(false);
  });

  it('el reloj recorre ×1, ×2, ×4, ×8 y ×½, y el ½ se guarda', () => {
    const seen = [];
    let p = parseSettings({}).pace;
    for (let i = 0; i < 5; i++) seen.push((p = nextPace(p)));
    expect(seen).toEqual([2, 4, 8, 0.5, 1]);
    expect(parseSettings({ pace: 0.5 }).pace).toBe(0.5);
    expect(parseSettings({ pace: 3 }).pace).toBe(1);
    expect(paceLabel(0.5)).toBe('½');
    expect(paceLabel(4)).toBe('4');
  });
});

describe('lo más deprisa del reloj', () => {
  it('×4 siempre y ×8 con el modo prueba', () => {
    expect(paceMax(false)).toBe(4);
    expect(paceMax(true)).toBe(8);
    expect(nextPace(4, 4)).toBe(0.5);
    expect(nextPace(4, 8)).toBe(8);
  });

  it('«Auto» viene encendido; se enciende una vez a quien lo tenía apagado de antes', () => {
    expect(DEFAULT_SETTINGS.auto).toBe(true);
    expect(parseSettings({}).auto).toBe(true);
    expect(parseSettings({ auto: false }).auto).toBe(true);
    expect(parseSettings({ auto: false, autoV: AUTO_V }).auto).toBe(false);
  });
});
