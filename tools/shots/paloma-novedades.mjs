/**
 * Las imágenes del aviso de novedades de la paloma pintada (840 × 720), del juego de verdad con una partida
 * nueva y amigos inventados. Con el juego servido (`VITE_PUENTE=ws://localhost:1 npx vite --port 4174`):
 *   node tools/shots/paloma-novedades.mjs <carpeta> [gif]
 * Con `gif`, además, los fotogramas de la torre animada (`torre-*.png`, a 12 por segundo).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const [out, gif] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const b = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const abre = async (viewport, escala) => {
  const p = await b.newPage({ locale: 'es-ES', viewport, deviceScaleFactor: escala });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.addInitScript(() =>
    localStorage.setItem(
      'jarro:ajustes',
      JSON.stringify({ music: 0, sfx: 0, ambient: 0, speed: 1, pace: 1, tester: true, beta: true }),
    ),
  );
  await p.goto('http://localhost:4174/#debug');
  await p.waitForFunction(() => window.__game && window.__scene?.layout, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.evaluate(async () => {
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
    const lista = [
      ['Nerea', 'aobr', 'bosque', 'dragon'],
      ['Tomás', 'scbo', 'mar', 'luna'],
      ['Lucía', 'bouo', 'noche', 'estrella'],
      ['Iker', 'vbgr', 'oro', 'llave'],
      ['Sara', 'nrnb', 'vino', 'espada'],
      ['Hugo', 'cbmv', 'mar', 'jarra'],
    ].map(([nombre, paloma, ...escudo], i) => ({
      id: `${i + 1}`.repeat(22),
      nombre,
      paloma,
      escudo,
    }));
    localStorage.setItem('jarro:amigos', JSON.stringify({ llave: 'x', lista }));
    amigos.conecta = () => {};
    await salta();
    const s = structuredClone(window.__game.get());
    Object.assign(s, { tips: ['*'], event: null, mode: 'libre', gold: 9999 });
    delete s.tutorial;
    s.seenNews = AVISOS.map((a) => a.id);
    s.palomar = { nivel: 2, paloma: 'aobr' };
    s.custom = { ...customOf(s), raven: true };
    for (let i = 0; i < 6 && window.__scene.model?.palomar?.nivel !== 2; i++) {
      window.__game.set(s);
      await salta();
    }
    amigos.lista = lista;
    amigos.dentro = true;
    amigos.aqui = new Set(lista.filter((_, i) => i !== 4).map((x) => x.id));
    window.__amigos = amigos;
    amigos.avisa();
  });
  return p;
};

/** Un recorte de la escena, con la vista en los nidos: `n` fotogramas de `w` × `h` a `z` píxeles por píxel. */
const torre = (p, { z, w, h, dx = 0, dy = 0, n = 1, posadas = false }) =>
  p.evaluate(
    async ({ z, w, h, dx, dy, n, posadas }) => {
      const espera = (ms) => new Promise((r) => setTimeout(r, ms));
      const sc = window.__scene;
      sc.weatherMode = 'clear';
      sc.camera.world = { x0: -3000, x1: 9000, y0: -3000, y1: 2000 };
      sc.resize(sc.cssW, sc.cssH, z);
      const c = sc.camera;
      for (let i = 0; i < 6; i++) {
        const q = sc.palomar
          .zonas({ x: c.px + c.vw / 2, y: c.py + c.vh / 2 })
          .find((x) => x.id === 'nidos');
        c.centerOn(q.x + q.w / 2 + dx, q.y + q.h / 2 + dy, false);
        await espera(150);
      }
      // (Quietas en su nido, para la foto.)
      if (posadas)
        for (const a of sc.palomar.vida.aves)
          if (a.posada && a.id !== 'mensajera') Object.assign(a, { modo: 'posada', queda: 1e9 });
      await espera(500);
      const fotos = [];
      const f = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const g = f.getContext('2d');
      const t0 = performance.now();
      for (let i = 0; i < n; i++) {
        await espera(Math.max(0, t0 + (i * 1000) / 12 - performance.now()));
        await new Promise((ok) =>
          requestAnimationFrame(() => {
            sc.render?.();
            const de = document.querySelector('.scene-canvas');
            const k = de.width / c.vw;
            const [a, l] = [(w / z) * k, (h / z) * k];
            g.imageSmoothingEnabled = false;
            // (Tan cerca, el cielo del fondo no entra en el lienzo.)
            g.fillStyle = '#28497f';
            g.fillRect(0, 0, w, h);
            g.drawImage(de, (de.width - a) / 2, (de.height - l) / 2, a, l, 0, 0, w, h);
            fotos.push([performance.now() - t0, f.toDataURL('image/png')]);
            ok();
          }),
        );
      }
      return fotos;
    },
    { z, w, h, dx, dy, n, posadas },
  );
const guarda = async (nombre, url) => {
  const v = await b.newPage({ viewport: { width: 840, height: 720 } });
  await v.setContent(`<body style="margin:0"><img src="${url}">`);
  await v.screenshot({ path: `${out}/paloma-${nombre}.jpg`, quality: 88 });
};
const reta = (p, si) =>
  p.evaluate((si) => {
    const a = window.__amigos;
    a.reto = si ? { de: a.lista[0].id, nombre: a.lista[0].nombre, codigo: 'BCDFG' } : null;
    a.avisa();
  }, si);

const escena = async () => {
  const p = await abre({ width: 1200, height: 900 }, 1);
  const una = { w: 840, h: 720, posadas: true };
  await guarda('nidos', (await torre(p, { ...una, z: 5 }))[0][1]);
  await reta(p, true);
  await p.waitForTimeout(4500);
  await guarda('reto', (await torre(p, { ...una, z: 8, dy: 12 }))[0][1]);
  if (!gif) return;
  await reta(p, false);
  await p.waitForTimeout(2500);
  // Que echen todas a volar, y a media vuelta llega un reto.
  await p.evaluate(() => {
    window.__scene.palomar.vida.aves.forEach((a, i) => {
      if (a.modo === 'posada' && a.id !== 'carbon') a.queda = 1 + i * 0.5;
    });
    setTimeout(() => {
      const a = window.__amigos;
      a.reto = { de: a.lista[0].id, nombre: a.lista[0].nombre, codigo: 'BCDFG' };
      a.avisa();
    }, 4500);
  });
  const fotos = await torre(p, { z: 3, w: 960, h: 660, dy: -10, n: 110 });
  writeFileSync(`${out}/torre.json`, JSON.stringify(fotos.map(([t]) => Math.round(t))));
  fotos.forEach(([, url], i) =>
    writeFileSync(
      `${out}/torre-${String(i).padStart(3, '0')}.png`,
      Buffer.from(url.split(',')[1], 'base64'),
    ),
  );
};

/** La hoja de pintar, con la vista previa y los colores. */
const pinta = async () => {
  const p = await abre({ width: 420, height: 900 }, 2);
  const dale = (r) =>
    p.evaluate((r) => {
      [...document.querySelectorAll('button')]
        .find((x) =>
          new RegExp(r).test(`${x.getAttribute('aria-label') ?? ''}|${x.textContent.trim()}`),
        )
        ?.click();
      return new Promise((ok) => setTimeout(ok, 400));
    }, r);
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
  await dale('\\|Amigos');
  await dale('\\|Pintar$');
  await dale('\\|Lazo$');
  const foto = async (path) => {
    const clip = await p.evaluate(() => {
      const r = document.querySelector('.paloma-vista').getBoundingClientRect();
      return { x: 0, y: Math.min(r.top - 14, 900 - 360 - 64), width: 420, height: 360 };
    });
    await p.screenshot({
      path: `${out}/${path}`,
      clip,
      ...(/jpg/.test(path) ? { quality: 88 } : {}),
    });
  };
  await foto('paloma-pinta.jpg');
  if (!gif) return;
  const pasos = [
    ['Cuerpo', 'Blanco'],
    ['Cuello', 'Rosa'],
    ['Alas', 'Morado'],
    ['Lazo', 'Oro'],
    ['Cuerpo', 'Verde'],
    ['Alas', 'Oro'],
    ['Cuello', 'Blanco'],
    ['Lazo', 'Rojo'],
    ['Cuerpo', 'Noche'],
    ['Alas', 'Azul'],
    ['Cuello', 'Oro'],
  ];
  let i = 0;
  const marca = () => foto(`pinta-${String(i++).padStart(3, '0')}.png`);
  await marca();
  for (const [z, c] of pasos) {
    await dale(`\\|${z}$`);
    await marca();
    await dale(`^${c}\\|`);
    await marca();
  }
};

await Promise.all([escena(), pinta()]);
await b.close();
