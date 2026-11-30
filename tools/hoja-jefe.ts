// Hoja de poses de un jefe antiguo (`bosses.ts`), en fila y ampliada, para mandarla a rehacer:
// `node tools/textos/esbuild.mjs tools/hoja-jefe.ts hoja <jefe> <salida.png>`.
import { writeFileSync } from 'node:fs';
import { png } from './visor-png';
import { bossArt } from '../src/art/bosses';
import type { BossKind } from '../src/data/bosses';
import { PixelBuffer } from '../src/art/pixel';
const [kind, out] = process.argv.slice(2) as [BossKind, string];
const a = bossArt(kind);
const ps = Object.values(a.poses);
const G = 4;
const W = ps.reduce((s, p) => s + p.w + G, G);
const H = Math.max(...ps.map((p) => p.h)) + G * 2;
const b = new PixelBuffer(W, H);
let x = G;
for (const p of ps) {
  for (let j = 0; j < p.h; j++)
    for (let i = 0; i < p.w; i++) {
      const c = p.data[j * p.w + i]!;
      if (c) b.data[(H - G - p.h + j) * W + x + i] = c;
    }
  x += p.w + G;
}
writeFileSync(out, png(b, 6, true));
console.log(kind, Object.keys(a.poses).join(' '), `${W}x${H}`);
