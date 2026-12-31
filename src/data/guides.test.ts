import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { newGame } from '../core/game';
import { setBeta } from '../core/motor/beta';
import { AVISO_ENTRENO, avisosGuia } from '../core/novedades';
import { TIPS } from '../ui/tips';
import marcos from '../assets/guia/marcos.json';
import { ENLACES, GUIDES, GUIDES_BETA, GUIDE_GROUPS, type GuideCard, type GuideId } from './guides';
import { NEWS_DECKS } from './novedades';

type Textos = Record<string, Record<string, unknown>>;
const lee = (lang: string, zona: string) =>
  parse(readFileSync(`src/textos/${lang}/${zona}.yaml`, 'utf8')) as Textos;

afterEach(() => setBeta(false));

describe('la guía del gremio', () => {
  it('cada guía está una vez en la lista', () => {
    const listadas = GUIDE_GROUPS.flatMap((g) => g.guides);
    expect([...listadas].sort()).toEqual(Object.keys(GUIDES).sort());
    expect(new Set(listadas).size).toBe(listadas.length);
    for (const id of GUIDES_BETA) expect(listadas).toContain(id);
  });

  it.each(['es', 'en'])('todo tiene su texto (%s)', (lang) => {
    const g = lee(lang, 'guias');
    const nov = lee(lang, 'novedades');
    for (const id of Object.keys(GUIDES) as GuideId[]) {
      expect(g[id]!.nombre, id).toBeTruthy();
      expect(g[id]!.lema, id).toBeTruthy();
      for (const c of GUIDES[id] as readonly GuideCard[]) {
        expect(g[c.de ?? id]![c.key], `${id}.${c.key}`).toEqual({
          titulo: expect.any(String),
          texto: expect.any(String),
        });
      }
    }
    for (const { key } of GUIDE_GROUPS) expect(g.grupo![key], key).toBeTruthy();
    const titulos = g.notas!.titulos as Record<string, string>;
    expect(Object.keys(titulos).sort()).toEqual(TIPS.map((x) => x.id).sort());
    setBeta(true);
    for (const id of avisosGuia(newGame('guia'))) expect(nov[id]!.nombre, id).toBeTruthy();
  });

  it('cada «?» lleva a una tarjeta que existe', () => {
    for (const [a, [guia, tarjeta]] of Object.entries(ENLACES))
      expect(
        (GUIDES[guia] as readonly GuideCard[]).some((c) => c.key === tarjeta),
        a,
      ).toBe(true);
  });

  it('las capturas propias tienen su marco dentro de la imagen', () => {
    for (const [k, [x, y, w, h]] of Object.entries(marcos) as [string, number[]][]) {
      expect(x! + w!, k).toBeLessThanOrEqual(100.2);
      expect(y! + h!, k).toBeLessThanOrEqual(100.2);
    }
  });

  it('guarda los avisos que aún enseñan algo, del más nuevo al más viejo', () => {
    setBeta(true);
    const nueva = avisosGuia(newGame('guia'));
    // Una partida con todo abierto: obras, expediciones y El Palomar arriba del todo.
    const s = newGame('guia');
    s.mode = 'libre';
    s.expBest = { bosque: 3 };
    s.palomar = { nivel: 9 };
    const ids = avisosGuia(s);
    expect(nueva.length).toBeLessThan(ids.length);
    for (const id of ['obras-cajon', 'obras-lateral', 'fluidez', 'fluidez-heroes'])
      expect(ids).not.toContain(id);
    // Los cuatro de antes, y el del entrenamiento, que aún no sale (`AVISO_ENTRENO`).
    expect(ids).not.toContain(AVISO_ENTRENO);
    expect(ids.length).toBe(Object.keys(NEWS_DECKS).length - 5);
    setBeta(false);
    expect(avisosGuia(s).length).toBeLessThan(ids.length);
  });
});
