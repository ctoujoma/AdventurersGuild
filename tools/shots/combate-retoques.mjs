/**
 * Capturas de T2.4 (con Beta): el aviso de que dos piezas con el mismo efecto no se suman. Bruno
 * (pícaro) lleva la capa de explorador (Alerta) y en el arcón están las ganzúas de sombra (Alerta).
 * Con `npm run build` y `npx vite preview --port <puerto>` en marcha:
 *
 *   node tools/shots/combate-retoques.mjs <carpeta> <ancho> <alto> [puerto=4173]
 *
 * Saca: al equipar (la comparación y la casilla), el recuadro de la casilla y, en el arcón, a
 * quién se le da. Los ayudantes son los de `combate-ficha-ui.mjs`.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const out = process.argv[2] ?? 'shots';
const vp = { width: Number(process.argv[3] ?? 1280), height: Number(process.argv[4] ?? 760) };
const port = process.argv[5] ?? '4173';

const tag = vp.width > vp.height ? 'esc' : 'mov';
mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const datos = JSON.parse(
  readFileSync(new URL('../../docs/maquetas/combate-ficha/cifras.json', import.meta.url), 'utf8'),
);

/** Partida nueva con Beta, sin tutorial. */
async function fresh(browser, beta = true) {
  const page = await browser.newPage({ locale: 'es-ES', viewport: vp, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.stack));
  await page.addInitScript((beta) => {
    localStorage.setItem(
      'jarro:ajustes',
      JSON.stringify({ music: 0, sfx: 0, ambient: 0, speed: 1, pace: 1, tester: true, beta }),
    );
  }, beta);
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
  await page.screenshot({ path: `${out}/${name}-${tag}.png` });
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

/** Baja la ficha hasta que se vea `sel` arriba. */
async function scrollTo(page, sel, off = 60) {
  await page.evaluate(
    ([sel, off]) => {
      const box = document.querySelector('.herocard .qs-scroll');
      const el = document.querySelector(sel);
      if (box && el)
        box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - off;
    },
    [sel, off],
  );
  await wait(300);
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await fresh(browser);
  await setup(page);
  // Bruno con la capa de explorador (Alerta); las ganzúas de sombra (Alerta), en el arcón.
  await page.evaluate(() => {
    const g = window.__game;
    const s = structuredClone(g.get());
    const b = s.heroes.find((h) => h.id === 'bruno');
    const i = s.inventory.findIndex((x) => x.name === 'Capa de explorador');
    b.worn.cuerpo = s.inventory.splice(i, 1)[0];
    g.set(s);
  });
  await wait(600);

  // Al equipar: la comparación con el aviso y la casilla con la estrella apagada.
  await openHero(page, 3);
  await click(page, '[data-tut="equipo-complemento"]');
  await click(page, '.equip-pop .item-tile[aria-label^="Ganzúas de sombra"]');
  await page.mouse.move(2, 2);
  await wait(300);
  await shot(page, 'aviso-equipar');
  await page.locator('.equip-pop .item-tile[aria-label^="Ganzúas de sombra"]').first().hover();
  await wait(400);
  await shot(page, 'aviso-casilla');
  await page.mouse.move(2, 2);
  await close(page);

  // En el arcón: a quién se le da.
  await click(page, '.tab:has-text("Héroes")');
  await click(page, '[data-tut="seg-equipo"]');
  await wait(500);
  await click(page, '.item-tile[aria-label^="Ganzúas de sombra"]');
  await click(page, '.item-bar button:has-text("Dar")');
  await page.mouse.move(2, 2);
  await wait(400);
  await page.evaluate(() =>
    document.querySelector('.arcon-picks')?.scrollIntoView({ block: 'center' }),
  );
  await wait(300);
  await shot(page, 'aviso-arcon');
  await browser.close();
})();
