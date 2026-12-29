import { gremio } from './gremio.mjs';
import fs from 'node:fs';
const W = 1920,
  H = +(process.env.ALTO ?? 1080),
  CY = +(process.env.CY ?? 60);
const { browser, page } = await gremio({ w: W, h: H });
fs.mkdirSync('rec/crece', { recursive: true });
await page.evaluate(() => {
  const s = window.__scene;
  s.yields = () => {};
  s.setTime?.(0.35);
  s.night = null;
});
const n = await page.evaluate(() => {
  const g = window.__game;
  const s = g.get();
  window.__full = structuredClone(s);
  const r = s.building.rooms
    .filter((r) => r.type !== 'roble')
    .sort(
      (a, b) =>
        (a.type === 'salon' ? -9 : 0) - (b.type === 'salon' ? -9 : 0) ||
        Math.abs(a.floor) - Math.abs(b.floor) ||
        a.col - b.col,
    );
  window.__ord = r.map((x) => x.id);
  return (
    JSON.stringify(s.building.rooms.map((r) => [r.type, r.col, r.floor, r.w, r.h])) +
    JSON.stringify(s.building.stairs) +
    s.building.cols +
    ' ' +
    s.building.wing
  );
});
console.log(n);
for (const k of process.argv.slice(2).map(Number)) {
  const t = Date.now();
  await page.evaluate((k) => {
    const f = structuredClone(window.__full);
    const ok = new Set(window.__ord.slice(0, k));
    f.building.rooms = f.building.rooms.filter((r) => ok.has(r.id) || k >= 24);
    f.building.stairs = f.building.stairs.filter((st) =>
      f.building.rooms.some(
        (r) => (r.floor >= st.floor + 1 && st.floor >= 0) || (r.floor <= st.floor && st.floor < 0),
      ),
    );
    if (k < 19) delete f.building.wing;
    window.__game.set(f);
  }, k);
  await page.clock.runFor(700);
  const L = await page.evaluate(() => {
    const L = window.__scene.layout;
    return [L.left, L.right, L.top, L.deepest];
  });
  await page.evaluate((cy) => {
    const s = window.__scene;
    s.camera.world = { x0: -3000, x1: 9000, y0: -3000, y1: 2000 };
    s.outside = false;
    s.camera.centerOn(890, cy, false);
  }, CY);
  await page.clock.runFor(300);
  await page.screenshot({
    path: `rec/crece/${String(k).padStart(2, '0')}${process.env.SUF ?? ''}.png`,
    timeout: 300000,
  });
  console.log(k, L, Date.now() - t);
}
await browser.close();
