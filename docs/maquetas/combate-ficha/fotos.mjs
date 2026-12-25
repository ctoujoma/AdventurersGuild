/**
 * Saca un PNG de cada lámina de `index.html` (escritorio 1280 × 760 y móvil 420 × 860):
 *
 *   node docs/maquetas/combate-ficha/fotos.mjs [carpeta=esta] [ids]
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = new URL('.', import.meta.url);
const out = process.argv[2] ?? fileURLToPath(here);
const html = readFileSync(new URL('index.html', here), 'utf8');
const ids = process.argv[3]?.split(',') ?? [...html.matchAll(/<template id="t-([^"]+)"/g)].map((m) => m[1]);
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
});
for (const id of ids) {
  const vp = id.endsWith('-esc') ? { width: 1280, height: 760 } : { width: 420, height: 860 };
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1, locale: 'es-ES' });
  page.on('pageerror', (e) => console.log('PAGEERROR', id, e.message));
  await page.goto(`${new URL('index.html', here).href}?l=${id}`);
  await page.waitForSelector('body[data-listo]', { timeout: 15000 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${out}/${id}.png` });
  console.log('ok', id);
  await page.close();
}
await browser.close();
