// Filma tomas de la taberna (tomas.js y tomas-plan.js) a 1080p60 y sin pérdidas, en OBRA/cap/<película>:
//   node tools/trailer/grabar/filma.mjs <lanzamiento|gameplay|…> <toma…> [--previa] [--desde f] [--hasta f]
// Cada fotograma: el color del plano y, en el alfa, la cercanía (para desenfocar en el montaje). Al lado, un .json con las cámaras
// y los sonidos que ha pedido el juego. --previa: pequeña y un fotograma de cada cuatro, para mirar el movimiento.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { carpeta } from '../rutas.mjs';
import { taberna } from './taberna.mjs';

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { previa: { type: 'boolean' }, desde: { type: 'string' }, hasta: { type: 'string' } },
});
const [pelicula, ...tomas] = positionals;
const [W, H, CADA] = o.previa ? [480, 270, 4] : [1920, 1080, 1];
const SS = 2; // (se pinta al doble y se reduce)
const DESDE = Number(o.desde ?? 0);
const HASTA = Number(o.hasta ?? Infinity);
const dir = carpeta('cap', pelicula, ...(o.previa ? ['previa'] : []));
const lee = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

for (const toma of tomas) {
  const salida = join(dir, toma + (DESDE ? `@${DESDE}` : ''));
  let ff = null;
  const alLlegar = async (_url, b) => {
    if (!ff.stdin.write(b)) await once(ff.stdin, 'drain');
  };
  const t0 = Date.now();
  const { page, fin } = await taberna({ save: 'dia-303', alLlegar, seed: 11 });
  try {
    page.on('pageerror', (e) => console.log('ERR', toma, e.message));
    await page.evaluate((p) => (window.__pelicula = p), pelicula);
    for (const f of ['./tomas.js', './tomas-plan.js']) await page.evaluate(lee(f));
    const n = await page.evaluate(([t, w, h, ss]) => window.__toma0(t, w, h, ss), [toma, W, H, SS]);
    ff = spawn(
      'ffmpeg',
      // prettier-ignore
      ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(60 / CADA), '-i', '-', '-vf', 'vflip',
        '-c:v', 'ffv1', '-level', '3', '-g', '1', '-slices', '4', '-pix_fmt', 'bgra', salida + '.mkv'],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
    if (DESDE > 0) await page.evaluate((b) => window.__tomaSalta(0, b), DESDE - 1);
    let hechos = 0;
    for (let f = DESDE; f < Math.min(n, HASTA); f += CADA, hechos++)
      await page.evaluate(([f, cada]) => window.__tomaF(f, cada), [f, CADA]);
    ff.stdin.end();
    await once(ff, 'close');
    writeFileSync(salida + '.json', await page.evaluate(() => JSON.stringify(window.__tomaFin())));
    console.log(`${toma}: ${hechos} fotogramas en ${Math.round((Date.now() - t0) / 1000)} s`);
  } catch (e) {
    console.log('FALLA', toma, String(e.stack ?? e).slice(0, 700));
    process.exitCode = 1;
  }
  await fin();
}
