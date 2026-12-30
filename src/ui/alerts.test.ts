import { describe, expect, it } from 'vitest';
import { SCHEDULE, TRAIN_CAP } from '../core/balance';
import { newGame, reduce, salaries } from '../core/game';
import { emptyStats } from '../core/feats';
import type { GameState, Room } from '../core/model';
import { finishedWorks, gatherAlerts, pruneHushed, shownAlerts, type Notice } from './alerts';
import { msg } from '../textos';

const roomOf = (s: GameState, type: Room['type']) => s.building.rooms.find((r) => r.type === type)!;
const ids = (s: GameState, done?: string[]) => gatherAlerts(s, done).map((a) => a.id);

describe('avisos de la campanita', () => {
  it('una partida nueva no tiene nada pendiente', () => {
    expect(gatherAlerts(newGame('tranquila'))).toEqual([]);
  });

  it('el arcón no da para todo: aviso con cuántas se venden esta noche, al arcón', () => {
    const s = newGame('arcon');
    s.building.rooms.find((r) => r.type === 'armeria')!.level = 0;
    s.inventory = Array.from({ length: 11 }, (_, i) => ({
      id: `t${i}`,
      name: 'Anillo',
      desc: 'Un anillo.',
      value: 10,
      kind: 'tesoro' as const,
    }));
    const a = gatherAlerts(s).find((x) => x.id.startsWith('arcon:'))!;
    expect(a.go).toEqual({ arcon: 'tesoros' });
    expect(a.text).toMatch(/se venden 3 cosas/);
  });

  it('una expedición que espera respuesta: aviso mientras dure, con lo que queda, y abre su visor', () => {
    let s = newGame('espera');
    s.stats = { ...emptyStats(), maxLvl: 8 };
    s.food = 60;
    for (const h of s.heroes) {
      h.lvl = 8;
      h.status = 'ok';
      delete h.guard;
      delete h.job;
    }
    s.building.rooms.find((r) => r.type === 'mapas')!.level = 3;
    const ids2 = s.heroes.slice(0, 2).map((h) => h.id);
    s = reduce(s, { type: 'expedition', heading: 'bosque', heroIds: ids2, rations: 10 });
    const e = s.expeditions![0]!;
    expect(gatherAlerts(s).some((a) => a.id.startsWith('espera:'))).toBe(false);
    e.pending = { kind: 'cofre', h: e.hours, until: e.hours + 6 };
    const a = gatherAlerts(s).find((x) => x.id.startsWith('espera:'))!;
    expect(a.k).toBe('warn');
    expect(a.go).toEqual({ exp: e.id });
    expect(a.text).toMatch(
      /^Expedición al bosque: un cofre medio enterrado\. Esperan tu respuesta · quedan 6 h\.$/,
    );
  });

  it('el pago que no llega, solo cuando está cerca, y el primero de la lista', () => {
    const s = newGame('pago');
    const pay = SCHEDULE[0]!;
    s.gold = 0;
    s.day = pay.day - 5;
    expect(ids(s).some((id) => id.startsWith('pago:'))).toBe(false);
    s.day = pay.day - 1;
    const a = gatherAlerts(s)[0]!;
    expect(a.id).toBe(`pago:${pay.day}`);
    expect(a.k).toBe('bad');
    expect(a.text).toMatch(/^Mañana toca pagar/);
    expect(a.go).toEqual({ panel: 'gremio' });
    // Con oro de sobra, nada.
    s.gold = pay.amount + salaries(s);
    expect(ids(s).some((id) => id.startsWith('pago:'))).toBe(false);
  });

  it('los encargos que se van esta noche: uno lleva a su hoja; varios, al tablón', () => {
    const s = newGame('caduca');
    for (const q of s.quests) q.expires = 3;
    s.quests[0]!.expires = 1;
    const one = gatherAlerts(s).find((a) => a.id.startsWith('caduca'))!;
    expect(one.go).toEqual({ quest: s.quests[0]!.id });
    s.quests[1]!.expires = 1;
    const many = gatherAlerts(s).find((a) => a.id.startsWith('caducan'))!;
    expect(many.text).toMatch(/^2 encargos/);
    expect(many.go).toEqual({ panel: 'tablon' });
  });

  it('el grupo que vuelve esta noche', () => {
    const s = newGame('vuelve');
    const q = s.quests[0]!;
    s.missions.push({ id: 'm1', quest: q, heroIds: [s.heroes[0]!.id], daysLeft: 2 });
    expect(ids(s)).not.toContain('vuelve:m1');
    s.missions[0]!.daysLeft = 1;
    expect(ids(s)).toContain('vuelve:m1');
  });

  it('el de guardia agotado: «se duerme: relévala», uno y fijo mientras dure', () => {
    const s = newGame('agotada');
    const h = s.heroes.find((x) => x.status === 'ok')!;
    h.guard = true;
    h.morale = 60;
    expect(ids(s)).not.toContain(`agotado:${h.id}`);
    h.morale = 20;
    const a = gatherAlerts(s).filter((x) => x.id.startsWith('agotado:'));
    expect(a.length).toBe(1);
    expect(a[0]!.text).toBe(
      `${h.name} lleva muchas noches de guardia y se duerme: relév${h.sex === 'f' ? 'ala' : 'alo'}.`,
    );
    // Relevado (sin guardia), se va.
    delete h.guard;
    expect(ids(s)).not.toContain(`agotado:${h.id}`);
  });

  it('los heridos sin nadie en la enfermería llevan a ella', () => {
    const s = newGame('heridos');
    const h = s.heroes[0]!;
    h.status = 'herido';
    h.days = 3;
    const a = gatherAlerts(s).find((x) => x.id === 'heridos')!;
    expect(a.text).toContain(h.name);
    expect(a.go).toEqual({ room: roomOf(s, 'enfermeria').id });
  });

  it('con alguien puesto en la enfermería no avisa, aunque vaya de camino', () => {
    const s = newGame('enfermero');
    const inf = roomOf(s, 'enfermeria');
    inf.level = 1;
    delete inf.works;
    const h = s.heroes[0]!;
    h.status = 'herido';
    h.days = 3;
    h.cot = inf.id;
    for (const w of s.workers) if (w.room === inf.id) w.room = undefined;
    expect(gatherAlerts(s).some((x) => x.id === 'heridos')).toBe(true);
    const w = s.workers[0]!;
    w.room = inf.id;
    w.walk = 0;
    expect(gatherAlerts(s).some((x) => x.id === 'heridos')).toBe(false);
  });

  it('la sala sin nadie lleva a la sala; quien no tiene tarea, a Tareas', () => {
    const s = newGame('casa');
    const cook = s.workers.find((w) => w.trade === 'cocina')!;
    cook.room = undefined;
    const cocina = roomOf(s, 'cocina');
    expect(gatherAlerts(s).find((a) => a.id === `vacia:${cocina.id}`)?.go).toEqual({
      room: cocina.id,
    });
    expect(gatherAlerts(s).find((a) => a.id === `tarea:${cook.id}`)?.go).toEqual({
      crew: cook.id,
    });
  });

  it('quien entrena en el tope de la sala', () => {
    const s = newGame('tope');
    // Al empezar no hay sala de armas: la forja hace de ella.
    const sala = roomOf(s, 'forja');
    sala.type = 'armas';
    sala.level = 1;
    const h = s.heroes[0]!;
    h.job = sala.id;
    h.attrs.F = TRAIN_CAP[sala.level]!;
    // Lleva a sus tareas, para mandarle a otra cosa.
    const a = gatherAlerts(s).find((x) => x.id === `tope:${h.id}:${sala.id}`);
    expect(a?.go).toEqual({ crew: h.id });
    expect(a?.text).toContain('mejora la sala');
  });

  it('lo que salió de desmontar un objeto, hoy o anoche', () => {
    const s = newGame('desmonta');
    const forja = roomOf(s, 'forja');
    s.craftLog = [
      {
        id: 'c1',
        room: forja.id,
        how: 'receta',
        undo: { item: 'Hacha vieja', recipe: 'hacha', day: s.day - 1 },
      },
      {
        id: 'c2',
        room: forja.id,
        how: 'nada',
        undo: { item: 'Daga', recipe: 'hacha', day: s.day },
      },
      {
        id: 'c3',
        room: forja.id,
        how: 'nada',
        undo: { item: 'Otra', recipe: 'hacha', day: s.day - 3 },
      },
    ];
    const a = gatherAlerts(s);
    expect(a.find((x) => x.id === 'desmonta:c1')).toMatchObject({
      k: 'good',
      go: { room: forja.id },
    });
    expect(a.find((x) => x.id === 'desmonta:c1')?.text).toContain('ya podéis crear');
    expect(a.find((x) => x.id === 'desmonta:c2')?.text).toContain('nada en claro');
    expect(a.some((x) => x.id === 'desmonta:c3')).toBe(false);
  });

  it('la primera vez que no caben materiales, lleva a construir el almacén', () => {
    const s = newGame('rincon');
    s.reports = [
      {
        ...({} as GameState['reports'][number]),
        id: 'r1',
        chips: [{ t: msg('materiales.no_cabe', { que: '2 de cuero', oro: 4 }), k: 'warn' }],
      },
    ];
    expect(gatherAlerts(s).find((a) => a.id === 'almacen-lleno')?.go).toEqual({ panel: 'gremio' });
    s.mode = 'libre';
    expect(gatherAlerts(s).find((a) => a.id === 'almacen-lleno')?.go).toEqual({ build: 'almacen' });
  });

  it('la obra terminada se avisa mientras la interfaz la recuerde', () => {
    const before = newGame('obra');
    const r = roomOf(before, 'bodega');
    r.works = { kind: 'extend', nights: 1 };
    const after = structuredClone(before);
    delete roomOf(after, 'bodega').works;
    expect(finishedWorks(before, after)).toEqual([r.id]);
    expect(ids(after, [r.id])).toContain(`obra:${r.id}`);
    // Si la sala sigue en obras (o ya no está), nada.
    expect(ids(before, [r.id])).not.toContain(`obra:${r.id}`);
  });

  it('descartar: lo normal no vuelve mientras dure; el pago vuelve al día siguiente; el jefe no se va', () => {
    const n = (id: string, k: Notice['k'] = 'warn'): Notice => ({
      id,
      text: id,
      k,
      icon: 'bell',
      go: { panel: 'tablon' },
    });
    const all = [n('pago:10', 'bad'), n('jefe:m1'), n('vacia:r1'), n('vuelve:m2', 'good')];
    const hushed = { 'pago:10': 5, 'jefe:m1': 5, 'vacia:r1': 5 };
    const at = (day: number) => shownAlerts(all, hushed, day).map((a) => a.id);
    expect(at(5)).toEqual(['jefe:m1', 'vuelve:m2']);
    expect(at(6)).toEqual(['pago:10', 'jefe:m1', 'vuelve:m2']);
    // Lo que ya no está se olvida: si vuelve a pasar, vuelve a avisar.
    expect(pruneHushed(hushed, all)).toBe(hushed);
    expect(pruneHushed(hushed, [all[0]!])).toEqual({ 'pago:10': 5 });
  });

  it('los de El Palomar: entran por gravedad, y descartarlos no se olvida aunque aún no haya conexión', () => {
    const uno: Notice = {
      id: 'palomar:juntos:x:invita',
      text: 'Ana te invita a una expedición.',
      k: 'warn',
      icon: 'mapa',
      go: { juntos: { que: 'une', id: 'x' } },
      callado: true,
    };
    const s = newGame('palomar');
    const con = gatherAlerts(s, [], [uno]);
    expect(con).toContain(uno);
    const callados = { [uno.id]: s.day, 'vacia:r1': s.day };
    expect(shownAlerts(con, callados, s.day)).not.toContain(uno);
    expect(pruneHushed(callados, gatherAlerts(s))).toEqual({ [uno.id]: s.day });
  });
});
