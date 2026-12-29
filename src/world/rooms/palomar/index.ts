/**
 * El Palomar montado en la escena (`docs/palomar.md`): la torre de detrás de la taberna, por dentro (las
 * estancias, en corte) y por fuera. Va aparte del edificio, con su grupo y sus materiales: solo se rehace
 * si cambia ella (de nivel, de sitio, de tejado o de escudo), no con cada obra.
 *
 * Está en un sitio fijo del mundo, pegada a la espalda de la taberna (`DETRAS`), y ampliada lo que ahí
 * encoge la perspectiva, para que salga con sus píxeles justos; al mover la cámara, de lado o de arriba
 * abajo, se corre lo que le toca. Para que la taberna la tape, en cada fotograma se aleja además **desde
 * el ojo** (`FONDO`), que no cambia lo que se ve. Va aplastada hacia el corte (`APLASTA`): la cámara está muy cerca y a algo tan alto lo
 * deformaría mucho. De lejos (`cover`) la cierran por delante las piezas con `tapa`, con las ventanas
 * huecas: por ellas se ve lo de dentro.
 */
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Vector3,
  type ShaderMaterial,
} from 'three';
import { P } from '../../../art/palette';
import { PixelBuffer } from '../../../art/pixel';
import type { Room } from '../../../core/model';
import type { PalomarScene } from '../../../core/palomar';
import type { RoofId } from '../../../data/custom';
import { GROUND } from '../../geometry';
import { planksV } from '../../paint';
import { shield } from '../../props';
import { costados } from '../cuerpo';
import { Look, mesh, quad, type Corners, type Shared, type SurfaceOpts } from '../gl';
import { DEPTH, floorY } from '../layout';
import { memo } from '../memo';
import { chalkPlan, ruinThings } from '../ruina';
import type { Lamp } from '../RoomScene';
import { NO_LOOK } from '../salon';
import type { RoomArt, Thing } from '../salas/kit';
import { backWall, ceilingTex, floorTex } from '../textures';
import { FLIGHT_Z, flightArt } from '../stairs';
import { BACK, scaleAt } from '../view3d';
import {
  TRAMPILLA,
  paredCurva,
  salaMesa,
  salaNidos,
  salaPosta,
  trampilla,
  type Estancia,
} from './estancias';
import {
  ALERO,
  APLASTA,
  BARRIGA,
  HONDA,
  TEJADO,
  alto,
  barriga,
  estancias,
  piezas,
  vuelo,
  type Pieza,
  type Punto3,
} from './forma';
import type { SitioPalomar } from './sitio';
import { PalomarPolea } from './polea';
import { PalomarVisitas, type Visita } from './visitas';
import { PalomarVida, type Pared } from './vida';

/** Los colores de la casa. */
export interface CasaPalomar {
  tejado?: RoofId;
  color: string;
  oscuro: string;
  simbolo: string;
}

/**
 * Lo que se aleja del ojo, y dónde está de verdad su corte: al fondo de la taberna, a medio camino entre la
 * escalera que entra en ella (`FLIGHT_Z`) y el canto de atrás del tejado, para que case con las dos cosas.
 */
const FONDO = DEPTH + 40;
export const DETRAS = (FLIGHT_Z + DEPTH + 6) / 2;
/** Lo que se corre por cada píxel que se mueve el ojo, por estar tan atrás. */
const CORRE = 1 - scaleAt(DETRAS);
/** La hondura de una estancia, ya aplastada, y la escala de su pared del fondo. */
const D = DEPTH * APLASTA;
const K = scaleAt(D);

/** Dónde está la cámara, en el mundo (`eyeOf`). */
interface Ojo {
  x: number;
  y: number;
}
type Tinte = SurfaceOpts['ambient'];
const SALA: Tinte = [0.44, 0.38, 0.46];
/** (Más clara que las demás salas rotas: ahí arriba entra la luz por el tejado.) */
const SALA_ROTA: Tinte = [0.44, 0.45, 0.6];
const CURVA: Tinte = [1.25, 1.1, 0.95];
const CURVA_ROTA: Tinte = [0.58, 0.52, 0.6];
const FUERA: Tinte = [0.3, 0.28, 0.42];

/** Las tablas de la pared del fondo, a los lados del dibujo de cada estancia. */
const TABLA = [P.plum, P.bark, P.rust, P.oak];
const TABLA_ROTA = [P.black, P.plum, P.bark, P.rust];

const ARTE: Record<Estancia, RoomArt> = { nidos: salaNidos(), posta: salaPosta, mesa: salaMesa };

/** Una estancia, contada como sala para los pintores de paredes y suelos (`despensa`: sin ventanas). */
const comoSala = (type: Estancia, nivel: number): Room => ({
  id: `palomar-${type}`,
  type: 'despensa',
  col: 0,
  floor: 9,
  w: 1,
  h: 1,
  level: nivel,
  spent: 0,
});

export class PalomarArt {
  readonly group = new Group();
  lamps: Lamp[] = [];
  private torre = new Group();
  /** El tramo que sube desde el último rellano (este, en el edificio: no se aleja). */
  readonly tramo = new Group();
  private look: Look;
  private sitio: SitioPalomar | null = null;
  private data: PalomarScene | null = null;
  private casa: CasaPalomar | null = null;
  private hecha = '';
  /** Lo que la cierra de lejos, y lo que se enciende de noche. */
  private tapas: ShaderMaterial[] = [];
  private tapaG = new Group();
  private luces: ShaderMaterial[] = [];

  private vida: PalomarVida;
  private visitas: PalomarVisitas;
  private polea: PalomarPolea;

  constructor(private shared: Shared) {
    this.look = new Look(shared);
    this.vida = new PalomarVida(shared);
    this.visitas = new PalomarVisitas(shared);
    this.polea = new PalomarPolea(shared);
    this.group.add(this.torre, this.tapaG, this.polea.group);
    this.group.add(this.vida.group, this.visitas.group);
    this.group.visible = false;
  }

  /** Dónde está (nulo: no se ve) y cómo va. */
  set(
    sitio: SitioPalomar | null,
    data: PalomarScene | null | undefined,
    casa: CasaPalomar | null,
  ): void {
    this.sitio = data ? sitio : null;
    this.data = data ?? null;
    this.casa = casa;
    this.group.visible = this.tramo.visible = !!this.sitio;
    if (!this.sitio) {
      this.lamps = [];
      return this.vida.limpia();
    }
    this.build();
    const { nivel, amigos = [], recados, gaceta, paloma } = this.data!;
    const en = (x: number, y: number, d: number) => this.en(x, y, d);
    const { cesta, barril } = this.data!;
    this.polea.set(nivel, this.sitio.y, !!cesta, !!barril, en);
    this.vida.set(amigos, this.abierta, nivel, this.pared(), en, recados, gaceta, paloma);
  }

  /** Con los postigos abiertos: ni los ha echado ni está sin conexión. */
  private get abierta(): boolean {
    return !this.data!.cerrado && this.data!.conectado !== false;
  }

  /** La pared del fondo de los nidos (ver `estancia`). */
  private pared(): Pared {
    const { y } = this.sitio!;
    const todas = estancias(this.data!.nivel);
    const e = todas[0]!;
    const posta = todas.find((x) => x.type === 'posta');
    const [w, h] = [Math.round(e.w * K), Math.round(e.h * K)];
    return {
      w,
      h,
      dx: (w - Math.round(e.w * BACK)) >> 1,
      dy: h - Math.round(e.h * BACK),
      k: K,
      suelo: y + e.y + e.h,
      techo: y + e.y,
      ...(posta ? { posta: { suelo: y + posta.y + posta.h, w: posta.w } } : {}),
    };
  }

  /** `gente`: los que han subido de visita (`Crowd.arriba`), a la hora `t` de la escena. `carbon`: fuera de su cartel. `quietas`: las velas de los nidos, sin temblar. */
  update(dt: number, gente: readonly Visita[], t: number, carbon: boolean, quietas = false): void {
    if (!this.sitio) return;
    this.vida.update(dt, carbon, quietas);
    this.polea.update(dt, quietas);
    const en = (x: number, y: number, d: number) => this.en(x, y, d);
    this.visitas.update(gente, this.data!.nivel, this.sitio.y, en, t);
  }

  /** Por dónde sube la gente: su escalera y el último rellano (en ruinas, nadie). */
  get subida(): { x: number; rellano: number } | null {
    const s = this.sitio;
    return s && this.data!.nivel ? { x: s.x, rellano: s.rellano } : null;
  }

  /** Lo que hay a `hondo` del corte en un punto de la vista: respecto al eje y al mundo. */
  private encoge(wx: number, wy: number, ojo: Ojo, hondo: number) {
    const k = scaleAt(hondo);
    const c = this.corre(ojo);
    return {
      x: ojo.x - c.x + (wx - ojo.x) / k - this.sitio!.x,
      y: ojo.y - c.y + (wy - ojo.y) / k,
    };
  }

  /** El héroe de visita que se ve en ese punto (id). */
  visita(wx: number, wy: number, ojo: Ojo): string | null {
    if (!this.sitio) return null;
    return this.visitas.quien((d) => this.encoge(wx, wy, ojo, d));
  }

  /** El amigo cuyo nido se ve en ese punto, con la cámara en `ojo`. */
  nido(wx: number, wy: number, ojo: Ojo) {
    const s = this.sitio;
    if (!s) return null;
    const c = this.corre(ojo);
    // (La pared está al fondo: se ve encogida hacia el ojo.)
    const p = this.encoge(wx, wy, ojo, D);
    const n = this.vida.quien(p.x, p.y);
    if (!n) return null;
    return {
      id: n.id,
      x: ojo.x + (n.x + s.x - ojo.x + c.x) * K,
      y: ojo.y + (n.y - ojo.y + c.y) * K,
      w: n.w * K,
      h: n.h * K,
    };
  }

  /** Su eje en el mundo (de frente); nulo si no está. */
  get eje(): number | null {
    return this.sitio?.x ?? null;
  }

  /** Lo más alto que se ve de ella (la veleta, con el ojo a su altura); nulo si no está. */
  get techo(): number | null {
    if (!this.sitio || !this.data) return null;
    const y = this.sitio.y - alto(this.data.nivel) - TEJADO - 24;
    return y + this.corre({ x: 0, y }).y;
  }

  /** Dónde se ve cada estancia (y el tejado), con la cámara en `ojo`: para tocarla y mirarla. */
  zonas(
    ojo: Ojo,
  ): { id: Estancia | 'polea' | 'tejado'; x: number; y: number; w: number; h: number }[] {
    const { sitio: s, data } = this;
    if (!s || !data) return [];
    const c = this.corre(ojo);
    const [x, pie] = [s.x + c.x, s.y + c.y];
    const a = pie - alto(data.nivel);
    const polea = PalomarPolea.zona(data.nivel);
    return [
      ...estancias(data.nivel).map((e) => ({
        id: e.type,
        x: x - e.w / 2 - BARRIGA,
        y: pie + e.y,
        w: e.w + 2 * BARRIGA,
        h: e.h,
      })),
      ...(polea ? [{ id: 'polea' as const, ...polea, x: x + polea.x, y: pie + polea.y }] : []),
      { id: 'tejado' as const, x: x - 70, y: a - TEJADO * 0.8, w: 140, h: TEJADO * 0.8 },
    ];
  }

  /**
   * Lo que se corre su corte respecto al de la taberna, con la cámara en `ojo`: lo que le toca a algo que
   * está ahí detrás. Con el ojo frente a su eje y a la altura de su pie, nada.
   */
  corre(ojo: Ojo): Ojo {
    const s = this.sitio;
    return s ? { x: (ojo.x - s.x) * CORRE, y: (ojo.y - s.y) * CORRE } : { x: 0, y: 0 };
  }

  /** Antes de pintar: la coloca según el ojo. `cover`: lo cerrada que se ve (0 a 1); `night`, lo de noche. */
  draw(ojo: Ojo, cover: number, night: number): void {
    if (!this.sitio) return;
    const s = 1 / scaleAt(FONDO);
    this.group.scale.setScalar(s);
    const c = this.corre(ojo);
    this.group.position.set(
      ojo.x * (1 - s) + c.x * s,
      (GROUND - ojo.y) * (1 - s) - c.y * s,
      -FONDO,
    );
    this.tapaG.visible = cover > 0.01;
    for (const m of this.tapas) m.uniforms.uFade!.value = cover;
    for (const m of this.luces) m.uniforms.uFade!.value = night;
  }

  // ---------- Montaje ----------

  private build(): void {
    const { nivel } = this.data!;
    const cerrado = nivel > 0 && !this.abierta;
    const s = this.sitio!;
    const c = this.casa!;
    const key = JSON.stringify([nivel, cerrado, s, c]);
    if (key === this.hecha) return;
    this.hecha = key;
    this.torre.clear();
    this.tramo.clear();
    this.tapaG.clear();
    this.lamps = [];
    this.tapas = [];
    this.luces = [];
    const old = this.look;
    this.look = new Look(this.shared, old);
    const forma = memo(`palomar:forma:${JSON.stringify([nivel, cerrado, s.fuste, c])}`, () =>
      piezas({
        nivel,
        tejado: c.tejado,
        color: c.color,
        oscuro: c.oscuro,
        escudo: shield(c.color, c.oscuro, c.simbolo),
        postigos: cerrado,
        fuste: s.fuste,
      }),
    );
    for (const p of forma) this.pieza(p);
    const todas = estancias(nivel);
    todas.forEach((e, i) => this.estancia(e, i, nivel, i === todas.length - 1));
    if (nivel) this.sube(s);
    old.dispose();
  }

  private sube(s: SitioPalomar): void {
    const img = flightArt(s.rellano);
    const k = scaleAt(FLIGHT_Z);
    const [w, h, base] = [img.w / k / 2, img.h / k, GROUND - floorY(s.rellano)];
    const v = (dx: number, dy: number) => new Vector3(s.x + dx, base + dy, -FLIGHT_Z);
    const corners: Corners = [v(-w, 0), v(w, 0), v(w, h), v(-w, h)];
    const o = { ambient: [0.4, 0.35, 0.5] as Tinte, sun: 0.35, wrap: 0.6, dither: 0.03 };
    this.tramo.add(mesh(quad(corners, this.look), this.look.surface(img, corners, o)));
  }

  /** Un punto de la torre (respecto a su eje; `y`, en el mundo) a `d` de hondo. */
  private en(x: number, y: number, d: number): Vector3 {
    return new Vector3(this.sitio!.x + x, GROUND - y, -d * APLASTA);
  }

  private plano(img: PixelBuffer, corners: Corners, o: SurfaceOpts): void {
    this.torre.add(mesh(quad(corners, this.look), this.look.surface(img, corners, o)));
  }

  /** Una pieza de la forma, doblada. */
  private pieza(p: Pieza): void {
    const pie = this.sitio!.y;
    const geo = this.look.own(dobla(p, ([x, y, z]) => this.en(x, pie + y, z)));
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox!;
    // La luz le da como a un lienzo de pared de su tamaño.
    const y1 = Math.max(max.y, min.y + 1);
    const lienzo: Corners = [
      new Vector3(min.x, min.y, max.z),
      new Vector3(max.x, min.y, max.z),
      new Vector3(max.x, y1, max.z),
      new Vector3(min.x, y1, max.z),
    ];
    const mat = this.look.surface(p.tex, lienzo, {
      ambient: FUERA,
      sun: 1,
      dither: 0,
      side: DoubleSide,
      // (Lo que cierra el corte no se alumbra con los faroles de dentro.)
      ...(p.tapa ? { wrap: 0, halo: 0 } : {}),
    });
    if (p.tapa) this.tapas.push(mat);
    (p.tapa ? this.tapaG : this.torre).add(mesh(geo, mat));
    if (!p.luz || !this.data!.nivel) return;
    const luz = this.look.glow(p.luz, 1);
    this.luces.push(luz);
    const m = mesh(geo, luz);
    m.position.z = 0.4;
    this.torre.add(m);
  }

  /** Una figura de pie, con su base en (`x` del eje, `base`) y a `z` de hondo. */
  private figura(
    img: PixelBuffer,
    x: number,
    base: number,
    z: number,
    ambient: Tinte,
    sun: number,
    th?: Pick<Thing, 'thick' | 'mat'>,
  ): void {
    const hondo = z * APLASTA;
    const k = scaleAt(hondo);
    const [w, h] = [img.w / k, img.h / k];
    const o = { ambient, sun, wrap: 0.6, dither: 0.03 };
    this.plano(
      img,
      [
        this.en(x - w / 2, base, z),
        this.en(x + w / 2, base, z),
        this.en(x + w / 2, base - h, z),
        this.en(x - w / 2, base - h, z),
      ],
      { ...o, bevel: true },
    );
    if (!th?.thick) return;
    const fondo = Math.min(D - 0.5, hondo + th.thick * APLASTA);
    const left = this.sitio!.x + x - w / 2;
    for (const c of costados(img, left, base - h, hondo, fondo, th.mat))
      this.plano(c.tex, c.corners, o);
  }

  private estancia(
    e: ReturnType<typeof estancias>[number],
    i: number,
    nivel: number,
    abajo: boolean,
  ): void {
    const { type, w, h } = e;
    const y = this.sitio!.y + e.y;
    const suelo = y + h;
    const ruina = nivel < 1;
    const arte = ARTE[type];
    const sala = comoSala(type, nivel);
    const luz = { ambient: ruina ? SALA_ROTA : SALA, sun: ruina ? 0.25 : 0.55 };
    const m = w / 2;
    const de = <T>(que: string, f: () => T) => memo(`palomar:${type}:${nivel}:${que}`, f);

    // La pared del fondo, a la hondura de la torre: los píxeles de la sala, con un poco más de tabla a
    // los lados y una viga arriba.
    const fondo = de('fondo', () => {
      const back = backWall(sala, w, h, undefined, arte);
      const f = new PixelBuffer(Math.round(w * K), Math.round(h * K));
      const [dx, dy] = [(f.w - back.w) >> 1, f.h - back.h];
      // (Lo de los lados, solo tabla: ahí el dibujo de la sala no llega y repetido dejaba medios nidos.)
      planksV(f, 0, 0, f.w, f.h, `palomar-${type}-lados`, ruina ? TABLA_ROTA : TABLA, 7);
      // (Copiado tal cual: el arco es un hueco de verdad.)
      for (let v = 0; v < back.h; v++)
        for (let x = 0; x < back.w; x++)
          f.data[(v + dy) * f.w + x + dx] = back.data[v * back.w + x]!;
      f.rect(0, 0, f.w, dy, P.bark);
      f.hline(0, dy - 1, f.w, P.plum);
      f.hline(0, dy - 2, f.w, ruina ? P.rust : P.oak);
      return f;
    });
    const [W2, H2] = [fondo.w / K / 2, fondo.h / K];
    this.plano(
      fondo,
      [
        this.en(-W2, suelo, DEPTH),
        this.en(W2, suelo, DEPTH),
        this.en(W2, suelo - H2, DEPTH),
        this.en(-W2, suelo - H2, DEPTH),
      ],
      luz,
    );

    // Las dos paredes de lado, en curva: de la esquina del fondo hacia fuera.
    const N = 14;
    const paso = 5;
    const pared = de('curva', () => paredCurva(type, nivel, N * paso, Math.round(h * 0.8)));
    const curva: SurfaceOpts = {
      ambient: ruina ? CURVA_ROTA : CURVA,
      sun: ruina ? 0.05 : 0.3,
      dither: 0,
      side: DoubleSide,
    };
    const punto = (s: number, k: number) => {
      const t = Math.cos(((k / N) * Math.PI) / 2);
      return [s * (m + barriga(t)), DEPTH * t] as const;
    };
    for (const s of [-1, 1])
      for (let k = 0; k < N; k++) {
        const tira = pared.crop(k * paso, 0, paso, pared.h);
        const [a, z] = [punto(s, k), punto(s, k + 1)];
        const [iz, der] = s > 0 ? [a, z] : [z, a];
        const img = new PixelBuffer(paso, pared.h);
        img.blit(tira, 0, 0, s < 0);
        this.plano(
          img,
          [
            this.en(iz[0], suelo, iz[1]),
            this.en(der[0], suelo, der[1]),
            this.en(der[0], y, der[1]),
            this.en(iz[0], y, iz[1]),
          ],
          curva,
        );
      }

    // El suelo y el techo, de una pieza hasta la curva y hasta el borde redondo de delante.
    const semilla = `palomar${type}`;
    const raso = { ...luz, dither: 0 };
    const liso = { ...sala, level: Math.min(nivel, 2) };
    this.redondel(
      de('suelo', () =>
        recorta(
          floorTex(sala, 'madera', w, semilla, arte),
          floorTex(liso, 'madera', w, semilla, arte),
          { radio: vuelo(i), m, suelo: true },
        ),
      ),
      vuelo(i),
      suelo,
      true,
      raso,
    );
    const rt = i ? vuelo(i - 1) : ALERO;
    this.redondel(
      de('techo', () => {
        const t = ceilingTex('madera', w, semilla);
        // (En ruinas, el tejado se ha llevado el techo de la derecha.)
        return recorta(t, t, { radio: rt, m, suelo: false, falta: !i && ruina });
      }),
      rt,
      y,
      false,
      raso,
    );

    // Los muebles y sus luces.
    const cosas = de('muebles', () =>
      ruina
        ? [...(arte.ruin?.(sala, w, NO_LOOK) ?? []), ...ruinThings(sala, w)]
        : (arte.things?.(sala, w, NO_LOOK) ?? []),
    );
    if (ruina)
      this.figura(
        de('tiza', () => chalkPlan(arte.things!({ ...sala, level: 1 }, w, NO_LOOK), w, h, D - 1)),
        0,
        suelo,
        DEPTH - 1,
        luz.ambient,
        luz.sun,
      );
    for (const c of cosas) {
      const k = scaleAt(c.z * APLASTA);
      const base = c.hang ? y + c.y + c.img.h / k : suelo - c.y;
      this.figura(c.img, c.x - m, base, c.z, luz.ambient, luz.sun, c);
      if (!c.light) continue;
      const l = c.light;
      const foco = this.en(c.x - m, base - l.dy / k, c.z);
      this.lamps.push({
        pos: foco.clone().setZ(foco.z + 6),
        glow: foco,
        r: l.r,
        color: l.color,
        power: l.power,
        flicker: l.flicker,
        zone: [
          this.sitio!.x - m - BARRIGA,
          GROUND - suelo - 8,
          this.sitio!.x + m + BARRIGA,
          GROUND - y + 8,
        ],
        seed: Math.round(c.x * 7 + foco.y * 13),
        fire: false,
        deep: !!l.steady,
        halo: l.steady ? 0 : l.r >= 70 ? Math.round(14 * Math.sqrt(l.power)) : 7,
      });
    }
    if (abajo) this.entrada(suelo, ruina);
  }

  private redondel(
    img: PixelBuffer,
    radio: number,
    y: number,
    suelo: boolean,
    o: SurfaceOpts,
  ): void {
    const z0 = -Math.ceil(radio * HONDA);
    // (El suelo mira hacia arriba y el techo, hacia abajo: el orden de las esquinas.)
    const [a, z] = suelo ? [z0, DEPTH] : [DEPTH, z0];
    this.plano(
      img,
      [this.en(-radio, y, a), this.en(radio, y, a), this.en(radio, y, z), this.en(-radio, y, z)],
      o,
    );
  }

  /** La trampilla del piso de abajo: por ella se entra y se sale, por dentro del fuste. */
  private entrada(y: number, ruina: boolean): void {
    const { w, z0, z1, x } = TRAMPILLA;
    const t = memo(`palomar:trampilla:${ruina}`, () => trampilla(ruina));
    const ambient = ruina ? SALA_ROTA : CURVA;
    const v = (dx: number, d: number) => this.en(x + dx, y - 0.4, d);
    this.plano(t.hueco, [v(-w / 2, z0), v(w / 2, z0), v(w / 2, z1), v(-w / 2, z1)], {
      ambient,
      sun: 0.3,
      dither: 0,
    });
    this.figura(t.tapa, x, y, z1, ambient, 0.1);
    this.figura(t.escala, x, y, z1 - 3, ambient, 0.1);
  }
}

/** Fuera de 0…`n`, se repite en espejo. */
const espejo = (k: number, n: number) => (k < 0 ? -1 - k : k >= n ? 2 * n - 1 - k : k);

/**
 * Un suelo (o un techo) de `radio`, redondo por delante: por dentro, el de la sala; lo que sobresale
 * repite sus tablas en espejo. En el suelo, la primera fila es la del fondo; en el techo, la de delante.
 */
function recorta(
  sala: PixelBuffer,
  liso: PixelBuffer,
  o: { radio: number; m: number; suelo: boolean; falta?: boolean },
): PixelBuffer {
  const { radio, m } = o;
  const sale = Math.ceil(radio * HONDA);
  const b = new PixelBuffer(radio * 2, DEPTH + sale);
  for (let v = 0; v < b.h; v++)
    for (let u = 0; u < b.w; u++) {
      const [x, z] = [u + 0.5 - radio, v + 0.5 - sale];
      const fuera = z > 0 && Math.abs(x) > m + 3 + barriga(Math.min(1, z / DEPTH));
      const borde = z < 0 && Math.hypot(x / radio, z / (radio * HONDA)) < 1;
      if ((z > 0 ? fuera : !borde) || (o.falta && x > -8 && !(z > 0))) continue;
      const src = z > 0 && Math.abs(x) < m ? sala : liso;
      const k = Math.min(src.h - 1, Math.floor(Math.abs(z) / 2));
      const fila = o.suelo ? src.h - 1 - k : k;
      b.data[(o.suelo ? b.h - 1 - v : v) * b.w + u] = src.get(
        espejo(Math.floor(x + m), src.w),
        fila,
      );
    }
  return b;
}

/** La malla de una pieza, doblada como diga. */
function dobla(p: Pieza, V: (q: Punto3) => Vector3): BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= p.filas; j++)
    for (let i = 0; i <= p.cols; i++) {
      const v = V(p.en(i / p.cols, j / p.filas));
      pos.push(v.x, v.y, v.z);
      uv.push(i / p.cols, 1 - j / p.filas);
      if (i === p.cols || j === p.filas) continue;
      const k = j * (p.cols + 1) + i;
      const b = k + p.cols + 1;
      idx.push(b, b + 1, k + 1, b, k + 1, k);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
