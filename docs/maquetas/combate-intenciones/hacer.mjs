/**
 * Monta `index.html` (las maquetas de intención y respuesta, T3.3): el CSS del juego (de `dist/`,
 * con las letras dentro), el DOM de la pantalla de pelea sacado del juego (`captura.mjs`), las
 * escenas elegidas (lienzos del juego y las de `escena.ts`) y lo nuevo (`lamina.js`, `lamina.css`).
 * Desde la raíz, con `npm run build` hecho:
 *
 *   node docs/maquetas/combate-intenciones/hacer.mjs <carpeta de captura.mjs> <carpeta de escena.ts>
 *
 * La página sola enseña todas las láminas; `index.html?l=<id>&s=<esc|mov>` enseña una a pantalla
 * completa (así se sacan los PNG, con `fotos.mjs`).
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const here = new URL('.', import.meta.url);
const [cap, esc] = process.argv.slice(2);
if (!cap || !esc) throw new Error('uso: hacer.mjs <captura> <escena>');

// ——— CSS del juego, con las letras (woff2) dentro ———
const dist = new URL('../../../dist/assets/', here);
const cssFile = readdirSync(dist).find((f) => /^index-.*\.css$/.test(f));
let css = readFileSync(new URL(cssFile, dist), 'utf8');
css = css.replace(/,url\(\.\/[^)]+\.woff\) format\("woff"\)/g, '');
css = css.replace(/url\(\.\/([^)]+\.woff2)\)/g, (_, f) => {
  const b = readFileSync(new URL(f, dist)).toString('base64');
  return `url(data:font/woff2;base64,${b})`;
});

const dom = (n, t) => JSON.parse(readFileSync(`${cap}/dom-${n}-${t}.json`, 'utf8')).html;
const png = (p) => `data:image/png;base64,${readFileSync(p).toString('base64')}`;
const face = (html) => html.match(/class="fchip-face pixel" src="([^"]+)"/)[1];
const fctl = (html) => html.match(/<div role="toolbar"[\s\S]*?<\/div>/)[0];

// Los momentos elegidos de cada escena (ver las tiras de `captura.mjs`): sin números flotando y
// con el enemigo en su color (no en el destello del golpe).
const BASE = {
  jefe: { esc: dom('jefe', 'esc'), mov: dom('jefe', 'mov') },
  visor: { esc: dom('bandidos', 'esc'), mov: dom('bandidos', 'mov') },
};
const FCTL = { esc: fctl(BASE.jefe.esc), mov: fctl(BASE.jefe.mov) };
const IMG = {
  jefe: { esc: png(`${cap}/st-jefe-12-esc.png`), mov: png(`${cap}/st-jefe-7-mov.png`) },
  carga: { esc: png(`${cap}/st-jefe-5-esc.png`), mov: png(`${cap}/st-jefe-9-mov.png`) },
  bandidos: { esc: png(`${esc}/st-cuatro-2-esc.png`), mov: png(`${esc}/st-cuatro-2-mov.png`) },
  dragona: { esc: png(`${cap}/st-guardian-0-esc.png`), mov: png(`${cap}/st-guardian-0-mov.png`) },
  aliento: { esc: png(`${cap}/st-guardian-6-esc.png`), mov: png(`${cap}/st-guardian-5-mov.png`) },
  ruinas: { esc: png(`${esc}/st-ruinas-esc.png`), mov: png(`${esc}/st-ruinas-mov.png`) },
  dragonaVuelo: png(`${esc}/dragona-windup.png`),
  caraDragona: face(dom('guardian', 'esc')),
};
const HOY = Object.fromEntries(
  ['jefe', 'bandidos', 'guardian'].flatMap((n) =>
    ['esc', 'mov'].map((t) => [`${n}-${t}`, png(`${cap}/hoy-${n}-${t}.png`)]),
  ),
);

const raiz = JSON.parse(readFileSync(`${cap}/raiz.json`, 'utf8')).style ?? '';
const js = readFileSync(new URL('lamina.js', here), 'utf8');
const mq = readFileSync(new URL('lamina.css', here), 'utf8');
const data = JSON.stringify({ BASE, FCTL, IMG, HOY }).replace(/<\/script/g, '<\\/script');

writeFileSync(
  new URL('index.html', here),
  `<!doctype html>
<html lang="es" data-estilo="cristal" style="${raiz.replace(/"/g, '&quot;')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Maquetas · intención y respuesta (T3.3)</title>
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
