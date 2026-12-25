/**
 * Maqueta de los trofeos grandes de las revanchas: la cabeza del jefe (de su propio dibujo) sobre
 * una tabla con el marco del metal, y la fila de hoy al lado, a la misma escala.
 *   node tools/textos/esbuild.mjs tools/trofeos-maqueta.ts <nombre> <carpeta>
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { itemIcon, trophyIcon } from '../src/art/items';
import { P } from '../src/art/palette';
import { PixelBuffer } from '../src/art/pixel';
import type { BossKind } from '../src/data/bosses';
import { trofeoJefe } from '../src/ui/trofeoJefe';
import { LEYENDA_IDS } from '../src/data/hilos';
import { t } from '../src/textos';
import { png } from './visor-png';

const out = process.argv[2] ?? 'trofeos';
mkdirSync(out, { recursive: true });
const JEFES: BossKind[] = [
  'bestia',
  'archivero',
  'ahogado',
  'sierpe',
  'jabali',
  'reina',
  'dragona',
];

for (const j of JEFES) {
  const g = trofeoJefe(j);

  writeFileSync(`${out}/${j}.png`, png(g, 5));
}
const pared = new PixelBuffer(392, 64);
pared.rect(0, 0, 392, 64, P.bark);
for (let x = 0; x < 392; x += 11) pared.vline(x, 0, 64, P.ebony);
let x = 6;
for (const i of ['cabeza', 'calavera', 'colmillos', 'idolo'] as const) {
  pared.blit(trophyIcon(i), x, 24);
  x += 18;
}
for (const j of JEFES) {
  const g = trofeoJefe(j);
  pared.blit(g, x, 32 - (g.h >> 1));
  x += g.w + 3;
}
writeFileSync(`${out}/pared.png`, png(pared, 4));
// Las legendarias, para la carta donde se elige una.
for (const id of LEYENDA_IDS)
  writeFileSync(
    `${out}/${id}.png`,
    png(itemIcon('espada', 4, 0, t(`objetos.equipo.${id}.nombre`)), 5),
  );
// Los tres marcos (platino, mitril y oro).
const marcos = new PixelBuffer(41 * 3 + 8, 46);
[1, 2, 3].forEach((v, k) => marcos.blit(trofeoJefe('sierpe', v), k * 45, 0));
writeFileSync(`${out}/marcos.png`, png(marcos, 4));
