/**
 * Capturas de T3.4 (los jefes pelean en el visor). Con `npm run build` y
 * `npx vite preview --port <puerto>` en marcha:
 *
 *   node tools/shots/combate-visor.mjs <carpeta> <ancho> <alto> [puerto=4173] [piezas]
 *
 * Piezas (por defecto todas): `campo` (el campo de pruebas, sin `#debug`), `gruta` (una pelea de expedición dentro de una cueva), `repeticion` («Ver la pelea» de un encargo: el lienzo a aumento
 * entero) y los seis jefes (`bestia`, `ahogado`, `sierpe`, `jabali`, `reina`, `dragona`), en
 * directo con Beta: la entrada, varios momentos de la pelea y el final. `NOCHE=1`: el jefe que se
 * resolvió solo (de noche), desde el informe.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'shots';
const vp = { width: Number(process.argv[3] ?? 1280), height: Number(process.argv[4] ?? 760) };
const port = process.argv[5] ?? '4173';
const JEFES = {
  bestia: ['hondogris', 3, 'el vado'],
  ahogado: ['ahogado', 2, 'la laguna Negra'],
  sierpe: ['sierpe', 2, 'la cueva de la Sierpe'],
  jabali: ['ceniza', 2, 'la loma de Ceniza'],
  reina: ['sanvela', 2, 'la cripta de la Reina'],
  dragona: ['corona', 2, 'la Corona Blanca'],
};
const parts = (
  process.argv[6] ?? ['campo', 'gruta', 'repeticion', ...Object.keys(JEFES)].join(',')
).split(',');
const tag = vp.width > vp.height ? 'esc' : 'mov';
mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function fresh(browser) {
  const page = await browser.newPage({ locale: 'es-ES', viewport: vp, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.stack));
  page.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
  await page.addInitScript(() => {
    localStorage.setItem(
      'jarro:ajustes',
      JSON.stringify({
        music: 0,
        sfx: 0,
        ambient: 0,
        speed: 1,
        pace: 1,
        tester: true,
        beta: true,
        auto: true,
      }),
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
  await wait(400);
  await page.evaluate(() => {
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
      lvl: 5,
      xp: 120,
      hp: 1,
      status: 'ok',
      days: 0,
      job: undefined,
      guard: false,
    }));
    g.set({ ...s, heroes });
  });
  await wait(300);
  return page;
}

const shot = async (page, name) => {
  await page.screenshot({ path: `${out}/${name}-${tag}.png` });
  console.log('ok', name);
};

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  if (parts.includes('repeticion')) {
    const page = await fresh(browser);
    const ok = await page.evaluate(() => {
      const g = window.__game;
      for (const q of g.get().quests) {
        const s = g.get();
        const heroIds = s.heroes.slice(0, 3).map((h) => h.id);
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
    await wait(4500);
    await shot(page, 'repeticion');
    await page.close();
  }
  // El campo de pruebas (Ajustes, con Beta), sin `#debug`: desde el título, con el grupo de serie.
  for (const [id, nivel] of [
    ...(process.env.SOLO_ASALTO ? [] : [['reina', '5']]),
    ...(process.env.SOLO_ASALTO ? [] : [['exp-ruinas', '6']]),
  ]) {
    if (!parts.includes('campo')) break;
    const page = await browser.newPage({ locale: 'es-ES', viewport: vp, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.log('PAGEERROR', e.stack));
    await page.addInitScript(() => {
      localStorage.setItem(
        'jarro:ajustes',
        JSON.stringify({ music: 0, sfx: 0, ambient: 0, beta: true, auto: true }),
      );
    });
    await page.goto(`http://localhost:${port}/`);
    await wait(4000);
    await page.mouse.click(vp.width / 2, vp.height / 2);
    await wait(1500);
    await page.locator('button:has-text("Ajustes")').first().click();
    await wait(600);
    await page.locator('summary:has-text("Campo de pruebas")').click();
    await wait(300);
    if (id === 'reina') await shot(page, 'campo-ajustes');
    await page.locator('details.campo select').first().selectOption(id);
    await page.locator('details.campo select').nth(1).selectOption(nivel);
    await page.locator('button:has-text("¡A pelear!")').click();
    for (const [k, ms] of [
      ['0', 3500],
      ['1', 3500],
      ['2', 4000],
    ]) {
      await wait(ms);
      await shot(page, `campo-${id}-${k}`);
    }
    await page.close();
  }
  // El asalto del campo de pruebas: con la partida abierta, desde Ajustes.
  if (parts.includes('campo')) {
    const page = await fresh(browser);
    await page.locator('[data-tut="engranaje"]').click();
    await wait(400);
    await page.locator('.gear-item:has-text("Ajustes")').click();
    await wait(600);
    await page.locator('summary:has-text("Campo de pruebas")').click();
    await page.locator('details.campo select').first().selectOption('asalto');
    await shot(page, 'campo-asalto-ajustes');
    await page.locator('button:has-text("¡A pelear!")').click({ timeout: 3000 });
    for (const [k, ms] of [
      ['0', 5000],
      ['1', 5000],
    ]) {
      await wait(ms);
      await shot(page, `campo-asalto-${k}`);
    }
    await page.close();
  }
  if (parts.includes('gruta')) {
    // Una expedición al bosque con una cueva delante: entran y, si sale mal, pelean dentro.
    const page = await fresh(browser);
    const ok = await page.evaluate(() => {
      const g = window.__game;
      const s0 = g.get();
      for (let i = 0; i < 40; i++) {
        const s = structuredClone(s0);
        s.seed = `gruta-${i}`;
        s.food = 60;
        s.stats = { ...s.stats, maxLvl: 8 };
        for (const h of s.heroes) {
          h.lvl = 8;
          h.status = 'ok';
          delete h.guard;
          delete h.job;
        }
        const mapas = s.building.rooms.find((r) => r.type === 'mapas');
        if (mapas) mapas.level = 3;
        g.set(s);
        const ids = s.heroes.slice(0, 3).map((h) => h.id);
        g.dispatch({ type: 'expedition', heading: 'bosque', heroIds: ids, rations: 20 });
        const t = g.get();
        const site = { id: 'p1', kind: 'cueva', heading: 'bosque', dist: 0.3, side: 0, day: 1 };
        g.set({ ...t, expSites: [site] });
        const from = g.get().clock ?? 0;
        for (let c = 600; c <= 86400; c += 600) {
          g.dispatch({ type: 'tick', to: from + c });
          if (g.get().expeditions?.[0]?.pending) break;
        }
        const e = g.get().expeditions?.[0];
        if (e?.pending?.site !== 'p1') continue;
        g.dispatch({ type: 'expChoose', id: e.id, option: 'entrar' });
        const f = g.get().expeditions?.[0]?.log.find((l) => l.fight)?.fight;
        if (f) {
          g.watch(f);
          return i;
        }
      }
      return -1;
    });
    console.log('gruta', ok);
    for (const [k, ms] of [
      ['0', 1500],
      ['1', 1500],
      ['2', 2000],
    ]) {
      await wait(ms);
      await shot(page, `gruta-${k}`);
    }
    await page.close();
  }
  for (const [jefe, [chain, step, place]] of Object.entries(JEFES)) {
    if (!parts.includes(jefe)) continue;
    const page = await fresh(browser);
    await page.evaluate(
      ([chain, step, place, clock]) => {
        const g = window.__game;
        const s = g.get();
        const q = s.quests[0];
        const quest = {
          ...q,
          id: 'q-prueba',
          chain: { id: chain, step },
          place,
          challenges: q.challenges.map((c) => ({ ...c, diff: 5 })),
        };
        const heroIds = s.heroes.map((h) => h.id);
        const heroes = s.heroes.map((h) => ({ ...h, status: 'mision' }));
        const m = { id: 'm-prueba', quest: { ...quest, days: 1 }, heroIds, daysLeft: 1 };
        g.set({ ...s, heroes, missions: [m], clock });
        g.dispatch({ type: 'tick', to: clock + 86400 * 0.5 });
      },
      [chain, step, place, 86400 * 0.1],
    );
    await wait(800);
    await page
      .getByRole('button', { name: /Ver la pelea/ })
      .first()
      .click();
    await wait(900);
    await shot(page, `${jefe}-0-entrada`);
    for (let i = 1; i <= 5; i++) {
      const at = i * 2.2;
      await page
        .waitForFunction((at) => (window.__combat?.t ?? 0) > at || !!window.__combat?.result, at, {
          timeout: 90000,
        })
        .catch(() => {});
      if (await page.evaluate(() => !!window.__combat?.result)) break;
      await shot(page, `${jefe}-${i}`);
    }
    await page
      .waitForSelector('.fight-banner', { timeout: 120000 })
      .catch(() => console.log('sin cartel'));
    await wait(200);
    await shot(page, `${jefe}-final`);
    await page.close();
  }
  await browser.close();
})();
