/**
 * El Roble montado en la escena (ver `docs/encargos/arte-roble.md`): la casa de tres plantas con el
 * roble que la atraviesa, sus orbes, lo de dentro y su patio. Va aparte del resto del edificio, con
 * su grupo y sus materiales: solo se rehace si cambia él (de nivel, de sitio o de orbes), no con
 * cada obra, y no se pinta hasta que la cámara se acerca (`draw`).
 *
 * Medidas: en el mundo, a la derecha y hacia arriba desde el pie del tronco (`x`, `up`) y a lo hondo
 * (`z`); los dibujos, a su escala en la vista (`scaleAt(z)`), para que cada téxel sea un píxel.
 */
import { DoubleSide, Group, Mesh, Vector3, type ShaderMaterial } from 'three';
import type { ClassId } from '../../../core/party';
import type { RobleScene } from '../../../core/roble';
import { PixelBuffer } from '../../../art/pixel';
import { GROUND } from '../../geometry';
import { Look, haloMesh, mesh, quad, type Corners, type Shared, type SurfaceOpts } from '../gl';
import { PITCH, type Rect } from '../layout';
import { memo } from '../memo';
import { ROBLE_YARD } from '../patio';
import type { Lamp } from '../RoomScene';
import { scaleAt } from '../view3d';
import { MASSES, rootsArt, treeArt, type Sheet } from './arbol';
import {
  DECK,
  RIDGE_H,
  ROBLE_BACK,
  ROBLE_D,
  WALL_H,
  backWallArt,
  cutWallArt,
  deckArt,
  floorArt,
  glassRoofArt,
  ladderArt,
  DOOR,
  outerWallArt,
  revealArt,
  SIDE_WINS,
  postArt,
  railArt,
  rubbleArt,
  sideWallArt,
  trussArt,
  underArt,
} from './casa';
import {
  CANDLE_FRAMES,
  STONE_LAMP_UP,
  bowlArt,
  brokenDeckArt,
  candleFlame,
  candlesArt,
  cushionArt,
  lanternArt,
  lanternGlow,
  lecternArt,
  logBenchArt,
  marksArt,
  outRootArt,
  pathArt,
  ribbonsArt,
  shelfArt,
  stoneLampArt,
} from './enseres';
import { ORB_SETS, orbSpots, orbsOf, type OrbSet, type OrbSpot } from './orbes';
import { OrbField } from './orbes3d';
import { RobleLife, ridge, type Spot3 } from './vida';

type RGB = [number, number, number];

/** Las láminas del roble, a lo hondo: el follaje de detrás, la madera y el de delante. */
export const TREE_Z = 44;
const BACK_Z = 54;
const FRONT_Z = 34;
const ROOT_Z = 24;
/** Escala de los dibujos del árbol: la misma en todas sus láminas (la de la madera). */
const K = scaleAt(TREE_Z);
/** El grueso de los muros y el ancho del patio de la entrada. */
const THICK = 16;

/** Luz de dentro: tibia, arreglado; fría, en ruinas. */
const WARM: SurfaceOpts = { ambient: [0.24, 0.2, 0.21], sun: 0.7, outdoor: true, noWeather: true };
const COLD: SurfaceOpts = { ambient: [0.16, 0.18, 0.25], sun: 0.66, outdoor: true };
const OUT: SurfaceOpts = { ambient: [0.3, 0.28, 0.42], sun: 1, outdoor: true };
/** El derrame de los ventanales: el día que entra (de noche, la noche). */
const DAY: SurfaceOpts = { ambient: [0.26, 0.31, 0.46], sun: 0.95, outdoor: true, noWeather: true };
const EARTH: SurfaceOpts = { ambient: [1.15, 1.02, 1.02], sun: 0, noWeather: true };

const CANDLE: RGB = [255, 176, 92];
const LANTERN: RGB = [255, 186, 104];

/** Los farolillos de cada planta: de dónde cuelgan (en píxeles del árbol) y lo que bajan. */
const LANTERNS: readonly (readonly (readonly [x: number, up: number, drop: number])[])[] = [
  [
    [-84, 72, 12],
    [-46, 68, 18],
    [62, 70, 14],
    [100, 68, 8],
  ],
  [
    [-116, 136, 10],
    [-60, 130, 16],
    [66, 134, 18],
    [112, 138, 12],
  ],
  [
    [-94, 206, 10],
    [-60, 208, 18],
    [82, 194, 14],
    [128, 246, 22],
  ],
];

/** Segundos que tarda en salir el orbe nuevo (la yema, el destello y el halo que se asienta). */
export const BIRTH = 5.2;

/** Un destello o una hoja que hay que soltar (la escena la pone en la lámina de partículas). */
export type Puff = (kind: 'leaf' | 'spark', x: number, y: number, z: number) => void;

export class RobleArt {
  readonly group = new Group();
  lamps: Lamp[] = [];
  /** Los colores de los orbes (los elige el usuario entre los de `ORB_SETS`). */
  colors: OrbSet = ORB_SETS.frutos;
  /** Suelta partículas en la escena. */
  emit: Puff | null = null;
  private house = new Group();
  private look: Look;
  private orbs = new OrbField();
  private life: RobleLife;
  private rect: Rect | null = null;
  private data: RobleScene | null = null;
  private built = '';
  private hung = '';
  private flames: { m: Mesh; seed: number }[] = [];
  private halos = new Map<Lamp, Mesh>();
  private born = BIRTH;
  private held: number | null = null;
  private flashed = true;
  private last = '';
  private t = 0;
  private dark = 0;

  constructor(private shared: Shared) {
    this.look = new Look(shared);
    this.life = new RobleLife(shared);
    this.group.add(this.house, this.orbs.group, this.life.group);
    this.group.visible = false;
  }

  /** Dónde está (nulo: no se ve) y cómo va. */
  set(rect: Rect | null, data: RobleScene | null | undefined): void {
    this.rect = rect;
    const next = data ?? null;
    const id = next?.nuevo ? `${next.nuevo.cls}:${next.nuevo.i}` : '';
    // El orbe nuevo sale de su yema solo si lo es estando delante (no al abrir el juego).
    if (this.data && next && id && id !== this.last) {
      this.born = 0;
      this.flashed = false;
    }
    this.last = id;
    this.data = next;
    if (!rect || !next) this.group.visible = false;
  }

  /** Enseña otra vez cómo nace el orbe nuevo (para las capturas y el modo prueba). */
  replay(): void {
    this.born = 0;
    this.flashed = false;
  }

  /** Para las capturas: el orbe nuevo, parado a `k` (0 a 1) de nacer. */
  freeze(k: number): void {
    this.held = k;
  }

  /** Cambia la paleta de los orbes (las hojas de colores). */
  palette(name: keyof typeof ORB_SETS): void {
    this.colors = ORB_SETS[name];
    this.hung = '';
  }

  /** El cronista, para tocarle: su caja en el mundo (hacia abajo) y a lo hondo; nulo si no está. */
  cronista(): { x: number; y: number; w: number; h: number; z: number } | null {
    return this.rect && this.data?.cronista ? this.life.box(this.cx, GROUND) : null;
  }

  /** El orbe nuevo, en el mundo (hacia abajo) y a lo hondo; nulo si hoy no hay. */
  newest(): { x: number; y: number; z: number } | null {
    const n = this.data?.nuevo;
    const s = n && orbSpots()[n.cls][n.i];
    if (!s || !this.rect) return null;
    const p = this.place(s);
    return { x: p.x, y: GROUND - p.up, z: p.z };
  }

  /** Pie del tronco. */
  private get cx(): number {
    return this.rect!.x + this.rect!.w / 2;
  }

  private place(s: OrbSpot): { x: number; up: number; z: number } {
    return { x: this.cx + (s.x + 0.5) / K, up: (s.up + 0.5) / K, z: FRONT_Z };
  }

  update(dt: number): void {
    this.t += dt;
    if (this.group.visible && this.built)
      this.life.update(dt, this.t, this.cx, this.dark, () => this.anyOrb());
    if (this.born >= BIRTH) return;
    this.born = Math.min(BIRTH, this.born + dt);
    if (this.flashed || this.born / BIRTH < 0.52) return;
    this.flashed = true;
    const p = this.newest();
    // Y el cronista deja la pluma y va a verlo.
    const n = this.data!.nuevo!;
    if (p) this.life.visit(p.x - this.cx, orbSpots()[n.cls][n.i]!.floor);
    if (!p || !this.emit) return;
    for (let i = 0; i < 7; i++)
      this.emit('spark', p.x + (Math.random() - 0.5) * 8, p.y + (Math.random() - 0.5) * 8, p.z);
    for (let i = 0; i < 6; i++)
      this.emit('leaf', p.x + (Math.random() - 0.5) * 34, p.y + Math.random() * 12, p.z);
  }

  /**
   * Antes de pintar: lo monta si hace falta y se acerca la vista (`x0`…`x1`), mueve las llamas y pone
   * los halos. `k`: la fuerza de los faroles y la de las luces solo de noche; `dark`, lo de noche
   * que es; `mood`, con luz con ambiente.
   */
  draw(
    view: { x0: number; x1: number },
    k: { lamp: number; night: number },
    dark: number,
    mood: boolean,
  ): void {
    const r = this.rect;
    if (!r || !this.data) return;
    const seen = view.x1 > r.x - ROBLE_YARD - 60 && view.x0 < r.x + r.w + 220;
    this.group.visible = seen;
    if (!seen) return;
    this.dark = dark;
    this.build();
    this.orbs.update(this.t, dark, this.held ?? this.born / BIRTH);
    const tick = Math.floor(this.t * 8);
    for (const f of this.flames) {
      const u = (f.m.material as ShaderMaterial).uniforms.uUvOffset!.value;
      u.x = Math.floor(noise1(tick, f.seed) * CANDLE_FRAMES) / CANDLE_FRAMES;
    }
    for (const [l, m] of this.halos) {
      m.visible = mood;
      if (!mood) continue;
      const fl = 1 - l.flicker * noise1(tick, l.seed);
      const q = (l.night ? k.night : k.lamp) * l.power * fl;
      (m.material as ShaderMaterial).uniforms.uColor!.value.set(
        (l.color[0] / 255) * q,
        (l.color[1] / 255) * q,
        (l.color[2] / 255) * q,
      );
    }
  }

  private build(): void {
    const { nivel, orbes, nuevo } = this.data!;
    const r = this.rect!;
    const total = orbes.reduce((n, o) => n + o.n, 0);
    const marks = nivel ? Math.min(14, Math.ceil(total / 2)) : 0;
    const key = [nivel, r.x, marks].join();
    const { cronista, ayuda } = this.data!;
    const hang = `${key}|${cronista}${ayuda}|${orbes.map((o) => `${o.cls}${o.n}`).join()}|${nuevo?.cls}${nuevo?.i}`;
    if (hang === this.hung) return;
    if (key !== this.built) {
      this.built = key;
      this.raise(nivel, marks);
    }
    this.hung = hang;
    this.life.set(
      nivel,
      {
        half: r.w / 2 - THICK,
        ladders: LADDERS.map((x) => x + THICK - r.w / 2),
        lectern: r.w / 2 - THICK - LECTERN,
        cushion: CUSHION,
      },
      this.data!.cronista,
      this.data!.ayuda,
      this.perches(nivel),
    );
    this.orbs.set(orbes, this.colors, (s) => this.place(s), nuevo);
    this.orbLamps(orbes);
  }

  /** Un orbe cualquiera de los que cuelgan, para los paseos del cronista. */
  private anyOrb(): { x: number; floor: number } | null {
    const all = orbsOf(this.data!.orbes);
    const o = all[Math.floor(Math.random() * all.length)];
    return o ? { x: (o.spot.x + 0.5) / K, floor: o.spot.floor } : null;
  }

  /** Dónde se posan los pájaros: en lo alto de la copa y, con cubierta, en el caballete. */
  private perches(nivel: number): Spot3[] {
    const { crown } = memo('roble:arbol', treeArt);
    const out = ridge(crown.img, 22).map(({ x, y }) => ({
      x: (crown.x - crown.img.w / 2 + x) / K,
      up: (crown.up + crown.img.h - y - 1) / K,
      z: FRONT_Z - 0.6,
    }));
    if (nivel > 2) {
      const slope = RIDGE_H / (this.rect!.w / 2 + 9);
      for (const x of [-170, -120, 128, 176])
        out.push({ x, up: WALL_H + RIDGE_H - Math.abs(x) * slope, z: -0.8 });
    }
    return out;
  }

  // ---------- Montaje ----------

  private add(img: PixelBuffer, corners: Corners, o: SurfaceOpts): Mesh {
    const m = mesh(quad(corners, this.look), this.look.surface(img, corners, o));
    // De delante a atrás (y antes que el terreno): lo tapado no se pinta dos veces. Con tantas
    // láminas y tantas luces, se nota.
    m.renderOrder = -2 - corners.reduce((n, c) => n + c.z, 0) / 4 / 200;
    this.house.add(m);
    return m;
  }

  /**
   * El grueso macizo del muro en un hueco con arco de los lados (de `xa` a `xa + THICK`; centro `z`,
   * medio ancho `hole`, de `up0` a `up1`): sin él, por el hueco se veía el muro de fuera por detrás. La
   * jamba de delante no se pinta: da la espalda a la cámara, que siempre mira a lo hondo.
   */
  private opening(
    xa: number,
    z: number,
    hole: number,
    up0: number,
    up1: number,
    ok: boolean,
    door: boolean,
    o: SurfaceOpts,
  ): void {
    const xb = xa + THICK;
    // Un pelo más que el hueco, para que no asome nada entre los píxeles del arco.
    const r = hole + 0.7;
    const face = (img: PixelBuffer, za: number, ua: number, zb: number, ub: number) =>
      this.add(
        img,
        [
          new Vector3(xa, ua, -za),
          new Vector3(xb, ua, -za),
          new Vector3(xb, ub, -zb),
          new Vector3(xa, ub, -zb),
        ],
        { ...o, side: DoubleSide },
      );
    const art = (h: number, kind: 'cal' | 'luz' | 'losa' | 'tabla', broken = false) =>
      memo(`roble:hueco${kind}${h}${ok}${broken}`, () => revealArt(THICK, h, kind, ok, broken));
    const wall = door ? 'cal' : 'luz';
    face(art(Math.round(r * 2), door ? 'losa' : 'tabla'), z - r, up0, z + r, up0);
    // El último ventanal de la ruina no tiene arco: el muro está roto más abajo.
    const top = up1 > WALL_H - 60 && !ok ? WALL_H - 46 : up1 - hole;
    const broken = top !== up1 - hole;
    face(art(Math.round(top - up0), wall, broken), z + r, up0, z + r, top);
    if (broken) return;
    // El arco, de la jamba del fondo hasta pasada la clave (lo demás tampoco se ve).
    const N = 5;
    const arc = (i: number) => (i / N) * Math.PI * 0.75;
    for (let i = 0; i < N; i++) {
      const [a, b] = [arc(i), arc(i + 1)];
      face(
        art(Math.ceil(r * (b - a)), wall),
        z + r * Math.cos(a),
        top + r * Math.sin(a),
        z + r * Math.cos(b),
        top + r * Math.sin(b),
      );
    }
  }

  /** Una lámina de pie: su centro, su base y su fondo; un píxel del dibujo, `1/k` del mundo. */
  private stand(
    img: PixelBuffer,
    x: number,
    up: number,
    z: number,
    o: SurfaceOpts,
    k = scaleAt(z),
  ): Mesh {
    return this.add(img, sheetAt(x, up, z, img.w / k, img.h / k), o);
  }

  private tree(s: Sheet, z: number, o: SurfaceOpts, k = K): Mesh {
    return this.stand(s.img, this.cx + s.x / k, s.up / k, z, o, k);
  }

  private light(
    x: number,
    up: number,
    z: number,
    r: number,
    power: number,
    color: RGB,
    o: { halo?: number; flicker?: number; night?: boolean; sun?: boolean; out?: boolean } = {},
  ): void {
    const R = this.rect!;
    const l: Lamp = {
      pos: new Vector3(x, up, -z + 6),
      glow: new Vector3(x, up, -z),
      r,
      color,
      power,
      flicker: o.flicker ?? 0.1,
      // Solo hasta donde llega: cada trozo de la casa mira pocas luces.
      zone: o.out
        ? [x - r, 0, x + r, up + r]
        : [
            Math.max(R.x + THICK, x - r),
            Math.max(-4, up - r),
            Math.min(R.x + R.w - THICK, x + r),
            up + r,
          ],
      seed: Math.round(x * 7 + up * 13),
      fire: false,
      halo: o.halo ?? 0,
      night: o.night,
      sun: o.sun,
      outdoor: true,
      walled: true,
    };
    this.lamps.push(l);
    if (!l.halo) return;
    const m = haloMesh(this.look, l.glow, l.halo);
    this.halos.set(l, m);
    this.house.add(m);
  }

  /** Una llama de vela (o un cristal encendido), que brilla sola. */
  private shine(img: PixelBuffer, x: number, up: number, z: number, frames: number): void {
    const k = scaleAt(z);
    const m = mesh(
      quad(sheetAt(x, up, z, img.w / frames / k, img.h / k), this.look),
      this.look.glow(img, frames),
    );
    this.house.add(m);
    if (frames > 1) this.flames.push({ m, seed: x * 3 + z });
  }

  private raise(nivel: number, marks: number): void {
    this.house.clear();
    const old = this.look;
    this.look = new Look(this.shared, old);
    this.lamps = [];
    this.flames = [];
    this.halos.clear();
    const art = <T>(name: string, make: () => T) => memo(`roble:${name}`, make);
    const R = this.rect!;
    const inW = R.w - 2 * THICK;
    const x0 = R.x + THICK;
    const x1 = x0 + inW;
    const cx = this.cx;
    const D = ROBLE_D;
    const inside = nivel > 0 ? WARM : COLD;
    const dbl = { side: DoubleSide };
    const at = (x: number, up: number, z: number) => new Vector3(x, up, -z);

    // Bajo tierra, el suelo y los muros.
    const deep = 78;
    this.add(
      art('tierra', () => underArt(R.w, deep, R.w / 2, THICK)),
      [at(R.x, -deep, -0.3), at(R.x + R.w, -deep, -0.3), at(R.x + R.w, 0, -0.3), at(R.x, 0, -0.3)],
      EARTH,
    );
    this.add(
      art(`suelo${nivel ? 1 : 0}`, () => floorArt(inW, D, nivel, inW / 2, TREE_Z)),
      [at(x0, 0.5, 0), at(x1, 0.5, 0), at(x1, 0.5, D), at(x0, 0.5, D)],
      inside,
    );
    this.add(
      art(`fondo${nivel}`, () =>
        backWallArt(Math.round(inW * ROBLE_BACK), Math.round(WALL_H * ROBLE_BACK), nivel),
      ),
      [at(x0, 0, D), at(x1, 0, D), at(x1, WALL_H, D), at(x0, WALL_H, D)],
      { ...inside, ...dbl },
    );
    const flat = (
      name: string,
      make: () => PixelBuffer,
      x: number,
      right: boolean,
      o: SurfaceOpts,
    ) => {
      // `right`: la cara mira a la derecha (del corte al fondo, como está pintada); si no, al revés.
      const src = art(name, make);
      const img = right ? src : art(`${name}-vuelta`, () => flipped(src));
      const [a, b] = right ? [0, D] : [D, 0];
      this.add(img, [at(x, 0, a), at(x, 0, b), at(x, WALL_H, b), at(x, WALL_H, a)], {
        ...o,
        ...dbl,
      });
    };
    flat(`izq${nivel}`, () => sideWallArt(D, WALL_H, nivel, false), x0, true, inside);
    flat(`der${nivel}`, () => sideWallArt(D, WALL_H, nivel, true), x1, false, inside);
    flat(`fuera-izq${nivel}`, () => outerWallArt(D, WALL_H, nivel, true), R.x, false, OUT);
    flat(`fuera-der${nivel}`, () => outerWallArt(D, WALL_H, nivel, false), R.x + R.w, true, OUT);
    for (const [k, x] of [
      [0, R.x],
      [1, x1],
    ] as const)
      this.add(
        art(`corte${k}${nivel}`, () => cutWallArt(THICK, WALL_H, nivel, 3 + k)),
        [at(x, 0, -0.2), at(x + THICK, 0, -0.2), at(x + THICK, WALL_H, -0.2), at(x, WALL_H, -0.2)],
        { ...OUT, ambient: [0.34, 0.32, 0.44] },
      );

    const { u0, u1, h } = DOOR;
    this.opening(R.x, (u0 + u1) / 2, (u1 - u0) / 2, 0.6, h, nivel > 0, true, inside);
    for (const f of [0, 1, 2])
      for (const z of SIDE_WINS.at) {
        const up = f * PITCH + SIDE_WINS.base;
        this.opening(
          x1,
          z,
          SIDE_WINS.w / 2,
          up,
          up + SIDE_WINS.h,
          nivel > f,
          false,
          nivel > f ? DAY : COLD,
        );
      }

    for (const f of [1, 2]) {
      if (nivel > f) this.gallery(f, x0, x1, inside, art);
      else this.wreck(f, x0, x1, art);
    }
    if (nivel > 2) this.roof(R, art);

    // El roble.
    const T = art('arbol', treeArt);
    const leafy: SurfaceOpts = { ambient: [0.27, 0.27, 0.33], sun: 0.86, outdoor: true, wrap: 0.6 };
    this.tree(T.back, BACK_Z, { ...leafy, ambient: [0.2, 0.22, 0.3] });
    this.tree(T.wood, TREE_Z, { ...inside, sun: 0.78, wrap: 0.45 });
    this.tree(T.front, FRONT_Z, leafy);
    this.tree(T.crown, FRONT_Z, { ...OUT, wrap: 0.6 });
    this.tree(
      art('raices', rootsArt),
      ROOT_Z,
      { ...inside, sun: 0.78, wrap: 0.45 },
      scaleAt(ROOT_Z),
    );
    if (marks)
      this.stand(
        art(`marcas${marks}`, () => marksArt(marks)),
        cx + 6 / K,
        22 / K,
        TREE_Z - 0.6,
        inside,
        K,
      );

    if (nivel > 0) this.inside(nivel, x0, x1, art);
    else
      for (const [k, x, z, w, h] of [
        [1, x0 + 46, 20, 74, 26],
        [2, x1 - 52, 14, 84, 30],
        [3, cx + 34, 8, 40, 14],
        [4, x0 + 110, 66, 60, 24],
      ] as const)
        this.stand(
          art(`cascotes${k}`, () => rubbleArt(w, h, k)),
          x,
          0,
          z,
          COLD,
        );
    this.outside(R, nivel, art);
    // La luz de los ventanales arreglados, que entra de día.
    for (let f = 0; f < nivel; f++) {
      this.light(x1 - 8, f * PITCH + 52, 40, 150, 0.62, [255, 230, 190], { sun: true, flicker: 0 });
      this.light(cx - 60, f * PITCH + 58, 70, 110, 0.4, [255, 230, 190], { sun: true, flicker: 0 });
    }
    old.dispose();
  }

  /** La galería de la planta `f`: las tablas, por debajo, los cantos con su barandilla y los postes. */
  private gallery(f: number, x0: number, x1: number, o: SurfaceOpts, art: Art): void {
    const at = (x: number, up: number, z: number) => new Vector3(x, up, -z);
    const W = x1 - x0;
    const D = ROBLE_D;
    const y = f * PITCH;
    const beam = 9;
    const rail = 21;
    this.add(
      art('galeria', () => deckArt(W, D, false)),
      [at(x0, y, 0), at(x1, y, 0), at(x1, y, D), at(x0, y, D)],
      o,
    );
    this.add(
      art('galeria-bajo', () => deckArt(W, D, true)),
      [at(x0, y - beam, 0), at(x1, y - beam, 0), at(x1, y - beam, D), at(x0, y - beam, D)],
      { ...o, side: DoubleSide },
    );
    const edge = (img: PixelBuffer, x: number, z: number) =>
      this.stand(img, x, y - beam / scaleAt(z), z, o);
    // Los cantos: los de las alas, de frente; el del fondo, y los de dentro de las alas, de lado.
    const kf = scaleAt(DECK.front);
    const kb = scaleAt(DECK.back);
    const wing = art('baranda-ala', () => railArt(Math.round(DECK.wing * kf), rail, beam));
    edge(wing, x0 + DECK.wing / 2, DECK.front);
    edge(wing, x1 - DECK.wing / 2, DECK.front);
    const mid = Math.round((W - 2 * DECK.wing) * kb);
    edge(
      art(`baranda-fondo${f}`, () => railArt(mid, rail, beam, f === 2)),
      (x0 + x1) / 2,
      DECK.back,
    );
    const len = DECK.back - DECK.front;
    const inner = art('baranda-lado', () => railArt(len, rail, beam));
    for (const x of [x0 + DECK.wing, x1 - DECK.wing])
      this.add(
        inner,
        [
          at(x, y - beam, DECK.front),
          at(x, y - beam, DECK.back),
          at(x, y + rail, DECK.back),
          at(x, y + rail, DECK.front),
        ],
        { ...o, side: DoubleSide },
      );
    // Los postes que la aguantan.
    for (const [x, l, r] of [
      [x0 + DECK.wing, true, false],
      [x1 - DECK.wing, false, true],
    ] as const)
      for (const z of [DECK.back + 1, DECK.front + 1]) {
        const h = Math.round((PITCH - beam) * scaleAt(z));
        this.stand(
          art(`poste${h}${l}`, () => postArt(h, l, r)),
          x,
          y - PITCH,
          z,
          o,
        );
      }
    // La escalera de mano que sube hasta aquí.
    const z = DECK.front - 2;
    this.stand(
      art('escala', () => ladderArt(Math.round((PITCH + 12) * scaleAt(z)))),
      x0 + LADDERS[f - 1]!,
      y - PITCH,
      z,
      o,
    );
  }

  /** Un forjado hundido (la planta `f` sin arreglar). */
  private wreck(f: number, x0: number, x1: number, art: Art): void {
    const at = (x: number, up: number, z: number) => new Vector3(x, up, -z);
    const W = x1 - x0;
    const D = ROBLE_D;
    const y = f * PITCH;
    for (const under of [false, true]) {
      const u = y - (under ? 7 : 0);
      this.add(
        art(`hundido${f}${under}`, () => brokenDeckArt(W, D, f, under)),
        [at(x0, u, 0), at(x1, u, 0), at(x1, u, D), at(x0, u, D)],
        { ...COLD, side: DoubleSide },
      );
    }
  }

  private roof(R: Rect, art: Art): void {
    const at = (x: number, up: number, z: number) => new Vector3(x, up, -z);
    const over = 9;
    const xl = R.x - over;
    const xr = R.x + R.w + over;
    const mid = this.cx;
    const [z0, z1] = [-7, ROBLE_D + 6];
    const top = WALL_H + RIDGE_H;
    const o: SurfaceOpts = { ...OUT, sun: 0.92, side: DoubleSide };
    const half = Math.round(Math.hypot(mid - xl, RIDGE_H));
    const img = art('cubierta', () => glassRoofArt(half, z1 - z0));
    this.add(img, [at(xl, WALL_H, z0), at(mid, top, z0), at(mid, top, z1), at(xl, WALL_H, z1)], o);
    this.add(
      art('cubierta-vuelta', () => upended(img)),
      [at(xr, WALL_H, z1), at(mid, top, z1), at(mid, top, z0), at(xr, WALL_H, z0)],
      o,
    );
    const kb = scaleAt(ROBLE_D - 1);
    this.stand(
      art('cercha-fondo', () =>
        trussArt(Math.round((xr - xl) * kb), Math.round(RIDGE_H * kb), 7, false),
      ),
      mid,
      WALL_H - 7 / kb,
      ROBLE_D - 1,
      WARM,
    );
    this.stand(
      art('cercha', () => trussArt(xr - xl, RIDGE_H, 10, true)),
      mid,
      WALL_H - 10,
      -0.4,
      { ...OUT, ambient: [0.36, 0.33, 0.42] },
      1,
    );
  }

  /** Lo de dentro: el círculo con sus velas, el atril, los cuencos, los farolillos y las galerías. */
  private inside(nivel: number, x0: number, x1: number, art: Art): void {
    const cx = this.cx;
    const flame = art('llama', candleFlame);
    const candles = (
      list: readonly (readonly [number, number])[],
      x: number,
      up: number,
      z: number,
    ) => {
      const k = scaleAt(z);
      const img = art(`velas${list.join('/')}`, () => candlesArt(list));
      this.stand(img, x, up, z, WARM);
      for (const [cxl, h] of list)
        this.shine(
          flame,
          x + (cxl + 1.5 - img.w / 2) / k,
          up + (h + 2) / k,
          z - 0.4,
          CANDLE_FRAMES,
        );
    };
    // Las velas del círculo, entre las raíces: a su paso por el aro.
    const trio = [
      [1, 5],
      [6, 9],
      [11, 4],
    ] as const;
    const pair = [
      [1, 7],
      [6, 4],
    ] as const;
    const one = [[1, 6]] as const;
    for (const [deg, list] of [
      [-172, one],
      [-150, trio],
      [-122, pair],
      [-100, one],
      [-76, pair],
      [-52, one],
      [-28, trio],
      [-6, one],
      [28, pair],
      [150, pair],
    ] as const) {
      const a = (deg / 180) * Math.PI;
      const x = cx + Math.cos(a) * 90;
      const z = TREE_Z + Math.sin(a) * 31;
      candles(list, x, 0.5, z);
      if (list.length > 1)
        this.light(x, 12, z - 2, 62, 0.62, CANDLE, {
          halo: list.length > 2 ? 13 : 9,
          flicker: 0.22,
        });
    }
    // El atril del cronista, a la derecha, y los cuencos de ofrendas al pie del tronco.
    this.stand(art('atril', lecternArt), x1 - LECTERN, 0.5, 16, WARM);
    candles([[1, 8]], x1 - LECTERN + 26, 0.5, 18);
    this.light(x1 - LECTERN + 26, 16, 14, 70, 0.8, CANDLE, { halo: 11, flicker: 0.2 });
    this.stand(
      art('fruta', () => bowlArt('fruta')),
      cx - 34,
      0.5,
      10,
      WARM,
    );
    this.stand(
      art('monedas', () => bowlArt('monedas')),
      cx + 38,
      0.5,
      11,
      WARM,
    );
    this.stand(
      art('cojin0', () => cushionArt(0)),
      cx + CUSHION,
      0.5,
      9,
      WARM,
    );

    const glass = art('cristal', lanternGlow);
    for (let f = 0; f < nivel; f++)
      LANTERNS[f]!.forEach(([px, pup, drop], i) => {
        const z = 28 - (i % 2) * 4;
        const k = scaleAt(z);
        const img = art(`farolillo${drop}`, () => lanternArt(drop));
        const x = cx + px / K;
        const up = pup / K - img.h / k;
        this.stand(img, x, up, z, WARM);
        this.shine(glass, x, up + 3.5 / k, z - 0.4, 1);
        this.light(x, up + 6 / k, z, 96, 0.72, LANTERN, { halo: 17, flicker: 0.08 });
      });

    if (nivel > 1) {
      const y = PITCH;
      this.stand(art('estante', shelfArt), x0 + 34, y, 72, WARM);
      this.stand(
        art('agua', () => bowlArt('agua')),
        x1 - 22,
        y,
        22,
        WARM,
      );
      this.stand(
        art('cojin1', () => cushionArt(1)),
        x1 - 44,
        y,
        30,
        WARM,
      );
      candles(pair, x1 - 20, y, 40);
      this.light(x1 - 20, y + 12, 38, 60, 0.6, CANDLE, { halo: 9, flicker: 0.22 });
      this.ribbons(0, -92, 130, art);
      this.ribbons(1, 92, 132, art);
    }
    if (nivel > 2) {
      const y = 2 * PITCH;
      this.stand(
        art('cojin2', () => cushionArt(2)),
        x0 + 34,
        y,
        26,
        WARM,
      );
      this.stand(
        art('cojin0', () => cushionArt(0)),
        x1 - 34,
        y,
        24,
        WARM,
      );
      this.stand(
        art('cojin1', () => cushionArt(1)),
        cx + 62,
        y,
        64,
        WARM,
      );
      candles(trio, x1 - 16, y, 36);
      candles(pair, x0 + 14, y, 40);
      this.light(x1 - 16, y + 12, 34, 60, 0.6, CANDLE, { halo: 9, flicker: 0.22 });
      this.light(x0 + 14, y + 12, 38, 60, 0.6, CANDLE, { halo: 9, flicker: 0.22 });
      this.ribbons(2, -106, 206, art);
      this.ribbons(3, 108, 190, art);
    }
  }

  /** Cintas atadas a una rama (en píxeles del árbol). */
  private ribbons(n: number, px: number, pup: number, art: Art): void {
    const img = art(`cintas${n}`, () => ribbonsArt(n));
    this.stand(img, this.cx + px / K, pup / K - img.h / K, FRONT_Z - 3, WARM, K);
  }

  /** El patio de la entrada (dos huecos): las losas, los faroles y el banco. */
  private outside(R: Rect, nivel: number, art: Art): void {
    const at = (x: number, up: number, z: number) => new Vector3(x, up, -z);
    const x0 = R.x - ROBLE_YARD;
    const [z0, z1] = [4, 62];
    this.add(
      art('losas', () => pathArt(ROBLE_YARD, z1 - z0)),
      [at(x0, 0.3, z0), at(R.x, 0.3, z0), at(R.x, 0.3, z1), at(x0, 0.3, z1)],
      OUT,
    );
    const stand = (img: PixelBuffer, x: number, z: number) =>
      this.stand(img, x, 0, z, { ...OUT, wrap: 0.6 });
    stand(art('raiz-fuera', outRootArt), R.x - 32, 10);
    const lamp = art('farol-piedra', stoneLampArt);
    for (const [x, z] of [
      [R.x - 22, 60],
      [R.x - 196, 56],
    ] as const) {
      stand(lamp, x, z);
      if (!nivel) continue;
      const k = scaleAt(z);
      this.shine(art('cristal', lanternGlow), x, STONE_LAMP_UP / k, z - 0.4, 1);
      this.light(x, (STONE_LAMP_UP + 3) / k, z - 4, 90, 0.9, LANTERN, {
        halo: 17,
        night: true,
        out: true,
      });
    }
    stand(art('banco', logBenchArt), R.x - 110, 58);
  }

  /** Una luz por racimo con orbes, del color de los que tiene: de noche tiñe las hojas. */
  private orbLamps(orbes: readonly { cls: ClassId; n: number }[]): void {
    this.lamps = this.lamps.filter((l) => !this.fromOrbs.has(l));
    this.fromOrbs.clear();
    const by = new Map<number, { n: number; x: number; up: number; c: RGB }>();
    for (const o of orbsOf(orbes)) {
      const q = by.get(o.spot.mass) ?? { n: 0, x: 0, up: 0, c: [0, 0, 0] };
      const hex = this.colors[o.cls];
      q.n++;
      q.x += o.spot.x;
      q.up += o.spot.up;
      for (const i of [0, 1, 2] as const) q.c[i] += parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
      by.set(o.spot.mass, q);
    }
    for (const [i, q] of by) {
      const m = MASSES[i]!;
      const n = this.lamps.length;
      const c = q.c.map((v) => v / q.n) as RGB;
      this.light(
        this.cx + q.x / q.n / K,
        q.up / q.n / K,
        FRONT_Z - 14,
        (m.rx + 26) / K,
        Math.min(0.85, 0.3 + q.n * 0.08),
        c,
        { flicker: 0, night: true },
      );
      this.fromOrbs.add(this.lamps[n]!);
    }
  }
  private fromOrbs = new Set<Lamp>();

  dispose(): void {
    this.look.dispose();
    this.life.dispose();
    this.orbs.dispose();
  }
}

/** A cuánto del muro de la izquierda va cada escalera de mano, y el atril, del de la derecha. */
export const LADDERS = [48, 22] as const;
export const LECTERN = 98;
/** El cojín del círculo (donde medita quien ayuda), desde el pie del tronco. */
const CUSHION = -66;

type Art = <T>(name: string, make: () => T) => T;

const sheetAt = (x: number, up: number, z: number, w: number, h: number): Corners => [
  new Vector3(x - w / 2, up, -z),
  new Vector3(x + w / 2, up, -z),
  new Vector3(x + w / 2, up + h, -z),
  new Vector3(x - w / 2, up + h, -z),
];

function flipped(b: PixelBuffer): PixelBuffer {
  const out = new PixelBuffer(b.w, b.h);
  out.blit(b, 0, 0, true);
  return out;
}

/** De arriba abajo (la otra vertiente se monta del fondo al corte). */
function upended(b: PixelBuffer): PixelBuffer {
  const out = b.clone();
  for (let y = 0; y < b.h; y++) {
    out.data.set(b.data.subarray((b.h - 1 - y) * b.w, (b.h - y) * b.w), y * b.w);
    if (b.relief && out.relief)
      out.relief.set(b.relief.subarray((b.h - 1 - y) * b.w, (b.h - y) * b.w), y * b.w);
  }
  return out;
}

const noise1 = (t: number, s: number) => {
  const v = Math.sin(t * 12.9898 + s * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
