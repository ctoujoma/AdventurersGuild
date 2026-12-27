/**
 * El Palomar vivo de la página de decisiones: el fondo es una captura de la escena del juego
 * (`captura.mjs`) y encima, a un píxel por píxel, las palomas. No es código del juego.
 */
import { P } from '../../src/art/palette';
import { PixelBuffer } from '../../src/art/pixel';
import { bufferCanvas } from '../../src/art/canvas';
import { RAVEN_F, ravenStrip, type Strip } from '../../src/art/pets';
import { NIDO, RAZA_IDS, VUELO, cosas, nidoGrande, nidoTira, palomaTira, type Raza } from './aves';
import { CREST_COLORS } from '../../src/data/custom';
import { shield } from '../../src/world/props';
import { CANDIL } from './dibujo';
import { DEPTH } from '../../src/world/rooms/layout';
import { scaleAt } from '../../src/world/rooms/view3d';
import { APLASTA, alto, estancias } from './asoma';
import { ARCO, DENTRO, escudito, mueble, nidosDe, tramo } from './torre';

export interface Amigo {
  nombre: string;
  /** Posición en `ESCUDOS`. */
  escudo: number;
  raza: Raza;
  esta: boolean;
}
const NOMBRES =
  'Nerea Iván Lucía Tomás Aitana Bruno Carla Diego Elsa Fermín Gala Hugo Irene Jon Kira Leo Marta Nico Olga Pau Quim Rocío Sergi Teo Uxía Vera Wanda Xavi Yago Zoe Abril Blas Cira Dani Eva Félix Gema Iria Julia Kike'.split(
    ' ',
  );
export const AMIGOS: Amigo[] = NOMBRES.map((nombre, i) => ({
  nombre,
  escudo: (i * 3 + 1) % 8,
  raza: RAZA_IDS[(i * 2 + (i % 3)) % 5]!,
  esta: i === 0 || i === 2 || (i > 4 && (i * 7) % 11 < 3),
}));

/**
 * Los fondos: la taberna del primer día y la del usuario. Todo se mide desde el pie de la torre: `x`
 * desde su eje e `y` hacia abajo (así vale lo mismo en las dos).
 */
export const CASAS = {
  dia1: { pre: '', w: 800, h: 858, eje: 400 },
  tuya: { pre: 'tu-', w: 1036, h: 966, eje: 518 },
};
export type Casa = keyof typeof CASAS;
const PIE = 548;
/** Dónde queda cada cosa del piso de los nidos, según el nivel. */
/** El ojo de cada toma (ver `captura.mjs`): con él, dónde cae la pared del fondo. */
const OJO = [-150, -150, -190, -245];
export function sitios(nivel: number, amigos = 40) {
  const e = estancias(nivel)[0]!;
  const ox = -76;
  const ojo = OJO[nivel]!;
  // El fondo está a `DEPTH * APLASTA`; su dibujo (el de la sala, a 0,8) va pegado al suelo.
  const k = scaleAt(DEPTH * APLASTA);
  const oy = Math.round(ojo + k * (e.y - ojo)) + Math.round(e.h * k) - Math.round(e.h * 0.8);
  return {
    ox,
    oy,
    nidos: nidosDe(tramo(amigos)).map((h) => ({ ...h, x: h.x + ox, y: h.y + oy })),
    arco: { x0: ARCO.x0 + ox, x1: ARCO.x1 + ox, y0: ARCO.y0 + oy, y1: ARCO.y1 + oy },
    barra: ARCO.y1 + oy - 8,
    suelo: e.y + e.h - 5,
    alero: -alto(nivel),
  };
}

/** Dónde mirar: el centro (según el nivel) y cuántos píxeles del juego a lo ancho (móvil, escritorio). */
export const VISTAS = {
  lejos: { ancho: [560, 740], cy: () => -110 },
  entera: { ancho: [390, 500], cy: (n: number) => 40 - (alto(n) + 150) / 2 },
  nidos: { ancho: [230, 250], cy: (n: number) => -alto(n) + 62 },
  posta: { ancho: [230, 250], cy: (n: number) => (n > 2 ? -167 : -61) },
  mesa: { ancho: [230, 250], cy: () => -61 },
  polea: { ancho: [230, 250], cy: (n: number) => (n > 2 ? -190 : -84), cx: -96 },
  tejado: { ancho: [230, 250], cy: (n: number) => -alto(n) - 50 },
} satisfies Record<string, { ancho: [number, number]; cy: (n: number) => number; cx?: number }>;
export type Vista = keyof typeof VISTAS;

// ---------- Dibujos ----------

const cache = new Map<string, HTMLCanvasElement>();
const hecho = (k: string, f: () => PixelBuffer) => {
  let c = cache.get(k);
  if (!c) cache.set(k, (c = bufferCanvas(f())));
  return c;
};
/** Un color multiplicado (la noche, la sombra del nido). */
const tenue = (b: PixelBuffer, r: number, g: number, z: number) => {
  const o = b.clone();
  o.map((c) => {
    const a = c >>> 24;
    if (!a) return c;
    return (
      ((a << 24) |
        (Math.round(((c >> 16) & 255) * z) << 16) |
        (Math.round(((c >> 8) & 255) * g) << 8) |
        Math.round((c & 255) * r)) >>>
      0
    );
  });
  return o;
};
const TIRAS = new Map<string, Strip>();
const tira = (r: Raza | 'cuervo') => {
  let t = TIRAS.get(r);
  if (!t) TIRAS.set(r, (t = r === 'cuervo' ? ravenStrip() : palomaTira(r)));
  return t;
};
/** Un fotograma de perfil; `izq`, mirando a la izquierda. */
const perfil = (r: Raza | 'cuervo', f: number, izq: boolean, noche: boolean) =>
  hecho(`${r}${f}${izq}${noche}`, () => {
    const t = tira(r);
    const b = t.img.crop((f + (izq ? t.n : 0)) * t.w, 0, t.w, t.h);
    return noche ? tenue(b, 0.55, 0.55, 0.8) : b;
  });
const enNido = (r: Raza, f: number, noche: boolean) =>
  hecho(`n${r}${f}${noche}`, () => {
    const b = nidoTira(r)[f]!;
    if (f < NIDO.duerme) return b;
    return noche ? tenue(b, 0.62, 0.6, 0.7) : tenue(b, 0.8, 0.78, 0.82);
  });
/** Los de los nidos grandes: la paloma, el mueble y su luz. */
const enGrande = (r: Raza, f: number, noche: boolean) =>
  hecho(`g${r}${f}${noche}`, () => {
    const b = nidoGrande(r)[f]!;
    if (f < NIDO.duerme) return b;
    return noche ? tenue(b, 0.62, 0.6, 0.7) : tenue(b, 0.8, 0.78, 0.82);
  });
const muebles = (n: 8 | 16, oro: boolean, noche: boolean) =>
  hecho(`m${n}${oro}${noche}`, () => {
    const b = mueble(n, oro);
    return noche ? tenue(b, 0.62, 0.52, 0.5) : tenue(b, 0.84, 0.76, 0.7);
  });
const lumbre = (w: number, a: number) =>
  hecho(`lumbre${w}`, () => {
    const b = new PixelBuffer(w, a);
    for (let y = 0; y < a; y++) {
      const c = CANDIL[Math.min(CANDIL.length - 1, Math.floor((y / a) * CANDIL.length))]!;
      b.hline(y ? 0 : 1, y, y ? w : w - 2, c);
    }
    return b;
  });
/** El escudo de verdad de su taberna, para los nidos más grandes. */
const SUYOS: [keyof typeof CREST_COLORS, string][] = [
  ['vino', 'jarra'],
  ['mar', 'llave'],
  ['bosque', 'estrella'],
  ['oro', 'dragon'],
  ['noche', 'luna'],
  ['mar', 'espada'],
  ['vino', 'estrella'],
  ['bosque', 'jarra'],
];
const blason = (i: number) =>
  hecho(`b${i}`, () => {
    const [c, s] = SUYOS[i % SUYOS.length]!;
    return shield(CREST_COLORS[c].field, CREST_COLORS[c].dark, s);
  });
const candil = () =>
  hecho('candil', () => {
    const b = new PixelBuffer(11, 8);
    CANDIL.forEach((c, j) => b.hline(j ? 0 : 1, j, j ? 11 : 9, c));
    return b;
  });
const postigo = () =>
  hecho('postigo', () => {
    const b = new PixelBuffer(11, 9);
    b.rect(0, 0, 11, 9, P.rust);
    for (let y = 1; y < 9; y += 2) b.hline(0, y, 11, P.oak);
    b.vline(5, 0, 9, P.bark);
    b.set(4, 4, P.gold);
    b.set(6, 4, P.gold);
    return b;
  });
const chapa = (i: number) =>
  hecho(`e${i}`, () => {
    const b = new PixelBuffer(7, 6);
    escudito(b, 0, 0, i);
    return b;
  });
const cosa = (k: 'carta' | 'gaceta' | 'pluma') => hecho(k, () => cosas()[k]);
/** El resplandor de un nido encendido, a escalones. */
const halo = () =>
  hecho('halo', () => {
    const b = new PixelBuffer(35, 33);
    for (let y = 0; y < 33; y++)
      for (let x = 0; x < 35; x++) {
        const d = Math.hypot((x - 17) / 17, (y - 16) / 16);
        if (d < 1) b.data[y * 35 + x] = ((d < 0.45 ? 70 : d < 0.72 ? 42 : 20) << 24) | 0x2f8cff;
      }
    return b;
  });

const fondos = new Map<string, HTMLImageElement>();
/** Las capturas, cada una una sola vez. */
export const imagen = (n: string, al?: () => void) => {
  let i = fondos.get(n);
  if (!i) {
    i = new Image();
    i.src = `img/${n}.webp`;
    fondos.set(n, i);
  }
  if (al && !i.complete) i.addEventListener('load', al, { once: true });
  return i;
};

// ---------- Movimiento ----------

interface Pasea {
  quien: Raza;
  amigo: number;
  x: number;
  y: number;
  izq: boolean;
  f: number;
  hasta: number;
  zona: [number, number];
}
type Tramo = [number, number, number, number, number, number];
interface Vuela {
  quien: Raza | 'cuervo';
  /** Tramos: de dónde a dónde, cuánto dura y si va por detrás (se ve solo por el arco). */
  tramos: {
    p: Tramo;
    t: number;
    arco?: boolean;
    fin?: () => void;
  }[];
  n: number;
  t: number;
  carga?: 'carta' | 'gaceta';
}

export interface Opciones {
  /** Cuántos píxeles del juego se quieren ver a lo ancho, como poco (si no, los de la vista). */
  ancho?: (css: number) => number;
  vista: Vista | { cx: number; cy: number };
  casa?: Casa;
  nivel?: number;
  noche?: boolean;
  amigos?: number;
  cerrado?: boolean;
  /** Repite solo lo que se le diga cada tantos segundos. */
  bucle?: (d: Diorama) => void;
  cada?: number;
  toca?: (amigo: number | null, x: number, y: number) => void;
  /** Otros amigos (si no, `AMIGOS`). */
  gente?: Amigo[];
}

const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const vivos = new Set<Diorama>();
let andando = false;
const late = (ms: number) => {
  let alguno = false;
  for (const d of vivos)
    if (d.visible) {
      alguno = true;
      d.paso(ms);
    }
  if (alguno && !document.hidden) requestAnimationFrame(late);
  else andando = false;
};
const arranca = () => {
  if (andando || quieto()) return;
  andando = true;
  requestAnimationFrame(late);
};
document.addEventListener('visibilitychange', () => !document.hidden && arranca());
const mirador = new IntersectionObserver((es) => {
  for (const e of es)
    for (const d of vivos)
      if (d.canvas === e.target) {
        d.visible = e.isIntersecting;
        if (e.isIntersecting) d.pinta();
      }
  arranca();
});

export class Diorama {
  visible = false;
  nivel: number;
  noche: boolean;
  amigos: number;
  cerrado: boolean;
  gente: Amigo[];
  casa: Casa;
  vista: Vista | null;
  cx = 0;
  cy = 0;
  private meta = { cx: 0, cy: 0 };
  /** Lo cerrada que está la torre (0, en corte; 1, como se ve de lejos). */
  private tapa = 0;
  private t = 0;
  private ctx: CanvasRenderingContext2D;
  private s = 1;
  private vw = 1;
  private vh = 1;
  private px = 0;
  private py = 0;
  private antes = 0;
  private pasean: Pasea[] = [];
  private vuelan: Vuela[] = [];
  private fuera = new Set<number>();
  /** El cuervo posado, si ha venido (y si aún trae el papel). */
  private cuervo: { x: number; y: number; f: number; hasta: number } | null = null;
  private plumas: { x: number; y: number; t: number }[] = [];
  private espera = 1;

  constructor(
    readonly canvas: HTMLCanvasElement,
    private o: Opciones,
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.nivel = o.nivel ?? 1;
    this.noche = !!o.noche;
    this.amigos = o.amigos ?? 5;
    this.cerrado = !!o.cerrado;
    this.gente = o.gente ?? AMIGOS;
    this.casa = o.casa ?? 'dia1';
    this.vista = typeof o.vista === 'string' ? o.vista : null;
    if (typeof o.vista !== 'string') this.meta = { ...o.vista };
    this.apunta();
    this.cx = this.meta.cx;
    this.cy = this.meta.cy;
    this.tapa = this.lejos ? 1 : 0;
    this.puebla();
    vivos.add(this);
    mirador.observe(canvas);
    new ResizeObserver(() => this.mide()).observe(canvas.parentElement!);
    this.mide();
    if (o.toca) {
      canvas.addEventListener('click', (e) => {
        const r = canvas.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * this.vw + this.px;
        const y = ((e.clientY - r.top) / r.height) * this.vh + this.py;
        let mejor = -1;
        let d = 13;
        this.S.nidos.slice(0, this.lejos ? 0 : this.amigos).forEach((h, i) => {
          const k = Math.hypot(h.x + h.cx - x, h.y + h.cy + 1 - y);
          if (k < d) [mejor, d] = [i, k];
        });
        o.toca!(mejor < 0 ? null : mejor, x, y);
      });
    }
  }

  /** Dónde cae un punto del fondo, en píxeles de la página dentro del lienzo. */
  enPagina(x: number, y: number) {
    const dpr = devicePixelRatio || 1;
    return { x: ((x - this.px) * this.s) / dpr, y: ((y - this.py) * this.s) / dpr };
  }

  private get S() {
    return sitios(this.nivel, this.amigos);
  }
  get lejos() {
    return this.vista === 'lejos';
  }
  private get fondo() {
    return CASAS[this.casa];
  }
  /** Adónde mirar, según la vista y el nivel. */
  private apunta() {
    if (!this.vista) return;
    const v: { cy: (n: number) => number; cx?: number } = VISTAS[this.vista];
    this.meta = { cx: v.cx ?? 0, cy: v.cy(this.nivel) };
  }
  pon(c: Partial<Pick<Diorama, 'nivel' | 'noche' | 'amigos' | 'cerrado' | 'gente' | 'casa'>>) {
    Object.assign(this, c);
    this.fuera.clear();
    this.vuelan = [];
    this.cuervo = null;
    this.apunta();
    if (quieto()) this.salta();
    this.puebla();
    this.mide();
  }
  private salta() {
    this.cx = this.meta.cx;
    this.cy = this.meta.cy;
    this.tapa = this.lejos ? 1 : 0;
  }
  mira(v: Vista) {
    const s0 = this.s;
    this.vista = v;
    this.apunta();
    if (quieto()) this.salta();
    this.mide();
    // Acercarse o alejarse, como en el juego: el lienzo nuevo entra al tamaño que tenía el de antes.
    if (s0 !== this.s && !quieto()) {
      const k = Math.max(1, s0 / this.s);
      const [cx, cy] = [this.cx, this.cy];
      this.canvas.animate([{ transform: `scale(${k === 1 ? 1 : k})` }, { transform: 'scale(1)' }], {
        duration: 380,
        easing: 'cubic-bezier(.2,.7,.2,1)',
      });
      this.cx = cx;
      this.cy = cy;
    }
    arranca();
  }

  mide() {
    const caja = this.canvas.parentElement!;
    const dpr = devicePixelRatio || 1;
    const [w, h] = [caja.clientWidth * dpr, caja.clientHeight * dpr];
    if (!w || !h) return;
    const css = caja.clientWidth;
    const F = this.fondo;
    const quiere = this.o.ancho?.(css) ?? VISTAS[this.vista ?? 'nidos'].ancho[css < 620 ? 0 : 1]!;
    this.s = Math.max(1, Math.round(w / quiere));
    this.vw = Math.min(F.w, Math.ceil(w / this.s));
    this.vh = Math.min(F.h, Math.ceil(h / this.s));
    // Que tape la caja entera aunque el fondo se quede corto.
    while (this.vw * this.s < w - 1 || this.vh * this.s < h - 1) {
      this.s++;
      this.vw = Math.min(F.w, Math.ceil(w / this.s));
      this.vh = Math.min(F.h, Math.ceil(h / this.s));
    }
    this.canvas.width = this.vw;
    this.canvas.height = this.vh;
    this.canvas.style.width = `${(this.vw * this.s) / dpr}px`;
    this.canvas.style.height = `${(this.vh * this.s) / dpr}px`;
    this.pinta();
  }

  /** Quién se pasea: Migas siempre y dos o tres de los que están jugando. */
  private puebla() {
    const p: Pasea[] = [];
    const uno = (quien: Raza, amigo: number, x: number, y: number, zona: [number, number]) =>
      p.push({
        quien,
        amigo,
        x,
        y,
        izq: x > 0,
        f: VUELO.posa,
        hasta: 0.5 + p.length * 0.7,
        zona,
      });
    const S = sitios(this.nivel);
    uno('migas', -1, -46, S.suelo, [-74, 60]);
    if (!this.nivel)
      // En la ruina, los amigos de antes esperan en el alero roto.
      this.gente.slice(0, Math.min(this.amigos, 14)).forEach((a, i) => {
        const x = (i % 2 ? -1 : 1) * (8 + (i >> 1) * 15);
        uno(a.raza, i, x, S.alero + 9 - Math.round((x * x) / 1500), [x, x]);
      });
    else if (!this.cerrado) {
      const on = this.gente.slice(0, this.amigos).filter((a) => a.esta);
      if (on.length) uno(on[0]!.raza, -1, -8, S.barra, [-13, 10]);
      if (on.length > 1) uno(on[1]!.raza, -1, 26, S.suelo, [20, 70]);
      if (on.length > 4) {
        uno(on[2]!.raza, -1, -24, S.suelo, [-40, -10]);
        uno(on[3]!.raza, -1, 9, S.barra, [-6, 12]);
      }
    }
    this.pasean = p;
  }

  // ---------- Lo que pasa ----------

  /** Un vuelo que sale por el arco y se ve luego lejos, por fuera. */
  private sale(quien: Raza, de: { x: number; y: number }, carga: 'carta', fin?: () => void) {
    const b = sitios(this.nivel).barra;
    this.vuelan.push({
      quien,
      n: 0,
      t: 0,
      carga,
      tramos: [
        ...(this.lejos
          ? []
          : [
              { p: [de.x + 5, de.y + 6, -8, b - 40, 0, b - 5] as Tramo, t: 0.75 },
              { p: [0, b - 5, -14, b - 24, -40, b - 36] as Tramo, t: 0.7, arco: true },
            ]),
        { p: [-120, b - 30, -190, b - 120, -340, b - 170], t: 1.7, fin },
      ],
    });
  }
  private entra(quien: Raza, a: { x: number; y: number }, carga: 'carta', fin?: () => void) {
    const b = sitios(this.nivel).barra;
    this.vuelan.push({
      quien,
      n: 0,
      t: 0,
      carga,
      tramos: [
        {
          p: [-330, b - 160, -220, b - 110, -118, b - 34],
          t: 1.5,
          fin: this.lejos ? fin : undefined,
        },
        ...(this.lejos
          ? []
          : [
              { p: [-44, b - 38, -26, b - 24, -6, b - 4] as Tramo, t: 0.7, arco: true },
              { p: [-6, b - 4, -4, b - 40, a.x, a.y] as Tramo, t: 0.8, fin },
            ]),
      ],
    });
  }
  /** Retas a un amigo: su paloma sale con tu carta y, al rato, vuelve. */
  reta(i: number, alSalir?: () => void, alVolver?: () => void) {
    const h = this.S.nidos[i];
    if (this.fuera.has(i) || !h) return;
    if (quieto()) {
      alSalir?.();
      setTimeout(() => alVolver?.(), 900);
      return;
    }
    this.fuera.add(i);
    this.pluma(h.x + h.cx, h.y + 4);
    const raza = this.gente[i]!.raza;
    this.sale(raza, { x: h.x + h.cx - 5, y: h.y + h.cy - 6 }, 'carta', () => {
      alSalir?.();
      this.entra(raza, { x: h.x + h.cx, y: h.y + h.cy }, 'carta', () => {
        this.fuera.delete(i);
        this.pluma(h.x + h.cx, h.y + 4);
        alVolver?.();
      });
    });
    arranca();
  }
  /** Te retan: entra una paloma con una carta y se planta en el comedero. */
  teReta(i: number, llega?: () => void) {
    if (quieto()) return void llega?.();
    this.fuera.add(i);
    const raza = this.gente[i]!.raza;
    const y = sitios(this.nivel).suelo;
    this.entra(raza, { x: 0, y: y - 9 }, 'carta', () => {
      if (!this.lejos) this.pluma(0, y - 12);
      this.pasean.push({
        quien: raza,
        amigo: 100 + i,
        x: 0,
        y,
        izq: false,
        f: VUELO.hincha,
        hasta: 1.2,
        zona: [0, 0],
      });
      llega?.();
    });
    arranca();
  }
  /** Contestado: la paloma se va a su nido. */
  contesta(i: number) {
    this.pasean = this.pasean.filter((p) => p.amigo !== 100 + i);
    this.fuera.delete(i);
    this.pinta();
  }
  /** El cuervo llega con la gaceta y se posa en la viga de la buhardilla. */
  gaceta(llega?: () => void) {
    const en = { x: 14, y: -alto(this.nivel) - 21 };
    if (quieto()) {
      this.cuervo = { ...en, f: RAVEN_F.perch, hasta: 9 };
      this.pinta();
      return void llega?.();
    }
    this.cuervo = null;
    this.vuelan.push({
      quien: 'cuervo',
      n: 0,
      t: 0,
      carga: 'gaceta',
      tramos: [
        {
          p: [-330, en.y - 40, -150, en.y - 90, en.x, en.y - 6],
          t: 2.6,
          fin: () => {
            this.cuervo = { ...en, f: RAVEN_F.caw, hasta: 1 };
            this.pluma(en.x, en.y - 4);
            llega?.();
          },
        },
      ],
    });
    arranca();
  }
  seVa() {
    this.cuervo = null;
    this.pinta();
  }
  private pluma(x: number, y: number) {
    this.plumas.push({ x, y, t: 0 }, { x: x + 4, y: y - 2, t: -0.25 });
  }

  // ---------- Cada fotograma ----------

  paso(ms: number) {
    const dt = Math.min(0.1, (ms - this.antes) / 1000);
    if (dt < 1 / 30) return;
    this.antes = ms;
    this.t += dt;
    const k = 1 - Math.exp(-dt * 7);
    this.cx += (this.meta.cx - this.cx) * k;
    this.cy += (this.meta.cy - this.cy) * k;
    const quiere = this.lejos ? 1 : 0;
    this.tapa += Math.sign(quiere - this.tapa) * Math.min(Math.abs(quiere - this.tapa), dt * 3);
    for (const p of this.pasean) {
      p.hasta -= dt;
      if (p.hasta > 0) continue;
      const r = Math.random();
      if (p.amigo >= 100) {
        p.f = p.f === VUELO.hincha ? VUELO.posa : VUELO.hincha;
        p.hasta = 0.5;
      } else if (r < 0.34 && p.zona[0] !== p.zona[1]) {
        // Unos pasitos.
        const d = (Math.random() < 0.5 ? -1 : 1) * 2;
        p.izq = d < 0;
        p.x = Math.min(p.zona[1], Math.max(p.zona[0], p.x + d));
        p.f = VUELO.posa;
        p.hasta = 0.16;
      } else {
        p.f = r < 0.55 ? VUELO.pica : r < 0.75 ? VUELO.mira : r < 0.85 ? VUELO.hincha : VUELO.posa;
        p.hasta = p.f === VUELO.pica ? 0.3 : 0.5 + Math.random() * 1.6;
      }
    }
    for (const v of this.vuelan) {
      const tr = v.tramos[v.n]!;
      v.t += dt / tr.t;
      if (v.t >= 1) {
        v.t = 0;
        v.n++;
        tr.fin?.();
      }
    }
    this.vuelan = this.vuelan.filter((v) => v.n < v.tramos.length);
    if (this.cuervo && (this.cuervo.hasta -= dt) < 0) {
      this.cuervo.f = [RAVEN_F.perch, RAVEN_F.look, RAVEN_F.perch, RAVEN_F.caw][
        Math.floor(Math.random() * 4)
      ]!;
      this.cuervo.hasta = 0.5 + Math.random() * 1.8;
    }
    for (const p of this.plumas) p.t += dt;
    this.plumas = this.plumas.filter((p) => p.t < 1.8);
    if (this.o.bucle && (this.espera -= dt) < 0) {
      this.espera = this.o.cada ?? 7;
      this.o.bucle(this);
    }
    this.pinta();
  }
  pinta() {
    const { ctx, vw, vh } = this;
    const F = this.fondo;
    const de = (que: 't' | 'l') =>
      imagen(`${F.pre}${que}${this.nivel}-${this.noche ? 'noche' : 'dia'}`, () => this.pinta());
    const lista = (i: HTMLImageElement) => i.complete && i.naturalWidth > 0;
    this.px = Math.round(Math.min(F.w - F.eje - vw, Math.max(-F.eje, this.cx - vw / 2)));
    // De lejos, que nunca se corte la veleta.
    const arriba = this.cy - vh / 2;
    const y0 = this.lejos ? Math.min(arriba, -alto(this.nivel) - 170) : arriba;
    this.py = Math.round(Math.min(F.h - PIE - vh, Math.max(-PIE, y0)));
    ctx.setTransform(1, 0, 0, 1, -this.px, -this.py);
    ctx.imageSmoothingEnabled = false;
    const abierta = this.tapa < 1 ? de('t') : null;
    const cerrada = this.tapa > 0 ? de('l') : null;
    const una = [abierta, cerrada].filter((i) => i && lista(i));
    if (!una.length) {
      ctx.fillStyle = this.noche ? '#0b0a18' : '#28508a';
      ctx.fillRect(this.px, this.py, vw, vh);
      return;
    }
    if (abierta && lista(abierta)) {
      ctx.drawImage(abierta, -F.eje, -PIE);
      if (this.nivel) this.pintaNidos();
      this.pintaGente();
    }
    if (cerrada && lista(cerrada)) {
      ctx.globalAlpha = una.length > 1 ? this.tapa : 1;
      ctx.drawImage(cerrada, -F.eje, -PIE);
      ctx.globalAlpha = 1;
      if (!this.nivel) this.pintaGente();
      else if (this.tapa > 0.6 && !this.cerrado) this.pintaBando();
    }
    for (const v of this.vuelan) this.pintaVuelo(v);
    if (this.cuervo) {
      const c = perfil('cuervo', this.cuervo.f, true, this.noche);
      ctx.drawImage(c, this.cuervo.x - (c.width >> 1), this.cuervo.y - c.height + 1);
      ctx.drawImage(cosa('gaceta'), this.cuervo.x + 5, this.cuervo.y - 6);
    }
    for (const p of this.plumas)
      if (p.t > 0) {
        ctx.globalAlpha = p.t > 1.3 ? 0.5 : 1;
        ctx.drawImage(
          cosa('pluma'),
          Math.round(p.x + Math.sin(p.t * 6) * 3),
          Math.round(p.y + p.t * 9),
        );
        ctx.globalAlpha = 1;
      }
  }

  private pintaGente() {
    const { ctx } = this;
    for (const p of this.pasean) {
      const c = perfil(p.quien, p.f, p.izq, this.noche && !this.nivel);
      ctx.drawImage(c, Math.round(p.x - c.width / 2), Math.round(p.y - c.height + 1));
      if (p.amigo >= 100) ctx.drawImage(cosa('carta'), Math.round(p.x + 5), p.y - 3);
      else if (p.amigo >= 0)
        ctx.drawImage(chapa(this.gente[p.amigo]!.escudo), Math.round(p.x) - 3, p.y + 1);
    }
  }
  /** De lejos, las que están despiertas dan vueltas a la torre. */
  private pintaBando() {
    const on = this.gente.slice(0, this.amigos).filter((a) => a.esta);
    const y0 = this.S.alero - 46;
    this.pintaCarbon(y0);
    ['migas' as Raza, ...on.map((a) => a.raza)].slice(0, 7).forEach((r, i) => {
      const a = this.t * 0.55 + i * 0.42 + (i % 2) * 0.13;
      const x = Math.cos(a) * (168 + (i % 3) * 14);
      const y = y0 + Math.sin(a) * 26 + Math.sin(this.t * 2 + i) * 3 + (i % 3) * 9;
      // Por detrás del cucurucho no se ven.
      if (Math.sin(a) < 0 && Math.abs(x) < 72) return;
      const ala = Math.floor(this.t * 8 + i * 1.7);
      const f = [VUELO.sube, VUELO.plana, VUELO.baja, VUELO.plana][ala % 4]!;
      const c = perfil(r, f, Math.sin(a) > 0, this.noche);
      this.ctx.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2));
    });
  }

  /** Carbón, a ratos, da una vuelta con las palomas (más ancha y más alta) y se va al letrero. */
  private pintaCarbon(y0: number) {
    const a = this.t * 0.42 + 2.4;
    if (Math.floor(a / (Math.PI * 2)) % 2 || (Math.sin(a) < 0 && Math.abs(Math.cos(a)) < 0.4))
      return;
    const c = perfil(
      'cuervo',
      RAVEN_F.fly + (Math.floor(this.t * 7) % 2),
      Math.sin(a) > 0,
      this.noche,
    );
    const y = y0 - 16 + Math.sin(a) * 34;
    this.ctx.drawImage(
      c,
      Math.round(Math.cos(a) * 200 - c.width / 2),
      Math.round(y - c.height / 2),
    );
  }

  private pintaNidos() {
    const { ctx } = this;
    const { nidos: NIDOS, ox, oy } = this.S;
    const n = tramo(this.amigos);
    const grande = n > 16 ? null : DENTRO[n as 8 | 16];
    if (grande) ctx.drawImage(muebles(n as 8 | 16, this.nivel > 2, this.noche), ox, oy);
    const escudo = (h: { x: number; y: number }, i: number) => {
      if (!grande) ctx.drawImage(chapa(i), h.x + 2, h.y + 9);
      else
        ctx.drawImage(
          n > 8 ? chapa(i) : blason(i),
          h.x + grande.escudo[0]!,
          h.y + grande.escudo[1]!,
        );
    };
    if (this.cerrado) {
      for (const h of NIDOS)
        if (!grande) ctx.drawImage(postigo(), h.x, h.y);
        else
          ctx.drawImage(
            postigo(),
            h.x + (n > 8 ? 1 : 3),
            h.y + 1,
            n > 8 ? 16 : 21,
            n > 8 ? 14 : 18,
          );
      this.gente.slice(0, this.amigos).forEach((a, i) => {
        const h = NIDOS[i]!;
        escudo(h, a.escudo);
      });
      return;
    }
    const son = this.gente.slice(0, this.amigos);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = this.noche ? 0.8 : 0.5;
    son.forEach((a, i) => {
      if (a.esta)
        ctx.drawImage(halo(), NIDOS[i]!.x + NIDOS[i]!.cx - 17, NIDOS[i]!.y + NIDOS[i]!.cy - 18);
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    son.forEach((a, i) => {
      const h = NIDOS[i]!;
      if (a.esta && grande)
        ctx.drawImage(lumbre(n > 8 ? 14 : 19, n > 8 ? 13 : 17), h.x + (n > 8 ? 2 : 4), h.y + 1);
      else if (a.esta) ctx.drawImage(candil(), h.x, h.y);
      if (!this.fuera.has(i)) {
        // Cada una a su aire: un reloj por paloma.
        const r = this.t * 0.9 + i * 2.37;
        const n = Math.floor(r) * 31 + i * 17;
        const q = n % 9;
        const f = a.esta
          ? r % 1 < 0.12
            ? NIDO.parpadea
            : q === 1
              ? NIDO.izq
              : q === 4
                ? NIDO.der
                : q === 6
                  ? NIDO.arrulla
                  : NIDO.frente
          : (this.t * 0.45 + i * 0.37) % 1 < 0.5
            ? NIDO.duerme
            : NIDO.sopla;
        if (grande)
          ctx.drawImage(
            enGrande(a.raza, f, this.noche),
            h.x + grande.ave[0]!,
            h.y + grande.ave[1]!,
          );
        else ctx.drawImage(enNido(a.raza, f, this.noche), h.x + 2, h.y + 1);
      }
      escudo(h, a.escudo);
    });
  }

  private pintaVuelo(v: Vuela) {
    const { ctx } = this;
    const tr = v.tramos[v.n];
    if (!tr) return;
    const [x0, y0, cx, cy, x1, y1] = tr.p;
    const t = v.t;
    const en = (a: number, b: number, c: number) =>
      (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c;
    const x = en(x0, cx, x1);
    const y = en(y0, cy, y1) + Math.sin(t * 20) * 0.8;
    const izq = x1 < x0;
    const cuervo = v.quien === 'cuervo';
    const ala = Math.floor(t * tr.t * 9);
    const f = cuervo
      ? RAVEN_F.fly + (ala % 2)
      : [VUELO.sube, VUELO.plana, VUELO.baja, VUELO.plana][ala % 4]!;
    const A = sitios(this.nivel).arco;
    const c = perfil(v.quien, f, izq, this.noche && Math.abs(x) > 100);
    ctx.save();
    if (tr.arco) {
      const r = (A.x1 - A.x0) / 2;
      ctx.beginPath();
      ctx.moveTo(A.x0, A.y1);
      ctx.lineTo(A.x0, A.y0 + r);
      ctx.arc(A.x0 + r, A.y0 + r, r, Math.PI, 0);
      ctx.lineTo(A.x1, A.y1);
      ctx.clip();
    }
    const [px, py] = [Math.round(x - c.width / 2), Math.round(y - c.height / 2)];
    ctx.drawImage(c, px, py);
    if (v.carga) {
      const k = cosa(v.carga);
      if (cuervo) ctx.drawImage(k, izq ? px - 5 : px + c.width - 4, py + 4);
      else ctx.drawImage(k, px + (c.width >> 1) - 3, py + 9);
    }
    ctx.restore();
  }
}
