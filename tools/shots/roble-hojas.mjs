/**
 * Capturas de El Roble (la sala del árbol, con Beta), con el dato fingido: cada nivel, de día y de
 * noche, con los orbes que se pidan. Uso (con `npm run build` y `npx vite preview --port 4173`):
 *
 *   node tools/shots/roble-hojas.mjs <carpeta>
 *
 * Variables: `NIVELES` (0,1,2,3), `ORBES` (0,20,150), `HORAS` (dia,noche), `ANCHO`, `ALTO`, `ZOOM`,
 * `DX` y `DY` (lo que se corre la vista desde el centro de la casa), `LEJOS=1` (de lejos, con el
 * gremio), `CLASICO=1` (sin luz con ambiente), `NUEVO=1` (el orbe nuevo naciendo, en seis
 * momentos), `PASEO=<planta>,<x>` (el cronista, yendo a ver un orbe), `COLORES=1` (las tres paletas de orbes), `ESCALA` (`deviceScaleFactor`) y `PUERTO`.
 * Saca `n<nivel>-o<orbes>-<hora>.png`. Para ir deprisa, un proceso por nivel a la vez.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const env = process.env;
const out = process.argv[2] ?? 'shots';
const list = (v, d) => (v ?? d).split(',');
const levels = list(env.NIVELES, '0,1,2,3').map(Number);
const counts = list(env.ORBES, '0,20,150').map(Number);
const hours = list(env.HORAS, 'dia,noche');
const far = !!env.LEJOS;
const zoom = Number(env.ZOOM ?? (far ? 0.5 : 2));
const vp = {
  width: Number(env.ANCHO ?? (far ? 1700 : 1000)),
  height: Number(env.ALTO ?? (far ? 560 : 1080)),
};
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: env.CHROME ?? '/opt/pw-browsers/chromium',
  args: [
    '--headless=new',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
  headless: false,
});
const page = await browser.newPage({
  locale: 'es-ES',
  viewport: vp,
  deviceScaleFactor: Number(env.ESCALA ?? 1),
});
page.on('pageerror', (e) => console.log('PAGEERROR', e.stack));
page.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 400)));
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
    }),
  );
});
await page.goto(`http://localhost:${env.PUERTO ?? '4173'}/#debug`);
await page.waitForFunction(() => window.__scene?.layout, null, { timeout: 20000 });
await page.waitForTimeout(1200);
for (let i = 0; i < 4; i++) {
  const close = page.locator(
    'button:has-text("Entrar en la taberna"), button:has-text("Abrir la taberna"), button:has-text("Seguir"), button:has-text("Entendido"), button:has-text("Vale")',
  );
  if (await close.count())
    await close
      .first()
      .click()
      .catch(() => {});
  await page.waitForTimeout(300);
}
// El dato de El Roble, fingido: se cuela en lo que el juego le pasa a la escena.
await page.evaluate(() => {
  const g = window.__game;
  const s = structuredClone(g.get());
  s.tips = ['*'];
  s.event = null;
  delete s.tutorial;
  g.set(s);
  const sc = window.__scene;
  const set = sc.setModel.bind(sc);
  sc.setModel = (m) => {
    const r = window.__roble;
    if (!r) return set(m);
    // (El nivel que se ve es el de la sala.)
    const rooms = m.building.rooms.map((x) => (x.type === 'roble' ? { ...x, level: r.nivel } : x));
    set({ ...m, roble: r, building: { ...m.building, rooms } });
  };
});
if (env.CLASICO) await page.evaluate(() => (window.__scene.moodLight = false));
// Solo la escena, sin la interfaz por encima.
await page.addStyleTag({ content: 'body *:not(:has(canvas)):not(canvas){visibility:hidden}' });
const canvas = page.locator('canvas').first();
const shot = (name) => canvas.screenshot({ path: `${out}/${name}.png` });

const CLASSES = ['guerrero', 'picaro', 'mago', 'clerigo', 'explorador'];
async function show(nivel, total, nuevo, colors) {
  await page.evaluate(
    ([nivel, total, classes, nuevo, zoom, dx, dy, far, colors]) => {
      const sc = window.__scene;
      const orbes = classes.map((cls, i) => ({
        cls,
        n: Math.floor(total / 5) + (i < total % 5 ? 1 : 0),
      }));
      window.__roble = { nivel, orbes, cronista: nivel > 0, ayuda: nivel > 1 };
      if (nuevo) window.__roble.nuevo = nuevo;
      if (colors) sc.roble.palette(colors);
      sc.setModel(sc.model);
      sc.resize(sc.cssW, sc.cssH, zoom);
      const R = sc.layout.roble;
      if (far) sc.camera.centerOn(R.x + R.w + 150 - sc.camera.vw / 2, 300 - 190, false);
      else sc.camera.centerOn(R.x + R.w / 2 + dx, 300 - 205 + dy, false);
    },
    [nivel, total, CLASSES, nuevo, zoom, Number(env.DX ?? 0), Number(env.DY ?? 0), far, colors],
  );
  await page.waitForTimeout(700);
}

for (const hour of hours) {
  if (hour === 'noche') {
    await page.evaluate(() => window.__scene.nightfall(() => {}, 1, Infinity));
    await page.waitForTimeout(3000);
  }
  for (const n of levels)
    for (const o of counts) {
      if (env.COLORES) {
        for (const set of ['frutos', 'heraldica', 'lunas']) {
          await show(n, o, null, set);
          await shot(`color-${set}-n${n}-o${o}-${hour}`);
        }
        continue;
      }
      if (env.NUEVO) {
        await show(n, o, { cls: env.NUEVO_CLASE ?? 'mago', i: Number(env.NUEVO_I ?? 3) });
        await page.evaluate(() => {
          const sc = window.__scene;
          sc.roble.freeze(0);
          const p = sc.roble.newest();
          sc.camera.centerOn(p.x, p.y, false);
        });
        for (const [i, k] of [0.12, 0.28, 0.4, 0.5, 0.58, 0.75].entries()) {
          await page.evaluate((k) => window.__scene.roble.freeze(k), k);
          await page.waitForTimeout(350);
          await shot(`nace-${i + 1}-${hour}`);
        }
        continue;
      }
      await show(n, o);
      if (env.PASEO) {
        const [floor, x] = env.PASEO.split(',').map(Number);
        await page.evaluate(([floor, x]) => window.__scene.roble.life.visit(x, floor), [floor, x]);
        // (Adelantando el reloj de El Roble, que el paseo es largo.)
        for (let i = 0; i < 9; i++) {
          await page.evaluate(
            (s) => {
              for (let t = 0; t < s; t += 0.05) window.__scene.roble.update(0.05);
            },
            Number(env.CADA ?? 4),
          );
          await page.waitForTimeout(150);
          await shot(`paseo-${i}`);
        }
        continue;
      }
      await shot(`${far ? 'lejos-' : ''}n${n}-o${o}-${hour}`);
    }
}
await browser.close();
