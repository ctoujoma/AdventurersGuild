/**
 * Capturas de El Roble (la sala del árbol, con Beta): la partida del principio, sin anexo, con El
 * Roble en ruinas en su solar; y la casa a todo lo ancho, con el anexo y el patio, con El Roble a
 * nivel 0, 1, 2 y 3. Uso (con `npm run build` y `npx vite preview --port 4173`
 * en marcha):
 *
 *   node tools/shots/roble.mjs <carpeta>
 *
 * `SOLARES` (3, 4 o 5; 4 por defecto): los del anexo, con el resto sin comprar.
 * `CX`: centra la cámara a tantos píxeles de El Roble (`CX=-300`, su lado del anexo).
 * `ANCHO`, `ALTO`, `ZOOM` y `PUERTO` como en `anexo.mjs` (con `ANCHO=3000` se ve todo); `NIVELES`
 * (por defecto `i,0,1,2,3`; `i` es el inicio) y `NOCHE=1` para sacar también la noche. Saca
 * `roble-<inicio|n0..n3>-<dia|noche>.png`.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'shots';
const port = process.env.PUERTO ?? '4173';
const zoom = Number(process.env.ZOOM ?? 0.55);
const vp = { width: Number(process.env.ANCHO ?? 1600), height: Number(process.env.ALTO ?? 760) };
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
const page = await browser.newPage({ locale: 'es-ES', viewport: vp, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('PAGEERROR', e.stack));
await page.addInitScript(() => {
  localStorage.setItem(
    'jarro:ajustes',
    JSON.stringify({ music: 0, sfx: 0, ambient: 0, speed: 1, pace: 1, tester: true, beta: true }),
  );
});
page.on('console', (m) => m.text().startsWith('NO ') && console.log(m.text()));
await page.goto(`http://localhost:${port}/#debug`);
await page.waitForTimeout(4500);
for (let i = 0; i < 4; i++) {
  const close = page.locator(
    'button:has-text("Entrar en la taberna"), button:has-text("Abrir la taberna"), button:has-text("Seguir"), button:has-text("Entendido"), button:has-text("Vale")',
  );
  if (await close.count())
    await close
      .first()
      .click()
      .catch(() => {});
  await page.waitForTimeout(500);
}

/** `nivel` null: la partida del principio; si no, con el anexo y El Roble a ese nivel. */
async function prepare(nivel) {
  const ok = await page.evaluate(
    ([nivel, solares]) => {
      const g = window.__game;
      window.__inicio ??= structuredClone(g.get());
      const s = structuredClone(window.__inicio);
      s.tips = ['*'];
      s.event = null;
      delete s.tutorial;
      const go = (a) => {
        const n = g.get();
        g.dispatch(a);
        if (g.get() === n) console.log('NO', JSON.stringify(a));
      };
      g.set(s);
      if (!g.get().building.rooms.some((r) => r.type === 'roble')) go({ type: 'ponRoble' });
      if (nivel === null) return g.get().building.rooms.some((r) => r.type === 'roble');
      const t = structuredClone(g.get());
      t.mode = 'libre';
      t.gold = 99999;
      t.rep = 100000; // rango de oro: El Roble a nivel 3
      g.set(t);
      const w = (a) => go({ type: 'works', steps: [a] });
      while (g.get().building.cols < 7) w({ type: 'buyPlot' });
      w({ type: 'buyWing' });
      while (g.get().building.wing < solares) w({ type: 'buyPlot' });
      for (const col of [4, 5, 6]) w({ type: 'build', room: 'despensa', col, floor: 0 });
      w({ type: 'build', room: 'armas', col: 10, floor: 0 });
      w({ type: 'build', room: 'tiro', col: 11, floor: 0 });
      const id = g.get().building.rooms.find((r) => r.type === 'roble').id;
      for (let i = 0; i < nivel; i++) w({ type: 'upgradeRoom', id });
      const u = structuredClone(g.get());
      for (const r of u.building.rooms) delete r.works;
      g.set(u);
      return u.building.rooms.find((r) => r.type === 'roble').level === nivel;
    },
    [nivel, Number(process.env.SOLARES ?? 4)],
  );
  if (!ok) console.log('NO nivel', nivel);
  await page.waitForTimeout(1500);
  await page
    .evaluate(
      ([zoom, cx]) => {
        const sc = window.__scene;
        sc.resize(sc.cssW, sc.cssH, zoom);
        const L = sc.layout;
        sc.camera.centerOn(cx ? L.roble.x + cx : (L.left + L.far) / 2, 300 - 140, false);
        return JSON.stringify({
          right: L.right,
          x1: L.x1,
          rb: L.roble,
          pasos: L.pasos.map((p) => `${p.tipo} ${p.rect.x}+${p.rect.w}`),
          n: sc.model.building.rooms.length,
          cam: [sc.camera.x, sc.camera.zoom],
          vw: sc.cssW,
        });
      },
      [zoom, Number(process.env.CX ?? 0)],
    )
    .then((x) => console.log('L', x));
  await page.waitForTimeout(900);
}

for (const night of process.env.NOCHE ? [false, true] : [false]) {
  if (night) {
    await page.evaluate(() => window.__scene.nightfall(() => {}, 1, Infinity));
    await page.waitForTimeout(3000);
  }
  for (const nivel of (process.env.NIVELES ?? 'i,0,1,2,3')
    .split(',')
    .map((x) => (x === 'i' ? null : Number(x)))) {
    await prepare(nivel);
    const name = nivel === null ? 'inicio' : `n${nivel}`;
    await page.screenshot({ path: `${out}/roble-${name}-${night ? 'noche' : 'dia'}.png` });
  }
}
await browser.close();
