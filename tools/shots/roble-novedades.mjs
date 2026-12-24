/**
 * Las imágenes de los avisos de novedades de El Roble y de «Habilidades» (`docs/novedades.md`): recortes
 * de 420 × 360 a 2×, con Beta. Con `npm run build` y `npx vite preview --port 4173` en marcha:
 *
 *   node tools/shots/roble-novedades.mjs <carpeta>
 *
 * Saca `roble-ui-{arbol,codice,lema}`, `roble-investigar` y `habilidades-{linea,ranura,telon,arbol}`.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'shots';
const port = process.env.PUERTO ?? '4173';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

async function abre(style, width, height, deviceScaleFactor) {
  const page = await browser.newPage({
    locale: 'es-ES',
    viewport: { width, height },
    deviceScaleFactor,
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.addInitScript(
    (style) =>
      localStorage.setItem(
        'jarro:ajustes',
        JSON.stringify({ music: 0, sfx: 0, ambient: 0, tester: true, beta: true, style }),
      ),
    style,
  );
  await page.goto(`http://localhost:${port}/#debug`);
  await page.waitForFunction(() => window.__game && window.__scene, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  for (let i = 0; i < 4; i++) {
    const b = page.locator(
      'button:has-text("Entrar en la taberna"), button:has-text("Abrir la taberna"), button:has-text("Seguir"), button:has-text("Entendido"), button:has-text("Vale"), .day-letter .btn-gold',
    );
    if (await b.count())
      await b
        .first()
        .click()
        .catch(() => {});
    await page.waitForTimeout(400);
  }
  await page.evaluate(() => {
    const g = window.__game;
    const s = structuredClone(g.get());
    Object.assign(s, { tips: ['*'], event: null, mode: 'libre', gold: 3840 });
    s.mats = { ...s.mats, hierbas: 6, cristal: 1 };
    delete s.tutorial;
    g.set(s);
    g.dispatch({ type: 'ponRoble' });
    const t = structuredClone(g.get());
    t.building.rooms.find((r) => r.type === 'roble').level = 1;
    Object.assign(t.heroes[0], {
      cls: 'guerrero',
      lvl: 9,
      kit: { rama: 'muralla', ataque: 'provocar' },
    });
    t.arbol = {
      investigado: { guerrero: ['provocar', 'tajo', 'romper'], mago: ['rayo', 'parpadeo'] },
      pergaminos: [],
      alcanzado: { guerrero: 10, picaro: 6, mago: 15, clerigo: 5, explorador: 3 },
    };
    t.roble = {
      cola: [],
      hecho: 0,
      at: 0,
      cronista: { name: 'Fray Ovidio', sex: 'm', seed: 'f', skill: 6 },
    };
    g.set(t);
    for (const id of ['muro', 'golpe_bajo', 'escudazo']) g.dispatch({ type: 'robleInvestiga', id });
    g.set({ ...g.get(), roble: { ...g.get().roble, hecho: 0.4 } });
  });
  /** Un recorte desde la esquina de `sel`, más `dx` y `dy` (en píxeles de la página). */
  const recorta = async (nombre, sel, dx = 0, dy = 0) => {
    await page.waitForTimeout(300);
    const r = await page.locator(sel).first().boundingBox();
    const k = 2 / deviceScaleFactor;
    const [w, h] = [420 * k, 360 * k];
    const x = Math.max(0, Math.min(width - w, r.x + dx));
    const y = Math.max(0, Math.min(height - h, r.y + dy));
    await page.screenshot({
      path: `${out}/${nombre}.jpg`,
      type: 'jpeg',
      quality: 86,
      clip: { x, y, width: w, height: h },
    });
  };
  const ficha = async () => {
    await page.locator('[data-tut="tab-heroes"]').click();
    const n = await page.evaluate(() => window.__game.get().heroes[0].name.split(' ')[0]);
    await page.locator('.panel button', { hasText: n }).first().click();
    await page.waitForSelector('.herokit-linea');
  };
  return { page, recorta, ficha };
}

async function movil() {
  const { page, recorta, ficha } = await abre('cristal', 420, 900, 2);
  await ficha();
  await page.locator('.herokit').scrollIntoViewIfNeeded();
  await recorta('habilidades-linea', '.herokit', -14, -150);
  await page.locator('.herokit-linea').click();
  await page.waitForSelector('.hab-tabs');
  await recorta('habilidades-ranura', '.hab-tabs', -14, -2);
  await page.locator('.hab-tab').nth(1).click();
  await recorta('habilidades-telon', '.hab-t-in', -30, -20);
  await page.locator('.hab-tab').nth(0).click();
  await page.locator('.hab-b-arb').click();
  await page.waitForSelector('.rob');
  await recorta('habilidades-arbol', '.rob');
  await recorta('roble-ui-lema', '.rob .hab-tabs');
  await page.evaluate(() => {
    const a = document.querySelector('.hab-arb');
    a.scrollTop = a.scrollHeight;
  });
  await recorta('roble-ui-arbol', '.hab-arb', 0, 60);
}
async function ancho(style, nombre) {
  const { page, recorta, ficha } = await abre(style, 1280, 860, 1.4);
  await ficha();
  await page.locator('.herokit-linea').click();
  await page.locator('.hab-b-arb').click();
  await page.waitForSelector('.rob');
  await page.locator('.rob-n', { hasText: 'Desgarro' }).first().click();
  await recorta(nombre, '.rob', -4, 0);
}
const r = await Promise.allSettled([
  movil(),
  ancho('cristal', 'roble-investigar'),
  ancho('madera', 'roble-ui-codice'),
]);
for (const x of r) if (x.status === 'rejected') console.log('NO', x.reason.message.split('\n')[0]);
await browser.close();
