/**
 * Boceto de El Palomar dentro de la escena de verdad, solo para las capturas de la página de
 * decisiones: con `npx vite`, `/tools/palomar/juego.html#debug`. No cambia nada de `src/`: al
 * arrancar añade el dibujo a la escena en memoria. `window.__palomar` dice qué enseñar.
 */
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, Vector3 } from 'three';
import { ROOM_COST } from '../../src/core/balance';
import { ROOMS } from '../../src/data/rooms';
import { parseSave } from '../../src/platform/storage';
import { PixelBuffer } from '../../src/art/pixel';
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
import { type Corners } from '../../src/world/rooms/gl';
import { ceilingTex, floorTex, themeOf } from '../../src/world/rooms/textures';
import type { Room } from '../../src/core/model';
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
import {
  ALERO,
  APLASTA,
  BARRIGA,
  HONDA,
  LEVANTA,
  barriga,
  vuelo,
  estancias,
  piezas,
  type Pieza,
} from './asoma';
import { TRAMPILLA, paredCurva, salaNidos, salaPosta, salaRetos, trampilla } from './torre';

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
  /** Gente por la torre, y la escalera que sube a ella desde el último rellano de la columna `at`. */
  gente?: { at: number; floor: number };
  noche?: boolean;
}
declare global {
  interface Window {
    __roofRuns: typeof roofRuns;
    __parseSave: typeof parseSave;
    __palomar: Que;
    __levanta: number;
    __palomarEn?: { x: number; base: number; z: number; w: number; h: number };
  }
}
window.__parseSave = parseSave;
window.__roofRuns = roofRuns;
window.__levanta = LEVANTA;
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
const FONDO_Z = DEPTH + 40;
/** Dónde cae de verdad su corte: así su eje da justo detrás de la pared del fondo de la taberna. */
const DETRAS = DEPTH - 12;
const rebuild = proto.rebuild;
proto.rebuild = function (L: RoomsLayout, model: SceneModel) {
  rebuild.call(this, L, model);
  const q = window.__palomar;
  this.palomar = null;
  if (q.sitio !== 'asoma') return;
  const [cx, pie] = [q.x!, q.y!];
  const antes = new Set(this.world.children);
  const { field, dark, symbol } = model.crest;
  const torre = piezas({
    nivel: q.nivel,
    tejado: model.look?.roof,
    color: field,
    oscuro: dark,
    escudo: shield(field, dark, symbol),
    cerrada: q.lejos,
    fuste: q.fuste,
  });
  // La torre va aplastada (`APLASTA`): cada figura se encoge lo justo para salir con sus píxeles.
  const figura = this.figure;
  this.figure = (
    g: Group,
    img: PixelBuffer,
    x: number,
    base: number,
    z: number,
    ...mas: unknown[]
  ) => {
    const n = g.children.length;
    const pins = this.pins.length;
    const res = figura.call(this, g, img, x, base, z, ...mas);
    // (Sin el ajuste de la escena a la pared, que cuenta con la hondura de siempre.)
    this.pins.length = pins;
    const k = scaleAt(z) / scaleAt(z * APLASTA);
    for (const o of g.children.slice(n)) {
      o.position.x = x + (o.position.x - x) * k;
      o.position.y = GROUND - base + (o.position.y - GROUND + base) * k;
      o.scale.x *= k;
      o.scale.y *= k;
    }
    return res;
  };
  const gente = (i: number) => {
    if (!q.gente || q.lejos || !q.nivel) return;
    const e = estancias(q.nivel)[i]!;
    const pon = (pose: 'idle' | 'back' | 'walk', x: number, sube = 0, z = 14) => {
      const spr = heroSprites(
        generateLook(`palomar${i}${x}`, TRAJES[(i * 2 + (x > 0 ? 1 : 0)) % 4]!, x % 2 ? 'm' : 'f'),
      );
      this.figure(this.world, spr[pose][0]!, cx + x, pie + e.y + e.h - sube, z, DENTRO, 0.1);
    };
    if (i === 0) {
      pon('back', 30);
      pon('back', -76, 40, 8);
    } else if (i === 1) {
      pon('back', -28);
      pon('idle', 41);
    } else {
      pon('back', 12);
      pon('walk', 48);
    }
  };
  /** Cambia las dos paredes de lado, rectas, por dos curvas que abrazan la del fondo. */
  const redondea = (cx: number, y: number, w: number, h: number, i: number, room: Room) => {
    const m = w / 2;
    const type = room.type;
    for (const o of [...this.world.children]) {
      const g = (o as Mesh).geometry;
      if (!g || g.attributes.position?.count !== 4) continue;
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      const alla = GROUND - y - h - 2 < min.y && max.y < GROUND - y + 2;
      // (Los lados, y el suelo y el techo, que se rehacen hasta el borde redondo.)
      const lado = max.x - min.x < 1;
      const fondo = max.z - min.z < 1 && max.x - min.x > w - 2 && Math.abs(max.z + DEPTH) < 1;
      const raso = max.y - min.y < 1 && max.x - min.x > w - 2;
      // Las de fuera (la fachada de lado, más alta que la sala) sobran: la torre pone la suya.
      if (max.z - min.z > 20 && ((lado && !antes.has(o)) || (alla && raso))) this.world.remove(o);
      else if (alla && fondo && !antes.has(o)) this.world.remove(o);
    }
    // La pared del fondo, a la hondura de la torre: los mismos píxeles, con un poco más de tabla a los
    // lados y una viga arriba.
    const { back } = this.boxes.get(room.id) as { back: PixelBuffer };
    const s = scaleAt(DEPTH * APLASTA);
    const f = new PixelBuffer(Math.round(w * s), Math.round(h * s));
    const [dx, dy] = [(f.w - back.w) >> 1, f.h - back.h];
    for (let yy = dy; yy < f.h; yy++)
      for (let x = 0; x < f.w; x++) {
        const u = x - dx;
        const v = u < 0 ? -1 - u : u >= back.w ? 2 * back.w - 1 - u : u;
        f.data[yy * f.w + x] = back.data[(yy - dy) * back.w + v]!;
      }
    f.rect(0, 0, f.w, dy, P.bark);
    f.hline(0, dy - 1, f.w, P.plum);
    f.hline(0, dy - 2, f.w, q.nivel ? P.oak : P.rust);
    const [W2, H2] = [f.w / s / 2, f.h / s];
    this.plane(
      this.world,
      f,
      [
        new Vector3(cx - W2, GROUND - y - h, -DEPTH),
        new Vector3(cx + W2, GROUND - y - h, -DEPTH),
        new Vector3(cx + W2, GROUND - y - h + H2, -DEPTH),
        new Vector3(cx - W2, GROUND - y - h + H2, -DEPTH),
      ],
      { ambient: q.nivel ? SALA : SALA_ROTA, sun: q.nivel ? 0.55 : 0.25 },
    );
    const N = 14;
    const largo = 70;
    const luz = {
      ambient: q.nivel ? DENTRO : [0.42, 0.36, 0.42],
      sun: q.nivel ? 0.3 : 0.05,
      dither: 0,
      side: DoubleSide,
    };
    const V = (x: number, yy: number, d: number) => new Vector3(cx + x, GROUND - yy, -d);
    const pared = paredCurva(type, q.nivel, largo, Math.round(h * 0.8));
    for (const s of [-1, 1])
      for (let i = 0; i < N; i++) {
        // De la esquina del fondo hacia fuera.
        const en = (k: number) => {
          const t = Math.cos(((k / N) * Math.PI) / 2);
          return [s * (m + barriga(t)), DEPTH * t] as const;
        };
        const [a, z] = [en(i), en(i + 1)];
        const paso = largo / N;
        let tira = pared.crop(i * paso, 0, paso, pared.h);
        const [iz, de] = s > 0 ? [a, z] : [z, a];
        if (s < 0) {
          const v = new PixelBuffer(tira.w, tira.h);
          v.blit(tira, 0, 0, true);
          tira = v;
        }
        this.plane(
          this.world,
          tira,
          [V(iz[0], y + h, iz[1]), V(de[0], y + h, de[1]), V(de[0], y, de[1]), V(iz[0], y, iz[1])],
          luz,
        );
      }
    // El suelo y el techo, los mismos de la sala, de una pieza hasta la curva y hasta el borde de
    // delante: lo que sobresale repite sus tablas en espejo.
    const seed = `${room.id}${type}`;
    const theme = themeOf(room.floor);
    const de = { ambient: q.nivel ? SALA : SALA_ROTA, sun: q.nivel ? 0.55 : 0.25, dither: 0 };
    const entero = (
      sala: PixelBuffer,
      liso: PixelBuffer,
      radio: number,
      eje: number,
      yy: number,
      falta = false,
    ) => {
      const sale = Math.ceil(radio * HONDA) - eje;
      const esSuelo = yy > y + 1;
      let b = new PixelBuffer(radio * 2, DEPTH + sale);
      const espejo = (k: number, n: number) => (k < 0 ? -1 - k : k >= n ? 2 * n - 1 - k : k);
      for (let v = 0; v < b.h; v++)
        for (let u = 0; u < b.w; u++) {
          const [x, z] = [u + 0.5 - radio, v + 0.5 - sale];
          const fuera = Math.abs(x) > m + 3 + (z > 0 ? barriga(z / DEPTH) : BARRIGA);
          const borde = z < eje && Math.hypot(x / radio, (z - eje) / (radio * HONDA)) < 1;
          if (z > 0 ? fuera && !borde : !borde || (falta && x > -8)) continue;
          const src = z > 0 && Math.abs(x) < m ? sala : liso;
          const k = Math.min(src.h - 1, Math.floor(Math.abs(z) / 2));
          const fila = esSuelo ? src.h - 1 - k : k;
          b.data[v * b.w + u] = src.get(espejo(Math.floor(x + m), src.w), fila);
        }
      // (El suelo mira hacia arriba y el techo, hacia abajo: el orden de las esquinas. La primera
      // fila del dibujo es la del fondo en el suelo y la de delante en el techo.)
      const [z0, z1] = [-sale, DEPTH];
      if (esSuelo) {
        const t = b.clone();
        for (let v = 0; v < b.h; v++)
          t.data.set(b.data.subarray(v * b.w, (v + 1) * b.w), (b.h - 1 - v) * b.w);
        b = t;
      }
      const [a, z] = esSuelo ? [z0, z1] : [z1, z0];
      this.plane(
        this.world,
        b,
        [V(-radio, yy, a), V(radio, yy, a), V(radio, yy, z), V(-radio, yy, z)],
        de,
      );
    };
    const suelo = (r: Room) => floorTex(r, theme, w, seed);
    entero(suelo(room), suelo({ ...room, level: Math.min(room.level, 2) }), vuelo(i), 0, y + h);
    const techo = ceilingTex(theme, w, seed);
    if (i) entero(techo, techo, vuelo(i - 1), 0, y);
    else entero(techo, techo, ALERO, 0, y, !q.nivel);
  };
  /** La trampilla del piso de abajo: por ella se entra y se sale, por dentro del fuste. */
  const entrada = (y: number) => {
    const { w, z0, z1, x } = TRAMPILLA;
    const { hueco, tapa, escala } = trampilla(q.nivel < 1);
    const luz = q.nivel ? DENTRO : SALA_ROTA;
    const V = (dx: number, d: number) => new Vector3(cx + x + dx, GROUND - y + 0.4, -d);
    this.plane(this.world, hueco, [V(-w / 2, z0), V(w / 2, z0), V(w / 2, z1), V(-w / 2, z1)], {
      ambient: luz,
      sun: 0.3,
      dither: 0,
    });
    this.figure(this.world, tapa, cx + x, y, z1, luz, 0.1);
    this.figure(this.world, escala, cx + x, y, z1 - 3, luz, 0.1);
    if (!q.nivel || !q.gente) return;
    // Alguien que sale: de cintura para arriba.
    const h = heroSprites(generateLook('trampilla', 'explorador', 'm')).idle[0]!;
    this.figure(this.world, h.crop(0, 0, h.w, Math.round(h.h * 0.78)), cx + x, y, z0 + 8, luz, 0.1);
  };
  if (!q.nivel || !q.lejos)
    estancias(q.nivel).forEach((e, i, todas) => {
      const room = {
        id: `pal${i}`,
        type: e.type as string as Room['type'],
        col: 60 + i * 2,
        floor: 9,
        w: 1,
        h: 1,
        level: q.nivel,
        spent: 0,
      } as Room;
      const rect = { x: cx + e.x - 8, y: pie + e.y, w: e.w + 16, h: e.h };
      this.roomBox(room, rect, L.b);
      redondea(cx, pie + e.y, e.w, e.h, i, room);
      gente(i);
      if (i === todas.length - 1) entrada(pie + e.y + e.h);
    });
  delete this.figure;
  const V = ([x, y, z]: readonly [number, number, number]) =>
    new Vector3(cx + x, GROUND - pie - y, -z);
  for (const p of torre) {
    const geo = this.look.own(dobla(p, V));
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox!;
    // La luz le da como a un lienzo de pared de su tamaño.
    const [y0, y1] = [min.y, Math.max(max.y, min.y + 1)];
    const lienzo: Corners = [
      new Vector3(min.x, y0, max.z),
      new Vector3(max.x, y0, max.z),
      new Vector3(max.x, y1, max.z),
      new Vector3(min.x, y1, max.z),
    ];
    const o = { ambient: FUERA_DIA, sun: 1, dither: 0, side: DoubleSide, outdoor: false };
    this.world.add(new Mesh(geo, this.look.surface(p.tex, lienzo, o)));
    if (p.luz && q.lejos && q.noche && q.nivel) {
      const m = this.look.glow(p.luz, 1);
      if (m.uniforms.uFade) m.uniforms.uFade.value = 1;
      const o2 = new Mesh(geo, m);
      o2.position.z = 0.4;
      this.world.add(o2);
    }
  }
  const g = new Group();
  for (const o of [...this.world.children]) if (!antes.has(o)) g.add(o);
  g.scale.z = APLASTA;
  const fuera = new Group().add(g);
  this.world.add(fuera);
  this.palomar = { g, fuera, x: cx, y: pie };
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
/** La malla de una pieza, doblada como diga. */
function dobla(p: Pieza, V: (q: [number, number, number]) => Vector3) {
  const [pos, uv, idx]: number[][] = [[], [], []];
  for (let j = 0; j <= p.filas; j++)
    for (let i = 0; i <= p.cols; i++) {
      const v = V(p.en(i / p.cols, j / p.filas));
      pos!.push(v.x, v.y, v.z);
      uv!.push(i / p.cols, 1 - j / p.filas);
      if (i === p.cols || j === p.filas) continue;
      const k = j * (p.cols + 1) + i;
      const b = k + p.cols + 1;
      idx!.push(b, b + 1, k + 1, b, k + 1, k);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv!, 2));
  g.setIndex(idx!);
  return g;
}
/** (Las de `RoomScene.ts`: la luz de una sala abierta y la de una en ruinas.) */
const SALA = [0.44, 0.38, 0.46];
const SALA_ROTA = [0.28, 0.31, 0.46];
const TRAJES = ['guerrero', 'mago', 'explorador', 'clerigo'] as const;
const DENTRO = [1.25, 1.1, 0.95];
const FUERA_DIA = [0.3, 0.28, 0.42];
/** El grupo, alejado desde donde está el ojo ahora. */
const draw = proto.draw;
proto.draw = function () {
  const t = this.palomar as { g: Group; fuera: Group; x: number; y: number } | null;
  if (t) {
    const e = eyeOf(this.camera);
    const s = 1 / scaleAt(FONDO_Z);
    t.fuera.scale.setScalar(s);
    // De lado se corre lo que le toca a algo que está pegado por detrás a la taberna: así sigue al
    // fondo de su escalera, y no a su frente.
    const corre = (e.x - t.x) * (1 - scaleAt(DETRAS));
    t.fuera.position.set(e.x * (1 - s) + corre * s, (GROUND - e.y) * (1 - s), -FONDO_Z);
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
