/**
 * El montaje del edificio, a ratos (docs/carga-progresiva.md, fase 5): al hacer una obra, la taberna
 * nueva se va montando por detrás mientras se sigue viendo la de antes, con la silueta de lo que
 * cambia encima; cuando está, se cambia una por otra de una vez. Aquí, lo que no toca la gráfica.
 */
import type { Building, Room } from '../../core/model';
import { colX, type Rect, type RoomsLayout } from './layout';
import { caveCells, stairCells } from './textures';

/**
 * Los campos de `RoomScene` que son del edificio montado: mientras se monta el nuevo, los suyos van
 * aparte y solo se ponen en la escena durante cada trozo (`RoomScene.cambia`). **Un campo nuevo que
 * se rellene al montar (`rebuild` y lo que llama) va también aquí**, o se vería a medio llenar.
 */
export const MONTADO = [
  'model',
  'layout',
  'world',
  'look',
  'lamps',
  'haloSprites',
  'flames',
  'sunbeams',
  'glass',
  'swayers',
  'grass',
  'styled',
  'dual',
  'emitters',
  'forgeLamps',
  'walls',
  'sideMaps',
  'backMats',
  'pins',
  'pinnedAt',
  'perch',
  'signs',
  'swings',
  'touches',
  'shafts',
  'smokeAt',
  'towerRect',
  'props',
  'doors',
  'hoverProp',
  'boxes',
  'awayAt',
  'awayGroup',
  'awayLook',
  'awayPins',
  'cover',
  'coverGlass',
  'coverArt',
  'coverMake',
] as const;

/** Lo que cambia en una obra, a la vista: lo que sale (o cambia) y lo que se va. */
export interface Silueta {
  rect: Rect;
  va: boolean;
}

/**
 * Lo que se corre a la derecha, en el edificio `b`, lo que en el de antes (`a`) estaba en el mismo
 * hueco: una escalera nueva ensancha el edificio y empuja lo que tiene detrás. `x`, en el nuevo.
 */
export function corrido(a: Building, b: Building, x: number): number {
  let c = 0;
  while (c < 64 && colX(b, c + 1) <= x + 0.5) c++;
  return colX(b, c) - colX(a, c);
}

/** Las siluetas de una obra, con todo colocado como en el edificio de antes (`a`). */
export function siluetas(a: RoomsLayout, b: RoomsLayout): Silueta[] {
  const sala = (r: Room) => [r.type, r.col, r.floor, r.w, r.h, r.level, !!r.works].join();
  const partes = (L: RoomsLayout) =>
    new Map<string, Rect>([
      ...L.rooms.map(({ room, rect }): [string, Rect] => [`${room.id}:${sala(room)}`, rect]),
      ...stairCells(L).map((s): [string, Rect] => [`escalera:${s.s}:${s.floor}`, s.rect]),
      ...caveCells(L).map((c): [string, Rect] => [`cueva:${c.col}:${c.floor}`, c.rect]),
    ]);
  const antes = partes(a);
  const luego = partes(b);
  const out: Silueta[] = [];
  for (const [k, rect] of luego)
    if (!antes.has(k))
      out.push({ rect: { ...rect, x: rect.x - corrido(a.b, b.b, rect.x) }, va: false });
  // Lo que se va, si no lo tapa entero algo que sale (excavar para una sala, una sala ampliada).
  const dentro = (r: Rect, q: Rect) =>
    r.x >= q.x - 1 && r.y >= q.y - 1 && r.x + r.w <= q.x + q.w + 1 && r.y + r.h <= q.y + q.h + 1;
  const salen = out.map((s) => s.rect);
  for (const [k, rect] of antes)
    if (!luego.has(k) && !salen.some((q) => dentro(rect, q))) out.push({ rect, va: true });
  return out;
}

/** Lo que se trabaja en cada fotograma (ms), según lo que tarda lo demás: ni se para ni se eterniza. */
export const trozo = (resto: number): number => Math.min(80, Math.max(10, resto * 1.5));
