/**
 * Los orbes en la escena: todos en dos mallas (las bolas y sus halos), que con 150 no pueden ser
 * 300 dibujos. Cada bola brilla sola, sin luz ni paleta. El halo se suma a lo de detrás en cinco
 * escalones de borde mellado, igual que el de los faroles (`HALO_FRAG` en `gl.ts`), y va pegado a
 * su orbe, a la misma profundidad: al mover la cámara no se corre.
 */
import {
  AdditiveBlending,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  NearestFilter,
  RGBAFormat,
  ShaderMaterial,
  UnsignedByteType,
} from 'three';
import { PixelBuffer } from '../../../art/pixel';
import { scaleAt } from '../view3d';
import { ORB_CLASSES, orbsOf, type OrbSet, type OrbSpot } from './orbes';
import type { ClassId } from '../../../core/party';

/** Lado de la celda de cada dibujo y los dibujos: yema, tres tamaños y el destello. */
const CELL = 9;
const FORMS: readonly (readonly string[])[] = [
  // Yema.
  ['....s....', '...sg....', '...gGg...', '....g....'],
  // Recién salido.
  ['....s....', '....s....', '...lbd...', '...bbd...', '....d....'],
  // Los de la copa.
  ['....s....', '...lbb...', '..lwbbd..', '..bbbbd..', '..bbbdd..', '...ddd...'],
  // El orbe.
  [
    '....s....',
    '...sgg...',
    '...bbb...',
    '..lwlbd..',
    '.blllbbd.',
    '.bblbbbd.',
    '.bbbbbdd.',
    '..bbddd..',
    '...ddd...',
  ],
  // El destello al abrirse.
  [
    '....w....',
    '....w....',
    '...www...',
    '..wwwww..',
    'wwwwwwwww',
    '..wwwww..',
    '...www...',
    '....w....',
    '....w....',
  ],
];

function atlas(set: OrbSet): PixelBuffer {
  const b = new PixelBuffer(CELL * FORMS.length, CELL * ORB_CLASSES.length);
  ORB_CLASSES.forEach((cls, row) => {
    const c = set[cls];
    const ink: Record<string, string> = {
      s: '#3a2a22',
      g: '#5d8c3a',
      G: '#a6d060',
      d: c.dark,
      b: c.base,
      l: c.light,
      w: '#ffffff',
    };
    FORMS.forEach((form, col) =>
      form.forEach((line, y) =>
        [...line].forEach((ch, x) => {
          if (ink[ch]) b.set(col * CELL + x, row * CELL + y, ink[ch]);
        }),
      ),
    );
  });
  return b;
}

const VERT = /* glsl */ `
  attribute vec2 aAt;      // esquina, en píxeles de la vista desde el centro
  attribute vec3 aData;    // clase, dibujo y semilla
  attribute vec3 aColor;
  attribute float aScale;  // píxeles del mundo por cada uno de la vista
  attribute float aNew;
  uniform float uBorn;     // 0-1: lo que lleva naciendo el nuevo (1: ya está)
  uniform float uTime;
  uniform float uHaloR;    // 0 en las bolas
  varying vec2 vAt;
  varying vec3 vColor;
  varying vec2 vCell;
  varying float vK;
  void main() {
    float form = aData.y;
    float grow = 1.0;
    // Late despacio, cada uno a su aire.
    float k = 0.86 + 0.14 * sin(uTime * (0.7 + fract(aData.z * 7.3) * 0.6) + aData.z * 40.0);
    if (aNew > 0.5) {
      if (uBorn < 1.0) {
        form = uBorn < 0.3 ? 0.0 : uBorn < 0.42 ? 1.0 : uBorn < 0.52 ? 2.0 : uBorn < 0.62 ? 4.0 : aData.y;
        grow = uBorn < 0.52 ? uBorn : 1.0 + 0.8 * (1.0 - smoothstep(0.52, 1.0, uBorn));
        k = uBorn < 0.52 ? uBorn : 1.0 + 0.5 * (1.0 - smoothstep(0.52, 1.0, uBorn));
      } else k = 1.05 + 0.3 * sin(uTime * 2.2);   // lo que queda de día, late más vivo
    }
    vK = k;
    vColor = aColor;
    vCell = vec2(form, aData.x);
    float R = uHaloR > 0.0 ? uHaloR * grow : 4.5;
    vAt = aAt * R;
    vec3 p = position + vec3(aAt * R * aScale, 0.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    // Por delante de su hoja sin acercarlo: si se acercara, se correría un píxel al mover la cámara.
    vec4 near = projectionMatrix * modelViewMatrix * vec4(p + vec3(0.0, 0.0, uHaloR > 0.0 ? 7.0 : 1.0), 1.0);
    gl_Position.z = near.z / near.w * gl_Position.w;
  }
`;

const BALL = /* glsl */ `
  uniform sampler2D map;
  uniform float uDim;
  varying vec2 vAt;
  varying vec2 vCell;
  void main() {
    vec2 px = floor(vec2(vAt.x + 4.5, 4.5 - vAt.y));
    if (px.x < 0.0 || px.y < 0.0 || px.x > 8.0 || px.y > 8.0) discard;
    vec4 c = texelFetch(map, ivec2(vCell * 9.0 + px + 0.5), 0);
    if (c.a < 0.5) discard;
    gl_FragColor = vec4(c.rgb * uDim, 1.0);
  }
`;

const HALO = /* glsl */ `
  uniform float uHaloR;
  uniform float uPower;
  varying vec2 vAt;
  varying vec3 vColor;
  varying float vK;
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 tc = floor(vAt);
    float h = clamp(1.0 - length(tc + 0.5) / (uHaloR * max(1.0, vK)), 0.0, 1.0);
    vec3 halo = vColor * h * h * uPower * vK;
    float jit = (hash2(floor(tc / 2.0)) - 0.5) * 0.45;
    // En escalones, pero del tono del orbe: se escalona la fuerza y no cada canal (si no, el
    // borde de un halo miel salía rojo).
    float m = max(max(halo.r, halo.g), halo.b);
    float q = max(floor(min(m, 0.8) * 7.0 + jit + 0.2), 0.0) / 7.0;
    if (q <= 0.0) discard;
    gl_FragColor = vec4(halo / m * q, 1.0);
  }
`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Dónde cae un orbe en el mundo. */
export type OrbPlace = (s: OrbSpot) => { x: number; up: number; z: number };

export class OrbField {
  readonly group = new Group();
  private geo: BufferGeometry | null = null;
  private tex: DataTexture | null = null;
  private balls: Mesh | null = null;
  private halos: Mesh | null = null;
  private ball = new ShaderMaterial({
    uniforms: {
      map: { value: null },
      uDim: { value: 1 },
      uBorn: { value: 1 },
      uTime: { value: 0 },
      uHaloR: { value: 0 },
    },
    vertexShader: VERT,
    fragmentShader: BALL,
    transparent: true,
    side: DoubleSide,
  });
  private halo = new ShaderMaterial({
    uniforms: {
      uPower: { value: 1 },
      uBorn: { value: 1 },
      uTime: { value: 0 },
      uHaloR: { value: 11 },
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
      const c = rgb(set[o.cls].base);
      for (const [cx, cy] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        pos.push(p.x, p.up, -p.z);
        at.push(cx, cy);
        data.push(ORB_CLASSES.indexOf(o.cls), o.spot.small ? 2 : 3, (n * 0.37) % 1);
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
    attr('aData', data, 3);
    attr('aColor', col, 3);
    attr('aScale', scale, 1);
    attr('aNew', isNew, 1);
    g.setIndex(index);
    this.geo = g;
    const img = atlas(set);
    const t = new DataTexture(
      new Uint8Array(img.data.buffer as ArrayBuffer),
      img.w,
      img.h,
      RGBAFormat,
      UnsignedByteType,
    );
    t.magFilter = NearestFilter;
    t.minFilter = NearestFilter;
    t.needsUpdate = true;
    this.tex = t;
    this.ball.uniforms.map!.value = t;
    this.halos = new Mesh(g, this.halo);
    this.balls = new Mesh(g, this.ball);
    this.balls.frustumCulled = this.halos.frustumCulled = false;
    // La bola, después de su halo: si no, de noche se queda en blanco.
    this.halos.renderOrder = 1;
    this.balls.renderOrder = 2;
    this.group.add(this.balls, this.halos);
  }

  /** `dark`: 0 de día, 1 de noche cerrada. `born`: 0 a 1, lo que lleva naciendo el nuevo. */
  update(t: number, dark: number, born: number): void {
    // Muchos juntos se suman: cuantos más, cada halo algo más flojo y más corto.
    const crowd = Math.min(1, this.count / 120);
    this.halo.uniforms.uHaloR!.value = Math.round((11 + 7 * dark) * (1 - 0.25 * crowd));
    this.halo.uniforms.uPower!.value = (0.7 + 0.35 * dark) * (1 - 0.35 * crowd);
    this.ball.uniforms.uDim!.value = 1;
    for (const m of [this.ball, this.halo]) {
      m.uniforms.uTime!.value = t;
      m.uniforms.uBorn!.value = born;
    }
  }

  private clear(): void {
    this.group.clear();
    this.geo?.dispose();
    this.tex?.dispose();
    this.geo = null;
    this.tex = null;
    this.count = 0;
  }

  dispose(): void {
    this.clear();
    this.ball.dispose();
    this.halo.dispose();
  }
}
