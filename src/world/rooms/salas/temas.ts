/**
 * Los colores que son un tema: además de las telas pintan la obra entera (paredes, madera, suelo y
 * techo), con un dibujo suyo y la luz de las lámparas. No se rehace la pared: se dibuja la del nivel
 * de la sala, sin color, y se le cambian los tonos, así que cada nivel conserva lo suyo.
 *
 * Todo en tonos vecinos y con dibujos apagados (usuario, 30 dic: hay colores que sobrecargan). Y con
 * armazón: una pared clara lleva vigas, zócalo, suelo y techo oscuros y un ribete, como la de la casa;
 * toda clara, la sala se ve lavada y los muebles, pegados encima (usuario, 31 dic).
 */
import { P, type Ramp } from '../../../art/palette';
import { alpha, toHex, type PixelBuffer } from '../../../art/pixel';
import { TINT_THEMES, type ThemeId } from '../../../data/custom';
import type { Room } from '../../../core/model';
import type { RGB, Thing } from './kit';
import { tintOf } from './tintes';

/** Azar fijo de un punto, de 0 a 1. */
function speck(x: number, y: number): number {
  let h = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return ((h >>> 0) % 9973) / 9973;
}

interface Tema {
  /** Cinco tonos, de la sombra a la luz: la pared (yeso, piedra y tela), la madera y el suelo. */
  pared: Ramp;
  madera: Ramp;
  suelo: Ramp;
  techo: Ramp;
  luz: RGB;
  /** El friso de abajo (sin él, como la pared) y la línea que lo remata, también bajo la viga. */
  zocalo?: Ramp;
  ribete?: string;
  /** Lo que se dibuja en un punto de la pared (nada: se queda como está); `y`, desde arriba. */
  dibujo(x: number, y: number): string | undefined;
  /** Lo mismo en el techo. */
  arriba?(x: number, y: number): string | undefined;
}

/** Un dibujo pequeño repetido al tresbolillo cada `dx` × `dy`: las letras, a sus tonos. */
const sembrado =
  (filas: readonly string[], tonos: Readonly<Record<string, string>>, dx: number, dy: number) =>
  (x: number, y: number): string | undefined => {
    const fila = Math.floor(y / dy);
    const tx = (x + (fila % 2) * (dx >> 1)) % dx;
    return tonos[filas[y % dy]?.[tx] ?? ''];
  };

const flor = sembrado(
  ['..a..', '.a.a.', 'a.b.a', '.a.a.', '..a..'],
  { a: P.tan, b: P.gold },
  14,
  13,
);
const escudo = sembrado(
  ['aaaaa', 'arbba', 'arbba', 'abrra', '.ara.', '..a..'],
  { a: P.steel, r: P.wine, b: P.fog },
  18,
  15,
);

/** Una estrella de cada tantos puntos; las grandes, con brillo. */
const estrella = (x: number, y: number, cuantas: number) => {
  const v = speck(x, y);
  return v < cuantas * 0.25 ? P.lemon : v < cuantas ? P.fog : undefined;
};

/** Nubes planas de tres bultos, una cada 46 a distinta altura. */
const nube = (x: number, y: number) => {
  const k = Math.floor(x / 46);
  const [cx, cy] = [(x % 46) - 22, y - 12 - ((k * 17) % 19)];
  const dentro = (a: number, b: number, rx: number, ry: number) =>
    ((cx - a) / rx) ** 2 + ((cy - b) / ry) ** 2 <= 1;
  if (cy > 3) return undefined;
  return dentro(0, 0, 8, 5) || dentro(-8, 2, 6, 3) || dentro(8, 2, 7, 3)
    ? cy > 1
      ? P.mist
      : P.white
    : undefined;
};

/** Trama de 4 × 4 que se deshace: llena con `falta` ≥ `alto`, vacía con 0 o menos. */
const TRAMA = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const tramado = (x: number, y: number, falta: number, alto: number) =>
  falta / alto > (TRAMA[(y % 4) * 4 + (x % 4)]! + 0.5) / 16;

/** Una ristra de banderines de colores apagados, que cuelga en ondas. */
const ristra = (x: number, y: number) => {
  const cae = Math.round(Math.sin(((x % 60) / 60) * Math.PI) * 4) + 6;
  if (y === cae) return P.rust;
  const [t, h] = [x % 8, y - cae];
  if (h < 1 || h > 5 || t < 1 || t > 6 || Math.abs(t - 3.5) > 3 - h / 2) return undefined;
  return [P.wine, P.amber, P.leaf, P.ocean][Math.floor(x / 8) % 4];
};

const TEMAS: Record<ThemeId, Tema> = {
  // Azul de madrugada, con estrellas en la pared y en el techo.
  noche: {
    pared: [P.black, P.black, P.navy, P.navy, P.slate],
    madera: [P.black, P.black, P.navy, P.slate, P.steel],
    suelo: [P.black, P.black, P.navy, P.navy, P.slate],
    techo: [P.black, P.black, P.black, P.navy, P.navy],
    zocalo: [P.black, P.black, P.black, P.navy, P.slate],
    ribete: P.steel,
    luz: [170, 195, 255],
    dibujo: (x, y) => (y < 46 ? estrella(x, y, 0.012) : undefined),
    arriba: (x, y) => estrella(x, y, 0.03),
  },
  // Escamas oscuras y madera quemada; el rojo se queda en las telas.
  dragon: {
    pared: [P.black, P.ebony, P.plum, P.bark, P.rust],
    madera: [P.black, P.black, P.ebony, P.plum, P.rust],
    suelo: [P.black, P.ebony, P.ebony, P.plum, P.bark],
    techo: [P.black, P.black, P.ebony, P.ebony, P.plum],
    zocalo: [P.black, P.black, P.ebony, P.ebony, P.plum],
    ribete: P.brick,
    luz: [255, 150, 90],
    dibujo: (x, y) => {
      const fila = Math.floor(y / 5);
      const u = ((x + (fila % 2) * 4) % 8) - 3.5;
      const v = y % 5;
      const borde = Math.abs(v - (4 - (u * u) / 4)) < 0.7;
      return borde ? P.bark : v === 0 && Math.abs(u) < 1 ? P.rust : undefined;
    },
  },
  // Planchas de acero remachadas entre vigas casi negras, con un hilo de luz.
  mitril: {
    pared: [P.black, P.navy, P.steel, P.steel, P.fog],
    madera: [P.black, P.black, P.navy, P.slate, P.steel],
    suelo: [P.black, P.black, P.navy, P.navy, P.slate],
    techo: [P.black, P.black, P.navy, P.navy, P.slate],
    zocalo: [P.black, P.navy, P.slate, P.slate, P.steel],
    ribete: P.sky,
    luz: [165, 190, 200],
    dibujo: (x, y) => {
      const [u, v] = [(x + (Math.floor(y / 14) % 2) * 11) % 22, y % 14];
      if (u === 0 || v === 0) return P.slate;
      if (v === 1) return P.fog;
      return (u === 3 || u === 20) && (v === 3 || v === 12) ? P.mist : undefined;
    },
  },
  // Papel de marfil con una flor pequeña, entre nogal oscuro con filo de oro.
  marfil: {
    pared: [P.clay, P.skinS, P.sand, P.sand, P.sand],
    madera: [P.black, P.ebony, P.plum, P.bark, P.rust],
    suelo: [P.ebony, P.plum, P.bark, P.rust, P.oak],
    techo: [P.black, P.ebony, P.plum, P.bark, P.rust],
    zocalo: [P.ebony, P.plum, P.bark, P.rust, P.oak],
    ribete: P.gold,
    luz: [150, 132, 104],
    dibujo: flor,
  },
  // Cielo de tarde, más claro hacia abajo, con nubes, entre vigas azul hondo.
  cielo: {
    pared: [P.navy, P.slate, P.fog, P.fog, P.mist],
    madera: [P.black, P.navy, P.navy, P.ocean, P.steel],
    suelo: [P.black, P.navy, P.slate, P.slate, P.steel],
    techo: [P.black, P.navy, P.navy, P.ocean, P.ocean],
    zocalo: [P.black, P.navy, P.ocean, P.ocean, P.steel],
    ribete: P.mist,
    luz: [118, 142, 185],
    dibujo: (x, y) => nube(x, y) ?? (tramado(x, y, 26 - y, 14) ? P.steel : P.fog),
  },
  // Carpa a rayas anchas de lona, con su ristra de banderines y el friso granate.
  fiesta: {
    pared: [P.rust, P.clay, P.tan, P.tan, P.skin],
    madera: [P.black, P.ebony, P.plum, P.bark, P.rust],
    suelo: [P.ebony, P.plum, P.bark, P.bark, P.rust],
    techo: [P.black, P.ebony, P.plum, P.bark, P.rust],
    zocalo: [P.ebony, P.plum, P.wine, P.wine, P.brick],
    ribete: P.gold,
    luz: [165, 140, 110],
    dibujo: (x, y) => ristra(x, y) ?? (x % 24 < 12 ? P.skinS : undefined),
    arriba: (x) => (x % 24 < 12 ? P.wine : undefined),
  },
  // Sala de armas: azul noche con escudos partidos de los dos gremios.
  blason: {
    pared: [P.black, P.navy, P.slate, P.slate, P.steel],
    madera: [P.black, P.ebony, P.plum, P.bark, P.oak],
    suelo: [P.black, P.navy, P.navy, P.slate, P.steel],
    techo: [P.black, P.black, P.navy, P.navy, P.slate],
    zocalo: [P.black, P.black, P.navy, P.navy, P.slate],
    ribete: P.wine,
    luz: [255, 220, 170],
    dibujo: escudo,
  },
};

const MADERA: ReadonlySet<string> = new Set([
  P.ebony,
  P.plum,
  P.bark,
  P.umber,
  P.rust,
  P.mocha,
  P.cocoa,
  P.oak,
]);

/** Lo claro que es un color, de 0 a 1. */
const claro = (h: string) =>
  (parseInt(h.slice(1, 3), 16) * 0.3 +
    parseInt(h.slice(3, 5), 16) * 0.59 +
    parseInt(h.slice(5, 7), 16) * 0.11) /
  255;

/** El tema de una sala, si su color lo es. */
export const temaDe = (room?: Room | null): Tema | undefined => {
  const t = room ? tintOf(room) : undefined;
  return t && (TINT_THEMES as readonly string[]).includes(t) ? TEMAS[t as ThemeId] : undefined;
};

/** La sala sin su color si es un tema (su obra se pinta con la de la casa y luego se cambia). */
export const obraDe = (room: Room): Room =>
  temaDe(room) ? ({ ...room, tint: undefined } as Room) : room;

interface Obra {
  resto: Ramp;
  madera: Ramp;
  dibujo?: (x: number, y: number) => string | undefined;
  /** Las filas de pared, sin viga ni zócalo: ahí cae el dibujo y se mira lo clara que es. */
  desde?: number;
  hasta?: number;
  /** Los tonos de la tela de la casa: su damasco se quita (el dibujo es el del tema). */
  tela?: readonly string[];
  /** Todo es roca, aunque sea parda. */
  roca?: boolean;
  /** El friso, de `hasta` para abajo. */
  zocalo?: Ramp;
  ribete?: string;
}

/**
 * Cambia los tonos de lo ya pintado. El más corriente de la pared va al tono de en medio del tema y los
 * demás, según lo claros que son a su lado: así queda igual de clara sobre yeso, tela o piedra.
 */
function viste(
  b: PixelBuffer,
  { resto, madera, dibujo, desde = 0, hasta = b.h, tela, roca, zocalo, ribete }: Obra,
) {
  const cuantos = new Map<number, number>();
  for (let y = desde; y < hasta; y++)
    for (let x = 0; x < b.w; x++) {
      const v = b.get(x, y);
      if (alpha(v)) cuantos.set(v, (cuantos.get(v) ?? 0) + 1);
    }
  const deTela = new Set(tela);
  // Si casi todo son tablas (sin contar sus juntas negras), las tablas son la pared.
  const [lena, todo] = [...cuantos].reduce(
    ([p, q], [v, n]) =>
      toHex(v) === P.black ? [p, q] : [p + (MADERA.has(toHex(v)) ? n : 0), q + n],
    [0, 0],
  );
  const tablas = lena > todo * 0.8;
  const esLeno = (h: string) => !roca && !tablas && !deTela.has(h) && MADERA.has(h);
  const campo = [...cuantos]
    .map(([v, n]) => ({ h: toHex(v), n }))
    .filter(({ h }) => !esLeno(h))
    .map(({ h, n }) => ({ l: claro(h), n }))
    .sort((p, q) => p.l - q.l);
  const total = campo.reduce((n, c) => n + c.n, 0);
  const parte = (q: number) => {
    let n = 0;
    return campo.find((c) => (n += c.n) >= total * q)?.l ?? 0.5;
  };
  const medio = parte(0.5);
  const paso = Math.max(0.05, Math.min(0.16, (parte(0.9) - parte(0.1)) / 2));
  const cambia = new Map<number, { a: string; liso: boolean; k: number }>();
  const tono = (v: number) => {
    const h = toHex(v);
    if (deTela.has(h)) return { a: resto[2]!, liso: true, k: 2 };
    const l = claro(h);
    const leno = esLeno(h);
    const n = Math.floor(leno ? ((l - 0.12) / 0.3) * 5 : 2.4 + (l - medio) / paso);
    // Un tono raro (las motas y desconchones) se queda en el de la pared: parecería suciedad.
    const raro = !leno && l > 0.12 && (cuantos.get(v) ?? 0) < total * 0.05;
    const k = raro ? Math.max(2, n) : n;
    const t = Math.max(0, Math.min(4, k));
    return { a: (leno ? madera : resto)[t]!, liso: !leno && k >= 2, k: t };
  };
  const de = (v: number) => {
    let c = cambia.get(v);
    if (!c) cambia.set(v, (c = tono(v)));
    return c;
  };
  // Una mota parda suelta en el yeso no es madera: se queda en el tono de la pared.
  const antes = b.data.slice();
  const lenos = new Map<number, boolean>();
  const leno = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= b.w || y >= b.h) return true;
    const v = antes[y * b.w + x]!;
    let si = lenos.get(v);
    if (si === undefined) lenos.set(v, (si = !!alpha(v) && esLeno(toHex(v))));
    return si;
  };
  const mota = (x: number, y: number) =>
    leno(x, y) && +leno(x - 1, y) + +leno(x + 1, y) + +leno(x, y - 1) + +leno(x, y + 1) < 2;
  // Ni un punto oscuro sin nadie al lado (rejillas y tramados): sobre un tono liso, ensucia.
  const oscuro = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= b.w || y >= b.h) return false;
    const v = antes[y * b.w + x]!;
    return !!alpha(v) && (leno(x, y) || de(v).k < 2);
  };
  const solo = (x: number, y: number) =>
    oscuro(x, y) &&
    !oscuro(x - 1, y) &&
    !oscuro(x + 1, y) &&
    !oscuro(x, y - 1) &&
    !oscuro(x, y + 1);
  const suelta = { a: resto[2]!, liso: true, k: 2 };
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      const v = b.get(x, y);
      if (!alpha(v)) continue;
      const c = mota(x, y) || solo(x, y) ? suelta : de(v);
      const d = c.liso && y >= desde && y < hasta ? dibujo?.(x, y - desde) : undefined;
      b.set(x, y, d ?? (y >= hasta ? (zocalo?.[c.k] ?? c.a) : c.a));
    }
  if (ribete) for (const y of [desde, hasta + 1]) for (let x = 0; x < b.w; x++) b.set(x, y, ribete);
}

/** La pared del fondo o la de un lado, con su dibujo entre `desde` y `hasta`. */
export const visteObra = (
  b: PixelBuffer,
  t: Tema,
  o: { desde: number; hasta: number; tela?: readonly string[]; roca?: boolean },
) =>
  viste(b, {
    ...o,
    resto: t.pared,
    madera: t.madera,
    zocalo: t.zocalo,
    ribete: t.ribete,
    dibujo: (x, y) => t.dibujo(x, y),
  });
export const visteSuelo = (b: PixelBuffer, t: Tema) =>
  viste(b, { resto: t.suelo, madera: t.suelo, roca: true });
export function visteTecho(b: PixelBuffer, t: Tema) {
  viste(b, { resto: t.techo, madera: t.techo, roca: true, dibujo: t.arriba });
}

/** Las lámparas del techo, con la luz del tema. */
export function visteLuces(cosas: Thing[], room: Room): Thing[] {
  const t = temaDe(room);
  if (!t) return cosas;
  return cosas.map((c) => (c.hang && c.light ? { ...c, light: { ...c.light, color: t.luz } } : c));
}
