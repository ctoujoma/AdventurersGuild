/**
 * El Palomar vivo de la página de decisiones: el fondo es una captura de la escena del juego
 * (`captura.cjs`) y encima, a un píxel por píxel, las palomas. No es código del juego.
 */
import { P } from '../../src/art/palette';
import { PixelBuffer } from '../../src/art/pixel';
import { bufferCanvas } from '../../src/art/canvas';
import { RAVEN_F, ravenStrip, type Strip } from '../../src/art/pets';
import { NIDO, RAZA_IDS, VUELO, cosas, nidoTira, palomaTira, type Raza } from './aves';
import { CANDIL } from './dibujo';
import { ARCO, escudito, nidos } from './torre';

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

/** Lo que se ha recortado de las capturas (su esquina) y dónde cae la pared de los nidos. */
export const FONDO = { x: 100, y: 20, w: 660, h: 480 };
const OX = 288 - FONDO.x;
const OY = 192 - FONDO.y;
export const NIDOS = nidos().map((h) => ({ x: h.x + OX, y: h.y + OY }));
const A = { x0: ARCO.x0 + OX, x1: ARCO.x1 + OX, y0: ARCO.y0 + OY, y1: ARCO.y1 + OY };
const BARRA = A.y1 - 8;
const SUELO = 267 - FONDO.y;

/** Dónde mirar: entero o cada estancia (centro en el fondo). */
export const VISTAS = {
  todo: { cx: 300, cy: 240 },
  nidos: { cx: 270, cy: 205 },
  posta: { cx: 270, cy: 312 },
  mesa: { cx: 270, cy: 416 },
  muelle: { cx: 440, cy: 410 },
  tejado: { cx: 274, cy: 95 },
};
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
interface Vuela {
  quien: Raza | 'cuervo';
  /** Tramos: de dónde a dónde, cuánto dura y si va por detrás (se ve solo por el arco). */
  tramos: {
    p: [number, number, number, number, number, number];
    t: number;
    arco?: boolean;
    fin?: () => void;
  }[];
  n: number;
  t: number;
  carga?: 'carta' | 'gaceta';
  escala?: number;
}

export interface Opciones {
  /** Cuántos píxeles del juego se quieren ver a lo ancho, como poco. */
  ancho: (css: number) => number;
  vista: Vista | { cx: number; cy: number };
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
  cx: number;
  cy: number;
  private meta: { cx: number; cy: number };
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
    const v = typeof o.vista === 'string' ? VISTAS[o.vista] : o.vista;
    this.cx = v.cx;
    this.cy = v.cy;
    this.meta = { ...v };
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
        NIDOS.slice(0, this.amigos).forEach((h, i) => {
          const k = Math.hypot(h.x + 5 - x, h.y + 7 - y);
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

  pon(c: Partial<Pick<Diorama, 'nivel' | 'noche' | 'amigos' | 'cerrado' | 'gente'>>) {
    Object.assign(this, c);
    this.fuera.clear();
    this.vuelan = [];
    this.puebla();
    this.pinta();
  }
  mira(v: Vista, yaMismo = false) {
    this.meta = { ...VISTAS[v] };
    if (yaMismo || quieto()) {
      this.cx = this.meta.cx;
      this.cy = this.meta.cy;
      this.pinta();
    }
  }

  mide() {
    const caja = this.canvas.parentElement!;
    const dpr = devicePixelRatio || 1;
    const [w, h] = [caja.clientWidth * dpr, caja.clientHeight * dpr];
    if (!w || !h) return;
    this.s = Math.max(1, Math.floor(w / this.o.ancho(caja.clientWidth)));
    this.vw = Math.min(FONDO.w, Math.ceil(w / this.s));
    this.vh = Math.min(FONDO.h, Math.ceil(h / this.s));
    // Que tape la caja entera aunque el fondo se quede corto.
    while (this.vw * this.s < w - 1 || this.vh * this.s < h - 1) {
      this.s++;
      this.vw = Math.min(FONDO.w, Math.ceil(w / this.s));
      this.vh = Math.min(FONDO.h, Math.ceil(h / this.s));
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
        izq: x > 280,
        f: VUELO.posa,
        hasta: 0.5 + p.length * 0.7,
        zona,
      });
    uno('migas', -1, 226, SUELO + 1, [190, 330]);
    if (!this.nivel)
      // En la ruina, los amigos de antes esperan en el tejado.
      this.gente.slice(0, Math.min(this.amigos, 14)).forEach((a, i) => {
        const x = 266 + (i % 2 ? -1 : 1) * (22 + (i >> 1) * 15);
        uno(a.raza, i, x, 95 + Math.round((Math.abs(x - 266) * 50) / 139), [x, x]);
      });
    else if (!this.cerrado) {
      const on = this.gente.slice(0, this.amigos).filter((a) => a.esta);
      if (on.length) uno(on[0]!.raza, -1, A.x0 + 12, BARRA, [A.x0 + 6, A.x1 - 8]);
      if (on.length > 1) uno(on[1]!.raza, -1, 270, 235, [262, 288]);
      if (on.length > 4) {
        uno(on[2]!.raza, -1, 312, SUELO, [290, 372]);
        uno(on[3]!.raza, -1, A.x1 - 10, BARRA, [A.x0 + 20, A.x1 - 8]);
      }
    }
    this.pasean = p;
  }

  // ---------- Lo que pasa ----------

  /** Un vuelo que sale por el arco y se ve luego lejos, por fuera. */
  private sale(quien: Raza, de: { x: number; y: number }, carga: 'carta', fin?: () => void) {
    this.vuelan.push({
      quien,
      n: 0,
      t: 0,
      carga,
      tramos: [
        { p: [de.x + 5, de.y + 6, 268, 175, 276, BARRA - 5], t: 0.75 },
        { p: [276, BARRA - 5, 262, 196, 236, 178], t: 0.7, arco: true },
        { p: [120, 150, 60, 60, -60, 20], t: 1.7, fin },
      ],
    });
  }
  private entra(quien: Raza, a: { x: number; y: number }, carga: 'carta', fin?: () => void) {
    this.vuelan.push({
      quien,
      n: 0,
      t: 0,
      carga,
      tramos: [
        { p: [-40, 30, 40, 70, 128, 160], t: 1.5 },
        { p: [232, 176, 250, 190, 270, BARRA - 4], t: 0.7, arco: true },
        { p: [270, BARRA - 4, 272, 176, a.x, a.y], t: 0.8, fin },
      ],
    });
  }
  /** Retas a un amigo: su paloma sale con tu carta y, al rato, vuelve. */
  reta(i: number, alSalir?: () => void, alVolver?: () => void) {
    if (this.fuera.has(i) || !NIDOS[i]) return;
    if (quieto()) {
      alSalir?.();
      setTimeout(() => alVolver?.(), 900);
      return;
    }
    const h = NIDOS[i]!;
    this.fuera.add(i);
    this.pluma(h.x + 5, h.y + 4);
    const raza = this.gente[i]!.raza;
    this.sale(raza, h, 'carta', () => {
      alSalir?.();
      this.entra(raza, { x: h.x + 5, y: h.y + 5 }, 'carta', () => {
        this.fuera.delete(i);
        this.pluma(h.x + 5, h.y + 4);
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
    this.entra(raza, { x: 262, y: 228 }, 'carta', () => {
      this.pluma(262, 226);
      this.pasean.push({
        quien: raza,
        amigo: 100 + i,
        x: 262,
        y: 235,
        izq: false,
        f: VUELO.hincha,
        hasta: 1.2,
        zona: [262, 262],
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
  /** El cuervo llega con la gaceta y se posa en la linterna del tejado. */
  gaceta(llega?: () => void) {
    const en = { x: 297, y: 91 };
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
          p: [-30, 60, 160, 10, en.x, en.y - 6],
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
  private t = 0;

  pinta() {
    const { ctx, vw, vh } = this;
    const img = imagen(`t${this.nivel}-${this.noche ? 'noche' : 'dia'}`, () => this.pinta());
    this.px = Math.round(Math.min(FONDO.w - vw, Math.max(0, this.cx - vw / 2)));
    this.py = Math.round(Math.min(FONDO.h - vh, Math.max(0, this.cy - vh / 2)));
    ctx.setTransform(1, 0, 0, 1, -this.px, -this.py);
    ctx.imageSmoothingEnabled = false;
    if (img.complete && img.naturalWidth) ctx.drawImage(img, 0, 0);
    else {
      ctx.fillStyle = this.noche ? '#0b0a18' : '#28508a';
      ctx.fillRect(this.px, this.py, vw, vh);
      return;
    }
    if (this.nivel) this.pintaNidos();
    for (const p of this.pasean) {
      const c = perfil(p.quien, p.f, p.izq, this.noche && !this.nivel);
      ctx.drawImage(c, Math.round(p.x - c.width / 2), Math.round(p.y - c.height + 1));
      if (p.amigo >= 0) {
        if (p.amigo >= 100) ctx.drawImage(cosa('carta'), Math.round(p.x + 5), p.y - 3);
        else if (!this.nivel) ctx.drawImage(chapa(this.gente[p.amigo]!.escudo), p.x - 3, p.y + 1);
      }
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

  private pintaNidos() {
    const { ctx } = this;
    if (this.cerrado) {
      for (const h of NIDOS) ctx.drawImage(postigo(), h.x, h.y);
      this.gente.slice(0, this.amigos).forEach((a, i) => {
        const h = NIDOS[i]!;
        ctx.drawImage(chapa(a.escudo), h.x + 2, h.y + 9);
      });
      return;
    }
    const son = this.gente.slice(0, this.amigos);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = this.noche ? 0.8 : 0.5;
    son.forEach((a, i) => {
      if (a.esta) ctx.drawImage(halo(), NIDOS[i]!.x - 12, NIDOS[i]!.y - 12);
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    son.forEach((a, i) => {
      const h = NIDOS[i]!;
      if (a.esta) ctx.drawImage(candil(), h.x, h.y);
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
        ctx.drawImage(enNido(a.raza, f, this.noche), h.x + 2, h.y + 1);
      }
      ctx.drawImage(chapa(a.escudo), h.x + 2, h.y + 9);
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
    const c = perfil(v.quien, f, izq, this.noche && !tr.arco && tr.p[1] < 170 && v.n !== 1);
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
