/**
 * Arte de la torre del vigía, encima del tejado: sin levantar, el solar con estacas y tablas;
 * en el nivel 1, la plataforma con su barandilla y un farol; en el 2, más alta, con tejadillo y
 * la campana de aviso; en el 3, con la almenara encendida, el pendón del gremio y la bandera.
 * En el 4 (solo vista), la torre de los vigías: de sillería, con almenas, reloj, chapitel dorado y
 * la gran almenara.
 * `towerLampY` dice a qué altura del dibujo va su luz.
 */
import { P } from '../../../art/palette';
import type { PixelBuffer } from '../../../art/pixel';
import { post, stoneWall } from '../../paint';
import * as Prop from '../../props';
import { W } from './kit';

const WOOD = [P.black, P.plum, P.bark, P.rust] as const;
const ROOF = P.wine;

/** La torre de sillería: alto del dibujo, fila de la almenara y la del adarve. */
const GRAND = { h: 136, lamp: 48, deck: 60 };

/** Fila (desde arriba del dibujo) donde va la luz: el farol o la almenara. */
export function towerLampY(level: number): number {
  return level >= 4 ? GRAND.lamp : level >= 3 ? 36 : level === 2 ? 24 : 14;
}

/** Alto de la plataforma (desde arriba del dibujo) y del dibujo entero, por nivel. */
const PLATFORM = [0, 16, 28, 40];
const HEIGHT = [14, 80, 100, 116];

export function watchtower(level: number, crest: { field: string; dark: string }): PixelBuffer {
  if (level <= 0)
    return Prop.piece(44, 14, (p) => {
      for (const dx of [2, 12, 29, 39]) post(p, dx, 2, 3, 12, WOOD);
      p.hline(2, 4, 40, P.tan);
      // Tablas apiladas esperando.
      for (let k = 0; k < 3; k++) {
        p.rect(14 + k, 11 - k * 2, 14, 2, k % 2 ? W[4]! : W[5]!);
        p.hline(14 + k, 11 - k * 2, 14, W[6]!);
      }
    });
  if (level >= 4) return grandTower(crest);
  const lvl = Math.min(3, level);
  const h = HEIGHT[lvl]!;
  const top = PLATFORM[lvl]!;
  const cx = 26;
  return Prop.piece(52, h, (p) => {
    // Patas con sus cruces y la escalera de mano en medio.
    post(p, cx - 18, top + 6, 4, h - top - 6, WOOD);
    post(p, cx + 14, top + 6, 4, h - top - 6, WOOD);
    for (let y = top + 14; y < h - 8; y += 14) {
      p.line(cx - 15, y, cx + 15, y + 11, P.bark);
      p.line(cx + 15, y, cx - 15, y + 11, P.bark);
    }
    for (let y = top + 8; y < h; y += 4) p.hline(cx - 3, y, 7, W[3]!);
    p.vline(cx - 4, top + 6, h - top - 6, W[4]!);
    p.vline(cx + 4, top + 6, h - top - 6, W[4]!);
    // La plataforma con su barandilla.
    p.rect(cx - 22, top, 44, 6, P.oak);
    p.hline(cx - 22, top, 44, P.clay);
    p.hline(cx - 22, top + 5, 44, P.bark);
    p.hline(cx - 22, top - 8, 44, W[4]!);
    for (const x of [cx - 22, cx - 11, cx, cx + 11, cx + 21]) p.vline(x, top - 8, 8, W[3]!);
    if (lvl === 1) {
      // Un farol colgado del poste de la barandilla.
      p.vline(cx + 11, top - 12, 4, W[3]!);
      p.blit(Prop.lanternBody(), cx + 7, top - 6);
      return;
    }
    // Postes del tejadillo y el tejadillo a dos aguas.
    const roofY = lvl >= 3 ? 12 : 0;
    p.vline(cx - 20, roofY + 14, top - roofY - 14, W[3]!);
    p.vline(cx + 19, roofY + 14, top - roofY - 14, W[3]!);
    p.poly(
      [
        [cx - 25, roofY + 15],
        [cx, roofY],
        [cx + 25, roofY + 15],
      ],
      ROOF,
    );
    // Hileras de tejas.
    for (let y = roofY + 4; y < roofY + 15; y += 3) {
      const hw = Math.floor(((y - roofY) / 15) * 25);
      for (let x = cx - hw + 1; x < cx + hw; x += 3) p.set(x, y, P.plum);
    }
    p.line(cx - 25, roofY + 15, cx, roofY, P.black);
    p.line(cx, roofY, cx + 25, roofY + 15, P.black);
    p.hline(cx - 24, roofY + 15, 49, P.plum);
    // La campana de aviso, colgada del caballete.
    const by = roofY + 16;
    p.vline(cx, roofY + 8, 8, P.slate);
    for (let j = 0; j < 6; j++) {
      const w = 3 + j;
      p.hline(cx - Math.floor(w / 2), by + j, w, j < 2 ? P.gold : P.orange);
    }
    p.hline(cx - 4, by + 6, 9, P.brick);
    if (lvl === 2) {
      p.blit(Prop.lanternBody(), cx + 12, top - 13);
      return;
    }
    // Nivel 3: bandera en lo alto, la almenara y el pendón del gremio colgando.
    p.vline(cx, 0, 12, P.black);
    p.rect(cx + 1, 0, 10, 6, crest.field);
    p.hline(cx + 1, 5, 10, crest.dark);
    p.set(cx + 10, 1, crest.dark);
    p.rect(cx - 17, top - 6, 9, 3, P.slate);
    p.hline(cx - 17, top - 6, 9, P.fog);
    p.vline(cx - 13, top - 3, 3, P.slate);
    p.rect(cx - 16, top - 8, 7, 2, P.orange);
    p.set(cx - 14, top - 9, P.gold);
    p.rect(cx + 8, top + 6, 10, 14, crest.field);
    p.vline(cx + 8, top + 6, 14, crest.dark);
    p.vline(cx + 17, top + 6, 14, crest.dark);
    for (let k = 0; k < 3; k++) p.hline(cx + 8 + k, top + 20 + k, 10 - k * 2, crest.field);
    p.rect(cx + 11, top + 10, 4, 4, P.gold);
  });
}

/** Teja azul del chapitel, de la sombra a la luz. */
const SLATE = [P.navy, P.ocean, P.sky] as const;

function grandTower(crest: { field: string; dark: string }): PixelBuffer {
  const { h, deck } = GRAND;
  const cx = 26;
  return Prop.piece(52, h, (p) => {
    // El fuste de piedra clara, algo más ancho abajo, con la sombra a la derecha.
    stoneWall(p, cx - 15, deck, 30, h - deck, 'torre-maestra', {
      ramp: [P.slate, P.steel, P.fog, P.fog, P.mist],
      bw: 8,
      bh: 5,
    });
    p.vline(cx - 15, deck, h - deck, P.white);
    for (let y = deck; y < h; y++) {
      p.set(cx + 14, y, P.slate);
      p.set(cx + 13, y, P.steel);
      if (y % 2) p.set(cx + 12, y, P.steel);
    }
    // Las cadenas de las esquinas y el talud.
    for (let y = deck + 14; y < h - 8; y += 10)
      for (const x of [cx - 16, cx + 10]) {
        p.rect(x, y, 6, 5, P.mist);
        p.hline(x, y, 6, P.white);
        p.hline(x, y + 4, 6, P.steel);
      }
    p.rect(cx - 18, h - 8, 36, 8, P.fog);
    p.hline(cx - 18, h - 8, 36, P.white);
    p.hline(cx - 18, h - 1, 36, P.slate);
    for (let x = cx - 14; x < cx + 18; x += 8) p.vline(x, h - 7, 6, P.steel);
    // El reloj, el pendón y las dos ventanas con luz.
    const cy = deck + 20;
    p.ellipse(cx, cy, 8, 8, P.amber);
    p.ellipse(cx, cy, 7, 7, P.gold);
    p.ellipse(cx, cy, 5.6, 5.6, P.white);
    for (let k = 0; k < 12; k += 3) {
      const a = (k * Math.PI) / 6;
      p.set(
        Math.round(cx - 0.5 + Math.cos(a) * 4.4),
        Math.round(cy - 0.5 + Math.sin(a) * 4.4),
        P.black,
      );
    }
    p.line(cx, cy, cx, cy - 4, P.black);
    p.line(cx, cy, cx + 2, cy + 1, P.black);
    p.set(cx, cy, P.red);
    const banner = deck + 32;
    p.hline(cx - 6, banner - 1, 12, P.gold);
    p.rect(cx - 5, banner, 10, 22, crest.field);
    p.vline(cx - 5, banner, 22, crest.dark);
    p.vline(cx + 4, banner, 22, crest.dark);
    for (let k = 0; k < 5; k++) p.hline(cx - 5 + k, banner + 22 + k, 10 - k * 2, crest.field);
    p.rect(cx - 2, banner + 6, 4, 5, P.gold);
    p.set(cx + 2, banner + 7, P.gold);
    p.set(cx + 2, banner + 9, P.gold);
    p.hline(cx - 2, banner + 5, 4, P.white);
    for (const x of [cx - 12, cx + 8]) {
      p.rect(x, banner + 4, 4, 9, P.plum);
      p.rect(x + 1, banner + 4, 2, 8, P.gold);
      p.vline(x + 1, banner + 5, 5, P.lemon);
      p.hline(x - 1, banner + 13, 6, P.white);
    }
    // El adarve: matacanes, almenas y su cenefa dorada.
    p.rect(cx - 22, deck - 2, 44, 7, P.fog);
    p.hline(cx - 22, deck - 2, 44, P.white);
    p.hline(cx - 22, deck + 1, 44, P.gold);
    p.hline(cx - 22, deck + 2, 44, P.rust);
    p.hline(cx - 22, deck + 4, 44, P.steel);
    for (let x = cx - 20; x < cx + 20; x += 6) {
      p.rect(x, deck + 5, 3, 4, P.steel);
      p.vline(x, deck + 5, 4, P.mist);
    }
    for (let x = cx - 22; x < cx + 20; x += 8) {
      p.rect(x, deck - 8, 4, 6, P.fog);
      p.hline(x, deck - 8, 4, P.white);
      p.vline(x + 3, deck - 7, 5, P.steel);
    }
    // El templete: columnas claras, la campana y la gran almenara al lado.
    for (const x of [cx - 16, cx + 13]) {
      p.rect(x, 32, 3, deck - 34, P.mist);
      p.vline(x, 32, deck - 34, P.white);
      p.vline(x + 2, 32, deck - 34, P.steel);
      p.rect(x - 1, 32, 5, 2, P.gold);
    }
    p.vline(cx + 5, 30, 5, P.slate);
    for (let j = 0; j < 7; j++) {
      const w = 3 + j;
      p.hline(cx + 5 - Math.floor(w / 2), 35 + j, w, j < 2 ? P.lemon : j < 5 ? P.gold : P.amber);
    }
    p.hline(cx + 1, 42, 9, P.brick);
    p.set(cx + 5, 43, P.gold);
    p.rect(cx - 12, deck - 9, 10, 3, P.amber);
    p.hline(cx - 13, deck - 10, 12, P.gold);
    p.rect(cx - 8, deck - 6, 3, 4, P.rust);
    p.rect(cx - 11, deck - 12, 8, 2, P.orange);
    p.rect(cx - 9, deck - 14, 4, 3, P.gold);
    p.set(cx - 8, deck - 15, P.lemon);
    // El chapitel de pizarra azul, con sus tejas y las aristas de oro.
    for (let y = 8; y < 30; y++) {
      const hw = Math.round(((y - 7) / 22) ** 1.35 * 20) + 1;
      for (let x = -hw; x <= hw; x++) {
        const row = Math.floor(y / 3);
        const joint = y % 3 === 0 && (x + row * 2 + 60) % 4 < 2;
        p.set(cx + x, y, joint ? SLATE[0] : x < -hw * 0.35 ? SLATE[2] : SLATE[1]);
      }
      p.set(cx - hw, y, P.gold);
      p.set(cx + hw, y, P.amber);
    }
    p.rect(cx - 22, 30, 45, 2, P.gold);
    p.hline(cx - 22, 31, 45, P.rust);
    // Una buhardilla con luz y la bandera en lo alto.
    p.rect(cx - 2, 20, 5, 6, P.mist);
    p.rect(cx - 1, 21, 3, 5, P.gold);
    p.hline(cx - 3, 19, 7, P.amber);
    p.vline(cx, 0, 9, P.gold);
    p.rect(cx + 1, 0, 11, 6, crest.field);
    p.hline(cx + 1, 5, 11, crest.dark);
    p.rect(cx + 9, 2, 3, 2, P.gold);
  });
}
