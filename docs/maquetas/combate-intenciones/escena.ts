// Escenas del visor para las láminas que no salen tal cual del juego, con el encuadre de «Ver la
// pelea» (`ExpFightReplay`, `frameFor`) a 1280 × 760 y a 420 × 860 y los héroes de `captura.mjs`:
// - `st-cuatro-*`: cuatro bandidos (matón, cabecilla, ganzúa y arquero) con sus capas (hoy el
//   visor dibuja tres contrabandistas), para la lámina (f);
// - `st-ruinas-*`: las ruinas con el grupo plantado ante la dragona de ceniza, sin la dragona, y
//   `dragona-<pose>.png` (sus dibujos con fondo transparente), para pintarla en el aire (e).
// `node tools/textos/esbuild.mjs docs/maquetas/combate-intenciones/escena.ts escena <carpeta>`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from '../../../tools/visor-png';
import { contrabandistaArt, expGuardianArt } from '../../../src/art/expFoes';
import type { FoeArt } from '../../../src/art/foes';
import { PixelBuffer } from '../../../src/art/pixel';
import { encuadre } from '../../../src/world/visor/encuadre';
import { Visor } from '../../../src/world/visor/escena';
import type { MarchNow } from '../../../src/world/visor/marcha';

const [dir = 'escena'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const crew: MarchNow['crew'] = [
  { id: 'prueba0', name: 'Telmo', seed: 'prueba-0', cls: 'guerrero', sex: 'm', fate: 'ok' },
  { id: 'prueba1', name: 'Quiteria', seed: 'prueba-1', cls: 'mago', sex: 'f', fate: 'ok' },
  { id: 'prueba2', name: 'Casilda', seed: 'prueba-2', cls: 'clerigo', sex: 'f', fate: 'ok' },
  { id: 'prueba3', name: 'Bruno', seed: 'prueba-3', cls: 'picaro', sex: 'm', fate: 'ok' },
];
const m: MarchNow = {
  seed: 'maqueta-bandidos',
  terrain: 'pantano',
  crew,
  mode: 'fight',
  night: false,
  home: false,
  foe: 'bandido',
  foes: [0, 1, 2, 3].map((i) => contrabandistaArt(i)),
  wild: 0.5,
  hour: 11,
  weather: 'claro',
  day: 2,
};
for (const [tag, enc] of [
  ['esc', encuadre(320, 176, 0.5, 0.66)],
  ['mov', encuadre(156, 277, 0.42, 0.58, 0.76)],
] as const) {
  const v = new Visor(enc);
  v.frame(m, 0);
  for (const t of [0.4, 1.2, 2.0, 2.8]) {
    writeFileSync(`${dir}/st-cuatro-${t}-${tag}.png`, png(v.frame(m, t), 1));
  }
}

// La dragona, invisible (mismo hueco, para que el grupo se plante igual), y sus dibujos sueltos.
const dragona = expGuardianArt('ruinas');
const nada = new PixelBuffer(1, 1);
const hueco: FoeArt = {
  ...dragona,
  poses: Object.fromEntries(Object.keys(dragona.poses).map((k) => [k, nada])) as FoeArt['poses'],
  seq: undefined,
  downAlt: undefined,
};
const ruinas: MarchNow = { ...m, seed: 'maqueta-ruinas', terrain: 'ruina', foes: [hueco] };
for (const [tag, enc] of [
  ['esc', encuadre(320, 176, 0.5, 0.66)],
  ['mov', encuadre(156, 277, 0.42, 0.58, 0.76)],
] as const) {
  const v = new Visor(enc);
  v.frame(ruinas, 0);
  writeFileSync(`${dir}/st-ruinas-${tag}.png`, png(v.frame(ruinas, 2.0), 1));
}
for (const pose of ['idle', 'windup', 'strike'] as const)
  writeFileSync(`${dir}/dragona-${pose}.png`, png(dragona.poses[pose], 1, true));
console.log(`dragona: foot ${dragona.foot}, chest ${dragona.chest}, span ${dragona.span}`);
