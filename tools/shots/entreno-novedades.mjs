/**
 * Las imágenes del entrenamiento: la del aviso (`entreno-prado`) y la primera tarjeta de la guía del combate
 * (`combate-blanco`), recortes de 420 × 360 a 2×. Con `npm run build` y `npx vite preview --port 4173`:
 *   node tools/shots/entreno-novedades.mjs [carpeta] [puerto]   (por defecto, src/assets/novedades)
 */
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? 'src/assets/novedades';
const port = process.argv[3] ?? '4173';
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({
  viewport: { width: 420, height: 860 },
  deviceScaleFactor: 2,
  locale: 'es-ES',
});
await page.addInitScript(() =>
  localStorage.setItem(
    'jarro:ajustes',
    JSON.stringify({ tester: true, beta: true, music: 0, sfx: 0 }),
  ),
);
await page.goto(`http://localhost:${port}/#debug`);
await page.waitForFunction(() => window.__game, null, { timeout: 60000 });
await page.waitForTimeout(2000);
await page.evaluate(() => window.__game.dispatch({ type: 'tutorial', op: 'saltar' }));
await page.waitForTimeout(500);
const toca = async (sel) => {
  await page.evaluate((q) => document.querySelector(q)?.click(), sel);
  await page.waitForTimeout(400);
};
const foto = (name, y) =>
  page.screenshot({
    path: `${out}/${name}.jpg`,
    type: 'jpeg',
    quality: 82,
    clip: { x: 0, y, width: 420, height: 360 },
  });
const nota = (t) =>
  page.waitForFunction(
    (x) => document.querySelector('.entreno-nota .notebook-head')?.textContent.includes(x),
    t,
    { timeout: 30000 },
  );
/** Toca donde el aro (el centro de lo que pide Fausto). */
const aro = async () => {
  const b = await page.locator('.entreno-foco').first().boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(400);
};

await toca('[data-tut="engranaje"]');
await page
  .getByText(/^Guía( del gremio)?$/)
  .first()
  .click({ force: true });
await page.waitForTimeout(400);
await page.locator('.guia-fila', { hasText: 'El combate' }).click();
for (let i = 0; i < 8; i++) await toca('.guide-foot .btn-gold');
await nota('Antes');
await aro();
await page.addStyleTag({
  content: '.sin-nota :is(.entreno-nota, .entreno-foco) { visibility: hidden }',
});
const sin = (on) =>
  page.evaluate((x) => document.querySelector('.entreno').classList.toggle('sin-nota', x), on);
await sin(true);
await foto('combate-blanco', 440);
await sin(false);
await aro();
await toca('.fpausa-listo');
await nota('especial');
await page.waitForTimeout(3000);
await toca('.entreno-nota p');
await page.waitForTimeout(5000);
// La nota, junto a los que pelean, para que quepa todo.
await page.addStyleTag({ content: '.entreno .notebook.entreno-nota { top: 352px }' });
await foto('entreno-prado', 345);
await browser.close();
