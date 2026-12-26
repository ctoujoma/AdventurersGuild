/**
 * Fondos de la página, sacados de la escena de verdad (con `npx vite --port 4174` en marcha):
 * `node tools/palomar/captura.mjs <carpeta> [tomas]`. Cada toma sale a un píxel por píxel del juego.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

// Playwright está instalado fuera del proyecto: solo lo encuentra `require`.
const { chromium } = createRequire(import.meta.url)('playwright');

// `ALTO=1`: para la casa de postas entera (más alta).
const Z = process.env.ALTO ? 3 : 4;
const [W, H] = process.env.ALTO ? [560, 500] : [480, 300];
const [out, solo] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

/** `cx`, `cy`: el centro de la vista en el mundo. */
const TOMAS = {
  t0: { sitio: 'torre', nivel: 0, col: 0, cx: 215, cy: 92 },
  t1: { sitio: 'torre', nivel: 1, col: 0, cx: 215, cy: 92 },
  t2: { sitio: 'torre', nivel: 2, col: 0, cx: 215, cy: 92 },
  t3: { sitio: 'torre', nivel: 3, col: 0, cx: 215, cy: 92 },
  // De cerca, planta a planta (sin `ALTO`).
  nidos: { sitio: 'torre', nivel: 1, col: 0, cx: 140, cy: 45 },
  posta: { sitio: 'torre', nivel: 1, col: 0, cx: 140, cy: 151 },
  retos: { sitio: 'torre', nivel: 1, col: 0, cx: 140, cy: 257 },
  muelle: { sitio: 'torre', nivel: 1, col: 0, cx: 330, cy: 257 },
  base: { sitio: '', nivel: 2, col: 1, cx: 262, cy: 40 },
  n0: { sitio: 'tejado', nivel: 0, col: 1, cx: 262, cy: 40 },
  n1: { sitio: 'tejado', nivel: 1, col: 1, cx: 262, cy: 40 },
  n2: { sitio: 'tejado', nivel: 2, col: 1, cx: 262, cy: 40 },
  n3: { sitio: 'tejado', nivel: 3, col: 1, cx: 262, cy: 40 },
  sala: { sitio: 'sala', nivel: 2, col: 1, cx: 262, cy: 110 },
  torreon: { sitio: 'torreon', nivel: 2, col: 1, cx: 520, cy: 170 },
};

(async () => {
  const b = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const vp = { width: 1200 + W * Z, height: 200 + H * Z };
  const p = await b.newPage({ locale: 'es-ES', viewport: vp, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.addInitScript(() =>
    localStorage.setItem(
      'jarro:ajustes',
      JSON.stringify({ music: 0, sfx: 0, ambient: 0, speed: 1, pace: 1, tester: true, beta: true }),
    ),
  );
  await p.goto('http://localhost:4174/tools/palomar/juego.html#debug');
  await p.waitForFunction(() => window.__game && window.__scene?.layout, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  for (let i = 0; i < 3; i++) {
    const c = p.locator(
      'button[aria-label="Abrir la taberna"], button:has-text("Abrir la taberna"), button:has-text("Seguir"), button:has-text("Vale")',
    );
    if (await c.count())
      await c
        .first()
        .click()
        .catch(() => {});
    await p.waitForTimeout(300);
  }
  await p.evaluate(() => (window.__inicio = structuredClone(window.__game.get())));
  const lista = Object.entries(TOMAS).filter(([n]) => !solo || solo.split(',').includes(n));
  for (const noche of [false, true]) {
    if (noche) {
      await p.evaluate(() => window.__scene.nightfall(() => {}, 1, Infinity));
      await p.waitForTimeout(3000);
    }
    for (const [n, t] of lista) {
      const en = await p.evaluate(
        async ([t, Z, ESPERA]) => {
          const g = window.__game;
          const s = structuredClone(window.__inicio);
          Object.assign(s, { tips: ['*'], event: null, mode: 'libre', gold: 9999 });
          delete s.tutorial;
          for (const r of s.building.rooms)
            if (r.type !== 'roble' && r.type !== 'torre') r.level = Math.max(r.level, 2);
          if (t.sitio === 'sala') {
            const cap = s.building.rooms.find((r) => r.type === 'dormitorio');
            cap.w = 1;
            s.building.rooms.push({
              id: 'pal',
              type: 'palomar',
              col: 2,
              floor: 1,
              w: 1,
              h: 1,
              level: 1,
              spent: 0,
            });
          }
          if (t.sitio === 'torre') {
            // El edificio propio, a la izquierda: la taberna se corre tres huecos.
            const b = s.building;
            for (const r of b.rooms) if (r.type !== 'roble') r.col += 3;
            for (const e of b.stairs) e.at += 3;
            b.dug = b.dug.map((k) =>
              k
                .split(',')
                .map((v, i) => (i ? v : +v + 3))
                .join(','),
            );
            b.cols = 7;
            ['palRetos', 'palPosta', 'palNidos'].forEach((type, floor) =>
              b.rooms.push({ id: type, type, col: 0, floor, w: 2, h: 1, level: t.nivel, spent: 0 }),
            );
          }
          window.__palomar = t;
          window.__scene.key = '';
          g.set(s);
          await new Promise((r) => setTimeout(r, 900));
          document.querySelector('button[aria-label="Abrir la taberna"]')?.click();
          await new Promise((r) => setTimeout(r, 500));
          const sc = window.__scene;
          sc.resize(sc.cssW, sc.cssH, Z);
          sc.camera.centerOn(t.cx, t.cy, false);
          // (Que se apaguen las chispas y el polvo de la obra.)
          await new Promise((r) => setTimeout(r, ESPERA));
          const c = document.querySelector('.scene-canvas');
          return {
            w: c.width,
            h: c.height,
            r: c.getBoundingClientRect().toJSON(),
            cam: { px: sc.camera.px, py: sc.camera.py, vw: sc.camera.vw, vh: sc.camera.vh },
            en: window.__palomarEn,
            niveles: g
              .get()
              .building.rooms.map((r) => r.type + r.level)
              .join(' '),
            oro: g.get().gold,
            title: !!document.querySelector('.title'),
          };
        },
        [t, Z, W, H, noche ? 1500 : 5000],
      );
      // El lienzo, tal cual: un píxel suyo es uno del juego.
      const url = await p.evaluate(
        () =>
          new Promise((ok) => {
            const sc = window.__scene;
            requestAnimationFrame(() => {
              sc.render?.();
              ok(document.querySelector('.scene-canvas').toDataURL('image/png'));
            });
          }),
      );
      if (process.env.VER) await p.screenshot({ path: `${out}/ver.png`, scale: 'css' });
      const f = `${n}-${noche ? 'noche' : 'dia'}`;
      writeFileSync(`${out}/${f}.png`, Buffer.from(url.split(',')[1], 'base64'));
      writeFileSync(`${out}/${f}.json`, JSON.stringify(en));
      console.log(f, JSON.stringify(en));
    }
  }
  await b.close();
})();
