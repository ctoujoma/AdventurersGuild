/**
 * Monta la página de decisiones de El Palomar:
 * `node tools/palomar/monta.mjs <carpeta de salida>` (con las capturas ya en `<carpeta>/img`: ver
 * `docs/palomar.md`).
 */
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { textosEsbuild } from '../textos/cargar.mjs';

const salida = process.argv[2];
const aqui = new URL('.', import.meta.url).pathname;
mkdirSync(`${salida}/fuentes`, { recursive: true });
await build({
  entryPoints: [`${aqui}pagina.ts`],
  bundle: true,
  minify: true,
  format: 'esm',
  charset: 'utf8',
  outfile: `${salida}/pagina.js`,
  plugins: [textosEsbuild],
  loader: { '.webp': 'empty' },
});
const F = [
  ['Pixelify Sans', 400, '@fontsource/pixelify-sans/files/pixelify-sans-latin-400-normal'],
  ['Pixelify Sans', 700, '@fontsource/pixelify-sans/files/pixelify-sans-latin-700-normal'],
  ['Alegreya Sans', 400, '@fontsource/alegreya-sans/files/alegreya-sans-latin-400-normal'],
  ['Alegreya Sans', 700, '@fontsource/alegreya-sans/files/alegreya-sans-latin-700-normal'],
  ['Silkscreen', 400, '@fontsource/silkscreen/files/silkscreen-latin-400-normal'],
].map(([familia, peso, f]) => {
  const n = `${f.split('/').at(-1)}.woff2`;
  copyFileSync(`node_modules/${f}.woff2`, `${salida}/fuentes/${n}`);
  return `@font-face{font-family:'${familia}';font-weight:${peso};font-display:swap;src:url('fuentes/${n}') format('woff2')}`;
});
copyFileSync('src/assets/fonts/jersey-10-latin-400-normal.woff2', `${salida}/fuentes/cifras.woff2`);
F.push(
  `@font-face{font-family:'Cifras';font-display:swap;size-adjust:125%;unicode-range:U+0030-0039;src:url('fuentes/cifras.woff2') format('woff2')}`,
);
writeFileSync(
  `${salida}/index.html`,
  readFileSync(`${aqui}pagina.html`, 'utf8').replace('/*FUENTES*/', () => F.join('\n      ')),
);
