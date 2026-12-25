/**
 * Capturas de la ficha de combate ya programada (T2.3), para el PR. Con `npm run build` y
 * `npx vite preview --port <puerto>` en marcha:
 *
 *   node tools/shots/combate-ficha-ui.mjs <carpeta> <ancho> <alto> [puerto=4173] [piezas]
 *
 * Piezas (por defecto todas): a (la ficha de Casilda con «En combate» y una cifra tocada), b (al
 * equipar: el escudo de Telmo y las ganzúas de Bruno), c (el arcón con el recuadro de una pieza),
 * d (el consejo en la lista y en la ficha de Bruno), e (la pelea: «¡Falla!»/«¡Esquiva!», y al
 * empezar con Alerta) y sinbeta (el recuadro del escudo sin Beta, con los nombres nuevos). Los
 * héroes y el arcón, los de las maquetas (`docs/maquetas/combate-ficha/cifras.json`).
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const out = process.argv[2] ?? 'shots';
const vp = { width: Number(process.argv[3] ?? 1280), height: Number(process.argv[4] ?? 760) };
const port = process.argv[5] ?? '4173';
const parts = (process.argv[6] ?? 'a,b,c,d,e,sinbeta').split(',');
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

/** Lanza la pelea de la bestia de Hondogrís con los cuatro (como `combate-ficha.mjs`). */
async function pelea(page) {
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
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await fresh(browser);
  await setup(page);

  if (parts.includes('a')) {
    await openHero(page, 2);
    await scrollTo(page, '.attrs');
    await click(page, `.combate-cifra >> nth=${tag === 'esc' ? 1 : 6}`);
    await shot(page, 'a-ficha');
    await scrollTo(page, '.ficha-ventaja', 120);
    await shot(page, 'a2-ficha');
    await close(page);
  }

  if (parts.includes('b')) {
    await openHero(page, 0);
    await click(page, '[data-tut="equipo-cuerpo"]');
    await click(page, '.equip-pop .item-tile[aria-label^="Escudo de la torre"]');
    await page.mouse.move(2, 2);
    await wait(300);
    await shot(page, 'b-equipar');
    await close(page);
    await openHero(page, 3);
    await click(page, '[data-tut="equipo-complemento"]');
    await click(page, '.equip-pop .item-tile[aria-label^="Ganzúas de sombra"]');
    await page.mouse.move(2, 2);
    await wait(300);
    await shot(page, 'b2-equipar');
    await close(page);
  }

  if (parts.includes('c')) {
    await click(page, '.tab:has-text("Héroes")');
    await click(page, '[data-tut="seg-equipo"]');
    await wait(500);
    await page.locator('.item-tile[aria-label^="Escudo de la torre"]').first().hover();
    await wait(400);
    await shot(page, 'c-arcon');
    await page.locator('.item-tile[aria-label^="Ganzúas de sombra"]').first().hover();
    await wait(400);
    await shot(page, 'c2-arcon');
    await page.mouse.move(2, 2);
    await close(page);
  }

  if (parts.includes('d')) {
    await click(page, '.tab:has-text("Héroes")');
    await wait(400);
    await hold(page, '.gear-mark', 'd-consejo');
    await click(page, `:is(.hero-row, .row-main) >> nth=3`);
    await wait(400);
    await hold(page, '[data-tut="equipo"]', 'd2-consejo');
    await close(page);
  }

  if (parts.includes('e')) {
    // Bruno con las ganzúas de sombra (Alerta): el cartel y el orden del primer golpe.
    await page.evaluate(() => {
      const g = window.__game;
      const s = structuredClone(g.get());
      const b = s.heroes.find((h) => h.id === 'bruno');
      b.worn.complemento = s.inventory.find((i) => i.name === 'Ganzúas de sombra');
      // Más Destreza a Telmo (al que más pegan) para que se vea alguna esquiva en la captura.
      s.heroes.find((h) => h.id === 'telmo').attrs.D = 18;
      g.set(s);
    });
    await wait(300);
    await pelea(page);
    const t0 = Date.now();
    while (Date.now() - t0 < 30000) {
      if ((await page.evaluate(() => window.__combat?.t ?? 0)) > 0.3) break;
      await wait(30);
    }
    await shot(page, 'e2-pelea');
    // El primer golpe que no entra: «¡Falla!» o «¡Esquiva!».
    let n = 0;
    const want = new Set(['falla', 'esquiva']);
    while (Date.now() - t0 < 120000 && want.size) {
      const r = await page.evaluate((n) => {
        const ev = window.__combat?.events ?? [];
        const e = ev.slice(n).find((x) => x.kind === 'miss') ?? null;
        return { e, n: ev.length, done: !!window.__combat?.result };
      }, n);
      n = r.n;
      const k = r.e ? (r.e.dodge ? 'esquiva' : 'falla') : null;
      if (k && want.has(k)) {
        await wait(150);
        await shot(page, `e-pelea-${k}`);
        want.delete(k);
      }
      if (r.done) break;
      await wait(25);
    }
  }
  await page.close();

  if (parts.includes('sinbeta')) {
    const p2 = await fresh(browser, false);
    await setup(p2);
    await click(p2, '.tab:has-text("Héroes")');
    await click(p2, '[data-tut="seg-equipo"]');
    await wait(500);
    await p2.locator('.item-tile[aria-label^="Escudo de la torre"]').first().hover();
    await wait(400);
    await shot(p2, 'sinbeta-arcon');
    await p2.locator('.item-tile[aria-label^="Ganzúas de sombra"]').first().hover();
    await wait(400);
    await shot(p2, 'sinbeta-arcon2');
    await p2.mouse.move(2, 2);
  }
  await browser.close();
})();
