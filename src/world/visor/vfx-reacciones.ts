/**
 * Los dibujos de las reacciones de los héroes (los pone `reacciones.ts`), con las piezas sueltas de
 * los especiales (`piezas-fx.ts`). Van más cortos que un especial: una reacción es un momento.
 *
 * Escritos con el enemigo a la derecha. `t`: segundos desde que para (antes, negativo: lo que
 * arranca un poco antes); `u`, desde que empieza el gesto.
 */
import type { PixelBuffer } from '../../art/pixel';
import type { RespuestaId } from '../../core/clases';
import {
  alas,
  arcoDeOnda,
  aroDePie,
  aureola,
  cadena,
  corte,
  destellos,
  escudoDeLuz,
  estrella,
  flechaDeLuz,
  fogonazo,
  gotas,
  h,
  haz,
  llama,
  mira,
  out,
  type Pieza,
  tono,
  TONOS,
  velo,
} from './piezas-fx';
import { cabeza as alto } from './vfx-jefes';
import { clamp01, col, dith, dot, origin, type Spr } from './vfx-util';

export interface FxReaccion {
  k: 'reaccion';
  que: RespuestaId;
  color: keyof typeof TONOS;
  /** El eje para darle la vuelta (donde está el enemigo). */
  x: number;
  dir: number;
  floor: number;
  /** Quien reacciona, el enemigo parado, el protegido (él mismo, si iba a por él) y su grupo. */
  yo: Spr;
  malo: Spr;
  al: Spr;
  grupo: readonly Spr[];
  /** Otro enemigo en pie (el Parpadeo le manda el tiro). */
  otro?: Spr;
  /** Lo que venía era magia (un orbe, no una flecha). */
  magia?: boolean;
  u: number;
  t: number;
  seed: number;
}

type Dibujo = (b: PixelBuffer, f: FxReaccion) => void;
type Tono = keyof typeof TONOS;
const de = (f: FxReaccion, color: Tono): Pieza => ({
  color,
  seed: f.seed,
  floor: f.floor,
  u: f.u,
});
const pecho = (s: Spr) => s.feet - 14;
/** Donde se le ve la cabeza (los enemigos traen hueco por arriba). */
const cima = (s: Spr) => alto(s)[1];
/** Dentro de una ventana, de 0 a 1 (fuera, -1). */
const va = (t: number, a: number, d: number) => (t >= a && t < a + d ? (t - a) / d : -1);
/** Sube deprisa y se apaga al final. */
const luzDe = (t: number, dura: number) => clamp01(t * 9) * clamp01((dura - t) * 4);

/** Lo que tiraba el enemigo: una flecha o un orbe, con la punta en (`x`, `y`) y hacia (`ux`, `uy`). */
function tiro(
  b: PixelBuffer,
  f: FxReaccion,
  c: Pieza,
  x: number,
  y: number,
  ux: number,
  uy: number,
  cola = 14,
): void {
  if (!f.magia) return flechaDeLuz(b, c, x, y, ux, uy, cola);
  for (let d = 2; d < cola + 4; d++)
    dith(
      b,
      x - ux * d,
      y - uy * d + Math.sin(d + f.u * 30),
      tono(c, 1 + (d / cola) * 3),
      1.2 - d / (cola + 4),
    );
  for (let v = -4; v <= 4; v++)
    for (let w = -4; w <= 4; w++) {
      const d = Math.hypot(v, w);
      if (d <= 4.2) dot(b, x + w, y + v, tono(c, d < 1.6 ? 0 : d < 2.9 ? 2 : 3));
    }
}

/** Una crucecita de cura. */
function cruz(b: PixelBuffer, c: Pieza, x: number, y: number, k: number): void {
  for (let q = -2; q <= 2; q++) {
    dith(b, x + q, y, tono(c, q ? 1 : 0), k);
    dith(b, x, y + q, tono(c, q ? 1 : 0), k);
  }
}

/** Unas cruces que suben alrededor de uno (`t`: s). */
function sana(b: PixelBuffer, c: Pieza, s: Spr, t: number, n = 4): void {
  for (let i = 0; i < n; i++) {
    const z = va(t, i * 0.11, 0.6);
    if (z >= 0) cruz(b, c, s.x + [-9, 8, -3, 11, 3][i % 5]!, s.feet - 8 - z * 22, 1.6 - z * 1.5);
  }
}

/** Una pompa de luz alrededor de uno: el borde y un brillo; por dentro se le ve. */
function pompa(b: PixelBuffer, c: Pieza, s: Spr, k: number, crece = 1): void {
  if (k <= 0) return;
  const cy = s.feet - 14;
  const RX = 14 * crece;
  const RY = 18 * crece;
  for (let v = -Math.ceil(RY); v <= RY; v++)
    for (let w = -Math.ceil(RX); w <= RX; w++) {
      const d = Math.hypot(w / RX, v / RY);
      if (d > 1 || cy + v > c.floor + 2) continue;
      if (d > 0.91) dith(b, s.x + w, cy + v, tono(c, w + v < 0 ? 1 : 2), k * 1.1);
      else velo(b, s.x + w, cy + v, tono(c, 2), k * (0.08 + d * d * 0.3));
    }
  for (let q = 0; q < 6; q++)
    dith(b, s.x - RX * 0.62 + q * 0.7, cy - RY * 0.35 - q * 1.3, tono(c, 0), k);
}

/** Humo que se abre y se va. */
function humo(b: PixelBuffer, f: FxReaccion, x: number, y: number, t: number, R: number): void {
  const p = t / 0.7;
  if (p < 0 || p >= 1) return;
  for (let i = 0; i < 11; i++) {
    const an = h(f.seed, i) * Math.PI * 2;
    const r0 = R * out(p * 1.6) * (0.35 + 0.65 * h(f.seed, i + 20));
    const cx = x + Math.cos(an) * r0;
    const cy = y + Math.sin(an) * r0 * 0.6 - p * 9;
    const r = 3 + 3.5 * h(f.seed, i + 40);
    for (let v = -r; v <= r; v++)
      for (let w = -r; w <= r; w++)
        if (Math.hypot(v, w) < r)
          dith(
            b,
            cx + w,
            cy + v,
            col(v < -r * 0.3 ? '#a89cc0' : v < r * 0.4 ? '#7a6c94' : '#4c4264'),
            1.25 * (1 - p),
          );
  }
}

/** Eslabones sueltos que saltan de una atadura rota y caen al suelo. */
function eslabones(b: PixelBuffer, c: Pieza, x: number, y: number, t: number, v0 = 1): void {
  if (t < 0 || t > 0.95) return;
  for (let i = 0; i < 12; i++) {
    const an = (i / 12) * Math.PI * 2 + h(c.seed, i);
    const v = (30 + 34 * h(c.seed, i + 9)) * v0;
    const X = x + Math.cos(an) * v * Math.min(t, 0.55);
    const Y = Math.min(c.floor + 1 + (i % 3), y + Math.sin(an) * v * 0.7 * t + 110 * t * t);
    const k = t < 0.65 ? 1 : 1 - (t - 0.65) / 0.3;
    const de_pie = Math.floor(t * 14 + i) % 2 === 0;
    for (const [p, q] of de_pie
      ? ([
          [0, -1],
          [1, 0],
          [-1, 0],
          [0, 1],
        ] as const)
      : ([
          [-1, 0],
          [0, -1],
          [1, -1],
          [2, 0],
          [0, 1],
          [1, 1],
        ] as const))
      dith(b, X + p, Y + q, tono(c, p + q < 0 ? 1 : 2), k);
  }
}

/** Las cadenas que lo tenían cogido, en torno a uno (`tira`: cuánto se comban, px). */
function preso(b: PixelBuffer, c: Pieza, s: Spr, tira: number, k: number): void {
  const y = pecho(s);
  for (const [i, q] of [-5, 1, 7].entries())
    cadena(b, c, s.x - 9 - tira, y + q, s.x + 9 + tira, y + q + (i % 2 ? 2 : -2), 3 - tira, 1, k);
}

/** Lo que preparaba el enemigo (su círculo de runas) se parte en dos y se deshace. */
function conjuroRoto(b: PixelBuffer, c: Pieza, x: number, y: number, t: number, r = 13): void {
  if (t > 0.6) return;
  const p = Math.max(0, t) / 0.6;
  const k = 1.2 - p * 1.2;
  for (let g = 0; g < 360; g += 4) {
    const an = (g * Math.PI) / 180;
    const lado = Math.cos(an) + Math.sin(an) * 0.4 > 0 ? 1 : -1;
    const dx = lado * p * 11;
    const dy = p * p * 20 * (lado > 0 ? 1 : 0.6);
    for (const [q, i] of [
      [r, 1],
      [r - 1, 3],
      [r * 0.55, 2],
    ] as const)
      if (q !== r * 0.55 || g % 12 === 0)
        dith(b, x + Math.cos(an) * q + dx, y + Math.sin(an) * q * 0.8 + dy, tono(c, i), k);
  }
  // La grieta.
  if (t >= 0 && t < 0.2)
    for (let v = -r; v <= r; v++)
      for (const e of [0, 1])
        dot(b, x + v * -0.35 + (Math.floor(v / 3) % 2) * 2 + e, y + v * 0.8, tono(c, 0));
}

/** La oleada de un ataque a todos, que llega de la derecha y rompe en `x` (`p`, de 0 a 1). */
function oleada(b: PixelBuffer, c: Pieza, x0: number, x1: number, p: number, alto_ = 26): void {
  if (p < 0 || p >= 1) return;
  const x = x0 + (x1 - x0) * p;
  for (let v = 0; v < alto_; v++) {
    const z = v / alto_;
    const cx = x + z * z * 9 - Math.sin(z * Math.PI) * 5;
    for (let e = 0; e < 11 * (1 - z * 0.7); e++)
      dith(b, cx + e, c.floor + 1 - v, tono(c, e < 1.5 ? 0 : 1 + e * 0.35), 1.2 - e * 0.1);
  }
}

/**
 * Un escudo de torre de luz, algo de lado: canto claro, travesaños, bloca y punta clavada. Baja de
 * golpe (`s`, de 0 a 1) y, al recibir (`t` = 0), se enciende un instante.
 */
function paves(b: PixelBuffer, c: Pieza, x: number, s: number, k: number, t: number): void {
  if (s <= 0 || k <= 0) return;
  const H = 42;
  const W = 8;
  const pie = c.floor + 3 - (1 - s) * 16;
  const golpe = t >= 0 && t < 0.1;
  for (let v = 0; v < H; v++) {
    // Arriba, redondo; abajo, en punta.
    const n = v < 7 ? W * (0.25 + (0.75 * v) / 7) : v > H - 6 ? W * Math.sqrt((H - v) / 6) : W;
    for (let w = -Math.round(n); w <= n; w++) {
      // De lado: el canto que mira al enemigo sube un poco.
      const Y = pie - v - Math.round(w * 0.35);
      const orilla = Math.abs(w) > n - 1.4 || v < 1 || v > H - 2;
      const marco = !orilla && (Math.abs(w) > n - 2.8 || v > H - 4);
      const bloca = Math.hypot(w, (v - H * 0.55) * 0.8);
      const liston = v === 13 || v === 14 || v === 32 || v === 33;
      const i = golpe
        ? orilla || bloca < 4
          ? 0
          : 1.6
        : orilla
          ? w > 0
            ? 0
            : 1
          : bloca < 4
            ? bloca < 1.8
              ? 0
              : 1.6
            : marco
              ? 3.6
              : liston
                ? 1.8
                : 2.6 + (w < 0 ? 0.7 : 0);
      if (orilla || marco || liston || bloca < 4 || golpe) dith(b, x + w, Y, tono(c, i), k * 1.2);
      else velo(b, x + w, Y, tono(c, i), k * 0.82);
    }
  }
  // Al clavarse, el polvo de luz a los lados.
  if (t > -0.16 && t < 0.2)
    for (let i = 0; i < 10; i++) {
      const z = (t + 0.16) / 0.36;
      dith(
        b,
        x + (i % 2 ? 1 : -1) * (6 + z * (8 + i)),
        c.floor + 2 - Math.sin(z * Math.PI) * (2 + (i % 4)),
        tono(c, 1 + z * 2),
        1.2 - z,
      );
    }
}

/** Salpica en abanico hacia atrás (hacia el enemigo) al chocar con algo. */
function salpica(b: PixelBuffer, c: Pieza, x: number, y: number, t: number, n = 12, v0 = 1): void {
  if (t < 0 || t > 0.5) return;
  for (let i = 0; i < n; i++) {
    const an = -1.35 + (2.4 * i) / (n - 1);
    const v = (34 + 50 * h(c.seed, i)) * v0;
    for (let q = 0; q < 3; q++) {
      const T = t - q * 0.018;
      if (T < 0) continue;
      const Y = y + Math.sin(an) * v * T + 70 * T * T;
      if (Y < c.floor + 1) dith(b, x + Math.cos(an) * v * T, Y, tono(c, q + T * 4), 1.4 - t * 2);
    }
  }
}

/** Una puerta de luz, de canto: por ahí se cuela el tiro. */
function puerta(b: PixelBuffer, c: Pieza, x: number, y: number, k: number): void {
  if (k <= 0) return;
  const RY = 12 * k;
  const RX = 4.5 * k;
  for (let v = -RY; v <= RY; v++)
    for (let w = -RX; w <= RX; w++) {
      const d = Math.hypot(w / RX, v / RY);
      if (d <= 1) dot(b, x + w, y + v, d > 0.72 ? tono(c, d > 0.88 ? 2 : 0) : col('#2a1838'));
    }
  for (let i = 0; i < 6; i++) {
    const an = c.u * 7 + i;
    dith(b, x + Math.cos(an) * (RX + 3), y + Math.sin(an) * (RY + 3), tono(c, 1), 0.9);
  }
}

/** Una hoja verde que gira. */
function hoja(b: PixelBuffer, c: Pieza, x: number, y: number, an: number, k: number): void {
  const [ux, uy] = [Math.cos(an), Math.sin(an)];
  for (let d = -4; d <= 4; d += 0.5) {
    const n = 2.2 * Math.sin(((d + 4.4) / 8.8) * Math.PI) ** 0.8;
    for (let e = -n; e <= n; e += 0.5)
      dith(
        b,
        x + ux * d - uy * e,
        y + uy * d + ux * e,
        tono(c, Math.abs(e) < 0.3 ? 1 : e < 0 ? 2 : 3),
        k,
      );
  }
}

const DIBUJOS: Record<RespuestaId, Dibujo> = {
  // ---------------- Rojo: el golpe fuerte ----------------
  interponerse(b, f) {
    const { t, yo, malo } = f;
    const c = de(f, 'rojo');
    const x = yo.x + 10;
    const y = pecho(yo);
    // El escudo de luz, que aguanta el choque y se lo devuelve.
    if (t > -0.06 && t < 0.6)
      escudoDeLuz(
        b,
        c,
        x + (t < 0.12 ? -2 : 0),
        y - 1,
        6,
        14 * out((t + 0.06) * 14),
        clamp01((0.6 - t) * 5),
      );
    if (t >= 0 && t < 0.1) fogonazo(b, c, x + 5, y, 9, 15, 0.3);
    salpica(b, c, x + 5, y, t, 14);
    const p = va(t, 0.08, 0.26);
    if (p >= 0)
      for (const q of [0, 0.16])
        aroDePie(b, c, x + 6 + (malo.x - x - 6) * Math.max(0, p - q), y, 9 + p * 5, 1 - q * 3);
    if (t > 0.3 && t < 0.42) fogonazo(b, c, malo.x - 5, pecho(malo), 7, 9);
  },
  esquivar(b, f) {
    const { t, malo } = f;
    // Donde estaba, el zarpazo al aire; el contraataque, con el destello de un crítico.
    const c = de(f, 'rojo');
    const m = va(t, -0.05, 0.22);
    if (m >= 0) corte(b, c, f.al.x + 5, pecho(f.al) - 1, 1.9, 13, 2, out(m * 2), 1);
    const o = de(f, 'amarillo');
    if (t > 0.34 && t < 0.62) {
      corte(
        b,
        o,
        malo.x - 4,
        pecho(malo),
        -0.7,
        17,
        3.2 * clamp01((0.62 - t) * 6),
        out((t - 0.34) * 9),
        0,
      );
      if (t < 0.5) estrella(b, o, malo.x - 4, pecho(malo), 15 * (1 - (t - 0.34) / 0.2), 1.6);
    }
    salpica(b, o, malo.x - 6, pecho(malo), t - 0.36, 8, 0.7);
  },
  escudo_fe(b, f) {
    const { t, al } = f;
    const c = de(f, 'amarillo');
    const x = al.x + 11;
    const y = pecho(al) - 2;
    // El escudo baja del cielo y se planta delante del suyo.
    const baja = out((t + 0.22) / 0.2);
    const k = clamp01((0.75 - t) * 4);
    haz(b, c, x, 60, 0, 8, clamp01((t + 0.22) * 6) * clamp01((0.35 - t) * 3) * 0.7);
    escudoDeLuz(b, c, x, y - (1 - baja) * 34, 9, 15, k * 1.1);
    if (t >= 0 && t < 0.1) fogonazo(b, de(f, 'rojo'), x + 7, y, 9, 14, 0.2);
    salpica(b, de(f, 'rojo'), x + 7, y, t, 12);
    sana(b, c, al, t - 0.22, 5);
  },
  paso_atras(b, f) {
    const { t, yo, al } = f;
    const c = de(f, 'rojo');
    const m = va(t, -0.05, 0.2);
    if (m >= 0) corte(b, c, al.x + 6, pecho(al), 1.8, 13, 2, out(m * 2), 1);
    // La flecha del siguiente disparo se enciende: será crítico.
    const o = de(f, 'amarillo');
    const x = yo.x + 9;
    const y = pecho(yo) - 1;
    if (t > 0.2 && t < 0.95) {
      const p = (t - 0.2) / 0.75;
      for (let i = 0; i < 9; i++) {
        const z = (p * 2.6 + h(f.seed, i)) % 1;
        const an = h(f.seed, i + 5) * 6.28;
        for (let d = 0; d < 3; d++)
          dith(
            b,
            x + Math.cos(an) * ((1 - z) * 15 + d),
            y + Math.sin(an) * ((1 - z) * 15 + d),
            tono(o, d),
            1,
          );
      }
      estrella(b, o, x, y, 4 + 9 * Math.sin(p * Math.PI), 1.3);
    }
  },
  muro_llamas(b, f) {
    const { t, malo } = f;
    const c = de(f, 'rojo');
    const n = de(f, 'naranja');
    // Delante de todo el grupo, bajo (por la rodilla) y corto: que se vea a quien choca con él.
    const x = Math.max(...f.grupo.map((s) => s.x)) + 22;
    const k = clamp01((0.7 - t) * 4);
    if (k > 0)
      for (let i = 0; i < 8; i++) {
        const s = out((t + 0.24 - Math.abs(i - 3.5) * 0.02) * 5);
        const H = (11 + 3 * Math.sin(i * 1.9 + 1)) * s * k;
        const X = x + (i - 3.5) * 3.4;
        if (H > 3) {
          llama(b, c, X, f.floor + 2 - (i % 2) * 2, H, i);
          llama(b, n, X, f.floor + 2 - (i % 2) * 2, H * 0.6, i + 3);
        }
      }
    for (let i = 0; i < 6; i++) {
      const z = (t * 1.3 + h(f.seed, i)) % 1;
      if (t > -0.1 && k > 0)
        dith(
          b,
          x + (h(f.seed, i + 9) - 0.5) * 22,
          f.floor - 8 - z * 20,
          tono(n, 1 + z * 2),
          k * (1 - z),
        );
    }
    if (t >= 0 && t < 0.1) fogonazo(b, n, x + 8, pecho(malo), 6, 9, 0.5);
  },
  // ---------------- Naranja: lo que vuela ----------------
  desviar(b, f) {
    const { t, yo, malo } = f;
    const c = de(f, 'naranja');
    const x = yo.x + 10;
    const y = pecho(yo) - 1;
    if (t < 0) tiro(b, f, c, x + 4 + (malo.x - 8 - x) * (-t / 0.25), y, -1, 0);
    // El escudo se queda un poco: el siguiente tampoco pasa.
    const k = t < -0.08 ? 0 : t < 0.3 ? 1 : clamp01((1 - t) * 1.6) * 0.75;
    escudoDeLuz(b, c, x, y, 5, 12, k);
    if (t >= 0) {
      if (t < 0.1) fogonazo(b, c, x + 4, y, 8, 12, 0.4);
      salpica(b, c, x + 4, y, t, 9, 0.8);
      // Sale rebotado hacia arriba, dando vueltas.
      if (t < 0.55) {
        const an = -1.1 - t * 15;
        tiro(b, f, c, x + 6 + t * 58, y - t * 105 + 95 * t * t, Math.cos(an), Math.sin(an), 5);
      }
    }
  },
  rodar(b, f) {
    const { t, u, yo, malo, al } = f;
    const c = de(f, 'naranja');
    // El tiro pasa por encima y se pierde detrás.
    const y = pecho(al) - 6;
    const x = malo.x - 8 + (al.x - malo.x + 8) * ((t + 0.25) / 0.25);
    if (t < 0.22) tiro(b, f, c, x, y, -1, 0);
    // El giro: tres arcos de polvo que ruedan con él.
    if (u < 0.45)
      for (let i = 0; i < 3; i++)
        for (let g = 0; g < 110; g += 6) {
          const an = ((g + i * 120 + u * 1100) * Math.PI) / 180;
          dith(
            b,
            yo.x + Math.cos(an) * (11 - i),
            yo.feet - 9 + Math.sin(an) * (9 - i),
            tono(c, i),
            g / 110,
          );
        }
    // Recarga la mitad de su especial: medio aro que se llena sobre él.
    const p = t - 0.3;
    if (p > 0 && p < 0.7) {
      const k = clamp01((0.7 - p) * 5);
      const cy = yo.feet - 36;
      for (let g = 0; g < 360; g += 6) {
        const an = ((g - 90) * Math.PI) / 180;
        const lleno = g <= 180 * out(p * 4);
        for (const r of [5, 6])
          dith(
            b,
            yo.x + Math.cos(an) * r,
            cy + Math.sin(an) * r,
            lleno ? tono(c, r - 5) : col('#3a2a30'),
            k,
          );
      }
      if (p > 0.22 && p < 0.4) estrella(b, c, yo.x, cy + 6, 6, 1);
    }
  },
  parpadeo(b, f) {
    const { t, yo, al, malo, otro } = f;
    const c = de(f, 'naranja');
    const x = al.x + 7;
    const y = pecho(al) - 1;
    if (t < 0.06) tiro(b, f, c, Math.max(x, x + (malo.x - 8 - x) * (-t / 0.25)), y, -1, 0);
    puerta(b, c, x, y, clamp01((t + 0.16) * 9) * clamp01((0.34 - t) * 7));
    // Las motas de donde se va y a donde vuelve.
    for (const [s, t0] of [
      [al.x, -0.05],
      [yo.x, 0.2],
    ] as const) {
      const p = va(t, t0, 0.4);
      if (p < 0) continue;
      for (let i = 0; i < 16; i++) {
        const X = s + (h(f.seed, i) - 0.5) * 16;
        dith(b, X, f.floor - 2 - h(f.seed, i + 7) * 24 - p * 12, tono(c, p * 3), 1.3 - p);
      }
    }
    // Y sale por otra puerta, encima de otro enemigo.
    if (otro && t > 0.1) {
      const oy = cima(otro) - 20;
      const k = clamp01((t - 0.1) * 9) * clamp01((0.75 - t) * 6);
      aureola(b, c, otro.x, oy, 11 * k, k);
      aureola(b, c, otro.x, oy, 7 * k, k);
      const q = va(t, 0.26, 0.18);
      if (q >= 0) tiro(b, f, c, otro.x, oy + (pecho(otro) - oy) * q, 0, 1, 10);
      if (t > 0.44 && t < 0.56) fogonazo(b, c, otro.x, pecho(otro), 8, 12);
      salpica(b, c, otro.x, pecho(otro), t - 0.44, 8, 0.6);
    }
  },
  al_vuelo(b, f) {
    const { t, yo, malo } = f;
    const c = de(f, 'naranja');
    const x = yo.x + 9;
    const y = pecho(yo) - 4;
    if (t < 0) tiro(b, f, c, x + (malo.x - 8 - x) * (-t / 0.25), y, -1, 0);
    // En la mano: un destello y se le da la vuelta.
    else if (t < 0.34) {
      const an = Math.PI * (1 + out((t - 0.12) * 6));
      tiro(b, f, c, x + Math.cos(an) * 5, y + Math.sin(an) * 5, Math.cos(an), Math.sin(an), 0);
      if (t < 0.18) estrella(b, de(f, 'amarillo'), x, y, 16 * (1 - t / 0.2), 1.8);
      for (let g = 0; g < 360; g += 10)
        dith(
          b,
          x + Math.cos(g) * (3 + t * 40),
          y + Math.sin(g) * (3 + t * 40),
          tono(c, 1),
          1 - t * 4,
        );
    } else if (t < 0.5)
      tiro(b, f, c, x + (malo.x - 5 - x) * ((t - 0.34) / 0.16), y, 1, 0, 24 * ((t - 0.34) / 0.16));
    if (t > 0.5 && t < 0.62) fogonazo(b, c, malo.x - 4, y, 10, 15, 0.3);
    salpica(b, c, malo.x - 6, y, t - 0.5, 10, 0.8);
  },
  // ---------------- Azul: a todos ----------------
  muro(b, f) {
    const { t, yo, malo } = f;
    const c = de(f, 'azul');
    const x = yo.x + 12;
    oleada(b, c, malo.x - 10, x + 8, va(t, -0.28, 0.28));
    // Un escudo de torre, más alto que él, que clava en el suelo.
    paves(b, c, x + (t >= 0 && t < 0.12 ? -2 : 0), out((t + 0.26) * 7), clamp01((0.9 - t) * 4), t);
    if (t >= 0 && t < 0.1) fogonazo(b, c, x + 6, pecho(yo) - 4, 10, 17, 0.2);
    salpica(b, c, x + 6, pecho(yo) - 6, t, 18, 1.1);
    // Y lo provoca: dos voces cortas.
    const o = de(f, 'amarillo');
    for (const d of [0.3, 0.45]) {
      const p = va(t, d, 0.4);
      if (p >= 0) arcoDeOnda(b, o, x + 2, pecho(yo) - 4, 8 + p * 26, 0.6, 2, p * 2, 1.2 - p);
    }
  },
  escudo_arcano(b, f) {
    const { t, malo } = f;
    const c = de(f, 'azul');
    const xs = f.grupo.map((s) => s.x);
    const [a, z] = [Math.min(...xs), Math.max(...xs)];
    const cx = (a + z) / 2 + 2;
    const RX = (z - a) / 2 + 19;
    const RY = 41;
    const abre = out((t + 0.26) * 5);
    const k = clamp01((t + 0.26) * 8) * clamp01((0.95 - t) * 3.5);
    if (k <= 0) return;
    oleada(b, c, malo.x - 6, cx + RX, va(t, -0.22, 0.22));
    for (let v = 0; v <= RY * abre; v++) {
      const zz = v / RY;
      const n = RX * Math.sqrt(1 - zz * zz);
      for (let e = -Math.round(n); e <= n; e++) {
        const d = Math.hypot(e / RX, zz);
        const X = cx + e;
        const Y = f.floor + 1 - v;
        // La onda del golpe que recorre la cúpula desde donde da.
        const g = Math.hypot(e - RX * 0.93, v - 16);
        const onda = t >= 0 && Math.abs(g - t * 130) < 2.2;
        if (d > 0.965 || (d > 0.93 && e < 0))
          dith(b, X, Y, tono(c, onda ? 0 : e + v < 0 ? 1 : 2), k * 1.2);
        else velo(b, X, Y, tono(c, onda ? 0 : 2), k * (onda ? 0.75 : 0.07 + d ** 4 * 0.35));
      }
    }
    // Las runas que dan la vuelta por dentro del borde.
    for (let i = 0; i < 9; i++) {
      const an = 0.2 + ((i / 9 + f.u * 0.22) % 1) * (Math.PI - 0.4);
      const X = cx - Math.cos(an) * RX * 0.84;
      const Y = f.floor + 1 - Math.sin(an) * RY * 0.84 * abre;
      for (const [p, q] of [
        [0, -1],
        [0, 0],
        [0, 1],
        [i % 2 ? 1 : -1, 0],
        [1, i % 3 ? -1 : 1],
      ] as const)
        dith(b, X + p, Y + q, tono(c, p ? 1 : 0), k);
    }
    salpica(b, c, cx + RX, f.floor - 16, t, 14);
    // Le recarga el especial: la fuerza vuelve a quien la puso.
    if (t > 0.15)
      for (let i = 0; i < 8; i++) {
        const p = va(t, 0.15 + i * 0.05, 0.35);
        if (p < 0) continue;
        const X = cx + RX * 0.9 + (f.yo.x - cx - RX * 0.9) * p;
        dith(b, X, f.floor - 16 - Math.sin(p * Math.PI) * (14 + i * 2), tono(c, 0), 1);
        dith(b, X + 1, f.floor - 16 - Math.sin(p * Math.PI) * (14 + i * 2), tono(c, 2), 1);
      }
  },
  egida(b, f) {
    const { t, malo } = f;
    const c = de(f, 'amarillo');
    const xs = f.grupo.map((s) => s.x);
    const z = Math.max(...xs);
    oleada(b, de(f, 'azul'), malo.x - 6, z + 15, va(t, -0.24, 0.24));
    // Un manto de luz sobre cada uno y unas alas que los arropan desde quien la hace.
    f.grupo.forEach((s, i) => {
      const q = t + 0.24 - i * 0.05;
      haz(b, c, s.x, 74, 0, 11 * out(q * 5), clamp01(q * 6) * clamp01((0.8 - t) * 3) * 0.72);
      sana(b, c, s, t - 0.2 - i * 0.06, 4);
    });
    const p = out((t + 0.24) * 4);
    alas(b, c, f.yo.x, pecho(f.yo) - 3, p, clamp01((0.8 - t) * 3.5));
    if (t > -0.05 && t < 0.5)
      escudoDeLuz(b, c, z + 14, f.floor - 17, 5, 17, clamp01((0.5 - t) * 5));
    salpica(b, de(f, 'azul'), z + 19, f.floor - 17, t, 14);
  },
  cuerpo_tierra(b, f) {
    const { t, malo } = f;
    const c = de(f, 'azul');
    const xs = f.grupo.map((s) => s.x);
    const a = Math.min(...xs) - 30;
    // La voz de aviso y la oleada, que pasa por encima de todos.
    const v = va(t, -0.26, 0.3);
    if (v >= 0)
      arcoDeOnda(
        b,
        de(f, 'amarillo'),
        f.yo.x + 3,
        pecho(f.yo) - 9,
        5 + v * 20,
        0.8,
        2,
        v * 2,
        1.2 - v,
      );
    const p = va(t, -0.08, 0.5);
    if (p >= 0) {
      const x = malo.x - 6 + (a - malo.x + 6) * p;
      // Tres cuchillas de aire, la de en medio la más gorda.
      for (const [dy, atras, L, g] of [
        [0, 0, 46, 4.2],
        [-8, 15, 32, 2.2],
        [8, 11, 30, 1.8],
      ] as const)
        for (let e = 0; e < L; e++) {
          const w = e / L;
          const n = g * Math.sin(Math.PI * w ** 0.55);
          const cy = f.floor - 26 + dy - Math.sin(w * Math.PI) * 5;
          for (let q = -n; q <= n; q += 0.7)
            dith(
              b,
              x + atras + e,
              cy + q,
              tono(c, q < -n * 0.2 ? w * 2 : 1 + w * 1.5 + (q / (n || 1)) * 1.6),
              1.35 - w,
            );
        }
    }
    // El viento que deja: unas rayas y las hojas del suelo que se levantan.
    if (t > 0.1 && t < 0.8)
      for (let i = 0; i < 12; i++) {
        const z = clamp01((t - 0.1) / 0.7);
        const X = Math.max(...xs) + 16 - z * 40 - i * 7;
        for (let q = 0; q < 4; q++)
          dith(b, X + q, f.floor - 1 - h(f.seed, i) * 7 - z * 3, tono(c, 2 + z), 0.9 - z);
      }
  },
  // ---------------- Verde: lo que dura ----------------
  purificar(b, f) {
    const { t, al } = f;
    const v = de(f, 'verde');
    const c = de(f, 'amarillo');
    const y = pecho(al);
    haz(
      b,
      c,
      al.x,
      80,
      0,
      12 * out((t + 0.1) * 5),
      clamp01((t + 0.1) * 6) * clamp01((0.8 - t) * 3) * 0.85,
    );
    // Lo malo sale del cuerpo hacia arriba y se vuelve luz.
    for (let i = 0; i < 18; i++) {
      const p = va(t, -0.1 + i * 0.025, 0.5);
      if (p < 0) continue;
      const X = al.x + Math.sin(i * 2.4 + p * 5) * (4 + p * 8);
      const Y = f.floor - 4 - (i % 6) * 3 - p * 34;
      const q = p > 0.55 ? c : v;
      const r = p > 0.55 ? 0 : 1;
      dith(b, X, Y, tono(q, p > 0.55 ? 0 : 2), 1.3 - p);
      for (const [d, e] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ] as const)
        dith(b, X + d, Y + e, tono(q, r ? 3 : 2), 1.1 - p);
    }
    if (t > 0.12 && t < 0.36) estrella(b, c, al.x, y - 2, 19 * (1 - Math.abs(t - 0.2) / 0.17), 1.8);
    sana(b, c, al, t - 0.35, 4);
  },
  antidoto(b, f) {
    const { t, yo, al } = f;
    const c = de(f, 'verde');
    const mismo = al === yo || Math.abs(al.x - yo.x) < 4;
    const [x0, y0] = [yo.x + (al.x < yo.x ? -6 : 6), pecho(yo) - 6];
    const [x1, y1] = [al.x, cima(al) - 1];
    // El frasco: en arco (o al trago, si es para él).
    if (t < 0) {
      const p = clamp01(1 + t / 0.28);
      const X = x0 + (x1 - x0) * p;
      const Y = y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * (mismo ? 8 : 20);
      for (let v = -4; v <= 3; v++) {
        const n = v < -1 ? 0.6 : 2.2 - Math.abs(v - 1) * 0.4;
        for (let w = -Math.floor(n); w <= n; w++)
          dot(
            b,
            X + w,
            Y + v,
            v === -4 ? col('#8f6a4c') : v < -1 ? tono(c, 1) : tono(c, w < 0 ? 1 : v > 1 ? 3 : 2),
          );
      }
      dot(b, X - 1, Y, tono(c, 0));
      return;
    }
    // Se rompe encima: cristales y el líquido que le cae alrededor.
    if (t < 0.1) fogonazo(b, c, x1, y1, 8, 10, 0.2);
    if (t < 0.5)
      for (let i = 0; i < 10; i++) {
        const an = (i / 10) * 6.28;
        const Y = y1 + Math.sin(an) * 40 * t + 90 * t * t;
        if (Y < f.floor)
          dith(b, x1 + Math.cos(an) * 60 * t, Y, tono(c, i % 2 ? 0 : 1), 1.4 - t * 2);
      }
    if (t < 0.4)
      for (let i = -5; i <= 5; i++)
        for (let q = 0; q < 6; q++)
          dith(
            b,
            x1 + i * 2,
            y1 + t * 90 * (0.7 + 0.5 * h(f.seed, i + 9)) - q,
            tono(c, 1 + q * 0.5),
            1 - q * 0.12,
          );
    pompa(
      b,
      c,
      al,
      clamp01((t - 0.12) * 5) * clamp01((1.05 - t) * 3.5),
      0.7 + 0.3 * out((t - 0.12) * 4),
    );
  },
  hierbas(b, f) {
    const { t, al } = f;
    const c = de(f, 'verde');
    const k = clamp01((t + 0.2) * 6) * clamp01((1 - t) * 3);
    // Dos hebras de hojas que se le enroscan de los pies a la cabeza.
    if (k > 0)
      for (let i = 0; i < 8; i++) {
        const z = (t + 0.2) * 1.15 - i * 0.07;
        if (z < 0 || z > 1.1) continue;
        const an = z * 8 + (i % 2) * Math.PI;
        hoja(
          b,
          c,
          al.x + Math.cos(an) * (15 - z * 5),
          f.floor - 1 - z * 32 + Math.sin(an) * 3,
          an + t * 4,
          Math.sin(an) < -0.2 ? k * 0.55 : k * 1.2,
        );
      }
    // El emplasto, que late en el pecho, y las cruces de lo que cura.
    if (t > 0.05 && t < 0.9) {
      const late = 1 + 0.35 * Math.sin(t * 16);
      for (let v = -3; v <= 3; v++)
        for (let w = -4; w <= 4; w++)
          if (Math.hypot(w / 4, v / 3) < late * 0.8)
            velo(b, al.x + w, pecho(al) + v, tono(c, 1), 0.7 * k);
      if (t < 0.25) estrella(b, c, al.x, pecho(al), 13 * (1 - (t - 0.05) / 0.22), 1.3);
    }
    sana(b, c, al, t - 0.25, 5);
  },
  sudor_frio(b, f) {
    const { t, yo } = f;
    // Se sacude las gotas…
    gotas(b, de(f, 'verde'), yo.x, pecho(yo) - 4, t < 0.75 ? t : -1, 20, {
      an: Math.PI / 2,
      abre: 1.9,
      v: 26,
      mas: 38,
    });
    // … y se enciende por dentro.
    const c = de(f, 'rojo');
    const p = t - 0.22;
    if (p > 0 && p < 0.85) {
      const k = clamp01(p * 7) * clamp01((0.85 - p) * 4);
      for (const [i, dx] of [-10, 10, -7, 7].entries())
        llama(b, c, yo.x + dx, f.floor + 1, (i < 2 ? 17 : 11) * k + 2 * Math.sin(p * 20 + i), i);
      if (p < 0.14) {
        aureola(b, c, yo.x, f.floor + 1, 8 + p * 140, 1);
        fogonazo(b, c, yo.x, cima(yo) - 3, 9, 11, 0.2);
      }
      // Bufa: dos nubecillas.
      for (let i = 0; i < 6; i++) {
        const z = (p * 2 + i / 6) % 1;
        dith(
          b,
          yo.x + (i % 2 ? 1 : -1) * (4 + z * 8),
          cima(yo) + 3 - z * 5,
          tono(c, 1 + z * 2),
          k * (1 - z),
        );
      }
    }
  },
  // ---------------- Morado: lo que ata ----------------
  romper(b, f) {
    const { t, yo, malo } = f;
    const c = de(f, 'morado');
    const y = pecho(yo);
    if (t < 0) return preso(b, c, yo, 1 + (Math.floor(t * 60) % 2) * 1.4 + (t + 0.28) * 7, 1);
    if (t < 0.12) fogonazo(b, c, yo.x, y, 12, 21, 0.2);
    eslabones(b, c, yo.x, y, t, 1.2);
    // La sacudida, que llega hasta quien lo ataba.
    const p = va(t, 0.02, 0.3);
    if (p >= 0)
      for (const q of [0, 0.18])
        aroDePie(
          b,
          c,
          yo.x + 8 + (malo.x - yo.x - 8) * Math.max(0, p - q),
          y,
          9 + p * 6,
          1.1 - q * 3,
        );
    if (t < 0.4) aureola(b, c, yo.x, f.floor + 1, 6 + t * 90, 1.2 - t * 3);
  },
  contrahechizo(b, f) {
    const { t, yo, malo } = f;
    const c = de(f, 'morado');
    const x = yo.x + 16;
    const y = pecho(yo) - 2;
    // Llega el hechizo, el sello lo para, le da la vuelta y se lo manda.
    if (t < 0) tiro(b, { ...f, magia: true }, c, x + 4 + (malo.x - 8 - x) * (-t / 0.26), y, -1, 0);
    const k = clamp01((t + 0.2) * 8) * clamp01((0.5 - t) * 6);
    if (k > 0)
      for (let g = 0; g < 360; g += 5) {
        const an = (g * Math.PI) / 180;
        for (const [r, i] of [
          [14, 1],
          [13, 3],
          [9, 2],
        ] as const)
          dith(b, x + Math.cos(an) * r * 0.42, y + Math.sin(an) * r, tono(c, i), k * 1.2);
        if (g % 60 === 0) {
          const a2 = an + f.u * (t < 0.1 ? 3 : -9);
          for (let r = 9; r < 14; r++)
            dith(b, x + Math.cos(a2) * r * 0.42, y + Math.sin(a2) * r, tono(c, 0), k);
        }
      }
    if (t >= 0 && t < 0.2) estrella(b, c, x, y, 17 * (1 - t / 0.2), 1.8);
    const p = va(t, 0.16, 0.18);
    if (p >= 0) tiro(b, { ...f, magia: true }, c, x + 4 + (malo.x - 6 - x) * p, y, 1, 0, 26);
    // Y es él quien queda atado.
    if (t > 0.34) {
      const q = t - 0.34;
      if (q < 0.12) fogonazo(b, c, malo.x - 2, pecho(malo), 9, 14);
      const kk = clamp01(q * 9) * clamp01((0.85 - q) * 4);
      const w = Math.min(17, Math.max(10, malo.img.w * 0.32));
      for (const d of [-7, 0, 7])
        cadena(
          b,
          c,
          malo.x - w,
          pecho(malo) + d,
          malo.x + w,
          pecho(malo) + d + (d ? 0 : -2),
          3,
          q * 6,
          kk,
        );
      aureola(b, c, malo.x, f.floor + 1, w + 5, kk);
    }
  },
  escapista(b, f) {
    const { t, yo, al } = f;
    const c = de(f, 'morado');
    if (t < 0) return preso(b, c, al, -2 - (t + 0.24) * 10, 1);
    // Las cadenas se quedan vacías y se desploman; él ya no está.
    const p = clamp01(t / 0.24);
    const y = pecho(al) + (f.floor - pecho(al) - 2) * p * p;
    const k = clamp01((0.85 - t) * 4);
    for (const q of [-5, 1, 6])
      cadena(
        b,
        c,
        al.x - 10,
        y + q * (1 - p) + p * (q / 5),
        al.x + 10,
        y + q * (1 - p) + p * (q / 5),
        3 + (1 - p) * 4,
        1,
        k,
      );
    humo(b, f, al.x, pecho(al) + 2, t, 13);
    humo(b, f, yo.x, pecho(yo) + 4, t - 0.24, 11);
  },
  liberar(b, f) {
    const { t, al } = f;
    const c = de(f, 'morado');
    const o = de(f, 'amarillo');
    const y = pecho(al);
    if (t < 0) preso(b, c, al, Math.floor(t * 60) % 2, 1);
    // Un tajo de luz de arriba abajo que solo corta la atadura.
    const p = va(t, -0.08, 0.34);
    if (p >= 0) {
      const Y0 = f.floor - 70;
      const Y1 = Y0 + 72 * out(p * 3);
      for (let Y = Y0; Y < Y1; Y++) {
        const n = 2.6 * (1 - p) * Math.sin((Math.PI * (Y - Y0)) / 74);
        for (let e = -n; e <= n; e++)
          dith(b, al.x + 1 + e - (Y - y) * 0.12, Y, tono(o, Math.abs(e)), 1.3);
      }
    }
    if (t >= 0) {
      eslabones(b, c, al.x, y, t);
      if (t < 0.2) estrella(b, o, al.x, y, 17 * (1 - t / 0.2), 1.6);
      // Queda a salvo de lo morado un rato.
      pompa(b, o, al, clamp01((t - 0.2) * 5) * clamp01((1.05 - t) * 3.5));
      destellos(
        b,
        o,
        al.x,
        f.floor - 2,
        26,
        34,
        8,
        t,
        clamp01((t - 0.2) * 5) * clamp01((1.05 - t) * 3),
      );
    }
  },
  // ---------------- Amarillo: cortar lo que hacía ----------------
  arremeter(b, f) {
    const { t, yo, malo } = f;
    const c = de(f, 'amarillo');
    conjuroRoto(b, c, malo.x, cima(malo) - 8, t, 11);
    // La carrera: rayas detrás; el choque, de frente.
    if (t < 0.05)
      for (let i = 0; i < 7; i++) {
        const y = yo.feet - 3 - i * 4;
        const L = 14 + 16 * h(f.seed, i);
        for (let d = 0; d < L; d++) dith(b, yo.x - 6 - d, y, tono(c, (d / L) * 3), 1.2 - d / L);
      }
    if (t >= 0 && t < 0.12) fogonazo(b, c, malo.x - 6, pecho(malo), 11, 20, 0.3);
    for (const d of [0, 0.07]) {
      const p = va(t, d, 0.32);
      if (p >= 0) aroDePie(b, c, malo.x - 4 + p * 16, pecho(malo), 7 + p * 15, 1.1 - p);
    }
    salpica(b, c, malo.x - 4, pecho(malo), t, 12);
  },
  tiro_certero(b, f) {
    const { t, yo, malo } = f;
    const c = de(f, 'amarillo');
    const y = pecho(malo) - 2;
    const y0 = pecho(yo) - 1;
    conjuroRoto(b, c, malo.x, y, t, 13);
    if (t < 0) {
      mira(b, c, malo.x, y, 8 + -t * 60, t * 400, 1);
      const p = clamp01(1 + t / 0.1);
      if (p > 0) {
        const L = Math.hypot(malo.x - yo.x, y - y0) || 1;
        const X = yo.x + 9 + (malo.x - yo.x - 9) * p;
        flechaDeLuz(b, c, X, y0 + (y - y0) * p, (malo.x - yo.x) / L, (y - y0) / L, 46 * p);
      }
    } else {
      if (t < 0.1) estrella(b, c, malo.x, y, 24 * (1 - t / 0.12), 2.2);
      salpica(b, c, malo.x, y, t, 12);
      // Clavada, y la marca que se le queda.
      if (t < 0.7)
        flechaDeLuz(
          b,
          c,
          malo.x - 1,
          y,
          1,
          0.1 + Math.sin(t * 80) * 0.1 * clamp01(0.2 - t) * 5,
          0,
          clamp01((0.7 - t) * 5),
        );
      mira(
        b,
        c,
        malo.x,
        cima(malo) - 9,
        5 + 5 * clamp01(0.3 - t),
        t * 120,
        clamp01((t - 0.12) * 6) * clamp01((1 - t) * 4),
      );
    }
  },
  disipar(b, f) {
    const { t, yo, malo } = f;
    const c = de(f, 'amarillo');
    const z = de(f, 'azul');
    const y = pecho(malo) - 2;
    // Una hebra del bastón al enemigo que tira de lo que hacía y lo deshilacha.
    const p = clamp01((t + 0.24) / 0.2);
    const kk = clamp01((0.35 - t) * 6);
    if (kk > 0)
      for (let d = 0; d <= p; d += 0.008) {
        const X = yo.x + 9 + (malo.x - yo.x - 9) * d;
        const Y =
          yo.feet -
          28 +
          (y - yo.feet + 28) * d +
          Math.sin(d * 13 - f.u * 22) * 4 * Math.sin(d * Math.PI);
        dith(b, X, Y, tono(z, 0), kk * 1.2);
        dith(b, X, Y + 1, tono(z, 2), kk);
      }
    const R = Math.min(20, Math.max(13, malo.img.w * 0.4));
    if (t < 0) {
      // Lo que lo envolvía: su aro amarillo.
      for (let g = 0; g < 360; g += 3) {
        const an = (g * Math.PI) / 180;
        for (const r of [0, 1])
          dith(b, malo.x + Math.cos(an) * (R - r), y + Math.sin(an) * (R - r), tono(c, r * 2), 1.1);
      }
      return;
    }
    // Se deshace en motas que se enroscan y suben.
    for (let i = 0; i < 90; i++) {
      const s = va(t, (i / 90) * 0.3, 0.55);
      const an = (i / 90) * 6.28 - 1.5;
      if (s < 0) {
        if (t < (i / 90) * 0.3)
          for (const r of [0, 1])
            dith(b, malo.x + Math.cos(an) * (R - r), y + Math.sin(an) * (R - r), tono(c, r * 2), 1);
        continue;
      }
      const a2 = an + s * 2.6;
      const r = R * (1 + s * 0.35);
      const X = malo.x + Math.cos(a2) * r;
      const Y = y + Math.sin(a2) * r - s * 24;
      dith(b, X, Y, tono(s < 0.4 ? c : z, s * 2), 1.3 - s);
      dith(b, X + 1, Y, tono(z, 2), 0.9 - s);
    }
    if (t < 0.2) estrella(b, z, malo.x, y, 15 * (1 - t / 0.2), 1.6);
  },
  silencio(b, f) {
    const { t, yo, malo } = f;
    const c = de(f, 'amarillo');
    const x = malo.x - 3;
    const y = cima(malo) + 1;
    // Las ondas de su voz se le cierran en la boca.
    const v = clamp01((t + 0.26) / 0.26);
    if (t < 0.02)
      for (const d of [0, 1, 2]) {
        const r = (8 + d * 7) * (1 - v * 0.8);
        for (let an = 2.3; an < 4; an += 0.06)
          dith(b, x + Math.cos(an) * r, y + Math.sin(an) * r, tono(c, 1 + d), 1.1);
      }
    // El sello sale de quien reacciona y le cae encima.
    const p = clamp01((t + 0.24) / 0.24);
    const X = t < 0 ? yo.x + 8 + (x - yo.x - 8) * out(p) : x;
    const Y = t < 0 ? pecho(yo) - 8 + (y - pecho(yo) + 8) * p - Math.sin(p * Math.PI) * 14 : y;
    const k = clamp01((1.1 - t) * 4);
    const r = 8 + (t >= 0 && t < 0.12 ? 5 * (1 - t / 0.12) : 0);
    for (let g = 0; g < 360; g += 4) {
      const an = (g * Math.PI) / 180;
      dith(b, X + Math.cos(an) * r, Y + Math.sin(an) * r, tono(c, 0), k * 1.2);
      dith(b, X + Math.cos(an) * (r - 1), Y + Math.sin(an) * (r - 1), tono(c, 2), k * 1.2);
      dith(b, X + Math.cos(an) * (r + 1), Y + Math.sin(an) * (r + 1), tono(c, 4), k * 0.8);
    }
    for (let d = -r + 2; d <= r - 2; d++) {
      dith(b, X + d * 0.72, Y + d * 0.72, tono(c, 0), k * 1.2);
      dith(b, X + d * 0.72, Y + d * 0.72 + 1, tono(c, 3), k * 1.2);
    }
    if (t >= 0 && t < 0.1) fogonazo(b, c, x, y, 9, 17, 0.4);
  },
  zancadilla(b, f) {
    const { t, yo, malo } = f;
    const c = de(f, 'amarillo');
    const x = malo.x - 3;
    conjuroRoto(b, c, malo.x, cima(malo) - 8, t, 11);
    // La barrida, a ras de suelo.
    const p = va(t, -0.06, 0.34);
    if (p >= 0)
      for (let g = 0; g < 200 * out(p * 3); g += 2) {
        const an = ((200 - g) * Math.PI) / 180;
        const w = g / 200;
        for (let q = 0; q < 6 * w + 1; q++)
          dith(
            b,
            x + Math.cos(an) * (21 - q),
            f.floor - 2 + Math.sin(an) * (6 - q * 0.6),
            tono(c, q * 0.6 + p * 2),
            1.4 - p,
          );
      }
    if (t >= 0 && t < 0.1) fogonazo(b, c, x, f.floor - 4, 8, 13, 0.2);
    salpica(b, c, x, f.floor - 4, t, 9, 0.7);
    // Le roba vida: gotas rojas que van a quien la puso.
    const r = de(f, 'rojo');
    for (let i = 0; i < 9; i++) {
      const z = va(t, 0.16 + i * 0.045, 0.34);
      if (z < 0) continue;
      const X = malo.x - 4 + (yo.x - malo.x + 4) * out(z);
      const Y =
        pecho(malo) + (pecho(yo) - pecho(malo)) * z - Math.sin(z * Math.PI) * (10 + (i % 3) * 5);
      dot(b, X, Y, tono(r, 1));
      for (const [d, e] of [
        [1, 0],
        [0, 1],
        [1, 1],
      ] as const)
        dot(b, X + d, Y + e, tono(r, 3));
    }
    sana(b, r, yo, t - 0.45, 3);
  },
};

export function drawReaccion(b: PixelBuffer, f: FxReaccion): void {
  if (f.dir < 0) {
    // Hacia la izquierda: el mismo dibujo, dado la vuelta en torno al enemigo.
    const alReves = Object.create(b) as PixelBuffer;
    alReves.set = (x, y, c) => b.set(2 * Math.round(f.x) - Math.round(x), y, c);
    alReves.get = (x, y) => b.get(2 * Math.round(f.x) - Math.round(x), y);
    return drawReaccion(alReves, voltea(f, f.x));
  }
  DIBUJOS[f.que](b, { ...f, malo: deFrente(f.malo) });
}

/** Un jefe grande apoya lejos de la cabeza: lo suyo le da por delante, no en las patas de atrás. */
function deFrente(s: Spr): Spr {
  if (s.img.w < 48) return s;
  const x0 = origin(s)[0];
  return { ...s, x: Math.round(x0 + s.img.w * (s.left ? 0.36 : 0.64)) };
}

/** La misma reacción, dada la vuelta en torno a la columna `c`. */
export function voltea(f: FxReaccion, c: number): FxReaccion {
  const m = (s: Spr): Spr => ({ ...s, x: 2 * c - s.x, left: !s.left });
  return {
    ...f,
    x: 2 * c - f.x,
    dir: -f.dir,
    yo: m(f.yo),
    malo: m(f.malo),
    al: m(f.al),
    grupo: f.grupo.map(m),
    ...(f.otro ? { otro: m(f.otro) } : {}),
  };
}

/** Dónde alumbra cada una: donde está quien la hace, el protegido o el enemigo. */
const LUZ: Record<RespuestaId, ['yo' | 'al' | 'malo', Tono]> = {
  interponerse: ['yo', 'rojo'],
  esquivar: ['malo', 'amarillo'],
  escudo_fe: ['al', 'amarillo'],
  paso_atras: ['yo', 'amarillo'],
  muro_llamas: ['malo', 'naranja'],
  desviar: ['yo', 'naranja'],
  rodar: ['yo', 'naranja'],
  parpadeo: ['al', 'naranja'],
  al_vuelo: ['yo', 'naranja'],
  muro: ['yo', 'azul'],
  escudo_arcano: ['yo', 'azul'],
  egida: ['yo', 'amarillo'],
  cuerpo_tierra: ['yo', 'azul'],
  purificar: ['al', 'amarillo'],
  antidoto: ['al', 'verde'],
  hierbas: ['al', 'verde'],
  sudor_frio: ['yo', 'rojo'],
  romper: ['yo', 'morado'],
  contrahechizo: ['malo', 'morado'],
  escapista: ['al', 'morado'],
  liberar: ['al', 'amarillo'],
  arremeter: ['malo', 'amarillo'],
  tiro_certero: ['malo', 'amarillo'],
  disipar: ['malo', 'azul'],
  silencio: ['malo', 'amarillo'],
  zancadilla: ['malo', 'amarillo'],
};

/** La luz que da (`luces.ts`): sube al parar y se va. */
export function luzReaccion(
  f: FxReaccion,
): { x: number; y: number; color: string; r: number; k: number } | null {
  const [quien, color] = LUZ[f.que];
  const k = f.t < 0 ? 0.35 : luzDe(f.t + 0.1, 1);
  if (k <= 0) return null;
  const s = f[quien];
  return { x: s.x, y: pecho(s), color: TONOS[color][2], r: f.t < 0 ? 30 : 56, k: k * 0.75 };
}
