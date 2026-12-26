// Las seis bandas de los asaltos, cada una con su aspecto (`art/bandas.ts`): en fila, de
// noche y en el camino, con los dibujos del juego. `node tools/textos/esbuild.mjs tools/bandas.ts bandas <carpeta>`
import { mkdirSync, writeFileSync } from 'node:fs';
import { FEET_Y, fightSprites } from '../src/art/heroes/hero';
import type { PixelBuffer } from '../src/art/pixel';
import { bandido } from '../src/art/bandas';
import { BANDAS } from '../src/core/bandas';
import { ARMA_MANO } from '../src/world/armaMano';
import { WEAPONS } from '../src/world/weapons';
import { encuadre } from '../src/world/visor/encuadre';
import { HAND } from '../src/art/heroes/hero';
import { SWING } from '../src/world/visor/gente';
import { putRot } from '../src/world/visor/pintar';
import { Visor } from '../src/world/visor/escena';
import { escenaDe } from '../src/world/visor/galeria';
import type { MarchNow } from '../src/world/visor/marcha';
import { png } from './visor-png';

const IDS = ['tuerto', 'cuervo', 'ratas', 'compania', 'lobos', 'mano'];

const dir = process.argv[2]!;
mkdirSync(dir, { recursive: true });
const E = encuadre(216, 72, 0.3, 0.5, 0.84);
for (const [n, id] of IDS.entries()) {
  const v = new Visor(E);
  const b: PixelBuffer = v.frame(
    {
      ...escenaDe({ heading: 'bosque', hour: 20 }),
      mode: 'march',
      crew: [],
    } as unknown as MarchNow,
    1,
  );
  const suelo = E.feet;
  BANDAS[n]!.gente.forEach((foe, i) => {
    const q = bandido(n, foe, i);
    const p = fightSprites(q.look, q.marks).ready;
    const x = 14 + (5 - i) * 34;
    const y = suelo + (i % 2 ? 5 : 0);
    b.blit(p, x, y - FEET_Y);
    const w = WEAPONS[ARMA_MANO[q.arma] ?? 'daga'];
    const h = HAND.ready;
    putRot(b, w.img, x + h.x, y - FEET_Y + h.y, w.px, w.py, q.arma === 'arco' ? 0 : SWING.ready);
  });
  writeFileSync(`${dir}/${id}.png`, png(b, 4));
}
