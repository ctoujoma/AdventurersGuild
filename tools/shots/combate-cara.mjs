/**
 * Capturas de la cara y el golpe del combate (T1.2). Con `npm run build` y
 * `npx vite preview --port <puerto>` en marcha:
 *
 *   node tools/shots/combate-cara.mjs <carpeta> <ancho> <alto> [puerto=4173] [piezas]
 *
 * Piezas (por defecto todas): jefe (en directo, el golpe del final, la victoria, los mandos de la
 * repetición), derrota, visor (la pelea de un encargo), asalto y viejo (Beta apagada). Prepara cada caso con
 * `window.__game` (partida nueva, sin tutorial): un grupo ante la bestia de Hondogrís esperando,
 * un encargo con pelea resuelto y un asalto esta noche.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'shots';
const vp = { width: Number(process.argv[3] ?? 1280), height: Number(process.argv[4] ?? 760) };
const port = process.argv[5] ?? '4173';
const parts = (process.argv[6] ?? 'jefe,derrota,visor,asalto,viejo').split(',');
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

  if (parts.includes('viejo')) {
    // Comprobación: con Beta apagada, la pantalla de pelea de antes.
    const page = await fresh(browser, false);
    await party(page, 3);
    await boss(page, 5);
    await wait(6000);
    await shot(page, 'z-beta-apagada');
    await page.close();
  }

  if (parts.includes('jefe')) {
    const page = await fresh(browser);
    await party(page, 3);
    await boss(page, 5);
    // (a) a media pelea: el héroe elegido y una habilidad lista.
    await until(page, () => (window.__combat?.t ?? 0) > 2);
    const card = page.locator('.tc-card .tc-hit').nth(1);
    if (await card.count()) await card.click().catch(() => {});
    await wait(500);
    await shot(page, 'a-jefe');
    // (b) el golpe que la acaba: cámara lenta y bandas (con «Que se las apañen», a ×2).
    await page.getByRole('button', { name: 'Que se las apañen' }).first().click();
    await wait(400);
    await shot(page, 'd-directo-solos');
    await until(page, () => window.__impact?.ended && !window.__impact?.settled, 120000);
    await wait(150);
    await shot(page, 'b-golpe-final');
    // (c) la victoria.
    await until(page, () => !!document.querySelector('.fres'), 20000);
    await wait(600);
    await shot(page, 'c-resultado-1');
    // (d) «Ver otra vez»: la repetición con pausa, ×1/×2/×4 y «Saltar».
    await page.getByRole('button', { name: 'Ver otra vez' }).click();
    await until(page, () => (window.__combat?.t ?? 0) > 2.5);
    await shot(page, 'd-repeticion');
    await page.close();
  }

  if (parts.includes('derrota')) {
    const page = await fresh(browser);
    await party(page, 1, 0.4);
    await boss(page, 9, 2);
    await until(page, () => (window.__combat?.t ?? 0) > 2);
    await page.keyboard.press('s');
    await until(page, () => !!document.querySelector('.fres'), 20000);
    await wait(600);
    await shot(page, 'c-resultado-2');
    await page.close();
  }

  if (parts.includes('visor')) {
    const page = await fresh(browser);
    await party(page, 3);
    // Un encargo con pelea, resuelto (la pelea se juega al empezar y queda en el informe).
    const ok = await page.evaluate(() => {
      const g = window.__game;
      for (const q of g.get().quests) {
        const s = g.get();
        const heroIds = s.heroes.slice(0, 2).map((h) => h.id);
        const heroes = s.heroes.map((h) =>
          heroIds.includes(h.id) ? { ...h, status: 'mision' } : { ...h },
        );
        const m = { id: `m-${q.id}`, quest: { ...q, days: 1 }, heroIds, daysLeft: 1 };
        g.set({ ...s, heroes, missions: [m], clock: 0 });
        g.dispatch({ type: 'tick', to: 86400 * 0.98 });
        const r = g.get().reports.find((x) => x.fight?.quest);
        if (r) {
          g.watch(r.fight);
          return true;
        }
      }
      return false;
    });
    if (!ok) console.log('sin encargo con pelea');
    await wait(5500);
    await shot(page, 'a2-visor');
    await page.keyboard.press('s');
    await until(page, () => !!document.querySelector('.fres'), 20000);
    await wait(600);
    await shot(page, 'c-visor-resultado');
    await page.close();
  }

  if (parts.includes('asalto')) {
    // A la antigua (`classicTime`), como `asalto.mjs`: «Anochecer» y luego «Cerrar».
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
    // La cámara sigue la pelea (con su sala en el aviso de abajo).
    await until(page, () => !!document.querySelector('.raid-cam span'), 60000);
    await wait(600);
    await shot(page, 'e-asalto');
    // «Mirar libre» (o arrastrar la vista): la cámara deja de seguir y sale «Seguir la pelea».
    await page.getByRole('button', { name: 'Mirar libre' }).click();
    await wait(300);
    await shot(page, 'e-asalto-libre');
    await page.close();
  }
  await browser.close();
})();
