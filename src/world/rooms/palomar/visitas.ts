/**
 * Los héroes libres que suben un rato a El Palomar. `Crowd` los lleva por la escalera de la casa hasta
 * el último tramo, y ahí los deja (`arriba`); aquí salen por la trampilla, dan una vuelta por las
 * estancias (con sus escaleras de mano), se quedan mirando los nidos, el tablón o la mesa, y vuelven a la
 * trampilla. Su camino sale entero de cuándo ha subido y hasta cuándo se queda: no hay que guardarlo.
 */
import { Group, Mesh, Vector3, type ShaderMaterial } from 'three';
import type { PixelBuffer } from '../../../art/pixel';
import { CELDA, SUBE, pasoDe, type Paso } from '../crowd';
import { Look, mesh, quad, type Corners, type Shared } from '../gl';
import { scaleAt } from '../view3d';
import { APLASTA, estancias } from './forma';
import { ABAJO, TRAMPILLA } from './estancias';

/** Alguien arriba: su dibujo (el mismo que en la casa), cuándo entró y cuándo se irá (reloj de la escena). */
export interface Visita {
  id: string;
  img: PixelBuffer;
  desde: number;
  hasta: number;
}
type En = (x: number, y: number, d: number) => Vector3;

const ANDA = 24;
const TREPA = 26;
/** Por dónde se anda y dónde están la trampilla y las escaleras de mano (respecto al eje). */
const FONDO = 15;
const BOCA = { x: TRAMPILLA.x, d: (TRAMPILLA.z0 + TRAMPILLA.z1) / 2 };
const ESCALA = { mesa: ABAJO.w / 2 - 8, posta: 9 - ABAJO.w / 2, d: 17 };

interface Tramo {
  x: number;
  y: number;
  d: number;
  dura: number;
  hace: 'anda' | 'trepa' | 'mira';
}

/** El camino de subida: de la trampilla a donde se queda (`y`, hacia arriba, desde el pie). */
export function camino(nivel: number, planta: number, x: number): Tramo[] {
  const todas = estancias(nivel).reverse();
  const suelo = (i: number) => todas[i]!.y + todas[i]!.h;
  let [cx, cd] = [BOCA.x, BOCA.d];
  const out: Tramo[] = [];
  const va = (nx: number, d: number, y: number) => {
    const dura = Math.max(Math.abs(nx - cx), Math.abs(d - cd)) / ANDA;
    if (dura > 0) out.push({ x: nx, y, d, dura, hace: 'anda' });
    [cx, cd] = [nx, d];
  };
  out.push({ x: BOCA.x, y: suelo(0), d: BOCA.d, dura: 30 / TREPA, hace: 'trepa' });
  for (let i = 0; i < planta; i++) {
    va(todas[i]!.type === 'mesa' ? ESCALA.mesa : ESCALA.posta, ESCALA.d, suelo(i));
    const dura = (suelo(i) - suelo(i + 1)) / TREPA;
    out.push({ x: cx, y: suelo(i + 1), d: cd, dura, hace: 'trepa' });
  }
  va(x, FONDO, suelo(planta));
  return out;
}

const hash = (s: string) => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);

export interface Donde extends Paso {
  x: number;
  y: number;
  d: number;
}
/** Dónde está y qué hace a la hora `t`; nulo, aún (o ya) por dentro del fuste. */
export function donde(
  v: Pick<Visita, 'id' | 'desde' | 'hasta'>,
  nivel: number,
  t: number,
): Donde | null {
  const h = hash(`${v.id}${Math.round(v.desde)}`);
  const planta = h % Math.max(1, nivel);
  const x = ((h >>> 4) % 2 ? 1 : -1) * (14 + ((h >>> 6) % 34));
  const ida = camino(nivel, planta, x);
  const largo = ida.reduce((a, c) => a + c.dura, 0);
  // (A la vuelta, lo mismo del revés.)
  const vuelve = v.hasta - SUBE - t < largo;
  let u = vuelve ? v.hasta - SUBE - t : t - v.desde - SUBE;
  if (u < 0) return null;
  let de = { x: BOCA.x, y: ida[0]!.y + 30, d: BOCA.d };
  for (const c of ida) {
    if (u < c.dura) {
      const k = u / c.dura;
      const va = (a: number, z: number) => a + (z - a) * k;
      const dir = (c.x >= de.x ? 1 : -1) * (vuelve ? -1 : 1);
      return {
        x: va(de.x, c.x),
        y: va(de.y, c.y),
        d: va(de.d, c.d),
        hace: c.hace,
        dir: dir > 0 ? 1 : -1,
        anda: u * (c.hace === 'trepa' ? TREPA : ANDA),
      };
    }
    u -= c.dura;
    de = c;
  }
  return { x: de.x, y: de.y, d: de.d, hace: 'mira', dir: 1, anda: u };
}

interface Figura {
  mesh: Mesh;
  mat: ShaderMaterial;
  img: PixelBuffer;
}

export class PalomarVisitas {
  readonly group = new Group();
  private look: Look;
  private figuras = new Map<string, Figura>();
  /** Lo que ocupa cada uno, respecto al eje (para tocarle). */
  private cajas: { id: string; x: number; y: number; w: number; h: number; d: number }[] = [];

  constructor(private shared: Shared) {
    this.look = new Look(shared);
  }

  update(gente: readonly Visita[], nivel: number, pie: number, en: En, t: number): void {
    for (const [id, f] of this.figuras) {
      const v = gente.find((g) => g.id === id);
      if (v?.img === f.img) continue;
      this.group.remove(f.mesh);
      f.mat.dispose();
      (f.mat.uniforms.map!.value as { dispose(): void }).dispose();
      this.figuras.delete(id);
    }
    if (!gente.length) return this.vacia();
    this.cajas = [];
    for (const v of gente) {
      let f = this.figuras.get(v.id);
      if (!f) this.figuras.set(v.id, (f = this.pon(v.img)));
      const q = donde(v, nivel, t);
      f.mesh.visible = !!q;
      if (!q) continue;
      const uv = pasoDe(q, t + (hash(v.id) % 40) / 10);
      const k = scaleAt(q.d * APLASTA);
      const [w, h] = [CELDA.w / k, CELDA.h / k];
      const y = pie + q.y - CELDA.pies / k + h;
      const origen = en(q.x - w / 2, y, q.d);
      f.mesh.position.copy(origen);
      f.mesh.scale.set(w, h, 1);
      const u = f.mat.uniforms;
      u.uOrigin!.value.copy(origen);
      u.uAxisU!.value.set(w, 0, 0);
      u.uAxisV!.value.set(0, h, 0);
      u.uUvOffset!.value.set(...uv);
      this.cajas.push({ id: v.id, x: q.x - w / 4, y: y - h, w: w / 2, h, d: q.d * APLASTA });
    }
  }

  private vacia(): void {
    if (!this.cajas.length) return;
    this.cajas = [];
    const old = this.look;
    this.look = new Look(this.shared, old);
    old.dispose();
  }

  private pon(img: PixelBuffer): Figura {
    const v = (x: number, y: number) => new Vector3(x, y, 0);
    const corners: Corners = [v(0, 0), v(1, 0), v(1, 1), v(0, 1)];
    // (Con su propio `Look`: al irse se suelta su textura.)
    const mat = this.look.surface(img, corners, {
      ambient: [0.62, 0.55, 0.62],
      sun: 0.5,
      wrap: 0.6,
      dither: 0.03,
      halo: 0.3,
      noWeather: true,
    });
    mat.uniforms.uUvScale!.value.set(...CELDA.uv);
    const m = mesh(quad(corners, this.look), mat);
    m.frustumCulled = false;
    this.group.add(m);
    return { mesh: m, mat, img };
  }

  /** Quién se ve en ese punto; `encoge` lleva un punto de la pantalla a su hondura. */
  quien(encoge: (d: number) => { x: number; y: number }): string | null {
    for (const c of this.cajas) {
      const p = encoge(c.d);
      if (p.x >= c.x && p.x < c.x + c.w && p.y >= c.y && p.y < c.y + c.h) return c.id;
    }
    return null;
  }
}
