/**
 * Las imágenes del aviso de novedades de El Palomar (840 × 720), de la escena de verdad con una partida
 * nueva y amigos inventados. Con el juego servido (`npx vite --port 4174`):
 *   node tools/shots/palomar-novedades.mjs <carpeta> [clave…]
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const [out, ...solo] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

/** Nivel, zoom (2 o 3), cuánto baja la vista desde el pie de la torre y cómo se ve. */
const TOMAS = {
  ruina: { nivel: 0, z: 2, dy: -50 },
  repara: { nivel: 3, z: 2, dy: -235, lejos: true, noche: true },
  nidos: { nivel: 2, z: 3, dy: -210, amigos: 14 },
  plantas: { nivel: 3, z: 3, dy: -128, amigos: 5 },
  postigos: { nivel: 1, z: 2, dy: -100, lejos: true, cerrado: true },
};

const b = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const toma = async ([clave, o]) => {
  const p = await b.newPage({ locale: 'es-ES', viewport: { width: 1200, height: 900 } });
  p.on('pageerror', (e) => console.log(clave, 'ERR', e.message));
  await p.addInitScript(() =>
    localStorage.setItem(
      'jarro:ajustes',
      JSON.stringify({ music: 0, sfx: 0, ambient: 0, speed: 1, pace: 1, tester: true, beta: true }),
    ),
  );
  await p.goto('http://localhost:4174/#debug');
  await p.waitForFunction(() => window.__game && window.__scene?.layout, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const url = await p.evaluate(async (o) => {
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
    const lista = Array.from({ length: o.amigos ?? 0 }, (_, i) => ({
      id: `${i}`.padStart(2, '0').repeat(11),
      nombre: `Amigo ${i + 1}`,
    }));
    localStorage.setItem('jarro:amigos', JSON.stringify({ llave: 'x', lista }));
    amigos.conecta = () => {};
    const s = structuredClone(window.__game.get());
    await salta();
    Object.assign(s, { tips: ['*'], event: null, mode: 'libre', gold: 9999 });
    delete s.tutorial;
    s.palomar = { nivel: o.nivel, ...(o.cerrado ? { cerrado: true } : {}) };
    const sc = window.__scene;
    for (let i = 0; i < 6 && sc.model?.palomar?.nivel !== o.nivel; i++) {
      window.__game.set(s);
      await salta();
    }
    amigos.lista = lista;
    amigos.dentro = true;
    amigos.aqui = new Set(lista.filter((_, i) => i % 3 !== 1).map((x) => x.id));
    amigos.avisa();
    if (o.noche) {
      sc.nightfall(() => {}, 1, Infinity);
      await espera(2500);
    }
    sc.weatherMode = 'clear';
    sc.camera.world = { x0: -3000, x1: 9000, y0: -3000, y1: 2000 };
    if (o.lejos) sc.minZoom = () => o.z;
    sc.resize(sc.cssW, sc.cssH, o.z);
    sc.outside = !!o.lejos;
    const q = sc.palomar.sitio;
    sc.camera.centerOn(q.x, q.y + o.dy, false);
    await espera(o.amigos ? 6000 : 2500);
    sc.camera.centerOn(q.x, q.y + o.dy, false);
    await espera(300);
    // El centro de la vista, a tamaño de la diapositiva.
    return new Promise((ok) =>
      requestAnimationFrame(() => {
        sc.render?.();
        const c = document.querySelector('.scene-canvas');
        const [w, h] = [840 / o.z, 720 / o.z];
        const f = Object.assign(document.createElement('canvas'), { width: 840, height: 720 });
        const g = f.getContext('2d');
        g.imageSmoothingEnabled = false;
        const k = c.width / sc.camera.vw;
        const [x, y] = [(c.width - w * k) / 2, (c.height - h * k) / 2];
        g.drawImage(c, x, y, w * k, h * k, 0, 0, 840, 720);
        ok(f.toDataURL('image/png'));
      }),
    );
  }, o);
  const v = await b.newPage({ viewport: { width: 840, height: 720 } });
  await v.setContent(`<body style="margin:0"><img src="${url}">`);
  await v.screenshot({ path: `${out}/palomar-${clave}.jpg`, quality: 88 });
  await p.close();
  console.log(clave);
};
const pide = Object.entries(TOMAS).filter(([k]) => !solo.length || solo.includes(k));
for (let i = 0; i < pide.length; i += 3) await Promise.all(pide.slice(i, i + 3).map(toma));
await b.close();
