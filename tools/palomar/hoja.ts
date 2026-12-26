/** Hoja de contacto de los dibujos: `node tools/textos/esbuild.mjs tools/palomar/hoja.ts palomar <salida.png> [escala]`. */
import { writeFileSync } from 'node:fs';
import { P } from '../../src/art/palette';
import { PixelBuffer } from '../../src/art/pixel';
import { shield } from '../../src/world/props';
import { png } from '../visor-png';
import { RAZA_IDS, cosas, nidoTira, palomaTira } from './aves';
import { TEJADO, huecosTejado, palomarTejado, torreon } from './dibujo';

const [salida, escala = '4'] = process.argv.slice(2);
const b = new PixelBuffer(560, 300);
b.rect(0, 0, 560, 300, '#3f6ea8');
const escudo = shield('#a22633', '#3e2731', 'jarra');
[0, 1, 2, 3].forEach((nivel, i) => {
  const img = palomarTejado({ nivel, escudo, color: P.wine, oscuro: P.plum });
  b.blit(img, 4 + i * 138, 2);
  if (nivel === 2)
    huecosTejado().forEach((h, k) => {
      if (k > 30) return;
      const r = RAZA_IDS[(k * 3) % 5]!;
      const on = k % 3 === 0;
      if (on) b.rect(4 + i * 138 + h.x + 1, 2 + h.y + 1, 5, 6, P.amber);
      b.blit(nidoTira(r)[on ? k % 5 : 5]!, 4 + i * 138 + h.x, 2 + h.y + 1);
      b.rect(4 + i * 138 + h.x + 2, 2 + h.y + 9, 3, 2, [P.red, P.sky, P.lime, P.gold][k % 4]!);
    });
});
b.blit(torreon(), 470, 166);
RAZA_IDS.forEach((r, j) => {
  const t = palomaTira(r);
  b.blit(t.img.crop(0, 0, t.w * t.n, t.h), 4, 172 + j * 15);
  b.rect(130, 172 + j * 15, 80, 10, P.black);
  nidoTira(r).forEach((f, k) => b.blit(f, 132 + k * 10, 174 + j * 15));
});
const c = cosas();
b.blit(c.carta, 220, 180);
b.blit(c.gaceta, 232, 180);
b.blit(c.pluma, 246, 180);
void TEJADO;
writeFileSync(salida!, png(b, Number(escala)));
