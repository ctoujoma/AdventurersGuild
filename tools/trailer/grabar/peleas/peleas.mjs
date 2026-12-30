// Graba los trozos de pelea de peleas.json, por capas (para moverlas luego por separado), en OBRA/cap/pelea:
//   node tools/trailer/grabar/peleas/peleas.mjs [ids…]
// Cada uno: [pelea de specs.ts, «fotograma:segundo,…» (a qué velocidad pasa), semilla si no es la suya].
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { carpeta } from '../../rutas.mjs';
import { empaqueta } from '../empaqueta.mjs';

const TROZOS = JSON.parse(readFileSync(new URL('./peleas.json', import.meta.url)));
const dir = carpeta('cap', 'pelea');
const graba = await empaqueta(fileURLToPath(new URL('./graba.ts', import.meta.url)));
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(TROZOS)) {
  const [pelea, claves, semilla] = TROZOS[id];
  const args = [join(dir, id + '.mkv'), pelea, '480', '270', claves, ...(semilla ? [semilla] : [])];
  const r = spawnSync('node', [graba, ...args], { encoding: 'utf8' });
  console.log(id, (r.stdout + r.stderr).slice(0, 900).trim());
  if (r.status) process.exitCode = 1;
}
