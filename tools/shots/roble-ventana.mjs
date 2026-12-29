/**
 * Capturas de la ventana de El Roble (con Beta), en escritorio y móvil: investigando con cola, sin
 * cronista (con su historia en el tablón), en ruinas (solo mirar), desde la ficha de un héroe y la
 * vuelta a ella. De paso comprueba los toques. Uso (con `npm run build` y
 * `npx vite preview --port 4173` en marcha):
 *
 *   node tools/shots/roble-ventana.mjs <carpeta> [pc,movil,tumbado]
 *
 * `PUERTO`; `ESTILO=madera` para el estilo de madera; `IDIOMA=en`.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'shots';
const port = process.env.PUERTO ?? '4173';
const idioma = process.env.IDIOMA ?? 'es';
const TALLAS = { pc: [1280, 760], movil: [390, 844], tumbado: [844, 390] };
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium',
  args: [
    '--headless=new',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
  headless: false,
});

async function saca(talla) {
  const [width, height] = TALLAS[talla];
  const page = await browser.newPage({
    locale: idioma === 'en' ? 'en-US' : 'es-ES',
    viewport: { width, height },
    deviceScaleFactor: 2,
  });
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => console.log('PAGEERROR', talla, e.stack));
  await page.addInitScript(
    ([estilo, lang]) =>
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
          ...(estilo ? { style: estilo } : {}),
          ...(lang === 'en' ? { lang } : {}),
        }),
      ),
    [process.env.ESTILO ?? '', idioma],
  );
  await page.goto(`http://localhost:${port}/#debug`);
  await page.waitForFunction(() => window.__game && window.__scene, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  for (let i = 0; i < 4; i++) {
    const b = page.locator(
      'button:has-text("Entrar en la taberna"), button:has-text("Abrir la taberna"), button:has-text("Seguir"), button:has-text("Entendido"), button:has-text("Vale"), .day-letter .btn-gold, button:has-text("Enter the tavern"), button:text-is("Open")',
    );
    if (await b.count())
      await b
        .first()
        .click()
        .catch(() => {});
    await page.waitForTimeout(400);
  }
  const foto = (n) => page.screenshot({ path: `${out}/${talla}-${n}.png` });
  /** El Roble a ese nivel, con o sin cronista, y la cola que se diga. */
  const pon = (nivel, cronista, cola = []) =>
    page.evaluate(
      ([nivel, cronista, cola]) => {
        const g = window.__game;
        window.__inicio ??= structuredClone(g.get());
        const s = structuredClone(window.__inicio);
        s.tips = ['*'];
        s.event = null;
        delete s.tutorial;
        s.mode = 'libre';
        s.gold = 3840;
        s.mats = { ...s.mats, hierbas: 6, cristal: 1 };
        g.set(s);
        g.dispatch({ type: 'ponRoble' });
        const t = structuredClone(g.get());
        t.building.rooms.find((r) => r.type === 'roble').level = nivel;
        const lvls = [9, 6, 15, 5, 5];
        t.heroes.forEach((h, i) => (h.lvl = lvls[i % 5]));
        t.arbol = {
          investigado: { guerrero: ['provocar', 'tajo'], mago: ['rayo', 'parpadeo', 'escarcha'] },
          pergaminos: [],
          alcanzado: { guerrero: 10, picaro: 6, mago: 15, clerigo: 5, explorador: 3 },
        };
        t.roble = { cola: [], hecho: 0, at: 0 };
        if (cronista) t.roble.cronista = { name: 'Fray Ovidio', sex: 'm', seed: 'f', skill: 6 };
        g.set(t);
        for (const id of cola) g.dispatch({ type: 'robleInvestiga', id });
        if (cola.length) g.set({ ...g.get(), roble: { ...g.get().roble, hecho: 0.4 } });
      },
      [nivel, cronista, cola],
    );
  const toca = async (sala = true) => {
    await page.evaluate(() => {
      const id = window.__game.get().building.rooms.find((r) => r.type === 'roble').id;
      window.__scene.focus(id);
    });
    // La cámara llega despacio (WebGL por software): se toca hasta que abre.
    for (let i = 0; i < 8; i++) {
      await page.waitForTimeout(700);
      if (await page.locator(sala ? '.rob' : '.room-card').count()) break;
      await clic();
    }
    await page.waitForSelector(sala ? '.rob' : '.room-card');
    await page.waitForTimeout(350);
  };
  const clic = async () => {
    const p = await page.evaluate(() => {
      const sc = window.__scene;
      const r = sc.roomRect(window.__game.get().building.rooms.find((r) => r.type === 'roble').id);
      const q = sc.screenOf(r.x + r.w / 2, r.y + r.h / 2);
      const c = document.querySelector('canvas').getBoundingClientRect();
      return { x: c.left + q.x, y: c.top + q.y };
    });
    await page.mouse.click(p.x, p.y);
  };
  const nodo = async (nombre) => {
    await page.locator('.rob-n', { hasText: nombre }).first().click();
    await page.waitForTimeout(250);
  };
  const cierra = () => page.locator('.rob [data-tut="cerrar"]').click();
  try {
    // 1. Investigando, con cola: tal como se abre desde la escena, y un nodo elegido.
    await pon(1, true, ['muro', 'golpe_bajo', 'escudazo']);
    await toca();
    await foto('1-investigando');
    if (idioma === 'es') {
      if (await page.locator('.rob-mas').count()) {
        await page.locator('.rob-mas').click();
        await page.waitForTimeout(200);
        await foto('2-cola');
        await page.locator('.rob-mas').click();
      }
      await page.locator('.rob-clases button').nth(0).click();
      if (await page.locator('.rob-tab').count()) await page.locator('.rob-tab').nth(1).click();
      await nodo('Romper');
      await foto('3-nodo');
      const antes = await page.evaluate(() => window.__game.get().roble.cola.length);
      await page.locator('.rob .hab-b-oro').last().click();
      const luego = await page.evaluate(() => window.__game.get().roble.cola.length);
      if (luego !== antes + 1) console.log('NO se ha puesto en espera', talla, antes, luego);
      await cierra();
      // 2. Sin cronista, con la historia en el tablón.
      await pon(1, false);
      await page.evaluate(() => {
        const s = structuredClone(window.__game.get());
        const q = structuredClone(s.quests[0]);
        q.id = 'qcron';
        q.title = 'La mula de fray Ovidio';
        q.chain = { id: 'cronista', step: 0 };
        s.quests.push(q);
        s.chains = [{ id: 'cronista', step: 0, status: 'activa', twists: 0 }];
        window.__game.set(s);
      });
      await toca();
      await page.locator('.rob-clases button').nth(0).click();
      await nodo('Muro');
      await foto('4-sin-cronista');
      await page.locator('.rob-aviso button').click();
      await page.waitForTimeout(400);
      if (await page.locator('.rob').count()) console.log('NO va al tablón', talla);
      await foto('5-al-encargo');
      for (let i = 0; i < 2; i++) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
      }
      // 3. En ruinas: la tarjeta de la sala y la ventana solo para mirar.
      await pon(0, false);
      await toca(false);
      await foto('6-tarjeta');
      await page.locator('.room-card-acts .btn').first().click();
      await page.waitForSelector('.rob');
      await page.waitForTimeout(300);
      await foto('7-ruinas');
      await cierra();
      // 4. Desde la ficha: «Habilidades» › «Ver el árbol», y la vuelta a la misma ranura.
      await pon(1, true, ['muro']);
      await page.locator('[data-tut="tab-heroes"]').click();
      await page.waitForTimeout(400);
      const n = await page.evaluate(() => window.__game.get().heroes[0].name.split(' ')[0]);
      await page.locator('.panel button', { hasText: n }).first().click();
      await page.locator('.herokit-linea').click();
      await page.locator('.hab-ran').nth(2).click();
      await page.locator('.hab-b-arb').click();
      await page.waitForSelector('.rob');
      await page.waitForTimeout(300);
      await foto('8-desde-la-ficha');
      await page.locator('.rob .hab-atras').click();
      await page.waitForSelector('.herocard .hab');
      const ran = await page.locator('.hab-ran').nth(2).getAttribute('aria-pressed');
      if (ran !== 'true') console.log('NO vuelve a su ranura', talla);
      await foto('9-vuelta');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      // 5. A nivel 3 y con mucho investigado; y la savia, al acabar una con la ventana abierta.
      await pon(3, true, ['silencio']);
      await page.evaluate(() => {
        const s = structuredClone(window.__game.get());
        s.arbol.alcanzado.clerigo = 12;
        s.arbol.investigado.clerigo = ['castigo', 'liberar', 'lanza_luz', 'atadura', 'egida'];
        s.roble.cola = [{ id: 'mejora_castigo', at: 0, need: 2, gold: 0, mats: {} }];
        window.__game.set(s);
      });
      await toca();
      await page.locator('.rob-clases button').nth(3).click();
      if (await page.locator('.rob-tab').count()) await page.locator('.rob-tab').nth(1).click();
      const arriba = () =>
        page.evaluate(() =>
          document.querySelectorAll('.hab-arb').forEach((a) => (a.scrollTop = 0)),
        );
      await arriba();
      await foto('10-avanzada');
      await page.evaluate(() => {
        const s = structuredClone(window.__game.get());
        s.arbol.investigado.clerigo.push('mejora_castigo');
        s.roble.cola = [];
        window.__game.set(s);
      });
      await page.waitForTimeout(500);
      if (!(await page.locator('.is-sube, .is-nace').count()))
        console.log('NO sube la savia', talla);
      await foto('11-savia');
    }
  } catch (e) {
    console.log('NO', talla, e.message.split('\n')[0]);
    await foto('error');
  }
  await page.close();
}
await Promise.all((process.argv[3] ?? 'pc,movil,tumbado').split(',').map(saca));
await browser.close();
