// El escudo del gremio (la jarra en campo vino), a 11× y con su sombra, para el título: OBRA/rotulos/escudo.png
//   node tools/trailer/grabar/empaqueta.mjs tools/trailer/grabar/rotulos/escudo.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from '../../../visor-png';
import { PixelBuffer } from '../../../../src/art/pixel';
import { CREST_COLORS } from '../../../../src/data/custom';
import { crestBoard } from '../../../../src/world/props';

const SOMBRA = 0xff251418; // (ABGR) la tinta del juego
const b = crestBoard(CREST_COLORS.vino.field, CREST_COLORS.vino.dark, 'jarra');
const o = new PixelBuffer(b.w + 6, b.h + 8);
const lleno = (x: number, y: number) =>
  x >= 0 && y >= 0 && x < b.w && y < b.h && b.get(x, y) >>> 24 > 0;
for (let y = 0; y < o.h; y++)
  for (let x = 0; x < o.w; x++) {
    if (lleno(x - 3, y - 3)) o.set(x, y, b.get(x - 3, y - 3));
    else if (lleno(x - 3, y - 4)) o.set(x, y, SOMBRA);
  }
const dir = `${process.env.OBRA}/rotulos`;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/escudo.png`, png(o, 11, true));
console.log(`${dir}/escudo.png`);
