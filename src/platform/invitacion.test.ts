import { describe, expect, it, vi } from 'vitest';
import { leeCodigo } from '../../puente/codigo';
import { Amigos } from './amigos';
import { escribeInvitacion, leeInvitacion, repasaInvitacion } from './invitacion';

describe('la invitación en el enlace', () => {
  const url = 'https://jarro/duelo/#';

  it('dice quién invita y con qué código, y la sala la entiende también un juego de antes', () => {
    for (const nombre of ['Ana', 'El Dragón (nº 2)', 'Ñu & Cía. 🍺', '100 % Bea', "O'Neil"]) {
      const enlace = url + escribeInvitacion('MNPQR', nombre, 'BCDFGHJK');
      expect(leeInvitacion(enlace)).toEqual({ codigo: 'BCDFGHJK', nombre, duelo: true });
      expect(leeInvitacion(enlace.slice(url.length))?.nombre).toBe(nombre);
      expect(leeCodigo(enlace)).toBe('MNPQR');
      expect(leeCodigo(decodeURIComponent(enlace.slice(url.length)))).toBe('MNPQR');
      expect(enlace).not.toMatch(/\s/);
    }
  });

  it('sin código, solo el nombre; sin nombre, solo la sala', () => {
    expect(leeInvitacion(url + escribeInvitacion('MNPQR', 'Ana'))).toMatchObject({ codigo: '' });
    expect(escribeInvitacion('MNPQR', ' ')).toBe('MNPQR');
    expect(leeInvitacion(`${url}MNPQR`)).toBeNull();
    expect(leeInvitacion('MNPQR')).toBeNull();
  });

  it('un nombre raro no rompe nada', () => {
    const enlace = url + escribeInvitacion('MNPQR', 'a=b#c\u202E', 'BCDFGHJK');
    expect(leeInvitacion(enlace)?.nombre).toBe('abc');
    // Cortado a media letra de dos mitades.
    expect(() => escribeInvitacion('MNPQR', `${'x'.repeat(19)}🍺`)).not.toThrow();
    // Un enlace que ha llegado roto.
    expect(leeInvitacion(`${url}Ana%2=BCDFGHJK=MNPQR`)?.codigo).toBe('BCDFGHJK');
    expect(leeInvitacion(`${url}Ana=BCDFGHJK=MN`)).toBeNull();
  });

  it('lee lo que guardaban los juegos de antes', () => {
    expect(repasaInvitacion('BCDFGHJK')).toEqual({ codigo: 'BCDFGHJK' });
    expect(repasaInvitacion({ codigo: 'x', nombre: 'Ana', vista: 7 })).toEqual({
      codigo: '',
      nombre: 'Ana',
    });
    for (const x of [undefined, null, '', 3, {}, { codigo: 'zz' }])
      expect(repasaInvitacion(x)).toBeNull();
  });
});

describe('la invitación guardada', () => {
  it('queda en el navegador, también sin la torre; la propia no se guarda', () => {
    const datos = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => void datos.set(k, v),
    });
    const de = { codigo: 'BCDFGHJK', nombre: 'Ana', duelo: true } as const;
    new Amigos('').ponInvita({ ...de, vista: 1 });
    expect(new Amigos('').quienInvita()).toEqual({ ...de, vista: 1 });
    datos.set('jarro:amigos', JSON.stringify({ codigo: 'BCDFGHJK' }));
    const suyo = new Amigos('');
    suyo.ponInvita(de);
    expect(suyo.quienInvita()).toBeNull();
    // Como lo guardaba un juego de antes.
    datos.set('jarro:amigos', JSON.stringify({ invita: 'BCDFGHJK' }));
    expect(new Amigos('').quienInvita()).toEqual({ codigo: 'BCDFGHJK' });
    vi.unstubAllGlobals();
  });
});
