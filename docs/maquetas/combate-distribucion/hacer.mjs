/**
 * Monta `index.html` (las maquetas de distribución de la pelea): el CSS del juego de la rama del
 * #357 (de su `dist/`, con las letras dentro), el DOM de la pelea del jefe sacado del juego
 * (`captura.mjs`), las escenas del visor (`escena.ts`) y lo nuevo (`lamina.js`, `lamina.css`):
 *
 *   node docs/maquetas/combate-distribucion/hacer.mjs <dist/assets de la rama del #357> <captura> <escenas>
 *
 * La página sola enseña todas las láminas; `index.html?l=<id>&s=<esc|mov>` enseña una a pantalla
 * completa (así se sacan los PNG, con `fotos.mjs`).
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const here = new URL('.', import.meta.url);
const [distDir, cap, esc] = process.argv.slice(2);
if (!distDir || !cap || !esc) throw new Error('uso: hacer.mjs <dist/assets> <captura> <escenas>');

const dist = `${distDir.replace(/\/$/, '')}/`;
const cssFile = readdirSync(dist).find((f) => /^index-.*\.css$/.test(f));
let css = readFileSync(dist + cssFile, 'utf8');
css = css.replace(/,url\(\.\/[^)]+\.woff\) format\("woff"\)/g, '');
css = css.replace(/url\(\.\/([^)]+\.woff2)\)/g, (_, f) => {
  const b = readFileSync(dist + f).toString('base64');
  return `url(data:font/woff2;base64,${b})`;
});

const png = (p) => `data:image/png;base64,${readFileSync(p).toString('base64')}`;
const T = ['esc', 'mov'];
const dom = (n) => Object.fromEntries(T.map((t) => [t, JSON.parse(readFileSync(`${cap}/dom-${n}-${t}.json`, 'utf8')).html]));
// La pantalla del jefe solo (la bestia) y la de un jefe con esbirros (la Reina), a media pelea.
const DOM = { solo: dom('bestia-4'), grupo: dom('reina-4') };
const IMG = {};
const CARA = {};
for (const f of readdirSync(esc).filter((f) => f.endsWith('.png'))) {
  if (f.startsWith('cara-')) CARA[f.slice(5, -4)] = png(`${esc}/${f}`);
  else IMG[f.slice(0, -4)] = png(`${esc}/${f}`);
}
const POS = JSON.parse(readFileSync(`${esc}/pos.json`, 'utf8'));
const CIFRAS = JSON.parse(readFileSync(`${esc}/cifras.json`, 'utf8'));
// Hoy: el momento de cada captura (sin cartel de fase ni destellos encima).
const MOMENTO = { bestia: 2, reina: 2, dragona: 2 };
const HOY = {};
for (const t of T)
  for (const [j, i] of Object.entries(MOMENTO)) HOY[`${j}-${t}`] = png(`${cap}/full-${j}-${i}-${t}.png`);

const raiz = JSON.parse(readFileSync(`${cap}/raiz.json`, 'utf8')).style ?? '';
const js = readFileSync(new URL('lamina.js', here), 'utf8');
const mq = readFileSync(new URL('lamina.css', here), 'utf8');
const KS = { esc: [5, 4, 3], mov: [3, 2] };
const data = JSON.stringify({ DOM, IMG, POS, CARA, HOY, CIFRAS, KS }).replace(/<\/script/g, '<\\/script');

writeFileSync(
  new URL('index.html', here),
  `<!doctype html>
<html lang="es" data-estilo="cristal" style="${raiz.replace(/"/g, '&quot;')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Maquetas · la pelea, repartida (dos líneas y un hueco)</title>
<style>${css}</style>
<style>${mq}</style>
</head>
<body>
<script>window.D = ${data};</script>
<script>${js}</script>
</body>
</html>
`,
);
console.log('index.html', Math.round((css.length + js.length + data.length) / 1024), 'KB');
