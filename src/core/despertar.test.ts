import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEYENDAS, LEYENDA_IDS, type LeyendaId } from '../data/hilos';
import { RELIQUIA_IDS, type ReliquiaId } from '../data/piezas';
import { t } from '../textos';
import { Combat, heroUnit, packUnits, setupCombat, type CombatEvent } from './combat';
import { DESPIERTA, despiertas, type DespiertaId } from './despertar';
import { poderDe } from './fichaVista';
import { slotOf } from './gear';
import { generateHero } from './generate';
import { deLeyenda, dePieza } from './hilos';
import { setBeta } from './motor/beta';
import type { Hero, Item } from './model';
import type { ClassId } from './party';
import { Rng } from './rng';

const CLASE: Record<string, ClassId> = {
  espada: 'guerrero',
  hacha: 'guerrero',
  punal: 'picaro',
  maza: 'clerigo',
  arco: 'explorador',
  baculo: 'mago',
  varita: 'mago',
};
const DE_PIEZA: Record<ReliquiaId, ClassId> = {
  capa_elfica: 'picaro',
  capa_de_piel_de_ceniza: 'guerrero',
  coraza_de_escamas_de_sierpe: 'guerrero',
  escudo_de_escama_blanca: 'guerrero',
  botas_de_siete_leguas: 'picaro',
  corona_del_rey_ahogado: 'mago',
};
const esArma = (id: DespiertaId): id is LeyendaId => id in LEYENDAS;

/** Un héroe con esa legendaria a +`plus`. */
function lleva(id: DespiertaId, plus: number, k = 0): Hero {
  const cls = esArma(id) ? CLASE[LEYENDAS[id].arma]! : DE_PIEZA[id];
  const h = generateHero(new Rng(`d-${k}`), 'h', { rank: 2, tab: 2, cls });
  const it: Item = { ...(esArma(id) ? deLeyenda(id) : dePieza(id, 4)), id: 'x', plus };
  return { ...h, lvl: 10, traits: [], worn: { [slotOf(it)!]: it } };
}

/** Lo que pasa en unas cuantas peleas suyas (con un compañero) contra tres. */
function peleas(id: DespiertaId, plus: number, n = 12): CombatEvent[] {
  return Array.from({ length: n }, (_, k) => {
    const otro = {
      ...generateHero(new Rng(`o-${k}`), 'o', { rank: 2, tab: 2 }),
      lvl: 10,
      traits: [],
    };
    const c = new Combat(
      setupCombat(
        `p-${k}`,
        'bestia',
        [heroUnit(lleva(id, plus, k)), heroUnit(otro)],
        packUnits('bestia', 22, 3, 0),
      ),
    );
    c.run();
    return c.events;
  }).flat();
}

describe('el despertar de las legendarias', () => {
  beforeAll(() => setBeta(true));
  afterAll(() => setBeta(false));

  const TODAS: DespiertaId[] = [...LEYENDA_IDS, ...RELIQUIA_IDS];

  it('están todas, cada una con su nombre y lo que hace', () => {
    expect(Object.keys(DESPIERTA).sort()).toEqual([...TODAS].sort());
    for (const id of TODAS) {
      expect(t(`objetos.despertar.${id}.nombre`)).not.toContain('objetos.');
      expect(t(`objetos.despertar.${id}.hace`)).not.toContain('objetos.');
    }
  });

  it('solo a +5, y suma al Poder', () => {
    for (const id of TODAS) {
      expect(despiertas(lleva(id, 4).worn)).toEqual([]);
      expect(despiertas(lleva(id, 5).worn)).toEqual([id]);
      expect(poderDe(lleva(id, 5))).toBeGreaterThan(poderDe(lleva(id, 4)) * 1.03);
    }
  });

  it('cada arma salta en la pelea a +5 y nunca antes', () => {
    for (const id of LEYENDA_IDS) {
      const salta = (plus: number) =>
        peleas(id, plus).filter((e) => e.kind === 'despierta' && e.id === id).length;
      expect(salta(5), id).toBeGreaterThan(0);
      expect(salta(4), id).toBe(0);
    }
  });

  it('las demás piezas hacen lo suyo', () => {
    const dice = (id: DespiertaId) =>
      peleas(id, 5).filter((e) => e.kind === 'despierta' && e.id === id).length;
    expect(dice('capa_elfica')).toBeGreaterThan(0);
    // La coraza, como mucho una vez por pelea.
    expect(dice('coraza_de_escamas_de_sierpe')).toBeGreaterThan(0);
    expect(dice('coraza_de_escamas_de_sierpe')).toBeLessThanOrEqual(12);
    const arde = (plus: number) =>
      peleas('capa_de_piel_de_ceniza', plus).filter((e) => e.kind === 'arde' && e.from === 'h')
        .length;
    expect(arde(5)).toBeGreaterThan(arde(4));
    const c = new Combat(
      setupCombat(
        'escudo',
        'bestia',
        [heroUnit(lleva('escudo_de_escama_blanca', 5))],
        packUnits('bestia', 22, 1, 0),
      ),
    );
    const u = c.units.find((x) => x.id === 'h')!;
    expect(u.barrier).toBe(Math.round(u.max * DESPIERTA.escudo_de_escama_blanca.n));
  });

  it('un golpe de despertar no despierta otro: como mucho, uno por crítico', () => {
    const ev = peleas('partecumbres', 5);
    const criticos = ev.filter((e) => e.kind === 'hit' && e.from === 'h' && e.crit).length;
    const saltos = ev.filter((e) => e.kind === 'despierta').length;
    expect(saltos).toBeLessThanOrEqual(criticos);
  });
});
