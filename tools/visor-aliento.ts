// El aliento de los dragones en la pelea del visor (`art/aliento.ts`): los fotogramas de cada
// guardián dragón mientras echa el aliento, para hacer un GIF:
// `node tools/textos/esbuild.mjs tools/visor-aliento.ts aliento <carpeta>`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './visor-png';
import { ESCRITORIO } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import type { MarchNow } from '../src/world/visor/marcha';
import type { Heading } from '../src/core/model';
const [dir] = process.argv.slice(2);
mkdirSync(dir!, { recursive: true });
const crew: MarchNow['crew'] = [
  { id: 'a', name: 'V', seed: 'violante-7', cls: 'guerrero', sex: 'f', fate: 'ok' },
  { id: 'b', name: 'T', seed: 'toda-3', cls: 'explorador', sex: 'f', fate: 'ok' },
  { id: 'c', name: 'O', seed: 'odo-11', cls: 'mago', sex: 'm', fate: 'ok' },
];
const FPS = 20;
for (const [heading, terrain] of [
  ['sierra', 'monte'],
  ['ruinas', 'ruina'],
] as const) {
  const m: MarchNow = {
    seed: 'visor-pelea',
    terrain,
    crew,
    mode: 'fight',
    night: false,
    home: false,
    foe: 'bestia',
    wild: 0.5,
    hour: 11,
    weather: 'claro',
    day: 2,
    rival: { heading: heading as Heading, idx: 0, guardian: true },
  };
  const v = new Visor(ESCRITORIO);
  let k = 0;
  let last = -99;
  for (let i = 0; i < FPS * 30 && k < 3 * 30; i++) {
    const img = v.frame(m, i / FPS);
    const fx = (v as unknown as { gente: { fx: { k: string }[] } }).gente.fx;
    const on = fx.some((f) => f.k === 'breath');
    if (on) last = i;
    // Lo que echa y medio segundo más (el humo, la mancha).
    if (i - last < FPS * 0.5)
      writeFileSync(`${dir}/${heading}-${String(k++).padStart(3, '0')}.png`, png(img, 2));
  }
  console.log(heading, k);
}
