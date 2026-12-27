/**
 * Fondos de la página, sacados de la escena de verdad (con `npx vite --port 4174` en marcha):
 * `node tools/palomar/captura.mjs <carpeta> [tomas]`. Cada toma sale a un píxel por píxel del juego.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

// Playwright está instalado fuera del proyecto: solo lo encuentra `require`.
const { chromium } = createRequire(import.meta.url)('playwright');

// Un píxel del lienzo es uno del juego; en pantalla, `Z`. `ALTO=1`: la torre entera, con su taberna.
const Z = process.env.ALTO ? 1 : 4;
const [W, H] = process.env.ALTO ? [300, 1170] : [480, 300];
/** `PARTIDA=<json>`: con esa partida en vez de la del primer día. */
const PARTIDA = process.env.PARTIDA ? readFileSync(process.env.PARTIDA, 'utf8') : '';
const [out, solo] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

/** La torre, detrás de una escalera; `lejos`, cerrada. */
const asoma = (nivel, lejos = false) => ({ sitio: 'asoma', nivel, lejos, col: 0, recto: true });
/** `cx`, `cy`: el centro de la vista en el mundo. */
const TOMAS = {
  t0: asoma(0),
  t1: asoma(1),
  t2: asoma(2),
  t3: asoma(3),
  l0: asoma(0, true),
  l1: asoma(1, true),
  l2: asoma(2, true),
  l3: asoma(3, true),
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
  await p.evaluate((raw) => {
    window.__inicio = structuredClone(raw ? window.__parseSave(raw) : window.__game.get());
  }, PARTIDA);
  // Que la partida entre del todo antes de la primera toma.
  await p.evaluate(async () => {
    const s = structuredClone(window.__inicio);
    Object.assign(s, { tips: ['*'], event: null, mode: 'libre' });
    delete s.tutorial;
    window.__scene.key = '';
    window.__game.set(s);
    // (Con otro día sale la tarjeta del amanecer, que para la escena.)
    for (let i = 0; i < 12; i++) {
      await new Promise((r) => setTimeout(r, 250));
      const b = [...document.querySelectorAll('button')].find((x) =>
        /^(Saltar|Abrir la taberna)$/.test(x.getAttribute('aria-label') ?? x.textContent.trim()),
      );
      b?.click();
    }
  });
  await p.waitForTimeout(1500);
  const lista = Object.entries(TOMAS).filter(([n]) => !solo || solo.split(',').includes(n));
  for (const noche of [false, true]) {
    if (noche) {
      await p.evaluate(() => window.__scene.nightfall(() => {}, 1, Infinity));
      await p.waitForTimeout(3000);
    }
    for (const [n, t] of lista) {
      const en = await p.evaluate(
        async ([t, Z, ESPERA, ESC, noche]) => {
          const g = window.__game;
          const sc = window.__scene;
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
          t.noche = noche;
          if (t.sitio === 'asoma') {
            // Primero la taberna sola: hay que saber por dónde van sus tejados.
            window.__palomar = { ...t, sitio: '' };
            sc.key = '';
            g.set(structuredClone(s));
            const salas = s.building.rooms.length;
            for (let i = 0; i < 40 && sc.layout.b.rooms.length !== salas; i++)
              await new Promise((r) => setTimeout(r, 100));
            const F = window.__roofRuns(sc.layout).filter((o) => o.x0 < 1082);
            // Detrás de una escalera (`ESC`; si no, la más alta), media sala por encima de su tejado.
            const E = sc.layout.stairs.filter((o) => o.at <= 7);
            const sube = (o) =>
              Math.max(...s.building.stairs.filter((q) => q.at === o.at).map((q) => q.floor));
            const e = E.find((o) => o.at === ESC) ?? E.sort((p, q) => sube(q) - sube(p))[0];
            t.x = e.x + 20;
            const cumbre = (o) => o.base - o.h;
            const suyo = Math.min(
              ...F.filter((o) => o.x1 > t.x - 84 && o.x0 < t.x + 84).map(cumbre),
            );
            t.y = Math.min(suyo, Math.min(...F.map(cumbre)) + 80) - window.__levanta;
            t.fuste = 300 - t.y;
            t.cx = t.x;
            // El ojo, a media torre (`OJO` en `diorama.ts`).
            t.cy = t.y + [-150, -150, -190, -245][t.nivel] + 30;
          }
          window.__palomar = t;
          window.__scene.key = '';
          g.set(s);
          await new Promise((r) => setTimeout(r, 900));
          document.querySelector('button[aria-label="Abrir la taberna"]')?.click();
          await new Promise((r) => setTimeout(r, 500));
          sc.camera.world.y0 = -1600;
          sc.camera.world.x0 = -900;
          sc.camera.world.x1 = 9000;
          sc.resize(sc.cssW, sc.cssH, Z);
          sc.camera.centerOn(t.cx, t.cy, false);
          sc.weatherMode = 'clear';
          sc.outside = !!t.lejos;
          if (t.lejos) sc.minZoom = () => Z;
          else delete sc.minZoom;
          // (Que se apaguen las chispas y el polvo de la obra.)
          await new Promise((r) => setTimeout(r, ESPERA));
          const c = document.querySelector('.scene-canvas');
          return {
            w: c.width,
            h: c.height,
            r: c.getBoundingClientRect().toJSON(),
            cam: { px: sc.camera.px, py: sc.camera.py, vw: sc.camera.vw, vh: sc.camera.vh },
            en: window.__palomarEn,
            torre: [t.x, t.y],
            niveles: g
              .get()
              .building.rooms.map((r) => r.type + r.level)
              .join(' '),
            oro: g.get().gold,
            title: !!document.querySelector('.title'),
          };
        },
        [t, Z, noche ? 1500 : 2500, +(process.env.ESC ?? -1), noche],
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
