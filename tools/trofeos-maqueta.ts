/**
 * Maqueta de los trofeos grandes de las revanchas: la cabeza del jefe (de su propio dibujo) sobre
 * una tabla con el marco del metal, y la fila de hoy al lado, a la misma escala.
 *   node tools/textos/esbuild.mjs tools/trofeos-maqueta.ts <nombre> <carpeta>
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { bossFoeArt } from '../src/art/bossCalco';
import { itemIcon, trophyIcon } from '../src/art/items';
import { P } from '../src/art/palette';
import { PixelBuffer, alpha } from '../src/art/pixel';
import type { BossKind } from '../src/data/bosses';
import { caraJefe } from '../src/ui/jefeVisor';
import { foeFrame } from '../src/world/visor/gente';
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

/** Tabla en forma de escudo con marco de platino y remaches; la cabeza asoma por los lados. */
export function trofeoGrande(boss: BossKind): PixelBuffer {
  const art = bossFoeArt(boss);
  const img = foeFrame(art, 'idle', 0, 0);
  const r = caraJefe(boss, img);
  const w = 41;
  const h = 46;
  const b = new PixelBuffer(w, h);
  const corte = (y: number) => {
    const k = y - (h - 14);
    return k <= 0 ? 0 : Math.round((k / 14) ** 2 * (w / 2 - 3));
  };
  for (let y = 0; y < h; y++) {
    const c = corte(y);
    for (let x = c; x < w - c; x++) {
      const d = Math.min(x - c, w - c - 1 - x, y, y >= h - 14 ? 99 : h - y);
      const borde = y === h - 1 || corte(y + 1) > x || corte(y + 1) > w - 1 - x ? 0 : d;
      const luz = x + y < (w + h) / 2;
      b.set(
        x,
        y,
        borde === 0
          ? P.black
          : borde === 1
            ? luz
              ? P.white
              : P.fog
            : borde === 2
              ? luz
                ? P.mist
                : P.steel
              : borde === 3
                ? P.bark
                : (x * 3 + (y >> 2)) % 11 === 0
                  ? P.bark
                  : P.umber,
      );
    }
  }
  // La cabeza, mirando a la izquierda, con su filo oscuro.
  const en = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < r.w && y < r.h && alpha(img.get(r.x + r.w - 1 - x, r.y + y)) > 0;
  for (let y = -1; y <= r.h; y++)
    for (let x = -1; x <= r.w; x++) {
      const px = ((w - r.w) >> 1) + x;
      const py = 5 + ((29 - r.h) >> 1) + y;
      if (en(x, y)) b.data[py * w + px] = img.get(r.x + r.w - 1 - x, r.y + y);
      else if (
        px > 3 &&
        px < w - 4 &&
        (en(x - 1, y) || en(x + 1, y) || en(x, y - 1) || en(x, y + 1))
      )
        b.set(px, py, P.black);
    }
  return b;
}

for (const j of JEFES) {
  const g = trofeoGrande(j);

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
  const g = trofeoGrande(j);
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
