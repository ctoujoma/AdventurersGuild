/**
 * Los orbes en la escena: luz, no fruta. Cada uno es una chispa casi blanca, de unos pocos píxeles,
 * con su color apretado alrededor, y un resplandor que se deshace en las hojas; flota un poco, de vez en
 * cuando echa un destello en cruz y suelta motas que suben.
 *
 * Van todos en dos mallas (la luz y su halo), que con 150 no pueden ser 300 dibujos, y brillan solos,
 * sin luz ni paleta. El halo se suma a lo de detrás en escalones de borde mellado, igual que el de los
 * faroles (`HALO_FRAG` en `gl.ts`), y va pegado a su orbe, a la misma profundidad: al mover la cámara
 * no se corre.
 */
import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  ShaderMaterial,
} from 'three';
import { scaleAt } from '../view3d';
import { ORB_CLASSES, orbsOf, type OrbSet, type OrbSpot } from './orbes';
import type { ClassId } from '../../../core/party';

const VERT = /* glsl */ `
  attribute vec2 aAt;      // esquina, en píxeles de la vista desde el centro
  attribute vec2 aData;    // tamaño (0: copa, 1: dentro) y semilla
  attribute vec3 aColor;
  attribute float aScale;  // píxeles del mundo por cada uno de la vista
  attribute float aNew;
  uniform float uBorn;     // 0-1: lo que lleva naciendo el nuevo (1: ya está)
  uniform float uTime;
  uniform float uR;        // radio de lo que se pinta
  varying vec2 vAt;
  varying vec3 vColor;
  varying vec2 vData;
  varying float vK;        // cuánto brilla
  varying float vFlash;    // el destello al nacer
  void main() {
    // Late despacio, cada uno a su aire.
    float k = 0.86 + 0.14 * sin(uTime * (0.7 + fract(aData.y * 7.3) * 0.6) + aData.y * 40.0);
    float flash = 0.0;
    if (aNew > 0.5) {
      if (uBorn < 0.52) k = 0.12 + uBorn * 1.3;
      else if (uBorn < 1.0) {
        flash = 1.0 - smoothstep(0.52, 1.0, uBorn);
        k = 1.0 + 0.5 * flash;
      } else k = 1.05 + 0.3 * sin(uTime * 2.2);   // lo que queda de día, late más vivo
    }
    vK = k;
    vFlash = flash;
    vColor = aColor;
    vData = aData;
    float R = uR * (1.0 + 0.8 * flash);
    // (La centésima deshace los empates: a medio píxel justo, cada triángulo redondeaba a un lado.)
    vAt = aAt * R + 0.013;
    // Flota: sube y baja un píxel, sin medias tintas.
    float bob = floor(1.5 * sin(uTime * 0.8 + aData.y * 23.0) + 0.5);
    vec3 p = position + vec3((aAt * R + vec2(0.0, bob)) * aScale, 0.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    // Por delante de su hoja sin acercarlo: si se acercara, se correría un píxel al mover la cámara.
    vec4 near = projectionMatrix * modelViewMatrix * vec4(p + vec3(0.0, 0.0, 7.0), 1.0);
    gl_Position.z = near.z / near.w * gl_Position.w;
  }
`;

const LIGHT = /* glsl */ `
  uniform float uTime;
  varying vec2 vAt;
  varying vec3 vColor;
  varying vec2 vData;
  varying float vK;
  varying float vFlash;
  void main() {
    vec2 px = floor(vAt + 0.5);
    vec2 a = abs(px);
    float d = length(px);
    float small = 1.0 - vData.x;
    vec3 pale = mix(vColor, vec3(1.0), 0.4);
    vec4 c = vec4(0.0);
    // El color, apretado a la chispa y cada vez más transparente: sin borde.
    float in1 = 1.5 - 0.4 * small, in2 = 2.3 - 0.6 * small, in3 = 3.3 - 0.9 * small;
    if (d < in3) c = vec4(vColor, 0.42);
    if (d < in2) c = vec4(vColor, 0.85);
    if (d < in1) c = vec4(pale, 1.0);
    c.a *= clamp(vK, 0.0, 1.0);
    // La chispa.
    if (a.x + a.y < (vK < 0.45 || small > 0.5 ? 0.5 : 1.5)) c = vec4(mix(pale, vec3(1.0), 0.85), 1.0);
    // De vez en cuando (y al nacer), un destello en cruz.
    float wink = sin(uTime * (0.5 + vData.y * 0.4) + vData.y * 61.0);
    float ray = floor(max(smoothstep(0.93, 1.0, wink) * (4.5 - 1.5 * small), vFlash * 9.0) + 0.5);
    if (min(a.x, a.y) < 0.5 && max(a.x, a.y) <= ray && ray > 0.5) {
      float far = max(a.x, a.y) / (ray + 1.0);
      vec4 r = vec4(mix(vec3(1.0), pale, far), 1.0 - far * 0.75);
      if (r.a > c.a) c = r;
    }
    // Dos motas que suben y se apagan (las de la copa, sin ellas: de lejos serían ruido).
    if (small < 0.5 && vK > 0.45) {
      for (int i = 0; i < 2; i++) {
        float s = fract(vData.y * 5.7 + float(i) * 0.47);
        float t = fract(uTime * (0.13 + s * 0.07) + s * 3.1);
        vec2 m = floor(vec2((s - 0.5) * 9.0 + 1.6 * sin(uTime * 0.9 + s * 30.0), 3.5 + t * 8.0) + 0.5);
        if (all(lessThan(abs(px - m), vec2(0.5)))) {
          float k = t < 0.6 ? 0.85 : t < 0.85 ? 0.45 : 0.0;
          if (k > c.a) c = vec4(pale, k);
        }
      }
    }
    if (c.a < 0.04) discard;
    gl_FragColor = c;
  }
`;

const HALO = /* glsl */ `
  uniform float uR;
  uniform float uPower;
  varying vec2 vAt;
  varying vec3 vColor;
  varying float vK;
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 tc = floor(vAt + 0.5);
    float h = clamp(1.0 - length(tc) / (uR * max(1.0, vK)), 0.0, 1.0);
    // Mucho en el centro y una cola larga y floja.
    vec3 halo = vColor * (0.75 * h * h * h + 0.25 * h) * uPower * vK;
    float jit = (hash2(floor(tc / 2.0)) - 0.5) * 0.45;
    // En escalones, pero del tono del orbe: se escalona la fuerza y no cada canal (si no, el
    // borde de un halo miel salía rojo).
    float m = max(max(halo.r, halo.g), halo.b);
    float q = max(floor(min(m, 0.8) * 9.0 + jit + 0.2), 0.0) / 9.0;
    if (q <= 0.0) discard;
    gl_FragColor = vec4(halo / m * q, 1.0);
  }
`;

/** Lo que alcanza la luz con sus motas, en píxeles. */
const LIGHT_R = 11.5;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Dónde cae un orbe en el mundo. */
export type OrbPlace = (s: OrbSpot) => { x: number; up: number; z: number };

export class OrbField {
  readonly group = new Group();
  private geo: BufferGeometry | null = null;
  private light = new ShaderMaterial({
    uniforms: { uBorn: { value: 1 }, uTime: { value: 0 }, uR: { value: LIGHT_R } },
    vertexShader: VERT,
    fragmentShader: LIGHT,
    transparent: true,
    depthWrite: false,
  });
  private halo = new ShaderMaterial({
    uniforms: {
      uPower: { value: 1 },
      uBorn: { value: 1 },
      uTime: { value: 0 },
      uR: { value: 11 },
    },
    vertexShader: VERT,
    fragmentShader: HALO,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  private count = 0;

  set(
    list: readonly { cls: ClassId; n: number }[],
    set: OrbSet,
    place: OrbPlace,
    fresh?: { cls: ClassId; i: number },
  ): void {
    this.clear();
    const orbs = orbsOf(list);
    this.count = orbs.length;
    if (!orbs.length) return;
    const pos: number[] = [];
    const at: number[] = [];
    const data: number[] = [];
    const col: number[] = [];
    const scale: number[] = [];
    const isNew: number[] = [];
    const index: number[] = [];
    orbs.forEach((o, n) => {
      const p = place(o.spot);
      const c = rgb(set[o.cls]);
      for (const [cx, cy] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        pos.push(p.x, p.up, -p.z);
        at.push(cx, cy);
        data.push(o.spot.small ? 0 : 1, (ORB_CLASSES.indexOf(o.cls) * 0.23 + o.i * 0.37) % 1);
        col.push(c[0]!, c[1]!, c[2]!);
        scale.push(1 / scaleAt(p.z));
        isNew.push(fresh && fresh.cls === o.cls && fresh.i === o.i ? 1 : 0);
      }
      index.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3);
    });
    const g = new BufferGeometry();
    const attr = (name: string, v: number[], size: number) =>
      g.setAttribute(name, new Float32BufferAttribute(v, size));
    attr('position', pos, 3);
    attr('aAt', at, 2);
    attr('aData', data, 2);
    attr('aColor', col, 3);
    attr('aScale', scale, 1);
    attr('aNew', isNew, 1);
    g.setIndex(index);
    this.geo = g;
    const halos = new Mesh(g, this.halo);
    const lights = new Mesh(g, this.light);
    lights.frustumCulled = halos.frustumCulled = false;
    // La luz, después de los halos: si no, de noche se quedan todas en blanco.
    halos.renderOrder = 1;
    lights.renderOrder = 2;
    this.group.add(halos, lights);
  }

  /** `dark`: 0 de día, 1 de noche cerrada. `born`: 0 a 1, lo que lleva naciendo el nuevo. */
  update(t: number, dark: number, born: number): void {
    // Muchos juntos se suman: cuantos más, cada halo algo más flojo y más corto.
    const crowd = Math.min(1, this.count / 120);
    this.halo.uniforms.uR!.value = Math.round((11 + 7 * dark) * (1 - 0.25 * crowd));
    this.halo.uniforms.uPower!.value = (0.95 + 0.15 * dark) * (1 - 0.35 * crowd);
    for (const m of [this.light, this.halo]) {
      m.uniforms.uTime!.value = t;
      m.uniforms.uBorn!.value = born;
    }
  }

  private clear(): void {
    this.group.clear();
    this.geo?.dispose();
    this.geo = null;
    this.count = 0;
  }

  dispose(): void {
    this.clear();
    this.light.dispose();
    this.halo.dispose();
  }
}
