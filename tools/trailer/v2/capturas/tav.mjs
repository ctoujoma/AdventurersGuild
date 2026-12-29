import { chromium } from 'playwright';
import fs from 'node:fs';
export async function abre({
  w = 960,
  h = 540,
  save = process.env.PARTIDA ?? 'partida.json',
  lang = 'en-US',
  extra = {},
} = {}) {
  const browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium',
    args: [
      '--headless=new',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
    headless: false,
  });
  const ctx = await browser.newContext({ locale: lang, viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  await page.clock.install();
  page.on('pageerror', (e) => console.log('ERR', e.message));
  await page.addInitScript(
    (x) =>
      localStorage.setItem(
        'jarro:ajustes',
        JSON.stringify({
          music: 0,
          sfx: 0,
          ambient: 0,
          speed: 1,
          pace: 1,
          tester: true,
          moodLight: true,
          beta: true,
          lang: 'en',
          ...x,
        }),
      ),
    extra,
  );
  if (save) {
    const d = fs.readFileSync(save, 'utf8');
    await page.addInitScript((d) => {
      if (!sessionStorage.getItem('c')) {
        localStorage.setItem('jarro:partida', d);
        sessionStorage.setItem('c', '1');
      }
    }, d);
  }
  await page.goto(`http://localhost:${process.env.PUERTO ?? 4173}/#debug`);
  await page.waitForFunction(() => window.__scene?.layout, null, { timeout: 60000 });
  await page.waitForTimeout(3000);
  return { browser, page };
}
