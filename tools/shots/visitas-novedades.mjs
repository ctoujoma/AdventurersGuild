/**
 * Las imágenes del aviso de novedades de las visitas (840 × 720), del juego de verdad con dos jugadores
 * inventados. Con el puente en local (`puente/README.md`) y el juego servido contra él
 * (`VITE_PUENTE=ws://localhost:8787 npx vite --port 4174`):
 *   node tools/shots/visitas-novedades.mjs <carpeta> [partida]
 * `partida`: la de la taberna que se visita, en JSON; sin ella, una recién empezada. Nunca la de un jugador.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const [out, partida] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const [ANCHO, ALTO] = [420, 900];

const b = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const abre = async (apodo, casa, raw) => {
  const c = await b.newContext({
    ...{ locale: 'es-ES', viewport: { width: ANCHO, height: ALTO }, deviceScaleFactor: 2 },
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => console.log('ERR', apodo, e.message));
  await p.addInitScript(() =>
    localStorage.setItem(
      'jarro:ajustes',
      JSON.stringify({ music: 0, sfx: 0, ambient: 0, speed: 1, pace: 1, beta: true }),
    ),
  );
  await p.goto('http://localhost:4174/#debug');
  await p.waitForFunction(() => window.__game && window.__scene?.layout, null, { timeout: 60000 });
  await p.waitForTimeout(600);
  await p.evaluate(
    async ({ apodo, casa, raw }) => {
      const espera = (ms) => new Promise((r) => setTimeout(r, ms));
      const salta = async () => {
        for (let i = 0; i < 6; i++) {
          [...document.querySelectorAll('button')]
            .find((x) =>
              /^(Saltar|Abrir la taberna|Seguir|Vale)$/.test(
                x.getAttribute('aria-label') ?? x.textContent.trim(),
              ),
            )
            ?.click();
          await espera(80);
        }
      };
      const { AVISOS } = await import('/src/core/novedades.ts');
      const { customOf } = await import('/src/core/custom.ts');
      const { parseSave } = await import('/src/platform/storage.ts');
      window.__amigos = (await import('/src/platform/amigos.ts')).amigos;
      window.__visitas = (await import('/src/platform/visitas.ts')).visitas;
      await salta();
      const s = raw ? parseSave(raw) : structuredClone(window.__game.get());
      Object.assign(s, { tips: ['*'], event: null, mode: 'libre', gold: 1480, reports: [] });
      delete s.tutorial;
      delete s.premios;
      s.quests = s.quests.filter((q) => !q.chain);
      s.seenNews = AVISOS.map((a) => a.id);
      s.palomar = { nivel: 2, paloma: 'aobr' };
      s.custom = { ...customOf(s), ...casa };
      window.__game.set(s);
      await espera(400);
      window.__amigos.ponApodo(apodo);
      await salta();
    },
    { apodo, casa, raw },
  );
  await p.waitForFunction(() => window.__amigos.codigo && window.__amigos.conVisitas);
  return p;
};
const dale = async (p, r) => {
  await p.evaluate(
    (r) =>
      [...document.querySelectorAll('button')]
        .find((x) =>
          new RegExp(r).test(`${x.getAttribute('aria-label') ?? ''}|${x.textContent.trim()}`),
        )
        ?.click(),
    r,
  );
  await p.waitForTimeout(500);
};
/** Abre El Palomar por una de sus zonas. */
const palomar = async (p, zona) => {
  await p.evaluate(() => window.__scene.focus('palomar:nidos'));
  await p.waitForTimeout(2500);
  const q = await p.evaluate((zona) => {
    const s = window.__scene;
    const c = s.camera;
    const z = s.palomar
      .zonas({ x: c.px + c.vw / 2, y: c.py + c.vh / 2 })
      .find((z) => z.id === zona);
    const a = s.screenOf(z.x + z.w / 2, z.y + z.h / 2);
    const r = s.canvas.getBoundingClientRect();
    return [a.x + r.left, a.y + r.top];
  }, zona);
  await p.mouse.click(...q);
  await p.waitForSelector('.palomar');
  await p.waitForTimeout(500);
};
const foto = (p, nombre, y) =>
  p.screenshot({
    ...{ path: `${out}/visitas-${nombre}.jpg`, quality: 88 },
    clip: { x: 0, y, width: 420, height: 360 },
  });
const arriba = (p, q) =>
  p.evaluate((q) => document.querySelector(q).getBoundingClientRect().top, q);

const [ana, bea] = await Promise.all([
  abre('Nerea', { name: 'La Olla Rota', color: 'bosque', symbol: 'jarra' }),
  abre(
    'Lucía',
    { name: 'El Ganso Dorado', color: 'noche', symbol: 'dragon', dog: true },
    partida && readFileSync(partida, 'utf8'),
  ),
]);
const suyo = await bea.evaluate(() => window.__amigos.codigo);
await ana.evaluate((c) => window.__amigos.pide(c), suyo);
await bea.waitForFunction(() => window.__amigos.piden.length);
await bea.evaluate(() => window.__amigos.acepta(window.__amigos.piden[0]));
await ana.waitForFunction(() => window.__amigos.lista.length && window.__amigos.aqui.size);
await Promise.all([dale(ana, '\\|Vale$'), dale(bea, '\\|Vale$')]);
await bea.waitForFunction(() => window.__visitas.sobra);
await bea.waitForTimeout(400);
// (Lo que tarda es dibujar: la de Lucía, parada mientras.)
await bea.evaluate(() => window.__scene.stop());

await palomar(ana, 'tejado');
await dale(ana, '\\|Amigos$');
await dale(ana, '^Ver a Lucía');
await foto(ana, 'ir', (await arriba(ana, '.visitar')) - 170);

await dale(ana, 'Visitar su taberna');
await ana.waitForSelector('.visita-velo.is-fuera', { timeout: 30000 });
await ana.waitForTimeout(1500);
// Se toca el salón (algo más abajo, junto a su ficha).
await ana.evaluate(() => {
  const c = window.__scene.camera;
  c.centerOn(c.px + c.vw / 2, c.py + c.vh / 2 - 75, false);
});
await ana.waitForTimeout(600);
await ana.mouse.click(ANCHO / 2, 520);
await ana.mouse.move(4, ALTO - 4);
await ana.waitForSelector('.visita-carta');
await ana.waitForTimeout(400);
await foto(ana, 'dentro', (await arriba(ana, '.visita-carta')) - 278);
await dale(ana, '^Cerrar');
await dale(ana, '\\|Firmar$');
await foto(ana, 'firma', (await arriba(ana, '.panel')) - 4);
await ana.evaluate(() => {
  window.__visitas.propina(25);
  window.__visitas.firma('perro');
});
await ana.waitForTimeout(800);
await ana.evaluate(() => window.__visitas.sal());
await ana.evaluate(() => window.__scene.stop());
await bea.evaluate(() => window.__scene.start());
await bea.waitForTimeout(1500);
await dale(bea, 'Quitar el aviso');
await palomar(bea, 'polea');
await foto(bea, 'cesta', (await arriba(bea, '.palomar')) - 130);
await b.close();
