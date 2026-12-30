// Banco de la taberna: sirve la copia de rodaje (OBRA/dist), carga una partida, para el reloj y filma con cámara propia.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { obra, partida } from '../rutas.mjs';
import { launch, open } from './navegador.mjs';
const lee = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const DIST = obra('dist');
const TIPO = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.webmanifest': 'application/json',
};
/** Sirve la copia de rodaje y las partidas (/save/<nombre>); lo que la página manda por POST va a `alLlegar`. */
export function servidor(alLlegar) {
  return new Promise((ok) => {
    const s = createServer((q, r) => {
      if (q.method === 'POST') {
        const l = [];
        q.on('data', (d) => l.push(d));
        q.on('end', async () => {
          await alLlegar?.(q.url, Buffer.concat(l));
          r.writeHead(200);
          r.end('ok');
        });
        return;
      }
      if (q.url.startsWith('/save/')) {
        r.writeHead(200, { 'content-type': 'application/json' });
        return r.end(readFileSync(partida(q.url.slice(6))));
      }
      const u = decodeURIComponent(q.url.split('?')[0]);
      const f = join(DIST, u === '/' ? 'index.html' : u);
      if (!existsSync(f)) {
        r.writeHead(404);
        return r.end();
      }
      r.writeHead(200, { 'content-type': TIPO[extname(f)] ?? 'application/octet-stream' });
      r.end(readFileSync(f));
    });
    s.listen(0, '127.0.0.1', () => ok({ s, port: s.address().port }));
  });
}
/** La taberna lista para filmar: con el reloj parado y la cámara (window.__cine) puesta. */
export async function taberna(o = {}) {
  const { s, port } = await servidor(o.alLlegar);
  const b = await launch(o.args ?? []);
  const page = await open(b, { w: 1280, h: 720, lang: 'en', ...o, init: lee('./reloj.js'), port });
  await page.waitForFunction(() => window.__scene && window.__game && window.__scene.layout, null, {
    timeout: 90000,
  });
  await page.waitForTimeout(o.espera ?? 2500);
  await page.evaluate(lee('./cine.js'));
  await page.evaluate((x) => window.__cine.toma(x), o.seed ?? 7);
  return {
    b,
    page,
    port,
    fin: async () => {
      await b.close();
      s.close();
      s.closeAllConnections?.();
    },
  };
}
/** Guarda en `path` la imagen (dataURL) que devuelva `js` en la página. */
export const png = (page, js, path, arg) =>
  page.evaluate(js, arg).then((d) => writeFileSync(path, Buffer.from(d.split(',')[1], 'base64')));
