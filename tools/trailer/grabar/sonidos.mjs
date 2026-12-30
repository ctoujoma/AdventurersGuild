// Saca los sonidos del propio juego, uno a uno, a OBRA/sonido/sfx/<nombre>.f32 (estéreo, 48 kHz, coma flotante).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { carpeta } from '../rutas.mjs';
import { empaqueta } from './empaqueta.mjs';
import { chromium } from './navegador.mjs';

// Cada uno, con los segundos que dura.
// prettier-ignore
const SONIDOS = { roar: 3, thunder: 5, horn: 4, boom: 3, impact: 3, hit: 1.5, swing: 1, whoosh: 1.5, thud: 1.5, zap: 1.5, arrow: 1, holy: 3, parry: 2, para_azul: 2, para_naranja: 2, para_amarillo: 2, hammer: 1.5, build: 2, coin: 1.5, cheer: 4, purr: 3, creak: 2, sparks: 2, chain: 2, splash: 1.5, burbujas: 2, shimmer: 3, fanfare: 4, bell: 3, hiss: 2, lute: 3, tac: 1, open: 1, squeak: 1, caw: 2, night: 4, dawn: 4, depart: 4 };
const dir = carpeta('sonido', 'sfx');
const entrada = fileURLToPath(new URL('./sonidos.ts', import.meta.url));
const b = await chromium.launch();
const p = await b.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addScriptTag({ path: await empaqueta(entrada, { web: true }) });
for (const [nombre, segundos] of Object.entries(SONIDOS)) {
  const datos = await p.evaluate(([n, s]) => window.suena(n, s), [nombre, segundos]);
  writeFileSync(join(dir, nombre + '.f32'), Buffer.from(datos, 'base64'));
}
await b.close();
console.log(Object.keys(SONIDOS).length, 'sonidos en', dir);
