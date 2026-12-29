import { gremio } from './gremio.mjs';
import fs from 'node:fs';
// asalto.mjs banda fuerza n dir
const [banda = 'los Hermanos Cuervo', fz = '34', N = '60', dir = 'asalto'] = process.argv.slice(2);
const { browser, page } = await gremio({ w: 640, h: 360, ui: true, extra: { classicTime: true } });
await page.evaluate(
  ([banda, fz]) => {
    const g = window.__game;
    const s = g.get();
    g.set({
      ...s,
      tips: ['*'],
      event: null,
      raid: { day: s.day, band: banda, strength: fz, warned: true },
      truce: 0,
    });
  },
  [banda, +fz],
);
await page.clock.runFor(1000);
console.log(
  await page.evaluate(() =>
    [...document.querySelectorAll('button')]
      .map((b) => (b.getAttribute('aria-label') ?? b.textContent).trim().slice(0, 40))
      .join(' | '),
  ),
);
for (const re of ['Nightfall', 'Close|Continue|Pass the night']) {
  console.log(
    await page.evaluate((re) => {
      const b = [...document.querySelectorAll('button')].find(
        (b) =>
          new RegExp('^(' + re + ')$', 'i').test(b.textContent.trim()) ||
          new RegExp('^(' + re + ')', 'i').test(b.getAttribute('aria-label') ?? ''),
      );
      b?.click();
      return b?.textContent;
    }, re),
  );
  await page.clock.runFor(1200);
}
await page.addStyleTag({
  content:
    'body *:not(:has(canvas)):not(canvas){visibility:hidden!important} .scene-canvas{position:fixed!important;left:0!important;top:0!important}',
});
await page.evaluate(() => {
  const s = window.__scene;
  const c = document.querySelector('.scene-canvas');
  let p = c.parentElement;
  p.style.cssText +=
    ';position:fixed!important;inset:0!important;z-index:99999!important;width:100vw!important;height:100vh!important';
  s.minZoom = () => 1;
  s.resize(innerWidth, innerHeight, 1);
});
const CX = +(process.env.CX ?? -90),
  CY = +(process.env.CY ?? 60);
await page.evaluate(
  ([x, y]) => {
    const s = window.__scene;
    s.camera.world = { x0: -3000, x1: 9000, y0: -3000, y1: 2000 };
    const f = () => s.camera.centerOn(x, y, false);
    const u = s.update.bind(s);
    s.update = (d) => {
      f();
      u(d);
      f();
    };
    f();
  },
  [CX, CY],
);
await page.clock.runFor(+(process.env.ESPERA ?? 1500));
fs.mkdirSync('rec/' + dir, { recursive: true });
for (let i = 0; i < +N; i++) {
  await page.clock.runFor(1000 / 30);
  await page.screenshot({ path: `rec/${dir}/${String(i).padStart(4, '0')}.png`, timeout: 300000 });
  if (i % 30 == 0)
    console.log(
      i,
      await page.evaluate(() => {
        const s = window.__scene;
        return JSON.stringify({ raid: !!s.raid, t: s.raid?.t });
      }),
    );
}
await browser.close();
