/**
 * Boceto de El Palomar dentro de la escena de verdad, solo para las capturas de la página de
 * decisiones: con `npx vite`, `/tools/palomar/juego.html#debug`. No cambia nada de `src/`: al
 * arrancar añade el dibujo a la escena en memoria. `window.__palomar` dice qué enseñar.
 */
import { Group, Mesh, Vector3 } from 'three';
import { ROOM_COST } from '../../src/core/balance';
import { ROOMS } from '../../src/data/rooms';
import { parseSave } from '../../src/platform/storage';
import type { PixelBuffer } from '../../src/art/pixel';
import { P } from '../../src/art/palette';
import { heroSprites } from '../../src/art/heroes/hero';
import { generateLook } from '../../src/art/heroes/look';
import { CLIMB_Z, FLIGHT_Z, flightArt, stepAt } from '../../src/world/rooms/stairs';
import { GROUND } from '../../src/world/geometry';
import { shield } from '../../src/world/props';
import {
  CELL_W,
  DEPTH,
  STAIR_W,
  colX,
  floorY,
  roofLift,
  roofRuns,
  type RoomsLayout,
} from '../../src/world/rooms/layout';
import { quad, type Corners } from '../../src/world/rooms/gl';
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
import { eyeOf, scaleAt } from '../../src/world/rooms/view3d';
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
import { cara, estancias } from './asoma';
import { salaNidos, salaPosta, salaRetos } from './torre';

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
  sitio: 'asoma' | 'tejado' | 'sala' | 'torreon' | '';
  nivel: number;
  col: number;
  /** `asoma`: el eje de la torre y su pie (en el mundo), y si se ve cerrada, de lejos. */
  x?: number;
  y?: number;
  lejos?: boolean;
  fuste?: number;
  muro?: boolean;
  /** Gente por la torre, y la escalera que sube a ella desde el último rellano de la columna `at`. */
  gente?: { at: number; floor: number };
  noche?: boolean;
}
declare global {
  interface Window {
    __roofRuns: typeof roofRuns;
    __parseSave: typeof parseSave;
    __palomar: Que;
    __palomarEn?: { x: number; base: number; z: number; w: number; h: number };
  }
}
window.__parseSave = parseSave;
window.__roofRuns = roofRuns;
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
  if (q.sitio === 'tejado') {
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

/**
 * La torre que asoma: se pinta como si estuviera en el corte y luego se aleja **desde el ojo**
 * (`FONDO_Z` por detrás, y tanto más grande): sale con sus píxeles justos, pero la taberna la tapa y,
 * al mover la cámara, se corre menos que ella. La luz se calcula donde se pintó.
 */
const FONDO_Z = DEPTH + 10;
const rebuild = proto.rebuild;
proto.rebuild = function (L: RoomsLayout, model: SceneModel) {
  rebuild.call(this, L, model);
  const q = window.__palomar;
  this.palomar = null;
  if (q.sitio !== 'asoma') return;
  const [cx, pie] = [q.x!, q.y!];
  const antes = new Set(this.world.children);
  const { field, dark, symbol } = model.crest;
  const c = cara({
    nivel: q.nivel,
    tejado: model.look?.roof,
    color: field,
    oscuro: dark,
    escudo: shield(field, dark, symbol),
    cerrada: q.lejos,
    fuste: q.fuste,
    muro: q.muro,
  });
  if (q.nivel ? !q.lejos : !q.muro)
    estancias(q.nivel).forEach((e, i) => {
      const room = { id: `pal${i}`, type: e.type, col: 60 + i * 2, floor: 9, w: 1, h: 1 };
      const rect = { x: cx + e.x - 8, y: pie + e.y, w: e.w + 16, h: e.h };
      this.roomBox({ ...room, level: q.nivel, spent: 0 }, rect, L.b);
    });
  const [x0, y0] = [cx + c.x, pie + c.y];
  const [x1, y1] = [x0 + c.buf.w, y0 + c.buf.h];
  const en = (x: number, y: number, z: number) => new Vector3(x, GROUND - y, z);
  const esquinas = (z: number): Corners => [
    en(x0, y1, z),
    en(x1, y1, z),
    en(x1, y0, z),
    en(x0, y0, z),
  ];
  this.plane(this.world, c.buf, esquinas(0), { ambient: FUERA_DIA, sun: 1, dither: 0 });
  if (q.lejos && q.noche && q.nivel) {
    const m = this.look.glow(c.luz, 1);
    if (m.uniforms.uFade) m.uniforms.uFade.value = 1;
    this.world.add(new Mesh(quad(esquinas(0.3), this.look), m));
  }
  if (q.gente && !q.lejos) {
    const es = estancias(q.nivel);
    const pon = (i: number, pose: 'idle' | 'back' | 'walk', x: number, sube = 0, z = 14) => {
      const e = es[i];
      if (!e) return;
      const spr = heroSprites(
        generateLook(`palomar${i}${x}`, TRAJES[(i * 2 + (x > 0 ? 1 : 0)) % 4]!, x % 2 ? 'm' : 'f'),
      );
      this.figure(this.world, spr[pose][0]!, cx + x, pie + e.y + e.h - sube, z, DENTRO, 0.1);
    };
    pon(0, 'back', 30);
    pon(0, 'back', -76, 40, 8);
    pon(1, 'back', -28);
    pon(1, 'idle', 41);
    pon(2, 'back', 12);
    pon(2, 'walk', -45);
  }
  const g = new Group();
  for (const o of [...this.world.children]) if (!antes.has(o)) g.add(o);
  this.world.add(g);
  this.palomar = g;
  if (q.gente && !q.lejos) {
    // El tramo de siempre, uno más: sube del último rellano y se pierde en el techo.
    const s = L.stairs.find((o) => o.at === q.gente!.at)!;
    const f = q.gente.floor;
    this.figure(this.world, flightArt(f), s.x + STAIR_W / 2, floorY(f), FLIGHT_Z, DENTRO, 0.1);
    const p = stepAt(s.x, f, 5);
    const h = heroSprites(generateLook('sube', 'mago', 'f'));
    this.figure(this.world, h.walk[2]!, p.x, p.y, CLIMB_Z, DENTRO, 0.1);
  }
};
const TRAJES = ['guerrero', 'mago', 'explorador', 'clerigo'] as const;
const DENTRO = [1.25, 1.1, 0.95];
const FUERA_DIA = [0.3, 0.28, 0.42];
/** El grupo, alejado desde donde está el ojo ahora. */
const draw = proto.draw;
proto.draw = function () {
  const g = this.palomar as Group | null;
  if (g) {
    const e = eyeOf(this.camera);
    const s = 1 / scaleAt(FONDO_Z);
    g.scale.setScalar(s);
    g.position.set(e.x * (1 - s), (GROUND - e.y) * (1 - s), -FONDO_Z);
  }
  draw.call(this);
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
