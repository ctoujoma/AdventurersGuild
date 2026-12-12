/**
 * Monta `index.html` (las maquetas de los jefes en el visor, T3.4): el CSS del juego (de `dist/`,
 * con las letras dentro), el DOM de la pelea de cada jefe sacado del juego (`captura.mjs`), las
 * escenas del visor elegidas (`escena.ts`) y lo nuevo (`lamina.js`, `lamina.css`). Desde la raíz,
 * con `npm run build` hecho:
 *
 *   node docs/maquetas/combate-jefes-visor/hacer.mjs <carpeta de captura.mjs> <carpeta de escena.ts>
 *
 * La página sola enseña todas las láminas; `index.html?l=<id>&s=<esc|mov>` enseña una a pantalla
 * completa (así se sacan los PNG, con `fotos.mjs`).
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const here = new URL('.', import.meta.url);
const [cap, esc] = process.argv.slice(2);
if (!cap || !esc) throw new Error('uso: hacer.mjs <captura> <escena>');

const dist = new URL('../../../dist/assets/', here);
const cssFile = readdirSync(dist).find((f) => /^index-.*\.css$/.test(f));
let css = readFileSync(new URL(cssFile, dist), 'utf8');
css = css.replace(/,url\(\.\/[^)]+\.woff\) format\("woff"\)/g, '');
css = css.replace(/url\(\.\/([^)]+\.woff2)\)/g, (_, f) => {
  const b = readFileSync(new URL(f, dist)).toString('base64');
  return `url(data:font/woff2;base64,${b})`;
});

const png = (p) => `data:image/png;base64,${readFileSync(p).toString('base64')}`;
const JEFES = ['bestia', 'ahogado', 'sierpe', 'jabali', 'reina', 'dragona'];
const T = ['esc', 'mov'];
const dom = (n, t) => {
  // Si falta la de un jefe (la captura se cortó), la de la bestia.
  const f = existsSync(`${cap}/dom-${n}-${t}.json`) ? n : 'bestia';
  return JSON.parse(readFileSync(`${cap}/dom-${f}-${t}.json`, 'utf8')).html;
};
const DOM = Object.fromEntries(JEFES.map((j) => [j, Object.fromEntries(T.map((t) => [t, dom(j, t)]))]));

// El momento elegido de cada escena (ver las tiras de `escena.ts`): sin cifras flotando ni
// destellos de golpe encima de quien se señala.
const ESCENAS = {
  bestia: 1.4,
  ahogado: 1.4,
  sierpe: 1.4,
  jabali: 1.4,
  reina: 1.4,
  dragona: 1.4,
  bandidos: 1.4,
  'invoca-caido': 1.4,
  'invoca-nuevos': 1.4,
  entrada: 1.4,
  gana: 1.4,
  pierde: 1.4,
};
const IMG = Object.fromEntries(
  Object.entries(ESCENAS).map(([k, t]) => [
    k,
    Object.fromEntries(T.map((s) => [s, png(`${esc}/${k}-${t}-${s}.png`)])),
  ]),
);
IMG.cerca = { esc: png(`${esc}/bestia-1.4-cerca.png`) };
const POS = JSON.parse(readFileSync(`${esc}/pos.json`, 'utf8'));
const CARA = Object.fromEntries(
  readdirSync(esc)
    .filter((f) => f.startsWith('cara-'))
    .map((f) => [f.slice(5, -4), png(`${esc}/${f}`)]),
);
const HOY = {};
for (const t of T) {
  for (const j of JEFES) if (existsSync(`${cap}/hoy-${j}-${t}.png`)) HOY[`${j}-${t}`] = png(`${cap}/hoy-${j}-${t}.png`);
  if (existsSync(`${cap}/full-bestia-0-${t}.png`)) HOY[`entrada-${t}`] = png(`${cap}/full-bestia-0-${t}.png`);
  if (existsSync(`${cap}/final-cartel-${t}.png`)) HOY[`final-${t}`] = png(`${cap}/final-cartel-${t}.png`);
}
// La escena de la arena de hoy (el lienzo de la pelea de la bestia, tal cual).
const HOYSTAGE = Object.fromEntries(
  T.map((t) => [t, dom('bestia', t).match(/class="fight-canvas[^"]*" src="([^"]+)"/)[1]]),
);

const raiz = JSON.parse(readFileSync(`${cap}/raiz.json`, 'utf8')).style ?? '';
const js = readFileSync(new URL('lamina.js', here), 'utf8');
const mq = readFileSync(new URL('lamina.css', here), 'utf8');
const data = JSON.stringify({ DOM, IMG, POS, CARA, HOY, HOYSTAGE }).replace(/<\/script/g, '<\\/script');

writeFileSync(
  new URL('index.html', here),
  `<!doctype html>
<html lang="es" data-estilo="cristal" style="${raiz.replace(/"/g, '&quot;')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Maquetas · los jefes en el visor (T3.4)</title>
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
