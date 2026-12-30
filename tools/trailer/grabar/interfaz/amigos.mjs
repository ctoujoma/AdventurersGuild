// Dos jugadores inventados en el puente local: el de la partida grande visita a otro.
import { readFileSync } from 'node:fs';
import { partida } from '../../rutas.mjs';
const espera = (p, ms) => p.waitForTimeout(ms);
/** Prepara una página del servidor de desarrollo con su partida, su taberna y su apodo. */
export async function jugadorDe(p, { apodo, casa, save, nivel = 3 }) {
  await p.evaluate(
    async ({ apodo, casa, raw, nivel }) => {
      const espera = (ms) => new Promise((r) => setTimeout(r, ms));
      const salta = async () => {
        for (let i = 0; i < 6; i++) {
          [...document.querySelectorAll('button')]
            .find((x) =>
              /^(Skip|Open the tavern|Next|Continue|OK|Got it|Close what's new)$/.test(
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
      const s = parseSave(raw);
      Object.assign(s, { tips: ['*'], event: null, reports: [], raid: null });
      delete s.tutorial;
      delete s.premios;
      s.seenNews = AVISOS.map((a) => a.id);
      s.palomar = { nivel, paloma: 'aobr', abierto: true, at: 1 };
      s.custom = { ...customOf(s), ...casa };
      window.__game.set(s);
      await espera(500);
      window.__amigos.ponApodo(apodo);
      await salta();
    },
    { apodo, casa, raw: readFileSync(partida(save), 'utf8'), nivel },
  );
  await p.waitForFunction(() => window.__amigos.codigo && window.__amigos.conVisitas, null, {
    timeout: 30000,
  });
}
/** `a` se lo pide a `b`, `b` dice que sí, y se espera a que se vean. */
export async function hazlosAmigos(a, b) {
  const suyo = await b.evaluate(() => window.__amigos.codigo);
  await a.evaluate((c) => window.__amigos.pide(c), suyo);
  await b.waitForFunction(() => window.__amigos.piden.length, null, { timeout: 20000 });
  await b.evaluate(() => window.__amigos.acepta(window.__amigos.piden[0]));
  await a.waitForFunction(() => window.__amigos.lista.length && window.__amigos.aqui.size, null, {
    timeout: 20000,
  });
  await b
    .waitForFunction(() => window.__visitas.sobra, null, { timeout: 60000 })
    .catch(() => console.log('sin sobra'));
  await espera(b, 600);
}
