/**
 * Empaqueta la página del prototipo: `node tools/decorar/build.mjs <carpeta de salida>` deja allí
 * `index.html` y `motor.js`.
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { loadTexts } from '../textos/cargar.mjs';

const aqui = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.argv[2] ?? 'decorar');
const { es } = loadTexts();
// Solo los textos en español: la página no cambia de idioma.
const textos = {
  name: 'textos-es',
  setup(b) {
    b.onResolve({ filter: /^virtual:textos$/ }, () => ({ path: 't', namespace: 't' }));
    b.onLoad({ filter: /.*/, namespace: 't' }, () => ({
      contents: `export default ${JSON.stringify({ es })}`,
      loader: 'js',
    }));
  },
};
mkdirSync(out, { recursive: true });
await build({
  entryPoints: [join(aqui, 'motor.ts')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  plugins: [textos],
  jsx: 'automatic',
  jsxImportSource: 'preact',
  define: { 'import.meta.env': '{}' },
  outfile: join(out, 'motor.js'),
  logLevel: 'error',
});
copyFileSync(join(aqui, 'index.html'), join(out, 'index.html'));
