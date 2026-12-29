/**
 * Capturas de la interfaz de T4.4 (las dos filas; maquetas de F4, láminas a, b, c1 y c2), sobre el
 * juego de verdad con Beta. Con `npm run build` y `npx vite preview --port <puerto>` en marcha:
 *
 *   NODE_PATH=/opt/node-tools/node_modules node docs/maquetas/combate-t44-interfaz/captura.mjs [puerto=4173] [esc,mov] [capturas]
 *
 * Deja `<captura>-<esc|mov>.png` en esta carpeta (1280 × 760 y 420 × 860).
 */
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const here = new URL('.', import.meta.url).pathname;
const port = process.argv[2] ?? '4173';
const tamanos = (process.argv[3] ?? 'esc,mov').split(',');
const only = process.argv[4]?.split(',');
const SIZES = { esc: { width: 1280, height: 760 }, mov: { width: 420, height: 860 } };

/** El grupo (nivel 5): Ramiro es el cobarde. */
const GRUPO = [
  { id: 'telmo', name: 'Telmo', sex: 'm', cls: 'guerrero' },
  { id: 'rufo', name: 'Rufo', sex: 'm', cls: 'picaro' },
  { id: 'quiteria', name: 'Quiteria', sex: 'f', cls: 'mago' },
  { id: 'bruno', name: 'Bruno', sex: 'm', cls: 'explorador' },
  { id: 'casilda', name: 'Casilda', sex: 'f', cls: 'clerigo' },
  { id: 'ramiro', name: 'Ramiro', sex: 'm', cls: 'guerrero', cobarde: true },
];

async function abrir(browser, viewport) {
  // El móvil, con pantalla táctil (la pista de la cámara dice «dos dedos»).
  const page = await browser.newPage({
    locale: 'es-ES',
    viewport,
    deviceScaleFactor: 1,
    hasTouch: viewport.width < viewport.height,
  });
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
  // Las notas del tutorial de la partida, fuera (las de Fausto de la pelea, no).
  await page.addStyleTag({
    content: '.notebook:not(.fhelp-note), .notebook-mini { display: none !important; }',
  });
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
      seed: `t44-${d.id}`,
      name: d.name,
      sex: d.sex,
      cls: d.cls,
      lvl: 5,
      xp: 120,
      traits: d.cobarde ? [{ id: 'cobarde' }] : [],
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

/** Arrastra con el ratón de un elemento a un punto, y se queda a medias (sin soltar) si `hold`. */
async function arrastra(page, from, to, hold = false) {
  const a = await from.boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  for (let k = 1; k <= 8; k++) {
    await page.mouse.move(
      a.x + a.width / 2 + ((to.x - a.x - a.width / 2) * k) / 8,
      a.y + a.height / 2 + ((to.y - a.y - a.height / 2) * k) / 8,
    );
    await wait(30);
  }
  if (!hold) await page.mouse.up();
}

async function hojaExpedicion(page) {
  await page.evaluate(() => window.__game.go({ panel: 'fuera' }));
  await wait(800);
  if (!(await page.locator('.exp-new').isVisible())) {
    await page.locator('.map-trips-toggle').click();
    await wait(500);
  }
  await page.locator('.exp-new').click();
  await wait(800);
  for (const n of ['Telmo', 'Rufo', 'Quiteria', 'Ramiro']) {
    await page.locator(`.expsheet .pick:has-text("${n}")`).click();
    await wait(150);
  }
  await page.locator('.fm').scrollIntoViewIfNeeded();
  await page.locator('.qs-scroll').evaluate((el) => (el.scrollTop += 260));
  await wait(300);
}

/** Una pelea en directo desde el campo de pruebas, con el grupo de la partida. */
async function pelea(page, id) {
  await page.locator('[data-tut="engranaje"]').click();
  await wait(400);
  await page.locator('.gear-item:has-text("Ajustes")').click();
  await wait(700);
  await page.locator('summary:has-text("Campo de pruebas")').click();
  await page.locator('details.campo select').first().selectOption(id);
  await page.locator('details.campo [role=radio]').last().click();
  await page.locator('button:has-text("¡A pelear!")').click();
  await wait(4200);
}

const CAPTURAS = {
  // La hoja de la expedición: Rufo, arrastrado a Detrás (a medias: «Suelta aquí» y el aviso).
  'a1-formacion-expedicion': async (page) => {
    await hojaExpedicion(page);
    const col = await page.locator('.fm-col.is-detras .fm-free').first().boundingBox();
    await arrastra(page, page.locator('.fm-card:has-text("Rufo")'), {
      x: col.x + col.width / 2,
      y: col.y + col.height / 2,
    }, true);
    await wait(300);
  },
  // Ya soltado: personalizada, con el aviso de lo que cambia.
  'a2-formacion-soltado': async (page) => {
    await hojaExpedicion(page);
    const col = await page.locator('.fm-col.is-detras .fm-free').first().boundingBox();
    await arrastra(page, page.locator('.fm-card:has-text("Rufo")'), {
      x: col.x + col.width / 2,
      y: col.y + col.height / 2,
    });
    await wait(400);
  },
  // La hoja de un encargo (el mismo bloque).
  'a3-formacion-encargo': async (page) => {
    await page.evaluate(() => {
      const g = window.__game;
      const s = structuredClone(g.get());
      for (const q of s.quests) q.slots = 4;
      g.set(s);
      g.go({ panel: 'tablon' });
    });
    await wait(800);
    await page.locator('.notes .note').first().click();
    await wait(800);
    for (const n of ['Telmo', 'Bruno', 'Casilda']) {
      await page.locator(`.questsheet .pick:has-text("${n}")`).click();
      await wait(150);
    }
    await page.locator('.fm').scrollIntoViewIfNeeded();
    await page.locator('.fm-card:has-text("Bruno")').click();
    await wait(400);
  },
  // La pausa: la nota de Fausto de la primera vez.
  'b1-pausa-nota': async (page) => {
    await pelea(page, 'bestia');
    await wait(9000);
  },
  // La pausa: el cartel, las dos líneas con sus huecos y Quiteria arrastrada a delante.
  'b2-pausa-arrastre': async (page) => {
    await pelea(page, 'bestia');
    await page.locator('.fhelp-note button:has-text("Entendido")').click();
    await wait(800);
    const quien = await heroeEnEscena(page, 'quiteria');
    const linea = await page.locator('.fila-chip.is-delante').boundingBox();
    await arrastra(page, quien, { x: linea.x + linea.width / 2, y: linea.y - 30 }, true);
    await wait(500);
  },
  // Soltada: su carta dice «→ Delante» (en verde) y Telmo marcado contra un enemigo.
  'b3-pausa-colocada': async (page) => {
    await pelea(page, 'reina');
    await page.locator('.fhelp-note button:has-text("Entendido")').click();
    await wait(800);
    const quien = await heroeEnEscena(page, 'quiteria');
    const linea = await page.locator('.fila-chip.is-delante').boundingBox();
    await arrastra(page, quien, { x: linea.x + linea.width / 2, y: linea.y - 30 });
    await wait(600);
  },
  // Tras «¡Listo!»: la pista de la cámara (la primera pelea).
  'c1-pista-camara': async (page) => {
    await pelea(page, 'reina');
    await page.locator('.fhelp-note button:has-text("Entendido")').click();
    await wait(300);
    await page.locator('.fpausa-listo').click();
    await wait(7000);
  },
  // Con zoom a mano: «×N · a mano» y «Cámara automática».
  'c2-camara-mano': async (page) => {
    await pelea(page, 'bestia');
    await page.locator('.fhelp-note button:has-text("Entendido")').click();
    await wait(300);
    await page.locator('.fpausa-listo').click();
    await wait(600);
    const st = await page.locator('.fight-stage').boundingBox();
    await page.mouse.move(st.x + st.width * 0.4, st.y + st.height * 0.7);
    for (let k = 0; k < 3; k++) {
      await page.mouse.wheel(0, -100);
      await wait(120);
    }
    await wait(1500);
  },
};

/** Un héroe en la escena (por id de la pelea): un punto sobre su cuerpo. */
async function heroeEnEscena(page, id) {
  const p = await page.evaluate((id) => {
    const e = window.__escena;
    const c = document.querySelector('.fight-canvas');
    const i = window.__combat.heroes().findIndex((u) => u.id === id);
    const b = e.visor.cajas.heroes[i];
    const r = c.getBoundingClientRect();
    return { x: r.left + (b.x / c.width) * r.width, y: r.top + ((b.feet - 8) / c.height) * r.height };
  }, id);
  return { boundingBox: async () => ({ x: p.x - 1, y: p.y - 1, width: 2, height: 2 }) };
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const [name, run] of Object.entries(CAPTURAS)) {
    if (only && !only.includes(name)) continue;
    for (const tam of tamanos) {
      const page = await abrir(browser, SIZES[tam]);
      try {
        await run(page);
        await page.screenshot({ path: `${here}${name}-${tam}.png` });
        console.log('ok', name, tam);
      } catch (e) {
        console.log('FALLO', name, tam, e.message);
        await page.screenshot({ path: `${here}${name}-${tam}-fallo.png` });
      }
      await page.close();
    }
  }
  await browser.close();
})();
