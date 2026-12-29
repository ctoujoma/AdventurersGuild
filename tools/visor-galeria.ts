// Hojas de fotogramas de la galería de efectos del Campo (`world/visor/galeria.ts`): por cada
// efecto, `n` instantes de su bucle uno al lado del otro (recortados a la franja de la pelea), para
// mirarlos sin abrir el juego:
// `node tools/textos/esbuild.mjs tools/visor-galeria.ts galeria <carpeta> [ids,…] [hora] [rumbo]`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { PixelBuffer } from '../src/art/pixel';
import type { Heading } from '../src/core/model';
import { ESCRITORIO } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import { drawGaleria, GALERIA } from '../src/world/visor/galeria';
import { png } from './visor-png';

const [dir, ids, hora, rumbo] = process.argv.slice(2);
mkdirSync(dir!, { recursive: true });
const N = Number(process.env.N ?? 8);
const visor = new Visor(ESCRITORIO);
const hour = Number(hora ?? 13);
const heading = (rumbo ?? 'bosque') as Heading;
const lista = ids
  ? GALERIA.filter((g) => ids.split(',').includes(g.id))
  : GALERIA.filter((g) => g.make);
for (const ef of lista) {
  // La franja: de un poco por encima de las cabezas al suelo, y del de atrás al enemigo.
  const e = visor.e;
  const x0 = Math.round(e.w * (ef.segundo ? 0.1 : 0.26));
  const x1 = Math.round(e.w * 0.8);
  const y0 = Math.max(0, e.feet - 56);
  const y1 = Math.min(e.h, e.feet + 8);
  const W = x1 - x0;
  const H = y1 - y0;
  const out = new PixelBuffer(W * 2 + 1, (H + 1) * Math.ceil(N / 2));
  out.data.fill(0xff251418);
  for (let i = 0; i < N; i++) {
    const s = ((i + 0.5) / N) * ef.dur;
    const b = drawGaleria(visor, ef, { heading, hour }, s, s);
    const ox = (i % 2) * (W + 1);
    const oy = Math.floor(i / 2) * (H + 1);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        out.data[(oy + y) * out.w + ox + x] = b.data[(y0 + y) * b.w + x0 + x]!;
  }
  writeFileSync(`${dir}/${ef.id}.png`, png(out, 3));
}
console.log(`${lista.length} hojas en ${dir}`);
