/**
 * Capturas de hoy (con Beta) y el DOM de la pantalla de pelea, para las maquetas de intención y
 * respuesta (T3.3). Desde la raíz, con `npm run build` y `npx vite preview --port <puerto>`:
 *
 *   node docs/maquetas/combate-intenciones/captura.mjs <carpeta> <ancho> <alto> [puerto=4173]
 *
 * Deja `hoy-*.png` (cómo se ve hoy) `dom-<escena>-<esc|mov>.json` (el `.fight` del juego con cada
 * lienzo pasado a imagen) y `st-<escena>-<n>-<esc|mov>.png` (la escena sola, en varios momentos,
 * para elegir uno limpio). Escenas: `jefe` (la bestia de Hondogrís en la
 * arena), `bandidos` (los contrabandistas de las marismas en el visor) y `guardian` (la dragona de
 * ceniza de las ruinas en el visor). `hacer.mjs` monta la página con esos DOM.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'shots';
const vp = { width: Number(process.argv[3] ?? 1280), height: Number(process.argv[4] ?? 760) };
const port = process.argv[5] ?? '4173';
const tag = vp.width > vp.height ? 'esc' : 'mov';
mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function fresh(browser) {
  const page = await browser.newPage({ locale: 'es-ES', viewport: vp, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.stack));
  await page.addInitScript(() => {
    localStorage.setItem(
      'jarro:ajustes',
      JSON.stringify({ music: 0, sfx: 0, ambient: 0, speed: 1, pace: 1, tester: true, beta: true }),
    );
  });
  await page.goto(`http://localhost:${port}/#debug`);
  await wait(4000);
  await page.mouse.click(vp.width / 2, vp.height / 2);
  await wait(600);
  const start = page.getByRole('button', { name: 'Nueva partida' });
  if (await start.count()) await start.click();
  await wait(2500);
  for (let i = 0; i < 4; i++) {
    const close = page.locator(
      'button:has-text("Abrir la taberna"), button:has-text("Entrar en la taberna"), button:has-text("Seguir"), button:has-text("Entendido"), button:has-text("Vale")',
    );
    if (await close.count())
      await close
        .first()
        .click()
        .catch(() => {});
    await wait(400);
  }
  await page.evaluate(() => window.__game.dispatch({ type: 'tutorial', op: 'saltar' }));
  await wait(400);
  // Las variables de la raíz (los marcos de los botones van en imágenes que pone el juego).
  const raiz = await page.evaluate(() => document.documentElement.getAttribute('style'));
  writeFileSync(`${out}/raiz.json`, JSON.stringify({ style: raiz }));
  // Cuatro héroes de nivel 3 (como `tools/shots/combate-cara.mjs`).
  await page.evaluate(() => {
    const g = window.__game;
    const s = g.get();
    const CLS = ['guerrero', 'mago', 'clerigo', 'picaro'];
    const NAMES = ['Telmo', 'Quiteria', 'Casilda', 'Bruno'];
    const SEX = ['m', 'f', 'f', 'm'];
    const base = s.heroes[0] ?? s.candidates[0];
    const heroes = CLS.map((cls, i) => ({
      ...base,
      ...(s.heroes[i] ?? {}),
      id: `prueba${i}`,
      seed: `prueba-${i}`,
      name: NAMES[i],
      sex: SEX[i],
      cls,
      lvl: 3,
      xp: 60,
      hp: 1,
      status: 'ok',
      days: 0,
      job: undefined,
      guard: false,
    }));
    g.set({ ...s, heroes });
  });
  await wait(300);
  return page;
}

/** El `.fight` con los lienzos pasados a imagen (con su tamaño en pantalla). */
async function dom(page, name) {
  const html = await page.evaluate(() => {
    const root = document.querySelector('.fight');
    if (!root) return null;
    const live = [...root.querySelectorAll('canvas')];
    const data = live.map((c) => {
      const r = c.getBoundingClientRect();
      let src = '';
      try {
        src = c.toDataURL('image/png');
      } catch {
        src = '';
      }
      return { src, w: r.width, h: r.height };
    });
    const copy = root.cloneNode(true);
    [...copy.querySelectorAll('canvas')].forEach((c, i) => {
      const img = document.createElement('img');
      img.className = c.className;
      img.setAttribute('src', data[i].src);
      img.setAttribute('alt', '');
      img.style.cssText = c.style.cssText;
      img.style.width = `${data[i].w}px`;
      img.style.height = `${data[i].h}px`;
      c.replaceWith(img);
    });
    return copy.outerHTML;
  });
  if (html) writeFileSync(`${out}/dom-${name}-${tag}.json`, JSON.stringify({ html }));
  console.log(html ? 'dom' : 'SIN DOM', name);
}

/** Solo el lienzo de la escena, en PNG (para elegir un momento limpio). */
async function stage(page, name) {
  const b64 = await page.evaluate(() =>
    document.querySelector('.fight-canvas')?.toDataURL('image/png').split(',')[1],
  );
  if (b64) writeFileSync(`${out}/st-${name}-${tag}.png`, Buffer.from(b64, 'base64'));
}

const shot = async (page, name) => {
  await page.screenshot({ path: `${out}/${name}-${tag}.png` });
  console.log('ok', name);
};

/** Un encargo con pelea resuelto; devuelve su pelea (para hacerla de expedición). */
async function questFight(page) {
  return page.evaluate(() => {
    const g = window.__game;
    for (const q of g.get().quests) {
      const s = g.get();
      const heroIds = s.heroes.map((h) => h.id);
      const heroes = s.heroes.map((h) => ({ ...h, status: 'mision' }));
      const m = { id: `m-${q.id}`, quest: { ...q, days: 1 }, heroIds, daysLeft: 1 };
      g.set({ ...s, heroes, missions: [m], clock: 0 });
      g.dispatch({ type: 'tick', to: 86400 * 0.98 });
      const r = g.get().reports.find((x) => x.fight?.quest);
      if (r) return true;
    }
    return false;
  });
}

/** La pelea del encargo, vista como de expedición (rumbo, enemigo o guardián). */
async function watchAs(page, heading, foe, guardian) {
  await page.evaluate(
    ([heading, foe, guardian]) => {
      const g = window.__game;
      const r = g.get().reports.find((x) => x.fight?.quest);
      const f = { ...r.fight, quest: undefined };
      f.exp = { heading, foe, dist: 4, home: false, at: 360 * 1.4, weather: 'claro', guardian };
      g.watch(f);
    },
    [heading, foe, guardian],
  );
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });

  {
    // La bestia de Hondogrís, en directo (la arena de hoy).
    const page = await fresh(browser);
    await page.evaluate(() => {
      const g = window.__game;
      const s = g.get();
      const q = s.quests[0];
      const quest = {
        ...q,
        id: 'q-prueba',
        chain: { id: 'hondogris', step: 3 },
        place: 'el vado',
        challenges: q.challenges.map((c) => ({ ...c, diff: 5 })),
      };
      const heroIds = s.heroes.map((h) => h.id);
      const heroes = s.heroes.map((h) => ({ ...h, status: 'mision' }));
      const m = { id: 'm-prueba', quest: { ...quest, days: 1 }, heroIds, daysLeft: 1 };
      g.set({ ...s, heroes, missions: [m], clock: 0 });
      g.dispatch({ type: 'tick', to: 86400 * 0.98 });
    });
    await wait(800);
    await page
      .getByRole('button', { name: /Ver la pelea/ })
      .first()
      .click();
    for (let i = 0; i < 14; i++) {
      const at = 0.6 + i * 0.4;
      await page.waitForFunction((at) => (window.__combat?.t ?? 0) > at, at, { timeout: 60000 });
      if (i === 4) await shot(page, 'hoy-jefe');
      if (i === 2) await dom(page, 'jefe');
      await stage(page, `jefe-${i}`);
    }
    await page.close();
  }

  for (const [name, heading, foe, guardian] of [
    ['bandidos', 'marismas', 2, false],
    ['guardian', 'ruinas', 0, true],
  ]) {
    const page = await fresh(browser);
    if (!(await questFight(page))) console.log('sin encargo con pelea');
    await watchAs(page, heading, foe, guardian);
    await wait(1200);
    for (let i = 0; i < 12; i++) {
      await wait(350);
      if (i === 4) await shot(page, `hoy-${name}`);
      if (i === 0) await dom(page, name);
      await stage(page, `${name}-${i}`);
    }
    await page.close();
  }
  await browser.close();
})();
