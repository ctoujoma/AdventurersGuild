/**
 * Las imágenes del aviso de novedades de la gaceta (840 × 720), del juego de verdad con una partida nueva
 * y amigos inventados. Con el juego servido (`VITE_PUENTE=ws://localhost:1 npx vite --port 4174`):
 *   node tools/shots/gaceta-novedades.mjs <carpeta>
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const [out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const b = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
/** Una partida con la posta, tres amigos y un número de la gaceta; `cuenta`: ya se cuenta lo propio. */
const T = Date.now() - 4e6;
const abre = async (viewport, escala, cuenta) => {
  const p = await b.newPage({ locale: 'es-ES', viewport, deviceScaleFactor: escala });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.addInitScript(() =>
    localStorage.setItem(
      'jarro:ajustes',
      JSON.stringify({ music: 0, sfx: 0, ambient: 0, speed: 1, pace: 1, tester: true, beta: true }),
    ),
  );
  // El puente, de mentira: tres amigos que han brindado por lo tuyo.
  const mias = [
    { k: 'jefe', q: 'sierpe', t: T + 1 },
    { k: 'rango', q: '6', t: T },
  ];
  const amigos = [1, 2, 3].map((i) => ({
    ...{ id: `${i}`.repeat(22), escudo: ['', ''], grado: 6 - i, t: T },
    cifras: { fama: 90 - i * 20, jefes: 1, asaltos: 1, encargos: 9 },
    brindis: mias.slice(i === 3 ? 1 : 0),
  }));
  const vacio = { arriba: [], yo: null, total: 0, fuera: false };
  await p.route('**/tablon', (r) => r.fulfill({ json: { mes: '', ...vacio, amigos } }));
  await p.goto('http://localhost:4174/#debug');
  await p.waitForFunction(() => window.__game && window.__scene?.layout, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.evaluate(
    async ([cuenta, t]) => {
      const espera = (ms) => new Promise((r) => setTimeout(r, ms));
      const salta = async () => {
        for (let i = 0; i < 8; i++) {
          [...document.querySelectorAll('button')]
            .find((x) =>
              /^(Saltar|Abrir la taberna|Seguir|Vale)$/.test(
                x.getAttribute('aria-label') ?? x.textContent.trim(),
              ),
            )
            ?.click();
          await espera(100);
        }
      };
      const { amigos } = await import('/src/platform/amigos.ts');
      const { customOf } = await import('/src/core/custom.ts');
      const { AVISOS } = await import('/src/core/novedades.ts');
      const lista = ['Nerea', 'Tomás', 'Lucía'].map((nombre, i) => ({
        id: `${i + 1}`.repeat(22),
        nombre,
      }));
      const de = (i) => ({ de: lista[i].id, nombre: lista[i].nombre });
      const lineas = [
        { ...de(0), k: 'jefe', q: 'bestia', t, n: 5, salud: true },
        { ...de(1), k: 'asalto', q: '2', t: t + 1, n: 2 },
        { ...de(2), k: 'expedicion', q: '12', t: t + 2, n: 1 },
      ];
      localStorage.setItem('jarro:amigos', JSON.stringify({ llave: 'x', lista }));
      localStorage.setItem('jarro:gaceta', JSON.stringify([{ n: 7, t, lineas }]));
      localStorage.setItem('jarro:tablon', JSON.stringify({ sale: cuenta, cuenta }));
      amigos.conecta = () => {};
      await salta();
      const s = structuredClone(window.__game.get());
      Object.assign(s, { tips: ['*'], event: null, mode: 'libre', gold: 9999 });
      delete s.tutorial;
      s.seenNews = AVISOS.map((a) => a.id);
      s.palomar = { nivel: 2 };
      s.custom = { ...customOf(s), raven: true };
      s.hechos = [
        { k: 'rango', q: '6', t },
        { k: 'jefe', q: 'sierpe', t: t + 1 },
      ];
      const sc = window.__scene;
      for (let i = 0; i < 6 && sc.model?.palomar?.nivel !== 2; i++) {
        window.__game.set(s);
        await salta();
      }
      amigos.lista = lista;
      amigos.apodo = 'Ana';
      amigos.avisa();
    },
    [cuenta, T],
  );
  return p;
};

/** Carbón en la posta: el centro de la vista, a tamaño de la diapositiva. */
const carbon = async () => {
  const p = await abre({ width: 1200, height: 900 }, 1, true);
  const url = await p.evaluate(async () => {
    const sc = window.__scene;
    const z = 4;
    sc.weatherMode = 'clear';
    sc.camera.world = { x0: -3000, x1: 9000, y0: -3000, y1: 2000 };
    sc.resize(sc.cssW, sc.cssH, z);
    const q = sc.palomar.sitio;
    const centra = () => sc.camera.centerOn(q.x, q.y - 138, false);
    centra();
    await new Promise((r) => setTimeout(r, 7000));
    centra();
    await new Promise((r) => setTimeout(r, 300));
    return new Promise((ok) =>
      requestAnimationFrame(() => {
        sc.render?.();
        const c = document.querySelector('.scene-canvas');
        const k = c.width / sc.camera.vw;
        const [w, h] = [(840 / z) * k, (720 / z) * k];
        const f = Object.assign(document.createElement('canvas'), { width: 840, height: 720 });
        const g = f.getContext('2d');
        g.imageSmoothingEnabled = false;
        // (Tan cerca, el cielo del fondo no entra en el lienzo.)
        g.fillStyle = '#28497f';
        g.fillRect(0, 0, 840, 720);
        g.drawImage(c, (c.width - w) / 2, (c.height - h) / 2, w, h, 0, 0, 840, 720);
        ok(f.toDataURL('image/png'));
      }),
    );
  });
  const v = await b.newPage({ viewport: { width: 840, height: 720 } });
  await v.setContent(`<body style="margin:0"><img src="${url}">`);
  await v.screenshot({ path: `${out}/gaceta-carbon.jpg`, quality: 88 });
};

/** Un trozo del panel de Noticias, desde lo alto de `que`. */
const trozo = async (clave, que, cuenta) => {
  const p = await abre({ width: 420, height: 900 }, 2, cuenta);
  await p.evaluate(() => window.__scene.focus('palomar'));
  await p.waitForTimeout(900);
  const [x, y] = await p.evaluate(() => {
    const s = window.__scene;
    const c = s.camera;
    const z = s.palomar
      .zonas({ x: c.px + c.vw / 2, y: c.py + c.vh / 2 })
      .find((z) => z.id === 'posta');
    const a = s.screenOf(z.x + z.w / 2, z.y + z.h / 2);
    const r = s.canvas.getBoundingClientRect();
    return [a.x + r.left, a.y + r.top];
  });
  await p.mouse.click(x, y);
  await p.waitForTimeout(900);
  // El panel, a lo alto, para que quepa el trozo entero.
  const clip = await p.evaluate((que) => {
    const e = document.querySelector(que);
    // (Las pestañas van pegadas arriba y lo tapan.)
    for (const x of document.querySelectorAll('.palomar ~ *, .palomar > *, [role=tablist], .tabs'))
      if (getComputedStyle(x).position === 'sticky') x.style.display = 'none';
    e.style.scrollMarginTop = '14px';
    e.scrollIntoView({ block: 'start' });
    const r = e.getBoundingClientRect();
    return { x: 0, y: Math.min(r.top - 14, 900 - 360 - 64), width: 420, height: 360 };
  }, que);
  await p.screenshot({ path: `${out}/gaceta-${clave}.jpg`, quality: 88, clip });
};

await Promise.all([
  carbon(),
  trozo('noticias', '.gaceta', true),
  trozo('brindis', '.gaceta-mio', true),
  trozo('tuyo', '.palomar-aviso', false),
]);
await b.close();
