/**
 * Capturas de las guías de obras y de expediciones (Gremio › «Guía»). Uso (con `npm run build` y
 * `npx vite preview --port 4173` en marcha):
 *
 *   node tools/shots/guia.mjs [carpeta]   (por defecto, src/assets/guia)
 *   SOLO=obras node tools/shots/guia.mjs  (solo la guía de obras)
 *
 * Juega el tutorial de obras tocando el foco (`.tut-ring`) y saca la escena sin el foco ni el
 * cuaderno; luego lo que el tutorial no enseña (cambiar con otra, encoger, salas en el aire y la
 * tira de abajo) y un borrador que no se puede pagar (guardar y recuperar). Cada captura es un
 * recorte de 420 × 360 (a 2×) del móvil de 420 × 860. El marco de lo que hay que tocar en
 * cada una (en % del recorte) queda en `marcos.json`, que lee `src/data/guides.ts`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');

const out = process.argv[2] ?? 'src/assets/guia';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
let page;
/** Marco de cada captura, en % del recorte: [x, y, ancho, alto]. */
const boxes = {};
/** Abre una partida nueva de pruebas y le aplica `prep` (en la página, con `arg`). */
async function open(prep, arg) {
  // Página nueva cada vez: sin la partida guardada de la vuelta anterior.
  await page?.close();
  page = await browser.newPage({
    viewport: { width: 420, height: 860 },
    deviceScaleFactor: 2,
    locale: 'es-ES',
  });
  await page.addInitScript(() =>
    localStorage.setItem('jarro:ajustes', JSON.stringify({ tester: true, music: 0, sfx: 0 })),
  );
  await page.goto('http://localhost:4173/#debug');
  await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.evaluate(prep, arg);
  await page.waitForTimeout(1500);
}
/**
 * Recorte de 360 de alto desde `y` (en píxeles del móvil), sin foco ni cuaderno. `box` es lo
 * que hay que tocar (en píxeles del móvil) o una función que lo mide justo al capturar.
 */
async function shot(name, y, box, tutorial = true) {
  // Esconder el foco reinicia las animaciones (el aviso volvería a entrar): solo en el tutorial.
  const hide = tutorial
    ? await page.addStyleTag({
        content: '.tut-focus,.notebook,.notebook-mini{visibility:hidden!important}',
      })
    : null;
  if (hide) await page.waitForTimeout(200);
  const [bx, by, bw, bh] = typeof box === 'function' ? await box() : box;
  await page.screenshot({
    path: `${out}/${name}.jpg`,
    type: 'jpeg',
    quality: 78,
    clip: { x: 0, y, width: 420, height: 360 },
  });
  await hide?.evaluate((e) => e.remove());
  // El marco, siempre dentro del recorte y en % de él.
  const pc = (v) => Math.round(v * 10) / 10;
  const x0 = Math.max(0, bx);
  const y0 = Math.max(0, by - y);
  const x1 = Math.min(420, bx + bw);
  const y1 = Math.min(360, by - y + bh);
  boxes[name] = [
    pc((x0 / 420) * 100),
    pc((y0 / 360) * 100),
    pc(((x1 - x0) / 420) * 100),
    pc(((y1 - y0) / 360) * 100),
  ];
}
/** El primer foco del tutorial, medido ahora (aunque esté escondido para la captura). */
const ringBox = () =>
  page.$$eval('.tut-ring', (els) => {
    const r = els.map((e) => e.getBoundingClientRect()).find((x) => x.width > 0);
    return [r.x, r.y, r.width, r.height];
  });

// 1. El tutorial de obras: en cada vuelta, el paso que toca; se toca el foco y se sigue.
await open(() => {
  const s = structuredClone(window.__game.get());
  s.gold = 1000;
  s.mode = 'libre';
  s.tips = [];
  s.dawn = [];
  s.tutorial = { step: 0, track: 'obras', letter: true, wait: true };
  window.__game.set(s);
  window.__game.dispatch({ type: 'tutorial', op: 'listo' });
});
/**
 * Qué captura sale en cada paso del tutorial (por su número), según el foco: el ancho del marco
 * dice si se señala una sala (ancha) o su casilla. Nombre y desde dónde se recorta.
 */
const PICK = [
  { step: 0, name: 'obras-1', y: 100 },
  { step: 1, name: 'obras-2', y: 250 },
  // El «+» de la derecha del salón (no el salón entero, que es más ancho).
  { step: 2, max: 300, name: 'obras-3', y: 250 },
  // La cocina en el cajón, en el lateral (arriba a la izquierda).
  { step: 3, name: 'obras-4', y: 40 },
  { step: 4, min: 100, name: 'obras-8', y: 260 },
  { step: 6, name: 'obras-10', y: 500 },
];
for (let i = 0; i < 30; i++) {
  const step = await page.evaluate(() => window.__game.get().tutorial?.step);
  const rings = await page.$$eval('.tut-ring', (els) =>
    els
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.width > 0)
      .map((r) => ({
        x: r.x + r.width / 2,
        y: r.y + r.height / 2,
        w: r.width,
        box: [r.x, r.y, r.width, r.height],
      })),
  );
  const r = rings[0];
  const pick = r
    ? PICK.find((p) => p.step === step && (!p.max || r.w < p.max) && (!p.min || r.w > p.min))
    : null;
  if (pick) {
    await shot(pick.name, pick.y, pick.box ?? ringBox);
    PICK.splice(PICK.indexOf(pick), 1);
  }
  if (step === undefined || !PICK.length) break;
  if (r) await page.mouse.click(r.x, r.y);
  else {
    const btn = await page.$('.notebook button, button.btn-gold');
    if (!btn) break;
    await btn.click();
  }
  await page.waitForTimeout(1500);
}
if (PICK.length) console.log('Faltan capturas:', PICK.map((p) => p.name).join(', '));

// 2. Lo que el tutorial no enseña: mover (cambiar con otra), encoger, salas en el aire y la tira.
/** Partida libre con el modo obras abierto (y, si se da, un borrador ya apuntado). */
async function works(draft) {
  await open((draft) => {
    const s = structuredClone(window.__game.get());
    const id = (t) => s.building.rooms.find((r) => r.type === t).id;
    s.gold = 1000;
    s.mode = 'libre';
    s.tips = ['*'];
    s.dawn = [];
    delete s.tutorial;
    if (draft) s.worksDraft = draft.map(({ of, ...a }) => (of ? { ...a, id: id(of) } : a));
    window.__game.set(s);
  }, draft ?? null);
  for (let k = 0; k < 3 && (await page.$('.dawn')); k++) {
    await page.click('.dawn button');
    await page.waitForTimeout(800);
  }
  await page.click('[data-tut="martillo"]');
  await page.waitForTimeout(1500);
}
/** Toca una sala de la escena (la cámara, antes, encima de ella). */
async function tapRoom(type, fy = 0.3) {
  const at = await page.evaluate(
    ([type, fy]) => {
      const sc = window.__scene;
      const r = window.__game.get().building.rooms.find((x) => x.type === type);
      const w = sc.roomRect(r.id);
      sc.camera.centerOn(w.x + w.w / 2, w.y + w.h / 2 + 40, false);
      return { id: r.id, fy };
    },
    [type, fy],
  );
  await page.waitForTimeout(600);
  const r = await page.evaluate((id) => window.__scene.roomOnScreen(id), at.id);
  await page.mouse.click(r.x + r.w / 2, r.y + r.h * fy);
  await page.waitForTimeout(800);
}
/** La casilla marcada cuyo letrero empieza así (la de más arriba), a la vista y su marco. */
const spotBox = (label) =>
  page.evaluate((label) => {
    const sc = window.__scene;
    const t = (sc.targets ?? [])
      .filter((x) => x.label.startsWith(label))
      .sort((a, b) => a.rect.y - b.rect.y)[0];
    if (!t) return null;
    sc.camera.centerOn(t.rect.x + t.rect.w / 2, t.rect.y + t.rect.h / 2, false);
    return t.id;
  }, label);
/** Captura con el marco de esa casilla, el recorte centrado en ella. */
async function shotSpot(name, label) {
  const id = await spotBox(label);
  if (!id) return console.log('Sin casilla para', name, label);
  await page.waitForTimeout(700);
  const r = await page.evaluate((id) => window.__scene.targetOnScreen(id), id);
  const y = Math.round(Math.max(0, Math.min(860 - 360, r.y + r.h / 2 - 180)));
  await shot(name, y, [r.x, r.y, r.w, r.h], false);
}

// Mover: la capilla, sobre la cocina (del mismo tamaño: se cambian).
await works();
await tapRoom('capilla');
// De paso, el menú de la sala elegida (su fila de botones).
const menu = await page.$eval('.room-menu', (e) => {
  const r = e.getBoundingClientRect();
  return [r.x, r.y, r.width, r.height];
});
await shot(
  'obras-14',
  Math.round(Math.max(0, Math.min(500, menu[1] + menu[3] / 2 - 180))),
  menu,
  false,
);
await page.click('[data-tut="mover"]');
await page.waitForTimeout(800);
await shotSpot('obras-5', 'Cambiar con cocina');

// Encoger: el salón, ya a dos alturas en el borrador; la franja de arriba.
await works([{ type: 'extend', of: 'salon', dir: 'up' }]);
await tapRoom('salon', 0.5);
await page.locator('.room-menu button', { hasText: 'Encoger' }).click();
await page.waitForTimeout(800);
await shotSpot('obras-6', 'Encoger');

// En el aire: sin la sala de mapas, la torre.
await works([{ type: 'stash', of: 'mapas' }]);
await shotSpot('obras-7', 'Torre');

// Construir: la tira de abajo.
await works();
const strip = await page.$eval('.works-strip', (e) => {
  const r = e.getBoundingClientRect();
  return [r.x, r.y, r.width, r.height];
});
await shot('obras-9', 500, strip, false);

// 3. Un borrador que no se puede pagar: se recupera al abrir las obras y se guarda con la ×.
await open(() => {
  const s = structuredClone(window.__game.get());
  const id = (t) => s.building.rooms.find((r) => r.type === t).id;
  const c = s.building.cols;
  s.gold = 120;
  s.mode = 'libre';
  s.tips = ['*'];
  s.dawn = [];
  delete s.tutorial;
  s.worksDraft = [
    { type: 'buyPlot' },
    { type: 'extend', id: id('salon'), dir: 'right' },
    { type: 'move', id: id('cocina'), col: c, floor: 0 },
    { type: 'dig', col: c, floor: -1 },
    { type: 'extend', id: id('tesoro'), dir: 'right' },
  ];
  window.__game.set(s);
});
for (let k = 0; k < 3 && (await page.$('.dawn')); k++) {
  await page.click('.dawn button');
  await page.waitForTimeout(800);
}
const rect = (sel) =>
  page.$eval(sel, (e) => {
    const r = e.getBoundingClientRect();
    return [r.x, r.y, r.width, r.height];
  });
// El aviso «Borrador recuperado» dura poco: se mide y se captura en cuanto sale.
const told = page.waitForSelector('.hint-toast.notice', { timeout: 5000 });
await page.click('[data-tut="martillo"]');
await told;
await shot('obras-13', 50, await rect('.hint-toast.notice'), false);
await shot('obras-11', 500, await rect('.ribbon-exit'), false);
await page.waitForTimeout(3500);
await page.click('.ribbon-exit');
await page.waitForTimeout(500);
await shot('obras-12', 500, await rect('.ribbon-keep'), false);

/** Guarda los marcos: con lo que ya hubiera de las otras guías (para rehacer solo una). */
function saveBoxes() {
  let old = {};
  try {
    old = JSON.parse(readFileSync(`${out}/marcos.json`, 'utf8'));
  } catch {
    // Sin marcos de antes.
  }
  writeFileSync(`${out}/marcos.json`, JSON.stringify({ ...old, ...boxes }, null, 2) + '\n');
}
// Con `SOLO=obras`, solo la guía de obras.
if (process.env.SOLO === 'obras') {
  saveBoxes();
  await browser.close();
  process.exit(0);
}

// 3. La guía de expediciones: preparar, salir, seguirlas en el visor y la vuelta.
/** El rectángulo que junta todo lo que casa con `sel`, en píxeles del móvil. */
const around = (sel) =>
  page.$$eval(sel, (els) => {
    const rs = els.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
    const x0 = Math.min(...rs.map((r) => r.x));
    const y0 = Math.min(...rs.map((r) => r.y));
    const x1 = Math.max(...rs.map((r) => r.x + r.width));
    const y1 = Math.max(...rs.map((r) => r.y + r.height));
    return [x0, y0, x1 - x0, y1 - y0];
  });
/** Captura centrada en lo que hay que tocar (el recorte, dentro de la pantalla). */
async function shotAt(name, sel) {
  const box = await around(sel);
  const y = Math.round(Math.max(0, Math.min(860 - 360, box[1] + box[3] / 2 - 180)));
  await shot(name, y, box, false);
}
const tap = async (sel) => {
  await page.click(sel, { force: true });
  await page.waitForTimeout(700);
};
/** Pasa la carta del veterano y su tutorial corto, si salen. */
async function skipIntro() {
  for (let k = 0; k < 4; k++) {
    const next = page.locator('button').filter({ hasText: /Siguiente|Al mapa|Vamos|Entendido/ });
    if (!(await next.count())) break;
    await next.first().click();
    await page.waitForTimeout(500);
  }
}
/** Pasa días enteros (con el reloj a saltos) en la página. */
const days = (n) =>
  page.evaluate((n) => {
    const d = window.__game.dispatch;
    for (let i = 0; i < n; i++) {
      for (let c = (window.__game.get().clock ?? 0) + 5; c <= 360; c += 5)
        d({ type: 'tick', to: c });
      d({ type: 'endDay' });
    }
  }, n);
await open(() => {
  const s = structuredClone(window.__game.get());
  delete s.tutorial;
  s.dawn = [];
  s.tips = ['*'];
  s.mode = 'libre';
  s.gold = 900;
  s.food = 40;
  s.potions = 3;
  s.stats.maxLvl = 8;
  for (const h of s.heroes) {
    h.lvl = 8;
    h.status = 'ok';
    delete h.guard;
    delete h.job;
  }
  const m = s.building.rooms.find((r) => r.type === 'mapas');
  if (m) m.level = 3;
  window.__game.set(s);
});
for (let k = 0; k < 3 && (await page.$('.dawn')); k++) await tap('.dawn button');
const mapTab = page.locator('nav button, .tabs button').filter({ hasText: /Mapa/ }).first();
await mapTab.click();
await page.waitForTimeout(800);
await skipIntro();
if (await page.$('.map-trips-toggle[aria-expanded="false"]')) await tap('.map-trips-toggle');
const nueva = page.locator('.exp-new').first();
const nb = await nueva.boundingBox();
await shot('exp-1', 380, [nb.x, nb.y, nb.width, nb.height], false);
await nueva.click();
await page.waitForTimeout(800);
await shotAt('exp-2', '.expsheet .exp-headings');
for (const k of (await page.$$('.expsheet .picks .pick')).slice(0, 2)) await k.click();
await page.waitForTimeout(400);
await shotAt('exp-3', '.expsheet .picks');
await page.locator('.expsheet .qs-scroll').evaluate((e) => e.scrollTo(0, 9999));
await page.waitForTimeout(500);
await shotAt('exp-4', '.expsheet .exp-rations');
await shotAt('exp-5', '.expsheet .qs-send');
await tap('.expsheet .qs-send');
// Al día siguiente, a media mañana: el visor, un suceso que espera y el grupo.
await days(1);
for (let k = 0; k < 3 && (await page.$('.dawn')); k++) await tap('.dawn button');
await page.evaluate(() => {
  const d = window.__game.dispatch;
  for (let c = 5; c <= 120; c += 5) d({ type: 'tick', to: c });
  const s = structuredClone(window.__game.get());
  const e = s.expeditions[0];
  e.pending = { kind: 'cofre', h: e.hours, until: e.hours + 20 };
  window.__game.set(s);
});
await mapTab.click();
await page.waitForTimeout(800);
await skipIntro();
if (!(await page.$('.expview'))) {
  if (await page.$('.map-trips-toggle[aria-expanded="false"]')) await tap('.map-trips-toggle');
  await tap('.map-trip-main');
}
await shotAt('exp-6', '.expview .exp-visor');
await shotAt('exp-7', '.expview .exp-card');
await page.evaluate(() => {
  const s = structuredClone(window.__game.get());
  const e = s.expeditions[0];
  delete e.pending;
  e.bag = { gold: 85, mats: { madera: 2, hierbas: 3 } };
  window.__game.set(s);
});
await page.waitForTimeout(600);
await page.locator('.expview .qs-scroll').evaluate((e) => e.scrollTo(0, 9999));
await page.waitForTimeout(500);
await shotAt('exp-8', '.expview .exp-crew');
await shotAt('exp-9', '.expview .qs-send');
// La vuelta: que vuelvan, pasar el tiempo hasta que lleguen y abrir su informe.
await tap('.expview .qs-send');
for (let i = 0; i < 3 && (await page.evaluate(() => window.__game.get().expeditions?.length)); i++)
  await days(1);
await page.waitForTimeout(800);
await skipIntro();
for (let k = 0; k < 3; k++) {
  const x = await page.$('.herocard-x, [data-tut="cerrar"]');
  if (!x) break;
  await x.click({ force: true });
  await page.waitForTimeout(400);
}
await tap('[data-tut="correo"]');
await page
  .locator('.alerts-pop button')
  .filter({ hasText: /Informes/ })
  .first()
  .click();
await page.waitForTimeout(400);
await page
  .getByText(/Expedición al bosque/)
  .first()
  .click();
await page.waitForTimeout(2500);
await shotAt('exp-10', '.exp-bagpage');

saveBoxes();
await browser.close();
