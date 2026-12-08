/**
 * Saca del juego (con Beta y `vite preview` en marcha) el DOM de las pantallas que cambian, para
 * montar las maquetas encima (`hacer.mjs`). Por cada estado guarda: el fondo (captura con la pieza
 * escondida) y la pieza (su HTML con los lienzos pasados a imagen y sus antepasados con su sitio).
 *
 *   node docs/maquetas/combate-ficha/captura.mjs <ancho> <alto> [puerto=4173] > captura-<esc|mov>.json
 *
 * Los héroes y el arcón, los de `cifras.json` (como `tools/shots/combate-ficha.mjs`).
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const vp = { width: Number(process.argv[2] ?? 1280), height: Number(process.argv[3] ?? 760) };
const port = process.argv[4] ?? '4173';
const datos = JSON.parse(readFileSync(new URL('./cifras.json', import.meta.url), 'utf8'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.error(...a);

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ locale: 'es-ES', viewport: vp, deviceScaleFactor: 1 });
page.on('pageerror', (e) => log('PAGEERROR', e.message));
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

// Los héroes y el arcón de las maquetas.
await page.evaluate((datos) => {
  const KIND = { arma: 'arma', cuerpo: 'armadura' };
  const piece = (name, plus = 0) => {
    const p = datos.piezas.find((x) => x.item === name && x.plus === plus);
    const kind = KIND[p.slot] ?? (p.icon === 'amuleto' ? 'amuleto' : 'herramienta');
    return {
      id: `x-${name}-${plus}`,
      name,
      desc: '',
      value: 20 + 10 * p.rarity,
      kind,
      icon: p.icon,
      rarity: p.rarity,
      ...(Object.keys(p.bonus).length ? { bonus: p.bonus } : {}),
      ...(p.perk ? { perk: p.perk } : {}),
      ...(plus ? { plus } : {}),
    };
  };
  const g = window.__game;
  const s = structuredClone(g.get());
  s.tips = ['*'];
  const base = s.heroes[0] ?? s.candidates[0];
  const SEX = { telmo: 'm', quiteria: 'f', casilda: 'f', bruno: 'm' };
  s.heroes = datos.heroes.map((d, i) => ({
    ...base,
    ...(s.heroes[i] ?? {}),
    id: d.id,
    seed: `maqueta-${d.id}`,
    name: d.name,
    sex: SEX[d.id],
    cls: d.cls,
    lvl: d.lvl,
    xp: 40,
    attrs: d.attrs,
    traits: d.traits,
    morale: d.morale,
    hp: 1,
    status: 'ok',
    days: 0,
    job: undefined,
    guard: false,
    history: [],
    worn: Object.fromEntries(Object.entries(d.worn).map(([sl, n]) => [sl, piece(n)])),
  }));
  s.candidates = [];
  s.inventory = [
    'Escudo de la torre',
    'Hacha de guerra rúnica',
    'Amuleto de hueso',
    'Varita de serbal',
    'Capa de explorador',
    'Ganzúas de sombra',
    'Mandoble de Hierronegro',
  ].map((n) => piece(n));
  s.inventory.push(piece('Coraza abollada', 1));
  g.set(s);
}, datos);
await wait(1200);

/** El HTML de `sel` con sus antepasados (cada uno en su sitio) y los lienzos como imagen. */
async function grab(sel) {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return null;
    const clone = root.cloneNode(true);
    const src = [...root.querySelectorAll('canvas')];
    const dst = [...clone.querySelectorAll('canvas')];
    src.forEach((c, i) => {
      const img = document.createElement('img');
      try {
        img.src = c.toDataURL();
      } catch {
        img.src = '';
      }
      for (const a of c.attributes) if (a.name !== 'width' && a.name !== 'height') img.setAttribute(a.name, a.value);
      const r = c.getBoundingClientRect();
      img.style.width = `${r.width}px`;
      img.style.height = `${r.height}px`;
      img.style.imageRendering = 'pixelated';
      dst[i].replaceWith(img);
    });
    // Los antepasados, de body hacia abajo, cada uno con su sitio y tamaño.
    const chain = [];
    for (let e = root.parentElement; e && e !== document.body; e = e.parentElement) chain.unshift(e);
    let px = 0;
    let py = 0;
    const open = chain.map((e) => {
      const r = e.getBoundingClientRect();
      const attrs = [...e.attributes]
        .filter((a) => a.name !== 'style')
        .map((a) => ` ${a.name}="${a.value.replace(/"/g, '&quot;')}"`)
        .join('');
      const style = `position:absolute;margin:0;background:none;left:${r.left - px}px;top:${r.top - py}px;width:${r.width}px;height:${r.height}px;${e.getAttribute('style') ?? ''}`;
      px = r.left;
      py = r.top;
      return `<${e.tagName.toLowerCase()}${attrs} style="${style.replace(/"/g, '&quot;')}">`;
    });
    const close = chain
      .map((e) => `</${e.tagName.toLowerCase()}>`)
      .reverse()
      .join('');
    const r = root.getBoundingClientRect();
    return { html: open.join('') + clone.outerHTML + close, rect: [r.left, r.top, r.width, r.height] };
  }, sel);
}

/** El fondo: captura con las piezas escondidas. */
async function bg(sels) {
  await page.evaluate((sels) => {
    for (const s of sels) document.querySelectorAll(s).forEach((e) => (e.style.visibility = 'hidden'));
  }, sels);
  await wait(150);
  const png = (await page.screenshot()).toString('base64');
  await page.evaluate((sels) => {
    for (const s of sels) document.querySelectorAll(s).forEach((e) => (e.style.visibility = ''));
  }, sels);
  return png;
}

const click = async (sel) => {
  const l = page.locator(sel).first();
  if (!(await l.count())) return log('NO ESTÁ', sel);
  await l.click({ force: true }).catch((e) => log('NO SE PUEDE', sel, e.message));
  await wait(450);
};
const close = async () => {
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Escape');
    await wait(250);
  }
};
const openHero = async (i) => {
  for (let k = 0; k < 3 && (await page.locator('.row-main').count()) < 4; k++)
    await click('.tab:has-text("Héroes")');
  await click(`.row-main >> nth=${i}`);
  await wait(400);
};
/** Rectángulos de lo que haga falta para colocar cosas encima. */
const rects = (sel) =>
  page.evaluate(
    (sel) =>
      [...document.querySelectorAll(sel)].map((e) => {
        const r = e.getBoundingClientRect();
        return [r.left, r.top, r.width, r.height];
      }),
    sel,
  );

const out = {
  vp,
  html: await page.evaluate(() =>
    [...document.documentElement.attributes].map((a) => ` ${a.name}="${a.value.replace(/"/g, '&quot;')}"`).join(''),
  ),
  estados: {},
};

// Ficha de Telmo, Casilda y Bruno.
for (const [i, id] of [
  [0, 'telmo'],
  [2, 'casilda'],
  [3, 'bruno'],
]) {
  await openHero(i);
  out.estados[`ficha-${id}`] = { bg: await bg(['.card-backdrop']), capas: [await grab('.card-backdrop')] };
  log('ficha', id);
  if (id === 'casilda') {
    await close();
    continue;
  }
  // Equipar: Telmo, el cuerpo con el escudo de la torre; Bruno, el complemento con las ganzúas.
  const [slot, item] = id === 'telmo' ? ['cuerpo', 'Escudo de la torre'] : ['complemento', 'Ganzúas de sombra'];
  await click(`[data-tut="equipo-${slot}"]`);
  await click(`.equip-pop .item-tile[aria-label^="${item}"]`);
  await page.mouse.move(1, 1);
  await wait(300);
  out.estados[`equipar-${id}`] = { bg: await bg(['.card-backdrop']), capas: [await grab('.card-backdrop')] };
  log('equipar', id);
  await close();
}

// El arcón, con el recuadro del escudo.
await click('.tab:has-text("Héroes")');
if (!(await page.locator('[data-tut="seg-equipo"]').count())) await click('.tab:has-text("Héroes")');
await click('[data-tut="seg-equipo"]');
await wait(500);
await page.locator('.item-tile[aria-label^="Escudo de la torre"]').first().hover();
await wait(400);
const capasArcon = [await grab('section.panel'), await grab('.item-tip')];
const tiles = await rects('.item-tile');
await page.mouse.move(1, 1);
await wait(300);
out.estados.arcon = { bg: await bg(['section.panel']), capas: capasArcon, tiles };
log('arcon');
await page.mouse.move(1, 1);
await close();

// La lista de héroes (la marca del cofre).
await click('.tab:has-text("Héroes")');
await wait(400);
out.estados.lista = {
  bg: await bg(['section.panel']),
  capas: [await grab('section.panel')],
  marcas: await rects('.gear-mark'),
};
log('lista');
await close();

// La pelea (la cara nueva con Beta): al empezar y a media pelea, sin capas (todo encima).
await page.evaluate(() => {
  const g = window.__game;
  const s = g.get();
  const q = s.quests[0];
  const quest = {
    ...q,
    id: 'q-prueba',
    chain: { id: 'hondogris', step: 3 },
    place: 'el vado',
    challenges: q.challenges.map((c) => ({ ...c, diff: 24 })),
  };
  const heroIds = s.heroes.slice(0, 4).map((h) => h.id);
  const heroes = s.heroes.map((h) => (heroIds.includes(h.id) ? { ...h, status: 'mision' } : h));
  const m = { id: 'm-prueba', quest: { ...quest, days: 1 }, heroIds, daysLeft: 1 };
  g.set({ ...s, heroes, missions: [m], clock: 0 });
  g.dispatch({ type: 'tick', to: 86400 * 0.98 });
});
await wait(800);
await page
  .getByRole('button', { name: /Ver la pelea/ })
  .first()
  .click();
const t0 = Date.now();
const until = async (t) => {
  while (Date.now() - t0 < 60000) {
    if ((await page.evaluate(() => window.__combat?.t ?? 0)) > t) return;
    await wait(30);
  }
};
await until(0.15);
await page.evaluate(() => (window.__combat ? (window.__combat.paused = true) : 0));
out.estados['pelea-inicio'] = {
  bg: (await page.screenshot()).toString('base64'),
  cartas: await rects('.tc-card'),
  foes: await rects('.fchip'),
};
await until(3);
out.estados.pelea = {
  bg: (await page.screenshot()).toString('base64'),
  cartas: await rects('.tc-card'),
  foes: await rects('.fchip'),
};
log('pelea');
await browser.close();
process.stdout.write(JSON.stringify(out));
