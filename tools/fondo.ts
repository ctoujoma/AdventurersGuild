/**
 * Pinta la hoja con todo el fondo de la escena (ver `src/world/rooms/fondo.ts`): deja las medidas en
 * `src/assets/fondo.json` y la hoja en PNG, que `tools/fondo.py` pasa a WebP sin pérdida.
 *
 *   npm run fondo      (hace falta Python con Pillow)
 */
import { writeFileSync } from 'node:fs';
import { PixelBuffer } from '../src/art/pixel';
import { fondoHash } from '../src/world/rooms/fondo';
import { todas } from '../src/world/rooms/fondoTodas';
import { png } from './visor-png';

const all = todas();
const W = Math.max(...[...all.values()].map((b) => b.w));
const at: Record<string, number[]> = {};
// Por filas, de las más altas a las más bajas.
let x = 0;
let y = 0;
let row = 0;
for (const [name, b] of [...all].sort((a, c) => c[1].h - a[1].h)) {
  if (x + b.w > W) {
    x = 0;
    y += row;
    row = 0;
  }
  at[name] = [x, y, b.w, b.h];
  x += b.w;
  row = Math.max(row, b.h);
}
const H = y + row;
const sheet = new PixelBuffer(W, H);
for (const [name, b] of all) {
  const [x0, y0] = at[name] as [number, number];
  for (let j = 0; j < b.h; j++)
    sheet.data.set(b.data.subarray(j * b.w, (j + 1) * b.w), (y0 + j) * W + x0);
}
writeFileSync('src/assets/fondo.png', png(sheet, 1, true));
writeFileSync(
  'src/assets/fondo.json',
  `${JSON.stringify({ hash: fondoHash(all), w: W, h: H, at })}\n`,
);
console.log(`${all.size} piezas, ${W}×${H}`);
