import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Duelo, EQUIPO_SERIE, Maquina } from '../core/duelo';
import {
  MAX_CARAS,
  MAX_HEROES,
  apuntaCara,
  carasACara,
  gestas,
  mvpDe,
  rachaDe,
  sanadorDe,
  type Gesta,
} from './caraACara';

const NADA = { e: 0, ult: [], yo: [], el: [] };
const uno = (seed: string, x: Partial<Gesta> = {}): Gesta => ({
  ...{ name: seed, cls: 'mago', sex: 'f', seed },
  ...{ n: 1, mvp: 0, quita: 0, cura: 0, tumba: 0, t: 0 },
  ...x,
});

describe('el cara a cara', () => {
  beforeEach(() => {
    const m = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    });
  });

  it('apunta por amigo los ganados, los perdidos y los empates, y cómo fueron los últimos', () => {
    apuntaCara('ana', 'gano', undefined, 10);
    apuntaCara('ana', 'pierdo', undefined, 20);
    apuntaCara('ana', 'empate', undefined, 30);
    apuntaCara('leo', 'gano', undefined, 5);
    expect(carasACara()).toEqual({
      ana: { ...NADA, g: 1, p: 1, e: 1, t: 30, ult: ['gano', 'pierdo', 'empate'] },
      leo: { ...NADA, g: 1, p: 0, t: 5, ult: ['gano'] },
    });
  });

  it('entiende lo guardado de antes, y con algo roto empieza de cero', () => {
    localStorage.setItem('jarro:caraacara', '{"ana":{"g":2,"p":1,"t":9}}');
    expect(carasACara()).toEqual({ ana: { ...NADA, g: 2, p: 1, t: 9 } });
    localStorage.setItem(
      'jarro:caraacara',
      '{"ana":{"g":"x","p":-3,"ult":["gano","nada"],"yo":[{"seed":1}],"el":7}}',
    );
    expect(carasACara()).toEqual({ ana: { ...NADA, g: 0, p: 0, t: 0, ult: ['gano'] } });
    localStorage.setItem('jarro:caraacara', 'nada');
    expect(carasACara()).toEqual({});
  });

  it('suma lo de cada héroe, y olvida a los que hace más que no salen', () => {
    const ella = uno('eva', { mvp: 1, quita: 30, cura: 5, tumba: 1 });
    apuntaCara('ana', 'pierdo', { yo: [], el: [ella] }, 1);
    apuntaCara('ana', 'pierdo', { yo: [], el: [{ ...ella, name: 'Eva II' }] }, 2);
    const suma = { name: 'Eva II', n: 2, mvp: 2, quita: 60, cura: 10, tumba: 2, t: 2 };
    expect(carasACara().ana!.el).toEqual([{ ...ella, ...suma }]);
    const otros = Array.from({ length: MAX_HEROES }, (_, i) => uno(`h${i}`));
    apuntaCara('ana', 'gano', { yo: [], el: otros }, 3);
    expect(carasACara().ana!.el.map((h) => h.seed)).toEqual(otros.map((h) => h.seed));
  });

  it('no guarda rivales sin fin', () => {
    for (let i = 0; i <= MAX_CARAS; i++) apuntaCara(`r${i}`, 'gano', undefined, i + 1);
    const quienes = Object.keys(carasACara());
    expect(quienes).toHaveLength(MAX_CARAS);
    expect(quienes).not.toContain('r0');
  });

  it('saca de un duelo lo que ha hecho cada uno, y un MVP por bando', () => {
    const eq = (semilla: string) => ({ semilla, heroes: [...EQUIPO_SERIE] });
    const d = new Duelo('q', eq('x'), eq('y'));
    const juegan = (['a', 'b'] as const).map((b) => [b, new Maquina(b, b)] as const);
    while (!d.fin) {
      for (const [b, m] of juegan) for (const o of m.piensa(d)) d.ordena(b, o);
      d.tick();
    }
    for (const b of ['a', 'b'] as const) {
      const hs = gestas(d, b);
      expect(hs.map((h) => h.name)).toEqual(d.heroesDe[b].map((h) => h.name));
      expect(hs.filter((h) => h.mvp)).toHaveLength(1);
      expect(mvpDe(hs)!.quita + mvpDe(hs)!.cura).toBe(Math.max(...hs.map((h) => h.quita + h.cura)));
      const otro = b === 'a' ? 'b' : 'a';
      const caidos = d.bando(otro).filter((u) => u.hp <= 0).length;
      expect(hs.reduce((s, h) => s + h.tumba, 0)).toBe(caidos);
    }
    // (En esta pelea solo se cura la clériga del segundo.)
    expect(sanadorDe(gestas(d, 'a'))).toBeNull();
    expect(sanadorDe(gestas(d, 'b'))?.cls).toBe('clerigo');
  });

  it('el MVP es quien más veces lo ha sido; sin nada hecho, nadie', () => {
    expect(mvpDe([uno('a', { mvp: 1, quita: 900 }), uno('b', { mvp: 2, quita: 100 })])!.seed).toBe(
      'b',
    );
    expect(mvpDe([uno('a')])).toBeNull();
    expect(sanadorDe([])).toBeNull();
  });

  it('cuenta la racha', () => {
    expect(rachaDe({ ult: ['pierdo', 'gano', 'gano'] })).toBe(2);
    expect(rachaDe({ ult: ['pierdo', 'pierdo'] })).toBe(-2);
    expect(rachaDe({ ult: ['gano', 'empate'] })).toBe(0);
    expect(rachaDe({ ult: [] })).toBe(0);
  });
});
