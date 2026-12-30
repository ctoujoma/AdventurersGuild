// La interfaz de verdad, grabada a tiempo fijo: reloj, animaciones y ratón, fotograma a fotograma. El guion de cada escena, en escenas.mjs.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { carpeta } from '../../rutas.mjs';
import { launch, open } from '../navegador.mjs';
const RELOJ = readFileSync(new URL('../reloj.js', import.meta.url), 'utf8');
// Lo que va dentro de la página: animaciones a mano y puntero dibujado.
const DENTRO = `(() => {
  const vistos = new WeakMap();
  window.__anima = (dt) => { for (const a of document.getAnimations()) { try {
    let t = vistos.get(a); if (t === undefined) { t = 0; a.pause(); } t += dt; vistos.set(a, t);
    const fin = a.effect?.getComputedTiming().endTime ?? 0; if (Number.isFinite(fin) && t >= fin) a.finish(); else a.currentTime = t; } catch {} } };
  const p = document.createElement('div'); p.id = '__puntero';
  p.innerHTML = '<svg width="34" height="40" viewBox="0 0 17 20" shape-rendering="crispEdges"><path d="M1 0h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v2H9v1h1v2h1v2h1v2h-1v1H9v-1H8v-2H7v-2H6v-1H5v1H4v1H3v1H2v1H0V0z" fill="#1b1018"/><path d="M1 2h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H7v1h1v2h1v2h1v2H9v-2H8v-2H7v-2H5v1H4v1H3v1H2v1H1z" fill="#fff6e0"/></svg><i></i>';
  Object.assign(p.style, { position: 'fixed', left: 0, top: 0, zIndex: 2147483647, pointerEvents: 'none', transformOrigin: '2px 2px', filter: 'drop-shadow(0 3px 3px rgba(0,0,0,.55))', display: 'none' });
  const r = p.querySelector('i'); Object.assign(r.style, { position: 'absolute', left: '2px', top: '2px', width: '0', height: '0', borderRadius: '50%', border: '3px solid #ffe08a', transform: 'translate(-50%,-50%)', opacity: 0, boxSizing: 'border-box' });
  (document.fullscreenElement ?? document.body).appendChild(p); let clic = 99, bajo = false;
  window.__puntero = (x, y, ev) => { if (!p.isConnected) document.body.appendChild(p); if (ev === 'baja') { bajo = true; clic = 0; } if (ev === 'sube') bajo = false; if (ev === 'esconde') { p.style.display = 'none'; return; } p.style.display = ''; p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.transform = 'scale(' + (bajo ? 0.84 : 1) + ')'; const k = Math.min(1, clic / 18); r.style.width = r.style.height = 8 + 46 * (1 - (1 - k) ** 3) + 'px'; r.style.opacity = clic > 18 ? 0 : 0.95 * (1 - k); clic++; };
})()`;
/** Abre el juego tal cual, con sus barras y sus números, a 1280×720 (y a `dpr` veces ese tamaño). */
export async function abre(o = {}) {
  const port = o.port ?? 4173;
  const b = await launch(o.args ?? []);
  const page = await open(b, { w: 1280, h: 720, dpr: 2, lang: 'en', ...o, init: RELOJ, port });
  await page.waitForFunction(
    (t) =>
      t
        ? document.querySelector('.title-menu')
        : window.__scene && window.__game && window.__scene.layout,
    o.hash === '',
    { timeout: 90000 },
  );
  await page.waitForTimeout(o.espera ?? 2500);
  await page.evaluate(DENTRO);
  const cdp = await page.context().newCDPSession(page);
  return { b, page, cdp, port, fin: () => b.close() };
}
const suave = (k) => k * k * k * (k * (6 * k - 15) + 10); // arranca y frena sin tirones
/** Graba `n` fotogramas: `guion(g)` va dejando órdenes con g.a(fotograma, fn), g.mueve(...), g.clic(...). */
export async function graba(
  { page, cdp },
  id,
  n,
  guion,
  {
    fps = 60,
    calidad = 95,
    semilla = 7,
    cada,
    puntero = null,
    solo = null,
    paso = 1,
    jugador = null,
    desde = 0,
    rangos = null,
    esc = 1,
    dir = 'ui',
  } = {},
) {
  const DIR = solo ? carpeta('look', 'interfaz') : carpeta('cap', dir);
  await page.evaluate((x) => window.__reloj.toma(x), semilla);
  await page.evaluate(() => window.__anima(0));
  const ord = new Map(),
    tramos = [];
  let pos = puntero ?? [640, 760];
  const g = {
    a: (f, fn) => {
      (ord.get(f) ?? ord.set(f, []).get(f)).push(fn);
      return g;
    },
    /** Lleva el ratón hasta un punto o elemento (se mira al empezar el tramo) entre dos fotogramas. */
    mueve: (f0, f1, a) => {
      tramos.push({ f0, f1, a });
      return g;
    },
    baja: (f) => g.a(f, () => page.mouse.down()).a(f, 'baja'),
    sube: (f) => g.a(f, () => page.mouse.up()).a(f, 'sube'),
    clic: (f) => g.baja(f).sube(f + 5),
    rueda: (f, dy) => g.a(f, () => page.mouse.wheel(0, dy)),
  };
  await guion(g);
  const ff = solo
    ? null
    : spawn(
        'ffmpeg',
        [
          '-y',
          '-v',
          'error',
          '-f',
          'image2pipe',
          '-c:v',
          'mjpeg',
          '-r',
          String(fps),
          '-i',
          '-',
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          '10',
          '-pix_fmt',
          'yuv444p',
          join(DIR, id + '.mkv'),
        ],
        { stdio: ['pipe', 'inherit', 'inherit'] },
      );
  const donde = async (a) => {
    if (typeof a === 'function') a = await a();
    if (Array.isArray(a)) return a;
    const q = await page.locator(a).first().boundingBox();
    if (!q) {
      console.log(id, 'NO ESTÁ', a);
      return pos;
    }
    return [q.x + q.width / 2, q.y + q.height / 2];
  };
  // Quien juega: lleva el ratón al botón que toca (parar lo que avisa; si no, lo que esté listo) y lo pulsa.
  let libre = 0;
  const juega = async (f) => {
    if (!jugador || f < jugador.desde || f > (jugador.hasta ?? 1e9) || f < libre) return;
    const q = await page.evaluate(
      ([gana, no]) => {
        const v = [...document.querySelectorAll('.me-boton')].filter(
            (b) => !no.includes(b.dataset.heroe),
          ),
          b =
            v.find((x) => x.classList.contains('is-para')) ??
            (gana ? v.find((x) => x.classList.contains('is-listo')) : null);
        return b ? { id: b.dataset.heroe, para: b.classList.contains('is-para') } : null;
      },
      [f >= (jugador.listo ?? 0) && f % (jugador.cada ?? 1) === 0, jugador.no ?? []],
    );
    if (!q) return;
    const d = q.para ? 16 : 20;
    g.mueve(f, f + d, `.me-boton[data-heroe="${q.id}"]`);
    g.clic(f + d + 3);
    libre = f + d + (q.para ? 14 : (jugador.pausa ?? 34));
    hechos.push([f + d + 3, q.id, q.para ? 'para' : 'listo']);
  };
  const raton = [],
    hechos = [];
  let t0 = Date.now();
  for (let f = 0; f < n; f += solo ? paso : 1) {
    await juega(f);
    for (const t of tramos)
      if (f >= t.f0 && f - (solo ? paso - 1 : 0) <= t.f1) {
        if (!t.de) {
          t.de = pos;
          t.al = await donde(t.a);
        } else if (!Array.isArray(t.a)) t.al = await donde(t.a); // (el botón puede moverse mientras se llega)
        const k = suave(Math.min(1, (f - t.f0) / (t.f1 - t.f0))),
          dx = t.al[0] - t.de[0],
          dy = t.al[1] - t.de[1],
          arco = Math.sin(Math.PI * k) * Math.min(26, Math.hypot(dx, dy) * 0.05);
        pos = [t.de[0] + dx * k, t.de[1] + dy * k - arco];
        await page.mouse.move(pos[0], pos[1]);
      }
    let ev = null;
    for (const fn of solo && paso > 1
      ? Array.from({ length: paso }, (_, i) => ord.get(f - paso + 1 + i) ?? []).flat()
      : (ord.get(f) ?? []))
      if (typeof fn === 'string') ev = fn;
      else await fn(page, f);
    await cada?.(page, f);
    await page.evaluate(
      ([dt, x, y, ev, hay]) => {
        window.__reloj.pasa(dt, true);
        window.__anima(dt);
        if (hay) window.__puntero(x, y, ev);
      },
      [((solo ? paso : 1) * 1000) / fps, pos[0], pos[1], ev, puntero !== null],
    );
    raton.push([Math.round(pos[0]), Math.round(pos[1]), ev]);
    if (!solo && (rangos ? !rangos.some(([a, b]) => f >= a && f < b) : f < desde)) continue;
    if (solo && ![...solo].some((q) => q > f - paso && q <= f)) continue;
    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: calidad,
      optimizeForSpeed: true,
      captureBeyondViewport: false,
      ...(esc !== 1 ? { clip: { x: 0, y: 0, width: 1280, height: 720, scale: esc } } : {}),
    });
    if (solo) {
      writeFileSync(join(DIR, `${id}-${f}.jpg`), Buffer.from(data, 'base64'));
      continue;
    }
    if (!ff.stdin.write(Buffer.from(data, 'base64')))
      await new Promise((r) => ff.stdin.once('drain', r));
  }
  if (ff) {
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
  }
  if (!solo)
    writeFileSync(
      join(DIR, id + '.json'),
      JSON.stringify({ n: n - desde, desde, rangos, esc, fps, raton: raton.slice(desde), hechos }),
    );
  console.log(
    `${id}: ${n} fot · ${Math.round((Date.now() - t0) / n)} ms/fot${hechos.length ? ' · ' + hechos.map((h) => `${h[0]}${h[2] === 'para' ? '!' : ''}`).join(' ') : ''}`,
  );
  await page.evaluate(() => window.__reloj.suelta());
}
