/**
 * Las imágenes del aviso de la guía del gremio (recortes de 420 × 360 a 2×). Con `npm run build` y
 * `npx vite preview --port 4173` en marcha:
 *   node tools/shots/guia-novedades.mjs [carpeta]   (por defecto, src/assets/novedades)
 */
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? 'src/assets/novedades';
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({
  viewport: { width: 420, height: 860 },
  deviceScaleFactor: 2,
  locale: 'es-ES',
});
await page.addInitScript(() =>
  localStorage.setItem('jarro:ajustes', JSON.stringify({ tester: true, music: 0, sfx: 0 })),
);
await page.goto('http://localhost:4173/#debug');
await page.waitForFunction(() => window.__game, null, { timeout: 60000 });
await page.waitForTimeout(2000);
await page.evaluate(() => {
  const s = structuredClone(window.__game.get());
  delete s.tutorial;
  Object.assign(s, { tips: ['tablon', 'noche', 'carta', '*'], dawn: [], incidents: [], day: 5 });
  window.__game.set(s);
});
await page.waitForTimeout(1200);
/** Toca por dentro: la escena por software va lenta y el clic normal se cansa de esperar. */
const toca = async (sel, i = 0) => {
  await page.evaluate(([q, k]) => [...document.querySelectorAll(q)].at(k)?.click(), [sel, i]);
  await page.waitForTimeout(700);
};
/** Recorte con `sel` a la altura `alto` (de 0, arriba, a 1, abajo). */
const foto = async (name, sel, alto) => {
  const b = await page.locator(sel).last().boundingBox();
  const y = Math.max(0, Math.min(500, b.y - alto * (360 - b.height)));
  await page.screenshot({
    path: `${out}/guia-${name}.jpg`,
    type: 'jpeg',
    quality: 78,
    clip: { x: 0, y, width: 420, height: 360 },
  });
  const pc = (v, de) => Math.round((v / de) * 1000) / 10;
  console.log(name, [pc(b.x, 420), pc(b.y - y, 360), pc(b.width, 420), pc(b.height, 360)]);
};
await toca('.dawn button');
await page.evaluate(() => window.__game.go({ panel: 'gremio' }));
await page.waitForTimeout(900);
await foto('donde', 'button.tile', 0.85);
await toca('button.tile', -1);
await foto('lista', '.guia header, .guia .sheet-bar', 0.05);
await toca('.guia-fila', -1);
await foto('notas', '.guia header, .guia .sheet-bar', 0.05);
await browser.close();
