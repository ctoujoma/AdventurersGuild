import { PIEZA_IDS, PIEZAS, RELIQUIAS, RELIQUIA_IDS } from '../data/piezas';
import { deLeyenda } from '../core/hilos';
import { HILOS, HILO_IDS, LEYENDAS, LEYENDA_IDS } from '../data/hilos';
import { idText, t, tx } from '../textos';
import { DE_PIE } from './armasDePie';
import { HILO_PAL, HILO_GRIDS } from './hiloGrids';
import { LEGENDS, FRAMES } from './legendaries';
import { armaDePie, armaRetrato, itemFrames, itemIcon, rackIcon } from './items';
import { describe, expect, it } from 'vitest';
import { GEAR } from '../data/items';
import type { ItemIcon } from '../core/model';
import { GRIDS } from './itemGrids';
import { renderPortrait } from './portraits/portrait';
import { renderHero } from './heroes/hero';
import { generateLook } from './heroes/look';

const ICONS = Object.keys(GRIDS) as ItemIcon[];
const sig = (b: { data: Uint32Array }) => b.data.join();

describe('iconos del equipo', () => {
  it('a 16 (y 32), en rejillas de 14 × 14, distintos por rareza', () => {
    for (const i of ICONS) {
      for (const r of GRIDS[i]) expect(r).toHaveLength(14);
      expect(GRIDS[i]).toHaveLength(14);
      const all = ([0, 1, 2] as const).map((r) => itemIcon(i, r));
      for (const b of all) expect([b.w, b.h]).toEqual([16, 16]);
      expect(new Set(all.map(sig)).size).toBe(3);
      expect(itemIcon(i, 0, 0, undefined, 32).w).toBe(32);
      expect(rackIcon(i, 2).w).toBe(14);
    }
  });

  it('cada legendario del botín tiene su dibujo propio', () => {
    for (const g of GEAR.filter((x) => x.rarity === 4)) {
      expect(LEGENDS[idText(g.name)], idText(g.name)).toBeDefined();
      expect(sig(itemIcon(g.icon!, 4, 0, tx(g.name)))).not.toBe(sig(itemIcon(g.icon!, 4)));
    }
  });

  it('cada modelo de arma y cada arma legendaria tiene su dibujo, distinto de los demás', () => {
    for (const id of HILO_IDS) {
      expect(HILO_GRIDS[id]).toHaveLength(14);
      for (const r of HILO_GRIDS[id]) expect(r, id).toHaveLength(14);
      expect(new Set(([0, 1, 2] as const).map((r) => sig(itemIcon(id, r)))).size, id).toBe(3);
    }
    expect(new Set(HILO_IDS.map((id) => sig(itemIcon(id, 1)))).size).toBe(HILO_IDS.length);
    const suyas = LEYENDA_IDS.map((id) => t(`objetos.equipo.${id}.nombre`));
    for (const n of suyas) {
      expect(LEGENDS[idText(n)], n).toBeDefined();
      for (const r of LEGENDS[idText(n)]!.rows) expect(r, n).toHaveLength(14);
    }
    expect(new Set(suyas.map((n) => sig(itemIcon('espada', 4, 0, idText(n))))).size).toBe(14);
  });

  it('en la escena, cada modelo y cada legendaria a 12 × 12 con su dibujo, distinto de los demás', () => {
    const suyas = LEYENDA_IDS.map((id) => idText(t(`objetos.equipo.${id}.nombre`)));
    const b = [
      ...HILO_IDS.map((id) => rackIcon('espada', 1, 0, id)),
      ...suyas.map((n) => rackIcon('espada', 4, 0, undefined, n)),
      // Las comunes de siempre, antes: no comparten dibujo con las de modelo.
      ...PIEZA_IDS.filter((id) => id === PIEZAS[id].icon).map((id) => rackIcon(PIEZAS[id].icon, 0)),
      ...PIEZA_IDS.map((id) => rackIcon(PIEZAS[id].icon, 0, 0, id)),
      ...RELIQUIA_IDS.map((id) =>
        rackIcon(RELIQUIAS[id].icon, 4, 0, undefined, idText(t(`objetos.equipo.${id}.nombre`))),
      ),
    ];
    for (const x of b) expect([x.w, x.h]).toEqual([14, 14]);
    expect(new Set(b.map(sig)).size).toBe(b.length);
    expect(b.map(sig)).not.toContain(sig(rackIcon('espada', 4)));
  });

  it('épicos y legendarios se animan; los demás, quietos', () => {
    expect(itemFrames('espada', 0)).toHaveLength(1);
    expect(itemFrames('espada', 1)).toHaveLength(1);
    expect(itemFrames('espada', 2)).toHaveLength(1);
    expect(itemFrames('espada', 3)).toHaveLength(FRAMES);
    const f = itemFrames('espada', 4, 0, 'Hoja de Vadoverde');
    expect(f).toHaveLength(FRAMES);
    expect(new Set(f.map(sig)).size).toBeGreaterThan(1);
  });
});

describe('el equipo puesto', () => {
  const look = { ...generateLook('g1', 'guerrero', 'm'), headgear: 'sombrero' as const };
  const one = [{ icon: 'espada' as const, rarity: 1 as const }];
  const three = [
    ...one,
    { icon: 'coraza' as const, rarity: 1 as const },
    { icon: 'amuleto' as const, rarity: 1 as const },
  ];

  it('se ven las tres piezas, no solo una', () => {
    expect(sig(renderPortrait(look, { gear: three }))).not.toBe(
      sig(renderPortrait(look, { gear: one })),
    );
    expect(sig(renderHero(look, { gear: three }))).not.toBe(sig(renderHero(look, { gear: one })));
  });

  it('la corona va en lugar del sombrero', () => {
    const crown = [
      { icon: 'amuleto' as const, rarity: 4 as const, unique: 'Corona del Rey Ahogado' },
    ];
    const bare = { ...look, headgear: null };
    expect(sig(renderPortrait(look, { gear: crown }))).toBe(
      sig(renderPortrait(bare, { gear: crown })),
    );
    expect(sig(renderHero(look, { gear: crown }))).toBe(sig(renderHero(bare, { gear: crown })));
    expect(sig(renderPortrait(bare, { gear: crown }))).not.toBe(sig(renderPortrait(bare)));
  });

  it('las peleas guardadas (una sola pieza) se siguen dibujando', () => {
    expect(renderPortrait(look, { gear: { icon: 'hacha', rarity: 0 } }).w).toBe(40);
  });
});

describe('armas del retrato', () => {
  it('todas tienen la suya: las espadas, a la espalda; las demás, de pie', () => {
    for (const id of HILO_IDS) expect(!!armaDePie(id, 0), id).toBe(HILOS[id].arma !== 'espada');
    for (const id of LEYENDA_IDS) {
      const l = deLeyenda(id);
      expect(!!armaDePie(l.icon!, 4, idText(l.name)), id).toBe(LEYENDAS[id].arma !== 'espada');
    }
    expect(armaRetrato('espada_guardia', 0).countFilled()).toBeGreaterThan(60);
  });

  it('cada letra de sus dibujos tiene color', () => {
    // Una letra sin color dejaría un agujero en la cabeza.
    for (const [id, d] of Object.entries(DE_PIE)) {
      const pal =
        LEGENDS[id]?.pal ??
        ({
          ...HILO_PAL,
          ...Object.fromEntries([...'0123tTaAobcCklLrwxgGfF'].map((k) => [k, '#fff'])),
        } as Record<string, string>);
      for (const ch of d.cabeza.join('') + d.asta + d.anilla)
        if (ch !== '.') expect(pal[ch], `${id}: ${ch}`).toBeTruthy();
      for (const f of d.cabeza) expect(f, id).toHaveLength(9);
    }
  });
});
