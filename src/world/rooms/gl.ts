/**
 * Piezas de three.js de la vista 3D: los materiales (con su luz propia y la paleta del juego),
 * las texturas sacadas de los búferes de píxeles y los planos con los que se arma todo.
 *
 * La luz es nuestra y no la de three.js: cada foco solo alumbra dentro de su zona (la sala en
 * la que está), así no se cuela por las paredes. El color final se pasa a la paleta con un
 * tramado anclado a los téxeles de cada superficie: el tramado se mueve con lo pintado y no
 * con la pantalla, y la imagen no «bulle» al mover la cámara.
 */
import {
  BufferGeometry,
  CustomBlending,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  FloatType,
  FrontSide,
  Matrix4,
  Mesh,
  NearestFilter,
  OneFactor,
  RGBAFormat,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  SrcAlphaFactor,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  ZeroFactor,
  type Side,
  type Texture,
} from 'three';
import { P } from '../../art/palette';
import { bevelRelief, type PixelBuffer } from '../../art/pixel';
import { GROUND } from '../geometry';
import { GRID, LIST_H, LIST_W, LightGrid } from './lightGrid';
import { memoOf } from './memo';
import { PARTITION, SLAB } from './layout';

/** Máscara de lluvia vacía (hasta que hay edificio). */
const DRY = new DataTexture(new Uint8Array(1), 1, 1, RedFormat, UnsignedByteType);
DRY.needsUpdate = true;

/** Cajas con las que se calcula la sombra del edificio fuera. */
export const MAX_BOXES = 16;

/**
 * Focos que caben a la vez: van en una textura (una columna por foco: posición y alcance, color
 * y halo, zona), así que pueden ser muchos; cada píxel solo mira los de su casilla
 * (`lightGrid.ts`).
 */
export const MAX_LIGHTS = 256;
/** En el modo rendimiento, cuántos focos se quedan de cada sala. */
export const FEW_LIGHTS = 3;

/**
 * En el modo rendimiento, los focos que más alumbran de cada sala (los que comparten zona), en el
 * mismo orden. Solo los del centro de la vista no: dejaba salas enteras a oscuras.
 */
export function pocasLuces<
  T extends { zone: readonly number[]; r: number; power: number; fire?: boolean },
>(focos: readonly T[], max = FEW_LIGHTS): T[] {
  const salas = new Map<number, T[]>();
  for (const f of focos) {
    const sala = f.zone[0]! * 8192 + f.zone[1]!;
    const de = salas.get(sala);
    if (de) de.push(f);
    else salas.set(sala, [f]);
  }
  // (El fuego, antes que la luz de una ventana: una chimenea sin su resplandor parece apagada.)
  const fuerza = (f: T) => f.r * f.power * (f.fire ? 1.5 : 1);
  const fuera = new Set<T>();
  for (const de of salas.values())
    if (de.length > max)
      for (const f of de.sort((a, b) => fuerza(b) - fuerza(a)).slice(max)) fuera.add(f);
  return focos.filter((f) => !fuera.has(f));
}
/** Lo que se busca por el relieve la sombra de un saliente, en téxeles (0: sin esas sombras). */
export const RELIEF_MARCH = 16;

export const rgb = (hex: string) =>
  new Vector3(
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  );

/**
 * Colores a los que se puede llegar al iluminar. Los rosas y el morado se quedan fuera: la luz
 * cálida sobre yeso o piedra caía en ellos y las paredes se veían rosas.
 */
const OFF = new Set<string>([P.hot, P.rose, P.coral, P.grape]);
const PALETTE = [...new Set<string>(Object.values(P))].filter((c) => !OFF.has(c)).map(rgb);

const SURFACE_VERT = /* glsl */ `
  uniform vec2 uUvOffset;
  uniform vec2 uUvScale;
  // El viento (árboles): cuánto se corre lo de arriba, en píxeles del mundo (lo de abajo, nada).
  uniform float uSway;
  // Lo que se balancea: cuánto se corre de lado por cada píxel que se aleja de su gancho (x) y a
  // qué altura del mundo está el gancho (y). Y lo que gira sobre su gancho hacia el fondo (z, en
  // radianes): lo plano que cuelga, como una tabla. Ver balanceo.ts.
  uniform vec3 uTilt;
  varying vec2 vUv;
  void main() {
    vUv = uUvOffset + uv * uUvScale;
    vec3 p = position;
    p.x += uSway * uv.y + uTilt.x * (p.y - uTilt.y);
    if (uTilt.z != 0.0) {
      float d = p.y - uTilt.y;
      p.y = uTilt.y + d * cos(uTilt.z);
      p.z += d * sin(uTilt.z);
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const SURFACE_FRAG = /* glsl */ `
  #define LIGHTS ${MAX_LIGHTS}
  #define COLORS ${PALETTE.length}
  uniform sampler2D map;
  uniform vec3 uOrigin;
  uniform vec3 uAxisU;
  uniform vec3 uAxisV;
  uniform vec3 uNormal;
  uniform vec3 uAmbient;
  uniform float uSun;
  uniform float uWrap;
  uniform float uDither;
  uniform float uHalo;
  uniform vec3 uDaylight;
  uniform highp sampler2D uLights;
  // Los focos de cada trozo del mundo (ver lightGrid.ts).
  uniform highp sampler2D uGrid;
  uniform highp sampler2D uGridList;
  uniform vec4 uGridAt;
  uniform vec3 uPalette[COLORS];
  uniform vec2 uUvOffset;
  uniform vec2 uUvScale;
  // Sombras de los focos (prueba): profundidad de la escena vista desde la cámara.
  uniform sampler2D uDepth;
  uniform float uShadows;
  uniform mat4 uProj;
  uniform float uRim;
  uniform float uAmbK;
  // Color sin paleta ni trama (luz con ambiente): la luz va en bandas de borde mellado.
  uniform float uBands;
  uniform float uZonePad;
  // Sol con dirección (luz con ambiente): de dónde viene y cuánto manda (0 = la luz de siempre).
  uniform vec3 uSunDir;
  uniform float uSunK;
  // Lo tapado que está el sol por el tiempo (nublado, niebla): luz plana y sin sombra.
  uniform float uSunHide;
  // Lo mojado que está lo de fuera (lluvia): más oscuro y con brillos en lo que mira arriba.
  uniform float uWet;
  // Dónde no llueve (las salas y su corte; ver lluvia.ts): ahí no se moja. Desde fuera, sí.
  uniform sampler2D uRainMask;
  uniform vec4 uRainMaskAt;
  uniform float uWetCover;
  // Charcos en el suelo de fuera (no en el modo rendimiento): reflejan el cielo (uSkyRefl) y les caen gotas.
  uniform float uPuddle;
  // La nieve posada (0–1): manchas que crecen en lo plano y copetes en lo que mira arriba.
  uniform float uSnowCover;
  uniform float uNoWeather;
  uniform vec3 uSkyRefl;
  uniform float uClock;
  bool dryAt(vec3 world) {
    if (uWetCover > 0.5) return false;
    vec2 m = vec2(floor(world.x), floor(${GROUND.toFixed(1)} - world.y)) - uRainMaskAt.xy;
    if (m.x < 0.0 || m.y < 0.0 || m.x >= uRainMaskAt.z || m.y >= uRainMaskAt.w) return false;
    return texelFetch(uRainMask, ivec2(m), 0).r > 0.5;
  }
  uniform float uOutdoor;
  uniform float uFade;
  // La sombra del edificio fuera: cajas (x0, x1, alto) entre las profundidades uBoxZ (z del
  // mundo) y la dirección hacia el sol para la sombra (más de lado que la del sombreado).
  uniform vec4 uBox[${MAX_BOXES}];
  uniform int uBoxN;
  uniform vec2 uBoxZ;
  uniform vec3 uShadowDir;
  // Relieve de la textura (cuánto sale cada píxel, en píxeles: rojo × 255).
  uniform sampler2D uRelief;
  uniform float uHasRelief;
  uniform int uMarch;
  varying vec2 vUv;
  float distAt(float d) {
    // Profundidad del búfer (0-1) a distancia a la cámara.
    float ndc = d * 2.0 - 1.0;
    return uProj[3][2] / (ndc + uProj[2][2]);
  }
  // Cuánto llega la luz de lp a world: se avanza por la pantalla hacia el foco y, si en algún
  // punto lo que se ve está más cerca de la cámara que el rayo (y no mucho más), hay sombra.
  float lit(vec3 world, vec3 lp0) {
    vec3 lp = lp0;
    if (uShadows < 0.5) return 1.0;
    float shade = 1.0;
    lp.z += 16.0;  // el foco, algo hacia delante: el fuego va metido en el hogar
    vec4 c0 = uProj * viewMatrix * vec4(world, 1.0);
    float d0 = distAt(c0.z / c0.w * 0.5 + 0.5);
    for (int s = 1; s < 14; s++) {
      float t = float(s) / 16.0;
      vec3 p = mix(world, lp, t);
      vec4 c = uProj * viewMatrix * vec4(p, 1.0);
      vec3 n = c.xyz / c.w;
      vec2 uv = n.xy * 0.5 + 0.5;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) continue;
      float scene = distAt(texture2D(uDepth, uv).r);
      float ray = distAt(n.z * 0.5 + 0.5);
      float gap = ray - scene;
      // Lo que está a la misma profundidad que el punto de partida es su propia superficie.
      if (gap > 1.0 && gap < 9.0 && abs(scene - d0) > 2.0) shade = min(shade, 0.15 + 0.7 * t);
    }
    return shade;
  }
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float relAt(vec2 uv) { return texture2D(uRelief, uv).r * 255.0; }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
      mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  // Cuánto charco hay en un punto del suelo (0 nada, 1 dentro, 0.5 el borde), por téxeles.
  // Solo en la franja de delante (el camino de tierra), alargados a lo ancho.
  float puddleAt(vec3 world) {
    vec2 p = floor(world.xz);
    if (p.y < -20.0 || p.y > -1.0) return 0.0;
    float n = vnoise(p / vec2(30.0, 7.0)) * 0.8 + vnoise(p / vec2(8.0, 3.0) + 17.0) * 0.2;
    float th = 0.76 - 0.12 * uWet;
    return n > th + 0.03 ? 1.0 : n > th ? 0.5 : 0.0;
  }
  // La luz del sol fuera, con su dirección: cara al sol, más y más cálida; de espaldas, la del
  // cielo, fría. Con relieve, además, la normal de cada píxel, la sombra que arrojan los
  // salientes (marchando por la textura hacia el sol) y el borde de luz en los cantos.
  // El relieve frente a una luz que llega por L (unitario, en el mundo): cambia n por la normal
  // del relieve, devuelve la sombra que arrojan los salientes (marchando por la textura hacia la
  // luz) y pone rim a 1 si el píxel es un canto que da a la luz.
  float reliefShadow(inout vec3 n, vec2 uvc, vec2 size, vec3 L, out float rim) {
    rim = 0.0;
    vec3 n0 = n;
    vec3 U = normalize(uAxisU);
    vec3 V = normalize(uAxisV);
    float h0 = relAt(uvc);
    float dx = relAt(uvc + vec2(1.0, 0.0) / size) - relAt(uvc - vec2(1.0, 0.0) / size);
    float dy = relAt(uvc + vec2(0.0, 1.0) / size) - relAt(uvc - vec2(0.0, 1.0) / size);
    n = normalize(n - (U * dx + V * dy) * 0.3);
    vec2 sd = vec2(dot(L, U), dot(L, V));
    float lsd = length(sd);
    if (lsd < 0.05) return 1.0;
    vec2 dir = sd / lsd;
    float slope = max(dot(L, n0), 0.05) / lsd;
    float shadow = 1.0;
    for (int k = 1; k <= ${RELIEF_MARCH}; k++) {
      if (k > uMarch) break;
      float fk = float(k);
      float hk = relAt(uvc + dir * fk / size);
      if (hk - h0 > fk * slope + 0.5) { shadow = 0.35; break; }
    }
    vec2 nb = uvc + vec2(floor(dir.x * 1.5 + 0.5), floor(dir.y * 1.5 + 0.5)) / size;
    if (texture2D(map, nb).a < 0.5 || relAt(nb) < h0 - 0.5) rim = 1.0;
    return shadow;
  }
  vec3 sunlight(vec3 n, vec2 uvc, vec2 size) {
    if (!gl_FrontFacing) n = -n;
    float lum = max(max(uDaylight.r, uDaylight.g), uDaylight.b);
    float warmth = clamp((uDaylight.r - uDaylight.b) * 3.0, 0.0, 1.0);
    float shadow = 1.0;
    float rim = 0.0;
    if (uHasRelief > 0.5) {
      shadow = reliefShadow(n, uvc, size, uSunDir, rim);
      rim *= 0.5 + warmth * 0.4;
    } else {
      vec2 sd = vec2(dot(uSunDir, uAxisU) / dot(uAxisU, uAxisU), dot(uSunDir, uAxisV) / dot(uAxisV, uAxisV));
      vec2 off = sign(sd) * step(0.3 * max(abs(sd.x), abs(sd.y)), abs(sd)) / size;
      if (texture2D(map, uvc + off).a < 0.5) rim = 0.5;
    }
    float face = clamp(0.55 + 0.9 * dot(n, uSunDir), 0.15, 1.45) * shadow;
    // El color del sol, algo más saturado que el del día (dorado al atardecer); la sombra, del
    // color del cielo (violácea).
    vec3 sunC = mix(uDaylight, uDaylight * uDaylight / max(lum, 0.01) * 1.15, 0.6);
    // A la hora dorada (el día tira a rojo), el sol se vuelve naranja intenso.
    sunC = mix(sunC, vec3(1.0, 0.6, 0.28) * lum * 1.4, warmth * 0.65);
    vec3 sky = vec3(0.5, 0.52, 0.9) * lum * 0.55;
    vec3 sun = sunC * (face + rim * shadow) + sky * (1.0 - clamp(face, 0.0, 1.0));
    return mix(uDaylight, sun, uSunK * (1.0 - uSunHide * 0.85));
  }
  // Cuánto tapa el edificio el sol en world (0: nada, 1: del todo): se lanza el rayo hacia el sol
  // y se mira si cruza alguna caja antes de pasar por encima de ella. El borde, mellado.
  float buildingShadow(vec3 world, vec2 tc) {
    if (uBoxN == 0 || uShadowDir.y < 0.05) return 0.0;
    vec3 D = uShadowDir;
    vec3 P0 = world;
    P0.xz += (vec2(hash2(floor(tc / 2.0) + uOrigin.xy), hash2(floor(tc / 2.0) + uOrigin.zx)) - 0.5) * 3.0;
    for (int i = 0; i < ${MAX_BOXES}; i++) {
      if (i >= uBoxN) break;
      vec4 b = uBox[i];
      // Lo que está dentro de la caja es el propio edificio.
      if (P0.x > b.x && P0.x < b.y && P0.z > uBoxZ.x && P0.z < uBoxZ.y) return 0.0;
      float tMax = (b.z - P0.y) / D.y;
      if (tMax <= 0.0) continue;
      float t0 = 0.0;
      float t1 = tMax;
      if (abs(D.x) < 1e-4) { if (P0.x < b.x || P0.x > b.y) continue; }
      else {
        float a = (b.x - P0.x) / D.x;
        float c = (b.y - P0.x) / D.x;
        t0 = max(t0, min(a, c));
        t1 = min(t1, max(a, c));
      }
      if (abs(D.z) < 1e-4) { if (P0.z < uBoxZ.x || P0.z > uBoxZ.y) continue; }
      else {
        float a = (uBoxZ.x - P0.z) / D.z;
        float c = (uBoxZ.y - P0.z) / D.z;
        t0 = max(t0, min(a, c));
        t1 = min(t1, max(a, c));
      }
      if (t0 <= t1) return 1.0;
    }
    return 0.0;
  }
  const float BAYER[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
  void main() {
    vec4 tex = texture2D(map, vUv);
    if (tex.a < 0.5) discard;
    // Todo se calcula en el centro del téxel: cada téxel sale de un solo color y, al mover la
    // cámara, se desplaza entero en vez de cambiar de tono a medio camino.
    vec2 size = vec2(textureSize(map, 0));
    vec2 tc = floor(vUv * size);
    // Fundido por tramas (la tapa de la vista desde fuera): cada téxel aparece a su turno.
    if (uFade < 0.999) {
      int bi = int(mod(tc.x, 4.0)) + 4 * int(mod(tc.y, 4.0));
      if ((BAYER[bi] + 0.5) / 16.0 > uFade) discard;
    }
    vec2 uvc = (tc + 0.5) / size;
    // En un atlas de fotogramas, la posición dentro del fotograma que se ve.
    vec2 local = (uvc - uUvOffset) / uUvScale;
    vec3 world = uOrigin + uAxisU * local.x + uAxisV * local.y;
    vec3 n = uNormal;
    // Luz del día solo por encima del suelo.
    // Con «luz con ambiente», menos luz de fondo dentro de las salas.
    // (Lo de fuera a la sombra, como el claustro, no: uOutdoor.)
    bool inside = uSun < 0.99 && uOutdoor < 0.5;
    vec3 amb = inside ? uAmbient * uAmbK : uAmbient;
    // Dentro, con luz con ambiente, el día llega menos a toda la sala: entra por las ventanas.
    float dayIn = inside ? uAmbK : 1.0;
    vec3 light = amb + uDaylight * uSun * dayIn * step(-0.5, world.y);
    if (uSunK > 0.0 && uSun > 0.99 && world.y > -0.5) {
      // A la sombra del edificio: sin el sol directo, con la luz fría del cielo.
      float bs = buildingShadow(world, tc) * (1.0 - uSunHide);
      vec3 sl = sunlight(n, uvc, size);
      float lum = max(max(uDaylight.r, uDaylight.g), uDaylight.b);
      light = amb + mix(sl, vec3(0.42, 0.46, 0.66) * lum * 0.75 + sl * 0.12, bs);
    }
    // El halo de las llamas: la luz que se ve en el aire alrededor de cada una. Se mide en la
    // pantalla (lo que queda cerca de la llama a la vista, esté delante o detrás) y se suma al
    // color antes de pasarlo a la paleta, así sale en bandas tramadas y no como un difuminado.
    vec3 halo = vec3(0.0);
    float dbg = 0.0;
    vec2 seen = cameraPosition.xy + (world.xy - cameraPosition.xy) * (cameraPosition.z / (cameraPosition.z - world.z));
    vec2 gc = floor((world.xy - uGridAt.xy) / uGridAt.zw);
    ivec4 cell = ivec4(0);
    if (gc.x >= 0.0 && gc.y >= 0.0 && gc.x < ${GRID}.0 && gc.y < ${GRID}.0)
      cell = ivec4(texelFetch(uGrid, ivec2(gc), 0) * 255.0 + 0.5);
    int first = cell.r + cell.g * 256;
    int many = cell.b + cell.a * 256;
    for (int j = 0; j < LIGHTS; j++) {
      if (j >= many) break;
      int e = first + j;
      int i = int(texelFetch(uGridList, ivec2(e % ${LIST_W}, e / ${LIST_W}), 0).r * 255.0 + 0.5);
      vec4 z = texelFetch(uLights, ivec2(i, 2), 0);
      // Con luz con ambiente, la zona se ensancha al grueso del muro: de noche, el corte
      // alrededor de una sala encendida recibe su luz. Las de fuera que acaban en el muro, no
      // (la .w de la fila 3 es 0): si no, su luz entraba en la sala de al lado con un corte.
      float pad = uZonePad * texelFetch(uLights, ivec2(i, 3), 0).w;
      if (world.x < z.x - pad || world.x > z.z + pad || world.y < z.y || world.y > z.w) continue;
      vec4 lp = texelFetch(uLights, ivec2(i, 0), 0);
      vec4 lc = texelFetch(uLights, ivec2(i, 1), 0);
      vec3 d = lp.xyz - world;
      float dist = length(d);
      float a = clamp(1.0 - dist / lp.w, 0.0, 1.0);
      a = a * a * (3.0 - 2.0 * a);
      float ndl = mix(max(dot(n, d / max(dist, 0.001)), 0.0), 1.0, uWrap);
      // Con luz con ambiente y relieve: la normal del relieve, la sombra de los salientes hacia
      // el foco y el canto encendido.
      // (Solo los 8 focos más cercanos al centro de la vista: van ordenados así.)
      if (uSunK > 0.0 && uHasRelief > 0.5 && a > 0.02 && i < 8) {
        vec3 nr = gl_FrontFacing ? n : -n;
        float rimL;
        float sh = reliefShadow(nr, uvc, size, d / max(dist, 0.001), rimL);
        ndl = mix(max(dot(nr, d / max(dist, 0.001)), 0.0), 1.0, uWrap * 0.6) * sh;
        light += lc.rgb * a * rimL * 0.35 * sh;
      }
      if (a > 0.02) { float sh = lit(world, lp.xyz); a *= sh; if (uShadows > 1.5 && sh < 0.9) dbg = 1.0; }
      // Luz de borde en las figuras: el canto que da al foco, si al lado no hay nada pintado.
      if ((uShadows > 0.5 || uSunK > 0.0) && uRim > 0.0 && a > 0.02) {
        vec2 dir = vec2(dot(d, uAxisU) / dot(uAxisU, uAxisU), dot(d, uAxisV) / dot(uAxisV, uAxisV));
        vec2 off = sign(dir) * step(0.3 * max(abs(dir.x), abs(dir.y)), abs(dir)) / size;
        float nb = texture2D(map, uvc + off).a;
        if (nb < 0.5) light += lc.rgb * a * uRim;
      }
      light += lc.rgb * a * ndl;
      // El halo, solo en el aire de la sala: la zona incluye los forjados (su canto recibe luz) y
      // media pared de cada lado; el halo no debe verse en ellos ni a través de ellos.
      if (lc.a > 0.0 && world.x > z.x + ${(PARTITION / 2 - 1).toFixed(1)} && world.x < z.z - ${(PARTITION / 2 - 1).toFixed(1)} &&
          world.y > z.y + ${SLAB.toFixed(1)} && world.y < z.w - ${SLAB.toFixed(1)}) {
        // El centro, donde se ve la llama dibujada (a su profundidad: si no, se corre al mover).
        vec3 hp = texelFetch(uLights, ivec2(i, 3), 0).xyz;
        vec2 ls = cameraPosition.xy + (hp.xy - cameraPosition.xy) * (cameraPosition.z / (cameraPosition.z - hp.z));
        float h = clamp(1.0 - length(seen - ls) / lc.a, 0.0, 1.0);
        halo += lc.rgb * h * h * 0.95;
      }
    }
    // Sin quemar: lo muy iluminado se queda en un tono claro y no salta a otro color.
    light = min(light, vec3(1.2));
    vec3 c = tex.rgb * light + min(halo, vec3(0.7)) * uHalo;
    if (uBands > 0.5) {
      // Sin paleta ni trama: la intensidad de la luz va en escalones (el tono se queda) y el
      // borde de cada escalón se mella en grumos de 2 téxeles, fijos a la superficie.
      float lum = max(max(light.r, light.g), light.b);
      float jit = (hash2(floor(tc / 2.0) + uOrigin.xy) - 0.5) * 0.45;
      float q = max(floor(lum * 7.0 + 0.5 + jit), 0.0) / 7.0;
      vec3 L = lum > 0.001 ? light / lum * q : vec3(0.0);
      // El color de lo pintado, algo menos saturado (los tonos de Endesga gritan).
      vec3 alb = mix(vec3(dot(tex.rgb, vec3(0.3, 0.59, 0.11))), tex.rgb, 0.86);
      bool weathered = uNoWeather < 0.5 && !inside && world.y > -0.5 && !dryAt(world);
      if (uWet > 0.01 && weathered) {
        alb *= mix(vec3(1.0), vec3(0.7, 0.74, 0.82), uWet);
        // El canto de arriba de cada saliente: un brillo del cielo, en téxeles sueltos.
        // Solo con relieve pintado y un salto claro (no en el bisel de las figuras ni en la hierba).
        vec2 up = uvc + vec2(0.0, 1.0 / size.y);
        bool edge = uHasRelief > 0.5 && texture2D(map, up).a > 0.5 && relAt(up) < relAt(uvc) - 3.0;
        if (edge && hash2(tc + uOrigin.xy) < 0.55) alb = mix(alb, vec3(0.78, 0.83, 0.92), 0.5 * uWet);
      }
      vec3 hq = max(floor(min(halo, vec3(0.7)) * 5.0 + jit), vec3(0.0)) / 5.0;
      if (uSnowCover > 0.01 && weathered) {
        vec3 snowA = vec3(0.86, 0.89, 0.95);
        vec3 snowB = vec3(0.74, 0.79, 0.88);
        if (uNormal.y > 0.3) {
          // Lo plano (el patio, los tejados): la nieve cubre a manchas que se van juntando.
          vec2 p = floor(world.xz);
          float n = vnoise(p / vec2(16.0, 5.0)) * 0.7 + hash2(floor(tc / 2.0) + uOrigin.xy) * 0.3;
          if (n < uSnowCover * 1.3 - 0.05) alb = n < uSnowCover * 1.3 - 0.2 ? snowA : snowB;
        } else if (hash2(vec2(tc.x, uOrigin.x)) > 0.12) {
          // De pie: un copete en el canto de arriba de cada cosa (uno o dos téxeles, según lo
          // que lleve nevando).
          float deep = uSnowCover > 0.55 ? 2.0 : 1.0;
          for (int k = 1; k <= 2; k++) {
            if (float(k) > deep) break;
            vec2 up = uvc + vec2(0.0, float(k) / size.y);
            bool top = texture2D(map, up).a < 0.5 ||
              (uHasRelief > 0.5 && relAt(up) < relAt(uvc) - 3.0);
            if (top) { alb = k == 1 ? snowA : snowB; break; }
          }
        }
      }
      vec3 outC = alb * L + hq * uHalo;
      if (uPuddle > 0.5 && uWet > 0.2 && uSnowCover < 0.3 && !inside && uNormal.y > 0.9 && abs(world.y) < 1.0 &&
          !dryAt(world)) {
        float pd = puddleAt(world);
        if (pd > 0.75) {
          // El cielo reflejado y la luz de los faroles, más viva en el agua; en el borde del
          // fondo, el brillo del cielo a ras.
          bool far = puddleAt(world - vec3(0.0, 0.0, 1.0)) < 0.75;
          outC = mix(alb * L * 0.4, uSkyRefl, far ? 0.85 : 0.45) + hq * uHalo * 1.4;
          // Las gotas que caen: un téxel claro que se enciende y se apaga.
          float k = hash2(tc + floor(uClock * 7.0) * 1.37);
          if (k < 0.05 * uWet) outC = mix(outC, vec3(0.85, 0.89, 0.95), 0.6);
        } else if (pd > 0.25) outC *= 0.62;
      }
      gl_FragColor = vec4(min(outC, vec3(1.0)), 1.0);
      return;
    }
    // Tramado pegado al téxel: se mueve con la superficie, no con la pantalla.
    ivec2 t = ivec2(tc);
    int k = (t.x & 3) + (t.y & 3) * 4;
    c += ((BAYER[k] + 0.5) / 16.0 - 0.5) * uDither;
    vec3 best = uPalette[0];
    float bd = 1e9;
    for (int i = 0; i < COLORS; i++) {
      // Distancia «redmean»: pesa el azul en los tonos cálidos y no los vuelve rosas.
      vec3 e = c - uPalette[i];
      float rm = (c.r + uPalette[i].r) * 0.5;
      float dd = (2.0 + rm) * e.r * e.r + 4.0 * e.g * e.g + (3.0 - rm) * e.b * e.b;
      if (dd < bd) {
        bd = dd;
        best = uPalette[i];
      }
    }
    gl_FragColor = vec4(dbg > 0.5 ? vec3(1.0, 0.0, 1.0) : best, 1.0);
  }
`;

/**
 * Rayo de sol que entra por una ventana (luz con ambiente): una lámina que baja de la ventana al
 * suelo, inclinada al contrario del sol y acercándose a la cámara, en bandas sin degradado.
 */
const SHAFT_VERT = /* glsl */ `
  uniform vec3 uTop;
  uniform float uW;
  uniform float uDrop;
  uniform float uSlant;
  uniform float uIn;
  varying vec2 vUv;
  void main() {
    vUv = vec2(uv.x, 1.0 - uv.y);
    vec3 p = vec3(
      uTop.x + vUv.x * uW + vUv.y * uDrop * uSlant,
      uTop.y - vUv.y * uDrop,
      uTop.z + vUv.y * uIn
    );
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

const SHAFT_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uSeed;
  uniform float uDbg;
  uniform float uSlantF;
  uniform vec2 uWin;
  uniform float uK;
  uniform float uW;
  uniform float uDrop;
  varying vec2 vUv;
  void main() {
    // La forma: la ventana (uWin: ancho y alto) arrastrada en la dirección del sol. El plano es
    // el paralelogramo que la contiene (desde lo alto de la ventana); en el alto de la ventana,
    // del lado al que cae el rayo, se recorta por el canto de la ventana.
    float u = vUv.x * uW;
    if (uSlantF > 0.0) u = uW - u;
    float d = vUv.y * uDrop;
    if (d < uWin.y && u > uWin.x + abs(uSlantF) * d) discard;
    // Para revisar por dónde va (desde la consola, window.__beamDbg): todo el rayo en magenta.
    if (uDbg > 0.5) { gl_FragColor = vec4(1.0, 0.0, 1.0, 1.0); return; }
    float edge = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
    float fall = pow(1.0 - vUv.y, 0.9);
    vec2 cell = floor(vUv * vec2(uW, uDrop) / 2.0);
    float jit = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    float i = floor(edge * fall * uK * 4.0 + jit * 0.6) / 4.0;
    // El polvo: motas de un píxel que flotan despacio, cada columna a su paso (bajan y se
    // mecen), cada rayo con las suyas (uSeed); cada mota aparece y se apaga a su ritmo. Las
    // justas para verse.
    vec2 gp = vUv * vec2(uW, uDrop);
    float col = floor(gp.x / 2.0);
    float sp = 0.5 + fract(sin(col * 12.9898 + uSeed) * 43758.5453) * 1.3;
    vec2 px = floor(vec2(gp.x + sin(uTime * 0.27 + col * 1.7) * 1.2, gp.y - uTime * sp));
    float seed = fract(sin(dot(px + uSeed, vec2(41.31, 289.17))) * 15731.743);
    float tw = smoothstep(0.2, 0.9, sin(uTime * 0.7 + seed * 60.0));
    float mote = step(0.975, seed) * tw * edge * min(1.0, uK * 2.0);
    if (i <= 0.0 && mote < 0.1) discard;
    gl_FragColor = vec4(uColor * (max(i, 0.0) * 0.5 + mote * 0.45), 1.0);
  }
`;

const FLAT_VERT = /* glsl */ `
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FLAT_FRAG = /* glsl */ `
  uniform vec3 uColor;
  void main() {
    gl_FragColor = vec4(uColor, 1.0);
  }
`;

const GLOW_FRAG = /* glsl */ `
  uniform sampler2D map;
  uniform float uFade;
  varying vec2 vUv;
  const float BAYER[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
  void main() {
    vec4 c = texture2D(map, vUv);
    if (c.a < 0.5) discard;
    // Fundido por tramas (las ventanas encendidas de la vista desde fuera).
    if (uFade < 0.999) {
      vec2 tc = floor(vUv * vec2(textureSize(map, 0)));
      int bi = int(mod(tc.x, 4.0)) + 4 * int(mod(tc.y, 4.0));
      if ((BAYER[bi] + 0.5) / 16.0 > uFade) discard;
    }
    gl_FragColor = vec4(c.rgb, 1.0);
  }
`;

/**
 * El contorno de una figura (quien puede ir a un incidente): un téxel de color justo por fuera de
 * lo opaco del fotograma; lo de dentro no se pinta (la figura va delante). Late con `uPulse`.
 */
const OUTLINE_FRAG = /* glsl */ `
  uniform sampler2D map;
  uniform vec3 uColor;
  uniform float uPulse;
  varying vec2 vUv;
  void main() {
    vec2 tx = 1.0 / vec2(textureSize(map, 0));
    if (texture2D(map, vUv).a > 0.5) discard;
    float n = 0.0;
    for (int i = -1; i <= 1; i++)
      for (int j = -1; j <= 1; j++) n = max(n, texture2D(map, vUv + vec2(float(i), float(j)) * tx).a);
    if (n < 0.5) discard;
    gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.95, 0.7), uPulse * 0.6), 1.0);
  }
`;

/**
 * Luz que se suma a lo de detrás (halos, rayos de sol) sin tapar nada: el lienzo es transparente
 * donde se ve el cielo, que va en una lámina aparte, y ahí también tiene que sumarse.
 */
export const LUZ_SUMADA = {
  blending: CustomBlending,
  blendSrc: SrcAlphaFactor,
  blendDst: OneFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
} as const;

const HALO_FRAG = /* glsl */ `
  // El mismo halo que se pinta en las superficies (ver SURFACE_FRAG): cae con el cuadrado de la
  // distancia y va en cinco escalones con el borde mellado en grumos de 2 téxeles.
  uniform vec3 uColor;
  uniform float uSize;
  varying vec2 vUv;
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 tc = floor(vUv * uSize);
    float d = length((tc + 0.5) / uSize - 0.5) * 2.0;
    float h = clamp(1.0 - d, 0.0, 1.0);
    vec3 halo = uColor * h * h * 0.95;
    float jit = (hash2(floor(tc / 2.0)) - 0.5) * 0.45;
    vec3 hq = max(floor(min(halo, vec3(0.7)) * 5.0 + jit), vec3(0.0)) / 5.0;
    if (max(max(hq.r, hq.g), hq.b) <= 0.0) discard;
    gl_FragColor = vec4(hq, 1.0);
  }
`;

/** El relieve de un búfer como textura (en el rojo), con la misma orientación que su color. */
function reliefTexture(b: PixelBuffer, r: Uint8Array): DataTexture {
  const rgba = new Uint8Array(b.w * b.h * 4);
  for (let i = 0; i < r.length; i++) rgba[i * 4] = r[i]!;
  const t = new DataTexture(rgba, b.w, b.h, RGBAFormat, UnsignedByteType);
  t.flipY = true;
  t.magFilter = NearestFilter;
  t.minFilter = NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

/** Textura sin suavizado sacada de un búfer (la fila de arriba del búfer, arriba). */
export function texture(b: PixelBuffer): DataTexture {
  const t = new DataTexture(
    new Uint8Array(b.data.buffer as ArrayBuffer, b.data.byteOffset, b.data.byteLength),
    b.w,
    b.h,
    RGBAFormat,
    UnsignedByteType,
  );
  t.flipY = true;
  t.magFilter = NearestFilter;
  t.minFilter = NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

/** Esquinas de un plano: abajo-izquierda, abajo-derecha, arriba-derecha y arriba-izquierda. */
export type Corners = [Vector3, Vector3, Vector3, Vector3];

export interface SurfaceOpts {
  /** Lo que anda (gente y animales): ni se moja ni se le posa la nieve. */
  noWeather?: boolean;
  /** Luz de fondo de la superficie (0–1 por canal) y cuánta luz del día le llega. */
  ambient: readonly [number, number, number];
  sun: number;
  /** Luz que reciben aunque el foco les dé de lado (las figuras planas, mucha). */
  wrap?: number;
  dither?: number;
  side?: Side;
  /** Fotogramas puestos uno al lado del otro en la textura (se ve uno: `uUvOffset`). */
  frames?: number;
  /** Veces que la textura se repite a lo ancho del plano (el terreno lejano). */
  repeat?: number;
  /** Cuánto halo de las llamas se ve encima (la gente, poco: si no, se queda en blanco). */
  halo?: number;
  /** Relieve de bisel sacado del contorno (para la luz con ambiente; ver `bevelRelief`). */
  bevel?: boolean;
  /** Fuera aunque le llegue menos sol (la luz con ambiente no la trata como interior). */
  outdoor?: boolean;
}

/**
 * Textura de los focos: fila 0, posición y alcance; 1, color y radio del halo; 2, zona (x0, y0,
 * x1, y1); 3, centro del halo (la llama dibujada, que puede estar a otra profundidad que el foco).
 */
function lightsTexture(): DataTexture {
  const t = new DataTexture(
    new Float32Array(MAX_LIGHTS * 4 * 4),
    MAX_LIGHTS,
    4,
    RGBAFormat,
    FloatType,
  );
  t.magFilter = NearestFilter;
  t.minFilter = NearestFilter;
  t.needsUpdate = true;
  return t;
}

/** Una textura de números de un byte (la rejilla de focos), sin suavizado. */
function byteTexture(
  data: Uint8Array<ArrayBuffer>,
  w: number,
  h: number,
  red: boolean,
): DataTexture {
  const t = new DataTexture(data, w, h, red ? RedFormat : RGBAFormat, UnsignedByteType);
  t.magFilter = NearestFilter;
  t.minFilter = NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

/** Uniformes que comparten todos los materiales de una escena: día, focos y paleta. */
export function sharedUniforms() {
  const grid = new LightGrid();
  return {
    uGrid: { value: byteTexture(grid.cells, GRID, GRID, false), grid },
    uGridList: { value: byteTexture(grid.list, LIST_W, LIST_H, true) },
    uGridAt: { value: new Vector4(0, 0, 1, 1) },
    uDaylight: { value: new Vector3() },
    uLights: { value: lightsTexture() },
    // (En listas de números y no de vectores: three.js las copiaba enteras en cada dibujo.)
    uPalette: { value: Float32Array.from(PALETTE.flatMap((c) => [c.x, c.y, c.z])) },
    uDepth: { value: NO_DEPTH as Texture },
    uShadows: { value: 0 },
    uProj: { value: new Matrix4() },
    uAmbK: { value: 1 },
    uBands: { value: 0 },
    uZonePad: { value: 0 },
    uSunDir: { value: new Vector3(0, 1, 0) },
    uSunK: { value: 0 },
    uSunHide: { value: 0 },
    uWet: { value: 0 },
    uRainMask: { value: DRY },
    uRainMaskAt: { value: new Vector4() },
    uWetCover: { value: 0 },
    uPuddle: { value: 1 },
    uSnowCover: { value: 0 },
    uSkyRefl: { value: new Vector3(0.5, 0.55, 0.65) },
    uClock: { value: 0 },
    uMarch: { value: RELIEF_MARCH },
    uBox: { value: new Float32Array(MAX_BOXES * 4) },
    uBoxN: { value: 0 },
    uBoxZ: { value: new Vector2() },
    uShadowDir: { value: new Vector3(0, 1, 0) },
  };
}

/** Hasta este tamaño (en píxeles), las texturas se reconocen por lo dibujado (ver `byContent`). */
const SMALL = 4096;

/**
 * La huella de lo dibujado en un búfer pequeño (y su relieve), para reconocer el mismo dibujo en
 * otro búfer; null si es grande. Los grandes (paredes y lados) no: la pintura escribe en su
 * textura, que no se puede compartir.
 */
function contentKey(b: PixelBuffer, kind: string): string | null {
  if (b.w * b.h > SMALL) return null;
  let h = 0x811c9dc5;
  for (let i = 0; i < b.data.length; i++) h = Math.imul(h ^ b.data[i]!, 0x01000193);
  let r = 0;
  if (b.relief)
    for (let i = 0; i < b.relief.length; i++) r = Math.imul(r ^ b.relief[i]!, 0x01000193);
  return `${kind}:${b.w}x${b.h}:${h >>> 0}:${b.relief ? r >>> 0 : '-'}`;
}

/** Sin profundidad (la primera pasada): todo «lejos», nada hace sombra. */
const NO_DEPTH = (() => {
  const t = new DataTexture(
    new Uint8Array([255, 255, 255, 255]),
    1,
    1,
    RGBAFormat,
    UnsignedByteType,
  );
  t.needsUpdate = true;
  return t;
})();

export type Shared = ReturnType<typeof sharedUniforms>;

/** Los materiales de una escena, con los uniformes que comparten (día, focos y paleta). */
export class Look {
  private owned = new Set<{ dispose(): void }>();
  /**
   * Las texturas hechas, por búfer (y si se repite o lleva relieve): un búfer que se repite (de
   * la caché de dibujos, `memo.ts`) usa la misma textura, sin volver a subirla.
   */
  private texes = new Map<PixelBuffer, Map<string, Texture>>();
  /**
   * Las de los búferes pequeños, también por lo que tienen dibujado (ver `contentKey`): al rehacer
   * la escena, lo que se vuelve a pintar igual en un búfer nuevo (umbrales, jambas, hojas de
   * puerta, matas…) usa la textura que ya estaba en la GPU. Al pagar unas obras se subían así
   * cientos de texturas de golpe.
   */
  private byContent = new Map<string, Texture>();
  /** Las que han pasado de la de antes a esta. */
  private heredadas: Texture[] = [];

  /**
   * `prev`: la de antes, que aún se pinta hasta que esta esté lista; las texturas de sus búferes
   * que se vuelvan a usar pasan a esta (y ya no las suelta aquella).
   */
  constructor(
    readonly shared: Shared = sharedUniforms(),
    private prev: Look | null = null,
  ) {}

  /** La textura de un búfer (`kind`: «map», «rep» si se repite, o el relieve), hecha una vez. */
  private tex<T extends Texture>(b: PixelBuffer, kind: string, make: () => T): T {
    let m = this.texes.get(b);
    const had = m?.get(kind);
    if (had) return had as T;
    const key = contentKey(b, kind);
    let t = (key && this.byContent.get(key)) as T | undefined;
    if (!t && this.prev) {
      const old = this.prev.texes.get(b)?.get(kind) ?? (key && this.prev.byContent.get(key));
      if (old && this.prev.owned.has(old)) {
        this.prev.owned.delete(old);
        this.heredadas.push(old);
        t = old as T;
      }
    }
    t ??= make();
    if (key) this.byContent.set(key, t);
    if (!m) this.texes.set(b, (m = new Map()));
    m.set(kind, t);
    return this.own(t);
  }

  /** Material de un plano con sus esquinas (para saber dónde cae cada téxel en el mundo). */
  surface(b: PixelBuffer, corners: Corners, o: SurfaceOpts): ShaderMaterial {
    const map = this.tex(b, o.repeat ? 'rep' : 'map', () => {
      const t = texture(b);
      if (o.repeat) t.wrapS = RepeatWrapping;
      return t;
    });
    const relief = o.bevel ? memoOf(b, 'bisel', () => bevelRelief(b)) : b.relief;
    const [a, br, , d] = corners;
    const u = new Vector3().subVectors(br, a);
    const v = new Vector3().subVectors(d, a);
    return this.own(
      new ShaderMaterial({
        uniforms: {
          ...this.shared,
          map: { value: map },
          uOrigin: { value: a.clone() },
          uAxisU: { value: u },
          uAxisV: { value: v },
          uNormal: { value: new Vector3().crossVectors(u, v).normalize() },
          uAmbient: { value: new Vector3(...o.ambient) },
          uSun: { value: o.sun },
          uWrap: { value: o.wrap ?? 0.25 },
          uDither: { value: o.dither ?? 0.035 },
          uHalo: { value: o.halo ?? 1 },
          uOutdoor: { value: o.outdoor ? 1 : 0 },
          uNoWeather: { value: o.noWeather ? 1 : 0 },
          uFade: { value: 1 },
          uRim: { value: (o.wrap ?? 0.25) >= 0.5 ? 0.9 : 0 },
          uRelief: {
            value: relief
              ? this.tex(b, o.bevel ? 'bisel' : 'relieve', () => reliefTexture(b, relief))
              : NO_DEPTH,
          },
          uHasRelief: { value: relief ? 1 : 0 },
          uUvOffset: { value: new Vector2(0, 0) },
          uSway: { value: 0 },
          uTilt: { value: new Vector3(0, 0, 0) },
          uUvScale: { value: new Vector2((o.repeat ?? 1) / (o.frames ?? 1), 1) },
        },
        vertexShader: SURFACE_VERT,
        fragmentShader: SURFACE_FRAG,
        side: o.side ?? FrontSide,
      }),
    );
  }

  /** Dibujo que brilla por sí solo, sin luz ni paleta (las llamas): un fotograma de su tira. */
  glow(b: PixelBuffer, frames: number): ShaderMaterial {
    const map = this.tex(b, 'map', () => texture(b));
    return this.own(
      new ShaderMaterial({
        uniforms: {
          map: { value: map },
          uUvOffset: { value: new Vector2(0, 0) },
          uSway: { value: 0 },
          uTilt: { value: new Vector3(0, 0, 0) },
          uUvScale: { value: new Vector2(1 / frames, 1) },
          uFade: { value: 1 },
        },
        vertexShader: SURFACE_VERT,
        fragmentShader: GLOW_FRAG,
        side: DoubleSide,
      }),
    );
  }

  /**
   * Halo de un farol de fuera, flotando delante de él: se suma a lo de detrás (sea superficie o
   * cielo), igual que el de las superficies (`uColor`: el color de la luz por su fuerza).
   */
  halo(size: number): ShaderMaterial {
    return this.own(
      new ShaderMaterial({
        uniforms: {
          uColor: { value: new Vector3() },
          uSize: { value: size },
          uUvOffset: { value: new Vector2(0, 0) },
          uSway: { value: 0 },
          uTilt: { value: new Vector3(0, 0, 0) },
          uUvScale: { value: new Vector2(1, 1) },
        },
        vertexShader: SURFACE_VERT,
        fragmentShader: HALO_FRAG,
        transparent: true,
        depthWrite: false,
        ...LUZ_SUMADA,
      }),
    );
  }

  /** Rayo de sol de una ventana (ver `SHAFT_VERT`); la escena le pone dónde y cuánto. */
  shaft(): ShaderMaterial {
    return this.own(
      new ShaderMaterial({
        uniforms: {
          uColor: { value: new Vector3(1, 0.9, 0.7) },
          uK: { value: 0 },
          uTop: { value: new Vector3() },
          uW: { value: 16 },
          uDrop: { value: 60 },
          uSlant: { value: 0 },
          uIn: { value: 30 },
          uTime: { value: 0 },
          uSeed: { value: Math.random() * 100 },
          uDbg: { value: 0 },
          uSlantF: { value: 0 },
          uWin: { value: new Vector2(16, 20) },
        },
        vertexShader: SHAFT_VERT,
        fragmentShader: SHAFT_FRAG,
        transparent: true,
        depthWrite: false,
        ...LUZ_SUMADA,
        side: DoubleSide,
      }),
    );
  }

  /**
   * Contorno de una figura con el mismo atlas y fotograma que ella (`OUTLINE_FRAG`). No se
   * guarda en la escena: lo suelta quien lo pide.
   */
  outline(map: Texture, hex: string): ShaderMaterial {
    return new ShaderMaterial({
      uniforms: {
        map: { value: map },
        uColor: { value: rgb(hex) },
        uPulse: { value: 0 },
        uUvOffset: { value: new Vector2(0, 0) },
        uSway: { value: 0 },
        uTilt: { value: new Vector3(0, 0, 0) },
        uUvScale: { value: new Vector2(1, 1) },
      },
      vertexShader: SURFACE_VERT,
      fragmentShader: OUTLINE_FRAG,
      side: DoubleSide,
    });
  }

  /** Color plano que brilla por sí solo. */
  flat(hex: string): ShaderMaterial {
    return this.own(
      new ShaderMaterial({
        uniforms: { uColor: { value: rgb(hex) } },
        vertexShader: FLAT_VERT,
        fragmentShader: FLAT_FRAG,
        side: DoubleSide,
      }),
    );
  }

  own<T extends { dispose(): void }>(x: T): T {
    this.owned.add(x);
    return x;
  }

  dispose(): void {
    this.dropPrev();
    for (const x of this.owned) x.dispose();
    this.owned.clear();
    this.texes.clear();
    this.byContent.clear();
  }

  /** Ya no hace falta la de antes (esta ya se ha pintado): se suelta lo que no se ha heredado. */
  dropPrev(): void {
    this.prev?.dispose();
    this.prev = null;
    this.heredadas = [];
  }

  /** Lo mismo, a ratos: suelta hasta `ms` milisegundos. ¿Ya no queda nada? */
  dropSome(ms: number): boolean {
    const end = performance.now() + ms;
    const p = this.prev;
    if (p) {
      p.dropPrev();
      for (const x of p.owned) {
        p.owned.delete(x);
        x.dispose();
        if (performance.now() >= end) return false;
      }
    }
    this.dropPrev();
    return true;
  }

  /** Al final no se usa (se ha dejado a medias): devuelve lo heredado a la de antes y suelta lo suyo. */
  abandon(): void {
    for (const t of this.heredadas) if (this.owned.delete(t)) this.prev?.owned.add(t);
    this.prev = null;
    this.dispose();
  }
}

/**
 * Un plano de cuatro esquinas, en el orden de la textura. Mira hacia donde sale la regla de la
 * mano derecha con ese orden.
 */
export function quad(corners: Corners, look: Look): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      corners.flatMap((v) => [v.x, v.y, v.z]),
      3,
    ),
  );
  g.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return look.own(g);
}

export const mesh = (g: BufferGeometry, m: ShaderMaterial) => new Mesh(g, m);

/** El halo de un farol de fuera (de radio `R`), delante de su llama (`g`). */
export function haloMesh(look: Look, g: Vector3, R: number): Mesh {
  const corners: Corners = [
    new Vector3(g.x - R, g.y - R, g.z + 2),
    new Vector3(g.x + R, g.y - R, g.z + 2),
    new Vector3(g.x + R, g.y + R, g.z + 2),
    new Vector3(g.x - R, g.y + R, g.z + 2),
  ];
  const m = mesh(quad(corners, look), look.halo(R * 2));
  m.visible = false;
  return m;
}
