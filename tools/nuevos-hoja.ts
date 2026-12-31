// Hojas de los enemigos nuevos (`src/art/guardianesNuevos.ts`, `src/art/bichosNuevos.ts`):
// `node tools/textos/esbuild.mjs tools/nuevos-hoja.ts nuevos <carpeta> [cuáles] [aumento]`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './visor-png';
import { PixelBuffer } from '../src/art/pixel';
import type { FoeArt, FoeSeq } from '../src/art/foes';
import { BICHOS_NUEVOS } from '../src/art/bichosNuevos';
import { BICHOS_2, GUARDIANES_2 } from '../src/art/nuevos';
import { GUARDIANES_NUEVOS } from '../src/art/guardianesNuevos';

const [dir = '.', cuales, aumento = '2'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const TODOS: [string, () => FoeArt][] = [
  ...Object.entries(GUARDIANES_NUEVOS),
  ...Object.entries({ ...BICHOS_NUEVOS, ...GUARDIANES_2, ...BICHOS_2 }).flatMap(([n, [f, k]]) =>
    Array.from({ length: k }, (_, i): [string, () => FoeArt] => [i ? n + i : n, () => f(i)]),
  ),
];
const ORDEN: FoeSeq[] = ['idle', 'windup', 'strike', 'hurt', 'down'];
for (const [n, hace] of TODOS) {
  if (cuales && !cuales.split(',').includes(n)) continue;
  const a = hace();
  const { w, h } = a.poses.idle;
  const filas = ORDEN.map((s) => a.seq![s]!.slice(0, 6));
  const out = new PixelBuffer((w + 2) * 6, (h + 2) * 5);
  out.rect(0, 0, out.w, out.h, '#8a9482');
  filas.forEach((f, j) => f.forEach((b, i) => out.blit(b, i * (w + 2), j * (h + 2))));
  writeFileSync(`${dir}/${n}.png`, png(out, +aumento));
  const uno = new PixelBuffer(w, h);
  uno.rect(0, 0, w, h, '#8a9482');
  uno.blit(a.poses.idle, 0, 0);
  writeFileSync(`${dir}/${n}-1.png`, png(uno, 7));
}
