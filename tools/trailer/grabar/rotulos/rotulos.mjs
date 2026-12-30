// Los rótulos y el nombre del lanzamiento, con las letras y los colores del juego: cada pieza, en su PNG transparente (OBRA/rotulos).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { carpeta, JUEGO } from '../../rutas.mjs';
import { chromium } from '../navegador.mjs';
const dir = carpeta('rotulos');
const f64 = (p) => readFileSync(join(JUEGO, p)).toString('base64');
const px7 = f64(
    'node_modules/@fontsource/pixelify-sans/files/pixelify-sans-latin-700-normal.woff2',
  ),
  px4 = f64('node_modules/@fontsource/pixelify-sans/files/pixelify-sans-latin-400-normal.woff2'),
  j10 = f64('src/assets/fonts/jersey-10-latin-400-normal.woff2');
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1920, height: 700 }, deviceScaleFactor: 1 });
const css = `@font-face{font-family:P;font-weight:700;src:url(data:font/woff2;base64,${px7})}@font-face{font-family:P;font-weight:400;src:url(data:font/woff2;base64,${px4})}@font-face{font-family:J;src:url(data:font/woff2;base64,${j10})}
*{margin:0;padding:0;box-sizing:border-box}body{background:transparent;display:grid;place-items:center;height:700px}
#x{padding:60px;white-space:nowrap;text-align:center}
.carta{font:400 104px/1 J;color:#fff4dc;letter-spacing:.035em;text-shadow:0 5px 0 #181425,0 0 26px rgba(8,6,18,.85),0 0 70px rgba(8,6,18,.7)}
.tres{font-size:84px;letter-spacing:.03em}.the{font:400 58px/1 P;letter-spacing:.34em;text-indent:.34em;text-transform:uppercase;color:#ead4aa;text-shadow:0 5px 0 #181425,0 0 24px rgba(8,6,18,.8)}
.big{font:700 ${'${T}'}px/1 P;color:#feae34;text-shadow:6px 0 0 #181425,-6px 0 0 #181425,0 6px 0 #181425,0 -6px 0 #181425,6px 6px 0 #181425,-6px 6px 0 #181425,6px -6px 0 #181425,-6px -6px 0 #181425,0 14px 0 #733e39,6px 14px 0 #733e39,-6px 14px 0 #733e39,0 21px 0 #181425,6px 21px 0 #181425,-6px 21px 0 #181425}
.plac{display:inline-block;padding:12px 34px 14px;font:400 46px/1 P;color:#ead4aa;background:#a22633;box-shadow:0 0 0 7px #181425,0 9px 0 7px #181425}`;
const saca = async (n, cls, txt, T = 170) => {
  await p.setContent(
    `<style>${css.replace('${T}', T)}</style><div id=x><span id=y class="${cls}">${txt}</span></div>`,
  );
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(60);
  const e = await p.$('#x');
  await e.screenshot({ path: join(dir, n + '.png'), omitBackground: true });
  const r = await p.evaluate(() => {
    const q = document.getElementById('y').getBoundingClientRect();
    return [Math.round(q.width), Math.round(q.height)];
  });
  console.log(n, r.join('×'));
};
const C = {
  en: [
    'Nephew: the tavern is yours.',
    'Debts and all.',
    'Nobody wants to talk about what happened there.',
    'The cat comes with the house.',
  ],
  es: [
    'Sobrino: la taberna es tuya.',
    'Con sus deudas.',
    'Nadie quiere hablar de lo que pasó allí.',
    'El gato viene con la casa.',
  ],
};
for (const [l, v] of Object.entries(C))
  for (const [i, t] of v.entries())
    await saca(`carta-${l}-${i + 1}`, i === 2 ? 'carta tres' : 'carta', t);
await saca('the-en', 'the', 'The');
await saca('the-es', 'the', 'El Gremio de');
await saca('big-en', 'big', "Adventurer's Guild", 172);
await saca('big-es', 'big', 'Aventureros', 230);
await saca('plac-en', 'plac', 'The Broken Jug');
await saca('plac-es', 'plac', 'El Jarro Partido');
await b.close();
