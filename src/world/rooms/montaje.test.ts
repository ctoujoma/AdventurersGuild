import { readFileSync } from 'node:fs';
import { Texture } from 'three';
import { describe, expect, it } from 'vitest';
import { PixelBuffer } from '../../art/pixel';
import { newGame, tryWorks, type Action } from '../../core/game';
import type { GameState } from '../../core/model';
import { laxly, shafts } from '../../core/rooms';
import { Look } from './gl';
import { colX, roomsLayout } from './layout';
import { corrido, MONTADO, siluetas } from './montaje';
import { targetsFor } from './works';

function abierta(): GameState {
  const s = newGame('montaje');
  s.mode = 'libre';
  s.gold = 99999;
  s.rep = 400;
  return s;
}
const con = (s: GameState, ...steps: Action[]) => {
  const d = tryWorks(s, steps);
  if ('error' in d) throw new Error(d.error);
  return d;
};

describe('la silueta de una obra', () => {
  it('excavar: el hueco nuevo, y la escalera si tiene que bajar hasta él', () => {
    const s = abierta();
    const a = roomsLayout(s.building);
    for (const [floor, cuantas] of [
      [-1, 1],
      [-2, 2],
    ] as const) {
      const { action } = laxly(() => targetsFor(s, { kind: 'dig' })).find(
        (t) => t.action.type === 'dig' && t.action.floor === floor,
      )!;
      const list = siluetas(a, roomsLayout(con(s, action).building));
      expect(list).toHaveLength(cuantas);
      expect(list.every((x) => !x.va)).toBe(true);
      const col = (action as { col: number }).col;
      expect(list.some((x) => x.rect.x === colX(s.building, col))).toBe(true);
    }
  });

  it('guardar una sala: se va; si no cambia nada, ninguna', () => {
    const s = abierta();
    const a = roomsLayout(s.building);
    const d = s.building.rooms.find(
      (r) => !('error' in tryWorks(s, [{ type: 'stash', id: r.id }])),
    )!;
    const list = siluetas(a, roomsLayout(con(s, { type: 'stash', id: d.id }).building));
    expect(list.some((x) => x.va)).toBe(true);
    expect(siluetas(a, roomsLayout(structuredClone(s.building)))).toEqual([]);
  });

  it('una escalera nueva empuja lo de detrás: solo sale ella', () => {
    const s = abierta();
    const cols = s.building.cols;
    const at = Array.from({ length: cols }, (_, i) => i + 1).find(
      (i) =>
        !shafts(s.building).includes(i) &&
        i < cols &&
        !('error' in tryWorks(s, [{ type: 'addStair', at: i, floor: 0 }])),
    );
    if (at === undefined) return;
    const n = con(s, { type: 'addStair', at, floor: 0 });
    // Lo de antes de la escalera no se corre; lo de detrás, lo que mide.
    expect(corrido(s.building, n.building, colX(n.building, at - 1))).toBe(0);
    expect(corrido(s.building, n.building, colX(n.building, at))).toBeGreaterThan(0);
    const ids = siluetas(roomsLayout(s.building), roomsLayout(n.building));
    expect(ids.every((x) => !x.va && x.rect.w < 100)).toBe(true);
  });
});

describe('lo que se monta aparte', () => {
  it('todo lo que se vacía al empezar a montar está en la lista', () => {
    const src = readFileSync(new URL('./RoomScene.ts', import.meta.url), 'utf8');
    const from = src.indexOf('private *rebuild(');
    const cabeza = src.slice(from, src.indexOf('const F = yield* facadeSteps', from));
    const campos = [...cabeza.matchAll(/this\.(\w+) = /g)].map((m) => m[1]!);
    expect(campos.length).toBeGreaterThan(20);
    expect(campos.filter((c) => !(MONTADO as readonly string[]).includes(c))).toEqual([]);
  });

  it('dejarlo a medias devuelve a lo que se ve sus dibujos', () => {
    const img = new PixelBuffer(4, 4);
    const usa = (l: Look) => l.glow(img, 1).uniforms.map!.value as Texture;
    const vista = new Look();
    const t = usa(vista);
    let suelta = 0;
    t.addEventListener('dispose', () => suelta++);
    const nueva = new Look(vista.shared, vista);
    expect(usa(nueva)).toBe(t);
    nueva.abandon();
    expect(suelta).toBe(0);
    // Y el siguiente montaje la vuelve a heredar; al estrenarlo, sigue viva.
    const otra = new Look(vista.shared, vista);
    expect(usa(otra)).toBe(t);
    while (!otra.dropSome(0));
    expect(suelta).toBe(0);
    otra.dispose();
    expect(suelta).toBe(1);
  });
});
