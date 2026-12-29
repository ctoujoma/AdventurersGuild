/**
 * Los PNG de las maquetas de distribución desde `index.html`, a 1280 × 760 (`-esc`) y 420 × 860
 * (`-mov`). Desde la raíz: `node docs/maquetas/combate-distribucion/fotos.mjs [láminas]`.
 */
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = new URL('.', import.meta.url);
const only = process.argv[2]?.split(',');
const LAMINAS = [
  'hoy-jefe',
  'hoy-reina',
  'hoy-manada',
  'hoy-dragona',
  'a-jefe',
  'b-reina',
  'c-manada',
  'd-dragona',
  'e-manada6',
  'f-mov-heroes',
  'g-mov-enemigos',
  'h-mov-carga',
  'i-cabe',
  'j-marcas',
].filter((l) => !only || only.includes(l));
const SIZES = { esc: { width: 1280, height: 760 }, mov: { width: 420, height: 860 } };

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
});
for (const [tag, viewport] of Object.entries(SIZES)) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  for (const l of LAMINAS) {
    await page.goto(`${new URL('index.html', here).href}?l=${l}&s=${tag}`);
    await page.waitForSelector('body[data-listo]', { timeout: 15000 });
    await page.waitForTimeout(150);
    await page.screenshot({ path: fileURLToPath(new URL(`${l}-${tag}.png`, here)) });
    console.log('ok', l, tag);
  }
  await page.close();
}
await browser.close();
