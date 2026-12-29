/**
 * Lo que cuesta jugar con una partida dada en un móvil lento (procesador frenado): cuánto tarda
 * cada fotograma y en cuánto se abre cada pantalla. Uso (con `npx vite preview --port 4173`):
 *
 *   node tools/textos/esbuild.mjs tools/taberna-grande.ts grande grande.json 24
 *   PARTIDA=grande.json node tools/shots/rendimiento.mjs [freno] [puerto] [perfil.cpuprofile]
 *
 * `freno`: cuántas veces más lento va el procesador (6 por defecto; 1 = sin frenar). Con un
 * tercer argumento, deja además el perfil del procesador (se abre en las herramientas de Chrome).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const rate = Number(process.argv[2] ?? 6);
const port = process.argv[3] ?? '4173';
const profile = process.argv[4];
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({
  locale: 'es-ES',
  viewport: { width: 412, height: 860 },
  deviceScaleFactor: 1,
  hasTouch: true,
});
page.on('pageerror', (e) => console.log('PAGEERROR', e.stack));
await page.addInitScript(
  ([game, extra]) => {
    localStorage.setItem(
      'jarro:ajustes',
      JSON.stringify({
        music: 0,
        sfx: 0,
        ambient: 0,
        speed: 1,
        pace: 1,
        share: false,
        ...JSON.parse(extra),
      }),
    );
    localStorage.setItem('jarro:partida', game);
    window.__tasks = [];
    // Sin pintar de verdad: aquí la tarjeta gráfica es de mentira (la hace el procesador) y tapaba
    // lo que cuesta lo demás. Para medir la gráfica, ver `gpu.mjs`.
    const gl = WebGL2RenderingContext.prototype;
    gl.drawElements = gl.drawArrays = () => {};
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__tasks.push([e.startTime, e.duration]);
    }).observe({ entryTypes: ['longtask'] });
  },
  [readFileSync(process.env.PARTIDA, 'utf8'), process.env.AJUSTES ?? '{}'],
);
await page.goto(`http://localhost:${port}/#debug`);
await page.waitForFunction(() => window.__scene && window.__game, null, { timeout: 60000 });
await page.waitForTimeout(1500);
for (let i = 0; i < 4; i++) await page.keyboard.press('Escape');
await page.waitForTimeout(1500);

// Lo que tarda cada parte de un fotograma (solo el procesador), sin contar la tarjeta gráfica.
await page.evaluate(() => {
  const s = window.__scene;
  const m = (window.__m = {});
  const wrap = (o, k, name = k) => {
    const f = o[k].bind(o);
    o[k] = (...a) => {
      const t0 = performance.now();
      const r = f(...a);
      (m[name] ??= []).push(performance.now() - t0);
      return r;
    };
  };
  wrap(s, 'update');
  wrap(s, 'draw');
  wrap(s, 'setModel');
  wrap(s.crowd, 'update', 'crowd.update');
});
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate });
if (profile) {
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  await cdp.send('Profiler.start');
}
const sum = async (name) => {
  const r = await page.evaluate(() => {
    const o = {};
    for (const [k, v] of Object.entries(window.__m)) {
      v.sort((a, b) => a - b);
      o[k] = `${v[v.length >> 1]?.toFixed(1)} (máx ${v.at(-1)?.toFixed(0)}, ×${v.length})`;
      v.length = 0;
    }
    const t = window.__tasks.splice(0);
    o.largas = `${t.length}, máx ${Math.max(0, ...t.map((x) => x[1])).toFixed(0)}, suma ${t.reduce((a, x) => a + x[1], 0).toFixed(0)}`;
    return o;
  });
  console.log(name.padEnd(12), JSON.stringify(r));
};
await sum('(arranque)');
await page.waitForTimeout(5000);
await sum('quieto 5 s');

/** Toca algo y espera a que se haya pintado: del toque al segundo fotograma. */
const tap = (sel) =>
  page.evaluate(async (q) => {
    const el = [...document.querySelectorAll('button')].find(
      (b) => b.getAttribute('aria-label')?.startsWith(q) || b.textContent.trim().startsWith(q),
    );
    if (!el) return `no está ${q}`;
    const t0 = performance.now();
    el.click();
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
    return Math.round(performance.now() - t0);
  }, sel);
for (const name of ['Héroes', 'Tablón', 'Mapa', 'Gremio']) {
  await page.evaluate(() => window.__m && Object.values(window.__m).forEach((v) => (v.length = 0)));
  console.log(name, 'abrir:', await tap(name), 'ms');
  await page.waitForTimeout(2000);
  await sum(`  ${name} 2 s`);
  console.log(name, 'cerrar:', await tap(name), 'ms');
  await page.waitForTimeout(600);
}
if (profile) {
  const { profile: p } = await cdp.send('Profiler.stop');
  writeFileSync(profile, JSON.stringify(p));
}
if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO });
await browser.close();
