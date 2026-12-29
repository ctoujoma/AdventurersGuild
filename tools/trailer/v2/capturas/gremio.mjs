import { abre } from './tav.mjs';
import fs from 'node:fs';
/** La taberna grande, con El Roble y El Palomar al máximo y amigos; solo la escena, a tamaño nativo. */
export async function gremio({ w = 480, h = 270, ui = false, extra } = {}) {
  const { browser, page } = await abre({ w, h, extra });
  for (let i = 0; i < 14; i++) {
    await page.evaluate(() => {
      for (const b of document.querySelectorAll('button'))
        if (
          /^(Skip|Continue|Close|Next|Got it|OK|Enter the tavern|Open the tavern|Saltar)$/i.test(
            (b.getAttribute('aria-label') ?? b.textContent).trim(),
          )
        ) {
          b.click();
          break;
        }
    });
    await page.waitForTimeout(150);
  }
  await page.evaluate(() => {
    const g = window.__game;
    const s = structuredClone(g.get());
    Object.assign(s, {
      tips: ['*'],
      event: null,
      mode: 'libre',
      incidents: [],
      payday: undefined,
      quiet: true,
    });
    delete s.tutorial;
    s.gold = 60000;
    s.mats = { ...s.mats, hierbas: 60, cristal: 60 };
    g.set(s);
    g.dispatch({ type: 'ponRoble' });
    const t = structuredClone(g.get());
    const r = t.building.rooms.find((r) => r.type === 'roble');
    if (r) r.level = 3;
    t.arbol = {
      investigado: {
        guerrero: ['provocar', 'tajo', 'escudazo', 'desgarro', 'grito', 'muro'],
        mago: ['rayo', 'parpadeo', 'escarcha', 'contrahechizo', 'muro_llamas'],
        clerigo: ['castigo', 'luz_sagrada', 'egida', 'lanza_luz'],
        picaro: ['golpe_bajo', 'danza', 'rodar'],
        explorador: ['lluvia', 'trampa', 'al_vuelo', 'flecha_fuego'],
      },
      pergaminos: [],
      alcanzado: { guerrero: 15, picaro: 15, mago: 15, clerigo: 15, explorador: 15 },
    };
    t.roble = {
      cola: [],
      hecho: 0,
      at: 0,
      cronista: { name: 'Fray Ovidio', sex: 'm', seed: 'f', skill: 6 },
    };
    t.palomar = { nivel: 3 };
    g.set(t);
  });
  if (!ui)
    await page.addStyleTag({
      content:
        'body *:not(:has(canvas)):not(canvas){visibility:hidden!important} .scene-canvas{position:fixed!important;left:0!important;top:0!important}',
    });
  await page.waitForTimeout(1500);
  if (!ui)
    await page.evaluate(() => {
      const s = window.__scene;
      const c = document.querySelector('.scene-canvas');
      let p = c.parentElement;
      p.style.cssText +=
        ';position:fixed!important;inset:0!important;z-index:99999!important;width:100vw!important;height:100vh!important';
      s.minZoom = () => 1;
      s.resize(innerWidth, innerHeight, 1);
      s.weatherMode = 'clear';
    });
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 300);
  return { browser, page };
}
export const mira = (page, cx, cy, z = 1) =>
  page.evaluate(
    ([cx, cy, z]) => {
      const s = window.__scene;
      s.outside = true;
      s.camera.world = { x0: -3000, x1: 9000, y0: -3000, y1: 2000 };
      if (z) s.resize(s.cssW, s.cssH, z);
      s.camera.centerOn(cx, cy, false);
    },
    [cx, cy, z],
  );
export async function toma(page, dir, n, { cam = null, fps = 30, pre = null } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  for (let i = 0; i < n; i++) {
    if (cam) {
      const [x, y] = cam(i / Math.max(1, n - 1));
      await page.evaluate(([x, y]) => window.__scene.camera.centerOn(x, y, false), [x, y]);
    }
    if (pre) await pre(i);
    await page.clock.runFor(1000 / fps);
    await page.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.png`, timeout: 300000 });
  }
}
