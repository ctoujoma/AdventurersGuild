/**
 * Las muestras del banco (`src/world/visor/banco/`): lo propuesto para los árboles y el equipo, sin
 * enganchar al juego. Saca sus fotogramas en PNG, o una hoja de momentos para mirarlas de una vez.
 *
 *   node tools/textos/esbuild.mjs tools/banco.ts banco <carpeta> [ids,…|todas] [hoja]
 *
 * Y los iconos de los objetos propuestos (los modelos, de común a épica):
 *
 *   node tools/textos/esbuild.mjs tools/banco.ts banco <carpeta> todas iconos
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { PixelBuffer } from '../src/art/pixel';
import { setBeta } from '../src/core/motor/beta';
import { ESCRITORIO } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import {
  ANTES,
  cargaDe,
  duraTotal,
  pintaMuestra,
  type Muestra,
} from '../src/world/visor/banco/escena';
import { BANCO } from '../src/world/visor/banco';
import { MODELOS, UNICOS, iconoNuevo } from '../src/world/visor/banco/equipo-dibujos';
import { itemIcon } from '../src/art/items';
import { LEGENDS } from '../src/art/legendaries';
import { png } from './visor-png';

setBeta(true);
const [dir = 'banco', cual = 'todas', modo = ''] = process.argv.slice(2);
const FPS = Number(process.env.FPS ?? 15);
const hora = Number(process.env.HORA ?? 13);
const visor = new Visor(ESCRITORIO);
const X0 = Math.round(ESCRITORIO.w * 0.25);
const W = 172;
const H = 72;
const Y0 = ESCRITORIO.feet - 62;
const cuadro = (m: Muestra, s: number): PixelBuffer => {
  const b = pintaMuestra(visor, m, s, hora);
  const r = new PixelBuffer(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) r.data[y * W + x] = b.get(X0 + x, Y0 + y);
  return r;
};
const ids = Object.keys(BANCO).filter(
  (id) =>
    cual === 'todas' ||
    cual.split(',').some((q) => q === id || (q.endsWith('*') && id.startsWith(q.slice(0, -1)))),
);
mkdirSync(dir, { recursive: true });
if (modo === 'iconos') {
  const saca = (id: string, b: PixelBuffer) => writeFileSync(`${dir}/i_${id}.png`, png(b, 1, true));
  for (const id of Object.keys(UNICOS)) saca(id, iconoNuevo(id, 4, 32));
  for (const id of Object.keys(MODELOS)) {
    const b = new PixelBuffer(4 * 36, 32);
    for (let r = 0; r < 4; r++) b.blit(iconoNuevo(id, r as 0, 32), r * 36, 0);
    saca(id, b);
  }
  // Las que ya hay, para los conjuntos.
  const clave = (n: string) =>
    n
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/ /g, '_');
  for (const u of Object.keys(LEGENDS)) saca(clave(u), itemIcon('espada', 4, 0, u, 32));
} else if (modo === 'hoja') {
  // Una fila por muestra: la carga y ocho momentos de la acción (o los de `T`, en s).
  const n = Number(process.env.N ?? 7);
  const hoja = new PixelBuffer(n * (W + 2), ids.length * (H + 2));
  ids.forEach((id, j) => {
    const m = BANCO[id]!;
    const ts = process.env.T
      ? process.env.T.split(',').map(Number)
      : Array.from({ length: n - 1 }, (_, i) => 0.08 + ((m.dura - 0.1) * i) / (n - 2));
    [-0.05, ...ts].slice(0, n).forEach((u, i) => {
      hoja.blit(cuadro(m, ANTES + cargaDe(m) + u), i * (W + 2), j * (H + 2));
    });
  });
  writeFileSync(`${dir}/hoja.png`, png(hoja, Number(process.env.Z ?? 1)));
} else
  for (const id of ids) {
    const m = BANCO[id]!;
    const out = `${dir}/${id}`;
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    const n = Math.round(duraTotal(m) * FPS);
    for (let i = 0; i < n; i++)
      writeFileSync(`${out}/${String(i).padStart(4, '0')}.png`, png(cuadro(m, i / FPS), 1));
  }
console.log(`${ids.length} muestras en ${dir}`);
