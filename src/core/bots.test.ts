import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { BOTS, FILAS, botsPara, llevaBot, type BotId } from './bots';
import { CUALES } from './temporada';

const IDS = Object.keys(BOTS) as BotId[];
const dia = (d: number, mes = 0) => Date.UTC(2027, mes, d, 15);

describe('los BOT de la Comarca', () => {
  it('llenan hasta doce filas y se van solos', () => {
    expect(IDS).toHaveLength(FILAS);
    for (const [n, hay] of [
      [0, 12],
      [3, 9],
      [11, 1],
      [12, 0],
      [40, 0],
    ] as const)
      expect(botsPara('fama', n, dia(20))).toHaveLength(hay);
  });

  it('suman un poco cada día, nunca bajan y empiezan de cero al mes siguiente', () => {
    for (const id of IDS)
      for (const c of CUALES) {
        let antes = 0;
        for (let d = 1; d <= 31; d++) {
          const v = llevaBot(id, c, dia(d));
          expect(v).toBeGreaterThanOrEqual(antes);
          antes = v;
        }
        const meta = BOTS[id].mes[c];
        expect(Math.abs(antes - meta)).toBeLessThanOrEqual(meta * 0.12 + 0.5);
        expect(llevaBot(id, c, dia(1, 1))).toBeLessThanOrEqual(Math.ceil(meta * 0.1));
      }
  });

  it('el primer día se adelanta a alguien, y a mitad de mes van en escalera', () => {
    expect(botsPara('fama', 0, dia(1)).at(-1)!.valor).toBeLessThanOrEqual(3);
    const v = botsPara('fama', 0, dia(15)).map((b) => b.valor);
    expect(new Set(v).size).toBe(v.length);
  });

  it('es lo mismo a cualquier hora del día', () => {
    expect(botsPara('encargos', 2, Date.UTC(2027, 0, 9))).toEqual(
      botsPara('encargos', 2, Date.UTC(2027, 0, 9, 23, 59)),
    );
  });

  it('todos tienen nombre e historia en todos los idiomas', () => {
    for (const lang of ['es', 'en']) {
      const { bots } = parse(readFileSync(`src/textos/${lang}/tablon.yaml`, 'utf8'));
      for (const id of IDS) {
        expect(bots[id]?.nombre, `${lang} ${id}`).toBeTruthy();
        expect(bots[id]?.historia, `${lang} ${id}`).toBeTruthy();
      }
    }
  });
});
