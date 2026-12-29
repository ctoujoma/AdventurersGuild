// Tráiler v2 (el de 1:20): el protagonista, el guerrero que pelea en las tomas, en retrato y de pie, de herido
// a leyenda. `node tools/textos/esbuild.mjs tools/trailer/v2/heroe.ts he <carpeta>`
import { mkdirSync, writeFileSync } from 'node:fs';
import type { GearMark } from '../../../src/art/heroes/gear';
import { renderHero } from '../../../src/art/heroes/hero';
import { renderPortrait } from '../../../src/art/portraits/portrait';
import { grupoMano, type HeroeMano } from '../../../src/core/campo';
import { setBeta } from '../../../src/core/motor/beta';
import { lookOf } from '../../../src/ui/view';
import { png } from '../../visor-png';

setBeta(true);
const dir = process.argv[2]!;
mkdirSync(dir, { recursive: true });
const pieza = (icon: GearMark['icon'], rarity: GearMark['rarity'], unique?: string): GearMark =>
  ({ icon, rarity, ...(unique ? { unique } : {}) }) as GearMark;
const ETAPAS: { gear?: GearMark[]; injured?: boolean }[] = [
  { injured: true },
  {},
  { gear: [pieza('espada', 0)] },
  { gear: [pieza('espada', 1), pieza('coraza', 1)] },
  { gear: [pieza('espada', 2), pieza('coraza', 2), pieza('capa', 2)] },
  { gear: [pieza('espada', 3), pieza('coraza', 3), pieza('capa', 3)] },
  {
    gear: [
      pieza('espada', 4, 'Mandoble de Hierronegro'),
      pieza('coraza', 4, 'Coraza de escamas de sierpe'),
      pieza('capa', 4, 'Capa de piel de ceniza'),
    ],
  },
];
const quien: HeroeMano[] = [
  { cls: 'guerrero', lvl: 20 },
  { cls: 'mago', lvl: 20 },
  { cls: 'clerigo', lvl: 20 },
  { cls: 'explorador', lvl: 20 },
];
grupoMano(quien).forEach((h, k) =>
  ETAPAS.forEach((m, i) => {
    if (k && i > 1) return;
    writeFileSync(`${dir}/cara-${k}-${i}.png`, png(renderPortrait(lookOf(h), m), 1));
    writeFileSync(`${dir}/cara-${k}-${i}c.png`, png(renderPortrait(lookOf(h), m, true), 1));
    writeFileSync(`${dir}/cuerpo-${k}-${i}.png`, png(renderHero(lookOf(h), m), 1));
  }),
);
