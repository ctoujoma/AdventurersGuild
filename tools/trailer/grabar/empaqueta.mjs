// Empaqueta un .ts del banco con el código del juego (y los retoques de rodaje) en OBRA/build. Suelto, además lo ejecuta:
//   node tools/trailer/grabar/empaqueta.mjs <entrada.ts> [argumentos…]
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { textosEsbuild } from '../../textos/cargar.mjs';
import { JUEGO, obra } from '../rutas.mjs';
import { PARCHES } from './parches.mjs';

const retoques = {
  name: 'rodaje',
  setup(b) {
    for (const [f, cambia] of Object.entries(PARCHES)) {
      const filter = new RegExp((JUEGO + f).replace(/[.]/g, '\\.') + '$');
      b.onLoad({ filter }, () => ({
        contents: cambia(readFileSync(JUEGO + f, 'utf8'), f),
        loader: f.endsWith('x') ? 'tsx' : 'ts',
      }));
    }
  },
};
/** Devuelve la ruta del paquete. `web`: para meterlo en una página del navegador (si no, para node). */
export async function empaqueta(entrada, { web = false } = {}) {
  const outfile = obra('build', basename(entrada).replace(/\.tsx?$/, web ? '.js' : '.mjs'));
  await build({
    entryPoints: [entrada],
    outfile,
    bundle: true,
    platform: web ? 'browser' : 'node',
    format: web ? 'iife' : 'esm',
    define: web ? { 'import.meta.env': '{}' } : {},
    logLevel: 'warning',
    absWorkingDir: JUEGO,
    plugins: [retoques, textosEsbuild],
    loader: { '.webp': 'empty', '.png': 'empty', '.css': 'empty' },
    jsx: 'automatic',
    jsxImportSource: 'preact',
  });
  return outfile;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [entrada, ...args] = process.argv.slice(2);
  const r = spawnSync('node', [await empaqueta(resolve(entrada)), ...args], { stdio: 'inherit' });
  process.exitCode = r.status ?? 1;
}
