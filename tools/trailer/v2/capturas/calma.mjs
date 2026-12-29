import { gremio, mira, toma } from './gremio.mjs';
// La taberna una noche cualquiera: el salón lleno y la chimenea.
const { browser, page } = await gremio({ w: 640, h: 360 });
await mira(page, 300, 205, 1);
await page.evaluate(() => {
  const s = window.__scene;
  s.outside = false;
  s.yields = () => {};
  s.setTime(0.8);
  const u = s.update.bind(s);
  for (let i = 0; i < 900; i++) {
    s.setTime(0.8);
    u(1 / 30);
  }
  s.setTime(0.84);
});
await page.clock.runFor(200);
await toma(page, 'rec/calma', 200, { cam: () => [300, 205] });
await browser.close();
