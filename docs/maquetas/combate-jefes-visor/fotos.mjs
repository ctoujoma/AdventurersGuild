/**
 * Los PNG de las maquetas de T3.4 desde `index.html`, a 1280 × 760 (`-esc`) y 420 × 860 (`-mov`),
 * y las capturas de hoy (`hoy-*`, de la carpeta de `captura.mjs`). Desde la raíz:
 *
 *   node docs/maquetas/combate-jefes-visor/fotos.mjs [carpeta de captura.mjs] [láminas]
 */
import { copyFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = new URL('.', import.meta.url);
const cap = process.argv[2];
const only = process.argv[3]?.split(',');
const LAMINAS = [
  'a-biomas',
  'b-bestia',
  'c-ahogado',
  'd-sierpe',
  'e-jabali',
  'f-reina',
  'g-dragona',
  'h-dos-lineas',
  'i-invocar',
  'j-entrada',
  'k-final',
  'l-camara',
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

// Hoy: los seis jefes en la arena, la entrada y el cartel del final.
if (cap && !only)
  for (const t of ['esc', 'mov']) {
    for (const n of ['bestia', 'ahogado', 'sierpe', 'jabali', 'reina', 'dragona']) {
      const f = `${cap}/hoy-${n}-${t}.png`;
      if (existsSync(f)) copyFileSync(f, fileURLToPath(new URL(`hoy-${n}-${t}.png`, here)));
    }
    for (const [from, to] of [
      ['full-bestia-0', 'hoy-entrada'],
      ['final-cartel', 'hoy-final'],
    ]) {
      const f = `${cap}/${from}-${t}.png`;
      if (existsSync(f)) copyFileSync(f, fileURLToPath(new URL(`${to}-${t}.png`, here)));
    }
  }
