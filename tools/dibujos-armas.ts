/** Las armas dibujadas (modelos por calidad y legendarias): `node tools/textos/esbuild.mjs tools/dibujos-armas.ts dibarmas salida.json`. */
import { writeFileSync } from 'node:fs';
import { itemIcon } from '../src/art/items';
import { toHex, alpha } from '../src/art/pixel';
import { HILO_IDS, LEYENDA_IDS } from '../src/data/hilos';
import { t } from '../src/textos';

const px = (b: ReturnType<typeof itemIcon>) =>
  Array.from(b.data, (c) => (alpha(c) ? toHex(c) : null));
const out = {
  modelos: HILO_IDS.map((id) => ({
    id,
    nombre: t(`recetas.recetas.${id}.nombre`),
    px: ([0, 1, 2, 3] as const).map((r) => px(itemIcon(id, r))),
  })),
  legendarias: LEYENDA_IDS.map((id) => {
    const nombre = t(`objetos.equipo.${id}.nombre`);
    return { id, nombre, px: [px(itemIcon('espada', 4, 0, nombre))] };
  }),
};
writeFileSync(process.argv[2]!, JSON.stringify(out));
