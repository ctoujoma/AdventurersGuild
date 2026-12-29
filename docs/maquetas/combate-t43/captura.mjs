/**
 * Capturas de T4.3 («Qué se juega»), sobre el juego de verdad con Beta. Con `npm run build` y
 * `npx vite preview --port <puerto>` en marcha, desde la raíz:
 *
 *   node docs/maquetas/combate-t43/captura.mjs [puerto=4173] [esc,mov]
 *
 * Deja en esta carpeta, a 1280 × 760 (`-esc`) y 420 × 860 (`-mov`), a ×2: el aviso de una
 * emboscada grande en el visor de la expedición (`aviso`), la pelea en directo al pulsar «Jugar»
 * (`jugar`) y el ajuste nuevo en Ajustes › Lectura (`ajuste`).
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const here = new URL('.', import.meta.url);
const port = process.argv[2] ?? '4173';
const tamanos = (process.argv[3] ?? 'esc,mov').split(',');
const solo = process.argv[4]?.split(',');
const SIZES = { esc: { width: 1280, height: 760 }, mov: { width: 420, height: 860 } };

const GRUPO = [
  { id: 'telmo', name: 'Telmo', sex: 'm', cls: 'guerrero' },
  { id: 'rufo', name: 'Rufo', sex: 'm', cls: 'picaro' },
  { id: 'quiteria', name: 'Quiteria', sex: 'f', cls: 'mago' },
  { id: 'casilda', name: 'Casilda', sex: 'f', cls: 'clerigo' },
];

/** Abre una partida nueva con Beta, sin tutorial, con el grupo a nivel 5 y las expediciones. */
async function abrir(browser, viewport) {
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
      seed: `t43-${d.id}`,
      name: d.name,
      sex: d.sex,
      cls: d.cls,
      lvl: 5,
      xp: 120,
      traits: [],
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
  }, GRUPO);
  await wait(800);
  return page;
}

/** Una expedición al bosque con seis lobos que les han tendido una emboscada, en el visor grande. */
async function emboscada(page) {
  await page.evaluate(() => {
    const g = window.__game;
    g.dispatch({
      type: 'expedition',
      heading: 'bosque',
      heroIds: ['telmo', 'rufo', 'quiteria', 'casilda'],
      rations: 24,
    });
    const from = g.get().clock ?? 0;
    for (let c = 600; c <= 86400 * 0.4; c += 600) g.dispatch({ type: 'tick', to: from + c });
    const s = structuredClone(g.get());
    const e = s.expeditions[0];
    e.pending = { kind: 'emboscada', h: e.hours, until: e.hours + 2, foe: 0, n: 6, mult: 1.15 };
    g.set(s);
    g.go({ exp: e.id });
  });
  await wait(2000);
  const grow = page.locator('.exp-grow');
  if (await grow.count()) await grow.click();
  // (El texto del suceso sale letra a letra.)
  await wait(6000);
}

async function ajustes(page) {
  await page.locator('[data-tut="engranaje"]').click();
  await wait(400);
  await page.locator('.gear-item:has-text("Ajustes")').click();
  await wait(700);
  await page.locator('.set-check:has-text("Avisar de todas")').scrollIntoViewIfNeeded();
  await wait(300);
}

const SHOTS = {
  aviso: emboscada,
  async jugar(page) {
    await emboscada(page);
    await page.locator('.exp-option:has-text("Jugar")').click();
    await wait(2600);
  },
  ajuste: ajustes,
};

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
for (const tag of tamanos)
  for (const [id, prep] of Object.entries(SHOTS)) {
    if (solo && !solo.includes(id)) continue;
    const page = await abrir(browser, SIZES[tag]);
    await prep(page);
    await page.mouse.move(1, 1);
    await page.screenshot({ path: fileURLToPath(new URL(`${id}-${tag}.png`, here)) });
    console.log('ok', id, tag);
    await page.close();
  }
await browser.close();
