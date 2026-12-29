/**
 * Los PNG de las maquetas (T3.3) desde `index.html`, a 1280 × 760 (`-esc`) y 420 × 860 (`-mov`),
 * y las capturas de hoy (`hoy-*`, de la carpeta de `captura.mjs`). Desde la raíz:
 *
 *   node docs/maquetas/combate-intenciones/fotos.mjs [carpeta de captura.mjs] [láminas]
 */
import { copyFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = new URL('.', import.meta.url);
const cap = process.argv[2];
const only = process.argv[3]?.split(',');
const LAMINAS = [
  'a-intencion',
  'b-telegrafia',
  'c-botones',
  'd-carga',
  'd2-corte',
  'e-fase',
  'f-varios',
  'g-primera',
  'g2-leyenda',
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

if (cap && !only)
  for (const n of ['jefe', 'bandidos', 'guardian'])
    for (const t of ['esc', 'mov']) {
      const f = `${cap}/hoy-${n}-${t}.png`;
      if (existsSync(f)) copyFileSync(f, fileURLToPath(new URL(`hoy-${n}-${t}.png`, here)));
    }
