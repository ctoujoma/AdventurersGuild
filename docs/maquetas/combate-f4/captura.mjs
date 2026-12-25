/**
 * Las maquetas de F4, sobre el juego de verdad. Con `npm run build` y
 * `npx vite preview --port <puerto>` en marcha, desde la raíz:
 *
 *   node docs/maquetas/combate-f4/captura.mjs [puerto=4173] [láminas=todas] [esc,mov]
 *
 * Por lámina: abre el juego (con Beta), lleva la pantalla a su sitio, inyecta `lamina.css` y
 * `lamina.js` y deja `<lámina>-<esc|mov>.png` en esta carpeta (1280 × 760 y 420 × 860, a ×2).
 * Las escenas con las dos líneas de héroes salen de `escenas/` (de las maquetas de distribución).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { abrir, chromium, wait, SIZES, GRUPO_PELEA } from './comun.mjs';

const here = new URL('.', import.meta.url);
const port = process.argv[2] ?? '4173';
const only = process.argv[3] && process.argv[3] !== 'todas' ? process.argv[3].split(',') : null;
const tamanos = (process.argv[4] ?? 'esc,mov').split(',');
const css = readFileSync(new URL('lamina.css', here), 'utf8');
const js = readFileSync(new URL('lamina.js', here), 'utf8');
const IMG = {};
for (const f of readdirSync(new URL('escenas/', here)).filter((f) => f.endsWith('.png')))
  IMG[f.slice(0, -4)] =
    `data:image/png;base64,${readFileSync(new URL(`escenas/${f}`, here)).toString('base64')}`;
const POS = JSON.parse(readFileSync(new URL('escenas/pos.json', here), 'utf8'));

/** Abre Ajustes desde la partida. */
async function ajustes(page) {
  await page.locator('[data-tut="engranaje"]').click();
  await wait(400);
  await page.locator('.gear-item:has-text("Ajustes")').click();
  await wait(700);
}
/** Una pelea de jefe en directo desde el campo de pruebas (con el grupo de la partida), en pausa. */
async function pelea(page, jefe) {
  await ajustes(page);
  await page.locator('summary:has-text("Campo de pruebas")').click();
  await page.locator('details.campo select').first().selectOption(jefe);
  await page.locator('details.campo [role=radio]').last().click();
  await page.locator('button:has-text("¡A pelear!")').click();
  await wait(3200);
  await page.keyboard.press('Space');
  await wait(600);
}

const LAMINAS = {
  // La hoja de la expedición con los cuatro elegidos (Telmo, Rufo, Quiteria y Ramiro).
  'a-formacion': {
    async prep(page) {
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
    },
    f: 'a',
  },
  'b-pausa': { grupo: GRUPO_PELEA, prep: (p) => pelea(p, 'bestia'), f: 'b' },
  'c1-camara-auto': {
    grupo: GRUPO_PELEA,
    async prep(page) {
      await pelea(page, 'reina');
      await page.addStyleTag({ content: '.fight-paused { display: none !important; }' });
    },
    f: 'c1',
  },
  'c2-camara-mano': {
    grupo: GRUPO_PELEA,
    async prep(page) {
      await pelea(page, 'bestia');
      await page.addStyleTag({ content: '.fight-paused { display: none !important; }' });
    },
    f: 'c2',
  },
  // Una expedición al bosque con un suceso que espera respuesta, en el visor grande.
  'd1-aviso': {
    async prep(page) {
      await page.evaluate(() => {
        const g = window.__game;
        g.dispatch({
          type: 'expedition',
          heading: 'bosque',
          heroIds: ['telmo', 'rufo', 'quiteria', 'ramiro'],
          rations: 24,
        });
        const from = g.get().clock ?? 0;
        for (let c = 600; c <= 86400 * 1.5; c += 600) {
          g.dispatch({ type: 'tick', to: from + c });
          if (g.get().expeditions?.[0]?.pending) break;
        }
        const s = structuredClone(g.get());
        const e = s.expeditions[0];
        e.pending = { kind: 'jefe', h: e.hours, until: e.hours + 2, foe: 0 };
        g.set(s);
        g.go({ exp: e.id });
      });
      await wait(2000);
      await page.locator('.exp-grow').click();
      await wait(1500);
    },
    f: 'd1',
  },
  'd2-ajuste': { prep: ajustes, f: 'd2' },
  // La ficha de Casilda (clériga).
  'e1-habilidades': {
    async prep(page) {
      await page.evaluate(() => window.__game.go({ panel: 'heroes' }));
      await wait(800);
      await page.locator('.row-main:has-text("Casilda")').first().click();
      await wait(900);
    },
    f: 'e1',
  },
};
LAMINAS['e2-tacticas'] = { ...LAMINAS['e1-habilidades'], f: 'e2' };

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
for (const tag of tamanos) {
  for (const [id, L] of Object.entries(LAMINAS)) {
    if (only && !only.includes(id)) continue;
    const page = await abrir(browser, SIZES[tag], port, L.grupo ? { grupo: L.grupo } : {});
    page.on('console', (m) => m.text().startsWith('SIN') && console.log(m.text()));
    await L.prep(page);
    await page.mouse.move(1, 1);
    await page.addStyleTag({ content: css });
    await page.evaluate((d) => (window.F4D = d), { IMG, POS });
    await page.addScriptTag({ content: js });
    await page.evaluate((f) => window.F4[f](), L.f);
    await wait(400);
    await page.screenshot({ path: fileURLToPath(new URL(`${id}-${tag}.png`, here)) });
    console.log('ok', id, tag);
    await page.close();
  }
}
await browser.close();
