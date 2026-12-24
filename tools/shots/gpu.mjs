/**
 * Lo que cuesta pintar la escena en la tarjeta gráfica (aquí, de mentira: sirve para comparar) y si
 * la rejilla de focos da la misma imagen que mirar todos los focos. Uso:
 *
 *   node tools/shots/gpu.mjs <puerto> <partida.json | nueva>…
 *
 * Con `FOTO=<archivo.png>` deja además una captura.
 */
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const port = process.argv[2] ?? '4173';
const files = process.argv.slice(3);
for (const f of files) {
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
  page.on('pageerror', (e) => console.log('ERR', e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()))
      console.log('CON', m.text().slice(0, 600));
  });
  await page.addInitScript(
    (g) => {
      localStorage.setItem(
        'jarro:ajustes',
        JSON.stringify({ music: 0, sfx: 0, ambient: 0, share: false }),
      );
      if (g) localStorage.setItem('jarro:partida', g);
    },
    f === 'nueva' ? null : readFileSync(f, 'utf8'),
  );
  await page.goto(`http://localhost:${port}/#debug`);
  await page.waitForFunction(() => window.__scene?.layout, null, { timeout: 60000 });
  await page.waitForTimeout(2000);
  const r = await page.evaluate(async () => {
    const s = window.__scene,
      out = [];
    s.stop();
    const gl = s.renderer.getContext();
    const px = new Uint8Array(4);
    const S = s.shared,
      G = S.uGrid?.grid;
    const now = performance.now.bind(performance);
    const cmp = () => {
      // misma imagen con la rejilla y mirando todos los focos
      if (!G) return '';
      const W = s.canvasW,
        H = s.canvasH;
      const fz = now();
      performance.now = () => fz;
      const shot = () => {
        s.draw();
        const b = new Uint8Array(W * H * 4);
        gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b);
        return b;
      };
      s.draw();
      const a = shot(),
        a2 = shot();
      const n = G.last.length / 4;
      const build = G.build;
      const keep = [G.cells.slice(), G.list.slice(), S.uGridAt.value.clone()];
      G.build = () => false;
      for (let i = 0; i < G.cells.length; i += 4) G.cells.set([0, 0, n & 255, n >> 8], i);
      for (let i = 0; i < n; i++) G.list[i] = i;
      S.uGridAt.value.set(-1e5, -1e5, 1e4, 1e4);
      S.uGrid.value.needsUpdate = S.uGridList.value.needsUpdate = true;
      const b = shot();
      G.build = build;
      G.cells.set(keep[0]);
      G.list.set(keep[1]);
      S.uGridAt.value.copy(keep[2]);
      S.uGrid.value.needsUpdate = S.uGridList.value.needsUpdate = true;
      performance.now = now;
      const d = (p, q) => {
        let c = 0;
        for (let i = 0; i < p.length; i += 4)
          if (p[i] !== q[i] || p[i + 1] !== q[i + 1] || p[i + 2] !== q[i + 2]) c++;
        return c;
      };
      let lit = 0;
      for (let i = 0; i < a.length; i += 4) if (a[i] + a[i + 1] + a[i + 2] > 30) lit++;
      return ` | distintos: ${d(a, b)} (control ${d(a, a2)}) de ${W * H}, encendidos ${lit}`;
    };
    const one = (tod, c = true) => {
      s.setTime(tod);
      s.clockTod = tod;
      const a = [],
        j = [];
      for (let i = 0; i < 4; i++) {
        const t0 = now();
        s.update(0.016);
        s.draw();
        const t1 = now();
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        a.push(now() - t0);
        j.push(t1 - t0);
      }
      a.sort((x, y) => x - y);
      j.sort((x, y) => x - y);
      return (
        `${a[1].toFixed(0)}ms (js ${j[1].toFixed(0)}) focos=${G ? G.last.length / 4 : S.uLightCount.value} llamadas=${s.perfStats().calls} ${s.canvasW}x${s.canvasH}` +
        (c ? cmp() : '')
      );
    };
    out.push('actores ' + s.crowd.actors.size);
    out.push('mitad día   ' + one(0.4));
    out.push('mitad noche ' + one(0.95));
    s.fewLights = true;
    out.push('noche pocas ' + one(0.95));
    s.fewLights = false;
    s.moodLight = false;
    s.zoomTo(3);
    s.stepZoomAnim(now() + 1e4);
    s.camera.update(1);
    out.push('clásica z3  ' + one(0.4));
    s.moodLight = true;
    s.focus('patio');
    for (let i = 0; i < 60; i++) s.camera.update(0.1);
    out.push('patio z3 noche ' + one(0.95));
    return out;
  });
  console.log('== ' + f + '\n' + r.join('\n'));
  if (process.env.FOTO) {
    await page.evaluate(() => window.__scene.start());
    await page.waitForTimeout(700);
    await page.screenshot({ path: process.env.FOTO });
  }
  await browser.close();
}
