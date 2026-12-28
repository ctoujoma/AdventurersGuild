import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { newGame } from '../core/game';
import { generateHero } from '../core/generate';
import { setBeta } from '../core/motor/beta';
import type { GameState } from '../core/model';
import { Rng } from '../core/rng';
import { FRASES, frasesPara } from '../data/frases';
import { t } from '../textos';
import { leeRetrato, retratoDe, visitanteDe, visitanteEnEscena } from './retrato';
import { sceneModel } from './view';

beforeEach(() => setBeta(true));
afterEach(() => setBeta(false));

function casa(): GameState {
  const s = { ...newGame('retrato'), gold: 1234, palomar: { nivel: 2, paloma: 'bgpn' } };
  const rng = new Rng('retrato');
  s.heroes = Array.from({ length: 4 }, (_, i) => ({
    ...generateHero(rng, `x${i}`, { rank: 0, tab: 1 }),
    morale: 37,
  }));
  s.heroes[1]!.dress = { dye: 'mar', garment: 'capa' };
  return s;
}

describe('el retrato de una taberna', () => {
  it('va y vuelve: el mismo edificio y la misma gente', () => {
    const s = casa();
    const r = leeRetrato(retratoDe(s))!;
    const m = sceneModel(s);
    expect(r.modelo.building.rooms.map((x) => [x.id, x.type, x.level])).toEqual(
      s.building.rooms.map((x) => [x.id, x.type, x.level]),
    );
    expect(r.modelo.building.stairs).toEqual(s.building.stairs);
    expect(r.modelo.heroes.map((h) => [h.id, h.name, h.status, h.work, h.look])).toEqual(
      m.heroes.map((h) => [h.id, h.name, h.status, h.work, h.look]),
    );
    expect(r.modelo.crest).toEqual(m.crest);
    expect(r.modelo.clock).toEqual(m.clock);
    const h = s.heroes[0]!;
    expect(r.gente.get(h.id)).toMatchObject({ nivel: h.lvl });
  });

  it('sin las cuentas ni lo que solo va con su dueño', () => {
    const s = casa();
    s.building.rooms[0]!.spent = 987654;
    const crudo = retratoDe(s);
    for (const x of ['1234', '987654', 'morale', '"vault":0', 'mats', 'bgpn', 'stranger'])
      expect(crudo).not.toContain(x);
    const { modelo } = leeRetrato(crudo)!;
    expect(modelo.vault).toBeUndefined();
    expect(modelo.heroes.every((h) => !h.sentry && !h.train)).toBe(true);
  });

  it('no se traga cualquier cosa', () => {
    expect(leeRetrato('{')).toBeNull();
    expect(leeRetrato('{"v":1}')).toBeNull();
    const r = JSON.parse(retratoDe(casa()));
    const con = (f: (x: typeof r) => void) => {
      const x = structuredClone(r);
      f(x);
      return leeRetrato(JSON.stringify(x));
    };
    // De una versión con salas nuevas: no se puede ver.
    expect(con((x) => (x.m.building.rooms[0].type = 'observatorio'))).toBeNull();
    expect(con((x) => (x.v = 2))).toBeNull();
    const raro = con((x) => {
      x.m.decor = ['naipes', 'bola_de_nieve', 7];
      x.m.crest = { field: 'url(x)', dark: 3, symbol: 'calavera' };
      x.m.look = { roof: 'oro' };
      x.gente[0].o = 'druida';
      x.gente[1].n = 'L'.repeat(500);
      x.gente[1].work = 'no-hay';
      x.gente[1].marks = { gear: [{ icon: 'laser' }, { icon: 'espada', rarity: 99, modelo: 'x' }] };
    })!;
    expect(raro.modelo.decor).toEqual(['naipes']);
    expect(raro.modelo.crest.symbol).toBe('jarra');
    expect(raro.modelo.look!.roof).toBeUndefined();
    const [primero] = raro.modelo.heroes;
    expect(primero!.id).toBe(r.gente[1].i);
    expect(primero!.name).toHaveLength(40);
    expect(primero!.work).toBeUndefined();
    expect(primero!.marks.gear).toEqual([{ icon: 'espada', rarity: 4 }]);
  });

  it('el héroe de visita se pinta como en su casa', () => {
    const h = casa().heroes[1]!;
    const v = visitanteDe(h);
    const e = visitanteEnEscena(v, 'visita')!;
    expect(e.look).toMatchObject({ dye: 'mar', garment: 'capa' });
    expect(e.status).toBe('ok');
    expect(visitanteEnEscena({ ...v, cls: 'druida' }, 'visita')).toBeNull();
  });

  it('las frases: todas con su texto, y las de lo que se ve solo si está', () => {
    const { modelo } = leeRetrato(retratoDe(casa()))!;
    for (const k of Object.keys(FRASES) as (keyof typeof FRASES)[])
      expect(t(`visitas.frase.${k}`).length).toBeGreaterThan(5);
    expect(frasesPara({ ...modelo, dog: false })).not.toContain('perro');
    expect(frasesPara({ ...modelo, dog: true })).toContain('perro');
    expect(frasesPara(modelo).length).toBeGreaterThanOrEqual(10);
  });
});
