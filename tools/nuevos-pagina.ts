// Lo que enseña la página de decisiones de los enemigos nuevos: una tira de fotogramas por enemigo
// y color, un héroe y algunos enemigos de ahora para comparar el tamaño (`datos.json`), y una pelea
// de cada uno en el visor, de día y de noche, en tiras de 60 fotogramas (6 de ancho):
// `node tools/textos/esbuild.mjs tools/nuevos-pagina.ts nuevosp <carpeta>`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './visor-png';
import { PixelBuffer } from '../src/art/pixel';
import type { FoeArt, FoeSeq } from '../src/art/foes';
import { BICHOS_NUEVOS } from '../src/art/bichosNuevos';
import { GUARDIANES_NUEVOS } from '../src/art/guardianesNuevos';
import { fightSprites, FEET_Y } from '../src/art/heroes/hero';
import { banditLook } from '../src/world/battle';
import { encuadre } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import type { MarchNow } from '../src/world/visor/marcha';

const [dir = '.'] = process.argv.slice(2);
mkdirSync(`${dir}/visor`, { recursive: true });
const ORDEN: FoeSeq[] = ['idle', 'windup', 'strike', 'hurt', 'down'];
const tiras: Record<string, unknown> = {};
function tira(n: string, a: FoeArt) {
  const { w, h } = a.poses.idle;
  const pasos = ORDEN.map((s) => a.seq?.[s] ?? [a.poses[s]]);
  const todos = pasos.flat();
  const out = new PixelBuffer(w * todos.length, h);
  todos.forEach((b, i) => out.blit(b, i * w, h - b.h));
  writeFileSync(`${dir}/${n}.png`, png(out, 1, true));
  tiras[n] = { w, h, foot: a.foot, fps: a.vuela ?? 5, n: pasos.map((p) => p.length) };
}
for (const [n, f] of Object.entries(GUARDIANES_NUEVOS)) tira(`${n}-0`, f());
for (const [n, [f, k]] of Object.entries(BICHOS_NUEVOS))
  for (let i = 0; i < k; i++) tira(`${n}-${i}`, f(i));
const { look, marks } = banditLook('navajero', 3);
const heroe = fightSprites(look, marks).ready;
const pie = heroe.crop(0, 0, heroe.w, FEET_Y + 1);
writeFileSync(`${dir}/heroe.png`, png(pie, 1, true));
tiras.heroe = { w: pie.w, h: pie.h, foot: 9, fps: 1, n: [1] };

const RUMBO: Record<string, MarchNow['terrain']> = {
  astado: 'bosque',
  lechuza: 'monte',
  sapo: 'pantano',
  campana: 'ruina',
  bruja: 'pantano',
  mimico: 'ruina',
  fatuo: 'pantano',
  seta: 'bosque',
  canto: 'monte',
  armadura: 'ruina',
};
const crew: MarchNow['crew'] = [
  { id: 'a', name: 'V', seed: 'violante-7', cls: 'guerrero', sex: 'f', fate: 'ok' },
  { id: 'b', name: 'T', seed: 'toda-3', cls: 'explorador', sex: 'f', fate: 'ok' },
];
const e = encuadre(200, 96, 0.4, 0.6, 0.86);
for (const [n, terrain] of Object.entries(RUMBO)) {
  const b = BICHOS_NUEVOS[n];
  const foes = b ? [b[0](0), b[0](1)] : [GUARDIANES_NUEVOS[n]!()];
  for (const hour of [12, 23]) {
    const v = new Visor(e);
    const m: MarchNow = {
      seed: 'nuevos',
      terrain,
      crew,
      mode: 'fight',
      night: hour > 20,
      home: false,
      foe: foes[0]!.kind,
      foes,
      wild: 0.6,
      hour,
      weather: 'claro',
      day: 2,
    };
    const out = new PixelBuffer(e.w * 6, e.h * 10);
    for (let k = 0; k < 60; k++)
      out.blit(v.frame(m, k / 10), (k % 6) * e.w, Math.floor(k / 6) * e.h);
    writeFileSync(`${dir}/visor/${n}-${hour > 20 ? 'noche' : 'dia'}.png`, png(out, 1));
  }
}
writeFileSync(`${dir}/datos.json`, JSON.stringify({ tiras, visor: { w: e.w, h: e.h } }));
