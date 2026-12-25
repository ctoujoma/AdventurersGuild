/**
 * Capturas de «cómo se ve hoy» para las maquetas de la ficha de combate (T2.3), con Beta. Con
 * `npm run build` y `npx vite preview --port <puerto>` en marcha:
 *
 *   node tools/shots/combate-ficha.mjs <carpeta> <ancho> <alto> [puerto=4173] [piezas]
 *
 * Piezas (por defecto todas): ficha (la de Telmo, arriba y bajando), equipar (la cota por el
 * escudo de la torre, y las ganzúas de Bruno), arcon (las piezas y el recuadro de una), consejo
 * (la marca del cofre en la lista y su explicación) y pelea (la cara nueva a media pelea). Los
 * héroes y el arcón son los de `docs/maquetas/combate-ficha/cifras.json` (los de las maquetas).
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const out = process.argv[2] ?? 'shots';
const vp = { width: Number(process.argv[3] ?? 1280), height: Number(process.argv[4] ?? 760) };
const port = process.argv[5] ?? '4173';
const parts = (process.argv[6] ?? 'ficha,equipar,arcon,consejo,pelea').split(',');
const tag = vp.width > vp.height ? 'esc' : 'mov';
mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const datos = JSON.parse(
  readFileSync(new URL('../../docs/maquetas/combate-ficha/cifras.json', import.meta.url), 'utf8'),
);

/** Partida nueva con Beta, sin tutorial. */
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
  await page.addStyleTag({ content: '.notebook, .notebook-mini { display: none !important; }' });
  await wait(400);
  return page;
}

/** Los cuatro héroes de las maquetas, con su equipo, y el arcón. */
async function setup(page) {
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
      ...[
        'Escudo de la torre',
        'Hacha de guerra rúnica',
        'Amuleto de hueso',
        'Varita de serbal',
      ].map((n) => piece(n)),
      ...['Capa de explorador', 'Ganzúas de sombra', 'Mandoble de Hierronegro'].map((n) =>
        piece(n),
      ),
      piece('Coraza abollada', 1),
    ];
    g.set(s);
  }, datos);
  await wait(1200);
}

async function shot(page, name) {
  await page.screenshot({ path: `${out}/hoy-${name}-${tag}.png` });
  console.log('ok', name);
}

const click = async (page, sel) => {
  const l = page.locator(sel).first();
  if (!(await l.count())) return console.log('NO ESTÁ', sel);
  await l.click({ force: true }).catch((e) => console.log('NO SE PUEDE', sel, e.message));
  await wait(450);
};

/** Abre la ficha del héroe `i` desde la pestaña de héroes. */
async function openHero(page, i) {
  await click(page, '.tab:has-text("Héroes")');
  await click(page, `:is(.hero-row, .row-main) >> nth=${i}`);
  await wait(500);
}

/** Mantiene pulsado `sel` (sale la ayuda de `HoldHelp`) y saca la captura sin soltar. */
async function hold(page, sel, name) {
  const box = await page.locator(sel).first().boundingBox();
  if (!box) return console.log('NO ESTÁ', sel);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await wait(700);
  await shot(page, name);
  await page.mouse.up();
}

const close = async (page) => {
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Escape');
    await wait(250);
  }
};

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await fresh(browser);
  await setup(page);

  if (parts.includes('ficha')) {
    await openHero(page, 0);
    await shot(page, 'ficha');
    // Bajando hasta los atributos y las habilidades.
    await page.evaluate(() => {
      const el = document.querySelector('.herocard .qs-scroll');
      if (el) el.scrollTop = el.scrollHeight;
    });
    await wait(300);
    await shot(page, 'ficha-abajo');
    await close(page);
  }

  if (parts.includes('equipar')) {
    // Telmo: la cota de anillas por el escudo de la torre.
    await openHero(page, 0);
    await click(page, '[data-tut="equipo-cuerpo"]');
    await click(page, '.equip-pop .item-tile[aria-label^="Escudo de la torre"]');
    await page.mouse.move(2, 2);
    await wait(300);
    await shot(page, 'equipar');
    await close(page);
    // Bruno: las ganzúas de latón por las de sombra (sube una cosa y baja otra).
    await openHero(page, 3);
    await click(page, '[data-tut="equipo-complemento"]');
    await click(page, '.equip-pop .item-tile[aria-label^="Ganzúas de sombra"]');
    await page.mouse.move(2, 2);
    await wait(300);
    await shot(page, 'equipar-bruno');
    await close(page);
  }

  if (parts.includes('arcon')) {
    await click(page, '.tab:has-text("Héroes")');
    await click(page, '[data-tut="seg-equipo"]');
    await wait(500);
    await shot(page, 'arcon');
    // El recuadro de una coraza (con ratón encima, como en el ordenador).
    const tile = page.locator('.item-tile[aria-label^="Escudo de la torre"]').first();
    await tile.hover();
    await wait(400);
    await shot(page, 'arcon-recuadro');
    const tile2 = page.locator('.item-tile[aria-label^="Ganzúas de sombra"]').first();
    await tile2.hover();
    await wait(400);
    await shot(page, 'arcon-recuadro-2');
    await page.mouse.move(2, 2);
    await close(page);
  }

  if (parts.includes('consejo')) {
    await click(page, '.tab:has-text("Héroes")');
    await wait(400);
    await shot(page, 'consejo-lista');
    await hold(page, '.gear-mark', 'consejo-lista-ayuda');
    await click(page, `:is(.hero-row, .row-main) >> nth=3`);
    await wait(400);
    await hold(page, '[data-tut="equipo"]', 'consejo-ficha');
    await close(page);
  }

  if (parts.includes('pelea')) {
    // Un grupo ante la bestia de Hondogrís (como `combate-cara.mjs`), a media pelea.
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
    while (Date.now() - t0 < 30000) {
      if ((await page.evaluate(() => window.__combat?.t ?? 0)) > 0.2) break;
      await wait(40);
    }
    await shot(page, 'pelea-inicio');
    while (Date.now() - t0 < 60000) {
      if ((await page.evaluate(() => window.__combat?.t ?? 0)) > 4) break;
      await wait(40);
    }
    await shot(page, 'pelea');
  }
  await browser.close();
})();
