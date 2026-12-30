// Los enemigos hechos por código (`src/art/bichos.ts`) peleando en el visor, de día y de noche:
// `node tools/textos/esbuild.mjs tools/bichos-visor.ts bichosv <carpeta>`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './visor-png';
import { PixelBuffer } from '../src/art/pixel';
import type { FoeArt } from '../src/art/foes';
import {
  avispaArt,
  espectroArt,
  murcielagoArt,
  orcoTrasgoArt,
  orcoTrolArt,
} from '../src/art/bichos';
import { aranaArt, expFoeArt } from '../src/art/expFoes';
import { encuadre } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import type { MarchNow } from '../src/world/visor/marcha';

const [dir = '.'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const crew: MarchNow['crew'] = [
  { id: 'a', name: 'V', seed: 'violante-7', cls: 'guerrero', sex: 'f', fate: 'ok' },
  { id: 'b', name: 'T', seed: 'toda-3', cls: 'explorador', sex: 'f', fate: 'ok' },
];
/** Cada uno en su rumbo, con un calcado al lado. */
const CASOS: [string, MarchNow['terrain'], () => FoeArt[]][] = [
  ['murcielago', 'ruina', () => [murcielagoArt(), murcielagoArt(1), expFoeArt('ruinas', 2).art]],
  ['avispa', 'bosque', () => [avispaArt(), avispaArt(1), aranaArt()]],
  ['espectro', 'pantano', () => [espectroArt(), expFoeArt('marismas', 1).art]],
  ['orco_trol', 'monte', () => [orcoTrolArt(), orcoTrolArt(1), expFoeArt('sierra', 1).art]],
  ['orco_trasgo', 'monte', () => [orcoTrasgoArt(), orcoTrasgoArt(1), expFoeArt('sierra', 1).art]],
];
const e = encuadre(240, 96, 0.4, 0.6, 0.86);
for (const [n, terrain, foes] of CASOS) {
  const out = new PixelBuffer(e.w * 3 + 4, e.h * 2 + 2);
  [12, 23].forEach((hour, j) => {
    const v = new Visor(e);
    const m: MarchNow = {
      seed: 'bichos',
      terrain,
      crew,
      mode: 'fight',
      night: hour > 20,
      home: false,
      foe: 'alimana',
      foes: foes(),
      loop: true,
      wild: 0.6,
      hour,
      weather: 'claro',
      day: 2,
    };
    for (let k = 0; k <= 60; k++) {
      const b = v.frame(m, k / 10);
      const i = [22, 34, 47].indexOf(k);
      if (i >= 0) out.blit(b, i * (e.w + 2), j * (e.h + 2));
    }
  });
  writeFileSync(`${dir}/visor-${n}.png`, png(out, 2));
}
