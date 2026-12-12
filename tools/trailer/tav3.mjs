import { open, fullscreenScene } from './lib.mjs';
import fs from 'node:fs';
const part = process.argv[2];
const { browser, page } = await open({ w: 960, h: 540, save: 'save478.json' });
await page.waitForTimeout(1500);
await fullscreenScene(page);
await page.waitForTimeout(1000);
await page.evaluate(() => {
  const g = window.__game;
  g.set({ ...g.get(), tips: ['*'] });
  const s = window.__scene;
  s.shotTime = s.setTime.bind(s);
  s.setTime = () => {};
  for (const el of document.querySelectorAll('body *'))
    if (el.children.length === 0 && /Arrastra para mirar/.test(el.textContent ?? ''))
      (el.closest('[class]') ?? el).style.visibility = 'hidden';
});
const sleep = (ms) => page.clock.runFor(ms);
const t = await page.evaluate(() => Date.now());
await page.clock.pauseAt(t + 300);
async function frame(f) {
  await page.evaluate((f) => {
    const s = window.__scene;
    const L = s.layout;
    if (f.out) {
      s.resize(s.cssW, s.cssH, s.minZoom(s.cssW, s.cssH));
      if (f.out > 1) s.zoomBy(-1);
      s.camera.centerOn(f.cx ?? (L.left + L.right) / 2, f.cy ?? 150, false);
    } else {
      s.zoomTo(f.zoom);
      s.focus(f.room);
    }
  }, f);
  await sleep(2500);
}
async function shoot(name, n, { bolts = [] } = {}) {
  const dir = 'rec/tav-' + name;
  fs.mkdirSync(dir, { recursive: true });
  for (let i = 0; i < n; i++) {
    if (bolts.includes(i)) await page.evaluate(() => window.__scene.lightning(1));
    await page.clock.runFor(1000 / 30);
    await page.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.png`, timeout: 300000 });
  }
  console.log('done', name);
}
if (part === 'tormenta') {
  await page.evaluate(() => {
    const s = window.__scene;
    s.shotTime(0.6);
    s.nightfall(() => {}, 2);
  });
  for (let i = 0; i < 60; i++) {
    await sleep(1000);
    const d = await page.evaluate(() => window.__scene.daylight().day);
    if (i % 5 == 0) console.log('day', d);
    if (d < 0.01) break;
  }
  await page.evaluate(() => {
    const n = window.__scene.night;
    if (n) n.hold = 1e6;
  });
  await page.evaluate(() => {
    const s = window.__scene;
    s.forceWeather = 'tormenta';
    s.wxAt = 0;
  });
  await sleep(5000);
  await frame({ out: 1, cy: 200 });
  await shoot('tormenta-ancho', 120, { bolts: [15, 80] });
}
if (part === 'dia') {
  await page.evaluate(() => window.__scene.shotTime(0.35));
  await sleep(1500);
  await frame({ out: 1, cy: 200 });
  await shoot('dia-ancho', 60);
  for (const [room, z] of [
    ['salon', 2],
    ['forja', 3],
    ['cocina', 3],
    ['armeria', 3],
    ['biblioteca', 3],
    ['alquimia', 3],
    ['tiro', 3],
    ['capilla', 3],
    ['tesoro', 3],
  ]) {
    await frame({ room, zoom: z });
    await shoot('dia-' + room, 36);
  }
}
if (part === 'noche') {
  await page.evaluate(() => window.__scene.shotTime(0.72));
  await sleep(1500);
  await frame({ out: 1, cy: 200 });
  await shoot('tarde-ancho', 45);
  await page.evaluate(() => {
    const s = window.__scene;
    s.shotTime(0.6);
    s.nightfall(() => {}, 2);
  });
  await sleep(6000);
  await page.evaluate(() => {
    const n = window.__scene.night;
    if (n) n.hold = 1e6;
  });
  await frame({ room: 'salon', zoom: 2 });
  await shoot('noche-salon', 45);
  await frame({ out: 1, cy: 200 });
  await shoot('noche-ancho', 45);
  await page.evaluate(() => {
    const s = window.__scene;
    s.forceWeather = 'tormenta';
    s.wxAt = 0;
  });
  await sleep(5000);
  await frame({ out: 2, cy: 150 });
  await shoot('tormenta-fuera', 120, { bolts: [15, 80] });
  await frame({ room: 'salon', zoom: 2 });
  await shoot('tormenta-salon', 45, { bolts: [20] });
}
await browser.close();
