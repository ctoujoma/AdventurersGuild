/**
 * Las imágenes del aviso de novedades de la expedición con amigos (840 × 720), del juego de verdad con tres
 * jugadores inventados. Con el puente en local (`puente/README.md`) y el juego servido contra él
 * (`VITE_PUENTE=ws://localhost:8787 npx vite --port 4174`):
 *   node tools/shots/juntos-novedades.mjs <carpeta>
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const [out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const [ANCHO, ALTO] = [420, 900];

const b = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const abre = async (apodo, casa) => {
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
    async ({ apodo, casa }) => {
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
      window.__amigos = (await import('/src/platform/amigos.ts')).amigos;
      window.__juntos = (await import('/src/platform/compartidas.ts')).compartidas;
      window.__viaje = await import('/src/core/compartida.ts');
      const { generateHero } = await import('/src/core/generate.ts');
      const { Rng } = await import('/src/core/rng.ts');
      await salta();
      const s = structuredClone(window.__game.get());
      Object.assign(s, { tips: ['*'], event: null, mode: 'libre', gold: 1480, reports: [] });
      delete s.tutorial;
      delete s.premios;
      s.quests = s.quests.filter((q) => !q.chain);
      s.seenNews = AVISOS.map((a) => a.id);
      s.palomar = { nivel: 3, paloma: 'aobr' };
      s.food = 120;
      const rng = new Rng(`novedades-${apodo}`);
      s.heroes = Array.from({ length: 6 }, (_, i) => ({
        ...generateHero(rng, `h${i + 1}`, { rank: 3, tab: 3, usedNames: [] }),
        ...{ lvl: 12, status: 'ok' },
      }));
      s.custom = { ...customOf(s), ...casa };
      window.__game.set(s);
      await espera(400);
      window.__amigos.ponApodo(apodo);
      await salta();
    },
    { apodo, casa },
  );
  await p.waitForFunction(() => window.__amigos.codigo && window.__amigos.conCompartidas);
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
const foto = (p, nombre, y) =>
  p.screenshot({
    ...{ path: `${out}/juntos-${nombre}.jpg`, quality: 88 },
    clip: { x: 0, y, width: 420, height: 360 },
  });
const arriba = (p, q) =>
  p.evaluate((q) => document.querySelector(q).getBoundingClientRect().top, q);

const [nerea, lucia, tomas] = await Promise.all([
  abre('Nerea', { name: 'La Olla Rota', color: 'bosque', symbol: 'jarra' }),
  abre('Lucía', { name: 'El Ganso Dorado', color: 'noche', symbol: 'dragon' }),
  abre('Tomás', { name: 'La Última Ronda', color: 'vino', symbol: 'estrella' }),
]);
const todos = [nerea, lucia, tomas];
const suyo = await nerea.evaluate(() => window.__amigos.codigo);
for (const p of [lucia, tomas]) {
  await p.evaluate((c) => window.__amigos.pide(c), suyo);
  await nerea.waitForFunction(() => window.__amigos.piden.length);
  await nerea.evaluate(() => window.__amigos.acepta(window.__amigos.piden[0]));
}
await nerea.waitForFunction(() => window.__amigos.aqui.size === 2);
await Promise.all(todos.map((p) => dale(p, '\\|Vale$')));
// (Lo que tarda es dibujar: las tabernas, paradas.)
for (const p of todos) await p.evaluate(() => window.__scene.stop());

/** Abre algo de la expedición, y elige héroes. */
const ve = async (p, juntos) => {
  await p.evaluate((juntos) => window.__game.go({ juntos }), juntos);
  await p.waitForTimeout(900);
};
const elige = (p, q, n) =>
  p.evaluate(
    async ({ q, n }) => {
      for (let i = 0; i < n; i++) {
        document.querySelector(`${q}[aria-pressed="false"]`).click();
        await new Promise((r) => setTimeout(r, 80));
      }
    },
    { q, n },
  );
const viaje = () => window.__juntos.de(window.__game.get())[0];

await ve(nerea, { que: 'prepara' });
await elige(nerea, '.juntos-amigos button', 2);
await dale(nerea, 'Invitar a');
await nerea.waitForFunction(viaje);
await nerea.waitForTimeout(400);
await elige(nerea, '.pick', 2);
const id = await nerea.evaluate(`(${viaje})().id`);
for (const p of [lucia, tomas]) {
  await p.waitForFunction(viaje);
  await ve(p, { que: 'une', id });
  await elige(p, '.pick', 2);
  await p.waitForTimeout(400);
}
await dale(lucia, '\\|Listo$');
await nerea.waitForTimeout(500);
await foto(nerea, 'invita', (await arriba(nerea, '.juntos-hoja .grupos')) - 4);
for (const p of [nerea, tomas]) await dale(p, '\\|Listo$');
await nerea.waitForTimeout(600);
await dale(nerea, 'En marcha');
await nerea.waitForFunction(`(${viaje})()?.viaje`);

/** Adelanta el viaje hasta la primera pelea, o hasta que pregunten algo. */
const salta = async (que) => {
  await nerea.evaluate((que) => {
    const { avanza } = window.__viaje;
    const m = window.__juntos.de(window.__game.get())[0];
    window.__juntos.cambia(m, (v0) => {
      let v = v0;
      for (let i = 0; i < 900 && !v.e.llego; i++) {
        const antes = v.e.log.length;
        v = avanza(v, (v.e.hours + 1) * 15).v;
        if (que === 'pelea' ? v.e.log.slice(antes).some((l) => l.fight) : v.e.pending) break;
      }
      return v;
    });
  }, que);
  await nerea.waitForTimeout(1200);
};
await salta('pregunta');
for (const p of todos) await ve(p, { que: 've', id });
const vota = (p, i) =>
  p.evaluate(
    (i) => document.querySelectorAll('.exp-option:not([disabled]):not(.is-off)')[i].click(),
    i,
  );
await vota(lucia, 0);
await vota(tomas, 1);
await nerea.waitForTimeout(1500);
await nerea.evaluate(() =>
  document.querySelector('.exp-option').scrollIntoView({ block: 'center' }),
);
await nerea.waitForTimeout(300);
await foto(nerea, 'vota', (await arriba(nerea, '.exp-option')) - 66);
await vota(nerea, 1);
await nerea.waitForTimeout(1500);

await tomas.context().close();
await nerea.waitForTimeout(1200);
await nerea.evaluate(() =>
  document.querySelector('.juntos-paso').scrollIntoView({ block: 'center' }),
);
await nerea.waitForTimeout(300);
await foto(nerea, 'ritmo', (await arriba(nerea, '.juntos-paso')) - 210);

await salta('pelea');
await nerea.evaluate((id) => {
  window.__game.go({ juntos: { que: 've', id }, pelea: true });
}, id);
await nerea.waitForTimeout(3000);
for (let i = 0; i < 4; i++) await dale(nerea, '\\|Entendido$');
await nerea.waitForTimeout(1500);
// (Varias: se elige una en la que nadie esté en blanco por un golpe.)
for (let i = 1; i <= 5; i++) {
  await foto(nerea, `pelea-${i}`, 400);
  await nerea.waitForTimeout(450);
}
await b.close();
