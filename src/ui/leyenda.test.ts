import { describe, expect, it } from 'vitest';
import { RESPUESTAS, type RespuestaId } from '../core/clases';
import { stops, strikes, type FightUnit } from '../core/fight';
import { MOVES, type MoveId } from '../core/movimientos';
import {
  LECCIONES,
  LEGEND_FAMS,
  botonesDe,
  botonesDelGrupo,
  botonesFam,
  claseDe,
  leccionDe,
  leccionNueva,
  movesOf,
} from './leyenda';
import { lessonText } from './FightHelp';

const unit = (o: Partial<FightUnit> & { id: string }): FightUnit =>
  ({ side: 'h', hp: 10, max: 10, atk: 1, def: 0, every: 1, cool: 0, ...o }) as FightUnit;

describe('leyenda «Qué para qué» (T3.3)', () => {
  it('cada movimiento que avisa está en una familia de la leyenda', () => {
    for (const m of Object.keys(MOVES) as MoveId[])
      if (MOVES[m].family !== 'golpe') expect(LEGEND_FAMS).toContain(MOVES[m].family);
    expect(movesOf('uno')).toEqual(['tiro', 'carga', 'agarre']);
  });

  it('los botones salen de los datos: el color de la intención es el del botón que la para', () => {
    expect(botonesDe('carga').map((b) => b.id)).toEqual(['interponerse', 'esquivar']);
    expect(botonesDe('barrera').map((b) => b.id)).toEqual(['bola']);
    expect(botonesDe('huir').map((b) => b.id)).toEqual(['tiro_certero']);
    expect(botonesFam('area').map((b) => b.id)).toEqual(['escudo_arcano', 'bola']);
    expect(botonesFam('corte').map((b) => b.id)).toEqual(['tiro_certero', 'punalada']);
    expect(botonesFam('furia')).toEqual([]);
    expect(claseDe({ kind: 'respuesta', id: 'interponerse' })).toBe('guerrero');
    expect(claseDe({ kind: 'ataque', id: 'punalada' })).toBe('picaro');
  });

  it('la leyenda dice lo mismo que la pelea: cada botón para lo que para en el motor', () => {
    for (const m of Object.keys(MOVES) as MoveId[]) {
      const ids = botonesDe(m).map((b) => b.id);
      for (const r of (Object.keys(RESPUESTAS) as RespuestaId[]).filter((x) => !RESPUESTAS[x].como))
        expect(ids.includes(r), `${r} contra ${m}`).toBe(stops(r, m));
      for (const a of ['punalada', 'bola'] as const)
        expect(ids.includes(a), `${a} contra ${m}`).toBe(strikes(a, m));
    }
    // El conjuro no lo para nadie: se corta (el Escudo arcano solo para lo de área).
    expect(botonesDe('conjuro').map((b) => b.id)).toEqual(['tiro_certero', 'punalada']);
  });

  it('una nota por familia; la barrera, aparte', () => {
    expect(leccionDe('carga')).toBe('uno');
    expect(leccionDe('agarre')).toBe('uno');
    expect(leccionDe('barrido')).toBe('area');
    expect(leccionDe('barrera')).toBe('barrera');
    expect([...LECCIONES].sort()).toEqual(
      ['area', 'barrera', 'botin', 'corte', 'furia', 'uno', 'veneno'].sort(),
    );
  });

  it('la nota nueva: la primera intención no vista (ni el golpe ni los caídos)', () => {
    const intent = (move: MoveId) => ({ move, to: [], left: 2, warn: 2 });
    const foes = [
      unit({ id: 'a', side: 'e', intent: intent('carga'), hp: 0 }),
      unit({ id: 'b', side: 'e', intent: intent('golpe') }),
      unit({ id: 'c', side: 'e', intent: intent('barrido') }),
    ];
    expect(leccionNueva(foes, new Set())).toMatchObject({ key: 'area', from: 'c' });
    expect(leccionNueva(foes, new Set(['area']))).toBeNull();
  });

  it('la nota dice quién del grupo la para, o que nadie', () => {
    const heroes = [
      unit({ id: 't', response: 'interponerse', ability: 'provocar' }),
      unit({ id: 'q', response: 'escudo_arcano', ability: 'bola' }),
    ];
    const name = (id: string) => ({ t: 'Telmo', q: 'Quiteria', j: 'la bestia' })[id] ?? id;
    const l = { key: 'uno', move: 'carga' as const, from: 'j' };
    const txt = lessonText(l, heroes, name);
    expect(txt).toContain('Telmo');
    expect(txt).not.toContain('Quiteria');
    const v = lessonText({ key: 'veneno', move: 'veneno', from: 'j' }, heroes, name);
    expect(v).not.toContain('Telmo');
    expect(botonesDelGrupo(heroes)).toEqual(
      new Set(['interponerse', 'provocar', 'escudo_arcano', 'bola']),
    );
  });
});
