// Las fotos de las seis bandas para el bestiario (`world/visor/fotoBanda.ts`), en una lámina.
// `node tools/textos/esbuild.mjs tools/fotos-bandas.ts fotosBandas <carpeta>`
import { mkdirSync, writeFileSync } from 'node:fs';
import { PixelBuffer } from '../src/art/pixel';
import { fotoBanda, sombraBanda } from '../src/world/visor/fotoBanda';
import { png } from './visor-png';

const dir = process.argv[2]!;
mkdirSync(dir, { recursive: true });
const hoja = new PixelBuffer(160 * 2 + 4, 92 * 3 + 8);
for (let i = 0; i < 6; i++) {
  const t = performance.now();
  const fs = fotoBanda(i);
  console.log(i, Math.round(performance.now() - t), 'ms');
  hoja.blit(fs[0]!, (i % 2) * 164, Math.floor(i / 2) * 96);
  fs.forEach((b, k) => writeFileSync(`${dir}/${i}-${k}.png`, png(b, 4)));
}
writeFileSync(`${dir}/hoja.png`, png(hoja, 4));
writeFileSync(`${dir}/sombra.png`, png(sombraBanda(2), 4));
