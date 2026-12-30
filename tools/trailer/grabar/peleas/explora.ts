// Explora una pelea para elegir qué trozo grabar: hoja de momentos (.png) y todo lo que pasa, segundo a segundo (.txt), en OBRA/look/peleas.
//   node tools/trailer/grabar/empaqueta.mjs tools/trailer/grabar/peleas/explora.ts <pelea de specs.ts> [desde] [hasta] [momentos] [columnas] [ancho] [alto]
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from '../../../visor-png';
import { PixelBuffer } from '../../../../src/art/pixel';
import { Camara, encuadre, juega, type Spec } from './pelea';
import { SPECS } from './specs';
const [name, t0s = '0', t1s = '', ns = '24', cols = '4', ws = '320', hs = '180'] =
  process.argv.slice(2);
const sp: Spec | undefined = SPECS[name ?? ''];
if (!sp) throw new Error(`¿Qué pelea? Están: ${Object.keys(SPECS).join(', ')}`);
const j = juega(sp);
const out = `${process.env.OBRA}/look/peleas/`;
mkdirSync(out, { recursive: true });
console.log(
  name,
  'T',
  j.T.toFixed(1),
  'won',
  j.won,
  'heroes',
  j.f.heroes.map((h) => `${h.name}/${h.cls}`).join(', '),
);
writeFileSync(`${out}${name}.txt`, j.eventos.map((e) => `${e.t.toFixed(1)} ${e.s}`).join('\n'));
const a = Number(t0s),
  b = t1s ? Number(t1s) : j.T + 2,
  n = Number(ns),
  C = Number(cols),
  W = Number(ws),
  H = Number(hs);
const cam = new Camara(j, encuadre(W, H, 0.5, 0.66));
const hoja = new PixelBuffer((W + 2) * C, (H + 2) * Math.ceil(n / C));
let last = a - 1;
for (let i = 0; i < n; i++) {
  const t = a + ((b - a) * i) / Math.max(1, n - 1);
  // (Se pasa por los de en medio para que el tiempo y los efectos lleguen como en el juego.)
  cam.cuadro(Math.max(last, t - 0.2));
  const f = cam.cuadro(t);
  last = t;
  const ox = (i % C) * (W + 2),
    oy = Math.floor(i / C) * (H + 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) hoja.set(ox + x, oy + y, f.get(x, y));
}
writeFileSync(`${out}${name}.png`, png(hoja, 1));
