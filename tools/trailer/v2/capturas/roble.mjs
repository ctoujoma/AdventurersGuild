import { gremio, mira, toma } from './gremio.mjs';
const { browser, page } = await gremio({ w: 640, h: 360 });
await page.evaluate(() => {
  const s = window.__scene;
  s.nightfall(() => {}, 1, Infinity);
});
await page.clock.runFor(4000);
await mira(page, 2459, 170, 1);
await page.evaluate(() => (window.__scene.outside = false));
await page.clock.runFor(1500);
await toma(page, 'rec/roble', 150, {
  cam: (k) => {
    const e = k * k * (3 - 2 * k);
    return [2459, 190 - 150 * e];
  },
});
await browser.close();
