/**
 * La pelea del jefe de hoy (la rama del PR #357, con Beta), para las maquetas de distribución.
 * Desde la raíz de esa rama, con `npm run build` y `npx vite preview --port <puerto>`:
 *
 *   node <esta carpeta>/captura.mjs <carpeta> <ancho> <alto> [puerto=4173] [jefes]
 *
 * Por jefe deja `full-<jefe>-<n>-<esc|mov>.png` (la pantalla entera cada 1,1 s de pelea) y
 * `dom-<jefe>-<n>-…json` (el `.fight` con el lienzo pasado a imagen, para montar encima las escenas).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'shots';
const vp = { width: Number(process.argv[3] ?? 1280), height: Number(process.argv[4] ?? 760) };
const port = process.argv[5] ?? '4173';
const only = process.argv[6]?.split(',');
const tag = vp.width > vp.height ? 'esc' : 'mov';
mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Cada jefe: su historia, el paso del jefe y su lugar (`data/chains.ts`). */
const JEFES = [
  ['bestia', 'hondogris', 3, 'el vado'],
  ['ahogado', 'ahogado', 2, 'la laguna Negra'],
  ['sierpe', 'sierpe', 2, 'la cueva de la Sierpe'],
  ['jabali', 'ceniza', 2, 'la loma de Ceniza'],
  ['reina', 'sanvela', 2, 'la cripta de la Reina'],
  ['dragona', 'corona', 2, 'la Corona Blanca'],
].filter(([j]) => !only || only.includes(j));

async function fresh(browser) {
  const page = await browser.newPage({ locale: 'es-ES', viewport: vp, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.stack));
  await page.addInitScript(() => {
    localStorage.setItem(
      'jarro:ajustes',
      JSON.stringify({ music: 0, sfx: 0, ambient: 0, speed: 1, pace: 1, tester: true, beta: true, auto: true }),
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
  const raiz = await page.evaluate(() => document.documentElement.getAttribute('style'));
  writeFileSync(`${out}/raiz.json`, JSON.stringify({ style: raiz }));
  // Cuatro héroes de nivel 5 (los de las maquetas de T3.3, algo más fuertes: son jefes).
  await page.evaluate(() => {
    const g = window.__game;
    const s = g.get();
    const CLS = ['guerrero', 'mago', 'clerigo', 'explorador'];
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
      lvl: 5,
      xp: 120,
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
      return { src, w: r.width, h: r.height, cw: c.width, ch: c.height };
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
    const st = document.querySelector('.fight-stage')?.getBoundingClientRect();
    return {
      html: copy.outerHTML,
      stage: st ? [st.width, st.height] : null,
      canvas: data[0] ?? null,
    };
  });
  if (html) writeFileSync(`${out}/dom-${name}-${tag}.json`, JSON.stringify(html));
  console.log(html ? 'dom' : 'SIN DOM', name, html?.stage, html?.canvas && [html.canvas.cw, html.canvas.ch]);
}

const shot = async (page, name) => {
  await page.screenshot({ path: `${out}/${name}-${tag}.png` });
  console.log('ok', name);
};

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const [jefe, chain, step, place] of JEFES) {
    const page = await fresh(browser);
    await page.evaluate(
      ([chain, step, place]) => {
        const g = window.__game;
        const s = g.get();
        const q = s.quests[0];
        const quest = {
          ...q,
          id: 'q-prueba',
          chain: { id: chain, step },
          place,
          challenges: q.challenges.map((c) => ({ ...c, diff: 5 })),
        };
        const heroIds = s.heroes.map((h) => h.id);
        const heroes = s.heroes.map((h) => ({ ...h, status: 'mision' }));
        const m = { id: 'm-prueba', quest: { ...quest, days: 1 }, heroIds, daysLeft: 1 };
        g.set({ ...s, heroes, missions: [m], clock: 86400 * 0.1 });
        g.dispatch({ type: 'tick', to: 86400 * 0.6 });
      },
      [chain, step, place],
    );
    await wait(800);
    await page
      .getByRole('button', { name: /Ver la pelea/ })
      .first()
      .click();
    for (let i = 1; i <= 8; i++) {
      const at = i * 1.1;
      await page
        .waitForFunction((at) => (window.__combat?.t ?? 0) > at || !!window.__combat?.result, at, {
          timeout: 90000,
        })
        .catch(() => {});
      if (await page.evaluate(() => !!window.__combat?.result)) break;
      await shot(page, `full-${jefe}-${i}`);
      // Un momento con marcas de T3.3 (icono sobre el enemigo): para montar encima la escena.
      const marcas = await page.evaluate(() => document.querySelectorAll('.fight-stage .imark, .fight-stage [class*="badge"]').length);
      if (i >= 2 && (marcas || i === 4)) {
        await dom(page, `${jefe}-${i}`);
      }
    }
    await page.close();
  }
  await browser.close();
})();
