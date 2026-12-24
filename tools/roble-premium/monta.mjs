/**
 * Monta la página para decidir la pasada de calidad de El Roble en un solo HTML:
 * `node tools/roble-premium/monta.mjs <salida.html> [carpeta con ahora-{pc,movil,tumbado}.webp]`.
 */
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const [salida, fotos] = process.argv.slice(2);
const aqui = new URL('.', import.meta.url).pathname;
const datos = execFileSync('node', ['tools/textos/esbuild.mjs', `${aqui}datos.ts`, 'roble-datos'], {
  encoding: 'utf8',
}).trim();
const js = await build({
  entryPoints: [`${aqui}maqueta.ts`],
  bundle: true,
  write: false,
  format: 'iife',
  charset: 'utf8',
});
const foto = (n) => {
  const f = `${fotos}/${n}.webp`;
  return fotos && existsSync(f)
    ? `data:image/webp;base64,${readFileSync(f).toString('base64')}`
    : '';
};
const pon = {
  '/*CIFRAS*/': `data:font/woff2;base64,${readFileSync('src/assets/fonts/jersey-10-latin-400-normal.woff2').toString('base64')}`,
  '/*DATOS*/': `window.DATOS=${datos.replaceAll('<', '\\u003c')};window.AHORA=${JSON.stringify({ pc: foto('ahora-pc'), movil: foto('ahora-movil'), tumbado: foto('ahora-tumbado') })};`,
  '/*CODIGO*/': js.outputFiles[0].text.replaceAll('</script', '<\\/script'),
};
let html = readFileSync(`${aqui}pagina.html`, 'utf8');
for (const [k, v] of Object.entries(pon)) html = html.replace(k, () => v);
writeFileSync(salida, html);
