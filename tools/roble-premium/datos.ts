/**
 * Los datos de la maqueta de la pasada de calidad de El Roble: los árboles de verdad
 * (`src/core/arboles.ts`) con sus nombres, textos, colores, iconos y precios. Los saca `monta.mjs`.
 */
import { ICONS, iconCells, iconInk, type IconId } from '../../src/art/intenciones';
import { ARBOLES, ramasDe } from '../../src/core/arboles';
import type { ClassId } from '../../src/core/party';
import { plantaDe, precioDe } from '../../src/core/roble';
import { CLASS_NAMES } from '../../src/data/labels';
import { t } from '../../src/textos';
import { hex, iconoNodo, nombreNodo, recargaDe, textoNodo, tonoDe } from '../../src/ui/nodos';
import { ORB_SETS } from '../../src/world/rooms/roble/orbes';

const usados = new Set<IconId>(['duda', 'candado', 'hecho', 'equis', 'mas', 'matraz']);
const clases = (Object.keys(ARBOLES) as ClassId[]).map((cls) => ({
  id: cls,
  nombre: CLASS_NAMES[cls].m,
  luz: ORB_SETS.frutos[cls],
  ramas: ramasDe(cls).map((r) => ({
    id: r,
    nombre: t(`peleas.ramas.${r}.nombre`),
    lema: t(`peleas.ramas.${r}.lema`),
  })),
  nodos: ARBOLES[cls].map((n) => {
    const icono = iconoNodo(n);
    if (icono) usados.add(icono);
    const tono = tonoDe(n);
    const p = precioDe(n);
    return {
      id: n.id,
      rama: n.rama ?? null,
      nivel: n.nivel,
      k: n.k,
      nombre: nombreNodo(n),
      texto: textoNodo(n),
      tipo:
        tono === 'gris'
          ? t(`ficha.habilidades.tipo.${n.k}`)
          : t('ficha.habilidades.tipo_color', {
              tipo: t(`ficha.habilidades.tipo.${n.k}`),
              color: t(`ficha.habilidades.color.${tono}`),
            }),
      color: hex(tono),
      icono,
      recarga: recargaDe(n),
      planta: plantaDe(n),
      oro: p.gold,
      dias: p.need,
      mats: p.mats,
    };
  }),
}));
const iconos: Record<string, unknown> = {};
for (const id of usados) {
  if (!(id in ICONS)) continue;
  const { w, h, at } = iconCells(id);
  const px: [number, number, number][] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = at(x, y);
      if (c) px.push([x, y, c === 'w' ? 1 : 0]);
    }
  iconos[id] = { w, h, px, ink: iconInk(id) };
}
console.log(JSON.stringify({ clases, iconos }));
