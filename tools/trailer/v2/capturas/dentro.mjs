import { gremio } from './gremio.mjs';
import fs from 'node:fs';
// dentro.mjs <banda> <fuerza> <fotogramas> <carpeta>: un asalto que entra en la taberna. Con GRABA=1, a 30 fotogramas
// por segundo; sin él, a saltos de PASO ms, y dice en qué sala se pelea. ESPERA son los segundos que se saltan;
// NOG=1 quita las guardias (si no, los paran en el patio); SIGUE=0 con CX y CY deja la cámara quieta.
// Las tres tomas, con NOG=1 W=640 H=360 GRABA=1 y «la Banda del Sapo» 300: ESPERA=6.5 CX=-60 CY=190 130 as-a;
// SIGUE=0 CX=265 CY=462 y ESPERA=16 150 as-b o ESPERA=26 170 as-c.
const [banda, fz, N, dir] = process.argv.slice(2);
const W = +(process.env.W ?? 960),
  H = +(process.env.H ?? 540),
  PASO = +(process.env.PASO ?? 700);
const { browser, page } = await gremio({ w: W, h: H, ui: true, extra: { classicTime: true } });
await page.evaluate(
  ([banda, fz, NOG]) => {
    const g = window.__game;
    const s = structuredClone(g.get());
    if (NOG)
      for (const h of s.heroes) {
        h.guard = false;
        delete h.post;
      }
    g.set({
      ...s,
      tips: ['*'],
      event: null,
      raid: { day: s.day, band: banda, strength: fz, warned: true },
      truce: 0,
    });
  },
  [banda, +fz, process.env.NOG === '1'],
);
await page.clock.runFor(1000);
for (const re of ['Nightfall', 'Close|Continue|Pass the night']) {
  await page.evaluate((re) => {
    const b = [...document.querySelectorAll('button')].find(
      (b) =>
        new RegExp('^(' + re + ')', 'i').test(b.textContent.trim()) ||
        new RegExp('^(' + re + ')', 'i').test(b.getAttribute('aria-label') ?? ''),
    );
    b?.click();
  }, re);
  await page.clock.runFor(1200);
}
await page.addStyleTag({
  content:
    'body *:not(:has(canvas)):not(canvas){visibility:hidden!important} .scene-canvas{position:fixed!important;left:0!important;top:0!important}',
});
await page.evaluate(() => {
  const s = window.__scene;
  const c = document.querySelector('.scene-canvas');
  const p = c.parentElement;
  p.style.cssText +=
    ';position:fixed!important;inset:0!important;z-index:99999!important;width:100vw!important;height:100vh!important';
  s.minZoom = () => 1;
  s.resize(innerWidth, innerHeight, 1);
});
const sigue = process.env.SIGUE !== '0';
const CX = +(process.env.CX ?? 120),
  CY = +(process.env.CY ?? 120);
await page.evaluate(
  ([x, y, sigue]) => {
    const s = window.__scene;
    s.camera.world = { x0: -3000, x1: 9000, y0: -3000, y1: 2000 };
    window.__c = [x, y];
    s.followRaid = () => {};
    const f = () => {
      const q = sigue && s.raid ? s.raid.focus() : null;
      if (q) {
        const c = window.__c;
        c[0] += (q.x - c[0]) * 0.08;
        c[1] += (q.y - 30 - c[1]) * 0.08;
      }
      s.camera.centerOn(window.__c[0], window.__c[1], false);
    };
    const u = s.update.bind(s);
    s.update = (d) => {
      u(d);
      f();
    };
    f();
  },
  [CX, CY, sigue],
);
fs.mkdirSync('rec/' + dir, { recursive: true });
const salta = (seg) =>
  page.evaluate((seg) => {
    const s = window.__scene;
    for (let i = 0; i < seg * 30; i++) s.update(1 / 30);
    return s.raid ? +s.raid.t.toFixed(1) : null;
  }, seg);
await salta(+(process.env.ESPERA ?? 0));
const GRABA = process.env.GRABA === '1';
for (let i = 0; i < +N; i++) {
  const t = GRABA ? null : await salta(PASO / 1000);
  await page.clock.runFor(GRABA ? 1000 / 30 : 17);
  await page.screenshot({ path: `rec/${dir}/${String(i).padStart(4, '0')}.png`, timeout: 300000 });
  if (!GRABA || i % 30 == 0)
    console.log(
      i,
      await page.evaluate(() => {
        const r = window.__scene.raid;
        return r
          ? r
              .brawls()
              .map((b) => b.node + ':' + Math.round(b.x) + ',' + Math.round(b.y))
              .join(' ') +
              ' n' +
              r.slot.size
          : '';
      }),
      t ?? (await page.evaluate(() => window.__scene.raid?.t)),
    );
}
await browser.close();
