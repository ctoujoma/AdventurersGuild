import { afterEach, describe, expect, it } from 'vitest';
import { engineNuevo, isBeta, setBeta } from './beta';
import { ENGINE } from './version';

describe('interruptor Beta del combate', () => {
  afterEach(() => setBeta(false));

  it('apagado por defecto: peleas nuevas con el motor v1', () => {
    expect(isBeta()).toBe(false);
    expect(engineNuevo()).toBe(1);
  });

  it('encendido: peleas nuevas con el motor en uso', () => {
    setBeta(true);
    expect(isBeta()).toBe(true);
    expect(engineNuevo()).toBe(ENGINE);
  });
});
