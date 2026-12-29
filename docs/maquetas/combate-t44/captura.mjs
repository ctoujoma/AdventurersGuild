/**
 * Capturas de T4.4 (las dos líneas en la pelea en directo), desde el campo de pruebas (Ajustes, con
 * Beta) y con el grupo de serie (guerrero y pícaro delante; maga y clériga detrás). Con
 * `npm run build` y `npx vite preview --port <puerto>` en marcha:
 *
 *   node docs/maquetas/combate-t44/captura.mjs <carpeta> <ancho> <alto> [puerto=4173] [peleas]
 *
 * Peleas (por defecto `reina,exp-bosque-manada`): el id del selector del campo. De cada una, varios
 * momentos (`-0`, `-1`…).
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

// Playwright, el instalado a mano (fuera del proyecto): `require('playwright')`.
const { chromium } = createRequire(import.meta.url)('playwright');

const out = process.argv[2] ?? 'shots';
const vp = { width: Number(process.argv[3] ?? 1280), height: Number(process.argv[4] ?? 760) };
const port = process.argv[5] ?? '4173';
const peleas = (process.argv[6] ?? 'reina,exp-bosque-manada').split(',');
const tag = vp.width > vp.height ? 'esc' : 'mov';
mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const id of peleas) {
    const page = await browser.newPage({ locale: 'es-ES', viewport: vp, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.log('PAGEERROR', e.stack));
    await page.addInitScript(() => {
      localStorage.setItem(
        'jarro:ajustes',
        JSON.stringify({ music: 0, sfx: 0, ambient: 0, beta: true, auto: true }),
      );
    });
    await page.goto(`http://localhost:${port}/`);
    await wait(4000);
    await page.mouse.click(vp.width / 2, vp.height / 2);
    await wait(1500);
    await page.locator('button:has-text("Ajustes")').first().click();
    await wait(600);
    await page.locator('summary:has-text("Campo de pruebas")').click();
    await wait(300);
    await page.locator('details.campo select').first().selectOption(id);
    await page.locator('details.campo select').nth(1).selectOption('5');
    await page.locator('button:has-text("¡A pelear!")').click();
    const times = (process.env.TIEMPOS ?? '3600,1300,1300,1300,2500').split(',').map(Number);
    for (const [k, ms] of times.entries()) {
      await wait(ms);
      await page.screenshot({ path: `${out}/${id}-${k}-${tag}.png` });
      console.log('ok', id, k);
    }
    await page.close();
  }
  await browser.close();
})();
