import type { RoomType } from '../data/rooms';

/**
 * Las miniaturas de las salas para la hoja de obras: cada sala a nivel 1, de un hueco, de día y
 * sin gente, sacada de la escena a 1:1 (`tools/shots/miniaturas.py`, desde las capturas de
 * `tools/shots/galeria.mjs`). Las que falten salen con su icono.
 */
const files = import.meta.glob<string>('../assets/miniaturas/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

export const MINI: Partial<Record<RoomType, string>> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace('.png', ''), url]),
);
