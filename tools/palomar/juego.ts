/**
 * Boceto de El Palomar dentro de la escena de verdad, solo para las capturas de la página de
 * decisiones: con `npx vite`, `/tools/palomar/juego.html#debug`. No cambia nada de `src/`: al
 * arrancar añade el dibujo a la escena en memoria. `window.__palomar` dice qué enseñar.
 */
import { Vector3 } from 'three';
import { ROOM_COST } from '../../src/core/balance';
import { ROOMS } from '../../src/data/rooms';
import type { PixelBuffer } from '../../src/art/pixel';
import { P } from '../../src/art/palette';
import { GROUND } from '../../src/world/geometry';
import { bunting, flowerPot, shield } from '../../src/world/props';
import {
  CELL_W,
  DEPTH,
  colX,
  floorY,
  roofLift,
  roofRuns,
  type RoomsLayout,
} from '../../src/world/rooms/layout';
import { RoomScene } from '../../src/world/rooms/RoomScene';
import { ART } from '../../src/world/rooms/salas';
import {
  BLIND,
  FREE,
  MID,
  WALL,
  at,
  ceilingGlow,
  hung,
  lantern,
  thick,
} from '../../src/world/rooms/salas/kit';
import { scaleAt } from '../../src/world/rooms/view3d';
import type { SceneModel } from '../../src/world/scene';
import { NIDO, RAZA_IDS, nidoTira } from './aves';
import {
  TEJADO,
  anida,
  casillero,
  huecosSala,
  huecosTorreon,
  palomarTejado,
  paredSala,
  saco,
  torreon,
  type Hueco,
} from './dibujo';
import { buzon, carro, linterna, muestra, salaNidos, salaPosta, salaRetos } from './torre';

/** En la sala y el torreón, unos cuantos amigos ya pintados (en el tejado los pone la página). */
const COLORES = [P.red, P.sky, P.leaf, P.gold, P.rose];
function puebla(b: PixelBuffer, hs: Hueco[]) {
  hs.forEach((h, i) => {
    if ((i * 7) % 5 > 2) return;
    const on = (i * 5) % 3 === 0;
    const ave = nidoTira(RAZA_IDS[i % 5]!)[on ? NIDO.frente : NIDO.duerme]!;
    anida(b, h, ave, on, COLORES[(i * 3) % 5]!);
  });
}

interface Que {
  sitio: 'torre' | 'tejado' | 'sala' | 'torreon' | '';
  nivel: number;
  col: number;
}
declare global {
  interface Window {
    __palomar: Que;
    __palomarEn?: { x: number; base: number; z: number; w: number; h: number };
  }
}
window.__palomar ??= { sitio: '', nivel: 2, col: 1 };

/** (La de `RoomScene.ts`, que no se exporta.) */
const FUERA = [0.3, 0.28, 0.42];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const proto = RoomScene.prototype as any;
const yard = proto.yard;
proto.yard = function (L: RoomsLayout, model: SceneModel) {
  yard.call(this, L, model);
  const q = window.__palomar;
  const { field, dark, symbol } = model.crest;
  const pon = (img: PixelBuffer, x: number, base: number, z: number, o = {}) => {
    window.__palomarEn = { x, base, z, w: img.w, h: img.h };
    this.figure(this.world, img, x, base, z, FUERA, 1, o);
  };
  const luz = (x: number, y: number, z: number, r: number, power: number) =>
    this.lamps.push({
      pos: new Vector3(x, GROUND - y, -z + 12),
      glow: new Vector3(x, GROUND - y, -z),
      r,
      color: [255, 178, 102],
      power,
      flicker: 0.1,
      zone: [x - r, GROUND - y - r, x + r, GROUND - y + r],
      seed: x,
      fire: false,
      halo: 0,
      outdoor: true,
      night: true,
    });
  if (q.sitio === 'torre') {
    // La casa de postas: el corte lo pinta el juego; aquí, el remate y lo de fuera.
    const ruina = q.nivel < 1;
    const cx = colX(L.b, 0) + CELL_W;
    const base = floorY(3) - 34;
    pon(linterna(model.look?.roof, ruina, q.nivel > 2), cx, base, DEPTH / 2);
    const lado = colX(L.b, 2) + 8;
    if (!ruina) {
      luz(cx, base - 36, DEPTH / 2, 60, 1.1);
      pon(carro(), lado + 58, GROUND, 14);
      pon(muestra(), lado + 14, GROUND - 58, 4);
      pon(buzon(), lado + 14, GROUND, 6);
      if (q.nivel > 2) {
        pon(bunting(100, '#a22633', '#feae34'), lado + 54, GROUND - 66, 20);
        pon(flowerPot('p1'), lado + 104, GROUND, 6);
      }
      luz(lado + 14, GROUND - 60, 4, 80, 1.1);
    }
  } else if (q.sitio === 'tejado') {
    const img = palomarTejado({
      nivel: q.nivel,
      escudo: shield(field, dark, symbol),
      color: field,
      oscuro: dark,
      tejado: model.look?.roof,
    });
    // Un poco a la derecha: el alero de la sala de al lado no lo pisa.
    const x = colX(L.b, q.col) + CELL_W / 2 + 9;
    const suyas = L.b.rooms.filter(
      (r) => r.type !== 'torre' && q.col >= r.col && q.col < r.col + r.w && r.floor < 9,
    );
    const base = floorY(Math.max(...suyas.map((r) => r.floor + r.h)));
    const F = roofRuns(L);
    // La tabla de vuelo, a la altura de lo más alto del tejado que tiene debajo.
    const alto = Math.max(...[-58, 0, 58].map((d) => roofLift(F, x + d, base)));
    const z = DEPTH / 2;
    const k = scaleAt(z);
    const pie = base - alto - 2 + (TEJADO.h - TEJADO.suelo - 6) / k;
    pon(img, x, pie, z, { box: true, thick: 20, mat: 'madera' });
    if (q.nivel > 0) {
      const y = pie - (TEJADO.h - TEJADO.suelo + 8) / k;
      luz(x - 58 / k, y, z, 70, 1.2);
      if (q.nivel > 1) luz(x + 58 / k, y, z, 70, 1.2);
    }
  } else if (q.sitio === 'torreon') {
    const img = torreon(model.look?.roof);
    puebla(img, huecosTorreon());
    pon(img, L.right + 78, GROUND, 40);
  }
};

const PALOMAR = 'palomar' as keyof typeof ROOMS;
ROOMS[PALOMAR] = {
  name: 'El Palomar',
  desc: 'Tus amigos, el tablón y la gaceta.',
  maxW: 1,
  maxH: 1,
  place: 'libre',
  unique: true,
};
ROOM_COST[PALOMAR] = [0, 60, 250];
ART[PALOMAR] = {
  wall: (b) => {
    paredSala(b);
    puebla(b, huecosSala(b.w, b.h));
  },
  things: (room, w) => [
    thick(at(casillero(P.sky), 26, WALL), 10, 'madera'),
    at(saco(), 92, FREE),
    hung(lantern(), 58, MID, 0, ceilingGlow(w, room.level, 3)),
  ],
};

for (const [id, art] of [
  ['palNidos', salaNidos()],
  ['palPosta', salaPosta],
  ['palRetos', salaRetos],
] as const) {
  const k = id as keyof typeof ROOMS;
  ROOMS[k] = { ...ROOMS[PALOMAR], maxW: 2 };
  ROOM_COST[k] = [0, 60, 250, 900];
  ART[k] = art;
  (BLIND as Set<string>).add(id);
}

await import('../../src/main');
