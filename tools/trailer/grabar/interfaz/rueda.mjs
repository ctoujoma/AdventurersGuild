// Graba escenas de la interfaz (escenas.mjs):
//   node tools/trailer/grabar/interfaz/rueda.mjs <escena…> --fotos 0,30,60 [--paso n]   fotos de prueba → OBRA/look/interfaz
//   node tools/trailer/grabar/interfaz/rueda.mjs <escena…> --borrador                  entera y a 1×, para montar → OBRA/cap/ui
//   node tools/trailer/grabar/interfaz/rueda.mjs <escena…>                             la buena: los trozos de rangos.json, a 2× o 3× → OBRA/cap/ui2x
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { ESCENAS } from './escenas.mjs';
import { abre, graba } from './motor.mjs';

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { fotos: { type: 'string' }, borrador: { type: 'boolean' }, paso: { type: 'string' } },
});
const solo = o.fotos ? new Set(o.fotos.split(',').map(Number)) : null;
const buena = !solo && !o.borrador;
const RANGOS = JSON.parse(readFileSync(new URL('./rangos.json', import.meta.url), 'utf8'));
for (const id of positionals) {
  const e = ESCENAS[id];
  const rangos = buena ? RANGOS[id] : null;
  if (!e || (buena && !rangos)) {
    console.log('FALLA', id, e ? 'no tiene trozos en rangos.json' : 'no hay esa escena');
    process.exitCode = 1;
    continue;
  }
  const M = await abre({ ...e.abre, ...(buena ? {} : { dpr: 1 }) });
  try {
    if (e.css) await M.page.addStyleTag({ content: e.css });
    await e.prepara?.(M);
    const n = solo ? Math.max(...solo) + 1 : buena ? Math.max(...rangos.map((r) => r[1])) : e.n;
    await graba(M, id, n, (g) => e.guion(g, M), {
      puntero: e.puntero ?? null,
      cada: e.cada && ((p, f) => e.cada(p, f, M)),
      jugador: e.jugador ?? null,
      solo,
      paso: Number(o.paso ?? 1),
      desde: o.borrador ? (e.desde ?? 0) : 0,
      rangos,
      esc: buena ? (e.abre.dpr ?? 2) : 1,
      dir: buena ? 'ui2x' : 'ui',
    });
  } catch (err) {
    console.log('FALLA', id, String(err.stack).slice(0, 500));
    process.exitCode = 1;
  }
  await M.fin();
}
process.exit();
