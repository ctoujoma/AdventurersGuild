/**
 * Lo común de las maquetas de F4: abrir el juego (con Beta y `#debug`), saltar la entrada y poner
 * el grupo de las láminas. Lo usan `captura.mjs` y `fotos.mjs`.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const { chromium } = require('playwright');
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** El grupo de las láminas (nivel 5). Ramiro es el cobarde (se le ve el rasgo). */
export const GRUPO = [
  { id: 'telmo', name: 'Telmo', sex: 'm', cls: 'guerrero' },
  { id: 'rufo', name: 'Rufo', sex: 'm', cls: 'picaro' },
  { id: 'quiteria', name: 'Quiteria', sex: 'f', cls: 'mago' },
  { id: 'bruno', name: 'Bruno', sex: 'm', cls: 'explorador' },
  { id: 'casilda', name: 'Casilda', sex: 'f', cls: 'clerigo' },
  { id: 'ramiro', name: 'Ramiro', sex: 'm', cls: 'guerrero', cobarde: true },
];

export const SIZES = { esc: { width: 1280, height: 760 }, mov: { width: 420, height: 860 } };

/** El grupo de las peleas: el de las maquetas de distribución (sus escenas, con las mismas semillas). */
export const GRUPO_PELEA = [
  { id: 'prueba0', seed: 'prueba-0', name: 'Telmo', sex: 'm', cls: 'guerrero' },
  { id: 'prueba1', seed: 'prueba-1', name: 'Quiteria', sex: 'f', cls: 'mago' },
  { id: 'prueba2', seed: 'prueba-2', name: 'Casilda', sex: 'f', cls: 'clerigo' },
  { id: 'prueba3', seed: 'prueba-3', name: 'Bruno', sex: 'm', cls: 'explorador' },
];

export async function abrir(browser, viewport, port, { grupo = GRUPO } = {}) {
  const page = await browser.newPage({ locale: 'es-ES', viewport, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.addInitScript(() => {
    localStorage.setItem(
      'jarro:ajustes',
      JSON.stringify({ music: 0, sfx: 0, ambient: 0, speed: 1, pace: 1, tester: true, beta: true }),
    );
  });
  await page.goto(`http://localhost:${port}/#debug`);
  await wait(4000);
  await page.mouse.click(viewport.width / 2, viewport.height / 2);
  await wait(600);
  const start = page.getByRole('button', { name: 'Nueva partida' });
  if (await start.count()) await start.click();
  await wait(2500);
  for (let i = 0; i < 4; i++) {
    const c = page.locator(
      'button:has-text("Abrir la taberna"), button:has-text("Entrar en la taberna"), button:has-text("Seguir"), button:has-text("Entendido"), button:has-text("Vale")',
    );
    if (await c.count())
      await c
        .first()
        .click()
        .catch(() => {});
    await wait(400);
  }
  await page.evaluate(() => window.__game.dispatch({ type: 'tutorial', op: 'saltar' }));
  await page.addStyleTag({ content: '.notebook, .notebook-mini { display: none !important; }' });
  await wait(400);
  await page.evaluate((GRUPO) => {
    const g = window.__game;
    const s = structuredClone(g.get());
    s.tips = ['*', 'expediciones'];
    s.expOpened = s.day;
    s.food = 60;
    const base = s.heroes[0] ?? s.candidates[0];
    s.heroes = GRUPO.map((d, i) => ({
      ...base,
      ...(s.heroes[i] ?? {}),
      id: d.id,
      seed: d.seed ?? `maqueta-f4-${d.id}`,
      name: d.name,
      sex: d.sex,
      cls: d.cls,
      lvl: 5,
      xp: 120,
      traits: d.cobarde
        ? [{ id: 'cobarde' }]
        : (base.traits ?? []).filter((t) => t.id !== 'cobarde' && t.id !== 'valiente').slice(0, 1),
      hp: 1,
      status: 'ok',
      days: 0,
      job: undefined,
      guard: false,
      history: [],
    }));
    s.candidates = [];
    const mapas = s.building.rooms.find((r) => r.type === 'mapas');
    if (mapas) mapas.level = 3;
    s.stats = { ...s.stats, maxLvl: 8 };
    g.set(s);
  }, grupo);
  await wait(800);
  return page;
}
