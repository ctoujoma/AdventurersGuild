// Hoja de poses de un dibujo antiguo, en fila y ampliada, para mandarla a rehacer:
// `node tools/textos/esbuild.mjs tools/hoja-jefe.ts hoja <quién> <salida.png>`. Quién: un jefe
// (`reina`, `dragona`…), un guardián (`juncal`…) o una alimaña de la tira (`arana`, `limo`, `rata`:
// sus colores, uno por fila).
import { writeFileSync } from 'node:fs';
import { png } from './visor-png';
import { bossArt, guardianArt, type GuardianKind } from '../src/art/bosses';
import { foeArt } from '../src/art/foes';
import type { BossKind } from '../src/data/bosses';
import { PixelBuffer } from '../src/art/pixel';
const [kind, out] = process.argv.slice(2) as [string, string];
const GUARD = ['colmillo', 'blanca', 'juncal', 'ceniza'];
let filas: PixelBuffer[][];
if (['arana', 'limo', 'rata'].includes(kind)) {
  // Las alimañas salen al azar: todas las semillas hasta tener sus colores distintos.
  const seen = new Map<number, PixelBuffer[]>();
  for (let i = 0; i < 400 && seen.size < 3; i++) {
    const f = foeArt('alimana', `hoja-${i}`);
    if (f.what !== kind) continue;
    const key = f.poses.idle.data.reduce((a, c) => (a * 31 + c) >>> 0, 7);
    if (!seen.has(key)) seen.set(key, Object.values(f.poses));
  }
  filas = [...seen.values()];
} else {
  const a = GUARD.includes(kind) ? guardianArt(kind as GuardianKind) : bossArt(kind as BossKind);
  filas = [Object.values(a.poses)];
}
const G = 4;
const W = Math.max(...filas.map((ps) => ps.reduce((s, p) => s + p.w + G, G)));
const RH = filas.map((ps) => Math.max(...ps.map((p) => p.h)) + G);
const H = RH.reduce((s, h) => s + h, G);
const b = new PixelBuffer(W, H);
let y0 = G;
filas.forEach((ps, r) => {
  let x = G;
  for (const p of ps) {
    for (let j = 0; j < p.h; j++)
      for (let i = 0; i < p.w; i++) {
        const c = p.data[j * p.w + i]!;
        if (c) b.data[(y0 + RH[r]! - G - p.h + j) * W + x + i] = c;
      }
    x += p.w + G;
  }
  y0 += RH[r]!;
});
writeFileSync(out, png(b, 6, true));
console.log(kind, filas.length, `${W}x${H}`);
