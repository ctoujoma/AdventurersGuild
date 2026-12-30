// Hojas de los enemigos hechos por código (`src/art/bichos.ts`), todos sus fotogramas por acción:
// `node tools/textos/esbuild.mjs tools/bichos-hoja.ts bichos <carpeta>`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './visor-png';
import { PixelBuffer } from '../src/art/pixel';
import type { FoeSeq } from '../src/art/foes';
import {
  avispaArt,
  espectroArt,
  murcielagoArt,
  orcoTrasgoArt,
  orcoTrolArt,
} from '../src/art/bichos';

const [dir = '.'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const ORDEN: FoeSeq[] = ['idle', 'windup', 'strike', 'hurt', 'down'];
for (const [n, hace] of Object.entries({
  murcielago: murcielagoArt,
  avispa: avispaArt,
  espectro: espectroArt,
  orco_trol: orcoTrolArt,
  orco_trasgo: orcoTrasgoArt,
}))
  for (const k of n.startsWith('orco') ? [0, 1] : [0, 1, 2]) {
    const a = hace(k);
    const { w, h } = a.poses.idle;
    const filas = ORDEN.map((s) => a.seq![s]!);
    const out = new PixelBuffer((w + 2) * Math.max(...filas.map((f) => f.length)), (h + 2) * 5);
    out.rect(0, 0, out.w, out.h, '#8a9482');
    filas.forEach((f, j) => f.forEach((b, i) => out.blit(b, i * (w + 2), j * (h + 2))));
    writeFileSync(`${dir}/${n}-${k}.png`, png(out, 3));
  }
