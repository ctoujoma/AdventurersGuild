/**
 * Capturas de la ayuda de la pelea (T3.3, segunda parte): la nota de la primera vez de una
 * intención (pausa), la leyenda «i», la guía «Combate» de Ajustes y el asalto con su nota. Con
 * `npm run build` y `npx vite preview --port <puerto>` en marcha:
 *
 *   node tools/shots/combate-ayuda.mjs <carpeta> <ancho> <alto> [puerto=4173] [piezas]
 *
 * Piezas (por defecto todas): jefe, guia, asalto, ficha y bestiario.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'shots';
const vp = { width: Number(process.argv[3] ?? 1280), height: Number(process.argv[4] ?? 760) };
const port = process.argv[5] ?? '4173';
const parts = (process.argv[6] ?? 'jefe,guia,asalto,ficha,bestiario').split(',');
const tag = vp.width > vp.height ? 'esc' : 'mov';
mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Partida nueva; la cara nueva va detrás del interruptor Beta (encendido, salvo `beta=false`). */
async function fresh(browser, beta = true, extra = {}) {
  const page = await browser.newPage({ locale: 'es-ES', viewport: vp, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.stack));
  await page.addInitScript(
    ([beta, extra]) => {
      localStorage.setItem(
        'jarro:ajustes',
        JSON.stringify({
          music: 0,
          sfx: 0,
          ambient: 0,
          speed: 1,
          pace: 1,
          tester: true,
          beta,
          ...extra,
        }),
      );
    },
    [beta, extra],
  );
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
  return page;
}

/** Cuatro héroes (uno de cada clase), en casa, al nivel y con la vida dados. */
async function party(page, lvl, hp = 1) {
  await page.evaluate(
    ([lvl, hp]) => {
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
        lvl,
        xp: 60,
        hp,
        status: 'ok',
        days: 0,
        job: undefined,
        guard: false,
      }));
      g.set({ ...s, heroes });
    },
    [lvl, hp],
  );
  await wait(300);
}

/** Un grupo ante la bestia de Hondogrís, esperando a que el jugador diga (y «Ver la pelea»). */
async function boss(page, diff, n = 4) {
  await page.evaluate(
    ([diff, n]) => {
      const g = window.__game;
      const s = g.get();
      const q = s.quests[0];
      const quest = {
        ...q,
        id: 'q-prueba',
        chain: { id: 'hondogris', step: 3 },
        place: 'el vado',
        challenges: q.challenges.map((c) => ({ ...c, diff })),
      };
      const heroIds = s.heroes.slice(0, n).map((h) => h.id);
      const heroes = s.heroes.map((h) => (heroIds.includes(h.id) ? { ...h, status: 'mision' } : h));
      const m = { id: 'm-prueba', quest: { ...quest, days: 1 }, heroIds, daysLeft: 1 };
      g.set({ ...s, heroes, missions: [m], clock: 0 });
      // Al acabar lo suyo, llegan ante el jefe y esperan (el aviso sale solo).
      g.dispatch({ type: 'tick', to: 86400 * 0.98 });
    },
    [diff, n],
  );
  await wait(800);
  await page
    .getByRole('button', { name: /Ver la pelea/ })
    .first()
    .click();
}

async function shot(page, name) {
  await page.screenshot({ path: `${out}/${name}-${tag}.png` });
  console.log('ok', name);
}

/** Espera a que pase algo en la página (hasta `ms`). */
async function until(page, fn, ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(fn).catch(() => false)) return true;
    await wait(40);
  }
  return false;
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });

  if (parts.includes('jefe')) {
    const page = await fresh(browser);
    await party(page, 2);
    await boss(page, 10);
    // La primera intención: la pelea se para y sale la nota de Fausto.
    if (await until(page, () => !!document.querySelector('.fhelp-note'), 60000)) {
      // Un toque en el texto lo enseña entero (se escribe solo).
      await page
        .locator('.fhelp-note .typed, .fhelp-note p')
        .first()
        .click()
        .catch(() => {});
      await wait(1500);
      await shot(page, 'a-primera-vez');
      // «Ver todas»: la leyenda, con lo que el grupo no lleva apagado.
      await page.getByRole('button', { name: 'Ver todas' }).click();
      await wait(500);
      await shot(page, 'b-leyenda-desde-nota');
      await page.getByRole('button', { name: 'Seguir' }).last().click();
      await wait(1500);
    } else console.log('sin nota');
    // La «i» de los mandos.
    await page.locator('.fctl-info').first().click();
    await wait(500);
    await shot(page, 'c-leyenda-i');
    await page.close();
  }

  if (parts.includes('guia')) {
    const page = await fresh(browser);
    await page.locator('[data-tut="engranaje"]').first().click();
    await wait(300);
    await page
      .getByRole('menuitem', { name: 'Ajustes' })
      .or(page.locator('.gear-pop button:has-text("Ajustes")'))
      .first()
      .click();
    await wait(500);
    await page.getByRole('button', { name: 'Guía del gremio' }).click();
    await wait(400);
    await page.locator('.guia-fila', { hasText: 'El combate' }).click();
    await wait(500);
    await shot(page, 'd-guia-combate');
    await page.close();
  }

  if (parts.includes('asalto')) {
    const page = await fresh(browser, true, { classicTime: true });
    await party(page, 4);
    await page.evaluate(() => {
      const g = window.__game;
      const s = g.get();
      g.set({
        ...s,
        tips: ['*'],
        truce: 0,
        raid: { day: s.day, band: 'Los Cuervos', strength: 9, warned: true },
      });
    });
    await wait(600);
    for (const name of ['Anochecer', 'Cerrar']) {
      await page
        .locator(`button.endday:has-text("${name}")`)
        .first()
        .click({ timeout: 5000 })
        .catch(() => console.log('sin botón', name));
      await wait(600);
    }
    if (await until(page, () => !!document.querySelector('.fhelp-note'), 90000)) {
      await page
        .locator('.fhelp-note .typed, .fhelp-note p')
        .first()
        .click()
        .catch(() => {});
      await wait(1500);
      await shot(page, 'e-asalto-primera-vez');
    } else console.log('sin nota en el asalto');
    await page.close();
  }
  if (parts.includes('ficha')) {
    const page = await fresh(browser);
    await party(page, 3);
    await page.locator('.tab:has-text("Héroes")').first().click({ force: true });
    await wait(400);
    await page.locator(':is(.hero-row, .row-main) >> nth=3').click({ force: true });
    await wait(600);
    await page.evaluate(() => {
      const box = document.querySelector('.herocard .qs-scroll');
      const el = document.querySelector('.herokit');
      if (box && el)
        box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 200;
    });
    await wait(300);
    await shot(page, 'f-ficha-heroe');
    await page.close();
  }

  if (parts.includes('bestiario')) {
    const page = await fresh(browser);
    // Vencida la bestia y vista solo su carga (la dentellada); el zarpazo, aún no.
    await page.evaluate(() => {
      localStorage.setItem('jarro:intenciones-vistas', JSON.stringify(['*:carga', 'bestia:carga']));
      const g = window.__game;
      g.set({ ...g.get(), bestiary: { 'jefe:bestia': { n: 1, day: 3 } } });
    });
    await page.reload();
    await wait(4000);
    await page.mouse.click(vp.width / 2, vp.height / 2);
    await wait(2500);
    await page
      .locator('.tab:has-text("Gremio")')
      .first()
      .click({ force: true })
      .catch(() => {});
    await wait(400);
    await page.locator('button:has-text("Bestiario")').first().click({ force: true });
    await wait(600);
    await page.locator('.bestiary-cell').first().click();
    await wait(300);
    await page.getByRole('button', { name: 'Qué para qué' }).click();
    await wait(400);
    await shot(page, 'g-bestiario');
    await page.close();
  }
  await browser.close();
})();
