/**
 * Pantallas de distintos tamaños: busca botones que quedan fuera de la pantalla (del todo o en
 * parte) o recortados por su caja, en las pantallas principales (título, carta del tío, taberna,
 * tablón, héroes, gremio, un encargo, el mapa, ajustes y obras: con borrador, con una sala elegida
 * y el tutorial de obras jugado entero, con su foco sin tapar en cada paso). Uso (con `npm run build` y
 * `npx vite preview --port 4173` en marcha):
 *
 *   node tools/shots/tallas.mjs <carpeta> [tamaños=320x568,360x640,…] [puerto=4173]
 *
 * Deja una captura por tamaño y pantalla, y `informe.json`. Lo que se alcanza arrastrando
 * (marcas del mapa, letreros de la escena) no cuenta. Sale con error si queda algo fuera.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'shots';
mkdirSync(out, { recursive: true });
const SIZES = (
  process.argv[3] ||
  '320x568,360x640,375x667,390x844,412x915,768x1024,1024x768,1366x768,568x320,640x360,740x360,844x390,915x412'
).split(',');
const port = process.argv[4] ?? '4173';
const PAN = ['map-pin', 'map-missing', 'map-step', 'rumor', 'incident'];
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium',
  args: ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  headless: false,
});
const report = {};
let total = 0;
// Botones fuera de la pantalla (del todo o en parte) o recortados por un padre con overflow.
const scan = () => {
  const W = innerWidth,
    H = innerHeight,
    bad = [];
  for (const el of document.querySelectorAll('button, a[href], input, select, [role="button"]')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    // ¿Lo recorta un padre con overflow distinto de visible (y no es un scroll que se pueda mover)?
    let clip = null;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ps = getComputedStyle(p);
      if (ps.overflowX === 'visible' && ps.overflowY === 'visible') continue;
      const scrollable =
        /auto|scroll/.test(ps.overflowX + ps.overflowY) &&
        (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1);
      if (scrollable) break;
      const pr = p.getBoundingClientRect();
      if (
        r.right > pr.right + 1 ||
        r.left < pr.left - 1 ||
        r.bottom > pr.bottom + 1 ||
        r.top < pr.top - 1
      ) {
        clip = p.className || p.tagName;
        break;
      }
    }
    // Dentro de un scroll: no cuenta si se puede llegar desplazando.
    let inScroll = false;
    for (let p = el.parentElement; p; p = p.parentElement) {
      const ps = getComputedStyle(p);
      if (
        /auto|scroll/.test(ps.overflowY + ps.overflowX) &&
        (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)
      ) {
        inScroll = true;
        break;
      }
    }
    const off = r.right > W + 1 || r.left < -1 || r.bottom > H + 1 || r.top < -1;
    if ((off && !inScroll) || clip) {
      const label = (el.getAttribute('aria-label') || el.textContent || el.className || el.tagName)
        .trim()
        .replace(/\s+/g, ' ')
        .slice(0, 40);
      bad.push({
        label,
        cls: String(el.className).slice(0, 40),
        r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)],
        off,
        clip,
      });
    }
  }
  const hs =
    document.documentElement.scrollWidth > W + 1
      ? `scroll horizontal ${document.documentElement.scrollWidth}`
      : null;
  return { bad, hs };
};
for (const size of SIZES) {
  const [W, H] = size.split('x').map(Number);
  const ctx = await browser.newContext({
    locale: 'es-ES',
    viewport: { width: W, height: H },
    hasTouch: W < 1024 || H < 500,
    isMobile: W < 1024 || H < 500,
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  await page.addInitScript(() =>
    localStorage.setItem(
      'jarro:ajustes',
      JSON.stringify({ music: 0, sfx: 0, ambient: 0, speed: 0, pace: 1, tester: true }),
    ),
  );
  const wait = (ms = 400) => page.waitForTimeout(ms);
  const click = async (sel) => {
    const l = page.locator(sel).first();
    if (!(await l.count())) return false;
    await l.click({ force: true }).catch(() => {});
    await wait(450);
    return true;
  };
  const res = {};
  const take = async (name) => {
    await wait(500);
    res[name] = await page.evaluate(scan);
    await page.screenshot({ path: `${out}/${size}-${name}.png` });
  };
  await page.goto(`http://localhost:${port}/#debug`);
  await wait(4000);
  await take('0-titulo');
  await click('button:has-text("Entrar en la taberna")');
  await wait(600);
  await take('1-carta-tio');
  await page.evaluate(() => {
    const g = window.__game;
    const s = structuredClone(g.get());
    s.tips = ['*'];
    s.event = null;
    delete s.tutorial;
    s.day = 6;
    g.set(s);
  });
  await wait(800);
  await click('button:has-text("Abrir")');
  await wait(500);
  await take('2-taberna');
  const tabs = [
    ['3-tablon', 'Tablón'],
    ['4-heroes', 'Héroes'],
    ['5-gremio', 'Gremio'],
  ];
  for (const [n, t] of tabs) {
    await click(`.tabs button:has-text("${t}")`);
    await take(n);
    await page.keyboard.press('Escape');
    await wait(700);
  }
  await click('.tabs button:has-text("Tablón")');
  await click('.panel .quest, .panel [class*="quest"] button, .panel button.card');
  await take('6-encargo');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await wait(700);
  await click('.tabs button:has-text("Mapa")');
  await take('7-mapa');
  await page.keyboard.press('Escape');
  await wait(700);
  await click('[data-tut="engranaje"]');
  await click('.gear-item:has-text("Ajustes")');
  await take('8-ajustes');
  await page.keyboard.press('Escape');
  await wait(700);
  // Obras: un borrador con la cocina en el cajón (ampliar el salón la empuja) y una sala elegida.
  await page.evaluate(() => {
    const g = window.__game;
    const s = structuredClone(g.get());
    const id = (t) => s.building.rooms.find((r) => r.type === t).id;
    s.mode = 'libre';
    s.gold = 100;
    s.seenNews = [
      'obras-cajon',
      'obras-lateral',
      'gremio-detalles',
      'heroes-filtro',
      'almacen-vender',
    ];
    s.worksDraft = [{ type: 'buyPlot' }, { type: 'extend', id: id('salon'), dir: 'right' }];
    g.set(s);
  });
  await wait(600);
  await click('[data-tut="martillo"]');
  await wait(900);
  await take('9-obras');
  // La capilla, encuadrada en lo que deja libre la barra (como al elegirla).
  const sala = await page.evaluate(() => {
    const r = window.__game.get().building.rooms.find((x) => x.type === 'capilla');
    window.__scene.focus(r.id);
    return r.id;
  });
  await wait(1200);
  const at = await page.evaluate((id) => window.__scene.roomOnScreen(id), sala);
  if (at) await page.mouse.click(at.x + at.w / 2, at.y + at.h / 2);
  await take('10-obras-sala');
  await page.keyboard.press('Escape');
  await wait(300);
  // El tutorial de obras entero: en cada paso, el foco no puede quedar tapado (la nota, la barra
  // o el menú de la sala encima de su centro).
  await page.evaluate(() => {
    const g = window.__game;
    const s = structuredClone(g.get());
    s.gold = 1000;
    s.tips = [];
    s.dawn = [];
    delete s.worksDraft;
    s.tutorial = { step: 0, track: 'obras', letter: true, wait: true };
    g.set(s);
    g.dispatch({ type: 'tutorial', op: 'listo' });
  });
  await wait(1500);
  const hidden = [];
  for (let i = 0; i < 20; i++) {
    const tut = await page.evaluate(() => window.__game.get().tutorial);
    if (!tut || tut.track !== 'obras' || !(await page.$('.notebook'))) break;
    const ring = await page.evaluate(() => {
      const r = [...document.querySelectorAll('.tut-ring')]
        .map((e) => e.getBoundingClientRect())
        .find((q) => q.width > 0);
      if (!r) return null;
      const x = r.x + r.width / 2;
      const y = r.y + r.height / 2;
      const top = document.elementFromPoint(x, y);
      const over = top?.closest('.notebook, .worksbar, .room-menu');
      // Lo señalado puede estar en la barra (el cajón, pagar): eso no es taparlo.
      const target = [...document.querySelectorAll('[data-tut]')].some((e) => {
        const b = e.getBoundingClientRect();
        return b.width && x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
      });
      return { x, y, over: over && !target ? over.className.split(' ')[0] : null };
    });
    if (ring?.over)
      hidden.push({
        label: `foco del paso ${tut.step} tapado`,
        cls: '',
        r: [ring.x, ring.y],
        off: false,
        clip: ring.over,
      });
    if (ring) await page.mouse.click(ring.x, ring.y);
    else if (!(await click('.notebook button.btn-gold'))) break;
    await wait(1600);
  }
  // Acabado: la cámara del tesoro, ampliada y pagada (el último paso del camino).
  const left = await page.evaluate(
    () => window.__game.get().building.rooms.find((r) => r.type === 'tesoro')?.w !== 2,
  );
  if (left)
    hidden.push({ label: 'tutorial de obras sin acabar', cls: '', r: [], off: true, clip: null });
  await page.screenshot({ path: `${out}/${size}-11-tutorial-obras.png` });
  res['11-tutorial-obras'] = { bad: hidden, hs: null };
  report[size] = res;
  let n = 0;
  for (const [screen, x] of Object.entries(res)) {
    x.bad = x.bad.filter((b) => !PAN.some((k) => b.cls.includes(k)));
    n += x.bad.length + (x.hs ? 1 : 0);
    for (const b of x.bad)
      console.log(
        `  ${size} ${screen}: «${b.label}» ${b.clip ? `recortado por ${b.clip}` : 'fuera'} ${b.r}`,
      );
  }
  total += n;
  console.log(size, n ? `${n} fuera` : 'bien');
  await ctx.close();
}
writeFileSync(`${out}/informe.json`, JSON.stringify(report, null, 1));
await browser.close();
if (total) process.exit(1);
