// Fotos sueltas de las tomas (para elegir encuadre o para un plan), en OBRA/look/tomas/<toma>.png:
//   node tools/trailer/grabar/fotos.mjs <toma[@fotograma]…>        (PELICULA=lanzamiento, para ver las cámaras de aquel)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { carpeta } from '../rutas.mjs';
import { png, taberna } from './taberna.mjs';

const dir = carpeta('look', 'tomas');
const { page, fin } = await taberna({ save: 'dia-303', seed: 11 });
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
await page.evaluate((p) => (window.__pelicula = p), process.env.PELICULA ?? '');
for (const f of ['./tomas.js', './tomas-plan.js'])
  await page.evaluate(readFileSync(new URL(f, import.meta.url), 'utf8'));
for (const x of process.argv.slice(2)) {
  const [toma, f = '1'] = x.split('@');
  try {
    await page.evaluate(
      async ([t, f]) => {
        const vertical = window.__tomas[t]?.v;
        await window.__toma0(t, vertical ? 720 : 1280, vertical ? 1280 : 720, 2);
        window.__cine.alta(await window.__tomaSalta(0, f));
      },
      [toma, Number(f)],
    );
    await png(page, () => window.__cine.foto(), join(dir, `${toma}.png`));
    console.log('ok', x);
  } catch (e) {
    console.log('FALLA', x, String(e.message).slice(0, 300));
    process.exitCode = 1;
  }
}
await fin();
