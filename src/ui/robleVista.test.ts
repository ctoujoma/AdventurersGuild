/** Lo que enseña la ventana de El Roble: el estado de cada nodo, por qué está parada y la cola. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { nodo, type Nodo } from '../core/arboles';
import { faltaCronista, offerCronista } from '../core/cronista';
import { newGame, reduce } from '../core/game';
import type { GameState } from '../core/model';
import { setBeta } from '../core/motor/beta';
import { ponRoble, porQueNo } from '../core/roble';
import { Rng } from '../core/rng';
import {
  cuenta,
  deSala,
  diasTexto,
  entradaDeSala,
  enEspera,
  esperas,
  estadoRoble,
  historiaCronista,
  parada,
} from './robleVista';

function partida(nivel = 1, cronista = true): GameState {
  const s = newGame('ventana-roble');
  s.mode = 'libre';
  s.gold = 20000;
  s.mats = { ...s.mats, hierbas: 20, cristal: 10 };
  s.arbol = { investigado: { guerrero: ['tajo'] }, pergaminos: [], alcanzado: { guerrero: 10 } };
  s.building = ponRoble(s.building);
  s.building.rooms.find((r) => r.type === 'roble')!.level = nivel;
  s.roble = {
    cola: [],
    hecho: 0,
    at: 0,
    ...(cronista ? { cronista: { name: 'Rosendo', sex: 'm' as const, seed: 'c', skill: 4 } } : {}),
  };
  return s;
}
const de = (s: GameState, id: string) => estadoRoble(s, nodo(id)!);

beforeEach(() => setBeta(true));
afterEach(() => setBeta(false));

describe('ventana de El Roble', () => {
  it('cada nodo, en su estado', () => {
    let s = partida();
    expect(de(s, 'golpe_brutal')).toBe('hecho'); // el de salida
    expect(de(s, 'tajo')).toBe('hecho');
    expect(de(s, 'provocar')).toBe('puede');
    expect(de(s, 'mejora_interponerse')).toBe('planta'); // nivel 10: El Roble a nivel 2
    expect(de(s, 'desviar')).toBe('oculto'); // nivel 12: nadie ha llegado
    expect(de(s, 'pronto_muralla')).toBe('pronto');
    s = reduce(s, { type: 'robleInvestiga', id: 'provocar' });
    s = reduce(s, { type: 'robleInvestiga', id: 'muro' });
    expect(de(s, 'provocar')).toBe('curso');
    expect(de(s, 'muro')).toBe('cola');
  });

  it('un secreto se revela con su pergamino', () => {
    const s = partida();
    const base = nodo('escudazo')!;
    const n = {
      ...base,
      requisitos: [...base.requisitos, { k: 'pergamino', id: 'p1' }],
    } as Nodo;
    expect(estadoRoble(s, n)).toBe('secreto');
    s.arbol = { ...s.arbol!, pergaminos: [{ id: 'p1', de: 'ruinas' }] };
    expect(estadoRoble(s, n)).toBe('puede');
  });

  it('lo que sale como «se puede» lo acepta el núcleo, y lo demás no', () => {
    for (const nivel of [1, 2, 3]) {
      const s = partida(nivel);
      for (const n of deSala('guerrero'))
        expect(porQueNo(s, n.id) === null, n.id).toBe(estadoRoble(s, n) === 'puede');
    }
  });

  it('en ruinas y sin árbol guardado, solo mirar', () => {
    const s = partida(0);
    expect(parada(s)).toEqual({ k: 'ruina' });
    expect(de(s, 'provocar')).toBe('planta');
    delete s.arbol;
    expect(de(s, 'provocar')).toBe('oculto');
  });

  it('sin cronista lo dice y sigue la historia: carta, tablón, fuera y vuelta', () => {
    const s = partida(1, false);
    expect(faltaCronista(s)).toBe(true);
    expect(parada(s)).toEqual({ k: 'cronista', historia: { k: 'carta' } });
    offerCronista(s, new Rng('x'), []);
    const h = historiaCronista(s);
    expect(h.k).toBe('tablon');
    const q = s.quests.find((x) => h.k === 'tablon' && x.id === h.quest)!;
    s.quests = [];
    s.missions = [{ id: 'm1', quest: q, heroIds: [], daysLeft: 1 }];
    expect(historiaCronista(s)).toMatchObject({ k: 'fuera', mission: 'm1' });
    s.missions = [];
    s.chains![0]!.vuelve = s.day + 2;
    expect(historiaCronista(s)).toEqual({ k: 'vuelve', dias: 2 });
    expect(parada(partida())).toBeNull();
  });

  it('la cola: cuántas esperan y cuándo acaba cada una', () => {
    let s = partida();
    for (const id of ['provocar', 'muro', 'romper']) s = reduce(s, { type: 'robleInvestiga', id });
    expect(enEspera(s)).toEqual({ n: 2, de: 5 });
    expect(esperas(s)).toEqual([1, 2, 3]);
    delete s.roble!.cronista;
    expect(esperas(s)).toEqual([null, null, null]);
  });

  it('cuenta lo investigado por clase y por rama', () => {
    const s = partida();
    expect(cuenta(s, 'guerrero').n).toBe(1);
    expect(cuenta(s, 'guerrero', 'rompedor')).toEqual({ n: 1, de: 9 });
    expect(cuenta(s, 'guerrero', 'muralla').n).toBe(0);
  });

  it('desde la sala, abre en lo que se investiga o en lo primero que se puede', () => {
    let s = partida();
    s.arbol!.alcanzado = { mago: 5 };
    expect(entradaDeSala(s)).toEqual({ cls: 'mago', rama: 'elementos' });
    s = reduce(s, { type: 'robleInvestiga', id: 'escarcha' });
    expect(entradaDeSala(s)).toEqual({ cls: 'mago', rama: 'arcano' });
  });

  it('los días, de medio en medio y hacia arriba', () => {
    expect(diasTexto(0)).toBe('medio día');
    expect(diasTexto(0.5)).toBe('medio día');
    expect(diasTexto(0.83)).toBe('1 día');
    expect(diasTexto(1.4)).toBe('1 día y medio');
    expect(diasTexto(3)).toBe('3 días');
  });
});
