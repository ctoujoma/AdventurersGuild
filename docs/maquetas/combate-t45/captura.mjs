/**
 * Capturas de T4.5 (tácticas y habilidades en cola), sobre el juego de verdad. Con `npm run build`
 * y `npx vite preview --port <puerto>` en marcha, desde la raíz:
 *
 *   node docs/maquetas/combate-t45/captura.mjs [puerto=4173]
 *
 * Deja aquí `tacticas-*.png`, `reglas-*.png`, `cola-pausa-*.png` y `cola-pelea-*.png` (escritorio
 * 1280 × 760 y móvil 420 × 860, a ×2). Usa lo común de las maquetas de F4 (`../combate-f4/`).
 */
import { fileURLToPath } from 'node:url';
import { abrir, chromium, wait, SIZES, GRUPO, GRUPO_PELEA } from '../combate-f4/comun.mjs';

const here = new URL('.', import.meta.url);
const port = process.argv[2] ?? '4173';
const shot = (page, id, tag) =>
  page.screenshot({ path: fileURLToPath(new URL(`${id}-${tag}.png`, here)) });

/** Casilda (clériga, nivel 5: dos de cada abiertos) con la Égida y unas reglas cambiadas. */
async function casilda(page) {
  await page.evaluate(() => {
    const g = window.__game;
    g.dispatch({
      type: 'heroKit',
      id: 'casilda',
      kit: {
        ataque: 'bendicion',
        respuesta: 'egida',
        tacticas: [
          { usa: 'ataque', cuando: { si: 'aliado_bajo', bajo: 0.5 } },
          { usa: 'respuesta', cuando: { si: 'intencion' } },
          { usa: 'ataque', cuando: { si: 'yo_bajo', bajo: 0.3 } },
        ],
      },
    });
    g.go({ panel: 'heroes' });
  });
  await wait(800);
  await page.locator('.row-main:has-text("Casilda")').first().click();
  await wait(900);
  await page.locator('[role=tab]:has-text("Tácticas")').click();
  await wait(500);
}

/** Una pelea de jefe en directo desde el campo de pruebas, en la pausa del principio. */
async function pelea(page) {
  await page.locator('[data-tut="engranaje"]').click();
  await wait(400);
  await page.locator('.gear-item:has-text("Ajustes")').click();
  await wait(700);
  await page.locator('summary:has-text("Campo de pruebas")').click();
  await page.locator('details.campo select').first().selectOption('bestia');
  await page.locator('details.campo [role=radio]').last().click();
  await page.locator('button:has-text("¡A pelear!")').click();
  await wait(3200);
}

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
for (const tag of ['esc', 'mov']) {
  let page = await abrir(browser, SIZES[tag], port, { grupo: GRUPO });
  await casilda(page);
  await shot(page, 'tacticas', tag);
  await page.locator('.htac-reglas').scrollIntoViewIfNeeded();
  await page.locator('.htac-cond').first().focus();
  await wait(300);
  await shot(page, 'reglas', tag);
  console.log('ok tacticas', tag);
  await page.close();

  page = await abrir(browser, SIZES[tag], port, { grupo: GRUPO_PELEA });
  await pelea(page);
  // En la pausa del principio: el ataque de Telmo y la respuesta de Quiteria, en cola.
  await page.locator('.tc-act[data-act="provocar"]').first().click();
  await page.locator('.tc-act[data-act="escudo_arcano"]').first().click();
  await wait(400);
  await shot(page, 'cola-pausa', tag);
  // ¡Listo!: sale lo que estaba en cola; luego, un ataque que recarga, en cola.
  await page.locator('button:has-text("Listo")').first().click();
  await wait(2500);
  await page.locator('.tc-act[data-act="andanada"]').first().click();
  await wait(150);
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('Space');
  await wait(400);
  await shot(page, 'cola-pelea', tag);
  console.log('ok cola', tag);
  await page.close();
}
await browser.close();
