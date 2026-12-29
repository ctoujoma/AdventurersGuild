// Tráiler v2: las piezas sueltas, a tamaño nativo: escudos de las ligas, legendarias, fichas de
// especiales y reacciones, la paloma y las fotos de las bandas.
// `node tools/textos/esbuild.mjs tools/trailer/v2/piezas.ts pz <carpeta>`
import { mkdirSync, writeFileSync } from 'node:fs';
import type { PixelBuffer } from '../../../src/art/pixel';
import { LEGENDS } from '../../../src/art/legendaries';
import { itemFrames } from '../../../src/art/items';
import { ARBOLES } from '../../../src/core/arboles';
import { RANKS } from '../../../src/core/balance';
import { setBeta } from '../../../src/core/motor/beta';
import { CREST_COLORS } from '../../../src/data/custom';
import { LEYENDAS } from '../../../src/data/hilos';
import { setLang } from '../../../src/textos';
import { pintaFicha } from '../../../src/ui/arbolArte';
import { hex, iconoNodo, tonoDe } from '../../../src/ui/nodos';
import { rankShield } from '../../../src/world/props';
import { fotoBanda } from '../../../src/world/visor/fotoBanda';
import { palomaTira } from '../../../src/world/rooms/palomar/aves';
import { png } from '../../visor-png';

setBeta(true);
setLang('en');
const dir = process.argv[2]!;
mkdirSync(dir, { recursive: true });
const saca = (n: string, b: PixelBuffer) => writeFileSync(`${dir}/${n}.png`, png(b, 1));
const col = CREST_COLORS[Object.keys(CREST_COLORS)[0] as keyof typeof CREST_COLORS];
RANKS.forEach((_, i) =>
  [1, 2, 3].forEach((p) =>
    saca(`liga-${i}-${p}`, rankShield(col.field, col.dark, 'jarra', { rango: i, paso: p })),
  ),
);
console.log('ligas', RANKS.map((r) => r.id).join(' '));
let n = 0;
const vistos = new Set<string>();
for (const a of Object.values(ARBOLES)) {
  for (const x of Object.values(a as object).flat(3) as { k?: string }[]) {
    if (x?.k !== 'especial' && x?.k !== 'reaccion') continue;
    const nodo = x as Parameters<typeof tonoDe>[0];
    const id = 'ataque' in nodo ? nodo.ataque : 'respuesta' in nodo ? nodo.respuesta : '';
    if (vistos.has(id as string)) continue;
    vistos.add(id as string);
    saca(
      `ficha-${x.k === 'especial' ? 'E' : 'R'}-${tonoDe(nodo)}-${id}`,
      pintaFicha(
        {
          forma: x.k === 'especial' ? 'E' : 'R',
          tinte: 'hecho',
          color: hex(tonoDe(nodo)),
          icono: iconoNodo(nodo),
          banda: true,
        },
        'vivo',
      ),
    );
    n++;
  }
}
console.log('fichas', n);
// Las armas legendarias (las de `LEYENDAS`; su dibujo, por su nombre de origen).
Object.keys(LEYENDAS).forEach((id, k) => {
  const limpio = (x: string) =>
    x
      .normalize('NFD')
      .replace(/[^\w ]/g, '')
      .replace(/ /g, '_')
      .toLowerCase();
  const u = Object.keys(LEGENDS).find((x) => limpio(x) === id);
  if (!u) return console.log('sin dibujo', id);
  itemFrames('espada', 4, 0, u, 32).forEach((b, f) =>
    saca(`ley-${String(k).padStart(2, '0')}-${String(f).padStart(2, '0')}`, b),
  );
});
saca('paloma', palomaTira('blanca').img as unknown as PixelBuffer);
console.log('paloma', palomaTira('blanca').w, palomaTira('blanca').h, palomaTira('blanca').n);
for (let i = 0; i < 6; i++) fotoBanda(i).forEach((b, k) => saca(`banda-${i}-${k}`, b));
