/**
 * Las capturas de la maqueta (antes, `npx vite build -c tools/interfaz-asedio/vite.config.ts`):
 * `node tools/interfaz-asedio/fotos.mjs <carpeta> <plano|ataque|hoy> [ancho] [alto] [escala]`.
 * La escena es la del juego; los mandos nuevos (alarma, sacos, puertas y respiro) van puestos encima, de mentira.
 */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// (Con `require`: así sale el Playwright de la máquina.)
const { chromium } = createRequire(import.meta.url)('playwright');

const [out = 'fotos', que = 'ataque', w = '1280', h = '760', k = '1'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({
  locale: 'es-ES',
  viewport: { width: +w, height: +h },
  deviceScaleFactor: +k,
});
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
const pag = que === 'hoy' ? 'dist/interfaz-asalto/index.html' : 'dist/interfaz-asedio/index.html';
await page.goto('file://' + resolve(pag));
await page.waitForFunction(() => window.__scene && window.__game, null, { timeout: 60000 });
await page.waitForTimeout(1500);
const foto = (n) => page.screenshot({ path: `${out}/${que}-${w}-${n}.png` });
await page.addStyleTag({
  content: `
  .mk{position:fixed;z-index:60;font-family:'Pixelify Sans',monospace;color:#f4e3c1;pointer-events:none}
  .mk-niebla{background:radial-gradient(#15101fcc,#0b0812f2);display:grid;place-items:center;font-size:34px;color:#8b7a9c}
  .mk-chapa{background:#1a1220f0;border:2px solid #7a5a3a;padding:5px 9px;font-size:14px;line-height:1.25;white-space:nowrap}
  .mk-chapa b{color:#feae34;font-weight:700}.mk-chapa i{font-style:normal;color:#b8a58a}
  .mk-ops{display:flex;gap:8px}.mk-ops>div{background:#2a1c18f5;border:2px solid #a5723f;padding:8px 12px;font-size:15px;text-align:center;line-height:1.2}
  .mk-ops b{display:block;font-size:17px;color:#feae34}
  .mk-alarma{display:inline-flex;gap:4px;align-items:center;margin-left:14px;font-family:'Pixelify Sans';font-size:15px;color:#f4e3c1}
  .mk-alarma s{width:14px;height:12px;background:#3a2a3a;border:1px solid #0008;text-decoration:none}.mk-alarma s.on{background:#e8643c}
  `,
});
if (que === 'plano')
  await page.addStyleTag({
    content:
      '#app *:not(:has(canvas)):not(canvas){visibility:hidden!important} #app header, #app header *{visibility:hidden!important}',
  });
await page.evaluate(() => window.__game.asalto(null));
await page.waitForFunction(() => window.__scene.liveRaid, null, { timeout: 60000 });

if (que === 'hoy') {
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(3500);
    await foto(i);
  }
} else {
  await page.waitForFunction(() => window.__toma.t > 9, null, { timeout: 60000 });
  if (que === 'plano') {
    await page.evaluate(() => {
      const s = window.__scene;
      s.raidFollow = false;
      s.zoomTo(1);
    });
    await page.waitForTimeout(1500);
    const salas = await page.evaluate(() =>
      Object.fromEntries(
        ['literas', 'armas', 'entrada', 'comedor', 'cocina', 'ruina', 'almacen', 'botin'].map(
          (id) => {
            const r = window.__scene.roomOnScreen(id);
            return [
              id,
              [r.x / innerWidth, r.y / innerHeight, r.w / innerWidth, r.h / innerHeight].map(
                (v) => Math.round(v * 1000) / 10,
              ),
            ];
          },
        ),
      ),
    );
    writeFileSync(`${out}/plano.json`, JSON.stringify(salas));
    await foto('base');
  } else {
    await page.evaluate(() => {
      const t = window.__toma;
      for (const d of t.defs()) t.order({ kind: 'move', who: d.id, to: 'comedor' });
      t.order({ kind: 'auto', who: '', on: true });
    });
    /** Lo de mentira, encima. */
    const pinta = (respiro) =>
      page.evaluate((respiro) => {
        document.querySelectorAll('.mk').forEach((e) => e.remove());
        const pon = (cls, html, css) => {
          const e = document.createElement('div');
          e.className = `mk ${cls}`;
          e.innerHTML = html;
          e.style.cssText = css;
          document.body.append(e);
          return e;
        };
        const movil = innerWidth < 700;
        const s = window.__scene;
        const barra = document.querySelector('.fbar')?.getBoundingClientRect();
        const techo = barra ? barra.bottom : 90;
        for (const id of ['literas', 'armas', 'cocina', 'ruina', 'almacen', 'botin']) {
          const r = s.roomOnScreen(id);
          const y0 = Math.max(techo, r.y);
          const y1 = Math.min(innerHeight - (movil ? 56 : 0), r.y + r.h);
          if (y1 - y0 < 8 || r.x > innerWidth || r.x + r.w < 0) continue;
          const x0 = Math.max(0, r.x);
          const x1 = Math.min(innerWidth, r.x + r.w);
          pon(
            'mk-niebla',
            y1 - y0 > 50 && x1 - x0 > 50 ? '?' : '',
            `z-index:3;left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`,
          );
        }
        const q = document.querySelector('.raid-quedan');
        const banner = q?.parentElement?.querySelector('*:not(.raid-quedan)');
        if (banner) banner.textContent = '¡Al asalto!';
        if (q) {
          q.innerHTML = `${movil ? '' : 'Base del Tuerto Garra · '}Quedan ${respiro ? 4 : 6}<span class="mk-alarma">Alarma <s class="on"></s><s class="${respiro ? 'on' : ''}"></s><s></s></span><span class="mk-alarma">Sacos ${respiro ? 1 : 0}/4</span>`;
          q.style.whiteSpace = 'nowrap';
        }
        for (const b of document.querySelectorAll('button'))
          if (/^saltar$/i.test(b.textContent.trim())) b.textContent = 'Retirada';
        if (!respiro) return;
        const c = s.roomOnScreen('comedor');
        const l = Math.max(8, c.x);
        const d = Math.min(innerWidth - 8, c.x + c.w);
        const alto = c.y + c.h * 0.42;
        pon(
          'mk-chapa',
          '<b>Cocina ▸</b><br><i>puerta cerrada</i>',
          `top:${alto}px;right:${innerWidth - d + (movil ? 4 : 56)}px`,
        );
        pon(
          'mk-chapa',
          movil
            ? '<b>◂ Bajar</b><br><i>se oye a 1</i>'
            : '<b>◂ Bajar al almacén</b><br><i>se oye a 1</i>',
          `top:${alto}px;left:${l + (movil ? 4 : 30)}px`,
        );
        const ops = pon(
          'mk-ops',
          '<div><b>Vendarse</b>más ruido</div><div><b>Registrar</b>1 saco</div><div><b>Seguir</b>los pillas</div>',
          '',
        );
        ops.style.cssText = `left:50%;transform:translateX(-50%);bottom:${movil ? 84 : 40}px`;
      }, respiro);
    await page.waitForFunction(() => window.__toma.log.some((e) => e.kind === 'hit'), null, {
      timeout: 60000,
    });
    for (let i = 0; i < 4; i++) {
      await page.waitForTimeout(1100);
      await pinta(false);
      await foto(`pelea-${i}`);
    }
    // La cámara, quieta en la sala que se acaba de tomar.
    await page.evaluate(() => (window.__scene.raidFollow = false));
    await page.addStyleTag({ content: '.raid-cam{display:none!important}' });
    await page.waitForFunction(
      () => !window.__toma.bands().some((b) => b.hp > 0 && b.node === 'comedor'),
      null,
      { timeout: 60000 },
    );
    for (let i = 0; i < 2; i++) {
      await page.waitForTimeout(1800);
      await pinta(true);
      await foto(`respiro-${i}`);
    }
  }
}
await browser.close();
