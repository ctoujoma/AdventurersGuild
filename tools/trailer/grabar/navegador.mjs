// Arranque común del navegador: el juego con la Beta puesta, una partida cargada y sin salir a la red.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { partida } from '../rutas.mjs';
// (Playwright no es del proyecto: el que haya en la máquina.)
export const { chromium } = createRequire(import.meta.url)('playwright');
const CHROMIUM = process.env.CHROMIUM ?? '/opt/pw-browsers/chromium';
/** Los ajustes del juego al grabar: siempre con la Beta, sin consejos y sin sonido (el sonido se monta aparte). */
const AJUSTES = {
  style: 'cristal',
  music: 0,
  sfx: 0,
  ambient: 0,
  speed: 1,
  pace: 1,
  tester: true,
  share: false,
  beta: true,
  tips: false,
  auto: true,
  autoV: 1,
  moodLight: true,
  moodLightV: 1,
  weather: 'normal',
  fps: 60,
};
/** Un Chromium que pinta WebGL sin tarjeta gráfica. */
export async function launch(extra = []) {
  return chromium.launch({
    executablePath: existsSync(CHROMIUM) ? CHROMIUM : undefined,
    args: [
      '--headless=new',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      ...extra,
    ],
    headless: false,
  });
}
/** Abre el juego con esa partida (`save`), retocada si hace falta (`mutate`). `montaje`: la pelea elegida del Campo de pruebas. */
export async function open(
  browser,
  {
    save,
    lang = 'es',
    w = 1280,
    h = 720,
    dpr = 1,
    settings = {},
    mutate,
    port = 4173,
    hash = '#debug',
    init,
    montaje,
  } = {},
) {
  const ctx = await browser.newContext({
    locale: lang === 'es' ? 'es-ES' : 'en-US',
    viewport: { width: w, height: h },
    deviceScaleFactor: dpr,
    serviceWorkers: 'block',
  });
  await ctx.route('**/*', (r) => {
    const u = r.request().url();
    return /^(http:\/\/localhost|data:|blob:)/.test(u) ? r.continue() : r.abort();
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
  let raw = null;
  if (save) {
    const s = JSON.parse(readFileSync(partida(save), 'utf8'));
    s.lastSeen = Date.now();
    s.tips = ['*'];
    mutate?.(s);
    raw = JSON.stringify(s);
  }
  await page.addInitScript(
    ([st, raw]) => {
      localStorage.setItem('jarro:ajustes', st);
      if (raw && !sessionStorage.getItem('puesta')) {
        localStorage.setItem('jarro:partida', raw);
        sessionStorage.setItem('puesta', '1');
      }
    },
    [JSON.stringify({ ...AJUSTES, lang, ...settings }), raw],
  );
  if (montaje)
    await page.addInitScript(
      (m) => localStorage.setItem('campo:montaje', m),
      JSON.stringify(montaje),
    );
  if (init) await page.addInitScript(init);
  await page.goto(`http://localhost:${port}/${hash}`, { timeout: 90000 });
  return page;
}
