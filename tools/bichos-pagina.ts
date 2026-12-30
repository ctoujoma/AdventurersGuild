// Lo que enseña la página de decisiones de los enemigos por código: una tira de fotogramas por
// enemigo y color, con sus datos (`datos.json`), y los fotogramas de una pelea en el visor:
// `node tools/textos/esbuild.mjs tools/bichos-pagina.ts bichosp <carpeta>`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './visor-png';
import { PixelBuffer } from '../src/art/pixel';
import type { FoeArt, FoeSeq } from '../src/art/foes';
import {
  avispaArt,
  espectroArt,
  murcielagoArt,
  orcoTrasgoArt,
  orcoTrolArt,
} from '../src/art/bichos';
import { aranaArt, expFoeArt, trolArt } from '../src/art/expFoes';
import { fightSprites, FEET_Y } from '../src/art/heroes/hero';
import { banditLook } from '../src/world/battle';
import { encuadre } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import type { MarchNow } from '../src/world/visor/marcha';

const [dir = '.'] = process.argv.slice(2);
mkdirSync(`${dir}/visor`, { recursive: true });
const ORDEN: FoeSeq[] = ['idle', 'windup', 'strike', 'hurt', 'down'];
const datos: Record<string, unknown> = {};
function tira(n: string, a: FoeArt) {
  const { w, h } = a.poses.idle;
  const pasos = ORDEN.map((s) => a.seq?.[s] ?? [a.poses[s]]);
  const todos = pasos.flat();
  const out = new PixelBuffer(w * todos.length, h);
  todos.forEach((b, i) => out.blit(b, i * w, h - b.h));
  writeFileSync(`${dir}/${n}.png`, png(out, 1, true));
  datos[n] = { w, h, foot: a.foot, fps: a.vuela ?? 5, n: pasos.map((p) => p.length) };
}
const tres = { murcielago: murcielagoArt, avispa: avispaArt, espectro: espectroArt };
for (const [n, f] of Object.entries(tres)) for (let k = 0; k < 3; k++) tira(`${n}-${k}`, f(k));
for (let k = 0; k < 2; k++) {
  tira(`orcoA-${k}`, orcoTrolArt(k));
  tira(`orcoB-${k}`, orcoTrasgoArt(k));
}
tira('rata', expFoeArt('ruinas', 2).art);
tira('arana', aranaArt());
tira('ahogado', expFoeArt('marismas', 1).art);
tira('trasgo', expFoeArt('sierra', 1).art);
tira('trol', trolArt());
const { look, marks } = banditLook('navajero', 3);
const heroe = fightSprites(look, marks).ready;
const pie = heroe.crop(0, 0, heroe.w, FEET_Y + 1);
writeFileSync(`${dir}/heroe.png`, png(pie, 1, true));
datos.heroe = { w: pie.w, h: pie.h, foot: 9, fps: 1, n: [1] };
writeFileSync(`${dir}/datos.json`, JSON.stringify(datos));

const crew: MarchNow['crew'] = [
  { id: 'a', name: 'V', seed: 'violante-7', cls: 'guerrero', sex: 'f', fate: 'ok' },
  { id: 'b', name: 'T', seed: 'toda-3', cls: 'explorador', sex: 'f', fate: 'ok' },
];
const CASOS: [string, MarchNow['terrain'], FoeArt[]][] = [
  ['murcielago', 'ruina', [murcielagoArt(), murcielagoArt(1)]],
  ['avispa', 'bosque', [avispaArt(), avispaArt(1)]],
  ['espectro', 'pantano', [espectroArt()]],
  ['orcoA', 'monte', [orcoTrolArt(), orcoTrolArt(1)]],
  ['orcoB', 'monte', [orcoTrasgoArt(), orcoTrasgoArt(1)]],
];
const e = encuadre(200, 88, 0.4, 0.6, 0.86);
for (const [n, terrain, foes] of CASOS)
  for (const hour of [12, 23]) {
    const v = new Visor(e);
    const m: MarchNow = {
      seed: 'bichos',
      terrain,
      crew,
      mode: 'fight',
      night: hour > 20,
      home: false,
      foe: 'alimana',
      foes,
      wild: 0.6,
      hour,
      weather: 'claro',
      day: 2,
    };
    for (let k = 0; k < 60; k++)
      writeFileSync(
        `${dir}/visor/${n}-${hour}-${String(k).padStart(2, '0')}.png`,
        png(v.frame(m, k / 10), 1),
      );
  }
