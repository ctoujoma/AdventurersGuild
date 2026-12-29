/**
 * Capturas de «Los primeros días» y «El día a día» (la guía del gremio). Con `npm run build` y
 * `npx vite preview --port 4173` en marcha:
 *
 *   node tools/shots/guia-nuevos.mjs [carpeta]   (por defecto, src/assets/guia)
 *
 * Como `guia.mjs`: recortes de 420 × 360 a 2× (`nuevo-<paso>.jpg`) y su marco, en %, en `marcos.json`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');

const out = process.argv[2] ?? 'src/assets/guia';
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const marcos = {};

/** Una partida recién empezada, sin tutorial ni notas. */
async function abre() {
  const page = await browser.newPage({
    viewport: { width: 420, height: 860 },
    deviceScaleFactor: 2,
    locale: 'es-ES',
  });
  await page.addInitScript(() =>
    localStorage.setItem('jarro:ajustes', JSON.stringify({ tester: true, music: 0, sfx: 0 })),
  );
  await page.goto('http://localhost:4173/#debug');
  await page.waitForFunction(() => window.__game && window.__scene?.layout, null, {
    timeout: 60000,
  });
  await page.waitForTimeout(2000);
  const pon = async (cambia, espera = 900) => {
    await page.evaluate(cambia);
    await page.waitForTimeout(espera);
  };
  await pon(() => {
    const s = structuredClone(window.__game.get());
    delete s.tutorial;
    Object.assign(s, { tips: ['*'], dawn: [], incidents: [], gold: 340 });
    window.__game.set(s);
  });
  for (let i = 0; i < 6; i++) {
    const b = page.getByRole('button', { name: /^(Saltar|Abrir la taberna|Seguir|Vale)$/ }).first();
    if (!(await b.isVisible())) break;
    await b.click();
    await page.waitForTimeout(300);
  }
  await page.addStyleTag({ content: '.hint-toast{visibility:hidden!important}' });
  return { page, pon };
}

/** Recorte desde `y`, con el marco sobre `que` (un selector, un localizador o nada). */
async function foto(page, name, y, que) {
  await page.screenshot({
    path: `${out}/nuevo-${name}.jpg`,
    type: 'jpeg',
    quality: 78,
    clip: { x: 0, y, width: 420, height: 360 },
  });
  if (!que) return (marcos[`nuevo-${name}`] = [0, 0, 0, 0]);
  const b = await (typeof que === 'string' ? page.locator(que) : que).first().boundingBox();
  const [x0, y0] = [Math.max(0, b.x - 3), Math.max(0, b.y - y - 3)];
  const [x1, y1] = [Math.min(420, b.x + b.width + 3), Math.min(360, b.y - y + b.height + 3)];
  const pc = (v, de) => Math.round((v / de) * 1000) / 10;
  marcos[`nuevo-${name}`] = [pc(x0, 420), pc(y0, 360), pc(x1 - x0, 420), pc(y1 - y0, 360)];
}
const go = (page, g) => page.evaluate((x) => window.__game.go(x), g);
const boton = (page, name) => page.getByRole('button', { name });

/** La taberna: la bolsa, las ratas, el rumor y la enfermería. */
async function escena() {
  const { page, pon } = await abre();
  await pon(() =>
    window.__scene.focus(window.__scene.layout.rooms.find((r) => r.room.type === 'salon').room.id),
  );
  await foto(page, 'casa', 230);
  await pon(() => window.__game.set({ ...window.__game.get(), till: 400, clock: 250 }));
  await foto(page, 'caja', 230, '.collect-chip');
  await pon(() => {
    const s = structuredClone(window.__game.get());
    const room = s.building.rooms.find((r) => r.type === 'cocina').id;
    s.tillTaken = s.till;
    s.incidents = [{ id: 'x1', kind: 'ratas', room, from: 0, until: s.clock + 20, taps: 6 }];
    window.__game.set(s);
    window.__scene.closeUp(room, 3);
  }, 1800);
  await foto(page, 'ratas', 260, '.incident-btn');
  await pon(() => {
    const s = structuredClone(window.__game.get());
    s.incidents = [];
    s.rumor = { id: 'r1', text: { k: 'rumores.rumores.0' }, from: 0, until: 9e9 };
    window.__game.set(s);
    window.__scene.closeUp(s.building.rooms.find((r) => r.type === 'salon').id, 3);
  }, 1800);
  await foto(
    page,
    'rumor',
    230,
    page.getByText(/Qué se oye/).locator('xpath=ancestor-or-self::button'),
  );
  await pon(() => {
    const id = window.__game.get().building.rooms.find((r) => r.type === 'enfermeria').id;
    window.__game.go({ room: id });
  });
  await foto(page, 'cama', 470, boton(page, /Arreglar/));
}

/** Los paneles: el tablón, el encargo, la barra, las tareas, la ficha y el gremio. */
async function paneles() {
  const { page } = await abre();
  await go(page, { panel: 'tablon' });
  await page.waitForTimeout(900);
  await foto(page, 'tablon', 190, '.note');
  const id = await page.evaluate(() => window.__game.get().quests.find((q) => q.slots > 1).id);
  await go(page, { quest: id });
  await page.waitForTimeout(700);
  await boton(page, 'Sugerir').click();
  await page.waitForTimeout(700);
  await foto(page, 'grupo', 470, boton(page, 'Sugerir'));
  await go(page, { barra: true });
  await page.waitForTimeout(700);
  await foto(page, 'barra', 75, boton(page, /Contratar/));
  await go(page, { crew: null });
  await page.waitForTimeout(700);
  await foto(page, 'tareas', 125, page.getByText('Tareas', { exact: true }));
  await go(page, { panel: 'gremio' });
  await page.waitForTimeout(700);
  await foto(page, 'objetivos', 245, '.gremio-goals');
  await go(page, { panel: 'heroes' });
  await page.waitForTimeout(500);
  await page
    .getByRole('tab', { name: /^Héroes/ })
    .first()
    .click();
  await page.waitForTimeout(500);
  const n = await page.evaluate(() => window.__game.get().heroes[0].name);
  await boton(page, new RegExp(`^${n},`)).click();
  await page.waitForTimeout(900);
  await foto(
    page,
    'moral',
    75,
    page.locator('.herocard').getByText('Moral', { exact: true }).locator('..'),
  );
  await foto(page, 'equipo', 300, '.gear-row');
}

/** La barra de arriba: la despensa, el calendario y el buzón. */
async function arriba() {
  const { page, pon } = await abre();
  await boton(page, /^Despensa/).click();
  await page.waitForTimeout(500);
  await foto(page, 'cena', 0, boton(page, /^Despensa/));
  await boton(page, /^La semana/).click();
  await page.waitForTimeout(500);
  await foto(page, 'pago', 0, boton(page, /^La semana/));
  await boton(page, /^La semana/).click();
  await pon(() => {
    const g = window.__game;
    const s = g.get();
    g.dispatch({ type: 'send', questId: s.quests[0].id, heroIds: s.heroes.map((h) => h.id) });
    for (let i = 0; i < 5 && !g.get().reports.length; i++) g.dispatch({ type: 'endDay' });
  });
  for (let i = 0; i < 4 && (await page.$('.dawn')); i++) {
    await page.click('.dawn button');
    await page.waitForTimeout(700);
  }
  await page.click('[data-tut="correo"]');
  await page.waitForTimeout(700);
  await foto(page, 'informe', 40, '.row.mail');
}

const hechas = await Promise.allSettled([escena(), paneles(), arriba()]);
for (const r of hechas) if (r.reason) console.log(r.reason.message);
const ruta = `${out}/marcos.json`;
writeFileSync(
  ruta,
  JSON.stringify({ ...JSON.parse(readFileSync(ruta, 'utf8')), ...marcos }, null, 2) + '\n',
);
await browser.close();
